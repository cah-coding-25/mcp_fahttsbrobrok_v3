import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Request } from 'express';
import { STORAGE_DIR, sanitizeClientId, initClientDirectories } from '../config/config.ts';

export interface McpWorkspaceSettings {
  superpromptEnabled: boolean;
  oauthClientId?: string;
  secretSalt?: string;
  secretHash?: string;
  tokenSalt?: string;
  tokenHash?: string;
  updatedAt: number;
}

export interface StoredOAuthClient {
  clientId: string;
  workspaceClientId: string;
  secretSalt: string;
  secretHash: string;
  redirectUris: string[];
  tokenEndpointAuthMethod?: string;
  isDynamic: boolean;
  createdAt: number;
}

interface StoredTokenCredential {
  workspaceClientId: string;
  tokenSalt: string;
  tokenHash: string;
  updatedAt: number;
}

interface AuthCodeRecord {
  oauthClientId: string;
  workspaceClientId: string;
  redirectUri: string;
  codeChallenge?: string;
  codeChallengeMethod?: string;
  scope: string;
  resource?: string;
  jti: string;
  exp: number;
}

export interface McpActivitySummary {
  id: string;
  timestamp: number;
  method: string;
  toolName?: string;
  workspaceClientId: string;
  summary: string;
}

export interface McpBridgeBatch {
  batchId: string;
  items: Array<{ filename: string; text: string }>;
  autoStart: boolean;
  createdAt: number;
}

interface McpBridgeOutbox {
  batches: McpBridgeBatch[];
  pendingStart: boolean;
  updatedAt: number;
}

interface KvWorkspaceBundle {
  settings: McpWorkspaceSettings;
  oauthClient?: StoredOAuthClient;
  apiToken?: StoredTokenCredential;
  updatedAt: number;
}

// Deployment-stable fallback key so all serverless Lambda containers of the same deployment agree
// on JWTs, auth codes, consent tokens, and stateless dynamic OAuth clients even if MCP_TOKEN_SECRET is unset.
const DEPLOYMENT_FALLBACK_SECRET = crypto
  .createHash('sha256')
  .update(
    `fahtts_mcp_signing_v1:${
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.VERCEL_BRANCH_URL ||
      process.env.VERCEL_URL ||
      process.env.RAILWAY_PUBLIC_DOMAIN ||
      process.env.RENDER_EXTERNAL_HOSTNAME ||
      process.cwd()
    }`
  )
  .digest('hex');

function getSigningKey(): string {
  return process.env.MCP_TOKEN_SECRET?.trim() || DEPLOYMENT_FALLBACK_SECRET;
}

function getKvConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

async function kvCommand(args: Array<string | number>): Promise<any | null> {
  const cfg = getKvConfig();
  if (!cfg) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const resp = await fetch(cfg.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(args),
        signal: controller.signal,
      });
      if (!resp.ok) return null;
      const json = (await resp.json()) as { result?: any; error?: string };
      if (json?.error) return null;
      return json?.result ?? null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function kvGetJson<T>(key: string): Promise<T | null> {
  const raw = await kvCommand(['GET', key]);
  if (typeof raw !== 'string' || !raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function kvSetJson(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
  const res = await kvCommand(['SET', key, JSON.stringify(value), 'EX', ttlSeconds]);
  return res === 'OK';
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashSecretScrypt(secret: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, useSalt, 32).toString('hex');
  return { salt: useSalt, hash: derived };
}

function verifySecretScrypt(secret: string, salt: string, expectedHashHex: string): boolean {
  try {
    if (!salt || !expectedHashHex) return false;
    const derived = crypto.scryptSync(secret, salt, 32);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(normalized, 'base64').toString('utf-8');
}

function timingSafeEqualStr(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

class McpService {
  private oauthClients = new Map<string, StoredOAuthClient>();
  private apiTokens = new Map<string, StoredTokenCredential>();
  private usedAuthCodeJtis = new Set<string>();
  private recentActivity: McpActivitySummary[] = [];
  private bridgeOutboxes = new Map<string, McpBridgeOutbox>();
  private bridgeSyncFingerprints = new Map<string, string>();
  private bridgeKvSyncedAt = new Map<string, number>();

  public hasExternalStore(): boolean {
    return Boolean(getKvConfig());
  }

  public getStorageMode(): 'redis_kv' | 'ephemeral_tmp' {
    if (getKvConfig()) return 'redis_kv';
    return 'ephemeral_tmp';
  }

  private getRegistryFilePath(): string {
    return path.join(STORAGE_DIR, 'metadata', 'mcp-oauth-registry.json');
  }

  private getWorkspaceSettingsPath(workspaceClientId: string): string {
    const paths = initClientDirectories(workspaceClientId);
    return path.join(paths.metadataDir, 'mcp-settings.json');
  }

  private getBridgeOutboxPath(workspaceClientId: string): string {
    const paths = initClientDirectories(workspaceClientId);
    return path.join(paths.metadataDir, 'mcp-bridge-outbox.json');
  }

  private deriveDynamicClientSecret(clientId: string): string {
    return `fvf_dsec_${base64UrlEncode(
      crypto.createHmac('sha256', getSigningKey()).update(`dsec.${clientId}`).digest()
    )}`;
  }

  private parseStatelessDynamicClient(oauthClientId: string): StoredOAuthClient | null {
    try {
      if (!oauthClientId.startsWith('fvf_dyn.')) return null;
      const parts = oauthClientId.split('.');
      if (parts.length !== 3) return null;
      const [, body, sig] = parts;
      const expectedSig = base64UrlEncode(
        crypto.createHmac('sha256', getSigningKey()).update(`dyn.${body}`).digest()
      ).slice(0, 22);
      if (!timingSafeEqualStr(sig, expectedSig)) return null;
      const parsed = JSON.parse(base64UrlDecode(body)) as {
        w?: string;
        m?: string;
        r?: string[];
      };
      return {
        clientId: oauthClientId,
        workspaceClientId: sanitizeClientId(parsed?.w),
        secretSalt: '',
        secretHash: '',
        redirectUris: Array.isArray(parsed?.r) ? parsed.r.map((u) => String(u)) : [],
        tokenEndpointAuthMethod: String(parsed?.m || 'client_secret_post'),
        isDynamic: true,
        createdAt: Date.now(),
      };
    } catch {
      return null;
    }
  }

  private async hydrateWorkspaceFromKv(rawWorkspaceId?: string): Promise<KvWorkspaceBundle | null> {
    if (!getKvConfig()) return null;
    const wsId = sanitizeClientId(rawWorkspaceId);
    const bundle = await kvGetJson<KvWorkspaceBundle>(`fvf:ws:${wsId}`);
    if (!bundle) return null;

    if (bundle.settings) {
      this.saveWorkspaceSettings(wsId, bundle.settings);
    }
    if (bundle.oauthClient?.clientId) {
      this.oauthClients.set(bundle.oauthClient.clientId, bundle.oauthClient);
    }
    if (bundle.apiToken?.workspaceClientId) {
      this.apiTokens.set(bundle.apiToken.workspaceClientId, bundle.apiToken);
    }
    return bundle;
  }

  private loadBridgeOutbox(rawWorkspaceId?: string): McpBridgeOutbox {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const cached = this.bridgeOutboxes.get(wsId);
    if (cached) return cached;
    const empty: McpBridgeOutbox = { batches: [], pendingStart: false, updatedAt: Date.now() };
    try {
      const p = this.getBridgeOutboxPath(wsId);
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf-8'));
        const loaded: McpBridgeOutbox = {
          batches: Array.isArray(parsed?.batches) ? parsed.batches : [],
          pendingStart: Boolean(parsed?.pendingStart),
          updatedAt: Number(parsed?.updatedAt) || Date.now(),
        };
        this.bridgeOutboxes.set(wsId, loaded);
        return loaded;
      }
    } catch {}
    this.bridgeOutboxes.set(wsId, empty);
    return empty;
  }

  private persistBridgeOutbox(wsId: string, outbox: McpBridgeOutbox) {
    this.bridgeOutboxes.set(wsId, outbox);
    try {
      const p = this.getBridgeOutboxPath(wsId);
      fs.writeFileSync(p, JSON.stringify(outbox, null, 2), 'utf-8');
    } catch {}
  }

  public enqueueBridgeBatch(
    rawWorkspaceId: string | undefined,
    items: Array<{ filename: string; text: string }>,
    autoStart: boolean
  ): McpBridgeBatch | null {
    if (!items || items.length === 0) return null;
    const wsId = sanitizeClientId(rawWorkspaceId);
    const outbox = this.loadBridgeOutbox(wsId);
    const batch: McpBridgeBatch = {
      batchId: `batch_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      items: items
        .map((it) => ({ filename: String(it.filename || ''), text: String(it.text || '') }))
        .filter((it) => it.text.trim().length > 0),
      autoStart: Boolean(autoStart),
      createdAt: Date.now(),
    };
    if (batch.items.length === 0) return null;
    outbox.batches.push(batch);
    if (outbox.batches.length > 50) {
      outbox.batches = outbox.batches.slice(-50);
    }
    if (autoStart) {
      outbox.pendingStart = true;
    }
    outbox.updatedAt = Date.now();
    this.persistBridgeOutbox(wsId, outbox);
    return batch;
  }

  public async enqueueBridgeBatchAsync(
    rawWorkspaceId: string | undefined,
    items: Array<{ filename: string; text: string }>,
    autoStart: boolean
  ): Promise<McpBridgeBatch | null> {
    if (!items || items.length === 0) return null;
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      const remote = await kvGetJson<McpBridgeOutbox>(`fvf:outbox:${wsId}`);
      if (remote) {
        this.persistBridgeOutbox(wsId, {
          batches: Array.isArray(remote.batches) ? remote.batches : [],
          pendingStart: Boolean(remote.pendingStart),
          updatedAt: Number(remote.updatedAt) || Date.now(),
        });
      }
    }
    const batch = this.enqueueBridgeBatch(wsId, items, autoStart);
    if (batch && getKvConfig()) {
      await kvSetJson(`fvf:outbox:${wsId}`, this.loadBridgeOutbox(wsId), 604800);
    }
    return batch;
  }

  public enqueueBridgeStart(rawWorkspaceId?: string) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const outbox = this.loadBridgeOutbox(wsId);
    outbox.pendingStart = true;
    outbox.updatedAt = Date.now();
    this.persistBridgeOutbox(wsId, outbox);
  }

  public async enqueueBridgeStartAsync(rawWorkspaceId?: string) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      const remote = await kvGetJson<McpBridgeOutbox>(`fvf:outbox:${wsId}`);
      if (remote) {
        this.persistBridgeOutbox(wsId, {
          batches: Array.isArray(remote.batches) ? remote.batches : [],
          pendingStart: Boolean(remote.pendingStart),
          updatedAt: Number(remote.updatedAt) || Date.now(),
        });
      }
    }
    this.enqueueBridgeStart(wsId);
    if (getKvConfig()) {
      await kvSetJson(`fvf:outbox:${wsId}`, this.loadBridgeOutbox(wsId), 604800);
    }
  }

  public pullBridgeOutbox(
    rawWorkspaceId: string | undefined,
    ackBatchIds?: string[],
    ackStart?: boolean
  ): { batches: McpBridgeBatch[]; shouldStartQueue: boolean } {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const outbox = this.loadBridgeOutbox(wsId);
    let dirty = false;
    if (Array.isArray(ackBatchIds) && ackBatchIds.length > 0) {
      const ackSet = new Set(ackBatchIds.map((id) => String(id)));
      const before = outbox.batches.length;
      outbox.batches = outbox.batches.filter((b) => !ackSet.has(b.batchId));
      if (outbox.batches.length !== before) {
        outbox.updatedAt = Date.now();
        dirty = true;
      }
    }
    if (ackStart && outbox.pendingStart) {
      outbox.pendingStart = false;
      outbox.updatedAt = Date.now();
      dirty = true;
    }
    if (dirty) {
      this.persistBridgeOutbox(wsId, outbox);
    }
    return {
      batches: [...outbox.batches],
      shouldStartQueue: outbox.pendingStart,
    };
  }

  public async pullBridgeOutboxAsync(
    rawWorkspaceId: string | undefined,
    ackBatchIds?: string[],
    ackStart?: boolean
  ): Promise<{ batches: McpBridgeBatch[]; shouldStartQueue: boolean }> {
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      const remote = await kvGetJson<McpBridgeOutbox>(`fvf:outbox:${wsId}`);
      if (remote) {
        this.persistBridgeOutbox(wsId, {
          batches: Array.isArray(remote.batches) ? remote.batches : [],
          pendingStart: Boolean(remote.pendingStart),
          updatedAt: Number(remote.updatedAt) || Date.now(),
        });
      }
    }
    const hadAck = (Array.isArray(ackBatchIds) && ackBatchIds.length > 0) || Boolean(ackStart);
    const result = this.pullBridgeOutbox(wsId, ackBatchIds, ackStart);
    if (hadAck && getKvConfig()) {
      await kvSetJson(`fvf:outbox:${wsId}`, this.loadBridgeOutbox(wsId), 604800);
    }
    return result;
  }

  public syncWorkspaceFromBridge(params: {
    workspaceClientId: string;
    oauthClientId?: string;
    oauthClientSecret?: string;
    apiToken?: string;
    superpromptEnabled?: boolean;
  }): { workspaceClientId: string; superpromptEnabled: boolean; changed: boolean } {
    const wsId = sanitizeClientId(params.workspaceClientId);
    const cid = String(params.oauthClientId || '').trim();
    const csec = String(params.oauthClientSecret || '').trim();
    const tok = String(params.apiToken || '').trim();
    const spEnabled = typeof params.superpromptEnabled === 'boolean' ? params.superpromptEnabled : undefined;

    const fingerprint = `${cid}|${csec}|${tok}|${spEnabled ?? 'keep'}`;
    if (this.bridgeSyncFingerprints.get(wsId) === fingerprint) {
      const existingSettings = this.getWorkspaceSettings(wsId);
      return {
        workspaceClientId: wsId,
        superpromptEnabled: existingSettings.superpromptEnabled,
        changed: false,
      };
    }

    this.loadFromDisk();
    const updates: Partial<McpWorkspaceSettings> = {};
    if (spEnabled !== undefined) {
      updates.superpromptEnabled = spEnabled;
    }

    if (cid && csec) {
      const existingClient = this.oauthClients.get(cid);
      const alreadyMatches =
        existingClient &&
        existingClient.workspaceClientId === wsId &&
        verifySecretScrypt(csec, existingClient.secretSalt, existingClient.secretHash);
      if (!alreadyMatches) {
        for (const [oldCid, rec] of this.oauthClients.entries()) {
          if (!rec.isDynamic && rec.workspaceClientId === wsId && oldCid !== cid) {
            this.oauthClients.delete(oldCid);
          }
        }
        const secHashed = hashSecretScrypt(csec);
        this.oauthClients.set(cid, {
          clientId: cid,
          workspaceClientId: wsId,
          secretSalt: secHashed.salt,
          secretHash: secHashed.hash,
          redirectUris: [],
          tokenEndpointAuthMethod: 'client_secret_post',
          isDynamic: false,
          createdAt: Date.now(),
        });
        updates.oauthClientId = cid;
        updates.secretSalt = secHashed.salt;
        updates.secretHash = secHashed.hash;
      }
    }

    if (tok) {
      const existingTok = this.apiTokens.get(wsId);
      const tokMatches =
        existingTok && verifySecretScrypt(tok, existingTok.tokenSalt, existingTok.tokenHash);
      if (!tokMatches) {
        const tokHashed = hashSecretScrypt(tok);
        this.apiTokens.set(wsId, {
          workspaceClientId: wsId,
          tokenSalt: tokHashed.salt,
          tokenHash: tokHashed.hash,
          updatedAt: Date.now(),
        });
        updates.tokenSalt = tokHashed.salt;
        updates.tokenHash = tokHashed.hash;
      }
    }

    const saved = this.saveWorkspaceSettings(wsId, updates);
    if (updates.secretHash || updates.tokenHash) {
      this.persistRegistry();
    }
    this.bridgeSyncFingerprints.set(wsId, fingerprint);
    return {
      workspaceClientId: wsId,
      superpromptEnabled: saved.superpromptEnabled,
      changed: true,
    };
  }

  public async syncWorkspaceFromBridgeAsync(params: {
    workspaceClientId: string;
    oauthClientId?: string;
    oauthClientSecret?: string;
    apiToken?: string;
    superpromptEnabled?: boolean;
  }): Promise<{ workspaceClientId: string; superpromptEnabled: boolean; changed: boolean }> {
    const wsId = sanitizeClientId(params.workspaceClientId);
    const synced = this.syncWorkspaceFromBridge(params);

    if (getKvConfig()) {
      const lastKvSync = this.bridgeKvSyncedAt.get(wsId) || 0;
      const needsKvWrite = synced.changed || Date.now() - lastKvSync > 300000;
      if (needsKvWrite) {
        const settings = this.getWorkspaceSettings(wsId);
        const oauthClient = settings.oauthClientId ? this.oauthClients.get(settings.oauthClientId) : undefined;
        const apiToken = this.apiTokens.get(wsId);
        const bundle: KvWorkspaceBundle = {
          settings,
          oauthClient,
          apiToken,
          updatedAt: Date.now(),
        };
        await kvSetJson(`fvf:ws:${wsId}`, bundle, 2592000);
        if (oauthClient?.clientId) {
          await kvCommand(['SET', `fvf:cid:${oauthClient.clientId}`, wsId, 'EX', 2592000]);
        }
        const rawTok = String(params.apiToken || '').trim();
        if (rawTok) {
          await kvCommand(['SET', `fvf:tok:${sha256Hex(rawTok)}`, wsId, 'EX', 2592000]);
        }
        this.bridgeKvSyncedAt.set(wsId, Date.now());
      }
    }

    return synced;
  }

  private loadFromDisk() {
    try {
      const regFile = this.getRegistryFilePath();
      if (fs.existsSync(regFile)) {
        const parsed = JSON.parse(fs.readFileSync(regFile, 'utf-8'));
        if (Array.isArray(parsed.oauthClients)) {
          for (const c of parsed.oauthClients) {
            if (c?.clientId) this.oauthClients.set(c.clientId, c);
          }
        }
        if (Array.isArray(parsed.apiTokens)) {
          for (const t of parsed.apiTokens) {
            if (t?.workspaceClientId) this.apiTokens.set(t.workspaceClientId, t);
          }
        }
      }
    } catch {}

    try {
      const wsRoot = path.join(STORAGE_DIR, 'workspaces');
      if (fs.existsSync(wsRoot)) {
        const dirs = fs.readdirSync(wsRoot);
        for (const wsId of dirs) {
          const settingsPath = path.join(wsRoot, wsId, 'metadata', 'mcp-settings.json');
          if (!fs.existsSync(settingsPath)) continue;
          try {
            const wsSettings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8')) as McpWorkspaceSettings;
            if (wsSettings.oauthClientId && wsSettings.secretSalt && wsSettings.secretHash) {
              if (!this.oauthClients.has(wsSettings.oauthClientId)) {
                this.oauthClients.set(wsSettings.oauthClientId, {
                  clientId: wsSettings.oauthClientId,
                  workspaceClientId: sanitizeClientId(wsId),
                  secretSalt: wsSettings.secretSalt,
                  secretHash: wsSettings.secretHash,
                  redirectUris: [],
                  isDynamic: false,
                  createdAt: wsSettings.updatedAt || Date.now(),
                });
              }
            }
            if (wsSettings.tokenSalt && wsSettings.tokenHash) {
              const safeWs = sanitizeClientId(wsId);
              if (!this.apiTokens.has(safeWs)) {
                this.apiTokens.set(safeWs, {
                  workspaceClientId: safeWs,
                  tokenSalt: wsSettings.tokenSalt,
                  tokenHash: wsSettings.tokenHash,
                  updatedAt: wsSettings.updatedAt || Date.now(),
                });
              }
            }
          } catch {}
        }
      }
    } catch {}
  }

  private persistRegistry() {
    try {
      const regFile = this.getRegistryFilePath();
      const dir = path.dirname(regFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const payload = {
        oauthClients: Array.from(this.oauthClients.values()),
        apiTokens: Array.from(this.apiTokens.values()),
      };
      fs.writeFileSync(regFile, JSON.stringify(payload, null, 2), 'utf-8');
    } catch {}
  }

  public getWorkspaceSettings(rawWorkspaceId?: string): McpWorkspaceSettings {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const filePath = this.getWorkspaceSettingsPath(wsId);
    const defaults: McpWorkspaceSettings = {
      superpromptEnabled: true,
      updatedAt: Date.now(),
    };
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        return { ...defaults, ...parsed };
      }
    } catch {}
    return defaults;
  }

  public async getWorkspaceSettingsAsync(rawWorkspaceId?: string): Promise<McpWorkspaceSettings> {
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      await this.hydrateWorkspaceFromKv(wsId);
    }
    return this.getWorkspaceSettings(wsId);
  }

  public saveWorkspaceSettings(
    rawWorkspaceId: string | undefined,
    updates: Partial<McpWorkspaceSettings>
  ): McpWorkspaceSettings {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const current = this.getWorkspaceSettings(wsId);
    const next: McpWorkspaceSettings = {
      ...current,
      ...updates,
      updatedAt: Date.now(),
    };
    try {
      const filePath = this.getWorkspaceSettingsPath(wsId);
      fs.writeFileSync(filePath, JSON.stringify(next, null, 2), 'utf-8');
    } catch {}
    return next;
  }

  public async saveWorkspaceSettingsAsync(
    rawWorkspaceId: string | undefined,
    updates: Partial<McpWorkspaceSettings>
  ): Promise<McpWorkspaceSettings> {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const next = this.saveWorkspaceSettings(wsId, updates);
    if (getKvConfig()) {
      const existingBundle = await kvGetJson<KvWorkspaceBundle>(`fvf:ws:${wsId}`);
      await kvSetJson(
        `fvf:ws:${wsId}`,
        {
          ...(existingBundle || {}),
          settings: next,
          updatedAt: Date.now(),
        },
        2592000
      );
    }
    return next;
  }

  public getOAuthClient(oauthClientId: string): StoredOAuthClient | undefined {
    const stateless = this.parseStatelessDynamicClient(oauthClientId);
    if (stateless) return stateless;

    let found = this.oauthClients.get(oauthClientId);
    if (!found) {
      this.loadFromDisk();
      found = this.oauthClients.get(oauthClientId);
    }
    return found;
  }

  public async getOAuthClientAsync(
    oauthClientId: string,
    hintWorkspaceId?: string
  ): Promise<StoredOAuthClient | undefined> {
    const direct = this.getOAuthClient(oauthClientId);
    if (direct) return direct;

    if (getKvConfig()) {
      if (hintWorkspaceId) {
        await this.hydrateWorkspaceFromKv(hintWorkspaceId);
        const found = this.oauthClients.get(oauthClientId);
        if (found) return found;
      }
      const mappedWs = await kvCommand(['GET', `fvf:cid:${oauthClientId}`]);
      if (typeof mappedWs === 'string' && mappedWs) {
        await this.hydrateWorkspaceFromKv(mappedWs);
        const found = this.oauthClients.get(oauthClientId);
        if (found) return found;
      }
      const dynKv = await kvGetJson<StoredOAuthClient>(`fvf:dynclient:${oauthClientId}`);
      if (dynKv?.clientId) {
        this.oauthClients.set(dynKv.clientId, dynKv);
        return dynKv;
      }
    }
    return undefined;
  }

  public findOAuthClientIdForWorkspace(rawWorkspaceId?: string): string | undefined {
    this.loadFromDisk();
    const wsId = sanitizeClientId(rawWorkspaceId);
    const settings = this.getWorkspaceSettings(wsId);
    if (settings.oauthClientId && this.oauthClients.has(settings.oauthClientId)) {
      return settings.oauthClientId;
    }
    for (const c of this.oauthClients.values()) {
      if (!c.isDynamic && c.workspaceClientId === wsId) {
        return c.clientId;
      }
    }
    return undefined;
  }

  public generateWorkspaceCredentials(rawWorkspaceId?: string): {
    workspaceClientId: string;
    oauthClientId: string;
    oauthClientSecret: string;
    apiToken: string;
  } {
    this.loadFromDisk();
    const wsId = sanitizeClientId(rawWorkspaceId);

    for (const [cid, record] of this.oauthClients.entries()) {
      if (!record.isDynamic && record.workspaceClientId === wsId) {
        this.oauthClients.delete(cid);
      }
    }

    const oauthClientId = `fvf_cid_${crypto.randomBytes(8).toString('hex')}`;
    const oauthClientSecret = `fvf_sec_${crypto.randomBytes(20).toString('hex')}`;
    const apiToken = `fvf_tok_${crypto.randomBytes(20).toString('hex')}`;

    const secHashed = hashSecretScrypt(oauthClientSecret);
    this.oauthClients.set(oauthClientId, {
      clientId: oauthClientId,
      workspaceClientId: wsId,
      secretSalt: secHashed.salt,
      secretHash: secHashed.hash,
      redirectUris: [],
      tokenEndpointAuthMethod: 'client_secret_post',
      isDynamic: false,
      createdAt: Date.now(),
    });

    const tokHashed = hashSecretScrypt(apiToken);
    this.apiTokens.set(wsId, {
      workspaceClientId: wsId,
      tokenSalt: tokHashed.salt,
      tokenHash: tokHashed.hash,
      updatedAt: Date.now(),
    });

    this.saveWorkspaceSettings(wsId, {
      oauthClientId,
      secretSalt: secHashed.salt,
      secretHash: secHashed.hash,
      tokenSalt: tokHashed.salt,
      tokenHash: tokHashed.hash,
    });
    this.persistRegistry();

    return {
      workspaceClientId: wsId,
      oauthClientId,
      oauthClientSecret,
      apiToken,
    };
  }

  public registerDynamicOAuthClient(
    rawWorkspaceId: string | undefined,
    redirectUris: string[],
    tokenEndpointAuthMethod = 'client_secret_post'
  ): {
    client_id: string;
    client_secret?: string;
    redirect_uris: string[];
    token_endpoint_auth_method: string;
    workspaceClientId: string;
  } {
    this.loadFromDisk();
    const wsId = sanitizeClientId(rawWorkspaceId);
    const isPublicClient = tokenEndpointAuthMethod === 'none';

    // Encode dynamic OAuth metadata in a compact HMAC-signed stateless client_id so ANY Vercel Lambda container
    // can validate both client_id and client_secret with zero /tmp race conditions.
    const compactRedirects = redirectUris.slice(0, 4).filter((u) => u.length <= 220);
    const metaBody = base64UrlEncode(
      JSON.stringify({
        w: wsId,
        m: tokenEndpointAuthMethod,
        r: compactRedirects,
      })
    );
    const metaSig = base64UrlEncode(
      crypto.createHmac('sha256', getSigningKey()).update(`dyn.${metaBody}`).digest()
    ).slice(0, 22);
    const clientId = `fvf_dyn.${metaBody}.${metaSig}`;
    const clientSecret = isPublicClient ? '' : this.deriveDynamicClientSecret(clientId);

    this.oauthClients.set(clientId, {
      clientId,
      workspaceClientId: wsId,
      secretSalt: '',
      secretHash: '',
      redirectUris,
      tokenEndpointAuthMethod,
      isDynamic: true,
      createdAt: Date.now(),
    });
    this.persistRegistry();

    return {
      client_id: clientId,
      ...(clientSecret ? { client_secret: clientSecret } : {}),
      redirect_uris: redirectUris,
      token_endpoint_auth_method: tokenEndpointAuthMethod,
      workspaceClientId: wsId,
    };
  }

  public verifyOAuthClientSecret(oauthClientId: string, clientSecret: string): StoredOAuthClient | null {
    const envId = process.env.MCP_OAUTH_CLIENT_ID?.trim();
    const envSecret = process.env.MCP_OAUTH_CLIENT_SECRET?.trim();
    if (envId && envSecret && oauthClientId === envId) {
      if (timingSafeEqualStr(clientSecret, envSecret)) {
        return {
          clientId: envId,
          workspaceClientId: 'default',
          secretSalt: '',
          secretHash: '',
          redirectUris: [],
          isDynamic: false,
          createdAt: Date.now(),
        };
      }
    }

    const stateless = this.parseStatelessDynamicClient(oauthClientId);
    if (stateless) {
      if (stateless.tokenEndpointAuthMethod === 'none') {
        return stateless;
      }
      const expected = this.deriveDynamicClientSecret(oauthClientId);
      if (timingSafeEqualStr(clientSecret, expected)) {
        return stateless;
      }
      return null;
    }

    const client = this.getOAuthClient(oauthClientId);
    if (!client) return null;
    if (!verifySecretScrypt(clientSecret, client.secretSalt, client.secretHash)) {
      return null;
    }
    return client;
  }

  public async verifyOAuthClientSecretAsync(
    oauthClientId: string,
    clientSecret: string,
    hintWorkspaceId?: string
  ): Promise<StoredOAuthClient | null> {
    const syncRes = this.verifyOAuthClientSecret(oauthClientId, clientSecret);
    if (syncRes) return syncRes;

    const loaded = await this.getOAuthClientAsync(oauthClientId, hintWorkspaceId);
    if (!loaded) return null;
    if (!verifySecretScrypt(clientSecret, loaded.secretSalt, loaded.secretHash)) {
      return null;
    }
    return loaded;
  }

  // Stateless HMAC-signed authorization code so serverless / multi-instance containers can exchange codes seamlessly
  public createAuthCode(params: Omit<AuthCodeRecord, 'jti' | 'exp'>): string {
    const record: AuthCodeRecord = {
      ...params,
      jti: crypto.randomBytes(12).toString('hex'),
      exp: Math.floor(Date.now() / 1000) + 300,
    };
    const body = base64UrlEncode(JSON.stringify(record));
    const sig = base64UrlEncode(
      crypto.createHmac('sha256', getSigningKey()).update(`ac.${body}`).digest()
    );
    return `fvf_ac.${body}.${sig}`;
  }

  public consumeAuthCode(code: string): AuthCodeRecord | null {
    try {
      const parts = String(code || '').split('.');
      if (parts.length !== 3 || parts[0] !== 'fvf_ac') return null;
      const [, body, sig] = parts;
      const expectedSig = base64UrlEncode(
        crypto.createHmac('sha256', getSigningKey()).update(`ac.${body}`).digest()
      );
      if (!timingSafeEqualStr(sig, expectedSig)) return null;

      const parsed = JSON.parse(base64UrlDecode(body)) as AuthCodeRecord;
      if (!parsed || !parsed.exp || Math.floor(Date.now() / 1000) > parsed.exp) return null;
      if (parsed.jti && this.usedAuthCodeJtis.has(parsed.jti)) return null;
      if (parsed.jti) {
        this.usedAuthCodeJtis.add(parsed.jti);
        if (this.usedAuthCodeJtis.size > 500) {
          const first = this.usedAuthCodeJtis.values().next().value;
          if (first) this.usedAuthCodeJtis.delete(first);
        }
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public async consumeAuthCodeAsync(code: string): Promise<AuthCodeRecord | null> {
    const parsed = this.consumeAuthCode(code);
    if (!parsed) return null;
    if (getKvConfig() && parsed.jti) {
      const lockRes = await kvCommand(['SET', `fvf:jti:${parsed.jti}`, '1', 'NX', 'EX', 360]);
      if (lockRes === null) {
        // Note: if KV returned null ONLY because SET NX failed (already used) vs network failure,
        // verify with GET to avoid breaking auth if KV had a transient timeout.
        const existing = await kvCommand(['GET', `fvf:jti:${parsed.jti}`]);
        if (existing === '1') {
          return null;
        }
      }
    }
    return parsed;
  }

  public signAccessToken(payload: {
    sub: string;
    ws: string;
    scope: string;
    type: 'access' | 'refresh';
    ttlSeconds: number;
    aud?: string;
  }): string {
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const nowSec = Math.floor(Date.now() / 1000);
    const body = base64UrlEncode(
      JSON.stringify({
        sub: payload.sub,
        ws: sanitizeClientId(payload.ws),
        scope: payload.scope,
        type: payload.type,
        ...(payload.aud ? { aud: payload.aud } : {}),
        iat: nowSec,
        exp: nowSec + payload.ttlSeconds,
      })
    );
    const signature = base64UrlEncode(
      crypto.createHmac('sha256', getSigningKey()).update(`${header}.${body}`).digest()
    );
    return `${header}.${body}.${signature}`;
  }

  public verifySignedToken(
    token: string,
    expectedType: 'access' | 'refresh' = 'access'
  ): { sub: string; ws: string; scope: string; aud?: string } | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [header, body, sig] = parts;
      const expectedSig = base64UrlEncode(
        crypto.createHmac('sha256', getSigningKey()).update(`${header}.${body}`).digest()
      );
      if (!timingSafeEqualStr(sig, expectedSig)) return null;

      const parsed = JSON.parse(base64UrlDecode(body));
      if (!parsed || parsed.type !== expectedType) return null;
      if (!parsed.exp || Math.floor(Date.now() / 1000) > parsed.exp) return null;

      return {
        sub: String(parsed.sub || ''),
        ws: sanitizeClientId(parsed.ws),
        scope: String(parsed.scope || 'mcp:tools mcp:prompts mcp:resources'),
        aud: parsed.aud ? String(parsed.aud) : undefined,
      };
    } catch {
      return null;
    }
  }

  public verifyBearerApiToken(token: string, hintWorkspaceId?: string): string | null {
    this.loadFromDisk();
    if (hintWorkspaceId) {
      const wsId = sanitizeClientId(hintWorkspaceId);
      const cred = this.apiTokens.get(wsId);
      if (cred && verifySecretScrypt(token, cred.tokenSalt, cred.tokenHash)) {
        return wsId;
      }
      return null;
    }
    for (const cred of this.apiTokens.values()) {
      if (verifySecretScrypt(token, cred.tokenSalt, cred.tokenHash)) {
        return cred.workspaceClientId;
      }
    }
    return null;
  }

  public async verifyBearerApiTokenAsync(token: string, hintWorkspaceId?: string): Promise<string | null> {
    const syncMatch = this.verifyBearerApiToken(token, hintWorkspaceId);
    if (syncMatch) return syncMatch;

    if (getKvConfig()) {
      if (hintWorkspaceId) {
        const wsId = sanitizeClientId(hintWorkspaceId);
        await this.hydrateWorkspaceFromKv(wsId);
        const cred = this.apiTokens.get(wsId);
        if (cred && verifySecretScrypt(token, cred.tokenSalt, cred.tokenHash)) {
          return wsId;
        }
        return null;
      }
      const mappedWs = await kvCommand(['GET', `fvf:tok:${sha256Hex(token)}`]);
      if (typeof mappedWs === 'string' && mappedWs) {
        await this.hydrateWorkspaceFromKv(mappedWs);
        const cred = this.apiTokens.get(sanitizeClientId(mappedWs));
        if (cred && verifySecretScrypt(token, cred.tokenSalt, cred.tokenHash)) {
          return cred.workspaceClientId;
        }
      }
    }
    return null;
  }

  public authenticateMcpRequest(req: Request, pathWorkspaceId?: string): {
    authorized: boolean;
    workspaceClientId: string;
    authMethod: string;
    hadInvalidToken?: boolean;
    reason?: string;
  } {
    const hintClientId =
      pathWorkspaceId ||
      (req.query.clientId as string | undefined) ||
      (req.headers['x-client-id'] as string | undefined);
    const safeHint = hintClientId ? sanitizeClientId(hintClientId) : undefined;

    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const jwtPayload = this.verifySignedToken(token, 'access');
        if (jwtPayload) {
          if (safeHint && jwtPayload.ws !== 'default' && jwtPayload.ws !== safeHint) {
            return {
              authorized: false,
              workspaceClientId: safeHint,
              authMethod: 'oauth_workspace_mismatch',
              hadInvalidToken: true,
              reason: 'Token OAuth milik perangkat/workspace berbeda.',
            };
          }
          return {
            authorized: true,
            workspaceClientId: safeHint || jwtPayload.ws,
            authMethod: 'oauth_bearer',
          };
        }
        const matchedWs = this.verifyBearerApiToken(token, safeHint);
        if (matchedWs) {
          return {
            authorized: true,
            workspaceClientId: safeHint || matchedWs,
            authMethod: 'api_token_bearer',
          };
        }
        return {
          authorized: false,
          workspaceClientId: safeHint || 'default',
          authMethod: 'bearer_invalid',
          hadInvalidToken: true,
          reason: 'Token Bearer kedaluwarsa atau tidak cocok.',
        };
      }
    }

    if (authHeader.startsWith('Basic ')) {
      try {
        const decoded = Buffer.from(authHeader.slice(6).trim(), 'base64').toString('utf-8');
        const colonIdx = decoded.indexOf(':');
        if (colonIdx > 0) {
          const cid = decoded.slice(0, colonIdx);
          const csec = decoded.slice(colonIdx + 1);
          const client = this.verifyOAuthClientSecret(cid, csec);
          if (client) {
            if (safeHint && client.workspaceClientId !== 'default' && client.workspaceClientId !== safeHint) {
              return {
                authorized: false,
                workspaceClientId: safeHint,
                authMethod: 'basic_workspace_mismatch',
                hadInvalidToken: true,
                reason: 'Kredensial Basic Auth milik perangkat/workspace berbeda.',
              };
            }
            return {
              authorized: true,
              workspaceClientId: safeHint || client.workspaceClientId,
              authMethod: 'oauth_basic',
            };
          }
          return {
            authorized: false,
            workspaceClientId: safeHint || 'default',
            authMethod: 'basic_invalid',
            hadInvalidToken: true,
            reason: 'Client ID atau Rahasia Klien Basic Auth tidak cocok.',
          };
        }
      } catch {}
    }

    const hCid = req.headers['x-mcp-client-id'] as string | undefined;
    const hSec = req.headers['x-mcp-client-secret'] as string | undefined;
    if (hCid && hSec) {
      const client = this.verifyOAuthClientSecret(hCid.trim(), hSec.trim());
      if (client) {
        if (safeHint && client.workspaceClientId !== 'default' && client.workspaceClientId !== safeHint) {
          return {
            authorized: false,
            workspaceClientId: safeHint,
            authMethod: 'header_workspace_mismatch',
            hadInvalidToken: true,
            reason: 'Header X-MCP-Client-Id milik perangkat/workspace berbeda.',
          };
        }
        return {
          authorized: true,
          workspaceClientId: safeHint || client.workspaceClientId,
          authMethod: 'header_client_secret',
        };
      }
      return {
        authorized: false,
        workspaceClientId: safeHint || 'default',
        authMethod: 'header_invalid',
        hadInvalidToken: true,
        reason: 'Header X-MCP-Client-Id / Secret tidak cocok.',
      };
    }

    const xApiKey = req.headers['x-api-key'] as string | undefined;
    if (xApiKey) {
      const matchedWs = this.verifyBearerApiToken(xApiKey.trim(), safeHint);
      if (matchedWs) {
        return {
          authorized: true,
          workspaceClientId: safeHint || matchedWs,
          authMethod: 'x_api_key',
        };
      }
      return {
        authorized: false,
        workspaceClientId: safeHint || 'default',
        authMethod: 'apikey_invalid',
        hadInvalidToken: true,
        reason: 'Header x-api-key tidak valid.',
      };
    }

    return {
      authorized: false,
      workspaceClientId: safeHint || 'default',
      authMethod: 'none',
      hadInvalidToken: false,
      reason: 'Permintaan belum menyertakan token OAuth / Bearer (memicu handshake OAuth 2.0).',
    };
  }

  public async authenticateMcpRequestAsync(
    req: Request,
    pathWorkspaceId?: string
  ): Promise<{
    authorized: boolean;
    workspaceClientId: string;
    authMethod: string;
    hadInvalidToken?: boolean;
    reason?: string;
  }> {
    const syncAuth = this.authenticateMcpRequest(req, pathWorkspaceId);
    if (syncAuth.authorized || !getKvConfig()) {
      return syncAuth;
    }

    const hintClientId =
      pathWorkspaceId ||
      (req.query.clientId as string | undefined) ||
      (req.headers['x-client-id'] as string | undefined);
    const safeHint = hintClientId ? sanitizeClientId(hintClientId) : undefined;
    const authHeader = req.headers.authorization || '';

    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const matchedWs = await this.verifyBearerApiTokenAsync(token, safeHint);
        if (matchedWs) {
          return {
            authorized: true,
            workspaceClientId: safeHint || matchedWs,
            authMethod: 'api_token_bearer',
          };
        }
      }
    }

    if (authHeader.startsWith('Basic ')) {
      try {
        const decoded = Buffer.from(authHeader.slice(6).trim(), 'base64').toString('utf-8');
        const colonIdx = decoded.indexOf(':');
        if (colonIdx > 0) {
          const cid = decoded.slice(0, colonIdx);
          const csec = decoded.slice(colonIdx + 1);
          const client = await this.verifyOAuthClientSecretAsync(cid, csec, safeHint);
          if (client) {
            if (safeHint && client.workspaceClientId !== 'default' && client.workspaceClientId !== safeHint) {
              return {
                authorized: false,
                workspaceClientId: safeHint,
                authMethod: 'basic_workspace_mismatch',
                hadInvalidToken: true,
                reason: 'Kredensial Basic Auth milik perangkat/workspace berbeda.',
              };
            }
            return {
              authorized: true,
              workspaceClientId: safeHint || client.workspaceClientId,
              authMethod: 'oauth_basic',
            };
          }
        }
      } catch {}
    }

    const hCid = req.headers['x-mcp-client-id'] as string | undefined;
    const hSec = req.headers['x-mcp-client-secret'] as string | undefined;
    if (hCid && hSec) {
      const client = await this.verifyOAuthClientSecretAsync(hCid.trim(), hSec.trim(), safeHint);
      if (client) {
        if (safeHint && client.workspaceClientId !== 'default' && client.workspaceClientId !== safeHint) {
          return {
            authorized: false,
            workspaceClientId: safeHint,
            authMethod: 'header_workspace_mismatch',
            hadInvalidToken: true,
            reason: 'Header X-MCP-Client-Id milik perangkat/workspace berbeda.',
          };
        }
        return {
          authorized: true,
          workspaceClientId: safeHint || client.workspaceClientId,
          authMethod: 'header_client_secret',
        };
      }
    }

    const xApiKey = req.headers['x-api-key'] as string | undefined;
    if (xApiKey) {
      const matchedWs = await this.verifyBearerApiTokenAsync(xApiKey.trim(), safeHint);
      if (matchedWs) {
        return {
          authorized: true,
          workspaceClientId: safeHint || matchedWs,
          authMethod: 'x_api_key',
        };
      }
    }

    return syncAuth;
  }

  public recordActivity(entry: Omit<McpActivitySummary, 'id' | 'timestamp'>) {
    this.recentActivity.unshift({
      id: `mcp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      ...entry,
    });
    if (this.recentActivity.length > 50) {
      this.recentActivity = this.recentActivity.slice(0, 50);
    }
  }

  public getRecentActivity(workspaceClientId: string): McpActivitySummary[] {
    const safeId = sanitizeClientId(workspaceClientId);
    return this.recentActivity
      .filter((a) => (safeId === 'default' ? a.workspaceClientId === 'default' : a.workspaceClientId === safeId))
      .slice(0, 20);
  }
}

export const mcpService = new McpService();
