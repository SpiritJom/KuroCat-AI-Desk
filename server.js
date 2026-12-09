'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const { loadConfig } = require('./lib/config');
const { collectStatus } = require('./providers');
const pkg = require('./package.json');

const config = loadConfig(__dirname);

const PREFS_PATH = path.join(__dirname, 'prefs.json');
const PREFS_TMP_PATH = path.join(__dirname, 'prefs.json.tmp');
const PREFS_ALLOWED_KEYS = new Set([
  'kurocat.cfg.v1',
  'kurocat.builds.v1',
  'kurocat.cats.v1',
  'kurocat.presetOverrides.v1',
]);
const MAX_PREFS_BODY_BYTES = 2 * 1024 * 1024;
const prefsSseClients = new Set();

function loadPrefsStore() {
  try {
    if (!fs.existsSync(PREFS_PATH)) {
      return { rev: 0, updatedAt: 0, data: {} };
    }
    const raw = fs.readFileSync(PREFS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const data = {};
    if (parsed && parsed.data && typeof parsed.data === 'object') {
      for (const k of Object.keys(parsed.data)) {
        if (PREFS_ALLOWED_KEYS.has(k) && typeof parsed.data[k] === 'string') {
          data[k] = parsed.data[k];
        }
      }
    }
    const rev = Number.isInteger(parsed && parsed.rev) && parsed.rev >= 0 ? parsed.rev : (Object.keys(data).length ? 1 : 0);
    const updatedAt = Number.isFinite(parsed && parsed.updatedAt) ? parsed.updatedAt : 0;
    return { rev, updatedAt, data };
  } catch (err) {
    console.warn(`[prefs] Failed to load ${PREFS_PATH}: ${err.message}`);
    return { rev: 0, updatedAt: 0, data: {} };
  }
}

let prefsStore = loadPrefsStore();

function savePrefsStore() {
  try {
    fs.writeFileSync(PREFS_TMP_PATH, JSON.stringify(prefsStore, null, 2), 'utf8');
    fs.renameSync(PREFS_TMP_PATH, PREFS_PATH);
  } catch (err) {
    console.warn(`[prefs] Failed to save ${PREFS_PATH}: ${err.message}`);
  }
}

function broadcastPrefsUpdate(rev, clientId) {
  const msg = `data: ${JSON.stringify({ rev, clientId: clientId || null })}\n\n`;
  for (const client of prefsSseClients) {
    try {
      client.write(msg);
    } catch (_) {}
  }
}

const KUROCAT_DIR = path.join(__dirname, 'kurocat');
const KUROCAT_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStaticFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

// --- On-demand local Windows / macOS keycap/mouse SSE bridge ---
const keySseClients = new Map();
let keySseSeq = 0;
const AUDIO_ROLE_PRIO = {
  'tauri-overlay': 4,
  desk: 3,
  studio: 2,
  obs: 1,
};
let keyBridgeProc = null;

function isKeyBridgeActive() {
  return (
    (process.platform === 'win32' || process.platform === 'darwin') &&
    Boolean(config.keyBridge.enabled)
  );
}

function syncAudioLeaders() {
  let winner = null;
  for (const entry of keySseClients.values()) {
    if (
      !winner ||
      entry.prio > winner.prio ||
      (entry.prio === winner.prio && entry.seq < winner.seq)
    ) {
      winner = entry;
    }
  }
  const bridge = isKeyBridgeActive();
  for (const entry of keySseClients.values()) {
    const nextLeader = entry === winner;
    if (entry.isLeader !== nextLeader) {
      entry.isLeader = nextLeader;
      try {
        entry.res.write(
          `data: ${JSON.stringify({ t: 'audio', leader: nextLeader, bridge })}\n\n`
        );
      } catch (_) {}
    }
  }
}

function startKeyBridgeIfNeeded() {
  if (!config.keyBridge.enabled || keyBridgeProc) return;
  let proc = null;

  if (process.platform === 'win32') {
    const pyPath = path.join(KUROCAT_DIR, 'key-bridge.py');
    const psPath = path.join(KUROCAT_DIR, 'key-bridge.ps1');
    if (fs.existsSync(pyPath)) {
      proc = spawn('python', ['-u', pyPath], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } else if (fs.existsSync(psPath)) {
      proc = spawn(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psPath],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
      );
    } else {
      return;
    }
  } else if (process.platform === 'darwin') {
    const macPyPath = path.join(KUROCAT_DIR, 'key-bridge-mac.py');
    if (!fs.existsSync(macPyPath)) return;
    proc = spawn('python3', ['-u', macPyPath], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } else {
    return;
  }

  keyBridgeProc = proc;
  let buf = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (chunk) => {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const payload = `data: ${line}\n\n`;
      for (const client of keySseClients.keys()) {
        try {
          client.write(payload);
        } catch (_) {}
      }
    }
  });
  proc.on('error', () => {
    if (keyBridgeProc === proc) keyBridgeProc = null;
  });
  proc.on('exit', () => {
    if (keyBridgeProc === proc) keyBridgeProc = null;
  });
}

function stopKeyBridgeIfIdle() {
  if (keySseClients.size === 0 && keyBridgeProc) {
    try {
      keyBridgeProc.kill();
    } catch (_) {}
    keyBridgeProc = null;
  }
}

process.on('exit', () => {
  if (keyBridgeProc) {
    try {
      keyBridgeProc.kill();
    } catch (_) {}
  }
});

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/') {
    return serveStaticFile(res, path.join(KUROCAT_DIR, 'index.html'), KUROCAT_MIME['.html']);
  }

  if (req.method === 'GET' && urlPath === '/api/status') {
    const snap = collectStatus(config);
    return sendJson(res, 200, {
      timestamp: snap.timestamp,
      mode: snap.mode,
      providers: snap.providers,
      tasks: snap.tasks,
    });
  }

  if (req.method === 'GET' && urlPath === '/api/health') {
    const snap = collectStatus(config);
    return sendJson(res, 200, {
      status: 'ok',
      version: pkg.version,
      node: process.version,
      platform: process.platform,
      mode: snap.mode,
      keyBridgeSupported:
        (process.platform === 'win32' || process.platform === 'darwin') &&
        config.keyBridge.enabled,
      providers: snap.allProviders,
    });
  }

  if (req.method === 'GET' && urlPath === '/api/key-events') {
    let role = 'desk';
    try {
      const parsedUrl = new URL(req.url || '/api/key-events', 'http://127.0.0.1');
      const rawRole = (parsedUrl.searchParams.get('role') || '').trim();
      if (rawRole) role = rawRole;
    } catch (_) {}
    const prio = Object.prototype.hasOwnProperty.call(AUDIO_ROLE_PRIO, role)
      ? AUDIO_ROLE_PRIO[role]
      : 3;

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    });
    res.write(': connected\n\n');
    keySseClients.set(res, {
      res,
      role,
      prio,
      seq: ++keySseSeq,
      isLeader: null,
    });
    startKeyBridgeIfNeeded();
    syncAudioLeaders();
    const hb = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch (_) {}
    }, 25000);
    req.on('close', () => {
      clearInterval(hb);
      keySseClients.delete(res);
      stopKeyBridgeIfIdle();
      syncAudioLeaders();
    });
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/prefs') {
    return sendJson(res, 200, {
      rev: prefsStore.rev,
      updatedAt: prefsStore.updatedAt,
      data: prefsStore.data,
    });
  }

  if ((req.method === 'PUT' || req.method === 'POST') && urlPath === '/api/prefs') {
    let size = 0;
    let aborted = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_PREFS_BODY_BYTES) {
        aborted = true;
        sendJson(res, 413, { ok: false, error: 'Payload too large' });
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      let payload;
      try {
        payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      } catch (_) {
        return sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
      }
      const incoming = payload && payload.data && typeof payload.data === 'object' ? payload.data : null;
      if (!incoming) {
        return sendJson(res, 400, { ok: false, error: 'Missing data object' });
      }
      const clientId = typeof payload.clientId === 'string' ? payload.clientId.slice(0, 64) : '';
      let changed = false;
      for (const k of Object.keys(incoming)) {
        if (!PREFS_ALLOWED_KEYS.has(k)) continue;
        const val = incoming[k];
        if (val === null || val === undefined) {
          if (Object.prototype.hasOwnProperty.call(prefsStore.data, k)) {
            delete prefsStore.data[k];
            changed = true;
          }
        } else {
          const str = typeof val === 'string' ? val : JSON.stringify(val);
          if (prefsStore.data[k] !== str) {
            prefsStore.data[k] = str;
            changed = true;
          }
        }
      }
      if (changed) {
        prefsStore.rev += 1;
        prefsStore.updatedAt = Date.now();
        savePrefsStore();
        broadcastPrefsUpdate(prefsStore.rev, clientId);
      }
      return sendJson(res, 200, { ok: true, rev: prefsStore.rev, changed });
    });
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/prefs-events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    });
    res.write(': connected\n\n');
    prefsSseClients.add(res);
    const hb = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch (_) {}
    }, 25000);
    req.on('close', () => {
      clearInterval(hb);
      prefsSseClients.delete(res);
    });
    return;
  }

  if (req.method === 'GET' && (urlPath === '/kurocat' || urlPath === '/kurocat/')) {
    return serveStaticFile(res, path.join(KUROCAT_DIR, 'index.html'), KUROCAT_MIME['.html']);
  }

  if (req.method === 'GET' && urlPath.startsWith('/kurocat/')) {
    const requested = urlPath.slice('/kurocat/'.length);
    if (!requested || requested.endsWith('/')) {
      return serveStaticFile(res, path.join(KUROCAT_DIR, 'index.html'), KUROCAT_MIME['.html']);
    }
    const safeName = path.basename(requested);
    const ext = path.extname(safeName).toLowerCase();
    if (!safeName || !KUROCAT_MIME[ext]) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const filePath = path.join(KUROCAT_DIR, safeName);
    if (filePath !== KUROCAT_DIR && !filePath.startsWith(KUROCAT_DIR + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }
    return serveStaticFile(res, filePath, KUROCAT_MIME[ext]);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(config.port, config.host, () => {
  const initial = collectStatus(config);
  const detected = initial.allProviders
    .map((p) => `${p.label}=${p.available ? 'ready' : 'not-found'}`)
    .join(', ');
  console.log(`KuroCat AI Desk running at http://${config.host}:${config.port}`);
  console.log(`Mode: ${initial.mode} | Providers: ${detected}`);
  if (config.configFileLoaded) {
    console.log(`Config: ${config.configFileLoaded}`);
  }
});
