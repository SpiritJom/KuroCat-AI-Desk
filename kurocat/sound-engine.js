/* KuroCat Real Mechanical Keyboard & Mouse Sample Engine + Cross-Tab Coordinator */
'use strict';

(function (global) {
  const LEADER_KEY = 'kurocat.audio.leader';
  const CHANNEL_NAME = 'kurocat-audio-sync';
  const MOUSE_PACK_ID = 'mouse-click';
  const MOUSE_PACK_URL = '/kurocat/sound-mouse-click.json';
  const MAX_ACTIVE_VOICES = 18;

  const SOUND_PROFILES = [
    { id: 'off', label: 'Sound: Off', short: 'Off', swatch: '#9ca3af', file: null, warmthLP: 0, gain: 0 },
    { id: 'topre', label: 'Topre Soft PBT', short: 'Topre', swatch: '#f59e0b', file: '/kurocat/sound-topre.json', warmthLP: 9500, gain: 1.0 },
    { id: 'oreo', label: 'Creamy Oreo', short: 'Oreo', swatch: '#f472b6', file: '/kurocat/sound-oreo.json', warmthLP: 10500, gain: 0.95 },
    { id: 'purple', label: 'Crystal Purple', short: 'Purple', swatch: '#a78bfa', file: '/kurocat/sound-purple.json', warmthLP: 11000, gain: 0.95 },
    { id: 'black', label: 'MX Black PBT', short: 'Black', swatch: '#38bdf8', file: '/kurocat/sound-black.json', warmthLP: 10500, gain: 1.0 },
    { id: 'brown', label: 'MX Brown PBT', short: 'Brown', swatch: '#4ade80', file: '/kurocat/sound-brown.json', warmthLP: 11000, gain: 0.95 }
  ];

  const PROFILE_MAP = {};
  for (const p of SOUND_PROFILES) PROFILE_MAP[p.id] = p;

  const LEGACY_SOUND_MAP = {
    thocky: 'topre',
    silent: 'topre',
    creamy: 'oreo',
    tactile: 'purple',
    clicky: 'brown'
  };

  function normalizeSoundId(id) {
    if (id === 'off') return 'off';
    if (typeof id === 'string') {
      if (PROFILE_MAP[id]) return id;
      if (LEGACY_SOUND_MAP[id]) return LEGACY_SOUND_MAP[id];
    }
    return 'topre';
  }

  let audioCtx = null;
  let masterGain = null;
  let compressorNode = null;
  let keepAliveActive = false;
  let keepAliveSource = null;
  let keepAliveGain = null;
  let silentZeroBuffer = null;
  let activeVoices = 0;

  const packCache = new Map(); // id -> { buffer, defs, fallbackKey }
  const packPromises = new Map(); // id -> Promise
  const unlockListeners = new Set();

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function emitUnlockChange() {
    for (const fn of unlockListeners) {
      try { fn(isUnlocked()); } catch (_) {}
    }
  }

  function ensureAudio(volume) {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx({ latencyHint: 'interactive' });
      masterGain = audioCtx.createGain();
      masterGain.gain.value = clamp(volume === undefined ? 0.75 : volume, 0, 1);

      if (typeof audioCtx.createDynamicsCompressor === 'function') {
        compressorNode = audioCtx.createDynamicsCompressor();
        compressorNode.threshold.value = -4;
        compressorNode.knee.value = 12;
        compressorNode.ratio.value = 3;
        compressorNode.attack.value = 0.003;
        compressorNode.release.value = 0.08;
        masterGain.connect(compressorNode);
        compressorNode.connect(audioCtx.destination);
      } else {
        masterGain.connect(audioCtx.destination);
      }

      if (typeof audioCtx.addEventListener === 'function') {
        audioCtx.addEventListener('statechange', () => {
          syncKeepAliveGraph();
          emitUnlockChange();
        });
      }
    } else if (masterGain && volume !== undefined) {
      masterGain.gain.value = clamp(volume, 0, 1);
    }
    return audioCtx;
  }

  // True all-zeros silent AudioBuffer keep-alive (zero DC offset, zero hum, zero click)
  function syncKeepAliveGraph() {
    if (!audioCtx) return;
    const shouldRun = keepAliveActive && audioCtx.state === 'running';
    if (shouldRun && !keepAliveSource) {
      try {
        const sr = audioCtx.sampleRate || 44100;
        if (!silentZeroBuffer) {
          silentZeroBuffer = audioCtx.createBuffer(1, sr, sr);
          // Float32Array from createBuffer is zero-initialized, ensure explicit zeros
          const ch = silentZeroBuffer.getChannelData(0);
          if (typeof ch.fill === 'function') ch.fill(0);
        }
        keepAliveGain = audioCtx.createGain();
        keepAliveGain.gain.value = 0;
        const src = audioCtx.createBufferSource();
        src.buffer = silentZeroBuffer;
        src.loop = true;
        src.connect(keepAliveGain);
        keepAliveGain.connect(audioCtx.destination);
        src.start();
        keepAliveSource = src;
      } catch (_) {}
    } else if (!shouldRun && keepAliveSource) {
      try { keepAliveSource.stop(); } catch (_) {}
      try { keepAliveSource.disconnect(); } catch (_) {}
      try { if (keepAliveGain) keepAliveGain.disconnect(); } catch (_) {}
      keepAliveSource = null;
      keepAliveGain = null;
    }
  }

  function isUnlocked() {
    return !!(audioCtx && audioCtx.state === 'running');
  }

  function needsUnlock(soundMode) {
    const id = normalizeSoundId(soundMode);
    if (id === 'off') return false;
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return false;
    return !isUnlocked();
  }

  function unlock() {
    const ctx = ensureAudio();
    if (!ctx) return Promise.resolve(false);
    if (ctx.state === 'running') {
      syncKeepAliveGraph();
      emitUnlockChange();
      return Promise.resolve(true);
    }
    if (typeof ctx.resume === 'function') {
      return ctx.resume().then(() => {
        syncKeepAliveGraph();
        emitUnlockChange();
        return ctx.state === 'running';
      }).catch(() => false);
    }
    return Promise.resolve(false);
  }

  function setKeepAlive(enabled) {
    keepAliveActive = !!enabled;
    syncKeepAliveGraph();
  }

  function setMasterVolume(vol) {
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(clamp(Number(vol) || 0, 0, 1), audioCtx.currentTime);
    }
  }

  function base64ToArrayBuffer(b64) {
    if (typeof global.atob !== 'function') return new ArrayBuffer(0);
    const bin = global.atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function decodeAudioDataCompat(ctx, ab) {
    if (!ctx || typeof ctx.decodeAudioData !== 'function') {
      return Promise.reject(new Error('decodeAudioData unavailable'));
    }
    return new Promise((resolve, reject) => {
      try {
        const res = ctx.decodeAudioData(ab, resolve, reject);
        if (res && typeof res.then === 'function') {
          res.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function detectClickWindow(buffer) {
    if (!buffer) return [0, 0.16];
    const dur = typeof buffer.duration === 'number' && buffer.duration > 0 ? buffer.duration : 0.22;
    const sr = buffer.sampleRate || 44100;
    const ch = typeof buffer.getChannelData === 'function' ? buffer.getChannelData(0) : null;
    if (!ch || !ch.length) return [0, Math.min(0.22, dur)];

    let peak = 0;
    for (let i = 0; i < ch.length; i++) {
      const a = ch[i] < 0 ? -ch[i] : ch[i];
      if (a > peak) peak = a;
    }
    if (peak < 1e-4) return [0, Math.min(0.18, dur)];

    const startThresh = peak * 0.06;
    let startIdx = 0;
    for (let i = 0; i < ch.length; i++) {
      const a = ch[i] < 0 ? -ch[i] : ch[i];
      if (a >= startThresh) {
        startIdx = i;
        break;
      }
    }
    startIdx = Math.max(0, startIdx - Math.round(sr * 0.002));

    const maxScanEnd = Math.min(ch.length - 1, startIdx + Math.round(sr * 0.35));
    const endThresh = peak * 0.015;
    let endIdx = Math.min(ch.length - 1, startIdx + Math.round(sr * 0.05));
    for (let i = maxScanEnd; i >= startIdx; i--) {
      const a = ch[i] < 0 ? -ch[i] : ch[i];
      if (a >= endThresh) {
        endIdx = i;
        break;
      }
    }
    endIdx = Math.min(ch.length - 1, endIdx + Math.round(sr * 0.014));

    const startSec = startIdx / sr;
    const durSec = clamp((endIdx - startIdx) / sr, 0.035, 0.32);
    return [startSec, durSec];
  }

  function loadMousePack() {
    if (packCache.has(MOUSE_PACK_ID)) return Promise.resolve(packCache.get(MOUSE_PACK_ID));
    if (packPromises.has(MOUSE_PACK_ID)) return packPromises.get(MOUSE_PACK_ID);

    const ctx = ensureAudio();
    if (!ctx || typeof global.fetch !== 'function') return Promise.resolve(null);

    const p = global.fetch(MOUSE_PACK_URL, { cache: 'force-cache' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status))))
      .then((json) => {
        if (!json || !json.left) throw new Error('Invalid mouse sound pack');
        const leftPromise = decodeAudioDataCompat(ctx, base64ToArrayBuffer(json.left));
        const rightPromise = json.right
          ? decodeAudioDataCompat(ctx, base64ToArrayBuffer(json.right)).catch(() => null)
          : Promise.resolve(null);
        return Promise.all([leftPromise, rightPromise]).then(([leftBuf, rightBufOpt]) => {
          const rightBuf = rightBufOpt || leftBuf;
          const entry = {
            id: MOUSE_PACK_ID,
            leftBuf,
            leftSlice: detectClickWindow(leftBuf),
            rightBuf,
            rightSlice: detectClickWindow(rightBuf)
          };
          packCache.set(MOUSE_PACK_ID, entry);
          return entry;
        });
      })
      .catch(() => null)
      .finally(() => { packPromises.delete(MOUSE_PACK_ID); });

    packPromises.set(MOUSE_PACK_ID, p);
    return p;
  }

  function loadPack(packId, url) {
    if (!url) return Promise.resolve(null);
    if (packCache.has(packId)) return Promise.resolve(packCache.get(packId));
    if (packPromises.has(packId)) return packPromises.get(packId);

    const ctx = ensureAudio();
    if (!ctx || typeof global.fetch !== 'function') return Promise.resolve(null);

    const p = global.fetch(url, { cache: 'force-cache' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status))))
      .then((json) => {
        if (!json || !json.audio || !json.defs) throw new Error('Invalid sound pack');
        const ab = base64ToArrayBuffer(json.audio);
        return decodeAudioDataCompat(ctx, ab).then((buffer) => {
          const fallbackKey = json.defs.KeyA ? 'KeyA' : Object.keys(json.defs)[0];
          const entry = { id: packId, buffer, defs: json.defs, fallbackKey };
          packCache.set(packId, entry);
          return entry;
        });
      })
      .catch(() => null)
      .finally(() => { packPromises.delete(packId); });

    packPromises.set(packId, p);
    return p;
  }

  function preload(soundId, mouseSound) {
    const id = normalizeSoundId(soundId);
    const tasks = [];
    const prof = PROFILE_MAP[id];
    if (prof && prof.file) tasks.push(loadPack(prof.id, prof.file));
    if (mouseSound !== false && id !== 'off') tasks.push(loadMousePack());
    if (tasks.length === 0) return Promise.resolve([]);
    return Promise.all(tasks);
  }

  function playSlice(buffer, slice, gainLevel, warmthHz, pitchJitter) {
    if (!audioCtx || !masterGain || !buffer || !Array.isArray(slice) || slice.length < 2) return false;
    if (activeVoices >= MAX_ACTIVE_VOICES) return false;

    const rate = clamp(pitchJitter || 1.0, 0.80, 1.25);
    const maxBufDur = typeof buffer.duration === 'number' && buffer.duration > 0 ? buffer.duration : 60;
    const offset = clamp(Number(slice[0]) || 0, 0, Math.max(0, maxBufDur - 0.01));
    const rawDur = clamp(Number(slice[1]) || 0.04, 0.012, 0.45);
    const playDur = rawDur / rate;

    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    if (src.playbackRate && typeof src.playbackRate.setValueAtTime === 'function') {
      src.playbackRate.setValueAtTime(rate, audioCtx.currentTime);
    } else if (src.playbackRate) {
      src.playbackRate.value = rate;
    }

    const gainNode = audioCtx.createGain();
    const now = audioCtx.currentTime + 0.001;
    const fadeIn = Math.min(0.002, playDur * 0.15);
    const fadeOut = Math.min(0.010, playDur * 0.40);
    const sustainEnd = Math.max(now + fadeIn, now + playDur - fadeOut);
    const endAt = now + playDur + 0.002;
    const level = clamp(gainLevel, 0.001, 1.4);

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(level, now + fadeIn);
    gainNode.gain.setValueAtTime(level, sustainEnd);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);

    if (warmthHz && warmthHz > 0 && typeof audioCtx.createBiquadFilter === 'function') {
      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(clamp(warmthHz, 800, 18000), now);
      if (lp.Q && typeof lp.Q.setValueAtTime === 'function') lp.Q.setValueAtTime(0.7, now);
      src.connect(lp);
      lp.connect(gainNode);
    } else {
      src.connect(gainNode);
    }
    gainNode.connect(masterGain);

    activeVoices++;
    src.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      try { src.disconnect(); } catch (_) {}
      try { gainNode.disconnect(); } catch (_) {}
    };

    try {
      src.start(now, offset, rawDur + 0.004);
      // Fallback decrement in case a mock AudioContext never fires onended
      global.setTimeout(() => { activeVoices = Math.max(0, activeVoices - 1); }, Math.ceil(playDur * 1000) + 40);
      return true;
    } catch (_) {
      activeVoices = Math.max(0, activeVoices - 1);
      return false;
    }
  }

  function resolveKeyTimings(pack, code) {
    if (!pack || !pack.defs) return null;
    if (code && pack.defs[code]) return pack.defs[code];
    if (code === 'NumpadEnter' && pack.defs.Enter) return pack.defs.Enter;
    return pack.defs[pack.fallbackKey] || pack.defs.KeyA || null;
  }

  function playKeyDown(code, opts) {
    const o = opts || {};
    const id = normalizeSoundId(o.sound);
    if (id === 'off') return false;
    const prof = PROFILE_MAP[id];
    const vol = o.soundVolume !== undefined ? clamp(Number(o.soundVolume), 0, 1) : 0.75;
    const keyVol = o.keyVolume !== undefined ? clamp(Number(o.keyVolume), 0, 1) : 1;
    if (!prof || !prof.file || vol <= 0.005 || keyVol <= 0.005) return false;

    const ctx = ensureAudio(vol);
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      if (o.allowResume && typeof ctx.resume === 'function') {
        ctx.resume().then(() => { syncKeepAliveGraph(); emitUnlockChange(); }).catch(() => {});
      } else {
        return false;
      }
    }

    const pack = packCache.get(prof.id);
    if (!pack) {
      loadPack(prof.id, prof.file);
      return false;
    }

    const timings = resolveKeyTimings(pack, code);
    if (!timings || !timings[0]) return false;
    const jitter = 0.985 + Math.random() * 0.03;
    return playSlice(pack.buffer, timings[0], prof.gain * keyVol, prof.warmthLP, jitter);
  }

  function playKeyUp(code, opts) {
    const o = opts || {};
    const id = normalizeSoundId(o.sound);
    if (id === 'off') return false;
    const prof = PROFILE_MAP[id];
    const vol = o.soundVolume !== undefined ? clamp(Number(o.soundVolume), 0, 1) : 0.75;
    const keyVol = o.keyVolume !== undefined ? clamp(Number(o.keyVolume), 0, 1) : 1;
    if (!prof || !prof.file || vol <= 0.005 || keyVol <= 0.005) return false;

    const ctx = ensureAudio(vol);
    if (!ctx || ctx.state !== 'running') return false;

    const pack = packCache.get(prof.id);
    if (!pack) return false;

    const timings = resolveKeyTimings(pack, code);
    if (!timings || !timings[1]) return false;
    const jitter = 0.985 + Math.random() * 0.03;
    return playSlice(pack.buffer, timings[1], prof.gain * 0.68 * keyVol, prof.warmthLP, jitter);
  }

  function playKeyTap(code, opts) {
    const ok = playKeyDown(code, opts);
    if (ok) {
      global.setTimeout(() => { playKeyUp(code, opts); }, 38);
    }
    return ok;
  }

  function playMouseClick(isRight, opts) {
    const o = opts || {};
    const id = normalizeSoundId(o.sound);
    if (id === 'off' || o.mouseSound === false) return false;
    const vol = o.soundVolume !== undefined ? clamp(Number(o.soundVolume), 0, 1) : 0.75;
    const mouseVol = o.mouseVolume !== undefined ? clamp(Number(o.mouseVolume), 0, 1) : 1;
    if (vol <= 0.005 || mouseVol <= 0.005) return false;

    const ctx = ensureAudio(vol);
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      if (o.allowResume && typeof ctx.resume === 'function') {
        ctx.resume().then(() => { syncKeepAliveGraph(); emitUnlockChange(); }).catch(() => {});
      } else {
        return false;
      }
    }

    const pack = packCache.get(MOUSE_PACK_ID);
    if (!pack || !pack.leftBuf) {
      loadMousePack();
      return false;
    }

    const buf = isRight && pack.rightBuf ? pack.rightBuf : pack.leftBuf;
    const slice = isRight && pack.rightSlice ? pack.rightSlice : pack.leftSlice;
    if (!buf || !slice) return false;
    const pitch = 0.985 + Math.random() * 0.03;
    return playSlice(buf, slice, 0.85 * mouseVol, 13500, pitch);
  }

  function onUnlockChange(fn) {
    if (typeof fn === 'function') unlockListeners.add(fn);
    return () => unlockListeners.delete(fn);
  }

  // Soft Web Audio cat purr synthesizer (cozy 26Hz rumble + breathing envelope)
  let purrState = null;
  let purrStopTimer = 0;

  function teardownPurr() {
    if (purrStopTimer) {
      global.clearTimeout(purrStopTimer);
      purrStopTimer = 0;
    }
    if (!purrState) return;
    for (const node of purrState.stopNodes) {
      try { if (typeof node.stop === 'function') node.stop(); } catch (_) {}
      try { if (typeof node.disconnect === 'function') node.disconnect(); } catch (_) {}
    }
    try { purrState.outGain.disconnect(); } catch (_) {}
    purrState = null;
  }

  function startPurrGraph(ctx) {
    if (purrState) return purrState;
    try {
      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      outGain.connect(masterGain);

      // Modulated rumble stage (26 Hz purr flutter * 0.42 Hz breathing rhythm)
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.55;
      rumbleGain.connect(outGain);

      const rumbleLfo = ctx.createOscillator();
      rumbleLfo.type = 'sine';
      rumbleLfo.frequency.value = 26;
      const rumbleDepth = ctx.createGain();
      rumbleDepth.gain.value = 0.38;
      rumbleLfo.connect(rumbleDepth);
      rumbleDepth.connect(rumbleGain.gain);

      const breathLfo = ctx.createOscillator();
      breathLfo.type = 'sine';
      breathLfo.frequency.value = 0.42;
      const breathDepth = ctx.createGain();
      breathDepth.gain.value = 0.24;
      breathLfo.connect(breathDepth);
      breathDepth.connect(outGain.gain);

      // Filtered soft warm pink-ish noise burst
      const sr = ctx.sampleRate || 44100;
      const noiseBuf = ctx.createBuffer(1, sr * 2, sr);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.2;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = 180;
      noiseFilter.Q.value = 2.2;

      const noiseMix = ctx.createGain();
      noiseMix.gain.value = 0.72;
      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseMix);
      noiseMix.connect(rumbleGain);

      // Warm sub-oscillator (27 Hz fundamental + subtle 54 Hz overtone)
      const subOsc = ctx.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.value = 27;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.24;
      subOsc.connect(subGain);
      subGain.connect(rumbleGain);

      const overOsc = ctx.createOscillator();
      overOsc.type = 'sine';
      overOsc.frequency.value = 54;
      const overGain = ctx.createGain();
      overGain.gain.value = 0.11;
      overOsc.connect(overGain);
      overGain.connect(rumbleGain);

      const stopNodes = [noiseSrc, subOsc, overOsc, rumbleLfo, breathLfo];
      for (const n of stopNodes) n.start();

      purrState = { outGain, stopNodes, currentLevel: 0 };
      return purrState;
    } catch (_) {
      teardownPurr();
      return null;
    }
  }

  function setPurr(intensity, opts) {
    const o = opts || {};
    const id = normalizeSoundId(o.sound);
    const vol = o.soundVolume !== undefined ? clamp(Number(o.soundVolume), 0, 1) : 0.75;
    const purrVol = o.purrVolume !== undefined ? clamp(Number(o.purrVolume), 0, 1) : 0.55;
    const rawLevel = clamp(Number(intensity) || 0, 0, 1);
    const ctx = o.allowResume ? ensureAudio(vol) : audioCtx;
    const off =
      !ctx ||
      ctx.state !== 'running' ||
      id === 'off' ||
      o.purrSound === false ||
      vol <= 0.005 ||
      purrVol <= 0.005 ||
      rawLevel <= 0.01;

    if (off) {
      if (o.allowResume && ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function' && id !== 'off' && o.purrSound !== false && vol > 0.005 && purrVol > 0.005 && rawLevel > 0.01) {
        ctx.resume().then(() => { syncKeepAliveGraph(); emitUnlockChange(); }).catch(() => {});
      }
      if (!purrState) return false;
      const t = ctx ? ctx.currentTime : 0;
      try {
        purrState.outGain.gain.cancelScheduledValues(t);
        purrState.outGain.gain.setTargetAtTime(0, t, 0.06);
      } catch (_) {}
      purrState.currentLevel = 0;
      if (!purrStopTimer) {
        purrStopTimer = global.setTimeout(teardownPurr, 260);
      }
      return false;
    }

    if (masterGain) masterGain.gain.value = vol;
    if (purrStopTimer) {
      global.clearTimeout(purrStopTimer);
      purrStopTimer = 0;
    }
    const g = startPurrGraph(ctx);
    if (!g) return false;
    const targetLevel = rawLevel * purrVol;
    if (Math.abs(g.currentLevel - targetLevel) > 0.02) {
      const t = ctx.currentTime;
      try {
        g.outGain.gain.cancelScheduledValues(t);
        g.outGain.gain.setTargetAtTime(targetLevel * 0.34, t, 0.12);
      } catch (_) {}
      g.currentLevel = targetLevel;
    }
    return true;
  }

  // Multi-tab coordinator so Desk & Studio never double-play global SSE key sounds
  function createCoordinator(role) {
    const tabId = role + '_' + Math.random().toString(36).slice(2, 9);
    const hasDoc = typeof global.document !== 'undefined';
    const localCodeAt = new Map();
    let remoteLocalAt = -1e6;
    let bc = null;
    let serverLeader = null;
    let serverHasBridge = false;

    if (typeof global.BroadcastChannel === 'function') {
      try {
        bc = new global.BroadcastChannel(CHANNEL_NAME);
        bc.onmessage = (ev) => {
          const msg = ev && ev.data;
          if (!msg || msg.id === tabId) return;
          if (msg.type === 'local-play') remoteLocalAt = Date.now();
        };
      } catch (_) {}
    }

    const isFocused = () => {
      if (!hasDoc) return false;
      const hidden = !!global.document.hidden;
      const hf = typeof global.document.hasFocus === 'function' ? global.document.hasFocus() : false;
      return !hidden && hf;
    };

    const readLeader = () => {
      try { return JSON.parse(global.localStorage.getItem(LEADER_KEY)) || null; } catch (_) { return null; }
    };

    const writeLeader = (obj) => {
      try { global.localStorage.setItem(LEADER_KEY, JSON.stringify(obj)); } catch (_) {}
    };

    const heartbeat = () => {
      const now = Date.now();
      const focused = isFocused();
      const cur = readLeader();
      const expired = !cur || (now - (cur.ts || 0) > 4000);
      const takeOver = expired
        || cur.id === tabId
        || (focused && !cur.focused)
        || (role === 'desk' && cur.role !== 'desk' && !cur.focused);
      if (takeOver) {
        writeLeader({ id: tabId, role, ts: now, focused });
      }
    };

    heartbeat();
    const timer = typeof global.setInterval === 'function' ? global.setInterval(heartbeat, 1500) : 0;

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('focus', heartbeat);
      global.addEventListener('blur', heartbeat);
      global.addEventListener('beforeunload', () => {
        if (timer && typeof global.clearInterval === 'function') global.clearInterval(timer);
        const cur = readLeader();
        if (cur && cur.id === tabId) {
          try { global.localStorage.removeItem(LEADER_KEY); } catch (_) {}
        }
        if (bc && typeof bc.close === 'function') {
          try { bc.close(); } catch (_) {}
        }
      });
    }

    return {
      setServerLeader(isLeader, hasBridge) {
        serverLeader = !!isLeader;
        serverHasBridge = !!hasBridge;
      },
      isAudioLeader() {
        if (serverLeader !== null) return serverLeader;
        const cur = readLeader();
        return !cur || cur.id === tabId || (Date.now() - (cur.ts || 0) > 4000);
      },
      shouldPlayLocal() {
        if (serverLeader === false && serverHasBridge) return false;
        return true;
      },
      notifyLocalPlayed(code) {
        const now = Date.now();
        if (code) localCodeAt.set(code, now);
        heartbeat();
        if (bc) {
          try { bc.postMessage({ id: tabId, type: 'local-play', ts: now }); } catch (_) {}
        }
      },
      shouldPlayGlobal(code) {
        if (serverLeader === false) return false;
        const now = Date.now();
        if (now - remoteLocalAt < 140) return false;
        if (code && now - (localCodeAt.get(code) || 0) < 85) return false;
        if (serverLeader === true) return true;
        heartbeat();
        const cur = readLeader();
        return !cur || cur.id === tabId || (now - (cur.ts || 0) > 4000);
      },
      heartbeat
    };
  }

  global.KuroSound = {
    SOUND_PROFILES,
    PROFILE_MAP,
    normalizeSoundId,
    preload,
    ensureAudio,
    unlock,
    isUnlocked,
    needsUnlock,
    setKeepAlive,
    setMasterVolume,
    onUnlockChange,
    playKeyDown,
    playKeyUp,
    playKeyTap,
    playMouseClick,
    setPurr,
    createCoordinator
  };
})(window);
