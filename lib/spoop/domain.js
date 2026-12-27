/** Season 1 finale. The first skill to 90 opens the Gods' Domain for everyone.
 *  A spoop pays 5,000,000 gold, picks two others, and after a 10 minute countdown
 *  the party fights Zamorak, Armadyl, then Bandos. The payer then faces Guthix alone.
 *  Killing Guthix ends the season and the world goes dormant.
 */

const { SKILL_IDS } = require('./data');
const { levelForXp } = require('../xpTable');
const { DOMAIN_BOSSES } = require('./raid');

const FEE = 5000000;
const COUNTDOWN_MS = 10 * 60 * 1000;
const UNLOCK_LEVEL = 90;
const GODS = ['zamorak', 'armadyl', 'bandos'];
const WATCH = '/raid3d.html?domain';

function emptyDomain() {
  return {
    open: false,
    openedAt: null,
    openedBy: '',
    openedSkill: '',
    needsUnlockPost: false,
    run: null,
    last: null,
    dormant: false,
    endedAt: null,
    endedBy: '',
    needsEndPost: false,
  };
}

function ensure(state) {
  if (!state) return emptyDomain();
  if (!state.domain || typeof state.domain !== 'object') state.domain = emptyDomain();
  const domain = state.domain;
  if (domain.open == null) domain.open = false;
  if (domain.dormant == null) domain.dormant = false;
  return domain;
}

function isDormant(state) {
  return !!(state && state.domain && state.domain.dormant);
}

function findSpoop(state, name) {
  const wanted = String(name || '').trim().toLowerCase();
  if (!wanted || !state || !state.spoops) return null;
  if (state.spoops[name]) return state.spoops[name];
  return Object.values(state.spoops).find((spoop) =>
    String(spoop.name || '').toLowerCase() === wanted ||
    String(spoop.owner || '').toLowerCase() === wanted
  ) || null;
}

function skillAtLeast(spoop, level) {
  if (!spoop || !spoop.skills) return '';
  for (const id of SKILL_IDS) {
    if (levelForXp(spoop.skills[id] || 0) >= level) return id;
  }
  return '';
}

function maybeOpen(state, when) {
  const domain = ensure(state);
  if (domain.open || domain.dormant) return null;
  const at = when instanceof Date ? when : new Date(when || Date.now());
  for (const spoop of Object.values(state.spoops || {})) {
    const skill = skillAtLeast(spoop, UNLOCK_LEVEL);
    if (!skill) continue;
    domain.open = true;
    domain.openedAt = at.toISOString();
    domain.openedBy = spoop.name;
    domain.openedSkill = skill;
    domain.needsUnlockPost = true;
    return {
      name: spoop.name,
      skill,
      text: spoop.name + ' reached level ' + UNLOCK_LEVEL + '. The Gods\' Domain is open.',
    };
  }
  return null;
}

function busyNames(state) {
  const run = state && state.domain && state.domain.run;
  if (!run || run.resolved) return new Set();
  return new Set([run.leader].concat(run.party || []).filter(Boolean));
}

function enter(state, spoop, mates, now) {
  const domain = ensure(state);
  maybeOpen(state, now);
  if (domain.dormant) return { ok: false, error: 'Season 1 is over.' };
  if (!domain.open) return { ok: false, error: 'The Gods\' Domain opens when a spoop reaches level 90.' };
  if (domain.run && !domain.run.resolved) return { ok: false, error: 'A party is already in the Domain.' };
  if (!spoop) return { ok: false, error: 'No spoop by that name' };
  if ((Number(spoop.gold) || 0) < FEE) return { ok: false, error: 'The Domain costs 5,000,000 gold.' };
  const picks = Array.isArray(mates) ? mates : [];
  if (picks.length !== 2) return { ok: false, error: 'Pick two other spoops.' };
  const party = [spoop];
  const seen = new Set([String(spoop.name).toLowerCase(), String(spoop.owner || '').toLowerCase()]);
  for (const raw of picks) {
    const mate = findSpoop(state, raw);
    if (!mate) return { ok: false, error: 'No spoop named ' + raw + '.' };
    const keys = [String(mate.name).toLowerCase(), String(mate.owner || '').toLowerCase()];
    if (keys.some((key) => key && seen.has(key))) return { ok: false, error: 'Pick two other spoops.' };
    keys.forEach((key) => { if (key) seen.add(key); });
    party.push(mate);
  }
  const at = now instanceof Date ? now : new Date(now || Date.now());
  spoop.gold -= FEE;
  domain.run = {
    leader: spoop.name,
    party: party.map((row) => row.name),
    paidAt: at.toISOString(),
    fightAt: new Date(at.getTime() + COUNTDOWN_MS).toISOString(),
    seed: String(at.getTime()) + '|' + spoop.name,
    resolved: false,
    needsCallPost: true,
  };
  domain.last = null;
  const names = party.map((row) => row.name).join(', ');
  return {
    ok: true,
    text: spoop.name + ' paid 5,000,000 gold. ' + names + ' enter the Gods\' Domain in 10 minutes.',
    run: domain.run,
  };
}

function fightRoom(state, profiles, rng, bossId, helpers) {
  const bout = helpers.simulateRaid(profiles, rng, bossId, 'domain');
  const wrapped = helpers.withLoadouts(state, bout);
  const spec = DOMAIN_BOSSES[bossId] || {};
  const bossFighter = (wrapped.fighters || []).find((f) => f.monster && !f.minion && f.monster !== 'rat');
  return {
    kind: 'fight',
    node: bossId,
    boss: {
      id: bossId,
      name: spec.name || bossId,
      hp: bossFighter ? bossFighter.maxHp : 0,
      tier: 'domain',
      tierName: 'Domain',
      forLevel: bossFighter ? bossFighter.forLevel : 121,
      level: bossFighter ? (bossFighter.combat || bossFighter.partyLevel || 1) : (spec.level || 1),
      maxHit: bossFighter ? bossFighter.maxHit : 0,
      sprite: spec.sprite || '',
      scene: spec.scene || '',
    },
    duration: bout.duration,
    party: bout.party,
    bout: wrapped,
  };
}

function carryHp(profiles, room) {
  const left = new Map(((room && room.party) || []).filter((row) => row.alive).map((row) => [row.id, row]));
  const next = profiles.filter((p) => left.has(p.portrait.id));
  next.forEach((p) => { p.hp = Math.max(1, left.get(p.portrait.id).hp); });
  return next;
}

function domainMap() {
  const ids = GODS.concat(['guthix']);
  const nodes = ids.map((id, i) => {
    const spec = DOMAIN_BOSSES[id] || {};
    return {
      id,
      kind: 'boss',
      boss: id,
      name: spec.name || id,
      sprite: spec.sprite || '',
      tierName: id === 'guthix' ? '1 on 1' : 'Domain',
      layer: i,
      x: 18 + i * 22,
      y: 28,
      next: i < ids.length - 1 ? [ids[i + 1]] : [],
    };
  });
  return { nodes, layers: nodes.length };
}

function resolveDue(state, now, helpers) {
  const domain = ensure(state);
  const run = domain.run;
  if (!run || run.resolved || domain.dormant) return null;
  const at = now instanceof Date ? now : new Date(now || Date.now());
  if (new Date(run.fightAt) > at) return null;
  const roster = (run.party || []).map((name) => findSpoop(state, name)).filter(Boolean);
  const leader = findSpoop(state, run.leader);
  if (!leader || roster.length < 1) {
    run.resolved = true;
    return null;
  }
  const rng = helpers.mulberry32(helpers.hashString('domain|' + run.seed));
  let profiles = helpers.raidProfiles(roster, rng);
  profiles.forEach((p) => { p.hp = Math.max(1, p.portrait.maxHp); });
  const rooms = [];
  const route = [];
  let fell = false;
  for (const bossId of GODS) {
    if (!profiles.length) { fell = true; break; }
    route.push(bossId);
    const room = fightRoom(state, profiles, rng, bossId, helpers);
    rooms.push(room);
    const wiped = !room.bout || !room.bout.loot || room.bout.loot.wiped || !(room.party || []).some((row) => row.alive);
    profiles = carryHp(profiles, room);
    if (wiped || !profiles.length) { fell = true; break; }
  }
  const leaderAlive = profiles.some((p) => p.portrait && p.portrait.name === leader.name);
  let cleared = false;
  if (!fell && leaderAlive) {
    route.push('guthix');
    profiles.forEach((p) => {
      const max = Math.max(1, p.portrait.maxHp);
      p.hp = Math.min(max, Math.round((p.hp || max) + max * 0.22));
    });
    const solo = profiles.filter((p) => p.portrait && p.portrait.name === leader.name);
    const room = fightRoom(state, solo, rng, 'guthix', helpers);
    rooms.push(room);
    const wiped = !room.bout || !room.bout.loot || room.bout.loot.wiped || !(room.party || []).some((row) => row.alive);
    cleared = !wiped;
    if (wiped) fell = true;
  } else if (!fell) {
    fell = true;
  }
  const raid = {
    raid: true,
    domain: true,
    name: 'The Gods\' Domain',
    map: domainMap(),
    route,
    choices: [],
    rooms,
    cleared,
  };
  const showMs = helpers.raidShowMs(raid);
  const start = at;
  const last = {
    at: start.toISOString(),
    label: helpers.formatEt(start),
    kind: 'raid',
    winner: cleared ? leader.name : 'The gods',
    cleared,
    pot: null,
    results: [],
    bout: null,
    raid,
    showMs,
    revealAt: new Date(start.getTime() + showMs).toISOString(),
    needsPost: true,
    leader: leader.name,
    party: run.party.slice(),
  };
  run.resolved = true;
  domain.last = last;
  domain.run = null;
  const partyText = (run.party || []).join(', ');
  if (cleared) {
    domain.dormant = true;
    domain.endedAt = start.toISOString();
    domain.endedBy = leader.name;
    domain.needsEndPost = true;
  }
  const text = cleared
    ? leader.name + ' killed Guthix. Season 1 is over.'
    : partyText + ' fell in the Gods\' Domain.';
  for (const spoop of roster) {
    helpers.pushLog(spoop, start, helpers.clockLabel(start) + ' — ' + text);
  }
  return { cleared, text, last, leader: leader.name };
}

function present(state, now) {
  const domain = ensure(state);
  const at = now instanceof Date ? now : new Date();
  const run = domain.run && !domain.run.resolved ? domain.run : null;
  const last = domain.last || null;
  const fightAt = run ? Date.parse(run.fightAt) : NaN;
  const left = Number.isFinite(fightAt) ? Math.max(0, fightAt - at.getTime()) : 0;
  return {
    open: !!domain.open,
    dormant: !!domain.dormant,
    fee: FEE,
    openedBy: domain.openedBy || '',
    openedSkill: domain.openedSkill || '',
    openedAt: domain.openedAt || null,
    endedBy: domain.endedBy || '',
    endedAt: domain.endedAt || null,
    watch: WATCH,
    run: run ? {
      leader: run.leader,
      party: run.party || [],
      paidAt: run.paidAt,
      fightAt: run.fightAt,
      leftMs: left,
    } : null,
    last: last ? {
      at: last.at,
      cleared: !!last.cleared,
      leader: last.leader,
      party: last.party || [],
      revealAt: last.revealAt,
      showMs: last.showMs,
      hasReplay: !!(last.raid || last.hasReplay),
    } : null,
    seasonEnd: domain.dormant ? {
      title: 'Season 1 is over',
      message: (domain.endedBy || 'A spoop') + ' killed Guthix. The Gods\' Domain is closed, and the world is dormant until Season 2.',
    } : null,
  };
}

function takePosts(state) {
  const domain = ensure(state);
  const posts = [];
  if (domain.needsUnlockPost) {
    posts.push({
      kind: 'domain-unlock',
      title: 'The Gods\' Domain is open',
      text: (domain.openedBy || 'A spoop') + ' reached level 90. Anyone can pay 5,000,000 gold and take two others into the Domain.',
    });
    domain.needsUnlockPost = false;
  }
  if (domain.run && domain.run.needsCallPost) {
    const party = (domain.run.party || []).join(', ');
    posts.push({
      kind: 'domain-call',
      title: 'The Gods\' Domain',
      text: domain.run.leader + ' paid 5,000,000 gold. ' + party + ' fight in 10 minutes.',
      fightAt: domain.run.fightAt,
    });
    domain.run.needsCallPost = false;
  }
  if (domain.last && domain.last.needsPost) {
    posts.push({
      kind: domain.last.cleared ? 'domain-win' : 'domain-loss',
      title: domain.last.cleared ? 'Season 1 is over' : 'The Gods\' Domain',
      text: domain.last.cleared
        ? domain.last.leader + ' killed Guthix. Season 1 is over. The world is dormant until Season 2.'
        : (domain.last.party || []).join(', ') + ' fell in the Gods\' Domain.',
    });
    domain.last.needsPost = false;
  }
  if (domain.needsEndPost) domain.needsEndPost = false;
  return posts;
}

module.exports = {
  FEE,
  COUNTDOWN_MS,
  UNLOCK_LEVEL,
  WATCH,
  ensure,
  isDormant,
  maybeOpen,
  enter,
  resolveDue,
  present,
  takePosts,
  busyNames,
  findSpoop,
};
