// Plays a hunger games replay in 3D. The game is simulated up front (hunger/sim.js), so every frame
// is a function of the clock: play, pause and scrub all land on the same picture.
import * as THREE from 'three';
import { createWorld } from '../raid3d/world.js';
import { buildSpoop, lookOf, attackKind, attackDuration, projectileKind, ATTACK_IMPACT } from '../raid3d/character.js';
import { createFx } from '../raid3d/fx.js';
import { createSound } from '../raid3d/sound.js';
import { buildMap, K, THEME, CRATE_GONE } from './map.js';
import { createSfx } from './sfx.js';
import { portrait } from './portrait.js';

const SIM = window.SpoopHunger;
const $ = (id) => document.getElementById(id);

const page = document.body;
const canvas = $('hg-canvas');
const overlay = $('hg-overlay');
const world = createWorld(canvas);
world.camera.far = 420;
world.camera.updateProjectionMatrix();
world.controls.maxDistance = 150;
world.controls.minDistance = 3;
world.controls.maxPolarAngle = 1.45;
world.controls.enabled = false;
const sunCam = world.sun.shadow.camera;
sunCam.left = -26;
sunCam.right = 26;
sunCam.top = 26;
sunCam.bottom = -26;
sunCam.far = 140;
sunCam.updateProjectionMatrix();
world.scene.add(world.sun.target);
const fx = createFx(world.scene);
const sound = createSound();
const sfx = createSfx(() => sound.on);

const UP = new THREE.Vector3(0, 1, 0);
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
const proj = new THREE.Vector3();

let game = null;
let view = null;
let actors = [];
let byId = new Map();
let shots = [];
let t = 0;
let playing = false;
let speed = 1;
let mode = 'cinematic';
let followId = null;
let shotIndex = -1;
let snapCam = true;
let ended = false;
const camPos = new THREE.Vector3(0, 30, 30);
const camLook = new THREE.Vector3();
const wantPos = new THREE.Vector3();
const wantLook = new THREE.Vector3();

function mmss(sec) {
  const s = Math.max(0, Math.floor(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ---- Tracks ----
function sample(actor, time) {
  const pts = actor.pts;
  if (time <= pts[0][0]) return { x: pts[0][1], y: pts[0][2], target: pts[0][3], flag: pts[0][4], face: pts[0][5], hp: pts[0][6], i: 0, u: 0, pt: pts[0] };
  let lo = 0;
  let hi = pts.length - 1;
  if (time >= pts[hi][0]) {
    const p = pts[hi];
    return { x: p[1], y: p[2], target: p[3], flag: p[4], face: p[5], hp: p[6], i: hi, u: 0, pt: p };
  }
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid][0] <= time) lo = mid;
    else hi = mid;
  }
  const a = pts[lo];
  const b = pts[hi];
  const u = (time - a[0]) / Math.max(1e-6, b[0] - a[0]);
  return { x: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, target: a[3], flag: a[4], face: a[5], hp: a[6], i: lo, u, pt: a, pray: a[7] + (b[7] - a[7]) * u };
}
function prayAt(actor, time) {
  const s = sample(actor, time);
  return s.pray != null ? s.pray : s.pt[7] || 0;
}
// The prayers on at a moment: { protect, boost } or null.
function prayerAt(actor, time) {
  let on = null;
  for (const p of actor.prayers) {
    if (p.t > time) break;
    on = p.protect || p.boost ? p : null;
  }
  return on;
}
function worldAt(actor, time, out) {
  const s = sample(actor, time);
  return groundPoint(s.x, s.y, out);
}
function groundPoint(x, y, out) {
  const h = Math.max(-0.42, view.heightAt(x, y));
  return (out || new THREE.Vector3()).set(x * K, h, y * K);
}
function walked(actor, s) {
  const a = actor.pts[s.i];
  const b = actor.pts[s.i + 1];
  const extra = b ? Math.hypot(b[1] - a[1], b[2] - a[2]) * s.u * K : 0;
  return actor.cum[s.i] + extra;
}
function hpAt(actor, time) {
  const s = sample(actor, time);
  let hp = s.hp;
  for (let i = actor.hitsOn.length - 1; i >= 0; i--) {
    const h = game.hits[actor.hitsOn[i]];
    if (h.t > time) continue;
    if (h.t >= s.pt[0]) hp = h.hp;
    break;
  }
  return Math.max(0, hp);
}
function hurtAt(actor, time) {
  for (let i = actor.hitsOn.length - 1; i >= 0; i--) {
    const h = game.hits[actor.hitsOn[i]];
    if (h.t > time) continue;
    if (time - h.t > 0.22) return 0;
    if (!(h.amount > 0)) continue;
    return 1 - (time - h.t) / 0.22;
  }
  return 0;
}
function loadoutAt(actor, time) {
  let pick = actor.loadouts[0];
  for (const l of actor.loadouts) {
    if (l.t <= time) pick = l;
    else break;
  }
  return pick;
}
function alive(actor, time) {
  return actor.deathT == null || time < actor.deathT;
}

// ---- Setting up a game ----
function clearActors() {
  actors.forEach((a) => {
    a.cache.forEach((obj) => world.scene.remove(obj.root));
    a.tag.remove();
  });
  actors = [];
  byId = new Map();
}

function load(seed, roster, note) {
  clearActors();
  game = SIM.simulate(roster, { seed });
  view = buildMap(game);
  const sceneId = 'hunger:' + seed + ':' + roster.length;
  world.addScene(sceneId, THEME, view.group);
  world.setScene(sceneId);
  world.setHome(new THREE.Vector3(0, 34, 30), new THREE.Vector3(0, 0, 0));

  game.fighters.forEach((f, i) => {
    const track = game.tracks[i];
    const pts = track.pts;
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2]) * K);
    const death = game.deaths.find((d) => d.id === f.id);
    const loadouts = [{ t: -1, equipped: {}, sig: '', style: f.style }];
    let eq = {};
    game.gear.filter((g) => g.id === f.id).forEach((g) => {
      eq = Object.assign({}, eq);
      if (g.item) eq[g.slot] = g.item;
      else delete eq[g.slot];
      const sig = Object.keys(eq).sort().map((s) => s + eq[s].osrsId + eq[s].quality).join('|');
      const style = eq.weapon ? eq.weapon.style : 'melee';
      const last = loadouts[loadouts.length - 1];
      if (last.t === g.t) Object.assign(last, { equipped: eq, sig, style });
      else loadouts.push({ t: g.t, equipped: eq, sig, style });
    });
    const tag = document.createElement('div');
    tag.className = 'r3d-tag';
    tag.innerHTML = `<i class="hg-overhead" hidden></i><span class="r3d-tag-name">${esc(f.name)}</span><span class="r3d-tag-hp"><b></b></span>`;
    overlay.appendChild(tag);
    const actor = {
      f,
      pts,
      cum,
      loadouts,
      cache: new Map(),
      obj: null,
      sig: null,
      yaw: (pts[0][5] != null ? Math.atan2(Math.cos(pts[0][5]), Math.sin(pts[0][5])) : 0),
      pos: new THREE.Vector3(),
      hitsOn: [],
      attacks: [],
      deathT: death ? death.t : null,
      deathBy: death ? death.by : null,
      tag,
      tagHp: tag.querySelector('b'),
      tagPray: tag.querySelector('.hg-overhead'),
      crouch: 0,
      prayers: (game.prayers || []).filter((p) => p.id === f.id),
    };
    const last = loadouts[loadouts.length - 1];
    const atDeath = death ? loadouts.filter((l) => l.t <= death.t).pop() || last : last;
    actor.face = portrait({ name: f.name, equipped: {}, style: f.style });
    actor.fallen = portrait({ name: f.name, equipped: atDeath.equipped, style: atDeath.style });
    actors.push(actor);
    byId.set(f.id, actor);
  });
  game.hits.forEach((h, idx) => {
    const victim = byId.get(h.to);
    if (victim) victim.hitsOn.push(idx);
    const a = byId.get(h.from);
    if (!a || (h.style !== 'melee' && h.style !== 'ranged' && h.style !== 'magic')) return;
    const v = byId.get(h.to);
    const from = sample(a, h.t);
    const to = sample(v, h.t);
    const flight = h.style === 'melee' ? 0 : Math.max(0.2, Math.min(0.75, Math.hypot(from.x - to.x, from.y - to.y) * K / 12));
    const launch = h.t - flight;
    const lo = loadoutAt(a, launch);
    const look = lookOf({ name: a.f.name, equipped: lo.equipped, style: lo.style });
    const kind = attackKind(look, h.style);
    const dur = attackDuration(kind);
    a.attacks.push({ start: launch - (ATTACK_IMPACT[kind] || 0.5) * dur, dur, kind, idx, launch, flight, style: h.style, look });
  });

  shots = planShots();
  shotIndex = -1;
  t = 0;
  ended = false;
  snapCam = true;
  followId = null;
  setMode('cinematic');
  buildParty();
  buildMini();
  $('hg-card').hidden = true;
  $('hg-scrub').max = String(game.duration);
  const w = game.fighters.find((f) => f.id === game.winner);
  $('hg-status').textContent = note || `${game.fighters.length} spoops · seed ${seed} · fake levels and gear`;
  if (w) $('hg-status').title = '';
  playing = true;
  $('hg-pause').textContent = 'Pause';
  sound.music('fight');
}

// ---- The camera: a shot list built from what happens, then framed every frame ----
function planShots() {
  const segs = [];
  const pairSegs = new Map();
  game.hits.forEach((h) => {
    if (!byId.has(h.from) || !byId.has(h.to)) return;
    const key = [h.from, h.to].sort().join('|');
    const list = pairSegs.get(key) || [];
    const last = list[list.length - 1];
    if (last && h.t - last.end < 6) {
      last.end = h.t;
      last.dmg += h.amount;
    } else list.push({ kind: 'pair', a: h.from, b: h.to, start: h.t, end: h.t, dmg: h.amount });
    pairSegs.set(key, list);
  });
  pairSegs.forEach((list) => list.forEach((s) => {
    const kill = game.deaths.find((d) => (d.id === s.a || d.id === s.b) && d.by && d.t >= s.start - 0.1 && d.t <= s.end + 0.1);
    const start = s.start - 1.4;
    const end = s.end + (kill ? 3.2 : 1.4);
    const prio = 3 + s.dmg / 40 + (kill ? 3 : 0);
    // A long running fight cuts between a two-shot and each side's shoulder.
    const cuts = Math.max(1, Math.round((end - start) / 9));
    const len = (end - start) / cuts;
    for (let c = 0; c < cuts; c++) {
      const last = c === cuts - 1;
      const shape = c % 4 === 1 ? { kind: 'shoulder', a: s.a, b: s.b } : c % 4 === 3 ? { kind: 'shoulder', a: s.b, b: s.a } : { kind: 'pair', a: s.a, b: s.b };
      segs.push(Object.assign(last ? { kind: 'pair', a: s.a, b: s.b } : shape, { start: start + c * len, end: start + (c + 1) * len, prio: prio + (last ? 0.1 : 0) }));
    }
  }));
  game.deaths.forEach((d) => {
    if (!d.by) segs.push({ kind: 'close', id: d.id, start: d.t - 3, end: d.t + 3, prio: 5 });
  });
  game.traps.forEach((tr) => {
    if (tr.triggeredAt != null) segs.push({ kind: 'close', id: tr.by, start: tr.triggeredAt - 1.6, end: tr.triggeredAt + 3.2, prio: 2.6 });
  });
  game.crates.forEach((c) => {
    if (c.openedAt != null && c.kept && c.kind !== 'middle') segs.push({ kind: 'close', id: c.by, start: c.openedAt - 2.4, end: c.openedAt + 1.8, prio: 1.2 });
  });
  segs.push({ kind: 'feast', start: 296, end: 306, prio: 6 });
  // Each supply drop: ride one crate down, then whoever cracks a drop crate gets a close-up.
  const waves = new Map();
  game.crates.forEach((c) => {
    if (c.kind !== 'drop') return;
    if (c.openedAt != null) segs.push({ kind: 'close', id: c.by, start: c.openedAt - 3, end: c.openedAt + 2.6, prio: 4.2 });
    const first = waves.get(c.fallAt);
    if (!first || (c.openedAt != null && (first.openedAt == null || c.openedAt < first.openedAt))) waves.set(c.fallAt, c);
  });
  const DROP_PRIO = { dragon: 7, barrows: 8, raid: 10 };
  waves.forEach((c) => segs.push({ kind: 'drop', crate: c.id, start: c.appearAt - 9, end: c.appearAt + 3, prio: DROP_PRIO[c.drop] || 7 }));
  segs.push({ kind: 'overview', start: 240, end: 246.5, prio: 5.5 });
  segs.push({ kind: 'overview', start: 480, end: 486, prio: 5.5 });

  const end = game.duration;
  const OPEN = game.countdown + 12;
  const placed = [
    { kind: 'opening', start: 0, end: game.countdown * 0.35 },
    { kind: 'opening', start: game.countdown * 0.35, end: game.countdown * 0.75 },
    { kind: 'opening', start: game.countdown * 0.75, end: game.countdown, blend: true },
    { kind: 'overhead', start: game.countdown, end: OPEN, blend: true },
    { kind: 'hero', id: game.winner, start: Math.max(OPEN, end - 3.5), end: Infinity },
  ];
  segs.filter((s) => s.start < end - 3.5 && s.end > OPEN).sort((a, b) => b.prio - a.prio).forEach((s) => {
    const seg = Object.assign({}, s, { start: Math.max(OPEN, s.start), end: Math.min(end - 3.5, s.end) });
    for (const p of placed) {
      if (seg.start < p.end && seg.end > p.start) {
        // Overlapping something more important: keep the part that doesn't, if it's long enough.
        if (seg.start >= p.start) seg.start = p.end;
        else seg.end = Math.min(seg.end, p.start);
      }
    }
    if (seg.end - seg.start >= 3) placed.push(seg);
  });
  placed.sort((a, b) => a.start - b.start);

  // Fill the quiet stretches: follow someone with something coming up, now and then pull out wide.
  const out = [];
  let lastFollow = null;
  let fills = 0;
  for (let i = 0; i < placed.length; i++) {
    const s = placed[i];
    const prevEnd = out.length ? out[out.length - 1].end : 0;
    let a = prevEnd;
    while (s.start - a > 0.01) {
      // Quiet stretches go: right behind someone, a wider follow, then an overview.
      const beat = fills % 3;
      const len = Math.min(s.start - a, beat === 2 ? 6 : 11);
      if (len < 3 && out.length) {
        out[out.length - 1].end = s.start;
        break;
      }
      if (beat === 2) out.push({ kind: 'overview', start: a, end: a + len });
      else {
        const id = beat === 1 && lastFollow && alive(byId.get(lastFollow), a + len) ? lastFollow : pickFollow(a, lastFollow);
        lastFollow = id;
        out.push(id ? { kind: beat === 0 ? 'behind' : 'follow', id, start: a, end: a + len, blend: beat === 1 } : { kind: 'overview', start: a, end: a + len });
      }
      fills++;
      a += len;
    }
    out.push(Object.assign({}, s, { start: Math.max(s.start, out.length ? out[out.length - 1].end : 0) }));
  }
  out.forEach((s, i) => { s.side = i % 2 ? 1 : -1; });
  return out;
}

function pickFollow(at, avoid) {
  let best = null;
  let bestScore = -1;
  actors.forEach((a) => {
    if (!alive(a, at + 2)) return;
    let score = 0;
    game.hits.forEach((h) => { if ((h.from === a.f.id || h.to === a.f.id) && h.t > at && h.t < at + 25) score += 1; });
    game.crates.forEach((c) => { if (c.by === a.f.id && c.openedAt > at && c.openedAt < at + 20) score += 2; });
    if (a.f.id === avoid) score *= 0.3;
    score += (a.f.id.charCodeAt(1) + Math.floor(at / 30)) % 3 * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = a.f.id;
    }
  });
  return best;
}

function shotAt(time) {
  for (let i = shots.length - 1; i >= 0; i--) if (shots[i].start <= time) return i;
  return 0;
}

function aliveCentroid(time, out) {
  out.set(0, 0, 0);
  let n = 0;
  let spread = 0;
  actors.forEach((a) => {
    if (!alive(a, time)) return;
    out.add(worldAt(a, time, tmp));
    n++;
  });
  if (!n) return 10;
  out.divideScalar(n);
  actors.forEach((a) => {
    if (!alive(a, time)) return;
    spread = Math.max(spread, worldAt(a, time, tmp).distanceTo(out));
  });
  return spread;
}

function frameFollow(id, time, side) {
  const a = byId.get(id);
  const p = worldAt(a, time, tmp);
  const back = worldAt(a, Math.max(0, time - 1.6), tmp2);
  const dir = p.clone().sub(back).setY(0);
  if (dir.lengthSq() < 0.09) dir.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
  dir.normalize();
  if (!alive(a, time)) {
    frameClose(id, time, side);
    return;
  }
  wantPos.copy(p).addScaledVector(dir, -8.5).addScaledVector(UP, 4.8);
  wantPos.x += dir.z * side * 1.5;
  wantPos.z -= dir.x * side * 1.5;
  wantLook.copy(p).addScaledVector(UP, 1).addScaledVector(dir, 2);
}

// Third person, right behind the spoop's back, looking where it looks.
function frameBehind(id, time) {
  const a = byId.get(id);
  if (!alive(a, time)) {
    frameClose(id, time, 1);
    return;
  }
  const p = worldAt(a, time, tmp);
  const fx = Math.sin(a.yaw);
  const fz = Math.cos(a.yaw);
  wantPos.set(p.x - fx * 3.7, p.y + 2.35, p.z - fz * 3.7);
  wantLook.set(p.x + fx * 6, p.y + 1.05, p.z + fz * 6);
}

// The countdown: a crane in over the map, a slow pass along the pedestals at face height, then up overhead.
const OVERHEAD_H = 30;
function smoothstep(u) {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}
function frameOpening(time) {
  const rot = game.map.rot || 0;
  const cd = game.countdown;
  const a1 = cd * 0.35;
  const a2 = cd * 0.75;
  if (time < a1) {
    const u = smoothstep(time / a1);
    const ang = rot + 2.2 - u * 0.9;
    const r = 48 - u * 30;
    wantPos.set(Math.cos(ang) * r, 26 - u * 17, Math.sin(ang) * r);
    wantLook.set(0, 0.5 + (1 - u) * 2, 0);
  } else if (time < a2) {
    // From the crates, looking out at the tributes on their plates.
    const u = (time - a1) / (a2 - a1);
    const ang = rot + 1.3 + u * 1.7;
    const ped = (22 * K);
    wantPos.set(Math.cos(ang) * 0.6, 1.9, Math.sin(ang) * 0.6);
    const la = ang + 0.45;
    wantLook.set(Math.cos(la) * ped, 1.15, Math.sin(la) * ped);
  } else {
    const u = smoothstep((time - a2) / (cd - a2));
    const ang = rot + 3.0;
    const start = new THREE.Vector3(Math.cos(ang) * 0.6, 1.9, Math.sin(ang) * 0.6);
    wantPos.lerpVectors(start, tmp2.set(Math.sin(rot) * 1.5, OVERHEAD_H, Math.cos(rot) * 1.5), u);
    const la = ang + 0.45;
    wantLook.set(Math.cos(la) * 22 * K * (1 - u), 1.25 * (1 - u), Math.sin(la) * 22 * K * (1 - u));
  }
}

function frameClose(id, time, side) {
  const a = byId.get(id);
  const p = worldAt(a, time, tmp);
  const ang = a.yaw + side * 0.9 + time * 0.12;
  wantPos.set(p.x + Math.sin(ang) * 5, p.y + 2.6, p.z + Math.cos(ang) * 5);
  wantLook.copy(p).addScaledVector(UP, 0.8);
}

function frameShot(s, time) {
  if (s.kind === 'opening') frameOpening(time);
  else if (s.kind === 'overhead') {
    // Straight down on the circle, lifting as they scatter: who runs in, who runs out.
    const u = Math.min(1, (time - game.countdown) / 12);
    const h = OVERHEAD_H + u * 16;
    const ang = (game.map.rot || 0) + u * 0.35;
    wantPos.set(Math.sin(ang) * 1.5, h, Math.cos(ang) * 1.5);
    wantLook.set(0, 0, 0);
  } else if (s.kind === 'behind') frameBehind(s.id, time);
  else if (s.kind === 'feast') {
    const ang = (time - 296) * 0.08 + 0.5;
    wantPos.set(Math.cos(ang) * 11, 9, Math.sin(ang) * 11);
    wantLook.set(0, 1.2, 0);
  } else if (s.kind === 'drop') {
    // Low by the landing spot, looking up at the crate as it drifts in.
    const c = game.crates.find((k) => k.id === s.crate);
    const at = view.dropAt(c, time, tmp2);
    const ground = groundPoint(c.x, c.y, tmp);
    const ang = c.face + 0.8 + (time - s.start) * 0.06;
    wantPos.set(ground.x + Math.cos(ang) * 12, ground.y + 2.6 + Math.max(0, at.y - ground.y) * 0.3, ground.z + Math.sin(ang) * 12);
    wantLook.copy(at).lerp(ground, 0.3).addScaledVector(UP, 1.4);
  } else if (s.kind === 'overview') {
    const spread = aliveCentroid(time, wantLook);
    const h = Math.max(16, Math.min(62, 10 + spread * 1.25));
    wantPos.copy(wantLook).add(tmp.set(0, h, h * 0.62));
  } else if (s.kind === 'follow') frameFollow(s.id, time, s.side);
  else if (s.kind === 'close') frameClose(s.id, time, s.side);
  else if (s.kind === 'hero') {
    const a = byId.get(s.id);
    const p = worldAt(a, time, tmp);
    const ang = time * 0.25;
    wantPos.set(p.x + Math.sin(ang) * 5.5, p.y + 2.4, p.z + Math.cos(ang) * 5.5);
    wantLook.copy(p).addScaledVector(UP, 1);
  } else if (s.kind === 'shoulder') {
    const pa = worldAt(byId.get(s.a), time, new THREE.Vector3());
    const pb = worldAt(byId.get(s.b), time, new THREE.Vector3());
    const d = pb.clone().sub(pa).setY(0);
    const len = Math.max(0.01, d.length());
    d.divideScalar(len);
    const back = Math.max(5, Math.min(12, len * 0.35 + 5));
    wantPos.copy(pa).addScaledVector(d, -back).addScaledVector(UP, 3.2 + back * 0.15);
    wantPos.x += -d.z * s.side * 1.8;
    wantPos.z += d.x * s.side * 1.8;
    wantLook.copy(pa).lerp(pb, Math.min(0.6, 6 / len)).addScaledVector(UP, 0.9);
  } else if (s.kind === 'pair') {
    const pa = worldAt(byId.get(s.a), time, new THREE.Vector3());
    const pb = worldAt(byId.get(s.b), time, new THREE.Vector3());
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    const d = pb.clone().sub(pa).setY(0);
    const len = Math.max(0.01, d.length());
    const side = new THREE.Vector3(-d.z / len, 0, d.x / len).multiplyScalar(s.side);
    const dist = Math.max(6.5, len * 0.9 + 4);
    wantPos.copy(mid).addScaledVector(side, dist).addScaledVector(UP, 2.8 + dist * 0.3);
    wantLook.copy(mid).addScaledVector(UP, 0.9);
  }
}

// Free cam: WASD slides the camera and the point it orbits together, Q/E drop and lift, Shift runs.
const held = new Set();
const FLY_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight']);
const fwd = new THREE.Vector3();
const right = new THREE.Vector3();
const step = new THREE.Vector3();
function flyFree(dt) {
  if (!held.size) return;
  world.camera.getWorldDirection(fwd);
  fwd.y = 0;
  if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
  fwd.normalize();
  right.crossVectors(fwd, UP);
  step.set(0, 0, 0);
  if (held.has('KeyW')) step.add(fwd);
  if (held.has('KeyS')) step.sub(fwd);
  if (held.has('KeyD')) step.add(right);
  if (held.has('KeyA')) step.sub(right);
  if (held.has('KeyE')) step.y += 1;
  if (held.has('KeyQ')) step.y -= 1;
  if (step.lengthSq() === 0) return;
  // Faster when the camera is pulled out, so crossing the map from high up doesn't crawl.
  const dist = world.camera.position.distanceTo(world.controls.target);
  const fast = held.has('ShiftLeft') || held.has('ShiftRight') ? 2.6 : 1;
  step.normalize().multiplyScalar(dt * (4 + dist * 0.22) * fast);
  // Keep the orbit point over the arena, not out in the hills.
  const lim = (game.map.R + 10) * K;
  const nx = world.controls.target.x + step.x;
  const nz = world.controls.target.z + step.z;
  const over = Math.hypot(nx, nz) - lim;
  if (over > 0) {
    const d = Math.hypot(nx, nz);
    step.x -= (nx / d) * over;
    step.z -= (nz / d) * over;
  }
  world.camera.position.add(step);
  world.controls.target.add(step);
  world.controls.target.y = Math.min(world.controls.target.y, 20);
  const floor = view.heightAt(world.controls.target.x / K, world.controls.target.z / K);
  if (world.controls.target.y < floor) {
    const lift = floor - world.controls.target.y;
    world.controls.target.y += lift;
    world.camera.position.y += lift;
  }
  const camFloor = view.heightAt(world.camera.position.x / K, world.camera.position.z / K) + 0.6;
  if (world.camera.position.y < camFloor) world.camera.position.y = camFloor;
}

function updateCamera(dt) {
  if (mode === 'free') {
    flyFree(dt);
    world.controls.update();
    camLook.copy(world.controls.target);
    return;
  }
  let rate = 3.2;
  if (mode === 'behind') {
    // Once the one we're riding with has been down a few seconds, ride with whoever got them.
    const a = byId.get(followId);
    if (!a || (!alive(a, t) && t - a.deathT > 3.5)) {
      const next = a && a.deathBy && alive(byId.get(a.deathBy), t) ? a.deathBy : (actors.find((x) => alive(x, t)) || {}).f;
      followId = typeof next === 'string' ? next : next ? next.id : null;
      snapCam = true;
      markFollow();
    }
    if (followId) frameBehind(followId, t);
    rate = 6;
  } else {
    const i = shotAt(t);
    if (i !== shotIndex) {
      if (!shots[i].blend || shotIndex < 0) snapCam = true;
      shotIndex = i;
    }
    const s = shots[i];
    frameShot(s, t);
    if (s.kind === 'behind') rate = 6;
    else if (s.kind === 'opening') rate = 5;
  }
  const ground = view.heightAt(wantPos.x / K, wantPos.z / K) + 1.2;
  if (wantPos.y < ground) wantPos.y = ground;
  const k = snapCam ? 1 : 1 - Math.exp(-dt * rate);
  snapCam = false;
  camPos.lerp(wantPos, k);
  camLook.lerp(wantLook, k);
  world.camera.position.copy(camPos);
  world.camera.lookAt(camLook);
}

// Who the cinematic camera is on right now, so "Behind" can pick up from there.
function currentSubject() {
  const s = shots[shotAt(t)];
  const id = s && (s.id || s.a);
  if (id && alive(byId.get(id), t)) return id;
  const live = actors.filter((a) => alive(a, t));
  return live.length ? live[0].f.id : null;
}

function markFollow() {
  actors.forEach((a) => a.unit && a.unit.classList.toggle('is-follow', mode === 'behind' && a.f.id === followId));
}

function setMode(next, id) {
  mode = next;
  followId = next === 'behind' ? id || followId || currentSubject() : null;
  world.controls.enabled = next === 'free';
  if (next === 'free') {
    world.controls.target.copy(camLook);
    world.camera.position.copy(camPos);
    world.controls.update();
  }
  snapCam = true;
  shotIndex = -1;
  document.querySelectorAll('[data-cam]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cam === next)));
  markFollow();
}

// ---- Spoops each frame ----
function approachAngle(cur, want, k) {
  let d = want - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return cur + d * k;
}
function activeAttack(actor, time) {
  for (let i = actor.attacks.length - 1; i >= 0; i--) {
    const w = actor.attacks[i];
    if (w.start <= time && time < w.start + w.dur) return w;
    if (w.start + 5 < time) break;
  }
  return null;
}

function poseActors(dt) {
  const turn = snapCam ? 1 : 1 - Math.exp(-dt * 10);
  actors.forEach((a) => {
    const lo = loadoutAt(a, t);
    if (a.sig !== lo.sig || !a.obj) {
      if (a.obj) world.scene.remove(a.obj.root);
      let obj = a.cache.get(lo.sig);
      if (!obj) {
        obj = buildSpoop({ name: a.f.name, equipped: lo.equipped, style: lo.style });
        a.cache.set(lo.sig, obj);
      }
      a.obj = obj;
      a.sig = lo.sig;
      world.scene.add(obj.root);
    }
  });
  actors.forEach((a) => {
    const s = sample(a, t);
    a.sample = s;
    groundPoint(s.x, s.y, a.pos);
    if (t < game.countdown + 0.5) {
      const ped = game.map.pedestals[actors.indexOf(a)];
      if (ped && Math.hypot(ped.x - s.x, ped.y - s.y) < 1) a.pos.y += 0.09;
    }
    a.obj.root.position.copy(a.pos);
  });
  actors.forEach((a) => {
    const s = a.sample;
    const dead = !alive(a, t);
    const before = sample(a, t - 0.15);
    const after = sample(a, t + 0.15);
    const spd = Math.hypot(after.x - before.x, after.y - before.y) * K / 0.3;
    const low = !dead && (s.flag === 'hide' || s.flag === 'sneak');
    const move = dead || (s.flag && s.flag !== 'sneak') ? 0 : Math.max(0, Math.min(1.5, (spd - 0.08) / 0.9));
    const swing = dead ? null : activeAttack(a, t);
    let attack = swing ? { kind: swing.kind, u: (t - swing.start) / swing.dur } : null;
    let brace = 0;
    let hurt = dead ? 0 : hurtAt(a, t);
    if (!dead && s.flag === 'loot') {
      attack = { kind: 'punch', u: 0.4 + Math.abs(Math.sin(t * 9)) * 0.08 };
      brace = 0.85;
    } else if (!dead && s.flag === 'stuck') {
      brace = 1;
      hurt = Math.max(hurt, Math.abs(Math.sin(t * 7)) * 0.25);
    } else if (!dead && s.flag === 'rest') brace = 0.55;
    // Crouched in cover, or creeping up on someone.
    a.crouch += ((low ? (s.flag === 'hide' ? 1 : 0.7) : 0) - a.crouch) * Math.min(1, dt * 8);
    if (a.crouch > 0.01 && !attack) brace = Math.max(brace, a.crouch);
    a.obj.root.position.y -= a.crouch * 0.14;

    let face = null;
    const killer = dead && byId.get(a.deathBy);
    if (killer) face = killer.pos;
    else if (swing) face = byId.get(game.hits[swing.idx].to).pos;
    else if (s.target && byId.get(s.target)) face = byId.get(s.target).pos;
    if (face && face.distanceToSquared(a.pos) > 0.0001) {
      a.yaw = approachAngle(a.yaw, Math.atan2(face.x - a.pos.x, face.z - a.pos.z), turn);
    } else if (s.face != null && (move > 0.1 || s.flag)) {
      a.yaw = approachAngle(a.yaw, Math.atan2(Math.cos(s.face), Math.sin(s.face)), turn);
    }
    if (s.flag === 'stuck') a.yaw += Math.sin(t * 11) * 0.02;
    a.obj.root.rotation.y = a.yaw;
    a.obj.pose({
      walk: walked(a, s) * (Math.PI * 2 / 1.15),
      move,
      attack,
      hurt,
      deathTime: dead ? t - a.deathT : null,
      breathe: t + a.f.id.length,
      brace,
    });
  });
}

function shotsAt() {
  const list = [];
  actors.forEach((a) => {
    if (!alive(a, t)) return;
    a.attacks.forEach((w) => {
      if (w.style === 'melee' || t < w.launch || t >= w.launch + w.flight) return;
      const hit = game.hits[w.idx];
      const v = byId.get(hit.to);
      const from = a.obj.launchPoint(new THREE.Vector3());
      const to = v.pos.clone().addScaledVector(UP, 1.0);
      const u = (t - w.launch) / w.flight;
      if (w.style === 'magic') list.push({ kind: 'orb', from, to, u, color: w.look.spellColor });
      else list.push({ kind: projectileKind(w.look), from, to, u });
    });
  });
  return list;
}

// ---- Overlay: tags, hitsplats, crate pops ----
const splatPool = [];
const popPool = [];
function poolEl(list, i, cls) {
  while (list.length <= i) {
    const el = document.createElement('div');
    el.className = cls;
    overlay.appendChild(el);
    list.push(el);
  }
  const el = list[i];
  el.hidden = false;
  return el;
}
function toScreen(v) {
  proj.copy(v).project(world.camera);
  if (proj.z > 1) return null;
  const w = overlay.clientWidth;
  const h = overlay.clientHeight;
  return { x: (proj.x * 0.5 + 0.5) * w, y: (-proj.y * 0.5 + 0.5) * h };
}

function drawOverlay() {
  const cam = world.camera.position;
  actors.forEach((a) => {
    const dead = !alive(a, t);
    const far = a.pos.distanceTo(cam) > 40;
    const gone = dead && t - a.deathT > 6;
    const p = !far && !gone ? toScreen(tmp.copy(a.pos).addScaledVector(UP, 2.05)) : null;
    a.tag.hidden = !p;
    if (!p) return;
    a.tag.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
    a.tag.classList.toggle('is-dead', dead);
    a.tagHp.style.width = (100 * hpAt(a, t) / a.f.maxHp).toFixed(1) + '%';
    const on = dead ? null : prayerAt(a, t);
    const cls = 'hg-overhead' + (on && on.protect ? ' is-' + on.protect : '') + (on && on.boost ? ' is-boost' : '');
    if (a.tagPray.className !== cls) {
      a.tagPray.className = cls;
      a.tagPray.title = on ? [on.protect && SIM.PRAYER_NAME[on.protect], on.boost].filter(Boolean).join(' + ') : '';
    }
    a.tagPray.hidden = !(on && on.protect);
    a.tag.classList.toggle('is-boost', !!(on && on.boost));
    const flag = !dead && a.sample ? a.sample.flag : '';
    a.tag.classList.toggle('is-hidden', flag === 'hide' || flag === 'sneak');
  });

  let si = 0;
  game.hits.forEach((h) => {
    if (h.t > t || t - h.t > 1.1) return;
    const v = byId.get(h.to);
    if (!v || v.pos.distanceTo(cam) > 45) return;
    const p = toScreen(tmp.copy(v.pos).addScaledVector(UP, 1.1));
    if (!p) return;
    const el = poolEl(splatPool, si++, 'r3d-splat');
    const age = (t - h.t) / 1.1;
    el.textContent = String(h.amount);
    el.className = 'r3d-splat' + (h.amount > 0 ? '' : ' is-miss') + (h.prayed && h.amount > 0 ? ' is-prayed' : '') + (h.sneak ? ' is-sneak' : '') + (h.from === 'zone' ? ' is-zone' : h.from === 'trap' ? ' is-trap' : '');
    el.style.opacity = age > 0.75 ? String(1 - (age - 0.75) / 0.25) : '1';
    el.style.transform = `translate(${p.x - 13 + ((h.t * 37) % 1 - 0.5) * 16}px, ${p.y - 12 - age * 18}px)`;
  });
  for (let i = si; i < splatPool.length; i++) splatPool[i].hidden = true;

  let pi = 0;
  game.crates.forEach((c) => {
    const drop = c.kind === 'drop';
    // An unopened drop wears its name, falling or landed, so it reads from across the map.
    if (drop && t >= c.fallAt && (c.openedAt == null || t < c.openedAt)) {
      const pos = view.dropAt(c, t, tmp).addScaledVector(UP, t < c.appearAt ? 4.4 : 1.5);
      if (pos.distanceTo(cam) > 110) return;
      const p = toScreen(pos);
      if (!p) return;
      const el = poolEl(popPool, pi++, 'r3d-hz-label hg-pop');
      el.className = 'r3d-hz-label hg-pop hg-drop-tag is-' + c.drop;
      const name = SIM.DROP_NAME[c.drop];
      el.textContent = name[0].toUpperCase() + name.slice(1);
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      el.style.opacity = '1';
      return;
    }
    const life = drop ? 3.6 : 2.6;
    if (c.openedAt == null || t < c.openedAt || t - c.openedAt > life || !c.item) return;
    const pos = groundPoint(c.x, c.y, tmp).addScaledVector(UP, 1.1 + (t - c.openedAt) * 0.25);
    if (pos.distanceTo(cam) > (drop ? 70 : 40)) return;
    const p = toScreen(pos);
    if (!p) return;
    const el = poolEl(popPool, pi++, 'r3d-hz-label hg-pop');
    el.className = 'r3d-hz-label hg-pop' + (drop ? ' is-drop is-' + c.drop : '') + (c.kept ? '' : ' is-left');
    el.textContent = SIM.itemLabel(c.item);
    el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
    const age = (t - c.openedAt) / life;
    el.style.opacity = age > 0.7 ? String(1 - (age - 0.7) / 0.3) : '1';
  });
  for (let i = pi; i < popPool.length; i++) popPool[i].hidden = true;
}

// ---- HUD ----
function buildParty() {
  const party = $('hg-party');
  party.innerHTML = '';
  actors.forEach((a) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hg-tribute';
    el.dataset.id = a.f.id;
    el.title = `${a.f.name} · combat ${a.f.combat} · click to ride behind`;
    el.innerHTML = `<img alt="" src="${a.face}"><span>${esc(a.f.name)}</span><em></em><i><b></b></i><u><b></b></u>`;
    el.addEventListener('click', () => {
      if (mode === 'behind' && followId === a.f.id) setMode('cinematic');
      else setMode('behind', a.f.id);
    });
    party.appendChild(el);
    a.unit = el;
    a.unitBar = el.querySelector('i b');
    a.unitPray = el.querySelector('u b');
    a.unitText = el.querySelector('em');
  });
}

function kills(id, time) {
  return game.deaths.filter((d) => d.by === id && d.t <= time).length;
}

function drawHud() {
  const left = actors.filter((a) => alive(a, t)).length;
  actors.forEach((a) => {
    const dead = !alive(a, t);
    const hp = hpAt(a, t);
    const lo = loadoutAt(a, t);
    const cls = 'hg-tribute is-' + lo.style + (dead ? ' is-dead' : '') + (!dead && hp / a.f.maxHp < 0.3 ? ' is-low' : '') + (mode === 'behind' && followId === a.f.id ? ' is-follow' : '') + (!dead && prayerAt(a, t) ? ' is-praying' : '');
    if (a.unit.className !== cls) a.unit.className = cls;
    a.unitBar.style.width = dead ? '0%' : (100 * hp / a.f.maxHp).toFixed(1) + '%';
    a.unitPray.style.width = dead ? '0%' : (100 * prayAt(a, t) / Math.max(1, a.f.maxPray)).toFixed(1) + '%';    const k = kills(a.f.id, t);
    const txt = k ? '\u2694' + k : '';
    if (a.unitText.textContent !== txt) a.unitText.textContent = txt;
  });

  const since = t - game.countdown;
  $('hg-time').textContent = since < 0 ? '0:00' : mmss(since);
  $('hg-left').textContent = String(left);
  const rr = SIM.ringRadius(t);
  let fog = '';
  if (t < 240) fog = `Fog in ${mmss(240 - t)}`;
  else if (t < 400) fog = 'Fog closing';
  else if (t < 480) fog = `Fog moves in ${mmss(480 - t)}`;
  else if (t < 560) fog = 'Fog closing';
  else fog = rr > 0 ? 'Final circle' : 'Collapse';
  const nextDrop = (SIM.DROPS || []).find((d) => t < d.at + SIM.DROP_FALL);
  if (nextDrop && t >= nextDrop.at - 30) fog += t < nextDrop.at ? ` · Drop in ${mmss(nextDrop.at - t)}` : ' · Drop landing';
  $('hg-fog').textContent = fog;

  // The countdown: a big number in a ring that drains each second, then the games begin.
  const cd = $('hg-countdown');
  page.classList.toggle('is-opening', t < game.countdown + 2.2);
  if (t < game.countdown) {
    const n = Math.ceil(game.countdown - t);
    cd.hidden = false;
    cd.classList.remove('is-go');
    cd.classList.toggle('is-final', n <= 3);
    const num = cd.querySelector('.hg-cd-num');
    if (num.textContent !== String(n)) {
      num.textContent = String(n);
      num.style.animation = 'none';
      void num.offsetWidth;
      num.style.animation = '';
    }
    cd.querySelector('.hg-cd-ring circle.is-left').style.strokeDashoffset = String(((Math.ceil(game.countdown - t) - (game.countdown - t))) * 289);
    cd.querySelector('.hg-cd-kicker').textContent = 'The games begin in';
  } else if (t < game.countdown + 2.2) {
    cd.hidden = false;
    cd.classList.add('is-go');
    cd.querySelector('.hg-cd-num').textContent = '';
    cd.querySelector('.hg-cd-kicker').textContent = 'Let the games begin';
  } else cd.hidden = true;

  // A fallen tribute: their face in the sky, the way the arena shows the dead.
  const fall = $('hg-fallen');
  const recent = game.deaths.filter((d) => d.t <= t && t - d.t < 5).pop();
  if (recent && t < game.duration) {
    const v = byId.get(recent.id);
    const by = recent.by ? byId.get(recent.by) : null;
    const remain = actors.filter((a) => alive(a, recent.t + 0.01)).length;
    const how = by ? `Killed by ${by.f.name}` : recent.cause === 'zone' ? 'Taken by the fog' : 'Caught in a trap';
    const key = recent.id + ':' + recent.t;
    if (fall.dataset.key !== key) {
      fall.dataset.key = key;
      fall.innerHTML = `<div class="hg-fallen-frame"><img alt="" src="${v.fallen}"></div>`
        + `<div class="hg-fallen-copy"><small>Fallen</small><b>${esc(v.f.name)}</b>`
        + (v.f.owner ? `<em>${esc(v.f.owner)}</em>` : '')
        + `<span>${esc(how)}</span><strong>${remain} remain</strong></div>`;
    }
    const age = t - recent.t;
    fall.style.opacity = String(age < 0.4 ? age / 0.4 : age > 4.2 ? Math.max(0, (5 - age) / 0.8) : 1);
    fall.classList.toggle('is-grey', age > 1.4);
    fall.hidden = false;
  } else {
    fall.hidden = true;
    fall.dataset.key = '';
  }

  const feed = $('hg-feed');
  const lines = [];
  for (let i = game.feed.length - 1; i >= 0 && lines.length < 7; i--) {
    const e = game.feed[i];
    if (e.t > t || e.minor) continue;
    lines.push(`<li class="is-${e.kind}"><time>${mmss(Math.max(0, e.t - game.countdown))}</time> ${esc(e.text)}</li>`);
  }
  const html = lines.reverse().join('');
  if (feed.dataset.html !== html) {
    feed.innerHTML = html;
    feed.dataset.html = html;
  }

  if (t >= game.duration && !ended) {
    ended = true;
    showEnd();
  }
}

function showEnd() {
  const card = $('hg-card');
  const w = byId.get(game.winner);
  // The server's payout is what counts, so a live game shows its gold rather than recounting it.
  const paid = liveEvent ? new Map((liveEvent.results || []).map((row) => [row.name, Number(row.gold) || 0])) : null;
  const rows = game.standings.map((id, i) => {
    const a = byId.get(id);
    const d = game.deaths.find((x) => x.id === id);
    const k = kills(id, Infinity);
    const note = d ? (d.by ? `killed by ${byId.get(d.by).f.name}` : d.cause === 'zone' ? 'the fog' : 'a trap') + ` at ${mmss(d.t - game.countdown)}` : 'survived';
    const gold = paid && paid.get(a.f.name) ? ` · +${paid.get(a.f.name).toLocaleString('en-US')} gold` : '';
    return `<li class="${i === 0 ? 'is-pick' : ''}"><span><img alt="" src="${a.face}">${i + 1}. ${esc(a.f.name)}</span><span class="is-dim">${k} kill${k === 1 ? '' : 's'} · ${esc(note)}${gold}</span></li>`;
  }).join('');
  const standing = game.fighters.length - game.deaths.length;
  const victors = liveEvent && Array.isArray(liveEvent.victors) && liveEvent.victors.length > 1 ? liveEvent.victors : null;
  card.querySelector('.r3d-card-kicker').textContent = victors ? 'The victor prize is split' : 'Victor of the Spoop Games';
  card.querySelector('.r3d-card-title').innerHTML = victors
    ? esc(victors.join(' · '))
    : `<img class="hg-victor" alt="" src="${w.fallen}">${esc(w.f.name)}`;
  const lead = standing > 1
    ? `Time ran out with ${standing} still standing.`
    : `Last one standing after ${mmss(game.duration - game.countdown)}.`;
  card.querySelector('.r3d-card-body').innerHTML = `<p>${lead}</p><ul class="hg-standings">${rows}</ul>`;
  card.hidden = false;
  sound.music('victory');
}

// ---- Minimap ----
let miniBase = null;
const BIOME_COLOR = { meadow: '#6a9a3a', forest: '#355f22', swamp: '#56603a', ruins: '#8a8c72', desert: '#d8c08a' };
const DROP_COLOR = { dragon: '#ff5a3a', barrows: '#9affc0', raid: '#d68aff' };
function buildMini() {
  const c = document.createElement('canvas');
  const S = 180;
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const R = game.map.R;
  const step = 3;
  for (let py = 0; py < S; py += step) {
    for (let px = 0; px < S; px += step) {
      const x = ((px + step / 2) / S * 2 - 1) * R;
      const y = ((py + step / 2) / S * 2 - 1) * R;
      if (Math.hypot(x, y) > R) continue;
      g.fillStyle = SIM.poolAt(game.map, x, y) ? '#3b4628' : BIOME_COLOR[SIM.biomeAt(game.map, x, y)];
      g.fillRect(px, py, step, step);
    }
  }
  g.fillStyle = '#9b968a';
  g.beginPath();
  g.arc(S / 2, S / 2, (11 / R) * S / 2, 0, Math.PI * 2);
  g.fill();
  miniBase = c;
}
function drawMini() {
  const c = $('hg-mini');
  const g = c.getContext('2d');
  const S = c.width;
  const R = game.map.R;
  const m = (x) => (x / R + 1) * S / 2;
  g.clearRect(0, 0, S, S);
  g.save();
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#4a5560';
  g.fillRect(0, 0, S, S);
  g.drawImage(miniBase, 0, 0, S, S);
  game.crates.forEach((k) => {
    if (k.appearAt > t) return;
    if (k.openedAt != null && t >= k.openedAt + CRATE_GONE) return;
    const open = k.openedAt != null && t >= k.openedAt;
    if (k.kind === 'drop' && !open) return;
    g.fillStyle = open ? 'rgba(60, 40, 20, 0.7)' : '#5fd0ff';
    g.fillRect(m(k.x) - 1.5, m(k.y) - 1.5, 3, 3);
  });
  // Supply drops: a pulsing ring where one is coming down, a diamond once it's there.
  game.crates.forEach((k) => {
    if (k.kind !== 'drop' || t < k.fallAt || (k.openedAt != null && t >= k.openedAt)) return;
    const x = m(k.x);
    const y = m(k.y);
    const col = DROP_COLOR[k.drop] || '#fff';
    const pulse = (t * 1.2) % 1;
    g.strokeStyle = col;
    g.globalAlpha = 1 - pulse;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(x, y, 3 + pulse * 7, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
    if (t < k.appearAt) {
      g.setLineDash([2, 2]);
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      return;
    }
    g.fillStyle = col;
    g.strokeStyle = '#000';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y - 4.5);
    g.lineTo(x + 4, y);
    g.lineTo(x, y + 4.5);
    g.lineTo(x - 4, y);
    g.closePath();
    g.fill();
    g.stroke();
  });
  game.traps.forEach((k) => {
    if (k.triggeredAt == null || t < k.triggeredAt) return;
    g.strokeStyle = '#ff6a5a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(m(k.x) - 2, m(k.y) - 2);
    g.lineTo(m(k.x) + 2, m(k.y) + 2);
    g.moveTo(m(k.x) + 2, m(k.y) - 2);
    g.lineTo(m(k.x) - 2, m(k.y) + 2);
    g.stroke();
  });
  const rr = SIM.ringRadius(t);
  if (rr < R + 6) {
    g.fillStyle = 'rgba(120, 60, 200, 0.28)';
    g.beginPath();
    g.rect(0, 0, S, S);
    g.arc(m(game.map.ring.x), m(game.map.ring.y), Math.max(0, rr / R * S / 2), 0, Math.PI * 2, true);
    g.fill('evenodd');
    g.strokeStyle = '#d4b0ff';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(m(game.map.ring.x), m(game.map.ring.y), Math.max(0, rr / R * S / 2), 0, Math.PI * 2);
    g.stroke();
  }
  const STYLE = { melee: '#e0563a', ranged: '#6fd04a', magic: '#5a8cff' };
  actors.forEach((a) => {
    const s = a.sample || sample(a, t);
    const x = m(s.x);
    const y = m(s.y);
    if (!alive(a, t)) {
      g.fillStyle = 'rgba(200, 200, 200, 0.6)';
      g.fillRect(x - 1, y - 1, 2, 2);
      return;
    }
    const style = loadoutAt(a, t).style;
    const me = mode === 'follow' && followId === a.f.id;
    g.fillStyle = STYLE[style] || '#fff';
    g.strokeStyle = me ? '#ffff00' : '#000';
    g.lineWidth = me ? 2 : 1;
    g.beginPath();
    g.arc(x, y, me ? 4 : 3, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  });
  // Where the camera is looking.
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(m(camLook.x / K), m(camLook.z / K), 6, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

// Only what the clock actually played through makes a sound; a scrub jumps quietly.
function cueSfx(prev, now) {
  if (!(now > prev) || now - prev > 1.25) return;
  const cd = game.countdown;
  for (let s = Math.floor(prev) + 1; s <= now; s++) {
    if (s >= cd - 5 && s < cd) sfx.tick(s >= cd - 3);
  }
  if (prev < cd && now >= cd) sfx.horn();
  game.feed.forEach((e) => {
    if (e.kind === 'drop' && e.t > prev && e.t <= now && /incoming/.test(e.text)) sfx.chime();
  });
  const landed = new Set();
  game.crates.forEach((c) => {
    if (c.kind === 'drop' && c.appearAt > prev && c.appearAt <= now && !landed.has(c.appearAt)) {
      landed.add(c.appearAt);
      sfx.thud();
    }
  });
  game.deaths.forEach((d) => {
    if (d.t > prev && d.t <= now) sfx.cannon();
  });
}

// ---- Loop ----
let last = performance.now();
let soundAt = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (game) {
    if (playing && t < game.duration) t = Math.min(game.duration, t + dt * speed);
    world.update(dt);
    view.update(t);
    poseActors(dt);
    updateCamera(dt);
    view.clearView(world.camera.position, camLook);
    world.sun.position.copy(camLook).add(tmp.set(14, 30, 10));
    world.sun.target.position.copy(camLook);
    world.scene.updateMatrixWorld();
    fx.drawProjectiles(shotsAt());
    sound.cue(game, soundAt, t);
    cueSfx(soundAt, t);
    soundAt = t;
    world.render();
    drawOverlay();
    drawHud();
    drawMini();
    const scrub = $('hg-scrub');
    if (document.activeElement !== scrub) scrub.value = String(t);
    $('hg-clock').textContent = `${mmss(t)} / ${mmss(game.duration)}`;
  }
  requestAnimationFrame(frame);
}

// ---- Controls ----
function resize() {
  world.resize();
}
window.addEventListener('resize', resize);

$('hg-pause').addEventListener('click', () => {
  if (game && t >= game.duration) {
    t = 0;
    ended = false;
    $('hg-card').hidden = true;
    snapCam = true;
    playing = true;
    sound.music('fight');
  } else playing = !playing;
  $('hg-pause').textContent = playing ? 'Pause' : 'Play';
});
$('hg-scrub').addEventListener('input', (ev) => {
  t = Number(ev.target.value) || 0;
  snapCam = true;
  if (t < game.duration) {
    ended = false;
    $('hg-card').hidden = true;
  }
});
$('hg-speed').addEventListener('change', (ev) => { speed = Number(ev.target.value) || 1; });
$('hg-new').addEventListener('click', () => {
  const seed = $('hg-seed').value.trim() || randomSeed();
  $('hg-seed').value = seed;
  const n = Number($('hg-count').value) || 12;
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  url.searchParams.set('n', String(n));
  history.replaceState(null, '', url);
  load(seed, SIM.fakeRoster(seed, n));
});
$('hg-reroll').addEventListener('click', () => {
  $('hg-seed').value = randomSeed();
  $('hg-new').click();
});
document.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.cam)));
$('hg-pixel').addEventListener('change', (ev) => { world.setPixel(ev.target.checked); page.classList.toggle('is-pixel', ev.target.checked); });
$('hg-ps1').addEventListener('change', (ev) => world.setPs1(ev.target.checked));
$('hg-names').addEventListener('change', (ev) => page.classList.toggle('no-names', !ev.target.checked));
$('hg-sound').addEventListener('click', () => {
  sound.setOn(!sound.on);
  $('hg-sound').classList.toggle('is-off', !sound.on);
});
window.addEventListener('pointerdown', () => { sound.unlock(); sfx.unlock(); });
window.addEventListener('keydown', (ev) => {
  sound.unlock();
  sfx.unlock();
  if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
  if (mode === 'free' && FLY_KEYS.has(ev.code) && !ev.metaKey && !ev.ctrlKey) {
    held.add(ev.code);
    ev.preventDefault();
    return;
  }
  if (ev.code === 'Space') {
    ev.preventDefault();
    $('hg-pause').click();
  }
});

window.addEventListener('keyup', (ev) => held.delete(ev.code));
window.addEventListener('blur', () => held.clear());

function randomSeed() {
  const words = ['ember', 'moss', 'thorn', 'dune', 'bog', 'rune', 'ash', 'fern', 'gloom', 'flint', 'reed', 'cairn'];
  return words[Math.floor(Math.random() * words.length)] + '-' + Math.floor(Math.random() * 900 + 100);
}

// ---- Live: tonight's real game from the server ----
// The server keeps the seed and the roster, so the same game is rebuilt here and played on its clock.
let liveEvent = null;
let livePoll = 0;
let waitTimer = 0;

function waitCard(kicker, title, body) {
  const card = $('hg-card');
  card.querySelector('.r3d-card-kicker').textContent = kicker;
  card.querySelector('.r3d-card-title').textContent = title;
  card.querySelector('.r3d-card-body').innerHTML = body;
  card.hidden = false;
}

function countdownCard(card) {
  const at = Date.parse(card.nextAt);
  const tick = () => {
    const left = Math.max(0, at - Date.now());
    const mm = Math.floor(left / 60000);
    const ss = Math.floor((left % 60000) / 1000);
    waitCard('The Spoop Games', 'Starts ' + String(card.nextLabel || '').replace(/^.*?, .*?, /, ''),
      `<p>${left > 0 ? 'In ' + mm + ':' + String(ss).padStart(2, '0') : 'Any second now'}</p>` +
      (card.nextDetail ? `<p class="is-dim">${esc(card.nextDetail)}</p>` : ''));
  };
  window.clearInterval(waitTimer);
  tick();
  waitTimer = window.setInterval(tick, 1000);
  return Math.max(0, at - Date.now());
}

function playLive(last) {
  window.clearInterval(waitTimer);
  liveEvent = last;
  const h = last.hunger;
  const prize = Number(last.victorPrize) || 0;
  const perKill = Number(last.perKill) || 0;
  load(h.seed, h.roster, `${h.roster.length} spoops · ${perKill.toLocaleString('en-US')} gold a kill · ${prize.toLocaleString('en-US')} to the victor`);
  // Joining late lands where everyone else is; after the end it goes straight to the standings.
  // A game the server ran late starts when it ran, which is the reveal less the show.
  const revealAt = Date.parse(last.revealAt || '');
  const startAt = Number.isFinite(revealAt) && last.showMs ? revealAt - last.showMs : Date.parse(last.at);
  t = Math.max(0, Math.min(game.duration, (Date.now() - startAt) / 1000));
  snapCam = true;
  $('hg-party').hidden = false;
  page.classList.remove('is-waiting');
  page.classList.toggle('no-names', !$('hg-names').checked);
}

async function watchLive() {
  window.clearTimeout(livePoll);
  let card;
  try {
    card = await (await fetch('/api/arena')).json();
  } catch (err) {
    waitCard('The Spoop Games', 'Could not reach the arena', '<p class="is-dim">Trying again shortly.</p>');
    livePoll = window.setTimeout(watchLive, 10000);
    return;
  }
  if (card && card.frozen) {
    waitCard('The Spoop Games', card.title || 'The world is frozen', `<p class="is-dim">${esc(card.message || 'The database is offline. This page keeps checking.')}</p>`);
    livePoll = window.setTimeout(watchLive, 60000);
    return;
  }
  const last = card && card.last;
  const now = Date.now();
  const hungerLast = last && last.kind === 'hunger' && last.hunger ? last : null;
  const upcoming = card && card.nextKind === 'hunger' && card.nextAt ? card : null;
  const stillShowing = hungerLast && now < Date.parse(hungerLast.revealAt || hungerLast.at) + 30 * 60 * 1000;
  if (hungerLast && (stillShowing || !upcoming)) {
    playLive(hungerLast);
    return;
  }
  if (upcoming) {
    const left = countdownCard(upcoming);
    livePoll = window.setTimeout(watchLive, left > 60000 ? 15000 : 3000);
    return;
  }
  waitCard('The Spoop Games', 'Nothing scheduled', '<p class="is-dim">The next Spoop Games shows up here when one is set.</p>');
}

const params = new URLSearchParams(location.search);
const isLive = params.has('live');
const startSeed = params.get('seed') || (isLive ? 'lobby' : randomSeed());
const startN = Math.max(4, Math.min(16, Number(params.get('n')) || 12));
$('hg-seed').value = startSeed;
$('hg-count').value = String(startN);
world.setPixel($('hg-pixel').checked);
page.classList.toggle('is-pixel', $('hg-pixel').checked);
world.setPs1($('hg-ps1').checked);
resize();
if (isLive) {
  page.classList.add('is-live', 'is-waiting');
  [$('hg-seed').closest('label'), $('hg-count').closest('label'), $('hg-new'), $('hg-reroll')].forEach((el) => { if (el) el.style.display = 'none'; });
  load(startSeed, SIM.fakeRoster(startSeed, startN), 'Waiting for the Spoop Games');
  playing = false;
  $('hg-pause').textContent = 'Play';
  page.classList.add('no-names');
  $('hg-party').hidden = true;
  watchLive();
} else {
  load(startSeed, SIM.fakeRoster(startSeed, startN));
}
requestAnimationFrame(frame);
window.hunger = { get game() { return game; }, get t() { return t; }, set t(v) { t = v; snapCam = true; }, setMode, shots: () => shots, world };
