/* Shared Keyboard & Mouse Gear Theme Schema, Presets & Helpers */
'use strict';

(function (global) {
  const STORE_KEY = 'kurocat.cfg.v1';
  const BUILDS_KEY = 'kurocat.builds.v1';
  const CATS_KEY = 'kurocat.cats.v1';
  const PRESET_OVERRIDES_KEY = 'kurocat.presetOverrides.v1';
  const ARTISAN_ICON_IDS = ['paw', 'heart', 'star', 'bolt', 'crown', 'moon', 'diamond', 'flower', 'cat', 'code', 'flame', 'spark'];

  const DEFAULT_GEAR = {
    // Keyboard Case
    deck: '#242429',
    base: '#1A1A1F',
    autoBase: true,
    caseStyle: 'solid', // 'solid' | 'gradient' | 'frosted'
    deck2: '#32343d',
    underglow: false,
    underglowColor: 'rainbow', // 'rainbow' | '#rrggbb'

    // Keycap Zones
    key: '#F7F6F0',
    modKey: '#F7F6F0',
    accent: '#F7B329',
    spaceKey: '#F7B329',
    arrowKey: '#F7B329',
    keyRadius: 'classic', // 'sharp' | 'classic' | 'round'

    // Legends & RGB Lighting
    legendMode: 'classic', // 'classic' | 'minimal' | 'neon'
    legendColor: 'auto', // 'auto' | '#rrggbb'
    rgbMode: 'wave', // 'wave' | 'solid' | 'breathe' | 'reactive' | 'off'
    rgbColor: '#7dd3fc',
    pressGlowColor: 'auto', // 'auto' | '#rrggbb'

    // Per-key artisan overrides: { [capId]: { bg?, fg?, label? } }
    perKey: {},

    // Mouse
    mouseShape: 'classic', // 'classic' | 'ergo' | 'compact'
    mouseBody: '#F4F2EC',
    mouseButtons: '#F4F2EC',
    mouseBorder: '#242429',
    wheel: '#F5B029',
    mouseGrip: false,
    mouseGripColor: '#2d3039',
    mouseRgb: 'none', // 'none' | 'strip' | 'logo' | 'both'
    mouseRgbColor: 'rainbow' // 'rainbow' | '#rrggbb'
  };

  const GEAR_PRESETS = {
    classicMilk: {
      label: 'Classic Milk',
      swatch: '#F7F6F0',
      gear: {
        deck: '#242429', base: '#1A1A1F', autoBase: true, caseStyle: 'solid', deck2: '#34343c',
        underglow: false, underglowColor: 'rainbow',
        key: '#F7F6F0', modKey: '#EBE8DF', accent: '#F7B329', spaceKey: '#F7B329', arrowKey: '#F7B329',
        keyRadius: 'classic', legendMode: 'classic', legendColor: 'auto',
        rgbMode: 'wave', rgbColor: '#F7B329', pressGlowColor: 'auto', perKey: {},
        mouseShape: 'classic', mouseBody: '#F4F2EC', mouseButtons: '#F4F2EC', mouseBorder: '#242429', wheel: '#F5B029',
        mouseGrip: false, mouseGripColor: '#3a3a42', mouseRgb: 'none', mouseRgbColor: 'rainbow'
      }
    },
    midnightHacker: {
      label: 'Midnight Hacker',
      swatch: '#262932',
      gear: {
        deck: '#1A1C21', base: '#0F0F14', autoBase: true, caseStyle: 'solid', deck2: '#272a33',
        underglow: true, underglowColor: '#C4F040',
        key: '#363840', modKey: '#262830', accent: '#C4F040', spaceKey: '#2b2d36', arrowKey: '#C4F040',
        keyRadius: 'classic', legendMode: 'neon', legendColor: '#C4F040',
        rgbMode: 'wave', rgbColor: '#C4F040', pressGlowColor: '#C4F040', perKey: {},
        mouseShape: 'ergo', mouseBody: '#33363D', mouseButtons: '#262930', mouseBorder: '#14141A', wheel: '#C7F240',
        mouseGrip: true, mouseGripColor: '#1b1d23', mouseRgb: 'strip', mouseRgbColor: '#C7F240'
      }
    },
    retroCream: {
      label: 'Retro 90s',
      swatch: '#E6E0D1',
      gear: {
        deck: '#615C54', base: '#403D38', autoBase: true, caseStyle: 'solid', deck2: '#787168',
        underglow: false, underglowColor: '#E06B3D',
        key: '#E6E0D1', modKey: '#CFC7B6', accent: '#E06B3D', spaceKey: '#DFD8C8', arrowKey: '#E06B3D',
        keyRadius: 'sharp', legendMode: 'classic', legendColor: 'auto',
        rgbMode: 'reactive', rgbColor: '#E06B3D', pressGlowColor: '#E06B3D', perKey: {},
        mouseShape: 'classic', mouseBody: '#E3DED1', mouseButtons: '#D8D2C3', mouseBorder: '#33302E', wheel: '#E06B3D',
        mouseGrip: false, mouseGripColor: '#8d8578', mouseRgb: 'none', mouseRgbColor: '#E06B3D'
      }
    },
    matchaLatte: {
      label: 'Matcha Latte',
      swatch: '#9EC49B',
      gear: {
        deck: '#3F5241', base: '#2B3A2D', autoBase: true, caseStyle: 'frosted', deck2: '#556D57',
        underglow: false, underglowColor: '#A7E3A1',
        key: '#F2F5EC', modKey: '#B8D4B4', accent: '#7DB576', spaceKey: '#9EC49B', arrowKey: '#7DB576',
        keyRadius: 'round', legendMode: 'classic', legendColor: '#2d3b2e',
        rgbMode: 'breathe', rgbColor: '#A7E3A1', pressGlowColor: '#84cc16', perKey: {},
        mouseShape: 'compact', mouseBody: '#EEF3EA', mouseButtons: '#DCE8D8', mouseBorder: '#354637', wheel: '#7DB576',
        mouseGrip: true, mouseGripColor: '#88ad84', mouseRgb: 'logo', mouseRgbColor: '#9ee69a'
      }
    },
    sakuraMilk: {
      label: 'Sakura Milk',
      swatch: '#F5B8C8',
      gear: {
        deck: '#5C3C48', base: '#3F2730', autoBase: true, caseStyle: 'gradient', deck2: '#8B5A6D',
        underglow: true, underglowColor: '#FDA4AF',
        key: '#FFF5F8', modKey: '#F8D4DF', accent: '#F27EA0', spaceKey: '#F7B8CB', arrowKey: '#F27EA0',
        keyRadius: 'round', legendMode: 'classic', legendColor: '#5c3c48',
        rgbMode: 'breathe', rgbColor: '#FB7185', pressGlowColor: '#FB7185', perKey: {},
        mouseShape: 'compact', mouseBody: '#FFF2F6', mouseButtons: '#FADBE5', mouseBorder: '#5C3C48', wheel: '#F27EA0',
        mouseGrip: false, mouseGripColor: '#df9ab0', mouseRgb: 'both', mouseRgbColor: '#fda4af'
      }
    },
    nordFrost: {
      label: 'Nord Frost',
      swatch: '#81A1C1',
      gear: {
        deck: '#2E3440', base: '#212630', autoBase: true, caseStyle: 'frosted', deck2: '#3B4252',
        underglow: true, underglowColor: '#88C0D0',
        key: '#434C5E', modKey: '#3B4252', accent: '#88C0D0', spaceKey: '#4C566A', arrowKey: '#81A1C1',
        keyRadius: 'classic', legendMode: 'classic', legendColor: '#ECEFF4',
        rgbMode: 'solid', rgbColor: '#88C0D0', pressGlowColor: '#88C0D0', perKey: {},
        mouseShape: 'ergo', mouseBody: '#3B4252', mouseButtons: '#434C5E', mouseBorder: '#1E222A', wheel: '#88C0D0',
        mouseGrip: true, mouseGripColor: '#2E3440', mouseRgb: 'strip', mouseRgbColor: '#88C0D0'
      }
    },
    cyberNeon: {
      label: 'Cyberpunk',
      swatch: '#00F5D4',
      gear: {
        deck: '#161124', base: '#0B0814', autoBase: true, caseStyle: 'gradient', deck2: '#2B1947',
        underglow: true, underglowColor: 'rainbow',
        key: '#221C38', modKey: '#311E54', accent: '#FF2A85', spaceKey: '#00F5D4', arrowKey: '#00F5D4',
        keyRadius: 'sharp', legendMode: 'neon', legendColor: '#00F5D4',
        rgbMode: 'wave', rgbColor: '#00F5D4', pressGlowColor: '#FF2A85', perKey: {},
        mouseShape: 'ergo', mouseBody: '#1D1730', mouseButtons: '#2A2145', mouseBorder: '#00F5D4', wheel: '#FF2A85',
        mouseGrip: true, mouseGripColor: '#120D20', mouseRgb: 'both', mouseRgbColor: 'rainbow'
      }
    },
    vaporwave: {
      label: 'Vaporwave',
      swatch: '#C084FC',
      gear: {
        deck: '#3B2866', base: '#251745', autoBase: true, caseStyle: 'gradient', deck2: '#7E3B78',
        underglow: true, underglowColor: '#E879F9',
        key: '#F0D9FF', modKey: '#C4B5FD', accent: '#F472B6', spaceKey: '#67E8F9', arrowKey: '#F472B6',
        keyRadius: 'round', legendMode: 'classic', legendColor: '#3b1d5e',
        rgbMode: 'wave', rgbColor: '#E879F9', pressGlowColor: '#22D3EE', perKey: {},
        mouseShape: 'classic', mouseBody: '#EAD5FF', mouseButtons: '#67E8F9', mouseBorder: '#3B2866', wheel: '#F472B6',
        mouseGrip: true, mouseGripColor: '#9F67DA', mouseRgb: 'strip', mouseRgbColor: 'rainbow'
      }
    },
    obsidianGold: {
      label: 'Obsidian Gold',
      swatch: '#D4AF37',
      gear: {
        deck: '#18181B', base: '#09090B', autoBase: true, caseStyle: 'frosted', deck2: '#27272A',
        underglow: true, underglowColor: '#EAB308',
        key: '#27272A', modKey: '#1F1F23', accent: '#EAB308', spaceKey: '#322C1B', arrowKey: '#EAB308',
        keyRadius: 'sharp', legendMode: 'classic', legendColor: '#FDE047',
        rgbMode: 'reactive', rgbColor: '#FACC15', pressGlowColor: '#FACC15', perKey: {},
        mouseShape: 'ergo', mouseBody: '#1F1F23', mouseButtons: '#2B2B31', mouseBorder: '#D4AF37', wheel: '#FACC15',
        mouseGrip: true, mouseGripColor: '#141417', mouseRgb: 'both', mouseRgbColor: '#FACC15'
      }
    },
    gameboy: {
      label: 'GameBoy DMG',
      swatch: '#9B2242',
      gear: {
        deck: '#8B8E88', base: '#62655F', autoBase: true, caseStyle: 'solid', deck2: '#A0A39D',
        underglow: false, underglowColor: '#8BAC0F',
        key: '#D6D4C8', modKey: '#A6A49A', accent: '#9B2242', spaceKey: '#9B2242', arrowKey: '#303437',
        keyRadius: 'classic', legendMode: 'classic', legendColor: '#2c2e30',
        rgbMode: 'off', rgbColor: '#8BAC0F', pressGlowColor: '#8BAC0F', perKey: {},
        mouseShape: 'compact', mouseBody: '#D6D4C8', mouseButtons: '#B9B7AC', mouseBorder: '#36393D', wheel: '#9B2242',
        mouseGrip: false, mouseGripColor: '#6d706a', mouseRgb: 'none', mouseRgbColor: '#8BAC0F'
      }
    }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  const DEFAULT_CAT_STYLE = {
    // Eyes
    eyePreset: '',
    eyeColor: '#C8F542',
    oddEyes: false,
    rightEyeColor: '#5CB6FF',
    eyeSparkle: false,

    // Frame & Proportions
    bodyBuild: 'standard', // 'standard' | 'sleek' | 'breed'
    bodyWidth: 1.0,
    headScale: 1.0,
    cheekFullness: 1.0,
    neckWidth: 1.0,
    earSize: 1.0,
    earBaseWidth: 1.0,
    earPointiness: 1.0,
    tailLength: 1.0,
    tailThickness: 1.0,

    // Multi-Zone Fur Palette (active when customCoat === true)
    customCoat: false,
    furColor: '#232226',
    autoShade: true,
    bodyShadeColor: '#19181C',
    matchEarOuter: true,
    earOuterColor: '#232226',
    earInnerColor: '#E8A5AE',
    matchLegs: true,
    legsColor: '#232226',
    pawColor: '#F7F6F0',
    matchTail: true,
    tailColor: '#232226',
    hasTailTip: false,
    tailTipColor: '#F7F6F0',
    noseColor: '#E88B98',
    autoFaceLines: true,
    mouthColor: '#7A685E',
    whiskerColor: '#D8DDE3',

    // Composable Native 2.5D Coat Markings & Patterns (when customCoat === true)
    facePattern: 'none', // 'none' | 'blaze' | 'muzzle' | 'pointMask' | 'ragdollMask' | 'calicoHead' | 'leftPatch' | 'rightPatch'
    facePatternColor: '#FAF5EC',
    patch2Color: '#2E2724',
    bodyPattern: 'none', // 'none' | 'whiteBelly' | 'calicoSpots' | 'saddle' | 'cowSpots'
    bodyPatternColor: '#FAF5EC',
    tabbyFace: 'none', // 'none' | 'soft' | 'bold'
    tabbyBody: 'none', // 'none' | 'sides' | 'full'
    tailRings: false,
    earTips: false,
    earTipColor: '#2E2724',
    stripeColor: '#6B4C35',
    stripeAlpha: 0.65,

    // Face Blush & Accessories
    blush: 'none',
    blushColor: '#FF8FA3',
    neckItem: 'none',
    neckColor: '#E11D48',
    bellColor: '#FACC15',
    headItem: 'none',
    headItemColor: '#F59E0B',
    eyewear: 'none',
    eyewearColor: '#242429'
  };

  const EYE_PRESETS = [
    ['', 'Auto (Breed)', 'linear-gradient(135deg,#c9f24a,#5bb8ff)'],
    ['neonChartreuse', 'Neon Green', '#c8f542'],
    ['siameseBlue', 'Siamese Blue', '#5cb6ff'],
    ['warmAmber', 'Warm Amber', '#f0a23b'],
    ['softAmber', 'Soft Amber', '#dfb46c'],
    ['referenceHazel', 'Hazel', '#a9975a'],
    ['iceCyan', 'Ice Cyan', '#7de7f0'],
    ['custom', 'Custom Color', 'conic-gradient(#f43f5e,#f59e0b,#22c55e,#38bdf8,#a855f7,#f43f5e)']
  ];

  const VALID_EYE_PRESET_IDS = EYE_PRESETS.map((e) => e[0]);

  const CAT_PRESETS = {
    natural: {
      label: 'Natural',
      swatch: '#e69447',
      style: {
        eyePreset: '', eyeSparkle: false, oddEyes: false,
        bodyBuild: 'standard', bodyWidth: 1.0, headScale: 1.0, cheekFullness: 1.0, neckWidth: 1.0,
        earSize: 1.0, earBaseWidth: 1.0, earPointiness: 1.0, tailLength: 1.0, tailThickness: 1.0,
        customCoat: false, blush: 'none', neckItem: 'none', headItem: 'none', eyewear: 'none'
      }
    },
    calicoCustom: {
      label: 'Dream Calico',
      swatch: '#E08C45',
      style: {
        eyePreset: 'warmAmber', eyeSparkle: true, oddEyes: false,
        bodyWidth: 1.08, cheekFullness: 1.10,
        customCoat: true,
        furColor: '#FAF5EC', autoShade: true,
        matchEarOuter: false, earOuterColor: '#E08C45', earInnerColor: '#F4BEB8',
        matchLegs: true, pawColor: '#FFFFFF',
        matchTail: false, tailColor: '#2E2724', hasTailTip: true, tailTipColor: '#E08C45',
        noseColor: '#E69196', autoFaceLines: true,
        facePattern: 'calicoHead', facePatternColor: '#E08C45', patch2Color: '#2E2724',
        bodyPattern: 'calicoSpots', bodyPatternColor: '#FAF5EC',
        tabbyFace: 'none', tabbyBody: 'none', tailRings: false, earTips: false,
        blush: 'soft', blushColor: '#FF9AA2',
        neckItem: 'collar', neckColor: '#E11D48', bellColor: '#FACC15',
        headItem: 'none', eyewear: 'none'
      }
    },
    sakuraTabby: {
      label: 'Sakura Tabby',
      swatch: '#F472B6',
      style: {
        eyePreset: 'custom', eyeColor: '#F472B6', eyeSparkle: true, oddEyes: false,
        customCoat: true,
        furColor: '#FBE4EE', autoShade: true,
        matchEarOuter: false, earOuterColor: '#F497B8', earInnerColor: '#FFD6E5',
        matchLegs: true, pawColor: '#FFFFFF',
        matchTail: false, tailColor: '#F497B8', hasTailTip: true, tailTipColor: '#FFFFFF',
        noseColor: '#FB7185', autoFaceLines: true,
        facePattern: 'muzzle', facePatternColor: '#FFFFFF',
        bodyPattern: 'whiteBelly', bodyPatternColor: '#FFFFFF',
        tabbyFace: 'soft', tabbyBody: 'sides', tailRings: true, earTips: false,
        stripeColor: '#D96B96', stripeAlpha: 0.62,
        blush: 'anime', blushColor: '#FB7185',
        neckItem: 'scarf', neckColor: '#EC4899',
        headItem: 'bow', headItemColor: '#EC4899', eyewear: 'none'
      }
    },
    midnightGalaxy: {
      label: 'Midnight Odd-Eye',
      swatch: '#6366F1',
      style: {
        eyePreset: 'custom', eyeColor: '#5CB6FF', oddEyes: true, rightEyeColor: '#FBBF24', eyeSparkle: true,
        customCoat: true,
        furColor: '#1E1E26', autoShade: true,
        matchEarOuter: true, earInnerColor: '#6D687D',
        matchLegs: true, pawColor: '#F3F4F8',
        matchTail: true, hasTailTip: true, tailTipColor: '#F3F4F8',
        noseColor: '#4B4453', autoFaceLines: true,
        facePattern: 'none', bodyPattern: 'whiteBelly', bodyPatternColor: '#F3F4F8',
        tabbyFace: 'none', tabbyBody: 'none', tailRings: false, earTips: true, earTipColor: '#6366F1',
        blush: 'none',
        neckItem: 'collar', neckColor: '#6366F1', bellColor: '#FDE047',
        headItem: 'halo', headItemColor: '#FDE047', eyewear: 'none'
      }
    },
    tuxedoRoyal: {
      label: 'Royal Tuxedo',
      swatch: '#F59E0B',
      style: {
        eyePreset: 'warmAmber', eyeSparkle: true, oddEyes: false,
        customCoat: true,
        furColor: '#1F2026', autoShade: true,
        matchEarOuter: true, earInnerColor: '#5C4B51',
        matchLegs: true, pawColor: '#FAF7F1',
        matchTail: true, hasTailTip: true, tailTipColor: '#FAF7F1',
        noseColor: '#E58D99', autoFaceLines: true,
        facePattern: 'blaze', facePatternColor: '#FAF7F1',
        bodyPattern: 'whiteBelly', bodyPatternColor: '#FAF7F1',
        tabbyFace: 'none', tabbyBody: 'none', tailRings: false, earTips: false,
        blush: 'soft', blushColor: '#FF8FA3',
        neckItem: 'bowtie', neckColor: '#B91C1C', bellColor: '#FACC15',
        headItem: 'crown', headItemColor: '#F59E0B', eyewear: 'none'
      }
    },
    lofiGamer: {
      label: 'Lo-Fi Gamer',
      swatch: '#38BDF8',
      style: {
        eyePreset: 'iceCyan', eyeSparkle: false, oddEyes: false,
        customCoat: false,
        blush: 'none',
        neckItem: 'collar', neckColor: '#1E293B', bellColor: '#38BDF8',
        headItem: 'headphones', headItemColor: '#38BDF8',
        eyewear: 'round', eyewearColor: '#242429'
      }
    },
    matchaSprout: {
      label: 'Matcha Chonk',
      swatch: '#4ADE80',
      style: {
        eyePreset: 'neonChartreuse', eyeSparkle: true, oddEyes: false,
        bodyWidth: 1.15, cheekFullness: 1.16, tailThickness: 1.20,
        customCoat: true,
        furColor: '#A7D7A2', autoShade: true,
        matchEarOuter: false, earOuterColor: '#699E65', earInnerColor: '#F2E7D8',
        matchLegs: false, legsColor: '#8EC48A', pawColor: '#FAF8F2',
        matchTail: false, tailColor: '#699E65', hasTailTip: true, tailTipColor: '#FAF8F2',
        noseColor: '#E58B94', autoFaceLines: true,
        facePattern: 'muzzle', facePatternColor: '#FAF8F2',
        bodyPattern: 'whiteBelly', bodyPatternColor: '#FAF8F2',
        tabbyFace: 'soft', tabbyBody: 'sides', tailRings: true, earTips: false,
        stripeColor: '#4E7D4A', stripeAlpha: 0.58,
        blush: 'soft', blushColor: '#FCA5A5',
        neckItem: 'bandana', neckColor: '#15803D',
        headItem: 'sprout', headItemColor: '#4ADE80', eyewear: 'none'
      }
    },
    creamPoint: {
      label: 'Latte Point',
      swatch: '#8B6249',
      style: {
        eyePreset: 'siameseBlue', eyeSparkle: true, oddEyes: false,
        bodyBuild: 'standard', cheekFullness: 1.06,
        customCoat: true,
        furColor: '#F7EFE3', autoShade: true,
        matchEarOuter: false, earOuterColor: '#5C4133', earInnerColor: '#8B6B5C',
        matchLegs: false, legsColor: '#5C4133', pawColor: '#422D22',
        matchTail: false, tailColor: '#5C4133', hasTailTip: false,
        noseColor: '#3A261E', autoFaceLines: true,
        facePattern: 'pointMask', facePatternColor: '#4D3528',
        bodyPattern: 'none', tabbyFace: 'none', tabbyBody: 'none', tailRings: false, earTips: false,
        blush: 'soft', blushColor: '#F4A29E',
        neckItem: 'bowtie', neckColor: '#92400E', bellColor: '#FDE047',
        headItem: 'beret', headItemColor: '#92400E', eyewear: 'none'
      }
    }
  };

  const UI_THEMES = {
    cream: {
      id: 'cream',
      label: 'Cream Light',
      mode: 'light',
      swatch: '#f59e0b',
      preview: ['#fffefb', '#eae3d8', '#f59e0b'],
      vars: {
        '--bg-a': '#fffefb',
        '--bg-b': '#f4efe8',
        '--bg-c': '#eae3d8',
        '--ink': '#26221e',
        '--ink-soft': '#6f675e',
        '--card': 'rgba(255, 254, 252, 0.82)',
        '--card-strong': 'rgba(255, 255, 255, 0.94)',
        '--menu-bg': 'rgba(255, 254, 252, 0.97)',
        '--border': 'rgba(90, 78, 62, 0.14)',
        '--border-strong': 'rgba(90, 78, 62, 0.24)',
        '--accent': '#f59e0b',
        '--accent-ink': '#1e1606',
        '--accent-text': '#92400e',
        '--accent-soft': 'rgba(245, 158, 11, 0.16)',
        '--danger': '#dc2626',
        '--danger-soft': 'rgba(220, 38, 38, 0.12)',
        '--shadow': '0 8px 26px rgba(60, 48, 34, 0.08), 0 1px 3px rgba(60, 48, 34, 0.05)',
        '--shadow-lift': '0 14px 34px rgba(60, 48, 34, 0.14), 0 2px 6px rgba(60, 48, 34, 0.08)',
        '--key-face': '#f7f4ee',
        '--key-border': 'rgba(90, 78, 62, 0.22)',
        '--key-shadow': '0 2px 0 rgba(90, 78, 62, 0.16)',
        '--glow': 'rgba(245, 158, 11, 0.55)',
        '--hover-bg': 'rgba(44, 40, 36, 0.06)'
      }
    },
    dusk: {
      id: 'dusk',
      label: 'Dusk Slate',
      mode: 'dark',
      swatch: '#434959',
      preview: ['#434959', '#242833', '#f59e0b'],
      vars: {
        '--bg-a': '#434959',
        '--bg-b': '#323745',
        '--bg-c': '#242833',
        '--ink': '#f3f5fa',
        '--ink-soft': '#b3bcd0',
        '--card': 'rgba(24, 27, 36, 0.78)',
        '--card-strong': 'rgba(33, 37, 49, 0.92)',
        '--menu-bg': 'rgba(26, 30, 40, 0.97)',
        '--border': 'rgba(255, 255, 255, 0.11)',
        '--border-strong': 'rgba(255, 255, 255, 0.20)',
        '--accent': '#f59e0b',
        '--accent-ink': '#1a1304',
        '--accent-text': '#fcd34d',
        '--accent-soft': 'rgba(245, 158, 11, 0.20)',
        '--danger': '#fda4af',
        '--danger-soft': 'rgba(244, 63, 94, 0.18)',
        '--shadow': '0 12px 32px rgba(8, 10, 16, 0.36), 0 1px 3px rgba(0, 0, 0, 0.24)',
        '--shadow-lift': '0 16px 38px rgba(0, 0, 0, 0.46), 0 2px 8px rgba(0, 0, 0, 0.30)',
        '--key-face': '#383e4e',
        '--key-border': 'rgba(0, 0, 0, 0.40)',
        '--key-shadow': '0 2px 0 rgba(0, 0, 0, 0.38)',
        '--glow': 'rgba(245, 158, 11, 0.65)',
        '--hover-bg': 'rgba(255, 255, 255, 0.09)'
      }
    },
    sakura: {
      id: 'sakura',
      label: 'Sakura Blossom',
      mode: 'light',
      swatch: '#ec4899',
      preview: ['#fff5f8', '#f8dbe5', '#ec4899'],
      vars: {
        '--bg-a': '#fff8fa',
        '--bg-b': '#fcebf1',
        '--bg-c': '#f5dae4',
        '--ink': '#361a26',
        '--ink-soft': '#7d4d61',
        '--card': 'rgba(255, 250, 252, 0.84)',
        '--card-strong': 'rgba(255, 255, 255, 0.95)',
        '--menu-bg': 'rgba(255, 249, 252, 0.98)',
        '--border': 'rgba(190, 64, 118, 0.16)',
        '--border-strong': 'rgba(190, 64, 118, 0.28)',
        '--accent': '#ec4899',
        '--accent-ink': '#ffffff',
        '--accent-text': '#be185d',
        '--accent-soft': 'rgba(236, 72, 153, 0.14)',
        '--danger': '#e11d48',
        '--danger-soft': 'rgba(225, 29, 72, 0.12)',
        '--shadow': '0 8px 26px rgba(131, 24, 67, 0.08), 0 1px 3px rgba(131, 24, 67, 0.05)',
        '--shadow-lift': '0 14px 34px rgba(131, 24, 67, 0.14), 0 2px 6px rgba(131, 24, 67, 0.08)',
        '--key-face': '#fff2f6',
        '--key-border': 'rgba(190, 64, 118, 0.22)',
        '--key-shadow': '0 2px 0 rgba(190, 64, 118, 0.16)',
        '--glow': 'rgba(236, 72, 153, 0.45)',
        '--hover-bg': 'rgba(190, 64, 118, 0.07)'
      }
    },
    matcha: {
      id: 'matcha',
      label: 'Matcha Mint',
      mode: 'light',
      swatch: '#16a34a',
      preview: ['#f7fbf5', '#dcebdc', '#16a34a'],
      vars: {
        '--bg-a': '#f8fcf6',
        '--bg-b': '#ebf4e8',
        '--bg-c': '#dcebd8',
        '--ink': '#1a2b1e',
        '--ink-soft': '#4d6b54',
        '--card': 'rgba(250, 254, 248, 0.84)',
        '--card-strong': 'rgba(255, 255, 255, 0.95)',
        '--menu-bg': 'rgba(249, 253, 247, 0.98)',
        '--border': 'rgba(34, 94, 52, 0.15)',
        '--border-strong': 'rgba(34, 94, 52, 0.26)',
        '--accent': '#16a34a',
        '--accent-ink': '#ffffff',
        '--accent-text': '#15803d',
        '--accent-soft': 'rgba(22, 163, 74, 0.15)',
        '--danger': '#dc2626',
        '--danger-soft': 'rgba(220, 38, 38, 0.12)',
        '--shadow': '0 8px 26px rgba(20, 60, 32, 0.08), 0 1px 3px rgba(20, 60, 32, 0.05)',
        '--shadow-lift': '0 14px 34px rgba(20, 60, 32, 0.14), 0 2px 6px rgba(20, 60, 32, 0.08)',
        '--key-face': '#f1f7ee',
        '--key-border': 'rgba(34, 94, 52, 0.22)',
        '--key-shadow': '0 2px 0 rgba(34, 94, 52, 0.16)',
        '--glow': 'rgba(22, 163, 74, 0.45)',
        '--hover-bg': 'rgba(34, 94, 52, 0.07)'
      }
    },
    sky: {
      id: 'sky',
      label: 'Cloud Sky',
      mode: 'light',
      swatch: '#0284c7',
      preview: ['#f5faff', '#dcebfb', '#0284c7'],
      vars: {
        '--bg-a': '#f7fbff',
        '--bg-b': '#eaf3fc',
        '--bg-c': '#dbeaf8',
        '--ink': '#13263a',
        '--ink-soft': '#4a6682',
        '--card': 'rgba(249, 252, 255, 0.84)',
        '--card-strong': 'rgba(255, 255, 255, 0.95)',
        '--menu-bg': 'rgba(248, 252, 255, 0.98)',
        '--border': 'rgba(14, 94, 158, 0.15)',
        '--border-strong': 'rgba(14, 94, 158, 0.26)',
        '--accent': '#0284c7',
        '--accent-ink': '#ffffff',
        '--accent-text': '#0369a1',
        '--accent-soft': 'rgba(2, 132, 199, 0.15)',
        '--danger': '#e11d48',
        '--danger-soft': 'rgba(225, 29, 72, 0.12)',
        '--shadow': '0 8px 26px rgba(15, 55, 95, 0.08), 0 1px 3px rgba(15, 55, 95, 0.05)',
        '--shadow-lift': '0 14px 34px rgba(15, 55, 95, 0.14), 0 2px 6px rgba(15, 55, 95, 0.08)',
        '--key-face': '#eef6fd',
        '--key-border': 'rgba(14, 94, 158, 0.22)',
        '--key-shadow': '0 2px 0 rgba(14, 94, 158, 0.16)',
        '--glow': 'rgba(2, 132, 199, 0.45)',
        '--hover-bg': 'rgba(14, 94, 158, 0.07)'
      }
    },
    midnight: {
      id: 'midnight',
      label: 'Midnight Neon',
      mode: 'dark',
      swatch: '#38bdf8',
      preview: ['#182034', '#0b0f1b', '#38bdf8'],
      vars: {
        '--bg-a': '#1b243b',
        '--bg-b': '#121828',
        '--bg-c': '#0a0e18',
        '--ink': '#eef4ff',
        '--ink-soft': '#9db0d1',
        '--card': 'rgba(16, 22, 36, 0.84)',
        '--card-strong': 'rgba(24, 33, 52, 0.94)',
        '--menu-bg': 'rgba(18, 25, 41, 0.98)',
        '--border': 'rgba(148, 197, 255, 0.14)',
        '--border-strong': 'rgba(148, 197, 255, 0.25)',
        '--accent': '#38bdf8',
        '--accent-ink': '#071b29',
        '--accent-text': '#7dd3fc',
        '--accent-soft': 'rgba(56, 189, 248, 0.18)',
        '--danger': '#fb7185',
        '--danger-soft': 'rgba(251, 113, 133, 0.18)',
        '--shadow': '0 12px 32px rgba(3, 6, 14, 0.48), 0 1px 3px rgba(0, 0, 0, 0.32)',
        '--shadow-lift': '0 16px 38px rgba(0, 0, 0, 0.56), 0 2px 8px rgba(0, 0, 0, 0.36)',
        '--key-face': '#232e47',
        '--key-border': 'rgba(0, 0, 0, 0.45)',
        '--key-shadow': '0 2px 0 rgba(0, 0, 0, 0.42)',
        '--glow': 'rgba(56, 189, 248, 0.62)',
        '--hover-bg': 'rgba(148, 197, 255, 0.10)'
      }
    },
    lavender: {
      id: 'lavender',
      label: 'Lavender Night',
      mode: 'dark',
      swatch: '#c084fc',
      preview: ['#33294d', '#1c162d', '#c084fc'],
      vars: {
        '--bg-a': '#362c52',
        '--bg-b': '#271f3d',
        '--bg-c': '#1a142a',
        '--ink': '#f5f0ff',
        '--ink-soft': '#c2b5df',
        '--card': 'rgba(30, 23, 47, 0.82)',
        '--card-strong': 'rgba(42, 33, 66, 0.94)',
        '--menu-bg': 'rgba(32, 24, 52, 0.98)',
        '--border': 'rgba(216, 180, 254, 0.15)',
        '--border-strong': 'rgba(216, 180, 254, 0.26)',
        '--accent': '#c084fc',
        '--accent-ink': '#1c0c2e',
        '--accent-text': '#e9d5ff',
        '--accent-soft': 'rgba(192, 132, 252, 0.20)',
        '--danger': '#fda4af',
        '--danger-soft': 'rgba(244, 63, 94, 0.18)',
        '--shadow': '0 12px 32px rgba(10, 6, 20, 0.45), 0 1px 3px rgba(0, 0, 0, 0.28)',
        '--shadow-lift': '0 16px 38px rgba(8, 4, 16, 0.55), 0 2px 8px rgba(0, 0, 0, 0.34)',
        '--key-face': '#3b3059',
        '--key-border': 'rgba(0, 0, 0, 0.44)',
        '--key-shadow': '0 2px 0 rgba(0, 0, 0, 0.42)',
        '--glow': 'rgba(192, 132, 252, 0.62)',
        '--hover-bg': 'rgba(233, 213, 255, 0.10)'
      }
    },
    espresso: {
      id: 'espresso',
      label: 'Mocha Espresso',
      mode: 'dark',
      swatch: '#fb923c',
      preview: ['#3d3028', '#221a15', '#fb923c'],
      vars: {
        '--bg-a': '#40322a',
        '--bg-b': '#2e241e',
        '--bg-c': '#1f1713',
        '--ink': '#faf3ec',
        '--ink-soft': '#cbb9aa',
        '--card': 'rgba(34, 26, 21, 0.84)',
        '--card-strong': 'rgba(48, 37, 30, 0.94)',
        '--menu-bg': 'rgba(37, 28, 23, 0.98)',
        '--border': 'rgba(255, 224, 198, 0.13)',
        '--border-strong': 'rgba(255, 224, 198, 0.24)',
        '--accent': '#fb923c',
        '--accent-ink': '#261204',
        '--accent-text': '#fdba74',
        '--accent-soft': 'rgba(251, 146, 60, 0.20)',
        '--danger': '#fda4af',
        '--danger-soft': 'rgba(244, 63, 94, 0.18)',
        '--shadow': '0 12px 32px rgba(10, 6, 4, 0.46), 0 1px 3px rgba(0, 0, 0, 0.28)',
        '--shadow-lift': '0 16px 38px rgba(8, 4, 2, 0.56), 0 2px 8px rgba(0, 0, 0, 0.34)',
        '--key-face': '#44352b',
        '--key-border': 'rgba(0, 0, 0, 0.44)',
        '--key-shadow': '0 2px 0 rgba(0, 0, 0, 0.42)',
        '--glow': 'rgba(251, 146, 60, 0.62)',
        '--hover-bg': 'rgba(255, 230, 210, 0.09)'
      }
    },
    peach: {
      id: 'peach',
      label: 'Peach Cream',
      mode: 'light',
      swatch: '#ea580c',
      preview: ['#fff8f3', '#f8dfd0', '#ea580c'],
      vars: {
        '--bg-a': '#fff9f5',
        '--bg-b': '#fcece2',
        '--bg-c': '#f6dac8',
        '--ink': '#341e12',
        '--ink-soft': '#7d5642',
        '--card': 'rgba(255, 250, 246, 0.85)',
        '--card-strong': 'rgba(255, 255, 255, 0.95)',
        '--menu-bg': 'rgba(255, 250, 247, 0.98)',
        '--border': 'rgba(180, 83, 35, 0.16)',
        '--border-strong': 'rgba(180, 83, 35, 0.28)',
        '--accent': '#ea580c',
        '--accent-ink': '#ffffff',
        '--accent-text': '#c2410c',
        '--accent-soft': 'rgba(234, 88, 12, 0.15)',
        '--danger': '#dc2626',
        '--danger-soft': 'rgba(220, 38, 38, 0.12)',
        '--shadow': '0 8px 26px rgba(120, 50, 15, 0.08), 0 1px 3px rgba(120, 50, 15, 0.05)',
        '--shadow-lift': '0 14px 34px rgba(120, 50, 15, 0.14), 0 2px 6px rgba(120, 50, 15, 0.08)',
        '--key-face': '#fdf2ea',
        '--key-border': 'rgba(180, 83, 35, 0.22)',
        '--key-shadow': '0 2px 0 rgba(180, 83, 35, 0.16)',
        '--glow': 'rgba(234, 88, 12, 0.45)',
        '--hover-bg': 'rgba(180, 83, 35, 0.07)'
      }
    },
    forest: {
      id: 'forest',
      label: 'Deep Forest',
      mode: 'dark',
      swatch: '#34d399',
      preview: ['#21362c', '#101b16', '#34d399'],
      vars: {
        '--bg-a': '#22382e',
        '--bg-b': '#182820',
        '--bg-c': '#0f1a15',
        '--ink': '#ecfdf5',
        '--ink-soft': '#a7d1be',
        '--card': 'rgba(16, 31, 24, 0.84)',
        '--card-strong': 'rgba(24, 45, 35, 0.94)',
        '--menu-bg': 'rgba(18, 34, 26, 0.98)',
        '--border': 'rgba(110, 231, 183, 0.14)',
        '--border-strong': 'rgba(110, 231, 183, 0.25)',
        '--accent': '#34d399',
        '--accent-ink': '#042419',
        '--accent-text': '#6ee7b7',
        '--accent-soft': 'rgba(52, 211, 153, 0.20)',
        '--danger': '#fda4af',
        '--danger-soft': 'rgba(244, 63, 94, 0.18)',
        '--shadow': '0 12px 32px rgba(4, 12, 8, 0.48), 0 1px 3px rgba(0, 0, 0, 0.30)',
        '--shadow-lift': '0 16px 38px rgba(3, 9, 6, 0.56), 0 2px 8px rgba(0, 0, 0, 0.34)',
        '--key-face': '#233c30',
        '--key-border': 'rgba(0, 0, 0, 0.44)',
        '--key-shadow': '0 2px 0 rgba(0, 0, 0, 0.42)',
        '--glow': 'rgba(52, 211, 153, 0.62)',
        '--hover-bg': 'rgba(110, 231, 183, 0.09)'
      }
    }
  };

  function resolveUiThemeId(cfg) {
    if (cfg && cfg.uiTheme && UI_THEMES[cfg.uiTheme]) return cfg.uiTheme;
    return cfg && cfg.theme === 'dark' ? 'dusk' : 'cream';
  }

  function applyUiTheme(doc, themeId) {
    const th = UI_THEMES[themeId] || UI_THEMES.cream;
    if (!doc) return th;
    const root = doc.documentElement;
    if (root) {
      root.dataset.theme = th.mode;
      root.dataset.uiTheme = th.id;
      if (root.style && typeof root.style.setProperty === 'function') {
        for (const [k, v] of Object.entries(th.vars)) root.style.setProperty(k, v);
      }
    }
    if (doc.body) {
      if (typeof doc.body.removeAttribute === 'function') doc.body.removeAttribute('data-theme');
      else if (doc.body.dataset) delete doc.body.dataset.theme;
      if (doc.body.dataset) doc.body.dataset.uiTheme = th.id;
    }
    return th;
  }

  function clampNum(v, lo, hi, fallback) {
    const n = typeof v === 'number' && isFinite(v) ? v : Number(v);
    return isFinite(n) ? clamp(n, lo, hi) : fallback;
  }

  const VALID_FACE_PATTERNS = ['none', 'blaze', 'muzzle', 'pointMask', 'ragdollMask', 'calicoHead', 'leftPatch', 'rightPatch'];
  const VALID_BODY_PATTERNS = ['none', 'whiteBelly', 'calicoSpots', 'saddle', 'cowSpots'];

  function normalizeCatStyle(raw, legacyEyes) {
    const src = raw && typeof raw === 'object' ? raw : {};
    let eyePreset = VALID_EYE_PRESET_IDS.includes(src.eyePreset) ? src.eyePreset : '';
    if (!src.eyePreset && typeof legacyEyes === 'string' && VALID_EYE_PRESET_IDS.includes(legacyEyes)) {
      eyePreset = legacyEyes;
    }
    const furColor = validHex(src.furColor, DEFAULT_CAT_STYLE.furColor);
    const autoShade = src.autoShade !== false;
    const matchEarOuter = src.matchEarOuter !== false;
    const matchLegs = src.matchLegs !== false;
    const matchTail = src.matchTail !== false;
    return {
      eyePreset,
      eyeColor: validHex(src.eyeColor, DEFAULT_CAT_STYLE.eyeColor),
      oddEyes: !!src.oddEyes,
      rightEyeColor: validHex(src.rightEyeColor, DEFAULT_CAT_STYLE.rightEyeColor),
      eyeSparkle: !!src.eyeSparkle,

      bodyBuild: ['standard', 'sleek', 'breed'].includes(src.bodyBuild) ? src.bodyBuild : 'standard',
      bodyWidth: clampNum(src.bodyWidth, 0.85, 1.35, 1.0),
      headScale: clampNum(src.headScale, 0.90, 1.15, 1.0),
      cheekFullness: clampNum(src.cheekFullness, 0.85, 1.25, 1.0),
      neckWidth: clampNum(src.neckWidth, 0.65, 1.40, 1.0),
      earSize: clampNum(src.earSize, 0.80, 1.25, 1.0),
      earBaseWidth: clampNum(src.earBaseWidth, 0.65, 1.40, 1.0),
      earPointiness: clampNum(src.earPointiness, 0.50, 1.50, 1.0),
      tailLength: clampNum(src.tailLength, 0.70, 1.30, 1.0),
      tailThickness: clampNum(src.tailThickness, 0.70, 1.45, 1.0),

      customCoat: !!src.customCoat,
      furColor,
      autoShade,
      bodyShadeColor: autoShade ? darkenHex(furColor, 0.82) : validHex(src.bodyShadeColor, darkenHex(furColor, 0.82)),
      matchEarOuter,
      earOuterColor: matchEarOuter ? furColor : validHex(src.earOuterColor, furColor),
      earInnerColor: validHex(src.earInnerColor, DEFAULT_CAT_STYLE.earInnerColor),
      matchLegs,
      legsColor: matchLegs ? furColor : validHex(src.legsColor, furColor),
      pawColor: validHex(src.pawColor, DEFAULT_CAT_STYLE.pawColor),
      matchTail,
      tailColor: matchTail ? furColor : validHex(src.tailColor, furColor),
      hasTailTip: !!src.hasTailTip,
      tailTipColor: validHex(src.tailTipColor, DEFAULT_CAT_STYLE.tailTipColor),
      noseColor: validHex(src.noseColor, DEFAULT_CAT_STYLE.noseColor),
      autoFaceLines: src.autoFaceLines !== false,
      mouthColor: validHex(src.mouthColor, DEFAULT_CAT_STYLE.mouthColor),
      whiskerColor: validHex(src.whiskerColor, DEFAULT_CAT_STYLE.whiskerColor),

      facePattern: VALID_FACE_PATTERNS.includes(src.facePattern) ? src.facePattern : 'none',
      facePatternColor: validHex(src.facePatternColor, DEFAULT_CAT_STYLE.facePatternColor),
      patch2Color: validHex(src.patch2Color, DEFAULT_CAT_STYLE.patch2Color),
      bodyPattern: VALID_BODY_PATTERNS.includes(src.bodyPattern) ? src.bodyPattern : 'none',
      bodyPatternColor: validHex(src.bodyPatternColor, DEFAULT_CAT_STYLE.bodyPatternColor),
      tabbyFace: ['none', 'soft', 'bold'].includes(src.tabbyFace) ? src.tabbyFace : 'none',
      tabbyBody: ['none', 'sides', 'full'].includes(src.tabbyBody) ? src.tabbyBody : 'none',
      tailRings: !!src.tailRings,
      earTips: !!src.earTips,
      earTipColor: validHex(src.earTipColor, DEFAULT_CAT_STYLE.earTipColor),
      stripeColor: validHex(src.stripeColor, DEFAULT_CAT_STYLE.stripeColor),
      stripeAlpha: clampNum(src.stripeAlpha, 0.20, 1.0, 0.65),

      blush: ['none', 'soft', 'anime'].includes(src.blush) ? src.blush : 'none',
      blushColor: validHex(src.blushColor, DEFAULT_CAT_STYLE.blushColor),
      neckItem: ['none', 'collar', 'bowtie', 'scarf', 'bandana'].includes(src.neckItem) ? src.neckItem : 'none',
      neckColor: validHex(src.neckColor, DEFAULT_CAT_STYLE.neckColor),
      bellColor: validHex(src.bellColor, DEFAULT_CAT_STYLE.bellColor),
      headItem: ['none', 'crown', 'beret', 'sprout', 'headphones', 'bow', 'halo'].includes(src.headItem) ? src.headItem : 'none',
      headItemColor: validHex(src.headItemColor, DEFAULT_CAT_STYLE.headItemColor),
      eyewear: ['none', 'round', 'sunglasses', 'pixel'].includes(src.eyewear) ? src.eyewear : 'none',
      eyewearColor: validHex(src.eyewearColor, DEFAULT_CAT_STYLE.eyewearColor)
    };
  }

  function unitColorToHex(c, fallback) {
    if (!c || typeof c.r !== 'number') return fallback;
    const h = (n) => clamp(Math.round(n * 255), 0, 255).toString(16).padStart(2, '0').toUpperCase();
    return '#' + h(c.r) + h(c.g) + h(c.b);
  }

  function extractCoatFromSkin(baseSkin) {
    const pal = (baseSkin && baseSkin.palette) || {};
    const furColor = unitColorToHex(pal.body, '#232226');
    const bodyShadeColor = unitColorToHex(pal.bodyShade, darkenHex(furColor, 0.82));
    const earOuterColor = unitColorToHex(pal.earOuter, furColor);
    const legsColor = unitColorToHex(pal.legs, furColor);
    const tailColor = unitColorToHex(pal.tail, furColor);
    const hasTailTip = !!pal.tailTip;
    return {
      furColor,
      autoShade: !pal.bodyShade || bodyShadeColor.toUpperCase() === darkenHex(furColor, 0.82).toUpperCase(),
      bodyShadeColor,
      matchEarOuter: earOuterColor.toUpperCase() === furColor.toUpperCase(),
      earOuterColor,
      earInnerColor: unitColorToHex(pal.earInner, '#E8A5AE'),
      matchLegs: legsColor.toUpperCase() === furColor.toUpperCase(),
      legsColor,
      pawColor: unitColorToHex(pal.paws, '#F7F6F0'),
      matchTail: tailColor.toUpperCase() === furColor.toUpperCase(),
      tailColor,
      hasTailTip,
      tailTipColor: unitColorToHex(pal.tailTip, '#F7F6F0'),
      noseColor: unitColorToHex(pal.nose, '#E88B98'),
      autoFaceLines: !pal.mouth,
      mouthColor: unitColorToHex(pal.mouth, '#7A685E'),
      whiskerColor: unitColorToHex(pal.whiskers, '#D8DDE3'),
      facePattern: pal.points ? 'pointMask' : 'none',
      facePatternColor: pal.points ? unitColorToHex(pal.points, '#35261F') : '#FAF5EC'
    };
  }

  function getExtraNormalSkins(Spec) {
    if (!Spec) return [];
    const out = [];
    const sh = (Spec.OFFICIAL_TEMPLATES || []).find((t) => t && t.id === 'shorthair' && t.fallback);
    if (sh) {
      out.push({
        id: 'shorthair',
        labelEn: 'Silver Tabby',
        eyeTheme: 'warmAmber',
        swatch: '#C2C5C1',
        skin: sh.fallback
      });
    }
    const extraMeta = {
      tuxedo: { labelEn: 'Tuxedo', eyeTheme: 'warmAmber', swatch: '#22242A' },
      calico: { labelEn: 'Calico', eyeTheme: 'neonChartreuse', swatch: '#E08C45' },
      britishBlue: { labelEn: 'British Blue', eyeTheme: 'warmAmber', swatch: '#747D88' },
      ragdoll: { labelEn: 'Ragdoll', eyeTheme: 'siameseBlue', swatch: '#EAE0D2' }
    };
    for (const p of Spec.EXTRA_PRESETS || []) {
      const meta = p && p.spec && extraMeta[p.id];
      if (!meta) continue;
      out.push({
        id: p.id,
        labelEn: meta.labelEn,
        eyeTheme: meta.eyeTheme,
        swatch: meta.swatch,
        skin: p.spec
      });
    }
    return out;
  }

  function buildBodyTabbyMarks(color, alpha, full) {
    const c = color || '#6B4C35';
    const a = clampNum(alpha, 0.2, 1.0, 0.65);
    const wMain = full ? 4.2 : 3.2;
    const marks = [
      { space: 'body', kind: 'stroke', color: c, alpha: a, width: wMain, points: [[-53, -64], [-40, -58], [-27, -53]] },
      { space: 'body', kind: 'stroke', color: c, alpha: a, width: wMain, points: [[-54, -46], [-39, -41], [-24, -37]] },
      { space: 'body', kind: 'stroke', color: c, alpha: a * 0.9, width: wMain * 0.92, points: [[-52, -26], [-39, -20], [-27, -14]] },
      { space: 'body', kind: 'stroke', color: c, alpha: a, width: wMain, points: [[53, -64], [40, -58], [27, -53]] },
      { space: 'body', kind: 'stroke', color: c, alpha: a, width: wMain, points: [[54, -46], [39, -41], [24, -37]] },
      { space: 'body', kind: 'stroke', color: c, alpha: a * 0.9, width: wMain * 0.92, points: [[52, -26], [39, -20], [27, -14]] }
    ];
    if (full) {
      marks.push(
        { space: 'body', kind: 'stroke', color: c, alpha: a * 0.85, width: 3.4, points: [[-48, -8], [-37, -3], [-28, 1]] },
        { space: 'body', kind: 'stroke', color: c, alpha: a * 0.85, width: 3.4, points: [[48, -8], [37, -3], [28, 1]] },
        { space: 'body', kind: 'stroke', color: c, alpha: a * 0.78, width: 3.2, points: [[-10, -82], [0, -78], [10, -82]] }
      );
    }
    return marks;
  }

  function applyCatStyleToSkin(baseSkin, rawStyle, Spec) {
    if (!baseSkin) return baseSkin;
    const S = Spec || global.KuroSpec;
    const s = normalizeCatStyle(rawStyle);
    const bs = baseSkin.shape || {};
    const useBreedBase = s.bodyBuild === 'breed';
    const shape = {
      build: useBreedBase ? (bs.build || 'standard') : s.bodyBuild,
      pawStagger: bs.pawStagger || 0,
      bodyWidth: clamp((useBreedBase ? (bs.bodyWidth || 1) : 1) * s.bodyWidth, 0.85, 1.35),
      headScale: clamp((useBreedBase ? (bs.headScale || 1) : 1) * s.headScale, 0.90, 1.15),
      cheekFullness: clamp((useBreedBase ? (bs.cheekFullness || 1) : 1) * s.cheekFullness, 0.85, 1.25),
      neckWidth: clamp((useBreedBase ? (bs.neckWidth || 1) : 1) * s.neckWidth, 0.65, 1.40),
      earSize: clamp((useBreedBase ? (bs.earSize || 1) : 1) * s.earSize, 0.80, 1.25),
      earBaseWidth: clamp((useBreedBase ? (bs.earBaseWidth || 1) : 1) * s.earBaseWidth, 0.65, 1.40),
      earPointiness: clamp((useBreedBase ? (bs.earPointiness || 1) : 1) * s.earPointiness, 0.50, 1.50),
      tailLength: clamp((useBreedBase ? (bs.tailLength || 1) : 1) * s.tailLength, 0.70, 1.30),
      tailThickness: clamp((useBreedBase ? (bs.tailThickness || 1) : 1) * s.tailThickness, 0.70, 1.45)
    };

    if (!s.customCoat || !S || typeof S.resolveSkin !== 'function') {
      return {
        ...baseSkin,
        shape
      };
    }

    const darkFur = !isLightHex(s.furColor);
    const palette = {
      body: s.furColor,
      bodyShade: s.autoShade ? darkenHex(s.furColor, 0.82) : s.bodyShadeColor,
      legs: s.matchLegs ? s.furColor : s.legsColor,
      paws: s.pawColor,
      earOuter: s.matchEarOuter ? s.furColor : s.earOuterColor,
      earInner: s.earInnerColor,
      tail: s.matchTail ? s.furColor : s.tailColor,
      nose: s.noseColor,
      mouth: s.autoFaceLines
        ? (darkFur ? '#C7B8B2D1' : darkenHex(s.furColor, 0.54) + 'E0')
        : s.mouthColor + 'E8',
      whiskers: s.autoFaceLines
        ? (darkFur ? '#E6EBF0B8' : '#706357B8')
        : s.whiskerColor + 'CC',
      crease: darkFur ? '#D1EBE3C2' : '#7A6C5E99',
      outline: darkFur ? '#141418F2' : '#6F615490',
      stripes: s.stripeColor
    };
    if (s.hasTailTip) palette.tailTip = s.tailTipColor;
    if (s.facePattern === 'pointMask') palette.points = s.facePatternColor;

    const regions = [];
    if (typeof S.makePresetRegion === 'function') {
      if (s.facePattern === 'blaze') regions.push(S.makePresetRegion('blazeFace', s.facePatternColor));
      else if (s.facePattern === 'muzzle') regions.push(S.makePresetRegion('muzzleWhite', s.facePatternColor));
      else if (s.facePattern === 'leftPatch') regions.push(S.makePresetRegion('leftPatch', s.facePatternColor));
      else if (s.facePattern === 'rightPatch') regions.push(S.makePresetRegion('rightPatch', s.facePatternColor));
      else if (s.facePattern === 'calicoHead') {
        regions.push(
          S.makePresetRegion('leftPatch', s.facePatternColor),
          S.makePresetRegion('rightPatch', s.patch2Color),
          {
            space: 'rightEar',
            fill: s.patch2Color,
            anchors: [{ x: -60, y: 10 }, { x: 60, y: 10 }, { x: 60, y: -120 }, { x: -60, y: -120 }]
          }
        );
      } else if (s.facePattern === 'ragdollMask') {
        regions.push(
          {
            space: 'head',
            fill: s.facePatternColor,
            anchors: [
              { x: -64, y: -52, inX: -64, inY: -24, outX: -32, outY: -54 },
              { x: -5, y: -48, inX: -18, inY: -54, outX: -3, outY: -26 },
              { x: -12, y: 2, inX: -5, inY: -10, outX: -24, outY: 10 },
              { x: -46, y: 18, inX: -34, inY: 16, outX: -58, outY: 16 },
              { x: -64, y: 8, inX: -60, inY: 14, outX: -64, outY: -18 }
            ]
          },
          {
            space: 'head',
            fill: s.facePatternColor,
            anchors: [
              { x: 5, y: -48, inX: 3, inY: -26, outX: 18, outY: -54 },
              { x: 64, y: -52, inX: 32, inY: -54, outX: 64, outY: -24 },
              { x: 64, y: 8, inX: 64, inY: -18, outX: 60, outY: 14 },
              { x: 46, y: 18, inX: 58, inY: 16, outX: 34, outY: 16 },
              { x: 12, y: 2, inX: 24, inY: 10, outX: 5, outY: -10 }
            ]
          }
        );
      }

      if (s.bodyPattern === 'whiteBelly') {
        regions.push(S.makePresetRegion('whiteBelly', s.bodyPatternColor));
      } else if (s.bodyPattern === 'calicoSpots') {
        regions.push(
          {
            space: 'body',
            fill: s.facePatternColor,
            anchors: [
              { x: -64, y: -64, inX: -64, inY: -40, outX: -46, outY: -72 },
              { x: -24, y: -52, inX: -34, inY: -66, outX: -20, outY: -30 },
              { x: -30, y: 2, inX: -22, inY: -12, outX: -46, outY: 6 },
              { x: -64, y: -6, inX: -56, inY: 4, outX: -64, outY: -34 }
            ]
          },
          {
            space: 'body',
            fill: s.patch2Color,
            anchors: [
              { x: 24, y: -90, inX: 16, inY: -70, outX: 40, outY: -94 },
              { x: 66, y: -88, inX: 54, inY: -92, outX: 66, outY: -50 },
              { x: 62, y: -12, inX: 66, inY: -30, outX: 46, outY: -4 },
              { x: 26, y: -26, inX: 38, inY: -10, outX: 18, outY: -52 }
            ]
          }
        );
      } else if (s.bodyPattern === 'saddle') {
        regions.push(
          { space: 'body', fill: s.bodyPatternColor, alpha: 0.80, anchors: [{ x: -66, y: -66 }, { x: -28, y: -54 }, { x: -24, y: 6 }, { x: -66, y: 6 }] },
          { space: 'body', fill: s.bodyPatternColor, alpha: 0.80, anchors: [{ x: 28, y: -54 }, { x: 66, y: -66 }, { x: 66, y: 6 }, { x: 24, y: 6 }] }
        );
      } else if (s.bodyPattern === 'cowSpots') {
        regions.push(
          {
            space: 'body',
            fill: s.bodyPatternColor,
            anchors: [
              { x: -58, y: -74, inX: -58, inY: -54, outX: -38, outY: -80 },
              { x: -24, y: -58, inX: -30, inY: -72, outX: -22, outY: -40 },
              { x: -34, y: -28, inX: -24, inY: -34, outX: -52, outY: -26 },
              { x: -60, y: -44, inX: -56, inY: -32, outX: -60, outY: -60 }
            ]
          },
          {
            space: 'body',
            fill: s.bodyPatternColor,
            anchors: [
              { x: 18, y: -52, inX: 12, inY: -36, outX: 36, outY: -58 },
              { x: 58, y: -46, inX: 48, inY: -56, outX: 60, outY: -18 },
              { x: 46, y: -4, inX: 56, inY: -10, outX: 26, outY: -2 },
              { x: 16, y: -22, inX: 22, inY: -8, outX: 12, outY: -36 }
            ]
          },
          {
            space: 'body',
            fill: s.bodyPatternColor,
            anchors: [
              { x: -20, y: -18, inX: -22, inY: -6, outX: -4, outY: -22 },
              { x: 10, y: -12, inX: 4, inY: -20, outX: 12, outY: 2 },
              { x: -4, y: 8, inX: 6, inY: 6, outX: -18, outY: 8 },
              { x: -20, y: -4, inX: -16, inY: 4, outX: -20, outY: -12 }
            ]
          }
        );
      }

      if (s.earTips) {
        const tips = S.makePresetRegion('earTips', s.earTipColor);
        if (Array.isArray(tips)) regions.push(...tips);
      }
    }

    const marks = [];
    if (s.tabbyFace !== 'none' && typeof S.makeTabbyForeheadMarks === 'function') {
      const a = s.tabbyFace === 'bold' ? Math.min(1, s.stripeAlpha * 1.2) : s.stripeAlpha * 0.72;
      marks.push(...S.makeTabbyForeheadMarks(s.stripeColor, a));
    }
    if (s.tabbyBody !== 'none') {
      marks.push(...buildBodyTabbyMarks(s.stripeColor, s.stripeAlpha, s.tabbyBody === 'full'));
    }
    if (s.tailRings && typeof S.makeTailRingMarks === 'function') {
      marks.push(...S.makeTailRingMarks(s.stripeColor, s.stripeAlpha));
    }

    const resolved = S.resolveSkin({
      formatVersion: 1,
      name: (baseSkin.name || 'Custom Cat'),
      palette,
      shape,
      headSurface: 'dome',
      idleLegs: 'chest',
      regions: regions.filter(Boolean),
      marks
    });
    if (baseSkin.decorations && baseSkin.decorations.length) {
      resolved.decorations = baseSkin.decorations;
    }
    return resolved;
  }

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return [36, 36, 41];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function validHex(hex, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(hex || '').trim()) ? String(hex).trim() : fallback;
  }

  function darkenHex(hex, factor) {
    const [r, g, b] = hexToRgb(hex);
    const toHex = (v) => clamp(Math.round(v * factor), 0, 255).toString(16).padStart(2, '0');
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function isLightHex(hex) {
    const [r, g, b] = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 138;
  }

  function clonePerKey(perKey) {
    const out = {};
    if (!perKey || typeof perKey !== 'object') return out;
    for (const [id, v] of Object.entries(perKey)) {
      if (!v || typeof v !== 'object') continue;
      const entry = {};
      if (/^#[0-9a-f]{6}$/i.test(String(v.bg || ''))) entry.bg = v.bg;
      if (/^#[0-9a-f]{6}$/i.test(String(v.fg || ''))) entry.fg = v.fg;
      if (typeof v.label === 'string' && v.label.trim()) entry.label = v.label.trim().slice(0, 4);
      if (typeof v.icon === 'string' && ARTISAN_ICON_IDS.includes(v.icon.trim())) entry.icon = v.icon.trim();
      if (Object.keys(entry).length > 0) out[id] = entry;
    }
    return out;
  }

  function normalizeGear(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const deck = validHex(src.deck, DEFAULT_GEAR.deck);
    const autoBase = src.autoBase !== false;
    const base = autoBase ? darkenHex(deck, 0.72) : validHex(src.base, DEFAULT_GEAR.base);
    return {
      deck,
      base,
      autoBase,
      caseStyle: ['solid', 'gradient', 'frosted'].includes(src.caseStyle) ? src.caseStyle : DEFAULT_GEAR.caseStyle,
      deck2: validHex(src.deck2, DEFAULT_GEAR.deck2),
      underglow: !!src.underglow,
      underglowColor: src.underglowColor === 'rainbow' ? 'rainbow' : validHex(src.underglowColor, 'rainbow'),

      key: validHex(src.key, DEFAULT_GEAR.key),
      modKey: validHex(src.modKey, validHex(src.key, DEFAULT_GEAR.modKey)),
      accent: validHex(src.accent, DEFAULT_GEAR.accent),
      spaceKey: validHex(src.spaceKey, validHex(src.accent, DEFAULT_GEAR.spaceKey)),
      arrowKey: validHex(src.arrowKey, validHex(src.accent, DEFAULT_GEAR.arrowKey)),
      keyRadius: ['sharp', 'classic', 'round'].includes(src.keyRadius) ? src.keyRadius : 'classic',

      legendMode: ['classic', 'minimal', 'neon'].includes(src.legendMode) ? src.legendMode : 'classic',
      legendColor: src.legendColor === 'auto' ? 'auto' : validHex(src.legendColor, 'auto'),
      rgbMode: ['wave', 'solid', 'breathe', 'reactive', 'off'].includes(src.rgbMode) ? src.rgbMode : 'wave',
      rgbColor: validHex(src.rgbColor, DEFAULT_GEAR.rgbColor),
      pressGlowColor: src.pressGlowColor === 'auto' ? 'auto' : validHex(src.pressGlowColor, 'auto'),

      perKey: clonePerKey(src.perKey),

      mouseShape: ['classic', 'ergo', 'compact'].includes(src.mouseShape) ? src.mouseShape : 'classic',
      mouseBody: validHex(src.mouseBody, DEFAULT_GEAR.mouseBody),
      mouseButtons: validHex(src.mouseButtons, validHex(src.mouseBody, DEFAULT_GEAR.mouseButtons)),
      mouseBorder: validHex(src.mouseBorder, DEFAULT_GEAR.mouseBorder),
      wheel: validHex(src.wheel, DEFAULT_GEAR.wheel),
      mouseGrip: !!src.mouseGrip,
      mouseGripColor: validHex(src.mouseGripColor, DEFAULT_GEAR.mouseGripColor),
      mouseRgb: ['none', 'strip', 'logo', 'both'].includes(src.mouseRgb) ? src.mouseRgb : 'none',
      mouseRgbColor: src.mouseRgbColor === 'rainbow' ? 'rainbow' : validHex(src.mouseRgbColor, 'rainbow')
    };
  }

  function buildRendererTheme(rawGear) {
    const g = normalizeGear(rawGear);
    const light = isLightHex(g.key);
    return {
      deck: g.deck,
      base: g.base,
      caseStyle: g.caseStyle,
      deck2: g.deck2,
      underglow: g.underglow,
      underglowColor: g.underglowColor,

      key: g.key,
      modKey: g.modKey,
      accent: g.accent,
      spaceKey: g.spaceKey,
      arrowKey: g.arrowKey,
      keyBorder: light ? 'rgba(110,104,96,0.42)' : 'rgba(18,18,22,0.85)',
      darkText: light,
      keyRadius: g.keyRadius,

      legendMode: g.legendMode,
      legendColor: g.legendColor,
      rgbMode: g.rgbMode,
      rgbColor: g.rgbColor,
      pressGlowColor: g.pressGlowColor,
      perKey: g.perKey,

      mouseShape: g.mouseShape,
      mouseBody: g.mouseBody,
      mouseButtons: g.mouseButtons,
      mouseBorder: g.mouseBorder,
      wheel: g.wheel,
      mouseGrip: g.mouseGrip,
      mouseGripColor: g.mouseGripColor,
      mouseRgb: g.mouseRgb,
      mouseRgbColor: g.mouseRgbColor
    };
  }

  function readCfg() {
    try { return JSON.parse(global.localStorage.getItem(STORE_KEY)) || {}; } catch (_) { return {}; }
  }

  function writeCfg(cfg) {
    try { global.localStorage.setItem(STORE_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  function readPresetOverrides() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(PRESET_OVERRIDES_KEY));
      if (!raw || typeof raw !== 'object') return {};
      const out = {};
      for (const [id, g] of Object.entries(raw)) {
        if (GEAR_PRESETS[id] && g && typeof g === 'object') {
          out[id] = normalizeGear(g);
        }
      }
      return out;
    } catch (_) {
      return {};
    }
  }

  function savePresetOverrides(map) {
    try {
      const out = {};
      if (map && typeof map === 'object') {
        for (const [id, g] of Object.entries(map)) {
          if (GEAR_PRESETS[id] && g && typeof g === 'object') {
            out[id] = normalizeGear(g);
          }
        }
      }
      global.localStorage.setItem(PRESET_OVERRIDES_KEY, JSON.stringify(out));
    } catch (_) {}
  }

  function getFactoryPresetGear(presetId) {
    const p = GEAR_PRESETS[presetId];
    return normalizeGear(p && p.gear ? p.gear : DEFAULT_GEAR);
  }

  function getEffectivePresetGear(presetId, overridesMap) {
    const ov = overridesMap && typeof overridesMap === 'object' ? overridesMap : readPresetOverrides();
    if (GEAR_PRESETS[presetId] && ov[presetId]) {
      return normalizeGear(ov[presetId]);
    }
    return getFactoryPresetGear(presetId);
  }

  function readSavedBuilds() {
    try {
      const arr = JSON.parse(global.localStorage.getItem(BUILDS_KEY));
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((b) => b && typeof b.id === 'string' && typeof b.name === 'string' && b.gear)
        .map((b) => ({
          id: b.id,
          name: b.name.slice(0, 40),
          swatch: validHex(b.swatch, '#f6efe4'),
          gear: normalizeGear(b.gear),
          defaultGear: normalizeGear(b.defaultGear || b.gear),
          updatedAt: b.updatedAt || 0
        }));
    } catch (_) {
      return [];
    }
  }

  function saveSavedBuilds(list) {
    try {
      global.localStorage.setItem(BUILDS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
    } catch (_) {}
  }

  function readSavedCats() {
    try {
      const arr = JSON.parse(global.localStorage.getItem(CATS_KEY));
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string' && c.catStyle)
        .map((c) => {
          const item = {
            id: c.id,
            name: c.name.slice(0, 40),
            baseSkin: typeof c.baseSkin === 'string' && c.baseSkin ? c.baseSkin : 'black',
            swatch: validHex(c.swatch, '#232226'),
            catStyle: normalizeCatStyle(c.catStyle),
            updatedAt: c.updatedAt || 0
          };
          if (c.rawSkin && typeof c.rawSkin === 'object' && c.rawSkin.palette) {
            item.rawSkin = c.rawSkin;
          }
          return item;
        });
    } catch (_) {
      return [];
    }
  }

  function resolvedColorToHex(S, c) {
    if (!c || typeof c !== 'object') return null;
    if (typeof S.rgbToHex === 'function') {
      return S.rgbToHex((c.r || 0) * 255, (c.g || 0) * 255, (c.b || 0) * 255, c.a === undefined ? 1 : c.a);
    }
    return null;
  }

  function exportKurocatSkin(effectiveSkin, baseRawSkin, catStyle, name, SpecArg) {
    const S = SpecArg || global.KuroSpec;
    if (!S) return null;
    const s = normalizeCatStyle(catStyle);
    const hasCustomMods = Boolean(
      s.customCoat ||
      s.bodyBuild !== 'standard' ||
      Math.abs(s.bodyWidth - 1) > 0.01 ||
      Math.abs(s.headScale - 1) > 0.01 ||
      Math.abs(s.cheekFullness - 1) > 0.01 ||
      Math.abs(s.neckWidth - 1) > 0.01 ||
      Math.abs(s.earSize - 1) > 0.01 ||
      Math.abs(s.earBaseWidth - 1) > 0.01 ||
      Math.abs(s.earPointiness - 1) > 0.01 ||
      Math.abs(s.tailLength - 1) > 0.01 ||
      Math.abs(s.tailThickness - 1) > 0.01
    );

    if (baseRawSkin && typeof baseRawSkin === 'object' && !hasCustomMods) {
      const cloned = JSON.parse(JSON.stringify(baseRawSkin));
      if (name) cloned.name = String(name).trim().slice(0, 40);
      if (s.eyePreset && s.eyePreset !== 'auto') {
        if (s.eyePreset === 'custom') {
          cloned.palette = Object.assign({}, cloned.palette, { iris: s.eyeColor.toUpperCase() });
        } else {
          const ep = EYE_PRESETS.find((e) => e[0] === s.eyePreset);
          if (ep && ep[2]) cloned.palette = Object.assign({}, cloned.palette, { iris: ep[2].toUpperCase() });
        }
      }
      return typeof S.sanitizeForExport === 'function' ? S.sanitizeForExport(cloned) : cloned;
    }

    const src = effectiveSkin || {};
    const palette = {};
    if (src.palette && typeof src.palette === 'object') {
      const keys = Array.isArray(S.PALETTE_KEYS) ? S.PALETTE_KEYS : Object.keys(src.palette);
      for (const k of keys) {
        const hex = resolvedColorToHex(S, src.palette[k]);
        if (hex) palette[k] = hex;
      }
    }
    if (!palette.body) palette.body = '#161618';
    if (s.eyePreset === 'custom') {
      palette.iris = s.eyeColor.toUpperCase();
    } else if (s.eyePreset && s.eyePreset !== 'auto') {
      const ep = EYE_PRESETS.find((e) => e[0] === s.eyePreset);
      if (ep && ep[2]) palette.iris = ep[2].toUpperCase();
    }

    const regions = Array.isArray(src.regions)
      ? src.regions.map((r) => ({
          space: r.space || 'body',
          fill: resolvedColorToHex(S, r.fill) || '#FAF6EE',
          anchors: Array.isArray(r.anchors) ? r.anchors : []
        }))
      : [];

    const marks = Array.isArray(src.marks)
      ? src.marks.map((m) => ({
          space: m.space || 'head',
          kind: m.stroke ? 'stroke' : 'polygon',
          width: m.stroke ? (m.width || 2.2) : undefined,
          color: resolvedColorToHex(S, m.color) || palette.stripes || '#3A3A3A',
          points: Array.isArray(m.points)
            ? m.points.map((p) => (Array.isArray(p) ? p : [p.x, p.y]))
            : []
        }))
      : [];

    const rawDraft = {
      formatVersion: 1,
      name: (name || src.name || 'Custom KuroCat').trim().slice(0, 40),
      author: src.author || 'KuroCat Studio',
      palette,
      shape: src.shape || { build: s.bodyBuild || 'standard' },
      headSurface: src.headSurface === 'plane' ? 'plane' : 'dome',
      renderStyle: src.renderStyle,
      typingStyle: src.typingStyle,
      idleLegs: src.idleLegsTinted === false ? 'chest' : undefined,
      regions,
      marks,
      decorations: Array.isArray(src.decorations) ? src.decorations : []
    };
    return typeof S.sanitizeForExport === 'function' ? S.sanitizeForExport(rawDraft) : rawDraft;
  }

  function saveSavedCats(list) {
    try {
      global.localStorage.setItem(CATS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
    } catch (_) {}
  }

  function registerAllThemes(R, customGear, savedBuilds, presetOverrides) {
    if (!R || typeof R.registerKeyboardTheme !== 'function') return;
    const overrides = presetOverrides && typeof presetOverrides === 'object'
      ? presetOverrides
      : readPresetOverrides();
    for (const [id, preset] of Object.entries(GEAR_PRESETS)) {
      R.registerKeyboardTheme(id, buildRendererTheme(overrides[id] || preset.gear));
    }
    const builds = Array.isArray(savedBuilds) ? savedBuilds : readSavedBuilds();
    for (const b of builds) {
      R.registerKeyboardTheme(b.id, buildRendererTheme(b.gear));
    }
    if (customGear) {
      R.registerKeyboardTheme('custom', buildRendererTheme(customGear));
    }
  }

  global.KuroGearThemes = {
    STORE_KEY,
    BUILDS_KEY,
    CATS_KEY,
    PRESET_OVERRIDES_KEY,
    ARTISAN_ICON_IDS,
    DEFAULT_GEAR,
    GEAR_PRESETS,
    DEFAULT_CAT_STYLE,
    EYE_PRESETS,
    CAT_PRESETS,
    UI_THEMES,
    hexToRgb,
    validHex,
    darkenHex,
    isLightHex,
    normalizeGear,
    buildRendererTheme,
    normalizeCatStyle,
    applyCatStyleToSkin,
    extractCoatFromSkin,
    getExtraNormalSkins,
    resolveUiThemeId,
    applyUiTheme,
    readCfg,
    writeCfg,
    readPresetOverrides,
    savePresetOverrides,
    getFactoryPresetGear,
    getEffectivePresetGear,
    readSavedBuilds,
    saveSavedBuilds,
    readSavedCats,
    saveSavedCats,
    exportKurocatSkin,
    registerAllThemes
  };
})(window);
