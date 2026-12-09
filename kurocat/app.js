/* KuroCat Web Pet + Live Active Tasks + Global Multi-Monitor Input */
'use strict';

(function () {
  const Spec = window.KuroSpec;
  const R = window.KuroRenderer;

  const LW = 360;
  const LH = 320;
  const POLL_MS = 2000;
  const NAP_AFTER = 26;
  const STORE = 'kurocat.cfg.v1';

  const SKIN_SWATCH = {
    black: '#232226',
    siamese: '#d8c3a5',
    'xiao-douni': '#ece8e1',
    'dazed-cat': '#d6a46c',
    orangeWhite: '#e69447',
    'mackerel-tabby': '#8c7d6b'
  };

  const HIDDEN_SKINS = new Set(['dazed-cat', 'xiao-douni']);

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerpTo = (cur, target, k) => cur + (target - cur) * k;
  const mmss = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };

  const GT = window.KuroGearThemes;
  const Sound = window.KuroSound;

  function aiTypeInterval(count) {
    return Math.max(0.042, 0.24 / Math.pow(Math.max(1, count), 0.92));
  }

  const canvas = document.getElementById('cat');
  const ctx = canvas.getContext('2d');
  const stageEl = document.getElementById('stage');
  const controlsEl = document.getElementById('controls');
  const rgbBtn = document.getElementById('rgbBtn');
  const moreBtn = document.getElementById('moreBtn');
  const obsBtn = document.getElementById('obsBtn');
  const obsGreenBtn = document.getElementById('obsGreenBtn');
  const tasksWrap = document.getElementById('tasksWrap');
  const tasksStatus = document.getElementById('tasksStatus');
  const tasksCount = document.getElementById('tasksCount');
  const listEl = document.getElementById('tasks');
  const presAgentsEl = document.getElementById('presAgents');

  const urlParams = new URLSearchParams(window.location.search || '');
  const isOverlayMode = urlParams.get('overlay') === '1' || urlParams.get('obs') === '1';
  const overlayBg = (urlParams.get('bg') || '').toLowerCase();
  const isTauriOverlay = isOverlayMode && (urlParams.get('tauri') === '1' || !!window.__TAURI__);
  if (isOverlayMode) {
    document.documentElement.dataset.overlay = 'true';
    if (overlayBg === 'green') document.documentElement.dataset.overlayBg = 'green';
  }
  if (isTauriOverlay) {
    document.documentElement.dataset.tauri = 'true';
  }
  const soundIcon = document.getElementById('soundIcon');
  const audioUnlockBtn = document.getElementById('audioUnlockBtn');
  const catCanvasWrap = document.getElementById('catCanvasWrap');
  const petFxLayer = document.getElementById('petFxLayer');

  const st = R.createDefaultState();

  let rect = null;
  let rectAt = 0;

  /* Modern custom dropdowns (skin / keyboard / RGB / UI theme) */
  function readCfg() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (_) { return {}; }
  }
  const savedCfg = readCfg();
  const cfg = Object.assign({
    skin: null,
    eyes: '',
    kb: 'classicMilk',
    rgb: true,
    theme: 'light',
    uiTheme: null,
    sound: 'topre',
    soundVolume: 0.75,
    keyVolume: 0.85,
    mouseVolume: 0.85,
    purrVolume: 0.55,
    mouseSound: true,
    purrSound: true,
    customGear: null,
    catStyle: null
  }, savedCfg);
  cfg.customGear = GT.normalizeGear(cfg.customGear || GT.GEAR_PRESETS.classicMilk.gear);
  cfg.catStyle = GT.normalizeCatStyle(cfg.catStyle, cfg.eyes);
  cfg.uiTheme = GT.resolveUiThemeId(cfg);
  if (Sound && typeof Sound.normalizeSoundId === 'function') cfg.sound = Sound.normalizeSoundId(cfg.sound);
  else if (!cfg.sound) cfg.sound = 'topre';
  if (typeof cfg.soundVolume !== 'number' || !isFinite(cfg.soundVolume)) cfg.soundVolume = 0.75;
  if (typeof cfg.keyVolume !== 'number' || !isFinite(cfg.keyVolume)) cfg.keyVolume = 0.85;
  if (typeof cfg.mouseVolume !== 'number' || !isFinite(cfg.mouseVolume)) cfg.mouseVolume = cfg.mouseSound === false ? 0 : 0.85;
  if (typeof cfg.purrVolume !== 'number' || !isFinite(cfg.purrVolume)) cfg.purrVolume = cfg.purrSound === false ? 0 : 0.55;
  if (cfg.mouseSound === undefined) cfg.mouseSound = cfg.mouseVolume > 0.005;
  if (cfg.purrSound === undefined) cfg.purrSound = cfg.purrVolume > 0.005;
  let savedBuilds = GT.readSavedBuilds();
  let savedCats = typeof GT.readSavedCats === 'function' ? GT.readSavedCats() : [];
  GT.registerAllThemes(R, cfg.customGear, savedBuilds);
  const saveCfg = () => { try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (_) {} };
  const sseRole = isTauriOverlay ? 'tauri-overlay' : (isOverlayMode ? 'obs' : 'desk');
  const soundCoord = Sound ? Sound.createCoordinator(sseRole) : null;

  function syncAudioUi() {
    const vol = typeof cfg.soundVolume === 'number' && isFinite(cfg.soundVolume) ? cfg.soundVolume : 0.75;
    const muted = !cfg.sound || cfg.sound === 'off';
    const volLevel = (muted || vol <= 0.005) ? 'off' : (vol <= 0.50 ? 'low' : 'high');
    if (soundIcon) soundIcon.setAttribute('data-level', volLevel);
    if (Sound) {
      Sound.setKeepAlive(!muted);
      Sound.setMasterVolume(cfg.soundVolume);
      if (!muted) Sound.preload(cfg.sound, cfg.mouseSound !== false);
    }
    if (audioUnlockBtn) {
      const isLeader = !soundCoord || typeof soundCoord.isAudioLeader !== 'function' || soundCoord.isAudioLeader();
      audioUnlockBtn.hidden = !Sound || muted || !isLeader || !Sound.needsUnlock(cfg.sound);
    }
  }

  function unlockAudioGesture() {
    if (!Sound) return;
    Sound.unlock().then(() => {
      if (cfg.sound && cfg.sound !== 'off') Sound.preload(cfg.sound, cfg.mouseSound !== false);
      syncAudioUi();
    });
  }
  if (Sound) {
    Sound.onUnlockChange(() => syncAudioUi());
  }
  if (audioUnlockBtn) {
    audioUnlockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      unlockAudioGesture();
    });
  }
  document.addEventListener('pointerdown', unlockAudioGesture, { passive: true });
  document.addEventListener('keydown', unlockAudioGesture, { passive: true });
  syncAudioUi();

  function syncRgbBtn() {
    if (rgbBtn) rgbBtn.setAttribute('aria-pressed', cfg.rgb ? 'true' : 'false');
  }
  if (rgbBtn) {
    rgbBtn.addEventListener('click', () => {
      cfg.rgb = !cfg.rgb;
      syncRgbBtn();
      saveCfg();
    });
  }
  syncRgbBtn();

  function applyTheme() {
    cfg.uiTheme = GT.resolveUiThemeId(cfg);
    const th = GT.applyUiTheme(document, cfg.uiTheme);
    cfg.theme = th.mode;
  }
  applyTheme();

  const SKINS = new Map();
  let baseSkin = null;
  let skin = null;

  function closeAllDropdowns() {
    controlsEl.querySelectorAll('.dd.open').forEach((el) => {
      el.classList.remove('open');
      const btn = el.querySelector('.dd-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  controlsEl.querySelectorAll('.dd-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = btn.closest('.dd');
      const wasOpen = dd.classList.contains('open');
      closeAllDropdowns();
      if (!wasOpen) {
        dd.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!controlsEl.contains(e.target)) closeAllDropdowns();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllDropdowns();
  });

  function renderDropdown(name, options, currentVal, onSelect) {
    const dd = controlsEl.querySelector(`.dd[data-dd="${name}"]`);
    if (!dd) return;
    const menu = dd.querySelector('.dd-menu');
    const valEl = dd.querySelector('.dd-v');
    const dotEl = dd.querySelector('.dd-dot');
    menu.innerHTML = '';

    let activeOpt = options[0];
    for (const opt of options) {
      const [val, label, swatch] = opt;
      if (val === currentVal) activeOpt = opt;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'dd-opt' + (val === currentVal ? ' selected' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', val === currentVal ? 'true' : 'false');

      const dot = document.createElement('span');
      dot.className = 'dd-dot';
      dot.style.background = swatch || '#999';

      const text = document.createElement('span');
      text.textContent = label;

      const chk = document.createElement('span');
      chk.className = 'check';
      chk.textContent = '✓';

      item.append(dot, text, chk);
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        onSelect(val);
      });
      menu.appendChild(item);
    }

    if (activeOpt) {
      if (valEl) valEl.textContent = activeOpt[3] || activeOpt[1];
      if (dotEl) dotEl.style.background = activeOpt[2] || '#999';
    }
  }

  function renderSoundControlsMenu() {
    if (!Sound) return;
    const soundOpts = Sound.SOUND_PROFILES.map((p) => [p.id, p.label, p.swatch, p.short]);
    renderDropdown('sound', soundOpts, Sound.normalizeSoundId(cfg.sound), (val) => {
      cfg.sound = val;
      saveCfg();
      syncAudioUi();
      refreshMenus();
      if (val !== 'off') {
        Promise.all([
          Sound.unlock(),
          Sound.preload(cfg.sound, cfg.mouseSound !== false && cfg.mouseVolume > 0.005)
        ]).then(() => {
          Sound.playKeyDown('Space', { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true });
          syncAudioUi();
        });
      }
    });
    const menu = document.getElementById('soundMenu');
    if (!menu) return;
    const extra = document.createElement('div');
    extra.className = 'dd-sound-extra';
    extra.addEventListener('click', (e) => e.stopPropagation());
    extra.addEventListener('pointerdown', (e) => e.stopPropagation());

    let purrPreviewTimer = 0;
    function makeVolSlider(labelText, initialVal, onInput, onChange) {
      const row = document.createElement('div');
      row.className = 'dd-vol-row';
      const lbl = document.createElement('span');
      lbl.className = 'dd-vol-lbl';
      lbl.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = '0';
      inp.max = '1';
      inp.step = '0.05';
      inp.value = String(clamp(Number(initialVal) || 0, 0, 1));
      const pct = document.createElement('span');
      pct.className = 'dd-vol-pct';
      pct.textContent = Math.round(inp.value * 100) + '%';
      inp.addEventListener('input', () => {
        const v = Number(inp.value);
        pct.textContent = Math.round(v * 100) + '%';
        onInput(v);
      });
      if (onChange) inp.addEventListener('change', () => onChange(Number(inp.value)));
      row.append(lbl, inp, pct);
      return row;
    }

    const masterRow = makeVolSlider(
      'Master',
      cfg.soundVolume,
      (v) => {
        cfg.soundVolume = v;
        syncAudioUi();
        saveCfg();
      },
      () => {
        if (cfg.sound !== 'off' && cfg.keyVolume > 0.005) {
          Sound.playKeyDown('Space', { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true });
        }
      }
    );

    const keyRow = makeVolSlider(
      'Keys',
      cfg.keyVolume,
      (v) => {
        cfg.keyVolume = v;
        saveCfg();
      },
      () => {
        if (cfg.sound !== 'off' && cfg.keyVolume > 0.005) {
          Sound.playKeyDown('Space', { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true });
        }
      }
    );

    const mouseRow = makeVolSlider(
      'Mouse',
      cfg.mouseVolume,
      (v) => {
        cfg.mouseVolume = v;
        cfg.mouseSound = v > 0.005;
        saveCfg();
      },
      () => {
        if (cfg.sound !== 'off' && cfg.mouseVolume > 0.005) {
          Sound.playMouseClick(false, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: true, allowResume: true });
        }
      }
    );

    const purrRow = makeVolSlider(
      'Purr',
      cfg.purrVolume,
      (v) => {
        cfg.purrVolume = v;
        cfg.purrSound = v > 0.005;
        saveCfg();
        if (!cfg.purrSound && typeof Sound.setPurr === 'function') {
          Sound.setPurr(0, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: 0, purrSound: false });
        }
      },
      (v) => {
        if (cfg.sound !== 'off' && v > 0.005 && typeof Sound.setPurr === 'function') {
          Sound.unlock().then(() => {
            Sound.setPurr(0.75, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: v, purrSound: true, allowResume: true });
            if (purrPreviewTimer) window.clearTimeout(purrPreviewTimer);
            purrPreviewTimer = window.setTimeout(() => {
              Sound.setPurr(0, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: v, purrSound: cfg.purrSound !== false });
            }, 800);
          });
        }
      }
    );

    extra.append(masterRow, keyRow, mouseRow, purrRow);
    menu.appendChild(extra);
  }

  function addSkin(entry) {
    if (!entry || !entry.id || !entry.skin) return;
    if (HIDDEN_SKINS.has(entry.id)) return;
    try {
      const resolved = Spec.resolveSkin(entry.skin);
      R.preloadDecorations(resolved.decorations);
      SKINS.set(entry.id, {
        label: entry.labelEn || entry.id,
        eyes: entry.eyeTheme || 'neonChartreuse',
        swatch: entry.swatch || SKIN_SWATCH[entry.id] || '#4a4540',
        resolved: resolved
      });
    } catch (_) {}
  }

  function refreshMenus() {
    const skinOpts = [];
    for (const [id, rec] of SKINS) skinOpts.push([id, rec.label, rec.swatch]);
    for (const c of savedCats) skinOpts.push([c.id, '★ ' + c.name, c.swatch]);
    const activeSkinId = (cfg.savedCatId && savedCats.some((c) => c.id === cfg.savedCatId)) ? cfg.savedCatId : cfg.skin;
    renderDropdown('skin', skinOpts, activeSkinId, (val) => applySkin(val, true));
    const ov = typeof GT.readPresetOverrides === 'function' ? GT.readPresetOverrides() : {};
    const kbOpts = Object.entries(GT.GEAR_PRESETS).map(([id, p]) => [id, p.label, (ov[id] && ov[id].accent) || p.swatch]);
    for (const b of savedBuilds) kbOpts.push([b.id, '★ ' + b.name, b.swatch]);
    kbOpts.push(['custom', 'Custom', (cfg.customGear && cfg.customGear.accent) || '#f6efe4']);
    renderDropdown('kb', kbOpts, cfg.kb, (val) => {
      cfg.kb = val;
      saveCfg();
      refreshMenus();
    });
    const uiOpts = Object.values(GT.UI_THEMES).map((t) => [t.id, t.label, t.swatch]);
    renderDropdown('uiTheme', uiOpts, cfg.uiTheme, (val) => {
      cfg.uiTheme = val;
      applyTheme();
      saveCfg();
      refreshMenus();
    });
    renderSoundControlsMenu();
    syncAudioUi();
  }

  function applySkin(id, fromUser) {
    const saved = savedCats.find((c) => c.id === id);
    let customRaw = null;
    if (saved) {
      cfg.savedCatId = saved.id;
      cfg.skin = SKINS.has(saved.baseSkin) ? saved.baseSkin : (SKINS.keys().next().value || 'black');
      cfg.catStyle = GT.normalizeCatStyle(saved.catStyle);
      if (saved.rawSkin && typeof saved.rawSkin === 'object') customRaw = saved.rawSkin;
      if (cfg.catStyle.eyePreset && cfg.catStyle.eyePreset !== 'custom') cfg.eyes = cfg.catStyle.eyePreset;
      else if (!cfg.catStyle.eyePreset) cfg.eyes = '';
    } else if (fromUser && cfg.savedCatId) {
      cfg.savedCatId = null;
      cfg.catStyle = GT.normalizeCatStyle(GT.DEFAULT_CAT_STYLE);
      cfg.eyes = '';
    }
    const targetSkinId = saved ? cfg.skin : id;
    const rec = SKINS.get(targetSkinId) || SKINS.values().next().value;
    if (customRaw) {
      try {
        baseSkin = Spec.resolveSkin(customRaw);
        R.preloadDecorations(baseSkin.decorations);
      } catch (_) {
        baseSkin = rec ? rec.resolved : null;
      }
    } else if (rec) {
      baseSkin = rec.resolved;
    }
    if (!baseSkin) return;
    skin = GT.applyCatStyleToSkin(baseSkin, cfg.catStyle, Spec);
    cfg.skin = targetSkinId && SKINS.has(targetSkinId) ? targetSkinId : SKINS.keys().next().value;
    rectAt = 0;
    saveCfg();
    refreshMenus();
  }

  function eyeTheme() {
    const preset = cfg.catStyle && cfg.catStyle.eyePreset;
    if (preset && preset !== 'custom') return preset;
    const rec = SKINS.get(cfg.skin);
    return (rec && rec.eyes) || 'neonChartreuse';
  }

  (Spec.OFFICIAL_TEMPLATES || []).some((tpl) => {
    if (!tpl || !tpl.skin) return false;
    addSkin(tpl);
    return true;
  });
  if (typeof GT.getExtraNormalSkins === 'function') {
    GT.getExtraNormalSkins(Spec).forEach(addSkin);
  }
  applySkin((cfg.savedCatId && savedCats.some((c) => c.id === cfg.savedCatId)) ? cfg.savedCatId : cfg.skin);
  refreshMenus();

  fetch('/kurocat/skins.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
    .then((list) => {
      (Array.isArray(list) ? list : []).forEach(addSkin);
      if (typeof GT.getExtraNormalSkins === 'function') GT.getExtraNormalSkins(Spec).forEach(addSkin);
      applySkin((cfg.savedCatId && savedCats.some((c) => c.id === cfg.savedCatId)) ? cfg.savedCatId : cfg.skin);
      refreshMenus();
    })
    .catch(() => {});

  /* Live sync with KuroCat Studio edits in another tab */
  window.addEventListener('storage', (e) => {
    if (e.key !== GT.STORE_KEY && e.key !== GT.BUILDS_KEY && e.key !== GT.CATS_KEY && e.key !== GT.PRESET_OVERRIDES_KEY) return;
    Object.assign(cfg, readCfg());
    cfg.customGear = GT.normalizeGear(cfg.customGear || GT.GEAR_PRESETS.classicMilk.gear);
    cfg.catStyle = GT.normalizeCatStyle(cfg.catStyle, cfg.eyes);
    cfg.uiTheme = GT.resolveUiThemeId(cfg);
    if (Sound && typeof Sound.normalizeSoundId === 'function') cfg.sound = Sound.normalizeSoundId(cfg.sound);
    if (typeof cfg.soundVolume !== 'number' || !isFinite(cfg.soundVolume)) cfg.soundVolume = 0.75;
    if (typeof cfg.keyVolume !== 'number' || !isFinite(cfg.keyVolume)) cfg.keyVolume = 0.85;
    if (typeof cfg.mouseVolume !== 'number' || !isFinite(cfg.mouseVolume)) cfg.mouseVolume = cfg.mouseSound === false ? 0 : 0.85;
    if (typeof cfg.purrVolume !== 'number' || !isFinite(cfg.purrVolume)) cfg.purrVolume = cfg.purrSound === false ? 0 : 0.55;
    if (cfg.mouseSound === undefined) cfg.mouseSound = cfg.mouseVolume > 0.005;
    if (cfg.purrSound === undefined) cfg.purrSound = cfg.purrVolume > 0.005;
    savedBuilds = GT.readSavedBuilds();
    savedCats = typeof GT.readSavedCats === 'function' ? GT.readSavedCats() : [];
    applyTheme();
    syncRgbBtn();
    syncAudioUi();
    GT.registerAllThemes(R, cfg.customGear, savedBuilds);
    applySkin((cfg.savedCatId && savedCats.some((c) => c.id === cfg.savedCatId)) ? cfg.savedCatId : cfg.skin);
    refreshMenus();
  });

  /* Real keyboard & multi-monitor mouse input (Global SSE + Local fallback) */
  const userHeld = new Map();
  const aiHeld = [];
  const recentDownAt = new Map();
  const recentUpAt = new Map();
  let recentMouseAt = -1e5;

  let lastActivity = performance.now();
  let lastUserInput = -1e5;
  let lastKey = -1e5;
  let lastMouse = -1e5;

  function triggerUserKeyDown(code, key, fromSse) {
    if (!skin || !code) return;
    const now = performance.now();
    const prev = recentDownAt.get(code) || 0;
    if (now - prev < 45 && (fromSse || userHeld.has(code))) return;
    recentDownAt.set(code, now);

    const cap = R.mapKeyboardEventToCap({ code: code, key: key || '' });
    R.triggerKeyTap(st, skin, cap);
    if (cap) userHeld.set(code, { cap: cap, at: now });
    lastKey = now;
    lastUserInput = now;
    lastActivity = now;

    if (Sound) {
      if (!fromSse) {
        if (!soundCoord || soundCoord.shouldPlayLocal()) {
          if (Sound.playKeyDown(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true }) && soundCoord) {
            soundCoord.notifyLocalPlayed(code);
          }
          syncAudioUi();
        }
      } else if (!soundCoord || soundCoord.shouldPlayGlobal(code)) {
        Sound.playKeyDown(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
      }
    }
  }

  function triggerUserKeyUp(code, fromSse) {
    if (!code) return;
    const now = performance.now();
    const prev = recentUpAt.get(code) || 0;
    const wasHeld = userHeld.has(code);
    userHeld.delete(code);
    if (now - prev < 45 && fromSse) return;
    if (!fromSse || wasHeld || prev === 0) {
      recentUpAt.set(code, now);
      if (Sound) {
        if (!fromSse) {
          if (!soundCoord || soundCoord.shouldPlayLocal()) {
            Sound.playKeyUp(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
          }
        } else if (!soundCoord || soundCoord.shouldPlayGlobal(code)) {
          Sound.playKeyUp(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
        }
      }
    }
  }

  function triggerUserKeyTap(code, fromSse) {
    if (!skin || !code) return;
    const now = performance.now();
    const prev = recentDownAt.get(code) || 0;
    if (now - prev < 45) return;
    recentDownAt.set(code, now);

    const cap = R.mapKeyboardEventToCap({ code: code, key: '' });
    R.triggerKeyTap(st, skin, cap);
    if (cap) aiHeld.push({ cap: cap, until: now + 115 });
    lastKey = now;
    lastUserInput = now;
    lastActivity = now;

    if (Sound) {
      if (!fromSse) {
        if (!soundCoord || soundCoord.shouldPlayLocal()) {
          Sound.playKeyTap(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true });
        }
      } else if (!soundCoord || soundCoord.shouldPlayGlobal(code)) {
        Sound.playKeyTap(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
      }
    }
  }

  function triggerUserMouse(button, fromSse) {
    if (!skin) return;
    const now = performance.now();
    if (fromSse && now - recentMouseAt < 65) return;
    recentMouseAt = now;

    R.triggerMouseClick(st, skin, button === 2);
    lastMouse = now;
    lastUserInput = now;
    lastActivity = now;

    if (Sound) {
      if (!fromSse) {
        if (!soundCoord || soundCoord.shouldPlayLocal()) {
          if (Sound.playMouseClick(button === 2, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: cfg.mouseSound, allowResume: true }) && soundCoord) {
            soundCoord.notifyLocalPlayed('__mouse__');
          }
          syncAudioUi();
        }
      } else if (!soundCoord || soundCoord.shouldPlayGlobal('__mouse__')) {
        Sound.playMouseClick(button === 2, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: cfg.mouseSound });
      }
    }
  }

  const globalPointer = { nx: 0, ny: 0, last: -1e5 };

  function triggerGlobalPointer(nx, ny, dx, dy) {
    const now = performance.now();
    globalPointer.nx = clamp(Number(nx) || 0, -1, 1);
    globalPointer.ny = clamp(Number(ny) || 0, -1, 1);
    globalPointer.last = now;
    lastActivity = now;

    st.mouseOffsetX = clamp(st.mouseOffsetX + (Number(dx) || 0) * 0.045, -6.5, 6.5);
    st.mouseOffsetY = clamp(st.mouseOffsetY + (Number(dy) || 0) * 0.025, -3.2, 3.2);

    const spd = Math.hypot(Number(dx) || 0, Number(dy) || 0);
    if (spd > 55) hunt = Math.min(1, hunt + 0.22);
  }

  window.addEventListener('keydown', (e) => {
    if (!skin || e.repeat) return;
    triggerUserKeyDown(e.code || e.key, e.key, false);
  });
  window.addEventListener('keyup', (e) => {
    triggerUserKeyUp(e.code || e.key, false);
  });
  window.addEventListener('blur', () => {
    pointer.last = -1e5;
  });

  function connectKeyStream() {
    if (typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/key-events?role=' + encodeURIComponent(sseRole));
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.t === 'audio') {
          if (soundCoord && typeof soundCoord.setServerLeader === 'function') {
            soundCoord.setServerLeader(!!msg.leader, !!msg.bridge);
          }
          syncAudioUi();
          return;
        }
        if (msg.t === 'd' && msg.c) triggerUserKeyDown(msg.c, '', true);
        else if (msg.t === 'u' && msg.c) triggerUserKeyUp(msg.c, true);
        else if (msg.t === 'k' && msg.c) triggerUserKeyTap(msg.c, true);
        else if (msg.t === 'm') triggerUserMouse(msg.b || 0, true);
        else if (msg.t === 'p') triggerGlobalPointer(msg.nx, msg.ny, msg.dx, msg.dy);
      } catch (_) {}
    };
    es.onerror = () => { userHeld.clear(); };
  }
  connectKeyStream();

  /* Canvas + pointer */
  function sizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(LW * dpr);
    canvas.height = Math.round(LH * dpr);
    rectAt = 0;
  }

  function headAnchor(now) {
    if (!rect || now - rectAt > 500) {
      const r = canvas.getBoundingClientRect();
      rect = r.width ? { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.38 } : null;
      rectAt = now;
    }
    return rect;
  }

  function toLogical(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return { x: LW / 2, y: LH / 2 };
    return { x: ((clientX - r.left) / r.width) * LW, y: ((clientY - r.top) / r.height) * LH };
  }

  function hitTest(p) {
    try { return R.hitTestCat(p, skin, st) || 'none'; } catch (_) { return 'none'; }
  }

  const pointer = { x: 0, y: 0, last: -1e5 };
  let petHead = 0;
  let petBody = 0;
  let hunt = 0;

  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.last = performance.now();
  }, { passive: true });

  canvas.addEventListener('pointermove', (e) => {
    if (!skin) return;
    const p = toLogical(e.clientX, e.clientY);
    const hit = hitTest(p);
    if (hit === 'head') {
      petHead = Math.min(1, petHead + 0.14);
      lastActivity = performance.now();
    } else if (hit === 'body') {
      petBody = Math.min(1, petBody + 0.1);
      lastActivity = performance.now();
    }
    try { R.updateTailHover(st, skin, p); } catch (_) {}
  }, { passive: true });

  canvas.addEventListener('pointerdown', (e) => {
    if (!skin) return;
    const now = performance.now();
    lastActivity = now;
    const p = toLogical(e.clientX, e.clientY);
    const hit = hitTest(p);
    if (hit === 'head') {
      petHead = 1;
      R.spawnBadge(st, '♥', 184, 96);
    } else if (hit === 'body') {
      petBody = 0.9;
    } else if (hit === 'mouse') {
      R.triggerMouseClick(st, skin, e.button === 2);
      lastMouse = now;
      recentMouseAt = now;
      if (Sound && (!soundCoord || soundCoord.shouldPlayLocal()) && Sound.playMouseClick(e.button === 2, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: cfg.mouseSound, allowResume: true }) && soundCoord) {
        soundCoord.notifyLocalPlayed('__mouse__');
      }
    } else if (hit === 'keyboard' || p.y > 205) {
      const cap = R.findNearestKeycap(p, skin);
      R.triggerKeyTap(st, skin, cap);
      if (cap) aiHeld.push({ cap: cap, until: now + 140 });
      lastKey = now;
      if (Sound && (!soundCoord || soundCoord.shouldPlayLocal()) && Sound.playKeyTap(cap && cap.isSpace ? 'Space' : 'KeyA', { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true }) && soundCoord) {
        soundCoord.notifyLocalPlayed(cap && cap.isSpace ? 'Space' : 'KeyA');
      }
    }
  });

  let lastBurstAt = 0;
  function spawnPetBurst(e) {
    if (!petFxLayer || !catCanvasWrap) return;
    const now = performance.now();
    const petting = petHead > 0.3 || petBody > 0.45;
    if (petting && now - lastBurstAt < 180) return;
    lastBurstAt = now;
    const wrapRect = catCanvasWrap.getBoundingClientRect();
    const burst = document.createElement('span');
    burst.className = 'pet-burst';
    burst.textContent = Math.random() < 0.6 ? '♥' : '✨';
    burst.style.left = (e.clientX - wrapRect.left) + 'px';
    burst.style.top = (e.clientY - wrapRect.top) + 'px';
    petFxLayer.appendChild(burst);
    window.setTimeout(() => burst.remove(), 750);
  }
  canvas.addEventListener('pointerdown', spawnPetBurst);
  canvas.addEventListener('dblclick', spawnPetBurst);

  /* AI auto-typing scaled continuously by active session count */
  const KEY_LEFT = [];
  const KEY_RIGHT = [];
  for (const cap of R.KEYCAPS) {
    (cap.xUnits + cap.widthUnits * 0.5 < 0.5 ? KEY_LEFT : KEY_RIGHT).push(cap);
  }

  function pickCaps(count) {
    const out = [];
    const used = new Set();
    for (let i = 0; i < count; i++) {
      const pool = i % 2 === 0 ? KEY_LEFT : KEY_RIGHT;
      for (let tries = 0; tries < 10; tries++) {
        const cap = pool[(Math.random() * pool.length) | 0];
        if (cap && !used.has(cap.id)) { used.add(cap.id); out.push(cap); break; }
      }
    }
    return out;
  }

  function pressAi(count, now, activeCount) {
    const caps = pickCaps(count);
    const holdBase = Math.max(55, 130 - activeCount * 14);
    for (const cap of caps) {
      R.triggerKeyTap(st, skin, cap);
      aiHeld.push({ cap: cap, until: now + holdBase + Math.random() * 45 });
    }
    if (caps.length) lastKey = now;
  }

  function chordSize(activeCount) {
    const roll = Math.random();
    if (activeCount >= 4) return roll < 0.45 ? 4 : roll < 0.8 ? 3 : 2;
    if (activeCount === 3) return roll < 0.32 ? 4 : roll < 0.65 ? 3 : 2;
    if (activeCount === 2) return roll < 0.34 ? 3 : 2;
    return roll < 0.22 ? 2 : 1;
  }

  function keyQuad(cap) {
    return R.screenQuadPoint(1 - (cap.xUnits + cap.widthUnits * 0.5), 1 - (cap.row + 0.5) / 5);
  }

  /* Live active tasks list */
  let workers = [];
  const rows = new Map();
  const presNodes = new Map();

  function renderProviders(providers) {
    if (!presAgentsEl) return;
    const list = Array.isArray(providers) ? providers : [];
    const keep = new Set();
    for (const p of list) {
      const id = String(p.id || p.label || '');
      if (!id) continue;
      keep.add(id);
      let node = presNodes.get(id);
      if (!node) {
        const item = document.createElement('span');
        item.className = 'pres-item';
        const dot = document.createElement('span');
        dot.className = 'pres-dot';
        dot.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.className = 'pres-name';
        item.append(dot, label);
        node = { item, label };
        presNodes.set(id, node);
      }
      if (p.color) node.item.style.setProperty('--agent-color', String(p.color));
      node.item.setAttribute('data-working', p.working ? 'true' : 'false');
      node.label.textContent = p.label || id;
      presAgentsEl.appendChild(node.item);
    }
    for (const [k, node] of Array.from(presNodes)) {
      if (keep.has(k)) continue;
      presNodes.delete(k);
      node.item.remove();
    }
  }

  function makeRow(w, now) {
    const li = document.createElement('li');
    const pulse = document.createElement('span');
    pulse.className = 'task-pulse';

    const body = document.createElement('div');
    body.className = 'task-body';

    const top = document.createElement('div');
    top.className = 'task-top';
    const role = document.createElement('span');
    role.className = 'task-role';
    const title = document.createElement('span');
    title.className = 'task-title';
    top.append(role, title);

    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const tool = document.createElement('span');
    tool.className = 'task-tool';
    const ws = document.createElement('span');
    ws.className = 'task-ws';
    meta.append(tool, ws);

    body.append(top, meta);

    const time = document.createElement('span');
    time.className = 'task-time';

    li.append(pulse, body, time);
    return { el: li, role, title, tool, ws, time, anchor: now - (Number(w.elapsedSec) || 0) * 1000 };
  }

  function renderRows(now) {
    const keep = new Set();
    workers.forEach((w, i) => {
      const key = String(w.id || w.sessionId || w.workerId || 'row-' + i);
      keep.add(key);
      let row = rows.get(key);
      if (!row) {
        row = makeRow(w, now);
        rows.set(key, row);
        listEl.appendChild(row.el);
      }
      const secs = Math.max(0, Number(w.elapsedSec) || 0);
      if ((now - row.anchor) / 1000 < secs - 1) row.anchor = now - secs * 1000;

      row.role.textContent = w.providerLabel || w.providerId || 'Agent';
      if (w.color) row.role.style.setProperty('--agent-color', String(w.color));
      else row.role.style.removeProperty('--agent-color');
      row.title.textContent = w.title || w.workspace || 'working';
      row.title.dataset.tip = String(w.title || '');
      row.tool.textContent = w.tool || 'thinking';
      row.ws.textContent = w.workspace || 'workspace';
      listEl.appendChild(row.el);
    });

    for (const [k, row] of Array.from(rows)) {
      if (keep.has(k)) continue;
      rows.delete(k);
      row.el.remove();
    }

    const active = workers.length > 0;
    tasksWrap.setAttribute('data-active', active ? 'true' : 'false');
    if (tasksStatus) tasksStatus.textContent = active ? 'Active Tasks' : 'Idle';
    if (tasksCount) tasksCount.textContent = String(workers.length);
  }

  function tickClocks(now) {
    for (const row of rows.values()) {
      row.time.textContent = mmss((now - row.anchor) / 1000);
    }
  }

  async function poll() {
    if (document.hidden) return;
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const providers = Array.isArray(json && json.providers) ? json.providers : [];
      const mode = (json && json.mode) || (providers.length === 0 ? 'pet-only' : 'agents');
      const isSolo = mode === 'pet-only';
      if (stageEl) stageEl.setAttribute('data-solo', isSolo ? 'true' : 'false');
      if (tasksWrap) tasksWrap.hidden = isSolo;
      renderProviders(providers);
      workers = isSolo || !Array.isArray(json && json.tasks) ? [] : json.tasks;
    } catch (_) {
      workers = [];
      renderProviders([]);
    }
    if (workers.length) lastActivity = performance.now();
    renderRows(performance.now());
  }

  /* Main animation loop */
  let typeTimer = 0;
  let mousePhase = Math.random() * 6.28;
  let nextClickAt = performance.now() + 2600 + Math.random() * 2200;
  let nextBlink = 2.4 + Math.random() * 2;

  function update(dt, now) {
    if (!skin) return;
    st.time += dt;

    petHead = Math.max(0, petHead - dt * 0.55);
    petBody = Math.max(0, petBody - dt * 0.55);
    hunt = Math.max(0, hunt - dt * 0.85);

    for (const [code, h] of Array.from(userHeld)) {
      if (now - h.at > 8000) userHeld.delete(code);
    }
    for (let i = aiHeld.length - 1; i >= 0; i--) {
      if (aiHeld[i].until <= now) aiHeld.splice(i, 1);
    }

    const activeCaps = [];
    const holdingIds = new Set();
    for (const h of userHeld.values()) {
      if (!holdingIds.has(h.cap.id)) {
        holdingIds.add(h.cap.id);
        activeCaps.push(h.cap);
      }
      st.keyGlow[h.cap.id] = 1;
    }
    for (const h of aiHeld) {
      if (!holdingIds.has(h.cap.id)) {
        holdingIds.add(h.cap.id);
        activeCaps.push(h.cap);
      }
      st.keyGlow[h.cap.id] = 1;
    }
    for (const id of Object.keys(st.keyGlow)) {
      if (holdingIds.has(id)) continue;
      const v = st.keyGlow[id] - dt * 3.8;
      if (v <= 0.01) delete st.keyGlow[id];
      else st.keyGlow[id] = v;
    }

    const userRecentlyTyped = userHeld.size > 0 || (now - lastUserInput < 900);
    const activeCount = workers.length;
    const tier = activeCount === 0 ? 0 : activeCount < 2 ? 1 : activeCount < 3 ? 2 : 3;

    if (activeCount > 0 && !userRecentlyTyped) {
      typeTimer -= dt;
      if (typeTimer <= 0) {
        typeTimer = aiTypeInterval(activeCount) * (0.75 + Math.random() * 0.5);
        pressAi(chordSize(activeCount), now, activeCount);
      }
      if (activeCount >= 3) hunt = Math.min(1, hunt + dt * (1.8 + Math.min(2, (activeCount - 2) * 0.6)));

      mousePhase += dt * (0.9 + Math.min(3.2, activeCount * 0.55));
      st.mouseOffsetX = Math.sin(mousePhase * 0.92) * 4.4;
      st.mouseOffsetY = Math.cos(mousePhase * 0.61) * 1.9;
      if (now >= nextClickAt) {
        nextClickAt = now + Math.max(900, 3000 - activeCount * 380) + Math.random() * 1800;
        if (now - lastKey > 90) {
          R.triggerMouseClick(st, skin, Math.random() < 0.22);
          lastMouse = now;
        }
      }
    } else if (!tier && now - globalPointer.last > 400) {
      st.mouseOffsetX = lerpTo(st.mouseOffsetX, 0, Math.min(1, dt * 3));
      st.mouseOffsetY = lerpTo(st.mouseOffsetY, 0, Math.min(1, dt * 3));
    }

    st.tailTypingTarget = 0;
    let foot = 0;
    const douni = skin.renderStyle === 'douni' || skin.typingStyle === 'douni';
    if (!douni && activeCaps.length >= 3) { st.hindFoot = keyQuad(activeCaps[2]); foot = 1; }
    if (!douni && activeCaps.length >= 4) { st.tailTipGoal = keyQuad(activeCaps[3]); st.tailTypingTarget = 1; }

    const recentKey = activeCaps.length > 0 || now - lastKey < 220;
    const recentMouse = now - lastMouse < 340;
    if (!recentKey && !recentMouse) {
      st.leftPawActive = false;
      st.rightPawActive = false;
    } else if (recentMouse && !recentKey) {
      st.rightPawActive = false;
    }

    const idleSec = (now - lastActivity) / 1000;
    let sleep = 0;
    if (!tier && !activeCaps.length && petHead < 0.35 && idleSec > NAP_AFTER) {
      sleep = Math.min(1, (idleSec - NAP_AFTER) / 3);
    }

    const petting = petHead > 0.3 || petBody > 0.45;

    let pose = 'idle';
    if (!tier && !recentKey && petting) pose = 'petHead';
    else if (sleep > 0.72) pose = 'sleep';
    else if (hunt > 0.5) pose = 'hunt';
    else if (tier || recentKey) pose = 'typing';

    st.tailPhase += dt * (hunt > 0.25 ? 5.2 : 2.2);

    if (sleep < 0.4 && petHead < 0.35) {
      if (st.time >= nextBlink) {
        const since = st.time - nextBlink;
        if (since < 0.08) st.blinkProgress = since / 0.08;
        else if (since < 0.17) st.blinkProgress = 1 - (since - 0.08) / 0.09;
        else {
          st.blinkProgress = 0;
          nextBlink = st.time + 2.6 + Math.random() * 2.6;
        }
      }
    } else {
      st.blinkProgress = lerpTo(st.blinkProgress, 0, Math.min(1, dt * 10));
    }

    const anchor = headAnchor(now);
    let yaw = Math.sin(st.time * 0.75) * 0.14;
    let pitch = 0;
    if (sleep < 0.25 && anchor && now - pointer.last < 3500) {
      const nx = Math.max(210, (window.innerWidth || 1200) * 0.4);
      const ny = Math.max(170, (window.innerHeight || 800) * 0.42);
      yaw = clamp((pointer.x - anchor.cx) / nx, -1, 1);
      pitch = clamp((pointer.y - anchor.cy) / ny, -1, 1) * 0.85;
    } else if (sleep < 0.25 && now - globalPointer.last < 4000) {
      yaw = globalPointer.nx;
      pitch = globalPointer.ny * 0.85;
    }

    let squash = 1;
    let earFold = 0;
    let headY = 0;
    if (tier || recentKey) {
      pitch = Math.max(pitch, 0.22);
      squash = 0.975;
    }
    if (petHead > 0.08) {
      earFold = Math.max(earFold, petHead * 0.78);
      squash = Math.min(squash, 1 - petHead * 0.05);
      headY = Math.max(headY, petHead * 3);
    }
    if (petBody > 0.08) {
      earFold = Math.max(earFold, petBody * 0.45);
      squash = Math.min(squash, 1 - petBody * 0.04);
    }
    if (hunt > 0.12 && petHead < 0.25) {
      squash = Math.min(squash, 1 - hunt * 0.1);
      headY = Math.max(headY, hunt * 7);
      earFold = Math.max(earFold, hunt * 0.45);
    }
    if (sleep > 0) {
      pitch = 0.35 * sleep;
      headY = 6 * sleep;
      earFold = 0.32 * sleep;
    }
    if (!tier && !recentKey && petting) {
      yaw *= 0.35;
      pitch = Math.max(pitch * 0.4, petHead * 0.22);
    }

    const k = Math.min(1, dt * 9);
    st.headYaw = lerpTo(st.headYaw, pose === 'sleep' ? 0 : yaw, k);
    st.headPitch = lerpTo(st.headPitch, pitch, k);
    st.headTilt = lerpTo(st.headTilt, yaw * 0.06, k);
    st.bodyTilt = lerpTo(st.bodyTilt, yaw * 0.04, k);
    st.eyeGazeX = lerpTo(st.eyeGazeX, yaw, k);
    st.eyeGazeY = lerpTo(st.eyeGazeY, pitch, k);
    st.huntIntensity = lerpTo(st.huntIntensity, hunt > 0.12 && petHead < 0.25 ? hunt : 0, k);
    st.petHead = lerpTo(st.petHead, petHead, k);
    st.petBody = lerpTo(st.petBody, petBody, k);
    st.sleepiness = lerpTo(st.sleepiness, sleep, k);
    st.earFold = lerpTo(st.earFold, earFold, k);
    st.earTwitch = lerpTo(st.earTwitch, 0, k);
    st.bodySquash = lerpTo(st.bodySquash, squash, k);
    st.headOffsetY = lerpTo(st.headOffsetY, headY, k);
    st.hindFootActive = lerpTo(st.hindFootActive, foot, k);
    st.marqueeEnabled = !!cfg.rgb;

    if (Sound && typeof Sound.setPurr === 'function') {
      const canPurr = !soundCoord || typeof soundCoord.isAudioLeader !== 'function' || soundCoord.isAudioLeader();
      const purrLevel = canPurr
        ? ((!tier && !recentKey && petting)
          ? Math.max(petHead, petBody * 0.85)
          : (sleep > 0.65 ? sleep * 0.55 : 0))
        : 0;
      Sound.setPurr(purrLevel, {
        sound: cfg.sound,
        soundVolume: cfg.soundVolume,
        purrVolume: cfg.purrVolume,
        purrSound: cfg.purrSound !== false
      });
    }

    R.stepPhysicsExtras(st, skin, pose, dt);

    if (!st.leftPawActive) {
      st.leftPaw.x = lerpTo(st.leftPaw.x, R.LEFT_PAW_REST.x, k);
      st.leftPaw.y = lerpTo(st.leftPaw.y, R.LEFT_PAW_REST.y, k);
    }
    if (!st.rightPawActive) {
      st.rightPaw.x = lerpTo(st.rightPaw.x, R.RIGHT_PAW_REST.x, k);
      st.rightPaw.y = lerpTo(st.rightPaw.y, R.RIGHT_PAW_REST.y, k);
    }

    R.drawScene(ctx, skin, st, { kbTheme: cfg.kb, eyeTheme: eyeTheme(), whiteOutline: true, catStyle: cfg.catStyle });
  }

  let lastFrame = performance.now();
  let lastClockTick = 0;
  let drawAccum = 0;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!document.hidden) {
      const busy = workers.length > 0 || petHead > 0.05 || hunt > 0.05 || userHeld.size > 0 || aiHeld.length > 0;
      drawAccum += dt;
      if (busy || drawAccum >= 1 / 32) {
        drawAccum = 0;
        update(dt, now);
      }
      if (now - lastClockTick > 250) {
        lastClockTick = now;
        tickClocks(now);
      }
    }
    window.requestAnimationFrame(frame);
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(sizeCanvas, 160);
  });
  window.addEventListener('scroll', () => { rectAt = 0; }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    lastFrame = performance.now();
    sizeCanvas();
    poll();
  });

  /* OBS Overlay Copy URL */
  let moreResetTimer = 0;
  async function copyOverlayUrl(url) {
    closeAllDropdowns();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
      }
    } catch (_) {}
    if (moreBtn) {
      moreBtn.dataset.tip = 'Copied ✓';
      moreBtn.dataset.tipSub = url;
      if (moreResetTimer) window.clearTimeout(moreResetTimer);
      moreResetTimer = window.setTimeout(() => {
        moreBtn.dataset.tip = 'OBS Overlay';
        moreBtn.dataset.tipSub = 'Copy transparent or green-screen URL';
      }, 2000);
    }
  }

  if (obsBtn) {
    obsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyOverlayUrl(window.location.origin + '/?overlay=1');
    });
  }
  if (obsGreenBtn) {
    obsGreenBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyOverlayUrl(window.location.origin + '/?overlay=1&bg=green');
    });
  }

  function tauriInvoke(cmd, args) {
    const core = window.__TAURI__ && window.__TAURI__.core;
    if (core && typeof core.invoke === 'function') {
      return core.invoke(cmd, args || {}).catch((err) => {
        console.error('[kurocat-tauri] invoke failed:', cmd, err);
      });
    }
    return Promise.resolve();
  }

  function initTauriOverlay() {
    if (!isTauriOverlay) return;
    const tauriHud = document.getElementById('tauriHud');
    const tauriDragBtn = document.getElementById('tauriDragBtn');
    const tauriSizeBtn = document.getElementById('tauriSizeBtn');
    const tauriDashBtn = document.getElementById('tauriDashBtn');
    const tauriStudioBtn = document.getElementById('tauriStudioBtn');
    const tauriLockBtn = document.getElementById('tauriLockBtn');
    if (tauriHud) tauriHud.hidden = false;

    if (tauriDragBtn) {
      tauriDragBtn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const winMod = window.__TAURI__ && window.__TAURI__.window;
        if (winMod && typeof winMod.getCurrentWindow === 'function') {
          try { winMod.getCurrentWindow().startDragging(); } catch (_) {}
        }
      });
    }

    document.addEventListener('contextmenu', (e) => e.preventDefault());

    let dragStart = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) {
        dragStart = { x: e.clientX, y: e.clientY, started: false };
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragStart || dragStart.started || (e.buttons & 1) !== 1) return;
      if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 5) {
        dragStart.started = true;
        const winMod = window.__TAURI__ && window.__TAURI__.window;
        if (winMod && typeof winMod.getCurrentWindow === 'function') {
          try { winMod.getCurrentWindow().startDragging(); } catch (_) {}
        }
      }
    }, { passive: true });
    const clearDrag = () => { dragStart = null; };
    window.addEventListener('pointerup', clearDrag);
    window.addEventListener('pointercancel', clearDrag);

    const sizes = [
      { label: 'S', w: 240, h: 214 },
      { label: 'M', w: 340, h: 300 },
      { label: 'L', w: 460, h: 408 }
    ];
    let sizeIdx = 1;
    if (tauriSizeBtn) {
      tauriSizeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sizeIdx = (sizeIdx + 1) % sizes.length;
        const next = sizes[sizeIdx];
        const span = tauriSizeBtn.querySelector('span');
        if (span) span.textContent = next.label;
        tauriInvoke('set_overlay_size', { width: next.w, height: next.h });
      });
    }
    if (tauriDashBtn) {
      tauriDashBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        tauriInvoke('open_dashboard');
      });
    }
    if (tauriStudioBtn) {
      tauriStudioBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        tauriInvoke('open_studio');
      });
    }
    if (tauriLockBtn) {
      tauriLockBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        tauriInvoke('set_click_through', { enabled: true });
      });
    }
  }
  initTauriOverlay();

  sizeCanvas();
  poll();
  window.setInterval(poll, POLL_MS);
  window.requestAnimationFrame(frame);
})();
