(function () {
  const TIER_COLORS = {
    bronze: '#c47a3a',
    iron: '#b8b8b8',
    steel: '#d5d8e0',
    black: '#4a4a4a',
    mithril: '#6a8ec8',
    adamant: '#3d9a55',
    rune: '#3aa0d8',
    dragon: '#d04532',
    barrows: '#7a4ea8',
    raid: '#e6c15a',
  };

  const HIDE_COLORS = {
    green: '#2f9a3a',
    blue: '#2d6fce',
    black: '#3c4148',
    huey: '#1f8a78',
    crystal: '#5ec8d4',
    ranger: '#2f6a32',
    leather: '#8a5a32',
    hardleather: '#6e4428',
    studded: '#7a6248',
    frog: '#5a6e3a',
    snakeskin: '#7a8a4a',
    guthix: '#3d7a3a',
    saradomin: '#3a57b5',
    zamorak: '#9a2424',
  };

  const CAPE_TINTS = {
    'avas-attractor': '#6a8a48',
    'avas-accumulator': '#3d8a3a',
  };

  const BOOT_TINTS = {
    'ranger-boots': '#2f6a32',
    'shayzien-boots': '#6e4030',
  };

  const GLOVE_TINTS = {
    'ranger-gloves': '#2f6a32',
  };

  const BOOK_COLORS = {
    'book-balance': ['#3d7a3a', '#d4e8a4', '#1e4020'],
    'unholy-book': ['#8a2424', '#e07070', '#3a1010'],
    'book-law': ['#f2f4f8', '#ffffff', '#3a4e9a'],
    'mages-book': ['#5a3a8a', '#c9a0e8', '#2a1840'],
    'tome-fire': ['#a8321e', '#f0a050', '#4a140c'],
  };

  const SHIELD_TINTS = {
    'green-dhide-shield': '#2f9a3a',
    'blue-dhide-shield': '#2d6fce',
    'antler-guard': '#8a6840',
    'odium-ward': '#5a3a78',
    'aquanite-hopper': '#3a6a9a',
  };

  const CLOTH_COLORS = {
    wizard: '#3a4e9a',
    zamorak: '#9a2424',
    saradomin: '#d8dce8',
    guthix: '#3d7a3a',
    xeric: '#6d8f4a',
    mystic: '#2c4f86',
    darkmystic: '#4a2a6a',
    infinity: '#d7c48a',
    bloodbark: '#6a1c28',
    void: '#d9d3c7',
    proselyte: '#f2efe6',
    obsidian: '#2a2a2e',
    torso: '#8d3030',
    darkwizard: '#2e2e36',
    wizardtrim: '#34489a',
    blackwizard: '#26262e',
    lightmystic: '#d8d4c8',
    splitbark: '#6e5a3a',
    enchanted: '#2a3a6a',
    elderchaos: '#3a3a3e',
    dagonhai: '#3a2a4a',
    thirdage: '#e8e6dc',
    thirdrange: '#3e7a4a',
    thirdmage: '#2e4a9a',
  };

  const POINTY_HATS = {
    'wizard-hat': ['#3a4e9a', '#7a92e0', '#243268'],
    'blue-wizard-hat-t': ['#34489a', '#e0c060', '#243268'],
    'black-wizard-hat-g': ['#26262e', '#e0c060', '#141418'],
    'light-mystic-hat': ['#d8d4c8', '#ffffff', '#8a8678'],
    'enchanted-hat': ['#2a3a6a', '#e0c060', '#18223e'],
    'ancestral-hat': ['#6a3aa0', '#c89ae8', '#3a1860'],
    'xeric-hat': ['#6d8f4a', '#d4e8a4', '#3a5228'],
    'mystic-hat': ['#2c4f86', '#8eb4e8', '#1a3058'],
    'dark-mystic-hat': ['#4a2a6a', '#c9a0e8', '#2a1840'],
    'infinity-hat': ['#d7c48a', '#fff6c8', '#8a7040'],
    'bloodbark-helm': ['#6a1c28', '#e07080', '#3a1018'],
  };

  const COIFS = {
    coif: ['#6e4a2e', '#8d6340', '#3e2918'],
    'huey-coif': ['#1f8a78', '#4ec4ae', '#0e4e44'],
    'leather-cowl': ['#8a5a32', '#b07a48', '#4e3018'],
    'guthix-coif': ['#3d7a3a', '#e8e0c0', '#1e4020'],
    'saradomin-coif': ['#3a57b5', '#f0e8c8', '#1e2e6a'],
    'zamorak-coif': ['#9a2424', '#e8d090', '#4a1010'],
  };

  const HELM_TINTS = {
    'obsidian-helm': '#2a2a2e',
    'proselyte-sallet': '#f2efe6',
    'initiate-sallet': '#d7d1c4',
  };

  const QUALITY_RANK = {
    crude: 0, worn: 1, standard: 2, fine: 3, sharpened: 4, tempered: 5, masterwork: 6,
  };

  function spoopKey(spoop) {
    return (spoop && (spoop.owner || spoop.name)) || '';
  }

  function findSpoop(spoops, name) {
    const wanted = String(name || '').toLowerCase();
    return (spoops || []).find((spoop) =>
      String(spoop.name || '').toLowerCase() === wanted ||
      String(spoop.owner || '').toLowerCase() === wanted
    );
  }

  function hashName(name) {
    let h = 2166136261;
    const str = String(name || '');
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function shiftColor(hex, amt) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    const ch = (v) => Math.max(0, Math.min(255, v));
    const r = ch((n >> 16) + amt);
    const g = ch(((n >> 8) & 255) + amt);
    const b = ch((n & 255) + amt);
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function drawSpoop(canvas, spoop, opts) {
    if (!canvas) return;
    const layer = (opts && opts.layer) || 'all';
    const pose = (opts && opts.pose) || 'idle';
    const ox = (opts && opts.ox) || 0;
    const oy = (opts && opts.oy) || 0;
    const W = (opts && opts.width) || 16;
    const H = (opts && opts.height) || 24;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const grid = [];
    for (let y = 0; y < H; y++) grid.push(new Array(W).fill(null));
    const put = (x, y, color) => {
      const px = x + ox;
      const py = y + oy;
      if (px >= 0 && py >= 0 && px < W && py < H && color) grid[py][px] = color;
    };
    const fill = (x, y, w, h, color) => {
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) put(x + xx, y + yy, color);
      }
    };

    const hash = hashName(spoop && spoop.name);
    const blonde = (hash & 1) === 0;
    const beard = (hash & 4) !== 0;
    const hair = blonde ? '#e6c34a' : '#6b4228';
    const hairHi = blonde ? '#f8e7a4' : '#8d5a34';
    const hairLo = blonde ? '#b08a32' : '#3e2616';
    const skin = '#f2c8a4';
    const skinDk = '#e0b08c';
    const eye = '#2f8f45';
    const pupil = '#14321c';

    const eq = (spoop && spoop.equipped) || {};
    const body = eq.body;
    const bodyQ = body ? (QUALITY_RANK[body.quality] || 0) : -1;
    const bodyCloth = body && CLOTH_COLORS[body.cloth];
    const bodyHide = body && HIDE_COLORS[body.hide];
    const bodyShape = (body && body.shape) || '';
    const robe = bodyShape === 'robe';
    const vest = bodyShape === 'vest';
    const tierHex = body ? (bodyCloth || bodyHide || TIER_COLORS[body.tier] || '#a56b3c') : null;
    const cloth = tierHex ? shiftColor(tierHex, bodyQ < 2 ? -32 : bodyQ >= 3 ? 18 : 0) : '#c48a52';
    const clothDk = tierHex ? shiftColor(tierHex, -52) : '#7a4e2c';

    const helm = eq.head;
    const helmQ = helm ? (QUALITY_RANK[helm.quality] || 0) : -1;
    const helmHex = helm
      ? (CLOTH_COLORS[helm.cloth] || HELM_TINTS[helm.baseId] || TIER_COLORS[helm.tier] || hair)
      : hair;
    const top = helm ? shiftColor(helmHex, helmQ >= 3 ? 14 : 0) : hair;
    const topHi = helm ? shiftColor(helmHex, 48) : hairHi;
    const topLo = helm ? shiftColor(helmHex, -42) : hairLo;

    if (layer !== 'weapon') {
    const cape = eq.cape;
    const capeQ = cape ? (QUALITY_RANK[cape.quality] || 0) : -1;
    const capeCol = cape ? shiftColor((CAPE_TINTS[cape.baseId] || TIER_COLORS[cape.tier] || '#3d5a8a'), -58) : null;
    const capeDk = capeCol ? shiftColor(capeCol, -22) : null;
    if (capeCol) {
      // Behind the body, and only down to the ankles. Boots stay on the ground.
      const bottom = capeQ >= 4 ? 18 : 17;
      for (let y = 10; y <= bottom; y++) {
        for (let x = 5; x <= 10; x++) {
          put(x, y, x === 7 || x === 8 ? capeDk : capeCol);
        }
      }
    }

    const helmKind = helm ? (helm.baseId || 'med-helm') : null;
    const paintFace = () => {
      fill(4, 5, 8, 4, skin);
      put(5, 6, eye);
      put(6, 6, pupil);
      put(9, 6, pupil);
      put(10, 6, eye);
      put(7, 7, skinDk);
      put(8, 7, skinDk);
      put(6, 8, skinDk);
      put(9, 8, skinDk);
    };
    const paintDome = (col, hi, lo) => {
      fill(4, 1, 8, 2, col);
      fill(3, 3, 10, 2, col);
      fill(5, 1, 3, 1, hi);
      put(3, 4, lo);
      put(12, 4, lo);
    };
    const metalTrim = () => {
      if (helmQ >= 4) fill(5, 2, 6, 1, topHi);
      if (helmQ >= 6) {
        put(7, 1, '#f0d878');
        put(8, 1, '#fff6c8');
      }
    };
    const paintVisor = (col, lo) => {
      fill(4, 1, 8, 2, col);
      fill(3, 3, 10, 6, col);
      fill(5, 1, 3, 1, shiftColor(col, 36));
      put(3, 4, lo);
      put(12, 4, lo);
      put(3, 8, lo);
      put(12, 8, lo);
      fill(5, 6, 2, 1, '#141414');
      fill(9, 6, 2, 1, '#141414');
      put(7, 6, lo);
      put(8, 6, lo);
      put(6, 8, '#141414');
      put(7, 8, lo);
      put(8, 8, lo);
      put(9, 8, '#141414');
    };

    if (!helm) {
      paintDome(top, topHi, topLo);
      paintFace();
      if (beard) fill(6, 8, 4, 1, hairLo);
    } else if (helmKind === 'full-helm') {
      paintVisor(top, topLo);
      metalTrim();
    } else if (POINTY_HATS[helmKind]) {
      const hat = POINTY_HATS[helmKind][0];
      const hatHi = POINTY_HATS[helmKind][1];
      const hatLo = POINTY_HATS[helmKind][2];
      put(7, 0, hatHi);
      put(8, 0, hat);
      fill(6, 1, 4, 1, hat);
      fill(5, 2, 6, 1, hat);
      fill(3, 3, 10, 1, hatLo);
      fill(4, 4, 8, 1, hat);
      if (helmKind === 'ancestral-hat' || helmKind === 'infinity-hat') {
        put(7, 3, hatHi);
        put(8, 3, '#f3e6ff');
      }
      paintFace();
    } else if (COIFS[helmKind]) {
      const main = COIFS[helmKind][0];
      const hi = COIFS[helmKind][1];
      const lo = COIFS[helmKind][2];
      paintFace();
      fill(4, 1, 8, 2, main);
      fill(5, 1, 3, 1, hi);
      fill(3, 3, 1, 7, main);
      fill(12, 3, 1, 7, main);
      fill(4, 3, 8, 1, lo);
      put(4, 4, main);
      put(11, 4, main);
      put(4, 8, lo);
      put(11, 8, lo);
    } else if (helmKind === 'snakeskin-bandana') {
      paintDome(hair, hairHi, hairLo);
      paintFace();
      fill(3, 3, 10, 2, '#7a8a4a');
      fill(4, 3, 3, 1, '#a4b46a');
      put(13, 4, '#4e5a2e');
      put(13, 5, '#4e5a2e');
    } else if (helmKind === 'crystal-helm') {
      paintDome('#5ec8d4', '#f4ffff', '#1a6a78');
      paintFace();
      put(7, 2, '#f4ffff');
      put(8, 3, '#9ee8f0');
    } else if (helmKind === 'spiny-helm') {
      paintDome(top, topHi, topLo);
      put(6, 0, topLo);
      put(8, 0, topHi);
      put(10, 0, topLo);
      put(4, 2, topHi);
      put(12, 2, topHi);
      paintFace();
      fill(4, 5, 8, 1, topLo);
    } else if (helmKind === 'black-mask') {
      paintDome('#2a2a2a', '#4a4a4a', '#111111');
      paintFace();
      fill(4, 4, 8, 3, '#1a1a1a');
      put(5, 6, '#9a3030');
      put(6, 6, '#2a1010');
      put(9, 6, '#2a1010');
      put(10, 6, '#9a3030');
      put(7, 7, '#3a3a3a');
      put(8, 7, '#3a3a3a');
    } else if (helmKind === 'slayer-helm') {
      fill(5, 0, 6, 1, '#6a7268');
      paintVisor('#3a4038', '#232820');
      fill(5, 6, 2, 1, '#d5dcc8');
      fill(9, 6, 2, 1, '#d5dcc8');
      fill(6, 8, 4, 1, '#1e221c');
      put(6, 8, '#8a9480');
      put(9, 8, '#8a9480');
    } else if (helmKind === 'initiate-sallet' || helmKind === 'proselyte-sallet') {
      const white = helmKind === 'proselyte-sallet' ? '#f7f4ea' : '#e4e0d4';
      paintDome(white, '#ffffff', '#b7b29f');
      if (helmKind === 'proselyte-sallet') {
        put(7, 2, '#e0b84a');
        put(8, 2, '#e0b84a');
      }
      paintFace();
      fill(4, 5, 8, 1, '#e0b84a');
    } else if (helmKind === 'berserker-helm') {
      const metal = '#9aa0a8';
      const metalLo = '#5c636c';
      const horn = '#e7e2d6';
      paintDome(metal, '#d5d8dc', metalLo);
      put(4, 0, horn);
      put(4, 1, horn);
      put(11, 0, horn);
      put(11, 1, horn);
      paintFace();
      put(7, 5, metalLo);
      put(8, 5, metalLo);
      put(7, 6, metal);
    } else if (helmKind === 'warrior-helm' || helmKind === 'neitiznot-helm' || helmKind === 'faceguard') {
      const metal = '#8a8175';
      const metalHi = '#c2b8a4';
      const metalLo = '#5a5348';
      const horn = '#efe6d4';
      paintDome(metal, metalHi, metalLo);
      if (helmKind === 'warrior-helm') {
        put(7, 0, metalHi);
        put(8, 0, metal);
      } else {
        put(3, 0, horn);
        put(2, 1, horn);
        put(4, 1, metalLo);
        put(12, 0, horn);
        put(13, 1, horn);
        put(11, 1, metalLo);
      }
      if (helmKind === 'faceguard') {
        paintVisor(metal, metalLo);
        put(3, 0, horn);
        put(2, 1, horn);
        put(12, 0, horn);
        put(13, 1, horn);
      } else {
        paintFace();
        put(7, 5, metalLo);
        put(8, 5, metalLo);
        put(7, 6, metal);
        if (helmKind === 'neitiznot-helm') {
          fill(3, 6, 1, 3, metal);
          fill(12, 6, 1, 3, metal);
        }
      }
    } else if (helmKind === 'archer-helm') {
      paintDome('#3f6b34', '#6ea05a', '#243f1e');
      paintFace();
      fill(3, 4, 10, 1, '#243f1e');
      put(7, 2, '#6ea05a');
    } else if (helmKind === 'farseer-helm') {
      paintDome('#3a3a68', '#7a7ab8', '#222244');
      put(7, 2, '#9fd4ff');
      put(8, 2, '#e8f7ff');
      paintFace();
      fill(4, 5, 8, 1, '#222244');
    } else if (helmKind === 'void-melee' || helmKind === 'void-ranger' || helmKind === 'void-mage') {
      const stripe = helmKind === 'void-ranger' ? '#3d8f45' : helmKind === 'void-mage' ? '#3a57b5' : '#8a8a90';
      paintDome('#d5d5d8', '#ffffff', '#8e9096');
      fill(4, 2, 8, 1, stripe);
      fill(4, 5, 8, 4, '#9aa0a8');
      fill(5, 6, 2, 1, '#1a1a1a');
      fill(9, 6, 2, 1, '#1a1a1a');
      put(7, 8, '#6a6e74');
      put(8, 8, '#6a6e74');
    } else if (helmKind === 'granite-helm') {
      fill(3, 1, 10, 3, '#b0b0b0');
      fill(4, 1, 4, 1, '#e4e4e4');
      fill(3, 4, 10, 1, '#6e6e6e');
      paintFace();
      fill(3, 5, 2, 3, '#b0b0b0');
      fill(11, 5, 2, 3, '#b0b0b0');
      fill(5, 5, 6, 1, '#8a8a8a');
    } else if (helmKind === 'obsidian-helm') {
      paintVisor('#2a2428', '#4a4048');
      fill(5, 6, 2, 1, '#e23b2f');
      fill(9, 6, 2, 1, '#e23b2f');
    } else if (helmKind === 'serpentine-helm') {
      paintVisor('#2f8a45', '#1a4a28');
      put(2, 4, '#1a4a28');
      put(13, 4, '#1a4a28');
      put(5, 1, '#7ed48a');
      put(5, 6, '#e6d25a');
      put(10, 6, '#e6d25a');
      put(6, 8, '#f4f0e0');
      put(9, 8, '#f4f0e0');
    } else if (helmKind === 'armadyl-helm') {
      paintDome('#c8ccd4', '#ffffff', '#7a808a');
      put(1, 3, '#e2c15a');
      put(2, 2, '#e2c15a');
      put(2, 4, '#a89040');
      put(14, 3, '#e2c15a');
      put(13, 2, '#e2c15a');
      put(13, 4, '#a89040');
      put(7, 2, '#e2c15a');
      put(8, 2, '#fff1b0');
      paintFace();
      fill(4, 5, 8, 1, '#e2c15a');
    } else if (helmKind === 'inquisitor-helm') {
      paintVisor('#b7b1a4', '#6e685c');
      put(7, 0, '#d7b45a');
      put(8, 0, '#d7b45a');
      put(7, 5, '#d7b45a');
      put(8, 5, '#d7b45a');
      put(7, 8, '#d7b45a');
      put(8, 8, '#d7b45a');
    } else if (helmKind === 'justiciar-helm') {
      paintVisor('#f7f4ee', '#c8c2b4');
      fill(4, 0, 8, 1, '#e0b84a');
      fill(5, 6, 6, 1, '#1a1a1a');
      put(7, 6, '#e0b84a');
      put(8, 6, '#e0b84a');
      fill(6, 8, 4, 1, '#e0b84a');
    } else if (helmKind === 'robin-hood') {
      paintFace();
      fill(4, 1, 8, 2, '#2f6a32');
      fill(3, 3, 10, 1, '#2f6a32');
      fill(2, 4, 12, 1, '#1e4a22');
      put(11, 1, '#c04545');
      put(12, 0, '#c04545');
      put(12, 2, '#e8d090');
    } else if (helmKind === 'ranger-hat') {
      paintFace();
      fill(4, 2, 8, 2, '#4a6a78');
      fill(3, 4, 10, 1, '#3a5560');
      put(11, 1, '#f4f4f4');
      put(12, 0, '#d0d8dc');
      put(10, 2, '#f4f4f4');
    } else if (helmKind === 'torva-helm') {
      paintVisor('#2c2c2c', '#5a2020');
      put(5, 0, '#9a3030');
      put(10, 0, '#9a3030');
      put(4, 1, '#9a3030');
      put(11, 1, '#9a3030');
      fill(5, 6, 2, 1, '#c04545');
      fill(9, 6, 2, 1, '#c04545');
      put(6, 8, '#9a3030');
      put(9, 8, '#9a3030');
    } else {
      paintDome(top, topHi, topLo);
      metalTrim();
      paintFace();
      fill(4, 5, 8, 1, topLo);
    }

    fill(6, 9, 4, 1, skin);
    if (capeCol) {
      put(4, 9, capeDk);
      put(5, 9, capeDk);
      put(10, 9, capeDk);
      put(11, 9, capeDk);
    }
    const neck = eq.neck;
    if (neck) {
      const gem = shiftColor(TIER_COLORS[neck.tier] || '#f0d878', 24);
      put(7, 9, gem);
      put(8, 9, shiftColor(gem, 40));
    }

    if (vest) {
      fill(4, 10, 8, 3, cloth);
      fill(5, 11, 6, 1, clothDk);
      fill(4, 13, 8, 1, bodyCloth === CLOTH_COLORS.torso ? '#c4a46a' : clothDk);
    } else {
      fill(4, 10, 8, 5, cloth);
      fill(6, 11, 4, 3, clothDk);
    }
    if (!tierHex) {
      put(7, 11, skin);
      put(8, 11, skin);
    }
    const gloves = eq.gloves;
    const gloveQ = gloves ? (QUALITY_RANK[gloves.quality] || 0) : -1;
    const gloveHex = gloves ? (GLOVE_TINTS[gloves.baseId] || HIDE_COLORS[gloves.hide] || CLOTH_COLORS[gloves.cloth] || TIER_COLORS[gloves.tier] || '#8d5a34') : null;
    const hand = gloves
      ? shiftColor(gloveHex, gloveQ >= 3 ? 18 : -6)
      : skin;
    const handDk = gloves ? shiftColor(hand, -30) : skinDk;
    if (pose === 'idle') fill(2, 11, 2, 4, hand);
    fill(12, 11, 2, 4, hand);
    if (pose === 'idle') put(2, 14, clothDk);
    put(13, 14, handDk);
    const ring = eq.ring;
    if (ring) put(13, 13, shiftColor(TIER_COLORS[ring.tier] || '#f0d878', 28));
    const ring2 = eq.ring2;
    if (ring2 && pose === 'idle') put(2, 13, shiftColor(TIER_COLORS[ring2.tier] || '#f0d878', 28));
    const ammo = eq.ammo;
    if (ammo) {
      const shaft = shiftColor(TIER_COLORS[ammo.tier] || '#cbb98a', -8);
      put(3, 10, '#efe4c8');
      put(3, 11, shaft);
      put(3, 12, shaft);
      put(4, 12, shiftColor(shaft, 24));
    }

    if (robe) {
      put(7, 10, clothDk);
      put(8, 10, clothDk);
      put(6, 11, clothDk);
      put(9, 11, clothDk);
      put(7, 12, clothDk);
      put(8, 12, clothDk);
    } else if (bodyHide) {
      put(7, 10, clothDk);
      put(8, 10, clothDk);
      put(6, 11, clothDk);
      put(9, 11, clothDk);
      put(7, 12, clothDk);
      put(8, 13, clothDk);
      if (bodyQ >= 5) {
        put(5, 12, shiftColor(bodyHide, 28));
        put(10, 12, shiftColor(bodyHide, 28));
      }
    } else if (!robe && !vest && bodyQ >= 4 && tierHex) {
      fill(2, 10, 2, 2, cloth);
      fill(12, 10, 2, 2, cloth);
      put(2, 10, clothDk);
      put(13, 10, clothDk);
    }
    if (!bodyHide && !robe && !vest && bodyQ >= 5 && tierHex) fill(4, 10, 8, 1, '#f0d878');
    if (!bodyHide && !robe && !vest && bodyQ >= 6 && tierHex) {
      put(7, 12, '#f0d878');
      put(8, 12, '#fff6c8');
    }
    if (bodyQ === 0 && tierHex) put(5, 13, '#3a2a1c');
    const belt = eq.belt;
    if (belt) {
      const strap = shiftColor(TIER_COLORS[belt.tier] || '#c4a46a', -16);
      fill(4, 14, 8, 1, strap);
      put(7, 14, shiftColor(strap, 36));
      put(8, 14, '#f0d878');
    }

    if (pose === 'windup') {
      put(3, 11, hand);
      put(2, 10, hand);
      put(1, 9, hand);
      put(1, 8, hand);
      put(0, 8, hand);
      put(0, 9, handDk);
    } else if (pose === 'strike') {
      put(3, 12, hand);
      put(4, 11, hand);
      put(5, 10, hand);
      put(6, 9, hand);
      put(7, 8, hand);
      put(8, 8, handDk);
    } else if (pose === 'draw') {
      put(1, 12, hand);
      put(1, 11, hand);
      put(2, 12, hand);
      put(3, 9, hand);
      put(4, 8, hand);
      put(4, 9, handDk);
    } else if (pose === 'cast') {
      put(3, 11, hand);
      put(2, 10, hand);
      put(1, 9, hand);
      put(1, 8, hand);
      put(2, 8, hand);
      put(2, 9, handDk);
    }

    const legs = eq.legs;
    const legQ = legs ? (QUALITY_RANK[legs.quality] || 0) : -1;
    const legCloth = legs && CLOTH_COLORS[legs.cloth];
    const legHex = legs ? (legCloth || HIDE_COLORS[legs.hide] || TIER_COLORS[legs.tier] || '#5c3a28') : '#5c3824';
    const legCol = legs ? shiftColor(legHex, legQ >= 3 ? 8 : -12) : legHex;
    const skirt = legs && legs.shape === 'skirt';
    if (skirt) {
      fill(4, 15, 8, 4, legCol);
      fill(7, 15, 2, 4, shiftColor(legCol, -28));
    } else {
      fill(5, 15, 2, 4, legCol);
      fill(9, 15, 2, 4, legCol);
    }
    if (legQ >= 5 && !legCloth && !skirt) {
      put(5, 15, '#f0d878');
      put(9, 15, '#f0d878');
    }

    const boots = eq.boots;
    const bootQ = boots ? (QUALITY_RANK[boots.quality] || 0) : -1;
    const bootCol = boots ? shiftColor(BOOT_TINTS[boots.baseId] || HIDE_COLORS[boots.hide] || CLOTH_COLORS[boots.cloth] || TIER_COLORS[boots.tier] || '#3d2914', bootQ >= 3 ? 10 : -16) : '#3a2618';
    fill(4, 18, 3, 2, bootCol);
    fill(9, 18, 3, 2, bootCol);
    if (bootQ >= 6) {
      put(4, 18, '#f0d878');
      put(11, 18, '#f0d878');
    }

    const shield = eq.shield;
    if (shield) {
      const book = BOOK_COLORS[shield.baseId];
      const sq = QUALITY_RANK[shield.quality] || 0;
      if (book) {
        fill(11, 11, 4, 5, book[2]);
        fill(11, 11, 4, 1, book[1]);
        fill(12, 12, 2, 3, book[0]);
        put(12, 13, book[1]);
      } else {
      const face = shiftColor(SHIELD_TINTS[shield.baseId] || TIER_COLORS[shield.tier] || '#9aa3ad', sq >= 3 ? 14 : 0);
      const hi = shiftColor(face, 48);
      const mid = shiftColor(face, -18);
      const rim = '#2c241c';
      const boss = sq >= 6 ? '#fff6c8' : sq >= 3 ? '#f0d878' : hi;
      const kite = [
        ' ### ',
        '#####',
        '#+++#',
        '#+*+#',
        '#+++#',
        ' ### ',
        '  #  ',
      ];
      const x0 = 10;
      const y0 = 10;
      kite.forEach((row, yy) => {
        for (let xx = 0; xx < row.length; xx++) {
          const ch = row[xx];
          if (ch === ' ') continue;
          const color = ch === '#' ? rim : ch === '*' ? boss : (xx === 2 ? mid : face);
          put(x0 + xx, y0 + yy, color);
        }
      });
      put(x0 + 1, y0 + 2, hi);
      if (sq >= 5) {
        put(x0 + 2, y0 + 1, '#e6c15a');
        put(x0 + 2, y0 + 5, '#e6c15a');
      }
      }
    }
    }

    const weapon = eq.weapon;
    if (weapon && layer !== 'body') {
      const style = weapon.style || 'melee';
      const kind = weapon.baseId || (style === 'ranged' ? 'shortbow' : style === 'magic' ? 'staff' : 'sword');
      const wq = QUALITY_RANK[weapon.quality] || 0;
      const metal = TIER_COLORS[weapon.tier] || '#c0c0c0';
      const wc = metal;
      const colors = {
        grip: '#5c3a22',
        haft: '#6b4228',
        guard: shiftColor(wc, 30),
        blade: wc,
        edge: shiftColor(wc, 42),
        tip: wq >= 5 ? '#fff6c8' : shiftColor(wc, 56),
        string: '#efe4c8',
        wood: '#6b3e1f',
      };
      // Limb and string colors sampled from the shortbow icons in the item grid.
      const BOW_COLORS = {
        bronze: { limb: '#74500d', hi: '#946818', string: '#c6b15a', grip: '#3e2a0c' },
        iron: { limb: '#8b7111', hi: '#b09020', string: '#d4c06a', grip: '#4a380c' },
        steel: { limb: '#80782e', hi: '#a09848', string: '#d2c878', grip: '#3e3a16' },
        black: { limb: '#8a756e', hi: '#b09890', string: '#c8b89a', grip: '#4a3c36' },
        mithril: { limb: '#8b7911', hi: '#c4a040', string: '#e0cc70', grip: '#4a3c0c' },
        adamant: { limb: '#18645c', hi: '#2a9084', string: '#9ed4c8', grip: '#0c3834' },
        rune: { limb: '#155c55', hi: '#979566', string: '#c8c4a0', grip: '#0c3430' },
        dragon: { limb: '#241e16', hi: '#4d5609', string: '#a6ba15', grip: '#151111' },
        barrows: { limb: '#343422', hi: '#6c6464', string: '#8a8478', grip: '#18180d' },
        raid: { limb: '#241e16', hi: '#4d5609', string: '#a6ba15', grip: '#151111' },
      };
      if (kind === 'shortbow') {
        const bowCol = BOW_COLORS[weapon.tier] || BOW_COLORS.bronze;
        colors.wood = bowCol.limb;
        colors.edge = bowCol.hi;
        colors.grip = bowCol.grip;
        colors.string = bowCol.string;
        colors.haft = '#c4a56a';
        colors.tip = '#f2ecd4';
        colors.blade = '#e8e0c0';
      }
      if (kind === 'staff') {
        colors.haft = shiftColor(metal, -24);
        colors.tip = '#fff6c8';
        colors.edge = '#d7c4ff';
      }
      // lx is across the blade, ly runs from the grip toward the tip.
      const stamp = (ox, oy, dx, dy, marks) => {
        const mag = Math.hypot(dx, dy) || 1;
        const ux = dx / mag;
        const uy = dy / mag;
        const px = -uy;
        const py = ux;
        marks.forEach((mark) => {
          put(
            Math.round(ox + mark.lx * px + mark.ly * ux),
            Math.round(oy + mark.lx * py + mark.ly * uy),
            colors[mark.part] || colors.blade
          );
        });
      };
      const straight = (len, guardW, ridge) => {
        const marks = [{ lx: 0, ly: 0, part: 'grip' }];
        for (let lx = -guardW; lx <= guardW; lx++) marks.push({ lx, ly: 1, part: 'guard' });
        for (let ly = 2; ly < len; ly++) {
          marks.push({ lx: 0, ly, part: 'blade' });
          if (ridge && ly > 2 && ly < len - 1) marks.push({ lx: 1, ly, part: 'edge' });
        }
        marks.push({ lx: 0, ly: len, part: 'tip' });
        return marks;
      };
      const curved = (len) => {
        const marks = [
          { lx: 0, ly: 0, part: 'grip' },
          { lx: -1, ly: 1, part: 'guard' },
          { lx: 0, ly: 1, part: 'guard' },
          { lx: 1, ly: 1, part: 'guard' },
        ];
        for (let ly = 2; ly <= len; ly++) {
          const t = (ly - 2) / Math.max(1, len - 2);
          const curve = t < 0.4 ? 0 : t < 0.72 ? -1 : -2;
          const tip = ly === len;
          marks.push({ lx: curve + 1, ly, part: tip ? 'edge' : 'blade' });
          marks.push({ lx: curve, ly, part: tip ? 'tip' : 'edge' });
        }
        return marks;
      };
      const mace = (len) => {
        const shaft = Math.max(3, len - 3);
        const marks = [];
        for (let ly = 0; ly <= shaft; ly++) marks.push({ lx: 0, ly, part: ly === 0 ? 'grip' : 'haft' });
        const head = shaft + 1;
        [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2]].forEach((pair) => {
          marks.push({ lx: pair[0], ly: head + pair[1], part: pair[1] === 2 ? 'tip' : 'blade' });
        });
        return marks;
      };
      const bow = (drawn) => {
        const marks = [];
        for (let ly = 1; ly <= 8; ly++) marks.push({ lx: 0, ly, part: 'wood' });
        marks.push({ lx: 1, ly: 2, part: 'edge' });
        marks.push({ lx: 1, ly: 7, part: 'edge' });
        marks.push({ lx: 0, ly: 4, part: 'grip' });
        marks.push({ lx: 0, ly: 5, part: 'grip' });
        const stringX = drawn ? 3 : 1;
        for (let ly = 3; ly <= 6; ly++) marks.push({ lx: stringX, ly, part: 'string' });
        if (drawn) {
          marks.push({ lx: 4, ly: 4, part: 'haft' });
          marks.push({ lx: 5, ly: 4, part: 'haft' });
          marks.push({ lx: 6, ly: 4, part: 'tip' });
          marks.push({ lx: 6, ly: 3, part: 'edge' });
        }
        return marks;
      };
      const staff = (len) => {
        const marks = straight(len, 0, false).map((mark) => (
          mark.part === 'guard' ? { lx: mark.lx, ly: mark.ly, part: 'haft' } : mark
        ));
        marks.push({ lx: -1, ly: len, part: 'tip' });
        marks.push({ lx: 1, ly: len, part: 'tip' });
        marks.push({ lx: -1, ly: len + 1, part: 'edge' });
        marks.push({ lx: 0, ly: len + 1, part: 'tip' });
        marks.push({ lx: 1, ly: len + 1, part: 'edge' });
        marks.push({ lx: 0, ly: len + 2, part: 'tip' });
        return marks;
      };
      let held;
      if (kind === 'dagger') held = { marks: straight(4 + Math.floor(wq / 2), 1, false) };
      else if (kind === 'longsword') held = { marks: straight(8 + wq, 2, true) };
      else if (kind === 'scimitar') held = { marks: curved(7 + wq) };
      else if (kind === 'mace') held = { marks: mace(6 + Math.floor(wq / 2)) };
      else if (kind === 'shortbow') held = { marks: bow(pose === 'draw'), ox: 0, oy: 17 };
      else if (kind === 'staff') held = { marks: staff(6 + wq) };
      else held = { marks: straight(6 + wq, 1, true) };
      let ox = 2;
      let oy = 14;
      let dx = 0;
      let dy = -1;
      if (kind === 'shortbow') {
        ox = 1;
        oy = 17;
      } else if (kind === 'scimitar' && pose !== 'windup' && pose !== 'strike') {
        ox = 3;
      } else if (kind === 'staff' && pose === 'cast') {
        ox = 2;
        oy = 13;
        dx = -0.45;
        dy = -1;
      } else if (pose === 'windup') {
        ox = 2;
        oy = 11;
        dx = -0.72;
        dy = -1;
      } else if (pose === 'strike') {
        ox = 6;
        oy = 12;
        dx = 1.05;
        dy = -0.78;
      }
      if (held.ox != null) ox = held.ox;
      if (held.oy != null) oy = held.oy;
      stamp(ox, oy, dx, dy, held.marks);
      if (kind === 'staff' && pose === 'cast') {
        const mag = Math.hypot(dx, dy) || 1;
        const tipLy = 8 + wq;
        put(Math.round(ox + tipLy * dx / mag) + 1, Math.round(oy + tipLy * dy / mag) - 1, '#ffffff');
      }
    }

    if (opts && opts.clear) ctx.clearRect(0, 0, W, H);
    else {
      ctx.fillStyle = '#c4a574';
      ctx.fillRect(0, 0, W, H);
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!grid[y][x]) continue;
        ctx.fillStyle = grid[y][x];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  let worldTables = null;
  let tablesWait = null;

  function attachTables(data) {
    if (!data || !worldTables) return data;
    if (!data.megaTable) data.megaTable = worldTables.megaTable;
    if (!data.lampTable) data.lampTable = worldTables.lampTable;
    if (!data.skillTree) data.skillTree = worldTables.skillTree;
    const lootById = {};
    (worldTables.crates || []).forEach((crate) => {
      if (crate && crate.id) lootById[crate.id] = crate.loot;
    });
    if (Array.isArray(data.crates)) {
      data.crates = data.crates.map((crate) => {
        if (!crate || crate.loot) return crate;
        return Object.assign({}, crate, { loot: lootById[crate.id] || null });
      });
    } else if (worldTables.crates) {
      data.crates = worldTables.crates;
    }
    return data;
  }

  function loadTables() {
    if (worldTables) return Promise.resolve(worldTables);
    if (!tablesWait) {
      tablesWait = fetch('/api/spoops?tables=1').then((res) => res.json()).then((data) => {
        worldTables = data || {};
        return worldTables;
      }).catch(() => {
        tablesWait = null;
        return {};
      });
    }
    return tablesWait;
  }

  async function api(path, options) {
    const tablesReady = loadTables();
    const res = await fetch(path, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || res.statusText || 'Request failed');
      err.payload = data;
      throw err;
    }
    await tablesReady;
    return attachTables(data);
  }

  function itemLine(item) {
    if (!item) return '<span class="text-slate-600">Empty</span>';
    return '<span class="text-slate-100">' + escapeHtml(item.name) + '</span>';
  }

  let lastState = null;

  function mountDebug(state) {
    let panel = document.getElementById('spoop-debug');
    if (!state.debug) {
      if (panel) panel.remove();
      return;
    }
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'spoop-debug';
      panel.className = 'fixed bottom-4 right-4 z-40 w-72 rounded-lg border border-amber-700/60 bg-slate-900/95 shadow-xl p-3 text-xs';
      document.body.appendChild(panel);
    }
    const next = state.nextEvent ? state.nextEvent.label : 'No event';
    const happened = (state.happened || []).slice(-6);
    panel.innerHTML =
      '<div class="flex items-center justify-between gap-2 mb-2">' +
        '<span class="font-semibold text-amber-300">Debug clock</span>' +
        '<span class="text-slate-400">' + (state.useSim ? 'Simulated' : 'Real') + '</span>' +
      '</div>' +
      '<p class="text-slate-200 mb-2">' + escapeHtml(state.clockLabel) + '</p>' +
      '<p class="text-slate-500 mb-2">Next: ' + escapeHtml(next) + '</p>' +
      '<div class="flex flex-wrap gap-1 mb-2">' +
        '<button type="button" data-debug="next" class="px-2 py-1 rounded bg-amber-500 text-slate-900 font-semibold">Next event</button>' +
        '<button type="button" data-debug="day" class="px-2 py-1 rounded bg-slate-700 text-slate-100">+1 day</button>' +
        '<button type="button" data-debug="week" class="px-2 py-1 rounded bg-slate-700 text-slate-100">+7 days</button>' +
        '<button type="button" data-debug="month" class="px-2 py-1 rounded bg-slate-700 text-slate-100">+30 days</button>' +
      '</div>' +
      '<div class="flex flex-wrap gap-1">' +
        '<button type="button" data-debug="real" class="px-2 py-1 rounded bg-slate-800 text-slate-300">Use real clock</button>' +
        '<button type="button" data-debug="reset" class="px-2 py-1 rounded bg-slate-800 text-rose-300">Reset spoop</button>' +
      '</div>' +
      (state.useSim
        ? '<div class="flex flex-wrap gap-1 mt-2">' +
            '<button type="button" data-debug="domain-ready" class="px-2 py-1 rounded bg-slate-700 text-slate-100">Open Domain</button>' +
            '<button type="button" data-debug="domain-now" class="px-2 py-1 rounded bg-slate-700 text-slate-100">Start Domain fight</button>' +
            '<button type="button" data-debug="domain-end" class="px-2 py-1 rounded bg-slate-700 text-slate-100">End season</button>' +
          '</div>'
        : '') +
      (happened.length
        ? '<ul class="mt-2 space-y-1 text-slate-400 max-h-28 overflow-auto">' + happened.map((line) => '<li>' + escapeHtml(line) + '</li>').join('') + '</ul>'
        : '');
    panel.querySelectorAll('[data-debug]').forEach((btn) => {
      btn.addEventListener('click', () => onDebug(btn.getAttribute('data-debug')));
    });
  }

  async function onDebug(op) {
    try {
      let body;
      if (op === 'next') body = { action: 'debug', op: 'next' };
      else if (op === 'day') body = { action: 'debug', op: 'days', days: 1 };
      else if (op === 'week') body = { action: 'debug', op: 'days', days: 7 };
      else if (op === 'month') body = { action: 'debug', op: 'days', days: 30 };
      else if (op === 'real') body = { action: 'debug', op: 'real' };
      else if (op === 'reset') {
        if (!window.confirm('Reset SpoopSpooply back to a new spoop?')) return;
        body = { action: 'debug', op: 'reset' };
      }
      else if (op === 'domain-ready' || op === 'domain-now' || op === 'domain-end') {
        body = { action: 'debug', op: op };
      }
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      render(data);
    } catch (err) {
      window.alert(err.message);
    }
  }

  function wornIcons(spoop) {
    const slots = ['head', 'cape', 'neck', 'ammo', 'weapon', 'body', 'shield', 'legs', 'gloves', 'boots', 'ring'];
    return slots.map((slot) => {
      const item = spoop.equipped && spoop.equipped[slot];
      if (!item || !item.osrsId) return '';
      return '<img src="/api/spoops?icon=1&id=' + item.osrsId + '" alt="" title="' + escapeHtml(item.name) + '">';
    }).join('');
  }

  // gielinor-map.png: tile (1120, 4096) is the top-left, 0.25 px per tile, 704×391.
  const GIELINOR = { x0: 1120, yTop: 4096, scale: 0.25, w: 704, h: 391 };

  function mapPercent(x, y) {
    const gx = Number(x);
    const gy = Number(y);
    if (!Number.isFinite(gx) || !Number.isFinite(gy)) return { left: 62, top: 56 };
    return {
      left: ((gx - GIELINOR.x0) * GIELINOR.scale) / GIELINOR.w * 100,
      top: ((GIELINOR.yTop - gy) * GIELINOR.scale) / GIELINOR.h * 100,
    };
  }

  function renderMap(spoops) {
    const groups = {};
    spoops.forEach((spoop) => {
      const id = (spoop.activity && spoop.activity.id) || '';
      if (!groups[id]) groups[id] = [];
      groups[id].push(spoop);
    });
    const pins = spoops.map((spoop) => {
      const act = spoop.activity || {};
      const pt = mapPercent(act.x, act.y);
      const mates = groups[act.id] || [spoop];
      const index = Math.max(0, mates.indexOf(spoop));
      let left = pt.left;
      let top = pt.top;
      if (mates.length > 1) {
        const angle = (index / mates.length) * Math.PI * 2 - Math.PI / 2;
        left += Math.cos(angle) * 2.4;
        top += Math.sin(angle) * 1.8;
      }
      left = Math.max(4, Math.min(96, left));
      top = Math.max(5, Math.min(94, top));
      const style = ['melee', 'ranged', 'magic', 'skilling', 'quest'].includes(act.style) ? act.style : 'melee';
      const low = top < 12 ? ' is-low' : '';
      return '<a class="spoop-pin' + low + '" data-spoop="' + escapeHtml(spoopKey(spoop)) + '" href="/spoop.html?name=' + encodeURIComponent(spoopKey(spoop)) + '" style="left:' + left.toFixed(2) + '%;top:' + top.toFixed(2) + '%">' +
        '<span class="spoop-pin-tip">' +
          '<span class="spoop-pin-name">' + escapeHtml(spoop.name) + '</span>' +
          '<span class="spoop-pin-act">' + escapeHtml(act.name || '') + '</span>' +
        '</span>' +
        '<span class="spoop-pin-orb spoop-pin-' + style + '"></span>' +
      '</a>';
    }).join('');
    return '<section class="gielinor-wrap">' +
      '<p class="gielinor-kicker">On Gielinor</p>' +
      '<div class="gielinor">' +
        '<div class="gielinor-stage">' +
          '<img class="gielinor-map" src="/assets/gielinor-map-2x.png" alt="Map of Gielinor" width="1408" height="782">' +
          '<div class="gielinor-tiles" aria-hidden="true"></div>' +
          pins +
        '</div>' +
        '<div class="gielinor-zoom" role="group" aria-label="Map zoom">' +
          '<button type="button" data-zoom="in" aria-label="Zoom in">+</button>' +
          '<button type="button" data-zoom="out" aria-label="Zoom out">−</button>' +
          '<button type="button" data-zoom="reset" aria-label="Reset map">↺</button>' +
        '</div>' +
      '</div>' +
      '<p class="gielinor-credit">Scroll or pinch to zoom. Drag to look around. Map tiles from the <a href="https://maps.runescape.wiki/osrs/" target="_blank" rel="noreferrer">Old School RuneScape Wiki</a>. Game map by Jagex.</p>' +
    '</section>';
  }

  function mountMapZoom(root) {
    const view = root.querySelector('.gielinor');
    const stage = root.querySelector('.gielinor-stage');
    if (!view || !stage) return;
    let scale = 1;
    let x = 0;
    let y = 0;
    let drag = null;
    const pointers = new Map();

    function clamp() {
      const vw = view.clientWidth;
      const vh = view.clientHeight;
      const sw = stage.offsetWidth * scale;
      const sh = stage.offsetHeight * scale;
      x = Math.min(0, Math.max(Math.min(0, vw - sw), x));
      y = Math.min(0, Math.max(Math.min(0, vh - sh), y));
    }

    const tiles = stage.querySelector('.gielinor-tiles');
    // Wiki surface tiles are 256px. A higher zoom covers fewer squares, so each one is sharper.
    // File index * span is the south-west corner.
    const TILE_LEVELS = [
      { z: 0, span: 256, until: 1.8 },
      { z: 1, span: 128, until: 3.4 },
      { z: 2, span: 64, until: 6.2 },
      { z: 3, span: 32, until: Infinity },
    ];
    const TILE_ROOT = 'https://maps.runescape.wiki/osrs/tiles/0_2019-10-31_1/';
    const worldW = GIELINOR.w / GIELINOR.scale;
    const worldH = GIELINOR.h / GIELINOR.scale;

    function tileLevel() {
      return TILE_LEVELS.find((level) => scale < level.until) || TILE_LEVELS[TILE_LEVELS.length - 1];
    }

    function revealTile(img, tile) {
      try {
        const ctx = tile.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, tile.width, tile.height);
        const image = ctx.getImageData(0, 0, tile.width, tile.height);
        const data = image.data;
        let visible = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] < 4 && data[i + 1] < 4 && data[i + 2] < 4) data[i + 3] = 0;
          else visible += 1;
        }
        if (visible < 32) return false;
        ctx.putImageData(image, 0, 0);
        return true;
      } catch (err) {
        return false;
      }
    }

    function syncTiles() {
      if (!tiles) return;
      const level = tileLevel();
      const stageW = stage.offsetWidth;
      const stageH = stage.offsetHeight;
      stage.classList.toggle('is-detail', !!(stageW && stageH));
      if (!stageW || !stageH) return;
      const viewW = view.clientWidth / scale;
      const viewH = view.clientHeight / scale;
      const left = -x / scale;
      const top = -y / scale;
      const gameX0 = GIELINOR.x0 + (left / stageW) * worldW;
      const gameX1 = GIELINOR.x0 + ((left + viewW) / stageW) * worldW;
      const gameY1 = GIELINOR.yTop - (top / stageH) * worldH;
      const gameY0 = GIELINOR.yTop - ((top + viewH) / stageH) * worldH;
      const tx0 = Math.floor(gameX0 / level.span) - 1;
      const tx1 = Math.floor(gameX1 / level.span) + 1;
      const ty0 = Math.floor(gameY0 / level.span) - 1;
      const ty1 = Math.floor(gameY1 / level.span) + 1;
      const want = new Set();
      for (let tx = tx0; tx <= tx1; tx += 1) {
        for (let ty = ty0; ty <= ty1; ty += 1) {
          if (tx < 0 || ty < 0) continue;
          want.add(level.z + '_' + tx + '_' + ty);
        }
      }
      tiles.querySelectorAll('.gielinor-tile').forEach((img) => {
        if (!want.has(img.dataset.tile)) img.remove();
      });
      want.forEach((key) => {
        if (tiles.querySelector('[data-tile="' + key + '"]')) return;
        const parts = key.split('_');
        const tx = Number(parts[1]);
        const ty = Number(parts[2]);
        const tile = document.createElement('canvas');
        tile.className = 'gielinor-tile';
        tile.dataset.tile = key;
        tile.width = 256;
        tile.height = 256;
        const leftPct = ((tx * level.span - GIELINOR.x0) / worldW) * 100;
        const topPct = ((GIELINOR.yTop - (ty + 1) * level.span) / worldH) * 100;
        tile.style.left = leftPct + '%';
        tile.style.top = topPct + '%';
        tile.style.width = 'calc(' + ((level.span / worldW) * 100) + '% + 1px)';
        tile.style.height = 'calc(' + ((level.span / worldH) * 100) + '% + 1px)';
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.addEventListener('load', () => {
          if (!tile.isConnected) return;
          if (revealTile(img, tile)) tile.classList.add('is-in');
          else tile.remove();
        });
        img.addEventListener('error', () => tile.remove());
        img.src = TILE_ROOT + level.z + '/0_' + tx + '_' + ty + '.png';
        tiles.appendChild(tile);
      });
    }

    function apply() {
      stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      // Dots shrink past the map scale so the tile stays visible. Labels shrink less so the names stay readable.
      // The last step to full zoom grows both a little, and only then.
      const full = Math.min(1, Math.max(0, (scale - 7) / (8 - 7)));
      const boost = 1 + 0.22 * full;
      stage.style.setProperty('--pin-scale', (boost / Math.pow(scale, 1.35)).toFixed(4));
      stage.style.setProperty('--label-scale', Math.pow(scale, 0.22).toFixed(4));
      syncTiles();
    }

    function reveal(pin) {
      if (!pin || scale <= 1.05) return;
      const viewRect = view.getBoundingClientRect();
      const pinRect = pin.getBoundingClientRect();
      const pad = 36;
      const outside = pinRect.left < viewRect.left + pad || pinRect.right > viewRect.right - pad ||
        pinRect.top < viewRect.top + pad || pinRect.bottom > viewRect.bottom - pad;
      if (!outside) return;
      x += (viewRect.left + viewRect.width / 2) - (pinRect.left + pinRect.width / 2);
      y += (viewRect.top + viewRect.height / 2) - (pinRect.top + pinRect.height / 2);
      clamp();
      apply();
    }

    function zoomAt(clientX, clientY, next) {
      const rect = view.getBoundingClientRect();
      const ox = clientX - rect.left;
      const oy = clientY - rect.top;
      const clamped = Math.min(8, Math.max(1, next));
      const k = clamped / scale;
      x = ox - (ox - x) * k;
      y = oy - (oy - y) * k;
      scale = clamped;
      if (scale === 1) {
        x = 0;
        y = 0;
      }
      clamp();
      apply();
    }

    // A plain wheel scrolls the page. Ctrl or Cmd, or a trackpad pinch (which arrives as ctrl+wheel), zooms.
    const hint = document.createElement('div');
    hint.className = 'gielinor-hint';
    hint.textContent = (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl') + ' + scroll to zoom the map';
    view.appendChild(hint);
    let hintTimer = 0;
    view.addEventListener('wheel', (ev) => {
      if (!ev.ctrlKey && !ev.metaKey) {
        hint.classList.add('is-on');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => hint.classList.remove('is-on'), 1200);
        return;
      }
      ev.preventDefault();
      hint.classList.remove('is-on');
      const factor = Math.min(1.25, Math.max(0.8, Math.exp(-ev.deltaY * 0.01)));
      zoomAt(ev.clientX, ev.clientY, scale * factor);
    }, { passive: false });

    view.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('.gielinor-zoom')) return;
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pointers.size === 1) {
        drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, originX: x, originY: y };
        view.classList.add('is-drag');
      }
      view.setPointerCapture(ev.pointerId);
    });

    view.addEventListener('pointermove', (ev) => {
      const prev = pointers.get(ev.pointerId);
      if (!prev) return;
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pointers.size >= 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (!view._pinchDist) view._pinchDist = dist;
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        zoomAt(midX, midY, scale * (dist / view._pinchDist));
        view._pinchDist = dist;
        if (drag) drag.moved = true;
        return;
      }
      if (!drag || drag.id !== ev.pointerId || scale === 1) return;
      const dx = ev.clientX - drag.x;
      const dy = ev.clientY - drag.y;
      if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 4 || Math.hypot(x - drag.originX, y - drag.originY) > 4) {
        drag.moved = true;
      }
      x += dx;
      y += dy;
      drag.x = ev.clientX;
      drag.y = ev.clientY;
      clamp();
      apply();
    });

    function endPointer(ev) {
      pointers.delete(ev.pointerId);
      if (pointers.size < 2) view._pinchDist = 0;
      if (drag && drag.id === ev.pointerId) {
        view.classList.remove('is-drag');
        if (drag.moved) {
          const block = (clickEv) => {
            clickEv.preventDefault();
            clickEv.stopPropagation();
            view.removeEventListener('click', block, true);
          };
          view.addEventListener('click', block, true);
        }
        drag = null;
      }
    }
    view.addEventListener('pointerup', endPointer);
    view.addEventListener('pointercancel', endPointer);

    view.addEventListener('dblclick', (ev) => {
      if (ev.target.closest('.gielinor-zoom') || ev.target.closest('.spoop-pin')) return;
      zoomAt(ev.clientX, ev.clientY, scale < 4 ? scale * 2 : 1);
    });

    view.querySelectorAll('[data-zoom]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const rect = view.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const op = btn.getAttribute('data-zoom');
        if (op === 'in') zoomAt(cx, cy, scale * 1.4);
        else if (op === 'out') zoomAt(cx, cy, scale / 1.4);
        else zoomAt(cx, cy, 1);
      });
    });

    apply();
    const baseMap = stage.querySelector('.gielinor-map');
    if (baseMap && !baseMap.complete) baseMap.addEventListener('load', syncTiles);

    return { reveal };
  }

  function bindSpoopHover(root, map) {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    root.querySelectorAll('.spoop-card, .spoop-pin, .spoop-feed-item').forEach((el) => {
      const key = el.getAttribute('data-spoop');
      if (!key) return;
      const mates = () => Array.from(root.querySelectorAll('[data-spoop]')).filter((other) => other.getAttribute('data-spoop') === key);
      el.addEventListener('pointerenter', () => {
        mates().forEach((other) => other.classList.add('is-hot'));
        if (map && !el.classList.contains('spoop-pin')) {
          const pin = mates().find((other) => other.classList.contains('spoop-pin'));
          if (pin) map.reveal(pin);
        }
      });
      el.addEventListener('pointerleave', () => {
        mates().forEach((other) => other.classList.remove('is-hot'));
      });
      el.addEventListener('focus', () => mates().forEach((other) => other.classList.add('is-hot')));
      el.addEventListener('blur', () => mates().forEach((other) => other.classList.remove('is-hot')));
    });
  }

  function nextActionPhrase(kind) {
    if (kind === 'arena') return 'Arena';
    if (kind === 'drop') return 'Activity and loot';
    return 'Next activity';
  }

  function formatRemain(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    if (m > 0) return m + 'm ' + String(s).padStart(2, '0') + 's';
    return s + 's';
  }

  function nextActionHtml(spoop, state, detail) {
    const next = spoop && spoop.nextAction;
    if (!next || !next.at) return '';
    const cls = 'spoop-next';
    return '<p class="' + cls + '" data-next-at="' + escapeHtml(next.at) + '" data-next-kind="' + escapeHtml(next.kind || 'tick') + '" data-next-time="' + escapeHtml(next.time || '') + '" data-next-line="' + escapeHtml(next.line || '') + '"' +
      (detail ? ' data-next-detail="1"' : '') +
      (state && state.useSim ? ' data-sim="1" data-sim-clock="' + escapeHtml(state.clock || '') + '"' : '') +
      '></p>';
  }

  function nextActionText(el) {
    const line = el.getAttribute('data-next-line') || '';
    const what = line || nextActionPhrase(el.getAttribute('data-next-kind'));
    const time = el.getAttribute('data-next-time') || '';
    const at = Date.parse(el.getAttribute('data-next-at') || '');
    if (!line && time) {
      if (el.getAttribute('data-sim') === '1') return what + ' at ' + time + ' ET';
    }
    if (!Number.isFinite(at)) return what;
    if (el.getAttribute('data-sim') === '1') return what;
    const ms = at - Date.now();
    if (ms <= 0) return what;
    return what + ' · in ' + formatRemain(ms);
  }

  let nextTimer = null;
  let nextRefreshAt = 0;

  function paintNextActions() {
    let due = false;
    document.querySelectorAll('[data-next-at]').forEach((el) => {
      const at = Date.parse(el.getAttribute('data-next-at') || '');
      const time = el.getAttribute('data-next-time');
      el.textContent = nextActionText(el);
      if (time) el.title = time + ' ET';
      if (el.getAttribute('data-sim') !== '1' && Number.isFinite(at) && at <= Date.now()) due = true;
    });
    if (!due || document.querySelector('.roll-overlay') || Date.now() < nextRefreshAt) return;
    nextRefreshAt = Date.now() + 15000;
    boot();
  }

  function startNextTimers() {
    paintNextActions();
    paintDomainLeft();
    if (nextTimer) return;
    nextTimer = window.setInterval(() => {
      paintNextActions();
      paintDomainLeft();
    }, 1000);
  }

  function paintDomainLeft() {
    const el = document.querySelector('[data-domain-left]');
    const run = lastState && lastState.domain && lastState.domain.run;
    if (el && run) el.textContent = domainLeftLabel(run);
  }

  function feedLine(text) {
    const parts = String(text || '').split(' — ');
    const time = parts.length > 1 ? parts[0] : '';
    let body = parts.length > 1 ? parts.slice(1).join(' — ') : String(text || '');
    const xp = [];
    body = body.replace(/\+([\d,]+) ([A-Za-z]+) XP/g, (match, amount, skill) => {
      xp.push('+' + amount + ' ' + skill + ' XP');
      return ' ';
    });
    body = body.replace(/\s*[A-Z][A-Za-z']*(?: [A-Za-z']+)* is now level \d+\.?/g, ' ');
    body = body.replace(/\s*[+\-][\d,]+ gold\.?/g, ' ');
    body = body.replace(/\s*Staked [\d,]+ gold, took [\d,]+ from the pot\.?/gi, ' ');
    body = body.replace(/\s*Took [\d,]+ from the pot\.?/gi, ' ');
    body = body.replace(/\s*Skilling paid [\d,]+ extra\.?/gi, ' ');
    body = body.replace(/(?:\s*\.){2,}/g, '.').replace(/\s{2,}/g, ' ').trim();
    body = body.replace(/^\.\s*/, '').replace(/\s+\./g, '.').replace(/\.\s*$/, '.');
    if (body && !/[.!?]$/.test(body)) body += '.';
    return { time, body, xp };
  }

  const FEED_SKILL_ICON = {
    attack: '/assets/Attack_icon.png',
    strength: '/assets/Strength_icon.png',
    defence: '/assets/Defence_icon.png',
    hitpoints: '/assets/Hitpoints_icon.png',
    ranged: '/assets/Ranged_icon.png',
    magic: '/assets/Magic_icon.png',
    prayer: '/assets/Prayer_icon.png',
    agility: '/assets/Agility_icon.png',
    construction: '/assets/Construction_icon.png',
    cooking: '/assets/Cooking_icon.png',
    crafting: '/assets/Crafting_icon.png',
    farming: '/assets/Farming_icon.png',
    firemaking: '/assets/Firemaking_icon.png',
    fishing: '/assets/Fishing_icon.png',
    fletching: '/assets/Fletching_icon.png',
    herblore: '/assets/Herblore_icon.png',
    hunter: '/assets/Hunter_icon.png',
    mining: '/assets/Mining_icon.png',
    runecraft: '/assets/Runecraft_icon.png',
    sailing: '/assets/Sailing_icon.png',
    slayer: '/assets/Slayer_icon.png',
    smithing: '/assets/Smithing_icon.png',
    thieving: '/assets/Thieving_icon.png',
    woodcutting: '/assets/Woodcutting_icon.png',
  };

  const FEED_MARK = {
    quest: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 3.5h9.2L19 7.2V20.5H6z"/><path fill="#1a1030" d="M15 3.8V8h4.1"/><path fill="none" stroke="#1a1030" stroke-width="1.2" d="M8.5 12h7M8.5 15h5"/></svg>',
    'quest-done': '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 3.5h9.2L19 7.2V20.5H6z"/><path fill="#2a2208" d="M15 3.8V8h4.1"/><path fill="none" stroke="#2a2208" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M8.4 13.2l2.3 2.3 4.8-5"/></svg>',
    loot: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 9h16v10.5H4z"/><path fill="currentColor" d="M3 7.2h18v2.4H3z"/><path fill="#102018" d="M11 9h2v10.5h-2z"/></svg>',
    pet: '<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2.1" fill="currentColor"/><circle cx="12" cy="6.2" r="2.1" fill="currentColor"/><circle cx="17" cy="8" r="2.1" fill="currentColor"/><ellipse cx="12" cy="15.2" rx="5.2" ry="4" fill="currentColor"/></svg>',
  };

  function crateIcon(tint) {
    return '<svg class="crate-icon" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="#8a5a2b" stroke="#2a180a" stroke-width="1" d="M3.5 6.5h17v14h-17z"/>' +
      '<path fill="none" stroke="#5a3616" stroke-width="1" d="M3.5 11.2h17M3.5 15.8h17"/>' +
      '<path fill="none" stroke="#5a3616" stroke-width="1.4" d="M4.5 7.5l15 12"/>' +
      '<path fill="' + tint + '" stroke="#1a120c" stroke-width="0.6" d="M3 5h18v2.8H3zM3 19.2h18V22H3zM3 5h2.4v17H3zM18.6 5H21v17h-2.6z"/>' +
    '</svg>';
  }

  function feedKind(body, xp) {
    const text = body || '';
    if (/^found /i.test(text) || /rare drop/i.test(text)) return { kind: 'loot', label: 'Found gear' };
    if (/followed them home/i.test(text)) return { kind: 'pet', label: 'Pet' };
    if (/\bpk\b/i.test(text) || /^challenged /i.test(text) || /\bduel\b/i.test(text)) return { kind: 'pk', label: 'PK' };
    if (/^spoopfight/i.test(text) || /^fought /i.test(text)) return { kind: 'arena', label: 'Arena' };
    if (/^died\b/i.test(text)) return { kind: 'death', label: 'Died' };
    if (/^killed /i.test(text)) return { kind: 'boss', label: 'Boss kill' };
    if (/^finished /i.test(text) || / and finished it/i.test(text)) return { kind: 'quest-done', label: 'Finished a quest' };
    if (/^started /i.test(text) || /^still on /i.test(text)) return { kind: 'quest', label: 'On a quest' };
    const skill = xp.length ? xp[0].replace(/^\+[\d,]+\s+/, '').replace(/ XP$/, '').toLowerCase() : '';
    if (/^(kept at|wandered off to) /i.test(text) || skill) return { kind: 'train', label: skill ? 'Training ' + skill : 'Training', skill: skill };
    return { kind: 'activity', label: 'Activity' };
  }

  function feedMark(kind) {
    const title = escapeHtml(kind.label);
    if (kind.kind === 'train') {
      const src = FEED_SKILL_ICON[kind.skill] || '/assets/Skills_icon.png';
      return '<img class="spoop-feed-icon" src="' + src + '" alt="" title="' + title + '">';
    }
    if (kind.kind === 'pk') return '<img class="spoop-feed-icon" src="/assets/Skull_(status)_icon.png" alt="" title="' + title + '">';
    if (kind.kind === 'death') return '<img class="spoop-feed-icon" src="/assets/Hitpoints_icon.png" alt="" title="' + title + '">';
    if (kind.kind === 'arena' || kind.kind === 'boss') return '<img class="spoop-feed-icon" src="/assets/Combat_icon.png" alt="" title="' + title + '">';
    if (kind.kind === 'activity') return '<img class="spoop-feed-icon" src="/assets/Skills_icon.png" alt="" title="' + title + '">';
    return '<span class="spoop-feed-mark is-' + kind.kind + '" title="' + title + '">' + (FEED_MARK[kind.kind] || '') + '</span>';
  }

  function renderFeed(spoops) {
    const rows = [];
    spoops.forEach((spoop) => {
      (spoop.log || []).forEach((row) => {
        const line = feedLine(row.text);
        if (!line.body && !line.xp.length) return;
        const kind = feedKind(line.body, line.xp);
        rows.push({
          at: Date.parse(row.at) || 0,
          time: line.time,
          body: line.body,
          xp: line.xp,
          name: spoop.name,
          key: spoopKey(spoop),
          kind: kind,
        });
      });
    });
    const picked = feedSort === 'recent' ? rows : rows.filter((row) => row.name === feedSort);
    picked.sort((a, b) => b.at - a.at);
    const items = picked.slice(0, 80).map((row) => {
      const xp = row.xp.length ? '<p class="spoop-feed-xp">' + row.xp.map(escapeHtml).join(' · ') + '</p>' : '';
      const body = row.body ? '<p class="spoop-feed-do">' + escapeHtml(row.body) + '</p>' : '';
      const find = row.kind.kind === 'loot' ? ' is-find' : '';
      return '<li><a class="spoop-feed-item is-' + row.kind.kind + find + '" data-spoop="' + escapeHtml(row.key) + '" href="/spoop.html?name=' + encodeURIComponent(row.key) + '">' +
        feedMark(row.kind) +
        '<span class="spoop-feed-copy">' +
          '<span class="spoop-feed-who"><span>' + escapeHtml(row.name) + '</span><time>' + escapeHtml(row.time) + '</time></span>' +
          body + xp +
        '</span>' +
      '</a></li>';
    }).join('');
    const seen = {};
    const choices = spoops.filter((spoop) => {
      if (!spoop.name || seen[spoop.name]) return false;
      seen[spoop.name] = true;
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
    const options = '<option value="recent"' + (feedSort === 'recent' ? ' selected' : '') + '>Recent</option>' +
      choices.map((spoop) => '<option value="' + escapeHtml(spoop.name) + '"' + (feedSort === spoop.name ? ' selected' : '') + '>' + escapeHtml(spoop.name) + '</option>').join('');
    return '<aside class="spoop-feed" aria-label="Activity">' +
      '<div class="spoop-feed-head">' +
        '<h2>Activity</h2>' +
        '<label class="spoop-feed-sort">Sort ' +
          '<select aria-label="Sort activity">' + options + '</select>' +
        '</label>' +
      '</div>' +
      (items ? '<ol class="spoop-feed-list">' + items + '</ol>' : '<p class="spoop-log-empty">Nothing recorded yet.</p>') +
    '</aside>';
  }

  let feedSort = 'recent';
  let auctionQuery = '';
  let auctionSort = 'new';
  let auctionSlot = '';
  let auctionBusy = false;
  let auctionTimer = null;

  function bindFeedSort(root, spoops) {
    const select = root.querySelector('.spoop-feed-sort select');
    if (!select) return;
    select.addEventListener('change', () => {
      feedSort = select.value || 'recent';
      const head = select.closest('.spoop-feed-head');
      if (!head) return;
      const fresh = document.createElement('div');
      fresh.innerHTML = renderFeed(spoops);
      const list = fresh.querySelector('.spoop-feed-list, .spoop-log-empty');
      while (head.nextSibling) head.nextSibling.remove();
      if (list) head.after(list);
    });
  }

  function renderList(state) {
    const root = document.getElementById('spoop-root');
    const spoops = state.spoops || [];
    const cards = spoops.map((spoop) => {
      const owner = spoop.owner && spoop.owner !== spoop.name
        ? '<p class="spoop-owner">' + escapeHtml(spoop.owner) + '</p>'
        : '';
      return (
        '<a href="/spoop.html?name=' + encodeURIComponent(spoopKey(spoop)) + '" class="spoop-card" data-spoop="' + escapeHtml(spoopKey(spoop)) + '">' +
          '<canvas class="spoop-sprite" width="16" height="24" data-spoop="' + escapeHtml(spoopKey(spoop)) + '"></canvas>' +
          '<h2>' + escapeHtml(spoop.name) + '</h2>' +
          owner +
          (spoop.social && spoop.social.title
            ? '<p class="spoop-card-title" title="' + escapeHtml(spoop.social.title.detail) + '">' + escapeHtml(spoop.social.title.name) + '</p>'
            : '') +
          '<dl class="spoop-stats">' +
            '<div><dt>Combat</dt><dd>' + spoop.combat + '</dd></div>' +
            '<div><dt title="Average of the 14 worn slots. Empty counts as 0. A full set of crude bronze is 1.">Gear</dt><dd>' + (spoop.gearRating || 0) + '</dd></div>' +
            '<div><dt>Arena</dt><dd>' + spoop.arenaWins + '–' + spoop.arenaLosses + '</dd></div>' +
            '<div><dt>Duels</dt><dd>' + (spoop.duelWins || 0) + '–' + (spoop.duelLosses || 0) + '</dd></div>' +
            '<div class="is-wide"><dt>Gold</dt><dd>' + Number(spoop.gold || 0).toLocaleString() + '</dd></div>' +
          '</dl>' +
          '<p class="spoop-act">' + escapeHtml(spoop.activity.name) + '</p>' +
          (spoop.follower
            ? '<p class="spoop-next">Followed by ' + escapeHtml(spoop.follower.name) + '</p>'
            : '') +
          (spoop.gearGate && spoop.gearGate.idle
            ? '<p class="spoop-next">' + escapeHtml(spoop.gearGate.place) + ' · ' + spoop.gearGate.hoursLeft + 'h of ' + escapeHtml(spoop.gearGate.lootName) + ' drops</p>'
            : '') +
          nextActionHtml(spoop, state) +
        '</a>'
      );
    }).join('');
    const board = cards ? '<div class="spoop-grid">' + cards + '</div>' : '<p class="spoop-log-empty">No spoops yet.</p>';
    root.innerHTML = '<div class="spoop-main">' + domainBannerHtml(state) + duelBarHtml(state) + pkBannerHtml(state.pk) + renderMap(spoops) + feudsStrip(state) + board + '</div>' + renderFeed(spoops);
    const map = mountMapZoom(root);
    bindSpoopHover(root, map);
    bindFeedSort(root, spoops);
    bindDuelBar(root);
    bindDomain(root, state);
    paint(state);
  }

  function questStatus(activity) {
    if (activity && activity.errand) return 'Errand';
    if (activity && activity.boss) return 'Boss';
    if (activity && activity.clue) {
      const left = activity.hoursLeft || 0;
      const total = activity.hours || 1;
      if (left > 0 && left === total - 1) return 'Started this hour.';
      if (left > 1) return 'Still on it. ' + left + ' hours left.';
      if (left === 1) return 'Still on it. One hour left.';
      if (total <= 1) return 'Started and finished this hour.';
      return 'Finished this hour.';
    }
    if (!activity || !activity.quest) {
      const skill = activity && activity.skill ? activity.skill : '';
      return activity && activity.idle ? 'Idle ground · training ' + skill : 'Training ' + skill;
    }
    const left = activity.hoursLeft || 0;
    const total = activity.hours || 1;
    if (left > 0 && left === total - 1) return 'Started this hour.';
    if (left > 1) return 'Still on it. ' + left + ' hours left.';
    if (left === 1) return 'Still on it. One hour left.';
    if (total <= 1) return 'Started and finished this hour.';
    return 'Finished this hour.';
  }

  function activityLog(spoop) {
    const rows = (spoop.log || []).slice(0, 20);
    const schedule = spoop.nextAction && spoop.nextAction.line
      ? '<li class="is-next"><time>Next</time><p>' + escapeHtml(spoop.nextAction.line) + '</p></li>'
      : '';
    if (!rows.length && !schedule) return '<p class="spoop-log-empty">Nothing recorded yet.</p>';
    return '<ol class="spoop-log-list">' + schedule + rows.map((row) => {
      const text = String(row.text || '');
      const parts = text.split(' — ');
      const time = parts.length > 1 ? parts[0] : '';
      const body = parts.length > 1 ? parts.slice(1).join(' — ') : text;
      return '<li><time>' + escapeHtml(time) + '</time><p>' + escapeHtml(body) + '</p></li>';
    }).join('') + '</ol>';
  }

  function bar(pct) {
    const w = Math.max(0, Math.min(100, Math.round((Number(pct) || 0) * 100)));
    return '<div class="spoop-bar flex-1"><span style="width:' + w + '%"></span></div>';
  }

  const BELT_GEM = { melee: '#e24b4b', ranged: '#3dba5a', magic: '#5b8def', prayer: '#f0d060', defence: '#d5d8e0' };

  function beltIcon(item) {
    const strap = TIER_COLORS[item && item.tier] || '#c4a46a';
    const gem = BELT_GEM[item && item.lean] || BELT_GEM.defence;
    return '<svg class="belt-icon" viewBox="0 0 32 32" aria-hidden="true">' +
      '<rect x="1" y="13" width="30" height="6" fill="' + strap + '" stroke="#1a120c" stroke-width="1"/>' +
      '<rect x="12" y="10" width="8" height="12" fill="#3a2a1c" stroke="#1a120c" stroke-width="1"/>' +
      '<rect x="14" y="14" width="4" height="4" fill="' + gem + '"/>' +
      '<rect x="4" y="15" width="2" height="2" fill="#1a120c"/>' +
      '<rect x="7" y="15" width="2" height="2" fill="#1a120c"/>' +
      '<rect x="23" y="15" width="2" height="2" fill="#1a120c"/>' +
      '<rect x="26" y="15" width="2" height="2" fill="#1a120c"/>' +
    '</svg>';
  }

  function itemIcon(item) {
    if (item && item.slot === 'belt') return beltIcon(item);
    if (!item || !item.osrsId) return '';
    return '<img src="/api/spoops?icon=1&id=' + item.osrsId + '" alt="" width="36" height="36" loading="lazy">';
  }

  const SKILL_ICON = {
    attack: '/assets/Attack_icon.png',
    strength: '/assets/Strength_icon.png',
    defence: '/assets/Defence_icon.png',
    hitpoints: '/assets/Hitpoints_icon.png',
    ranged: '/assets/Ranged_icon.png',
    magic: '/assets/Magic_icon.png',
    prayer: '/assets/Prayer_icon.png',
  };

  const SLOT_LABEL = {
    weapon: 'Weapon', shield: 'Shield', head: 'Head', body: 'Body', legs: 'Legs',
    boots: 'Boots', gloves: 'Hands', cape: 'Cape', neck: 'Neck', ring: 'Ring', ring2: 'Ring 2', ammo: 'Ammo',
    belt: 'Belt', companion: 'Companion',
  };

  const EQUIP_GRID = [
    [null, 'head', null],
    ['cape', 'neck', 'ammo'],
    ['weapon', 'body', 'shield'],
    ['belt', 'legs', null],
    ['gloves', 'boots', 'ring'],
    ['companion', null, 'ring2'],
  ];

  const QUALITY_COLOR = {
    crude: '#9d9d9d',
    worn: '#ffffff',
    standard: '#1eff00',
    fine: '#0070dd',
    sharpened: '#a335ee',
    tempered: '#ff8000',
    masterwork: '#e6cc80',
  };

  function bonusRows(stats, suffixFor) {
    const labels = { stab: 'Stab', slash: 'Slash', crush: 'Crush', magic: 'Magic', range: 'Range', melee: 'Melee str', ranged: 'Ranged str', prayer: 'Prayer' };
    return Object.keys(stats).map((key) => {
      const n = Number(stats[key]) || 0;
      if (!n) return '';
      const tone = n > 0 ? 'text-emerald-400' : 'text-rose-400';
      const suffix = suffixFor && suffixFor[key] ? suffixFor[key] : '';
      const label = key === 'magic' && suffix ? 'Magic dmg' : labels[key];
      return '<div class="flex justify-between gap-3"><span>' + label + '</span><span class="tabular-nums ' + tone + '">' + (n > 0 ? '+' : '') + n + suffix + '</span></div>';
    }).join('');
  }

  function attackSpeedLabel(seconds) {
    // Scale from a stock staff (5.5s) to a fully boosted shortbow (3.6s).
    const tier = Math.max(1, Math.min(10, Math.round(1 + 9 * (5.5 - seconds) / (5.5 - 3.6))));
    const pace = tier === 10 ? 'Fastest' : tier >= 7 ? 'Fast' : tier >= 5 ? 'Normal' : tier >= 2 ? 'Slow' : 'Slowest';
    return pace + ' ' + tier + '/10';
  }

  function itemTip(item, spoop, label) {
    const bonuses = item.bonuses || { attack: {}, defence: {}, other: {} };
    const attack = bonusRows(bonuses.attack || {});
    const defence = bonusRows(bonuses.defence || {});
    const other = bonusRows(bonuses.other || {}, { magic: '%' });
    const block = (title, rows) => rows
      ? '<p class="text-[10px] uppercase tracking-wide text-slate-500 mt-1.5">' + title + '</p>' + rows
      : '';
    const req = item.requirement;
    let reqHtml = '';
    if (req) {
      const skill = spoop && (spoop.skills || []).find((s) => s.id === req.skill);
      const met = !spoop || (skill && skill.level >= req.level);
      reqHtml = '<p class="mt-1.5 ' + (met ? 'text-slate-400' : 'text-rose-300') + '">Requires ' + req.level + ' ' + escapeHtml(req.skillName) + '</p>';
    }
    const rating = item.rating != null
      ? '<p class="text-[10px] uppercase tracking-wide text-slate-500">Rating ' + item.rating + '</p>'
      : '';
    const value = item.value != null
      ? '<p class="text-amber-200 tabular-nums">' + Number(item.value).toLocaleString() + ' gold</p>'
      : '';
    const summary = item.attackSeconds > 0
      ? '<div class="flex flex-wrap items-baseline justify-between">' + value + rating + '</div>' +
        '<p class="flex justify-between"><span>Attack speed</span><span class="text-sky-200 tabular-nums">' +
          attackSpeedLabel(item.attackSeconds) + '</span></p>'
      : value + rating;
    const kicker = label ? '<p class="spoop-tip-kicker">' + escapeHtml(label) + '</p>' : '';
    const mega = item.mega
      ? '<p class="spoop-tip-mega">Megarare' + (item.job ? ' · ' + escapeHtml(item.job) : '') + '</p>'
      : '';
    const job = !item.mega && item.job
      ? '<p class="text-slate-400">' + escapeHtml(item.job) + '</p>'
      : '';
    const manner = item.demeanorLine
      ? '<p class="text-slate-400">' + escapeHtml(item.demeanorLine) + '</p>'
      : '';
    const setHtml = setTip(item.set);
    return '<div class="spoop-tip' + (setHtml ? ' has-set' : '') + '" role="tooltip">' +
      kicker +
      mega +
      '<p class="text-xs" style="color:' + (QUALITY_COLOR[item.quality] || '#fde68a') + '">' + escapeHtml(item.name) + '</p>' +
      job +
      manner +
      summary +
      reqHtml +
      block('Attack', attack) +
      block('Defence', defence) +
      block('Other', other) +
      setHtml +
    '</div>';
  }

  function setTip(set) {
    if (!set || !set.pieces || !set.pieces.length) return '';
    const pieces = set.pieces.map((piece) =>
      '<li class="' + (piece.worn ? 'is-on' : 'is-off') + '">' +
        escapeHtml(piece.name) + ' <span>(' + escapeHtml(piece.slot) + ')</span>' +
      '</li>'
    ).join('');
    const groups = [];
    for (const step of set.steps || []) {
      const last = groups[groups.length - 1];
      if (last && last.count === step.count && last.active === !!step.active) last.lines.push(step.text);
      else groups.push({ count: step.count, active: !!step.active, lines: [step.text] });
    }
    const steps = groups.map((group) =>
      '<div class="spoop-set-step ' + (group.active ? 'is-on' : 'is-off') + '">' +
        '<p>(' + group.count + ') Set</p>' +
        group.lines.map((line) => '<p>' + escapeHtml(line) + '</p>').join('') +
      '</div>'
    ).join('');
    return '<div class="spoop-set">' +
      '<p class="spoop-set-name">' + escapeHtml(set.name) +
        ' <span class="spoop-set-count">' + set.worn + '/' + set.total + '</span></p>' +
      '<ul class="spoop-set-pieces">' + pieces + '</ul>' +
      steps +
    '</div>';
  }

  function wornRival(spoop, item) {
    const equipped = spoop && spoop.equipped;
    if (!equipped || !item) return null;
    if (item.slot === 'ring') {
      const rings = [equipped.ring, equipped.ring2].filter(Boolean);
      if (rings.length < 2) return null;
      return rings.slice().sort((a, b) => (Number(a.score) || 0) - (Number(b.score) || 0))[0];
    }
    return equipped[item.slot] || null;
  }

  function slotTips(item, spoop, gear) {
    if (!item) return '';
    const worn = gear === 'bank' ? wornRival(spoop, item) : null;
    if (worn && String(worn.id) !== String(item.id)) {
      return '<div class="spoop-tips">' + itemTip(worn, spoop, 'Wearing') + itemTip(item, spoop, 'In bank') + '</div>';
    }
    return '<div class="spoop-tips">' + itemTip(item, spoop) + '</div>';
  }

  function slotFrame(item, inner, spoop, sellOrOpts) {
    const opts = sellOrOpts && typeof sellOrOpts === 'object' ? sellOrOpts : {};
    const gear = item && (opts.gear === 'worn' || opts.gear === 'bank') ? opts.gear : '';
    const color = item && QUALITY_COLOR[item.quality];
    const style = color ? ' style="border-color:' + color + '"' : '';
    const tip = slotTips(item, spoop, gear);
    const rate = item && item.rating != null ? '<span class="spoop-rate">' + item.rating + '</span>' : '';
    const gearAttr = gear
      ? ' data-gear="' + gear + '" data-item="' + item.id + '" role="button" aria-haspopup="menu" aria-label="' + escapeHtml(item.name) + '"'
      : '';
    return '<div class="spoop-slot' + (item && item.mega ? ' is-mega' : '') + '"' + gearAttr + style + ' tabindex="0">' + inner + rate + tip + '</div>';
  }

  function gearCell(slot, item, spoop) {
    if (!slot) return '<div></div>';
    const label = SLOT_LABEL[slot] || slot;
    const icon = item ? itemIcon(item) : '';
    const inner = icon
      ? icon
      : '<span class="text-[9px] uppercase tracking-wide text-slate-600 text-center leading-tight px-1">' + escapeHtml(label) + '</span>';
    return slotFrame(item, inner, spoop, { gear: item ? 'worn' : '' });
  }

  function bossGrid(spoop) {
    const bosses = spoop.bosses || [];
    const total = bosses.reduce((sum, boss) => sum + (Number(boss.kc) || 0), 0);
    const cells = bosses.map((boss) => {
      const kc = Number(boss.kc) || 0;
      const title = boss.name + ' — ' + kc.toLocaleString() + (kc === 1 ? ' kill' : ' kills');
      const count = kc ? '<span class="boss-kc-count">' + kc.toLocaleString() + '</span>' : '';
      return '<span class="boss-kc' + (kc ? '' : ' is-zero') + '" title="' + escapeHtml(title) + '">' +
        '<img src="' + escapeHtml(boss.icon) + '" alt="' + escapeHtml(boss.name) + '" width="40" height="40">' +
        count +
      '</span>';
    }).join('');
    if (!bosses.length) return '<p class="text-slate-600 text-sm">No bosses yet.</p>';
    return '<p class="text-xs text-slate-500 tabular-nums mb-2">' + total.toLocaleString() + ' kills</p>' +
      '<div class="boss-kc-grid">' + cells + '</div>';
  }

  function spoopLink(key, name) {
    return '<a href="/spoop.html?name=' + encodeURIComponent(key) + '">' + escapeHtml(name) + '</a>';
  }

  function traitBadges(social) {
    const traits = (social && social.traits) || [];
    if (!traits.length) return '';
    return '<ul class="spoop-traits">' + traits.map((trait) =>
      '<li class="spoop-trait is-' + escapeHtml(trait.kind) + '" title="' + escapeHtml(trait.detail) + '">' + escapeHtml(trait.name) + '</li>'
    ).join('') + '</ul>';
  }

  function relationRow(row) {
    const label = row.label
      ? '<span class="spoop-rel-label is-' + escapeHtml(row.label) + '">' + escapeHtml(row.labelName) + '</span>'
      : '<span class="spoop-rel-label">' + (Math.abs(row.affinity) < 5 ? 'Neutral' : row.affinity < 0 ? 'Cool on' : 'Warm to') + '</span>';
    const numbers = 'Likes ' + row.affinity + ' · Respects ' + row.respect;
    const spot = Math.max(0, Math.min(100, (Number(row.affinity) + 100) / 2));
    return '<li class="spoop-rel" title="' + escapeHtml(numbers) + '">' +
      '<p class="spoop-rel-head">' + label + spoopLink(row.key, row.name) + '</p>' +
      '<div class="spoop-rel-meter" aria-label="' + escapeHtml(numbers) + '">' +
        '<i style="left:' + spot.toFixed(1) + '%"></i>' +
      '</div>' +
      (row.reason ? '<p class="spoop-rel-why">' + escapeHtml(row.reason) + '</p>' : '') +
    '</li>';
  }

  function relationsSection(spoop) {
    const social = spoop.social || { sees: [], seenBy: [] };
    const column = (title, rows, empty) =>
      '<div>' +
        '<h4 class="spoop-rel-title">' + escapeHtml(title) + '</h4>' +
        (rows.length
          ? '<ul class="spoop-rel-list">' + rows.map(relationRow).join('') + '</ul>'
          : '<p class="text-slate-600 text-sm">' + escapeHtml(empty) + '</p>') +
      '</div>';
    return '<div class="grid gap-4 md:grid-cols-2">' +
      column('How ' + spoop.name + ' sees others', social.sees || [], 'No strong feelings about anyone yet.') +
      column('How others see ' + spoop.name, social.seenBy || [], 'Nobody has made up their mind yet.') +
    '</div>';
  }

  function peopleBonds(spoop) {
    const social = spoop.social || {};
    const keys = {};
    (social.sees || []).concat(social.seenBy || []).forEach((row) => {
      if (row && row.label && row.key) keys[row.key] = 1;
    });
    return Object.keys(keys).length;
  }

  function raidsSection(spoop) {
    const stats = spoop.raids;
    const num = (n) => Number(n || 0).toLocaleString();
    const head = stats
      ? num(stats.raids) + (stats.raids === 1 ? ' raid' : ' raids') + ' · ' + num(stats.clears) + (stats.clears === 1 ? ' clear' : ' clears')
      : 'No raids yet';
    let body = '<p class="text-slate-600 text-sm mt-3">' + escapeHtml(spoop.name) + ' hasn’t been on a raid yet.</p>';
    if (stats) {
      const tile = (label, value, extra) =>
        '<div class="spoop-raid-stat"><dt>' + escapeHtml(label) + '</dt><dd>' + value + (extra ? ' <small>' + extra + '</small>' : '') + '</dd></div>';
      const tiles = [
        tile('Raids', num(stats.raids)),
        tile('Clears', num(stats.clears)),
        tile('Deaths', num(stats.deaths)),
        tile('Deepest room', num(stats.deepest)),
        tile('Rooms cleared', num(stats.rooms)),
        tile('Bosses killed', num(stats.bosses)),
        tile('Damage dealt', num(stats.damage)),
        tile('Best raid', num(stats.bestDamage), 'dmg'),
        tile('Damage taken', num(stats.taken)),
        tile('Gold', num(stats.gold)),
        tile('Drops', num(stats.drops), stats.rares ? num(stats.rares) + ' rare' : ''),
        tile('Chests', num(stats.chests)),
        tile('Camp heals', num(stats.healed)),
      ].join('');
      const awards = (stats.awards || []).map((award) =>
        '<li class="spoop-raid-award' + (award.count ? '' : ' is-zero') + '" title="' + escapeHtml(award.detail) + '">' +
          escapeHtml(award.name) + ' <strong>×' + num(award.count) + '</strong></li>'
      ).join('');
      const lastRaid = stats.last;
      const lastLine = lastRaid
        ? '<p class="spoop-raid-last">Last raid: <strong>' + escapeHtml(lastRaid.name) + '</strong> · ' +
            escapeHtml(lastRaid.cleared && lastRaid.alive ? 'Cleared' : lastRaid.alive ? 'Survived' : 'Fell to ' + (lastRaid.fell || 'the raid')) +
            ' · ' + num(lastRaid.damage) + ' dmg · ' + num(lastRaid.gold) + ' gold' +
            (lastRaid.awards && lastRaid.awards.length ? ' · ' + escapeHtml(lastRaid.awards.join(', ')) : '') +
          '</p>'
        : '';
      body = '<dl class="spoop-raid-stats">' + tiles + '</dl>' +
        '<ul class="spoop-raid-awards">' + awards + '</ul>' +
        lastLine;
    }
    return '<p class="spoop-panel-lead">' + escapeHtml(head) + '</p>' + body;
  }

  const DETAIL_TABS = ['bosses', 'raids', 'crates', 'arena', 'people', 'activity'];
  const DETAIL_TAB_KEY = 'spoop-detail-tab';

  function detailNarrow() {
    return window.matchMedia('(max-width: 1099px)').matches;
  }

  function readDetailTab() {
    const hash = String(window.location.hash || '').replace(/^#/, '');
    if (DETAIL_TABS.indexOf(hash) >= 0) return hash;
    try {
      const saved = window.localStorage.getItem(DETAIL_TAB_KEY);
      if (DETAIL_TABS.indexOf(saved) >= 0) return saved;
    } catch (err) {}
    return 'crates';
  }

  function showDetailTab(root, id) {
    const tabs = root.querySelector('[data-detail-tabs]');
    if (!tabs) return;
    let tab = DETAIL_TABS.indexOf(id) >= 0 ? id : 'crates';
    if (tab === 'activity' && !detailNarrow()) tab = 'crates';
    tabs.querySelectorAll('[data-tab]').forEach((btn) => {
      const on = btn.getAttribute('data-tab') === tab;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    tabs.querySelectorAll('[data-panel]').forEach((panel) => {
      panel.hidden = panel.getAttribute('data-panel') !== tab;
    });
    const current = tabs.querySelector('[data-tab="' + tab + '"]');
    const list = tabs.querySelector('.spoop-tablist');
    if (current && list && list.scrollWidth > list.clientWidth + 2) {
      const left = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
      list.scrollLeft = Math.max(0, left);
    }
  }

  function rememberDetailTab(id) {
    try { window.localStorage.setItem(DETAIL_TAB_KEY, id); } catch (err) {}
    const next = '#' + id;
    if (window.location.hash !== next) history.replaceState(null, '', next);
  }

  function bindDetailTabs(root) {
    const tabs = root.querySelector('[data-detail-tabs]');
    if (!tabs) return;
    showDetailTab(root, readDetailTab());
    tabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-tab]');
      if (!btn || !tabs.contains(btn)) return;
      const id = btn.getAttribute('data-tab');
      rememberDetailTab(id);
      showDetailTab(root, id);
    });
    const list = tabs.querySelector('[role="tablist"]');
    if (!list) return;
    list.addEventListener('keydown', (ev) => {
      if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].indexOf(ev.key) < 0) return;
      const buttons = Array.prototype.filter.call(list.querySelectorAll('[data-tab]'), (btn) => btn.offsetParent !== null);
      if (!buttons.length) return;
      let index = buttons.indexOf(document.activeElement);
      if (index < 0) index = buttons.findIndex((btn) => btn.getAttribute('aria-selected') === 'true');
      if (ev.key === 'Home') index = 0;
      else if (ev.key === 'End') index = buttons.length - 1;
      else if (ev.key === 'ArrowRight') index = (Math.max(index, 0) + 1) % buttons.length;
      else index = (Math.max(index, 0) - 1 + buttons.length) % buttons.length;
      ev.preventDefault();
      const next = buttons[index];
      next.focus();
      const id = next.getAttribute('data-tab');
      rememberDetailTab(id);
      showDetailTab(root, id);
    });
  }

  if (!window.__spoopDetailTabWatch) {
    window.__spoopDetailTabWatch = true;
    const refreshDetailTab = () => {
      const root = document.getElementById('spoop-root');
      if (root && root.querySelector('[data-detail-tabs]')) showDetailTab(root, readDetailTab());
    };
    window.addEventListener('hashchange', refreshDetailTab);
    window.addEventListener('resize', refreshDetailTab);
  }

  function detailTabButton(id, label, count, extraClass) {
    const badge = count == null
      ? ''
      : '<span class="spoop-tab-count">' + Number(count || 0).toLocaleString() + '</span>';
    return '<button type="button" class="spoop-tab' + (extraClass ? ' ' + extraClass : '') + '" role="tab" id="spoop-tab-' + id + '" data-tab="' + id + '" aria-controls="spoop-panel-' + id + '" aria-selected="false" tabindex="-1">' +
      label + badge +
    '</button>';
  }

  function detailPanel(id, body) {
    return '<div class="spoop-tabpanel rounded-xl border border-slate-700 bg-slate-800/60 p-4" role="tabpanel" id="spoop-panel-' + id + '" data-panel="' + id + '" aria-labelledby="spoop-tab-' + id + '" hidden>' +
      body +
    '</div>';
  }

  const FEUD_VERBS = {
    nemesis: 'wants revenge on',
    rival: 'has it out for',
    contempt: 'can’t stand',
  };

  function feudsStrip(state) {
    const feuds = state.feuds || [];
    if (!feuds.length) return '';
    const rows = feuds.map((row) =>
      '<li>' +
        '<p>' + spoopLink(row.holderKey, row.holder) +
          ' <span class="spoop-feud-vs">' + escapeHtml(row.mutual ? 'and' : (FEUD_VERBS[row.label] || 'has a problem with')) + '</span> ' +
          spoopLink(row.targetKey, row.target) +
          (row.mutual ? ' <span class="spoop-feud-tag">Feud</span>' : '') +
        '</p>' +
        (row.reason ? '<p class="spoop-feud-why">' + escapeHtml(row.reason) + '</p>' : '') +
      '</li>'
    ).join('');
    return '<section class="spoop-feuds"><h3>Bad blood</h3><ul>' + rows + '</ul></section>';
  }

  const BANK_SORTS = [
    ['power', 'Power #'],
    ['type', 'Item type'],
    ['style', 'Attack/Def style'],
    ['alpha', 'A → Z'],
  ];
  const WEAPON_TYPE_ORDER = ['dagger', 'sword', 'longsword', 'scimitar', 'mace', 'shortbow', 'staff'];
  const ARMOR_TYPE_ORDER = ['head', 'body', 'legs', 'shield', 'boots', 'gloves', 'cape', 'neck', 'ammo', 'ring', 'belt', 'companion'];
  const STYLE_GROUPS = [
    ['melee', 'Melee'],
    ['ranged', 'Ranged'],
    ['magic', 'Magic'],
    ['other', 'Other'],
  ];

  function bankSortMap() {
    try {
      const raw = JSON.parse(localStorage.getItem('spoop-bank-sort') || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (err) {
      return {};
    }
  }

  function bankSortFor(spoop) {
    const id = bankSortMap()[spoopKey(spoop)];
    return BANK_SORTS.some((row) => row[0] === id) ? id : 'power';
  }

  function saveBankSort(spoop, id) {
    const all = bankSortMap();
    all[spoopKey(spoop)] = id;
    try { localStorage.setItem('spoop-bank-sort', JSON.stringify(all)); } catch (err) { /* ignore */ }
  }

  function compareName(a, b) {
    return String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' });
  }

  function comparePower(a, b) {
    const rating = (Number(b.rating) || 0) - (Number(a.rating) || 0);
    if (rating) return rating;
    const score = (Number(b.score) || 0) - (Number(a.score) || 0);
    if (score) return score;
    return compareName(a, b);
  }

  function typeRank(item) {
    const slot = item.slot === 'ring2' ? 'ring' : (item.slot || '');
    if (slot === 'weapon') {
      const index = WEAPON_TYPE_ORDER.indexOf(item.baseId);
      return { cat: 0, sub: index >= 0 ? index : WEAPON_TYPE_ORDER.length, id: item.baseId || '' };
    }
    const index = ARMOR_TYPE_ORDER.indexOf(slot);
    return { cat: 1, sub: index >= 0 ? index : ARMOR_TYPE_ORDER.length, id: item.baseId || '' };
  }

  function compareType(a, b) {
    const left = typeRank(a);
    const right = typeRank(b);
    if (left.cat !== right.cat) return left.cat - right.cat;
    if (left.sub !== right.sub) return left.sub - right.sub;
    const id = left.id.localeCompare(right.id);
    if (id) return id;
    return comparePower(a, b);
  }

  function attackStyle(item) {
    const build = item && item.build;
    if (build === 'melee' || build === 'ranged' || build === 'magic') return build;
    if (item && item.slot === 'weapon') {
      if (item.style === 'ranged' || item.style === 'magic') return item.style;
      return 'melee';
    }
    if (item && item.slot === 'ammo') return 'ranged';
    return 'other';
  }

  function sortBankItems(items, mode) {
    const rows = (items || []).slice();
    if (mode === 'alpha') rows.sort(compareName);
    else if (mode === 'type' || mode === 'style') rows.sort(compareType);
    else rows.sort(comparePower);
    return rows;
  }

  function bankLeadHtml(spoop, state) {
    const chests = Number(spoop.megaChests) || 0;
    const chestTable = state.megaTable || {};
    const chestCell = chests
      ? '<div class="spoop-slot is-mega-chest" data-mega-chest role="button" tabindex="0" aria-haspopup="menu" aria-label="' + escapeHtml((chestTable.name || 'Megarare chest') + ', ' + chests) + '">' +
          (chestTable.osrsId ? itemIcon(chestTable) : '') +
          (chests > 1 ? '<span class="mega-count">' + chests + '</span>' : '') +
          '<div class="spoop-tips"><div class="spoop-tip" role="tooltip">' +
            '<p class="spoop-tip-mega">' + escapeHtml(chestTable.name || 'Megarare chest') + (chests > 1 ? ' × ' + chests : '') + '</p>' +
            '<p class="text-slate-300 mt-1">Click to open. It rolls one piece off the megarare table.</p>' +
          '</div></div>' +
        '</div>'
      : '';
    const heldCells = (spoop.heldCrates || []).map((held) => {
      const tint = held.tint || TIER_COLORS[held.tier] || '#94a3b8';
      return '<div class="spoop-slot is-held-crate" data-held="' + escapeHtml(held.id) + '" role="button" tabindex="0" aria-haspopup="menu" aria-label="' + escapeHtml(held.name + ', ' + held.count) + '" style="--crate-tint:' + tint + '">' +
        crateIcon(tint) +
        (held.count > 1 ? '<span class="mega-count">' + held.count + '</span>' : '') +
        '<div class="spoop-tips"><div class="spoop-tip" role="tooltip">' +
          '<p class="spoop-tip-mega">' + escapeHtml(held.name) + (held.count > 1 ? ' × ' + held.count : '') + '</p>' +
          '<p class="text-slate-300 mt-1">' + (held.id === 'christmas-2026' ? 'A Christmas gift. Click to open.' : 'A gift. Click to open.') + '</p>' +
        '</div></div>' +
      '</div>';
    }).join('');
    const lampCells = (spoop.lamps || []).map((lamp) =>
      '<div class="spoop-slot is-lamp" data-lamp="' + escapeHtml(lamp.id) + '" role="button" tabindex="0" aria-haspopup="menu" aria-label="' + escapeHtml(lamp.name + ', ' + lamp.count) + '">' +
        (lamp.osrsId ? itemIcon(lamp) : '') +
        (lamp.count > 1 ? '<span class="mega-count">' + lamp.count + '</span>' : '') +
        '<div class="spoop-tips"><div class="spoop-tip" role="tooltip">' +
          '<p class="spoop-tip-mega">' + escapeHtml(lamp.name) + (lamp.count > 1 ? ' × ' + lamp.count : '') + '</p>' +
          '<p class="text-slate-300 mt-1">' + Number(lamp.xp).toLocaleString() + ' XP in one skill. Click to open.</p>' +
        '</div></div>' +
      '</div>'
    ).join('');
    const jackpotCells = (spoop.jackpots || []).map((prize) =>
      '<div class="spoop-slot is-jackpot" data-jackpot="' + escapeHtml(prize.id) + '" role="button" tabindex="0" aria-haspopup="menu" aria-label="' + escapeHtml(prize.name + ', ' + prize.count) + '">' +
        (prize.osrsId ? itemIcon(prize) : '') +
        (prize.count > 1 ? '<span class="mega-count">' + prize.count + '</span>' : '') +
        '<div class="spoop-tips"><div class="spoop-tip" role="tooltip">' +
          '<p class="spoop-tip-mega">' + escapeHtml(prize.name) + (prize.count > 1 ? ' × ' + prize.count : '') + '</p>' +
          '<p class="text-slate-300 mt-1">A raid jackpot. Sells for ' + Number(prize.gold).toLocaleString() + ' gold. Click to sell.</p>' +
        '</div></div>' +
      '</div>'
    ).join('');
    return chestCell + heldCells + jackpotCells + lampCells;
  }

  function bankItemCells(items, spoop) {
    return items.map((item) => slotFrame(item, itemIcon(item), spoop, { gear: 'bank' })).join('');
  }

  function emptyBankCells(count) {
    let html = '';
    for (let i = 0; i < count; i++) html += '<div class="spoop-slot"></div>';
    return html;
  }

  function bankBodyHtml(spoop, state, mode) {
    const bankSlots = spoop.bankSlots || state.bankSlots || 48;
    const shown = sortBankItems(spoop.bank || [], mode).slice(0, bankSlots);
    const lead = bankLeadHtml(spoop, state);
    if (mode === 'style') {
      const groups = STYLE_GROUPS.map(([id, label]) => {
        const rows = shown.filter((item) => attackStyle(item) === id);
        if (!rows.length) return '';
        return '<section class="spoop-bank-group is-' + id + '">' +
          '<h4>' + label + '</h4>' +
          '<div class="spoop-bank-grid flex flex-wrap gap-1">' + bankItemCells(rows, spoop) + '</div>' +
        '</section>';
      }).join('');
      const leadRow = lead ? '<div class="spoop-bank-grid flex flex-wrap gap-1">' + lead + '</div>' : '';
      return leadRow + '<div class="spoop-bank-groups">' + groups + '</div>';
    }
    const blanks = Math.max(0, bankSlots - shown.length);
    return '<div class="spoop-bank-grid flex flex-wrap gap-1">' + lead + bankItemCells(shown, spoop) + emptyBankCells(blanks) + '</div>';
  }

  function houseMark() {
    return '<svg class="spoop-house-mark" viewBox="0 0 32 32" aria-hidden="true">' +
      '<ellipse cx="16" cy="23" rx="11" ry="4.2" fill="#c4922a"/>' +
      '<ellipse cx="16" cy="19" rx="11" ry="4.2" fill="#e6b325"/>' +
      '<ellipse cx="16" cy="15" rx="11" ry="4.2" fill="#f0d878"/>' +
      '<ellipse cx="16" cy="15" rx="6" ry="2" fill="#a87420"/>' +
    '</svg>';
  }

  function spoopNav(current, afterArena) {
    const arenaOn = current === 'arena' ? ' is-on' : '';
    const houseOn = current === 'house' ? ' is-on' : '';
    return '<div class="spoop-nav">' +
      '<a class="spoop-arena' + arenaOn + '" href="/raid3d.html?live">' +
        '<img src="/assets/Combat_icon.png" alt="" width="32" height="32">Arena</a>' +
      (afterArena || '') +
      '<a class="spoop-arena spoop-house' + houseOn + '" href="/auction.html">' +
        houseMark() + 'Auction House</a>' +
    '</div>';
  }

  function treeButtonHtml(spoop) {
    if (!spoop.tree) return '';
    const left = spoop.tree.available || 0;
    return '<button type="button" class="spoop-arena spoop-tree-btn" data-tree-open aria-label="Open skill tree' + (left ? ', ' + left + ' points to spend' : '') + '">' +
      '<img src="/assets/Skills_icon.png" alt="" width="32" height="32">' +
      '<span>Skill tree</span>' +
      (left ? '<b>' + left + '</b>' : '') +
    '</button>';
  }

  let treeAutoOpened = false;

  function bindTreeButton(root, state, spoop) {
    const btn = root.querySelector('[data-tree-open]');
    if (!btn || !window.SpoopTree) return;
    const open = () => window.SpoopTree.open(state, spoopKey(spoop), render);
    btn.addEventListener('click', open);
    if (!treeAutoOpened && new URLSearchParams(window.location.search).get('tree') === '1') {
      treeAutoOpened = true;
      open();
    }
  }

  function renderDetail(state) {
    const root = document.getElementById('spoop-root');
    const params = new URLSearchParams(window.location.search);
    const name = params.get('name') || 'SpoopSpooply';
    const spoop = findSpoop(state.spoops, name);
    if (!spoop) {
      root.innerHTML = '<p class="text-slate-400">No spoop named ' + escapeHtml(name) + '.</p>';
      return;
    }
    const quests = spoop.quests || { points: 0, done: 0, total: 0 };
    const focus = (spoop.activity && spoop.activity.skills) || [spoop.activity.skill];
    const skills = spoop.skills.map((s) => {
      const training = focus.indexOf(s.id) >= 0;
      const xp = Number(s.xp || 0).toLocaleString();
      const left = Number(s.toNext || 0);
      const tip = left
        ? '<p class="skill-tip-xp">' + left.toLocaleString() + ' XP to ' + (s.level + 1) + '</p><p>' + xp + ' XP</p>'
        : '<p class="skill-tip-xp">' + xp + ' XP</p><p>Level ' + s.level + '</p>';
      return '<div class="skill-row flex items-center gap-2' + (training ? ' text-amber-200' : '') + '" tabindex="0" role="button" aria-label="' + escapeHtml(s.name) + ' experience">' +
        '<img src="' + SKILL_ICON[s.id] + '" alt="" width="16" height="16" class="shrink-0">' +
        '<span class="w-16 text-sm">' + escapeHtml(s.name) + '</span>' +
        '<span class="w-8 text-right text-slate-100 tabular-nums">' + s.level + '</span>' +
        bar(s.progress) +
        '<div class="skill-tip" role="tooltip">' + tip + '</div>' +
      '</div>';
    }).join('');
    const statsHtml = renderCombatStats(spoop.combatStats, spoop.attackStyle, spoop.attackSeconds);
    const gate = spoop.gearGate || { progress: 0, nextName: null, nextCombat: null };
    const gateLabel = gate.idle
      ? gate.place + ' · ' + gate.lootName + ' drops · ' + gate.hoursLeft + (gate.hoursLeft === 1 ? ' hour left' : ' hours left')
      : gate.nextName
        ? 'Next gear at ' + gate.nextCombat + ' (' + gate.nextName + ')'
        : 'Top gear tier';
    const goal = spoop.goldGoal || { progress: 0, name: 'Bronze crate', cost: 100 };
    const grid = EQUIP_GRID.map((row) => row.map((slot) => gearCell(slot, slot ? spoop.equipped[slot] : null, spoop)).join('')).join('');
    const bankSlots = spoop.bankSlots || state.bankSlots || 48;
    const bankSort = bankSortFor(spoop);
    const bankSortOptions = BANK_SORTS.map(([id, label]) =>
      '<option value="' + id + '"' + (bankSort === id ? ' selected' : '') + '>' + label + '</option>'
    ).join('');
    const log = activityLog(spoop);
    const fight = spoop.fights[0];
    const fightHtml = fight
      ? '<p class="text-sm ' + (fight.won ? 'text-emerald-300' : 'text-rose-300') + '">' + escapeHtml(fight.summary) + '</p>' +
        '<ol class="mt-2 text-xs text-slate-400 space-y-0.5">' + fight.lines.map((line) => '<li>' + escapeHtml(line) + '</li>').join('') + '</ol>'
      : '<p class="text-slate-600 text-sm">No arena fight yet. Fights resolve at 9:00pm ET.</p>';
    const crateOff = Number(spoop.crateDiscount) || 0;
    const crateButton = (crate) => {
      const cost = crateOff ? Math.max(1, Math.round(crate.cost * (1 - crateOff / 100))) : crate.cost;
      const afford = spoop.gold >= cost;
      const tint = crate.tint || TIER_COLORS[crate.tier] || '#94a3b8';
      return '<button type="button" data-crate="' + escapeHtml(crate.id) + '" class="crate-btn' + (afford ? '' : ' is-poor') + '" style="border-left:3px solid ' + tint + '">' +
        '<span class="crate-btn-inner">' +
          crateIcon(tint) +
          '<span class="crate-btn-copy">' +
            '<span class="crate-btn-name">' + escapeHtml(crate.name) + '</span>' +
            '<span class="crate-btn-price">' + priceLabel(cost) + ' gold' + (crateOff ? ' <span class="crate-off">−' + crateOff + '%</span>' : '') + '</span>' +
          '</span>' +
        '</span>' +
      '</button>';
    };
    const metalCrates = (state.crates || []).filter((crate) => !crate.style && !crate.lamps && !crate.companions && !crate.resets && !crate.gift).map(crateButton).join('');
    const styleCrates = (state.crates || []).filter((crate) => crate.style).map(crateButton).join('');
    const companionCrates = (state.crates || []).filter((crate) => crate.companions).map(crateButton).join('');
    const lampCrates = (state.crates || []).filter((crate) => crate.lamps).map(crateButton).join('');
    const resetCrates = (state.crates || []).filter((crate) => crate.resets).map(crateButton).join('');
    const crates = metalCrates +
      (styleCrates
        ? '<h3 class="crate-shop-head">Ranging and mage</h3>' + styleCrates
        : '') +
      (companionCrates
        ? '<h3 class="crate-shop-head">Companions</h3>' + companionCrates
        : '') +
      (lampCrates
        ? '<h3 class="crate-shop-head">XP lamps</h3>' + lampCrates
        : '') +
      (resetCrates
        ? '<h3 class="crate-shop-head">Resets</h3>' + resetCrates
        : '');

    const build = spoop.build === 'ranged' || spoop.build === 'magic' ? spoop.build : 'melee';
    const buildTabs = ['ranged', 'melee', 'magic'].map((id) => {
      const label = id === 'ranged' ? 'Ranged' : id === 'magic' ? 'Magic' : 'Melee';
      const on = id === build;
      return '<button type="button" class="build-tab is-' + id + (on ? ' is-on' : '') + '" data-build="' + id + '" role="tab" aria-selected="' + on + '">' + label + '</button>';
    }).join('');

    const activity = spoop.activity || {};
    const training = activity.skill && !activity.quest && !activity.clue && !activity.boss && !activity.errand;
    const skillIcon = training && SKILL_ICON[activity.skill]
      ? '<img src="' + SKILL_ICON[activity.skill] + '" alt="" width="16" height="16">'
      : '';
    const owner = spoop.owner && spoop.owner !== spoop.name
      ? '<p class="spoop-hero-owner">' + escapeHtml(spoop.owner) + '</p>'
      : '';
    const follower = spoop.follower
      ? '<p class="spoop-follower">' +
          (spoop.follower.osrsId
            ? '<img src="/api/spoops?icon=1&id=' + Number(spoop.follower.osrsId) + '" alt="" width="22" height="22">'
            : '') +
          '<span>Followed by ' + escapeHtml(spoop.follower.name) +
          (spoop.follower.owned > 1 ? ' · ' + spoop.follower.owned + ' pets' : '') + '</span></p>'
      : '';
    const pk = state.pk && (state.pk.a === spoop.name || state.pk.b === spoop.name)
      ? '<p class="spoop-hero-pk">' + (state.pk.staked
        ? escapeHtml('Duel vs ' + (state.pk.a === spoop.name ? state.pk.b : state.pk.a) + ' · ' + Number(state.pk.stake || 0).toLocaleString() + ' gold')
        : '<a href="/raid3d.html?live">' + escapeHtml('PK vs ' + (state.pk.a === spoop.name ? state.pk.b : state.pk.a)) + '</a>') + '</p>'
      : '';
    const bossKills = (spoop.bosses || []).reduce((sum, boss) => sum + (Number(boss.kc) || 0), 0);
    const raidCount = spoop.raids ? Number(spoop.raids.raids) || 0 : 0;
    const crateBody =
      '<div class="spoop-crate-head">' +
        '<p class="spoop-crate-gold"><span>Gold</span><strong>' + Number(spoop.gold || 0).toLocaleString() + '</strong></p>' +
        '<p class="spoop-panel-lead">Saving for ' + escapeHtml(goal.name) + ' (' + priceLabel(goal.cost) + ')</p>' +
      '</div>' +
      '<div class="flex items-center gap-2 mb-3">' + bar(goal.progress) + '</div>' +
      '<div class="crate-shop">' + crates + '</div>';

    root.innerHTML =
      domainBannerHtml(state) +
      domainEntryHtml(state, spoop) +
      duelBarHtml(state, spoop) +
      '<div class="spoop-detail-layout">' +
      '<div class="spoop-detail-main">' +
      '<header class="spoop-hero">' +
        '<div class="spoop-hero-bar">' +
          '<a class="spoop-back" href="/spoops.html"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M7.2 2.4 1.6 8l5.6 5.6 1.1-1.1L4.6 8.8H14.4V7.2H4.6l3.7-3.7z"/></svg>Back To Spoops</a>' +
          '<div class="spoop-hero-tools">' +
            spoopNav('', treeButtonHtml(spoop)) +
            '<p id="spoop-clock" class="spoop-hero-clock"></p>' +
          '</div>' +
        '</div>' +
        '<div class="spoop-hero-main">' +
          '<div class="spoop-portrait">' +
            '<canvas id="spoop-hero" class="spoop-sprite" width="16" height="24"></canvas>' +
          '</div>' +
          '<div class="spoop-identity">' +
            '<h1>' + escapeHtml(spoop.name) + '</h1>' +
            owner +
            traitBadges(spoop.social) +
            '<ul class="spoop-pills">' +
              '<li class="spoop-pill is-gold"><span>Gold</span><strong>' + Number(spoop.gold || 0).toLocaleString() + '</strong></li>' +
              '<li class="spoop-pill"><span>Arena</span><strong class="win">' + spoop.arenaWins + 'W</strong><strong class="loss">' + spoop.arenaLosses + 'L</strong></li>' +
              '<li class="spoop-pill"><span>Duels</span><strong class="win">' + (spoop.duelWins || 0) + 'W</strong><strong class="loss">' + (spoop.duelLosses || 0) + 'L</strong></li>' +
            '</ul>' +
            follower +
            pk +
          '</div>' +
          '<section class="spoop-now">' +
            '<p class="spoop-now-kicker"><i class="spoop-live" aria-hidden="true"></i>Right now</p>' +
            '<h2>' + escapeHtml(activity.name || '') + '</h2>' +
            '<p class="spoop-now-detail">' + escapeHtml(activity.detail || '') + '</p>' +
            (activity.money ? '<p class="spoop-now-note">Slow training. The gold is the point.</p>' : '') +
            '<div class="spoop-now-foot">' +
              '<p class="spoop-now-skill">' + skillIcon + '<span>' + escapeHtml(questStatus(activity)) + '</span></p>' +
              nextActionHtml(spoop, state, true) +
            '</div>' +
          '</section>' +
        '</div>' +
      '</header>' +
      '<div class="spoop-kit">' +
        '<section class="rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
          '<div class="flex items-baseline justify-between gap-3 mb-2">' +
            '<h3 class="text-sm text-slate-300">Skills</h3>' +
            '<p class="text-sm text-slate-100 tabular-nums">Combat ' + spoop.combat + ' · Gear ' + (spoop.gearRating || 0) + ' · ' + quests.points + ' QP</p>' +
          '</div>' +
          '<div class="flex items-center gap-2 mb-3">' + bar(gate.progress) + '</div>' +
          '<p class="text-[11px] text-slate-500 mb-2">' + escapeHtml(gateLabel) + ' · ' + quests.done + '/' + quests.total + ' quests</p>' +
          skills +
        '</section>' +
        '<section class="spoop-wear rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
          '<div class="flex items-baseline justify-between gap-3 mb-3">' +
            '<h3 class="text-sm text-slate-300">Wearing</h3>' +
            '<p class="text-sm text-amber-200 tabular-nums" title="Average of the 14 worn slots. Empty counts as 0. A full set of crude bronze is 1. Each quality step adds 1, and each metal adds 10.">Gear ' + (spoop.gearRating || 0) + '</p>' +
          '</div>' +
          '<div class="spoop-grid equip-grid">' + grid + '</div>' +
        '</section>' +
      '</div>' +
      '<section class="spoop-bonuses mt-4 rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
        statsHtml +
      '</section>' +
      '<section class="mt-4 rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
        '<div class="flex flex-wrap items-baseline justify-between gap-3 mb-2">' +
          '<h3 class="text-sm text-slate-300">Bank</h3>' +
          '<div class="flex flex-wrap items-center gap-3">' +
            '<label class="spoop-bank-sort">Sort ' +
              '<select aria-label="Sort bank">' + bankSortOptions + '</select>' +
            '</label>' +
            '<p class="text-xs text-slate-500 tabular-nums">' + Math.min(spoop.bank.length, bankSlots) + '/' + bankSlots + ' · click an item</p>' +
          '</div>' +
        '</div>' +
        '<div class="spoop-bank-body">' + bankBodyHtml(spoop, state, bankSort) + '</div>' +
      '</section>' +
      spoopOnBlockHtml(spoop, state) +
      spoopControlsHtml(spoop, build, buildTabs, state) +
      '<div class="spoop-detail-tabs" data-detail-tabs>' +
        '<div class="spoop-tablist" role="tablist" aria-label="Spoop records">' +
          detailTabButton('bosses', 'Bosses', bossKills) +
          detailTabButton('raids', 'Raids', raidCount) +
          detailTabButton('crates', 'Crates') +
          detailTabButton('arena', 'Arena') +
          detailTabButton('people', 'People', peopleBonds(spoop)) +
          detailTabButton('activity', 'Activity', null, 'spoop-tab-activity') +
        '</div>' +
        detailPanel('bosses', bossGrid(spoop)) +
        detailPanel('raids', raidsSection(spoop)) +
        detailPanel('crates', crateBody) +
        detailPanel('arena', fightHtml) +
        detailPanel('people', relationsSection(spoop)) +
        detailPanel('activity', log) +
      '</div>' +
      '</div>' +
      '<aside class="spoop-log spoop-detail-log rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
        '<h3>Activity</h3>' +
        '<div class="spoop-detail-log-body">' + log + '</div>' +
      '</aside>' +
      '</div>';

    drawSpoop(document.getElementById('spoop-hero'), spoop, { clear: true });
    // The 3D portrait (/js/raid3d/portrait.js) takes over the hero once it loads; the sprite stays as the fallback.
    const portraitEl = root.querySelector('.spoop-portrait');
    window.__spoopHero = { container: portraitEl, spoop };
    if (window.SpoopPortrait) window.SpoopPortrait.show(portraitEl, spoop);
    closeGearMenu();
    root.querySelectorAll('[data-attackstyle]').forEach((btn) => {
      btn.addEventListener('click', () => chooseAttackStyle(
        spoopKey(spoop),
        btn.getAttribute('data-attackstyle'),
        spoop.attackStyle || ''
      ));
    });
    root.querySelectorAll('[data-equipmode]').forEach((btn) => {
      btn.addEventListener('click', () => chooseEquipMode(
        spoopKey(spoop),
        btn.getAttribute('data-equipmode'),
        spoop.autoEquip === false ? 'manual' : 'auto'
      ));
    });
    root.querySelectorAll('[data-build]').forEach((btn) => {
      btn.addEventListener('click', () => chooseBuild(spoopKey(spoop), btn.getAttribute('data-build'), build));
    });
    root.querySelectorAll('[data-focus]').forEach((btn) => {
      btn.addEventListener('click', () => chooseFocus(spoopKey(spoop), btn.getAttribute('data-focus'), spoop.focus || ''));
    });
    bindDuelBar(root);
    bindDomain(root, state);
    bindSkillRows(root);
    bindTreeButton(root, state, spoop);
    const sendDuelBtn = root.querySelector('[data-duel-send]');
    if (sendDuelBtn) sendDuelBtn.addEventListener('click', () => sendDuel(spoopKey(spoop)));
    const duelGold = root.querySelector('[data-duel-gold]');
    if (duelGold) {
      duelGold.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter') return;
        ev.preventDefault();
        sendDuel(spoopKey(spoop));
      });
    }
    root.querySelectorAll('[data-autosell]').forEach((btn) => {
      btn.addEventListener('click', () => chooseAutoSell(
        spoopKey(spoop),
        btn.getAttribute('data-autosell') === '1',
        spoop.autoSell !== false
      ));
    });
    root.querySelectorAll('[data-autocrate]').forEach((btn) => {
      btn.addEventListener('click', () => chooseAutoCrate(
        spoopKey(spoop),
        btn.getAttribute('data-autocrate') === '1',
        spoop.autoCrate === true
      ));
    });
    root.querySelectorAll('[data-crate]').forEach((btn) => {
      const crateId = btn.getAttribute('data-crate');
      btn.addEventListener('click', () => buyCrate(spoopKey(spoop), crateId, spoop.gold, spoop.crateDiscount));
      btn.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        const crate = (state.crates || []).find((row) => row.id === crateId);
        if (crate) openCrateMenu(ev, crate, build);
      });
    });
    const bankSortSelect = root.querySelector('.spoop-bank-sort select');
    if (bankSortSelect) {
      bankSortSelect.addEventListener('change', () => {
        const mode = BANK_SORTS.some((row) => row[0] === bankSortSelect.value) ? bankSortSelect.value : 'power';
        saveBankSort(spoop, mode);
        closeGearMenu();
        const body = root.querySelector('.spoop-bank-body');
        if (!body) return;
        body.innerHTML = bankBodyHtml(spoop, state, mode);
        bindBankBody(body, spoop, state);
      });
    }
    bindBankBody(root.querySelector('.spoop-bank-body'), spoop, state);
    bindOnBlock(root);
    root.querySelectorAll('[data-gear="worn"]').forEach((slot) => bindGearSlot(slot));
    bindEquipTips(root);
    bindDetailTabs(root);
  }

  function bindGearSlot(slot) {
    slot.addEventListener('click', () => openGearMenu(slot));
    slot.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      openGearMenu(slot);
    });
    slot.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      openGearMenu(slot);
    });
  }

  function bindBankBody(body, spoop, state) {
    if (!body) return;
    const build = spoop.build === 'ranged' || spoop.build === 'magic' ? spoop.build : 'melee';
    body.querySelectorAll('[data-held]').forEach((slot) => {
      const held = (spoop.heldCrates || []).find((row) => row.id === slot.getAttribute('data-held'));
      const open = (ev) => {
        ev.preventDefault();
        if (held) openHeldCrateMenu(slot, spoopKey(spoop), held, build);
      };
      slot.addEventListener('click', open);
      slot.addEventListener('contextmenu', open);
      slot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') open(ev);
      });
    });
    body.querySelectorAll('[data-lamp]').forEach((slot) => {
      const lamp = (spoop.lamps || []).find((row) => row.id === slot.getAttribute('data-lamp'));
      const open = (ev) => {
        ev.preventDefault();
        if (lamp) openLampMenu(slot, spoopKey(spoop), lamp, spoop);
      };
      slot.addEventListener('click', open);
      slot.addEventListener('contextmenu', open);
      slot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') open(ev);
      });
    });
    body.querySelectorAll('[data-jackpot]').forEach((slot) => {
      const prize = (spoop.jackpots || []).find((row) => row.id === slot.getAttribute('data-jackpot'));
      const open = (ev) => {
        ev.preventDefault();
        if (prize) openJackpotMenu(slot, spoopKey(spoop), prize);
      };
      slot.addEventListener('click', open);
      slot.addEventListener('contextmenu', open);
      slot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') open(ev);
      });
    });
    body.querySelectorAll('[data-mega-chest]').forEach((slot) => {
      const open = (ev) => {
        ev.preventDefault();
        openChestMenu(slot, spoopKey(spoop), state.megaTable);
      };
      slot.addEventListener('click', open);
      slot.addEventListener('contextmenu', open);
      slot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') open(ev);
      });
    });
    body.querySelectorAll('[data-gear]').forEach((slot) => bindGearSlot(slot));
    bindBankTips(body);
  }

  function placeBankTips(slot) {
    const tips = slot.querySelector('.spoop-tips');
    if (!tips) return;
    tips.classList.remove('is-right');
    tips.style.marginTop = '';
    let rect = tips.getBoundingClientRect();
    if (!rect.width) return;
    if (rect.left < 8) tips.classList.add('is-right');
    rect = tips.getBoundingClientRect();
    const overflowBottom = rect.bottom - (window.innerHeight - 8);
    const overflowTop = 8 - rect.top;
    if (overflowBottom > 0) tips.style.marginTop = Math.round(-overflowBottom) + 'px';
    else if (overflowTop > 0) tips.style.marginTop = Math.round(overflowTop) + 'px';
  }

  function bindBankTips(root) {
    root.querySelectorAll('[data-gear="bank"]').forEach((slot) => {
      slot.addEventListener('pointerover', (ev) => {
        if (ev.relatedTarget && slot.contains(ev.relatedTarget)) return;
        placeBankTips(slot);
      });
      slot.addEventListener('focusin', () => placeBankTips(slot));
    });
  }

  let equipTipSlot = null;
  let equipTipListening = false;

  function clearEquipTip(slot) {
    if (!slot) return;
    const tip = slot.querySelector('.spoop-tip');
    if (tip) {
      tip.style.position = '';
      tip.style.left = '';
      tip.style.top = '';
      tip.style.right = '';
      tip.style.bottom = '';
      tip.style.transform = '';
      tip.style.width = '';
      tip.style.maxHeight = '';
      tip.style.overflow = '';
      tip.style.zIndex = '';
      tip.style.pointerEvents = '';
      tip.style.display = '';
    }
    slot.style.zIndex = '';
  }

  function pinEquipTip(slot, tip, width) {
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hasSet = tip.classList.contains('has-set');
    const maxHeight = Math.max(160, Math.floor(vh * (hasSet ? 0.72 : 0.6)));
    const wasHidden = window.getComputedStyle(tip).display === 'none';
    if (wasHidden) tip.style.display = 'block';
    tip.style.position = 'fixed';
    tip.style.width = width + 'px';
    tip.style.maxHeight = maxHeight + 'px';
    tip.style.overflow = 'auto';
    tip.style.transform = 'none';
    tip.style.right = 'auto';
    tip.style.bottom = 'auto';
    tip.style.left = margin + 'px';
    tip.style.top = margin + 'px';
    tip.style.zIndex = '81';
    tip.style.pointerEvents = 'auto';
    const height = tip.getBoundingClientRect().height;
    const slotRect = slot.getBoundingClientRect();
    let left = slotRect.left + slotRect.width / 2 - width / 2;
    left = Math.max(margin, Math.min(left, vw - width - margin));
    let top = slotRect.bottom + 6;
    if (top + height > vh - margin) {
      const above = slotRect.top - 6 - height;
      top = above >= margin ? above : margin;
    }
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
    slot.style.zIndex = '80';
    if (wasHidden) tip.style.display = '';
    equipTipSlot = slot;
  }

  function placeEquipTip(slot) {
    if (!slot || !slot.isConnected) return;
    const tip = slot.querySelector('.spoop-tip');
    if (!tip) return;
    clearEquipTip(slot);
    const narrow = window.matchMedia('(max-width: 720px)').matches;
    if (!narrow) {
      const rect = tip.getBoundingClientRect();
      const margin = 8;
      if (!rect.width) return;
      const overflows = rect.left < margin || rect.top < margin ||
        rect.right > window.innerWidth - margin || rect.bottom > window.innerHeight - margin;
      if (!overflows) return;
      pinEquipTip(slot, tip, Math.min(rect.width, window.innerWidth - margin * 2));
      return;
    }
    const hasSet = tip.classList.contains('has-set');
    const cap = hasSet ? 360 : 240;
    pinEquipTip(slot, tip, Math.min(cap, window.innerWidth - 16));
  }

  function releaseEquipTip(slot) {
    if (!slot) return;
    const narrow = window.matchMedia('(max-width: 720px)').matches;
    if (narrow && (slot.matches(':hover') || document.activeElement === slot)) return;
    clearEquipTip(slot);
    if (equipTipSlot === slot) equipTipSlot = null;
  }

  function bindEquipTips(root) {
    const grid = root.querySelector('.equip-grid');
    if (!grid) return;
    const slotFrom = (ev) => {
      const slot = ev.target.closest && ev.target.closest('.spoop-slot');
      if (!slot || !grid.contains(slot) || !slot.querySelector('.spoop-tip')) return null;
      return slot;
    };
    grid.addEventListener('pointerover', (ev) => {
      const slot = slotFrom(ev);
      if (!slot) return;
      if (ev.relatedTarget && slot.contains(ev.relatedTarget)) return;
      placeEquipTip(slot);
    });
    grid.addEventListener('pointerout', (ev) => {
      const slot = slotFrom(ev);
      if (!slot) return;
      if (ev.relatedTarget && slot.contains(ev.relatedTarget)) return;
      releaseEquipTip(slot);
    });
    grid.addEventListener('focusin', (ev) => {
      const slot = slotFrom(ev);
      if (slot) placeEquipTip(slot);
    });
    grid.addEventListener('focusout', (ev) => {
      const slot = slotFrom(ev);
      if (slot) releaseEquipTip(slot);
    });
    if (equipTipListening) return;
    equipTipListening = true;
    document.addEventListener('pointerdown', (ev) => {
      if (!equipTipSlot || !equipTipSlot.isConnected) {
        equipTipSlot = null;
        return;
      }
      if (equipTipSlot.contains(ev.target)) return;
      const slot = equipTipSlot;
      clearEquipTip(slot);
      const tip = slot.querySelector('.spoop-tip');
      if (tip) tip.style.display = 'none';
      equipTipSlot = null;
    });
    const reposition = () => {
      if (equipTipSlot && equipTipSlot.isConnected) placeEquipTip(equipTipSlot);
    };
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
  }

  function pkBannerHtml(pk) {
    if (!pk) return '';
    const text = pk.staked
      ? 'Duel · ' + pk.a + ' vs ' + pk.b + ' · ' + Number(pk.stake || 0).toLocaleString() + ' gold each'
      : 'PK · ' + pk.a + ' vs ' + pk.b + ' · ' + (pk.reason || '');
    if (pk.staked) return '<p class="spoop-pk">' + escapeHtml(text) + '</p>';
    return '<a class="spoop-pk" href="/raid3d.html?live">' + escapeHtml(text) + '</a>';
  }

  function domainLeftLabel(run) {
    const left = Math.max(0, Date.parse(run && run.fightAt) - Date.now());
    const mm = Math.floor(left / 60000);
    const ss = Math.floor((left % 60000) / 1000);
    return mm + ':' + String(ss).padStart(2, '0');
  }

  function domainBannerHtml(state) {
    const domain = state && state.domain;
    if (!domain) return '';
    if (domain.dormant && domain.seasonEnd) {
      return '<section class="spoop-domain is-end"><p class="spoop-domain-kicker">Season 1</p><h2>' +
        escapeHtml(domain.seasonEnd.title) + '</h2><p>' + escapeHtml(domain.seasonEnd.message) + '</p></section>';
    }
    if (domain.run) {
      return '<a class="spoop-domain" href="/raid3d.html?domain"><p class="spoop-domain-kicker">The Gods\' Domain</p><h2>Fight in <span data-domain-left>' +
        escapeHtml(domainLeftLabel(domain.run)) + '</span></h2><p>' + escapeHtml((domain.run.party || []).join(', ')) +
        ' · watch the countdown and the fights</p></a>';
    }
    if (domain.last && domain.last.hasReplay) {
      const line = domain.last.cleared
        ? (domain.last.leader || 'A spoop') + ' killed Guthix.'
        : (domain.last.party || []).join(', ') + ' fell in the Domain.';
      return '<a class="spoop-domain" href="/raid3d.html?domain"><p class="spoop-domain-kicker">The Gods\' Domain</p><h2>' +
        escapeHtml(domain.last.cleared ? 'Guthix has fallen' : 'The party fell') + '</h2><p>' + escapeHtml(line) + ' Watch the replay.</p></a>';
    }
    if (domain.open) {
      return '<section class="spoop-domain"><p class="spoop-domain-kicker">The Gods\' Domain</p><h2>The gates are open</h2><p>' +
        escapeHtml(domain.openedBy || 'A spoop') + ' reached level 90. Pay 5,000,000 gold on a spoop page, pick two others, and go in.</p></section>';
    }
    return '';
  }

  function domainEntryHtml(state, spoop) {
    const domain = state && state.domain;
    if (!domain || !domain.open || domain.dormant || domain.run) return '';
    const others = (state.spoops || []).filter((row) => spoopKey(row) !== spoopKey(spoop));
    if (others.length < 2) return '';
    const optionHtml = (selected) => others.map((row, i) => {
      const style = (row.fight && row.fight.style) || (row.equipped && row.equipped.weapon && row.equipped.weapon.style) || 'melee';
      return '<option value="' + escapeHtml(spoopKey(row)) + '"' + (i === selected ? ' selected' : '') + '>' +
        escapeHtml(row.name) + ' · ' + escapeHtml(style) + ' · cb ' + row.combat + '</option>';
    }).join('');
    const gold = Number(spoop.gold || 0);
    const ready = gold >= (domain.fee || 5000000);
    return '<section class="spoop-domain-enter">' +
      '<p class="spoop-domain-kicker">The Gods\' Domain</p>' +
      '<h2>Pay 5,000,000 gold</h2>' +
      '<p>Pick two other spoops. Mixed combat styles help. The party fights Zamorak, Armadyl, and Bandos, then ' +
      escapeHtml(spoop.name) + ' faces Guthix alone.</p>' +
      '<label>First ally<select data-domain-mate>' + optionHtml(0) + '</select></label>' +
      '<label>Second ally<select data-domain-mate>' + optionHtml(1) + '</select></label>' +
      '<button type="button" data-domain-enter="' + escapeHtml(spoopKey(spoop)) + '"' + (ready ? '' : ' disabled') + '>' +
      (ready ? 'Pay and enter' : 'Need 5,000,000 gold') + '</button>' +
      '<p class="spoop-domain-note" data-domain-note></p>' +
      '</section>';
  }

  function bindDomain(root, state) {
    const btn = root.querySelector('[data-domain-enter]');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const mates = Array.from(root.querySelectorAll('[data-domain-mate]')).map((el) => el.value);
      const note = root.querySelector('[data-domain-note]');
      btn.disabled = true;
      try {
        const data = await api('/api/spoops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'domain', name: btn.getAttribute('data-domain-enter'), party: mates }),
        });
        render(data);
      } catch (err) {
        btn.disabled = false;
        if (note) note.textContent = err.message || 'Could not enter.';
      }
    });
  }

  function showSeasonEnd(state) {
    const end = state && state.domain && state.domain.seasonEnd;
    if (!end || !window.SpoopFrozen) return;
    if (document.getElementById('world-frozen') && document.getElementById('world-frozen').dataset.season === '1') return;
    window.SpoopFrozen.show({
      frozen: true,
      title: end.title,
      message: end.message,
    });
    const host = document.getElementById('world-frozen');
    if (!host) return;
    host.dataset.season = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'world-frozen-look';
    btn.textContent = 'Look at the world';
    btn.addEventListener('click', () => { host.remove(); });
    const card = host.querySelector('.world-frozen');
    if (card) card.appendChild(btn);
  }

  function duelBarHtml(state, spoop) {
    const duels = state && state.duels || [];
    if (!duels.length) return '';
    const key = spoop ? spoopKey(spoop) : '';
    const out = key ? duels.filter((row) => row.fromKey === key) : [];
    const incoming = key ? duels.filter((row) => row.toKey === key) : [];
    let text;
    if (out.length === 1 && !incoming.length) {
      text = 'Challenge out to ' + out[0].to + ' for ' + Number(out[0].gold || 0).toLocaleString() + ' gold.';
    } else if (!out.length && incoming.length === 1) {
      text = incoming[0].from + ' challenged them for ' + Number(incoming[0].gold || 0).toLocaleString() + ' gold.';
    } else if (out.length || incoming.length) {
      const bits = [];
      if (out.length) bits.push(out.length + (out.length === 1 ? ' challenge out' : ' challenges out'));
      if (incoming.length) bits.push(incoming.length + ' incoming');
      text = bits.join(', ') + '.';
    } else if (duels.length === 1) {
      text = duels[0].from + ' challenged ' + duels[0].to + ' for ' + Number(duels[0].gold || 0).toLocaleString() + ' gold.';
    } else {
      text = duels.length + ' duel challenges waiting.';
    }
    return '<button type="button" class="spoop-duel-bar" data-duel-open>' +
      '<span>' + escapeHtml(text) + '</span><span class="spoop-duel-view">View</span></button>';
  }

  function duelFormHtml(spoop, state) {
    const mine = spoopKey(spoop);
    const others = (state.spoops || [])
      .filter((row) => spoopKey(row) && spoopKey(row) !== mine)
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (!others.length) {
      return '<div class="control-block"><h4>Duel</h4><p class="control-note">Nobody else is here to challenge.</p></div>';
    }
    const options = others.map((row) =>
      '<option value="' + escapeHtml(spoopKey(row)) + '">' + escapeHtml(row.name) + '</option>'
    ).join('');
    return '<div class="control-block">' +
      '<h4>Duel</h4>' +
      '<p class="control-note" data-control="duel">Challenge one spoop for a gold price. That gold leaves this spoop now and sits until the other spoop accepts, declines, or this is taken back. The winner takes the purse. Gear stays put. They fight 10 minutes after it is accepted.</p>' +
      '<div class="duel-form">' +
        '<label>Spoop <select data-duel-target aria-label="Spoop to challenge">' + options + '</select></label>' +
        '<label>Gold <input class="duel-gold" data-duel-gold inputmode="numeric" autocomplete="off" aria-label="Duel stake in gold"></label>' +
        '<button type="button" class="duel-send" data-duel-send>Challenge</button>' +
      '</div>' +
    '</div>';
  }

  function combatControlHtml(spoop) {
    const info = spoop.attackStyles || { style: spoop.attackStyle || 'crush', best: spoop.attackStyle || 'crush', weapon: 'Unarmed', styles: [] };
    const styles = info.styles && info.styles.length ? info.styles : [{ id: info.style || 'crush', name: 'Crush', bonus: 0 }];
    const current = styles.find((row) => row.id === info.style) || styles[0];
    const best = styles.find((row) => row.id === info.best) || current;
    const weapon = info.weapon || 'Unarmed';
    const tabs = styles.map((row) => {
      const on = row.id === current.id;
      const bonus = Number(row.bonus) || 0;
      const shown = (bonus > 0 ? '+' : '') + bonus;
      return '<button type="button" class="attack-tab' + (on ? ' is-on' : '') + '" data-attackstyle="' + row.id + '" role="tab" aria-selected="' + on + '">' +
        escapeHtml(row.name) + '<span>' + shown + '</span></button>';
    }).join('');
    return '<div class="control-block">' +
      '<h4>Combat</h4>' +
      '<p class="control-note" data-control="combat">' + escapeHtml(combatNote(weapon, current, best, styles.length)) + '</p>' +
      '<div class="attack-tabs" role="tablist" aria-label="Attack style">' + tabs + '</div>' +
    '</div>';
  }

  function combatNote(weapon, current, best, count) {
    const swing = current && current.name ? current.name.toLowerCase() : 'crush';
    if (count <= 1) {
      return weapon + ' attacks with ' + swing + '. Fights use that style against the other spoop\'s matching defence.';
    }
    if (current && best && current.id === best.id) {
      return weapon + ' hits hardest with ' + swing + ', so that is the default. You can pick another swing. Armor can be weaker to stab, slash, or crush, so a different swing can still land more often.';
    }
    const strongest = best && best.name ? best.name.toLowerCase() : swing;
    return weapon + ' is set to ' + swing + '. ' + strongest.charAt(0).toUpperCase() + strongest.slice(1) + ' is the strongest swing on this weapon. Armor can be weaker to stab, slash, or crush, so this swing can still be the right one.';
  }

  function spoopControlsHtml(spoop, build, buildTabs, state) {
    const style = build === 'ranged' ? 'ranged' : build === 'magic' ? 'magic' : 'melee';
    const current = spoop.focus || '';
    const focusSkill = (spoop.skills || []).find((skill) => skill.id === current);
    const anyOn = !current;
    const any = '<button type="button" class="focus-tab' + (anyOn ? ' is-on' : '') + '" data-focus="" role="tab" aria-selected="' + anyOn + '">Anything</button>';
    const skills = (spoop.skills || []).map((skill) => {
      const on = skill.id === current;
      return '<button type="button" class="focus-tab' + (on ? ' is-on' : '') + '" data-focus="' + skill.id + '" role="tab" aria-selected="' + on + '">' +
        '<img src="' + SKILL_ICON[skill.id] + '" alt="" width="16" height="16">' +
        escapeHtml(skill.name) +
      '</button>';
    }).join('');
    const trainNote = focusSkill
      ? 'Picking a skill steers their random training. About 60% of wandering trains ' + escapeHtml(focusSkill.name) + '. The rest of the time they pick some other skill.'
      : 'Picking a skill steers their random training. Anything is on, so wandering picks from whatever is around.';
    const autoEquip = spoop.autoEquip !== false;
    const equipNote = equipModeNote(autoEquip);
    const modeTabs =
      '<button type="button" class="sell-tab' + (autoEquip ? ' is-on' : '') + '" data-equipmode="auto" role="tab" aria-selected="' + autoEquip + '">Auto</button>' +
      '<button type="button" class="sell-tab' + (autoEquip ? '' : ' is-on') + '" data-equipmode="manual" role="tab" aria-selected="' + !autoEquip + '">Manual</button>';
    const styleBlock = '<div class="equip-style' + (autoEquip ? '' : ' is-hidden') + '"><p class="control-note" data-control="style">' + equipStyleNote(style) + '</p>' +
      '<div class="build-tabs" role="tablist" aria-label="Auto-equip armor">' + buildTabs + '</div></div>';
    const sellOn = spoop.autoSell !== false;
    const sellNote = sellOnText(sellOn);
    const sellTabs =
      '<button type="button" class="sell-tab' + (sellOn ? ' is-on' : '') + '" data-autosell="1" role="tab" aria-selected="' + sellOn + '">On</button>' +
      '<button type="button" class="sell-tab' + (sellOn ? '' : ' is-on') + '" data-autosell="0" role="tab" aria-selected="' + !sellOn + '">Off</button>';
    const crateOn = spoop.autoCrate === true;
    const crateNote = crateOnText(crateOn);
    const crateTabs =
      '<button type="button" class="sell-tab' + (crateOn ? ' is-on' : '') + '" data-autocrate="1" role="tab" aria-selected="' + crateOn + '">On</button>' +
      '<button type="button" class="sell-tab' + (crateOn ? '' : ' is-on') + '" data-autocrate="0" role="tab" aria-selected="' + !crateOn + '">Off</button>';
    return '<section class="spoop-controls mt-4 rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
      '<h3>Spoop Controls</h3>' +
      '<div class="control-row">' +
        combatControlHtml(spoop) +
        '<div class="control-block">' +
          '<h4>Equip</h4>' +
          '<p class="control-note" data-control="equip">' + equipNote + '</p>' +
          '<div class="sell-tabs" role="tablist" aria-label="Equip mode">' + modeTabs + '</div>' +
          styleBlock +
        '</div>' +
        '<div class="control-block">' +
          '<h4>Training</h4>' +
          '<p class="control-note" data-control="train">' + trainNote + '</p>' +
          '<div class="focus-tabs" role="tablist" aria-label="Training">' + any + skills + '</div>' +
        '</div>' +
        '<div class="control-block">' +
          '<h4>Auto-sell</h4>' +
          '<p class="control-note" data-control="sell">' + sellNote + '</p>' +
          '<div class="sell-tabs" role="tablist" aria-label="Auto-sell spare gear">' + sellTabs + '</div>' +
        '</div>' +
        '<div class="control-block">' +
          '<h4>Auto-crate</h4>' +
          '<p class="control-note" data-control="crate">' + crateNote + '</p>' +
          '<div class="sell-tabs" role="tablist" aria-label="Auto-buy crates">' + crateTabs + '</div>' +
        '</div>' +
        duelFormHtml(spoop, state || { spoops: [] }) +
      '</div>' +
    '</section>';
  }

  let selling = false;
  let settingBuild = false;
  let settingFocus = false;
  let settingSell = false;
  let settingCrate = false;
  let settingEquip = false;
  let settingAttack = false;
  let settingDuel = false;
  let wearing = false;
  let duelModalOpen = false;

  function markTabs(selector, attr, value) {
    document.querySelectorAll(selector).forEach((btn) => {
      const on = btn.getAttribute(attr) === value;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function setControlNote(which, text) {
    const note = document.querySelector('[data-control="' + which + '"]');
    if (note) note.textContent = text;
  }

  function equipModeNote(auto) {
    return auto
      ? 'Auto wears the best kit for a combat style. Manual leaves every piece where you put it.'
      : 'Manual leaves every piece where you put it. Click a bank item or worn gear to equip, unequip, or sell.';
  }

  function equipStyleNote(style) {
    const name = style === 'ranged' ? 'Ranged' : style === 'magic' ? 'Magic' : 'Melee';
    const lower = name.toLowerCase();
    return 'Picking a style puts that armor on. ' + name + ' is on, so they wear the best ' + lower + ' kit in the bank. A new drop only goes on if it is better ' + lower + ' gear.';
  }

  function trainingNote(skillId) {
    if (!skillId) return 'Picking a skill steers their random training. Anything is on, so wandering picks from whatever is around.';
    const btn = document.querySelector('.focus-tabs [data-focus="' + skillId + '"]');
    const name = btn ? btn.textContent.replace(/\s+/g, ' ').trim() : 'that skill';
    return 'Picking a skill steers their random training. About 60% of wandering trains ' + name + '. The rest of the time they pick some other skill.';
  }

  function sellOnText(on) {
    return on
      ? 'On, spare gear that is no better than what they wear goes to the Grand Exchange. Uniques stay, and so does the best upgrade in each slot. Click a bank item or worn gear to sell it, or to equip and unequip.'
      : 'Off, they keep spare gear in the bank. A full bank still clears the cheapest leftovers. Click a bank item or worn gear to sell it, or to equip and unequip.';
  }

  function crateOnText(on) {
    return on
      ? 'On, they sometimes spend gold on a crate for their combat tier. You can still buy crates yourself.'
      : 'Off, they keep their gold. Crates only open when you buy one.';
  }

  function restoreControls() {
    if (lastState) render(lastState);
  }

  async function chooseAttackStyle(name, style, current) {
    if (settingAttack || !style || style === current) return;
    settingAttack = true;
    markTabs('[data-attackstyle]', 'data-attackstyle', style);
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'attackstyle', name, style }),
      });
      render(data);
    } catch (err) {
      restoreControls();
      window.alert(err.message);
    } finally {
      settingAttack = false;
    }
  }

  async function chooseEquipMode(name, mode, current) {
    if (settingEquip || !mode || mode === current) return;
    settingEquip = true;
    markTabs('[data-equipmode]', 'data-equipmode', mode);
    setControlNote('equip', equipModeNote(mode === 'auto'));
    const styles = document.querySelector('.equip-style');
    if (styles) styles.classList.toggle('is-hidden', mode !== 'auto');
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'equipmode', name, mode }),
      });
      render(data);
    } catch (err) {
      restoreControls();
      window.alert(err.message);
    } finally {
      settingEquip = false;
    }
  }

  async function wearPiece(name, op, itemId) {
    if (wearing || itemId == null) return;
    wearing = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'wear', name, op, item: itemId }),
      });
      render(data);
    } catch (err) {
      window.alert(err.message);
    } finally {
      wearing = false;
    }
  }

  let skillTipsBound = false;

  function bindSkillTips() {
    if (skillTipsBound) return;
    skillTipsBound = true;
    document.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest && ev.target.closest('.skill-row')) return;
      document.querySelectorAll('.skill-row.is-open').forEach((row) => row.classList.remove('is-open'));
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      document.querySelectorAll('.skill-row.is-open').forEach((row) => row.classList.remove('is-open'));
    });
  }

  function bindSkillRows(root) {
    bindSkillTips();
    root.querySelectorAll('.skill-row').forEach((row) => {
      const toggle = () => {
        const open = row.classList.contains('is-open');
        document.querySelectorAll('.skill-row.is-open').forEach((other) => other.classList.remove('is-open'));
        if (!open) row.classList.add('is-open');
      };
      row.addEventListener('pointerup', (ev) => {
        if (ev.pointerType === 'mouse') return;
        ev.preventDefault();
        toggle();
      });
      row.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        ev.preventDefault();
        toggle();
      });
    });
  }

  function bindDuelBar(root) {
    const btn = root.querySelector('[data-duel-open]');
    if (!btn) return;
    btn.addEventListener('click', () => openDuelModal(lastState));
  }

  function duelRowHtml(row, booked, focusKey) {
    const gold = Number(row.gold || 0).toLocaleString();
    const short = Number(row.toGold || 0) < Number(row.gold || 0);
    const incoming = focusKey && focusKey === row.toKey;
    const outgoing = focusKey && focusKey === row.fromKey;
    const accept = incoming && !booked
      ? '<button type="button" data-duel-act="accept" data-duel-id="' + escapeHtml(row.id) + '" data-duel-name="' + escapeHtml(row.toKey) + '">Accept</button>'
      : '';
    const decline = incoming
      ? '<button type="button" data-duel-act="decline" data-duel-id="' + escapeHtml(row.id) + '" data-duel-name="' + escapeHtml(row.toKey) + '">Decline</button>'
      : '';
    const cancel = outgoing
      ? '<button type="button" data-duel-act="cancel" data-duel-id="' + escapeHtml(row.id) + '" data-duel-name="' + escapeHtml(row.fromKey) + '">Take back</button>'
      : '';
    const actions = accept || decline || cancel
      ? '<div class="duel-actions">' + accept + decline + cancel + '</div>'
      : '';
    return '<li class="duel-row">' +
      '<p><a href="/spoop.html?name=' + encodeURIComponent(row.fromKey) + '">' + escapeHtml(row.from) + '</a> challenged ' +
        '<a href="/spoop.html?name=' + encodeURIComponent(row.toKey) + '">' + escapeHtml(row.to) + '</a> for <strong>' + gold + '</strong> gold.' +
        (short ? ' <span class="is-short">' + escapeHtml(row.to) + ' is short.</span>' : '') +
      '</p>' +
      actions +
    '</li>';
  }

  let duelKeyHandler = null;

  function closeDuelModal() {
    duelModalOpen = false;
    if (duelKeyHandler) {
      document.removeEventListener('keydown', duelKeyHandler);
      duelKeyHandler = null;
    }
    const overlay = document.querySelector('[data-duel-modal]');
    if (overlay) overlay.remove();
  }

  function openDuelModal(state) {
    closeDuelModal();
    const duels = state && state.duels || [];
    if (!duels.length) return;
    duelModalOpen = true;
    let focusKey = '';
    let focusName = '';
    if (document.body.getAttribute('data-page') === 'detail') {
      const params = new URLSearchParams(window.location.search);
      const spoop = findSpoop(state.spoops, params.get('name') || '');
      if (spoop) {
        focusKey = spoopKey(spoop);
        focusName = spoop.name;
      }
    }
    const mine = focusKey ? duels.filter((row) => row.fromKey === focusKey || row.toKey === focusKey) : duels;
    const rest = focusKey ? duels.filter((row) => row.fromKey !== focusKey && row.toKey !== focusKey) : [];
    const booked = !!(state && state.pk);
    const section = (title, rows) => rows.length
      ? '<section><h3>' + escapeHtml(title) + '</h3><ul>' + rows.map((row) => duelRowHtml(row, booked, focusKey)).join('') + '</ul></section>'
      : '';
    const overlay = document.createElement('div');
    overlay.className = 'roll-overlay duel-overlay';
    overlay.setAttribute('data-duel-modal', '1');
    overlay.innerHTML =
      '<div class="duel-sheet" role="dialog" aria-modal="true" aria-labelledby="duel-title">' +
        '<div class="duel-sheet-head">' +
          '<h2 id="duel-title">Duels</h2>' +
          '<button type="button" data-duel-close aria-label="Close">Close</button>' +
        '</div>' +
        (booked ? '<p class="duel-note">A fight is already booked, so nothing new can be accepted yet.</p>' : '') +
        section(focusName ? 'For ' + focusName : 'Pending', mine) +
        section('Other challenges', rest) +
      '</div>';
    const onKey = (ev) => {
      if (ev.key === 'Escape') closeDuelModal();
    };
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay || ev.target.closest('[data-duel-close]')) {
        closeDuelModal();
        return;
      }
      const btn = ev.target.closest('[data-duel-act]');
      if (!btn) return;
      actDuel(btn.getAttribute('data-duel-act'), btn.getAttribute('data-duel-name'), btn.getAttribute('data-duel-id'));
    });
    duelKeyHandler = onKey;
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    const closer = overlay.querySelector('[data-duel-close]');
    if (closer) closer.focus();
  }

  let toastTimer = 0;

  function showToast(text, isError) {
    let toast = document.querySelector('[data-spoop-toast]');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'spoop-toast';
      toast.setAttribute('data-spoop-toast', '1');
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.toggle('is-error', !!isError);
    toast.classList.remove('is-shown');
    void toast.offsetWidth;
    toast.classList.add('is-shown');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-shown'), 3200);
  }

  async function sendDuel(name) {
    if (settingDuel) return;
    const target = document.querySelector('[data-duel-target]');
    const input = document.querySelector('[data-duel-gold]');
    if (!target || !input) return;
    const targetName = target.selectedOptions && target.selectedOptions[0]
      ? target.selectedOptions[0].textContent.trim()
      : target.value;
    settingDuel = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'duel', op: 'issue', name, target: target.value, gold: input.value }),
      });
      render(data);
      const gold = Number(String(input.value).replace(/[^0-9]/g, '')) || 0;
      showToast('Challenge sent to ' + targetName + (gold ? ' for ' + gold.toLocaleString() + ' gold' : '') + '.');
    } catch (err) {
      showToast(err.message || 'Could not send the challenge.', true);
    } finally {
      settingDuel = false;
    }
  }

  async function actDuel(op, name, id) {
    if (settingDuel || !op || !name || !id) return;
    settingDuel = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'duel', op, name, id }),
      });
      render(data);
    } catch (err) {
      window.alert(err.message);
    } finally {
      settingDuel = false;
    }
  }

  async function chooseAutoSell(name, on, current) {
    if (settingSell || on === current) return;
    settingSell = true;
    markTabs('[data-autosell]', 'data-autosell', on ? '1' : '0');
    setControlNote('sell', sellOnText(on));
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'autosell', name, on }),
      });
      render(data);
    } catch (err) {
      restoreControls();
      window.alert(err.message);
    } finally {
      settingSell = false;
    }
  }

  async function chooseAutoCrate(name, on, current) {
    if (settingCrate || on === current) return;
    settingCrate = true;
    markTabs('[data-autocrate]', 'data-autocrate', on ? '1' : '0');
    setControlNote('crate', crateOnText(on));
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'autocrate', name, on }),
      });
      render(data);
    } catch (err) {
      restoreControls();
      window.alert(err.message);
    } finally {
      settingCrate = false;
    }
  }

  async function chooseFocus(name, skill, current) {
    const next = skill || '';
    if (settingFocus || next === (current || '')) return;
    settingFocus = true;
    markTabs('[data-focus]', 'data-focus', next);
    setControlNote('train', trainingNote(next));
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'focus', name, skill: next || null }),
      });
      render(data);
    } catch (err) {
      restoreControls();
      window.alert(err.message);
    } finally {
      settingFocus = false;
    }
  }

  async function chooseBuild(name, style, current) {
    if (settingBuild || !style || style === current) return;
    settingBuild = true;
    markTabs('[data-build]', 'data-build', style);
    setControlNote('style', equipStyleNote(style));
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'build', name, style }),
      });
      render(data);
    } catch (err) {
      restoreControls();
      window.alert(err.message);
    } finally {
      settingBuild = false;
    }
  }


  function askConfirm(opts) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'roll-overlay';
      const yes = opts.yes
        ? '<button type="button" data-yes class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-sm font-medium text-slate-950">' + escapeHtml(opts.yes) + '</button>'
        : '';
      overlay.innerHTML =
        '<div class="roll-modal sell-ask" role="dialog" aria-modal="true" aria-labelledby="ask-title">' +
          '<h2 id="ask-title" class="text-lg text-slate-100">' + escapeHtml(opts.title) + '</h2>' +
          '<p class="mt-2 text-sm text-slate-300">' + opts.detail + '</p>' +
          '<div class="mt-4 flex justify-end gap-2">' +
            '<button type="button" data-cancel class="px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-slate-500 text-sm">' + (opts.yes ? 'Cancel' : 'Close') + '</button>' +
            yes +
          '</div>' +
        '</div>';
      let done = false;
      const finish = (accepted) => {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', onKey);
        overlay.remove();
        resolve(!!accepted);
      };
      const onKey = (ev) => {
        if (ev.key === 'Escape') finish(false);
        if (ev.key === 'Enter' && opts.yes) {
          ev.preventDefault();
          finish(true);
        }
      };
      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay || ev.target.closest('[data-cancel]')) finish(false);
        else if (opts.yes && ev.target.closest('[data-yes]')) finish(true);
      });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(overlay);
      const focus = overlay.querySelector(opts.yes ? '[data-yes]' : '[data-cancel]');
      if (focus) focus.focus();
    });
  }

  function confirmSale(itemName, price) {
    const gold = Number(price || 0).toLocaleString();
    return askConfirm({
      title: 'Sell ' + itemName + '?',
      detail: 'This pays <span class="text-amber-200 tabular-nums">' + gold + ' gold</span>.',
      yes: 'Sell',
    });
  }

  let crateMenu = null;

  function closeCrateMenu() {
    if (!crateMenu) return;
    crateMenu.remove();
    crateMenu = null;
    document.removeEventListener('mousedown', onCrateMenuAway, true);
    document.removeEventListener('keydown', onCrateMenuKey);
  }

  function onCrateMenuAway(ev) {
    if (crateMenu && crateMenu.contains(ev.target)) return;
    closeCrateMenu();
  }

  function onCrateMenuKey(ev) {
    if (ev.key === 'Escape') closeCrateMenu();
  }

  function openCrateMenu(ev, crate, build) {
    closeCrateMenu();
    const menu = document.createElement('div');
    menu.className = 'spoop-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = '<button type="button" role="menuitem" data-view>View contents</button>';
    menu.style.left = ev.clientX + 'px';
    menu.style.top = ev.clientY + 'px';
    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth - 8) menu.style.left = Math.max(8, window.innerWidth - rect.width - 8) + 'px';
    if (rect.bottom > window.innerHeight - 8) menu.style.top = Math.max(8, window.innerHeight - rect.height - 8) + 'px';
    menu.querySelector('[data-view]').addEventListener('click', () => {
      closeCrateMenu();
      showCrateLoot(crate, build);
    });
    crateMenu = menu;
    document.addEventListener('mousedown', onCrateMenuAway, true);
    document.addEventListener('keydown', onCrateMenuKey);
    menu.querySelector('[data-view]').focus();
  }

  function openHeldCrateMenu(slot, name, held, build) {
    closeCrateMenu();
    const crate = (lastState && lastState.crates || []).find((row) => row.id === held.id);
    const menu = document.createElement('div');
    menu.className = 'spoop-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML =
      '<button type="button" role="menuitem" data-open>Open</button>' +
      '<button type="button" role="menuitem" data-view>View contents</button>';
    document.body.appendChild(menu);
    const slotRect = slot.getBoundingClientRect();
    const rect = menu.getBoundingClientRect();
    let left = slotRect.left;
    let top = slotRect.bottom + 4;
    if (left + rect.width > window.innerWidth - 8) left = window.innerWidth - rect.width - 8;
    if (top + rect.height > window.innerHeight - 8) top = Math.max(8, slotRect.top - rect.height - 4);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = top + 'px';
    menu.querySelector('[data-open]').addEventListener('click', () => {
      closeCrateMenu();
      openHeldCrate(name, held);
    });
    menu.querySelector('[data-view]').addEventListener('click', () => {
      closeCrateMenu();
      if (crate) showCrateLoot(crate, build);
    });
    crateMenu = menu;
    document.addEventListener('mousedown', onCrateMenuAway, true);
    document.addEventListener('keydown', onCrateMenuKey);
    menu.querySelector('[data-open]').focus();
  }

  function openChestMenu(slot, name, table) {
    closeCrateMenu();
    const menu = document.createElement('div');
    menu.className = 'spoop-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML =
      '<button type="button" role="menuitem" data-open>Open</button>' +
      '<button type="button" role="menuitem" data-view>View contents</button>';
    document.body.appendChild(menu);
    const slotRect = slot.getBoundingClientRect();
    const rect = menu.getBoundingClientRect();
    let left = slotRect.left;
    let top = slotRect.bottom + 4;
    if (left + rect.width > window.innerWidth - 8) left = window.innerWidth - rect.width - 8;
    if (top + rect.height > window.innerHeight - 8) top = Math.max(8, slotRect.top - rect.height - 4);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = top + 'px';
    menu.querySelector('[data-open]').addEventListener('click', () => {
      closeCrateMenu();
      openMegaChest(name, table);
    });
    menu.querySelector('[data-view]').addEventListener('click', () => {
      closeCrateMenu();
      if (table) showCrateLoot({ name: table.name, loot: table });
    });
    crateMenu = menu;
    document.addEventListener('mousedown', onCrateMenuAway, true);
    document.addEventListener('keydown', onCrateMenuKey);
    menu.querySelector('[data-open]').focus();
  }

  function openLampMenu(slot, name, lamp, spoop) {
    closeCrateMenu();
    const menu = document.createElement('div');
    menu.className = 'spoop-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = '<button type="button" role="menuitem" data-open>Open lamp</button>';
    document.body.appendChild(menu);
    const slotRect = slot.getBoundingClientRect();
    const rect = menu.getBoundingClientRect();
    let left = slotRect.left;
    let top = slotRect.bottom + 4;
    if (left + rect.width > window.innerWidth - 8) left = window.innerWidth - rect.width - 8;
    if (top + rect.height > window.innerHeight - 8) top = Math.max(8, slotRect.top - rect.height - 4);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = top + 'px';
    menu.querySelector('[data-open]').addEventListener('click', () => {
      closeCrateMenu();
      pickLampSkill(name, lamp, spoop);
    });
    crateMenu = menu;
    document.addEventListener('mousedown', onCrateMenuAway, true);
    document.addEventListener('keydown', onCrateMenuKey);
    menu.querySelector('[data-open]').focus();
  }

  function openJackpotMenu(slot, name, prize) {
    closeCrateMenu();
    const menu = document.createElement('div');
    menu.className = 'spoop-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = '<button type="button" role="menuitem" data-sell>Sell for ' + Number(prize.gold).toLocaleString() + '</button>';
    document.body.appendChild(menu);
    const slotRect = slot.getBoundingClientRect();
    const rect = menu.getBoundingClientRect();
    let left = slotRect.left;
    let top = slotRect.bottom + 4;
    if (left + rect.width > window.innerWidth - 8) left = window.innerWidth - rect.width - 8;
    if (top + rect.height > window.innerHeight - 8) top = Math.max(8, slotRect.top - rect.height - 4);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = top + 'px';
    menu.querySelector('[data-sell]').addEventListener('click', () => {
      closeCrateMenu();
      sellJackpot(name, prize);
    });
    crateMenu = menu;
    document.addEventListener('mousedown', onCrateMenuAway, true);
    document.addEventListener('keydown', onCrateMenuKey);
    menu.querySelector('[data-sell]').focus();
  }

  async function sellJackpot(name, prize) {
    if (selling) return;
    const yes = await confirmSale(prize.name, prize.gold);
    if (!yes) return;
    selling = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sell-jackpot', name, jackpot: prize.id }),
      });
      render(data);
    } catch (err) {
      window.alert(err.message);
    } finally {
      selling = false;
    }
  }

  let usingLamp = false;
  // Rubs a few seconds apart share one save and one Discord post.
  const LAMP_BURST_MS = 2500;
  const LAMP_BURST_MAX = 40;
  let lampBurst = null;

  function lampBurstCount() {
    return lampBurst ? lampBurst.items.reduce((sum, row) => sum + row.count, 0) : 0;
  }

  function takeLocalLamps(name, lampId, n) {
    if (!lastState) return;
    const spoop = findSpoop(lastState.spoops, name);
    const row = spoop && (spoop.lamps || []).find((lamp) => lamp.id === lampId);
    if (!row) return;
    row.count -= n;
    if (row.count <= 0) spoop.lamps = spoop.lamps.filter((lamp) => lamp !== row);
    render(lastState);
  }

  function queueLampRub(name, lampId, skill, count) {
    const n = Math.max(1, Math.min(LAMP_BURST_MAX, Math.floor(Number(count) || 1)));
    if (lampBurst && lampBurst.name !== name) flushLampBurst();
    if (!lampBurst) lampBurst = { name, items: [], timer: 0 };
    const room = LAMP_BURST_MAX - lampBurstCount();
    if (room < 1) {
      flushLampBurst();
      lampBurst = { name, items: [], timer: 0 };
    }
    const take = Math.min(n, LAMP_BURST_MAX - lampBurstCount());
    if (take < 1) return;
    const last = lampBurst.items[lampBurst.items.length - 1];
    if (last && last.lamp === lampId && last.skill === skill) last.count += take;
    else lampBurst.items.push({ lamp: lampId, skill, count: take });
    takeLocalLamps(name, lampId, take);
    clearTimeout(lampBurst.timer);
    lampBurst.timer = setTimeout(flushLampBurst, LAMP_BURST_MS);
  }

  async function flushLampBurst() {
    const burst = lampBurst;
    if (!burst || !burst.items.length || burst.sending) return;
    clearTimeout(burst.timer);
    lampBurst = null;
    burst.sending = true;
    usingLamp = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'use-lamp', name: burst.name, lamps: burst.items }),
      });
      render(data);
      const n = (data.happened || []).length;
      const detail = data.lampSummary || String((data.happened || [])[0] || '').replace(/^.+?\s—\s/, '');
      askConfirm({
        title: n > 1 ? n + ' lamps rubbed' : 'Lamp used',
        detail: escapeHtml(detail) + (data.warning ? '<br>' + escapeHtml(data.warning) : ''),
      });
    } catch (err) {
      window.alert(err.message);
      try { render(await api('/api/spoops')); } catch (_) {}
    } finally {
      usingLamp = false;
    }
  }

  window.addEventListener('pagehide', () => {
    const burst = lampBurst;
    if (!burst || !burst.items.length || burst.sending) return;
    clearTimeout(burst.timer);
    lampBurst = null;
    fetch('/api/spoops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'use-lamp', name: burst.name, lamps: burst.items }),
      keepalive: true,
    }).catch(() => {});
  });

  function pickLampSkill(name, lamp, spoop) {
    if (usingLamp) return;
    const xp = Number(lamp.xp).toLocaleString();
    const held = Math.max(1, Math.floor(Number(lamp.count) || 1));
    const skills = (spoop.skills || []).map((s) => {
      const maxed = s.toNext === 0;
      return '<button type="button" class="lamp-skill" data-skill="' + escapeHtml(s.id) + '"' + (maxed ? ' disabled' : '') + '>' +
        '<img src="' + SKILL_ICON[s.id] + '" alt="" width="18" height="18">' +
        '<span class="flex-1 text-left">' + escapeHtml(s.name) + '</span>' +
        '<span class="tabular-nums text-slate-400">' + (maxed ? 'Maxed' : 'Lvl ' + s.level) + '</span>' +
      '</button>';
    }).join('');
    const counter = held > 1
      ? '<div class="mt-3 flex items-center gap-2 text-sm">' +
          '<span class="text-slate-400 mr-auto">How many</span>' +
          '<button type="button" data-less class="px-2 py-1 rounded-lg bg-slate-700 text-slate-100">−</button>' +
          '<span data-n class="tabular-nums w-8 text-center text-slate-100">1</span>' +
          '<button type="button" data-more class="px-2 py-1 rounded-lg bg-slate-700 text-slate-100">+</button>' +
          '<button type="button" data-all class="px-2 py-1 rounded-lg bg-slate-700 text-amber-200">All ' + Math.min(held, LAMP_BURST_MAX) + '</button>' +
        '</div>'
      : '';
    const overlay = document.createElement('div');
    overlay.className = 'roll-overlay';
    overlay.innerHTML =
      '<div class="roll-modal lamp-modal" role="dialog" aria-modal="true" aria-labelledby="lamp-title">' +
        '<h2 id="lamp-title" class="text-lg text-slate-100">' + escapeHtml(lamp.name) + (held > 1 ? ' × ' + held : '') + '</h2>' +
        '<p class="mt-1 text-sm text-slate-300">Pick a skill for <span class="text-amber-200 tabular-nums">' + xp + ' XP</span> each. ' +
          (held > 1 ? 'Rub several at once, or keep going and they post together.' : 'The lamp is used up.') + '</p>' +
        '<div class="lamp-skills mt-3" role="radiogroup">' + skills + '</div>' +
        counter +
        '<div class="mt-4 flex justify-end gap-2">' +
          '<button type="button" data-cancel class="px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-slate-500 text-sm">Cancel</button>' +
          '<button type="button" data-use disabled class="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-900 font-semibold text-sm disabled:opacity-40">Use lamp</button>' +
        '</div>' +
      '</div>';
    let chosen = null;
    let howMany = 1;
    let done = false;
    const useBtn = overlay.querySelector('[data-use]');
    const countEl = overlay.querySelector('[data-n]');
    const paintCount = () => {
      if (countEl) countEl.textContent = String(howMany);
      useBtn.textContent = howMany > 1 ? 'Rub ' + howMany : 'Use lamp';
    };
    const finish = () => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    };
    const onKey = (ev) => {
      if (ev.key === 'Escape') finish();
    };
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay || ev.target.closest('[data-cancel]')) return finish();
      if (ev.target.closest('[data-less]')) {
        howMany = Math.max(1, howMany - 1);
        paintCount();
        return;
      }
      if (ev.target.closest('[data-more]')) {
        howMany = Math.min(held, LAMP_BURST_MAX, howMany + 1);
        paintCount();
        return;
      }
      if (ev.target.closest('[data-all]')) {
        howMany = Math.min(held, LAMP_BURST_MAX);
        paintCount();
        return;
      }
      const pick = ev.target.closest('[data-skill]');
      if (pick && !pick.disabled) {
        chosen = pick.getAttribute('data-skill');
        overlay.querySelectorAll('[data-skill]').forEach((btn) => btn.classList.toggle('is-on', btn === pick));
        useBtn.disabled = false;
        return;
      }
      if (!ev.target.closest('[data-use]') || !chosen || usingLamp) return;
      const skill = chosen;
      const count = howMany;
      finish();
      queueLampRub(name, lamp.id, skill, count);
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    const first = overlay.querySelector('[data-skill]:not([disabled])');
    if (first) first.focus();
  }

  let openingChest = false;

  async function openHeldCrate(name, held) {
    if (openingChest || buyingCrate || askingCrate) return;
    askingCrate = true;
    let yes = false;
    try {
      yes = await askConfirm({
        title: 'Open ' + held.name + '?',
        detail: 'It rolls one piece, the same as buying one. This uses up the crate.',
        yes: 'Open',
      });
    } finally {
      askingCrate = false;
    }
    if (!yes) return;
    buyingCrate = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'open-held', name, crate: held.id }),
      });
      if (data.roll) await playRoll(data.roll);
      const fresh = await api('/api/spoops');
      render(fresh);
    } catch (err) {
      window.alert(err.message);
    } finally {
      buyingCrate = false;
    }
  }

  async function openMegaChest(name, table) {
    if (openingChest || buyingCrate || askingCrate) return;
    const label = (table && table.name) || 'Megarare chest';
    openingChest = true;
    try {
      const yes = await askConfirm({
        title: 'Open ' + label.toLowerCase() + '?',
        detail: 'It rolls one piece off the megarare table. This uses up the chest.',
        yes: 'Open',
      });
      if (!yes) return;
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'open-mega', name }),
      });
      if (data.roll) await playRoll(data.roll);
      const fresh = await api('/api/spoops');
      render(fresh);
    } catch (err) {
      window.alert(err.message);
    } finally {
      openingChest = false;
    }
  }

  function chanceLabel(chance) {
    const pct = (Number(chance) || 0) * 100;
    if (pct <= 0) return '0%';
    if (pct >= 1) return Math.round(pct * 10) / 10 + '%';
    return Number(pct.toPrecision(2)) + '%';
  }

  // Metal crates send odds per build. Style crates and the megarare table send one number.
  function itemChance(item, build) {
    if (item.chance == null) return null;
    if (typeof item.chance === 'number') return item.chance;
    return item.chance[build || 'melee'];
  }

  function showCrateLoot(crate, build) {
    const loot = crate.loot || { groups: [], quality: '' };
    let perBuild = false;
    const groups = (loot.groups || []).map((group) => {
      const cards = (group.items || []).map((item) => {
        const icon = item.slot === 'belt'
          ? beltIcon(item)
          : item.osrsId
            ? '<img src="/api/spoops?icon=1&id=' + Number(item.osrsId) + '" alt="" width="32" height="32">'
            : '';
        const rare = item.rare ? '<span class="rare">Rare</span>' : '';
        const job = item.job ? '<span class="job">' + escapeHtml(item.job) + '</span>' : '';
        const chance = itemChance(item, build);
        if (item.chance && typeof item.chance === 'object') perBuild = true;
        const odds = chance != null ? '<span class="odds">' + escapeHtml(chanceLabel(chance)) + '</span>' : '';
        return '<div class="loot-card' + (item.mega ? ' is-mega' : '') + '">' + icon + '<span>' + escapeHtml(item.name) + '</span>' + odds + rare + job + '</div>';
      }).join('');
      return '<h3 class="text-sm text-slate-300 mt-4 mb-2">' + escapeHtml(group.label) + '</h3><div class="loot-grid">' + cards + '</div>';
    }).join('');
    const oddsNote = perBuild
      ? '<p class="mt-1 text-xs text-slate-500">Odds per open for a ' + escapeHtml(build || 'melee') + ' spoop.</p>'
      : '';
    const mega = loot.mega;
    const megaBox = mega
      ? '<div class="mega-box">' +
          (mega.osrsId ? '<img src="/api/spoops?icon=1&id=' + Number(mega.osrsId) + '" alt="">' : '') +
          '<div class="min-w-0 flex-1">' +
            '<p class="text-sm text-amber-200">Megarare roll · ' + escapeHtml(chanceLabel(mega.chance)) + '</p>' +
            '<p class="text-xs text-slate-400">Each open can pay ' + escapeHtml((mega.name || 'a megarare chest').toLowerCase()) + ' instead of a piece. It goes to the bank, and you open it there.</p>' +
          '</div>' +
          (lastState && lastState.megaTable
            ? '<button type="button" data-mega-table class="shrink-0 rounded-lg border border-amber-700/70 px-2 py-1 text-xs text-amber-200 hover:bg-amber-900/30">View table</button>'
            : '') +
        '</div>'
      : '';
    const lamp = loot.lamp;
    const lampBox = lamp
      ? '<div class="mega-box lamp-box">' +
          (lamp.osrsId ? '<img src="/api/spoops?icon=1&id=' + Number(lamp.osrsId) + '" alt="">' : '') +
          '<div class="min-w-0 flex-1">' +
            '<p class="text-sm text-amber-200">XP lamp · ' + escapeHtml(chanceLabel(lamp.chance)) + '</p>' +
            '<p class="text-xs text-slate-400">Each open can pay an XP lamp instead of a piece. It goes to the inventory, and you pick the skill there.</p>' +
          '</div>' +
          (lastState && lastState.lampTable
            ? '<button type="button" data-lamp-table class="shrink-0 rounded-lg border border-amber-700/70 px-2 py-1 text-xs text-amber-200 hover:bg-amber-900/30">View table</button>'
            : '') +
        '</div>'
      : '';
    const overlay = document.createElement('div');
    overlay.className = 'roll-overlay';
    overlay.innerHTML =
      '<div class="roll-modal loot-sheet" role="dialog" aria-modal="true" aria-labelledby="loot-title">' +
        '<div class="flex items-start justify-between gap-3">' +
          '<div>' +
            '<h2 id="loot-title" class="text-lg text-slate-100">' + escapeHtml(crate.name) + '</h2>' +
            '<p class="mt-1 text-xs text-slate-400">' + escapeHtml(loot.quality || 'One piece from this list.') + '</p>' +
            oddsNote +
          '</div>' +
          '<button type="button" data-cancel class="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-700 hover:text-slate-200" aria-label="Close">✕</button>' +
        '</div>' +
        (groups || '<p class="mt-3 text-sm text-slate-400">Contents are unavailable.</p>') +
        megaBox +
        lampBox +
      '</div>';
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    };
    const onKey = (ev) => {
      if (ev.key === 'Escape') finish();
    };
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay || ev.target.closest('[data-cancel]')) finish();
      else if (ev.target.closest('[data-mega-table]') && lastState && lastState.megaTable) {
        finish();
        showCrateLoot({ name: lastState.megaTable.name, loot: lastState.megaTable });
      } else if (ev.target.closest('[data-lamp-table]') && lastState && lastState.lampTable) {
        finish();
        showCrateLoot({ name: lastState.lampTable.name, loot: lastState.lampTable });
      }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    const close = overlay.querySelector('[data-cancel]');
    if (close) close.focus();
  }

  let gearMenu = null;
  let gearMenuSlot = null;

  function closeGearMenu() {
    if (gearMenuSlot) {
      const tip = gearMenuSlot.querySelector('.spoop-tips');
      if (tip) tip.style.display = '';
    }
    if (gearMenu) gearMenu.remove();
    gearMenu = null;
    gearMenuSlot = null;
    document.removeEventListener('mousedown', onGearMenuAway, true);
    document.removeEventListener('keydown', onGearMenuKey);
  }

  function onGearMenuAway(ev) {
    if (gearMenu && gearMenu.contains(ev.target)) return;
    if (gearMenuSlot && gearMenuSlot.contains(ev.target)) return;
    closeGearMenu();
  }

  function onGearMenuKey(ev) {
    if (ev.key === 'Escape') closeGearMenu();
  }

  function wearBlocked(spoop, item) {
    const req = item && item.requirement;
    if (!req) return '';
    const skill = (spoop.skills || []).find((row) => row.id === req.skill);
    if (skill && skill.level >= req.level) return '';
    return 'Needs ' + req.level + ' ' + (req.skillName || req.skill);
  }

  function detailSpoop() {
    const params = new URLSearchParams(window.location.search);
    return findSpoop(lastState && lastState.spoops, params.get('name') || 'SpoopSpooply');
  }

  function gearContext(slot) {
    const spoop = detailSpoop();
    if (!spoop) return null;
    const where = slot.getAttribute('data-gear');
    const id = String(slot.getAttribute('data-item'));
    let item = null;
    if (where === 'worn') {
      item = Object.keys(spoop.equipped || {}).map((key) => spoop.equipped[key]).find((row) => row && String(row.id) === id) || null;
    } else {
      item = (spoop.bank || []).find((row) => String(row.id) === id) || null;
    }
    if (!item) return null;
    return { spoop, where, item };
  }

  function openGearMenu(slot) {
    if (!slot || !slot.isConnected) return;
    if (gearMenu && gearMenuSlot === slot) {
      closeGearMenu();
      return;
    }
    const ctx = gearContext(slot);
    if (!ctx) return;
    closeGearMenu();
    const { spoop, where, item } = ctx;
    const blocked = where === 'bank' ? wearBlocked(spoop, item) : '';
    const wear = where === 'worn'
      ? '<button type="button" role="menuitem" data-act="unequip">Unequip</button>'
      : (blocked
        ? '<button type="button" role="menuitem" data-act="equip" disabled>' + escapeHtml(blocked) + '</button>'
        : '<button type="button" role="menuitem" data-act="equip">Equip</button>');
    const menu = document.createElement('div');
    menu.className = 'spoop-menu gear-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = wear +
      '<button type="button" role="menuitem" data-act="sell">Sell</button>' +
      '<button type="button" role="menuitem" data-act="auction">Sell on Auction House</button>';
    document.body.appendChild(menu);
    const slotRect = slot.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    let left = slotRect.left;
    let top = slotRect.bottom + 4;
    if (left + menuRect.width > window.innerWidth - 8) left = window.innerWidth - menuRect.width - 8;
    if (top + menuRect.height > window.innerHeight - 8) top = Math.max(8, slotRect.top - menuRect.height - 4);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = top + 'px';
    const tip = slot.querySelector('.spoop-tips');
    if (tip) tip.style.display = 'none';
    menu.addEventListener('contextmenu', (ev) => ev.preventDefault());
    menu.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-act]');
      if (!btn || btn.disabled) return;
      ev.stopPropagation();
      const act = btn.getAttribute('data-act');
      const name = spoopKey(spoop);
      closeGearMenu();
      if (act === 'equip') wearPiece(name, 'equip', item.id);
      else if (act === 'unequip') wearPiece(name, 'unequip', item.id);
      else if (act === 'sell') sellBankPiece(name, item.id, item.name, item.value);
      else if (act === 'auction') openAuctionAsk(name, item);
    });
    gearMenu = menu;
    gearMenuSlot = slot;
    document.addEventListener('mousedown', onGearMenuAway, true);
    document.addEventListener('keydown', onGearMenuKey);
  }

  async function sellBankPiece(name, itemId, itemName, price) {
    if (selling || itemId == null) return;
    const yes = await confirmSale(itemName, price);
    if (!yes) return;
    selling = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sell', name, item: itemId }),
      });
      render(data);
    } catch (err) {
      window.alert(err.message);
    } finally {
      selling = false;
    }
  }

  function statIcon(kind) {
    if (kind === 'magic' || kind === 'range' || kind === 'strength' || kind === 'prayer') {
      const src = {
        magic: SKILL_ICON.magic,
        range: SKILL_ICON.ranged,
        strength: SKILL_ICON.strength,
        prayer: SKILL_ICON.prayer,
      }[kind];
      return '<img src="' + src + '" alt="" width="14" height="14" class="shrink-0">';
    }
    const paths = {
      stab: '<path d="M7 1.5v8M7 9.5l-2 3M7 9.5l2 3" />',
      slash: '<path d="M3 11.5L11 2.5M9.2 2.2l2.2.4-.4 2.2" />',
      crush: '<path d="M7 6.5v6M4.2 4.2a3.2 3.2 0 1 1 5.6 0" />',
    };
    return '<svg viewBox="0 0 14 14" width="14" height="14" class="shrink-0 text-slate-300" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">' + paths[kind] + '</svg>';
  }

  function statLine(kind, label, value, suffix, active) {
    const n = Number(value) || 0;
    const tone = n > 0 ? 'text-emerald-400' : n < 0 ? 'text-rose-400' : 'text-amber-200/70';
    const shown = (n > 0 ? '+' : '') + n + (suffix || '');
    return '<div class="flex items-center gap-1.5 py-0.5' + (active ? ' is-attack-style' : '') + '">' +
      statIcon(kind) +
      '<span class="flex-1 text-xs text-slate-300">' + label + '</span>' +
      '<span class="text-xs tabular-nums ' + tone + '">' + shown + '</span>' +
    '</div>';
  }

  function renderCombatStats(stats, attackStyle, attackSeconds) {
    const sheet = stats || {
      attack: { stab: 0, slash: 0, crush: 0, magic: 0, range: 0 },
      defence: { stab: 0, slash: 0, crush: 0, magic: 0, range: 0 },
      other: { melee: 0, ranged: 0, magic: 0, prayer: 0 },
    };
    const attack = sheet.attack;
    const defence = sheet.defence;
    const other = sheet.other;
    const column = (title, values, markAttack) =>
      '<div>' +
        '<p class="text-[11px] uppercase tracking-wide text-slate-500 mb-1">' + title + '</p>' +
        statLine('stab', 'Stab', values.stab, '', markAttack && attackStyle === 'stab') +
        statLine('slash', 'Slash', values.slash, '', markAttack && attackStyle === 'slash') +
        statLine('crush', 'Crush', values.crush, '', markAttack && attackStyle === 'crush') +
        statLine('magic', 'Magic', values.magic, '', markAttack && attackStyle === 'magic') +
        statLine('range', 'Range', values.range, '', markAttack && attackStyle === 'range') +
      '</div>';
    const speed = attackSeconds > 0
      ? '<p class="text-xs text-slate-300 tabular-nums">Attack speed <span class="text-sky-200">' +
        attackSpeedLabel(attackSeconds) + '</span> · Every ' + attackSeconds.toFixed(1) + 's</p>'
      : '';
    return '<div class="flex flex-wrap items-baseline justify-between gap-2 mb-3">' +
        '<h3 class="text-sm text-slate-300">Stats</h3>' + speed +
      '</div>' +
      '<div class="spoop-sheet">' +
        column('Attack bonus', attack, true) +
        column('Defence bonus', defence, false) +
        '<div class="spoop-sheet-other">' +
          '<p class="text-[11px] uppercase tracking-wide text-slate-500 mb-1">Other bonuses</p>' +
          '<div class="spoop-sheet-pair">' +
            '<div>' +
              statLine('strength', 'Melee strength', other.melee) +
              statLine('range', 'Ranged strength', other.ranged) +
            '</div>' +
            '<div>' +
              statLine('magic', 'Magic damage', other.magic, '%') +
              statLine('prayer', 'Prayer', other.prayer) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function priceLabel(n) {
    const v = Number(n) || 0;
    if (v >= 1000000) {
      const m = v / 1000000;
      return (m >= 10 || m % 1 === 0 ? String(Math.round(m)) : m.toFixed(1)) + 'm';
    }
    if (v >= 10000) return Math.round(v / 1000) + 'k';
    return v.toLocaleString();
  }

  // Gear ladder, same order as the crate tables. A card below the crate's tier goes dull,
  // and one above it lights up. Style and companion crates have no ladder tier, so the
  // middle of that reel is the line.
  const GEAR_TIERS = ['bronze', 'iron', 'steel', 'black', 'mithril', 'adamant', 'rune', 'dragon', 'barrows', 'raid'];

  function rollBaseline(roll) {
    const crate = ((lastState && lastState.crates) || []).find((row) => row.id === roll.crateId);
    const crateRank = crate ? GEAR_TIERS.indexOf(crate.tier) : -1;
    if (crateRank >= 0) return crateRank;
    const ranks = (roll.reel || [])
      .map((item) => item && GEAR_TIERS.indexOf(item.tier))
      .filter((rank) => rank >= 0)
      .sort((a, b) => a - b);
    return ranks.length ? ranks[Math.floor(ranks.length / 2)] : -1;
  }

  function gearTierClass(item, baseline) {
    if (!item || item.lamp || item.mega || item.chest || baseline < 0) return '';
    const rank = GEAR_TIERS.indexOf(item.tier);
    if (rank < 0) return '';
    const delta = rank - baseline;
    if (delta <= -2) return ' is-tier-low';
    if (delta === -1) return ' is-tier-down';
    if (delta === 1) return ' is-tier-up';
    if (delta >= 2) return ' is-tier-high';
    return '';
  }

  function playRoll(roll, opts) {
    const speed = Math.max(1, Number(opts && opts.speed) || 1);
    const autoNext = !!(opts && opts.autoNext);
    const pauseMs = Math.max(0, Number(opts && opts.pauseMs) || 0);
    const step = Math.max(0, Math.floor(Number(opts && opts.step) || 0));
    const total = Math.max(0, Math.floor(Number(opts && opts.total) || 0));
    const spinMs = 5100 / speed;
    const settleMs = 5600 / speed;
    return new Promise((resolve) => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const overlay = document.createElement('div');
      overlay.className = 'roll-overlay';
      const baseline = rollBaseline(roll);
      const cards = (roll.reel || []).map((item, i) => {
        const icon = item && item.slot === 'belt'
          ? beltIcon(item)
          : item && item.osrsId
            ? '<img src="/api/spoops?icon=1&id=' + item.osrsId + '" alt="" width="36" height="36">'
            : '';
        const quality = item && QUALITY_COLOR[item.quality] ? ' q-' + item.quality : '';
        const mega = item && item.mega ? ' is-mega' : '';
        const lampId = item && typeof item.lamp === 'string' ? item.lamp : '';
        const lamp = lampId ? ' is-lamp is-lamp-' + lampId : '';
        return '<div class="roll-card' + quality + mega + lamp + gearTierClass(item, baseline) + '" data-i="' + i + '">' + icon + '<span>' + escapeHtml(item ? item.name : '') + '</span></div>';
      }).join('');
      const heading = total > 1 ? 'Opening ' + step + ' of ' + total : 'Opening';
      overlay.innerHTML =
        '<div class="roll-modal" role="dialog" aria-modal="true" aria-label="' + escapeHtml(roll.crateName) + '">' +
          '<p class="text-xs uppercase tracking-wide text-amber-200/80">' + escapeHtml(roll.crateName) + '</p>' +
          '<h2 class="text-lg text-slate-100 mb-3">' + heading + '</h2>' +
          '<div class="roll-window"><div class="roll-marker"></div><div class="roll-strip">' + cards + '</div></div>' +
          '<p class="roll-result hidden"></p>' +
          '<button type="button" class="roll-take hidden mt-3 px-3 py-1.5 rounded bg-amber-400 text-slate-900 font-semibold">Take it</button>' +
        '</div>';
      document.body.appendChild(overlay);
      const strip = overlay.querySelector('.roll-strip');
      const result = overlay.querySelector('.roll-result');
      const take = overlay.querySelector('.roll-take');
      const win = overlay.querySelector('.roll-card[data-i="' + roll.winIndex + '"]');
      let settled = false;
      const close = () => {
        overlay.remove();
        resolve();
      };
      const finish = () => {
        if (settled) return;
        settled = true;
        if (win) win.classList.add('is-win');
        result.textContent = roll.detail || (roll.winner && roll.winner.name) || 'Got an item';
        result.classList.remove('hidden');
        if (autoNext) {
          window.setTimeout(close, pauseMs || 1000);
          return;
        }
        take.classList.remove('hidden');
      };
      take.addEventListener('click', close);
      const view = overlay.querySelector('.roll-window');
      const viewW = view.clientWidth || 480;
      const cardW = (win && win.offsetWidth ? win.offsetWidth : 104) + 8;
      const jitter = reduce ? 0 : (Math.random() * 28 - 14);
      const maxShift = Math.max(0, strip.scrollWidth - viewW);
      const rawTarget = (win ? win.offsetLeft : roll.winIndex * cardW) - viewW / 2 + (win ? win.offsetWidth : 104) / 2 + jitter;
      const target = Math.max(0, Math.min(maxShift, rawTarget));
      const travel = Math.min(maxShift, target + cardW * 11);
      if (reduce) {
        strip.style.transform = 'translateX(' + (-target) + 'px)';
        finish();
        return;
      }
      strip.style.transform = 'translateX(' + (-travel) + 'px)';
      void strip.offsetWidth;
      requestAnimationFrame(() => {
        strip.style.transition = 'transform ' + (spinMs / 1000) + 's cubic-bezier(0.05, 0.65, 0.05, 1)';
        strip.style.transform = 'translateX(' + (-target) + 'px)';
      });
      strip.addEventListener('transitionend', (ev) => {
        if (ev.target === strip && ev.propertyName === 'transform') finish();
      });
      window.setTimeout(finish, settleMs);
    });
  }

  async function playRolls(rolls) {
    const list = Array.isArray(rolls) ? rolls.filter(Boolean) : [];
    if (!list.length) return;
    if (list.length === 1) {
      await playRoll(list[0]);
      return;
    }
    for (let i = 0; i < list.length; i++) {
      const last = i === list.length - 1;
      await playRoll(list[i], {
        speed: 2,
        autoNext: !last,
        pauseMs: 1000,
        step: i + 1,
        total: list.length,
      });
    }
  }

  let buyingCrate = false;
  let askingCrate = false;
  const LAMP_CHEST_BUY_MAX = 20;

  function askLampChestBuy(crate, price, purse) {
    const unit = Math.max(1, Math.floor(Number(price) || 0));
    const gold = Math.max(0, Math.floor(Number(purse) || 0));
    const cap = Math.max(1, Math.min(
      Math.floor(Number(crate && crate.lampBuyMax) || LAMP_CHEST_BUY_MAX),
      Math.floor(gold / unit) || 0
    ));
    const afford = gold >= unit;
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'roll-overlay';
      overlay.innerHTML =
        '<div class="roll-modal sell-ask" role="dialog" aria-modal="true" aria-labelledby="ask-title">' +
          '<h2 id="ask-title" class="text-lg text-slate-100" data-title></h2>' +
          '<p class="mt-2 text-sm text-slate-300" data-detail></p>' +
          (afford
            ? '<div class="mt-3 flex items-center gap-2 text-sm">' +
                '<span class="text-slate-400 mr-auto">How many</span>' +
                '<button type="button" data-less class="px-2 py-1 rounded-lg bg-slate-700 text-slate-100 disabled:opacity-40">−</button>' +
                '<span data-n class="tabular-nums w-8 text-center text-slate-100">1</span>' +
                '<button type="button" data-more class="px-2 py-1 rounded-lg bg-slate-700 text-slate-100 disabled:opacity-40">+</button>' +
                (cap > 1 ? '<button type="button" data-all class="px-2 py-1 rounded-lg bg-slate-700 text-amber-200">All ' + cap + '</button>' : '') +
              '</div>'
            : '') +
          '<div class="mt-4 flex justify-end gap-2">' +
            '<button type="button" data-cancel class="px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-slate-500 text-sm">' + (afford ? 'Cancel' : 'Close') + '</button>' +
            (afford ? '<button type="button" data-yes class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-sm font-medium text-slate-950">Open</button>' : '') +
          '</div>' +
        '</div>';
      let howMany = 1;
      let done = false;
      const title = overlay.querySelector('[data-title]');
      const detail = overlay.querySelector('[data-detail]');
      const countEl = overlay.querySelector('[data-n]');
      const yesBtn = overlay.querySelector('[data-yes]');
      const lessBtn = overlay.querySelector('[data-less]');
      const moreBtn = overlay.querySelector('[data-more]');
      const paint = () => {
        const total = unit * howMany;
        if (countEl) countEl.textContent = String(howMany);
        title.textContent = howMany > 1 ? 'Open ' + howMany + ' ' + crate.name + 's?' : 'Open ' + crate.name + '?';
        detail.innerHTML = afford
          ? 'This spends <span class="text-amber-200 tabular-nums">' + total.toLocaleString() + ' gold</span>.'
          : 'This costs <span class="text-amber-200 tabular-nums">' + unit.toLocaleString() + ' gold</span>. You have ' + gold.toLocaleString() + '.';
        if (yesBtn) yesBtn.textContent = howMany > 1 ? 'Open ' + howMany : 'Open';
        if (lessBtn) lessBtn.disabled = howMany <= 1;
        if (moreBtn) moreBtn.disabled = howMany >= cap;
      };
      const finish = (accepted) => {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', onKey);
        overlay.remove();
        resolve(accepted ? howMany : 0);
      };
      const onKey = (ev) => {
        if (ev.key === 'Escape') finish(false);
        if (ev.key === 'Enter' && afford) {
          ev.preventDefault();
          finish(true);
        }
      };
      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay || ev.target.closest('[data-cancel]')) return finish(false);
        if (ev.target.closest('[data-less]')) {
          howMany = Math.max(1, howMany - 1);
          paint();
          return;
        }
        if (ev.target.closest('[data-more]')) {
          howMany = Math.min(cap, howMany + 1);
          paint();
          return;
        }
        if (ev.target.closest('[data-all]')) {
          howMany = cap;
          paint();
          return;
        }
        if (afford && ev.target.closest('[data-yes]')) finish(true);
      });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(overlay);
      paint();
      const focus = overlay.querySelector(afford ? '[data-yes]' : '[data-cancel]');
      if (focus) focus.focus();
    });
  }

  async function buyCrate(name, crateId, purse, crateDiscount) {
    const crate = (lastState && lastState.crates || []).find((c) => c.id === crateId);
    if (!crate || askingCrate || buyingCrate) return;
    const crateOff = Math.min(50, Number(crateDiscount) || 0);
    const price = crateOff ? Math.max(1, Math.round(crate.cost * (1 - crateOff / 100))) : crate.cost;
    const afford = purse >= price;
    const cost = Number(price || 0).toLocaleString();
    const isReset = !!crate.resets;
    askingCrate = true;
    let yes = false;
    let count = 1;
    try {
      if (crate.lamps) {
        count = await askLampChestBuy(crate, price, purse);
        yes = count > 0;
      } else {
        yes = await askConfirm({
          title: (isReset ? 'Buy ' : 'Open ') + crate.name + '?',
          detail: afford
            ? (isReset
              ? 'This spends <span class="text-amber-200 tabular-nums">' + cost + ' gold</span> for <strong>one skill tree reset</strong>. Use it from the skill tree panel.'
              : 'This spends <span class="text-amber-200 tabular-nums">' + cost + ' gold</span>.')
            : 'This costs <span class="text-amber-200 tabular-nums">' + cost + ' gold</span>. You have ' + Number(purse || 0).toLocaleString() + '.',
          yes: afford ? (isReset ? 'Buy' : 'Open') : null,
        });
      }
    } finally {
      askingCrate = false;
    }
    if (!yes || !afford) return;
    buyingCrate = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'spend', name, crate: crateId, count }),
      });
      await playRolls(data.rolls || (data.roll ? [data.roll] : []));
      const fresh = await api('/api/spoops');
      render(fresh);
    } catch (err) {
      window.alert(err.message);
    } finally {
      buyingCrate = false;
    }
  }

  function goldText(n) {
    return Number(n || 0).toLocaleString() + ' gold';
  }

  function openAuctionAsk(name, item) {
    if (selling || !item || !window.AuctionMath) {
      if (!window.AuctionMath) window.alert('The Auction House could not load.');
      return;
    }
    const base = Math.max(1, Math.round(Number(item.value) || 0));
    const min = window.AuctionMath.minPrice(base);
    const overlay = document.createElement('div');
    overlay.className = 'roll-overlay';
    overlay.innerHTML =
      '<form class="auction-ask" role="dialog" aria-modal="true" aria-labelledby="auction-ask-title">' +
        '<h2 id="auction-ask-title">Sell ' + escapeHtml(item.name) + '</h2>' +
        '<p>The buyer pays this price. The house keeps 5%. The lowest price still pays you the full ' + goldText(base) + ' it is worth.</p>' +
        '<label>Price<input name="price" inputmode="numeric" autocomplete="off" value="' + min.toLocaleString() + '" aria-describedby="auction-ask-note"></label>' +
        '<dl>' +
          '<div><dt>Value</dt><dd>' + goldText(base) + '</dd></div>' +
          '<div><dt>Lowest</dt><dd>' + goldText(min) + '</dd></div>' +
          '<div><dt>You receive</dt><dd data-payout>' + goldText(min - window.AuctionMath.cut(min)) + '</dd></div>' +
          '<div><dt>House keeps</dt><dd data-cut>' + goldText(window.AuctionMath.cut(min)) + '</dd></div>' +
        '</dl>' +
        '<p id="auction-ask-note">Up to 999,000,000 gold.</p>' +
        '<p class="auction-ask-error" data-error hidden></p>' +
        '<div class="auction-ask-actions">' +
          '<button type="button" data-cancel>Cancel</button>' +
          '<button type="submit">List it</button>' +
        '</div>' +
      '</form>';
    const form = overlay.querySelector('form');
    const input = form.querySelector('input');
    const error = form.querySelector('[data-error]');
    const submit = form.querySelector('[type="submit"]');
    const payout = form.querySelector('[data-payout]');
    const house = form.querySelector('[data-cut]');
    let quoted = window.AuctionMath.quote(min, base);
    const paintQuote = () => {
      quoted = window.AuctionMath.quote(input.value, base);
      if (quoted.ok) {
        error.hidden = true;
        error.textContent = '';
        payout.textContent = goldText(quoted.payout);
        house.textContent = goldText(quoted.cut);
        submit.disabled = false;
      } else {
        error.hidden = false;
        error.textContent = quoted.error;
        payout.textContent = '—';
        house.textContent = '—';
        submit.disabled = true;
      }
    };
    input.addEventListener('input', paintQuote);
    const close = () => {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    };
    const onKey = (ev) => {
      if (ev.key === 'Escape') close();
    };
    form.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-cancel]')) close();
    });
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) close();
    });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      paintQuote();
      if (!quoted.ok || selling) return;
      selling = true;
      submit.disabled = true;
      try {
        const data = await api('/api/spoops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'auction-list', name, item: item.id, price: quoted.price }),
        });
        close();
        render(data);
      } catch (err) {
        error.hidden = false;
        error.textContent = err.message;
        submit.disabled = false;
      } finally {
        selling = false;
      }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    input.focus();
    input.select();
  }

  const AUCTION_SLOTS = [
    ['weapon', 'Weapon'],
    ['shield', 'Shield'],
    ['head', 'Helm'],
    ['body', 'Chest'],
    ['legs', 'Legs'],
    ['boots', 'Boots'],
    ['gloves', 'Gloves'],
    ['cape', 'Cape'],
    ['neck', 'Amulet'],
    ['ring', 'Ring'],
    ['ammo', 'Ammo'],
    ['belt', 'Belt'],
    ['companion', 'Companion'],
  ];

  function auctionSlotKey(item) {
    const slot = item && item.slot;
    if (slot === 'ring2') return 'ring';
    return slot || '';
  }

  function auctionSlotName(slot) {
    const row = AUCTION_SLOTS.find((pair) => pair[0] === slot);
    return row ? row[1] : 'Lot';
  }

  function auctionRows(state) {
    const q = auctionQuery.trim().toLowerCase();
    let rows = ((state && state.auction) || []).slice();
    const total = rows.length;
    if (q) {
      rows = rows.filter((row) => {
        const name = row.item && row.item.name || '';
        return (name + ' ' + (row.seller || '')).toLowerCase().includes(q);
      });
    }
    const counts = {};
    for (const row of rows) {
      const key = auctionSlotKey(row.item);
      counts[key] = (counts[key] || 0) + 1;
    }
    const matched = rows.length;
    if (auctionSlot) rows = rows.filter((row) => auctionSlotKey(row.item) === auctionSlot);
    if (auctionSort === 'low') rows.sort((a, b) => a.price - b.price || String(a.item && a.item.name).localeCompare(String(b.item && b.item.name)));
    else if (auctionSort === 'high') rows.sort((a, b) => b.price - a.price || String(a.item && a.item.name).localeCompare(String(b.item && b.item.name)));
    else if (auctionSort === 'seller') rows.sort((a, b) => String(a.seller).localeCompare(String(b.seller)) || String(a.item && a.item.name).localeCompare(String(b.item && b.item.name)));
    return { rows, total, matched, counts };
  }

  function auctionMarkup(price, value) {
    const base = Number(value) || 0;
    const ask = Number(price) || 0;
    if (base <= 0) return 0;
    return ((ask - base) / base) * 100;
  }

  function auctionMarkupLabel(pct) {
    const n = Number(pct) || 0;
    const rounded = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
    const shown = (rounded > 0 ? '+' : '') + rounded + '%';
    return shown;
  }

  function auctionMarkupClass(pct) {
    if (pct >= 200) return 'is-hot';
    if (pct >= 50) return 'is-warm';
    return 'is-fair';
  }

  function spoopListings(state, spoop) {
    const key = spoopKey(spoop);
    return ((state && state.auction) || []).filter((row) => row.sellerKey === key || row.seller === spoop.name);
  }

  function spoopOnBlockHtml(spoop, state) {
    const rows = spoopListings(state, spoop);
    const body = rows.length
      ? rows.map((row) => {
        const item = row.item || {};
        const pct = auctionMarkup(row.price, item.value);
        const color = QUALITY_COLOR[item.quality];
        const border = color ? ' style="border-color:' + color + '"' : '';
        return '<article class="spoop-on-block-row">' +
          '<div class="auction-icon"' + border + '>' + itemIcon(item) + auctionTipHtml(item) + '</div>' +
          '<div class="min-w-0">' +
            '<p class="auction-lot">' + escapeHtml(auctionSlotName(auctionSlotKey(item))) + '</p>' +
            '<p class="spoop-on-block-name">' + escapeHtml(item.name || 'Item') + '</p>' +
            '<p class="spoop-on-block-meta">Value ' + goldText(item.value) + ' · asking ' + goldText(row.price) + '</p>' +
          '</div>' +
          '<p class="auction-markup ' + auctionMarkupClass(pct) + '" title="Over its ' + goldText(item.value) + ' value">' + auctionMarkupLabel(pct) + '</p>' +
          '<button type="button" data-auction-back="' + escapeHtml(row.id) + '">Take back</button>' +
        '</article>';
      }).join('')
      : '<p class="spoop-on-block-empty">Nothing of theirs is on the block.</p>';
    return '<section class="spoop-on-block mt-4 rounded-xl border border-slate-700 bg-slate-800/60 p-4">' +
      '<div class="flex flex-wrap items-baseline justify-between gap-3 mb-3">' +
        '<h3 class="text-sm text-slate-300">On the Auction House</h3>' +
        '<a class="spoop-on-block-link" href="/auction.html">' + rows.length + (rows.length === 1 ? ' lot' : ' lots') + '</a>' +
      '</div>' +
      '<div class="spoop-on-block-list">' + body + '</div>' +
    '</section>';
  }

  function bindOnBlock(root) {
    root.querySelectorAll('[data-auction-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = findListing(btn.getAttribute('data-auction-back'));
        if (row) takeAuctionBack(row);
      });
    });
    bindAuctionTips(root);
  }

  function auctionSlotHtml(view) {
    const chips = [['', 'All', view.matched]].concat(AUCTION_SLOTS.map((pair) => [pair[0], pair[1], view.counts[pair[0]] || 0]));
    return chips.map((chip) => {
      const on = auctionSlot === chip[0];
      return '<button type="button" data-slot="' + escapeHtml(chip[0]) + '" aria-pressed="' + on + '"' + (on ? ' class="is-on"' : '') + '>' +
        escapeHtml(chip[1]) + '<span>' + chip[2] + '</span></button>';
    }).join('');
  }

  function auctionRowHtml(row) {
    const item = row.item || {};
    const color = QUALITY_COLOR[item.quality];
    const border = color ? ' style="border-color:' + color + '"' : '';
    const sellerHref = '/spoop.html?name=' + encodeURIComponent(row.sellerKey || row.seller || '');
    const pct = auctionMarkup(row.price, item.value);
    return '<article class="auction-card">' +
      '<div class="auction-card-top">' +
        '<p class="auction-lot">' + escapeHtml(auctionSlotName(auctionSlotKey(item))) + '</p>' +
        '<p class="auction-markup ' + auctionMarkupClass(pct) + '" title="Over its ' + goldText(item.value) + ' value">' + auctionMarkupLabel(pct) + '</p>' +
      '</div>' +
      '<div class="auction-card-item">' +
        '<div class="auction-icon"' + border + '>' + itemIcon(item) + auctionTipHtml(item) + '</div>' +
        '<div class="min-w-0">' +
          '<p class="auction-name">' + escapeHtml(item.name || 'Item') + '</p>' +
          '<p class="auction-seller"><a href="' + sellerHref + '">' + escapeHtml(row.seller || 'Unknown') + '</a> is selling</p>' +
        '</div>' +
      '</div>' +
      '<dl class="auction-figures">' +
        '<div><dt>Value</dt><dd>' + Number(item.value || 0).toLocaleString() + '</dd></div>' +
        '<div class="is-ask"><dt>Asking</dt><dd>' + Number(row.price || 0).toLocaleString() + '</dd></div>' +
        '<div><dt>Seller gets</dt><dd>' + Number(row.payout || 0).toLocaleString() + '</dd></div>' +
        '<div><dt>House keeps</dt><dd>' + Number(row.cut || 0).toLocaleString() + '</dd></div>' +
      '</dl>' +
      '<div class="auction-actions">' +
        '<button type="button" data-buy="' + escapeHtml(row.id) + '">Buy</button>' +
      '</div>' +
    '</article>';
  }

  function findListing(id) {
    return ((lastState && lastState.auction) || []).find((row) => String(row.id) === String(id)) || null;
  }

  function paintAuctionList() {
    const list = document.querySelector('.auction-list');
    const count = document.querySelector('[data-auction-count]');
    if (!list || !lastState) return;
    const view = auctionRows(lastState);
    if (count) {
      const noun = view.rows.length === 1 ? ' lot' : ' lots';
      count.textContent = view.rows.length === view.total
        ? view.total + noun
        : view.rows.length + ' of ' + view.total;
    }
    const chips = document.querySelector('.auction-slots');
    if (chips) {
      chips.innerHTML = auctionSlotHtml(view);
      chips.querySelectorAll('[data-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          auctionSlot = btn.getAttribute('data-slot') || '';
          paintAuctionList();
        });
      });
    }
    list.innerHTML = view.rows.length
      ? view.rows.map(auctionRowHtml).join('')
      : '<p class="auction-empty">' + (view.total ? 'Nothing on the block for that.' : 'The block is empty. Right-click a worn or banked item and choose Sell on Auction House.') + '</p>';
    bindAuctionRows(list);
  }

  function auctionTipHtml(item) {
    return item && item.name ? slotTips(item) : '';
  }

  function placeAuctionTip(card) {
    const anchor = card.querySelector('.auction-icon') || card;
    const tips = card.querySelector('.spoop-tips');
    const tip = card.querySelector('.spoop-tip');
    if (!anchor || !tips || !tip) return;
    tips.style.display = 'block';
    tips.style.position = 'fixed';
    tips.style.left = '0';
    tips.style.top = '0';
    tips.style.width = '0';
    tips.style.height = '0';
    tips.style.overflow = 'visible';
    tips.style.margin = '0';
    tips.style.zIndex = '81';
    tips.style.pointerEvents = 'none';
    card.style.zIndex = '80';
    const margin = 8;
    const width = Math.min(tip.classList.contains('has-set') ? 240 : 176, window.innerWidth - margin * 2);
    pinEquipTip(anchor, tip, width);
    const box = tip.getBoundingClientRect();
    const slot = card.getBoundingClientRect();
    const spaceRight = window.innerWidth - margin - slot.right - 10;
    const spaceLeft = slot.left - margin - 10;
    const preferLeft = slot.left + slot.width / 2 < window.innerWidth / 2;
    let left;
    let top = Math.max(margin, Math.min(slot.top, window.innerHeight - box.height - margin));
    const placeLeft = spaceLeft >= box.width;
    const placeRight = spaceRight >= box.width;
    if (preferLeft && placeLeft) left = slot.left - 10 - box.width;
    else if (!preferLeft && placeRight) left = slot.right + 10;
    else if (placeRight) left = slot.right + 10;
    else if (placeLeft) left = slot.left - 10 - box.width;
    else {
      left = Math.max(margin, Math.min(anchor.getBoundingClientRect().left, window.innerWidth - box.width - margin));
      top = slot.bottom + 8;
      if (top + box.height > window.innerHeight - margin) top = Math.max(margin, slot.top - 8 - box.height);
    }
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function releaseAuctionTip(card) {
    const anchor = card.querySelector('.auction-icon') || card;
    const tips = card.querySelector('.spoop-tips');
    if (anchor) releaseEquipTip(anchor);
    card.style.zIndex = '';
    if (!tips) return;
    tips.style.display = '';
    tips.style.position = '';
    tips.style.left = '';
    tips.style.top = '';
    tips.style.width = '';
    tips.style.height = '';
    tips.style.overflow = '';
    tips.style.margin = '';
    tips.style.zIndex = '';
    tips.style.pointerEvents = '';
  }

  function bindAuctionTips(root) {
    root.querySelectorAll('.auction-card, .spoop-on-block-row').forEach((card) => {
      if (!card.querySelector('.spoop-tip')) return;
      card.addEventListener('pointerover', (ev) => {
        if (ev.relatedTarget && card.contains(ev.relatedTarget)) return;
        placeAuctionTip(card);
      });
      card.addEventListener('pointerout', (ev) => {
        if (ev.relatedTarget && card.contains(ev.relatedTarget)) return;
        releaseAuctionTip(card);
      });
      card.addEventListener('focusin', () => placeAuctionTip(card));
      card.addEventListener('focusout', (ev) => {
        if (ev.relatedTarget && card.contains(ev.relatedTarget)) return;
        releaseAuctionTip(card);
      });
    });
  }

  function bindAuctionRows(list) {
    list.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = findListing(btn.getAttribute('data-buy'));
        if (row) openAuctionBuy(row);
      });
    });
    bindAuctionTips(list);
  }

  function buyerChoices(listing) {
    const slots = (lastState && lastState.bankSlots) || 48;
    return ((lastState && lastState.spoops) || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name))).map((spoop) => {
      const mine = spoopKey(spoop) === listing.sellerKey || spoop.name === listing.seller;
      const gold = Number(spoop.gold) || 0;
      const full = (spoop.bank || []).length >= slots;
      const poor = gold < Number(listing.price);
      const why = mine ? 'selling it' : full ? 'bank full' : poor ? 'not enough gold' : '';
      return {
        key: spoopKey(spoop),
        label: spoop.name + ' · ' + gold.toLocaleString() + ' gold' + (why ? ' · ' + why : ''),
        disabled: !!why,
      };
    });
  }

  function openAuctionBuy(listing) {
    if (auctionBusy) return;
    const choices = buyerChoices(listing);
    const options = choices.map((choice) =>
      '<option value="' + escapeHtml(choice.key) + '"' + (choice.disabled ? ' disabled' : '') + '>' + escapeHtml(choice.label) + '</option>'
    ).join('');
    const canBuy = choices.some((choice) => !choice.disabled);
    const overlay = document.createElement('div');
    overlay.className = 'roll-overlay';
    overlay.innerHTML =
      '<form class="auction-ask" role="dialog" aria-modal="true" aria-labelledby="auction-buy-title">' +
        '<h2 id="auction-buy-title">Buy ' + escapeHtml(listing.item && listing.item.name) + '</h2>' +
        '<p>' + escapeHtml(listing.seller || 'Someone') + ' is asking ' + goldText(listing.price) + ', ' + auctionMarkupLabel(auctionMarkup(listing.price, listing.item && listing.item.value)) + ' over its ' + goldText(listing.item && listing.item.value) + ' value. They receive ' + Number(listing.payout || 0).toLocaleString() + ', and the house keeps ' + Number(listing.cut || 0).toLocaleString() + '.</p>' +
        '<label>Who pays<select name="buyer">' + options + '</select></label>' +
        '<p class="auction-ask-error" data-error' + (canBuy ? ' hidden' : '') + '>' + (canBuy ? '' : 'No spoop can pay for this right now.') + '</p>' +
        '<div class="auction-ask-actions">' +
          '<button type="button" data-cancel>Cancel</button>' +
          '<button type="submit"' + (canBuy ? '' : ' disabled') + '>Buy</button>' +
        '</div>' +
      '</form>';
    const form = overlay.querySelector('form');
    const select = form.querySelector('select');
    const first = choices.find((choice) => !choice.disabled);
    if (first && select) select.value = first.key;
    const close = () => {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
    };
    const onKey = (ev) => {
      if (ev.key === 'Escape') close();
    };
    form.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-cancel]')) close();
    });
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) close();
    });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (auctionBusy || !select || !select.value) return;
      const submit = form.querySelector('[type="submit"]');
      const error = form.querySelector('[data-error]');
      auctionBusy = true;
      if (submit) submit.disabled = true;
      try {
        const data = await api('/api/spoops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'auction-buy', name: select.value, listing: listing.id }),
        });
        close();
        render(data);
      } catch (err) {
        if (error) {
          error.hidden = false;
          error.textContent = err.message;
        }
        if (submit) submit.disabled = false;
      } finally {
        auctionBusy = false;
      }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    if (select) select.focus();
  }

  async function takeAuctionBack(listing) {
    if (auctionBusy) return;
    const yes = await askConfirm({
      title: 'Take back ' + (listing.item && listing.item.name || 'this item') + '?',
      detail: escapeHtml(listing.item && listing.item.name || 'It') + ' goes back to ' + escapeHtml(listing.seller || 'the seller') + "'s bank.",
      yes: 'Take back',
    });
    if (!yes) return;
    auctionBusy = true;
    try {
      const data = await api('/api/spoops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auction-cancel', name: listing.sellerKey || listing.seller, listing: listing.id }),
      });
      render(data);
    } catch (err) {
      window.alert(err.message);
    } finally {
      auctionBusy = false;
    }
  }

  function renderAuction(state) {
    const root = document.getElementById('spoop-root');
    if (!root) return;
    root.innerHTML =
      '<div class="auction-board">' +
        '<div class="auction-tools">' +
          '<input type="search" value="' + escapeHtml(auctionQuery) + '" placeholder="Search items or sellers" aria-label="Search the Auction House">' +
          '<label class="auction-count">Sort ' +
            '<select aria-label="Sort listings">' +
              '<option value="new"' + (auctionSort === 'new' ? ' selected' : '') + '>Newest</option>' +
              '<option value="low"' + (auctionSort === 'low' ? ' selected' : '') + '>Price, low</option>' +
              '<option value="high"' + (auctionSort === 'high' ? ' selected' : '') + '>Price, high</option>' +
              '<option value="seller"' + (auctionSort === 'seller' ? ' selected' : '') + '>Seller</option>' +
            '</select>' +
          '</label>' +
          '<p class="auction-count" data-auction-count></p>' +
        '</div>' +
        '<div class="auction-slots" role="toolbar" aria-label="Filter by item type"></div>' +
        '<div class="auction-list"></div>' +
      '</div>';
    const search = root.querySelector('input');
    const sort = root.querySelector('select');
    if (search) {
      search.addEventListener('input', () => {
        auctionQuery = search.value;
        paintAuctionList();
      });
    }
    if (sort) {
      sort.addEventListener('change', () => {
        auctionSort = sort.value || 'new';
        paintAuctionList();
      });
    }
    paintAuctionList();
    if (!auctionTimer) {
      auctionTimer = window.setInterval(() => {
        if (document.hidden || document.querySelector('.roll-overlay') || auctionBusy) return;
        if (document.body.getAttribute('data-page') !== 'auction') return;
        api('/api/spoops?auction=1').then((data) => {
          if (document.querySelector('.roll-overlay') || auctionBusy) return;
          if (!lastState) lastState = data;
          else {
            lastState.auction = data.auction || [];
            lastState.clock = data.clock;
            lastState.clockLabel = data.clockLabel;
            lastState.useSim = data.useSim;
            lastState.held = data.held;
          }
          const clock = document.getElementById('spoop-clock');
          if (clock && data.clockLabel) {
            clock.textContent = data.held
              ? 'Held at ' + data.clockLabel + '. Training is paused.'
              : (data.useSim ? 'Simulated · ' : '') + data.clockLabel;
          }
          paintAuctionList();
        }).catch(() => {});
      }, 20000);
    }
  }

  function paint(state) {
    document.querySelectorAll('canvas.spoop-sprite').forEach((canvas) => {
      const name = canvas.getAttribute('data-spoop');
      const spoop = name ? findSpoop(state.spoops, name) : (state.spoops || [])[0];
      if (spoop) drawSpoop(canvas, spoop);
    });
  }

  function render(state) {
    lastState = state;
    const page = document.body.getAttribute('data-page');
    const keepDuels = duelModalOpen;
    if (page === 'detail') renderDetail(state);
    else if (page === 'auction') renderAuction(state);
    else renderList(state);
    showSeasonEnd(state);
    if (window.SpoopTree && window.SpoopTree.isOpen()) window.SpoopTree.refresh(state);
    if (keepDuels) openDuelModal(state);
    mountDebug(state);
    const clock = document.getElementById('spoop-clock');
    if (clock) {
      clock.textContent = state.held
        ? 'Held at ' + state.clockLabel + '. Training is paused.'
        : (state.useSim ? 'Simulated · ' : '') + state.clockLabel;
    }
    startNextTimers();
  }

  let bootSeq = 0;

  function worldUrl() {
    if (document.body.getAttribute('data-page') !== 'detail') return '/api/spoops';
    const name = new URLSearchParams(window.location.search).get('name') || 'SpoopSpooply';
    return '/api/spoops?name=' + encodeURIComponent(name);
  }

  async function boot() {
    const root = document.getElementById('spoop-root');
    if (!root) return;
    const seq = ++bootSeq;
    const keep = lastState && root.querySelector('.gielinor, h1');
    if (!keep) root.innerHTML = '<p class="text-slate-500">Loading spoop…</p>';
    try {
      const data = await api(worldUrl());
      if (seq !== bootSeq) return;
      render(data);
    } catch (err) {
      if (seq !== bootSeq || err.name === 'AbortError') return;
      if (err.payload && window.SpoopFrozen && window.SpoopFrozen.is(err.payload)) {
        root.innerHTML = '';
        window.SpoopFrozen.show(err.payload);
        const clock = document.getElementById('spoop-clock');
        if (clock) clock.textContent = 'Training is paused.';
        return;
      }
      const offline = /failed to fetch|networkerror|load failed|can't connect|cannot connect/i.test(err.message || '');
      root.innerHTML = '<p class="text-rose-300">Could not load spoops. ' + escapeHtml(offline ? 'Can’t connect. The page will try again.' : err.message) + '</p>' +
        '<button type="button" id="spoop-retry" class="mt-3 px-3 py-1 rounded bg-slate-700 text-slate-100 text-sm">Try again</button>';
      const retry = document.getElementById('spoop-retry');
      if (retry) retry.addEventListener('click', () => boot());
      if (offline && seq === 1) window.setTimeout(() => { if (seq === bootSeq) boot(); }, 1200);
    }
  }

  window.SpoopArt = { drawSpoop };

  window.addEventListener('pagehide', () => {
    bootSeq += 1;
    if (nextTimer) {
      window.clearInterval(nextTimer);
      nextTimer = null;
    }
  });
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) boot();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
