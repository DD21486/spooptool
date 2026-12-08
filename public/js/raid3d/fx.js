// Ground warnings, thrown blobs, flames, arrows and spells. Everything here is a pure
// function of fight time, so pausing or scrubbing the timeline shows the same frame.
import * as THREE from 'three';
import { K, toWorld } from './world.js';

const TONES = {
  fire: '#f97316', ice: '#7dd3fc', poison: '#4ade80', shock: '#facc15', moss: '#84cc16',
  bomb: '#ec4899', lava: '#f97316', acid: '#84cc16', 'acid-spit': '#a8e040', swipe: '#fb923c', shadow: '#1f2937',
  spine: '#d8d0b8', bolt: '#c4b5fd', blast: '#ff8a3a', spike: '#d8d8e0', tentacle: '#a855f7', bounce: '#c084fc', rock: '#9a948a',
  'discord-magic': '#7a5aff', 'discord-range': '#5aff7a', 'discord-melee': '#ff5a5a',
  'orb-magic': '#5a8aff', 'orb-range': '#5aff7a', 'orb-melee': '#ff5a5a',
  wave: '#5ac8ff', smoke: '#6a6a72', swing: '#e8501a', claw: '#e8501a',
  moon: '#fde68a', 'moon-dim': '#a8a29e', blood: '#e11d48', web: '#f4f4f5',
};
// Attacks that leave the boss's mouth as a fast shot and land on their circle.
const SHOTS = new Set(['barrage', 'orb', 'bolt', 'discord', 'shock', 'spit']);
// Breath attacks spray from the mouth onto their area.
const BREATH = { fire: 'fire', breath: 'fire', ice: 'ice', poison: 'poison', dirt: 'dirt' };

// Breath is the attack id, or a lane/mark whose colour is a spray (Zulrah's lava bolt, lava pools).
function breathOf(hz) {
  if (hz.kind === 'pool' || hz.kind === 'moon' || isShot(hz)) return null;
  if (BREATH[hz.attack]) return BREATH[hz.attack];
  if (hz.tone === 'fire' || hz.tone === 'lava' || hz.tone === 'bomb') return 'fire';
  if (hz.tone === 'ice') return 'ice';
  if (hz.tone === 'poison' || hz.tone === 'acid' || hz.tone === 'acid-spit') return 'poison';
  return null;
}
const ATTACK_TONE = { burrow: '#8a5a2b', dirt: '#a16207', claw: '#e8501a', slash: '#e8501a', rocks: '#9a948a', madness: '#a855f7', confusion: '#c084fc' };
const DEFAULT_TONE = '#e8501a';

const MELEE = new Set(['slash', 'swipe', 'claw', 'club', 'bite', 'maul', 'slam', 'scythe', 'swing', 'axe', 'spear', 'hammers', 'flail', 'smash', 'wing', 'swoop', 'charge', 'rush']);

function toneOf(hz) {
  if (hz.attack === 'dark') return '#7c3aed';
  return TONES[hz.tone] || ATTACK_TONE[hz.attack] || DEFAULT_TONE;
}

// A fast blob from the mouth. Marks already fly as lobs, so they are not shots.
function isShot(hz) {
  if (hz.kind === 'mark' || hz.kind === 'lane' || hz.kind === 'cone' || hz.kind === 'pool' || hz.kind === 'moon') return false;
  if (SHOTS.has(hz.attack)) return true;
  const tone = hz.tone || '';
  return tone === 'shock' || tone === 'bolt' || tone === 'blast' || tone === 'spine' || tone === 'spike'
    || tone.startsWith('orb') || tone.startsWith('discord');
}

// How the extra particles should move and colour themselves.
function familyOf(hz) {
  const tone = hz.tone || '';
  const attack = hz.attack || '';
  if (attack === 'dark') return 'wisp';
  if (tone === 'web' || attack === 'web') return 'web';
  if (tone === 'fire' || tone === 'lava' || tone === 'bomb' || attack === 'fire' || attack === 'breath' || attack === 'bomb' || attack === 'book' || attack === 'books') return 'ember';
  if (tone === 'blast' && attack !== 'smash') return 'ember';
  if (tone === 'ice' || attack === 'ice') return 'frost';
  if (tone === 'poison' || tone === 'acid' || tone === 'acid-spit' || attack === 'poison' || attack === 'acid') return 'acid';
  if (tone === 'moss') return 'moss';
  if (tone === 'shock' || attack === 'shock') return 'shock';
  if (tone === 'shadow' || attack === 'madness' || attack === 'confusion' || tone === 'tentacle') return 'wisp';
  if (tone === 'blood' || attack === 'rain' || attack === 'blood') return 'blood';
  if (tone === 'wave' || attack === 'roar') return 'wave';
  if (tone === 'smoke' || attack === 'smoke') return 'smoke';
  if (tone === 'spike' || tone === 'spine' || attack === 'shot') return 'spike';
  if (attack === 'rocks' || attack === 'dirt' || attack === 'stones' || hz.kind === 'burrow' || tone === 'rock') return 'dust';
  if (MELEE.has(attack) || tone === 'swing' || tone === 'claw' || tone === 'swipe') return 'slash';
  return 'magic';
}

function coneHeading(hz, t) {
  if (t >= hz.lockAt) return Number(hz.a);
  const span = Math.max(0.1, Number(hz.lockAt) - Number(hz.t0));
  const u = Math.max(0, Math.min(1, (t - hz.t0) / span));
  return Number(hz.from) + Number(hz.sweep) * (1 - Math.pow(1 - u, 3));
}

function seeded(i) {
  let a = (i * 2654435761) >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let flameTexture = null;
function flameTex() {
  if (flameTexture) return flameTexture;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,220,1)');
  grad.addColorStop(0.35, 'rgba(255,190,80,0.9)');
  grad.addColorStop(1, 'rgba(255,90,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  flameTexture = new THREE.CanvasTexture(c);
  flameTexture.colorSpace = THREE.SRGBColorSpace;
  return flameTexture;
}

// A white puff, so ice, poison and magic keep their own colour instead of picking up the fire gradient.
let softTexture = null;
function softTex() {
  if (softTexture) return softTexture;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  softTexture = new THREE.CanvasTexture(c);
  softTexture.colorSpace = THREE.SRGBColorSpace;
  return softTexture;
}

function emberTone(hz) {
  return familyOf(hz) === 'ember' || hz.tone === 'fire' || hz.tone === 'lava' || hz.tone === 'bomb';
}

// Thrown marks: the blob leaves the boss part way through the warning and lands on the mark.
const LOB = { lead: 0.4, arc: 2.2 };

export function createFx(scene) {
  const hazardGroup = new THREE.Group();
  hazardGroup.position.y = 0.03;
  scene.add(hazardGroup);
  const airGroup = new THREE.Group();
  scene.add(airGroup);
  let made = new Map();
  let hazards = [];

  function clear() {
    made.forEach((entry) => {
      [entry.group].concat(entry.extra).forEach((root) => {
        root.traverse((o) => {
          if (o.geometry && !o.isSprite) o.geometry.dispose();
          if (o.material && o.material !== sharedFlameMat) o.material.dispose();
        });
        root.removeFromParent();
      });
    });
    made = new Map();
    projectilePool.forEach((p) => { p.visible = false; });
  }

  const sharedFlameMat = new THREE.SpriteMaterial({ map: flameTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });

  // Rocks left lying from earlier drops, for the Leviathan's smoke to hide behind.
  let rubble = [];
  const rubbleMeshes = [];
  function setRubble(list) {
    rubbleMeshes.forEach((m) => m.removeFromParent());
    rubbleMeshes.length = 0;
    rubble = list || [];
    rubble.forEach((rock, i) => {
      const s = Math.max(0.4, Number(rock.r) * K * 0.9);
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), new THREE.MeshLambertMaterial({ color: '#6e6a62', flatShading: true }));
      m.position.copy(toWorld(rock.x, rock.y));
      m.position.y = s * 0.45;
      m.scale.y = 0.75;
      m.rotation.set(i, i * 2, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      m.visible = false;
      airGroup.add(m);
      rubbleMeshes.push(m);
    });
  }
  function updateRubble(t) {
    rubble.forEach((rock, i) => { rubbleMeshes[i].visible = t >= rock.t; });
  }

  let altarList = [];
  const altarMeshes = [];
  function setAltars(list) {
    altarMeshes.forEach((mesh) => mesh.removeFromParent());
    altarMeshes.length = 0;
    altarList = list || [];
    altarList.forEach(() => {
      const group = new THREE.Group();
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 3.6, 0.7),
        new THREE.MeshLambertMaterial({ color: '#b388ff', emissive: '#6d28d9', emissiveIntensity: 0.65, flatShading: true })
      );
      stone.position.y = 1.8;
      stone.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5, 0),
        new THREE.MeshLambertMaterial({ color: '#f0e4ff', emissive: '#c084fc', emissiveIntensity: 1.2, flatShading: true })
      );
      cap.position.y = 3.85;
      group.add(stone, cap);
      group.visible = false;
      airGroup.add(group);
      altarMeshes.push(group);
    });
  }
  function updateAltars(time) {
    altarList.forEach((altar, i) => {
      const mesh = altarMeshes[i];
      if (time < altar.t) {
        mesh.visible = false;
        return;
      }
      let h = Math.min(1, (time - altar.t) / 0.55);
      if (altar.died && time >= altar.died) h *= Math.max(0, 1 - (time - altar.died) / 0.45);
      mesh.visible = h > 0.02;
      mesh.scale.y = Math.max(0.02, h);
      mesh.position.copy(toWorld(altar.x, altar.y));
    });
  }

  function setHazards(list) {
    clear();
    hazards = list || [];
  }

  function fillMat(color) {
    return new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.35, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
  }

  function build(hz, i) {
    const group = new THREE.Group();
    const color = toneOf(hz);
    const fill = fillMat(color);
    const edge = fillMat(color);
    let shape = null;
    let rim = null;
    const r = Math.max(0.2, Number(hz.r) * K);
    if (hz.kind === 'lane') {
      const a = toWorld(hz.x1, hz.y1);
      const b = toWorld(hz.x2, hz.y2);
      const len = a.distanceTo(b);
      const geo = new THREE.PlaneGeometry(len, Math.max(0.2, Number(hz.w) * K));
      geo.rotateX(-Math.PI / 2);
      shape = new THREE.Mesh(geo, fill);
      shape.position.copy(a).add(b).multiplyScalar(0.5);
      shape.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    } else if (hz.kind === 'cone') {
      const geo = new THREE.CircleGeometry(r, 24, -Number(hz.arc), Number(hz.arc) * 2);
      geo.rotateX(-Math.PI / 2);
      shape = new THREE.Mesh(geo, fill);
      shape.position.copy(toWorld(hz.x, hz.y));
      const ring = new THREE.RingGeometry(Math.max(0.05, r - 0.14), r, 28, 1, -Number(hz.arc), Number(hz.arc) * 2);
      ring.rotateX(-Math.PI / 2);
      rim = new THREE.Mesh(ring, edge);
      rim.position.copy(shape.position);
      rim.position.y += 0.01;
      group.add(rim);
    } else {
      const geo = new THREE.CircleGeometry(r, 28);
      geo.rotateX(-Math.PI / 2);
      shape = new THREE.Mesh(geo, fill);
      shape.position.copy(toWorld(hz.x, hz.y));
      const ring = new THREE.RingGeometry(Math.max(0.05, r - 0.08), r, 28);
      ring.rotateX(-Math.PI / 2);
      rim = new THREE.Mesh(ring, edge);
      rim.position.copy(shape.position);
      rim.position.y += 0.005;
      group.add(rim);
    }
    group.add(shape);

    let lob = null;
    const from = toWorld(hz.x1, hz.y1);
    const to = toWorld(hz.x, hz.y);
    if (hz.kind === 'mark' && from.distanceTo(to) > 0.8) {
      const lobColor = hz.attack === 'dirt' ? '#7a4a1e' : color;
      lob = new THREE.Mesh(new THREE.IcosahedronGeometry(hz.attack === 'dirt' ? 0.22 : 0.26, 0),
        new THREE.MeshLambertMaterial({ color: lobColor, emissive: hz.tone ? color : '#000000', emissiveIntensity: 0.8, flatShading: true }));
      lob.castShadow = true;
      airGroup.add(lob);
    }

    let flames = null;
    if (hz.tone === 'fire' || hz.tone === 'lava' || hz.tone === 'bomb') {
      flames = [];
      const rand = seeded(i + 1);
      for (let n = 0; n < 36; n++) {
        const sprite = new THREE.Sprite(sharedFlameMat);
        sprite.userData = { a: rand(), b: rand(), c: rand() };
        sprite.visible = false;
        airGroup.add(sprite);
        flames.push(sprite);
      }
    }

    // Melee attacks leave a bright arc across the area as they land.
    let arc = null;
    if (hz.kind !== 'lane' && (MELEE.has(hz.attack) || hz.tone === 'swing' || hz.tone === 'claw' || hz.tone === 'swipe')) {
      const cone = hz.kind === 'cone';
      const len = cone ? Number(hz.arc) * 2 : 2.4;
      const geo = new THREE.RingGeometry(r * (cone ? 0.45 : 0.5), r * (cone ? 0.95 : 0.82), 24, 1, -len / 2, len);
      geo.rotateX(-Math.PI / 2);
      arc = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: '#fff4dc', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      }));
      arc.position.copy(toWorld(hz.x, hz.y));
      arc.position.y = 0.55;
      arc.visible = false;
      airGroup.add(arc);
    }

    // A falling rock for rock attacks.
    let rock = null;
    if (hz.attack === 'rocks') {
      rock = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.max(0.35, r * 0.55), 0),
        new THREE.MeshLambertMaterial({ color: '#7d7a72', flatShading: true }));
      rock.castShadow = true;
      rock.visible = false;
      airGroup.add(rock);
    }
    // A shot from the mouth for barrages, orbs, bolts and spit.
    let shot = null;
    if (isShot(hz)) {
      shot = new THREE.Sprite(new THREE.SpriteMaterial({ map: emberTone(hz) ? flameTex() : softTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      shot.visible = false;
      airGroup.add(shot);
    }
    // A flash where the attack lands. Huge room-wide clouds already have their own wave.
    let flash = null;
    const showy = hz.tone !== 'wave' && hz.kind !== 'pool' && hz.kind !== 'moon' && Number(hz.r) <= 30;
    if (lob || rock || shot || hz.kind === 'burrow' || showy) {
      const dusty = hz.attack === 'rocks' || hz.attack === 'stones' || hz.kind === 'burrow' || familyOf(hz) === 'dust';
      flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: emberTone(hz) || dusty ? flameTex() : softTex(), color: dusty ? '#c8b89a' : color, blending: dusty ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      flash.visible = false;
      if (hz.kind === 'lane') flash.position.copy(toWorld((Number(hz.x1) + Number(hz.x2)) / 2, (Number(hz.y1) + Number(hz.y2)) / 2));
      else flash.position.copy(toWorld(hz.x, hz.y));
      airGroup.add(flash);
    }
    // A ring that shrinks onto the spot, so the landing is obvious before it hits.
    let clock = null;
    if ((hz.kind === 'circle' || hz.kind === 'mark' || hz.kind === 'burrow') && hz.tone !== 'wave' && Number(hz.r) <= 30) {
      const ring = new THREE.RingGeometry(Math.max(0.08, r * 0.86), r, 32);
      ring.rotateX(-Math.PI / 2);
      clock = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      }));
      clock.position.copy(toWorld(hz.x, hz.y));
      clock.position.y = 0.045;
      clock.visible = false;
      group.add(clock);
    }
    // A bright band that runs the length of a lane while it is telegraphed.
    let sweep = null;
    let laneA = null;
    let laneB = null;
    if (hz.kind === 'lane' && hz.tone !== 'spike' && hz.tone !== 'tentacle') {
      laneA = toWorld(hz.x1, hz.y1);
      laneB = toWorld(hz.x2, hz.y2);
      const len = laneA.distanceTo(laneB);
      const geo = new THREE.PlaneGeometry(Math.max(0.45, len * 0.14), Math.max(0.28, Number(hz.w) * K * 0.72));
      geo.rotateX(-Math.PI / 2);
      sweep = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: '#fff6e0', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      }));
      sweep.rotation.y = -Math.atan2(laneB.z - laneA.z, laneB.x - laneA.x);
      sweep.visible = false;
      group.add(sweep);
    }
    // An expanding ring at the moment of impact.
    let boom = null;
    if (showy) {
      const geo = new THREE.RingGeometry(0.55, 0.78, 32);
      geo.rotateX(-Math.PI / 2);
      boom = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      }));
      boom.position.copy(flash ? flash.position : toWorld(hz.x, hz.y));
      boom.position.y = 0.06;
      boom.visible = false;
      group.add(boom);
    }
    // The Leviathan's roar rolls out as a wave across the whole room.
    let wave = null;
    if (hz.tone === 'wave') {
      const geo = new THREE.RingGeometry(0.85, 1, 48);
      geo.rotateX(-Math.PI / 2);
      wave = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#7ad8ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      wave.position.copy(toWorld(hz.x, hz.y));
      wave.position.y = 0.3;
      wave.visible = false;
      airGroup.add(wave);
      group.visible = false;
    }

    // Spikes and tentacles rise out of the lane as the telegraph runs out.
    let spikes = null;
    if (hz.kind === 'lane' && (hz.tone === 'spike' || hz.tone === 'tentacle')) {
      const a = toWorld(hz.x1, hz.y1);
      const b = toWorld(hz.x2, hz.y2);
      const len = a.distanceTo(b);
      const n = Math.max(4, Math.round(len / (hz.tone === 'tentacle' ? 0.85 : 0.55)));
      const mat = new THREE.MeshLambertMaterial({
        color: hz.tone === 'tentacle' ? '#7c4dff' : '#e8eef6',
        emissive: hz.tone === 'tentacle' ? '#3a1468' : '#8aa0b8',
        emissiveIntensity: 0.4,
        flatShading: true,
      });
      spikes = [];
      const nx = -(b.z - a.z);
      const nz = b.x - a.x;
      const nl = Math.hypot(nx, nz) || 1;
      for (let k = 0; k < n; k++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(hz.tone === 'tentacle' ? 0.18 : 0.1, 0.9, 4), mat);
        cone.position.lerpVectors(a, b, (k + 0.5) / n);
        const side = ((k % 3) - 1) * Number(hz.w) * K * 0.22;
        cone.position.x += (nx / nl) * side;
        cone.position.z += (nz / nl) * side;
        cone.scale.y = 0.02;
        cone.visible = false;
        airGroup.add(cone);
        spikes.push(cone);
      }
    }

    hazardGroup.add(group);
    const big = Number(hz.r) > 30;
    const entry = {
      group, shape, rim, fill, edge, color: new THREE.Color(color), lob, from, to, flames, arc, rock, shot, flash, wave, spikes, big,
      clock, sweep, boom, laneA, laneB,
      extra: [lob, arc, rock, shot, flash, wave].concat(flames || [], spikes || []).filter(Boolean),
    };
    return entry;
  }

  const white = new THREE.Color('#fff7e0');

  let ctxMouth = null;
  function update(t, ctx) {
    ctxMouth = ctx && ctx.mouth;
    updateSpray(t, ctxMouth);
    updateRubble(t);
    updateAltars(t);
    hazards.forEach((hz, i) => {
      const live = t >= hz.t0 && t <= hz.t1 + 1.2;
      let entry = made.get(i);
      if (!live) {
        if (entry) {
          entry.group.visible = false;
          entry.extra.forEach((o) => { o.visible = false; });
        }
        return;
      }
      if (!entry) {
        entry = build(hz, i);
        made.set(i, entry);
      }
      entry.group.visible = !entry.wave && !(entry.big && hz.tone === 'smoke');
      const hot = t >= hz.t1 - 0.16;
      const hit = t >= hz.t1;
      let opacity;
      const c = entry.fill.color.copy(entry.color);
      if (hit) {
        const k = Math.min(1, (t - hz.t1) / 0.55);
        c.lerp(white, 0.6 * (1 - k));
        opacity = 0.75 * (1 - k);
      } else if (hot) {
        opacity = 0.74;
      } else {
        opacity = 0.36 + 0.2 * (0.5 + 0.5 * Math.sin(t * 12));
      }
      entry.fill.opacity = opacity;
      entry.edge.color.copy(c);
      entry.edge.opacity = Math.min(1, opacity + 0.35);
      if (hz.kind === 'moon') {
        const lit = hz.tone === 'moon';
        entry.fill.opacity = lit ? 0.2 + 0.08 * Math.sin(t * 3) : 0.06;
        entry.edge.color.set(lit ? '#fde68a' : '#a8a29e');
        entry.edge.opacity = lit ? 0.9 : 0.32;
      }
      if (hz.kind === 'cone') {
        const heading = -coneHeading(hz, t);
        entry.shape.rotation.y = heading;
        if (entry.rim) entry.rim.rotation.y = heading;
      }
      if (entry.clock) {
        const u = (t - hz.t0) / Math.max(0.05, hz.t1 - hz.t0);
        const show = u >= 0 && u < 1;
        entry.clock.visible = show;
        if (show) {
          const s = Math.max(0.05, 1 - u);
          entry.clock.scale.set(s, s, 1);
          entry.clock.material.opacity = 0.4 + 0.6 * u;
        }
      }
      if (entry.sweep && entry.laneA) {
        const u = (t - hz.t0) / Math.max(0.05, hz.t1 - hz.t0);
        entry.sweep.visible = u >= 0 && u <= 1;
        if (entry.sweep.visible) {
          entry.sweep.position.lerpVectors(entry.laneA, entry.laneB, Math.min(0.92, u));
          entry.sweep.position.y = 0.05;
          const fade = u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1;
          entry.sweep.material.opacity = (0.28 + 0.4 * u) * Math.max(0, fade);
        }
      }
      if (entry.boom) {
        const k = (t - hz.t1) / 0.45;
        entry.boom.visible = k >= 0 && k <= 1;
        if (entry.boom.visible) {
          const reach = hz.kind === 'lane'
            ? Math.max(1.4, Number(hz.w) * K * 0.7)
            : Math.max(0.9, Number(hz.r) * K);
          const s = (0.18 + k * 0.9) * (reach / 0.7);
          entry.boom.scale.set(s, s, 1);
          entry.boom.material.opacity = 0.9 * (1 - k);
        }
      }
      if (entry.spikes) {
        const span = Math.max(0.2, hz.t1 - hz.t0);
        const rise = Math.max(0, Math.min(1, (t - (hz.t1 - span * 0.4)) / (span * 0.4)));
        const grow = t >= hz.t1 ? Math.max(0, 1 - (t - hz.t1) / 0.4) : rise;
        entry.spikes.forEach((cone) => {
          cone.visible = grow > 0.04;
          cone.scale.y = 0.08 + grow * 1.2;
          cone.position.y = 0.45 * cone.scale.y;
        });
      }

      if (entry.rock) {
        const fallStart = hz.t0 + (hz.t1 - hz.t0) * 0.35;
        const show = t >= fallStart && t < hz.t1 + 0.7;
        entry.rock.visible = show;
        if (show) {
          const u = Math.min(1, (t - fallStart) / Math.max(0.1, hz.t1 - fallStart));
          entry.rock.position.copy(entry.to);
          entry.rock.position.y = t < hz.t1 ? 9 * (1 - u * u) + 0.3 : 0.3 - Math.max(0, t - hz.t1 - 0.3) * 1.2;
          entry.rock.rotation.set(u * 4 + hz.t0, u * 3, 0);
        }
      }
      if (entry.shot) {
        const launch = hz.t1 - 0.45;
        const show = ctxMouth && t >= launch && t < hz.t1;
        entry.shot.visible = !!show;
        if (show) {
          const u = (t - launch) / 0.45;
          entry.shot.position.lerpVectors(ctxMouth, entry.to, u);
          entry.shot.position.y += Math.sin(u * Math.PI) * 0.8 + (1 - u) * 0.2;
          const sc = 1.15 + Math.sin(t * 30) * 0.12;
          entry.shot.scale.set(sc, sc, 1);
        }
      }
      if (entry.flash) {
        const k = (t - hz.t1) / 0.38;
        entry.flash.visible = k >= 0 && k <= 1;
        if (entry.flash.visible) {
          const sc = (0.8 + k * 3.2) * Math.max(1, (hz.kind === 'lane' ? Number(hz.w) : Number(hz.r)) * K * 0.7);
          entry.flash.scale.set(sc, sc, 1);
          entry.flash.position.y = 0.4 + k * 0.4;
          entry.flash.material.opacity = 1 - k;
        }
      }
      if (entry.wave) {
        const k = (t - (hz.t1 - 0.1)) / 1.1;
        entry.wave.visible = k >= 0 && k <= 1;
        if (entry.wave.visible) {
          const sc = 0.5 + k * 16;
          entry.wave.scale.set(sc, 1 + k * 2, sc);
          entry.wave.material.opacity = 0.75 * (1 - k);
        }
      }
      if (entry.arc) {
        const k = (t - (hz.t1 - 0.06)) / 0.36;
        entry.arc.visible = k >= 0 && k <= 1;
        if (entry.arc.visible) {
          const heading = hz.kind === 'cone' ? Number(hz.a) : 0;
          entry.arc.rotation.y = -heading + (hz.kind === 'cone' ? (k - 0.5) * 0.6 : k * 2.6);
          entry.arc.material.opacity = 0.9 * (1 - k);
          entry.arc.scale.setScalar(0.8 + k * 0.3);
        }
      }

      if (entry.lob) {
        const span = Math.max(0.2, hz.t1 - hz.t0);
        const launch = hz.t0 + span * LOB.lead;
        const flying = t >= launch && t < hz.t1;
        entry.lob.visible = flying;
        if (flying) {
          const u = (t - launch) / Math.max(0.1, hz.t1 - launch);
          entry.lob.position.lerpVectors(entry.from, entry.to, u);
          entry.lob.position.y = 1.4 * (1 - u) + Math.sin(u * Math.PI) * LOB.arc + 0.2;
          entry.lob.rotation.set(u * 9, u * 7, 0);
        }
      }

      if (entry.flames) {
        const start = hz.t1 - 0.12;
        const life = 0.7;
        entry.flames.forEach((sprite, n) => {
          const d = sprite.userData;
          const age = t - start - d.c * 0.25;
          if (age < 0 || age > life) {
            sprite.visible = false;
            return;
          }
          sprite.visible = true;
          const k = age / life;
          if (hz.kind === 'lane') {
            const along = Math.min(1, d.a * 0.9 + age * 1.6);
            const a = toWorld(hz.x1, hz.y1);
            const b = toWorld(hz.x2, hz.y2);
            sprite.position.lerpVectors(a, b, along);
            const side = (d.b - 0.5) * Number(hz.w) * K * 0.7;
            const nx = -(b.z - a.z);
            const nz = b.x - a.x;
            const nl = Math.hypot(nx, nz) || 1;
            sprite.position.x += (nx / nl) * side;
            sprite.position.z += (nz / nl) * side;
          } else {
            const ang = d.a * Math.PI * 2;
            const rad = Math.sqrt(d.b) * Number(hz.r) * K * 0.85;
            sprite.position.copy(entry.to);
            sprite.position.x += Math.cos(ang) * rad;
            sprite.position.z += Math.sin(ang) * rad;
          }
          sprite.position.y = 0.25 + k * 1.3;
          const s = (0.9 - k * 0.6) * (0.7 + d.c * 0.6);
          sprite.scale.set(s, s * 1.3, 1);
          sprite.material.opacity = 1;
        });
      }
    });
    updateSpice(t, ctxMouth);
  }

  // Arrows and spells. A pool of meshes, re-aimed every frame.
  const projectilePool = [];
  const arrowMat = new THREE.MeshLambertMaterial({ color: '#c4a56a', flatShading: true });
  const tipMat = new THREE.MeshLambertMaterial({ color: '#9aa3ad', flatShading: true });
  function makeProjectile() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.55), arrowMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 4), tipMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.31;
    const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.1), new THREE.MeshLambertMaterial({ color: '#e8e0d0' }));
    fletch.position.z = -0.24;
    const arrow = new THREE.Group();
    arrow.add(shaft, tip, fletch);
    const orbMat = new THREE.MeshBasicMaterial({ color: '#a78bfa' });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), orbMat);
    const haloMat = new THREE.SpriteMaterial({ map: softTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: '#a78bfa' });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.45, 1.45, 1);
    const trails = [];
    for (let n = 0; n < 4; n++) {
      const tr = new THREE.Sprite(haloMat.clone());
      tr.position.z = -0.32 - n * 0.26;
      const sc = 0.85 - n * 0.16;
      tr.scale.set(sc, sc, 1);
      orb.add(tr);
      trails.push(tr);
    }
    orb.add(halo);
    g.add(arrow, orb);
    g.userData = { arrow, orb, orbMat, haloMat, trails };
    g.visible = false;
    airGroup.add(g);
    return g;
  }

  const look = new THREE.Vector3();
  // shots: [{ kind: 'arrow'|'orb', from: Vector3, to: Vector3, u: 0..1, color }]
  function drawProjectiles(shots) {
    while (projectilePool.length < shots.length) projectilePool.push(makeProjectile());
    projectilePool.forEach((p, i) => {
      const shot = shots[i];
      if (!shot) {
        p.visible = false;
        return;
      }
      p.visible = true;
      const u = shot.u;
      p.position.lerpVectors(shot.from, shot.to, u);
      const arc = shot.kind === 'orb' ? 0.25 : shot.kind === 'javelin' ? 0.9 : 0.5;
      p.position.y += Math.sin(u * Math.PI) * arc;
      const u2 = Math.min(1, u + 0.05);
      look.lerpVectors(shot.from, shot.to, u2);
      look.y += Math.sin(u2 * Math.PI) * arc;
      p.lookAt(look);
      p.userData.arrow.visible = shot.kind !== 'orb';
      p.userData.arrow.scale.set(1, 1, { bolt: 0.6, dart: 0.45, javelin: 1.7 }[shot.kind] || 1);
      p.userData.orb.visible = shot.kind === 'orb';
      if (shot.kind === 'orb') {
        const tint = shot.color || '#a78bfa';
        p.userData.orbMat.color.set(tint);
        p.userData.haloMat.color.set(tint);
        p.userData.trails.forEach((tr, n) => {
          tr.material.color.set(tint);
          tr.material.opacity = 0.7 - n * 0.14;
        });
        const s = 0.95 + Math.sin(u * 20) * 0.14;
        p.userData.orb.scale.setScalar(s);
      }
    });
  }

  // Breath and spray: a shared pool of sprites handed out every frame. Fire is additive, dirt is not.
  const firePool = [];
  const dirtPool = [];
  const bloodPool = [];
  const spicePool = [];
  function poolSprite(list, i, additive, map) {
    const tex = map || flameTex();
    while (list.length <= i) {
      const m = new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const sp = new THREE.Sprite(m);
      sp.visible = false;
      airGroup.add(sp);
      list.push(sp);
    }
    const sp = list[i];
    sp.visible = true;
    return sp;
  }
  const FIRE_RAMP = [new THREE.Color('#fff6c0'), new THREE.Color('#ffb040'), new THREE.Color('#ff5a14'), new THREE.Color('#7a1e0a')];
  const dest = new THREE.Vector3();
  const pa = new THREE.Vector3();
  const pb = new THREE.Vector3();

  const RAMPS = {
    fire: FIRE_RAMP,
    ice: ['#ffffff', '#c8f0ff', '#5ac0f0', '#1a4a8a'].map((c) => new THREE.Color(c)),
    poison: ['#f0ffc0', '#a8f060', '#3aa03a', '#1a4a1a'].map((c) => new THREE.Color(c)),
  };
  function fireColor(out, u, ramp) {
    const r = ramp || FIRE_RAMP;
    const x = Math.min(0.999, u) * (r.length - 1);
    const i = Math.floor(x);
    return out.copy(r[i]).lerp(r[i + 1], x - i);
  }

  function sprayDest(hz, s2, s3, out) {
    if (hz.kind === 'lane') {
      toWorld(hz.x1, hz.y1, pa);
      toWorld(hz.x2, hz.y2, pb);
      out.lerpVectors(pa, pb, 0.25 + s3 * 0.8);
      const nx = -(pb.z - pa.z);
      const nz = pb.x - pa.x;
      const nl = Math.hypot(nx, nz) || 1;
      const side = (s2 - 0.5) * Number(hz.w) * K * (0.4 + s3 * 0.6);
      out.x += (nx / nl) * side;
      out.z += (nz / nl) * side;
    } else if (hz.kind === 'cone') {
      const a = Number(hz.a) + (s2 - 0.5) * 2 * Number(hz.arc);
      const d = Number(hz.r) * (0.3 + 0.7 * s3);
      toWorld(Number(hz.x) + Math.cos(a) * d, Number(hz.y) + Math.sin(a) * d, out);
    } else {
      const a = s2 * Math.PI * 2;
      const d = Math.sqrt(s3) * Number(hz.r) * 0.8;
      toWorld(Number(hz.x) + Math.cos(a) * d, Number(hz.y) + Math.sin(a) * d, out);
    }
    return out;
  }

  function updateSpray(t, mouth) {
    let fi = 0;
    let di = 0;
    if (mouth) {
      hazards.forEach((hz, i) => {
        const breath = breathOf(hz);
        if (!breath) return;
        const fire = breath !== 'dirt';
        const dirt = !fire;
        const ramp = RAMPS[breath] || RAMPS.fire;
        const span = Math.max(0.3, hz.t1 - hz.t0);
        const e0 = hz.t1 - (fire ? 0.4 : 0.3);
        const e1 = hz.t1 + (fire ? 0.14 : 0.02);
        // The breath gathers in the mouth before it comes out.
        if (fire && t >= hz.t0 + span * 0.2 && t < e0 + 0.1) {
          const k = (t - (hz.t0 + span * 0.2)) / Math.max(0.1, e0 + 0.1 - (hz.t0 + span * 0.2));
          const ember = poolSprite(firePool, fi++, true);
          ember.material.map = breath === 'fire' ? flameTex() : softTex();
          ember.position.copy(mouth);
          const s = 0.4 + k * 1.3 + Math.sin(t * 40) * 0.1;
          ember.scale.set(s, s, 1);
          fireColor(ember.material.color, 0.15 + (1 - k) * 0.3, ramp);
          ember.material.opacity = 0.5 + k * 0.5;
          for (let n = 0; n < 10; n++) {
            const spark = poolSprite(firePool, fi++, true);
            spark.material.map = breath === 'fire' ? flameTex() : softTex();
            const a = n * 1.7 + t * 6;
            const rr = (1 - ((t * 2.5 + n / 6) % 1)) * 0.7;
            spark.position.set(mouth.x + Math.cos(a) * rr, mouth.y + Math.sin(a * 1.3) * rr * 0.6, mouth.z + Math.sin(a) * rr);
            spark.scale.set(0.12, 0.12, 1);
            fireColor(spark.material.color, 0.1, ramp);
            spark.material.opacity = k;
          }
        }
        if (t < e0 || t > e1 + 0.65) return;
        const rand = seeded(i * 31 + 7);
        const count = fire ? (hz.kind === 'lane' ? 190 : 100) : 56;
        for (let n = 0; n < count; n++) {
          const s1 = rand();
          const s2 = rand();
          const s3 = rand();
          const s4 = rand();
          const birth = e0 + s1 * (e1 - e0);
          const life = (fire ? 0.36 : 0.5) + s4 * 0.2;
          const age = t - birth;
          if (age < 0 || age > life) continue;
          const u = age / life;
          const fly = 1 - Math.pow(1 - Math.min(1, u * 1.25), 2);
          sprayDest(hz, s2, s3, dest);
          const sp = fire ? poolSprite(firePool, fi++, true) : poolSprite(dirtPool, di++, false);
          if (fire) sp.material.map = breath === 'fire' ? flameTex() : softTex();
          sp.position.lerpVectors(mouth, dest, fly);
          if (fire) {
            sp.position.y = mouth.y + (0.35 - mouth.y) * fly + Math.sin(fly * Math.PI) * 0.35 + Math.max(0, u - 0.6) * 1.4;
            const s = (0.45 + u * 1.6) * (0.7 + s4 * 0.6);
            sp.scale.set(s, s, 1);
            fireColor(sp.material.color, u, ramp);
            sp.material.opacity = Math.pow(1 - u, 0.7);
          } else {
            sp.position.y = mouth.y + (0.1 - mouth.y) * fly + Math.sin(fly * Math.PI) * 1.1;
            const s = 0.16 + s4 * 0.16;
            sp.scale.set(s, s, 1);
            sp.material.color.set(s4 < 0.5 ? '#6b4a2a' : '#8a6a3a');
            sp.material.opacity = 1 - Math.max(0, u - 0.7) / 0.3;
          }
        }
      });
    }
    hazards.forEach((hz, i) => {
      if (hz.tone !== 'smoke') return;
      const rand = seeded(i * 17 + 3);
      for (let n = 0; n < 52; n++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * 11;
        const birth = hz.t1 - 0.1 + rand() * 0.3;
        const life = 1.2 + rand() * 0.6;
        const age = t - birth;
        if (age < 0 || age > life) continue;
        const u = age / life;
        const sp = poolSprite(dirtPool, di++, false);
        sp.position.set(Math.cos(a) * d, 0.4 + u * 1.6, Math.sin(a) * d);
        const sc = 1.6 + u * 2.4;
        sp.scale.set(sc, sc, 1);
        sp.material.color.set('#55555c');
        sp.material.opacity = 0.75 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
      }
    });
    let bi = 0;
    const raining = hazards.some((hz) => hz.tone === 'blood' && t >= hz.t0 + 0.35 && t <= hz.t1);
    if (raining) {
      for (let i = 0; i < 120; i++) {
        const sp = poolSprite(bloodPool, bi++, false);
        const u = (t * 1.15 + (i % 11) * 0.09) % 1;
        sp.position.set((((i * 47) % 90) - 45) * 0.22, 7.2 * (1 - u), (((i * 19) % 64) - 32) * 0.22);
        sp.scale.set(0.22, 1.15, 1);
        sp.material.color.set('#fb7185');
        sp.material.opacity = 0.55 + 0.4 * (1 - u);
      }
    }
    for (let i = bi; i < bloodPool.length; i++) bloodPool[i].visible = false;
    for (let i = fi; i < firePool.length; i++) firePool[i].visible = false;
    for (let i = di; i < dirtPool.length; i++) dirtPool[i].visible = false;
  }

  // Extra particles so each attack reads: a charge, a trail, a burst, and a short linger.
  // Positions are a pure function of fight time, same as the breath spray.
  const SPICE_CAP = 460;
  const PAL = {
    ember: ['#fff4c4', '#ffb020', '#ff4d00'],
    frost: ['#ffffff', '#d9f6ff', '#38bdf8'],
    acid: ['#f7ffc8', '#bef264', '#22c55e'],
    moss: ['#ecfccb', '#a3e635', '#4d7c0f'],
    shock: ['#ffffff', '#fef9c3', '#facc15'],
    wisp: ['#f3e8ff', '#c084fc', '#6b21a8'],
    dust: ['#f5f0e6', '#d6d3d1', '#78716c'],
    slash: ['#fff7ed', '#fdba74', '#fb923c'],
    blood: ['#ffe4e6', '#fb7185', '#be123c'],
    spike: ['#ffffff', '#e2e8f0', '#94a3b8'],
    web: ['#ffffff', '#e7e5e4', '#a8a29e'],
    magic: ['#ffffff', '#ddd6fe', '#a78bfa'],
  };
  function spiceColor(fam, s, tone) {
    if (fam === 'magic') return s < 0.28 ? '#ffffff' : tone;
    const row = PAL[fam] || PAL.magic;
    return row[Math.min(row.length - 1, Math.floor(s * row.length))];
  }
  function spiceBlend(fam) {
    return fam === 'dust' || fam === 'web' ? THREE.NormalBlending : THREE.AdditiveBlending;
  }
  let spiceN = 0;
  function spiceSprite(fam) {
    if (spiceN >= SPICE_CAP) return null;
    const sp = poolSprite(spicePool, spiceN, true, softTex());
    spiceN += 1;
    sp.material.blending = spiceBlend(fam);
    return sp;
  }
  function hazardSpot(hz, along, side, out) {
    if (hz.kind === 'lane') {
      toWorld(hz.x1, hz.y1, pa);
      toWorld(hz.x2, hz.y2, pb);
      out.lerpVectors(pa, pb, along);
      const nx = -(pb.z - pa.z);
      const nz = pb.x - pa.x;
      const nl = Math.hypot(nx, nz) || 1;
      const off = (side - 0.5) * Number(hz.w || 6) * K;
      out.x += (nx / nl) * off;
      out.z += (nz / nl) * off;
      return out;
    }
    if (hz.kind === 'cone') {
      const a = Number(hz.a) + (side - 0.5) * 2 * Number(hz.arc || 0.6);
      const d = Number(hz.r) * (0.2 + 0.75 * along);
      return toWorld(Number(hz.x) + Math.cos(a) * d, Number(hz.y) + Math.sin(a) * d, out);
    }
    const ang = side * Math.PI * 2;
    const d = Math.sqrt(along) * Number(hz.r || 4);
    return toWorld(Number(hz.x) + Math.cos(ang) * d, Number(hz.y) + Math.sin(ang) * d, out);
  }
  function spiceCharge(hz, i, t, fam, tone) {
    const n = fam === 'shock' ? 12 : fam === 'slash' ? 10 : 8;
    const rand = seeded(i * 13 + 5);
    const u = (t - hz.t0) / Math.max(0.15, hz.t1 - hz.t0);
    for (let k = 0; k < n; k++) {
      const s1 = rand();
      const s2 = rand();
      const s3 = rand();
      const sp = spiceSprite(fam);
      if (!sp) return;
      if (hz.kind === 'lane') hazardSpot(hz, (s1 * 0.25 + u * 0.85) % 1, s2, dest);
      else if (hz.kind === 'cone') {
        const a = coneHeading(hz, t) + (s2 - 0.5) * 2 * Number(hz.arc || 0.6);
        const d = Number(hz.r) * (0.3 + s3 * 0.65);
        toWorld(Number(hz.x) + Math.cos(a) * d, Number(hz.y) + Math.sin(a) * d, dest);
      }
      else {
        const ang = s1 * Math.PI * 2 + t * (fam === 'wisp' ? -1.7 : 2.5);
        const rad = Number(hz.r) * (fam === 'shock' ? 0.12 + (Math.sin(t * 16 + s1 * 8) * 0.5 + 0.5) * 0.9 : 0.45 + s3 * 0.5);
        toWorld(Number(hz.x) + Math.cos(ang) * rad, Number(hz.y) + Math.sin(ang) * rad, dest);
      }
      dest.y = fam === 'web' ? 0.12 + (1 - ((t * 0.85 + s1) % 1)) * 1.5 : fam === 'shock' ? 0.35 + s2 * 1.1 : 0.25 + s2 * 0.85 + Math.sin(t * 7 + s1 * 5) * 0.12;
      sp.position.copy(dest);
      const sc = fam === 'shock' ? 0.22 : 0.4 + s3 * 0.36;
      sp.scale.set(sc, sc * (fam === 'shock' ? 2.8 : fam === 'web' ? 1.8 : 1), 1);
      sp.material.color.set(spiceColor(fam, s2, tone));
      sp.material.opacity = 0.4 + 0.5 * Math.min(1, u);
    }
  }
  function spiceImpact(hz, i, t, fam, tone) {
    const spread = hz.kind === 'lane' || hz.kind === 'cone';
    const breathed = breathOf(hz);
    let count = fam === 'ember' ? 26 : fam === 'shock' ? 20 : fam === 'slash' ? 16 : fam === 'spike' ? 10 : 16;
    if (hz.tone === 'spike' || hz.tone === 'tentacle') count = 8;
    if (breathed && breathed !== 'dirt') count = Math.min(count, 12);
    const life = fam === 'shock' ? 0.32 : 0.52;
    const rand = seeded(i * 29 + 11);
    for (let k = 0; k < count; k++) {
      const s1 = rand();
      const s2 = rand();
      const s3 = rand();
      const s4 = rand();
      const age = t - (hz.t1 + s1 * 0.08);
      if (age < 0 || age > life) continue;
      const sp = spiceSprite(fam);
      if (!sp) return;
      const u = age / life;
      if (spread) {
        hazardSpot(hz, s2, s3, dest);
        const ang = s4 * Math.PI * 2;
        dest.x += Math.cos(ang) * u * 0.7;
        dest.z += Math.sin(ang) * u * 0.7;
      } else {
        const ang = s2 * Math.PI * 2;
        const dist = Number(hz.r) * (0.08 + Math.pow(u, 0.55) * (0.25 + s3 * 0.85));
        toWorld(Number(hz.x) + Math.cos(ang) * dist, Number(hz.y) + Math.sin(ang) * dist, dest);
      }
      if (fam === 'acid' || fam === 'frost' || fam === 'moss' || fam === 'web') dest.y = 0.12 + u * 1.8;
      else if (fam === 'shock') dest.y = 0.35 + s4 * 1.3;
      else dest.y = 0.15 + Math.sin(Math.min(1, u) * Math.PI) * (fam === 'dust' ? 0.8 : 1.45);
      sp.position.copy(dest);
      const sc = (fam === 'shock' ? 0.22 : 0.46 + s4 * 0.5) * (1 - u * 0.35);
      const tall = fam === 'shock' ? 3.4 : fam === 'slash' ? 0.42 : 1.15;
      sp.scale.set(sc * (fam === 'slash' ? 1.6 : 1), sc * tall, 1);
      sp.material.color.set(spiceColor(fam, s4, tone));
      sp.material.opacity = Math.pow(1 - u, 0.6);
    }
  }
  function spiceLinger(hz, i, t, fam, tone) {
    if (hz.tone === 'fire' || hz.tone === 'lava' || hz.tone === 'bomb' || hz.tone === 'spike' || hz.tone === 'tentacle') return;
    if (hz.kind === 'lane') return;
    const fade = 1 - (t - hz.t1) / 1.2;
    if (fade <= 0) return;
    const rand = seeded(i * 41 + 3);
    for (let k = 0; k < 9; k++) {
      const s1 = rand();
      const s2 = rand();
      const s3 = rand();
      const phase = (s1 + (t - hz.t1) * (fam === 'web' ? 0.45 : 0.9)) % 1;
      if (phase > 0.9) continue;
      const sp = spiceSprite(fam);
      if (!sp) return;
      hazardSpot(hz, s2, s3, dest);
      dest.y = 0.1 + phase * (fam === 'frost' ? 0.9 : 1.55);
      sp.position.copy(dest);
      const sc = 0.32 + s3 * 0.4;
      sp.scale.set(sc, sc * (fam === 'web' ? 1.7 : 1), 1);
      sp.material.color.set(spiceColor(fam, s1, tone));
      sp.material.opacity = fade * (1 - phase) * 0.9;
    }
  }
  function spiceLoop(hz, i, t, fam, tone) {
    const endFade = t > hz.t1 ? Math.max(0, 1 - (t - hz.t1) / 0.45) : 1;
    if (endFade <= 0) return;
    const rand = seeded(i * 19 + 9);
    for (let k = 0; k < 8; k++) {
      const s1 = rand();
      const s2 = rand();
      const s3 = rand();
      const phase = (s1 + (t - hz.t0) * 0.8) % 1;
      const sp = spiceSprite(fam);
      if (!sp) return;
      const ang = s2 * Math.PI * 2;
      const d = Math.sqrt(s3) * Number(hz.r) * 0.85;
      toWorld(Number(hz.x) + Math.cos(ang) * d, Number(hz.y) + Math.sin(ang) * d, dest);
      dest.y = 0.08 + phase * 1.3;
      sp.position.copy(dest);
      const sc = 0.14 + (1 - phase) * 0.26;
      sp.scale.set(sc, sc * (fam === 'blood' ? 1.4 : 1), 1);
      sp.material.color.set(spiceColor(fam, s1, tone));
      sp.material.opacity = endFade * (0.4 + (1 - phase) * 0.55);
    }
  }
  function spiceTrail(hz, t, mouth, fam, tone) {
    const launch = hz.t1 - 0.45;
    const u = Math.max(0, Math.min(1.05, (t - launch) / 0.45));
    toWorld(hz.x, hz.y, pb);
    for (let k = 0; k < 9; k++) {
      const back = u - k * 0.065;
      if (back <= 0) continue;
      const sp = spiceSprite(fam);
      if (!sp) return;
      sp.position.lerpVectors(mouth, pb, Math.min(1, back));
      sp.position.x += Math.sin(back * 18 + k) * 0.14;
      sp.position.y += Math.sin(back * Math.PI) * 0.85 + 0.3;
      sp.position.z += Math.cos(back * 14 + k) * 0.14;
      const sc = 0.42 - k * 0.035;
      sp.scale.set(sc, sc * (fam === 'shock' ? 1.9 : 1), 1);
      sp.material.color.set(k < 2 ? '#ffffff' : tone);
      sp.material.opacity = (1 - k / 9) * (t < hz.t1 + 0.05 ? 0.95 : 0.35);
    }
  }
  function spiceLob(hz, t, fam, tone) {
    const span = Math.max(0.2, hz.t1 - hz.t0);
    const launch = hz.t0 + span * LOB.lead;
    if (t < launch || t > hz.t1 + 0.05) return;
    toWorld(hz.x1, hz.y1, pa);
    toWorld(hz.x, hz.y, pb);
    if (pa.distanceTo(pb) < 0.8) return;
    const u = Math.min(1, (t - launch) / Math.max(0.1, hz.t1 - launch));
    for (let k = 0; k < 7; k++) {
      const back = u - k * 0.07;
      if (back <= 0) continue;
      const sp = spiceSprite(fam);
      if (!sp) return;
      sp.position.lerpVectors(pa, pb, back);
      sp.position.y = 1.4 * (1 - back) + Math.sin(back * Math.PI) * LOB.arc + 0.15;
      const sc = 0.26 - k * 0.025;
      sp.scale.set(sc, sc, 1);
      sp.material.color.set(k < 2 ? '#ffffff' : tone);
      sp.material.opacity = 0.8 * (1 - k / 7);
    }
  }
  function spiceRock(hz, t) {
    const fallStart = hz.t0 + (hz.t1 - hz.t0) * 0.35;
    if (t < fallStart || t > hz.t1 + 0.4) return;
    toWorld(hz.x, hz.y, pb);
    const u = Math.min(1, (t - fallStart) / Math.max(0.1, hz.t1 - fallStart));
    const y = t < hz.t1 ? 9 * (1 - u * u) + 0.3 : 0.4;
    for (let k = 0; k < 6; k++) {
      const sp = spiceSprite('dust');
      if (!sp) return;
      const a = k * 1.25 + t * 5;
      sp.position.set(pb.x + Math.cos(a) * (0.2 + k * 0.05), Math.max(0.15, y - k * 0.42), pb.z + Math.sin(a) * (0.2 + k * 0.05));
      sp.scale.set(0.18, 0.18, 1);
      sp.material.color.set(k % 2 ? '#e7e5e4' : '#a8a29e');
      sp.material.opacity = t < hz.t1 ? 0.75 : Math.max(0, 1 - (t - hz.t1) / 0.4);
    }
  }
  function spiceWave(hz, t) {
    const k = (t - (hz.t1 - 0.1)) / 1.1;
    if (k < 0 || k > 1) return;
    const radius = (0.5 + k * 16) * 0.92;
    toWorld(hz.x, hz.y, pb);
    for (let n = 0; n < 24; n++) {
      const sp = spiceSprite('magic');
      if (!sp) return;
      const a = (n / 24) * Math.PI * 2 + k * 0.6;
      sp.position.set(pb.x + Math.cos(a) * radius, 0.3 + Math.sin(n * 1.7 + t * 9) * 0.25, pb.z + Math.sin(a) * radius);
      const sc = 0.32 + (n % 3) * 0.14;
      sp.scale.set(sc, sc * 1.5, 1);
      sp.material.color.set(n % 2 ? '#e0f7ff' : '#7ad8ff');
      sp.material.opacity = 0.7 * (1 - k);
    }
  }
  function updateSpice(t, mouth) {
    spiceN = 0;
    hazards.forEach((hz, i) => {
      if (hz.kind === 'moon') return;
      if (t < hz.t0 || t > hz.t1 + 1.25) return;
      if (hz.tone === 'wave') {
        spiceWave(hz, t);
        return;
      }
      if (Number(hz.r) > 30 && hz.tone === 'smoke') return;
      const fam = familyOf(hz);
      const tone = toneOf(hz);
      if (hz.kind === 'pool') {
        spiceLoop(hz, i, t, fam === 'blood' ? 'blood' : 'acid', tone);
        return;
      }
      const quietLane = hz.tone === 'spike' || hz.tone === 'tentacle';
      if (!quietLane && t < hz.t1) spiceCharge(hz, i, t, fam, tone);
      if (mouth && isShot(hz) && t >= hz.t1 - 0.5 && t <= hz.t1 + 0.12) spiceTrail(hz, t, mouth, fam, tone);
      if (hz.kind === 'mark') spiceLob(hz, t, fam, tone);
      if (hz.attack === 'rocks' || hz.attack === 'stones') spiceRock(hz, t);
      if (t >= hz.t1 && t <= hz.t1 + 0.62) spiceImpact(hz, i, t, fam, tone);
      if (t > hz.t1 && (fam === 'acid' || fam === 'frost' || fam === 'moss' || fam === 'web' || fam === 'wisp' || fam === 'ember')) {
        spiceLinger(hz, i, t, fam, tone);
      }
    });
    for (let n = spiceN; n < spicePool.length; n++) spicePool[n].visible = false;
  }

  // Labels for warnings, in world space, for the overlay to place.
  function labels(t) {
    const out = [];
    hazards.forEach((hz, i) => {
      if (!hz.label || hz.attack === 'rocks') return;
      if (t < hz.t0 || t > hz.t1 + 0.3) return;
      let p;
      if (hz.kind === 'lane') p = toWorld((Number(hz.x1) + Number(hz.x2)) / 2, (Number(hz.y1) + Number(hz.y2)) / 2);
      else if (hz.kind === 'cone') {
        const a = coneHeading(hz, t);
        p = toWorld(Number(hz.x) + Math.cos(a) * hz.r * 0.62, Number(hz.y) + Math.sin(a) * hz.r * 0.62);
      } else p = toWorld(hz.x, hz.y);
      p.y = 0.15;
      const word = String(hz.label);
      out.push({ key: i, text: word.charAt(0) + word.slice(1).toLowerCase(), pos: p, hot: t >= hz.t1 - 0.16 });
    });
    return out;
  }

  return { setHazards, setRubble, setAltars, update, drawProjectiles, labels, clear };
}
