/* KuroCat Gear Studio — High-DPI Right-Side-Up Workbench & Custom Controls */
'use strict';

(function () {
  const Spec = window.KuroSpec;
  const R = window.KuroRenderer;
  const GT = window.KuroGearThemes;
  const Sound = window.KuroSound;

  const HIDDEN_SKINS = new Set(['dazed-cat', 'xiao-douni']);
  const SKIN_SWATCH = {
    black: '#232226',
    siamese: '#d8c3a5',
    orangeWhite: '#e69447',
    'mackerel-tabby': '#8c7d6b'
  };
  const SWATCH_PALETTE = [
    '#F59E0B', '#EF4444', '#38BDF8', '#22C55E', '#A855F7', '#FB923C',
    '#EC4899', '#14B8A6', '#EAB308', '#FFFFFF', '#27272A', '#6366F1'
  ];
  const RAINBOW_ROW = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981',
    '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899'
  ];

  // Crisp vector novelty keycap icon definitions (matches renderer.js drawArtisanGlyph)
  const ICON_PATHS = {
    paw: {
      label: 'Paw',
      paths: [
        'M12 13.5c-2.8 0-4.8 1.6-4.8 3.6 0 1.5 1.3 2.4 2.8 2.4.8 0 1.4-.3 2-.3s1.2.3 2 .3c1.5 0 2.8-.9 2.8-2.4 0-2-2-3.6-4.8-3.6Z',
        'M6.2 10.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z',
        'M9.8 7.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z',
        'M14.2 7.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z',
        'M17.8 10.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z'
      ]
    },
    heart: {
      label: 'Heart',
      paths: ['M12 20.4s-7.5-4.7-9.2-9.2C1.7 8.1 3.7 5 6.8 5c1.9 0 3.7 1 5.2 2.8C13.5 6 15.3 5 17.2 5c3.1 0 5.1 3.1 4 6.2-1.7 4.5-9.2 9.2-9.2 9.2Z']
    },
    star: {
      label: 'Star',
      paths: ['m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.3l-5.7 3.1 1.1-6.4L2.8 9.5l6.4-.9L12 2.8Z']
    },
    bolt: {
      label: 'Bolt',
      paths: ['M13.5 2.5 5.5 13h5.5l-1.5 8.5L18.5 11H13l.5-8.5Z']
    },
    crown: {
      label: 'Crown',
      paths: ['M3.5 18h17l1-9.5-5 4-4.5-6.5-4.5 6.5-5-4 1 9.5Z']
    },
    moon: {
      label: 'Moon',
      paths: ['M19.5 14.5A8 8 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z']
    },
    diamond: {
      label: 'Gem',
      paths: ['M6.5 4.5h11l3.5 4.5-9 11-9-11 3.5-4.5Z']
    },
    flower: {
      label: 'Blossom',
      paths: [
        'M12 4.2a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4Z',
        'M16.8 7.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4Z',
        'M15 13.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4Z',
        'M9 13.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4Z',
        'M7.2 7.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4Z'
      ]
    },
    cat: {
      label: 'Kitty',
      paths: ['M5 12.5 5.5 4.5l4.2 4h4.6l4.2-4 .5 8c0 4.5-3.2 7-7 7s-7-2.5-7-7Z']
    },
    code: {
      label: 'Code',
      strokeOnly: true,
      paths: ['m8.5 7.5-4.5 4.5 4.5 4.5', 'm15.5 7.5 4.5 4.5-4.5 4.5']
    },
    flame: {
      label: 'Flame',
      paths: ['M12 2.8c4.8 4.4 6.2 9.4 4.2 13.5-1.1 2.2-2.6 3.5-4.2 3.5s-3.1-1.3-4.2-3.5C5.8 12.2 7.2 7.2 12 2.8Z']
    },
    spark: {
      label: 'Sparkle',
      paths: ['M12 2.5q2 7.5 9.5 9.5-7.5 2-9.5 9.5-2-7.5-9.5-9.5 7.5-2 9.5-9.5Z']
    }
  };

  function createIconSvg(iconId) {
    const def = ICON_PATHS[iconId] || ICON_PATHS.paw;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of def.paths) {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      if (def.strokeOnly) {
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', 'currentColor');
        p.setAttribute('stroke-width', '2.4');
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('stroke-linejoin', 'round');
      } else {
        p.setAttribute('fill', 'currentColor');
      }
      svg.appendChild(p);
    }
    return svg;
  }

  const SDD_OPTIONS = {
    sound: Sound ? Sound.SOUND_PROFILES.map((p) => [p.id, p.label, p.swatch]) : [
      ['off', 'Sound: Off'],
      ['thocky', 'Deep Thock'],
      ['creamy', 'Creamy Marble'],
      ['tactile', 'Tactile Bump'],
      ['clicky', 'Clicky Bar'],
      ['silent', 'Silent Plush']
    ],
    caseStyle: [
      ['solid', 'Solid'],
      ['gradient', 'Gradient'],
      ['frosted', 'Frosted']
    ],
    keyRadius: [
      ['sharp', 'Sharp'],
      ['classic', 'Classic'],
      ['round', 'Round']
    ],
    legendMode: [
      ['classic', 'Classic'],
      ['minimal', 'Minimal'],
      ['neon', 'Neon Glow']
    ],
    rgbMode: [
      ['wave', 'Rainbow Wave'],
      ['solid', 'Static Glow'],
      ['breathe', 'Breathing'],
      ['reactive', 'Reactive Only'],
      ['off', 'Off']
    ],
    mouseShape: [
      ['classic', 'Classic Oval'],
      ['ergo', 'Ergo Gaming'],
      ['compact', 'Compact Pebble']
    ],
    mouseRgb: [
      ['none', 'None'],
      ['strip', 'Rear Strip'],
      ['logo', 'Paw Logo'],
      ['both', 'Strip + Logo']
    ],
    catHeadItem: [
      ['none', 'None'],
      ['crown', 'Royal Crown'],
      ['beret', 'Cozy Beret'],
      ['sprout', 'Leaf Sprout'],
      ['headphones', 'Headphones'],
      ['bow', 'Ribbon Bow'],
      ['halo', 'Halo Ring']
    ],
    catNeckItem: [
      ['none', 'None'],
      ['collar', 'Bell Collar'],
      ['bowtie', 'Bowtie'],
      ['scarf', 'Cozy Scarf'],
      ['bandana', 'Bandana']
    ],
    catEyewear: [
      ['none', 'None'],
      ['round', 'Round Glasses'],
      ['sunglasses', 'Sunglasses'],
      ['pixel', 'Pixel Shades']
    ],
    catBlush: [
      ['none', 'None'],
      ['soft', 'Soft Glow'],
      ['anime', 'Anime Lines']
    ],
    catBodyBuild: [
      ['standard', 'Standard (Full)'],
      ['sleek', 'Sleek (Slim)'],
      ['breed', 'Breed Default']
    ],
    catFacePattern: [
      ['none', 'None'],
      ['blaze', 'Tuxedo Blaze'],
      ['muzzle', 'Soft Muzzle'],
      ['pointMask', 'Siamese Point'],
      ['ragdollMask', 'Ragdoll Mask'],
      ['calicoHead', 'Calico Dual-Patch'],
      ['leftPatch', 'Left Forehead Patch'],
      ['rightPatch', 'Right Forehead Patch']
    ],
    catBodyPattern: [
      ['none', 'None'],
      ['whiteBelly', 'White Belly & Bib'],
      ['calicoSpots', 'Calico Spots'],
      ['saddle', 'Back Saddle'],
      ['cowSpots', 'Cow Spots']
    ],
    catTabbyFace: [
      ['none', 'None'],
      ['soft', 'Soft M-Mark'],
      ['bold', 'Bold M-Mark']
    ],
    catTabbyBody: [
      ['none', 'None'],
      ['sides', 'Side Stripes'],
      ['full', 'Full Tiger Stripes']
    ]
  };

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerpTo = (cur, target, k) => cur + (target - cur) * k;

  // DOM refs
  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');
  const viewZoomBtn = document.getElementById('viewZoom');
  const viewCatBtn = document.getElementById('viewCat');
  const btnRandom = document.getElementById('btnRandom');
  const btnSaveOverwrite = document.getElementById('btnSaveOverwrite');
  const btnSaveAsNew = document.getElementById('btnSaveAsNew');
  const previewHint = document.getElementById('previewHint');
  const catMiniBar = document.getElementById('catMiniBar');
  const brushPill = document.getElementById('brushPill');
  const flatKeymap = document.getElementById('flatKeymap');
  const presetShelf = document.getElementById('presetShelf');
  const savedShelf = document.getElementById('savedShelf');
  const btnExport = document.getElementById('btnExport');
  const btnImport = document.getElementById('btnImport');
  const importFile = document.getElementById('importFile');
  const saveBadge = document.getElementById('saveBadge');
  const btnReset = document.getElementById('btnReset');
  const btnResetGear = document.getElementById('btnResetGear');
  const btnPetCat = document.getElementById('btnPetCat');
  const btnResetCat = document.getElementById('btnResetCat');
  const btnCopyBreedCoat = document.getElementById('btnCopyBreedCoat');
  const btnResetShape = document.getElementById('btnResetShape');
  const catPresetGrid = document.getElementById('catPresetGrid');
  const btnImportCat = document.getElementById('btnImportCat');
  const btnExportCat = document.getElementById('btnExportCat');
  const importCatFile = document.getElementById('importCatFile');
  const btnSaveNewCat = document.getElementById('btnSaveNewCat');
  const savedCatsGrid = document.getElementById('savedCatsGrid');
  const uiThemeGrid = document.getElementById('uiThemeGrid');
  const soundIcon = document.getElementById('soundIcon');
  const soundVolumeInput = document.getElementById('soundVolume');
  const soundVolumeVal = document.getElementById('soundVolumeVal');
  const audioUnlockBtn = document.getElementById('audioUnlockBtn');
  const mouseSoundInput = document.getElementById('gMouseSound');

  // Modal
  const saveModal = document.getElementById('saveModal');
  const saveModalTitle = document.getElementById('saveModalTitle');
  const saveModeGear = document.getElementById('saveModeGear');
  const saveModeCat = document.getElementById('saveModeCat');
  const saveNameLabel = document.getElementById('saveNameLabel');
  const buildNameInput = document.getElementById('buildNameInput');
  const btnCancelSave = document.getElementById('btnCancelSave');
  const btnConfirmSave = document.getElementById('btnConfirmSave');

  // Color/check inspector inputs
  const ctrl = {
    deck: document.getElementById('gDeck'),
    base: document.getElementById('gBase'),
    autoBase: document.getElementById('gAutoBase'),
    deck2: document.getElementById('gDeck2'),
    underglow: document.getElementById('gUnderglow'),
    underglowRainbow: document.getElementById('gUnderglowRainbow'),
    underglowColor: document.getElementById('gUnderglowColor'),

    key: document.getElementById('gKey'),
    modKey: document.getElementById('gModKey'),
    accent: document.getElementById('gAccent'),
    spaceKey: document.getElementById('gSpaceKey'),
    arrowKey: document.getElementById('gArrowKey'),

    legendAuto: document.getElementById('gLegendAuto'),
    legendColor: document.getElementById('gLegendColor'),
    rgbColor: document.getElementById('gRgbColor'),
    glowAuto: document.getElementById('gGlowAuto'),
    glowColor: document.getElementById('gGlowColor'),

    mouseBody: document.getElementById('gMouseBody'),
    mouseButtons: document.getElementById('gMouseButtons'),
    mouseBorder: document.getElementById('gMouseBorder'),
    wheel: document.getElementById('gWheel'),
    mouseGrip: document.getElementById('gMouseGrip'),
    mouseGripColor: document.getElementById('gMouseGripColor'),
    mouseRgbRainbow: document.getElementById('gMouseRgbRainbow'),
    mouseRgbColor: document.getElementById('gMouseRgbColor')
  };

  // Cat customizer inputs
  const catCtrl = {
    eyeColor: document.getElementById('cEyeColor'),
    oddEyes: document.getElementById('cOddEyes'),
    rightEyeColor: document.getElementById('cRightEyeColor'),
    eyeSparkle: document.getElementById('cEyeSparkle'),
    headItemColor: document.getElementById('cHeadItemColor'),
    neckColor: document.getElementById('cNeckColor'),
    bellColor: document.getElementById('cBellColor'),
    eyewearColor: document.getElementById('cEyewearColor'),
    blushColor: document.getElementById('cBlushColor'),

    customCoat: document.getElementById('cCustomCoat'),
    furColor: document.getElementById('cFurColor'),
    autoShade: document.getElementById('cAutoShade'),
    bodyShadeColor: document.getElementById('cBodyShadeColor'),
    matchEarOuter: document.getElementById('cMatchEarOuter'),
    earOuterColor: document.getElementById('cEarOuterColor'),
    earInnerColor: document.getElementById('cEarInnerColor'),
    matchLegs: document.getElementById('cMatchLegs'),
    legsColor: document.getElementById('cLegsColor'),
    pawColor: document.getElementById('cPawColor'),
    matchTail: document.getElementById('cMatchTail'),
    tailColor: document.getElementById('cTailColor'),
    hasTailTip: document.getElementById('cHasTailTip'),
    tailTipColor: document.getElementById('cTailTipColor'),

    facePatternColor: document.getElementById('cFacePatternColor'),
    patch2Color: document.getElementById('cPatch2Color'),
    bodyPatternColor: document.getElementById('cBodyPatternColor'),
    tailRings: document.getElementById('cTailRings'),
    earTips: document.getElementById('cEarTips'),
    earTipColor: document.getElementById('cEarTipColor'),
    stripeColor: document.getElementById('cStripeColor'),
    stripeAlpha: document.getElementById('cStripeAlpha'),
    stripeAlphaVal: document.getElementById('vStripeAlpha'),

    noseColor: document.getElementById('cNoseColor'),
    autoFaceLines: document.getElementById('cAutoFaceLines'),
    mouthColor: document.getElementById('cMouthColor'),
    whiskerColor: document.getElementById('cWhiskerColor')
  };

  const CAT_RANGES = [
    ['bodyWidth', 'cBodyWidth', 'vBodyWidth'],
    ['headScale', 'cHeadScale', 'vHeadScale'],
    ['cheekFullness', 'cCheekFullness', 'vCheekFullness'],
    ['neckWidth', 'cNeckWidth', 'vNeckWidth'],
    ['earSize', 'cEarSize', 'vEarSize'],
    ['earBaseWidth', 'cEarBaseWidth', 'vEarBaseWidth'],
    ['earPointiness', 'cEarPointiness', 'vEarPointiness'],
    ['tailLength', 'cTailLength', 'vTailLength'],
    ['tailThickness', 'cTailThickness', 'vTailThickness']
  ];

  // Paint tools
  const toolPaintBtn = document.getElementById('toolPaint');
  const toolIconBtn = document.getElementById('toolIcon');
  const toolEraseBtn = document.getElementById('toolErase');
  const paintColorInput = document.getElementById('paintColor');
  const paintSwatchesEl = document.getElementById('paintSwatches');
  const artisanIconsEl = document.getElementById('artisanIcons');

  // State
  let cfg = Object.assign({ skin: null, eyes: '', kb: 'classicMilk', rgb: true, theme: 'light', uiTheme: null, sound: 'topre', soundVolume: 0.75, keyVolume: 0.85, mouseVolume: 0.85, purrVolume: 0.55, mouseSound: true, purrSound: true, catStyle: null }, GT.readCfg());
  if (Sound && typeof Sound.normalizeSoundId === 'function') cfg.sound = Sound.normalizeSoundId(cfg.sound);
  else if (!cfg.sound) cfg.sound = 'topre';
  if (typeof cfg.soundVolume !== 'number' || !isFinite(cfg.soundVolume)) cfg.soundVolume = 0.75;
  if (typeof cfg.keyVolume !== 'number' || !isFinite(cfg.keyVolume)) cfg.keyVolume = 0.85;
  if (typeof cfg.mouseVolume !== 'number' || !isFinite(cfg.mouseVolume)) cfg.mouseVolume = cfg.mouseSound === false ? 0 : 0.85;
  if (typeof cfg.purrVolume !== 'number' || !isFinite(cfg.purrVolume)) cfg.purrVolume = cfg.purrSound === false ? 0 : 0.55;
  if (cfg.mouseSound === undefined) cfg.mouseSound = cfg.mouseVolume > 0.005;
  if (cfg.purrSound === undefined) cfg.purrSound = cfg.purrVolume > 0.005;
  cfg.uiTheme = GT.resolveUiThemeId(cfg);
  let catStyle = GT.normalizeCatStyle(cfg.catStyle, cfg.eyes);
  cfg.catStyle = catStyle;
  let savedBuilds = GT.readSavedBuilds();
  let savedCats = typeof GT.readSavedCats === 'function' ? GT.readSavedCats() : [];
  let presetOverrides = typeof GT.readPresetOverrides === 'function' ? GT.readPresetOverrides() : {};
  const soundCoord = Sound ? Sound.createCoordinator('studio') : null;

  let activeStyleId = (GT.GEAR_PRESETS[cfg.kb] || savedBuilds.some((b) => b.id === cfg.kb))
    ? cfg.kb
    : (cfg.kb === 'custom' ? 'custom' : 'classicMilk');
  let activeCatId = (cfg.savedCatId && savedCats.some((c) => c.id === cfg.savedCatId))
    ? cfg.savedCatId
    : null;
  let saveModalMode = 'gear'; // 'gear' | 'cat'
  let isDirty = false;

  function initialGearFromCfg() {
    if (GT.GEAR_PRESETS[activeStyleId]) return GT.getEffectivePresetGear(activeStyleId, presetOverrides);
    const saved = savedBuilds.find((b) => b.id === activeStyleId);
    if (saved) return GT.normalizeGear(saved.gear);
    if (cfg.customGear) return GT.normalizeGear(cfg.customGear);
    return GT.getFactoryPresetGear('classicMilk');
  }

  let gear = initialGearFromCfg();
  let activeTab = 'kb';
  let viewMode = 'zoom'; // 'zoom' | 'cat'
  let paintTool = 'paint'; // 'paint' | 'icon' | 'erase'
  let brushColor = '#F59E0B';
  let selectedIcon = GT.ARTISAN_ICON_IDS[0];
  let isPainting = false;

  // Hit-testing layout caches for razor-sharp workbench
  let wbKeyRects = [];
  let wbMouseBounds = { cx: 0, cy: 0, r: 40 };
  let catRenderXform = { scale: 1, tx: 0, ty: 0 };
  let logicalW = 860;
  let logicalH = 340;

  const st = R.createDefaultState();
  const heldCodes = new Map();
  const keyBtns = new Map();

  // Dashboard-style Custom Dropdown Engine (.sdd)
  function closeAllDropdowns() {
    document.querySelectorAll('.sdd.open').forEach((el) => {
      el.classList.remove('open');
      const btn = el.querySelector('.sdd-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  document.querySelectorAll('.sdd-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = btn.closest('.sdd');
      const wasOpen = dd.classList.contains('open');
      closeAllDropdowns();
      if (!wasOpen) {
        dd.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.addEventListener('click', () => closeAllDropdowns());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllDropdowns();
  });

  function renderDropdown(name, options, currentVal, onSelect) {
    const dd = document.querySelector(`.sdd[data-sdd="${name}"]`);
    if (!dd) return;
    const menu = dd.querySelector('.sdd-menu');
    const valEl = dd.querySelector('.sdd-v');
    const dotEl = dd.querySelector('.sdd-dot');
    menu.textContent = '';

    let activeOpt = options[0];
    for (const opt of options) {
      const [val, label, swatch] = opt;
      if (val === currentVal) activeOpt = opt;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'sdd-opt' + (val === currentVal ? ' selected' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', val === currentVal ? 'true' : 'false');

      if (swatch) {
        const dot = document.createElement('span');
        dot.className = 'sdd-dot';
        dot.style.background = swatch;
        item.appendChild(dot);
      }

      const text = document.createElement('span');
      text.textContent = label;

      const chk = document.createElement('span');
      chk.className = 'sdd-check';
      chk.textContent = '✓';

      item.append(text, chk);
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllDropdowns();
        onSelect(val);
      });
      menu.appendChild(item);
    }

    if (activeOpt) {
      if (valEl) valEl.textContent = activeOpt[1];
      if (dotEl && activeOpt[2]) dotEl.style.background = activeOpt[2];
    }
  }

  // Skins for With Cat view
  const SKINS = new Map();
  let baseCatSkin = null;
  let catSkin = null;
  let activeRawSkin = null;

  function addSkin(entry) {
    if (!entry || !entry.id || !entry.skin || HIDDEN_SKINS.has(entry.id)) return;
    try {
      const resolved = Spec.resolveSkin(entry.skin);
      R.preloadDecorations(resolved.decorations);
      SKINS.set(entry.id, {
        label: entry.labelEn || entry.id,
        eyes: entry.eyeTheme || 'neonChartreuse',
        swatch: entry.swatch || SKIN_SWATCH[entry.id] || '#4a4540',
        rawSkin: entry.skin,
        resolved
      });
    } catch (_) {}
  }

  function refreshSkinDropdown() {
    const opts = [];
    for (const [id, rec] of SKINS) opts.push([id, rec.label, rec.swatch]);
    const activeSaved = activeCatId ? savedCats.find((c) => c.id === activeCatId) : null;
    const rec = SKINS.get(cfg.skin) || SKINS.values().next().value;
    if (activeSaved && activeSaved.rawSkin) {
      try {
        baseCatSkin = Spec.resolveSkin(activeSaved.rawSkin);
        R.preloadDecorations(baseCatSkin.decorations);
        activeRawSkin = activeSaved.rawSkin;
        catSkin = GT.applyCatStyleToSkin(baseCatSkin, catStyle, Spec);
      } catch (_) {
        if (rec) {
          baseCatSkin = rec.resolved;
          activeRawSkin = rec.rawSkin || null;
          catSkin = GT.applyCatStyleToSkin(baseCatSkin, catStyle, Spec);
        }
      }
    } else if (rec) {
      baseCatSkin = rec.resolved;
      activeRawSkin = rec.rawSkin || null;
      catSkin = GT.applyCatStyleToSkin(baseCatSkin, catStyle, Spec);
      if (!cfg.skin || !SKINS.has(cfg.skin)) cfg.skin = SKINS.keys().next().value;
    }
    const selectSkin = (val) => {
      cfg.skin = val;
      const r = SKINS.get(val);
      if (r) {
        baseCatSkin = r.resolved;
        activeRawSkin = r.rawSkin || null;
        catSkin = GT.applyCatStyleToSkin(baseCatSkin, catStyle, Spec);
      }
      refreshSkinDropdown();
      setDirty(true);
    };
    renderDropdown('catSkin', opts, cfg.skin, selectSkin);
    renderDropdown('catBreed', opts, cfg.skin, selectSkin);
  }

  if (typeof GT.getExtraNormalSkins === 'function') {
    GT.getExtraNormalSkins(Spec).forEach(addSkin);
  }
  refreshSkinDropdown();

  fetch('/kurocat/skins.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((list) => {
      (Array.isArray(list) ? list : []).forEach(addSkin);
      if (typeof GT.getExtraNormalSkins === 'function') GT.getExtraNormalSkins(Spec).forEach(addSkin);
      refreshSkinDropdown();
    })
    .catch(() => {});

  // UI Theme Palette Switcher
  function selectUiTheme(themeId) {
    cfg.uiTheme = GT.UI_THEMES[themeId] ? themeId : 'cream';
    applyPageTheme();
    setDirty(true);
  }

  function renderUiThemeGrid() {
    if (!uiThemeGrid) return;
    uiThemeGrid.textContent = '';
    for (const th of Object.values(GT.UI_THEMES)) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ui-theme-card' + (cfg.uiTheme === th.id ? ' active' : '');
      card.dataset.uiThemeId = th.id;
      card.dataset.tip = th.label;
      card.dataset.tipSub = (th.mode === 'dark' ? 'Dark' : 'Light') + ' theme + signature tooltip';

      const sw = document.createElement('div');
      sw.className = 'ui-theme-swatch';
      sw.style.background = `linear-gradient(135deg, ${th.preview[0]} 0%, ${th.preview[1]} 100%)`;
      const dot = document.createElement('span');
      dot.className = 'ui-theme-accent';
      dot.style.background = th.preview[2];
      sw.appendChild(dot);

      const meta = document.createElement('div');
      meta.className = 'ui-theme-meta';
      const nm = document.createElement('span');
      nm.className = 'ui-theme-name';
      nm.textContent = th.label;
      const badge = document.createElement('span');
      badge.className = 'ui-theme-mode';
      badge.textContent = th.mode;
      meta.append(nm, badge);

      card.append(sw, meta);
      card.addEventListener('click', () => selectUiTheme(th.id));
      uiThemeGrid.appendChild(card);
    }
  }

  function applyPageTheme() {
    cfg.uiTheme = GT.resolveUiThemeId(cfg);
    const th = GT.applyUiTheme(document, cfg.uiTheme);
    cfg.theme = th.mode;

    const uiOpts = Object.values(GT.UI_THEMES).map((t) => [t.id, t.label, t.swatch]);
    renderDropdown('uiTheme', uiOpts, cfg.uiTheme, (val) => selectUiTheme(val));
    if (uiThemeGrid) {
      uiThemeGrid.querySelectorAll('.ui-theme-card').forEach((el) => {
        el.classList.toggle('active', el.dataset.uiThemeId === cfg.uiTheme);
      });
    }
  }
  renderUiThemeGrid();
  applyPageTheme();

  // Shared KuroSound Acoustic Switch & Mouse Engine
  function syncAudioUi() {
    const vol = typeof cfg.soundVolume === 'number' && isFinite(cfg.soundVolume) ? cfg.soundVolume : 0.75;
    const muted = !cfg.sound || cfg.sound === 'off';
    const volLevel = (muted || vol <= 0.005) ? 'off' : (vol <= 0.50 ? 'low' : 'high');
    if (soundIcon) soundIcon.setAttribute('data-level', volLevel);
    if (soundVolumeInput) soundVolumeInput.value = String(cfg.soundVolume);
    if (soundVolumeVal) soundVolumeVal.textContent = Math.round(cfg.soundVolume * 100) + '%';
    if (mouseSoundInput) mouseSoundInput.checked = cfg.mouseSound !== false;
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
  if (Sound) Sound.onUnlockChange(() => syncAudioUi());
  if (audioUnlockBtn) {
    audioUnlockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      unlockAudioGesture();
    });
  }
  document.addEventListener('pointerdown', unlockAudioGesture, { passive: true });
  document.addEventListener('keydown', unlockAudioGesture, { passive: true });

  if (soundVolumeInput) {
    soundVolumeInput.addEventListener('input', () => {
      cfg.soundVolume = Number(soundVolumeInput.value);
      syncAudioUi();
      setDirty(true);
    });
    soundVolumeInput.addEventListener('change', () => {
      if (Sound && cfg.sound !== 'off' && cfg.keyVolume > 0.005) {
        Sound.playKeyDown('Space', { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true });
      }
    });
  }
  if (mouseSoundInput) {
    mouseSoundInput.addEventListener('change', () => {
      cfg.mouseSound = mouseSoundInput.checked;
      if (cfg.mouseSound && cfg.mouseVolume <= 0.005) cfg.mouseVolume = 0.85;
      else if (!cfg.mouseSound) cfg.mouseVolume = 0;
      refreshAllDropdowns();
      setDirty(true);
      if (Sound && cfg.mouseSound && cfg.sound !== 'off') {
        Sound.playMouseClick(false, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: true, allowResume: true });
      }
    });
  }
  syncAudioUi();

  function capCode(cap) {
    if (!cap) return 'KeyA';
    if (cap.isSpace) return 'Space';
    if (cap.legend === '↵') return 'Enter';
    if (cap.legend === '⌫') return 'Backspace';
    if (cap.legend === '⇥') return 'Tab';
    if (cap.legend === 'ESC') return 'Escape';
    return 'Key' + String(cap.legend || 'A').slice(0, 1);
  }

  function playLocalKeyDown(code) {
    if (!Sound) return;
    if (soundCoord && typeof soundCoord.shouldPlayLocal === 'function' && !soundCoord.shouldPlayLocal()) return;
    if (Sound.playKeyDown(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume, allowResume: true }) && soundCoord) {
      soundCoord.notifyLocalPlayed(code);
    }
    syncAudioUi();
  }

  function playLocalKeyUp(code) {
    if (soundCoord && typeof soundCoord.shouldPlayLocal === 'function' && !soundCoord.shouldPlayLocal()) return;
    if (Sound) Sound.playKeyUp(code, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
  }

  function playLocalMouse(isRight) {
    if (!Sound) return;
    if (soundCoord && typeof soundCoord.shouldPlayLocal === 'function' && !soundCoord.shouldPlayLocal()) return;
    if (Sound.playMouseClick(isRight, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: cfg.mouseSound, allowResume: true }) && soundCoord) {
      soundCoord.notifyLocalPlayed('__mouse__');
    }
    syncAudioUi();
  }

  function refreshAllDropdowns() {
    renderDropdown('sound', SDD_OPTIONS.sound, Sound ? Sound.normalizeSoundId(cfg.sound) : (cfg.sound || 'topre'), (val) => {
      cfg.sound = val;
      syncAudioUi();
      refreshAllDropdowns();
      setDirty(true);
      if (val !== 'off' && Sound) {
        Promise.all([
          Sound.unlock(),
          Sound.preload(cfg.sound, cfg.mouseSound !== false && cfg.mouseVolume > 0.005)
        ]).then(() => {
          playLocalKeyDown('Space');
        });
      }
    });
    const soundMenuEl = document.getElementById('menuSound');
    if (soundMenuEl && Sound) {
      const extra = document.createElement('div');
      extra.className = 'sdd-sound-extra';
      extra.addEventListener('click', (e) => e.stopPropagation());
      extra.addEventListener('pointerdown', (e) => e.stopPropagation());

      let studioPurrTimer = 0;
      const makeChannelRow = (labelText, val, onInput, onChange) => {
        const row = document.createElement('div');
        row.className = 'sdd-vol-row';
        const lbl = document.createElement('span');
        lbl.className = 'sdd-vol-lbl';
        lbl.textContent = labelText;
        const inp = document.createElement('input');
        inp.type = 'range';
        inp.min = '0';
        inp.max = '1';
        inp.step = '0.05';
        inp.value = String(Math.max(0, Math.min(1, Number(val) || 0)));
        const pct = document.createElement('span');
        pct.className = 'sdd-vol-pct';
        pct.textContent = Math.round(inp.value * 100) + '%';
        inp.addEventListener('input', () => {
          const v = Number(inp.value);
          pct.textContent = Math.round(v * 100) + '%';
          onInput(v);
        });
        if (onChange) inp.addEventListener('change', () => onChange(Number(inp.value)));
        row.append(lbl, inp, pct);
        return row;
      };

      const keyRow = makeChannelRow(
        'Keys',
        cfg.keyVolume,
        (v) => { cfg.keyVolume = v; setDirty(true); },
        () => { if (cfg.sound !== 'off' && cfg.keyVolume > 0.005) playLocalKeyDown('Space'); }
      );
      const mouseRow = makeChannelRow(
        'Mouse',
        cfg.mouseVolume,
        (v) => {
          cfg.mouseVolume = v;
          cfg.mouseSound = v > 0.005;
          if (mouseSoundInput) mouseSoundInput.checked = cfg.mouseSound;
          setDirty(true);
        },
        () => { if (cfg.sound !== 'off' && cfg.mouseVolume > 0.005) playLocalMouse(false); }
      );
      const purrRow = makeChannelRow(
        'Purr',
        cfg.purrVolume,
        (v) => {
          cfg.purrVolume = v;
          cfg.purrSound = v > 0.005;
          setDirty(true);
          if (!cfg.purrSound && typeof Sound.setPurr === 'function') {
            Sound.setPurr(0, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: 0, purrSound: false });
          }
        },
        (v) => {
          if (cfg.sound !== 'off' && v > 0.005 && typeof Sound.setPurr === 'function') {
            Sound.unlock().then(() => {
              Sound.setPurr(0.75, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: v, purrSound: true, allowResume: true });
              if (studioPurrTimer) window.clearTimeout(studioPurrTimer);
              studioPurrTimer = window.setTimeout(() => {
                Sound.setPurr(0, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: v, purrSound: cfg.purrSound !== false });
              }, 800);
            });
          }
        }
      );

      extra.append(keyRow, mouseRow, purrRow);
      soundMenuEl.appendChild(extra);
    }
    renderDropdown('caseStyle', SDD_OPTIONS.caseStyle, gear.caseStyle, (val) => { gear.caseStyle = val; applyGearPreview(null, true); });
    renderDropdown('keyRadius', SDD_OPTIONS.keyRadius, gear.keyRadius, (val) => { gear.keyRadius = val; applyGearPreview(null, true); });
    renderDropdown('legendMode', SDD_OPTIONS.legendMode, gear.legendMode, (val) => { gear.legendMode = val; applyGearPreview(null, true); });
    renderDropdown('rgbMode', SDD_OPTIONS.rgbMode, gear.rgbMode, (val) => { gear.rgbMode = val; applyGearPreview(null, true); });
    renderDropdown('mouseShape', SDD_OPTIONS.mouseShape, gear.mouseShape, (val) => { gear.mouseShape = val; applyGearPreview(null, true); });
    renderDropdown('mouseRgb', SDD_OPTIONS.mouseRgb, gear.mouseRgb, (val) => { gear.mouseRgb = val; applyGearPreview(null, true); });
    renderDropdown('catEyePreset', GT.EYE_PRESETS, catStyle.eyePreset, (val) => { catStyle.eyePreset = val; commitCatStyle(); });
    renderDropdown('catHeadItem', SDD_OPTIONS.catHeadItem, catStyle.headItem, (val) => { catStyle.headItem = val; commitCatStyle(); });
    renderDropdown('catNeckItem', SDD_OPTIONS.catNeckItem, catStyle.neckItem, (val) => { catStyle.neckItem = val; commitCatStyle(); });
    renderDropdown('catEyewear', SDD_OPTIONS.catEyewear, catStyle.eyewear, (val) => { catStyle.eyewear = val; commitCatStyle(); });
    renderDropdown('catBlush', SDD_OPTIONS.catBlush, catStyle.blush, (val) => { catStyle.blush = val; commitCatStyle(); });
    renderDropdown('catBodyBuild', SDD_OPTIONS.catBodyBuild, catStyle.bodyBuild, (val) => { catStyle.bodyBuild = val; commitCatStyle(); });
    renderDropdown('catFacePattern', SDD_OPTIONS.catFacePattern, catStyle.facePattern, (val) => { catStyle.facePattern = val; catStyle.customCoat = true; commitCatStyle(); });
    renderDropdown('catBodyPattern', SDD_OPTIONS.catBodyPattern, catStyle.bodyPattern, (val) => { catStyle.bodyPattern = val; catStyle.customCoat = true; commitCatStyle(); });
    renderDropdown('catTabbyFace', SDD_OPTIONS.catTabbyFace, catStyle.tabbyFace, (val) => { catStyle.tabbyFace = val; catStyle.customCoat = true; commitCatStyle(); });
    renderDropdown('catTabbyBody', SDD_OPTIONS.catTabbyBody, catStyle.tabbyBody, (val) => { catStyle.tabbyBody = val; catStyle.customCoat = true; commitCatStyle(); });
  }

  function commitCatStyle() {
    catStyle = GT.normalizeCatStyle(catStyle);
    cfg.catStyle = catStyle;
    if (catStyle.eyePreset && catStyle.eyePreset !== 'custom') cfg.eyes = catStyle.eyePreset;
    else if (!catStyle.eyePreset) cfg.eyes = '';
    if (baseCatSkin) catSkin = GT.applyCatStyleToSkin(baseCatSkin, catStyle, Spec);
    syncCatInspectorValues();
    setDirty(true);
  }

  function syncCatInspectorValues() {
    const cc = !!catStyle.customCoat;
    if (catCtrl.eyeColor) {
      catCtrl.eyeColor.value = catStyle.eyeColor;
      catCtrl.eyeColor.disabled = catStyle.eyePreset !== 'custom';
    }
    if (catCtrl.oddEyes) catCtrl.oddEyes.checked = !!catStyle.oddEyes;
    if (catCtrl.rightEyeColor) {
      catCtrl.rightEyeColor.value = catStyle.rightEyeColor;
      catCtrl.rightEyeColor.disabled = !catStyle.oddEyes;
    }
    if (catCtrl.eyeSparkle) catCtrl.eyeSparkle.checked = !!catStyle.eyeSparkle;
    if (catCtrl.headItemColor) {
      catCtrl.headItemColor.value = catStyle.headItemColor;
      catCtrl.headItemColor.disabled = catStyle.headItem === 'none' || catStyle.headItem === 'sprout';
    }
    if (catCtrl.neckColor) {
      catCtrl.neckColor.value = catStyle.neckColor;
      catCtrl.neckColor.disabled = catStyle.neckItem === 'none';
    }
    if (catCtrl.bellColor) {
      catCtrl.bellColor.value = catStyle.bellColor;
      catCtrl.bellColor.disabled = catStyle.neckItem !== 'collar' && catStyle.neckItem !== 'bowtie';
    }
    if (catCtrl.eyewearColor) {
      catCtrl.eyewearColor.value = catStyle.eyewearColor;
      catCtrl.eyewearColor.disabled = catStyle.eyewear === 'none';
    }
    if (catCtrl.blushColor) {
      catCtrl.blushColor.value = catStyle.blushColor;
      catCtrl.blushColor.disabled = catStyle.blush === 'none';
    }

    if (catCtrl.customCoat) catCtrl.customCoat.checked = cc;
    if (catCtrl.furColor) { catCtrl.furColor.value = catStyle.furColor; catCtrl.furColor.disabled = !cc; }
    if (catCtrl.autoShade) catCtrl.autoShade.checked = !!catStyle.autoShade;
    if (catCtrl.bodyShadeColor) { catCtrl.bodyShadeColor.value = catStyle.bodyShadeColor; catCtrl.bodyShadeColor.disabled = !cc || !!catStyle.autoShade; }
    if (catCtrl.matchEarOuter) catCtrl.matchEarOuter.checked = !!catStyle.matchEarOuter;
    if (catCtrl.earOuterColor) { catCtrl.earOuterColor.value = catStyle.earOuterColor; catCtrl.earOuterColor.disabled = !cc || !!catStyle.matchEarOuter; }
    if (catCtrl.earInnerColor) { catCtrl.earInnerColor.value = catStyle.earInnerColor; catCtrl.earInnerColor.disabled = !cc; }
    if (catCtrl.matchLegs) catCtrl.matchLegs.checked = !!catStyle.matchLegs;
    if (catCtrl.legsColor) { catCtrl.legsColor.value = catStyle.legsColor; catCtrl.legsColor.disabled = !cc || !!catStyle.matchLegs; }
    if (catCtrl.pawColor) { catCtrl.pawColor.value = catStyle.pawColor; catCtrl.pawColor.disabled = !cc; }
    if (catCtrl.matchTail) catCtrl.matchTail.checked = !!catStyle.matchTail;
    if (catCtrl.tailColor) { catCtrl.tailColor.value = catStyle.tailColor; catCtrl.tailColor.disabled = !cc || !!catStyle.matchTail; }
    if (catCtrl.hasTailTip) catCtrl.hasTailTip.checked = !!catStyle.hasTailTip;
    if (catCtrl.tailTipColor) { catCtrl.tailTipColor.value = catStyle.tailTipColor; catCtrl.tailTipColor.disabled = !cc || !catStyle.hasTailTip; }

    if (catCtrl.facePatternColor) { catCtrl.facePatternColor.value = catStyle.facePatternColor; catCtrl.facePatternColor.disabled = !cc || catStyle.facePattern === 'none'; }
    if (catCtrl.patch2Color) { catCtrl.patch2Color.value = catStyle.patch2Color; catCtrl.patch2Color.disabled = !cc || (catStyle.facePattern !== 'calicoHead' && catStyle.bodyPattern !== 'calicoSpots'); }
    if (catCtrl.bodyPatternColor) { catCtrl.bodyPatternColor.value = catStyle.bodyPatternColor; catCtrl.bodyPatternColor.disabled = !cc || catStyle.bodyPattern === 'none' || catStyle.bodyPattern === 'calicoSpots'; }
    if (catCtrl.tailRings) catCtrl.tailRings.checked = !!catStyle.tailRings;
    if (catCtrl.earTips) catCtrl.earTips.checked = !!catStyle.earTips;
    if (catCtrl.earTipColor) { catCtrl.earTipColor.value = catStyle.earTipColor; catCtrl.earTipColor.disabled = !cc || !catStyle.earTips; }
    const hasStripes = catStyle.tabbyFace !== 'none' || catStyle.tabbyBody !== 'none' || !!catStyle.tailRings;
    if (catCtrl.stripeColor) { catCtrl.stripeColor.value = catStyle.stripeColor; catCtrl.stripeColor.disabled = !cc || !hasStripes; }
    if (catCtrl.stripeAlpha) { catCtrl.stripeAlpha.value = String(catStyle.stripeAlpha); catCtrl.stripeAlpha.disabled = !cc || !hasStripes; }
    if (catCtrl.stripeAlphaVal) catCtrl.stripeAlphaVal.textContent = Math.round(catStyle.stripeAlpha * 100) + '%';

    if (catCtrl.noseColor) { catCtrl.noseColor.value = catStyle.noseColor; catCtrl.noseColor.disabled = !cc; }
    if (catCtrl.autoFaceLines) catCtrl.autoFaceLines.checked = !!catStyle.autoFaceLines;
    if (catCtrl.mouthColor) { catCtrl.mouthColor.value = catStyle.mouthColor; catCtrl.mouthColor.disabled = !cc || !!catStyle.autoFaceLines; }
    if (catCtrl.whiskerColor) { catCtrl.whiskerColor.value = catStyle.whiskerColor; catCtrl.whiskerColor.disabled = !cc || !!catStyle.autoFaceLines; }

    for (const [key, inputId, valId] of CAT_RANGES) {
      const inp = document.getElementById(inputId);
      const lbl = document.getElementById(valId);
      if (inp) inp.value = String(catStyle[key]);
      if (lbl) lbl.textContent = Number(catStyle[key]).toFixed(2) + '×';
    }
    refreshAllDropdowns();
  }

  function getStyleDisplayName(styleId) {
    if (GT.GEAR_PRESETS[styleId]) return GT.GEAR_PRESETS[styleId].label;
    const saved = savedBuilds.find((b) => b.id === styleId);
    if (saved) return saved.name;
    return 'Custom';
  }

  function getCatSwatch() {
    if (catStyle && catStyle.customCoat && catStyle.furColor) return catStyle.furColor;
    if (activeRawSkin && activeRawSkin.palette && activeRawSkin.palette.body) return activeRawSkin.palette.body;
    const rec = SKINS.get(cfg.skin) || SKINS.values().next().value;
    return (rec && rec.swatch) || '#232226';
  }

  function applySavedCat(catEntry, markDirty) {
    if (!catEntry) return;
    activeCatId = catEntry.id;
    cfg.savedCatId = catEntry.id;
    cfg.skin = SKINS.has(catEntry.baseSkin) ? catEntry.baseSkin : (SKINS.keys().next().value || 'black');
    activeRawSkin = catEntry.rawSkin && typeof catEntry.rawSkin === 'object' ? catEntry.rawSkin : null;
    catStyle = GT.normalizeCatStyle(catEntry.catStyle);
    cfg.catStyle = catStyle;
    if (catStyle.eyePreset && catStyle.eyePreset !== 'custom') cfg.eyes = catStyle.eyePreset;
    else if (!catStyle.eyePreset) cfg.eyes = '';
    refreshSkinDropdown();
    syncCatInspectorValues();
    renderSavedCats();
    setViewMode('cat');
    if (markDirty !== false) setDirty(true);
    else syncSaveUi();
  }

  function renderSavedCats() {
    if (!savedCatsGrid) return;
    savedCatsGrid.textContent = '';
    if (!savedCats.length) {
      const empty = document.createElement('div');
      empty.className = 'saved-cat-empty';
      empty.textContent = 'No saved cats yet — customize your cat and click "+ Save Cat".';
      savedCatsGrid.appendChild(empty);
      return;
    }
    savedCats.forEach((c) => {
      const chip = document.createElement('div');
      chip.className = 'saved-cat-chip' + (activeCatId === c.id ? ' active' : '');
      chip.role = 'button';
      chip.tabIndex = 0;

      const dot = document.createElement('span');
      dot.className = 'cat-preset-dot';
      dot.style.background = c.swatch || '#232226';

      const nm = document.createElement('span');
      nm.className = 'saved-cat-name';
      nm.textContent = c.name;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'saved-cat-del';
      del.textContent = '×';
      del.dataset.tip = 'Delete cat';
      del.dataset.tipSub = 'Remove from saved cats';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        savedCats = savedCats.filter((x) => x.id !== c.id);
        if (typeof GT.saveSavedCats === 'function') GT.saveSavedCats(savedCats);
        if (activeCatId === c.id) {
          activeCatId = null;
          cfg.savedCatId = null;
        }
        const stored = GT.readCfg();
        if (stored && stored.savedCatId === c.id) {
          stored.savedCatId = null;
          GT.writeCfg(stored);
        }
        renderSavedCats();
        syncSaveUi();
      });

      chip.append(dot, nm, del);
      chip.addEventListener('click', () => applySavedCat(c, true));
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          applySavedCat(c, true);
        }
      });
      savedCatsGrid.appendChild(chip);
    });
  }

  function syncSaveUi(flashMsg) {
    const styleName = getStyleDisplayName(activeStyleId);
    if (saveBadge) {
      if (flashMsg) {
        saveBadge.textContent = flashMsg;
        saveBadge.classList.remove('dirty');
      } else if (isDirty) {
        saveBadge.textContent = 'Unsaved · ' + styleName;
        saveBadge.classList.add('dirty');
      } else {
        saveBadge.textContent = 'Saved · ' + styleName;
        saveBadge.classList.remove('dirty');
      }
    }
    if (btnSaveOverwrite) {
      btnSaveOverwrite.classList.toggle('is-dirty', isDirty);
      btnSaveOverwrite.dataset.tip = 'Save "' + styleName + '"';
      btnSaveOverwrite.dataset.tipSub = 'Overwrite current style & apply to Desk (Ctrl+S)';
    }
    if (btnResetGear) {
      btnResetGear.dataset.tip = 'Reset Gear Default';
      btnResetGear.dataset.tipSub = 'Restore default of ' + styleName;
    }
    if (btnReset) {
      btnReset.dataset.tip = 'Reset All to Default';
      btnReset.dataset.tipSub = 'Restore factory defaults for gear, cat, theme & sound';
    }
  }

  function setDirty(dirty) {
    isDirty = !!dirty;
    syncSaveUi();
  }

  // Sync draft gear -> live Studio renderer ONLY (persisted only on Save)
  function applyGearPreview(nextStyleId, markDirty) {
    gear = GT.normalizeGear(gear);
    if (nextStyleId) activeStyleId = nextStyleId;
    cfg.kb = activeStyleId;
    cfg.customGear = gear;
    GT.registerAllThemes(R, gear, savedBuilds, presetOverrides);
    if (activeStyleId && typeof R.registerKeyboardTheme === 'function') {
      R.registerKeyboardTheme(activeStyleId, GT.buildRendererTheme(gear));
    }
    syncInspectorValues();
    updateFlatKeymapVisuals();
    updateShelfActiveState();
    if (markDirty !== false) setDirty(true);
    else syncSaveUi();
  }

  function syncInspectorValues() {
    if (ctrl.deck) ctrl.deck.value = gear.deck;
    if (ctrl.base) { ctrl.base.value = gear.base; ctrl.base.disabled = !!gear.autoBase; }
    if (ctrl.autoBase) ctrl.autoBase.checked = !!gear.autoBase;
    if (ctrl.deck2) { ctrl.deck2.value = gear.deck2; ctrl.deck2.disabled = gear.caseStyle !== 'gradient'; }
    if (ctrl.underglow) ctrl.underglow.checked = !!gear.underglow;
    if (ctrl.underglowRainbow) ctrl.underglowRainbow.checked = gear.underglowColor === 'rainbow';
    if (ctrl.underglowColor) {
      ctrl.underglowColor.value = gear.underglowColor === 'rainbow' ? '#7dd3fc' : gear.underglowColor;
      ctrl.underglowColor.disabled = !gear.underglow || gear.underglowColor === 'rainbow';
    }

    if (ctrl.key) ctrl.key.value = gear.key;
    if (ctrl.modKey) ctrl.modKey.value = gear.modKey;
    if (ctrl.accent) ctrl.accent.value = gear.accent;
    if (ctrl.spaceKey) ctrl.spaceKey.value = gear.spaceKey;
    if (ctrl.arrowKey) ctrl.arrowKey.value = gear.arrowKey;

    if (ctrl.legendAuto) ctrl.legendAuto.checked = gear.legendColor === 'auto';
    if (ctrl.legendColor) {
      ctrl.legendColor.value = gear.legendColor === 'auto' ? '#242429' : gear.legendColor;
      ctrl.legendColor.disabled = gear.legendColor === 'auto';
    }
    if (ctrl.rgbColor) {
      ctrl.rgbColor.value = gear.rgbColor;
      ctrl.rgbColor.disabled = gear.rgbMode === 'wave' || gear.rgbMode === 'off';
    }
    if (ctrl.glowAuto) ctrl.glowAuto.checked = gear.pressGlowColor === 'auto';
    if (ctrl.glowColor) {
      ctrl.glowColor.value = gear.pressGlowColor === 'auto' ? '#7dd3fc' : gear.pressGlowColor;
      ctrl.glowColor.disabled = gear.pressGlowColor === 'auto';
    }

    if (ctrl.mouseBody) ctrl.mouseBody.value = gear.mouseBody;
    if (ctrl.mouseButtons) ctrl.mouseButtons.value = gear.mouseButtons;
    if (ctrl.mouseBorder) ctrl.mouseBorder.value = gear.mouseBorder;
    if (ctrl.wheel) ctrl.wheel.value = gear.wheel;
    if (ctrl.mouseGrip) ctrl.mouseGrip.checked = !!gear.mouseGrip;
    if (ctrl.mouseGripColor) { ctrl.mouseGripColor.value = gear.mouseGripColor; ctrl.mouseGripColor.disabled = !gear.mouseGrip; }
    if (ctrl.mouseRgbRainbow) ctrl.mouseRgbRainbow.checked = gear.mouseRgbColor === 'rainbow';
    if (ctrl.mouseRgbColor) {
      ctrl.mouseRgbColor.value = gear.mouseRgbColor === 'rainbow' ? '#f472b6' : gear.mouseRgbColor;
      ctrl.mouseRgbColor.disabled = gear.mouseRgb === 'none' || gear.mouseRgbColor === 'rainbow';
    }

    syncCatInspectorValues();
  }

  // Color & checkbox bindings
  function bindColor(el, key) {
    if (!el) return;
    el.addEventListener('input', () => {
      gear[key] = el.value;
      if (key === 'deck' && gear.autoBase) gear.base = GT.darkenHex(gear.deck, 0.72);
      applyGearPreview(null, true);
    });
  }
  bindColor(ctrl.deck, 'deck');
  bindColor(ctrl.base, 'base');
  bindColor(ctrl.deck2, 'deck2');
  bindColor(ctrl.key, 'key');
  bindColor(ctrl.modKey, 'modKey');
  bindColor(ctrl.accent, 'accent');
  bindColor(ctrl.spaceKey, 'spaceKey');
  bindColor(ctrl.arrowKey, 'arrowKey');
  bindColor(ctrl.rgbColor, 'rgbColor');
  bindColor(ctrl.mouseBody, 'mouseBody');
  bindColor(ctrl.mouseButtons, 'mouseButtons');
  bindColor(ctrl.mouseBorder, 'mouseBorder');
  bindColor(ctrl.wheel, 'wheel');
  bindColor(ctrl.mouseGripColor, 'mouseGripColor');

  if (ctrl.autoBase) {
    ctrl.autoBase.addEventListener('change', () => {
      gear.autoBase = ctrl.autoBase.checked;
      if (gear.autoBase) gear.base = GT.darkenHex(gear.deck, 0.72);
      applyGearPreview(null, true);
    });
  }
  if (ctrl.underglow) ctrl.underglow.addEventListener('change', () => { gear.underglow = ctrl.underglow.checked; applyGearPreview(null, true); });
  if (ctrl.underglowRainbow) {
    ctrl.underglowRainbow.addEventListener('change', () => {
      gear.underglowColor = ctrl.underglowRainbow.checked ? 'rainbow' : ctrl.underglowColor.value;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.underglowColor) {
    ctrl.underglowColor.addEventListener('input', () => {
      gear.underglowColor = ctrl.underglowColor.value;
      if (ctrl.underglowRainbow) ctrl.underglowRainbow.checked = false;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.legendAuto) {
    ctrl.legendAuto.addEventListener('change', () => {
      gear.legendColor = ctrl.legendAuto.checked ? 'auto' : ctrl.legendColor.value;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.legendColor) {
    ctrl.legendColor.addEventListener('input', () => {
      gear.legendColor = ctrl.legendColor.value;
      if (ctrl.legendAuto) ctrl.legendAuto.checked = false;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.glowAuto) {
    ctrl.glowAuto.addEventListener('change', () => {
      gear.pressGlowColor = ctrl.glowAuto.checked ? 'auto' : ctrl.glowColor.value;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.glowColor) {
    ctrl.glowColor.addEventListener('input', () => {
      gear.pressGlowColor = ctrl.glowColor.value;
      if (ctrl.glowAuto) ctrl.glowAuto.checked = false;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.mouseGrip) ctrl.mouseGrip.addEventListener('change', () => { gear.mouseGrip = ctrl.mouseGrip.checked; applyGearPreview(null, true); });
  if (ctrl.mouseRgbRainbow) {
    ctrl.mouseRgbRainbow.addEventListener('change', () => {
      gear.mouseRgbColor = ctrl.mouseRgbRainbow.checked ? 'rainbow' : ctrl.mouseRgbColor.value;
      applyGearPreview(null, true);
    });
  }
  if (ctrl.mouseRgbColor) {
    ctrl.mouseRgbColor.addEventListener('input', () => {
      gear.mouseRgbColor = ctrl.mouseRgbColor.value;
      if (ctrl.mouseRgbRainbow) ctrl.mouseRgbRainbow.checked = false;
      applyGearPreview(null, true);
    });
  }

  // Cat customizer bindings
  function copyBreedCoatIntoStyle(enableCustom) {
    if (baseCatSkin && typeof GT.extractCoatFromSkin === 'function') {
      Object.assign(catStyle, GT.extractCoatFromSkin(baseCatSkin));
    }
    if (enableCustom !== undefined) catStyle.customCoat = !!enableCustom;
  }

  function bindCatColor(el, key, autoEnableKey, disableMatchKey) {
    if (!el) return;
    el.addEventListener('input', () => {
      catStyle[key] = el.value;
      if (autoEnableKey) catStyle[autoEnableKey] = true;
      if (disableMatchKey) catStyle[disableMatchKey] = false;
      commitCatStyle();
    });
  }
  if (catCtrl.eyeColor) {
    catCtrl.eyeColor.addEventListener('input', () => {
      catStyle.eyePreset = 'custom';
      catStyle.eyeColor = catCtrl.eyeColor.value;
      commitCatStyle();
    });
  }
  if (catCtrl.oddEyes) catCtrl.oddEyes.addEventListener('change', () => { catStyle.oddEyes = catCtrl.oddEyes.checked; commitCatStyle(); });
  bindCatColor(catCtrl.rightEyeColor, 'rightEyeColor', 'oddEyes');
  if (catCtrl.eyeSparkle) catCtrl.eyeSparkle.addEventListener('change', () => { catStyle.eyeSparkle = catCtrl.eyeSparkle.checked; commitCatStyle(); });
  bindCatColor(catCtrl.headItemColor, 'headItemColor');
  bindCatColor(catCtrl.neckColor, 'neckColor');
  bindCatColor(catCtrl.bellColor, 'bellColor');
  bindCatColor(catCtrl.eyewearColor, 'eyewearColor');
  bindCatColor(catCtrl.blushColor, 'blushColor');

  if (catCtrl.customCoat) {
    catCtrl.customCoat.addEventListener('change', () => {
      if (catCtrl.customCoat.checked && baseCatSkin && catStyle.furColor === GT.DEFAULT_CAT_STYLE.furColor) {
        copyBreedCoatIntoStyle(true);
      } else {
        catStyle.customCoat = catCtrl.customCoat.checked;
      }
      commitCatStyle();
    });
  }
  if (btnCopyBreedCoat) {
    btnCopyBreedCoat.addEventListener('click', () => {
      copyBreedCoatIntoStyle(true);
      commitCatStyle();
    });
  }

  bindCatColor(catCtrl.furColor, 'furColor', 'customCoat');
  if (catCtrl.autoShade) catCtrl.autoShade.addEventListener('change', () => { catStyle.autoShade = catCtrl.autoShade.checked; commitCatStyle(); });
  bindCatColor(catCtrl.bodyShadeColor, 'bodyShadeColor', 'customCoat', 'autoShade');
  if (catCtrl.matchEarOuter) catCtrl.matchEarOuter.addEventListener('change', () => { catStyle.matchEarOuter = catCtrl.matchEarOuter.checked; commitCatStyle(); });
  bindCatColor(catCtrl.earOuterColor, 'earOuterColor', 'customCoat', 'matchEarOuter');
  bindCatColor(catCtrl.earInnerColor, 'earInnerColor', 'customCoat');
  if (catCtrl.matchLegs) catCtrl.matchLegs.addEventListener('change', () => { catStyle.matchLegs = catCtrl.matchLegs.checked; commitCatStyle(); });
  bindCatColor(catCtrl.legsColor, 'legsColor', 'customCoat', 'matchLegs');
  bindCatColor(catCtrl.pawColor, 'pawColor', 'customCoat');
  if (catCtrl.matchTail) catCtrl.matchTail.addEventListener('change', () => { catStyle.matchTail = catCtrl.matchTail.checked; commitCatStyle(); });
  bindCatColor(catCtrl.tailColor, 'tailColor', 'customCoat', 'matchTail');
  if (catCtrl.hasTailTip) catCtrl.hasTailTip.addEventListener('change', () => { catStyle.hasTailTip = catCtrl.hasTailTip.checked; catStyle.customCoat = true; commitCatStyle(); });
  bindCatColor(catCtrl.tailTipColor, 'tailTipColor', 'customCoat');

  bindCatColor(catCtrl.facePatternColor, 'facePatternColor', 'customCoat');
  bindCatColor(catCtrl.patch2Color, 'patch2Color', 'customCoat');
  bindCatColor(catCtrl.bodyPatternColor, 'bodyPatternColor', 'customCoat');
  if (catCtrl.tailRings) catCtrl.tailRings.addEventListener('change', () => { catStyle.tailRings = catCtrl.tailRings.checked; catStyle.customCoat = true; commitCatStyle(); });
  if (catCtrl.earTips) catCtrl.earTips.addEventListener('change', () => { catStyle.earTips = catCtrl.earTips.checked; catStyle.customCoat = true; commitCatStyle(); });
  bindCatColor(catCtrl.earTipColor, 'earTipColor', 'customCoat');
  bindCatColor(catCtrl.stripeColor, 'stripeColor', 'customCoat');
  if (catCtrl.stripeAlpha) {
    catCtrl.stripeAlpha.addEventListener('input', () => {
      catStyle.stripeAlpha = Number(catCtrl.stripeAlpha.value);
      catStyle.customCoat = true;
      commitCatStyle();
    });
  }

  bindCatColor(catCtrl.noseColor, 'noseColor', 'customCoat');
  if (catCtrl.autoFaceLines) catCtrl.autoFaceLines.addEventListener('change', () => { catStyle.autoFaceLines = catCtrl.autoFaceLines.checked; commitCatStyle(); });
  bindCatColor(catCtrl.mouthColor, 'mouthColor', 'customCoat', 'autoFaceLines');
  bindCatColor(catCtrl.whiskerColor, 'whiskerColor', 'customCoat', 'autoFaceLines');

  for (const [key, inputId, valId] of CAT_RANGES) {
    const inp = document.getElementById(inputId);
    const lbl = document.getElementById(valId);
    if (inp) {
      inp.addEventListener('input', () => {
        catStyle[key] = Number(inp.value);
        if (lbl) lbl.textContent = Number(inp.value).toFixed(2) + '×';
        commitCatStyle();
      });
    }
  }

  // Cat sub-tabs switching
  document.querySelectorAll('.cat-subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = btn.dataset.csub;
      closeAllDropdowns();
      document.querySelectorAll('.cat-subtab').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.cat-subpane').forEach((p) => { p.hidden = p.dataset.cpane !== sub; });
    });
  });

  if (btnResetShape) {
    btnResetShape.addEventListener('click', () => {
      Object.assign(catStyle, {
        bodyBuild: 'standard',
        bodyWidth: 1.0, headScale: 1.0, cheekFullness: 1.0, neckWidth: 1.0,
        earSize: 1.0, earBaseWidth: 1.0, earPointiness: 1.0, tailLength: 1.0, tailThickness: 1.0
      });
      commitCatStyle();
    });
  }

  if (catPresetGrid) {
    catPresetGrid.textContent = '';
    for (const [pid, p] of Object.entries(GT.CAT_PRESETS)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-preset-chip';
      const dot = document.createElement('span');
      dot.className = 'cat-preset-dot';
      dot.style.background = p.swatch;
      const lbl = document.createElement('span');
      lbl.textContent = p.label;
      btn.append(dot, lbl);
      btn.addEventListener('click', () => {
        catStyle = GT.normalizeCatStyle(Object.assign({}, GT.DEFAULT_CAT_STYLE, p.style));
        commitCatStyle();
        setViewMode('cat');
      });
      catPresetGrid.appendChild(btn);
    }
  }

  if (btnResetCat) {
    btnResetCat.addEventListener('click', () => {
      activeCatId = null;
      cfg.savedCatId = null;
      catStyle = GT.normalizeCatStyle(GT.DEFAULT_CAT_STYLE);
      renderSavedCats();
      commitCatStyle();
    });
  }
  if (btnPetCat) {
    let petPurrTimer = 0;
    btnPetCat.addEventListener('click', () => {
      st.petHead = 1;
      R.spawnBadge(st, '♥', 184, 96);
      if (Sound && typeof Sound.setPurr === 'function') {
        Sound.unlock().then(() => {
          Sound.setPurr(0.75, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: cfg.purrVolume, purrSound: cfg.purrSound !== false, allowResume: true });
          if (petPurrTimer) window.clearTimeout(petPurrTimer);
          petPurrTimer = window.setTimeout(() => {
            Sound.setPurr(0, { sound: cfg.sound, soundVolume: cfg.soundVolume, purrVolume: cfg.purrVolume, purrSound: cfg.purrSound !== false });
          }, 1300);
        });
      }
    });
  }

  // Inspector tabs
  document.querySelectorAll('.insp-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.stab;
      closeAllDropdowns();
      document.querySelectorAll('.insp-tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.insp-pane').forEach((p) => { p.hidden = p.dataset.pane !== activeTab; });
      if (activeTab === 'cat') setViewMode('cat');
      else if (activeTab === 'paint' || activeTab === 'mouse') setViewMode('zoom');
    });
  });

  // View toggle
  function setViewMode(mode) {
    viewMode = mode;
    if (viewZoomBtn) viewZoomBtn.classList.toggle('active', mode === 'zoom');
    if (viewCatBtn) viewCatBtn.classList.toggle('active', mode === 'cat');
    if (catMiniBar) catMiniBar.hidden = mode !== 'cat';
    if (previewHint) {
      previewHint.textContent = mode === 'zoom'
        ? 'Click keys to paint · Click mouse to test · Type on keyboard'
        : 'Type on keyboard or click keys to see KuroCat type live';
    }
  }
  if (viewZoomBtn) viewZoomBtn.addEventListener('click', () => setViewMode('zoom'));
  if (viewCatBtn) viewCatBtn.addEventListener('click', () => setViewMode('cat'));

  // Paint tools UI
  function syncBrushPill() {
    if (!brushPill) return;
    if (paintTool === 'erase') brushPill.textContent = 'Tool: Reset Key';
    else if (paintTool === 'icon') brushPill.textContent = 'Stamp: ' + (ICON_PATHS[selectedIcon] ? ICON_PATHS[selectedIcon].label : selectedIcon);
    else brushPill.textContent = 'Brush: ' + brushColor.toUpperCase();
  }

  function setPaintTool(tool) {
    paintTool = tool;
    if (toolPaintBtn) toolPaintBtn.classList.toggle('active', tool === 'paint');
    if (toolIconBtn) toolIconBtn.classList.toggle('active', tool === 'icon');
    if (toolEraseBtn) toolEraseBtn.classList.toggle('active', tool === 'erase');
    syncBrushPill();
  }
  if (toolPaintBtn) toolPaintBtn.addEventListener('click', () => setPaintTool('paint'));
  if (toolIconBtn) toolIconBtn.addEventListener('click', () => setPaintTool('icon'));
  if (toolEraseBtn) toolEraseBtn.addEventListener('click', () => setPaintTool('erase'));

  if (paintColorInput) {
    paintColorInput.addEventListener('input', () => {
      brushColor = paintColorInput.value;
      setPaintTool('paint');
      document.querySelectorAll('#paintSwatches .swatch').forEach((s) => s.classList.toggle('active', s.dataset.col.toLowerCase() === brushColor.toLowerCase()));
    });
  }

  if (paintSwatchesEl) {
    paintSwatchesEl.textContent = '';
    SWATCH_PALETTE.forEach((col) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch' + (col.toLowerCase() === brushColor.toLowerCase() ? ' active' : '');
      btn.style.background = col;
      btn.dataset.col = col;
      btn.dataset.tip = col.toUpperCase();
      btn.dataset.tipSub = 'Brush color swatch';
      btn.addEventListener('click', () => {
        brushColor = col;
        if (paintColorInput) paintColorInput.value = col;
        setPaintTool('paint');
        paintSwatchesEl.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s === btn));
      });
      paintSwatchesEl.appendChild(btn);
    });
  }

  if (artisanIconsEl) {
    artisanIconsEl.textContent = '';
    GT.ARTISAN_ICON_IDS.forEach((id) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-cell' + (id === selectedIcon ? ' active' : '');
      btn.dataset.tip = ICON_PATHS[id] ? ICON_PATHS[id].label : id;
      btn.dataset.tipSub = 'Click to stamp artisan icon';
      btn.appendChild(createIconSvg(id));
      btn.addEventListener('click', () => {
        selectedIcon = id;
        setPaintTool('icon');
        artisanIconsEl.querySelectorAll('.icon-cell').forEach((b) => b.classList.toggle('active', b === btn));
      });
      artisanIconsEl.appendChild(btn);
    });
  }

  function applyToolToKey(capId, forceErase) {
    if (!capId) return;
    if (forceErase || paintTool === 'erase') {
      delete gear.perKey[capId];
    } else if (paintTool === 'icon') {
      gear.perKey[capId] = Object.assign({}, gear.perKey[capId] || {}, { icon: selectedIcon });
      delete gear.perKey[capId].label;
    } else {
      gear.perKey[capId] = Object.assign({}, gear.perKey[capId] || {}, { bg: brushColor });
    }
    applyGearPreview(null, true);
  }

  // Quick Zone Fills
  const fillMap = {
    fillWasd: ['1_2', '2_1', '2_2', '2_3'],
    fillArrows: ['3_12', '4_6', '4_7', '4_8']
  };
  for (const [id, ids] of Object.entries(fillMap)) {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        ids.forEach((cid) => {
          gear.perKey[cid] = Object.assign({}, gear.perKey[cid] || {}, { bg: brushColor });
        });
        applyGearPreview(null, true);
      });
    }
  }
  const fillNumbersBtn = document.getElementById('fillNumbers');
  if (fillNumbersBtn) {
    fillNumbersBtn.addEventListener('click', () => {
      for (let c = 1; c <= 12; c++) {
        gear.perKey['0_' + c] = Object.assign({}, gear.perKey['0_' + c] || {}, { bg: brushColor });
      }
      applyGearPreview(null, true);
    });
  }
  const fillRainbowBtn = document.getElementById('fillRainbow');
  if (fillRainbowBtn) {
    fillRainbowBtn.addEventListener('click', () => {
      for (let c = 0; c < RAINBOW_ROW.length; c++) {
        gear.perKey['0_' + c] = Object.assign({}, gear.perKey['0_' + c] || {}, { bg: RAINBOW_ROW[c] });
      }
      applyGearPreview(null, true);
    });
  }
  const clearPaintedBtn = document.getElementById('clearPainted');
  if (clearPaintedBtn) {
    clearPaintedBtn.addEventListener('click', () => {
      gear.perKey = {};
      applyGearPreview(null, true);
    });
  }

  // Build interactive flat 65% keymap
  function widthClass(w) {
    if (w >= 6) return 'wide-625';
    if (w >= 2.2) return 'wide-225';
    if (w >= 1.95) return 'wide-2';
    if (w >= 1.7) return 'wide-175';
    if (w >= 1.45) return 'wide-15';
    if (w >= 1.2) return 'wide-125';
    return '';
  }

  function buildFlatKeymap() {
    if (!flatKeymap) return;
    flatKeymap.textContent = '';
    keyBtns.clear();
    R.KEYBOARD_ROWS.forEach((row, rIdx) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'flat-row';
      row.forEach((k, cIdx) => {
        const capId = rIdx + '_' + cIdx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flat-key ' + widthClass(k.w);
        btn.dataset.capId = capId;
        btn.dataset.tip = (k.l === 'space' ? 'Spacebar' : k.l);
        btn.dataset.tipSub = 'Click: apply tool · Right-click: reset';

        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const cap = R.KEYCAPS.find((x) => x.id === capId);
          if (cap) {
            R.triggerKeyTap(st, catSkin, cap);
            playLocalKeyDown(capCode(cap));
          }
          if (e.button === 2) applyToolToKey(capId, true);
          else { isPainting = true; applyToolToKey(capId, false); }
        });
        btn.addEventListener('pointerenter', () => {
          st.hoverKeyId = capId;
          if (isPainting) applyToolToKey(capId, false);
        });
        btn.addEventListener('pointerleave', () => {
          if (st.hoverKeyId === capId) st.hoverKeyId = null;
        });
        btn.addEventListener('contextmenu', (e) => e.preventDefault());

        keyBtns.set(capId, btn);
        rowEl.appendChild(btn);
      });
      flatKeymap.appendChild(rowEl);
    });
  }

  function resolveCapStyle(cap) {
    const isArrow = cap.legend === '↑' || cap.legend === '↓' || cap.legend === '←' || cap.legend === '→';
    const isMod = !cap.isSpace && !cap.isAccent && !isArrow && (cap.widthUnits > 1.02 / 15 || cap.legend === 'Fn' || cap.legend === '\\');
    const pk = gear.perKey && gear.perKey[cap.id];
    let bg = gear.key;
    if (pk && pk.bg) bg = pk.bg;
    else if (cap.isSpace) bg = gear.spaceKey;
    else if (isArrow) bg = gear.arrowKey;
    else if (cap.isAccent) bg = gear.accent;
    else if (isMod) bg = gear.modKey;

    const customIcon = pk && pk.icon ? pk.icon : '';
    const customLbl = pk && pk.label ? pk.label : '';
    const label = gear.legendMode === 'minimal' && !customLbl && !customIcon ? '' : (customLbl || (cap.isSpace ? '' : cap.legend));
    const fg = (pk && pk.fg) ? pk.fg
      : (gear.legendColor !== 'auto' ? gear.legendColor
      : (GT.isLightHex(bg) ? '#26221e' : '#eef2f6'));
    return { bg, fg, label, icon: customIcon, custom: !!pk };
  }

  function updateFlatKeymapVisuals() {
    for (const cap of R.KEYCAPS) {
      const btn = keyBtns.get(cap.id);
      if (!btn) continue;
      const v = resolveCapStyle(cap);
      btn.style.background = v.bg;
      btn.style.color = v.fg;
      btn.textContent = '';
      if (v.icon) btn.appendChild(createIconSvg(v.icon));
      else btn.textContent = v.label;
      btn.classList.toggle('painted', v.custom);
      btn.style.borderRadius = gear.keyRadius === 'sharp' ? '3px' : (gear.keyRadius === 'round' ? '11px' : '7px');
    }
  }

  window.addEventListener('pointerup', () => { isPainting = false; });

  // Presets & Saved Builds Shelf
  function makeShelfCard(id, name, sub, dots, isActive, onLoad, onDelete) {
    const card = document.createElement('div');
    card.className = 'shelf-card-item' + (isActive ? ' active' : '');
    card.role = 'button';
    card.tabIndex = 0;

    const dotRow = document.createElement('div');
    dotRow.className = 'shelf-dots';
    dots.forEach((col) => {
      const d = document.createElement('span');
      d.className = 'shelf-dot';
      d.style.background = col;
      dotRow.appendChild(d);
    });

    const nm = document.createElement('div');
    nm.className = 'shelf-name';
    nm.textContent = name;

    const sb = document.createElement('div');
    sb.className = 'shelf-sub';
    sb.textContent = sub;

    card.append(dotRow, nm, sb);
    if (onDelete) {
      card.style.position = 'relative';
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mini-btn danger';
      del.textContent = '×';
      del.dataset.tip = 'Delete build';
      del.dataset.tipSub = 'Remove from saved builds';
      del.style.cssText = 'position:absolute;top:6px;right:6px;padding:1px 6px;font-size:11px;line-height:1.2;';
      del.addEventListener('click', (e) => { e.stopPropagation(); onDelete(id); });
      card.appendChild(del);
    }

    card.addEventListener('click', onLoad);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onLoad(); } });
    return card;
  }

  function renderShelves() {
    if (presetShelf) {
      presetShelf.textContent = '';
      for (const [id, p] of Object.entries(GT.GEAR_PRESETS)) {
        const g = GT.getEffectivePresetGear(id, presetOverrides);
        const card = makeShelfCard(
          id,
          p.label,
          presetOverrides[id] ? 'Preset · Edited' : 'Preset',
          [g.deck, g.key, g.accent, g.mouseBody],
          activeStyleId === id,
          () => {
            gear = GT.getEffectivePresetGear(id, presetOverrides);
            applyGearPreview(id, true);
          }
        );
        card.dataset.themeId = id;
        presetShelf.appendChild(card);
      }
    }

    if (savedShelf) {
      savedShelf.textContent = '';
      savedShelf.hidden = savedBuilds.length === 0;
      savedBuilds.forEach((b) => {
        const g = b.gear;
        const card = makeShelfCard(
          b.id,
          b.name,
          'Saved Build',
          [g.deck, g.key, g.accent, g.mouseBody],
          activeStyleId === b.id,
          () => {
            gear = GT.normalizeGear(b.gear);
            applyGearPreview(b.id, true);
          },
          (delId) => {
            savedBuilds = savedBuilds.filter((x) => x.id !== delId);
            GT.saveSavedBuilds(savedBuilds);
            const stored = GT.readCfg();
            if (stored && stored.kb === delId) {
              stored.kb = 'classicMilk';
              GT.writeCfg(stored);
            }
            if (activeStyleId === delId) {
              activeStyleId = 'classicMilk';
              gear = GT.getEffectivePresetGear('classicMilk', presetOverrides);
              applyGearPreview('classicMilk', true);
            } else {
              GT.registerAllThemes(R, gear, savedBuilds, presetOverrides);
              if (activeStyleId && typeof R.registerKeyboardTheme === 'function') {
                R.registerKeyboardTheme(activeStyleId, GT.buildRendererTheme(gear));
              }
            }
            renderShelves();
          }
        );
        card.dataset.themeId = b.id;
        savedShelf.appendChild(card);
      });
    }
  }

  function updateShelfActiveState() {
    document.querySelectorAll('.shelf-card-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.themeId === cfg.kb);
    });
  }

  // Random harmonious theme generator
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const hex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
    return '#' + hex(f(0)) + hex(f(8)) + hex(f(4));
  }

  if (btnRandom) {
    btnRandom.addEventListener('click', () => {
      if (activeTab === 'cat') {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const headOpts = ['none', 'crown', 'beret', 'sprout', 'headphones', 'bow', 'halo'];
        const neckOpts = ['none', 'collar', 'bowtie', 'scarf', 'bandana'];
        const eyeOpts = ['none', 'round', 'sunglasses', 'pixel'];
        const blushOpts = ['none', 'soft', 'anime'];
        const eyeChoices = ['neonChartreuse', 'siameseBlue', 'warmAmber', 'iceCyan', 'custom'];
        const facePats = ['none', 'blaze', 'muzzle', 'pointMask', 'ragdollMask', 'calicoHead'];
        const bodyPats = ['none', 'whiteBelly', 'calicoSpots', 'saddle', 'cowSpots'];
        const accent = hslToHex(Math.floor(Math.random() * 360), 76, 56);
        const baseH = Math.floor(Math.random() * 360);
        const pastelFur = Math.random() < 0.72;
        const furColor = hslToHex(baseH, pastelFur ? 38 : 18, pastelFur ? 88 : 22);
        const patchCol = hslToHex((baseH + 45) % 360, 62, 58);
        const stripeCol = hslToHex(baseH, 42, pastelFur ? 48 : 72);
        catStyle = GT.normalizeCatStyle({
          ...catStyle,
          customCoat: true,
          furColor,
          autoShade: true,
          matchEarOuter: Math.random() < 0.5,
          earOuterColor: patchCol,
          earInnerColor: hslToHex(348, 68, 78),
          matchLegs: Math.random() < 0.65,
          legsColor: patchCol,
          pawColor: '#FFFFFF',
          matchTail: Math.random() < 0.5,
          tailColor: patchCol,
          hasTailTip: Math.random() < 0.5,
          tailTipColor: '#FFFFFF',
          facePattern: pick(facePats),
          facePatternColor: Math.random() < 0.5 ? '#FAF5EC' : patchCol,
          patch2Color: accent,
          bodyPattern: pick(bodyPats),
          bodyPatternColor: '#FAF5EC',
          tabbyFace: pick(['none', 'soft', 'bold']),
          tabbyBody: pick(['none', 'sides', 'full']),
          tailRings: Math.random() < 0.45,
          earTips: Math.random() < 0.3,
          earTipColor: patchCol,
          stripeColor: stripeCol,
          eyePreset: pick(eyeChoices),
          eyeColor: accent,
          oddEyes: Math.random() < 0.3,
          rightEyeColor: hslToHex(Math.floor(Math.random() * 360), 80, 62),
          eyeSparkle: Math.random() < 0.7,
          blush: pick(blushOpts),
          headItem: pick(headOpts),
          headItemColor: accent,
          neckItem: pick(neckOpts),
          neckColor: hslToHex(Math.floor(Math.random() * 360), 72, 48),
          eyewear: pick(eyeOpts)
        });
        commitCatStyle();
        setViewMode('cat');
        return;
      }
      const h = Math.floor(Math.random() * 360);
      const darkStyle = Math.random() < 0.55;
      const accentH = (h + (Math.random() < 0.5 ? 150 : 40)) % 360;
      const shapes = ['classic', 'ergo', 'compact'];
      const styles = ['solid', 'gradient', 'frosted'];
      const rads = ['sharp', 'classic', 'round'];
      const rgbModes = ['wave', 'solid', 'breathe', 'reactive'];
      const mRgbs = ['none', 'strip', 'logo', 'both'];

      const deck = hslToHex(h, darkStyle ? 26 : 32, darkStyle ? 16 : 36);
      const deck2 = hslToHex((h + 26) % 360, darkStyle ? 34 : 38, darkStyle ? 26 : 48);
      const key = hslToHex(h, darkStyle ? 16 : 20, darkStyle ? 24 : 94);
      const modKey = hslToHex(h, darkStyle ? 22 : 24, darkStyle ? 19 : 84);
      const accent = hslToHex(accentH, 78, darkStyle ? 62 : 58);

      gear = GT.normalizeGear({
        deck,
        autoBase: true,
        caseStyle: styles[Math.floor(Math.random() * styles.length)],
        deck2,
        underglow: darkStyle || Math.random() < 0.4,
        underglowColor: Math.random() < 0.35 ? 'rainbow' : accent,
        key,
        modKey,
        accent,
        spaceKey: Math.random() < 0.6 ? accent : modKey,
        arrowKey: accent,
        keyRadius: rads[Math.floor(Math.random() * rads.length)],
        legendMode: darkStyle && Math.random() < 0.45 ? 'neon' : 'classic',
        legendColor: 'auto',
        rgbMode: rgbModes[Math.floor(Math.random() * rgbModes.length)],
        rgbColor: accent,
        pressGlowColor: accent,
        perKey: {},
        mouseShape: shapes[Math.floor(Math.random() * shapes.length)],
        mouseBody: key,
        mouseButtons: Math.random() < 0.5 ? modKey : key,
        mouseBorder: deck,
        wheel: accent,
        mouseGrip: Math.random() < 0.6,
        mouseGripColor: deck,
        mouseRgb: mRgbs[Math.floor(Math.random() * mRgbs.length)],
        mouseRgbColor: Math.random() < 0.4 ? 'rainbow' : accent
      });
      applyGearPreview(null, true);
    });
  }

  // Two-Mode Save: (1) Overwrite active style, (2) Save as New style
  function saveOverwrite() {
    gear = GT.normalizeGear(gear);
    catStyle = GT.normalizeCatStyle(catStyle);
    if (GT.GEAR_PRESETS[activeStyleId]) {
      const factoryGear = GT.getFactoryPresetGear(activeStyleId);
      if (JSON.stringify(gear) === JSON.stringify(factoryGear)) {
        delete presetOverrides[activeStyleId];
      } else {
        presetOverrides[activeStyleId] = gear;
      }
      GT.savePresetOverrides(presetOverrides);
    } else {
      const idx = savedBuilds.findIndex((b) => b.id === activeStyleId);
      if (idx >= 0) {
        const cur = savedBuilds[idx];
        savedBuilds[idx] = Object.assign({}, cur, {
          gear,
          defaultGear: cur.defaultGear || GT.normalizeGear(cur.gear),
          swatch: gear.accent,
          updatedAt: Date.now()
        });
        GT.saveSavedBuilds(savedBuilds);
      } else {
        activeStyleId = 'custom';
      }
    }

    if (activeCatId) {
      const catIdx = savedCats.findIndex((c) => c.id === activeCatId);
      if (catIdx >= 0) {
        const updatedCat = Object.assign({}, savedCats[catIdx], {
          baseSkin: cfg.skin || savedCats[catIdx].baseSkin || 'black',
          swatch: getCatSwatch(),
          catStyle: GT.normalizeCatStyle(catStyle),
          updatedAt: Date.now()
        });
        if (activeRawSkin) updatedCat.rawSkin = activeRawSkin;
        savedCats[catIdx] = updatedCat;
        if (typeof GT.saveSavedCats === 'function') GT.saveSavedCats(savedCats);
      } else {
        activeCatId = null;
      }
    }

    cfg.kb = activeStyleId;
    cfg.customGear = gear;
    cfg.catStyle = catStyle;
    cfg.savedCatId = activeCatId || null;
    GT.writeCfg(cfg);
    GT.registerAllThemes(R, gear, savedBuilds, presetOverrides);
    renderShelves();
    renderSavedCats();
    isDirty = false;
    syncSaveUi('Saved ✓ · ' + getStyleDisplayName(activeStyleId));
  }

  function syncSaveModalMode() {
    const isCat = saveModalMode === 'cat';
    if (saveModeGear) saveModeGear.classList.toggle('active', !isCat);
    if (saveModeCat) saveModeCat.classList.toggle('active', isCat);
    if (saveModalTitle) saveModalTitle.textContent = isCat ? 'Save as New Cat Look' : 'Save as New Gear Build';
    if (saveNameLabel) saveNameLabel.textContent = isCat ? 'Cat Name' : 'Build Name';
    if (buildNameInput) {
      buildNameInput.placeholder = isCat
        ? 'e.g. Matcha Tuxedo #' + (savedCats.length + 1)
        : 'e.g. ' + getStyleDisplayName(activeStyleId) + ' v2';
    }
  }

  function openSaveModal(preferredMode) {
    if (!saveModal) return;
    saveModalMode = preferredMode === 'cat' || (!preferredMode && activeTab === 'cat') ? 'cat' : 'gear';
    syncSaveModalMode();
    saveModal.hidden = false;
    if (buildNameInput) {
      buildNameInput.value = '';
      buildNameInput.focus();
    }
  }
  function closeSaveModal() {
    if (saveModal) saveModal.hidden = true;
  }
  function confirmSaveBuild() {
    gear = GT.normalizeGear(gear);
    catStyle = GT.normalizeCatStyle(catStyle);
    const rawName = buildNameInput ? buildNameInput.value.trim() : '';

    if (saveModalMode === 'cat') {
      const name = rawName || ('Custom Cat #' + (savedCats.length + 1));
      const id = 'cat_' + Date.now();
      const item = {
        id,
        name: name.slice(0, 40),
        baseSkin: cfg.skin || 'black',
        swatch: getCatSwatch(),
        catStyle: GT.normalizeCatStyle(catStyle),
        updatedAt: Date.now()
      };
      if (activeRawSkin && activeCatId) item.rawSkin = activeRawSkin;
      savedCats.unshift(item);
      if (typeof GT.saveSavedCats === 'function') GT.saveSavedCats(savedCats);
      activeCatId = id;
      cfg.savedCatId = id;
      cfg.catStyle = item.catStyle;
      GT.writeCfg(cfg);
      renderSavedCats();
      isDirty = false;
      syncSaveUi('Saved Cat ✓ · ' + item.name);
      closeSaveModal();
      return;
    }

    const name = rawName || (getStyleDisplayName(activeStyleId) + ' #' + (savedBuilds.length + 1));
    const id = 'build_' + Date.now();
    const item = {
      id,
      name: name.slice(0, 40),
      swatch: gear.accent,
      gear: GT.normalizeGear(gear),
      defaultGear: GT.normalizeGear(gear),
      updatedAt: Date.now()
    };
    savedBuilds.unshift(item);
    GT.saveSavedBuilds(savedBuilds);
    activeStyleId = id;
    cfg.kb = id;
    cfg.customGear = item.gear;
    cfg.catStyle = catStyle;
    cfg.savedCatId = activeCatId || null;
    GT.writeCfg(cfg);
    GT.registerAllThemes(R, gear, savedBuilds, presetOverrides);
    renderShelves();
    isDirty = false;
    syncSaveUi('Saved ✓ · ' + item.name);
    closeSaveModal();
  }

  if (btnSaveOverwrite) btnSaveOverwrite.addEventListener('click', saveOverwrite);
  if (btnSaveAsNew) btnSaveAsNew.addEventListener('click', () => openSaveModal());
  if (btnSaveNewCat) btnSaveNewCat.addEventListener('click', () => openSaveModal('cat'));
  if (saveModeGear) saveModeGear.addEventListener('click', () => { saveModalMode = 'gear'; syncSaveModalMode(); if (buildNameInput) buildNameInput.focus(); });
  if (saveModeCat) saveModeCat.addEventListener('click', () => { saveModalMode = 'cat'; syncSaveModalMode(); if (buildNameInput) buildNameInput.focus(); });
  if (btnCancelSave) btnCancelSave.addEventListener('click', closeSaveModal);
  if (btnConfirmSave) btnConfirmSave.addEventListener('click', confirmSaveBuild);
  if (buildNameInput) {
    buildNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmSaveBuild();
      else if (e.key === 'Escape') closeSaveModal();
    });
  }
  if (saveModal) saveModal.addEventListener('click', (e) => { if (e.target === saveModal) closeSaveModal(); });

  // Export / Import JSON
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const payload = JSON.stringify({ name: 'KuroCat Gear Build', version: 1, gear }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kurocat-gear-build.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  }
  if (btnImport && importFile) {
    btnImport.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          gear = GT.normalizeGear(parsed.gear ? parsed.gear : parsed);
          applyGearPreview(null, true);
        } catch (_) {}
      };
      reader.readAsText(file);
      importFile.value = '';
    });
  }

  if (btnImportCat && importCatFile) {
    btnImportCat.addEventListener('click', () => importCatFile.click());
    importCatFile.addEventListener('change', () => {
      const file = importCatFile.files && importCatFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const raw = parsed && parsed.skin && parsed.skin.formatVersion ? parsed.skin : parsed;
          const check = Spec.validateRawSkin(raw);
          if (!check || !check.ok) {
            syncSaveUi('Invalid .kurocat: ' + ((check && check.error) || 'bad schema'));
            if (saveBadge) saveBadge.classList.add('dirty');
            return;
          }
          const cleanRaw = typeof Spec.sanitizeForExport === 'function' ? Spec.sanitizeForExport(raw) : raw;
          const baseName = (cleanRaw.name || file.name.replace(/\.(kurocat|json)$/i, '') || 'Imported Cat').trim();
          const item = {
            id: 'cat_' + Date.now(),
            name: baseName.slice(0, 40),
            baseSkin: cfg.skin || 'black',
            swatch: (cleanRaw.palette && cleanRaw.palette.body) || '#232226',
            catStyle: GT.normalizeCatStyle(GT.DEFAULT_CAT_STYLE),
            rawSkin: cleanRaw,
            updatedAt: Date.now()
          };
          savedCats.unshift(item);
          if (typeof GT.saveSavedCats === 'function') GT.saveSavedCats(savedCats);
          applySavedCat(item, false);
          GT.writeCfg(cfg);
          syncSaveUi('Imported ✓ · ' + item.name);
        } catch (_) {
          syncSaveUi('Invalid .kurocat file');
          if (saveBadge) saveBadge.classList.add('dirty');
        }
      };
      reader.readAsText(file);
      importCatFile.value = '';
    });
  }

  if (btnExportCat) {
    btnExportCat.addEventListener('click', () => {
      if (typeof GT.exportKurocatSkin !== 'function') return;
      const activeSaved = activeCatId ? savedCats.find((c) => c.id === activeCatId) : null;
      const rec = SKINS.get(cfg.skin);
      const skinName = (activeSaved && activeSaved.name) || (rec && rec.label) || 'KuroCat Custom';
      const exported = GT.exportKurocatSkin(catSkin, activeRawSkin, catStyle, skinName, Spec);
      if (!exported) return;
      const slug = skinName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kurocat-skin';
      const payload = JSON.stringify(exported, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = slug + '.kurocat';
      a.click();
      URL.revokeObjectURL(url);
      syncSaveUi('Exported ✓ · ' + slug + '.kurocat');
    });
  }

  if (btnResetGear) {
    btnResetGear.addEventListener('click', () => {
      if (GT.GEAR_PRESETS[activeStyleId]) {
        gear = GT.getFactoryPresetGear(activeStyleId);
      } else {
        const saved = savedBuilds.find((b) => b.id === activeStyleId);
        gear = saved ? GT.normalizeGear(saved.defaultGear || saved.gear) : GT.normalizeGear(GT.DEFAULT_GEAR);
      }
      applyGearPreview(activeStyleId, true);
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      activeStyleId = 'classicMilk';
      gear = GT.getFactoryPresetGear('classicMilk');
      activeCatId = null;
      activeRawSkin = null;
      cfg.savedCatId = null;
      cfg.skin = SKINS.has('black') ? 'black' : (SKINS.keys().next().value || 'black');
      cfg.eyes = '';
      catStyle = GT.normalizeCatStyle(GT.DEFAULT_CAT_STYLE);
      cfg.catStyle = catStyle;
      cfg.uiTheme = 'cream';
      cfg.theme = 'light';
      cfg.rgb = true;
      cfg.sound = 'topre';
      cfg.soundVolume = 0.75;
      cfg.keyVolume = 0.85;
      cfg.mouseVolume = 0.85;
      cfg.purrVolume = 0.55;
      cfg.mouseSound = true;
      cfg.purrSound = true;

      applyPageTheme();
      syncAudioUi();
      refreshSkinDropdown();
      syncCatInspectorValues();
      renderSavedCats();
      applyGearPreview('classicMilk', true);
      renderShelves();
      syncSaveUi('Reset All · Click Save');
      if (saveBadge) saveBadge.classList.add('dirty');
    });
  }

  // ── Razor-Sharp Right-Side-Up Studio Workbench Renderer ───────────────────
  function roundRectPath(x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, rad) : (() => {
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
    })();
    ctx.closePath();
  }

  function hslCss(h, s, l, a) {
    return `hsla(${Math.round(((h % 1) + 1) % 1 * 360)},${Math.round(s * 100)}%,${Math.round(l * 100)}%,${a})`;
  }

  function hexAlpha(hex, a) {
    const [r, g, b] = GT.hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawStudioWorkbench(w, h) {
    const darkBg = cfg.theme === 'dark';
    const pad = Math.min(w, h) * 0.08;
    const availW = w - pad * 2;
    const availH = h - pad * 2;

    // Fit 15:5 keyboard + side mouse proportionally right-side-up
    const unit = Math.min(availW / 20.6, availH / 6.3);
    const kbW = unit * 15;
    const kbH = unit * 5;
    const casePadX = unit * 0.36;
    const casePadY = unit * 0.34;
    const gap = unit * 1.1;
    const mouseW = unit * 2.55;
    const mouseH = unit * 3.55;
    const totalW = kbW + casePadX * 2 + gap + mouseW;

    const kbX = (w - totalW) * 0.5 + casePadX;
    const kbY = (h - kbH) * 0.5 - unit * 0.08;
    const caseX = kbX - casePadX;
    const caseY = kbY - casePadY;
    const caseW = kbW + casePadX * 2;
    const caseH = kbH + casePadY * 2;
    const depth = Math.max(6, unit * 0.24);
    const phase = ((st.marqueePhase || 0) % 1 + 1) % 1;
    const rgbOn = !!cfg.rgb && gear.rgbMode !== 'off';

    // Subtle desk mat underneath
    ctx.save();
    roundRectPath(caseX - unit * 0.65, caseY - unit * 0.5, totalW + unit * 1.3, caseH + depth + unit * 1.0, unit * 0.45);
    ctx.fillStyle = darkBg ? 'rgba(15, 17, 24, 0.38)' : 'rgba(120, 106, 88, 0.08)';
    ctx.fill();
    ctx.strokeStyle = darkBg ? 'rgba(255, 255, 255, 0.06)' : 'rgba(90, 78, 62, 0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Case underglow
    if (gear.underglow && rgbOn) {
      const ugCss = gear.underglowColor === 'rainbow' ? hslCss(phase, 0.85, 0.60, 0.72) : hexAlpha(gear.underglowColor, 0.65);
      ctx.save();
      ctx.shadowColor = ugCss;
      ctx.shadowBlur = unit * 0.65;
      roundRectPath(caseX, caseY, caseW, caseH + depth, unit * 0.28);
      ctx.fillStyle = ugCss;
      ctx.fill();
      ctx.restore();
    }

    // Keyboard drop shadow & 3D base
    roundRectPath(caseX, caseY + depth + 4, caseW, caseH, unit * 0.28);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fill();

    roundRectPath(caseX, caseY + depth, caseW, caseH, unit * 0.28);
    ctx.fillStyle = gear.base;
    ctx.fill();

    // Keyboard deck
    roundRectPath(caseX, caseY, caseW, caseH, unit * 0.26);
    if (gear.caseStyle === 'gradient') {
      const gr = ctx.createLinearGradient(caseX, caseY, caseX + caseW, caseY + caseH);
      gr.addColorStop(0, gear.deck);
      gr.addColorStop(1, gear.deck2);
      ctx.fillStyle = gr;
    } else {
      ctx.fillStyle = gear.deck;
    }
    ctx.fill();
    if (gear.caseStyle === 'frosted') {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Inner recessed switch plate
    roundRectPath(kbX - 2, kbY - 2, kbW + 4, kbH + 4, unit * 0.16);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();

    // Right-side-up Keycaps (ESC top-left -> Spacebar bottom!)
    const keyPad = Math.max(2, unit * 0.065);
    const capRad = gear.keyRadius === 'sharp' ? 3 : (gear.keyRadius === 'round' ? unit * 0.34 : unit * 0.15);
    const rects = [];

    for (const cap of R.KEYCAPS) {
      const glow = st.keyGlow[cap.id] || 0;
      const kx = kbX + cap.xUnits * kbW + keyPad * 0.5;
      const ky = kbY + cap.row * unit + keyPad * 0.5 + glow * (unit * 0.08);
      const kw = cap.widthUnits * kbW - keyPad;
      const kh = unit - keyPad;
      rects.push({ id: cap.id, x: kx, y: ky, w: kw, h: kh, cap });

      const v = resolveCapStyle(cap);
      const dish = Math.max(2.5, kh * 0.09);

      // Keycap skirt (darker bottom bevel for crisp 3D depth)
      roundRectPath(kx, ky, kw, kh, capRad);
      ctx.fillStyle = GT.darkenHex(v.bg, 0.78);
      ctx.fill();

      // Keycap top surface
      roundRectPath(kx + 1.2, ky + 1, kw - 2.4, kh - dish, Math.max(2, capRad - 1));
      ctx.fillStyle = v.bg;
      ctx.fill();

      // RGB backlight overlay
      if (rgbOn) {
        if (gear.rgbMode === 'wave') {
          const ku = cap.xUnits + cap.widthUnits * 0.5;
          let dist = Math.abs(ku - phase);
          if (dist > 0.5) dist = 1.0 - dist;
          if (dist < 0.25) {
            const wt = Math.cos((dist / 0.25) * Math.PI * 0.5);
            ctx.fillStyle = hslCss(phase + ku * 0.18, 0.80, 0.58, (wt * wt * 0.24).toFixed(3));
            ctx.fill();
          }
        } else if (gear.rgbMode === 'solid') {
          ctx.fillStyle = hexAlpha(gear.rgbColor, 0.16);
          ctx.fill();
        } else if (gear.rgbMode === 'breathe') {
          const pulse = 0.04 + 0.20 * (0.5 + 0.5 * Math.sin((st.time || 0) * 2.2));
          ctx.fillStyle = hexAlpha(gear.rgbColor, pulse.toFixed(3));
          ctx.fill();
        }
      }

      if (glow > 0.03) {
        const gHex = gear.pressGlowColor === 'auto' ? '#7dd3fc' : gear.pressGlowColor;
        ctx.fillStyle = hexAlpha(gHex, (glow * 0.58).toFixed(3));
        ctx.fill();
      }

      // Hover or subtle outline
      if (st.hoverKeyId === cap.id) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = GT.isLightHex(v.bg) ? 'rgba(90,78,62,0.22)' : 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Legend or crisp Vector Artisan Icon (completely upright!)
      const lx = kx + kw * 0.5;
      const ly = ky + (kh - dish) * 0.5 + 1;
      let fg = v.fg;
      if (gear.legendMode === 'neon' && !(gear.perKey[cap.id] && gear.perKey[cap.id].fg)) {
        fg = gear.legendColor !== 'auto' ? gear.legendColor : hslCss(phase + cap.xUnits * 0.2, 0.85, 0.65, 0.98);
      }
      ctx.save();
      if (gear.legendMode === 'neon') {
        ctx.shadowColor = fg;
        ctx.shadowBlur = 5;
      }
      if (v.icon && typeof R.drawArtisanGlyph === 'function') {
        ctx.translate(lx, ly);
        R.drawArtisanGlyph(ctx, v.icon, Math.min(kw, kh) * 0.34, fg);
      } else if (v.label) {
        ctx.fillStyle = fg;
        ctx.font = `700 ${Math.round(v.label.length <= 1 ? unit * 0.31 : unit * 0.24)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(v.label, lx, ly);
      }
      ctx.restore();
    }
    wbKeyRects = rects;

    // Right-Side-Up Mouse on the right (buttons at TOP, palm at BOTTOM!)
    const mCx = caseX + caseW + gap + mouseW * 0.5 + (st.mouseOffsetX || 0) * 1.6;
    const mCy = kbY + kbH * 0.54 + (st.mouseOffsetY || 0) * 1.4 + (st.mousePress || 0) * 2.5;
    wbMouseBounds = { cx: mCx, cy: mCy, r: mouseH * 0.58 };

    const traceMouse = (oy) => {
      const yOff = oy || 0;
      const rx = mouseW * 0.5;
      const ry = mouseH * 0.5;
      ctx.beginPath();
      if (gear.mouseShape === 'ergo') {
        ctx.moveTo(0, -ry * 1.04 + yOff);
        ctx.bezierCurveTo(rx * 0.96, -ry * 1.02 + yOff, rx * 1.08, -ry * 0.28 + yOff, rx * 0.98, ry * 0.44 + yOff);
        ctx.bezierCurveTo(rx * 0.90, ry * 0.94 + yOff, rx * 0.52, ry * 1.06 + yOff, 0, ry * 1.03 + yOff);
        ctx.bezierCurveTo(-rx * 0.52, ry * 1.06 + yOff, -rx * 0.90, ry * 0.94 + yOff, -rx * 0.98, ry * 0.44 + yOff);
        ctx.bezierCurveTo(-rx * 1.08, -ry * 0.28 + yOff, -rx * 0.96, -ry * 1.02 + yOff, 0, -ry * 1.04 + yOff);
        ctx.closePath();
      } else if (gear.mouseShape === 'compact') {
        roundRectPath(-rx * 0.92, -ry * 0.88 + yOff, rx * 1.84, ry * 1.76, rx * 0.86);
      } else {
        ctx.ellipse(0, yOff, rx, ry, 0, 0, Math.PI * 2);
      }
    };

    ctx.save();
    ctx.translate(mCx, mCy);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    traceMouse(7);
    ctx.fill();

    // Body
    ctx.fillStyle = gear.mouseBody;
    traceMouse(0);
    ctx.fill();

    ctx.save();
    traceMouse(0);
    ctx.clip();

    // Two-tone L/R buttons at TOP (-y side!)
    if (gear.mouseButtons !== gear.mouseBody) {
      ctx.fillStyle = gear.mouseButtons;
      ctx.fillRect(-mouseW, -mouseH, mouseW * 2, mouseH * 0.95);
    }
    if ((st.mousePressLeft || 0) > 0.05) {
      ctx.fillStyle = `rgba(0,0,0,${(0.16 * st.mousePressLeft).toFixed(3)})`;
      ctx.fillRect(-mouseW, -mouseH, mouseW, mouseH * 0.95);
    }
    if ((st.mousePressRight || 0) > 0.05) {
      ctx.fillStyle = `rgba(0,0,0,${(0.16 * st.mousePressRight).toFixed(3)})`;
      ctx.fillRect(0, -mouseH, mouseW, mouseH * 0.95);
    }

    // Side grips
    if (gear.mouseGrip) {
      ctx.fillStyle = gear.mouseGripColor;
      roundRectPath(-mouseW * 0.56, -mouseH * 0.16, mouseW * 0.16, mouseH * 0.44, 4);
      ctx.fill();
      roundRectPath(mouseW * 0.40, -mouseH * 0.16, mouseW * 0.16, mouseH * 0.44, 4);
      ctx.fill();
    }

    // Upright Mouse RGB LED (rear strip at bottom & paw logo on palm)
    if (gear.mouseRgb !== 'none') {
      const ledCss = gear.mouseRgbColor === 'rainbow' ? hslCss(phase + 0.15, 0.85, 0.60, 0.96) : gear.mouseRgbColor;
      ctx.save();
      ctx.shadowColor = ledCss;
      ctx.shadowBlur = 9;
      if (gear.mouseRgb === 'strip' || gear.mouseRgb === 'both') {
        ctx.strokeStyle = ledCss;
        ctx.lineWidth = Math.max(2.5, unit * 0.10);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const stripR = mouseW * (gear.mouseShape === 'compact' ? 0.37 : 0.44);
        ctx.arc(0, mouseH * 0.04, stripR, Math.PI * 0.18, Math.PI * 0.82);
        ctx.stroke();
      }
      if ((gear.mouseRgb === 'logo' || gear.mouseRgb === 'both') && typeof R.drawArtisanGlyph === 'function') {
        const logoY = gear.mouseRgb === 'both' ? mouseH * 0.15 : mouseH * 0.20;
        const logoSize = mouseW * (gear.mouseShape === 'compact' ? 0.19 : 0.21);
        ctx.save();
        ctx.translate(0, logoY);
        if (GT.isLightHex(gear.mouseBody)) {
          ctx.save();
          ctx.shadowColor = 'rgba(20, 20, 28, 0.28)';
          ctx.shadowBlur = 4;
          R.drawArtisanGlyph(ctx, 'paw', logoSize, ledCss);
          ctx.restore();
        }
        R.drawArtisanGlyph(ctx, 'paw', logoSize, ledCss);
        ctx.restore();
      }
      ctx.restore();
    }

    // Seam lines clipped strictly inside mouse shell (prevents overflow on compact/ergo mice)
    ctx.strokeStyle = 'rgba(36,36,41,0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -mouseH * 0.54);
    ctx.lineTo(0, -mouseH * 0.05);
    ctx.moveTo(-mouseW * 0.56, -mouseH * 0.05);
    ctx.lineTo(mouseW * 0.56, -mouseH * 0.05);
    ctx.stroke();
    ctx.restore();

    const ww = Math.max(6, mouseW * 0.14);
    const compactMouse = gear.mouseShape === 'compact';
    const wh = Math.max(12, mouseH * (compactMouse ? 0.22 : 0.25));
    const wy = -mouseH * (compactMouse ? 0.34 : 0.36);
    ctx.fillStyle = gear.wheel;
    roundRectPath(-ww * 0.5, wy, ww, wh, ww * 0.5);
    ctx.fill();

    // Outer mouse border
    ctx.strokeStyle = gear.mouseBorder;
    ctx.lineWidth = 2.2;
    traceMouse(0);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  // Canvas pointer mapping (Zoom Gear vs With Cat)
  function canvasCoords(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return { x: 0, y: 0 };
    return {
      x: ((clientX - r.left) / r.width) * logicalW,
      y: ((clientY - r.top) / r.height) * logicalH
    };
  }

  function findHitZoomKey(px, py) {
    for (const kr of wbKeyRects) {
      if (px >= kr.x && px <= kr.x + kr.w && py >= kr.y && py <= kr.y + kr.h) return kr.cap;
    }
    return null;
  }

  canvas.addEventListener('pointermove', (e) => {
    const pt = canvasCoords(e.clientX, e.clientY);
    if (viewMode === 'zoom') {
      const cap = findHitZoomKey(pt.x, pt.y);
      const onMouse = Math.hypot(pt.x - wbMouseBounds.cx, pt.y - wbMouseBounds.cy) <= wbMouseBounds.r;
      st.hoverKeyId = cap ? cap.id : null;
      canvas.style.cursor = (cap || onMouse) ? 'pointer' : 'default';
      if (isPainting && cap && activeTab === 'paint') applyToolToKey(cap.id, false);
    } else {
      const rx = (pt.x - catRenderXform.tx) / Math.max(0.01, catRenderXform.scale);
      const ry = (pt.y - catRenderXform.ty) / Math.max(0.01, catRenderXform.scale);
      const onKb = rx >= 94 && rx <= 294 && ry >= 232 && ry <= 298;
      const cap = onKb ? R.findNearestKeycap({ x: rx, y: ry }, catSkin) : null;
      st.hoverKeyId = cap ? cap.id : null;
      canvas.style.cursor = cap ? 'pointer' : 'default';
    }
  });
  canvas.addEventListener('pointerleave', () => { st.hoverKeyId = null; });

  canvas.addEventListener('pointerdown', (e) => {
    const pt = canvasCoords(e.clientX, e.clientY);
    if (viewMode === 'zoom') {
      if (Math.hypot(pt.x - wbMouseBounds.cx, pt.y - wbMouseBounds.cy) <= wbMouseBounds.r) {
        R.triggerMouseClick(st, catSkin, e.button === 2);
        playLocalMouse(e.button === 2);
        return;
      }
      const cap = findHitZoomKey(pt.x, pt.y);
      if (cap) {
        R.triggerKeyTap(st, catSkin, cap);
        playLocalKeyDown(capCode(cap));
        const btn = keyBtns.get(cap.id);
        if (btn) {
          btn.classList.add('active-glow');
          window.setTimeout(() => btn.classList.remove('active-glow'), 180);
        }
        if (activeTab === 'paint' || e.button === 2) {
          if (e.button === 2) applyToolToKey(cap.id, true);
          else { isPainting = true; applyToolToKey(cap.id, false); }
        }
      }
    } else {
      const rx = (pt.x - catRenderXform.tx) / Math.max(0.01, catRenderXform.scale);
      const ry = (pt.y - catRenderXform.ty) / Math.max(0.01, catRenderXform.scale);
      if (Math.hypot(rx - R.MOUSE_BASE.x, ry - R.MOUSE_BASE.y) < 22) {
        R.triggerMouseClick(st, catSkin, e.button === 2);
        playLocalMouse(e.button === 2);
        return;
      }
      if (rx >= 94 && rx <= 294 && ry >= 232 && ry <= 298) {
        const cap = R.findNearestKeycap({ x: rx, y: ry }, catSkin);
        if (cap) {
          R.triggerKeyTap(st, catSkin, cap);
          playLocalKeyDown(capCode(cap));
        }
      }
    }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Physical keyboard testing & Ctrl+S save shortcut
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
      e.preventDefault();
      saveOverwrite();
      return;
    }
    if (document.activeElement && (document.activeElement.tagName === 'INPUT')) return;
    if (e.repeat) return;
    const cap = R.mapKeyboardEventToCap({ code: e.code || '', key: e.key || '' });
    if (!cap) return;
    R.triggerKeyTap(st, catSkin, cap);
    playLocalKeyDown(e.code || capCode(cap));
    heldCodes.set(e.code, cap.id);
    const btn = keyBtns.get(cap.id);
    if (btn) btn.classList.add('active-glow', 'pressed');
  });
  window.addEventListener('keyup', (e) => {
    const capId = heldCodes.get(e.code);
    if (capId) {
      heldCodes.delete(e.code);
      playLocalKeyUp(e.code);
      const btn = keyBtns.get(capId);
      if (btn) btn.classList.remove('active-glow', 'pressed');
    }
  });

  // Global cross-app SSE fallback (plays only when Studio is the active sound leader)
  function connectStudioKeyStream() {
    if (typeof EventSource === 'undefined' || !Sound) return;
    let sseMouseAt = -1e5;
    const sseKeyAt = new Map();
    const es = new EventSource('/api/key-events?role=studio');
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
        const now = performance.now();
        if (msg.t === 'd' && msg.c) {
          if (now - (sseKeyAt.get(msg.c) || 0) < 45) return;
          sseKeyAt.set(msg.c, now);
          const cap = R.mapKeyboardEventToCap({ code: msg.c, key: '' });
          if (cap) R.triggerKeyTap(st, catSkin, cap);
          if (!soundCoord || soundCoord.shouldPlayGlobal(msg.c)) {
            Sound.playKeyDown(msg.c, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
          }
        } else if (msg.t === 'u' && msg.c) {
          if (!soundCoord || soundCoord.shouldPlayGlobal(msg.c)) {
            Sound.playKeyUp(msg.c, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
          }
        } else if (msg.t === 'k' && msg.c) {
          if (now - (sseKeyAt.get(msg.c) || 0) < 45) return;
          sseKeyAt.set(msg.c, now);
          const cap = R.mapKeyboardEventToCap({ code: msg.c, key: '' });
          if (cap) R.triggerKeyTap(st, catSkin, cap);
          if (!soundCoord || soundCoord.shouldPlayGlobal(msg.c)) {
            Sound.playKeyTap(msg.c, { sound: cfg.sound, soundVolume: cfg.soundVolume, keyVolume: cfg.keyVolume });
          }
        } else if (msg.t === 'm') {
          if (now - sseMouseAt < 65) return;
          sseMouseAt = now;
          R.triggerMouseClick(st, catSkin, msg.b === 2);
          if (!soundCoord || soundCoord.shouldPlayGlobal('__mouse__')) {
            Sound.playMouseClick(msg.b === 2, { sound: cfg.sound, soundVolume: cfg.soundVolume, mouseVolume: cfg.mouseVolume, mouseSound: cfg.mouseSound });
          }
        }
      } catch (_) {}
    };
  }
  connectStudioKeyStream();

  // High-DPI sizing matching actual CSS rendered rect
  function sizeCanvas() {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect();
    const cw = Math.max(320, Math.round(r.width || 860));
    const ch = Math.max(200, Math.round(r.height || 340));
    logicalW = cw;
    logicalH = ch;
    const bw = Math.round(cw * dpr);
    const bh = Math.round(ch * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    return dpr;
  }

  let lastFrame = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!document.hidden) {
      const dpr = sizeCanvas();
      st.time += dt;
      st.marqueePhase = ((st.marqueePhase || 0) + dt * 0.28) % 1.0;
      st.marqueeEnabled = !!cfg.rgb;
      st.mousePress = Math.max(0, (st.mousePress || 0) - dt * 6.5);
      st.mousePressLeft = Math.max(0, (st.mousePressLeft || 0) - dt * 6.5);
      st.mousePressRight = Math.max(0, (st.mousePressRight || 0) - dt * 6.5);

      for (const capId of heldCodes.values()) st.keyGlow[capId] = 1;
      for (const id of Object.keys(st.keyGlow)) {
        let held = false;
        for (const v of heldCodes.values()) { if (v === id) { held = true; break; } }
        if (held) continue;
        const v = st.keyGlow[id] - dt * 3.8;
        if (v <= 0.01) delete st.keyGlow[id];
        else st.keyGlow[id] = v;
      }

      const themeId = cfg.kb || 'custom';
      const recSkin = SKINS.get(cfg.skin);
      const presetEye = catStyle.eyePreset && catStyle.eyePreset !== 'custom' ? catStyle.eyePreset : '';
      const eTheme = presetEye || (recSkin && recSkin.eyes) || 'neonChartreuse';
      st.petHead = Math.max(0, (st.petHead || 0) - dt * 0.55);

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (viewMode === 'cat' && catSkin) {
        st.tailPhase += dt * 2.2;
        R.stepPhysicsExtras(st, catSkin, heldCodes.size > 0 ? 'typing' : 'idle', dt);
        const k = Math.min(1, dt * 9);
        if (!st.leftPawActive) {
          st.leftPaw.x = lerpTo(st.leftPaw.x, R.LEFT_PAW_REST.x, k);
          st.leftPaw.y = lerpTo(st.leftPaw.y, R.LEFT_PAW_REST.y, k);
        }
        if (!st.rightPawActive) {
          st.rightPaw.x = lerpTo(st.rightPaw.x, R.RIGHT_PAW_REST.x, k);
          st.rightPaw.y = lerpTo(st.rightPaw.y, R.RIGHT_PAW_REST.y, k);
        }
        if (heldCodes.size === 0) {
          st.leftPawActive = false;
          st.rightPawActive = false;
        }
        const scale = Math.min(logicalW / 360, logicalH / 320);
        const tx = (logicalW - 360 * scale) * 0.5;
        const ty = (logicalH - 320 * scale) * 0.5;
        catRenderXform = { scale, tx, ty };

        // drawScene scales by canvas.width/360 and canvas.height/320, so adjust transform accordingly
        const sx = (scale * dpr) / (canvas.width / 360);
        const sy = (scale * dpr) / (canvas.height / 320);
        ctx.translate(tx * dpr, ty * dpr);
        ctx.scale(sx, sy);
        R.drawScene(ctx, catSkin, st, { kbTheme: themeId, eyeTheme: eTheme, whiteOutline: true, catStyle });
      } else {
        ctx.scale(dpr, dpr);
        drawStudioWorkbench(logicalW, logicalH);
      }
      ctx.restore();
    }
    window.requestAnimationFrame(frame);
  }

  // Init
  GT.registerAllThemes(R, gear, savedBuilds, presetOverrides);
  buildFlatKeymap();
  syncInspectorValues();
  updateFlatKeymapVisuals();
  renderShelves();
  renderSavedCats();
  syncBrushPill();
  syncSaveUi();
  setViewMode('zoom');
  window.addEventListener('storage', (e) => {
    if (e.key !== GT.STORE_KEY && e.key !== GT.BUILDS_KEY && e.key !== GT.CATS_KEY && e.key !== GT.PRESET_OVERRIDES_KEY) return;
    if (isDirty) return;
    Object.assign(cfg, GT.readCfg());
    if (Sound && typeof Sound.normalizeSoundId === 'function') cfg.sound = Sound.normalizeSoundId(cfg.sound);
    if (typeof cfg.soundVolume !== 'number' || !isFinite(cfg.soundVolume)) cfg.soundVolume = 0.75;
    if (typeof cfg.keyVolume !== 'number' || !isFinite(cfg.keyVolume)) cfg.keyVolume = 0.85;
    if (typeof cfg.mouseVolume !== 'number' || !isFinite(cfg.mouseVolume)) cfg.mouseVolume = cfg.mouseSound === false ? 0 : 0.85;
    if (typeof cfg.purrVolume !== 'number' || !isFinite(cfg.purrVolume)) cfg.purrVolume = cfg.purrSound === false ? 0 : 0.55;
    if (cfg.mouseSound === undefined) cfg.mouseSound = cfg.mouseVolume > 0.005;
    if (cfg.purrSound === undefined) cfg.purrSound = cfg.purrVolume > 0.005;
    cfg.uiTheme = GT.resolveUiThemeId(cfg);
    catStyle = GT.normalizeCatStyle(cfg.catStyle, cfg.eyes);
    cfg.catStyle = catStyle;
    savedBuilds = GT.readSavedBuilds();
    savedCats = typeof GT.readSavedCats === 'function' ? GT.readSavedCats() : [];
    presetOverrides = typeof GT.readPresetOverrides === 'function' ? GT.readPresetOverrides() : {};
    activeStyleId = (GT.GEAR_PRESETS[cfg.kb] || savedBuilds.some((b) => b.id === cfg.kb))
      ? cfg.kb
      : (cfg.kb === 'custom' ? 'custom' : 'classicMilk');
    activeCatId = (cfg.savedCatId && savedCats.some((c) => c.id === cfg.savedCatId))
      ? cfg.savedCatId
      : null;
    gear = initialGearFromCfg();
    GT.registerAllThemes(R, gear, savedBuilds, presetOverrides);
    applyPageTheme();
    syncAudioUi();
    refreshSkinDropdown();
    syncInspectorValues();
    updateFlatKeymapVisuals();
    renderShelves();
    renderSavedCats();
    syncSaveUi();
  });
  window.addEventListener('resize', sizeCanvas);
  window.requestAnimationFrame(frame);
})();
