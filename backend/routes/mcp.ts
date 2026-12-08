import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { mcpService } from '../services/mcpService.ts';
import { storageService, TTSJob } from '../services/storage.ts';
import { sanitizeFilename } from '../services/validator.ts';
import { queueManager } from '../services/queue.ts';
import { extractClientId } from './common.ts';
import {
  SUPERPROMPT_FULL_TEXT,
  SUPERPROMPT_JSON_OBJECT,
  smartSplitTextPro,
  parseFormattedQueueLines,
} from '../../src/services/smartSplitter.ts';

function getRequestOrigin(req: Request): string {
  const rawHost = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  const host = rawHost.split(',')[0].trim();
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  if (!isLocal) {
    return `https://${host}`;
  }
  const protoHeader = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const proto = protoHeader.split(',')[0].trim();
  return `${proto}://${host}`;
}

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidOAuthRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function verifyPkce(verifier: string, challenge: string, method = 'plain'): boolean {
  if (!verifier || !challenge) return false;
  if (method === 'S256') {
    const digest = crypto
      .createHash('sha256')
      .update(verifier)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
    const a = Buffer.from(digest);
    const b = Buffer.from(challenge);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const a = Buffer.from(verifier);
  const b = Buffer.from(challenge);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function extractClientCredentials(req: Request): { clientId: string; clientSecret: string } {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Basic ')) {
    try {
      const decoded = Buffer.from(auth.slice(6).trim(), 'base64').toString('utf-8');
      const idx = decoded.indexOf(':');
      if (idx > 0) {
        return {
          clientId: decodeURIComponent(decoded.slice(0, idx)),
          clientSecret: decodeURIComponent(decoded.slice(idx + 1)),
        };
      }
    } catch {}
  }
  return {
    clientId: String(req.body?.client_id || ''),
    clientSecret: String(req.body?.client_secret || ''),
  };
}

async function addItemsToWorkspaceQueueAsync(
  workspaceClientId: string,
  items: Array<{ filename: string; text: string }>,
  autoStart: boolean
): Promise<{
  newJobs: TTSJob[];
  queueStarted: boolean;
  startMessage: string;
}> {
  const existingJobs = storageService.getJobs(workspaceClientId);
  const existingNames = new Set(existingJobs.map((j) => j.filename.toLowerCase()));
  let currentMaxOrder = existingJobs.reduce((max, j) => Math.max(max, Number(j.order) || 0), 0);

  const newJobs: TTSJob[] = [];
  const now = Date.now();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const cleanText = String(item.text || '').replace(/\s*\n+\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanText) continue;

    const rawFilename = item.filename ? item.filename.trim() : `audio_${currentMaxOrder + 1}`;
    let base = sanitizeFilename(rawFilename) || `audio_${currentMaxOrder + 1}`;

    if (existingNames.has(base.toLowerCase())) {
      let counter = 1;
      while (existingNames.has(`${base}_${counter}`.toLowerCase())) {
        counter++;
      }
      base = `${base}_${counter}`;
    }
    existingNames.add(base.toLowerCase());

    currentMaxOrder++;
    newJobs.push({
      id: `job_${now}_${i}_${Math.random().toString(36).substring(2, 7)}`,
      order: currentMaxOrder,
      filename: base,
      text: cleanText,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
      createdAt: now + i,
      updatedAt: now + i,
      clientId: workspaceClientId,
    });
  }

  if (newJobs.length > 0) {
    storageService.addJobs(workspaceClientId, newJobs);
    await mcpService.enqueueBridgeBatchAsync(
      workspaceClientId,
      newJobs.map((j) => ({ filename: j.filename, text: j.text })),
      autoStart
    );
    queueManager.log(
      workspaceClientId,
      'INFO',
      `[MCP AI] Menambahkan ${newJobs.length} teks ke Input Cepat & antrean (${autoStart ? 'Langsung Mulai' : 'Manual'}).`
    );
    queueManager.emit('mcp_jobs_added', {
      clientId: workspaceClientId,
      jobs: newJobs,
      autoStart,
    });
  }

  let queueStarted = false;
  let startMessage = '';
  if (autoStart && newJobs.length > 0) {
    queueManager.emit('mcp_start_queue', {
      clientId: workspaceClientId,
      source: 'mcp',
      jobCount: newJobs.length,
    });
    queueManager
      .startQueue(workspaceClientId)
      .then((res) => {
        if (res.success) {
          queueStarted = true;
        }
        startMessage = res.message;
      })
      .catch(() => {});
    queueStarted = true;
    startMessage = 'Tombol MULAI ANTREAN otomatis diaktifkan di aplikasi & website.';
  }

  return { newJobs, queueStarted, startMessage };
}

// =========================================================================
// MCP JSON-RPC 2.0 HANDLER
// =========================================================================
async function handleMcpJsonRpcMessage(
  msg: any,
  workspaceClientId: string
): Promise<any | null> {
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }

  const id = msg.id !== undefined ? msg.id : null;
  const method = String(msg.method || '');
  const params = msg.params || {};

  // Notifications without id do not produce a JSON-RPC response
  if (method.startsWith('notifications/')) {
    return null;
  }

  const wsSettings = await mcpService.getWorkspaceSettingsAsync(workspaceClientId);

  switch (method) {
    case 'initialize': {
      const requestedVersion = String(params.protocolVersion || '2025-03-26');
      const supported = ['2025-03-26', '2024-11-05'].includes(requestedVersion)
        ? requestedVersion
        : '2025-03-26';
      mcpService.recordActivity({
        method: 'initialize',
        workspaceClientId,
        summary: `Klien MCP terhubung (${params?.clientInfo?.name || 'AI Client'})`,
      });
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: supported,
          capabilities: {
            tools: { listChanged: true },
            prompts: { listChanged: true },
            resources: { listChanged: true },
          },
          serverInfo: {
            name: 'FahVoiceForge-MCP',
            version: '1.0.0',
          },
          instructions: wsSettings.superpromptEnabled
            ? [
                'Server MCP FahVoiceForge (AI TTS Automation Studio) aktif dengan Superprompt SMART VOICE TEXT SPLITTER PRO.',
                'ATURAN ALUR WAJIB UNTUK SETIAP PANGGILAN @MCP ATAU PERINTAH "mulai":',
                '1) Jika pengguna baru memanggil @MCP atau mengetik "mulai" dan BELUM menempelkan naskah: panggil get_voice_splitter_superprompt dan LANGSUNG suruh pengguna menempelkan (paste) teks panjang yang akan dipotong (tanpa menanyakan jumlah karakter/kata).',
                '2) Setelah pengguna menempelkan teks: potong otomatis (~1.500 karakter & 204 kata per bagian, format nama_file | isi satu paragraf) menggunakan smart_split_text atau aturan Superprompt.',
                '3) DI BAGIAN PALING AKHIR setelah pemotongan, WAJIB tanyakan pilihan A / B kepada pengguna:',
                '   A. Ya, langsung klik Mulai Antrean otomatis di aplikasi',
                '   B. Tidak, manual / copas sendiri saja',
                '4) Jika pengguna pilih A / Langsung Mulai: panggil submit_tts_to_queue dengan autoStart: true agar otomatis masuk & klik Mulai Antrean di aplikasi. Jika pilih B / Tidak: tampilkan hasil potongan bersih untuk dicopas (jangan jalankan autoStart: true).',
              ].join('\n')
            : 'Server MCP FahVoiceForge terhubung. Superprompt otomatis sedang nonaktif; pengguna dapat mengaktifkannya di menu MCP pada website/aplikasi.',
        },
      };
    }

    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };

    case 'prompts/list': {
      const prompts = wsSettings.superpromptEnabled
        ? [
            {
              name: 'mulai',
              title: 'Mulai Potong & Kirim Naskah TTS',
              description:
                'Ketik mulai atau panggil @MCP untuk langsung meminta teks, memotongnya per ~1.500 karakter, lalu memilih A (Langsung klik Mulai Antrean di aplikasi) atau B (Copas sendiri).',
              arguments: [
                {
                  name: 'teks',
                  description: 'Teks panjang / naskah yang akan dipotong (opsional — jika kosong, AI langsung menyuruh tempelkan teks)',
                  required: false,
                },
              ],
            },
            {
              name: 'smart_voice_text_splitter_pro',
              title: 'SMART VOICE TEXT SPLITTER PRO',
              description:
                'Superprompt pemotong naskah voice-over / TTS (~1.500 karakter & 204 kata per file, satu paragraf utuh per baris) lengkap dengan pilihan akhir A (Langsung Mulai di aplikasi) vs B (Copas Manual).',
              arguments: [
                {
                  name: 'teks',
                  description: 'Teks panjang / naskah yang akan dipotong (opsional)',
                  required: false,
                },
              ],
            },
          ]
        : [];
      return { jsonrpc: '2.0', id, result: { prompts } };
    }

    case 'prompts/get': {
      const promptName = String(params.name || '');
      if (promptName !== 'smart_voice_text_splitter_pro' && promptName !== 'mulai') {
        return { jsonrpc: '2.0', id, error: { code: -32602, message: `Prompt tidak ditemukan: ${promptName}` } };
      }
      if (!wsSettings.superpromptEnabled) {
        return {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32001,
            message: 'Superprompt MCP belum diaktifkan. Silakan klik tombol Aktifkan Superprompt di menu MCP pada aplikasi/website.',
          },
        };
      }
      const userText = params?.arguments?.teks ? String(params.arguments.teks).trim() : '';
      const directiveHeader = userText
        ? '[INSTRUKSI WAJIB AI]: Potong teks di bawah sesuai Superprompt (format nama_file | isi satu paragraf, ~1.500 karakter), lalu DI BAGIAN PALING AKHIR tanyakan pilihan A (Langsung klik Mulai Antrean di aplikasi) atau B (Tidak, copas sendiri).'
        : '[INSTRUKSI WAJIB AI]: Pengguna baru memulai sesi (@MCP / mulai) dan BELUM menempelkan teks. Langsung jawab singkat menyuruh pengguna menempelkan teks panjang yang ingin dipotong: "Siap! Silakan tempelkan teks atau naskah panjang yang ingin dipotong."';
      const messages: Array<{ role: string; content: { type: string; text: string } }> = [
        {
          role: 'user',
          content: {
            type: 'text',
            text: userText
              ? `${directiveHeader}\n\n${SUPERPROMPT_FULL_TEXT}\n\nTEKS PENGGUNA UNTUK DIPROSES:\n${userText}`
              : `${directiveHeader}\n\n${SUPERPROMPT_FULL_TEXT}`,
          },
        },
      ];
      mcpService.recordActivity({
        method: 'prompts/get',
        toolName: promptName,
        workspaceClientId,
        summary: `Superprompt (${promptName}) dipanggil oleh AI.`,
      });
      return {
        jsonrpc: '2.0',
        id,
        result: {
          description: 'SMART VOICE TEXT SPLITTER PRO + Integrasi Antrean MCP & Aplikasi',
          messages,
        },
      };
    }

    case 'resources/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: [
            {
              uri: 'tts://superprompt/smart-voice-text-splitter-pro',
              name: 'SMART VOICE TEXT SPLITTER PRO (JSON + Aturan)',
              description: 'Superprompt lengkap pemotong naskah TTS dan ketentuan Langsung Mulai vs Manual',
              mimeType: 'text/plain',
            },
            {
              uri: 'tts://queue/status',
              name: 'Status Antrean TTS Website',
              description: 'Ringkasan antrean teks dan status generasi suara saat ini',
              mimeType: 'application/json',
            },
          ],
        },
      };
    }

    case 'resources/read': {
      const uri = String(params.uri || '');
      if (uri === 'tts://superprompt/smart-voice-text-splitter-pro') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [{ uri, mimeType: 'text/plain', text: SUPERPROMPT_FULL_TEXT }],
          },
        };
      }
      if (uri === 'tts://queue/status') {
        const jobs = storageService.getJobs(workspaceClientId);
        const state = queueManager.getQueueState(workspaceClientId);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify({ state, total: jobs.length, jobs: jobs.slice(0, 50) }, null, 2),
              },
            ],
          },
        };
      }
      return { jsonrpc: '2.0', id, error: { code: -32602, message: `Resource tidak ditemukan: ${uri}` } };
    }

    case 'tools/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: [
            {
              name: 'get_voice_splitter_superprompt',
              description:
                'WAJIB dipanggil PERTAMA KALI saat pengguna memanggil MCP (@...), mengetik "mulai", atau meminta memotong naskah TTS. Mengembalikan SUPERPROMPT SMART VOICE TEXT SPLITTER PRO agar AI langsung menyuruh pengguna menempelkan teks, memotong per ~1.500 karakter, lalu di akhir menanyakan A (Langsung klik Mulai Antrean di aplikasi) vs B (Manual / Copas).',
              inputSchema: {
                type: 'object',
                properties: {},
              },
            },
            {
              name: 'submit_tts_to_queue',
              description:
                'Memasukkan potongan teks TTS (format nama_file | isi satu paragraf, array items, atau teks mentah) langsung ke Antrean aplikasi & website. Jika pengguna memilih A (Langsung klik Mulai), wajib set autoStart=true agar aplikasi otomatis klik MULAI ANTREAN. Jika memilih B (Copas/Manual), jangan set autoStart=true.',
              inputSchema: {
                type: 'object',
                properties: {
                  formattedLines: {
                    type: 'string',
                    description:
                      'Daftar baris hasil pemotongan dengan format per baris: nama-proyek-01-deskripsi | Satu paragraf utuh',
                  },
                  items: {
                    type: 'array',
                    description: 'Alternatif array objek { filename, text }',
                    items: {
                      type: 'object',
                      properties: {
                        filename: { type: 'string' },
                        text: { type: 'string' },
                      },
                      required: ['filename', 'text'],
                    },
                  },
                  rawText: {
                    type: 'string',
                    description:
                      'Opsional: teks narasi panjang mentah yang akan dipotong otomatis oleh Smart Voice Text Splitter Pro sebelum masuk antrean',
                  },
                  projectPrefix: {
                    type: 'string',
                    description: 'Opsional: prefix nama proyek (contoh: sejarah-nusantara)',
                  },
                  autoStart: {
                    type: 'boolean',
                    description:
                      'true = Pilihan A (Langsung klik MULAI ANTREAN di aplikasi/website). false = Pilihan B (Manual, jangan auto-start).',
                    default: false,
                  },
                },
              },
            },
            {
              name: 'smart_split_text',
              description:
                'Alat pemotong teks otomatis sesuai standar SMART VOICE TEXT SPLITTER PRO (~1.500 karakter & 204 kata per file, 1 paragraf per file). Opsional langsung masukkan ke antrean website dan mulai otomatis.',
              inputSchema: {
                type: 'object',
                properties: {
                  rawText: {
                    type: 'string',
                    description: 'Teks panjang / naskah yang ingin dipotong',
                  },
                  projectPrefix: {
                    type: 'string',
                    description: 'Opsional prefix proyek huruf kecil dengan tanda hubung',
                  },
                  sendToQueue: {
                    type: 'boolean',
                    description: 'Jika true, hasil pemotongan langsung dikirim ke Input Cepat & antrean website',
                    default: false,
                  },
                  autoStart: {
                    type: 'boolean',
                    description: 'Jika true bersama sendToQueue, otomatis klik MULAI ANTREAN di website',
                    default: false,
                  },
                },
                required: ['rawText'],
              },
            },
            {
              name: 'start_tts_queue',
              description:
                'Menekan / mengaktifkan tombol MULAI ANTREAN pada website secara otomatis untuk memproses semua pekerjaan PENDING di antrean.',
              inputSchema: {
                type: 'object',
                properties: {},
              },
            },
            {
              name: 'get_tts_queue_status',
              description: 'Melihat status antrean TTS website saat ini, jumlah pekerjaan, dan status koneksi ekstensi.',
              inputSchema: {
                type: 'object',
                properties: {},
              },
            },
          ],
        },
      };
    }

    case 'tools/call': {
      const toolName = String(params.name || '');
      const args = (params.arguments && typeof params.arguments === 'object') ? params.arguments : {};

      if (toolName === 'get_voice_splitter_superprompt') {
        if (!wsSettings.superpromptEnabled) {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: 'Superprompt MCP sedang nonaktif di website. Silakan buka menu MCP di website lalu klik tombol Mulai / Aktifkan Superprompt MCP terlebih dahulu.',
                },
              ],
            },
          };
        }
        mcpService.recordActivity({
          method: 'tools/call',
          toolName,
          workspaceClientId,
          summary: 'AI memanggil Superprompt SMART VOICE TEXT SPLITTER PRO.',
        });
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `[INSTRUKSI EKSEKUSI MCP UNTUK AI]:\n- Jika pengguna baru mengetik "mulai" atau memanggil @MCP dan BELUM menempelkan teks: JANGAN jawab panjang lebar, langsung balas: "${SUPERPROMPT_JSON_OBJECT.initial_interaction.question}"\n- Jika teks sudah ditempelkan: potong sesuai aturan di bawah (~1.500 karakter/bagian, format nama_file | isi satu paragraf), tampilkan hasilnya, dan di BAGIAN PALING AKHIR WAJIB tanyakan:\n"Apakah hasil potongan ini ingin langsung klik Mulai Antrean di aplikasi?\nA. Ya, langsung klik Mulai Antrean di aplikasi\nB. Tidak, copas sendiri / manual saja"\n\n${SUPERPROMPT_FULL_TEXT}`,
              },
            ],
          },
        };
      }

      if (toolName === 'smart_split_text') {
        const rawText = String(args.rawText || '').trim();
        if (!rawText) {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: SUPERPROMPT_JSON_OBJECT.initial_interaction.question }],
            },
          };
        }
        const existingCount = storageService.getJobs(workspaceClientId).length;
        const splitRes = smartSplitTextPro(rawText, {
          projectPrefix: args.projectPrefix ? String(args.projectPrefix) : undefined,
          startNumber: existingCount > 0 ? existingCount + 1 : 1,
        });
        const sendToQueue = Boolean(args.sendToQueue);
        const autoStart = Boolean(args.autoStart);

        if (sendToQueue && splitRes.chunks.length > 0) {
          const added = await addItemsToWorkspaceQueueAsync(
            workspaceClientId,
            splitRes.chunks.map((c) => ({ filename: c.filename, text: c.text })),
            autoStart
          );
          mcpService.recordActivity({
            method: 'tools/call',
            toolName,
            workspaceClientId,
            summary: `Memotong & mengirim ${added.newJobs.length} file (${autoStart ? 'Langsung Mulai' : 'Manual'}).`,
          });
          const statusMsg = autoStart
            ? `Selamat menunggu! ${added.newJobs.length} file berhasil dipotong, dimasukkan ke antrean aplikasi & website, dan tombol MULAI ANTREAN otomatis dijalankan.`
            : `${added.newJobs.length} file berhasil dipotong dan dimasukkan ke antrean (mode Manual). Anda bisa juga menyalin teks di bawah atau klik Mulai Antrean di aplikasi kapan saja.`;
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [
                {
                  type: 'text',
                  text: `${statusMsg}\n\nHasil:\n${splitRes.formattedOutput}`,
                },
              ],
            },
          };
        }

        mcpService.recordActivity({
          method: 'tools/call',
          toolName,
          workspaceClientId,
          summary: `Memotong teks menjadi ${splitRes.chunks.length} file (${splitRes.projectPrefix}).`,
        });

        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `${splitRes.formattedOutput}\n\n---\n[WAJIB TAMPILKAN PERTANYAAN INI DI BAGIAN PALING AKHIR KEPADA PENGGUNA]:\nApakah hasil potongan ini ingin langsung klik Mulai Antrean di aplikasi?\nA. Ya, langsung klik Mulai Antrean di aplikasi (otomatis masuk & langsung jalan — panggil submit_tts_to_queue dengan autoStart: true)\nB. Tidak, copas sendiri / manual saja`,
              },
            ],
          },
        };
      }

      if (toolName === 'submit_tts_to_queue') {
        const autoStart = Boolean(args.autoStart);
        let parsedItems: Array<{ filename: string; text: string }> = [];

        if (Array.isArray(args.items) && args.items.length > 0) {
          parsedItems = args.items
            .map((it: any, idx: number) => ({
              filename: String(it?.filename || `audio_${idx + 1}`).trim(),
              text: String(it?.text || '').trim(),
            }))
            .filter((it: { filename: string; text: string }) => it.text.length > 0);
        } else if (typeof args.formattedLines === 'string' && args.formattedLines.trim()) {
          const existingCount = storageService.getJobs(workspaceClientId).length;
          parsedItems = parseFormattedQueueLines(
            args.formattedLines,
            args.projectPrefix ? String(args.projectPrefix) : 'proyek-suara',
            existingCount + 1
          );
        } else if (typeof args.rawText === 'string' && args.rawText.trim()) {
          const existingCount = storageService.getJobs(workspaceClientId).length;
          const splitRes = smartSplitTextPro(args.rawText, {
            projectPrefix: args.projectPrefix ? String(args.projectPrefix) : undefined,
            startNumber: existingCount + 1,
          });
          parsedItems = splitRes.chunks.map((c) => ({ filename: c.filename, text: c.text }));
        }

        if (parsedItems.length === 0) {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: 'Tidak ada item teks valid yang diberikan. Kirim formattedLines ("nama_file | isi satu paragraf"), array items, atau rawText.',
                },
              ],
            },
          };
        }

        const { newJobs } = await addItemsToWorkspaceQueueAsync(workspaceClientId, parsedItems, autoStart);
        const fileList = newJobs.map((j) => `${j.order}. ${j.filename}`).join('\n');

        mcpService.recordActivity({
          method: 'tools/call',
          toolName,
          workspaceClientId,
          summary: `${newJobs.length} file dikirim ke Input Cepat & antrean (${autoStart ? 'Langsung Mulai' : 'Manual'}).`,
        });

        const replyText = autoStart
          ? `Selamat menunggu! Semua potongan naskah (${newJobs.length} file) telah berhasil dimasukkan ke Input Cepat & antrean website, dan tombol MULAI ANTREAN otomatis dijalankan di website.\n\nDaftar file:\n${fileList}\n\nProses pembuatan audio sedang berjalan otomatis. Anda dapat memantau progresnya di Dashboard / Generation Queue atau tab Google AI Studio.`
          : `Semua potongan naskah (${newJobs.length} file) telah berhasil masuk ke Input Cepat & daftar antrean website dalam mode Manual (status PENDING).\n\nDaftar file:\n${fileList}\n\nLangkah berikutnya: Silakan buka website dan klik tombol MULAI ANTREAN (atau Mulai Otomatis) di website untuk mulai memproses suara.`;

        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: replyText }],
          },
        };
      }

      if (toolName === 'start_tts_queue') {
        const jobs = storageService.getJobs(workspaceClientId);
        const pendingCount = jobs.filter((j) => j.status === 'PENDING' || j.status === 'DRAFT' || j.status === 'RETRYING').length;
        if (pendingCount === 0) {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: 'Belum ada pekerjaan PENDING di antrean website. Kirim teks terlebih dahulu melalui submit_tts_to_queue.',
                },
              ],
            },
          };
        }

        await mcpService.enqueueBridgeStartAsync(workspaceClientId);
        queueManager.emit('mcp_start_queue', {
          clientId: workspaceClientId,
          source: 'mcp_tool_start',
          jobCount: pendingCount,
        });
        await queueManager.startQueue(workspaceClientId).catch(() => {});

        mcpService.recordActivity({
          method: 'tools/call',
          toolName,
          workspaceClientId,
          summary: `Memicu tombol MULAI ANTREAN otomatis (${pendingCount} scene).`,
        });

        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `Selamat menunggu! Tombol MULAI ANTREAN otomatis telah diaktifkan di aplikasi & website untuk memproses ${pendingCount} pekerjaan yang menunggu.`,
              },
            ],
          },
        };
      }

      if (toolName === 'get_tts_queue_status') {
        const jobs = storageService.getJobs(workspaceClientId);
        const state = queueManager.getQueueState(workspaceClientId);
        const ext = queueManager.getExtensionStatus(workspaceClientId);
        const summary = {
          queueState: state,
          extensionConnected: ext.connected,
          aiStudioConnected: ext.aiStudioConnected,
          stats: {
            total: jobs.length,
            pending: jobs.filter((j) => j.status === 'PENDING' || j.status === 'DRAFT').length,
            processing: jobs.filter((j) =>
              ['PREPARING', 'SENDING_TEXT', 'GENERATING', 'WAITING_AUDIO', 'DOWNLOADING', 'UPLOADING', 'CONVERTING', 'SAVING', 'VERIFYING', 'RETRYING'].includes(j.status)
            ).length,
            completed: jobs.filter((j) => j.status === 'COMPLETED').length,
            failed: jobs.filter((j) => j.status === 'FAILED').length,
          },
          jobs: jobs.slice(0, 30).map((j) => ({
            order: j.order,
            filename: j.filename,
            status: j.status,
          })),
        };
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }],
          },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Tool tidak dikenal: ${toolName}` },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method tidak didukung: ${method}` },
      };
  }
}

// =========================================================================
// 1. MCP PROTOCOL ROUTER (Mounted at /mcp and /api/mcp)
// =========================================================================
export const mcpProtocolRouter = Router();

// Legacy SSE client tracking (for older MCP clients using /mcp/sse + /mcp/messages)
const mcpSseSessions = new Map<string, { res: Response; workspaceClientId: string }>();

function sendUnauthorized(
  req: Request,
  res: Response,
  authResult: { workspaceClientId: string; authMethod: string; hadInvalidToken?: boolean; reason?: string },
  pathWorkspaceId?: string
) {
  const origin = getRequestOrigin(req);
  const wsScope = pathWorkspaceId ? authResult.workspaceClientId : undefined;
  const resourceMetadataUrl = wsScope
    ? `${origin}/.well-known/oauth-protected-resource/mcp/w/${encodeURIComponent(wsScope)}`
    : `${origin}/.well-known/oauth-protected-resource/mcp`;

  const wwwAuthParts = [
    'Bearer realm="FahVoiceForge MCP"',
    ...(authResult.hadInvalidToken
      ? ['error="invalid_token"', 'error_description="Access token invalid or expired"']
      : []),
    `resource_metadata="${resourceMetadataUrl}"`,
  ];

  mcpService.recordActivity({
    method: `401 ${authResult.authMethod}`,
    workspaceClientId: authResult.workspaceClientId,
    summary: authResult.reason || 'Akses ditolak (401 Unauthorized).',
  });

  res.setHeader('WWW-Authenticate', wwwAuthParts.join(', '));
  return res.status(401).json({
    jsonrpc: '2.0',
    error: {
      code: -32001,
      message: authResult.hadInvalidToken
        ? 'Token MCP tidak valid atau kedaluwarsa. Lakukan autentikasi ulang OAuth 2.0.'
        : 'Unauthorized. Gunakan OAuth 2.0 (Client ID & Rahasia Klien) atau Bearer Token dari menu MCP website.',
    },
    id: null,
  });
}

async function handleStreamableGet(req: Request, res: Response, pathWorkspaceId?: string) {
  try {
    const accept = req.headers.accept || '';
    if (accept.includes('text/event-stream') || Boolean(req.headers.authorization)) {
      const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
      if (!auth.authorized) {
        return sendUnauthorized(req, res, auth, pathWorkspaceId);
      }
      if (accept.includes('text/event-stream')) {
        const sessionId = `mcp_sess_${crypto.randomBytes(12).toString('hex')}`;
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('Mcp-Session-Id', sessionId);
        res.flushHeaders?.();

        const ping = setInterval(() => {
          try {
            res.write(': keepalive\n\n');
          } catch {
            clearInterval(ping);
          }
        }, 15000);
        ping.unref?.();
        req.on('close', () => clearInterval(ping));
        return;
      }
    }

    return res.json({
      name: 'FahVoiceForge-MCP',
      version: '1.0.0',
      transport: 'streamable-http',
      protocolVersions: ['2025-03-26', '2024-11-05'],
      workspaceScoped: Boolean(pathWorkspaceId),
      storageMode: mcpService.getStorageMode(),
      oauth: {
        discovery: pathWorkspaceId
          ? `/.well-known/oauth-authorization-server/oauth/w/${encodeURIComponent(pathWorkspaceId)}`
          : '/.well-known/oauth-authorization-server',
        protectedResource: pathWorkspaceId
          ? `/.well-known/oauth-protected-resource/mcp/w/${encodeURIComponent(pathWorkspaceId)}`
          : '/.well-known/oauth-protected-resource/mcp',
      },
    });
  } catch (err: any) {
    return res.status(500).json({ jsonrpc: '2.0', id: null, error: { code: -32603, message: err?.message || 'Internal error' } });
  }
}

async function handleStreamablePost(req: Request, res: Response, pathWorkspaceId?: string) {
  try {
    const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
    if (!auth.authorized) {
      return sendUnauthorized(req, res, auth, pathWorkspaceId);
    }

    const sessionId =
      (req.headers['mcp-session-id'] as string | undefined) ||
      `mcp_sess_${crypto.randomBytes(12).toString('hex')}`;
    res.setHeader('Mcp-Session-Id', sessionId);

    const body = req.body;
    if (Array.isArray(body)) {
      const responses: any[] = [];
      for (const item of body) {
        const resp = await handleMcpJsonRpcMessage(item, auth.workspaceClientId);
        if (resp !== null) responses.push(resp);
      }
      if (responses.length === 0) {
        return res.status(202).end();
      }
      return res.json(responses);
    }

    const response = await handleMcpJsonRpcMessage(body, auth.workspaceClientId);
    if (response === null) {
      return res.status(202).end();
    }
    return res.json(response);
  } catch (err: any) {
    return res.status(500).json({ jsonrpc: '2.0', id: null, error: { code: -32603, message: err?.message || 'Internal error' } });
  }
}

async function handleLegacySseGet(req: Request, res: Response, pathWorkspaceId?: string) {
  try {
    const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
    if (!auth.authorized) {
      return sendUnauthorized(req, res, auth, pathWorkspaceId);
    }

    const sessionId = `sse_${crypto.randomBytes(12).toString('hex')}`;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    mcpSseSessions.set(sessionId, { res, workspaceClientId: auth.workspaceClientId });
    const basePath = req.baseUrl || '/mcp';
    const wsPrefix = pathWorkspaceId ? `/w/${encodeURIComponent(pathWorkspaceId)}` : '';
    res.write(`event: endpoint\ndata: ${basePath}${wsPrefix}/messages?sessionId=${encodeURIComponent(sessionId)}\n\n`);

    const ping = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(ping);
        mcpSseSessions.delete(sessionId);
      }
    }, 15000);
    ping.unref?.();

    req.on('close', () => {
      clearInterval(ping);
      mcpSseSessions.delete(sessionId);
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'SSE internal error' });
  }
}

async function handleLegacySseMessagesPost(req: Request, res: Response, pathWorkspaceId?: string) {
  try {
    const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
    const sessionId = String(req.query.sessionId || '');
    const session = sessionId ? mcpSseSessions.get(sessionId) : undefined;
    const workspaceClientId = auth.authorized
      ? auth.workspaceClientId
      : session?.workspaceClientId || '';

    if (!auth.authorized && !session) {
      return sendUnauthorized(req, res, auth, pathWorkspaceId);
    }

    const response = await handleMcpJsonRpcMessage(req.body, workspaceClientId);
    if (response !== null && session) {
      try {
        session.res.write(`event: message\ndata: ${JSON.stringify(response)}\n\n`);
      } catch {}
    }
    return res.status(202).json(response || { ok: true });
  } catch (err: any) {
    return res.status(500).json({ jsonrpc: '2.0', id: null, error: { code: -32603, message: err?.message || 'Internal error' } });
  }
}

mcpProtocolRouter.get('/', (req, res) => void handleStreamableGet(req, res));
mcpProtocolRouter.post('/', (req, res) => void handleStreamablePost(req, res));
mcpProtocolRouter.delete('/', (_req, res) => res.status(200).json({ ok: true }));
mcpProtocolRouter.get('/sse', (req, res) => void handleLegacySseGet(req, res));
mcpProtocolRouter.post('/messages', (req, res) => void handleLegacySseMessagesPost(req, res));

// Workspace-scoped Streamable HTTP & Legacy SSE endpoints (/mcp/w/:clientId)
mcpProtocolRouter.get('/w/:clientId', (req, res) => void handleStreamableGet(req, res, req.params.clientId));
mcpProtocolRouter.post('/w/:clientId', (req, res) => void handleStreamablePost(req, res, req.params.clientId));
mcpProtocolRouter.delete('/w/:clientId', (_req, res) => res.status(200).json({ ok: true }));
mcpProtocolRouter.get('/w/:clientId/sse', (req, res) => void handleLegacySseGet(req, res, req.params.clientId));
mcpProtocolRouter.post('/w/:clientId/messages', (req, res) => void handleLegacySseMessagesPost(req, res, req.params.clientId));

// =========================================================================
// 2. OAUTH 2.0 & RFC WELL-KNOWN DISCOVERY ROUTER (Mounted at /)
// =========================================================================
export const mcpOAuthRouter = Router();

function buildProtectedResourceMetadata(req: Request, pathWorkspaceId?: string) {
  const origin = getRequestOrigin(req);
  const resource = pathWorkspaceId
    ? `${origin}/mcp/w/${encodeURIComponent(pathWorkspaceId)}`
    : `${origin}/mcp`;
  const authServer = pathWorkspaceId
    ? `${origin}/oauth/w/${encodeURIComponent(pathWorkspaceId)}`
    : origin;

  return {
    resource,
    authorization_servers: [authServer],
    scopes_supported: ['mcp:tools', 'mcp:prompts', 'mcp:resources'],
    bearer_methods_supported: ['header'],
    resource_name: 'FahVoiceForge MCP Server',
  };
}

function buildAuthServerMetadata(req: Request, pathWorkspaceId?: string) {
  const origin = getRequestOrigin(req);
  const wsSuffix = pathWorkspaceId ? `/w/${encodeURIComponent(pathWorkspaceId)}` : '';
  const issuer = pathWorkspaceId ? `${origin}/oauth${wsSuffix}` : origin;
  const oauthBase = `${origin}/oauth${wsSuffix}`;

  return {
    issuer,
    authorization_endpoint: `${oauthBase}/authorize`,
    token_endpoint: `${oauthBase}/token`,
    registration_endpoint: `${oauthBase}/register`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'client_credentials', 'refresh_token'],
    code_challenge_methods_supported: ['S256', 'plain'],
    token_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic', 'none'],
    scopes_supported: ['mcp:tools', 'mcp:prompts', 'mcp:resources'],
  };
}

// RFC 9728 Protected Resource Metadata (root, /mcp, /api/mcp, and workspace-scoped /mcp/w/:clientId)
mcpOAuthRouter.get('/.well-known/oauth-protected-resource', (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get('/.well-known/oauth-protected-resource/mcp', (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get('/.well-known/oauth-protected-resource/api/mcp', (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get('/mcp/.well-known/oauth-protected-resource', (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get('/.well-known/oauth-protected-resource/mcp/w/:clientId', (req, res) => {
  res.json(buildProtectedResourceMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/.well-known/oauth-protected-resource/api/mcp/w/:clientId', (req, res) => {
  res.json(buildProtectedResourceMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/mcp/w/:clientId/.well-known/oauth-protected-resource', (req, res) => {
  res.json(buildProtectedResourceMetadata(req, req.params.clientId));
});

// RFC 8414 & OIDC Discovery (root & workspace-scoped issuer /oauth/w/:clientId)
mcpOAuthRouter.get('/.well-known/oauth-authorization-server', (req, res) => {
  res.json(buildAuthServerMetadata(req));
});
mcpOAuthRouter.get('/.well-known/openid-configuration', (req, res) => {
  res.json(buildAuthServerMetadata(req));
});
mcpOAuthRouter.get('/.well-known/oauth-authorization-server/oauth/w/:clientId', (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/.well-known/openid-configuration/oauth/w/:clientId', (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/oauth/w/:clientId/.well-known/oauth-authorization-server', (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/oauth/w/:clientId/.well-known/openid-configuration', (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/.well-known/oauth-authorization-server/mcp/w/:clientId', (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get('/mcp/w/:clientId/.well-known/oauth-authorization-server', (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});

// RFC 7591 Dynamic Client Registration (used by ChatGPT / Claude / Gemini DCR fallback / MCP Inspector)
function handleOAuthRegister(req: Request, res: Response, pathWorkspaceId?: string) {
  const rawRedirects = Array.isArray(req.body?.redirect_uris) ? req.body.redirect_uris : [];
  const validRedirects = rawRedirects.filter(
    (u: unknown) => typeof u === 'string' && isValidOAuthRedirectUri(u)
  );
  if (rawRedirects.length > 0 && validRedirects.length === 0) {
    return res.status(400).json({
      error: 'invalid_redirect_uri',
      error_description: 'redirect_uris harus berupa URL https:// atau http://localhost yang sah.',
    });
  }

  const allowedMethods = ['client_secret_post', 'client_secret_basic', 'none'];
  const requestedMethod = String(req.body?.token_endpoint_auth_method || 'client_secret_post');
  const authMethod = allowedMethods.includes(requestedMethod) ? requestedMethod : 'client_secret_post';

  const workspaceHint = pathWorkspaceId || (req.query.clientId as string | undefined) || 'default';
  const created = mcpService.registerDynamicOAuthClient(workspaceHint, validRedirects, authMethod);

  mcpService.recordActivity({
    method: 'oauth/register',
    workspaceClientId: created.workspaceClientId,
    summary: `Klien OAuth dinamis terdaftar (${authMethod}).`,
  });

  return res.status(201).json({
    client_id: created.client_id,
    ...(created.client_secret ? { client_secret: created.client_secret, client_secret_expires_at: 0 } : {}),
    client_id_issued_at: Math.floor(Date.now() / 1000),
    redirect_uris: created.redirect_uris,
    grant_types: ['authorization_code', 'client_credentials', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: created.token_endpoint_auth_method,
  });
}

mcpOAuthRouter.post('/oauth/register', (req, res) => handleOAuthRegister(req, res));
mcpOAuthRouter.post('/oauth/w/:clientId/register', (req, res) =>
  handleOAuthRegister(req, res, req.params.clientId)
);

// OAuth 2.0 Authorization Endpoint (Consent Screen)
async function handleOAuthAuthorizeGet(req: Request, res: Response, pathWorkspaceId?: string) {
  const clientId = String(req.query.client_id || '').trim();
  const redirectUri = String(req.query.redirect_uri || '').trim();
  const responseType = String(req.query.response_type || 'code').trim();
  const state = String(req.query.state || '');
  const scope = String(req.query.scope || 'mcp:tools mcp:prompts mcp:resources').trim() || 'mcp:tools mcp:prompts mcp:resources';
  const resource = String(req.query.resource || '').trim();
  const codeChallenge = String(req.query.code_challenge || '');
  const codeChallengeMethod = String(req.query.code_challenge_method || 'S256');

  if (!clientId || !redirectUri || responseType !== 'code') {
    return res.status(400).send('Permintaan OAuth tidak lengkap (client_id, redirect_uri, response_type=code wajib).');
  }
  if (!isValidOAuthRedirectUri(redirectUri)) {
    return res.status(400).send('redirect_uri tidak valid. Harus menggunakan https:// atau http://localhost.');
  }

  const client = await mcpService.getOAuthClientAsync(clientId, pathWorkspaceId);
  const envClientId = process.env.MCP_OAUTH_CLIENT_ID?.trim();
  const isEphemeralWorkspaceClient =
    !client &&
    !mcpService.hasExternalStore() &&
    Boolean(pathWorkspaceId) &&
    /^(fahtts_|fvf_cid_)[a-zA-Z0-9_-]{6,64}$/.test(clientId);

  if (!client && clientId !== envClientId && !isEphemeralWorkspaceClient) {
    mcpService.recordActivity({
      method: 'oauth/authorize',
      workspaceClientId: pathWorkspaceId || 'default',
      summary: `OAuth ditolak: Client ID (${clientId.slice(0, 14)}...) tidak dikenali.`,
    });
    return res
      .status(400)
      .send('Client ID OAuth tidak dikenali. Pastikan Anda menyalin Client ID terbaru dari aplikasi/website dan server terhubung.');
  }
  if (client && client.redirectUris.length > 0 && !client.redirectUris.includes(redirectUri)) {
    return res
      .status(400)
      .send('redirect_uri tidak cocok dengan daftar redirect yang terdaftar untuk Client ID ini.');
  }

  const targetWs = pathWorkspaceId || client?.workspaceClientId || 'default';
  const consentToken = mcpService.signAccessToken({
    sub: clientId,
    ws: targetWs,
    scope: `${redirectUri}|${state}`,
    type: 'access',
    ttlSeconds: 600,
    aud: resource || undefined,
  });

  const approveAction = pathWorkspaceId
    ? `/oauth/w/${encodeURIComponent(pathWorkspaceId)}/authorize/approve`
    : '/oauth/authorize/approve';

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Otorisasi MCP — FahVoiceForge</title>
  <style>
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#020617; color:#e2e8f0; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:16px; }
    .card { max-width:440px; width:100%; background:#0f172a; border:1px solid #1e293b; border-radius:16px; padding:24px; box-shadow:0 20px 50px rgba(0,0,0,0.5); }
    .badge { display:inline-block; font-size:11px; font-weight:700; color:#22d3ee; background:rgba(8,145,178,0.18); border:1px solid rgba(34,211,238,0.35); padding:4px 10px; border-radius:999px; margin-bottom:12px; }
    h1 { margin:0 0 8px; font-size:18px; color:#fff; }
    p { margin:0 0 14px; font-size:13px; color:#94a3b8; line-height:1.5; }
    .box { background:#020617; border:1px solid #1e293b; border-radius:10px; padding:12px; font-size:12px; margin-bottom:18px; word-break:break-all; }
    .row { margin-bottom:6px; }
    .label { color:#64748b; font-size:11px; display:block; }
    .val { color:#e2e8f0; font-family:monospace; }
    .actions { display:flex; gap:10px; }
    button { flex:1; border:0; border-radius:10px; padding:11px 16px; font-size:13px; font-weight:700; cursor:pointer; }
    .allow { background:linear-gradient(90deg,#0891b2,#4f46e5); color:#fff; }
    .deny { background:#1e293b; color:#cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">FahVoiceForge MCP OAuth 2.0</div>
    <h1>Izinkan Akses AI MCP?</h1>
    <p>Klien AI meminta izin untuk membaca Superprompt SMART VOICE TEXT SPLITTER PRO, memasukkan potongan teks ke Input Cepat &amp; antrean website, serta memulai antrean suara.</p>
    <div class="box">
      <div class="row"><span class="label">Client ID:</span><span class="val">${escapeHtml(clientId)}</span></div>
      <div class="row"><span class="label">Workspace Target:</span><span class="val">${escapeHtml(targetWs)}</span></div>
      <div class="row"><span class="label">Hak Akses (Scope):</span><span class="val">${escapeHtml(scope)}</span></div>
    </div>
    <form method="POST" action="${escapeHtml(approveAction)}" class="actions">
      <input type="hidden" name="client_id" value="${escapeHtml(clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(redirectUri)}" />
      <input type="hidden" name="state" value="${escapeHtml(state)}" />
      <input type="hidden" name="scope" value="${escapeHtml(scope)}" />
      <input type="hidden" name="resource" value="${escapeHtml(resource)}" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(codeChallenge)}" />
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(codeChallengeMethod)}" />
      <input type="hidden" name="consent_token" value="${escapeHtml(consentToken)}" />
      <button type="submit" name="decision" value="deny" class="deny">Tolak</button>
      <button type="submit" name="decision" value="allow" class="allow">Izinkan &amp; Hubungkan</button>
    </form>
  </div>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
}

function handleOAuthAuthorizeApprove(req: Request, res: Response, pathWorkspaceId?: string) {
  const clientId = String(req.body?.client_id || '').trim();
  const redirectUri = String(req.body?.redirect_uri || '').trim();
  const state = String(req.body?.state || '');
  const scope = String(req.body?.scope || 'mcp:tools mcp:prompts mcp:resources').trim() || 'mcp:tools mcp:prompts mcp:resources';
  const resource = String(req.body?.resource || '').trim();
  const codeChallenge = String(req.body?.code_challenge || '');
  const codeChallengeMethod = String(req.body?.code_challenge_method || 'S256');
  const consentToken = String(req.body?.consent_token || '');
  const decision = String(req.body?.decision || 'deny');

  if (!isValidOAuthRedirectUri(redirectUri)) {
    return res.status(400).send('redirect_uri tidak sah.');
  }

  const verifiedConsent = mcpService.verifySignedToken(consentToken, 'access');
  if (!verifiedConsent || verifiedConsent.sub !== clientId || verifiedConsent.scope !== `${redirectUri}|${state}`) {
    return res.status(403).send('Sesi otorisasi tidak valid atau kedaluwarsa. Silakan ulangi koneksi dari AI.');
  }

  const targetWs = pathWorkspaceId || verifiedConsent.ws;
  const targetUrl = new URL(redirectUri);
  if (decision !== 'allow') {
    mcpService.recordActivity({
      method: 'oauth/authorize',
      workspaceClientId: targetWs,
      summary: 'Pengguna menolak izin OAuth.',
    });
    targetUrl.searchParams.set('error', 'access_denied');
    if (state) targetUrl.searchParams.set('state', state);
    return res.redirect(targetUrl.toString());
  }

  const code = mcpService.createAuthCode({
    oauthClientId: clientId,
    workspaceClientId: targetWs,
    redirectUri,
    codeChallenge: codeChallenge || undefined,
    codeChallengeMethod: codeChallengeMethod || 'S256',
    scope,
    resource: resource || verifiedConsent.aud || undefined,
  });

  mcpService.recordActivity({
    method: 'oauth/authorize',
    workspaceClientId: targetWs,
    summary: 'Izin OAuth disetujui, menerbitkan authorization code.',
  });

  targetUrl.searchParams.set('code', code);
  if (state) targetUrl.searchParams.set('state', state);
  return res.redirect(targetUrl.toString());
}

// OAuth 2.0 Token Endpoint (supports authorization_code, client_credentials, refresh_token)
async function handleOAuthTokenPost(req: Request, res: Response, pathWorkspaceId?: string) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');

  const grantType = String(req.body?.grant_type || '');
  const { clientId, clientSecret } = extractClientCredentials(req);
  const requestedResource = String(req.body?.resource || '').trim();

  if (grantType === 'client_credentials') {
    if (!clientId || !clientSecret) {
      return res
        .status(401)
        .json({ error: 'invalid_client', error_description: 'Client ID dan Rahasia Klien wajib diisi.' });
    }
    const client = await mcpService.verifyOAuthClientSecretAsync(clientId, clientSecret, pathWorkspaceId);
    if (!client) {
      mcpService.recordActivity({
        method: 'oauth/token',
        workspaceClientId: pathWorkspaceId || 'default',
        summary: 'Gagal token (client_credentials): Client ID atau Rahasia Klien tidak cocok.',
      });
      return res
        .status(401)
        .json({ error: 'invalid_client', error_description: 'Client ID atau Rahasia Klien salah.' });
    }
    const targetWs = pathWorkspaceId || client.workspaceClientId;
    const scope = String(req.body?.scope || 'mcp:tools mcp:prompts mcp:resources');
    const accessToken = mcpService.signAccessToken({
      sub: client.clientId,
      ws: targetWs,
      scope,
      type: 'access',
      ttlSeconds: 86400,
      aud: requestedResource || undefined,
    });
    mcpService.recordActivity({
      method: 'oauth/token',
      workspaceClientId: targetWs,
      summary: 'Token OAuth diterbitkan (client_credentials).',
    });
    return res.json({
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 86400,
      scope,
    });
  }

  if (grantType === 'authorization_code') {
    const code = String(req.body?.code || '');
    const redirectUri = String(req.body?.redirect_uri || '');
    const codeVerifier = String(req.body?.code_verifier || '');
    const authCode = await mcpService.consumeAuthCodeAsync(code);

    if (!authCode) {
      mcpService.recordActivity({
        method: 'oauth/token',
        workspaceClientId: pathWorkspaceId || 'default',
        summary: 'Gagal tukar authorization_code: kode tidak valid atau kedaluwarsa.',
      });
      return res
        .status(400)
        .json({ error: 'invalid_grant', error_description: 'Kode otorisasi tidak valid atau kedaluwarsa.' });
    }
    if (clientId && authCode.oauthClientId !== clientId) {
      return res.status(400).json({ error: 'invalid_grant', error_description: 'Client ID tidak cocok.' });
    }
    if (redirectUri && authCode.redirectUri !== redirectUri) {
      return res.status(400).json({ error: 'invalid_grant', error_description: 'redirect_uri tidak cocok.' });
    }

    const resolvedWs = pathWorkspaceId || authCode.workspaceClientId;
    const registeredClient = await mcpService.getOAuthClientAsync(authCode.oauthClientId, resolvedWs);
    const isPublicClient = registeredClient?.tokenEndpointAuthMethod === 'none';

    if (authCode.codeChallenge) {
      if (!verifyPkce(codeVerifier, authCode.codeChallenge, authCode.codeChallengeMethod)) {
        return res
          .status(400)
          .json({ error: 'invalid_grant', error_description: 'Verifikasi PKCE code_verifier gagal.' });
      }
    }

    if (clientSecret) {
      const verifiedClient = await mcpService.verifyOAuthClientSecretAsync(
        authCode.oauthClientId,
        clientSecret,
        resolvedWs
      );
      const allowStatelessPkceColdStart =
        !registeredClient &&
        !mcpService.hasExternalStore() &&
        Boolean(authCode.codeChallenge) &&
        clientSecret.trim().length >= 16 &&
        /^(fahtts_|fvf_cid_)[a-zA-Z0-9_-]{6,64}$/.test(authCode.oauthClientId);

      if (!verifiedClient && !allowStatelessPkceColdStart) {
        mcpService.recordActivity({
          method: 'oauth/token',
          workspaceClientId: resolvedWs,
          summary: 'Gagal tukar authorization_code: Rahasia Klien OAuth tidak cocok.',
        });
        return res
          .status(401)
          .json({ error: 'invalid_client', error_description: 'Rahasia klien tidak valid.' });
      }
    } else if (!authCode.codeChallenge && !isPublicClient) {
      return res
        .status(401)
        .json({ error: 'invalid_client', error_description: 'Diperlukan PKCE code_verifier atau client_secret.' });
    }

    const targetWs = resolvedWs;
    const tokenAudience = requestedResource || authCode.resource || undefined;
    const accessToken = mcpService.signAccessToken({
      sub: authCode.oauthClientId,
      ws: targetWs,
      scope: authCode.scope,
      type: 'access',
      ttlSeconds: 86400,
      aud: tokenAudience,
    });
    const refreshToken = mcpService.signAccessToken({
      sub: authCode.oauthClientId,
      ws: targetWs,
      scope: authCode.scope,
      type: 'refresh',
      ttlSeconds: 86400 * 30,
      aud: tokenAudience,
    });

    mcpService.recordActivity({
      method: 'oauth/token',
      workspaceClientId: targetWs,
      summary: 'Token akses & refresh OAuth berhasil diterbitkan (authorization_code).',
    });

    return res.json({
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 86400,
      refresh_token: refreshToken,
      scope: authCode.scope,
    });
  }

  if (grantType === 'refresh_token') {
    const refreshToken = String(req.body?.refresh_token || '');
    const verified = mcpService.verifySignedToken(refreshToken, 'refresh');
    if (!verified) {
      mcpService.recordActivity({
        method: 'oauth/token',
        workspaceClientId: pathWorkspaceId || 'default',
        summary: 'Refresh token gagal: token kedaluwarsa atau tidak valid.',
      });
      return res
        .status(400)
        .json({ error: 'invalid_grant', error_description: 'Refresh token tidak valid atau kedaluwarsa.' });
    }
    const targetWs = pathWorkspaceId || verified.ws;
    const newAccess = mcpService.signAccessToken({
      sub: verified.sub,
      ws: targetWs,
      scope: verified.scope,
      type: 'access',
      ttlSeconds: 86400,
      aud: requestedResource || verified.aud || undefined,
    });
    const newRefresh = mcpService.signAccessToken({
      sub: verified.sub,
      ws: targetWs,
      scope: verified.scope,
      type: 'refresh',
      ttlSeconds: 86400 * 30,
      aud: requestedResource || verified.aud || undefined,
    });
    mcpService.recordActivity({
      method: 'oauth/token',
      workspaceClientId: targetWs,
      summary: 'Access token berhasil diperbarui (refresh_token).',
    });
    return res.json({
      access_token: newAccess,
      token_type: 'Bearer',
      expires_in: 86400,
      refresh_token: newRefresh,
      scope: verified.scope,
    });
  }

  return res
    .status(400)
    .json({ error: 'unsupported_grant_type', error_description: `grant_type tidak didukung: ${grantType}` });
}

mcpOAuthRouter.get('/oauth/authorize', (req, res) => void handleOAuthAuthorizeGet(req, res));
mcpOAuthRouter.post('/oauth/authorize/approve', (req, res) => handleOAuthAuthorizeApprove(req, res));
mcpOAuthRouter.post('/oauth/token', (req, res) => void handleOAuthTokenPost(req, res));

mcpOAuthRouter.get('/oauth/w/:clientId/authorize', (req, res) =>
  void handleOAuthAuthorizeGet(req, res, req.params.clientId)
);
mcpOAuthRouter.post('/oauth/w/:clientId/authorize/approve', (req, res) =>
  handleOAuthAuthorizeApprove(req, res, req.params.clientId)
);
mcpOAuthRouter.post('/oauth/w/:clientId/token', (req, res) =>
  void handleOAuthTokenPost(req, res, req.params.clientId)
);

// =========================================================================
// 3. DASHBOARD MCP MANAGEMENT API (Mounted at /api/mcp-admin)
// =========================================================================
export const mcpDashboardRouter = Router();

mcpDashboardRouter.get('/config', async (req, res) => {
  const workspaceClientId = extractClientId(req);
  const settings = await mcpService.getWorkspaceSettingsAsync(workspaceClientId);
  const oauthClientId = mcpService.findOAuthClientIdForWorkspace(workspaceClientId);
  const recentActivity = mcpService.getRecentActivity(workspaceClientId);

  res.json({
    success: true,
    workspaceClientId,
    oauthClientId: oauthClientId || null,
    hasCredentials: Boolean(oauthClientId),
    superpromptEnabled: settings.superpromptEnabled,
    storageMode: mcpService.getStorageMode(),
    recentActivity,
  });
});

mcpDashboardRouter.post('/credentials/init', (req, res) => {
  const workspaceClientId = extractClientId(req);
  const existingId = mcpService.findOAuthClientIdForWorkspace(workspaceClientId);
  if (existingId) {
    return res.json({
      success: true,
      alreadyExists: true,
      oauthClientId: existingId,
    });
  }
  const creds = mcpService.generateWorkspaceCredentials(workspaceClientId);
  return res.json({
    success: true,
    alreadyExists: false,
    ...creds,
  });
});

mcpDashboardRouter.post('/credentials/rotate', (req, res) => {
  const workspaceClientId = extractClientId(req);
  const creds = mcpService.generateWorkspaceCredentials(workspaceClientId);
  queueManager.log(workspaceClientId, 'INFO', '[MCP] Kredensial OAuth & Bearer Token MCP baru telah dibuat.');
  return res.json({
    success: true,
    ...creds,
  });
});

mcpDashboardRouter.post('/settings', async (req, res) => {
  const workspaceClientId = extractClientId(req);
  const updates: { superpromptEnabled?: boolean } = {};
  if (typeof req.body?.superpromptEnabled === 'boolean') {
    updates.superpromptEnabled = req.body.superpromptEnabled;
  }
  const saved = await mcpService.saveWorkspaceSettingsAsync(workspaceClientId, updates);
  queueManager.log(
    workspaceClientId,
    'INFO',
    `[MCP] Pengaturan MCP diperbarui (Superprompt: ${saved.superpromptEnabled ? 'Aktif' : 'Nonaktif'}).`
  );
  res.json({ success: true, settings: saved });
});

mcpDashboardRouter.post('/test', async (req, res) => {
  const workspaceClientId = extractClientId(req);
  const initRes = await handleMcpJsonRpcMessage(
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', clientInfo: { name: 'DashboardSelfTest', version: '1.0' } },
    },
    workspaceClientId
  );
  const toolsRes = await handleMcpJsonRpcMessage(
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    workspaceClientId
  );
  const promptsRes = await handleMcpJsonRpcMessage(
    { jsonrpc: '2.0', id: 3, method: 'prompts/list', params: {} },
    workspaceClientId
  );
  const callRes = await handleMcpJsonRpcMessage(
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_tts_queue_status', arguments: {} } },
    workspaceClientId
  );
  res.json({
    success: true,
    storageMode: mcpService.getStorageMode(),
    serverInfo: initRes?.result?.serverInfo,
    tools: toolsRes?.result?.tools || [],
    prompts: promptsRes?.result?.prompts || [],
    toolCallOk: Boolean(callRes?.result && !callRes?.result?.isError),
    recentActivity: mcpService.getRecentActivity(workspaceClientId),
  });
});

mcpDashboardRouter.post('/workspace-register', async (req, res) => {
  const workspaceClientId = String(req.body?.workspaceClientId || extractClientId(req) || '').trim();
  const oauthClientId = String(req.body?.oauthClientId || '').trim();
  const oauthClientSecret = String(req.body?.oauthClientSecret || '').trim();
  const apiToken = String(req.body?.apiToken || '').trim();
  const superpromptEnabled =
    typeof req.body?.superpromptEnabled === 'boolean' ? req.body.superpromptEnabled : undefined;

  if (!workspaceClientId || workspaceClientId === 'default') {
    return res.status(400).json({
      success: false,
      error: 'workspaceClientId unik aplikasi wajib diisi.',
    });
  }
  if (!oauthClientId || !oauthClientSecret || !apiToken) {
    return res.status(400).json({
      success: false,
      error: 'oauthClientId, oauthClientSecret, dan apiToken wajib disertakan.',
    });
  }

  const synced = await mcpService.syncWorkspaceFromBridgeAsync({
    workspaceClientId,
    oauthClientId,
    oauthClientSecret,
    apiToken,
    superpromptEnabled,
  });

  return res.json({
    success: true,
    workspaceClientId: synced.workspaceClientId,
    superpromptEnabled: synced.superpromptEnabled,
    storageMode: mcpService.getStorageMode(),
    recentActivityCount: mcpService.getRecentActivity(synced.workspaceClientId).length,
  });
});

mcpDashboardRouter.post('/bridge-pull', async (req, res) => {
  const workspaceClientId = String(req.body?.workspaceClientId || extractClientId(req) || '').trim();
  const oauthClientId = String(req.body?.oauthClientId || '').trim();
  const oauthClientSecret = String(req.body?.oauthClientSecret || '').trim();
  const apiToken = String(req.body?.apiToken || '').trim();
  const superpromptEnabled =
    typeof req.body?.superpromptEnabled === 'boolean' ? req.body.superpromptEnabled : undefined;
  const ackBatchIds = Array.isArray(req.body?.ackBatchIds) ? req.body.ackBatchIds : [];
  const ackStart = Boolean(req.body?.ackStart);

  if (!workspaceClientId || workspaceClientId === 'default' || !apiToken) {
    return res.status(400).json({
      success: false,
      error: 'workspaceClientId unik dan apiToken wajib diisi.',
    });
  }

  const synced = await mcpService.syncWorkspaceFromBridgeAsync({
    workspaceClientId,
    oauthClientId,
    oauthClientSecret,
    apiToken,
    superpromptEnabled,
  });

  const pulled = await mcpService.pullBridgeOutboxAsync(synced.workspaceClientId, ackBatchIds, ackStart);
  return res.json({
    success: true,
    workspaceClientId: synced.workspaceClientId,
    superpromptEnabled: synced.superpromptEnabled,
    storageMode: mcpService.getStorageMode(),
    batches: pulled.batches,
    shouldStartQueue: pulled.shouldStartQueue,
  });
});

mcpDashboardRouter.get('/vercel-zip', (_req, res) => {
  const zipPath = path.join(process.cwd(), 'public', 'mcp-vercel-deploy.zip');
  if (!fs.existsSync(zipPath)) {
    return res.status(404).json({
      success: false,
      error: 'Paket ZIP Vercel MCP belum tersedia di server.',
    });
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="fahvoiceforge-mcp-vercel-deploy.zip"');
  return res.sendFile(zipPath);
});
