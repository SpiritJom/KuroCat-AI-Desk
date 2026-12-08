'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_CONFIG = {
  host: '127.0.0.1',
  port: 4455,
  petOnly: false,
  keyBridge: {
    enabled: true,
  },
  providers: {
    antigravity: {
      enabled: 'auto',
      label: 'Antigravity',
      color: '#6366f1',
      brainDir: '',
      activeWindowMinutes: 10,
    },
    opencode: {
      enabled: 'auto',
      label: 'OpenCode',
      color: '#f59e0b',
      dbPath: '',
      staleBusyMinutes: 15,
      ignoredSessionIds: [],
    },
    claudeCode: {
      enabled: 'auto',
      label: 'Claude Code',
      color: '#d97757',
      projectsDir: '',
      activeWindowMinutes: 10,
    },
    codex: {
      enabled: 'auto',
      label: 'Codex',
      color: '#10b981',
      sessionsDir: '',
      activeWindowMinutes: 10,
    },
  },
};

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function deepMerge(target, source) {
  const out = Object.assign({}, target);
  if (!isPlainObject(source)) return out;
  for (const key of Object.keys(source)) {
    const val = source[key];
    if (isPlainObject(val) && isPlainObject(out[key])) {
      out[key] = deepMerge(out[key], val);
    } else if (val !== undefined) {
      out[key] = Array.isArray(val) ? val.slice() : val;
    }
  }
  return out;
}

function parseBoolEnv(raw) {
  if (raw == null || raw === '') return null;
  const s = String(raw).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true;
  if (s === '0' || s === 'false' || s === 'no' || s === 'off') return false;
  return null;
}

function parseCliArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--pet-only') {
      out.petOnly = true;
    } else if (arg === '--no-key-bridge') {
      out.keyBridgeDisabled = true;
    } else if (arg === '--port' && argv[i + 1]) {
      out.port = Number(argv[++i]);
    } else if (arg.startsWith('--port=')) {
      out.port = Number(arg.slice('--port='.length));
    } else if (arg === '--host' && argv[i + 1]) {
      out.host = argv[++i];
    } else if (arg.startsWith('--host=')) {
      out.host = arg.slice('--host='.length);
    } else if (arg === '--config' && argv[i + 1]) {
      out.configPath = argv[++i];
    } else if (arg.startsWith('--config=')) {
      out.configPath = arg.slice('--config='.length);
    }
  }
  return out;
}

function loadConfig(baseDir, argv = process.argv.slice(2), env = process.env) {
  const cli = parseCliArgs(argv);
  const configFile =
    cli.configPath ||
    env.KUROCAT_CONFIG ||
    path.join(baseDir, 'config.json');

  let fileCfg = {};
  if (configFile && fs.existsSync(configFile)) {
    try {
      const raw = fs.readFileSync(configFile, 'utf8');
      fileCfg = JSON.parse(raw);
    } catch (err) {
      console.warn(`[config] Failed to parse ${configFile}: ${err.message}`);
    }
  }

  const cfg = deepMerge(DEFAULT_CONFIG, fileCfg);

  // Environment variable overrides
  if (env.HOST) cfg.host = String(env.HOST).trim();
  if (env.PORT && Number.isFinite(Number(env.PORT))) cfg.port = Number(env.PORT);
  const petEnv = parseBoolEnv(env.PET_ONLY);
  if (petEnv !== null) cfg.petOnly = petEnv;
  const kbEnv = parseBoolEnv(env.KEY_BRIDGE);
  if (kbEnv !== null) cfg.keyBridge.enabled = kbEnv;
  if (env.ANTIGRAVITY_BRAIN_DIR !== undefined) {
    cfg.providers.antigravity.brainDir = String(env.ANTIGRAVITY_BRAIN_DIR).trim();
  }
  if (env.OPENCODE_DB !== undefined) {
    cfg.providers.opencode.dbPath = String(env.OPENCODE_DB).trim();
  }
  if (env.CLAUDE_PROJECTS_DIR !== undefined) {
    cfg.providers.claudeCode.projectsDir = String(env.CLAUDE_PROJECTS_DIR).trim();
  }
  if (env.CODEX_SESSIONS_DIR !== undefined) {
    cfg.providers.codex.sessionsDir = String(env.CODEX_SESSIONS_DIR).trim();
  }

  // CLI flag overrides
  if (typeof cli.host === 'string' && cli.host.trim()) cfg.host = cli.host.trim();
  if (Number.isFinite(cli.port) && cli.port > 0) cfg.port = cli.port;
  if (cli.petOnly) cfg.petOnly = true;
  if (cli.keyBridgeDisabled) cfg.keyBridge.enabled = false;

  // Resolve default paths when left empty
  if (!cfg.providers.antigravity.brainDir) {
    cfg.providers.antigravity.brainDir = path.join(
      os.homedir(),
      '.gemini',
      'antigravity',
      'brain'
    );
  }
  if (!cfg.providers.opencode.dbPath) {
    cfg.providers.opencode.dbPath = path.join(
      os.homedir(),
      '.local',
      'share',
      'opencode',
      'opencode.db'
    );
  }
  if (!cfg.providers.claudeCode.projectsDir) {
    cfg.providers.claudeCode.projectsDir = path.join(
      os.homedir(),
      '.claude',
      'projects'
    );
  }
  if (!cfg.providers.codex.sessionsDir) {
    cfg.providers.codex.sessionsDir = path.join(
      os.homedir(),
      '.codex',
      'sessions'
    );
  }

  cfg.configFileLoaded = fs.existsSync(configFile) ? configFile : null;
  return cfg;
}

module.exports = { DEFAULT_CONFIG, loadConfig };
