// The hunger games map in the raid3d look: flat-shaded Lambert, chunky low-poly props.
// Positions come from the game in sim units. K turns them into world units, same as the arena.
import * as THREE from 'three';

export const K = 0.25;
const SIM = window.SpoopHunger;

const GROUND = {
  meadow: ['#6a9a3a', '#5b8832'],
  forest: ['#3f6a26', '#35591f'],
  swamp: ['#55623a', '#47522f'],
  ruins: ['#7d8664', '#6c7356'],
  desert: ['#d8c08a', '#c9ad72'],
};
const POOL = '#3b4628';
const ROCK = ['#7a756c', '#8b867c', '#5e5a52'];
const SNOW = '#e8eef2';

function lattice(seed, ix, iy) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(seed, x, y) {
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
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const matCache = new Map();
function lambert(color, opts) {
  const key = color + JSON.stringify(opts || {});
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial(Object.assign({ color, flatShading: true }, opts || {})));
  return matCache.get(key);
}

// Seconds after opening until a crate has fully faded off the map.
export const CRATE_GONE = 5;

export function buildMap(game) {
  const map = game.map;
  const R = map.R;
  const group = new THREE.Group();
  const seed = map.noise;
  const r = rng(seed ^ 0x51f);

  // ---- Height: raw per biome, then blurred so the edges between biomes roll instead of step ----
  const SPAN = R + 46;
  const N = 168;
  const cell = (SPAN * 2) / N;
  const raw = new Float32Array((N + 1) * (N + 1));
  const biomes = new Array((N + 1) * (N + 1));
  const pools = new Uint8Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const x = -SPAN + i * cell;
      const y = -SPAN + j * cell;
      const d = Math.hypot(x, y);
      const k = j * (N + 1) + i;
      const b = d < R + 4 ? SIM.biomeAt(map, x, y) : 'edge';
      biomes[k] = b;
      let h = 0;
      if (b === 'meadow') h = 0.12 * noise(seed, x * 0.06, y * 0.06);
      else if (b === 'forest') h = 0.5 * noise(seed + 3, x * 0.05, y * 0.05);
      else if (b === 'swamp') {
        pools[k] = SIM.poolAt(map, x, y) ? 1 : 0;
        h = pools[k] ? -0.55 : 0.02 + 0.12 * noise(seed + 5, x * 0.1, y * 0.1);
      } else if (b === 'ruins') h = 1.3 * noise(seed + 7, x * 0.035, y * 0.035) + 0.2 * noise(seed + 8, x * 0.15, y * 0.15);
      else if (b === 'desert') h = 0.35 + 0.45 * Math.sin(x * 0.07 + noise(seed + 9, x * 0.02, y * 0.02) * 6) * noise(seed + 10, x * 0.03, y * 0.03);
      if (d > R - 10) {
        const out = Math.max(0, d - (R - 10));
        h += out * out * 0.012 + out * 0.05 + (out > 6 ? noise(seed + 11, x * 0.04, y * 0.04) * out * 0.12 : 0);
      }
      if (d < 12) h = 0.16;
      raw[k] = h;
    }
  }
  const height = new Float32Array(raw);
  for (let pass = 0; pass < 2; pass++) {
    const src = new Float32Array(height);
    for (let j = 1; j < N; j++) {
      for (let i = 1; i < N; i++) {
        const k = j * (N + 1) + i;
        height[k] = (src[k] * 4 + src[k - 1] + src[k + 1] + src[k - N - 1] + src[k + N + 1]) / 8;
      }
    }
  }

  function heightAt(x, y) {
    const fi = (x + SPAN) / cell;
    const fj = (y + SPAN) / cell;
    const i = Math.max(0, Math.min(N - 1, Math.floor(fi)));
    const j = Math.max(0, Math.min(N - 1, Math.floor(fj)));
    const u = Math.min(1, Math.max(0, fi - i));
    const v = Math.min(1, Math.max(0, fj - j));
    const k = j * (N + 1) + i;
    const a = height[k];
    const b = height[k + 1];
    const c = height[k + N + 1];
    const d = height[k + N + 2];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // ---- Ground ----
  const geo = new THREE.PlaneGeometry(SPAN * 2 * K, SPAN * 2 * K, N, N);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();
  for (let idx = 0; idx < pos.count; idx++) {
    const x = pos.getX(idx) / K;
    const y = pos.getZ(idx) / K;
    const i = Math.round((x + SPAN) / cell);
    const j = Math.round((y + SPAN) / cell);
    const k = j * (N + 1) + i;
    const h = height[k];
    pos.setY(idx, h);
    const b = biomes[k];
    const shade = noise(seed + 21, x * 0.2, y * 0.2);
    if (b === 'edge') {
      const top = h > 9 ? SNOW : ROCK[Math.floor(shade * 2.99)];
      col.set(h < 1.2 ? '#4f6e2e' : top);
    } else if (pools[k]) col.set(POOL);
    else {
      const pair = GROUND[b];
      col.set(pair[shade > 0.5 ? 0 : 1]);
    }
    if (Math.hypot(x, y) < 11.5) col.set(shade > 0.5 ? '#9b968a' : '#8d887c');
    col.offsetHSL(0, 0, (shade - 0.5) * 0.06);
    colors[idx * 3] = col.r;
    colors[idx * 3 + 1] = col.g;
    colors[idx * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = true;
  group.add(ground);

  // Swamp water sits just under the land, so only the pools show it.
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(R * K, 64).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#4d6b4a', transparent: true, opacity: 0.82, flatShading: true }),
  );
  water.position.y = -0.24;
  group.add(water);

  // ---- Props, instanced by part ----
  const parts = new Map();
  function part(name, geom, color) {
    if (!parts.has(name)) parts.set(name, { geom, color, mats: [] });
    return parts.get(name);
  }
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s3 = new THREE.Vector3();
  const p3 = new THREE.Vector3();
  let refs = null;
  function put(name, geom, color, x, y, z, sx, sy, sz, ry, rx, rz) {
    e.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    q.setFromEuler(e);
    p3.set(x, y, z);
    s3.set(sx, sy, sz);
    const p = part(name, geom, color);
    p.mats.push(new THREE.Matrix4().compose(p3, q, s3));
    if (refs) refs.push({ name, i: p.mats.length - 1 });
  }
  // Tall things that can stand between the camera and a spoop.
  const tall = [];
  const G = {
    trunk: new THREE.CylinderGeometry(0.5, 0.65, 1, 6),
    cone: new THREE.ConeGeometry(1, 1, 7),
    blob: new THREE.IcosahedronGeometry(1, 0),
    box: new THREE.BoxGeometry(1, 1, 1),
    rock: new THREE.DodecahedronGeometry(1, 0),
    pillar: new THREE.CylinderGeometry(0.5, 0.55, 1, 8),
    tuft: new THREE.ConeGeometry(0.5, 1, 4),
  };

  // ---- The big things: houses, walls, logs, ancient oaks, boulders ----
  // A point in a shape's own frame (sim units, along and across), out to world x/z.
  function local(o, along, across) {
    const c = Math.cos(o.rot);
    const s = Math.sin(o.rot);
    return [(o.x + along * c - across * s) * K, (o.y + along * s + across * c) * K];
  }
  // A row of blocks from a to b with a ragged top, sitting on the ground the whole way.
  function wallRun(name, color, ax, ay, bx, by, h, thick, ragged, seedish) {
    const len = Math.hypot(bx - ax, by - ay);
    const ang = Math.atan2(by - ay, bx - ax);
    const n = Math.max(1, Math.round(len / 4));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const sx = ax + (bx - ax) * u;
      const sy = ay + (by - ay) * u;
      const hh = h * (1 - ragged * ((Math.sin(seedish * 13.7 + i * 2.3) + 1) / 2));
      const gy = heightAt(sx, sy);
      put(name, G.box, color, sx * K, gy - 0.3 + (hh + 0.3) / 2, sy * K, (len / n) * K + 0.02, hh + 0.3, thick, -ang);
    }
  }
  function buildBig(o) {
    const y = heightAt(o.x, o.y);
    const ry = -o.rot;
    let top = y + 2;
    if (o.kind === 'cabin' || o.kind === 'ruin' || o.kind === 'stilthut' || o.kind === 'temple') {
      const W = o.hw;
      const D = o.hd;
      const corners = [[W, D], [W, -D], [-W, D], [-W, -D]].map(([a, b]) => heightAt(...local(o, a, b).map((v) => v / K)));
      const base = Math.min(y, ...corners) - 0.25;
      if (o.kind === 'cabin') {
        const H = 2.1;
        const wall = '#8a5a34';
        const wall2 = '#7a4e2c';
        const sideRun = (a1, b1, a2, b2, c) => {
          const p = local(o, a1, b1);
          const q = local(o, a2, b2);
          const mx = (p[0] + q[0]) / 2;
          const mz = (p[1] + q[1]) / 2;
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
          put('cabinwall', G.box, c, mx, base + H / 2, mz, len + 0.2, H, 0.22, -ang);
        };
        sideRun(-W, D, W, D, wall);
        sideRun(-W, -D, -W * 0.25, -D, wall);
        sideRun(W * 0.25, -D, W, -D, wall);
        sideRun(-W, -D, -W, D, wall2);
        sideRun(W, -D, W, D, wall2);
        const door = local(o, 0, -D);
        put('cabindoor', G.box, '#4a2e18', door[0], base + 0.75, door[1], W * 0.5 * K, 1.5, 0.18, ry);
        put('cabinbeam', G.box, '#5a3a22', door[0], base + 1.6, door[1], W * 0.5 * K + 0.25, 0.18, 0.26, ry);
        const rise = 1.1;
        const half = D * K;
        const slope = Math.atan2(rise, half);
        const span = Math.hypot(rise, half) + 0.25;
        [1, -1].forEach((side) => {
          const p = local(o, 0, side * D * 0.5);
          put('roof', G.box, '#6e3a26', p[0], base + H + rise / 2, p[1], W * 2 * K + 0.5, 0.16, span, ry, side * slope);
        });
        // Gable ends: a square turned on its corner, the bottom half lost inside the wall.
        [W, -W].forEach((a) => {
          const p = local(o, a, 0);
          put('cabinwall', G.box, wall2, p[0], base + H, p[1], 0.2, rise * Math.SQRT2, rise * Math.SQRT2, ry, Math.PI / 4);
        });
        const ch = local(o, W * 0.55, D * 0.35);
        put('chimney', G.box, '#7d766a', ch[0], base + H + rise * 0.9, ch[1], 0.4, 1.4, 0.4, ry);
        top = base + H + rise;
      } else if (o.kind === 'stilthut') {
        const lift = 0.9;
        const H = 1.6;
        [[W, D], [W, -D], [-W, D], [-W, -D]].forEach(([a, b]) => {
          const p = local(o, a * 0.9, b * 0.9);
          put('stilt', G.pillar, '#4a3a26', p[0], base + lift / 2, p[1], 0.22, lift + 0.4, 0.22, 0);
        });
        const c = local(o, 0, 0);
        put('hutfloor', G.box, '#5e4a30', c[0], base + lift, c[1], W * 2 * K + 0.3, 0.16, D * 2 * K + 0.3, ry);
        put('hutwall', G.box, '#6e6a3a', c[0], base + lift + H / 2, c[1], W * 2 * K, H, D * 2 * K, ry);
        put('thatch', G.cone, '#8a7a3e', c[0], base + lift + H + 0.75, c[1], Math.hypot(W, D) * K * 1.15, 1.5, Math.hypot(W, D) * K * 1.15, ry + Math.PI / 4);
        const d = local(o, 0, -D - 0.05);
        put('cabindoor', G.box, '#3a2a18', d[0], base + lift + 0.6, d[1], 0.6, 1.1, 0.06, ry);
        top = base + lift + H + 1.5;
      } else if (o.kind === 'ruin') {
        const H = 2.2;
        const k = o.rot * 3.1;
        const sides = [[-W, D, W, D], [W, D, W, -D], [W, -D, -W, -D], [-W, -D, -W, D]];
        sides.forEach(([a1, b1, a2, b2], i) => {
          const p = local(o, a1, b1);
          const q = local(o, a2, b2);
          wallRun('ruinwall', i % 2 ? '#8f8975' : '#9a947f', p[0] / K, p[1] / K, q[0] / K, q[1] / K, H, 0.32, 0.75, k + i);
        });
        for (let i = 0; i < 6; i++) {
          const p = local(o, (Math.sin(k + i * 1.7)) * W * 0.6, Math.cos(k + i * 2.3) * D * 0.6);
          put('rubble', G.rock, '#8a846f', p[0], base + 0.2, p[1], 0.35, 0.22, 0.3, i);
        }
        top = base + H;
      } else {
        const H = 2.4;
        const c = local(o, 0, 0);
        put('sandstone', G.box, '#c9a66a', c[0], base + 0.2, c[1], W * 2 * K + 0.4, 0.7, D * 2 * K + 0.4, ry);
        put('sandstone2', G.box, '#d8b77a', c[0], base + 0.6, c[1], W * 2 * K, 0.2, D * 2 * K, ry);
        put('sandstone2', G.box, '#d8b77a', c[0], base + 0.7 + H * 0.45, c[1], W * 1.4 * K, H * 0.9, D * 1.4 * K, ry);
        for (let i = -2; i <= 2; i++) {
          [1, -1].forEach((side) => {
            const p = local(o, i * W * 0.42, side * D * 0.88);
            put('column', G.pillar, '#e0c48a', p[0], base + 0.7 + H / 2, p[1], 0.36, H, 0.36, 0);
          });
        }
        put('sandstone', G.box, '#c9a66a', c[0], base + 0.75 + H, c[1], W * 2 * K + 0.2, 0.3, D * 2 * K + 0.2, ry);
        put('sandstone2', G.box, '#d8b77a', c[0], base + 1.2 + H, c[1], W * 1.2 * K, 0.6, D * 1.2 * K, ry);
        top = base + H + 1.5;
      }
      const ctr = local(o, 0, 0);
      tall.push({ x: ctr[0], z: ctr[1], top, refs, hidden: false, rad: o.br * K + 0.6 });
      return;
    }
    if (o.shape === 'seg') {
      const len = Math.hypot(o.bx - o.ax, o.by - o.ay);
      const ang = Math.atan2(o.by - o.ay, o.bx - o.ax);
      if (o.kind === 'log') {
        const n = 3;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          const sx = o.ax + (o.bx - o.ax) * u;
          const sy = o.ay + (o.by - o.ay) * u;
          put('log', G.trunk, '#5a3e26', sx * K, heightAt(sx, sy) + 0.22, sy * K, 0.45, (len / n) * K + 0.05, 0.45, -ang, 0, Math.PI / 2);
        }
        const end = [o.ax, o.ay];
        put('logend', G.pillar, '#b08a5a', end[0] * K, heightAt(end[0], end[1]) + 0.22, end[1] * K, 0.4, 0.04, 0.4, -ang, 0, Math.PI / 2);
        put('moss', G.box, '#4f7a2e', o.x * K, heightAt(o.x, o.y) + 0.44, o.y * K, len * K * 0.4, 0.06, 0.3, -ang);
        return;
      }
      const spec = {
        stonewall: ['stonewall', '#9a947f', 1.9, 0.42, 0.35],
        sandwall: ['sandwall', '#cfae74', 1.7, 0.42, 0.3],
        fence: ['fence', '#8f897a', 0.75, 0.36, 0.15],
      }[o.kind];
      wallRun(spec[0], spec[1], o.ax, o.ay, o.bx, o.by, spec[2], spec[3], spec[4], o.rot * 5);
      if (o.kind === 'fence') {
        [0, 0.5, 1].forEach((u) => {
          const sx = o.ax + (o.bx - o.ax) * u;
          const sy = o.ay + (o.by - o.ay) * u;
          put('fencecap', G.box, '#a8a290', sx * K, heightAt(sx, sy) + 0.85, sy * K, 0.48, 0.24, 0.48, -ang);
        });
      } else {
        const m = local({ x: o.x, y: o.y, rot: ang }, 0, 0);
        tall.push({ x: m[0], z: m[1], top: heightAt(o.x, o.y) + spec[2], refs, hidden: false, rad: (len / 2) * K + 0.4 });
      }
      return;
    }
    const s = o.size || 1;
    const x = o.x * K;
    const z = o.y * K;
    const rad = o.r * K;
    if (o.kind === 'bigoak') {
      put('bigtrunk', G.trunk, '#4f3420', x, y + 1.3, z, rad * 0.75, 2.6 * s, rad * 0.75, o.rot);
      put('bigoak', G.blob, '#3e6e26', x, y + 3.4 * s, z, rad * 2.1, rad * 1.5, rad * 2.1, o.rot);
      put('bigoak2', G.blob, '#4a7e2c', x + rad * 0.8, y + 3.0 * s, z - rad * 0.4, rad * 1.3, rad * 1.0, rad * 1.3, o.rot + 1);
      put('bigoak2', G.blob, '#4a7e2c', x - rad * 0.7, y + 3.1 * s, z + rad * 0.6, rad * 1.2, rad * 0.95, rad * 1.2, o.rot + 2);
      top = y + 4.6 * s;
    } else if (o.kind === 'mossrock') {
      const c = ROCK[Math.floor((o.rot * 7) % 3)];
      put('boulder' + c, G.rock, c, x, y + rad * 0.55, z, rad * 1.1, rad * 1.0, rad * 0.95, o.rot, 0.2);
      put('mosscap', G.blob, '#56782e', x, y + rad * 1.25, z, rad * 0.8, rad * 0.3, rad * 0.75, o.rot);
      top = y + rad * 1.5;
    } else {
      put('mesa', G.rock, '#b88a5a', x, y + rad * 0.5, z, rad * 1.1, rad * 0.9, rad * 1.05, o.rot);
      put('mesa2', G.rock, '#c99a66', x + rad * 0.1, y + rad * 1.2, z, rad * 0.8, rad * 0.6, rad * 0.75, o.rot + 0.7);
      put('mesa3', G.box, '#d6aa72', x, y + rad * 1.65, z, rad * 0.9, rad * 0.2, rad * 0.85, o.rot);
      top = y + rad * 1.8;
    }
    tall.push({ x, z, top, refs, hidden: false, rad: rad + 0.6 });
  }
  const BIG = new Set(['bigoak', 'mossrock', 'mesa']);

  map.obstacles.forEach((o) => {
    const x = o.x * K;
    const z = o.y * K;
    const y = heightAt(o.x, o.y);
    const s = o.size;
    refs = [];
    if (o.shape || BIG.has(o.kind)) {
      buildBig(o);
      refs = null;
      return;
    }
    if (o.kind === 'pine' || o.kind === 'oak' || o.kind === 'willow' || o.kind === 'dead') tall.push({ x, z, top: y + 3 * s, refs, hidden: false });
    if (o.kind === 'pine') {
      put('trunk', G.trunk, '#5a3a22', x, y + 0.45 * s, z, 0.24 * s, 0.9 * s, 0.24 * s, o.rot);
      put('pine', G.cone, '#2f5a26', x, y + 1.5 * s, z, 0.95 * s, 1.6 * s, 0.95 * s, o.rot);
      put('pine2', G.cone, '#3a6b2c', x, y + 2.35 * s, z, 0.68 * s, 1.2 * s, 0.68 * s, o.rot + 0.4);
    } else if (o.kind === 'oak') {
      put('trunk', G.trunk, '#5a3a22', x, y + 0.6 * s, z, 0.28 * s, 1.2 * s, 0.28 * s, o.rot);
      put('oak', G.blob, '#477a2a', x, y + 1.85 * s, z, 1.15 * s, 0.95 * s, 1.15 * s, o.rot);
    } else if (o.kind === 'dead') {
      put('deadwood', G.trunk, '#5e5244', x, y + 1.0 * s, z, 0.2 * s, 2.0 * s, 0.2 * s, o.rot, 0.05, 0.08);
      put('deadwood', G.box, '#5e5244', x + 0.25 * s, y + 1.4 * s, z, 0.7 * s, 0.1 * s, 0.1 * s, o.rot, 0, 0.6);
      put('deadwood', G.box, '#5e5244', x - 0.2 * s, y + 1.7 * s, z, 0.55 * s, 0.09 * s, 0.09 * s, o.rot + 1.3, 0, -0.5);
    } else if (o.kind === 'willow') {
      put('trunk', G.trunk, '#4f3a26', x, y + 0.6 * s, z, 0.3 * s, 1.2 * s, 0.3 * s, o.rot);
      put('willow', G.cone, '#5a6a2e', x, y + 1.45 * s, z, 1.3 * s, 1.5 * s, 1.3 * s, o.rot);
    } else if (o.kind === 'pillar') {
      const h = 0.8 + (o.rot % 1) * 1.6;
      put('stone', G.pillar, '#a9a493', x, y + h / 2, z, 0.55, h, 0.55, o.rot);
      if (h > 1.6) put('stone', G.box, '#b3ae9c', x, y + h + 0.08, z, 0.75, 0.16, 0.75, o.rot);
    } else if (o.kind === 'rock') {
      const c = ROCK[Math.floor((o.rot * 7) % 3)];
      put('rock' + c, G.rock, c, x, y + 0.2 * s, z, 0.5 * s * (o.r / 1.6) * 1.1, 0.42 * s, 0.45 * s * (o.r / 1.6) * 1.1, o.rot, 0.3);
    } else if (o.kind === 'wall') {
      const h = 0.6 + (o.rot % 1) * 0.9;
      put('wall', G.box, '#9a947f', x, y + h / 2, z, 1.6, h, 0.3, o.rot);
      put('wall', G.box, '#8a846f', x + 0.4, y + h + 0.15, z, 0.6, 0.3, 0.32, o.rot);
    } else if (o.kind === 'cactus') {
      put('cactus', G.pillar, '#5c8a3a', x, y + 0.6 * s, z, 0.26 * s, 1.2 * s, 0.26 * s, o.rot);
      put('cactus', G.pillar, '#5c8a3a', x + 0.2 * s, y + 0.75 * s, z, 0.14 * s, 0.4 * s, 0.14 * s, 0, 0, -1.1);
      put('cactus', G.pillar, '#5c8a3a', x - 0.18 * s, y + 0.85 * s, z, 0.13 * s, 0.35 * s, 0.13 * s, 0, 0, 1.1);
    }
    refs = null;
  });

  // Small things nobody bumps into: grass, reeds, bones, flowers, and pines on the hills outside.
  const clearOf = game.crates.concat(game.traps, map.pedestals);
  function open(x, y, gap) {
    return !clearOf.some((c) => Math.hypot(c.x - x, c.y - y) < gap);
  }
  for (let i = 0; i < 1400; i++) {
    const a = r() * Math.PI * 2;
    const d = 12 + Math.sqrt(r()) * (R - 14);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    if (!open(x, y, 2.5)) continue;
    const b = SIM.biomeAt(map, x, y);
    const h = heightAt(x, y);
    if (b === 'meadow' || b === 'forest') {
      const c = b === 'meadow' ? '#7fb04a' : '#4f7f2e';
      put('tuft' + c, G.tuft, c, x * K, h + 0.1, y * K, 0.16, 0.26, 0.16, r() * 3);
      if (b === 'meadow' && r() < 0.25) put('flower', G.blob, r() < 0.5 ? '#f2e36a' : '#e76a8a', x * K + 0.1, h + 0.12, y * K, 0.06, 0.06, 0.06, 0);
    } else if (b === 'swamp') {
      if (SIM.poolAt(map, x, y)) continue;
      put('reed', G.tuft, '#7a8a46', x * K, h + 0.25, y * K, 0.08, 0.6, 0.08, r() * 3, (r() - 0.5) * 0.3);
    } else if (b === 'desert' && r() < 0.12) {
      put('bone', G.box, '#efe6cf', x * K, h + 0.04, y * K, 0.45, 0.07, 0.07, r() * 3);
    } else if (b === 'ruins' && r() < 0.35) {
      put('rubble', G.rock, '#8a846f', x * K, h + 0.05, y * K, 0.18, 0.12, 0.16, r() * 3);
    }
  }
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2;
    const d = R + 2 + r() * 26;
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    const h = heightAt(x, y);
    if (h > 7) continue;
    const s = 0.9 + r() * 0.6;
    put('trunk', G.trunk, '#5a3a22', x * K, h + 0.45 * s, y * K, 0.24 * s, 0.9 * s, 0.24 * s, 0);
    put('pine', G.cone, '#2f5a26', x * K, h + 1.5 * s, y * K, 0.95 * s, 1.6 * s, 0.95 * s, 0);
    put('pine2', G.cone, '#3a6b2c', x * K, h + 2.35 * s, y * K, 0.68 * s, 1.2 * s, 0.68 * s, 0);
  }

  parts.forEach((p, name) => {
    const inst = new THREE.InstancedMesh(p.geom, lambert(p.color), p.mats.length);
    p.mats.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.castShadow = !/^(tuft|flower|reed|bone|rubble)/.test(name);
    inst.receiveShadow = true;
    p.inst = inst;
    group.add(inst);
  });

  // Like OSRS hiding roofs: any tree between the camera and what it's looking at steps aside.
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function clearView(cam, look) {
    const dx = look.x - cam.x;
    const dz = look.z - cam.z;
    const len2 = dx * dx + dz * dz || 1;
    const dirty = new Set();
    tall.forEach((tr) => {
      const u = ((tr.x - cam.x) * dx + (tr.z - cam.z) * dz) / len2;
      let hide = false;
      if (u > -0.05 && u < 1.08) {
        const px = cam.x + dx * u - tr.x;
        const pz = cam.z + dz * u - tr.z;
        const sightY = cam.y + (look.y - cam.y) * u;
        const rad = tr.rad || 2.4;
        // Houses and walls only step aside when they're in front of what the camera's looking at.
        const before = !tr.rad || (1 - u) * Math.sqrt(len2) > rad * 0.6;
        hide = before && px * px + pz * pz < rad * rad && sightY < tr.top + 0.5;
      }
      if (hide === tr.hidden) return;
      tr.hidden = hide;
      tr.refs.forEach((r) => {
        const p = parts.get(r.name);
        p.inst.setMatrixAt(r.i, hide ? ZERO : p.mats[r.i]);
        dirty.add(p.inst);
      });
    });
    dirty.forEach((inst) => { inst.instanceMatrix.needsUpdate = true; });
  }

  // ---- The middle: a stone dais and a golden horn spilling crates ----
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(11 * K, 11.6 * K, 0.22, 20), lambert('#a49f92'));
  dais.position.y = 0.06;
  dais.receiveShadow = true;
  group.add(dais);
  const hornAngle = map.rot + Math.PI;
  const horn = new THREE.Group();
  const hornMat = lambert('#d9a93a', { emissive: '#3a2604' });
  // Lying on its side: the wide mouth faces the crates, the tail curls up behind.
  const hx = { x: 0, y: 0.95 };
  const SEG = 0.42;
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const rad = 0.95 * (1 - u) + 0.05;
    const ang = u * u * 1.5;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.9, rad, SEG * 1.08, 12, 1, i === 0), hornMat);
    seg.position.set(hx.x + dx * SEG / 2, hx.y + dy * SEG / 2, 0);
    seg.rotation.z = Math.atan2(-dx, dy) + Math.PI;
    seg.castShadow = true;
    horn.add(seg);
    hx.x += dx * SEG;
    hx.y += dy * SEG;
  }
  horn.position.set(Math.cos(hornAngle) * 2.6, 0.1, Math.sin(hornAngle) * 2.6);
  horn.rotation.y = -hornAngle;
  group.add(horn);

  // Pedestals.
  map.pedestals.forEach((p) => {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 10), lambert('#8f949c'));
    plate.position.set(p.x * K, heightAt(p.x, p.y) + 0.04, p.y * K);
    plate.receiveShadow = true;
    group.add(plate);
  });

  // ---- Crates ----
  const wood = lambert('#7a5230');
  const woodDark = lambert('#5c3c22');
  const runeBand = lambert('#3a96c8', { emissive: '#0c3a5a' });
  const gemMat = new THREE.MeshLambertMaterial({ color: '#7fe0ff', emissive: '#3ab0ff', emissiveIntensity: 1.2, flatShading: true });

  // Supply drops: a bigger crate per tier under a striped parachute, and a beacon once it's down.
  // The root stays on the ground; the rig hangs from the canopy and carries the fall and the swing.
  const DROP_LOOK = {
    dragon: { body: '#7a1a16', band: '#1c1616', trim: '#e8c45a', gem: ['#ffb07a', '#ff4a1a'], canopy: ['#c23a2a', '#f2e6d0'], beam: '#ff6a3a', smoke: '#ffb49a' },
    barrows: { body: '#4c4b46', band: '#8a6a3a', trim: '#b08a4a', gem: ['#d8ffe4', '#4aff9a'], canopy: ['#5c5a54', '#cfc6aa'], beam: '#8affb8', smoke: '#d6e8da' },
    raid: { body: '#3e2260', band: '#e8c45a', trim: '#f6d77a', gem: ['#f0c0ff', '#b040ff'], canopy: ['#7a3ac8', '#f2d27a'], beam: '#c070ff', smoke: '#e2c4ff' },
  };
  const DROP_H = 36;
  const CHUTE_UP = 2.7;
  const CANOPY_R = 1.5;
  const canopyGeos = {};
  function canopyGeo(tier) {
    if (canopyGeos[tier]) return canopyGeos[tier];
    const g = new THREE.SphereGeometry(CANOPY_R, 12, 4, 0, Math.PI * 2, 0, Math.PI * 0.42).toNonIndexed();
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const a = new THREE.Color(DROP_LOOK[tier].canopy[0]);
    const b = new THREE.Color(DROP_LOOK[tier].canopy[1]);
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
      const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const panel = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 12) % 2;
      const col = panel ? a : b;
      for (let j = 0; j < 3; j++) col.toArray(cols, (i + j) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    canopyGeos[tier] = g;
    return g;
  }
  const puffGeo = new THREE.IcosahedronGeometry(0.35, 0);
  const beamGeo = new THREE.CylinderGeometry(0.16, 0.34, 34, 8, 1, true);
  function buildDrop(c) {
    const L = DROP_LOOK[c.drop] || DROP_LOOK.dragon;
    const root = new THREE.Group();
    const rig = new THREE.Group();
    const box = new THREE.Group();
    box.position.y = -CHUTE_UP;
    const bodyMat = lambert(L.body);
    const bandMat = lambert(L.band);
    const trimMat = lambert(L.trim, { emissive: '#2a1e04' });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.7), bodyMat);
    body.position.y = 0.3;
    body.castShadow = true;
    const inside = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.6), woodDark);
    inside.position.y = 0.59;
    const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.72), bandMat);
    bandA.position.set(-0.32, 0.3, 0);
    const bandB = bandA.clone();
    bandB.position.x = 0.32;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.07, 0.74), trimMat);
    foot.position.y = 0.035;
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.6, -0.35);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.13, 0.76), bodyMat);
    lid.position.set(0, 0.065, 0.35);
    lid.castShadow = true;
    const lidBand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.78), trimMat);
    lidBand.position.set(0, 0.065, 0.35);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshLambertMaterial({ color: L.gem[0], emissive: L.gem[1], emissiveIntensity: 1.3, flatShading: true }),
    );
    gem.position.set(0, 0.05, 0.76);
    hinge.add(lid, lidBand, gem);
    box.add(body, inside, bandA, bandB, foot, hinge);

    const canopyMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, transparent: true, emissive: '#3a332c' });
    const canopy = new THREE.Mesh(canopyGeo(c.drop), canopyMat);
    canopy.scale.y = 0.55;
    canopy.castShadow = true;
    const rimR = CANOPY_R * Math.sin(Math.PI * 0.42);
    const rimY = CANOPY_R * Math.cos(Math.PI * 0.42) * 0.55;
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      pts.push(cx * rimR, rimY, cz * rimR, Math.sign(cx) * 0.46, -CHUTE_UP + 0.62, Math.sign(cz) * 0.3);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const stringMat = new THREE.LineBasicMaterial({ color: '#e8e2d0', transparent: true, opacity: 0.85 });
    const chute = new THREE.Group();
    chute.add(canopy, new THREE.LineSegments(lineGeo, stringMat));
    rig.add(chute, box);

    const beacon = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({ color: L.beam, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 17;
    beam.renderOrder = 4;
    const puffs = [];
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Mesh(puffGeo, new THREE.MeshLambertMaterial({ color: '#f2eee8', emissive: L.smoke, emissiveIntensity: 0.35, transparent: true, depthWrite: false, flatShading: true }));
      puffs.push(puff);
      beacon.add(puff);
    }
    beacon.add(beam);
    beacon.visible = false;
    root.add(rig, beacon);
    const y = heightAt(c.x, c.y);
    root.position.set(c.x * K, y, c.y * K);
    root.rotation.y = c.face;
    root.visible = false;
    group.add(root);
    const phase = (c.face * 7.3) % (Math.PI * 2);
    return { c, root, hinge, gem, y, drop: { rig, box, chute, canopy, canopyMat, stringMat, beacon, beamMat, puffs, phase } };
  }

  const crates = game.crates.map((c) => {
    if (c.kind === 'drop') return buildDrop(c);
    const root = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.5), wood);
    body.position.y = 0.21;
    body.castShadow = true;
    const inside = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.42), woodDark);
    inside.position.y = 0.41;
    const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.52), runeBand);
    bandA.position.set(-0.24, 0.21, 0);
    const bandB = bandA.clone();
    bandB.position.x = 0.24;
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.42, -0.25);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.54), wood);
    lid.position.set(0, 0.05, 0.25);
    lid.castShadow = true;
    const lidBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.56), runeBand);
    lidBand.position.set(0, 0.05, 0.25);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), gemMat);
    gem.position.set(0, 0.03, 0.53);
    hinge.add(lid, lidBand, gem);
    root.add(body, inside, bandA, bandB, hinge);
    const y = heightAt(c.x, c.y);
    root.position.set(c.x * K, y, c.y * K);
    root.rotation.y = c.face;
    group.add(root);
    return { c, root, hinge, gem, y };
  });

  // ---- Traps ----
  const traps = game.traps.map((tr) => {
    const root = new THREE.Group();
    const y = heightAt(tr.x, tr.y);
    root.position.set(tr.x * K, y + 0.02, tr.y * K);
    const live = new THREE.Group();
    const sprung = new THREE.Group();
    if (tr.kind === 'snare') {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 4, 10).rotateX(Math.PI / 2), lambert('#a07a4a'));
      const stake = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), lambert('#6a4a2a'));
      stake.position.set(0.36, 0.15, 0);
      live.add(loop, stake);
      const tight = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 4, 8).rotateX(Math.PI / 2), lambert('#a07a4a'));
      tight.position.y = 0.2;
      sprung.add(tight, stake.clone());
    } else if (tr.kind === 'bog') {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.55, 9).rotateX(-Math.PI / 2), lambert('#2d321c'));
      disc.position.y = 0.01;
      live.add(disc);
      for (let i = 0; i < 3; i++) {
        const bub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), lambert('#5a6a3a'));
        bub.position.set((i - 1) * 0.18, 0.03, (i % 2) * 0.12);
        bub.userData.bubble = i;
        live.add(bub);
      }
      sprung.add(disc.clone());
    } else if (tr.kind === 'spikes') {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.7), lambert('#6e6a60'));
      live.add(plate);
      sprung.add(plate.clone());
      for (let i = 0; i < 9; i++) {
        const sx = ((i % 3) - 1) * 0.2;
        const sz = (Math.floor(i / 3) - 1) * 0.2;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), lambert('#b8b8b8'));
        tip.position.set(sx, 0.05, sz);
        live.add(tip);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 4), lambert('#c8c8c8'));
        spike.position.set(sx, 0.27, sz);
        sprung.add(spike);
      }
    } else {
      const pit = new THREE.Mesh(new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2), lambert('#b39762'));
      pit.position.y = 0.01;
      live.add(pit);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.7, 10).rotateX(-Math.PI / 2), lambert('#5c4a2c'));
      hole.position.y = 0.01;
      sprung.add(hole);
    }
    sprung.visible = false;
    root.add(live, sprung);
    group.add(root);
    return { tr, root, live, sprung };
  });

  // ---- The fog wall ----
  const ringMat = new THREE.MeshBasicMaterial({ color: '#a46bff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 18, 96, 1, true), ringMat);
  ring.position.set(map.ring.x * K, 6, map.ring.y * K);
  ring.renderOrder = 5;
  const ringEdge = new THREE.Mesh(
    new THREE.RingGeometry(0.985, 1, 128).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#d4b0ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  ringEdge.position.set(map.ring.x * K, 0.3, map.ring.y * K);
  group.add(ring, ringEdge);

  // Opened crates linger, then shrink, sink and fade out. Pure function of t so
  // scrubbing back brings them back; fading meshes get their own material clones
  // because lambert() materials are shared between crates.
  const GONE_FROM = 3.6;
  function fadeOpened(k, t) {
    const c = k.c;
    const ud = k.root.userData;
    const age = c.openedAt != null ? t - c.openedAt : -1;
    const a = age < GONE_FROM ? 1 : Math.max(0, 1 - (age - GONE_FROM) / (CRATE_GONE - GONE_FROM));
    if (a >= 1) {
      if (!ud.faded) return;
      ud.faded = false;
      k.root.traverse((o) => {
        if (!o.isMesh || !o.userData.fadeOrig) return;
        o.material = o.userData.fadeOrig;
        o.castShadow = o.userData.fadeShadow;
      });
      k.root.scale.setScalar(1);
      if (!(c.appearAt > 0)) {
        k.root.position.y = ud.fadeBaseY;
        k.root.visible = true;
      }
      return;
    }
    if (!ud.faded) {
      ud.faded = true;
      if (ud.fadeBaseY == null) ud.fadeBaseY = k.y != null ? k.y : k.root.position.y;
      k.root.traverse((o) => {
        if (!o.isMesh) return;
        if (!o.userData.fadeOrig) {
          o.userData.fadeOrig = o.material;
          o.userData.fadeShadow = o.castShadow;
          o.userData.fadeMat = o.material.clone();
          o.userData.fadeMat.transparent = true;
          o.userData.fadeMat.depthWrite = false;
          o.userData.fadeBase = o.material.opacity;
        }
        o.material = o.userData.fadeMat;
        o.castShadow = false;
      });
    }
    k.root.visible = a > 0;
    if (a <= 0) return;
    k.root.traverse((o) => {
      if (o.isMesh && o.userData.fadeMat) o.material.opacity = o.userData.fadeBase * a;
    });
    const e = 1 - a;
    k.root.scale.setScalar(1 - e * 0.35);
    k.root.position.y = ud.fadeBaseY - e * e * 0.25;
  }

  function dropHeight(c, t) {
    const u = Math.max(0, Math.min(1, (t - c.fallAt) / (c.appearAt - c.fallAt)));
    // Quick out of the sky until the canopy bites, then a slow drift the rest of the way.
    return DROP_H * (1 - u) * (1 - u * 0.25) / (1 + u * 0.15);
  }
  // Where a drop crate is right now, in world units.
  function dropAt(c, t, out) {
    const k = crates.find((x) => x.c.id === c.id);
    out = out || new THREE.Vector3();
    if (!k || !k.drop) return out.set(c.x * K, heightAt(c.x, c.y), c.y * K);
    k.drop.rig.updateMatrixWorld();
    return k.drop.box.getWorldPosition(out);
  }
  function updateDrop(k, t) {
    const c = k.c;
    const d = k.drop;
    const since = t - c.appearAt;
    k.root.visible = t >= c.fallAt;
    if (!k.root.visible) return;
    const air = since < 0 ? Math.min(1, -since / (c.appearAt - c.fallAt)) : 0;
    const calm = Math.min(1, air * 5);
    d.rig.position.set(Math.sin(t * 0.37 + d.phase) * 2.4 * air, dropHeight(c, t) + CHUTE_UP, Math.cos(t * 0.29 + d.phase) * 1.8 * air);
    d.rig.rotation.set(Math.cos(t * 1.1 + d.phase) * 0.12 * calm, Math.sin(t * 0.21 + d.phase) * 1.2 * air, Math.sin(t * 1.4 + d.phase) * 0.17 * calm);
    // A thump on landing: squash and settle.
    const thud = since >= 0 && since < 0.4 ? Math.sin((since / 0.4) * Math.PI) : 0;
    d.box.scale.set(1 + thud * 0.08, 1 - thud * 0.16, 1 + thud * 0.08);

    const deploy = Math.min(1, (t - c.fallAt) / 1.4);
    if (since < 0) {
      d.chute.visible = true;
      d.chute.position.set(0, 0, 0);
      d.chute.rotation.set(0, 0, 0);
      d.canopy.scale.set(0.25 + deploy * 0.75, 0.55 * (0.4 + deploy * 0.6), 0.25 + deploy * 0.75);
      d.canopy.position.y = Math.sin(t * 2.2 + d.phase) * 0.05;
      d.canopyMat.opacity = 1;
      d.stringMat.opacity = 0.85;
    } else {
      // The canopy sags, slides off downwind and fades into the grass.
      const s = Math.min(1, since / 2.4);
      d.chute.visible = s < 1;
      d.chute.position.set(s * 1.6, -s * (CHUTE_UP - 0.25), s * 0.4);
      d.chute.rotation.set(0, 0, -s * 1.25);
      d.canopy.scale.set(1 + s * 0.2, 0.55 * (1 - s * 0.85), 1 + s * 0.2);
      d.canopy.position.y = 0;
      d.canopyMat.opacity = 1 - s * s;
      d.stringMat.opacity = 0.85 * Math.max(0, 1 - s * 2.5);
    }

    const opened = c.openedAt != null && t >= c.openedAt;
    d.beacon.visible = since >= 0 && !opened;
    if (d.beacon.visible) {
      const fade = Math.min(1, since / 1.2);
      d.beamMat.opacity = (0.22 + Math.sin(t * 3 + d.phase) * 0.07) * fade;
      d.puffs.forEach((p, i) => {
        const u = (t * 0.32 + i / d.puffs.length) % 1;
        p.position.set(Math.sin(i * 2.1 + t * 0.4) * u * 0.9, 0.7 + u * 9, Math.cos(i * 1.7 + t * 0.3) * u * 0.9);
        p.scale.setScalar(0.35 + u * 1.5);
        p.material.opacity = 0.3 * (1 - u) * fade * Math.min(1, u * 6);
      });
    }
  }

  const FALL = 2.2;
  function update(t) {
    crates.forEach((k) => {
      const c = k.c;
      if (k.drop) updateDrop(k, t);
      else if (c.appearAt > 0) {
        const since = t - c.appearAt + FALL;
        k.root.visible = since >= 0;
        const drop = since < FALL ? 1 - since / FALL : 0;
        k.root.position.y = k.y + drop * drop * 28;
      }
      let open = 0;
      if (c.openedAt != null && t >= c.openedAt) open = Math.min(1, (t - c.openedAt) / 0.25);
      else if (c.startAt != null && t >= c.startAt) open = 0.08 + Math.abs(Math.sin((t - c.startAt) * 18)) * 0.12;
      k.hinge.rotation.x = -open * 1.9;
      k.gem.visible = !(c.openedAt != null && t >= c.openedAt);
      if (k.gem.visible) k.gem.rotation.y = t * 2;
    });
    crates.forEach((k) => fadeOpened(k, t));
    traps.forEach((k) => {
      const done = k.tr.triggeredAt != null && t >= k.tr.triggeredAt;
      k.live.visible = !done;
      k.sprung.visible = done;
      if (!done) k.live.children.forEach((ch) => {
        if (ch.userData.bubble != null) ch.position.y = 0.03 + Math.abs(Math.sin(t * 1.6 + ch.userData.bubble * 2)) * 0.05;
      });
    });
    const rr = SIM.ringRadius(t);
    const show = rr < R + 6;
    ring.visible = show;
    ringEdge.visible = show;
    if (show) {
      const w = Math.max(0.01, rr * K);
      ring.scale.set(w, 1, w);
      ringEdge.scale.set(w, 1, w);
      ringMat.opacity = 0.18 + Math.sin(t * 2) * 0.04;
    }
  }

  return { group, heightAt, update, clearView, crates, traps, SPAN, dropAt };
}

export const THEME = {
  sky: '#9ec8ea',
  fog: ['#b7d3ea', 60, 150],
  hemi: ['#e4f0ff', '#4a6a2c', 1.2],
  sun: ['#fff1d6', 1.9],
};
