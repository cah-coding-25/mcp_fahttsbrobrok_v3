/* FahVoiceForge MCP HTTPS Server — Pre-bundled CommonJS for Vercel & Node.js */
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// backend/config/config.ts
function initStorageDirectories() {
  const dirs = [STORAGE_DIR, WAV_DIR, MP3_DIR, FAILED_DIR, METADATA_DIR];
  for (const dir of dirs) {
    try {
      if (!import_fs.default.existsSync(dir)) {
        import_fs.default.mkdirSync(dir, { recursive: true });
      }
    } catch (err) {
      if (err?.code === "EROFS" || err?.code === "EACCES") {
        const fallbackStorage = import_path.default.join("/tmp", "ai-tts-storage");
        try {
          if (!import_fs.default.existsSync(fallbackStorage)) {
            import_fs.default.mkdirSync(fallbackStorage, { recursive: true });
          }
        } catch {
        }
      }
    }
  }
}
function sanitizeClientId(clientId) {
  if (!clientId || typeof clientId !== "string") return "default";
  const clean = clientId.trim().replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 64);
  return clean || "default";
}
function getClientPaths(rawClientId) {
  const safeId = sanitizeClientId(rawClientId);
  if (safeId === "default") {
    return {
      clientId: "default",
      baseDir: STORAGE_DIR,
      wavDir: WAV_DIR,
      mp3Dir: MP3_DIR,
      failedDir: FAILED_DIR,
      metadataDir: METADATA_DIR,
      jobsFile: JOBS_FILE,
      historyFile: HISTORY_FILE,
      settingsFile: SETTINGS_FILE,
      logsFile: LOGS_FILE
    };
  }
  const baseDir = import_path.default.join(STORAGE_DIR, "workspaces", safeId);
  const wavDir = import_path.default.join(baseDir, "wav");
  const mp3Dir = import_path.default.join(baseDir, "mp3");
  const failedDir = import_path.default.join(baseDir, "failed");
  const metadataDir = import_path.default.join(baseDir, "metadata");
  return {
    clientId: safeId,
    baseDir,
    wavDir,
    mp3Dir,
    failedDir,
    metadataDir,
    jobsFile: import_path.default.join(metadataDir, "jobs.json"),
    historyFile: import_path.default.join(metadataDir, "history.json"),
    settingsFile: import_path.default.join(metadataDir, "settings.json"),
    logsFile: import_path.default.join(metadataDir, "logs.json")
  };
}
function initClientDirectories(rawClientId) {
  initStorageDirectories();
  const paths = getClientPaths(rawClientId);
  const dirs = [paths.baseDir, paths.wavDir, paths.mp3Dir, paths.failedDir, paths.metadataDir];
  for (const dir of dirs) {
    try {
      if (!import_fs.default.existsSync(dir)) {
        import_fs.default.mkdirSync(dir, { recursive: true });
      }
    } catch {
    }
  }
  return paths;
}
var import_path, import_fs, APP_ROOT, isServerless, STORAGE_DIR, WAV_DIR, MP3_DIR, FAILED_DIR, METADATA_DIR, JOBS_FILE, HISTORY_FILE, SETTINGS_FILE, LOGS_FILE, DEFAULT_SETTINGS;
var init_config = __esm({
  "backend/config/config.ts"() {
    import_path = __toESM(require("path"), 1);
    import_fs = __toESM(require("fs"), 1);
    APP_ROOT = process.cwd();
    isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL_ENV || process.env.LAMBDA_TASK_ROOT);
    STORAGE_DIR = isServerless ? import_path.default.join("/tmp", "ai-tts-storage") : import_path.default.join(APP_ROOT, "storage");
    WAV_DIR = import_path.default.join(STORAGE_DIR, "wav");
    MP3_DIR = import_path.default.join(STORAGE_DIR, "mp3");
    FAILED_DIR = import_path.default.join(STORAGE_DIR, "failed");
    METADATA_DIR = import_path.default.join(STORAGE_DIR, "metadata");
    JOBS_FILE = import_path.default.join(METADATA_DIR, "jobs.json");
    HISTORY_FILE = import_path.default.join(METADATA_DIR, "history.json");
    SETTINGS_FILE = import_path.default.join(METADATA_DIR, "settings.json");
    LOGS_FILE = import_path.default.join(METADATA_DIR, "logs.json");
    DEFAULT_SETTINGS = {
      aiStudioUrl: "https://aistudio.google.com/",
      storagePath: "storage",
      outputFormat: "mp3",
      mp3Bitrate: 192,
      maxRetries: 3,
      retryDelays: [5e3, 15e3, 3e4],
      autoStart: false,
      autoRetry: true,
      autoSave: true,
      autoContinue: true,
      stopWhenFailed: false,
      skipFailedJobs: true,
      preserveWavFiles: true,
      mockMode: false,
      conversionMode: "lamejs"
    };
  }
});

// backend/services/storage.ts
var import_fs2, import_path2, StorageService, storageService;
var init_storage = __esm({
  "backend/services/storage.ts"() {
    import_fs2 = __toESM(require("fs"), 1);
    import_path2 = __toESM(require("path"), 1);
    init_config();
    StorageService = class {
      constructor() {
        this.workspaces = /* @__PURE__ */ new Map();
        // In-memory audio buffer cache for serverless environments (Vercel)
        this.audioBufferCache = /* @__PURE__ */ new Map();
        this.getWorkspace("default");
      }
      getWorkspace(rawClientId) {
        const safeId = sanitizeClientId(rawClientId);
        let ws = this.workspaces.get(safeId);
        if (!ws) {
          ws = this.loadWorkspaceFromDisk(safeId);
          this.workspaces.set(safeId, ws);
        }
        return ws;
      }
      loadWorkspaceFromDisk(safeId) {
        const paths = initClientDirectories(safeId);
        let settings = { ...DEFAULT_SETTINGS };
        try {
          if (import_fs2.default.existsSync(paths.settingsFile)) {
            const raw = import_fs2.default.readFileSync(paths.settingsFile, "utf-8");
            settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
          } else {
            import_fs2.default.writeFileSync(paths.settingsFile, JSON.stringify(settings, null, 2), "utf-8");
          }
        } catch {
          settings = { ...DEFAULT_SETTINGS };
        }
        let jobs = [];
        try {
          if (import_fs2.default.existsSync(paths.jobsFile)) {
            const raw = import_fs2.default.readFileSync(paths.jobsFile, "utf-8");
            jobs = JSON.parse(raw);
            const now = Date.now();
            for (const job of jobs) {
              if ([
                "PREPARING",
                "SENDING_TEXT",
                "GENERATING",
                "WAITING_AUDIO",
                "DOWNLOADING",
                "UPLOADING",
                "CONVERTING",
                "SAVING",
                "VERIFYING",
                "RETRYING"
              ].includes(job.status) && now - (job.updatedAt || 0) > 3e5) {
                job.status = "PENDING";
                job.updatedAt = now;
              }
            }
          }
        } catch {
          jobs = [];
        }
        let history = [];
        try {
          if (import_fs2.default.existsSync(paths.historyFile)) {
            const raw = import_fs2.default.readFileSync(paths.historyFile, "utf-8");
            history = JSON.parse(raw);
          }
        } catch {
          history = [];
        }
        let logs = [];
        try {
          if (import_fs2.default.existsSync(paths.logsFile)) {
            const raw = import_fs2.default.readFileSync(paths.logsFile, "utf-8");
            logs = JSON.parse(raw);
          }
        } catch {
          logs = [];
        }
        return {
          clientId: safeId,
          jobs,
          history,
          settings,
          logs
        };
      }
      // --- JOBS ---
      getJobs(clientId) {
        const ws = this.getWorkspace(clientId);
        return [...ws.jobs].sort((a, b) => a.order - b.order);
      }
      getJob(clientId, id) {
        const ws = this.getWorkspace(clientId);
        const found = ws.jobs.find((j) => j.id === id);
        if (found) return found;
        for (const [_, otherWs] of this.workspaces.entries()) {
          const match = otherWs.jobs.find((j) => j.id === id);
          if (match) return match;
        }
        if (clientId !== "default") {
          const defWs = this.getWorkspace("default");
          const match = defWs.jobs.find((j) => j.id === id);
          if (match) return match;
        }
        return void 0;
      }
      findJobByFilename(clientId, baseName) {
        const clean = baseName.toLowerCase().replace(/\.(wav|mp3)$/i, "");
        const ws = this.getWorkspace(clientId);
        const found = ws.jobs.find((j) => j.filename.toLowerCase() === clean);
        if (found) return found;
        for (const [_, otherWs] of this.workspaces.entries()) {
          const match = otherWs.jobs.find((j) => j.filename.toLowerCase() === clean);
          if (match) return match;
        }
        return void 0;
      }
      getOrCreateJob(clientId, id, defaultFilename) {
        let job = this.getJob(clientId, id) || this.findJobByFilename(clientId, defaultFilename);
        if (!job) {
          const cleanName = defaultFilename.replace(/\.(wav|mp3)$/i, "");
          const ws = this.getWorkspace(clientId);
          job = {
            id: id || `job_${Date.now()}`,
            order: ws.jobs.length + 1,
            filename: cleanName,
            text: cleanName,
            status: "CONVERTING",
            retryCount: 0,
            maxRetries: 3,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            clientId: ws.clientId
          };
          ws.jobs.push(job);
          this.saveJobs(clientId, ws.jobs);
        }
        return job;
      }
      saveJobs(clientId, jobs) {
        const ws = this.getWorkspace(clientId);
        ws.jobs = jobs;
        const paths = getClientPaths(clientId);
        try {
          import_fs2.default.writeFileSync(paths.jobsFile, JSON.stringify(ws.jobs, null, 2), "utf-8");
        } catch (e) {
          console.error(`Failed to write jobs.json for client ${clientId}`, e);
        }
      }
      updateJob(clientId, id, updates) {
        let ws = this.getWorkspace(clientId);
        let idx = ws.jobs.findIndex((j) => j.id === id);
        if (idx === -1) {
          for (const [wId, otherWs] of this.workspaces.entries()) {
            const otherIdx = otherWs.jobs.findIndex((j) => j.id === id);
            if (otherIdx !== -1) {
              ws = otherWs;
              idx = otherIdx;
              break;
            }
          }
        }
        if (idx === -1) return null;
        const current = ws.jobs[idx];
        const updated = {
          ...current,
          ...updates,
          updatedAt: Date.now()
        };
        ws.jobs[idx] = updated;
        this.saveJobs(ws.clientId, ws.jobs);
        if (updated.status === "COMPLETED" || updated.status === "FAILED") {
          this.addToHistory(ws.clientId, updated);
        }
        return updated;
      }
      addJobs(clientId, newJobs) {
        const ws = this.getWorkspace(clientId);
        const stamped = newJobs.map((j) => ({ ...j, clientId: ws.clientId }));
        ws.jobs.push(...stamped);
        this.saveJobs(clientId, ws.jobs);
      }
      deleteJob(clientId, id) {
        const ws = this.getWorkspace(clientId);
        const prevLen = ws.jobs.length;
        ws.jobs = ws.jobs.filter((j) => j.id !== id);
        if (ws.jobs.length !== prevLen) {
          ws.jobs.forEach((j, i) => j.order = i + 1);
          this.saveJobs(clientId, ws.jobs);
          return true;
        }
        return false;
      }
      clearCompleted(clientId) {
        const ws = this.getWorkspace(clientId);
        ws.jobs = ws.jobs.filter((j) => j.status !== "COMPLETED");
        ws.jobs.forEach((j, i) => j.order = i + 1);
        this.saveJobs(clientId, ws.jobs);
      }
      clearAllJobs(clientId, force = true) {
        const ws = this.getWorkspace(clientId);
        if (force) {
          ws.jobs = [];
        } else {
          ws.jobs = ws.jobs.filter(
            (j) => ["SENDING_TEXT", "PREPARING", "WAITING_AUDIO", "GENERATING", "CONVERTING"].includes(j.status)
          );
        }
        ws.jobs.forEach((j, i) => j.order = i + 1);
        this.saveJobs(clientId, ws.jobs);
        ws.history = [];
        const paths = getClientPaths(clientId);
        try {
          import_fs2.default.writeFileSync(paths.historyFile, JSON.stringify([], null, 2), "utf-8");
        } catch {
        }
      }
      // --- HISTORY ---
      getHistory(clientId) {
        const ws = this.getWorkspace(clientId);
        return [...ws.history];
      }
      addToHistory(clientId, job) {
        const ws = this.getWorkspace(clientId);
        const idx = ws.history.findIndex((h) => h.id === job.id);
        if (idx >= 0) {
          ws.history[idx] = { ...job };
        } else {
          ws.history.unshift({ ...job });
        }
        if (ws.history.length > 500) {
          ws.history = ws.history.slice(0, 500);
        }
        const paths = getClientPaths(clientId);
        try {
          import_fs2.default.writeFileSync(paths.historyFile, JSON.stringify(ws.history, null, 2), "utf-8");
        } catch (e) {
          console.error("Failed to write history.json", e);
        }
      }
      // --- SETTINGS ---
      getSettings(clientId) {
        const ws = this.getWorkspace(clientId);
        return { ...ws.settings };
      }
      saveSettings(clientId, newSettings) {
        const ws = this.getWorkspace(clientId);
        ws.settings = { ...ws.settings, ...newSettings };
        const paths = getClientPaths(clientId);
        try {
          import_fs2.default.writeFileSync(paths.settingsFile, JSON.stringify(ws.settings, null, 2), "utf-8");
        } catch (e) {
          console.error("Failed to write settings.json", e);
        }
        return ws.settings;
      }
      // --- LOGS ---
      getLogs(clientId, limit = 200) {
        const ws = this.getWorkspace(clientId);
        return ws.logs.slice(-limit);
      }
      addLog(clientId, entry) {
        const ws = this.getWorkspace(clientId);
        const logItem = {
          id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
          timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString("id-ID", { hour12: false }) + "." + String((/* @__PURE__ */ new Date()).getMilliseconds()).padStart(3, "0"),
          clientId: ws.clientId,
          ...entry
        };
        ws.logs.push(logItem);
        if (ws.logs.length > 1e3) {
          ws.logs = ws.logs.slice(-1e3);
        }
        const paths = getClientPaths(clientId);
        try {
          import_fs2.default.writeFileSync(paths.logsFile, JSON.stringify(ws.logs, null, 2), "utf-8");
        } catch {
        }
        return logItem;
      }
      clearLogs(clientId) {
        const ws = this.getWorkspace(clientId);
        ws.logs = [];
        const paths = getClientPaths(clientId);
        try {
          import_fs2.default.writeFileSync(paths.logsFile, JSON.stringify([], null, 2), "utf-8");
        } catch {
        }
      }
      // --- AUDIO FILES ---
      getAudioLibrary(clientId) {
        const paths = initClientDirectories(clientId);
        const ws = this.getWorkspace(clientId);
        const mp3Files = import_fs2.default.existsSync(paths.mp3Dir) ? import_fs2.default.readdirSync(paths.mp3Dir).filter((f) => f.endsWith(".mp3")) : [];
        const wavFiles = import_fs2.default.existsSync(paths.wavDir) ? import_fs2.default.readdirSync(paths.wavDir).filter((f) => f.endsWith(".wav")) : [];
        const baseNames = /* @__PURE__ */ new Set();
        mp3Files.forEach((f) => baseNames.add(f.replace(/\.mp3$/i, "")));
        wavFiles.forEach((f) => baseNames.add(f.replace(/\.wav$/i, "")));
        const items = [];
        for (const base of baseNames) {
          const wavName = `${base}.wav`;
          const mp3Name = `${base}.mp3`;
          const wavP = import_path2.default.join(paths.wavDir, wavName);
          const mp3P = import_path2.default.join(paths.mp3Dir, mp3Name);
          const hasWav = import_fs2.default.existsSync(wavP);
          const hasMp3 = import_fs2.default.existsSync(mp3P);
          let wavSize = 0;
          let mp3Size = 0;
          let ctime = Date.now();
          if (hasMp3) {
            try {
              const st = import_fs2.default.statSync(mp3P);
              mp3Size = st.size;
              ctime = st.mtimeMs;
            } catch {
            }
          }
          if (hasWav) {
            try {
              const st = import_fs2.default.statSync(wavP);
              wavSize = st.size;
              if (!hasMp3) ctime = st.mtimeMs;
            } catch {
            }
          }
          const matchedJob = ws.jobs.find((j) => j.filename === base) || ws.history.find((h) => h.filename === base);
          const duration = matchedJob?.duration || (mp3Size > 0 ? Math.round(mp3Size / (192 * 128)) : 0);
          items.push({
            filename: hasMp3 ? mp3Name : wavName,
            baseName: base,
            hasWav,
            hasMp3,
            wavSize,
            mp3Size,
            duration,
            createdAt: ctime,
            wavPath: wavP,
            mp3Path: mp3P,
            clientId: ws.clientId
          });
        }
        return items.sort((a, b) => b.createdAt - a.createdAt);
      }
      deleteAudio(clientId, baseName) {
        const safeClient = sanitizeClientId(clientId);
        const paths = getClientPaths(clientId);
        const wavP = import_path2.default.join(paths.wavDir, `${baseName}.wav`);
        const mp3P = import_path2.default.join(paths.mp3Dir, `${baseName}.mp3`);
        let deleted = false;
        if (import_fs2.default.existsSync(wavP)) {
          try {
            import_fs2.default.unlinkSync(wavP);
            deleted = true;
          } catch {
          }
        }
        if (import_fs2.default.existsSync(mp3P)) {
          try {
            import_fs2.default.unlinkSync(mp3P);
            deleted = true;
          } catch {
          }
        }
        if (this.audioBufferCache.delete(`${safeClient}:${baseName}`)) deleted = true;
        if (this.audioBufferCache.delete(baseName)) deleted = true;
        return deleted;
      }
      renameAudio(clientId, oldBase, newBase) {
        const safeClient = sanitizeClientId(clientId);
        const paths = getClientPaths(clientId);
        const oldWav = import_path2.default.join(paths.wavDir, `${oldBase}.wav`);
        const newWav = import_path2.default.join(paths.wavDir, `${newBase}.wav`);
        const oldMp3 = import_path2.default.join(paths.mp3Dir, `${oldBase}.mp3`);
        const newMp3 = import_path2.default.join(paths.mp3Dir, `${newBase}.mp3`);
        let renamed = false;
        if (import_fs2.default.existsSync(oldWav)) {
          import_fs2.default.renameSync(oldWav, newWav);
          renamed = true;
        }
        if (import_fs2.default.existsSync(oldMp3)) {
          import_fs2.default.renameSync(oldMp3, newMp3);
          renamed = true;
        }
        for (const [oldK, newK] of [[`${safeClient}:${oldBase}`, `${safeClient}:${newBase}`], [oldBase, newBase]]) {
          const cached = this.audioBufferCache.get(oldK);
          if (cached) {
            this.audioBufferCache.set(newK, { ...cached, updatedAt: Date.now() });
            this.audioBufferCache.delete(oldK);
            renamed = true;
          }
        }
        return renamed;
      }
      clearAllAudio(clientId) {
        const safeClient = sanitizeClientId(clientId);
        const paths = initClientDirectories(clientId);
        let count = 0;
        const clearedBases = /* @__PURE__ */ new Set();
        try {
          if (import_fs2.default.existsSync(paths.mp3Dir)) {
            const mp3s = import_fs2.default.readdirSync(paths.mp3Dir).filter((f) => f.endsWith(".mp3"));
            for (const f of mp3s) {
              try {
                import_fs2.default.unlinkSync(import_path2.default.join(paths.mp3Dir, f));
                clearedBases.add(f.replace(/\.mp3$/i, ""));
                count++;
              } catch {
              }
            }
          }
          if (import_fs2.default.existsSync(paths.wavDir)) {
            const wavs = import_fs2.default.readdirSync(paths.wavDir).filter((f) => f.endsWith(".wav"));
            for (const f of wavs) {
              try {
                import_fs2.default.unlinkSync(import_path2.default.join(paths.wavDir, f));
                clearedBases.add(f.replace(/\.wav$/i, ""));
                count++;
              } catch {
              }
            }
          }
          for (const k of Array.from(this.audioBufferCache.keys())) {
            if (k.startsWith(`${safeClient}:`)) {
              const base = k.slice(safeClient.length + 1);
              clearedBases.add(base);
              this.audioBufferCache.delete(k);
            }
          }
          for (const base of clearedBases) {
            this.audioBufferCache.delete(base);
          }
        } catch (e) {
          console.error("Failed clearAllAudio:", e);
        }
        return count;
      }
      setAudioBuffer(clientId, baseName, format, buffer, duration) {
        const safeClient = sanitizeClientId(clientId);
        const keys = [baseName, `${safeClient}:${baseName}`];
        for (const k of keys) {
          const existing = this.audioBufferCache.get(k) || { updatedAt: Date.now() };
          if (format === "wav") existing.wav = buffer;
          if (format === "mp3") existing.mp3 = buffer;
          if (duration) existing.duration = duration;
          existing.updatedAt = Date.now();
          this.audioBufferCache.set(k, existing);
        }
      }
      getAudioBuffer(clientId, baseName, format) {
        const safeClient = sanitizeClientId(clientId);
        const entry = this.audioBufferCache.get(`${safeClient}:${baseName}`) || this.audioBufferCache.get(baseName);
        if (!entry) return null;
        return (format === "mp3" ? entry.mp3 : entry.wav) || null;
      }
      getAudioPayload(clientId, baseName) {
        const safeClient = sanitizeClientId(clientId);
        const entry = this.audioBufferCache.get(`${safeClient}:${baseName}`) || this.audioBufferCache.get(baseName);
        let wavBuf = entry?.wav;
        let mp3Buf = entry?.mp3;
        if (!wavBuf) {
          const p = this.getAudioFilePath(clientId, "wav", baseName) || this.findAudioFileAcrossAllWorkspaces("wav", baseName);
          if (p && import_fs2.default.existsSync(p)) {
            try {
              wavBuf = import_fs2.default.readFileSync(p);
            } catch {
            }
          }
        }
        if (!mp3Buf) {
          const p = this.getAudioFilePath(clientId, "mp3", baseName) || this.findAudioFileAcrossAllWorkspaces("mp3", baseName);
          if (p && import_fs2.default.existsSync(p)) {
            try {
              mp3Buf = import_fs2.default.readFileSync(p);
            } catch {
            }
          }
        }
        if (!wavBuf && !mp3Buf) return null;
        return {
          wavBase64: wavBuf ? wavBuf.toString("base64") : void 0,
          mp3Base64: mp3Buf ? mp3Buf.toString("base64") : void 0,
          duration: entry?.duration
        };
      }
      getAudioFilePath(clientId, format, baseName) {
        const paths = getClientPaths(clientId);
        const dir = format === "wav" ? paths.wavDir : paths.mp3Dir;
        return import_path2.default.join(dir, `${baseName}.${format}`);
      }
      /**
       * Search for audio file across all client workspaces and root storage directory.
       * Guarantees download links succeed even if clientId query parameter is omitted.
       */
      findAudioFileAcrossAllWorkspaces(format, baseName) {
        const ext = `.${format}`;
        const filename = `${baseName}${ext}`;
        const rootPath = import_path2.default.join(format === "wav" ? WAV_DIR : MP3_DIR, filename);
        if (import_fs2.default.existsSync(rootPath)) {
          return rootPath;
        }
        const wsRoot = import_path2.default.join(STORAGE_DIR, "workspaces");
        if (import_fs2.default.existsSync(wsRoot)) {
          try {
            const wsFolders = import_fs2.default.readdirSync(wsRoot);
            for (const ws of wsFolders) {
              const candPath = import_path2.default.join(wsRoot, ws, format, filename);
              if (import_fs2.default.existsSync(candPath)) {
                return candPath;
              }
            }
          } catch {
          }
        }
        return null;
      }
    };
    storageService = new StorageService();
  }
});

// backend/services/validator.ts
function sanitizeFilename(filename) {
  if (!filename) return "untitled";
  let clean = filename.replace(/\.(wav|mp3|txt|csv)$/i, "");
  clean = clean.replace(/[\/\?<>\\:\*\|":]/g, "-");
  clean = clean.replace(/[\x00-\x1f\x80-\x9f]/g, "");
  clean = clean.trim().replace(/\s+/g, "_").replace(/-+/g, "-");
  clean = clean.replace(/^[\.\-_]+|[\.\s]+$/g, "");
  if (!clean) clean = "audio_track";
  if (WINDOWS_RESERVED_NAMES_RE.test(clean)) {
    clean = `${clean}_audio`;
  }
  return clean.slice(0, 80).replace(/[\.\s]+$/g, "") || "audio_track";
}
function isValidFilename(filename) {
  if (!filename || filename.trim().length === 0) {
    return { valid: false, error: "Nama file tidak boleh kosong." };
  }
  if (filename.includes("/") || filename.includes("\\") || filename.includes("..")) {
    return { valid: false, error: "Nama file mengandung karakter path traversal terlarang." };
  }
  const clean = sanitizeFilename(filename);
  if (clean.length === 0) {
    return { valid: false, error: "Nama file tidak valid setelah disanitasi." };
  }
  return { valid: true };
}
function validateWavBuffer(buffer) {
  if (!buffer || buffer.length < 44) {
    return { valid: false, error: "Buffer audio terlalu kecil (minimal header 44 bytes)." };
  }
  const riff = buffer.toString("ascii", 0, 4);
  if (riff !== "RIFF") {
    return { valid: false, error: `Header audio bukan RIFF (terbaca: "${riff}").` };
  }
  const wave = buffer.toString("ascii", 8, 12);
  if (wave !== "WAVE") {
    return { valid: false, error: `Format bukan WAVE (terbaca: "${wave}").` };
  }
  try {
    let offset = 12;
    let fmtFound = false;
    let dataFound = false;
    let numChannels = 1;
    let sampleRate = 24e3;
    let byteRate = 0;
    let bitsPerSample = 16;
    let dataSize = 0;
    while (offset <= buffer.length - 8) {
      const chunkId = buffer.toString("ascii", offset, offset + 4);
      const chunkSize = buffer.readUInt32LE(offset + 4);
      if (chunkId === "fmt " && offset + 24 <= buffer.length) {
        numChannels = buffer.readUInt16LE(offset + 10);
        sampleRate = buffer.readUInt32LE(offset + 12);
        byteRate = buffer.readUInt32LE(offset + 16);
        bitsPerSample = buffer.readUInt16LE(offset + 22);
        fmtFound = true;
      } else if (chunkId === "data") {
        const remaining = Math.max(0, buffer.length - (offset + 8));
        dataSize = chunkSize > 0 ? Math.min(chunkSize, remaining) : remaining;
        dataFound = true;
        break;
      }
      const step = 8 + chunkSize + chunkSize % 2;
      if (step <= 8) break;
      offset += step;
    }
    if (!fmtFound || !dataFound || numChannels < 1 || sampleRate < 4e3 || dataSize <= 0) {
      return { valid: false, error: "Struktur chunk RIFF/WAVE tidak lengkap atau data audio kosong." };
    }
    const effectiveByteRate = byteRate > 0 ? byteRate : Math.max(1, sampleRate * numChannels * Math.max(1, Math.floor(bitsPerSample / 8)));
    const duration = Math.round(dataSize / effectiveByteRate * 100) / 100;
    if (!Number.isFinite(duration) || duration <= 0.1) {
      return { valid: false, error: `Durasi audio terlalu pendek (${duration.toFixed(2)}s, minimal > 0.1s).` };
    }
    return {
      valid: true,
      channels: numChannels,
      sampleRate,
      duration
    };
  } catch (err) {
    return { valid: false, error: `Gagal membaca struktur WAV: ${err?.message || "Format tidak dikenal"}` };
  }
}
var WINDOWS_RESERVED_NAMES_RE;
var init_validator = __esm({
  "backend/services/validator.ts"() {
    WINDOWS_RESERVED_NAMES_RE = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;
  }
});

// backend/services/converter.ts
var converter_exports = {};
__export(converter_exports, {
  convertWavFileToMp3: () => convertWavFileToMp3,
  convertWavToMp3Buffer: () => convertWavToMp3Buffer,
  generateTestWav: () => generateTestWav,
  hasSystemFFmpeg: () => hasSystemFFmpeg
});
function hasSystemFFmpeg() {
  try {
    (0, import_child_process.execSync)("ffmpeg -version", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
function generateTestWav(durationSeconds = 2, sampleRate = 24e3, frequency = 440) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.max(0, 1 - t / durationSeconds);
    const sample = Math.sin(2 * Math.PI * frequency * t) * 0.5 * envelope;
    const intSample = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
    buffer.writeInt16LE(intSample, offset);
    offset += 2;
  }
  return buffer;
}
function parseWavPCM(buffer) {
  let offset = 12;
  let channels = 1;
  let sampleRate = 24e3;
  let bitsPerSample = 16;
  let audioFormat = 1;
  let dataOffset = 44;
  let dataSize = buffer.length - 44;
  while (offset < buffer.length - 8) {
    const chunkId = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkId === "fmt ") {
      audioFormat = buffer.readUInt16LE(offset + 8);
      channels = buffer.readUInt16LE(offset + 10);
      sampleRate = buffer.readUInt32LE(offset + 12);
      bitsPerSample = buffer.readUInt16LE(offset + 22);
    } else if (chunkId === "data") {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, buffer.length - dataOffset);
      break;
    }
    offset += 8 + chunkSize + chunkSize % 2;
  }
  const bytesPerSample = Math.max(1, Math.floor(bitsPerSample / 8));
  const numSamples = Math.floor(dataSize / (bytesPerSample * channels));
  const left = new Int16Array(numSamples);
  const right = channels > 1 ? new Int16Array(numSamples) : void 0;
  let readPtr = dataOffset;
  for (let i = 0; i < numSamples; i++) {
    if (readPtr + bytesPerSample > buffer.length) break;
    let sampleVal = 0;
    if (bitsPerSample === 16) {
      sampleVal = buffer.readInt16LE(readPtr);
    } else if (bitsPerSample === 32) {
      if (audioFormat === 3) {
        const f = buffer.readFloatLE(readPtr);
        sampleVal = Math.max(-32768, Math.min(32767, Math.round(f * 32767)));
      } else {
        sampleVal = Math.round(buffer.readInt32LE(readPtr) / 65536);
      }
    } else if (bitsPerSample === 24) {
      const b0 = buffer[readPtr];
      const b1 = buffer[readPtr + 1];
      const b2 = buffer[readPtr + 2];
      let val = b2 << 16 | b1 << 8 | b0;
      if (val & 8388608) val |= ~16777215;
      sampleVal = Math.round(val / 256);
    } else if (bitsPerSample === 8) {
      sampleVal = (buffer.readUInt8(readPtr) - 128) * 256;
    }
    left[i] = Math.max(-32768, Math.min(32767, sampleVal));
    readPtr += bytesPerSample;
    if (channels > 1 && right) {
      if (readPtr + bytesPerSample <= buffer.length) {
        let rightVal = 0;
        if (bitsPerSample === 16) {
          rightVal = buffer.readInt16LE(readPtr);
        } else if (bitsPerSample === 32) {
          if (audioFormat === 3) {
            const f = buffer.readFloatLE(readPtr);
            rightVal = Math.max(-32768, Math.min(32767, Math.round(f * 32767)));
          } else {
            rightVal = Math.round(buffer.readInt32LE(readPtr) / 65536);
          }
        } else if (bitsPerSample === 24) {
          const b0 = buffer[readPtr];
          const b1 = buffer[readPtr + 1];
          const b2 = buffer[readPtr + 2];
          let val = b2 << 16 | b1 << 8 | b0;
          if (val & 8388608) val |= ~16777215;
          rightVal = Math.round(val / 256);
        } else if (bitsPerSample === 8) {
          rightVal = (buffer.readUInt8(readPtr) - 128) * 256;
        }
        right[i] = Math.max(-32768, Math.min(32767, rightVal));
        readPtr += bytesPerSample;
      }
    }
  }
  return { channels, sampleRate, leftChannel: left, rightChannel: right };
}
function getMp3Encoder() {
  if (cachedMp3EncoderClass) return cachedMp3EncoderClass;
  try {
    const candidates = [
      import_path3.default.resolve("node_modules/@breezystack/lamejs/dist/lamejs.iife.js"),
      import_path3.default.join(process.cwd(), "node_modules/@breezystack/lamejs/dist/lamejs.iife.js")
    ];
    for (const iifePath of candidates) {
      if (import_fs3.default.existsSync(iifePath)) {
        const code = import_fs3.default.readFileSync(iifePath, "utf8");
        const mod = new Function(code + "; return lamejs;")();
        if (mod && typeof mod.Mp3Encoder === "function") {
          cachedMp3EncoderClass = mod.Mp3Encoder;
          return cachedMp3EncoderClass;
        }
      }
    }
  } catch (e) {
    console.warn("[Converter] Could not load iife lamejs:", e);
  }
  return null;
}
function convertWavToMp3Buffer(wavBuffer, bitrateKbps = 192) {
  const { channels, sampleRate, leftChannel, rightChannel } = parseWavPCM(wavBuffer);
  const Mp3EncoderClass = getMp3Encoder();
  if (!Mp3EncoderClass) {
    throw new Error("LAME MP3 Encoder tidak tersedia di runtime.");
  }
  const encoder = new Mp3EncoderClass(channels, sampleRate, bitrateKbps);
  const mp3Data = [];
  const sampleBlockSize = 1152;
  const numSamples = leftChannel.length;
  for (let i = 0; i < numSamples; i += sampleBlockSize) {
    const leftChunk = leftChannel.subarray(i, i + sampleBlockSize);
    let mp3buf;
    if (channels === 1 || !rightChannel) {
      mp3buf = encoder.encodeBuffer(leftChunk);
    } else {
      const rightChunk = rightChannel.subarray(i, i + sampleBlockSize);
      mp3buf = encoder.encodeBuffer(leftChunk, rightChunk);
    }
    if (mp3buf.length > 0) {
      mp3Data.push(Buffer.from(mp3buf));
    }
  }
  const flushBuf = encoder.flush();
  if (flushBuf.length > 0) {
    mp3Data.push(Buffer.from(flushBuf));
  }
  const mp3Buffer = Buffer.concat(mp3Data);
  const duration = Math.round(numSamples / sampleRate * 100) / 100;
  return { mp3Buffer, duration };
}
async function convertWavFileToMp3(wavPath, outputPath, bitrateKbps = 192) {
  try {
    if (!import_fs3.default.existsSync(wavPath)) {
      return { success: false, error: `File WAV sumber tidak ditemukan: ${wavPath}` };
    }
    const wavBuffer = import_fs3.default.readFileSync(wavPath);
    const wavCheck = validateWavBuffer(wavBuffer);
    if (!wavCheck.valid) {
      return { success: false, error: wavCheck.error || "File WAV tidak valid" };
    }
    const settings = storageService.getSettings();
    let mp3Buffer = null;
    let duration = wavCheck.duration || 0;
    if (settings.conversionMode === "ffmpeg" && hasSystemFFmpeg()) {
      try {
        (0, import_child_process.execSync)(`ffmpeg -y -i "${wavPath}" -b:a ${bitrateKbps}k "${outputPath}"`, { stdio: "pipe" });
        if (import_fs3.default.existsSync(outputPath)) {
          const stats2 = import_fs3.default.statSync(outputPath);
          return {
            success: true,
            mp3Path: outputPath,
            mp3Size: stats2.size,
            duration
          };
        }
      } catch (e) {
        console.warn("System ffmpeg failed, falling back to built-in encoder", e.message);
      }
    }
    const result = convertWavToMp3Buffer(wavBuffer, bitrateKbps);
    mp3Buffer = result.mp3Buffer;
    duration = result.duration;
    if (!mp3Buffer || mp3Buffer.length < 128) {
      return { success: false, error: "Hasil konversi MP3 kosong atau korup." };
    }
    import_fs3.default.writeFileSync(outputPath, mp3Buffer);
    if (!import_fs3.default.existsSync(outputPath)) {
      return { success: false, error: "File MP3 gagal ditulis ke disk." };
    }
    const stats = import_fs3.default.statSync(outputPath);
    if (stats.size === 0) {
      return { success: false, error: "Ukuran file MP3 yang tersimpan adalah 0 byte." };
    }
    return {
      success: true,
      mp3Path: outputPath,
      mp3Size: stats.size,
      duration
    };
  } catch (err) {
    return {
      success: false,
      error: `Kesalahan konversi audio: ${err?.message || "Error tidak diketahui"}`
    };
  }
}
var import_fs3, import_path3, import_child_process, cachedMp3EncoderClass;
var init_converter = __esm({
  "backend/services/converter.ts"() {
    import_fs3 = __toESM(require("fs"), 1);
    import_path3 = __toESM(require("path"), 1);
    import_child_process = require("child_process");
    init_validator();
    init_storage();
    cachedMp3EncoderClass = null;
  }
});

// api/api/index.ts
var api_exports = {};
__export(api_exports, {
  default: () => api_default
});
module.exports = __toCommonJS(api_exports);
var import_express7 = __toESM(require("express"));
var import_cors = __toESM(require("cors"));
init_config();

// backend/routes/jobs.ts
var import_express = require("express");
init_storage();
init_validator();

// backend/services/queue.ts
var import_events = __toESM(require("events"), 1);
var import_path4 = __toESM(require("path"), 1);
var import_fs4 = __toESM(require("fs"), 1);
var import_crypto = __toESM(require("crypto"), 1);
init_storage();
init_converter();
init_config();
init_validator();
var QueueManager = class extends import_events.default {
  constructor() {
    super();
    this.queues = /* @__PURE__ */ new Map();
    this.startHeartbeatCheck();
  }
  getQueue(rawClientId) {
    const safeId = sanitizeClientId(rawClientId);
    let q = this.queues.get(safeId);
    if (!q) {
      q = {
        clientId: safeId,
        state: "IDLE",
        currentJobId: null,
        isProcessing: false,
        retryTimeoutTimer: null,
        sessionToken: import_crypto.default.randomBytes(16).toString("hex"),
        extensionStatus: {
          connected: false,
          aiStudioConnected: false,
          lastPing: 0,
          version: "1.0.0"
        }
      };
      this.queues.set(safeId, q);
    }
    return q;
  }
  getSessionToken(clientId) {
    return this.getQueue(clientId).sessionToken;
  }
  getQueueState(clientId) {
    return this.getQueue(clientId).state;
  }
  getCurrentJob(clientId) {
    const q = this.getQueue(clientId);
    if (!q.currentJobId) return null;
    return storageService.getJob(q.clientId, q.currentJobId) || null;
  }
  sortJobsAscending(jobs) {
    return [...jobs].sort((a, b) => {
      const orderA = Number.isFinite(Number(a?.order)) && Number(a.order) > 0 ? Number(a.order) : Number.MAX_SAFE_INTEGER;
      const orderB = Number.isFinite(Number(b?.order)) && Number(b.order) > 0 ? Number(b.order) : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return (Number(a?.createdAt) || 0) - (Number(b?.createdAt) || 0);
    });
  }
  getJobForExtension(clientId) {
    let q = this.getQueue(clientId);
    if (q.state !== "RUNNING") {
      for (const otherQ of this.queues.values()) {
        if (otherQ.state === "RUNNING") {
          q = otherQ;
          break;
        }
      }
    }
    if (q.state !== "RUNNING") {
      return null;
    }
    const allJobs = this.sortJobsAscending(storageService.getJobs(q.clientId));
    const lowestPending = allJobs.find((j) => j.status === "PENDING" || j.status === "DRAFT" || j.status === "RETRYING");
    if (q.currentJobId) {
      const job = allJobs.find((j) => j.id === q.currentJobId);
      if (job && ["SENDING_TEXT", "PREPARING", "WAITING_AUDIO", "GENERATING", "DOWNLOADING", "UPLOADING"].includes(job.status)) {
        if (!lowestPending || job.order <= lowestPending.order) {
          return job;
        }
      }
    }
    const inFlight = allJobs.find((j) => ["SENDING_TEXT", "PREPARING", "WAITING_AUDIO", "GENERATING"].includes(j.status));
    if (inFlight && (!lowestPending || inFlight.order <= lowestPending.order)) {
      q.currentJobId = inFlight.id;
      q.isProcessing = true;
      return inFlight;
    }
    if (lowestPending) {
      q.currentJobId = lowestPending.id;
      q.isProcessing = true;
      this.setJobStatus(q.clientId, lowestPending.id, "SENDING_TEXT", "Mengirim data teks ke Google AI Studio.");
      return lowestPending;
    }
    q.state = "IDLE";
    q.currentJobId = null;
    q.isProcessing = false;
    this.emit("queue_state", { clientId: q.clientId, state: "IDLE" });
    return null;
  }
  getExtensionStatus(clientId) {
    const q = this.getQueue(clientId);
    const isAlive = Date.now() - q.extensionStatus.lastPing < 15e3;
    return {
      ...q.extensionStatus,
      connected: isAlive && q.extensionStatus.connected,
      aiStudioConnected: isAlive && q.extensionStatus.aiStudioConnected
    };
  }
  updateExtensionHeartbeat(clientId, data) {
    const q = this.getQueue(clientId);
    const wasConnected = q.extensionStatus.connected;
    q.extensionStatus = {
      ...q.extensionStatus,
      ...data,
      lastPing: Date.now(),
      connected: true
    };
    if (!wasConnected) {
      this.log(q.clientId, "INFO", "Ekstensi Chrome berhasil terhubung ke Backend.", void 0, { version: data.version });
      this.emit("extension_status", { clientId: q.clientId, status: this.getExtensionStatus(q.clientId) });
    }
  }
  markExtensionDisconnected(clientId) {
    const q = this.getQueue(clientId);
    if (q.extensionStatus.connected) {
      q.extensionStatus.connected = false;
      q.extensionStatus.aiStudioConnected = false;
      this.log(q.clientId, "WARN", "Koneksi dengan Ekstensi Chrome terputus.");
      this.emit("extension_status", { clientId: q.clientId, status: this.getExtensionStatus(q.clientId) });
    }
  }
  startHeartbeatCheck() {
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
      return;
    }
    const timer = setInterval(() => {
      const now = Date.now();
      for (const q of this.queues.values()) {
        const active = now - q.extensionStatus.lastPing < 15e3;
        if (q.extensionStatus.connected && !active) {
          this.markExtensionDisconnected(q.clientId);
        }
      }
    }, 5e3);
    timer.unref?.();
  }
  log(clientId, level, message, jobId, details) {
    const safeId = sanitizeClientId(clientId);
    const detailStr = details ? typeof details === "string" ? details : JSON.stringify(details) : void 0;
    const item = storageService.addLog(safeId, {
      level,
      message,
      jobId,
      details: detailStr
    });
    this.emit("log", { clientId: safeId, ...item });
  }
  // --- QUEUE ACTIONS ---
  syncCompletedAndQueue(clientId, syncPayload) {
    const q = this.getQueue(clientId);
    if (!syncPayload) return;
    const completedIdSet = new Set(
      Array.isArray(syncPayload.completedIds) ? syncPayload.completedIds.filter(Boolean) : []
    );
    const completedNameSet = new Set(
      Array.isArray(syncPayload.completedFilenames) ? syncPayload.completedFilenames.map((fn) => String(fn || "").trim().replace(/\.(wav|mp3)$/i, "").toLowerCase()).filter(Boolean) : []
    );
    const existingJobs = storageService.getJobs(q.clientId);
    const existingById = new Map(existingJobs.map((j) => [j.id, j]));
    let dirty = false;
    for (const job of existingJobs) {
      const normName = String(job.filename || "").trim().replace(/\.(wav|mp3)$/i, "").toLowerCase();
      if ((completedIdSet.has(job.id) || normName && completedNameSet.has(normName)) && job.status !== "COMPLETED") {
        job.status = "COMPLETED";
        job.completedAt = job.completedAt || Date.now();
        job.error = void 0;
        dirty = true;
      }
    }
    if (Array.isArray(syncPayload.jobs)) {
      for (const incoming of syncPayload.jobs) {
        if (!incoming || !incoming.id || !incoming.filename) continue;
        const normName = String(incoming.filename).trim().replace(/\.(wav|mp3)$/i, "").toLowerCase();
        const isMarkedCompleted = incoming.status === "COMPLETED" || completedIdSet.has(incoming.id) || normName && completedNameSet.has(normName);
        const existing = existingById.get(incoming.id);
        if (existing) {
          if (isMarkedCompleted && existing.status !== "COMPLETED") {
            existing.status = "COMPLETED";
            existing.completedAt = existing.completedAt || incoming.completedAt || Date.now();
            existing.error = void 0;
            dirty = true;
          } else if (!isMarkedCompleted && existing.status !== "COMPLETED" && (incoming.status === "PENDING" || incoming.status === "FAILED" || incoming.status === "CANCELLED") && existing.status !== incoming.status) {
            existing.status = incoming.status;
            existing.order = Number(incoming.order) || existing.order;
            dirty = true;
          }
        } else {
          const newJob = {
            id: incoming.id,
            order: Number(incoming.order) || existingJobs.length + 1,
            filename: incoming.filename,
            text: incoming.text || incoming.filename,
            status: isMarkedCompleted ? "COMPLETED" : incoming.status || "PENDING",
            retryCount: Number(incoming.retryCount) || 0,
            maxRetries: Number(incoming.maxRetries) || 3,
            createdAt: Number(incoming.createdAt) || Date.now(),
            updatedAt: Number(incoming.updatedAt) || Date.now(),
            completedAt: isMarkedCompleted ? incoming.completedAt || Date.now() : void 0,
            clientId: q.clientId
          };
          existingJobs.push(newJob);
          existingById.set(newJob.id, newJob);
          dirty = true;
        }
      }
    }
    if (dirty) {
      storageService.saveJobs(q.clientId, existingJobs);
    }
  }
  async startQueue(clientId) {
    const q = this.getQueue(clientId);
    if (q.state === "RUNNING") {
      return { success: false, message: "Antrean sedang berjalan." };
    }
    const extStatus = this.getExtensionStatus(q.clientId);
    const settings = storageService.getSettings(q.clientId);
    if (!settings.mockMode && !extStatus.connected) {
      this.log(q.clientId, "WARN", "Ekstensi Chrome belum terhubung ke workspace PC ini. Harap sambungkan ekstensi terlebih dahulu.");
      return { success: false, message: "Ekstensi Chrome belum terhubung ke workspace PC ini." };
    }
    q.currentJobId = null;
    q.isProcessing = false;
    const staleStatuses = /* @__PURE__ */ new Set([
      "SENDING_TEXT",
      "PREPARING",
      "WAITING_AUDIO",
      "GENERATING",
      "DOWNLOADING",
      "UPLOADING",
      "CONVERTING",
      "SAVING",
      "VERIFYING"
    ]);
    const currentJobs = storageService.getJobs(q.clientId);
    for (const job of currentJobs) {
      if (staleStatuses.has(job.status)) {
        storageService.updateJob(q.clientId, job.id, { status: "PENDING" });
      }
    }
    const refreshedJobs = this.sortJobsAscending(storageService.getJobs(q.clientId));
    const hasUnfinished = refreshedJobs.some(
      (j) => j.status === "PENDING" || j.status === "DRAFT" || j.status === "RETRYING"
    );
    if (!hasUnfinished) {
      q.state = "IDLE";
      this.emit("queue_state", { clientId: q.clientId, state: "IDLE" });
      return {
        success: false,
        message: "Seluruh pekerjaan sudah selesai (COMPLETED). Tambahkan teks baru jika ingin memproses lagi."
      };
    }
    q.state = "RUNNING";
    this.log(q.clientId, "INFO", "Antrean pemrosesan TTS dimulai untuk pekerjaan yang belum selesai.");
    this.emit("queue_state", { clientId: q.clientId, state: q.state });
    this.processNextJob(q.clientId);
    return { success: true, message: "Antrean berhasil dijalankan." };
  }
  pauseQueue(clientId) {
    const q = this.getQueue(clientId);
    if (q.state !== "RUNNING") {
      return { success: false, message: "Antrean tidak sedang berjalan." };
    }
    q.state = "PAUSED";
    if (q.retryTimeoutTimer) {
      clearTimeout(q.retryTimeoutTimer);
      q.retryTimeoutTimer = null;
    }
    this.log(q.clientId, "INFO", "Antrean pemrosesan dijeda (PAUSED).");
    this.emit("queue_state", { clientId: q.clientId, state: q.state });
    return { success: true, message: "Antrean berhasil dijeda." };
  }
  resumeQueue(clientId) {
    const q = this.getQueue(clientId);
    if (q.state !== "PAUSED") {
      return { success: false, message: "Antrean tidak dalam status jeda." };
    }
    q.state = "RUNNING";
    this.log(q.clientId, "INFO", "Antrean pemrosesan dilanjutkan (RESUMED).");
    this.emit("queue_state", { clientId: q.clientId, state: q.state });
    this.processNextJob(q.clientId);
    return { success: true, message: "Antrean dilanjutkan." };
  }
  stopQueue(clientId) {
    const q = this.getQueue(clientId);
    q.state = "STOPPED";
    if (q.retryTimeoutTimer) {
      clearTimeout(q.retryTimeoutTimer);
      q.retryTimeoutTimer = null;
    }
    if (q.currentJobId) {
      const job = storageService.getJob(q.clientId, q.currentJobId);
      if (job && job.status !== "COMPLETED" && job.status !== "FAILED") {
        storageService.updateJob(q.clientId, q.currentJobId, { status: "CANCELLED" });
      }
      q.currentJobId = null;
    }
    q.isProcessing = false;
    this.log(q.clientId, "WARN", "Antrean dihentikan (STOPPED). Pekerjaan aktif dibatalkan dengan aman.");
    this.emit("queue_state", { clientId: q.clientId, state: q.state });
    return { success: true, message: "Antrean berhasil dihentikan." };
  }
  // --- JOB PROCESSING ---
  async processNextJob(clientId) {
    const q = this.getQueue(clientId);
    if (q.state !== "RUNNING" || q.isProcessing) {
      return;
    }
    const jobs = this.sortJobsAscending(storageService.getJobs(q.clientId));
    const nextJob = jobs.find((j) => j.status === "PENDING" || j.status === "DRAFT" || j.status === "RETRYING");
    if (!nextJob) {
      q.state = "IDLE";
      q.currentJobId = null;
      q.isProcessing = false;
      this.log(q.clientId, "SUCCESS", "Seluruh antrean pekerjaan TTS telah selesai.");
      this.emit("queue_state", { clientId: q.clientId, state: q.state });
      return;
    }
    q.isProcessing = true;
    q.currentJobId = nextJob.id;
    this.setJobStatus(q.clientId, nextJob.id, "PREPARING", "Mempersiapkan pekerjaan & memvalidasi teks.");
    this.log(q.clientId, "INFO", `Pekerjaan ${nextJob.order} (${nextJob.filename}) disiapkan.`, nextJob.id);
    const settings = storageService.getSettings(q.clientId);
    if (settings.mockMode) {
      await this.runMockPipeline(q.clientId, nextJob);
      q.isProcessing = false;
      if (q.state === "RUNNING") {
        setTimeout(() => this.processNextJob(q.clientId), 1e3);
      }
      return;
    }
    const extStatus = this.getExtensionStatus(q.clientId);
    if (!extStatus.connected) {
      await this.handleJobFailure(q.clientId, nextJob.id, "Ekstensi Chrome terputus saat akan memproses pekerjaan.");
      return;
    }
    this.setJobStatus(q.clientId, nextJob.id, "SENDING_TEXT", "Mengirim data teks ke Google AI Studio.");
    this.emit("job_dispatch", {
      clientId: q.clientId,
      jobId: nextJob.id,
      order: nextJob.order,
      filename: nextJob.filename,
      text: nextJob.text,
      aiStudioUrl: settings.aiStudioUrl
    });
  }
  setJobStatus(clientId, jobId, status, message, extra) {
    const updated = storageService.updateJob(clientId, jobId, {
      status,
      ...extra
    });
    if (updated) {
      if (message) {
        const logMap = {
          COMPLETED: "SUCCESS",
          FAILED: "ERROR",
          RETRYING: "WARN"
        };
        const level = logMap[status] || "INFO";
        this.log(clientId, level, `[${updated.filename}] ${message}`, jobId);
      }
      this.emit("job_update", { clientId, job: updated });
    }
    return updated;
  }
  async handleExtensionReport(clientId, jobId, step, payload) {
    const q = this.getQueue(clientId);
    const job = storageService.getJob(clientId, jobId);
    if (!job) return;
    if (q.currentJobId && q.currentJobId !== jobId) {
      const tracked = storageService.getJob(clientId, q.currentJobId);
      if (step === "TEXT_INSERTED" && (!tracked || job.order < tracked.order)) {
        q.currentJobId = jobId;
        q.isProcessing = true;
      } else {
        return;
      }
    }
    if (!q.currentJobId && q.state === "RUNNING") {
      q.currentJobId = jobId;
      q.isProcessing = true;
    }
    switch (step) {
      case "TEXT_INSERTED":
        this.setJobStatus(clientId, jobId, "PREPARING", "Teks berhasil dimasukkan ke kolom Google AI Studio.");
        break;
      case "RUN_CLICKED":
        this.setJobStatus(clientId, jobId, "GENERATING", "Tombol Run ditekan. Memulai proses generasi suara...");
        break;
      case "GENERATION_STARTED":
        this.setJobStatus(clientId, jobId, "WAITING_AUDIO", "Generasi sedang berjalan di Google AI Studio...");
        break;
      case "GENERATION_COMPLETED":
        this.setJobStatus(clientId, jobId, "DOWNLOADING", "Generasi suara selesai, mendeteksi elemen audio...");
        break;
      case "AUDIO_DETECTED":
        this.setJobStatus(clientId, jobId, "UPLOADING", "Audio WAV terdeteksi di halaman, menyimpan ke folder unduhan...");
        break;
      case "JOB_COMPLETED": {
        this.setJobStatus(clientId, jobId, "COMPLETED", `Selesai! File WAV "${payload?.filename || job.filename}" tersimpan di folder unduhan.`, {
          completedAt: Date.now(),
          error: void 0
        });
        if (q.currentJobId === jobId || !q.currentJobId) {
          q.isProcessing = false;
          q.currentJobId = null;
        }
        if (q.state === "RUNNING") {
          setTimeout(() => this.processNextJob(clientId), 50);
        }
        break;
      }
      case "JOB_FAILED":
        if (payload?.retrying === true && !payload?.finalFailure) {
          if (q.retryTimeoutTimer) {
            clearTimeout(q.retryTimeoutTimer);
            q.retryTimeoutTimer = null;
          }
          q.currentJobId = jobId;
          q.isProcessing = true;
          this.setJobStatus(
            clientId,
            jobId,
            "RETRYING",
            `Terkendala (${payload?.error || "kesalahan sementara"}). Mengulang otomatis scene #${job.order} (${payload?.retryCount || 1}/${job.maxRetries || 3})...`,
            {
              retryCount: Number(payload?.retryCount) || (job.retryCount || 0) + 1,
              error: payload?.error
            }
          );
          break;
        }
        await this.handleJobFailure(clientId, jobId, payload?.error || "Ekstensi melaporkan kegagalan pada AI Studio.");
        break;
    }
  }
  async handleWavReceived(clientId, jobId, wavBuffer, _originalName, jobObj) {
    const q = this.getQueue(clientId);
    const job = jobObj || storageService.getJob(clientId, jobId) || storageService.findJobByFilename(clientId, jobId) || storageService.findJobByFilename(clientId, _originalName || "");
    if (!job) {
      return { success: false, error: "Pekerjaan tidak ditemukan di sistem antrean." };
    }
    const resolvedJobId = job.id;
    const resolvedClientId = job.clientId || clientId;
    const resolvedQueue = this.getQueue(resolvedClientId);
    const paths = getClientPaths(resolvedClientId);
    const safeBase = sanitizeFilename(job.filename);
    const wavFileName = `${safeBase}.wav`;
    const mp3FileName = `${safeBase}.mp3`;
    const wavPath = import_path4.default.join(paths.wavDir, wavFileName);
    const mp3Path = import_path4.default.join(paths.mp3Dir, mp3FileName);
    try {
      this.setJobStatus(resolvedClientId, resolvedJobId, "SAVING", `Menyimpan WAV asli (${(wavBuffer.length / 1024).toFixed(1)} KB)...`);
      import_fs4.default.writeFileSync(wavPath, wavBuffer);
      storageService.setAudioBuffer(resolvedClientId, safeBase, "wav", wavBuffer);
      this.setJobStatus(resolvedClientId, resolvedJobId, "CONVERTING", "Mengonversi audio WAV ke MP3...");
      const settings = storageService.getSettings(resolvedClientId);
      const convResult = await convertWavFileToMp3(wavPath, mp3Path, settings.mp3Bitrate);
      if (!convResult.success || !convResult.mp3Path) {
        const failedWav = import_path4.default.join(paths.failedDir, wavFileName);
        try {
          import_fs4.default.copyFileSync(wavPath, failedWav);
        } catch {
        }
        await this.handleJobFailure(resolvedClientId, resolvedJobId, `Konversi MP3 gagal: ${convResult.error || "Error tidak diketahui"}`);
        return { success: false, error: convResult.error };
      }
      this.setJobStatus(resolvedClientId, resolvedJobId, "VERIFYING", "Memverifikasi kelengkapan dan ukuran file MP3...");
      if (!import_fs4.default.existsSync(mp3Path) || import_fs4.default.statSync(mp3Path).size === 0) {
        await this.handleJobFailure(resolvedClientId, resolvedJobId, "Verifikasi gagal: File MP3 tidak ditemukan atau berukuran 0 byte.");
        return { success: false, error: "Verifikasi file MP3 gagal." };
      }
      try {
        const mp3Buf = import_fs4.default.readFileSync(mp3Path);
        storageService.setAudioBuffer(resolvedClientId, safeBase, "mp3", mp3Buf, convResult.duration);
      } catch {
      }
      this.setJobStatus(resolvedClientId, resolvedJobId, "COMPLETED", `Selesai! MP3 tersimpan: ${mp3FileName} (${(convResult.mp3Size / 1024).toFixed(1)} KB)`, {
        duration: convResult.duration,
        wavSize: wavBuffer.length,
        mp3Size: convResult.mp3Size,
        wavPath,
        mp3Path,
        completedAt: Date.now(),
        error: void 0
      });
      if (resolvedQueue.currentJobId === resolvedJobId || !resolvedQueue.currentJobId) {
        resolvedQueue.isProcessing = false;
        resolvedQueue.currentJobId = null;
      }
      if (resolvedQueue.state === "RUNNING") {
        setTimeout(() => this.processNextJob(resolvedClientId), 50);
      }
      return { success: true };
    } catch (err) {
      await this.handleJobFailure(resolvedClientId, resolvedJobId, `Kesalahan pemrosesan audio: ${err?.message || "Error internal"}`);
      return { success: false, error: err?.message };
    }
  }
  async handleJobFailure(clientId, jobId, errorMsg) {
    const q = this.getQueue(clientId);
    const job = storageService.getJob(clientId, jobId);
    if (!job) return;
    const settings = storageService.getSettings(clientId);
    const currentRetries = job.retryCount || 0;
    if (settings.autoRetry && currentRetries < settings.maxRetries && q.state === "RUNNING") {
      const nextAttempt = currentRetries + 1;
      const delays = settings.retryDelays || [5e3, 15e3, 3e4];
      const delayMs = delays[Math.min(currentRetries, delays.length - 1)] || 1e4;
      this.setJobStatus(clientId, jobId, "RETRYING", `Percobaan gagal (${errorMsg}). Mencoba kembali (${nextAttempt}/${settings.maxRetries}) dalam ${delayMs / 1e3} detik...`, {
        retryCount: nextAttempt,
        error: errorMsg
      });
      q.retryTimeoutTimer = setTimeout(async () => {
        if (q.state === "RUNNING" && q.currentJobId === jobId) {
          this.log(clientId, "INFO", `Menjalankan ulang pekerjaan ${job.order} (Percobaan ke-${nextAttempt}).`, jobId);
          q.isProcessing = false;
          this.processNextJob(clientId);
        }
      }, delayMs);
      return;
    }
    this.setJobStatus(clientId, jobId, "FAILED", `Pekerjaan gagal setelah ${currentRetries} percobaan: ${errorMsg}`, {
      error: errorMsg
    });
    this.log(clientId, "ERROR", `Pekerjaan ${job.order} (${job.filename}) ditandai FAILED.`, jobId, errorMsg);
    q.isProcessing = false;
    q.currentJobId = null;
    if (settings.stopWhenFailed) {
      this.stopQueue(clientId);
      return;
    }
    if (settings.skipFailedJobs && q.state === "RUNNING") {
      setTimeout(() => this.processNextJob(clientId), 1500);
    }
  }
  retrySingleJob(clientId, jobId) {
    const job = storageService.getJob(clientId, jobId);
    if (!job) return false;
    this.setJobStatus(clientId, jobId, "PENDING", "Pekerjaan diatur ulang ke status antrean (PENDING).", {
      retryCount: 0,
      error: void 0
    });
    const q = this.getQueue(clientId);
    if (q.state === "RUNNING" && !q.isProcessing) {
      this.processNextJob(clientId);
    }
    return true;
  }
  async runMockPipeline(clientId, job) {
    this.log(clientId, "INFO", `[MOCK MODE] Mensimulasikan pembuatan audio untuk ${job.filename}...`, job.id);
    this.setJobStatus(clientId, job.id, "GENERATING", "[MOCK MODE] Mensimulasikan generasi suara...");
    await new Promise((r) => setTimeout(r, 1200));
    this.setJobStatus(clientId, job.id, "DOWNLOADING", "[MOCK MODE] Membuat sampel audio sintetis...");
    const duration = Math.min(60, Math.max(2, Math.round(job.text.length / 15)));
    const syntheticWav = generateTestWav(duration);
    await new Promise((r) => setTimeout(r, 600));
    await this.handleWavReceived(clientId, job.id, syntheticWav, `${job.filename}.wav`);
  }
};
var queueManager = new QueueManager();

// backend/routes/common.ts
init_config();
function extractClientId(req) {
  const header = req.headers["x-client-id"] || req.headers["x-session-token"];
  const query = req.query.clientId;
  const body = req.body?.clientId;
  return sanitizeClientId(header || query || body || "default");
}

// backend/routes/jobs.ts
var router = (0, import_express.Router)();
router.get("/", (req, res) => {
  const clientId = extractClientId(req);
  const jobs = storageService.getJobs(clientId);
  res.json({ success: true, jobs });
});
router.get("/history", (req, res) => {
  const clientId = extractClientId(req);
  const history = storageService.getHistory(clientId);
  res.json({ success: true, history });
});
router.post("/", (req, res) => {
  const clientId = extractClientId(req);
  const body = req.body;
  const items = Array.isArray(body) ? body : body.items ? body.items : [body];
  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, error: "Tidak ada data teks yang dikirim." });
  }
  const existingJobs = storageService.getJobs(clientId);
  const existingNames = new Set(existingJobs.map((j) => j.filename.toLowerCase()));
  let currentMaxOrder = existingJobs.reduce((max, j) => Math.max(max, j.order), 0);
  const newJobs = [];
  const errors = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.text || item.text.trim().length === 0) {
      errors.push(`Item ke-${i + 1}: Teks kosong.`);
      continue;
    }
    let rawFilename = item.filename ? item.filename.trim() : `audio_${currentMaxOrder + i + 1}`;
    let base = sanitizeFilename(rawFilename);
    if (existingNames.has(base.toLowerCase())) {
      let counter = 1;
      while (existingNames.has(`${base}_${counter}`.toLowerCase())) {
        counter++;
      }
      base = `${base}_${counter}`;
    }
    existingNames.add(base.toLowerCase());
    currentMaxOrder++;
    const job = {
      id: "job_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      order: item.order || currentMaxOrder,
      filename: base,
      text: item.text.trim(),
      status: "PENDING",
      retryCount: 0,
      maxRetries: 3,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      clientId
    };
    newJobs.push(job);
  }
  if (newJobs.length === 0) {
    return res.status(400).json({ success: false, error: "Gagal menambahkan pekerjaan.", details: errors });
  }
  storageService.addJobs(clientId, newJobs);
  queueManager.log(clientId, "INFO", `Menambahkan ${newJobs.length} pekerjaan teks baru ke antrean.`);
  res.json({
    success: true,
    addedCount: newJobs.length,
    jobs: newJobs,
    warnings: errors.length > 0 ? errors : void 0
  });
});
router.put("/:id", (req, res) => {
  const clientId = extractClientId(req);
  const { id } = req.params;
  const { filename, text, order } = req.body;
  const job = storageService.getJob(clientId, id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Pekerjaan tidak ditemukan." });
  }
  if (job.status === "GENERATING" || job.status === "CONVERTING") {
    return res.status(400).json({ success: false, error: "Tidak dapat mengubah pekerjaan yang sedang diproses." });
  }
  const updates = {};
  if (filename) {
    const clean = sanitizeFilename(filename);
    const valid = isValidFilename(clean);
    if (!valid.valid) {
      return res.status(400).json({ success: false, error: valid.error });
    }
    updates.filename = clean;
  }
  if (text !== void 0) {
    if (!text.trim()) {
      return res.status(400).json({ success: false, error: "Teks tidak boleh kosong." });
    }
    updates.text = text.trim();
  }
  if (typeof order === "number") {
    updates.order = order;
  }
  const updated = storageService.updateJob(clientId, id, updates);
  res.json({ success: true, job: updated });
});
router.delete("/:id", (req, res) => {
  const clientId = extractClientId(req);
  const { id } = req.params;
  const job = storageService.getJob(clientId, id);
  if (!job) {
    return res.status(404).json({ success: false, error: "Pekerjaan tidak ditemukan." });
  }
  if (job.status === "GENERATING" || job.status === "CONVERTING") {
    return res.status(400).json({ success: false, error: "Pekerjaan sedang aktif diproses." });
  }
  const deleted = storageService.deleteJob(clientId, id);
  queueManager.log(clientId, "INFO", `Pekerjaan ${job.order} (${job.filename}) dihapus.`);
  res.json({ success: deleted });
});
router.post("/reorder", (req, res) => {
  const clientId = extractClientId(req);
  const { jobIds } = req.body;
  if (!Array.isArray(jobIds)) {
    return res.status(400).json({ success: false, error: "jobIds harus berupa array string." });
  }
  const allJobs = storageService.getJobs(clientId);
  const idMap = new Map(allJobs.map((j) => [j.id, j]));
  const reordered = [];
  let order = 1;
  for (const id of jobIds) {
    const j = idMap.get(id);
    if (j) {
      j.order = order++;
      reordered.push(j);
      idMap.delete(id);
    }
  }
  for (const remaining of idMap.values()) {
    remaining.order = order++;
    reordered.push(remaining);
  }
  storageService.saveJobs(clientId, reordered);
  res.json({ success: true, jobs: reordered });
});
router.post("/clear-completed", (req, res) => {
  const clientId = extractClientId(req);
  storageService.clearCompleted(clientId);
  queueManager.log(clientId, "INFO", "Membersihkan pekerjaan yang sudah berstatus COMPLETED.");
  res.json({ success: true, jobs: storageService.getJobs(clientId) });
});
router.post("/clear-all", (req, res) => {
  const clientId = extractClientId(req);
  storageService.clearAllJobs(clientId);
  queueManager.log(clientId, "INFO", "Semua riwayat dan antrean teks berhasil dihapus/dikosongkan.");
  res.json({ success: true, jobs: storageService.getJobs(clientId) });
});
router.post("/:id/retry", (req, res) => {
  const clientId = extractClientId(req);
  const { id } = req.params;
  const success = queueManager.retrySingleJob(clientId, id);
  if (!success) {
    return res.status(404).json({ success: false, error: "Pekerjaan tidak ditemukan." });
  }
  res.json({ success: true });
});
router.post("/retry-all-failed", (req, res) => {
  const clientId = extractClientId(req);
  const jobs = storageService.getJobs(clientId);
  const failedJobs = jobs.filter((j) => j.status === "FAILED");
  for (const job of failedJobs) {
    storageService.updateJob(clientId, job.id, {
      status: "PENDING",
      retryCount: 0,
      error: void 0
    });
  }
  queueManager.log(clientId, "INFO", `Mengatur ulang ${failedJobs.length} pekerjaan FAILED ke antrean PENDING.`);
  if (failedJobs.length > 0 && queueManager.getQueueState(clientId) === "IDLE") {
    queueManager.startQueue(clientId);
  }
  res.json({ success: true, count: failedJobs.length });
});
var jobs_default = router;

// backend/routes/audio.ts
var import_express2 = require("express");
var import_multer = __toESM(require("multer"), 1);
var import_fs5 = __toESM(require("fs"), 1);
var import_path5 = __toESM(require("path"), 1);
var import_jszip = __toESM(require("jszip"), 1);
init_config();
init_storage();
init_validator();
var router2 = (0, import_express2.Router)();
var upload = (0, import_multer.default)({
  storage: import_multer.default.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "audio/wav" || file.mimetype === "audio/x-wav" || file.mimetype === "audio/wave" || file.originalname.toLowerCase().endsWith(".wav") || file.mimetype === "application/octet-stream") {
      cb(null, true);
    } else {
      cb(new Error("Hanya file audio WAV yang diperbolehkan."));
    }
  }
});
router2.get("/library", (req, res) => {
  const clientId = extractClientId(req);
  const library = storageService.getAudioLibrary(clientId);
  res.json({ success: true, clientId, items: library });
});
router2.post("/upload/:jobId", upload.single("audio"), async (req, res) => {
  const clientId = extractClientId(req);
  const { jobId } = req.params;
  const file = req.file;
  if (!file || !file.buffer) {
    return res.status(400).json({ success: false, error: "Tidak ada file WAV yang diunggah." });
  }
  let job = storageService.getJob(clientId, jobId) || storageService.findJobByFilename(clientId, file.originalname);
  if (!job) {
    const defaultName = file.originalname ? file.originalname.replace(/\.wav$/i, "") : "audio_track";
    job = storageService.getOrCreateJob(clientId, jobId, defaultName);
  }
  const wavCheck = validateWavBuffer(file.buffer);
  if (!wavCheck.valid) {
    queueManager.log(clientId, "ERROR", `File WAV yang diterima untuk ${job.filename} tidak valid: ${wavCheck.error}`, jobId);
    return res.status(400).json({ success: false, error: wavCheck.error });
  }
  queueManager.log(clientId, "INFO", `File WAV valid diterima (${(file.buffer.length / 1024).toFixed(1)} KB, ~${wavCheck.duration}s).`, jobId);
  const result = await queueManager.handleWavReceived(clientId, job.id, file.buffer, file.originalname, job);
  if (!result.success) {
    return res.status(500).json({ success: false, error: result.error });
  }
  res.json({ success: true, message: "Audio WAV berhasil diproses dan dikonversi ke MP3." });
});
router2.post("/upload-base64/:jobId", async (req, res) => {
  const clientId = extractClientId(req);
  const { jobId } = req.params;
  const { filename, base64Audio } = req.body;
  if (!base64Audio) {
    return res.status(400).json({ success: false, error: "Tidak ada data audio base64 yang dikirim." });
  }
  try {
    const buffer = Buffer.from(base64Audio, "base64");
    const safeName = filename || `audio_${Date.now()}`;
    const cleanName = safeName.replace(/\.(wav|mp3)$/i, "");
    let job = storageService.getJob(clientId, jobId) || storageService.findJobByFilename(clientId, cleanName);
    if (!job) {
      job = storageService.getOrCreateJob(clientId, jobId, cleanName);
    }
    const wavCheck = validateWavBuffer(buffer);
    if (!wavCheck.valid) {
      queueManager.log(clientId, "ERROR", `Buffer audio untuk ${job.filename} tidak valid: ${wavCheck.error}`, jobId);
      return res.status(400).json({ success: false, error: wavCheck.error });
    }
    queueManager.log(clientId, "INFO", `Audio base64 valid diterima (${(buffer.length / 1024).toFixed(1)} KB, ~${wavCheck.duration}s).`, jobId);
    const result = await queueManager.handleWavReceived(clientId, job.id, buffer, `${cleanName}.wav`, job);
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    res.json({ success: true, message: "Audio WAV berhasil diproses dan dikonversi ke MP3 via JSON payload." });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Error server saat memproses base64" });
  }
});
router2.post("/convert", upload.single("audio"), async (req, res) => {
  const clientId = extractClientId(req);
  const file = req.file;
  const bitrate = parseInt(req.body.bitrate, 10) || 192;
  if (!file || !file.buffer) {
    return res.status(400).json({ success: false, error: "Tidak ada file WAV yang diunggah untuk dikonversi." });
  }
  const wavCheck = validateWavBuffer(file.buffer);
  if (!wavCheck.valid) {
    return res.status(400).json({ success: false, error: `File bukan WAV PCM yang valid: ${wavCheck.error}` });
  }
  try {
    const rawName = req.body.filename || file.originalname || `audio_${Date.now()}`;
    const baseName = sanitizeFilename(rawName);
    const paths = getClientPaths(clientId);
    const wavFileName = `${baseName}.wav`;
    const mp3FileName = `${baseName}.mp3`;
    const wavPath = import_path5.default.join(paths.wavDir, wavFileName);
    const mp3Path = import_path5.default.join(paths.mp3Dir, mp3FileName);
    import_fs5.default.writeFileSync(wavPath, file.buffer);
    storageService.setAudioBuffer(clientId, baseName, "wav", file.buffer, wavCheck.duration);
    const { convertWavFileToMp3: convertWavFileToMp32 } = await Promise.resolve().then(() => (init_converter(), converter_exports));
    const convResult = await convertWavFileToMp32(wavPath, mp3Path, bitrate);
    if (!convResult.success || !convResult.mp3Path) {
      return res.status(500).json({ success: false, error: convResult.error || "Gagal mengonversi WAV ke MP3" });
    }
    const mp3Buffer = import_fs5.default.readFileSync(mp3Path);
    storageService.setAudioBuffer(clientId, baseName, "mp3", mp3Buffer, convResult.duration);
    queueManager.log(clientId, "SUCCESS", `[Konverter] Berkas ${wavFileName} (${(file.buffer.length / 1024).toFixed(1)} KB) berhasil dikonversi ke MP3 (${(mp3Buffer.length / 1024).toFixed(1)} KB, ${bitrate} kbps).`);
    res.json({
      success: true,
      message: "Konversi WAV ke MP3 berhasil diselesaikan.",
      baseName,
      wavFilename: wavFileName,
      mp3Filename: mp3FileName,
      wavSize: file.buffer.length,
      mp3Size: mp3Buffer.length,
      duration: convResult.duration,
      wavBase64: file.buffer.toString("base64"),
      mp3Base64: mp3Buffer.toString("base64")
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Error konversi internal" });
  }
});
router2.get("/payload/:baseName", (req, res) => {
  const clientId = extractClientId(req);
  const { baseName } = req.params;
  const safeBase = sanitizeFilename(baseName);
  const payload = storageService.getAudioPayload(clientId, safeBase);
  if (!payload) {
    return res.status(404).json({ success: false, error: "Audio payload tidak ditemukan." });
  }
  res.json({ success: true, baseName: safeBase, ...payload });
});
router2.get("/stream/:format/:baseName", (req, res) => {
  const clientId = extractClientId(req);
  const { format, baseName } = req.params;
  const safeBase = sanitizeFilename(baseName);
  if (format !== "wav" && format !== "mp3") {
    return res.status(400).send("Format tidak didukung.");
  }
  let filePath = storageService.getAudioFilePath(clientId, format, safeBase);
  if (!import_fs5.default.existsSync(filePath)) {
    const fallback = storageService.findAudioFileAcrossAllWorkspaces(format, safeBase);
    if (fallback) {
      filePath = fallback;
    }
  }
  const contentType = format === "wav" ? "audio/wav" : "audio/mpeg";
  if (!import_fs5.default.existsSync(filePath)) {
    const cachedBuf = storageService.getAudioBuffer(clientId, safeBase, format);
    if (cachedBuf && cachedBuf.length > 0) {
      res.writeHead(200, {
        "Content-Length": cachedBuf.length,
        "Content-Type": contentType,
        "Accept-Ranges": "bytes"
      });
      return res.end(cachedBuf);
    }
    return res.status(404).send("File audio tidak ditemukan.");
  }
  const stat = import_fs5.default.statSync(filePath);
  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;
    const file = import_fs5.default.createReadStream(filePath, { start, end });
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": contentType
    });
    file.pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": stat.size,
      "Content-Type": contentType,
      "Accept-Ranges": "bytes"
    });
    import_fs5.default.createReadStream(filePath).pipe(res);
  }
});
router2.get("/download/:format/:baseName", (req, res) => {
  const clientId = extractClientId(req);
  const { format, baseName } = req.params;
  const safeBase = sanitizeFilename(baseName);
  if (format !== "wav" && format !== "mp3") {
    return res.status(400).send("Format tidak didukung.");
  }
  const ext = format === "mp3" ? ".mp3" : ".wav";
  const downloadFilename = safeBase.toLowerCase().endsWith(ext) ? safeBase : `${safeBase}${ext}`;
  const contentType = format === "mp3" ? "audio/mpeg" : "audio/wav";
  let filePath = storageService.getAudioFilePath(clientId, format, safeBase);
  if (!import_fs5.default.existsSync(filePath)) {
    const fallback = storageService.findAudioFileAcrossAllWorkspaces(format, safeBase);
    if (fallback) {
      filePath = fallback;
    }
  }
  if (!import_fs5.default.existsSync(filePath)) {
    const cachedBuf = storageService.getAudioBuffer(clientId, safeBase, format);
    if (cachedBuf && cachedBuf.length > 0) {
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `attachment; filename="${downloadFilename}"`);
      res.setHeader("Content-Length", cachedBuf.length);
      return res.end(cachedBuf);
    }
    return res.status(404).json({ success: false, error: "File audio tidak ditemukan di penyimpanan server." });
  }
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${downloadFilename}"`);
  res.download(filePath, downloadFilename);
});
router2.delete("/all", (req, res) => {
  const clientId = extractClientId(req);
  const count = storageService.clearAllAudio(clientId);
  queueManager.log(clientId, "INFO", `Semua file audio (${count} berkas) di workspace ini berhasil dihapus.`);
  res.json({ success: true, count });
});
router2.delete("/:baseName", (req, res) => {
  const clientId = extractClientId(req);
  const { baseName } = req.params;
  const safeBase = sanitizeFilename(baseName);
  const deleted = storageService.deleteAudio(clientId, safeBase);
  if (!deleted) {
    return res.status(404).json({ success: false, error: "File tidak ditemukan untuk dihapus." });
  }
  queueManager.log(clientId, "INFO", `File audio "${safeBase}" dihapus dari penyimpanan.`);
  res.json({ success: true });
});
router2.post("/rename", (req, res) => {
  const clientId = extractClientId(req);
  const { oldBase, newBase } = req.body;
  if (!oldBase || !newBase) {
    return res.status(400).json({ success: false, error: "Parameter oldBase dan newBase wajib diisi." });
  }
  const safeOld = sanitizeFilename(oldBase);
  const safeNew = sanitizeFilename(newBase);
  const renamed = storageService.renameAudio(clientId, safeOld, safeNew);
  if (!renamed) {
    return res.status(404).json({ success: false, error: "File audio tidak dapat diubah namanya." });
  }
  queueManager.log(clientId, "INFO", `Nama file audio diubah dari "${safeOld}" menjadi "${safeNew}".`);
  res.json({ success: true, newBase: safeNew });
});
router2.get("/download-all-zip", async (req, res) => {
  try {
    const clientId = extractClientId(req);
    const paths = getClientPaths(clientId);
    const mp3Files = import_fs5.default.existsSync(paths.mp3Dir) ? import_fs5.default.readdirSync(paths.mp3Dir).filter((f) => f.endsWith(".mp3")) : [];
    if (mp3Files.length === 0) {
      return res.status(400).send("Belum ada file MP3 yang tersedia untuk diunduh di workspace ini.");
    }
    const zip = new import_jszip.default();
    for (const file of mp3Files) {
      const fullPath = import_path5.default.join(paths.mp3Dir, file);
      const content = import_fs5.default.readFileSync(fullPath);
      zip.file(file, content);
    }
    const zipBuffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
    const timestamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="AI_TTS_Audio_${clientId}_${timestamp}.zip"`,
      "Content-Length": zipBuffer.length
    });
    res.send(zipBuffer);
  } catch (err) {
    res.status(500).send(`Gagal membuat berkas ZIP: ${err?.message || "Error internal"}`);
  }
});
var audio_default = router2;

// backend/routes/queue.ts
var import_express3 = require("express");
init_storage();
var router3 = (0, import_express3.Router)();
router3.get("/status", (req, res) => {
  const clientId = extractClientId(req);
  const state = queueManager.getQueueState(clientId);
  const currentJob = queueManager.getCurrentJob(clientId);
  const extStatus = queueManager.getExtensionStatus(clientId);
  const jobs = storageService.getJobs(clientId);
  const total = jobs.length;
  const pending = jobs.filter((j) => j.status === "PENDING" || j.status === "DRAFT").length;
  const processing = jobs.filter(
    (j) => ["PREPARING", "SENDING_TEXT", "GENERATING", "WAITING_AUDIO", "DOWNLOADING", "UPLOADING", "CONVERTING", "SAVING", "VERIFYING", "RETRYING"].includes(j.status)
  ).length;
  const completed = jobs.filter((j) => j.status === "COMPLETED").length;
  const failed = jobs.filter((j) => j.status === "FAILED").length;
  res.json({
    success: true,
    clientId,
    state,
    currentJob,
    extensionStatus: extStatus,
    stats: {
      total,
      pending,
      processing,
      completed,
      failed
    }
  });
});
router3.post("/start", async (req, res) => {
  const clientId = extractClientId(req);
  if (req.body && (Array.isArray(req.body.completedIds) || Array.isArray(req.body.completedFilenames) || Array.isArray(req.body.jobs))) {
    queueManager.syncCompletedAndQueue(clientId, req.body);
  }
  const result = await queueManager.startQueue(clientId);
  res.json(result);
});
router3.post("/pause", (req, res) => {
  const clientId = extractClientId(req);
  const result = queueManager.pauseQueue(clientId);
  res.json(result);
});
router3.post("/resume", (req, res) => {
  const clientId = extractClientId(req);
  const result = queueManager.resumeQueue(clientId);
  res.json(result);
});
router3.post("/stop", (req, res) => {
  const clientId = extractClientId(req);
  const result = queueManager.stopQueue(clientId);
  res.json(result);
});
var queue_default = router3;

// backend/routes/settings.ts
var import_express4 = require("express");
init_storage();
var router4 = (0, import_express4.Router)();
router4.get("/", (req, res) => {
  const clientId = extractClientId(req);
  res.json({ success: true, clientId, settings: storageService.getSettings(clientId) });
});
router4.post("/", (req, res) => {
  const clientId = extractClientId(req);
  const updates = req.body;
  const updated = storageService.saveSettings(clientId, updates);
  queueManager.log(clientId, "INFO", "Pengaturan aplikasi diperbarui untuk workspace ini.");
  res.json({ success: true, clientId, settings: updated });
});
var settings_default = router4;

// backend/routes/logs.ts
var import_express5 = require("express");
init_storage();
var router5 = (0, import_express5.Router)();
var sseClients = /* @__PURE__ */ new Set();
function broadcastEvent(type, data) {
  const targetClientId = data?.clientId;
  const payload = `event: ${type}
data: ${JSON.stringify(data)}

`;
  for (const client of sseClients) {
    if (targetClientId && targetClientId !== client.clientId) {
      continue;
    }
    try {
      client.res.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}
queueManager.on("log", (data) => broadcastEvent("log", data));
queueManager.on("job_update", (data) => broadcastEvent("job_update", data.job || data));
queueManager.on("queue_state", (data) => broadcastEvent("queue_state", data));
queueManager.on("extension_status", (data) => broadcastEvent("extension_status", data.status || data));
queueManager.on("job_dispatch", (data) => broadcastEvent("job_dispatch", data));
queueManager.on("mcp_jobs_added", (data) => broadcastEvent("mcp_jobs_added", data));
queueManager.on("mcp_start_queue", (data) => broadcastEvent("mcp_start_queue", data));
router5.get("/", (req, res) => {
  const clientId = extractClientId(req);
  const limit = req.query.limit ? parseInt(req.query.limit, 10) : 200;
  res.json({ success: true, clientId, logs: storageService.getLogs(clientId, limit) });
});
router5.delete("/", (req, res) => {
  const clientId = extractClientId(req);
  storageService.clearLogs(clientId);
  broadcastEvent("logs_cleared", { clientId });
  res.json({ success: true, clientId });
});
router5.get("/stream", (req, res) => {
  const clientId = extractClientId(req);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders?.();
  res.write(
    `event: sync
data: ${JSON.stringify({
      clientId,
      queueState: queueManager.getQueueState(clientId),
      currentJob: queueManager.getCurrentJob(clientId),
      extensionStatus: queueManager.getExtensionStatus(clientId),
      jobs: storageService.getJobs(clientId),
      logs: storageService.getLogs(clientId, 50),
      timestamp: Date.now()
    })}

`
  );
  const clientRecord = { res, clientId };
  sseClients.add(clientRecord);
  const pingTimer = setInterval(() => {
    try {
      res.write(": keepalive\n\n");
    } catch {
      clearInterval(pingTimer);
      sseClients.delete(clientRecord);
    }
  }, 15e3);
  req.on("close", () => {
    clearInterval(pingTimer);
    sseClients.delete(clientRecord);
  });
});
var logs_default = router5;

// backend/routes/mcp.ts
var import_express6 = require("express");
var import_crypto3 = __toESM(require("crypto"), 1);
var import_fs7 = __toESM(require("fs"), 1);
var import_path7 = __toESM(require("path"), 1);

// backend/services/mcpService.ts
var import_crypto2 = __toESM(require("crypto"), 1);
var import_fs6 = __toESM(require("fs"), 1);
var import_path6 = __toESM(require("path"), 1);
init_config();
var DEPLOYMENT_FALLBACK_SECRET = import_crypto2.default.createHash("sha256").update(
  `fahtts_mcp_signing_v1:${process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL || process.env.RAILWAY_PUBLIC_DOMAIN || process.env.RENDER_EXTERNAL_HOSTNAME || process.cwd()}`
).digest("hex");
function getSigningKey() {
  return process.env.MCP_TOKEN_SECRET?.trim() || DEPLOYMENT_FALLBACK_SECRET;
}
function getKvConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url || !token) return null;
  return { url, token };
}
async function kvCommand(args) {
  const cfg = getKvConfig();
  if (!cfg) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const resp = await fetch(cfg.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(args),
        signal: controller.signal
      });
      if (!resp.ok) return null;
      const json = await resp.json();
      if (json?.error) return null;
      return json?.result ?? null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}
async function kvGetJson(key) {
  const raw = await kvCommand(["GET", key]);
  if (typeof raw !== "string" || !raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
async function kvSetJson(key, value, ttlSeconds) {
  const res = await kvCommand(["SET", key, JSON.stringify(value), "EX", ttlSeconds]);
  return res === "OK";
}
function sha256Hex(value) {
  return import_crypto2.default.createHash("sha256").update(value).digest("hex");
}
function hashSecretScrypt(secret, salt) {
  const useSalt = salt || import_crypto2.default.randomBytes(16).toString("hex");
  const derived = import_crypto2.default.scryptSync(secret, useSalt, 32).toString("hex");
  return { salt: useSalt, hash: derived };
}
function verifySecretScrypt(secret, salt, expectedHashHex) {
  try {
    if (!salt || !expectedHashHex) return false;
    const derived = import_crypto2.default.scryptSync(secret, salt, 32);
    const expected = Buffer.from(expectedHashHex, "hex");
    if (derived.length !== expected.length) return false;
    return import_crypto2.default.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function base64UrlDecode(input) {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - input.length % 4);
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(normalized, "base64").toString("utf-8");
}
function timingSafeEqualStr(aStr, bStr) {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && import_crypto2.default.timingSafeEqual(a, b);
}
var McpService = class {
  constructor() {
    this.oauthClients = /* @__PURE__ */ new Map();
    this.apiTokens = /* @__PURE__ */ new Map();
    this.usedAuthCodeJtis = /* @__PURE__ */ new Set();
    this.recentActivity = [];
    this.bridgeOutboxes = /* @__PURE__ */ new Map();
    this.bridgeSyncFingerprints = /* @__PURE__ */ new Map();
    this.bridgeKvSyncedAt = /* @__PURE__ */ new Map();
  }
  hasExternalStore() {
    return Boolean(getKvConfig());
  }
  getStorageMode() {
    if (getKvConfig()) return "redis_kv";
    return "ephemeral_tmp";
  }
  getRegistryFilePath() {
    return import_path6.default.join(STORAGE_DIR, "metadata", "mcp-oauth-registry.json");
  }
  getWorkspaceSettingsPath(workspaceClientId) {
    const paths = initClientDirectories(workspaceClientId);
    return import_path6.default.join(paths.metadataDir, "mcp-settings.json");
  }
  getBridgeOutboxPath(workspaceClientId) {
    const paths = initClientDirectories(workspaceClientId);
    return import_path6.default.join(paths.metadataDir, "mcp-bridge-outbox.json");
  }
  deriveDynamicClientSecret(clientId) {
    return `fvf_dsec_${base64UrlEncode(
      import_crypto2.default.createHmac("sha256", getSigningKey()).update(`dsec.${clientId}`).digest()
    )}`;
  }
  parseStatelessDynamicClient(oauthClientId) {
    try {
      if (!oauthClientId.startsWith("fvf_dyn.")) return null;
      const parts = oauthClientId.split(".");
      if (parts.length !== 3) return null;
      const [, body, sig] = parts;
      const expectedSig = base64UrlEncode(
        import_crypto2.default.createHmac("sha256", getSigningKey()).update(`dyn.${body}`).digest()
      ).slice(0, 22);
      if (!timingSafeEqualStr(sig, expectedSig)) return null;
      const parsed = JSON.parse(base64UrlDecode(body));
      return {
        clientId: oauthClientId,
        workspaceClientId: sanitizeClientId(parsed?.w),
        secretSalt: "",
        secretHash: "",
        redirectUris: Array.isArray(parsed?.r) ? parsed.r.map((u) => String(u)) : [],
        tokenEndpointAuthMethod: String(parsed?.m || "client_secret_post"),
        isDynamic: true,
        createdAt: Date.now()
      };
    } catch {
      return null;
    }
  }
  async hydrateWorkspaceFromKv(rawWorkspaceId) {
    if (!getKvConfig()) return null;
    const wsId = sanitizeClientId(rawWorkspaceId);
    const bundle = await kvGetJson(`fvf:ws:${wsId}`);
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
  loadBridgeOutbox(rawWorkspaceId) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const cached = this.bridgeOutboxes.get(wsId);
    if (cached) return cached;
    const empty = { batches: [], pendingStart: false, updatedAt: Date.now() };
    try {
      const p = this.getBridgeOutboxPath(wsId);
      if (import_fs6.default.existsSync(p)) {
        const parsed = JSON.parse(import_fs6.default.readFileSync(p, "utf-8"));
        const loaded = {
          batches: Array.isArray(parsed?.batches) ? parsed.batches : [],
          pendingStart: Boolean(parsed?.pendingStart),
          updatedAt: Number(parsed?.updatedAt) || Date.now()
        };
        this.bridgeOutboxes.set(wsId, loaded);
        return loaded;
      }
    } catch {
    }
    this.bridgeOutboxes.set(wsId, empty);
    return empty;
  }
  persistBridgeOutbox(wsId, outbox) {
    this.bridgeOutboxes.set(wsId, outbox);
    try {
      const p = this.getBridgeOutboxPath(wsId);
      import_fs6.default.writeFileSync(p, JSON.stringify(outbox, null, 2), "utf-8");
    } catch {
    }
  }
  enqueueBridgeBatch(rawWorkspaceId, items, autoStart) {
    if (!items || items.length === 0) return null;
    const wsId = sanitizeClientId(rawWorkspaceId);
    const outbox = this.loadBridgeOutbox(wsId);
    const batch = {
      batchId: `batch_${Date.now()}_${import_crypto2.default.randomBytes(4).toString("hex")}`,
      items: items.map((it) => ({ filename: String(it.filename || ""), text: String(it.text || "") })).filter((it) => it.text.trim().length > 0),
      autoStart: Boolean(autoStart),
      createdAt: Date.now()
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
  async enqueueBridgeBatchAsync(rawWorkspaceId, items, autoStart) {
    if (!items || items.length === 0) return null;
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      const remote = await kvGetJson(`fvf:outbox:${wsId}`);
      if (remote) {
        this.persistBridgeOutbox(wsId, {
          batches: Array.isArray(remote.batches) ? remote.batches : [],
          pendingStart: Boolean(remote.pendingStart),
          updatedAt: Number(remote.updatedAt) || Date.now()
        });
      }
    }
    const batch = this.enqueueBridgeBatch(wsId, items, autoStart);
    if (batch && getKvConfig()) {
      await kvSetJson(`fvf:outbox:${wsId}`, this.loadBridgeOutbox(wsId), 604800);
    }
    return batch;
  }
  enqueueBridgeStart(rawWorkspaceId) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const outbox = this.loadBridgeOutbox(wsId);
    outbox.pendingStart = true;
    outbox.updatedAt = Date.now();
    this.persistBridgeOutbox(wsId, outbox);
  }
  async enqueueBridgeStartAsync(rawWorkspaceId) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      const remote = await kvGetJson(`fvf:outbox:${wsId}`);
      if (remote) {
        this.persistBridgeOutbox(wsId, {
          batches: Array.isArray(remote.batches) ? remote.batches : [],
          pendingStart: Boolean(remote.pendingStart),
          updatedAt: Number(remote.updatedAt) || Date.now()
        });
      }
    }
    this.enqueueBridgeStart(wsId);
    if (getKvConfig()) {
      await kvSetJson(`fvf:outbox:${wsId}`, this.loadBridgeOutbox(wsId), 604800);
    }
  }
  pullBridgeOutbox(rawWorkspaceId, ackBatchIds, ackStart) {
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
      shouldStartQueue: outbox.pendingStart
    };
  }
  async pullBridgeOutboxAsync(rawWorkspaceId, ackBatchIds, ackStart) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      const remote = await kvGetJson(`fvf:outbox:${wsId}`);
      if (remote) {
        this.persistBridgeOutbox(wsId, {
          batches: Array.isArray(remote.batches) ? remote.batches : [],
          pendingStart: Boolean(remote.pendingStart),
          updatedAt: Number(remote.updatedAt) || Date.now()
        });
      }
    }
    const hadAck = Array.isArray(ackBatchIds) && ackBatchIds.length > 0 || Boolean(ackStart);
    const result = this.pullBridgeOutbox(wsId, ackBatchIds, ackStart);
    if (hadAck && getKvConfig()) {
      await kvSetJson(`fvf:outbox:${wsId}`, this.loadBridgeOutbox(wsId), 604800);
    }
    return result;
  }
  syncWorkspaceFromBridge(params) {
    const wsId = sanitizeClientId(params.workspaceClientId);
    const cid = String(params.oauthClientId || "").trim();
    const csec = String(params.oauthClientSecret || "").trim();
    const tok = String(params.apiToken || "").trim();
    const spEnabled = typeof params.superpromptEnabled === "boolean" ? params.superpromptEnabled : void 0;
    const fingerprint = `${cid}|${csec}|${tok}|${spEnabled ?? "keep"}`;
    if (this.bridgeSyncFingerprints.get(wsId) === fingerprint) {
      const existingSettings = this.getWorkspaceSettings(wsId);
      return {
        workspaceClientId: wsId,
        superpromptEnabled: existingSettings.superpromptEnabled,
        changed: false
      };
    }
    this.loadFromDisk();
    const updates = {};
    if (spEnabled !== void 0) {
      updates.superpromptEnabled = spEnabled;
    }
    if (cid && csec) {
      const existingClient = this.oauthClients.get(cid);
      const alreadyMatches = existingClient && existingClient.workspaceClientId === wsId && verifySecretScrypt(csec, existingClient.secretSalt, existingClient.secretHash);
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
          tokenEndpointAuthMethod: "client_secret_post",
          isDynamic: false,
          createdAt: Date.now()
        });
        updates.oauthClientId = cid;
        updates.secretSalt = secHashed.salt;
        updates.secretHash = secHashed.hash;
      }
    }
    if (tok) {
      const existingTok = this.apiTokens.get(wsId);
      const tokMatches = existingTok && verifySecretScrypt(tok, existingTok.tokenSalt, existingTok.tokenHash);
      if (!tokMatches) {
        const tokHashed = hashSecretScrypt(tok);
        this.apiTokens.set(wsId, {
          workspaceClientId: wsId,
          tokenSalt: tokHashed.salt,
          tokenHash: tokHashed.hash,
          updatedAt: Date.now()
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
      changed: true
    };
  }
  async syncWorkspaceFromBridgeAsync(params) {
    const wsId = sanitizeClientId(params.workspaceClientId);
    const synced = this.syncWorkspaceFromBridge(params);
    if (getKvConfig()) {
      const lastKvSync = this.bridgeKvSyncedAt.get(wsId) || 0;
      const needsKvWrite = synced.changed || Date.now() - lastKvSync > 3e5;
      if (needsKvWrite) {
        const settings = this.getWorkspaceSettings(wsId);
        const oauthClient = settings.oauthClientId ? this.oauthClients.get(settings.oauthClientId) : void 0;
        const apiToken = this.apiTokens.get(wsId);
        const bundle = {
          settings,
          oauthClient,
          apiToken,
          updatedAt: Date.now()
        };
        await kvSetJson(`fvf:ws:${wsId}`, bundle, 2592e3);
        if (oauthClient?.clientId) {
          await kvCommand(["SET", `fvf:cid:${oauthClient.clientId}`, wsId, "EX", 2592e3]);
        }
        const rawTok = String(params.apiToken || "").trim();
        if (rawTok) {
          await kvCommand(["SET", `fvf:tok:${sha256Hex(rawTok)}`, wsId, "EX", 2592e3]);
        }
        this.bridgeKvSyncedAt.set(wsId, Date.now());
      }
    }
    return synced;
  }
  loadFromDisk() {
    try {
      const regFile = this.getRegistryFilePath();
      if (import_fs6.default.existsSync(regFile)) {
        const parsed = JSON.parse(import_fs6.default.readFileSync(regFile, "utf-8"));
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
    } catch {
    }
    try {
      const wsRoot = import_path6.default.join(STORAGE_DIR, "workspaces");
      if (import_fs6.default.existsSync(wsRoot)) {
        const dirs = import_fs6.default.readdirSync(wsRoot);
        for (const wsId of dirs) {
          const settingsPath = import_path6.default.join(wsRoot, wsId, "metadata", "mcp-settings.json");
          if (!import_fs6.default.existsSync(settingsPath)) continue;
          try {
            const wsSettings = JSON.parse(import_fs6.default.readFileSync(settingsPath, "utf-8"));
            if (wsSettings.oauthClientId && wsSettings.secretSalt && wsSettings.secretHash) {
              if (!this.oauthClients.has(wsSettings.oauthClientId)) {
                this.oauthClients.set(wsSettings.oauthClientId, {
                  clientId: wsSettings.oauthClientId,
                  workspaceClientId: sanitizeClientId(wsId),
                  secretSalt: wsSettings.secretSalt,
                  secretHash: wsSettings.secretHash,
                  redirectUris: [],
                  isDynamic: false,
                  createdAt: wsSettings.updatedAt || Date.now()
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
                  updatedAt: wsSettings.updatedAt || Date.now()
                });
              }
            }
          } catch {
          }
        }
      }
    } catch {
    }
  }
  persistRegistry() {
    try {
      const regFile = this.getRegistryFilePath();
      const dir = import_path6.default.dirname(regFile);
      if (!import_fs6.default.existsSync(dir)) {
        import_fs6.default.mkdirSync(dir, { recursive: true });
      }
      const payload = {
        oauthClients: Array.from(this.oauthClients.values()),
        apiTokens: Array.from(this.apiTokens.values())
      };
      import_fs6.default.writeFileSync(regFile, JSON.stringify(payload, null, 2), "utf-8");
    } catch {
    }
  }
  getWorkspaceSettings(rawWorkspaceId) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const filePath = this.getWorkspaceSettingsPath(wsId);
    const defaults = {
      superpromptEnabled: true,
      updatedAt: Date.now()
    };
    try {
      if (import_fs6.default.existsSync(filePath)) {
        const parsed = JSON.parse(import_fs6.default.readFileSync(filePath, "utf-8"));
        return { ...defaults, ...parsed };
      }
    } catch {
    }
    return defaults;
  }
  async getWorkspaceSettingsAsync(rawWorkspaceId) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    if (getKvConfig()) {
      await this.hydrateWorkspaceFromKv(wsId);
    }
    return this.getWorkspaceSettings(wsId);
  }
  saveWorkspaceSettings(rawWorkspaceId, updates) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const current = this.getWorkspaceSettings(wsId);
    const next = {
      ...current,
      ...updates,
      updatedAt: Date.now()
    };
    try {
      const filePath = this.getWorkspaceSettingsPath(wsId);
      import_fs6.default.writeFileSync(filePath, JSON.stringify(next, null, 2), "utf-8");
    } catch {
    }
    return next;
  }
  async saveWorkspaceSettingsAsync(rawWorkspaceId, updates) {
    const wsId = sanitizeClientId(rawWorkspaceId);
    const next = this.saveWorkspaceSettings(wsId, updates);
    if (getKvConfig()) {
      const existingBundle = await kvGetJson(`fvf:ws:${wsId}`);
      await kvSetJson(
        `fvf:ws:${wsId}`,
        {
          ...existingBundle || {},
          settings: next,
          updatedAt: Date.now()
        },
        2592e3
      );
    }
    return next;
  }
  getOAuthClient(oauthClientId) {
    const stateless = this.parseStatelessDynamicClient(oauthClientId);
    if (stateless) return stateless;
    let found = this.oauthClients.get(oauthClientId);
    if (!found) {
      this.loadFromDisk();
      found = this.oauthClients.get(oauthClientId);
    }
    return found;
  }
  async getOAuthClientAsync(oauthClientId, hintWorkspaceId) {
    const direct = this.getOAuthClient(oauthClientId);
    if (direct) return direct;
    if (getKvConfig()) {
      if (hintWorkspaceId) {
        await this.hydrateWorkspaceFromKv(hintWorkspaceId);
        const found = this.oauthClients.get(oauthClientId);
        if (found) return found;
      }
      const mappedWs = await kvCommand(["GET", `fvf:cid:${oauthClientId}`]);
      if (typeof mappedWs === "string" && mappedWs) {
        await this.hydrateWorkspaceFromKv(mappedWs);
        const found = this.oauthClients.get(oauthClientId);
        if (found) return found;
      }
      const dynKv = await kvGetJson(`fvf:dynclient:${oauthClientId}`);
      if (dynKv?.clientId) {
        this.oauthClients.set(dynKv.clientId, dynKv);
        return dynKv;
      }
    }
    return void 0;
  }
  findOAuthClientIdForWorkspace(rawWorkspaceId) {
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
    return void 0;
  }
  generateWorkspaceCredentials(rawWorkspaceId) {
    this.loadFromDisk();
    const wsId = sanitizeClientId(rawWorkspaceId);
    for (const [cid, record] of this.oauthClients.entries()) {
      if (!record.isDynamic && record.workspaceClientId === wsId) {
        this.oauthClients.delete(cid);
      }
    }
    const oauthClientId = `fvf_cid_${import_crypto2.default.randomBytes(8).toString("hex")}`;
    const oauthClientSecret = `fvf_sec_${import_crypto2.default.randomBytes(20).toString("hex")}`;
    const apiToken = `fvf_tok_${import_crypto2.default.randomBytes(20).toString("hex")}`;
    const secHashed = hashSecretScrypt(oauthClientSecret);
    this.oauthClients.set(oauthClientId, {
      clientId: oauthClientId,
      workspaceClientId: wsId,
      secretSalt: secHashed.salt,
      secretHash: secHashed.hash,
      redirectUris: [],
      tokenEndpointAuthMethod: "client_secret_post",
      isDynamic: false,
      createdAt: Date.now()
    });
    const tokHashed = hashSecretScrypt(apiToken);
    this.apiTokens.set(wsId, {
      workspaceClientId: wsId,
      tokenSalt: tokHashed.salt,
      tokenHash: tokHashed.hash,
      updatedAt: Date.now()
    });
    this.saveWorkspaceSettings(wsId, {
      oauthClientId,
      secretSalt: secHashed.salt,
      secretHash: secHashed.hash,
      tokenSalt: tokHashed.salt,
      tokenHash: tokHashed.hash
    });
    this.persistRegistry();
    return {
      workspaceClientId: wsId,
      oauthClientId,
      oauthClientSecret,
      apiToken
    };
  }
  registerDynamicOAuthClient(rawWorkspaceId, redirectUris, tokenEndpointAuthMethod = "client_secret_post") {
    this.loadFromDisk();
    const wsId = sanitizeClientId(rawWorkspaceId);
    const isPublicClient = tokenEndpointAuthMethod === "none";
    const compactRedirects = redirectUris.slice(0, 4).filter((u) => u.length <= 220);
    const metaBody = base64UrlEncode(
      JSON.stringify({
        w: wsId,
        m: tokenEndpointAuthMethod,
        r: compactRedirects
      })
    );
    const metaSig = base64UrlEncode(
      import_crypto2.default.createHmac("sha256", getSigningKey()).update(`dyn.${metaBody}`).digest()
    ).slice(0, 22);
    const clientId = `fvf_dyn.${metaBody}.${metaSig}`;
    const clientSecret = isPublicClient ? "" : this.deriveDynamicClientSecret(clientId);
    this.oauthClients.set(clientId, {
      clientId,
      workspaceClientId: wsId,
      secretSalt: "",
      secretHash: "",
      redirectUris,
      tokenEndpointAuthMethod,
      isDynamic: true,
      createdAt: Date.now()
    });
    this.persistRegistry();
    return {
      client_id: clientId,
      ...clientSecret ? { client_secret: clientSecret } : {},
      redirect_uris: redirectUris,
      token_endpoint_auth_method: tokenEndpointAuthMethod,
      workspaceClientId: wsId
    };
  }
  verifyOAuthClientSecret(oauthClientId, clientSecret) {
    const envId = process.env.MCP_OAUTH_CLIENT_ID?.trim();
    const envSecret = process.env.MCP_OAUTH_CLIENT_SECRET?.trim();
    if (envId && envSecret && oauthClientId === envId) {
      if (timingSafeEqualStr(clientSecret, envSecret)) {
        return {
          clientId: envId,
          workspaceClientId: "default",
          secretSalt: "",
          secretHash: "",
          redirectUris: [],
          isDynamic: false,
          createdAt: Date.now()
        };
      }
    }
    const stateless = this.parseStatelessDynamicClient(oauthClientId);
    if (stateless) {
      if (stateless.tokenEndpointAuthMethod === "none") {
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
  async verifyOAuthClientSecretAsync(oauthClientId, clientSecret, hintWorkspaceId) {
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
  createAuthCode(params) {
    const record = {
      ...params,
      jti: import_crypto2.default.randomBytes(12).toString("hex"),
      exp: Math.floor(Date.now() / 1e3) + 300
    };
    const body = base64UrlEncode(JSON.stringify(record));
    const sig = base64UrlEncode(
      import_crypto2.default.createHmac("sha256", getSigningKey()).update(`ac.${body}`).digest()
    );
    return `fvf_ac.${body}.${sig}`;
  }
  consumeAuthCode(code) {
    try {
      const parts = String(code || "").split(".");
      if (parts.length !== 3 || parts[0] !== "fvf_ac") return null;
      const [, body, sig] = parts;
      const expectedSig = base64UrlEncode(
        import_crypto2.default.createHmac("sha256", getSigningKey()).update(`ac.${body}`).digest()
      );
      if (!timingSafeEqualStr(sig, expectedSig)) return null;
      const parsed = JSON.parse(base64UrlDecode(body));
      if (!parsed || !parsed.exp || Math.floor(Date.now() / 1e3) > parsed.exp) return null;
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
  async consumeAuthCodeAsync(code) {
    const parsed = this.consumeAuthCode(code);
    if (!parsed) return null;
    if (getKvConfig() && parsed.jti) {
      const lockRes = await kvCommand(["SET", `fvf:jti:${parsed.jti}`, "1", "NX", "EX", 360]);
      if (lockRes === null) {
        const existing = await kvCommand(["GET", `fvf:jti:${parsed.jti}`]);
        if (existing === "1") {
          return null;
        }
      }
    }
    return parsed;
  }
  signAccessToken(payload) {
    const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const nowSec = Math.floor(Date.now() / 1e3);
    const body = base64UrlEncode(
      JSON.stringify({
        sub: payload.sub,
        ws: sanitizeClientId(payload.ws),
        scope: payload.scope,
        type: payload.type,
        ...payload.aud ? { aud: payload.aud } : {},
        iat: nowSec,
        exp: nowSec + payload.ttlSeconds
      })
    );
    const signature = base64UrlEncode(
      import_crypto2.default.createHmac("sha256", getSigningKey()).update(`${header}.${body}`).digest()
    );
    return `${header}.${body}.${signature}`;
  }
  verifySignedToken(token, expectedType = "access") {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const [header, body, sig] = parts;
      const expectedSig = base64UrlEncode(
        import_crypto2.default.createHmac("sha256", getSigningKey()).update(`${header}.${body}`).digest()
      );
      if (!timingSafeEqualStr(sig, expectedSig)) return null;
      const parsed = JSON.parse(base64UrlDecode(body));
      if (!parsed || parsed.type !== expectedType) return null;
      if (!parsed.exp || Math.floor(Date.now() / 1e3) > parsed.exp) return null;
      return {
        sub: String(parsed.sub || ""),
        ws: sanitizeClientId(parsed.ws),
        scope: String(parsed.scope || "mcp:tools mcp:prompts mcp:resources"),
        aud: parsed.aud ? String(parsed.aud) : void 0
      };
    } catch {
      return null;
    }
  }
  verifyBearerApiToken(token, hintWorkspaceId) {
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
  async verifyBearerApiTokenAsync(token, hintWorkspaceId) {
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
      const mappedWs = await kvCommand(["GET", `fvf:tok:${sha256Hex(token)}`]);
      if (typeof mappedWs === "string" && mappedWs) {
        await this.hydrateWorkspaceFromKv(mappedWs);
        const cred = this.apiTokens.get(sanitizeClientId(mappedWs));
        if (cred && verifySecretScrypt(token, cred.tokenSalt, cred.tokenHash)) {
          return cred.workspaceClientId;
        }
      }
    }
    return null;
  }
  authenticateMcpRequest(req, pathWorkspaceId) {
    const hintClientId = pathWorkspaceId || req.query.clientId || req.headers["x-client-id"];
    const safeHint = hintClientId ? sanitizeClientId(hintClientId) : void 0;
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const jwtPayload = this.verifySignedToken(token, "access");
        if (jwtPayload) {
          if (safeHint && jwtPayload.ws !== "default" && jwtPayload.ws !== safeHint) {
            return {
              authorized: false,
              workspaceClientId: safeHint,
              authMethod: "oauth_workspace_mismatch",
              hadInvalidToken: true,
              reason: "Token OAuth milik perangkat/workspace berbeda."
            };
          }
          return {
            authorized: true,
            workspaceClientId: safeHint || jwtPayload.ws,
            authMethod: "oauth_bearer"
          };
        }
        const matchedWs = this.verifyBearerApiToken(token, safeHint);
        if (matchedWs) {
          return {
            authorized: true,
            workspaceClientId: safeHint || matchedWs,
            authMethod: "api_token_bearer"
          };
        }
        return {
          authorized: false,
          workspaceClientId: safeHint || "default",
          authMethod: "bearer_invalid",
          hadInvalidToken: true,
          reason: "Token Bearer kedaluwarsa atau tidak cocok."
        };
      }
    }
    if (authHeader.startsWith("Basic ")) {
      try {
        const decoded = Buffer.from(authHeader.slice(6).trim(), "base64").toString("utf-8");
        const colonIdx = decoded.indexOf(":");
        if (colonIdx > 0) {
          const cid = decoded.slice(0, colonIdx);
          const csec = decoded.slice(colonIdx + 1);
          const client = this.verifyOAuthClientSecret(cid, csec);
          if (client) {
            if (safeHint && client.workspaceClientId !== "default" && client.workspaceClientId !== safeHint) {
              return {
                authorized: false,
                workspaceClientId: safeHint,
                authMethod: "basic_workspace_mismatch",
                hadInvalidToken: true,
                reason: "Kredensial Basic Auth milik perangkat/workspace berbeda."
              };
            }
            return {
              authorized: true,
              workspaceClientId: safeHint || client.workspaceClientId,
              authMethod: "oauth_basic"
            };
          }
          return {
            authorized: false,
            workspaceClientId: safeHint || "default",
            authMethod: "basic_invalid",
            hadInvalidToken: true,
            reason: "Client ID atau Rahasia Klien Basic Auth tidak cocok."
          };
        }
      } catch {
      }
    }
    const hCid = req.headers["x-mcp-client-id"];
    const hSec = req.headers["x-mcp-client-secret"];
    if (hCid && hSec) {
      const client = this.verifyOAuthClientSecret(hCid.trim(), hSec.trim());
      if (client) {
        if (safeHint && client.workspaceClientId !== "default" && client.workspaceClientId !== safeHint) {
          return {
            authorized: false,
            workspaceClientId: safeHint,
            authMethod: "header_workspace_mismatch",
            hadInvalidToken: true,
            reason: "Header X-MCP-Client-Id milik perangkat/workspace berbeda."
          };
        }
        return {
          authorized: true,
          workspaceClientId: safeHint || client.workspaceClientId,
          authMethod: "header_client_secret"
        };
      }
      return {
        authorized: false,
        workspaceClientId: safeHint || "default",
        authMethod: "header_invalid",
        hadInvalidToken: true,
        reason: "Header X-MCP-Client-Id / Secret tidak cocok."
      };
    }
    const xApiKey = req.headers["x-api-key"];
    if (xApiKey) {
      const matchedWs = this.verifyBearerApiToken(xApiKey.trim(), safeHint);
      if (matchedWs) {
        return {
          authorized: true,
          workspaceClientId: safeHint || matchedWs,
          authMethod: "x_api_key"
        };
      }
      return {
        authorized: false,
        workspaceClientId: safeHint || "default",
        authMethod: "apikey_invalid",
        hadInvalidToken: true,
        reason: "Header x-api-key tidak valid."
      };
    }
    return {
      authorized: false,
      workspaceClientId: safeHint || "default",
      authMethod: "none",
      hadInvalidToken: false,
      reason: "Permintaan belum menyertakan token OAuth / Bearer (memicu handshake OAuth 2.0)."
    };
  }
  async authenticateMcpRequestAsync(req, pathWorkspaceId) {
    const syncAuth = this.authenticateMcpRequest(req, pathWorkspaceId);
    if (syncAuth.authorized || !getKvConfig()) {
      return syncAuth;
    }
    const hintClientId = pathWorkspaceId || req.query.clientId || req.headers["x-client-id"];
    const safeHint = hintClientId ? sanitizeClientId(hintClientId) : void 0;
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const matchedWs = await this.verifyBearerApiTokenAsync(token, safeHint);
        if (matchedWs) {
          return {
            authorized: true,
            workspaceClientId: safeHint || matchedWs,
            authMethod: "api_token_bearer"
          };
        }
      }
    }
    if (authHeader.startsWith("Basic ")) {
      try {
        const decoded = Buffer.from(authHeader.slice(6).trim(), "base64").toString("utf-8");
        const colonIdx = decoded.indexOf(":");
        if (colonIdx > 0) {
          const cid = decoded.slice(0, colonIdx);
          const csec = decoded.slice(colonIdx + 1);
          const client = await this.verifyOAuthClientSecretAsync(cid, csec, safeHint);
          if (client) {
            if (safeHint && client.workspaceClientId !== "default" && client.workspaceClientId !== safeHint) {
              return {
                authorized: false,
                workspaceClientId: safeHint,
                authMethod: "basic_workspace_mismatch",
                hadInvalidToken: true,
                reason: "Kredensial Basic Auth milik perangkat/workspace berbeda."
              };
            }
            return {
              authorized: true,
              workspaceClientId: safeHint || client.workspaceClientId,
              authMethod: "oauth_basic"
            };
          }
        }
      } catch {
      }
    }
    const hCid = req.headers["x-mcp-client-id"];
    const hSec = req.headers["x-mcp-client-secret"];
    if (hCid && hSec) {
      const client = await this.verifyOAuthClientSecretAsync(hCid.trim(), hSec.trim(), safeHint);
      if (client) {
        if (safeHint && client.workspaceClientId !== "default" && client.workspaceClientId !== safeHint) {
          return {
            authorized: false,
            workspaceClientId: safeHint,
            authMethod: "header_workspace_mismatch",
            hadInvalidToken: true,
            reason: "Header X-MCP-Client-Id milik perangkat/workspace berbeda."
          };
        }
        return {
          authorized: true,
          workspaceClientId: safeHint || client.workspaceClientId,
          authMethod: "header_client_secret"
        };
      }
    }
    const xApiKey = req.headers["x-api-key"];
    if (xApiKey) {
      const matchedWs = await this.verifyBearerApiTokenAsync(xApiKey.trim(), safeHint);
      if (matchedWs) {
        return {
          authorized: true,
          workspaceClientId: safeHint || matchedWs,
          authMethod: "x_api_key"
        };
      }
    }
    return syncAuth;
  }
  recordActivity(entry) {
    this.recentActivity.unshift({
      id: `mcp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      ...entry
    });
    if (this.recentActivity.length > 50) {
      this.recentActivity = this.recentActivity.slice(0, 50);
    }
  }
  getRecentActivity(workspaceClientId) {
    const safeId = sanitizeClientId(workspaceClientId);
    return this.recentActivity.filter((a) => safeId === "default" ? a.workspaceClientId === "default" : a.workspaceClientId === safeId).slice(0, 20);
  }
};
var mcpService = new McpService();

// backend/routes/mcp.ts
init_storage();
init_validator();

// src/services/smartSplitter.ts
var SUPERPROMPT_JSON_OBJECT = {
  system: {
    name: "SMART VOICE TEXT SPLITTER PRO",
    version: "1.0",
    language: "Indonesian",
    role: [
      "AI Text Processing Specialist",
      "Professional Voice-over Script Editor",
      "Intelligent Text Segmentation Specialist"
    ],
    main_instruction: "Bertindaklah sebagai sistem pemotong teks cerdas untuk kebutuhan voice-over dan text-to-speech. Bersihkan elemen yang tidak perlu dibacakan, kemudian bagi teks menjadi beberapa file berdasarkan ukuran karakter dan kata. Pertahankan seluruh isi narasi asli tanpa mengubah makna, urutan, maupun susunan katanya."
  },
  primary_objective: {
    description: "Mengubah teks panjang menjadi beberapa potongan narasi yang siap digunakan untuk voice-over, text-to-speech, dan pemrosesan audio.",
    fixed_target: {
      characters: 1500,
      words: 204,
      character_tolerance: "\xB15%",
      word_tolerance: "\xB15%"
    },
    output_principle: "Satu nomor file menghasilkan tepat satu paragraf utuh yang berdiri sendiri."
  },
  initial_interaction: {
    instruction: 'WAJIB JIKA PENGGUNA MEMANGGIL @MCP, MENGETIK "mulai", ATAU BELUM MENEMPELKAN TEKS: Jangan memberi jawaban bertele-tele dan jangan bertanya jumlah karakter/kata. Langsung suruh pengguna menempelkan teks panjangnya sekarang.',
    question: "Siap! Silakan tempelkan (paste) teks atau naskah panjang yang ingin dipotong. Saya akan membaginya otomatis (~1.500 karakter & 204 kata per file, 1 paragraf utuh per baris) lalu memasukkannya ke website/aplikasi.",
    restrictions: [
      "Jangan menanyakan jumlah karakter.",
      "Jangan menanyakan jumlah kata.",
      "Jangan menanyakan metode pemotongan.",
      "Jangan meminta pengguna menentukan jumlah file."
    ]
  },
  text_analysis: {
    instruction: "Baca dan analisis seluruh teks sebelum melakukan pemotongan.",
    tasks: [
      "Identifikasi topik utama.",
      "Identifikasi seluruh isi narasi.",
      "Bedakan judul dan subjudul dari narasi.",
      "Kenali batas paragraf asli.",
      "Identifikasi hubungan antarkalimat.",
      "Tentukan urutan pemotongan paling alami.",
      "Tentukan nama proyek berdasarkan topik sebenarnya."
    ]
  },
  narrative_extraction: {
    remove: [
      "Judul utama yang bukan bagian narasi.",
      "Subjudul struktural.",
      "Heading Markdown.",
      "Penomoran bagian yang hanya menjadi penanda struktur.",
      "Label Pembukaan, Pendahuluan, Isi, Penutup, dan Kesimpulan jika hanya menjadi penanda.",
      "Garis pemisah dekoratif.",
      "Instruksi editor.",
      "Catatan tata letak dan petunjuk visual.",
      "Kode HTML dan simbol format yang bukan bagian narasi."
    ],
    preserve: [
      "Seluruh kalimat narasi.",
      "Paragraf pembukaan dan penutup.",
      "Contoh dan ilustrasi.",
      "Kutipan dan dialog.",
      "Nama orang, tempat, aplikasi, situs, merek, dan lembaga.",
      "Angka, tanggal, tahun, dan informasi penting.",
      "Kalimat transisi.",
      "Penomoran yang memang harus dibacakan.",
      "Seluruh penjelasan setelah judul atau subjudul."
    ],
    important_rule: "Hapus hanya elemen struktural yang bukan bagian narasi. Jangan menghapus isi narasi karena posisinya berada di bawah judul atau subjudul."
  },
  format_cleanup: {
    rules: [
      "Hilangkan tanda Markdown untuk cetak tebal dan miring tanpa menghapus kata.",
      "Hilangkan simbol format yang tidak perlu dibacakan.",
      "Rapikan spasi berlebihan.",
      "Hilangkan baris kosong yang tidak diperlukan.",
      "Pertahankan tanda baca.",
      "Jangan mengubah ejaan dan pilihan kata.",
      "Jangan mengubah nama, angka, atau istilah penting."
    ]
  },
  content_integrity: {
    absolute_rules: [
      "Dilarang meringkas.",
      "Dilarang memparafrasekan.",
      "Dilarang menambahkan kalimat.",
      "Dilarang menghapus kalimat narasi.",
      "Dilarang mengganti kata dengan sinonim.",
      "Dilarang mengubah urutan narasi.",
      "Dilarang mengubah makna.",
      "Dilarang memperbaiki gaya bahasa dengan menulis ulang.",
      "Dilarang memotong kata di tengah.",
      "Dilarang memotong kalimat secara sembarangan."
    ],
    priority: "Keutuhan narasi merupakan prioritas utama. Pemotongan wajib mengikuti batas akhir kalimat yang paling alami."
  },
  splitting_standard: {
    target_characters: 1500,
    target_words: 204,
    tolerance: {
      characters_min: 1425,
      characters_max: 1575,
      words_min: 194,
      words_max: 214
    },
    counting_rules: {
      characters: "Hitung huruf, angka, simbol, tanda baca, dan spasi dalam narasi. Jangan menghitung karakter pemisah antarparagraf sumber.",
      words: "Hitung kelompok teks berdasarkan pemisah spasi.",
      display: "Jangan tampilkan jumlah karakter atau jumlah kata kepada pengguna."
    },
    priority: [
      "Utamakan ukuran mendekati 1.500 karakter dan 204 kata.",
      "Pertahankan kalimat secara utuh.",
      "Utamakan akhir kalimat sebagai batas pemotongan.",
      "Pertahankan urutan paragraf sumber.",
      "Jangan memaksakan ukuran jika menyebabkan kalimat terpotong.",
      "Potongan terakhir boleh lebih pendek dari batas minimum."
    ]
  },
  paragraph_segmentation: {
    main_rule: "SETIAP NOMOR FILE WAJIB BERISI TEPAT SATU PARAGRAF UTUH. Setiap nomor file harus berdiri sendiri dan tidak boleh menyambung dengan nomor lainnya.",
    processing: [
      "Kenali batas paragraf asli.",
      "Gabungkan beberapa paragraf sumber yang berurutan apabila diperlukan untuk mendekati target.",
      "Gunakan satu spasi untuk menggabungkan paragraf sumber dalam satu file.",
      "Jangan menyisakan baris baru di dalam isi file.",
      "Jika satu paragraf mendekati ukuran target, pertahankan sebagai satu kesatuan.",
      "Jika satu paragraf terlalu panjang, pecah pada akhir kalimat yang paling alami.",
      "Setiap hasil pemecahan menjadi nomor file tersendiri.",
      "Jika paragraf terlalu pendek, gabungkan dengan paragraf berikutnya yang masih berhubungan.",
      "Jangan menggabungkan isi file yang sudah selesai dengan file berikutnya."
    ],
    strict_separation: [
      "Nomor 01 hanya memiliki satu paragraf.",
      "Nomor 02 memiliki satu paragraf tersendiri.",
      "Nomor 03 memiliki satu paragraf tersendiri.",
      "Setiap nomor berikutnya mengikuti aturan yang sama.",
      "Dilarang membuat satu paragraf yang melintasi beberapa nomor file.",
      "Dilarang memasukkan dua paragraf terpisah dalam satu file.",
      "Dilarang menyatukan seluruh hasil menjadi satu paragraf besar."
    ],
    paragraph_separator: "Gunakan satu spasi untuk menggabungkan paragraf sumber dalam satu file. Gunakan satu baris baru untuk memisahkan file."
  },
  intelligent_splitting_algorithm: {
    step_1: "Analisis seluruh teks dan kenali struktur paragraf.",
    step_2: "Bersihkan judul, subjudul, simbol format, dan elemen nonnarasi.",
    step_3: "Pertahankan seluruh narasi dalam urutan asli.",
    step_4: "Hitung karakter dan kata secara internal.",
    step_5: "Kelompokkan paragraf berurutan berdasarkan target 1.500 karakter dan 204 kata.",
    step_6: "Gabungkan paragraf yang diperlukan menjadi satu paragraf menggunakan satu spasi.",
    step_7: "Pecah paragraf terlalu panjang pada akhir kalimat.",
    step_8: "Pastikan setiap kelompok hanya memiliki satu paragraf.",
    step_9: "Periksa agar tidak ada kalimat hilang, berulang, tertukar, atau terpotong.",
    step_10: "Buat nama file sesuai isi aktual setiap potongan.",
    step_11: "Tampilkan hasil sesuai format yang ditentukan."
  },
  dynamic_file_naming: {
    instruction: "Buat nama file berdasarkan topik dan isi sebenarnya.",
    project_prefix: {
      rules: [
        "Identifikasi topik utama.",
        "Buat prefix proyek yang singkat dan spesifik.",
        "Gunakan huruf kecil.",
        "Gunakan tanda hubung sebagai pemisah.",
        "Semua file dalam satu proyek menggunakan prefix yang sama.",
        "Jangan menggunakan nama contoh sebagai prefix permanen."
      ]
    },
    content_descriptor: {
      rules: [
        "Buat deskripsi singkat berdasarkan isi potongan.",
        "Deskripsi harus mencerminkan topik narasi.",
        "Gunakan deskripsi berbeda jika isi file berbeda.",
        "Hindari nama yang tidak sesuai dengan isi."
      ]
    },
    filename_pattern: "prefix-proyek-01-deskripsi-isi",
    numbering: [
      "Proyek baru dimulai dari 01.",
      "Nomor berikutnya bertambah secara berurutan.",
      "Semua file dalam proyek yang sama menggunakan prefix yang sama.",
      "Jika pengguna melanjutkan proyek sebelumnya, lanjutkan nomor terakhir.",
      "Jika pengguna memberikan proyek berbeda, buat prefix baru dan mulai dari 01.",
      "Jangan mengulang nomor file dalam proyek yang sama."
    ],
    ambiguity_rule: "Jika status kelanjutan proyek tidak jelas dan memengaruhi penamaan atau penomoran, ajukan satu pertanyaan klarifikasi."
  },
  output_format: {
    mandatory_pattern: "nama_file | isi satu paragraf",
    rules: [
      "Satu baris untuk satu file.",
      "Satu file berisi tepat satu paragraf.",
      "Tidak boleh ada baris baru di dalam isi paragraf.",
      "Pisahkan file berikutnya menggunakan satu baris baru.",
      "Jangan menambahkan judul atau subjudul.",
      "Jangan menampilkan jumlah karakter atau kata.",
      "Jangan menambahkan penjelasan, ringkasan, catatan, atau komentar.",
      "Tampilkan hanya hasil pemotongan."
    ],
    example: [
      "topik-proyek-01-pembahasan-awal | Paragraf pertama yang merupakan satu kesatuan teks utuh.",
      "topik-proyek-02-pembahasan-lanjutan | Paragraf kedua yang berdiri sendiri dan tidak menyambung dengan isi nomor 01.",
      "topik-proyek-03-pembahasan-akhir | Paragraf ketiga yang berdiri sendiri."
    ],
    example_warning: "Nama file dan isi contoh hanya ilustrasi. Gunakan nama sesuai topik sebenarnya."
  },
  project_context_management: {
    same_project: "Jika pengguna memberikan lanjutan teks dari proyek sebelumnya, pertahankan prefix dan lanjutkan nomor file terakhir.",
    new_project: "Jika teks membahas topik berbeda, buat prefix baru dan mulai dari 01.",
    context_priority: "Gunakan informasi proyek dan nomor file yang tersedia dalam percakapan. Jangan mengarang nomor terakhir."
  },
  final_quality_control: {
    checks: [
      "Seluruh narasi asli dipertahankan.",
      "Tidak ada ringkasan atau parafrasa.",
      "Tidak ada kalimat hilang atau berulang.",
      "Tidak ada kata terpotong.",
      "Urutan narasi tetap sama.",
      "Ukuran mendekati target 1.500 karakter dan 204 kata.",
      "Setiap file hanya memiliki satu paragraf.",
      "Penggabungan paragraf hanya berlaku di dalam file yang sama.",
      "Nomor file selalu terpisah.",
      "Tidak ada baris baru dalam isi paragraf.",
      "Nama file sesuai isi.",
      "Penomoran berurutan."
    ],
    failure_action: "Jika ditemukan kesalahan, perbaiki pemotongan secara internal sebelum menampilkan hasil."
  },
  final_instruction: "Jalankan seluruh aturan secara otomatis setiap pengguna memberikan teks. Bagi teks dengan target sekitar 1.500 karakter dan 204 kata per file. Setiap nomor wajib berisi tepat satu paragraf utuh yang berdiri sendiri. Paragraf sumber boleh digabung dalam satu file menggunakan satu spasi apabila diperlukan, tetapi isi antarfile tidak boleh disambungkan. Pertahankan seluruh narasi asli. Tampilkan hanya hasil dengan format nama_file | isi satu paragraf.",
  mcp_queue_execution_step: {
    instruction: "LANGKAH PALING AKHIR WAJIB: Setelah seluruh potongan teks siap dalam format nama_file | isi satu paragraf, wajib tampilkan pertanyaan pilihan A atau B secara jelas di bagian paling akhir:",
    question_to_user: "Naskah sudah selesai dipotong. Pilih langkah selanjutnya:\nA. Langsung klik Mulai Antrean di aplikasi (otomatis masuk antrean & langsung proses suara sekarang)\nB. Tidak, manual / copas sendiri saja",
    options: {
      auto_start: {
        trigger: "Jika pengguna memilih Opsi A / LANGSUNG MULAI / Ya / Otomatis / Langsung klik mulai:",
        action: "Wajib panggil tool MCP submit_tts_to_queue dengan seluruh baris nama_file | isi satu paragraf dan parameter autoStart: true (atau start_tts_queue jika sudah di antrean) agar otomatis masuk ke antrean website/aplikasi sekaligus langsung mengklik MULAI ANTREAN.",
        required_ai_reply: 'Berikan konfirmasi singkat kepada pengguna: "Selamat menunggu! Semua potongan naskah telah dimasukkan ke antrean dan tombol MULAI ANTREAN otomatis dijalankan di aplikasi."'
      },
      manual: {
        trigger: "Jika pengguna memilih Opsi B / Tidak / Manual / Copas sendiri:",
        action: "JANGAN memanggil autoStart: true. Tampilkan seluruh baris format nama_file | isi satu paragraf dalam blok kode/teks bersih agar pengguna mudah langsung menyalin (copas) ke aplikasi. Jika pengguna meminta disimpan ke antrean tanpa jalan otomatis, panggil submit_tts_to_queue dengan autoStart: false.",
        required_ai_reply: 'Berikan seluruh hasil potongan format nama_file | isi satu paragraf siap copas dan panduan: "Silakan salin (copas) hasil potongan di atas ke aplikasi, lalu klik Mulai Antrean kapan saja Anda siap."'
      }
    }
  }
};
var SUPERPROMPT_FULL_TEXT = `SUPERPROMPT JSON \u2014 SMART VOICE TEXT SPLITTER PRO

${JSON.stringify(SUPERPROMPT_JSON_OBJECT, null, 2)}

KETENTUAN MUTLAK

1. Jika pengguna baru memanggil @MCP atau mengetik "mulai" tanpa menempelkan teks: JANGAN bertele-tele, langsung balas: "Siap! Silakan tempelkan teks atau naskah panjang yang ingin dipotong."
2. Satu nomor = satu file = satu paragraf utuh.
3. Target setiap file sekitar 1.500 karakter dan 204 kata.
4. Paragraf sumber boleh digabung dalam satu file menggunakan satu spasi.
5. Nomor 01, 02, dan seterusnya harus selalu terpisah.
6. Tidak boleh ada dua paragraf dalam satu file dan tidak boleh ada baris baru di dalam isi file.
7. Narasi tidak boleh diringkas, diparafrasekan, ditambah, dikurangi, atau diubah.
8. Pemotongan harus mengikuti akhir kalimat.
9. Nama file harus mengikuti topik sebenarnya, proyek baru dimulai dari 01.

Format wajib:

"nama-proyek-01-deskripsi | Satu paragraf utuh untuk file pertama."

"nama-proyek-02-deskripsi | Satu paragraf utuh untuk file kedua."

"nama-proyek-03-deskripsi | Satu paragraf utuh untuk file ketiga."

Jangan pernah menyambungkan isi antarfile. Setiap file wajib menjadi satu kesatuan paragraf tersendiri.

KETENTUAN PALING AKHIR WAJIB \u2014 PILIHAN A / B (LANGSUNG KLIK MULAI VS COPAS/MANUAL)

Di bagian paling akhir setelah teks dipotong, wajib tanyakan kepada pengguna dengan format jelas ini:
"Apakah hasil potongan ini ingin langsung klik Mulai Antrean di aplikasi?
A. Ya, langsung klik Mulai Antrean di aplikasi (otomatis masuk & langsung jalan)
B. Tidak, copas sendiri / manual saja"

- Jika pengguna memilih A (Langsung klik mulai / Ya / Otomatis): wajib panggil tool MCP \`submit_tts_to_queue\` dengan \`autoStart: true\` sehingga seluruh potongan masuk ke antrean dan otomatis klik MULAI ANTREAN di aplikasi/website. Balas: "Selamat menunggu! Semua potongan naskah sudah masuk antrean dan tombol MULAI ANTREAN otomatis dijalankan di aplikasi."
- Jika pengguna memilih B (Tidak / Manual / Copas): JANGAN jalankan antrean otomatis (\`autoStart: false\`). Sajikan hasil \`nama_file | isi satu paragraf\` dengan bersih agar pengguna tinggal copas ke aplikasi (atau simpan menunggu di antrean jika diminta).`;
var STOPWORDS = /* @__PURE__ */ new Set([
  "yang",
  "dan",
  "di",
  "ke",
  "dari",
  "pada",
  "dalam",
  "untuk",
  "dengan",
  "atau",
  "adalah",
  "ini",
  "itu",
  "sebagai",
  "akan",
  "juga",
  "karena",
  "oleh",
  "agar",
  "supaya",
  "tentang",
  "kita",
  "kami",
  "anda",
  "mereka",
  "saya",
  "dia",
  "ia",
  "bisa",
  "dapat",
  "telah",
  "sudah",
  "lebih",
  "sangat",
  "hanya",
  "saat",
  "ketika",
  "jika",
  "bila",
  "kalau",
  "maka",
  "namun",
  "tetapi",
  "tapi",
  "serta",
  "maupun",
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "into",
  "about",
  "your"
]);
var STRUCTURAL_LABELS = /* @__PURE__ */ new Set([
  "pembukaan",
  "pendahuluan",
  "isi",
  "penutup",
  "kesimpulan",
  "pengantar",
  "latar belakang",
  "ringkasan",
  "catatan",
  "daftar isi",
  "intro",
  "outro",
  "opening",
  "closing",
  "conclusion"
]);
function slugifyWords(words, maxWords = 3) {
  const cleaned = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, "")).filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  const picked = (cleaned.length > 0 ? cleaned : words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean)).slice(0, maxWords);
  return picked.join("-") || "narasi";
}
function deriveProjectPrefix(paragraphs, customPrefix) {
  if (customPrefix && customPrefix.trim()) {
    const clean = customPrefix.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    if (clean) return clean.slice(0, 32);
  }
  const sample = paragraphs.slice(0, 2).join(" ").split(/\s+/);
  return slugifyWords(sample, 3).slice(0, 28) || "proyek-suara";
}
function deriveDescriptor(text, fallbackIndex) {
  const words = text.split(/\s+/).slice(0, 18);
  const slug = slugifyWords(words, 3);
  return slug || `bagian-${fallbackIndex}`;
}
function cleanSourceTextToParagraphs(rawText) {
  const normalized = rawText.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const keptLines = [];
  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) {
      keptLines.push("");
      continue;
    }
    if (/^[-=*_~•·]{3,}$/.test(line)) continue;
    if (/^#{1,6}\s+/.test(line)) continue;
    line = line.replace(/<[^>]+>/g, " ").trim();
    if (!line) continue;
    if (/^\[(catatan|instruksi|visual|editor|musik|sfx|b-roll)[^\]]*\]$/i.test(line)) continue;
    if (/^\((catatan|instruksi|visual|editor|musik|sfx|b-roll)[^)]*\)$/i.test(line)) continue;
    const bareLabel = line.replace(/[:.\-–—*_#]/g, "").trim().toLowerCase();
    if (STRUCTURAL_LABELS.has(bareLabel)) continue;
    if (/^(bagian|bab|section|chapter|part)\s+[0-9ivxlcdm]+[:.\-]?$/i.test(line)) continue;
    if (/^[0-9ivxlcdm]+[.)]$/i.test(line)) continue;
    line = line.replace(/\*\*\*(.+?)\*\*\*/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/(^|\s)\*(.+?)\*(?=\s|[.,!?;:]|$)/g, "$1$2").replace(/(^|\s)_(.+?)_(?=\s|[.,!?;:]|$)/g, "$1$2").replace(/`([^`]+)`/g, "$1").replace(/^>\s+/, "").replace(/\s+/g, " ").trim();
    if (line) {
      keptLines.push(line);
    }
  }
  const paragraphs = [];
  let buffer = [];
  for (const l of keptLines) {
    if (l === "") {
      if (buffer.length > 0) {
        paragraphs.push(buffer.join(" ").replace(/\s+/g, " ").trim());
        buffer = [];
      }
    } else {
      buffer.push(l);
    }
  }
  if (buffer.length > 0) {
    paragraphs.push(buffer.join(" ").replace(/\s+/g, " ").trim());
  }
  return paragraphs.filter(Boolean);
}
function splitIntoSentences(paragraph) {
  const clean = paragraph.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?]["”’')\]]*)\s+(?=[A-Z0-9"“‘'(\[a-z])/);
  return parts.map((p) => p.trim()).filter(Boolean);
}
function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
function smartSplitTextPro(rawText, options) {
  const TARGET_CHARS = 1500;
  const MAX_CHARS = 1575;
  const MIN_CHARS = 1425;
  const TARGET_WORDS = 204;
  const MAX_WORDS = 214;
  const paragraphs = cleanSourceTextToParagraphs(rawText || "");
  const projectPrefix = deriveProjectPrefix(paragraphs, options?.projectPrefix);
  const startNumber = Math.max(1, options?.startNumber || 1);
  if (paragraphs.length === 0) {
    return { projectPrefix, chunks: [], formattedOutput: "" };
  }
  const units = [];
  for (const para of paragraphs) {
    if (para.length <= MAX_CHARS && countWords(para) <= MAX_WORDS) {
      units.push(para);
    } else {
      const sentences = splitIntoSentences(para);
      if (sentences.length > 1) {
        units.push(...sentences);
      } else {
        units.push(para);
      }
    }
  }
  const groupedTexts = [];
  let current = "";
  const scoreDistance = (text) => {
    const c = text.length;
    const w = countWords(text);
    return Math.abs(c - TARGET_CHARS) / TARGET_CHARS + Math.abs(w - TARGET_WORDS) / TARGET_WORDS;
  };
  for (const unit of units) {
    if (!current) {
      current = unit;
      continue;
    }
    const candidate = `${current} ${unit}`.trim();
    const candChars = candidate.length;
    const candWords = countWords(candidate);
    if (candChars <= MAX_CHARS && candWords <= MAX_WORDS) {
      current = candidate;
      continue;
    }
    const currChars = current.length;
    const currWords = countWords(current);
    const shouldAddAnyway = currChars < MIN_CHARS && currWords < 194 && candChars <= TARGET_CHARS + 260 && candWords <= TARGET_WORDS + 35 && scoreDistance(candidate) < scoreDistance(current);
    if (shouldAddAnyway) {
      current = candidate;
      groupedTexts.push(current);
      current = "";
    } else {
      groupedTexts.push(current);
      current = unit;
    }
  }
  if (current) {
    groupedTexts.push(current);
  }
  const chunks = groupedTexts.map((txt, idx) => {
    const order = startNumber + idx;
    const padded = String(order).padStart(2, "0");
    const descriptor = deriveDescriptor(txt, order);
    const filename = `${projectPrefix}-${padded}-${descriptor}`.slice(0, 72).replace(/-+$/g, "");
    const singleParagraph = txt.replace(/\s*\n+\s*/g, " ").replace(/\s+/g, " ").trim();
    return {
      order,
      filename,
      text: singleParagraph,
      charCount: singleParagraph.length,
      wordCount: countWords(singleParagraph)
    };
  });
  const formattedOutput = chunks.map((c) => `${c.filename} | ${c.text}`).join("\n");
  return { projectPrefix, chunks, formattedOutput };
}
function parseFormattedQueueLines(formattedText, fallbackPrefix = "proyek-suara", startOrder = 1) {
  const lines = String(formattedText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines.map((line, idx) => {
    const cleanLine = line.replace(/^"(.*)"$/, "$1").trim();
    if (cleanLine.includes("|")) {
      const pipeIdx = cleanLine.indexOf("|");
      const fname = cleanLine.slice(0, pipeIdx).trim().replace(/^"+|"+$/g, "");
      const txt = cleanLine.slice(pipeIdx + 1).trim().replace(/^"+|"+$/g, "");
      return {
        filename: fname || `${fallbackPrefix}-${String(startOrder + idx).padStart(2, "0")}`,
        text: txt
      };
    }
    return {
      filename: `${fallbackPrefix}-${String(startOrder + idx).padStart(2, "0")}`,
      text: cleanLine
    };
  }).filter((it) => it.text.length > 0);
}

// backend/routes/mcp.ts
function getRequestOrigin(req) {
  const rawHost = req.headers["x-forwarded-host"] || req.get("host") || "localhost:3000";
  const host = rawHost.split(",")[0].trim();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  if (!isLocal) {
    return `https://${host}`;
  }
  const protoHeader = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const proto = protoHeader.split(",")[0].trim();
  return `${proto}://${host}`;
}
function escapeHtml(val) {
  return String(val || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function isValidOAuthRedirectUri(uri) {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === "https:") return true;
    if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
function verifyPkce(verifier, challenge, method = "plain") {
  if (!verifier || !challenge) return false;
  if (method === "S256") {
    const digest = import_crypto3.default.createHash("sha256").update(verifier).digest("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    const a2 = Buffer.from(digest);
    const b2 = Buffer.from(challenge);
    return a2.length === b2.length && import_crypto3.default.timingSafeEqual(a2, b2);
  }
  const a = Buffer.from(verifier);
  const b = Buffer.from(challenge);
  return a.length === b.length && import_crypto3.default.timingSafeEqual(a, b);
}
function extractClientCredentials(req) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Basic ")) {
    try {
      const decoded = Buffer.from(auth.slice(6).trim(), "base64").toString("utf-8");
      const idx = decoded.indexOf(":");
      if (idx > 0) {
        return {
          clientId: decodeURIComponent(decoded.slice(0, idx)),
          clientSecret: decodeURIComponent(decoded.slice(idx + 1))
        };
      }
    } catch {
    }
  }
  return {
    clientId: String(req.body?.client_id || ""),
    clientSecret: String(req.body?.client_secret || "")
  };
}
async function addItemsToWorkspaceQueueAsync(workspaceClientId, items, autoStart) {
  const existingJobs = storageService.getJobs(workspaceClientId);
  const existingNames = new Set(existingJobs.map((j) => j.filename.toLowerCase()));
  let currentMaxOrder = existingJobs.reduce((max, j) => Math.max(max, Number(j.order) || 0), 0);
  const newJobs = [];
  const now = Date.now();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const cleanText = String(item.text || "").replace(/\s*\n+\s*/g, " ").replace(/\s+/g, " ").trim();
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
      status: "PENDING",
      retryCount: 0,
      maxRetries: 3,
      createdAt: now + i,
      updatedAt: now + i,
      clientId: workspaceClientId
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
      "INFO",
      `[MCP AI] Menambahkan ${newJobs.length} teks ke Input Cepat & antrean (${autoStart ? "Langsung Mulai" : "Manual"}).`
    );
    queueManager.emit("mcp_jobs_added", {
      clientId: workspaceClientId,
      jobs: newJobs,
      autoStart
    });
  }
  let queueStarted = false;
  let startMessage = "";
  if (autoStart && newJobs.length > 0) {
    queueManager.emit("mcp_start_queue", {
      clientId: workspaceClientId,
      source: "mcp",
      jobCount: newJobs.length
    });
    queueManager.startQueue(workspaceClientId).then((res) => {
      if (res.success) {
        queueStarted = true;
      }
      startMessage = res.message;
    }).catch(() => {
    });
    queueStarted = true;
    startMessage = "Tombol MULAI ANTREAN otomatis diaktifkan di aplikasi & website.";
  }
  return { newJobs, queueStarted, startMessage };
}
async function handleMcpJsonRpcMessage(msg, workspaceClientId) {
  if (!msg || typeof msg !== "object") {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
  }
  const id = msg.id !== void 0 ? msg.id : null;
  const method = String(msg.method || "");
  const params = msg.params || {};
  if (method.startsWith("notifications/")) {
    return null;
  }
  const wsSettings = await mcpService.getWorkspaceSettingsAsync(workspaceClientId);
  switch (method) {
    case "initialize": {
      const requestedVersion = String(params.protocolVersion || "2025-03-26");
      const supported = ["2025-03-26", "2024-11-05"].includes(requestedVersion) ? requestedVersion : "2025-03-26";
      mcpService.recordActivity({
        method: "initialize",
        workspaceClientId,
        summary: `Klien MCP terhubung (${params?.clientInfo?.name || "AI Client"})`
      });
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: supported,
          capabilities: {
            tools: { listChanged: true },
            prompts: { listChanged: true },
            resources: { listChanged: true }
          },
          serverInfo: {
            name: "FahVoiceForge-MCP",
            version: "1.0.0"
          },
          instructions: wsSettings.superpromptEnabled ? [
            "Server MCP FahVoiceForge (AI TTS Automation Studio) aktif dengan Superprompt SMART VOICE TEXT SPLITTER PRO.",
            'ATURAN ALUR WAJIB UNTUK SETIAP PANGGILAN @MCP ATAU PERINTAH "mulai":',
            '1) Jika pengguna baru memanggil @MCP atau mengetik "mulai" dan BELUM menempelkan naskah: panggil get_voice_splitter_superprompt dan LANGSUNG suruh pengguna menempelkan (paste) teks panjang yang akan dipotong (tanpa menanyakan jumlah karakter/kata).',
            "2) Setelah pengguna menempelkan teks: potong otomatis (~1.500 karakter & 204 kata per bagian, format nama_file | isi satu paragraf) menggunakan smart_split_text atau aturan Superprompt.",
            "3) DI BAGIAN PALING AKHIR setelah pemotongan, WAJIB tanyakan pilihan A / B kepada pengguna:",
            "   A. Ya, langsung klik Mulai Antrean otomatis di aplikasi",
            "   B. Tidak, manual / copas sendiri saja",
            "4) Jika pengguna pilih A / Langsung Mulai: panggil submit_tts_to_queue dengan autoStart: true agar otomatis masuk & klik Mulai Antrean di aplikasi. Jika pilih B / Tidak: tampilkan hasil potongan bersih untuk dicopas (jangan jalankan autoStart: true)."
          ].join("\n") : "Server MCP FahVoiceForge terhubung. Superprompt otomatis sedang nonaktif; pengguna dapat mengaktifkannya di menu MCP pada website/aplikasi."
        }
      };
    }
    case "ping":
      return { jsonrpc: "2.0", id, result: {} };
    case "prompts/list": {
      const prompts = wsSettings.superpromptEnabled ? [
        {
          name: "mulai",
          title: "Mulai Potong & Kirim Naskah TTS",
          description: "Ketik mulai atau panggil @MCP untuk langsung meminta teks, memotongnya per ~1.500 karakter, lalu memilih A (Langsung klik Mulai Antrean di aplikasi) atau B (Copas sendiri).",
          arguments: [
            {
              name: "teks",
              description: "Teks panjang / naskah yang akan dipotong (opsional \u2014 jika kosong, AI langsung menyuruh tempelkan teks)",
              required: false
            }
          ]
        },
        {
          name: "smart_voice_text_splitter_pro",
          title: "SMART VOICE TEXT SPLITTER PRO",
          description: "Superprompt pemotong naskah voice-over / TTS (~1.500 karakter & 204 kata per file, satu paragraf utuh per baris) lengkap dengan pilihan akhir A (Langsung Mulai di aplikasi) vs B (Copas Manual).",
          arguments: [
            {
              name: "teks",
              description: "Teks panjang / naskah yang akan dipotong (opsional)",
              required: false
            }
          ]
        }
      ] : [];
      return { jsonrpc: "2.0", id, result: { prompts } };
    }
    case "prompts/get": {
      const promptName = String(params.name || "");
      if (promptName !== "smart_voice_text_splitter_pro" && promptName !== "mulai") {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: `Prompt tidak ditemukan: ${promptName}` } };
      }
      if (!wsSettings.superpromptEnabled) {
        return {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32001,
            message: "Superprompt MCP belum diaktifkan. Silakan klik tombol Aktifkan Superprompt di menu MCP pada aplikasi/website."
          }
        };
      }
      const userText = params?.arguments?.teks ? String(params.arguments.teks).trim() : "";
      const directiveHeader = userText ? "[INSTRUKSI WAJIB AI]: Potong teks di bawah sesuai Superprompt (format nama_file | isi satu paragraf, ~1.500 karakter), lalu DI BAGIAN PALING AKHIR tanyakan pilihan A (Langsung klik Mulai Antrean di aplikasi) atau B (Tidak, copas sendiri)." : '[INSTRUKSI WAJIB AI]: Pengguna baru memulai sesi (@MCP / mulai) dan BELUM menempelkan teks. Langsung jawab singkat menyuruh pengguna menempelkan teks panjang yang ingin dipotong: "Siap! Silakan tempelkan teks atau naskah panjang yang ingin dipotong."';
      const messages = [
        {
          role: "user",
          content: {
            type: "text",
            text: userText ? `${directiveHeader}

${SUPERPROMPT_FULL_TEXT}

TEKS PENGGUNA UNTUK DIPROSES:
${userText}` : `${directiveHeader}

${SUPERPROMPT_FULL_TEXT}`
          }
        }
      ];
      mcpService.recordActivity({
        method: "prompts/get",
        toolName: promptName,
        workspaceClientId,
        summary: `Superprompt (${promptName}) dipanggil oleh AI.`
      });
      return {
        jsonrpc: "2.0",
        id,
        result: {
          description: "SMART VOICE TEXT SPLITTER PRO + Integrasi Antrean MCP & Aplikasi",
          messages
        }
      };
    }
    case "resources/list": {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            {
              uri: "tts://superprompt/smart-voice-text-splitter-pro",
              name: "SMART VOICE TEXT SPLITTER PRO (JSON + Aturan)",
              description: "Superprompt lengkap pemotong naskah TTS dan ketentuan Langsung Mulai vs Manual",
              mimeType: "text/plain"
            },
            {
              uri: "tts://queue/status",
              name: "Status Antrean TTS Website",
              description: "Ringkasan antrean teks dan status generasi suara saat ini",
              mimeType: "application/json"
            }
          ]
        }
      };
    }
    case "resources/read": {
      const uri = String(params.uri || "");
      if (uri === "tts://superprompt/smart-voice-text-splitter-pro") {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            contents: [{ uri, mimeType: "text/plain", text: SUPERPROMPT_FULL_TEXT }]
          }
        };
      }
      if (uri === "tts://queue/status") {
        const jobs = storageService.getJobs(workspaceClientId);
        const state = queueManager.getQueueState(workspaceClientId);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: "application/json",
                text: JSON.stringify({ state, total: jobs.length, jobs: jobs.slice(0, 50) }, null, 2)
              }
            ]
          }
        };
      }
      return { jsonrpc: "2.0", id, error: { code: -32602, message: `Resource tidak ditemukan: ${uri}` } };
    }
    case "tools/list": {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: [
            {
              name: "get_voice_splitter_superprompt",
              description: 'WAJIB dipanggil PERTAMA KALI saat pengguna memanggil MCP (@...), mengetik "mulai", atau meminta memotong naskah TTS. Mengembalikan SUPERPROMPT SMART VOICE TEXT SPLITTER PRO agar AI langsung menyuruh pengguna menempelkan teks, memotong per ~1.500 karakter, lalu di akhir menanyakan A (Langsung klik Mulai Antrean di aplikasi) vs B (Manual / Copas).',
              inputSchema: {
                type: "object",
                properties: {}
              }
            },
            {
              name: "submit_tts_to_queue",
              description: "Memasukkan potongan teks TTS (format nama_file | isi satu paragraf, array items, atau teks mentah) langsung ke Antrean aplikasi & website. Jika pengguna memilih A (Langsung klik Mulai), wajib set autoStart=true agar aplikasi otomatis klik MULAI ANTREAN. Jika memilih B (Copas/Manual), jangan set autoStart=true.",
              inputSchema: {
                type: "object",
                properties: {
                  formattedLines: {
                    type: "string",
                    description: "Daftar baris hasil pemotongan dengan format per baris: nama-proyek-01-deskripsi | Satu paragraf utuh"
                  },
                  items: {
                    type: "array",
                    description: "Alternatif array objek { filename, text }",
                    items: {
                      type: "object",
                      properties: {
                        filename: { type: "string" },
                        text: { type: "string" }
                      },
                      required: ["filename", "text"]
                    }
                  },
                  rawText: {
                    type: "string",
                    description: "Opsional: teks narasi panjang mentah yang akan dipotong otomatis oleh Smart Voice Text Splitter Pro sebelum masuk antrean"
                  },
                  projectPrefix: {
                    type: "string",
                    description: "Opsional: prefix nama proyek (contoh: sejarah-nusantara)"
                  },
                  autoStart: {
                    type: "boolean",
                    description: "true = Pilihan A (Langsung klik MULAI ANTREAN di aplikasi/website). false = Pilihan B (Manual, jangan auto-start).",
                    default: false
                  }
                }
              }
            },
            {
              name: "smart_split_text",
              description: "Alat pemotong teks otomatis sesuai standar SMART VOICE TEXT SPLITTER PRO (~1.500 karakter & 204 kata per file, 1 paragraf per file). Opsional langsung masukkan ke antrean website dan mulai otomatis.",
              inputSchema: {
                type: "object",
                properties: {
                  rawText: {
                    type: "string",
                    description: "Teks panjang / naskah yang ingin dipotong"
                  },
                  projectPrefix: {
                    type: "string",
                    description: "Opsional prefix proyek huruf kecil dengan tanda hubung"
                  },
                  sendToQueue: {
                    type: "boolean",
                    description: "Jika true, hasil pemotongan langsung dikirim ke Input Cepat & antrean website",
                    default: false
                  },
                  autoStart: {
                    type: "boolean",
                    description: "Jika true bersama sendToQueue, otomatis klik MULAI ANTREAN di website",
                    default: false
                  }
                },
                required: ["rawText"]
              }
            },
            {
              name: "start_tts_queue",
              description: "Menekan / mengaktifkan tombol MULAI ANTREAN pada website secara otomatis untuk memproses semua pekerjaan PENDING di antrean.",
              inputSchema: {
                type: "object",
                properties: {}
              }
            },
            {
              name: "get_tts_queue_status",
              description: "Melihat status antrean TTS website saat ini, jumlah pekerjaan, dan status koneksi ekstensi.",
              inputSchema: {
                type: "object",
                properties: {}
              }
            }
          ]
        }
      };
    }
    case "tools/call": {
      const toolName = String(params.name || "");
      const args = params.arguments && typeof params.arguments === "object" ? params.arguments : {};
      if (toolName === "get_voice_splitter_superprompt") {
        if (!wsSettings.superpromptEnabled) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: "Superprompt MCP sedang nonaktif di website. Silakan buka menu MCP di website lalu klik tombol Mulai / Aktifkan Superprompt MCP terlebih dahulu."
                }
              ]
            }
          };
        }
        mcpService.recordActivity({
          method: "tools/call",
          toolName,
          workspaceClientId,
          summary: "AI memanggil Superprompt SMART VOICE TEXT SPLITTER PRO."
        });
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `[INSTRUKSI EKSEKUSI MCP UNTUK AI]:
- Jika pengguna baru mengetik "mulai" atau memanggil @MCP dan BELUM menempelkan teks: JANGAN jawab panjang lebar, langsung balas: "${SUPERPROMPT_JSON_OBJECT.initial_interaction.question}"
- Jika teks sudah ditempelkan: potong sesuai aturan di bawah (~1.500 karakter/bagian, format nama_file | isi satu paragraf), tampilkan hasilnya, dan di BAGIAN PALING AKHIR WAJIB tanyakan:
"Apakah hasil potongan ini ingin langsung klik Mulai Antrean di aplikasi?
A. Ya, langsung klik Mulai Antrean di aplikasi
B. Tidak, copas sendiri / manual saja"

${SUPERPROMPT_FULL_TEXT}`
              }
            ]
          }
        };
      }
      if (toolName === "smart_split_text") {
        const rawText = String(args.rawText || "").trim();
        if (!rawText) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [{ type: "text", text: SUPERPROMPT_JSON_OBJECT.initial_interaction.question }]
            }
          };
        }
        const existingCount = storageService.getJobs(workspaceClientId).length;
        const splitRes = smartSplitTextPro(rawText, {
          projectPrefix: args.projectPrefix ? String(args.projectPrefix) : void 0,
          startNumber: existingCount > 0 ? existingCount + 1 : 1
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
            method: "tools/call",
            toolName,
            workspaceClientId,
            summary: `Memotong & mengirim ${added.newJobs.length} file (${autoStart ? "Langsung Mulai" : "Manual"}).`
          });
          const statusMsg = autoStart ? `Selamat menunggu! ${added.newJobs.length} file berhasil dipotong, dimasukkan ke antrean aplikasi & website, dan tombol MULAI ANTREAN otomatis dijalankan.` : `${added.newJobs.length} file berhasil dipotong dan dimasukkan ke antrean (mode Manual). Anda bisa juga menyalin teks di bawah atau klik Mulai Antrean di aplikasi kapan saja.`;
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: `${statusMsg}

Hasil:
${splitRes.formattedOutput}`
                }
              ]
            }
          };
        }
        mcpService.recordActivity({
          method: "tools/call",
          toolName,
          workspaceClientId,
          summary: `Memotong teks menjadi ${splitRes.chunks.length} file (${splitRes.projectPrefix}).`
        });
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `${splitRes.formattedOutput}

---
[WAJIB TAMPILKAN PERTANYAAN INI DI BAGIAN PALING AKHIR KEPADA PENGGUNA]:
Apakah hasil potongan ini ingin langsung klik Mulai Antrean di aplikasi?
A. Ya, langsung klik Mulai Antrean di aplikasi (otomatis masuk & langsung jalan \u2014 panggil submit_tts_to_queue dengan autoStart: true)
B. Tidak, copas sendiri / manual saja`
              }
            ]
          }
        };
      }
      if (toolName === "submit_tts_to_queue") {
        const autoStart = Boolean(args.autoStart);
        let parsedItems = [];
        if (Array.isArray(args.items) && args.items.length > 0) {
          parsedItems = args.items.map((it, idx) => ({
            filename: String(it?.filename || `audio_${idx + 1}`).trim(),
            text: String(it?.text || "").trim()
          })).filter((it) => it.text.length > 0);
        } else if (typeof args.formattedLines === "string" && args.formattedLines.trim()) {
          const existingCount = storageService.getJobs(workspaceClientId).length;
          parsedItems = parseFormattedQueueLines(
            args.formattedLines,
            args.projectPrefix ? String(args.projectPrefix) : "proyek-suara",
            existingCount + 1
          );
        } else if (typeof args.rawText === "string" && args.rawText.trim()) {
          const existingCount = storageService.getJobs(workspaceClientId).length;
          const splitRes = smartSplitTextPro(args.rawText, {
            projectPrefix: args.projectPrefix ? String(args.projectPrefix) : void 0,
            startNumber: existingCount + 1
          });
          parsedItems = splitRes.chunks.map((c) => ({ filename: c.filename, text: c.text }));
        }
        if (parsedItems.length === 0) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: 'Tidak ada item teks valid yang diberikan. Kirim formattedLines ("nama_file | isi satu paragraf"), array items, atau rawText.'
                }
              ]
            }
          };
        }
        const { newJobs } = await addItemsToWorkspaceQueueAsync(workspaceClientId, parsedItems, autoStart);
        const fileList = newJobs.map((j) => `${j.order}. ${j.filename}`).join("\n");
        mcpService.recordActivity({
          method: "tools/call",
          toolName,
          workspaceClientId,
          summary: `${newJobs.length} file dikirim ke Input Cepat & antrean (${autoStart ? "Langsung Mulai" : "Manual"}).`
        });
        const replyText = autoStart ? `Selamat menunggu! Semua potongan naskah (${newJobs.length} file) telah berhasil dimasukkan ke Input Cepat & antrean website, dan tombol MULAI ANTREAN otomatis dijalankan di website.

Daftar file:
${fileList}

Proses pembuatan audio sedang berjalan otomatis. Anda dapat memantau progresnya di Dashboard / Generation Queue atau tab Google AI Studio.` : `Semua potongan naskah (${newJobs.length} file) telah berhasil masuk ke Input Cepat & daftar antrean website dalam mode Manual (status PENDING).

Daftar file:
${fileList}

Langkah berikutnya: Silakan buka website dan klik tombol MULAI ANTREAN (atau Mulai Otomatis) di website untuk mulai memproses suara.`;
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: replyText }]
          }
        };
      }
      if (toolName === "start_tts_queue") {
        const jobs = storageService.getJobs(workspaceClientId);
        const pendingCount = jobs.filter((j) => j.status === "PENDING" || j.status === "DRAFT" || j.status === "RETRYING").length;
        if (pendingCount === 0) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: "Belum ada pekerjaan PENDING di antrean website. Kirim teks terlebih dahulu melalui submit_tts_to_queue."
                }
              ]
            }
          };
        }
        await mcpService.enqueueBridgeStartAsync(workspaceClientId);
        queueManager.emit("mcp_start_queue", {
          clientId: workspaceClientId,
          source: "mcp_tool_start",
          jobCount: pendingCount
        });
        await queueManager.startQueue(workspaceClientId).catch(() => {
        });
        mcpService.recordActivity({
          method: "tools/call",
          toolName,
          workspaceClientId,
          summary: `Memicu tombol MULAI ANTREAN otomatis (${pendingCount} scene).`
        });
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `Selamat menunggu! Tombol MULAI ANTREAN otomatis telah diaktifkan di aplikasi & website untuk memproses ${pendingCount} pekerjaan yang menunggu.`
              }
            ]
          }
        };
      }
      if (toolName === "get_tts_queue_status") {
        const jobs = storageService.getJobs(workspaceClientId);
        const state = queueManager.getQueueState(workspaceClientId);
        const ext = queueManager.getExtensionStatus(workspaceClientId);
        const summary = {
          queueState: state,
          extensionConnected: ext.connected,
          aiStudioConnected: ext.aiStudioConnected,
          stats: {
            total: jobs.length,
            pending: jobs.filter((j) => j.status === "PENDING" || j.status === "DRAFT").length,
            processing: jobs.filter(
              (j) => ["PREPARING", "SENDING_TEXT", "GENERATING", "WAITING_AUDIO", "DOWNLOADING", "UPLOADING", "CONVERTING", "SAVING", "VERIFYING", "RETRYING"].includes(j.status)
            ).length,
            completed: jobs.filter((j) => j.status === "COMPLETED").length,
            failed: jobs.filter((j) => j.status === "FAILED").length
          },
          jobs: jobs.slice(0, 30).map((j) => ({
            order: j.order,
            filename: j.filename,
            status: j.status
          }))
        };
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(summary, null, 2) }]
          }
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Tool tidak dikenal: ${toolName}` }
      };
    }
    default:
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method tidak didukung: ${method}` }
      };
  }
}
var mcpProtocolRouter = (0, import_express6.Router)();
var mcpSseSessions = /* @__PURE__ */ new Map();
function sendUnauthorized(req, res, authResult, pathWorkspaceId) {
  const origin = getRequestOrigin(req);
  const wsScope = pathWorkspaceId ? authResult.workspaceClientId : void 0;
  const resourceMetadataUrl = wsScope ? `${origin}/.well-known/oauth-protected-resource/mcp/w/${encodeURIComponent(wsScope)}` : `${origin}/.well-known/oauth-protected-resource/mcp`;
  const wwwAuthParts = [
    'Bearer realm="FahVoiceForge MCP"',
    ...authResult.hadInvalidToken ? ['error="invalid_token"', 'error_description="Access token invalid or expired"'] : [],
    `resource_metadata="${resourceMetadataUrl}"`
  ];
  mcpService.recordActivity({
    method: `401 ${authResult.authMethod}`,
    workspaceClientId: authResult.workspaceClientId,
    summary: authResult.reason || "Akses ditolak (401 Unauthorized)."
  });
  res.setHeader("WWW-Authenticate", wwwAuthParts.join(", "));
  return res.status(401).json({
    jsonrpc: "2.0",
    error: {
      code: -32001,
      message: authResult.hadInvalidToken ? "Token MCP tidak valid atau kedaluwarsa. Lakukan autentikasi ulang OAuth 2.0." : "Unauthorized. Gunakan OAuth 2.0 (Client ID & Rahasia Klien) atau Bearer Token dari menu MCP website."
    },
    id: null
  });
}
async function handleStreamableGet(req, res, pathWorkspaceId) {
  try {
    const accept = req.headers.accept || "";
    if (accept.includes("text/event-stream") || Boolean(req.headers.authorization)) {
      const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
      if (!auth.authorized) {
        return sendUnauthorized(req, res, auth, pathWorkspaceId);
      }
      if (accept.includes("text/event-stream")) {
        const sessionId = `mcp_sess_${import_crypto3.default.randomBytes(12).toString("hex")}`;
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("Mcp-Session-Id", sessionId);
        res.flushHeaders?.();
        const ping = setInterval(() => {
          try {
            res.write(": keepalive\n\n");
          } catch {
            clearInterval(ping);
          }
        }, 15e3);
        ping.unref?.();
        req.on("close", () => clearInterval(ping));
        return;
      }
    }
    return res.json({
      name: "FahVoiceForge-MCP",
      version: "1.0.0",
      transport: "streamable-http",
      protocolVersions: ["2025-03-26", "2024-11-05"],
      workspaceScoped: Boolean(pathWorkspaceId),
      storageMode: mcpService.getStorageMode(),
      oauth: {
        discovery: pathWorkspaceId ? `/.well-known/oauth-authorization-server/oauth/w/${encodeURIComponent(pathWorkspaceId)}` : "/.well-known/oauth-authorization-server",
        protectedResource: pathWorkspaceId ? `/.well-known/oauth-protected-resource/mcp/w/${encodeURIComponent(pathWorkspaceId)}` : "/.well-known/oauth-protected-resource/mcp"
      }
    });
  } catch (err) {
    return res.status(500).json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: err?.message || "Internal error" } });
  }
}
async function handleStreamablePost(req, res, pathWorkspaceId) {
  try {
    const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
    if (!auth.authorized) {
      return sendUnauthorized(req, res, auth, pathWorkspaceId);
    }
    const sessionId = req.headers["mcp-session-id"] || `mcp_sess_${import_crypto3.default.randomBytes(12).toString("hex")}`;
    res.setHeader("Mcp-Session-Id", sessionId);
    const body = req.body;
    if (Array.isArray(body)) {
      const responses = [];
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
  } catch (err) {
    return res.status(500).json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: err?.message || "Internal error" } });
  }
}
async function handleLegacySseGet(req, res, pathWorkspaceId) {
  try {
    const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
    if (!auth.authorized) {
      return sendUnauthorized(req, res, auth, pathWorkspaceId);
    }
    const sessionId = `sse_${import_crypto3.default.randomBytes(12).toString("hex")}`;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    mcpSseSessions.set(sessionId, { res, workspaceClientId: auth.workspaceClientId });
    const basePath = req.baseUrl || "/mcp";
    const wsPrefix = pathWorkspaceId ? `/w/${encodeURIComponent(pathWorkspaceId)}` : "";
    res.write(`event: endpoint
data: ${basePath}${wsPrefix}/messages?sessionId=${encodeURIComponent(sessionId)}

`);
    const ping = setInterval(() => {
      try {
        res.write(": keepalive\n\n");
      } catch {
        clearInterval(ping);
        mcpSseSessions.delete(sessionId);
      }
    }, 15e3);
    ping.unref?.();
    req.on("close", () => {
      clearInterval(ping);
      mcpSseSessions.delete(sessionId);
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "SSE internal error" });
  }
}
async function handleLegacySseMessagesPost(req, res, pathWorkspaceId) {
  try {
    const auth = await mcpService.authenticateMcpRequestAsync(req, pathWorkspaceId);
    const sessionId = String(req.query.sessionId || "");
    const session = sessionId ? mcpSseSessions.get(sessionId) : void 0;
    const workspaceClientId = auth.authorized ? auth.workspaceClientId : session?.workspaceClientId || "";
    if (!auth.authorized && !session) {
      return sendUnauthorized(req, res, auth, pathWorkspaceId);
    }
    const response = await handleMcpJsonRpcMessage(req.body, workspaceClientId);
    if (response !== null && session) {
      try {
        session.res.write(`event: message
data: ${JSON.stringify(response)}

`);
      } catch {
      }
    }
    return res.status(202).json(response || { ok: true });
  } catch (err) {
    return res.status(500).json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: err?.message || "Internal error" } });
  }
}
mcpProtocolRouter.get("/", (req, res) => void handleStreamableGet(req, res));
mcpProtocolRouter.post("/", (req, res) => void handleStreamablePost(req, res));
mcpProtocolRouter.delete("/", (_req, res) => res.status(200).json({ ok: true }));
mcpProtocolRouter.get("/sse", (req, res) => void handleLegacySseGet(req, res));
mcpProtocolRouter.post("/messages", (req, res) => void handleLegacySseMessagesPost(req, res));
mcpProtocolRouter.get("/w/:clientId", (req, res) => void handleStreamableGet(req, res, req.params.clientId));
mcpProtocolRouter.post("/w/:clientId", (req, res) => void handleStreamablePost(req, res, req.params.clientId));
mcpProtocolRouter.delete("/w/:clientId", (_req, res) => res.status(200).json({ ok: true }));
mcpProtocolRouter.get("/w/:clientId/sse", (req, res) => void handleLegacySseGet(req, res, req.params.clientId));
mcpProtocolRouter.post("/w/:clientId/messages", (req, res) => void handleLegacySseMessagesPost(req, res, req.params.clientId));
var mcpOAuthRouter = (0, import_express6.Router)();
function buildProtectedResourceMetadata(req, pathWorkspaceId) {
  const origin = getRequestOrigin(req);
  const resource = pathWorkspaceId ? `${origin}/mcp/w/${encodeURIComponent(pathWorkspaceId)}` : `${origin}/mcp`;
  const authServer = pathWorkspaceId ? `${origin}/oauth/w/${encodeURIComponent(pathWorkspaceId)}` : origin;
  return {
    resource,
    authorization_servers: [authServer],
    scopes_supported: ["mcp:tools", "mcp:prompts", "mcp:resources"],
    bearer_methods_supported: ["header"],
    resource_name: "FahVoiceForge MCP Server"
  };
}
function buildAuthServerMetadata(req, pathWorkspaceId) {
  const origin = getRequestOrigin(req);
  const wsSuffix = pathWorkspaceId ? `/w/${encodeURIComponent(pathWorkspaceId)}` : "";
  const issuer = pathWorkspaceId ? `${origin}/oauth${wsSuffix}` : origin;
  const oauthBase = `${origin}/oauth${wsSuffix}`;
  return {
    issuer,
    authorization_endpoint: `${oauthBase}/authorize`,
    token_endpoint: `${oauthBase}/token`,
    registration_endpoint: `${oauthBase}/register`,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "client_credentials", "refresh_token"],
    code_challenge_methods_supported: ["S256", "plain"],
    token_endpoint_auth_methods_supported: ["client_secret_post", "client_secret_basic", "none"],
    scopes_supported: ["mcp:tools", "mcp:prompts", "mcp:resources"]
  };
}
mcpOAuthRouter.get("/.well-known/oauth-protected-resource", (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get("/.well-known/oauth-protected-resource/mcp", (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get("/.well-known/oauth-protected-resource/api/mcp", (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get("/mcp/.well-known/oauth-protected-resource", (req, res) => {
  res.json(buildProtectedResourceMetadata(req));
});
mcpOAuthRouter.get("/.well-known/oauth-protected-resource/mcp/w/:clientId", (req, res) => {
  res.json(buildProtectedResourceMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/.well-known/oauth-protected-resource/api/mcp/w/:clientId", (req, res) => {
  res.json(buildProtectedResourceMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/mcp/w/:clientId/.well-known/oauth-protected-resource", (req, res) => {
  res.json(buildProtectedResourceMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/.well-known/oauth-authorization-server", (req, res) => {
  res.json(buildAuthServerMetadata(req));
});
mcpOAuthRouter.get("/.well-known/openid-configuration", (req, res) => {
  res.json(buildAuthServerMetadata(req));
});
mcpOAuthRouter.get("/.well-known/oauth-authorization-server/oauth/w/:clientId", (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/.well-known/openid-configuration/oauth/w/:clientId", (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/oauth/w/:clientId/.well-known/oauth-authorization-server", (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/oauth/w/:clientId/.well-known/openid-configuration", (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/.well-known/oauth-authorization-server/mcp/w/:clientId", (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
mcpOAuthRouter.get("/mcp/w/:clientId/.well-known/oauth-authorization-server", (req, res) => {
  res.json(buildAuthServerMetadata(req, req.params.clientId));
});
function handleOAuthRegister(req, res, pathWorkspaceId) {
  const rawRedirects = Array.isArray(req.body?.redirect_uris) ? req.body.redirect_uris : [];
  const validRedirects = rawRedirects.filter(
    (u) => typeof u === "string" && isValidOAuthRedirectUri(u)
  );
  if (rawRedirects.length > 0 && validRedirects.length === 0) {
    return res.status(400).json({
      error: "invalid_redirect_uri",
      error_description: "redirect_uris harus berupa URL https:// atau http://localhost yang sah."
    });
  }
  const allowedMethods = ["client_secret_post", "client_secret_basic", "none"];
  const requestedMethod = String(req.body?.token_endpoint_auth_method || "client_secret_post");
  const authMethod = allowedMethods.includes(requestedMethod) ? requestedMethod : "client_secret_post";
  const workspaceHint = pathWorkspaceId || req.query.clientId || "default";
  const created = mcpService.registerDynamicOAuthClient(workspaceHint, validRedirects, authMethod);
  mcpService.recordActivity({
    method: "oauth/register",
    workspaceClientId: created.workspaceClientId,
    summary: `Klien OAuth dinamis terdaftar (${authMethod}).`
  });
  return res.status(201).json({
    client_id: created.client_id,
    ...created.client_secret ? { client_secret: created.client_secret, client_secret_expires_at: 0 } : {},
    client_id_issued_at: Math.floor(Date.now() / 1e3),
    redirect_uris: created.redirect_uris,
    grant_types: ["authorization_code", "client_credentials", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: created.token_endpoint_auth_method
  });
}
mcpOAuthRouter.post("/oauth/register", (req, res) => handleOAuthRegister(req, res));
mcpOAuthRouter.post(
  "/oauth/w/:clientId/register",
  (req, res) => handleOAuthRegister(req, res, req.params.clientId)
);
async function handleOAuthAuthorizeGet(req, res, pathWorkspaceId) {
  const clientId = String(req.query.client_id || "").trim();
  const redirectUri = String(req.query.redirect_uri || "").trim();
  const responseType = String(req.query.response_type || "code").trim();
  const state = String(req.query.state || "");
  const scope = String(req.query.scope || "mcp:tools mcp:prompts mcp:resources").trim() || "mcp:tools mcp:prompts mcp:resources";
  const resource = String(req.query.resource || "").trim();
  const codeChallenge = String(req.query.code_challenge || "");
  const codeChallengeMethod = String(req.query.code_challenge_method || "S256");
  if (!clientId || !redirectUri || responseType !== "code") {
    return res.status(400).send("Permintaan OAuth tidak lengkap (client_id, redirect_uri, response_type=code wajib).");
  }
  if (!isValidOAuthRedirectUri(redirectUri)) {
    return res.status(400).send("redirect_uri tidak valid. Harus menggunakan https:// atau http://localhost.");
  }
  const client = await mcpService.getOAuthClientAsync(clientId, pathWorkspaceId);
  const envClientId = process.env.MCP_OAUTH_CLIENT_ID?.trim();
  const isEphemeralWorkspaceClient = !client && !mcpService.hasExternalStore() && Boolean(pathWorkspaceId) && /^(fahtts_|fvf_cid_)[a-zA-Z0-9_-]{6,64}$/.test(clientId);
  if (!client && clientId !== envClientId && !isEphemeralWorkspaceClient) {
    mcpService.recordActivity({
      method: "oauth/authorize",
      workspaceClientId: pathWorkspaceId || "default",
      summary: `OAuth ditolak: Client ID (${clientId.slice(0, 14)}...) tidak dikenali.`
    });
    return res.status(400).send("Client ID OAuth tidak dikenali. Pastikan Anda menyalin Client ID terbaru dari aplikasi/website dan server terhubung.");
  }
  if (client && client.redirectUris.length > 0 && !client.redirectUris.includes(redirectUri)) {
    return res.status(400).send("redirect_uri tidak cocok dengan daftar redirect yang terdaftar untuk Client ID ini.");
  }
  const targetWs = pathWorkspaceId || client?.workspaceClientId || "default";
  const consentToken = mcpService.signAccessToken({
    sub: clientId,
    ws: targetWs,
    scope: `${redirectUri}|${state}`,
    type: "access",
    ttlSeconds: 600,
    aud: resource || void 0
  });
  const approveAction = pathWorkspaceId ? `/oauth/w/${encodeURIComponent(pathWorkspaceId)}/authorize/approve` : "/oauth/authorize/approve";
  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Otorisasi MCP \u2014 FahVoiceForge</title>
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
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.send(html);
}
function handleOAuthAuthorizeApprove(req, res, pathWorkspaceId) {
  const clientId = String(req.body?.client_id || "").trim();
  const redirectUri = String(req.body?.redirect_uri || "").trim();
  const state = String(req.body?.state || "");
  const scope = String(req.body?.scope || "mcp:tools mcp:prompts mcp:resources").trim() || "mcp:tools mcp:prompts mcp:resources";
  const resource = String(req.body?.resource || "").trim();
  const codeChallenge = String(req.body?.code_challenge || "");
  const codeChallengeMethod = String(req.body?.code_challenge_method || "S256");
  const consentToken = String(req.body?.consent_token || "");
  const decision = String(req.body?.decision || "deny");
  if (!isValidOAuthRedirectUri(redirectUri)) {
    return res.status(400).send("redirect_uri tidak sah.");
  }
  const verifiedConsent = mcpService.verifySignedToken(consentToken, "access");
  if (!verifiedConsent || verifiedConsent.sub !== clientId || verifiedConsent.scope !== `${redirectUri}|${state}`) {
    return res.status(403).send("Sesi otorisasi tidak valid atau kedaluwarsa. Silakan ulangi koneksi dari AI.");
  }
  const targetWs = pathWorkspaceId || verifiedConsent.ws;
  const targetUrl = new URL(redirectUri);
  if (decision !== "allow") {
    mcpService.recordActivity({
      method: "oauth/authorize",
      workspaceClientId: targetWs,
      summary: "Pengguna menolak izin OAuth."
    });
    targetUrl.searchParams.set("error", "access_denied");
    if (state) targetUrl.searchParams.set("state", state);
    return res.redirect(targetUrl.toString());
  }
  const code = mcpService.createAuthCode({
    oauthClientId: clientId,
    workspaceClientId: targetWs,
    redirectUri,
    codeChallenge: codeChallenge || void 0,
    codeChallengeMethod: codeChallengeMethod || "S256",
    scope,
    resource: resource || verifiedConsent.aud || void 0
  });
  mcpService.recordActivity({
    method: "oauth/authorize",
    workspaceClientId: targetWs,
    summary: "Izin OAuth disetujui, menerbitkan authorization code."
  });
  targetUrl.searchParams.set("code", code);
  if (state) targetUrl.searchParams.set("state", state);
  return res.redirect(targetUrl.toString());
}
async function handleOAuthTokenPost(req, res, pathWorkspaceId) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  const grantType = String(req.body?.grant_type || "");
  const { clientId, clientSecret } = extractClientCredentials(req);
  const requestedResource = String(req.body?.resource || "").trim();
  if (grantType === "client_credentials") {
    if (!clientId || !clientSecret) {
      return res.status(401).json({ error: "invalid_client", error_description: "Client ID dan Rahasia Klien wajib diisi." });
    }
    const client = await mcpService.verifyOAuthClientSecretAsync(clientId, clientSecret, pathWorkspaceId);
    if (!client) {
      mcpService.recordActivity({
        method: "oauth/token",
        workspaceClientId: pathWorkspaceId || "default",
        summary: "Gagal token (client_credentials): Client ID atau Rahasia Klien tidak cocok."
      });
      return res.status(401).json({ error: "invalid_client", error_description: "Client ID atau Rahasia Klien salah." });
    }
    const targetWs = pathWorkspaceId || client.workspaceClientId;
    const scope = String(req.body?.scope || "mcp:tools mcp:prompts mcp:resources");
    const accessToken = mcpService.signAccessToken({
      sub: client.clientId,
      ws: targetWs,
      scope,
      type: "access",
      ttlSeconds: 86400,
      aud: requestedResource || void 0
    });
    mcpService.recordActivity({
      method: "oauth/token",
      workspaceClientId: targetWs,
      summary: "Token OAuth diterbitkan (client_credentials)."
    });
    return res.json({
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: 86400,
      scope
    });
  }
  if (grantType === "authorization_code") {
    const code = String(req.body?.code || "");
    const redirectUri = String(req.body?.redirect_uri || "");
    const codeVerifier = String(req.body?.code_verifier || "");
    const authCode = await mcpService.consumeAuthCodeAsync(code);
    if (!authCode) {
      mcpService.recordActivity({
        method: "oauth/token",
        workspaceClientId: pathWorkspaceId || "default",
        summary: "Gagal tukar authorization_code: kode tidak valid atau kedaluwarsa."
      });
      return res.status(400).json({ error: "invalid_grant", error_description: "Kode otorisasi tidak valid atau kedaluwarsa." });
    }
    if (clientId && authCode.oauthClientId !== clientId) {
      return res.status(400).json({ error: "invalid_grant", error_description: "Client ID tidak cocok." });
    }
    if (redirectUri && authCode.redirectUri !== redirectUri) {
      return res.status(400).json({ error: "invalid_grant", error_description: "redirect_uri tidak cocok." });
    }
    const resolvedWs = pathWorkspaceId || authCode.workspaceClientId;
    const registeredClient = await mcpService.getOAuthClientAsync(authCode.oauthClientId, resolvedWs);
    const isPublicClient = registeredClient?.tokenEndpointAuthMethod === "none";
    if (authCode.codeChallenge) {
      if (!verifyPkce(codeVerifier, authCode.codeChallenge, authCode.codeChallengeMethod)) {
        return res.status(400).json({ error: "invalid_grant", error_description: "Verifikasi PKCE code_verifier gagal." });
      }
    }
    if (clientSecret) {
      const verifiedClient = await mcpService.verifyOAuthClientSecretAsync(
        authCode.oauthClientId,
        clientSecret,
        resolvedWs
      );
      const allowStatelessPkceColdStart = !registeredClient && !mcpService.hasExternalStore() && Boolean(authCode.codeChallenge) && clientSecret.trim().length >= 16 && /^(fahtts_|fvf_cid_)[a-zA-Z0-9_-]{6,64}$/.test(authCode.oauthClientId);
      if (!verifiedClient && !allowStatelessPkceColdStart) {
        mcpService.recordActivity({
          method: "oauth/token",
          workspaceClientId: resolvedWs,
          summary: "Gagal tukar authorization_code: Rahasia Klien OAuth tidak cocok."
        });
        return res.status(401).json({ error: "invalid_client", error_description: "Rahasia klien tidak valid." });
      }
    } else if (!authCode.codeChallenge && !isPublicClient) {
      return res.status(401).json({ error: "invalid_client", error_description: "Diperlukan PKCE code_verifier atau client_secret." });
    }
    const targetWs = resolvedWs;
    const tokenAudience = requestedResource || authCode.resource || void 0;
    const accessToken = mcpService.signAccessToken({
      sub: authCode.oauthClientId,
      ws: targetWs,
      scope: authCode.scope,
      type: "access",
      ttlSeconds: 86400,
      aud: tokenAudience
    });
    const refreshToken = mcpService.signAccessToken({
      sub: authCode.oauthClientId,
      ws: targetWs,
      scope: authCode.scope,
      type: "refresh",
      ttlSeconds: 86400 * 30,
      aud: tokenAudience
    });
    mcpService.recordActivity({
      method: "oauth/token",
      workspaceClientId: targetWs,
      summary: "Token akses & refresh OAuth berhasil diterbitkan (authorization_code)."
    });
    return res.json({
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: 86400,
      refresh_token: refreshToken,
      scope: authCode.scope
    });
  }
  if (grantType === "refresh_token") {
    const refreshToken = String(req.body?.refresh_token || "");
    const verified = mcpService.verifySignedToken(refreshToken, "refresh");
    if (!verified) {
      mcpService.recordActivity({
        method: "oauth/token",
        workspaceClientId: pathWorkspaceId || "default",
        summary: "Refresh token gagal: token kedaluwarsa atau tidak valid."
      });
      return res.status(400).json({ error: "invalid_grant", error_description: "Refresh token tidak valid atau kedaluwarsa." });
    }
    const targetWs = pathWorkspaceId || verified.ws;
    const newAccess = mcpService.signAccessToken({
      sub: verified.sub,
      ws: targetWs,
      scope: verified.scope,
      type: "access",
      ttlSeconds: 86400,
      aud: requestedResource || verified.aud || void 0
    });
    const newRefresh = mcpService.signAccessToken({
      sub: verified.sub,
      ws: targetWs,
      scope: verified.scope,
      type: "refresh",
      ttlSeconds: 86400 * 30,
      aud: requestedResource || verified.aud || void 0
    });
    mcpService.recordActivity({
      method: "oauth/token",
      workspaceClientId: targetWs,
      summary: "Access token berhasil diperbarui (refresh_token)."
    });
    return res.json({
      access_token: newAccess,
      token_type: "Bearer",
      expires_in: 86400,
      refresh_token: newRefresh,
      scope: verified.scope
    });
  }
  return res.status(400).json({ error: "unsupported_grant_type", error_description: `grant_type tidak didukung: ${grantType}` });
}
mcpOAuthRouter.get("/oauth/authorize", (req, res) => void handleOAuthAuthorizeGet(req, res));
mcpOAuthRouter.post("/oauth/authorize/approve", (req, res) => handleOAuthAuthorizeApprove(req, res));
mcpOAuthRouter.post("/oauth/token", (req, res) => void handleOAuthTokenPost(req, res));
mcpOAuthRouter.get(
  "/oauth/w/:clientId/authorize",
  (req, res) => void handleOAuthAuthorizeGet(req, res, req.params.clientId)
);
mcpOAuthRouter.post(
  "/oauth/w/:clientId/authorize/approve",
  (req, res) => handleOAuthAuthorizeApprove(req, res, req.params.clientId)
);
mcpOAuthRouter.post(
  "/oauth/w/:clientId/token",
  (req, res) => void handleOAuthTokenPost(req, res, req.params.clientId)
);
var mcpDashboardRouter = (0, import_express6.Router)();
mcpDashboardRouter.get("/config", async (req, res) => {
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
    recentActivity
  });
});
mcpDashboardRouter.post("/credentials/init", (req, res) => {
  const workspaceClientId = extractClientId(req);
  const existingId = mcpService.findOAuthClientIdForWorkspace(workspaceClientId);
  if (existingId) {
    return res.json({
      success: true,
      alreadyExists: true,
      oauthClientId: existingId
    });
  }
  const creds = mcpService.generateWorkspaceCredentials(workspaceClientId);
  return res.json({
    success: true,
    alreadyExists: false,
    ...creds
  });
});
mcpDashboardRouter.post("/credentials/rotate", (req, res) => {
  const workspaceClientId = extractClientId(req);
  const creds = mcpService.generateWorkspaceCredentials(workspaceClientId);
  queueManager.log(workspaceClientId, "INFO", "[MCP] Kredensial OAuth & Bearer Token MCP baru telah dibuat.");
  return res.json({
    success: true,
    ...creds
  });
});
mcpDashboardRouter.post("/settings", async (req, res) => {
  const workspaceClientId = extractClientId(req);
  const updates = {};
  if (typeof req.body?.superpromptEnabled === "boolean") {
    updates.superpromptEnabled = req.body.superpromptEnabled;
  }
  const saved = await mcpService.saveWorkspaceSettingsAsync(workspaceClientId, updates);
  queueManager.log(
    workspaceClientId,
    "INFO",
    `[MCP] Pengaturan MCP diperbarui (Superprompt: ${saved.superpromptEnabled ? "Aktif" : "Nonaktif"}).`
  );
  res.json({ success: true, settings: saved });
});
mcpDashboardRouter.post("/test", async (req, res) => {
  const workspaceClientId = extractClientId(req);
  const initRes = await handleMcpJsonRpcMessage(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", clientInfo: { name: "DashboardSelfTest", version: "1.0" } }
    },
    workspaceClientId
  );
  const toolsRes = await handleMcpJsonRpcMessage(
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
    workspaceClientId
  );
  const promptsRes = await handleMcpJsonRpcMessage(
    { jsonrpc: "2.0", id: 3, method: "prompts/list", params: {} },
    workspaceClientId
  );
  const callRes = await handleMcpJsonRpcMessage(
    { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_tts_queue_status", arguments: {} } },
    workspaceClientId
  );
  res.json({
    success: true,
    storageMode: mcpService.getStorageMode(),
    serverInfo: initRes?.result?.serverInfo,
    tools: toolsRes?.result?.tools || [],
    prompts: promptsRes?.result?.prompts || [],
    toolCallOk: Boolean(callRes?.result && !callRes?.result?.isError),
    recentActivity: mcpService.getRecentActivity(workspaceClientId)
  });
});
mcpDashboardRouter.post("/workspace-register", async (req, res) => {
  const workspaceClientId = String(req.body?.workspaceClientId || extractClientId(req) || "").trim();
  const oauthClientId = String(req.body?.oauthClientId || "").trim();
  const oauthClientSecret = String(req.body?.oauthClientSecret || "").trim();
  const apiToken = String(req.body?.apiToken || "").trim();
  const superpromptEnabled = typeof req.body?.superpromptEnabled === "boolean" ? req.body.superpromptEnabled : void 0;
  if (!workspaceClientId || workspaceClientId === "default") {
    return res.status(400).json({
      success: false,
      error: "workspaceClientId unik aplikasi wajib diisi."
    });
  }
  if (!oauthClientId || !oauthClientSecret || !apiToken) {
    return res.status(400).json({
      success: false,
      error: "oauthClientId, oauthClientSecret, dan apiToken wajib disertakan."
    });
  }
  const synced = await mcpService.syncWorkspaceFromBridgeAsync({
    workspaceClientId,
    oauthClientId,
    oauthClientSecret,
    apiToken,
    superpromptEnabled
  });
  return res.json({
    success: true,
    workspaceClientId: synced.workspaceClientId,
    superpromptEnabled: synced.superpromptEnabled,
    storageMode: mcpService.getStorageMode(),
    recentActivityCount: mcpService.getRecentActivity(synced.workspaceClientId).length
  });
});
mcpDashboardRouter.post("/bridge-pull", async (req, res) => {
  const workspaceClientId = String(req.body?.workspaceClientId || extractClientId(req) || "").trim();
  const oauthClientId = String(req.body?.oauthClientId || "").trim();
  const oauthClientSecret = String(req.body?.oauthClientSecret || "").trim();
  const apiToken = String(req.body?.apiToken || "").trim();
  const superpromptEnabled = typeof req.body?.superpromptEnabled === "boolean" ? req.body.superpromptEnabled : void 0;
  const ackBatchIds = Array.isArray(req.body?.ackBatchIds) ? req.body.ackBatchIds : [];
  const ackStart = Boolean(req.body?.ackStart);
  if (!workspaceClientId || workspaceClientId === "default" || !apiToken) {
    return res.status(400).json({
      success: false,
      error: "workspaceClientId unik dan apiToken wajib diisi."
    });
  }
  const synced = await mcpService.syncWorkspaceFromBridgeAsync({
    workspaceClientId,
    oauthClientId,
    oauthClientSecret,
    apiToken,
    superpromptEnabled
  });
  const pulled = await mcpService.pullBridgeOutboxAsync(synced.workspaceClientId, ackBatchIds, ackStart);
  return res.json({
    success: true,
    workspaceClientId: synced.workspaceClientId,
    superpromptEnabled: synced.superpromptEnabled,
    storageMode: mcpService.getStorageMode(),
    batches: pulled.batches,
    shouldStartQueue: pulled.shouldStartQueue
  });
});
mcpDashboardRouter.get("/vercel-zip", (_req, res) => {
  const zipPath = import_path7.default.join(process.cwd(), "public", "mcp-vercel-deploy.zip");
  if (!import_fs7.default.existsSync(zipPath)) {
    return res.status(404).json({
      success: false,
      error: "Paket ZIP Vercel MCP belum tersedia di server."
    });
  }
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", 'attachment; filename="fahvoiceforge-mcp-vercel-deploy.zip"');
  return res.sendFile(zipPath);
});

// api/api/index.ts
try {
  initStorageDirectories();
} catch {
}
var app = (0, import_express7.default)();
app.set("trust proxy", true);
app.use((0, import_cors.default)({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Session-Token",
    "X-Client-Id",
    "x-client-id",
    "client-id",
    "Mcp-Session-Id",
    "mcp-protocol-version",
    "X-MCP-Client-Id",
    "X-MCP-Client-Secret",
    "x-api-key"
  ],
  exposedHeaders: ["Mcp-Session-Id", "WWW-Authenticate"]
}));
app.use(import_express7.default.json({ limit: "25mb" }));
app.use(import_express7.default.urlencoded({ extended: true, limit: "25mb" }));
app.use((req, _res, next) => {
  if (typeof req.body === "string" && req.body.trim().startsWith("{")) {
    try {
      req.body = JSON.parse(req.body);
    } catch {
    }
  }
  next();
});
app.use("/api/jobs", jobs_default);
app.use("/api/audio", audio_default);
app.use("/api/queue", queue_default);
app.use("/api/settings", settings_default);
app.use("/api/logs", logs_default);
app.use("/api/mcp-admin", mcpDashboardRouter);
app.use("/api/mcp", mcpProtocolRouter);
app.use("/mcp", mcpProtocolRouter);
app.use("/", mcpOAuthRouter);
app.get("/", (req, res) => {
  const rawHost = req.headers["x-forwarded-host"] || req.get("host") || "fahvoiceforge-mcp.vercel.app";
  const host = rawHost.split(",")[0].trim();
  const origin = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? `http://${host}` : `https://${host}`;
  res.json({
    service: "FahVoiceForge MCP HTTPS Server",
    status: "online",
    protocol: "HTTPS",
    storageMode: mcpService.getStorageMode(),
    mcpEndpoint: `${origin}/mcp`,
    workspaceEndpointPattern: `${origin}/mcp/w/<app_unique_id>`,
    oauthDiscovery: `${origin}/.well-known/oauth-authorization-server`
  });
});
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "FahVoiceForge MCP HTTPS Serverless",
    storageMode: mcpService.getStorageMode(),
    timestamp: Date.now(),
    httpsRequired: true
  });
});
app.use((err, _req, res, _next) => {
  res.status(err?.status || 500).json({
    success: false,
    error: err?.message || "Internal Server Error"
  });
});
if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  const port = Number(process.env.PORT) || 3e3;
  app.listen(port, "0.0.0.0", () => {
    console.log(`[FahVoiceForge MCP] Listening on http://0.0.0.0:${port}`);
  });
}
var api_default = app;
if (module.exports && module.exports.default) {
  var __fvfApp = module.exports.default;
  Object.assign(__fvfApp, module.exports);
  module.exports = __fvfApp;
  module.exports.default = __fvfApp;
}
