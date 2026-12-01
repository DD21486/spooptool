// Hunger games: every spoop starts on a pedestal around the crates at the centre with nothing on,
// then loots, hides, hunts and runs from each other until one is left or ten minutes are up.
// The whole game is one seeded pass, so a seed always replays the same game. The 3D page plays it back.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SpoopHunger = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const R = 160;
  const MEADOW = 40;
  const PEDESTAL_R = 22;
  const COUNTDOWN = 10;
  const MAX_T = 600;
  const STEP = 0.1;
  const THINK = 0.5;
  const TRACK_EVERY = 0.25;
  const LOOT_TIME = 1;
  const BODY_TIME = 1.5;
  const FEAST_AT = 300;
  // Supply drops: each wave leaves the sky at `at`, parachutes down, and lands DROP_FALL seconds later.
  const DROP_FALL = 14;
  const DROP_WARN = 15;
  const DROPS = [
    { tier: 'dragon', count: 3, at: COUNTDOWN + 120 },
    { tier: 'barrows', count: 2, at: COUNTDOWN + 240 },
    { tier: 'raid', count: 1, at: COUNTDOWN + 360 },
  ];
  const DROP_NAME = { dragon: 'fine dragon crate', barrows: 'barrows crate', raid: 'raid crate' };
  // How much a spoop wants each kind, against the walk and the crowd round it.
  const DROP_PULL = { dragon: 50, barrows: 70, raid: 100 };

  const BIOMES = ['forest', 'swamp', 'ruins', 'desert'];
  const SECTOR = { forest: 115, swamp: 80, ruins: 85, desert: 80 };
  const SIGHT = { meadow: 70, desert: 70, ruins: 48, swamp: 42, forest: 30 };
  const CONCEAL = { meadow: 1, desert: 1, ruins: 0.85, swamp: 0.8, forest: 0.6 };
  const SPEED = { meadow: 1, desert: 0.85, ruins: 0.92, swamp: 0.74, forest: 0.88 };
  const TRAPS = {
    forest: { kind: 'snare', count: 9, stuck: 4, dmg: [1, 4], noun: 'a snare' },
    swamp: { kind: 'bog', count: 7, stuck: 3, dmg: [3, 5], noun: 'a sucking bog' },
    ruins: { kind: 'spikes', count: 7, stuck: 0.8, dmg: [7, 10], noun: 'a spike trap' },
    desert: { kind: 'sinkhole', count: 6, stuck: 3.5, dmg: [4, 6], noun: 'a sinkhole' },
  };
  // Prayers, the PvP way: a protection prayer takes 40% off one style, a boost adds to your own.
  // Both drain the meter; a spoop starts with as many points as its prayer level.
  const PROTECT_LVL = { magic: 37, ranged: 40, melee: 43 };
  const PROTECT_CUT = 0.6;
  const PROTECT_DRAIN = 1 / 2.2;
  const BOOST_DRAIN = 1 / 2.6;
  const BOOSTS = {
    melee: [[70, 'Piety', 0.2], [31, 'Ultimate Strength', 0.12], [13, 'Superhuman Strength', 0.07]],
    ranged: [[70, 'Rigour', 0.2], [44, 'Eagle Eye', 0.12], [26, 'Hawk Eye', 0.07]],
    magic: [[70, 'Augury', 0.2], [45, 'Mystic Might', 0.12], [27, 'Mystic Lore', 0.07]],
  };
  const PRAYER_NAME = { melee: 'Protect from Melee', ranged: 'Protect from Missiles', magic: 'Protect from Magic' };
  const POTION_CHANCE = 0.12;
  const GEAR_EDGE = 1.4;
  const HIDE_SEEN = 5;
  const SNEAK_SEEN = 9;
  const BIOME_NAME = { meadow: 'the meadow', forest: 'the forest', swamp: 'the swamp', ruins: 'the ruins', desert: 'the dunes' };

  // The fog: radius by time, and damage per second outside it.
  const RING_KEYS = [[0, R + 25], [240, R + 25], [400, 80], [480, 80], [560, 22], [585, 22], [600, 0]];
  function ringRadius(t) {
    if (t <= RING_KEYS[0][0]) return RING_KEYS[0][1];
    for (let i = 1; i < RING_KEYS.length; i++) {
      const [tb, rb] = RING_KEYS[i];
      const [ta, ra] = RING_KEYS[i - 1];
      if (t <= tb) return ra + (rb - ra) * ((t - ta) / Math.max(1e-6, tb - ta));
    }
    return RING_KEYS[RING_KEYS.length - 1][1];
  }
  function ringDamage(t) {
    return t < 400 ? 1 : t < 480 ? 2 : t < 560 ? 4 : 8;
  }

  // ---- Seeded randomness and noise ----
  function hash(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), a | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lattice(seed, ix, iy) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function valueNoise(seed, x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = lattice(seed, ix, iy);
    const b = lattice(seed, ix + 1, iy);
    const c = lattice(seed, ix, iy + 1);
    const d = lattice(seed, ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(seed, x, y) {
    return valueNoise(seed, x, y) * 0.6 + valueNoise(seed + 17, x * 2.1, y * 2.1) * 0.3 + valueNoise(seed + 31, x * 4.3, y * 4.3) * 0.1;
  }
  const TAU = Math.PI * 2;
  function wrap(a) {
    return ((a % TAU) + TAU) % TAU;
  }
  function round1(x) {
    return Math.round(x * 10) / 10;
  }
  function round2(x) {
    return Math.round(x * 100) / 100;
  }

  // ---- The map ----
  function biomeAt(map, x, y) {
    const d = Math.hypot(x, y);
    const n = fbm(map.noise, x * 0.03, y * 0.03);
    if (d < MEADOW + (n - 0.5) * 16) return 'meadow';
    let a = wrap(Math.atan2(y, x) - map.rot + (n - 0.5) * 0.55);
    for (const s of map.sectors) {
      if (a < s.span) return s.biome;
      a -= s.span;
    }
    return map.sectors[map.sectors.length - 1].biome;
  }
  function poolAt(map, x, y) {
    return biomeAt(map, x, y) === 'swamp' && fbm(map.noise + 99, x * 0.06, y * 0.06) > 0.6;
  }
  // The middle angle of a biome's wedge, for aiming at it.
  function sectorAngle(map, biome) {
    let a = map.rot;
    for (const s of map.sectors) {
      if (s.biome === biome) return { mid: a + s.span / 2, from: a, span: s.span };
      a += s.span;
    }
    return { mid: 0, from: 0, span: TAU };
  }

  // ---- Shapes: plain circles, walls (a line with thickness) and buildings (a turned box) ----
  function closestOn(o, x, y) {
    if (o.shape === 'seg') {
      const dx = o.bx - o.ax;
      const dy = o.by - o.ay;
      const u = Math.max(0, Math.min(1, ((x - o.ax) * dx + (y - o.ay) * dy) / (dx * dx + dy * dy || 1)));
      return { x: o.ax + dx * u, y: o.ay + dy * u, r: o.r, inside: false };
    }
    if (o.shape === 'box') {
      const c = Math.cos(o.rot);
      const s = Math.sin(o.rot);
      const lx = (x - o.x) * c + (y - o.y) * s;
      const ly = -(x - o.x) * s + (y - o.y) * c;
      const qx = Math.max(-o.hw, Math.min(o.hw, lx));
      const qy = Math.max(-o.hd, Math.min(o.hd, ly));
      return { x: o.x + qx * c - qy * s, y: o.y + qx * s + qy * c, r: 0, inside: qx === lx && qy === ly };
    }
    return { x: o.x, y: o.y, r: o.r, inside: false };
  }
  function shapeDist(o, x, y) {
    const q = closestOn(o, x, y);
    if (q.inside) return -1;
    return Math.hypot(x - q.x, y - q.y) - q.r;
  }
  // Shove a point out of a shape, keeping pad between them.
  function pushOut(o, p, pad) {
    if (o.shape === 'box') {
      const c = Math.cos(o.rot);
      const s = Math.sin(o.rot);
      let lx = (p.x - o.x) * c + (p.y - o.y) * s;
      let ly = -(p.x - o.x) * s + (p.y - o.y) * c;
      const ex = o.hw + pad;
      const ey = o.hd + pad;
      if (Math.abs(lx) >= ex || Math.abs(ly) >= ey) return;
      if (ex - Math.abs(lx) < ey - Math.abs(ly)) lx = (lx < 0 ? -1 : 1) * ex;
      else ly = (ly < 0 ? -1 : 1) * ey;
      p.x = o.x + lx * c - ly * s;
      p.y = o.y + lx * s + ly * c;
      return;
    }
    const q = closestOn(o, p.x, p.y);
    const vx = p.x - q.x;
    const vy = p.y - q.y;
    const d = Math.hypot(vx, vy) || 0.01;
    const min = q.r + pad;
    if (d < min) {
      p.x = q.x + (vx / d) * min;
      p.y = q.y + (vy / d) * min;
    }
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - ax - dx * u, py - ay - dy * u);
  }
  function crosses(ax, ay, bx, by, cx, cy, dx, dy) {
    const o1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const o2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    const o3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
    const o4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    return o1 * o2 < 0 && o3 * o4 < 0;
  }
  // Does this shape stand between two points?
  function blocks(o, ax, ay, bx, by) {
    if (segDist(o.x, o.y, ax, ay, bx, by) > o.br) return false;
    if (o.shape === 'seg') return crosses(ax, ay, bx, by, o.ax, o.ay, o.bx, o.by);
    if (o.shape === 'box') {
      const c = Math.cos(o.rot);
      const s = Math.sin(o.rot);
      const x0 = (ax - o.x) * c + (ay - o.y) * s;
      const y0 = -(ax - o.x) * s + (ay - o.y) * c;
      const x1 = (bx - o.x) * c + (by - o.y) * s;
      const y1 = -(bx - o.x) * s + (by - o.y) * c;
      let lo = 0;
      let hi = 1;
      const clip = (p, q) => {
        if (Math.abs(p) < 1e-9) return q >= 0;
        const r = q / p;
        if (p < 0) { if (r > hi) return false; if (r > lo) lo = r; }
        else { if (r < lo) return false; if (r < hi) hi = r; }
        return true;
      };
      const dx = x1 - x0;
      const dy = y1 - y0;
      return clip(-dx, x0 + o.hw) && clip(dx, o.hw - x0) && clip(-dy, y0 + o.hd) && clip(dy, o.hd - y0) && lo < hi;
    }
    return segDist(o.x, o.y, ax, ay, bx, by) < o.r * 0.85;
  }

  function makeMap(seed, n) {
    const r = rng(hash(seed + ':map'));
    const map = { R, meadow: MEADOW, noise: hash(seed + ':noise') & 0x7fffffff, rot: r() * TAU, sectors: [] };
    const order = BIOMES.slice();
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    map.sectors = order.map((b) => ({ biome: b, span: (SECTOR[b] / 360) * TAU }));
    const ang = r() * TAU;
    map.ring = { x: round1(Math.cos(ang) * r() * 20), y: round1(Math.sin(ang) * r() * 20), keys: RING_KEYS };

    const p0 = r() * TAU;
    map.pedestals = [];
    for (let i = 0; i < n; i++) {
      const a = p0 + (i / n) * TAU;
      map.pedestals.push({ x: round1(Math.cos(a) * PEDESTAL_R), y: round1(Math.sin(a) * PEDESTAL_R), face: round2(a + Math.PI) });
    }

    const crates = [];
    const taken = [];
    function free(x, y, gap) {
      return taken.every((p) => Math.hypot(p.x - x, p.y - y) >= gap);
    }
    function add(x, y, kind, extra) {
      const c = Object.assign({ id: 'c' + crates.length, x: round1(x), y: round1(y), kind, biome: biomeAt(map, x, y), appearAt: 0, face: round2(r() * TAU) }, extra || {});
      crates.push(c);
      taken.push(c);
      return c;
    }
    // The pile in the middle.
    const middle = Math.round(n * 0.9) + 2;
    for (let i = 0; i < middle; i++) {
      const a = (i / middle) * TAU + r() * 0.3;
      const d = 3 + (i % 2) * 3.2 + r() * 1.5;
      add(Math.cos(a) * d, Math.sin(a) * d, 'middle');
    }
    // A few grab-and-go crates just past the pedestals.
    const near = Math.round(n * 0.5);
    for (let i = 0, tries = 0; i < near && tries < 400; tries++) {
      const a = r() * TAU;
      const d = PEDESTAL_R + 6 + r() * 12;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (!free(x, y, 9)) continue;
      add(x, y, 'near');
      i++;
    }
    // Out in the wilds.
    const wild = { forest: 6, swamp: 4, ruins: 4, desert: 4 };
    BIOMES.forEach((b) => {
      const s = sectorAngle(map, b);
      for (let i = 0, tries = 0; i < wild[b] && tries < 800; tries++) {
        const a = s.from + 0.12 + r() * (s.span - 0.24);
        const d = MEADOW + 18 + r() * (R - MEADOW - 34);
        const x = Math.cos(a) * d;
        const y = Math.sin(a) * d;
        if (biomeAt(map, x, y) !== b || poolAt(map, x, y) || !free(x, y, 24)) continue;
        add(x, y, 'wild');
        i++;
      }
    });
    // The feast drops into the middle halfway through.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.4;
      add(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 'feast', { appearAt: FEAST_AT });
    }
    map.crates = crates;

    // Traps: some guard the wild crates, the rest are just lying in wait.
    const traps = [];
    const wildCrates = crates.filter((c) => c.kind === 'wild');
    BIOMES.forEach((b) => {
      const spec = TRAPS[b];
      const s = sectorAngle(map, b);
      for (let i = 0, tries = 0; i < spec.count && tries < 900; tries++) {
        let x;
        let y;
        const guard = wildCrates.filter((c) => c.biome === b);
        if (r() < 0.6 && guard.length) {
          const c = guard[Math.floor(r() * guard.length)];
          const a = r() * TAU;
          const d = 3.5 + r() * 3;
          x = c.x + Math.cos(a) * d;
          y = c.y + Math.sin(a) * d;
        } else {
          const a = s.from + r() * s.span;
          const d = MEADOW + 10 + r() * (R - MEADOW - 20);
          x = Math.cos(a) * d;
          y = Math.sin(a) * d;
        }
        if (biomeAt(map, x, y) !== b) continue;
        if (crates.some((c) => Math.hypot(c.x - x, c.y - y) < 2.5)) continue;
        if (traps.some((t) => Math.hypot(t.x - x, t.y - y) < 10)) continue;
        traps.push({ id: 't' + traps.length, x: round1(x), y: round1(y), kind: spec.kind, biome: b });
        i++;
      }
    });
    map.traps = traps;

    const obstacles = [];
    const keepClear = crates.concat(traps, map.pedestals);

    // The big things first: houses, long walls, logs and boulders. Tall ones block the view,
    // low ones only hide somebody crouched behind them.
    const structs = [];
    const BIG = {
      forest: [['cabin', 2], ['log', 4], ['bigoak', 3]],
      swamp: [['stilthut', 1], ['log', 3], ['mossrock', 2]],
      ruins: [['ruin', 2], ['stonewall', 5]],
      desert: [['temple', 1], ['mesa', 3], ['sandwall', 2]],
    };
    function makeBig(kind, x, y, rot) {
      const o = { kind, x: round1(x), y: round1(y), rot: round2(rot), size: 1 };
      if (kind === 'cabin' || kind === 'stilthut' || kind === 'ruin' || kind === 'temple') {
        const dims = { cabin: [7, 5], stilthut: [6, 5], ruin: [8 + r() * 2, 6 + r() * 2], temple: [9, 7] }[kind];
        Object.assign(o, { shape: 'box', hw: round1(dims[0]), hd: round1(dims[1]), tall: true });
        o.br = round2(Math.hypot(o.hw, o.hd));
        o.r = o.br;
      } else if (kind === 'log' || kind === 'stonewall' || kind === 'sandwall' || kind === 'fence') {
        const len = { log: 10 + r() * 4, stonewall: 14 + r() * 8, sandwall: 12 + r() * 4, fence: 10 + r() * 4 }[kind] / 2;
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        Object.assign(o, {
          shape: 'seg', ax: round1(x - c * len), ay: round1(y - s * len), bx: round1(x + c * len), by: round1(y + s * len),
          r: kind === 'log' ? 1 : 0.9, tall: kind === 'stonewall' || kind === 'sandwall', low: kind === 'log' || kind === 'fence',
        });
        o.br = round2(len + o.r);
      } else {
        const rad = { bigoak: 3.2, mossrock: 3.6 + r(), mesa: 5 + r() * 2 }[kind];
        Object.assign(o, { r: round2(rad), br: round2(rad), tall: true, size: round2(0.9 + r() * 0.3) });
      }
      return o;
    }
    function fits(o, b) {
      const pts = o.shape === 'seg' ? [[o.ax, o.ay], [o.bx, o.by], [o.x, o.y]] : [[o.x, o.y]];
      if (o.shape === 'box') {
        const c = Math.cos(o.rot);
        const s = Math.sin(o.rot);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, j]) => pts.push([o.x + i * o.hw * c - j * o.hd * s, o.y + i * o.hw * s + j * o.hd * c]));
      }
      for (const [px, py] of pts) {
        if (Math.hypot(px, py) > R - 14) return false;
        if (b && biomeAt(map, px, py) !== b) return false;
        if (poolAt(map, px, py)) return false;
      }
      if (keepClear.some((c) => shapeDist(o, c.x, c.y) < 5)) return false;
      if (structs.some((s) => Math.hypot(s.x - o.x, s.y - o.y) < s.br + o.br + 7)) return false;
      return true;
    }
    BIOMES.forEach((b) => {
      const s = sectorAngle(map, b);
      BIG[b].forEach(([kind, count]) => {
        for (let i = 0, tries = 0; i < count && tries < 300; tries++) {
          const a = s.from + 0.1 + r() * (s.span - 0.2);
          const d = MEADOW + 16 + r() * (R - MEADOW - 34);
          const o = makeBig(kind, Math.cos(a) * d, Math.sin(a) * d, r() * TAU);
          if (!fits(o, b)) continue;
          structs.push(o);
          i++;
        }
      });
    });
    // Low stone fences round the meadow edge: somewhere to duck behind near the middle.
    for (let i = 0, tries = 0; i < 4 && tries < 200; tries++) {
      const a = r() * TAU;
      const d = MEADOW - 4 + r() * 8;
      const o = makeBig('fence', Math.cos(a) * d, Math.sin(a) * d, a + Math.PI / 2 + (r() - 0.5) * 0.4);
      if (!fits(o, null)) continue;
      structs.push(o);
      i++;
    }
    structs.forEach((o) => obstacles.push(o));
    function offStructs(x, y, gap) {
      return structs.every((s) => shapeDist(s, x, y) >= gap);
    }

    // Trees, rocks, pillars and cacti. Spoops walk around them, the 3D page draws them.
    function clear(x, y, gap) {
      if (keepClear.some((c) => Math.hypot(c.x - x, c.y - y) < gap)) return false;
      return true;
    }
    const want = { forest: 230, swamp: 45, ruins: 34, desert: 26 };
    const spacing = { forest: 5.2, swamp: 9, ruins: 12, desert: 14 };
    const kinds = { forest: ['pine', 'pine', 'oak'], swamp: ['dead', 'dead', 'willow'], ruins: ['pillar', 'rock', 'rock', 'wall'], desert: ['cactus', 'cactus', 'rock'] };
    const cells = new Map();
    function near2(x, y, gap) {
      const cx = Math.floor(x / 16);
      const cy = Math.floor(y / 16);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const list = cells.get((cx + i) + ',' + (cy + j));
          if (list && list.some((o) => Math.hypot(o.x - x, o.y - y) < gap)) return true;
        }
      }
      return false;
    }
    BIOMES.forEach((b) => {
      const s = sectorAngle(map, b);
      for (let i = 0, tries = 0; i < want[b] && tries < want[b] * 40; tries++) {
        const a = s.from + r() * s.span;
        const d = MEADOW + 4 + Math.sqrt(r()) * (R - MEADOW - 6);
        const x = Math.cos(a) * d;
        const y = Math.sin(a) * d;
        if (biomeAt(map, x, y) !== b || poolAt(map, x, y)) continue;
        if (!clear(x, y, 6) || near2(x, y, spacing[b]) || !offStructs(x, y, 4.5)) continue;
        const kind = kinds[b][Math.floor(r() * kinds[b].length)];
        const size = 0.8 + r() * 0.5;
        const rad = kind === 'wall' ? 3 : kind === 'rock' ? 1.6 * size : kind === 'pillar' ? 1.2 : kind === 'cactus' ? 0.9 : 1.1 * size;
        const o = { x: round1(x), y: round1(y), kind, r: round2(rad), size: round2(size), rot: round2(r() * TAU) };
        obstacles.push(o);
        const key = Math.floor(x / 16) + ',' + Math.floor(y / 16);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(o);
        i++;
      }
    });
    // A few boulders round the edge of the meadow.
    for (let i = 0, tries = 0; i < 8 && tries < 200; tries++) {
      const a = r() * TAU;
      const d = MEADOW - 6 + r() * 8;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (!clear(x, y, 8) || near2(x, y, 10) || !offStructs(x, y, 5)) continue;
      const o = { x: round1(x), y: round1(y), kind: 'rock', r: 1.5, size: 1, rot: round2(r() * TAU) };
      obstacles.push(o);
      const key = Math.floor(x / 16) + ',' + Math.floor(y / 16);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(o);
      i++;
    }
    obstacles.forEach((o) => {
      if (o.br == null) o.br = o.r;
    });
    map.obstacles = obstacles;

    // Places to crouch: tucked against the big things, and in the thick of the trees.
    const covers = [];
    function addCover(x, y) {
      if (Math.hypot(x, y) > R - 8 || poolAt(map, x, y)) return;
      if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.br + 3 && shapeDist(o, x, y) < 1.2)) return;
      if (traps.some((tr) => Math.hypot(tr.x - x, tr.y - y) < 3)) return;
      if (covers.some((c) => Math.hypot(c.x - x, c.y - y) < 3)) return;
      covers.push({ x: round1(x), y: round1(y) });
    }
    structs.forEach((o) => {
      if (o.shape === 'box') {
        const c = Math.cos(o.rot);
        const s = Math.sin(o.rot);
        [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, j]) => {
          const lx = i * (o.hw + 2.2);
          const ly = j * (o.hd + 2.2);
          addCover(o.x + lx * c - ly * s, o.y + lx * s + ly * c);
        });
      } else if (o.shape === 'seg') {
        const dx = o.bx - o.ax;
        const dy = o.by - o.ay;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        [0.2, 0.5, 0.8].forEach((u) => [1, -1].forEach((side) => {
          addCover(o.ax + dx * u + nx * side * (o.r + 1.8), o.ay + dy * u + ny * side * (o.r + 1.8));
        }));
      } else {
        for (let k = 0; k < 4; k++) {
          const a = o.rot + (k / 4) * TAU;
          addCover(o.x + Math.cos(a) * (o.r + 2), o.y + Math.sin(a) * (o.r + 2));
        }
      }
    });
    obstacles.forEach((o, i) => {
      if (o.shape || i % 3) return;
      if (o.kind !== 'pine' && o.kind !== 'oak' && o.kind !== 'willow' && o.kind !== 'rock' && o.kind !== 'wall') return;
      const a = o.rot;
      addCover(o.x + Math.cos(a) * (o.r + 1.6), o.y + Math.sin(a) * (o.r + 1.6));
    });
    map.covers = covers;

    // Supply drops come down in the open, one biome each, inside the fog for a while after they land.
    const dr = rng(hash(seed + ':drops'));
    DROPS.forEach((d) => {
      const lands = d.at + DROP_FALL;
      const rr = Math.max(10, ringRadius(lands + 40) - 12);
      const order = BIOMES.slice();
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(dr() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      for (let i = 0; i < d.count; i++) {
        const want = order[i % order.length];
        for (let tries = 0; tries < 1500; tries++) {
          const loose = tries > 900;
          const a = dr() * TAU;
          const dd = Math.sqrt(dr()) * rr;
          const x = map.ring.x + Math.cos(a) * dd;
          const y = map.ring.y + Math.sin(a) * dd;
          const fromMid = Math.hypot(x, y);
          if (fromMid > R - 16 || fromMid < 26 || poolAt(map, x, y)) continue;
          if (!loose && biomeAt(map, x, y) !== want) continue;
          if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < (o.br || o.r) + 6 && shapeDist(o, x, y) < 3)) continue;
          if (traps.some((tr) => Math.hypot(tr.x - x, tr.y - y) < 6) || !free(x, y, loose ? 8 : 14)) continue;
          add(x, y, 'drop', { drop: d.tier, fallAt: d.at, appearAt: lands, face: round2(dr() * TAU) });
          break;
        }
      }
    });
    return map;
  }

  // ---- Loot: every crate is a fine rune crate ----
  const POWER = { adamant: 8, rune: 10, dragon: 13, barrows: 16, raid: 20 };
  const QUALITIES = ['crude', 'worn', 'standard', 'fine', 'sharpened', 'tempered', 'masterwork'];
  // The normal weights, nudged one step better for a fine crate.
  const FINE_WEIGHTS = [3, 8, 28, 28, 17, 10, 6];
  const QSTEP = { crude: -2, worn: -1, standard: 0, fine: 1, sharpened: 2, tempered: 3, masterwork: 4 };
  const TICKS = {
    dagger: 4, scimitar: 4, mace: 4, sword: 4.4, shortbow: 3.6, longsword: 5, staff: 5,
    greataxe: 5.4, warspear: 4.4, hammers: 4.4, flail: 4.4, crossbow: 4, scythe: 5, rapier: 4, fang: 4, maul: 5.6, twisted: 5, bow: 4, wand: 4,
  };

  const WEAPONS = {
    melee: [
      { base: 'dagger', name: 'dagger', ids: { adamant: 1211, rune: 1213, dragon: 1215 } },
      { base: 'sword', name: 'sword', ids: { adamant: 1287, rune: 1289, dragon: 1289 } },
      { base: 'longsword', name: 'longsword', ids: { adamant: 1301, rune: 1303, dragon: 1305 } },
      { base: 'scimitar', name: 'scimitar', ids: { adamant: 1331, rune: 1333, dragon: 4587 } },
      { base: 'mace', name: 'mace', ids: { adamant: 1430, rune: 1432, dragon: 1434 } },
    ],
    ranged: [{ base: 'shortbow', names: { adamant: 'yew shortbow', rune: 'magic shortbow', dragon: 'magic shortbow' }, ids: { adamant: 857, rune: 861, dragon: 861 } }],
    magic: [{ base: 'staff', names: { adamant: 'fire battlestaff', rune: 'mystic fire staff', dragon: 'ancient staff' }, ids: { adamant: 1393, rune: 1405, dragon: 4675 } }],
  };
  const ARMOUR = {
    melee: {
      adamant: { head: [1161, 'adamant full helm'], body: [1123, 'adamant platebody'], legs: [1073, 'adamant platelegs'], shield: [1199, 'adamant kiteshield'], boots: [4129, 'adamant boots'] },
      rune: { head: [1163, 'rune full helm'], body: [1127, 'rune platebody'], legs: [1079, 'rune platelegs'], shield: [1201, 'rune kiteshield'], boots: [4131, 'rune boots'] },
      dragon: { head: [1149, 'dragon med helm'], body: [21892, 'dragon platebody'], legs: [4087, 'dragon platelegs'], shield: [21895, 'dragon kiteshield'], boots: [11840, 'dragon boots'] },
    },
    ranged: {
      adamant: { head: [3749, 'archer helm'], body: [1135, "green d'hide body"], legs: [1099, "green d'hide chaps"], gloves: [1065, "green d'hide vambraces"] },
      rune: { head: [3749, 'archer helm'], body: [2499, "blue d'hide body"], legs: [2493, "blue d'hide chaps"], gloves: [2487, "blue d'hide vambraces"] },
      dragon: { head: [3749, 'archer helm'], body: [2503, "black d'hide body"], legs: [2497, "black d'hide chaps"], gloves: [2491, "black d'hide vambraces"] },
    },
    magic: {
      adamant: { head: [579, 'wizard hat'], body: [577, 'wizard robe'], legs: [1011, 'wizard skirt'], boots: [4097, 'mystic boots'] },
      rune: { head: [4089, 'mystic hat'], body: [4091, 'mystic robe top'], legs: [4093, 'mystic robe bottom'], gloves: [4095, 'mystic gloves'], boots: [4097, 'mystic boots'] },
      dragon: { head: [6918, 'infinity hat'], body: [6916, 'infinity top'], legs: [6924, 'infinity bottoms'], gloves: [4095, 'mystic gloves'], boots: [4097, 'mystic boots'] },
    },
  };
  const TRINKETS = [
    { slot: 'neck', id: 1731, name: 'amulet of power', lean: 'all' },
    { slot: 'neck', id: 1704, name: 'amulet of glory', lean: 'all' },
    { slot: 'neck', id: 1725, name: 'amulet of strength', lean: 'strength' },
    { slot: 'cape', id: 6568, name: 'obsidian cape', lean: 'melee' },
    { slot: 'cape', id: 1052, name: 'cape of legends', lean: 'all' },
  ];

  // Drop crates. A fine dragon crate is the normal roll pushed up to dragon with better qualities;
  // barrows and raid crates hand out one named piece. Rows: [slot, osrsId, name, weapon base or lean, two-handed].
  const DROP_WEIGHTS = { dragon: [0, 2, 16, 30, 24, 17, 11], barrows: [0, 2, 20, 30, 22, 16, 10], raid: [0, 0, 18, 30, 24, 17, 11] };
  const BARROWS = {
    melee: [
      ['head', 4716, "dharok's helm"], ['body', 4720, "dharok's platebody"], ['legs', 4722, "dharok's platelegs"], ['weapon', 4718, "dharok's greataxe", 'greataxe', true],
      ['head', 4724, "guthan's helm"], ['body', 4728, "guthan's platebody"], ['legs', 4730, "guthan's chainskirt"], ['weapon', 4726, "guthan's warspear", 'warspear'],
      ['head', 4745, "torag's helm"], ['body', 4749, "torag's platebody"], ['legs', 4751, "torag's platelegs"], ['weapon', 4747, "torag's hammers", 'hammers', true],
      ['head', 4753, "verac's helm"], ['body', 4757, "verac's brassard"], ['legs', 4759, "verac's plateskirt"], ['weapon', 4755, "verac's flail", 'flail'],
    ],
    ranged: [['head', 4732, "karil's coif"], ['body', 4736, "karil's leathertop"], ['legs', 4738, "karil's leatherskirt"], ['weapon', 4734, "karil's crossbow", 'crossbow', true]],
    magic: [['head', 4708, "ahrim's hood"], ['body', 4712, "ahrim's robetop"], ['legs', 4714, "ahrim's robeskirt"], ['weapon', 4710, "ahrim's staff", 'staff', true]],
  };
  const RAID = {
    melee: [
      ['weapon', 22325, 'scythe of vitur', 'scythe', true], ['weapon', 26219, "osmumten's fang", 'fang'], ['weapon', 22324, 'ghrazi rapier', 'rapier'],
      ['weapon', 21003, 'elder maul', 'maul', true], ['weapon', 23995, 'blade of saeldor', 'scimitar'],
      ['head', 26382, 'torva full helm'], ['body', 26384, 'torva platebody'], ['legs', 26386, 'torva platelegs'],
      ['head', 22326, 'justiciar faceguard'], ['body', 22327, 'justiciar chestguard'], ['legs', 22328, 'justiciar legguards'],
      ['shield', 22322, 'avernic defender'], ['boots', 13239, 'primordial boots'], ['gloves', 22981, 'ferocious gloves'],
      ['neck', 19553, 'amulet of torture', 'strength'], ['cape', 21295, 'infernal cape', 'melee'],
    ],
    ranged: [
      ['weapon', 20997, 'twisted bow', 'twisted', true], ['weapon', 25865, 'bow of faerdhinen', 'bow', true], ['weapon', 26374, 'zaryte crossbow', 'crossbow'],
      ['head', 27235, 'masori mask'], ['body', 27238, 'masori body'], ['legs', 27241, 'masori chaps'],
      ['boots', 13237, 'pegasian boots'], ['gloves', 26235, 'zaryte vambraces'], ['neck', 19547, 'necklace of anguish', 'all'],
    ],
    magic: [
      ['weapon', 21006, 'kodai wand', 'wand'], ['weapon', 22323, 'sanguinesti staff', 'staff', true], ['weapon', 24423, 'harmonised nightmare staff', 'staff'],
      ['head', 21018, 'ancestral hat'], ['body', 21021, 'ancestral robe top'], ['legs', 21024, 'ancestral robe bottom'],
      ['boots', 13235, 'eternal boots'], ['gloves', 19544, 'tormented bracelet'], ['neck', 12002, 'occult necklace', 'all'],
    ],
  };

  function pickWeighted(r, weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let x = r() * total;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i];
      if (x < 0) return i;
    }
    return weights.length - 1;
  }

  function rollItem(r, fixed) {
    const tr = r();
    const tier = fixed ? (tr < 0.85 ? 'dragon' : 'rune') : tr < 0.14 ? 'adamant' : tr < 0.26 ? 'dragon' : 'rune';
    const quality = fixed ? fixed.quality : QUALITIES[pickWeighted(r, FINE_WEIGHTS)];
    const kind = fixed ? r() * 0.9 : r();
    const style = fixed ? fixed.style : ['melee', 'ranged', 'magic'][pickWeighted(r, [55, 22, 23])];
    if (kind < 0.36) {
      const list = WEAPONS[style];
      const w = list[Math.floor(r() * list.length)];
      const name = w.names ? w.names[tier] : tier + ' ' + w.name;
      return { slot: 'weapon', name, tier, quality, osrsId: w.ids[tier], baseId: w.base, style };
    }
    if (kind < 0.9) {
      const set = ARMOUR[style][tier];
      const slots = Object.keys(set);
      const slot = slots[Math.floor(r() * slots.length)];
      const [osrsId, name] = set[slot];
      const item = { slot, name, tier, quality, osrsId, lean: style };
      if (slot === 'head') item.baseId = name.indexOf('full helm') >= 0 ? 'full-helm' : 'med-helm';
      if (style === 'magic' && slot === 'body') item.shape = 'robe';
      if (style === 'magic' && slot === 'legs') item.shape = 'skirt';
      if (style === 'ranged' && (slot === 'body' || slot === 'legs')) item.hide = true;
      return item;
    }
    const t = TRINKETS[Math.floor(r() * TRINKETS.length)];
    return { slot: t.slot, name: t.name, tier, quality, osrsId: t.id, lean: t.lean };
  }

  // A drop crate's item. More often than not it suits whoever opens it.
  function rollDrop(r, tier, pref) {
    const quality = QUALITIES[pickWeighted(r, DROP_WEIGHTS[tier])];
    const style = r() < 0.6 ? pref : ['melee', 'ranged', 'magic'][pickWeighted(r, [55, 22, 23])];
    if (tier === 'dragon') return rollItem(r, { quality, style });
    const list = (tier === 'raid' ? RAID : BARROWS)[style];
    const weapons = list.filter((row) => row[0] === 'weapon');
    const pool = r() < 0.45 ? weapons : list.filter((row) => row[0] !== 'weapon');
    const [slot, osrsId, name, extra, two] = pool[Math.floor(r() * pool.length)];
    if (slot === 'weapon') {
      const item = { slot, name, tier, quality, osrsId, baseId: extra, style };
      if (two) item.two = true;
      return item;
    }
    const item = { slot, name, tier, quality, osrsId, lean: extra || style };
    if (slot === 'head') item.baseId = style === 'melee' ? 'full-helm' : 'med-helm';
    if (style === 'magic' && slot === 'body') item.shape = 'robe';
    if (style === 'magic' && slot === 'legs') item.shape = 'skirt';
    if (style === 'ranged' && (slot === 'body' || slot === 'legs')) item.hide = true;
    return item;
  }
  function twoHanded(item) {
    return !!item && (item.baseId === 'shortbow' || !!item.two);
  }

  function itemLabel(item) {
    return (item.quality === 'standard' ? '' : item.quality + ' ') + item.name;
  }
  function withArticle(label) {
    const plural = /(legs|chaps|boots|gloves|vambraces|bottoms|robe bottom|hammers|legguards)$/.test(label);
    if (plural) return 'some ' + label;
    return (/^[aeiou]/i.test(label) ? 'an ' : 'a ') + label;
  }
  function listOf(words) {
    return words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }

  // ---- Combat numbers, the same shape as the main engine ----
  function numbers(f, eq) {
    const L = f.levels;
    const g = { meleeAcc: 1, meleeStr: 0, rangeAcc: 1, rangeStr: 0, mageAcc: 1, mageStr: 0, def: 0 };
    const weapon = eq.weapon;
    const style = weapon ? weapon.style : 'melee';
    Object.keys(eq).forEach((slot) => {
      const it = eq[slot];
      if (!it) return;
      const p = POWER[it.tier] * (1 + (QSTEP[it.quality] || 0) * 0.02);
      if (slot === 'weapon') {
        if (it.style === 'ranged') { g.rangeAcc += 4 * p; g.rangeStr += 3 * p; }
        else if (it.style === 'magic') { g.mageAcc += 4 * p; g.mageStr += 3 * p; }
        else { g.meleeAcc += 4 * p; g.meleeStr += 3 * p; }
      } else if (slot === 'neck') {
        if (it.lean === 'strength') g.meleeStr += p * 0.9;
        else { g.meleeAcc += p; g.rangeAcc += p; g.mageAcc += p; }
      } else if (slot === 'cape') {
        g.def += p * 0.8;
        g.meleeStr += p * 0.4;
        if (it.lean !== 'melee') { g.rangeStr += p * 0.4; g.mageStr += p * 0.4; }
      } else if (it.lean === 'ranged') {
        g.def += p * 1.4;
        g.rangeAcc += p * 0.7;
      } else if (it.lean === 'magic') {
        g.def += p;
        g.mageAcc += p;
        g.mageStr += p * 0.3;
      } else {
        g.def += p * 2 * (slot === 'head' && it.baseId === 'med-helm' ? 0.8 : slot === 'shield' ? 1.1 : 1);
      }
    });
    let acc;
    let max;
    if (style === 'ranged') {
      acc = L.ranged + g.rangeAcc;
      max = Math.floor(L.ranged / 8 + g.rangeStr / 3);
    } else if (style === 'magic') {
      acc = L.magic + g.mageAcc;
      max = Math.floor(L.magic / 8 + g.mageStr / 3);
    } else {
      acc = L.attack + g.meleeAcc;
      max = Math.floor(L.strength / 8 + 1 + g.meleeStr / 3);
    }
    return {
      style,
      acc,
      max: Math.max(1, max),
      def: L.defence + g.def + L.prayer / 4,
      interval: (TICKS[weapon && weapon.baseId] || 4) * 0.6,
      range: style === 'ranged' ? 30 : style === 'magic' ? 28 : 5.4,
    };
  }
  function hitChance(acc, def) {
    return Math.max(0.18, Math.min(0.85, acc / (acc + def)));
  }
  function dps(a, b) {
    return (hitChance(a.acc, b.def) * (1 + a.max) / 2) / a.interval;
  }
  // How good a loadout is in a vacuum: damage against a typical spoop, times how long it lasts.
  const DUMMY = { acc: 110, def: 100, max: 10, interval: 2.4 };
  function rating(n) {
    const out = dps(n, DUMMY) * (n.style === 'melee' ? 1 : 1.12);
    const take = dps(DUMMY, n);
    return out / take;
  }

  // ---- A made-up roster while the database is down ----
  const NAMES = ['Roby', "Grillin'NewLineChar", "NewLineChar's Spoop", 'Pooply', 'Retardchud', 'PlayerHater', 'Fe Psiloi', 'DefinitelyNotABot', 'ThunderSpoop', 'Spills', 'Bogwalker', 'Mossy Pete', 'Leaf Muncher', 'Grubsworth', 'Sir Spoopalot', 'Tumbleweed'];
  const OWNERS = ['Legolad52', 'Kycats12', 'NewLineChar', 'SpoopSpooply', 'Roby pls', 'Player1817', 'hearthside', 'UncannyKaos', 'B7hund3r', 'Smegmatude'];
  const ARCHETYPES = {
    fighter: { attack: 1, strength: 1, defence: 0.9, ranged: 0.55, magic: 0.5 },
    pure: { attack: 1, strength: 1.05, defence: 0.45, ranged: 0.6, magic: 0.45 },
    tank: { attack: 0.8, strength: 0.8, defence: 1.1, ranged: 0.6, magic: 0.6 },
    ranger: { attack: 0.6, strength: 0.6, defence: 0.75, ranged: 1.05, magic: 0.5 },
    mage: { attack: 0.5, strength: 0.5, defence: 0.7, ranged: 0.55, magic: 1.05 },
    allround: { attack: 0.85, strength: 0.85, defence: 0.85, ranged: 0.85, magic: 0.85 },
  };
  function fakeRoster(seed, n) {
    const r = rng(hash(seed + ':roster'));
    const count = Math.max(4, Math.min(NAMES.length, n || 12));
    const types = Object.keys(ARCHETYPES);
    const out = [];
    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(r() * types.length)];
      const A = ARCHETYPES[type];
      const peak = 62 + Math.floor(r() * 36);
      const lv = (k) => Math.max(20, Math.min(99, Math.round(peak * A[k] + (r() - 0.5) * 12)));
      const levels = { attack: lv('attack'), strength: lv('strength'), defence: lv('defence'), ranged: lv('ranged'), magic: lv('magic') };
      levels.prayer = 30 + Math.floor(r() * 45);
      levels.hitpoints = Math.max(40, Math.min(99, Math.round(12 + (levels.attack + levels.strength + levels.defence) / 3 * 0.9)));
      levels.agility = 20 + Math.floor(r() * 75);
      levels.thieving = 20 + Math.floor(r() * 75);
      out.push({ name: NAMES[i], owner: OWNERS[i] || null, type, levels });
    }
    return out;
  }
  function combatLevel(L) {
    const base = 0.25 * (L.defence + L.hitpoints + Math.floor(L.prayer / 2));
    const melee = 0.325 * (L.attack + L.strength);
    const range = 0.325 * Math.floor(L.ranged * 1.5);
    const mage = 0.325 * Math.floor(L.magic * 1.5);
    return Math.floor(base + Math.max(melee, range, mage));
  }

  // ---- The game ----
  function simulate(roster, opts) {
    opts = opts || {};
    const seed = String(opts.seed || 'hunger');
    const rand = rng(hash(seed + ':game'));
    const map = makeMap(seed, roster.length);
    const crates = map.crates.map((c) => Object.assign({}, c, { openedAt: null, by: null, item: null, claimedBy: null, startAt: null }));
    const traps = map.traps.map((t) => Object.assign({}, t, { triggeredAt: null, by: null }));
    const piles = [];
    const hits = [];
    const deaths = [];
    const gear = [];
    const feed = [];
    const tracks = [];
    const prayers = [];

    const grid = new Map();
    // Big shapes go in every cell they reach, so a long wall is found from either end.
    map.obstacles.forEach((o) => {
      const reach = Math.max(0, o.br - 8);
      for (let cx = Math.floor((o.x - reach) / 16); cx <= Math.floor((o.x + reach) / 16); cx++) {
        for (let cy = Math.floor((o.y - reach) / 16); cy <= Math.floor((o.y + reach) / 16); cy++) {
          const key = cx + ',' + cy;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(o);
        }
      }
    });
    const sightBlockers = map.obstacles.filter((o) => o.tall || o.low);
    function nearObstacles(x, y) {
      const cx = Math.floor(x / 16);
      const cy = Math.floor(y / 16);
      const out = [];
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const list = grid.get((cx + i) + ',' + (cy + j));
          if (list) list.forEach((o) => { if (out.indexOf(o) < 0) out.push(o); });
        }
      }
      return out;
    }

    const F = roster.map((s, i) => {
      const L = Object.assign({ attack: 60, strength: 60, defence: 60, ranged: 60, magic: 60, prayer: 40, hitpoints: 70, agility: 50, thieving: 50 }, s.levels || {});
      const p = map.pedestals[i];
      const best = Math.max((L.attack + L.strength) / 2, L.ranged, L.magic);
      const f = {
        id: 's' + i,
        name: s.name,
        owner: s.owner || null,
        levels: L,
        combat: combatLevel(L),
        pref: best === L.ranged ? 'ranged' : best === L.magic ? 'magic' : 'melee',
        maxHp: L.hitpoints,
        hp: L.hitpoints,
        x: p.x,
        y: p.y,
        face: p.face,
        alive: true,
        eq: {},
        bold: 0.15 + rand() * 0.8,
        greed: 0.1 + rand() * 0.9,
        fav: ['forest', 'forest', 'swamp', 'ruins', 'desert'][Math.floor(rand() * 5)],
        sly: rand(),
        speed: 5 + (L.agility / 99) * 0.9,
        goal: null,
        busy: null,
        nextThink: COUNTDOWN + (i % 5) * 0.1,
        cd: 0,
        lastHurt: -99,
        lastFight: -99,
        regenAcc: 0,
        zoneAcc: 0,
        knownCrates: new Set(),
        knownTraps: new Set(),
        missedTraps: new Set(),
        ignore: {},
        lostSight: 0,
        kills: 0,
        dmg: 0,
        maxPray: L.prayer,
        pray: L.prayer,
        protect: null,
        boost: null,
        doses: 0,
        threatAt: -99,
        flag: '',
        plan: null,
      };
      f.n = numbers(f, f.eq);
      crates.forEach((c) => {
        if (c.kind === 'middle' || c.kind === 'feast') f.knownCrates.add(c.id);
      });
      tracks.push({ id: f.id, pts: [] });
      return f;
    });
    const byId = new Map(F.map((f) => [f.id, f]));
    const alive = () => F.filter((f) => f.alive);

    let t = 0;
    function say(kind, text, ids, extra) {
      feed.push(Object.assign({ t: round1(t), kind, text, ids: ids || [] }, extra || {}));
    }

    function dist(a, b) {
      return Math.hypot(a.x - b.x, a.y - b.y);
    }
    function biomeOf(f) {
      return biomeAt(map, f.x, f.y);
    }
    function canSee(a, b) {
      const ba = biomeOf(a);
      const bb = biomeOf(b);
      let reach = Math.min(SIGHT[ba], SIGHT[bb]) * CONCEAL[bb];
      if (b.flag === 'rest') reach *= 0.7;
      // Crouched in cover you have to all but trip over somebody to spot them.
      const low = b.flag === 'hide' || b.flag === 'sneak';
      if (b.flag === 'hide') reach = Math.min(reach, HIDE_SEEN);
      else if (b.flag === 'sneak') reach = Math.min(reach, SNEAK_SEEN);
      const d = dist(a, b);
      if (d > reach) return false;
      if (d < 4) return true;
      for (const o of sightBlockers) {
        if ((o.tall || low) && blocks(o, a.x, a.y, b.x, b.y)) return false;
      }
      return true;
    }
    function hpPct(f) {
      return f.hp / f.maxHp;
    }
    // Above 1 means a is expected to win: how long b lasts against a, over how long a lasts against b.
    function odds(a, b) {
      const killB = b.hp / Math.max(0.01, dpsVs(a, b));
      const killA = a.hp / Math.max(0.01, dpsVs(b, a));
      return killA / killB;
    }
    // What a would do to b with both praying as well as they can.
    function dpsVs(a, b) {
      let d = dps(a.n, b.n);
      if (a.pray > 4) {
        const bo = boostOf(a);
        if (bo) d *= (1 + bo[2]) * (1 + bo[2] * 0.6);
      }
      if (b.pray > 4 && canProtect(b, a.n.style)) d *= PROTECT_CUT;
      return d;
    }

    // ---- Prayer ----
    function canProtect(f, style) {
      return f.levels.prayer >= PROTECT_LVL[style];
    }
    function boostOf(f) {
      return BOOSTS[f.n.style].find((b) => f.levels.prayer >= b[0]) || null;
    }
    function setPrayer(f, protect, boost) {
      if (f.pray <= 0) {
        protect = null;
        boost = null;
      }
      if (f.protect === protect && f.boost === boost) return;
      f.protect = protect;
      f.boost = boost;
      prayers.push({ t: round2(t), id: f.id, protect, boost: boost ? boost[1] : null });
    }
    function drink(f) {
      f.doses--;
      const gain = 7 + Math.floor(f.levels.prayer / 4);
      f.pray = Math.min(f.maxPray, f.pray + gain);
      say('pray', `${f.name} sips a prayer potion.`, [f.id], { minor: true });
    }
    // Whoever is fighting f, or whom f is fighting or running from, and close enough to matter.
    function threatOf(f) {
      let best = null;
      let bd = Infinity;
      F.forEach((o) => {
        if (o === f || !o.alive) return;
        const onF = o.goal && o.goal.kind === 'fight' && o.goal.id === f.id;
        const fOn = f.goal && (f.goal.kind === 'fight' || f.goal.kind === 'flee') && f.goal.id === o.id;
        if (!onF && !fOn) return;
        const d = dist(f, o);
        if (d < o.n.range + 10 && d < bd) {
          bd = d;
          best = o;
        }
      });
      return best;
    }
    function prayFor(f) {
      const e = threatOf(f);
      if (f.doses > 0 && f.pray < f.maxPray * 0.3 && (e || (f.goal && f.goal.kind === 'rest'))) drink(f);
      if (!e) {
        if ((f.protect || f.boost) && t - f.threatAt > 2.5) setPrayer(f, null, null);
        return;
      }
      f.threatAt = t;
      if (f.pray <= 0) return;
      const o = odds(f, e);
      const low = f.pray < f.maxPray * 0.2;
      let protect = canProtect(f, e.n.style) && !(low && o > 2) ? e.n.style : null;
      // Not everyone flicks on in time.
      if (protect !== f.protect && rand() > 0.55 + f.levels.prayer / 250) protect = f.protect;
      const fighting = f.goal && f.goal.kind === 'fight' && f.goal.id === e.id;
      const keen = f.pray > f.maxPray * 0.35 || hpPct(e) < 0.4 || alive().length <= 3;
      const boost = fighting && keen && dist(f, e) < f.n.range + 6 ? boostOf(f) : null;
      setPrayer(f, protect, boost);
    }
    function insideRing(x, y, at) {
      return Math.hypot(x - map.ring.x, y - map.ring.y) <= ringRadius(at);
    }
    function pullInside(x, y, at, pad) {
      const rr = Math.max(4, ringRadius(at) - pad);
      const dx = x - map.ring.x;
      const dy = y - map.ring.y;
      const d = Math.hypot(dx, dy);
      if (d <= rr) return { x, y };
      return { x: map.ring.x + (dx / d) * rr, y: map.ring.y + (dy / d) * rr };
    }
    // Still clear of the fog, by `pad`, `secs` from now.
    function safeFor(x, y, secs, pad) {
      return Math.hypot(x - map.ring.x, y - map.ring.y) <= ringRadius(t + secs) - (pad || 0);
    }
    // Worth walking to: still clear once it gets there and spends `stay` seconds.
    function safeSpot(f, x, y, stay, pad) {
      const secs = Math.hypot(x - f.x, y - f.y) / (f.speed * 0.8) + (stay || 0);
      return safeFor(x, y, secs, pad);
    }
    let fogSaidAt = -99;
    // Get ahead of the fog, along its own side of the ring rather than straight to the middle.
    function headIn(f) {
      const lead = 8 + 30 / (f.speed * SPEED[biomeOf(f)]);
      if (safeFor(f.x, f.y, lead, 5)) return false;
      const p = freeSpot(pullInside(f.x, f.y, t + lead + 16, Math.max(6, ringRadius(t + lead + 16) * 0.35)));
      f.goal = { kind: 'go', x: p.x, y: p.y, why: 'fog' };
      if ((!f.saidFog || t - f.saidFog > 40) && t - fogSaidAt > 5 && ringRadius(t) < R) {
        f.saidFog = t;
        fogSaidAt = t;
        say('fog', `${f.name} heads in ahead of the fog.`, [f.id]);
      }
      return true;
    }
    // Fighting near the edge: where to edge toward between blows.
    function fogNudge(f) {
      if (safeFor(f.x, f.y, 6, 3)) return null;
      return pullInside(f.x, f.y, t + 15, 8);
    }
    // A way out that keeps the run inside the ring, turning off the straight line if it has to.
    function fleeTarget(f, dx, dy, len) {
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const secs = len / (f.speed * 0.8) + 5;
      for (const turn of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35]) {
        const c = Math.cos(turn);
        const s = Math.sin(turn);
        const p = { x: f.x + (dx * c - dy * s) * len, y: f.y + (dx * s + dy * c) * len };
        if (safeFor(p.x, p.y, secs, 6)) return clampMap(p);
      }
      // Cornered and nearly dead, some would rather take the thin fog than the blade.
      if (hpPct(f) < 0.3 && ringDamage(t) <= 2 && rand() < 0.5) return clampMap({ x: f.x + dx * len, y: f.y + dy * len });
      return clampMap(pullInside(f.x + dx * len, f.y + dy * len, t + secs, 8));
    }
    function clampMap(p) {
      const d = Math.hypot(p.x, p.y);
      const lim = R - 5;
      if (d > lim) {
        p.x *= lim / d;
        p.y *= lim / d;
      }
      return p;
    }

    // Nobody aims for a spot inside a house.
    function freeSpot(p) {
      nearObstacles(p.x, p.y).forEach((o) => {
        if (o.shape) pushOut(o, p, 2);
      });
      return p;
    }
    function wander(f, biome) {
      const b = biome || (rand() < 0.5 ? f.fav : BIOMES[Math.floor(rand() * BIOMES.length)]);
      const s = sectorAngle(map, b);
      const a = s.from + 0.1 + rand() * (s.span - 0.2);
      const d = MEADOW + 12 + rand() * (R - MEADOW - 26);
      return freeSpot(clampMap(pullInside(Math.cos(a) * d, Math.sin(a) * d, t + 40, 10)));
    }

    function setGoal(f, goal) {
      f.goal = goal;
    }

    function equip(f, item) {
      const before = rating(f.n);
      const trial = Object.assign({}, f.eq, { [item.slot]: item });
      if (item.slot === 'weapon' && twoHanded(item)) delete trial.shield;
      if (item.slot === 'shield' && twoHanded(f.eq.weapon)) return false;
      const after = rating(numbers(f, trial));
      if (after <= before * 1.005) return false;
      if (item.slot === 'weapon' && twoHanded(item) && f.eq.shield) {
        gear.push({ t: round1(t), id: f.id, slot: 'shield', item: null });
      }
      f.eq = trial;
      f.n = numbers(f, f.eq);
      gear.push({ t: round1(t), id: f.id, slot: item.slot, item });
      return true;
    }

    function hurt(f, amount, from, style, verb, prayed, sneak) {
      const dealt = Math.min(f.hp, amount);
      f.hp -= dealt;
      f.lastHurt = t;
      const hit = { t: round2(t), from: from ? from.id || from : null, to: f.id, amount: dealt, miss: amount === 0, hp: f.hp, style, verb };
      if (prayed) hit.prayed = true;
      if (sneak) hit.sneak = true;
      // Hit while crouched: the hiding's over.
      if (f.goal && f.goal.kind === 'hide') f.goal = null;
      hits.push(hit);
      if (from && from.id) from.dmg += dealt;
      if (from && from.id && f.goal && f.goal.kind === 'flee' && f.goal.id === from.id) {
        f.goal.hits = (f.goal.hits || 0) + 1;
        f.goal.lastHit = t;
      }
      if (f.hp <= 0) die(f, from, style, verb);
    }

    function die(f, by, style, verb) {
      f.alive = false;
      f.busy = null;
      f.flag = '';
      const killer = by && by.id ? by : null;
      if (killer) killer.kills++;
      deaths.push({ t: round2(t), id: f.id, by: killer ? killer.id : null, cause: killer ? 'kill' : style });
      const left = alive().length;
      const where = BIOME_NAME[biomeOf(f)];
      if (killer) say('kill', `${killer.name} kills ${f.name} in ${where}.`, [killer.id, f.id], { left });
      else if (style === 'zone') say('kill', `${f.name} is swallowed by the fog.`, [f.id], { left });
      else say('kill', `${f.name} dies in ${verb}.`, [f.id], { left });
      if (f.protect || f.boost) setPrayer(f, null, null);
      if (Object.keys(f.eq).length || f.doses) {
        piles.push({ id: 'p' + f.id, of: f.id, x: f.x, y: f.y, items: Object.values(f.eq), doses: f.doses, lootedBy: [] });
      }
      F.forEach((o) => {
        if (o.goal && o.goal.id === f.id && o.goal.kind !== 'body') o.goal = null;
      });
      if (killer && killer.alive && piles.length && piles[piles.length - 1].of === f.id) {
        killer.goal = { kind: 'body', id: 'p' + f.id };
      }
    }

    function attack(f, foe) {
      const n = f.n;
      const bo = f.boost ? f.boost[2] : 0;
      // From hiding, the first blow lands before they can raise a guard or a prayer.
      const sneak = !!(f.goal && f.goal.ambush);
      if (sneak) f.goal.ambush = false;
      const roll = sneak || rand() < hitChance(n.acc * (1 + bo), foe.n.def);
      const top = Math.max(1, Math.floor(n.max * (1 + bo) * (sneak ? 1.35 : 1)));
      let amount = roll ? (sneak ? Math.ceil(top * 0.4) : 1) + Math.floor(rand() * top * (sneak ? 0.6 : 1)) : 0;
      const prayed = !sneak && foe.protect === n.style;
      if (prayed) amount = Math.floor(amount * PROTECT_CUT);
      f.cd = n.interval;
      f.lastFight = t;
      foe.lastFight = t;
      if (sneak) say('ambush', `${f.name} ambushes ${foe.name}!`, [f.id, foe.id]);
      hurt(foe, amount, f, n.style, n.style, prayed, sneak);
      if (foe.alive) react(foe, f);
    }

    // Hit by someone it wasn't already dealing with: decide now.
    function react(f, by) {
      if (f.goal && (f.goal.kind === 'fight' || f.goal.kind === 'flee') && f.goal.id === by.id) return;
      if (f.goal && f.goal.kind === 'fight' && byId.get(f.goal.id) && byId.get(f.goal.id).alive && dist(f, byId.get(f.goal.id)) < dist(f, by)) return;
      chooseVs(f, by, true);
    }

    function aggression(f, e) {
      let a = f.bold;
      if (t < COUNTDOWN + 45 && f.plan === 'rush' && biomeOf(f) === 'meadow') a += 0.35;
      const left = alive().length;
      if (left <= 3) a += 0.35;
      if (t > 420) a += 0.2;
      if (!f.eq.weapon && t < 150 && f.plan !== 'rush') a -= 0.3;
      if (e.goal && e.goal.kind === 'fight' && e.goal.id !== f.id) a += 0.2;
      if (hpPct(e) < 0.35) a += 0.2;
      return a;
    }

    function outclasses(f, e) {
      return rating(f.n) > rating(e.n) * GEAR_EDGE;
    }

    function ignoring(f, e) {
      return (f.ignore[e.id] || 0) > t;
    }
    function forget(a, b, secs) {
      a.ignore[b.id] = t + secs;
      b.ignore[a.id] = t + secs;
    }

    // Fight or flight.
    function chooseVs(f, e, attacked) {
      const hunted = e.goal && e.goal.kind === 'fight' && e.goal.id === f.id;
      const d = dist(f, e);
      // A truce doesn't survive bumping into each other.
      if (!attacked && !hunted && ((ignoring(f, e) && d > 8) || t < COUNTDOWN + 6)) return false;
      const o = odds(f, e);
      const a = aggression(f, e);
      const hp = hpPct(f);
      // Clearly better kitted out: no reason to run from this one.
      const geared = outclasses(f, e) && hp > 0.3 && o > 0.9;
      // Toe to toe, somebody has to blink: the stronger one swings, the weaker one backs off.
      const pointBlank = d < 6;
      const brave = (o * (0.5 + a) > 1.1 && hp > 0.35) || (geared && (attacked || hunted || pointBlank))
        || (pointBlank && o > 1.05 && hp > 0.5);
      const reach = f.n.style === 'melee' ? 22 : f.n.range + 6;
      if (brave && (attacked || hunted || d < reach)) {
        if (!f.goal || f.goal.kind !== 'fight' || f.goal.id !== e.id) {
          f.goal = { kind: 'fight', id: e.id, since: t, lastLand: t };
          f.lostSight = 0;
          if (!attacked && t - (f.lastSay || -99) > 6) {
            f.lastSay = t;
            say('engage', `${f.name} goes after ${e.name}.`, [f.id, e.id]);
          }
        }
        return true;
      }
      const danger = attacked || hunted || (d < 12 && o < 0.8) || (pointBlank && o < 1);
      if (danger) {
        flee(f, e);
        return true;
      }
      return false;
    }

    function flee(f, e) {
      if (f.goal && f.goal.kind === 'flee' && f.goal.id === e.id) return;
      let dx = f.x - e.x;
      let dy = f.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      // Lean the run toward the forest, where it is easier to vanish.
      const fs = sectorAngle(map, 'forest');
      const fx = Math.cos(fs.mid) * (MEADOW + 40) - f.x;
      const fy = Math.sin(fs.mid) * (MEADOW + 40) - f.y;
      const fl = Math.hypot(fx, fy) || 1;
      if (fl < 120) {
        dx = dx * 0.7 + (fx / fl) * 0.3;
        dy = dy * 0.7 + (fy / fl) * 0.3;
      }
      const target = freeSpot(fleeTarget(f, dx, dy, 45));
      f.goal = { kind: 'flee', id: e.id, x: target.x, y: target.y, since: t, unseen: 0 };
      if (t - (f.lastSay || -99) > 8) {
        f.lastSay = t;
        say('flee', `${f.name} runs from ${e.name}.`, [f.id, e.id]);
      }
    }

    function availableCrate(c) {
      return c.appearAt <= t && c.openedAt == null && (!c.claimedBy || c.claimedBy === null);
    }
    // A drop still on its way down: worth running for, not yet worth opening.
    function incomingDrop(c) {
      return c.kind === 'drop' && c.appearAt > t && c.appearAt - t < 12 && c.openedAt == null && !c.claimedBy;
    }

    // Running isn't working: each hit it takes in the back is a chance it turns around.
    function turnsToFight(f, e, g) {
      if (!g.lastHit || g.lastHit === g.rolledAt || t - g.since < 1.5) return false;
      g.rolledAt = g.lastHit;
      if (!(e.goal && e.goal.kind === 'fight' && e.goal.id === f.id)) return false;
      const o = odds(f, e);
      let p = 0.03 + f.bold * 0.12 + Math.min(0.18, g.hits * 0.05);
      if (o > 0.75) p += 0.1;
      if (hpPct(e) < 0.4) p += 0.1;
      if (canProtect(f, e.n.style) && f.pray > 5) p += 0.06;
      if (outclasses(f, e)) p += 0.35;
      if (hpPct(f) < 0.2 && o < 0.5) p *= 0.5;
      if (rand() >= p) return false;
      f.goal = { kind: 'fight', id: e.id, since: t, lastLand: t, stand: true };
      f.lostSight = 0;
      f.lastSay = t;
      say('turn', `${f.name} turns and fights ${e.name}!`, [f.id, e.id]);
      return true;
    }

    // ---- Hiding ----
    // A spot to crouch near f, free of anyone else and of the fog for a while, away from `from` if given.
    function findCover(f, from, maxD) {
      let best = null;
      let bs = Infinity;
      for (const c of map.covers) {
        const d = Math.hypot(c.x - f.x, c.y - f.y);
        if (d > maxD || !safeFor(c.x, c.y, 35, 4)) continue;
        if (F.some((o) => o !== f && o.alive && Math.hypot(o.x - c.x, o.y - c.y) < 4)) continue;
        let score = d;
        if (from) {
          const away = Math.hypot(c.x - from.x, c.y - from.y) - dist(f, from);
          if (away < 0) continue;
          score -= away * 0.6;
          if (!sightBlockers.some((o) => blocks(o, from.x, from.y, c.x, c.y))) score += 6;
        }
        if (score < bs) {
          bs = score;
          best = c;
        }
      }
      return best;
    }
    function startHide(f, c, why, from) {
      const secs = why === 'heal' ? 60 : why === 'camp' ? 35 + rand() * 30 : 12 + rand() * 14;
      f.goal = { kind: 'hide', x: c.x, y: c.y, since: t, until: t + secs, why };
      const text = {
        duck: () => `${f.name} ducks out of sight of ${from.name}.`,
        spot: () => `${f.name} crouches out of sight as ${from.name} comes near.`,
        heal: () => `${f.name} hides away to patch up.`,
        camp: () => `${f.name} crouches in ${BIOME_NAME[biomeAt(map, c.x, c.y)]} and waits.`,
      }[why]();
      if (t - (f.lastSay || -99) > 5) {
        f.lastSay = t;
        say('hide', text, from ? [f.id, from.id] : [f.id]);
      }
    }
    // Seen somebody first, and they haven't seen it: the sly ones crouch rather than show themselves.
    function maybeHide(f, e) {
      if (t < COUNTDOWN + 8 || (f.nextHide || 0) > t) return false;
      // Seeing each other is mutual out in the open; what matters is who's paying attention to whom.
      if (e.goal && e.goal.id === f.id) return false;
      if (dist(f, e) < 14) return false;
      if (odds(f, e) > 1.6 && f.sly < 0.6) return false;
      if (rand() > f.sly * 0.45) return false;
      const c = findCover(f, e, 14);
      if (!c) return false;
      startHide(f, c, 'spot', e);
      return true;
    }
    // Someone wanders close to a hidden spoop without seeing it: maybe jump them.
    function pounce(f, e, g) {
      if (e.goal && e.goal.id === f.id) return false;
      if (dist(f, e) > (f.n.style === 'melee' ? 20 : f.n.range - 2)) return false;
      if (hpPct(f) < (g.why === 'heal' ? 0.6 : 0.35)) return false;
      const o = odds(f, e) * 1.4;
      const keen = o * (0.5 + f.bold + f.sly * 0.3) > 1 || (hpPct(e) < 0.35 && o > 0.6);
      if (!keen || rand() > 0.35 + f.sly * 0.4) return false;
      f.goal = { kind: 'fight', id: e.id, since: t, lastLand: t, ambush: true };
      f.lostSight = 0;
      f.lastSay = t;
      if (dist(f, e) > f.n.range + 0.6) say('sneak', `${f.name} creeps out of hiding toward ${e.name}.`, [f.id, e.id]);
      return true;
    }

    function think(f) {
      decide(f);
      if (f.alive) prayFor(f);
    }

    function decide(f) {
      const others = F.filter((o) => o !== f && o.alive);
      const seen = others.filter((o) => canSee(f, o)).sort((a, b) => dist(f, a) - dist(f, b));
      crates.forEach((c) => {
        if (c.appearAt <= t && dist(f, c) <= SIGHT[biomeOf(f)] * 0.9) f.knownCrates.add(c.id);
      });
      // One look per trap: spotted it or didn't.
      traps.forEach((tr) => {
        if (tr.triggeredAt != null || f.knownTraps.has(tr.id) || f.missedTraps.has(tr.id)) return;
        if (dist(f, tr) > 6) return;
        if (rand() < 0.3 + f.levels.thieving / 300) f.knownTraps.add(tr.id);
        else f.missedTraps.add(tr.id);
      });

      const g = f.goal;
      // Whatever else it's up to, ground about to be swallowed gets left first.
      if (!(g && (g.kind === 'fight' || g.kind === 'flee')) && !safeFor(f.x, f.y, 5, 1) && headIn(f)) return;
      if (g && g.kind === 'fight') {
        const e = byId.get(g.id);
        if (!e || !e.alive) f.goal = null;
        else {
          const sees = canSee(f, e) || dist(f, e) < 12;
          f.lostSight = sees ? 0 : f.lostSight + THINK;
          if (f.lostSight >= 3) {
            say('lost', `${f.name} loses ${e.name} in ${BIOME_NAME[biomeOf(e)]}.`, [f.id, e.id]);
            forget(f, e, 30);
            f.goal = null;
          } else if (t - g.lastLand > 16 && dist(f, e) > f.n.range + 4) {
            say('lost', `${f.name} gives up chasing ${e.name}.`, [f.id, e.id]);
            forget(f, e, 30);
            f.goal = null;
          } else if (alive().length > 2 && dist(f, e) > f.n.range && !safeFor(e.x, e.y, 2, -4) && safeFor(f.x, f.y, 4, 2)) {
            say('lost', `${f.name} leaves ${e.name} to the fog.`, [f.id, e.id]);
            forget(f, e, 15);
            f.goal = null;
          } else {
            const o = odds(f, e);
            const hp = hpPct(f);
            // Once it has turned to fight, it sees it through unless it's about to die anyway.
            const scared = g.stand || (outclasses(f, e) && o > 0.8)
              ? hp < 0.18 && o < 0.5 && t - g.since > 6
              : (o < 0.55 - f.bold * 0.25 && hp < 0.7) || (hp < 0.12 + (1 - f.bold) * 0.18 && o < 1.25);
            if (scared && !(alive().length === 2 && !insideRing(f.x, f.y, t + 10))) flee(f, e);
            return;
          }
        }
      }
      if (g && g.kind === 'flee') {
        const e = byId.get(g.id);
        if (!e || !e.alive) f.goal = null;
        else if (turnsToFight(f, e, g)) return;
        else {
          g.unseen = canSee(f, e) ? 0 : g.unseen + THINK;
          // Out of sight for a moment: the sly ones duck into cover instead of running on.
          if (g.unseen > 0 && g.unseen < 2.5 && dist(f, e) > 14 && rand() < 0.2 + f.sly * 0.5) {
            const c = findCover(f, e, 12);
            if (c) {
              startHide(f, c, 'duck', e);
              return;
            }
          }
          if (g.unseen >= 2.5 || t - g.since > 25) {
            if (g.unseen >= 2.5) say('escape', `${f.name} gets away from ${e.name} in ${BIOME_NAME[biomeOf(f)]}.`, [f.id, e.id]);
            forget(f, e, 25);
            if (e.goal && e.goal.kind === 'fight' && e.goal.id === f.id && g.unseen >= 2.5) e.goal = null;
            f.goal = null;
          } else {
            if (dist(f, g) < 4 || !safeSpot(f, g.x, g.y, 2)) {
              const p = freeSpot(fleeTarget(f, f.x - e.x, f.y - e.y, Math.max(20, dist(f, e) * 1.5)));
              g.x = p.x;
              g.y = p.y;
            }
            return;
          }
        }
      }

      // Crouched in cover: stay put, let them walk past, or jump the one that comes too close.
      if (g && g.kind === 'hide') {
        if (t > g.until || !safeFor(g.x, g.y, 12, 3) || (g.why === 'heal' && hpPct(f) > 0.85)) {
          f.goal = null;
          f.nextHide = t + 20;
        } else {
          const settled = Math.hypot(g.x - f.x, g.y - f.y) < 1.2;
          for (const e of seen) {
            const onMe = e.goal && (e.goal.kind === 'fight' || e.goal.kind === 'flee') && e.goal.id === f.id;
            // Seen on the way there doesn't count; spotted while crouched does.
            if (onMe || (f.flag && canSee(e, f))) {
              f.goal = null;
              f.nextHide = t + 15;
              break;
            }
            if (settled && pounce(f, e, g)) return;
          }
          if (f.goal) return;
        }
      }

      // Somebody in view: fight or flight, or for the sly, out of sight before they look this way.
      for (const e of seen.slice(0, 3)) {
        if (maybeHide(f, e)) return;
        if (chooseVs(f, e, false)) return;
      }

      // The fog is coming.
      if (headIn(f)) return;

      if (g && g.kind === 'body') {
        const pile = piles.find((p) => p.id === g.id);
        if (pile && pile.lootedBy.indexOf(f.id) < 0 && safeSpot(f, pile.x, pile.y, BODY_TIME + 2)) return;
        f.goal = null;
      }
      if (g && (g.kind === 'crate' || g.kind === 'go' || g.kind === 'rest') && !needsRethink(f, g)) return;

      // Hurt and alone: lie low until healed, somewhere the fog won't reach for a while.
      if (hpPct(f) < 0.45) {
        if (!safeFor(f.x, f.y, 35, 6)) {
          const p = freeSpot(pullInside(f.x, f.y, t + 50, Math.max(8, ringRadius(t + 50) * 0.3)));
          f.goal = { kind: 'go', x: p.x, y: p.y, why: 'fog' };
          return;
        }
        const c = rand() < 0.45 + f.sly * 0.5 ? findCover(f, null, 30) : null;
        if (c) startHide(f, c, 'heal');
        else f.goal = { kind: 'rest', since: t };
        return;
      }

      // Loot something.
      const known = crates.filter((c) => f.knownCrates.has(c.id) && (availableCrate(c) || incomingDrop(c)));
      let pick = null;
      let best = Infinity;
      known.forEach((c) => {
        // Not worth a walk into ground the fog takes before it's open.
        if (!safeSpot(f, c.x, c.y, LOOT_TIME + 6 + Math.max(0, c.appearAt - t), 2)) return;
        let cost = dist(f, c);
        if (c.kind === 'middle' || c.kind === 'feast') {
          // The middle is where the trouble is.
          const crowd = others.filter((o) => dist(o, c) < 25).length;
          cost += crowd * (40 - f.bold * 30) - f.greed * 25;
        }
        if (c.kind === 'drop') {
          // The greedy and the bold go for it; the timid stay away once anyone else is headed there.
          const crowd = others.filter((o) => dist(o, c) < 30 || (o.goal && o.goal.kind === 'crate' && o.goal.id === c.id)).length;
          cost += crowd * (20 - f.bold * 40) - DROP_PULL[c.drop] * (0.3 + f.greed * 0.5 + f.bold * 0.4);
          if (f.bold + f.greed < 0.7 && crowd) cost += 120;
        }
        if (cost < best && dist(f, c) < (c.kind === 'drop' ? 260 : 150)) {
          best = cost;
          pick = c;
        }
      });
      // Bodies nearby with something worth taking.
      piles.forEach((p) => {
        if (p.lootedBy.indexOf(f.id) >= 0 || dist(f, p) > 40 || !safeSpot(f, p.x, p.y, BODY_TIME + 6, 2)) return;
        const cost = dist(f, p) - 10;
        if (cost < best) {
          best = cost;
          pick = { body: p };
        }
      });
      if (pick && pick.body) {
        f.goal = { kind: 'body', id: pick.body.id };
        return;
      }
      if (pick && (best < 140 || pick.kind === 'drop')) {
        f.goal = { kind: 'crate', id: pick.id };
        return;
      }

      // Late on, the bold ones go hunting. Everyone hears the cannons.
      const left = alive().length;
      if ((t > 330 || left <= 3) && f.bold > 0.45 && others.length) {
        const prey = others.slice().sort((a, b) => dist(f, a) - dist(f, b))[0];
        const p = freeSpot(pullInside(prey.x + (rand() - 0.5) * 20, prey.y + (rand() - 0.5) * 20, t + 30, 6));
        f.goal = { kind: 'go', x: p.x, y: p.y, why: 'hunt', until: t + 12 };
        return;
      }
      // The sly ones would rather crouch somewhere and let the others come to them.
      const camp = f.sly > 0.5 && t > COUNTDOWN + 40 && (f.nextHide || 0) < t && rand() < (left <= 4 ? 0.5 : 0.22) * f.sly;
      const spot = camp ? findCover(f, null, 40) : null;
      if (spot) {
        startHide(f, spot, 'camp');
        return;
      }
      const w = wander(f);
      f.goal = { kind: 'go', x: w.x, y: w.y, why: 'explore', until: t + 45 };
    }

    function needsRethink(f, g) {
      if (g.kind === 'crate') {
        const c = crates.find((k) => k.id === g.id);
        return !c || !availableCrate(c) && !incomingDrop(c) && c.claimedBy !== f.id || !safeSpot(f, c.x, c.y, LOOT_TIME + 2);
      }
      if (g.kind === 'rest') return hpPct(f) > 0.85 || t - g.since > 60 || !safeFor(f.x, f.y, 20, 4);
      if (g.kind === 'go') return dist(f, g) < 3 || (g.until && t > g.until) || !insideRing(g.x, g.y, t + 20) || !safeSpot(f, g.x, g.y, 4);
      return false;
    }

    function moveToward(f, tx, ty, dt, mul) {
      // Not getting anywhere for a couple of seconds: step off to one side and try again.
      if (!f.prog || t - f.prog.call > 0.35) f.prog = { t, x: f.x, y: f.y, call: t };
      f.prog.call = t;
      if (t - f.prog.t > 2) {
        if (Math.hypot(f.x - f.prog.x, f.y - f.prog.y) < 1.2 && Math.hypot(tx - f.x, ty - f.y) > 3) {
          const a = Math.atan2(ty - f.y, tx - f.x) + (rand() < 0.5 ? 1 : -1) * (Math.PI / 2 + rand() * 0.5);
          f.detour = { x: f.x + Math.cos(a) * 10, y: f.y + Math.sin(a) * 10, until: t + 1.8 };
        }
        f.prog = { t, x: f.x, y: f.y, call: t };
      }
      if (f.detour && t < f.detour.until) {
        tx = f.detour.x;
        ty = f.detour.y;
      }
      const dx = tx - f.x;
      const dy = ty - f.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.05) return false;
      let ux = dx / d;
      let uy = dy / d;
      let px = 0;
      let py = 0;
      nearObstacles(f.x, f.y).forEach((o) => {
        if (o.shape) {
          // Walls and houses: slide along the face, keeping to one side until clear of it.
          const q = closestOn(o, f.x, f.y);
          let vx = f.x - q.x;
          let vy = f.y - q.y;
          let od = Math.hypot(vx, vy);
          if (q.inside || od < 1e-3) {
            vx = f.x - o.x;
            vy = f.y - o.y;
            od = Math.hypot(vx, vy) || 0.01;
          }
          const surf = od - q.r;
          if (surf > 3) return;
          const nx = vx / od;
          const ny = vy / od;
          const push = (3 - Math.max(0, surf)) / 3;
          const into = ux * nx + uy * ny;
          if (into < 0) {
            ux -= nx * into * Math.min(1, push * 1.4);
            uy -= ny * into * Math.min(1, push * 1.4);
          }
          const tnx = -ny;
          const tny = nx;
          let side;
          if (f.slide && f.slide.o === o && t < f.slide.until) side = f.slide.side;
          else {
            const along = ux * tnx + uy * tny;
            const toGoal = (tx - q.x) * tnx + (ty - q.y) * tny;
            side = (Math.abs(along) > 0.1 ? along : toGoal) >= 0 ? 1 : -1;
          }
          f.slide = { o, side, until: t + 1.2 };
          if (into < 0.2) {
            px += tnx * side * push * 1.1;
            py += tny * side * push * 1.1;
          }
          px += nx * push * 0.5;
          py += ny * push * 0.5;
          return;
        }
        const vx = f.x - o.x;
        const vy = f.y - o.y;
        const od = Math.hypot(vx, vy) || 0.01;
        const reach = o.r + 2.6;
        if (od > reach) return;
        const push = (reach - od) / 2.6;
        px += (vx / od) * push * 1.2;
        py += (vy / od) * push * 1.2;
        // Slide around the side nearer the way it's going.
        const side = vx * uy - vy * ux > 0 ? 1 : -1;
        px += -uy * side * push * -1;
        py += ux * side * push * -1;
      });
      traps.forEach((tr) => {
        if (tr.triggeredAt != null || !f.knownTraps.has(tr.id)) return;
        const vx = f.x - tr.x;
        const vy = f.y - tr.y;
        const od = Math.hypot(vx, vy) || 0.01;
        if (od > 4) return;
        px += (vx / od) * (4 - od) / 2;
        py += (vy / od) * (4 - od) / 2;
      });
      ux += px;
      uy += py;
      const ul = Math.hypot(ux, uy) || 1;
      ux /= ul;
      uy /= ul;
      const b = biomeOf(f);
      let speed = f.speed * SPEED[b] * (mul || 1);
      if (b === 'swamp' && poolAt(map, f.x, f.y)) speed *= 0.65;
      if (hpPct(f) < 0.3) speed *= 0.9;
      const step = Math.min(d, speed * dt);
      f.x += ux * step;
      f.y += uy * step;
      nearObstacles(f.x, f.y).forEach((o) => pushOut(o, f, 0.9));
      clampMap(f);
      f.face = Math.atan2(uy, ux);
      return true;
    }

    // Nobody stands inside anybody else.
    function separate() {
      const live = alive();
      for (let i = 0; i < live.length; i++) {
        for (let j = i + 1; j < live.length; j++) {
          const a = live[i];
          const b = live[j];
          const d = dist(a, b);
          if (d > 0 && d < 2.4) {
            const push = (2.4 - d) / 2;
            const ux = (a.x - b.x) / d;
            const uy = (a.y - b.y) / d;
            if (!a.busy) { a.x += ux * push; a.y += uy * push; }
            if (!b.busy) { b.x -= ux * push; b.y -= uy * push; }
          }
        }
      }
    }

    function act(f, dt) {
      const g = f.goal;
      f.flag = '';
      if (!g) return;
      if (g.kind === 'fight') {
        const e = byId.get(g.id);
        if (!e || !e.alive) return;
        const d = dist(f, e);
        const n = f.n;
        const nudge = fogNudge(f);
        // Creeping up on someone: low and slow until they notice or it lands the first blow.
        if (g.ambush && e.goal && (e.goal.kind === 'fight' || e.goal.kind === 'flee') && e.goal.id === f.id) g.ambush = false;
        if (g.ambush) f.flag = 'sneak';
        if (n.style === 'melee') {
          if (d > 3.4) moveToward(f, e.x, e.y, dt, g.ambush ? 0.8 : 1);
          else if (nudge && d < n.range - 0.8) moveToward(f, nudge.x, nudge.y, dt, 0.5);
        } else if (d > n.range - 2) moveToward(f, e.x, e.y, dt);
        else if (d < 8 && e.n.style === 'melee') {
          const a = nudge ? fleeTarget(f, f.x - e.x, f.y - e.y, 8) : { x: f.x + (f.x - e.x), y: f.y + (f.y - e.y) };
          moveToward(f, a.x, a.y, dt, 0.55);
        } else if (nudge) moveToward(f, nudge.x, nudge.y, dt, 0.6);
        f.face = Math.atan2(e.y - f.y, e.x - f.x);
        if (f.cd <= 0 && dist(f, e) <= n.range + 0.6) {
          g.lastLand = t;
          attack(f, e);
        }
        return;
      }
      if (g.kind === 'flee') {
        moveToward(f, g.x, g.y, dt);
        return;
      }
      if (g.kind === 'rest') {
        f.flag = 'rest';
        return;
      }
      if (g.kind === 'hide') {
        const d = Math.hypot(g.x - f.x, g.y - f.y);
        if (d > 1) {
          if (d < 8) f.flag = 'sneak';
          moveToward(f, g.x, g.y, dt, d < 8 ? 0.7 : 1);
        } else f.flag = 'hide';
        return;
      }
      if (g.kind === 'go') {
        moveToward(f, g.x, g.y, dt);
        return;
      }
      if (g.kind === 'crate') {
        const c = crates.find((k) => k.id === g.id);
        if (!c) return;
        if (dist(f, c) > 1.9) {
          moveToward(f, c.x, c.y, dt);
          return;
        }
        if (availableCrate(c)) {
          c.claimedBy = f.id;
          c.startAt = round2(t);
          f.busy = { kind: 'loot', until: t + LOOT_TIME, crate: c };
          f.face = Math.atan2(c.y - f.y, c.x - f.x);
        } else if (!incomingDrop(c)) f.goal = null;
        return;
      }
      if (g.kind === 'body') {
        const p = piles.find((k) => k.id === g.id);
        if (!p || p.lootedBy.indexOf(f.id) >= 0) {
          f.goal = null;
          return;
        }
        if (dist(f, p) > 2.2) {
          moveToward(f, p.x, p.y, dt);
          return;
        }
        f.busy = { kind: 'body', until: t + BODY_TIME, pile: p };
        f.face = Math.atan2(p.y - f.y, p.x - f.x);
      }
    }

    function finishBusy(f) {
      const b = f.busy;
      f.busy = null;
      if (b.kind === 'loot') {
        const c = b.crate;
        c.openedAt = round2(t);
        c.by = f.id;
        if (c.kind === 'drop') {
          const item = rollDrop(rand, c.drop, f.pref);
          c.item = item;
          c.kept = equip(f, item);
          const label = withArticle(itemLabel(item));
          const where = BIOME_NAME[c.biome] || BIOME_NAME[biomeOf(f)];
          if (c.kept) say('drop', `${f.name} cracks open the ${DROP_NAME[c.drop]} in ${where}: ${label}!`, [f.id], { crate: c.id, item: itemLabel(item) });
          else say('drop', `${f.name} cracks open the ${DROP_NAME[c.drop]} in ${where} and leaves ${label}.`, [f.id], { crate: c.id, item: itemLabel(item) });
          f.goal = null;
          return;
        }
        if (rand() < POTION_CHANCE) {
          c.item = { slot: null, potion: true, name: 'prayer potion(4)', quality: 'standard' };
          c.kept = true;
          f.doses += 4;
          say('loot', `${f.name} pulls out a prayer potion.`, [f.id], { crate: c.id, item: 'prayer potion(4)' });
          f.goal = null;
          return;
        }
        const item = rollItem(rand);
        c.item = item;
        const kept = equip(f, item);
        c.kept = kept;
        if (kept) say('loot', `${f.name} pulls out ${withArticle(itemLabel(item))}.`, [f.id], { crate: c.id, item: itemLabel(item) });
        else say('loot', `${f.name} finds ${withArticle(itemLabel(item))} and leaves it.`, [f.id], { crate: c.id, item: itemLabel(item), minor: true });
        f.goal = null;
      } else if (b.kind === 'body') {
        const p = b.pile;
        p.lootedBy.push(f.id);
        const took = p.items.filter((it) => equip(f, it)).map((it) => withArticle(itemLabel(it)));
        if (p.doses) {
          f.doses += p.doses;
          took.push(p.doses === 1 ? 'a dose of prayer potion' : `${p.doses} doses of prayer potion`);
          p.doses = 0;
        }
        const dead = byId.get(p.of);
        if (took.length) say('loot', `${f.name} takes ${took.join(', ')} from ${dead.name}.`, [f.id, p.of]);
        f.goal = null;
      }
    }

    function checkTraps(f) {
      for (const tr of traps) {
        if (tr.triggeredAt != null) continue;
        if (Math.hypot(f.x - tr.x, f.y - tr.y) > 1.4) continue;
        if (f.knownTraps.has(tr.id)) continue;
        const spec = TRAPS[tr.biome];
        tr.triggeredAt = round2(t);
        tr.by = f.id;
        f.busy = { kind: 'stuck', until: t + spec.stuck };
        say('trap', `${f.name} steps into ${spec.noun}!`, [f.id], { trap: tr.id });
        const amount = spec.dmg[0] + Math.floor(rand() * (spec.dmg[1] + 1));
        hurt(f, amount, 'trap', 'trap', spec.noun);
        return;
      }
    }

    function record(f, force) {
      const tr = tracks[F.indexOf(f)].pts;
      const last = tr[tr.length - 1];
      const flag = f.alive ? (f.busy ? (f.busy.kind === 'stuck' ? 'stuck' : 'loot') : f.flag) : '';
      const target = f.goal && f.goal.kind === 'fight' ? f.goal.id : null;
      if (!force && last && t - last[0] < TRACK_EVERY - 1e-6 && last[4] === flag && last[3] === target) return;
      tr.push([round2(t), round2(f.x), round2(f.y), target, flag, round2(f.face), Math.max(0, f.hp), round1(f.pray)]);
    }

    // Who goes for the middle, who grabs and goes, and who just runs.
    function planStart() {
      const ranked = F.slice().sort((a, b) => b.combat - a.combat);
      F.forEach((f) => {
        const rank = 1 - ranked.indexOf(f) / Math.max(1, F.length - 1);
        f.rushScore = f.bold * 0.7 + f.greed * 0.5 + rank * 0.3 + rand() * 0.35;
      });
      const order = F.slice().sort((a, b) => b.rushScore - a.rushScore);
      const rushers = Math.max(2, Math.round(F.length * 0.5));
      order.forEach((f, i) => {
        if (i < rushers) {
          f.plan = 'rush';
          const c = crates.filter((k) => k.kind === 'middle').sort((a, b) => dist(f, a) - dist(f, b))[Math.floor(rand() * 3)];
          f.goal = { kind: 'crate', id: c.id };
        } else if (f.bold > 0.35 && rand() < 0.6) {
          f.plan = 'grab';
          const c = crates.filter((k) => k.kind === 'near').sort((a, b) => dist(f, a) - dist(f, b))[0];
          if (c) {
            f.knownCrates.add(c.id);
            f.goal = { kind: 'crate', id: c.id };
          }
        } else {
          f.plan = 'run';
          const w = wander(f, f.fav);
          f.goal = { kind: 'go', x: w.x, y: w.y, why: 'explore', until: t + 60 };
        }
      });
      const run = F.filter((f) => f.plan === 'run').map((f) => f.name);
      const rush = F.filter((f) => f.plan === 'rush').length;
      say('start', `GO! ${rush} spoops sprint for the crates.` + (run.length ? ` ${run.slice(0, 3).join(', ')}${run.length > 3 ? ' and others' : ''} run for the trees.` : ''), []);
    }

    let endAt = null;
    let saidRing = { warn: false, start: false, feastWarn: false, feast: false, second: false, final: false };
    const dropSaid = DROPS.map(() => ({}));
    F.forEach((f) => record(f, true));
    for (t = STEP; t <= MAX_T + 1e-6; t = round2(t + STEP)) {
      if (t < COUNTDOWN) {
        if (Math.abs(t - Math.round(t)) < 1e-6) F.forEach((f) => record(f, true));
        continue;
      }
      if (Math.abs(t - COUNTDOWN) < 1e-6) planStart();

      if (!saidRing.warn && t >= 210) { saidRing.warn = true; say('fog', 'The fog starts closing in 30 seconds.', []); }
      if (!saidRing.start && t >= 240) { saidRing.start = true; say('fog', 'The fog is closing in.', []); }
      if (!saidRing.feastWarn && t >= FEAST_AT - 30) { saidRing.feastWarn = true; say('feast', 'Supply crates drop into the middle in 30 seconds.', []); }
      if (!saidRing.feast && t >= FEAST_AT) {
        saidRing.feast = true;
        say('feast', 'Supply crates have landed in the middle!', []);
        F.forEach((f) => crates.forEach((c) => { if (c.kind === 'feast') f.knownCrates.add(c.id); }));
      }
      if (!saidRing.second && t >= 480) { saidRing.second = true; say('fog', 'The fog moves again.', []); }
      if (!saidRing.final && t >= 585) { saidRing.final = true; say('fog', 'The fog collapses on the last ones standing.', []); }
      DROPS.forEach((d, i) => {
        const said = dropSaid[i];
        const wave = crates.filter((c) => c.kind === 'drop' && c.drop === d.tier);
        if (!wave.length) return;
        const what = wave.length === 1 ? 'a ' + DROP_NAME[d.tier] : wave.length + ' ' + DROP_NAME[d.tier] + 's';
        const where = listOf(wave.map((c) => BIOME_NAME[c.biome]).filter((b, k, all) => all.indexOf(b) === k));
        if (!said.warn && t >= d.at - DROP_WARN) {
          said.warn = true;
          say('drop', `A supply drop is incoming: ${what}.`, [], { drop: d.tier });
        }
        if (!said.open && t >= d.at) {
          said.open = true;
          say('drop', `Parachutes open high over ${where}. ${what[0].toUpperCase() + what.slice(1)} drifting down.`, [], { drop: d.tier });
          F.forEach((f) => {
            wave.forEach((c) => f.knownCrates.add(c.id));
            if (f.alive && f.goal && f.goal.kind === 'go' && f.goal.why === 'explore') f.goal = null;
          });
        }
        if (!said.land && t >= d.at + DROP_FALL) {
          said.land = true;
          say('drop', `${wave.length === 1 ? 'The ' + DROP_NAME[d.tier] + ' has' : 'The ' + DROP_NAME[d.tier] + 's have'} landed in ${where}!`, [], { drop: d.tier });
        }
      });

      const live = alive();
      for (const f of live) {
        if (!f.alive) continue;
        f.cd -= STEP;
        // Out of the fight for a while: patch up a little. Resting heals faster.
        if (t - f.lastHurt > 8 && t - f.lastFight > 8 && f.hp < f.maxHp) {
          f.regenAcc += STEP / (f.goal && (f.goal.kind === 'rest' || f.flag === 'hide') ? 1.5 : 4);
          if (f.regenAcc >= 1) {
            f.regenAcc -= 1;
            f.hp = Math.min(f.maxHp, f.hp + 1);
          }
        }
        if (!insideRing(f.x, f.y, t)) {
          f.zoneAcc += STEP;
          if (f.zoneAcc >= 1) {
            f.zoneAcc -= 1;
            hurt(f, ringDamage(t), 'zone', 'zone', 'the fog');
            if (!f.alive) continue;
          }
        } else f.zoneAcc = 0;

        if (f.protect || f.boost) {
          f.pray -= STEP * ((f.protect ? PROTECT_DRAIN : 0) + (f.boost ? BOOST_DRAIN : 0));
          if (f.pray <= 0) {
            f.pray = 0;
            setPrayer(f, null, null);
            say('pray', `${f.name} runs out of prayer points.`, [f.id]);
          }
        } else if (f.goal && (f.goal.kind === 'rest' || f.flag === 'hide') && f.pray < f.maxPray) {
          f.pray = Math.min(f.maxPray, f.pray + STEP / 5);
        }

        if (f.busy) {
          if (t >= f.busy.until - 1e-6) finishBusy(f);
          else continue;
        }
        if (t >= f.nextThink - 1e-6) {
          f.nextThink = t + THINK;
          think(f);
        }
        act(f, STEP);
        if (f.alive && !f.busy) checkTraps(f);
      }
      separate();
      F.forEach((f) => {
        if (f.alive || !f.recordedDeath) {
          record(f, !f.alive);
          if (!f.alive) f.recordedDeath = true;
        }
      });
      if (endAt == null && alive().length <= 1) endAt = Math.min(MAX_T, t + 4);
      if (endAt != null && t >= endAt) break;
    }
    const duration = round1(Math.min(MAX_T, endAt != null ? endAt : t));

    const survivors = alive();
    let winner;
    if (survivors.length === 1) winner = survivors[0];
    else if (survivors.length > 1) winner = survivors.slice().sort((a, b) => hpPct(b) - hpPct(a) || b.kills - a.kills)[0];
    else {
      const last = deaths[deaths.length - 1];
      winner = byId.get(last.id);
    }
    if (survivors.length > 1) say('win', `Time! ${winner.name} wins on health.`, [winner.id]);
    else say('win', `${winner.name} is the last spoop standing!`, [winner.id]);

    const deathOrder = deaths.map((d) => d.id).reverse();
    const standings = [winner.id]
      .concat(survivors.filter((f) => f !== winner).sort((a, b) => hpPct(b) - hpPct(a)).map((f) => f.id))
      .concat(deathOrder.filter((id) => id !== winner.id));

    return {
      seed,
      duration,
      countdown: COUNTDOWN,
      map: { R, meadow: MEADOW, rot: map.rot, noise: map.noise, sectors: map.sectors, ring: map.ring, pedestals: map.pedestals, obstacles: map.obstacles },
      fighters: F.map((f) => ({ id: f.id, name: f.name, owner: f.owner, style: f.pref, maxHp: f.maxHp, combat: f.combat, levels: f.levels, plan: f.plan, kills: f.kills, damage: f.dmg, maxPray: f.maxPray, equipped: {} })),
      tracks,
      hits,
      prayers,
      deaths,
      gear,
      crates: crates.map((c) => ({ id: c.id, x: c.x, y: c.y, kind: c.kind, biome: c.biome, appearAt: c.appearAt, face: c.face, startAt: c.startAt, openedAt: c.openedAt, by: c.by, item: c.item, kept: !!c.kept, drop: c.drop || null, fallAt: c.fallAt != null ? c.fallAt : null })),
      traps: traps.map((tr) => ({ id: tr.id, x: tr.x, y: tr.y, kind: tr.kind, biome: tr.biome, triggeredAt: tr.triggeredAt, by: tr.by })),
      feed,
      winner: winner.id,
      standings,
    };
  }

  return { simulate, fakeRoster, biomeAt, poolAt, ringRadius, itemLabel, PRAYER_NAME, R, MEADOW, COUNTDOWN, MAX_T, DROPS, DROP_FALL, DROP_NAME };
});
