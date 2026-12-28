// Local preview server for the spoop pages, no database and no Discord.
// Starts from data/spoop-state.json (or a fresh world), pulls today's skills,
// gold, and worn gear from the live site so the roster looks current, and keeps
// everything in memory. Skill tree points, resets, and gear changes work; the
// debug clock runs the real engine forward without posting anywhere.
//
//   node scripts/spoop-dev.js [port]      then open http://localhost:4792/spoop.html?name=SpoopSpooply
//   SPOOP_DEV_OFFLINE=1 node scripts/spoop-dev.js    skip the live pull
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const PORT = Number(process.argv[2] || 4792);
const LIVE = 'https://spooptool.vercel.app/api/spoops';
const e = require(ROOT + '/lib/spoop/engine');
const { xpForLevel } = require(ROOT + '/lib/xpTable');
const { NAMED_GEAR, MEGA_RARES, CUSTOM_HELMS } = require(ROOT + '/lib/spoop/data');

const ARMOUR = new Set(['head', 'body', 'legs', 'shield', 'gloves', 'boots']);

function baseWorld() {
  const file = path.join(ROOT, 'data/spoop-state.json');
  let state = null;
  try {
    state = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    state = null;
  }
  if (!state || !state.spoops) state = e.createWorld(new Date());
  e.applyRosterNames(state);
  e.ensureRoster(state);
  e.ensureStarterGear(state);
  e.grantGoldGift(state);
  state.useSim = true;
  return state;
}

function liveItem(view) {
  if (!view) return null;
  const item = {
    id: view.id,
    slot: view.slot,
    tier: view.tier,
    quality: view.quality,
    baseId: view.baseId,
    baseName: view.name,
    plainName: true,
    style: view.style || null,
  };
  if (view.osrsId) item.osrsId = view.osrsId;
  if (view.hide) item.hide = view.hide;
  if (view.cloth) item.cloth = view.cloth;
  if (view.shape) item.shape = view.shape;
  if (view.lean) item.lean = view.lean;
  if (view.demeanor) item.demeanor = view.demeanor;
  if (ARMOUR.has(view.slot) && (view.build === 'ranged' || view.build === 'magic')) item.gearStyle = view.build;
  return item;
}

async function pullLive(state) {
  if (process.env.SPOOP_DEV_OFFLINE) return 'offline';
  const res = await fetch(LIVE, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('live site said ' + res.status);
  const live = await res.json();
  let matched = 0;
  for (const view of live.spoops || []) {
    const spoop = Object.values(state.spoops).find((row) => row.owner === view.owner || row.name === view.name);
    if (!spoop) continue;
    matched += 1;
    spoop.name = view.name;
    spoop.gold = view.gold;
    spoop.build = view.build;
    for (const skill of view.skills || []) spoop.skills[skill.id] = skill.xp;
    let top = Number(spoop.nextItemId) || 1;
    for (const [slot, item] of Object.entries(view.equipped || {})) {
      spoop.equipped[slot] = liveItem(item);
      if (item && item.id >= top) top = item.id + 1;
    }
    spoop.nextItemId = top;
  }
  return matched + ' spoops from the live site';
}

const PREVIEW_KITS = {
  melee: ['scythe', 'torva-helm', 'torva-body', 'bandos-legs', 'bandos-boots', 'fire-cape', 'barrows-gloves'],
  ranged: ['twisted-bow', 'arma-helm', 'masori-body', 'arma-legs', 'assembler', 'ranger-gloves'],
  magic: ['shadow', 'ancestral-hat', 'ancestral-top', 'blue-legs', 'imbued-sara', 'occult'],
};

function gearById(id) {
  return NAMED_GEAR.find((row) => row.id === id)
    || MEGA_RARES.find((row) => row.id === id)
    || CUSTOM_HELMS.find((row) => row.id === id);
}

function wearPreviewKit(spoop, ids) {
  spoop.equipped = spoop.equipped || {};
  ids.forEach((id, i) => {
    const spec = gearById(id);
    if (!spec) return;
    spoop.equipped[spec.slot] = {
      id: i + 1,
      slot: spec.slot,
      tier: spec.tier,
      quality: 'standard',
      baseId: spec.baseId,
      baseName: spec.name,
      style: spec.style || null,
      osrsId: spec.osrsId,
      gearStyle: spec.gearStyle || null,
      plainName: true,
    };
  });
}

function readyDomainPreview(geared) {
  const Domain = require('../lib/spoop/domain');
  Domain.ensure(state);
  state.domain.open = true;
  state.domain.openedBy = 'Preview';
  state.domain.openedSkill = 'attack';
  state.domain.openedAt = new Date().toISOString();
  state.domain.dormant = false;
  state.domain.run = null;
  const styles = ['melee', 'ranged', 'magic'];
  Object.values(state.spoops).forEach((row, i) => {
    row.gold = Math.max(Number(row.gold) || 0, 6000000);
    if (!geared) return;
    for (const skill of ['attack', 'strength', 'defence', 'hitpoints', 'ranged', 'magic', 'prayer']) {
      row.skills[skill] = Math.max(Number(row.skills[skill]) || 0, xpForLevel(95));
    }
    const style = styles[i % styles.length];
    row.build = style;
    wearPreviewKit(row, PREVIEW_KITS[style]);
  });
}

let state = baseWorld();
let seeded = '';

function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function findSpoop(name) {
  const wanted = String(name || '').toLowerCase();
  return Object.values(state.spoops).find((row) =>
    String(row.name).toLowerCase() === wanted || String(row.owner || '').toLowerCase() === wanted
  ) || state.spoops[e.STARTER_NAME];
}

function handlePost(body) {
  const spoop = findSpoop(body.name);
  const now = new Date(state.clock);
  let result = null;
  if (body.action === 'tree') {
    if (body.op === 'save') result = e.saveSkillTree(state, spoop, body.ranks, now);
    else if (body.op === 'learn') result = e.learnTreeNode(state, spoop, body.node, now);
    else if (body.op === 'reset') result = e.resetSkillTree(spoop, now, { unlimited: true });
    else if (body.op === 'live') {
      e.setTreePreviewLive(!!body.live);
      result = { ok: true, text: body.live ? 'Skill tree effects on for this preview.' : 'Skill tree effects off.' };
    }
  } else if (body.action === 'wear') {
    result = body.op === 'unequip' ? e.unequipItem(spoop, body.item, now) : e.equipBankItem(spoop, body.item, now);
  } else if (body.action === 'build') {
    e.setCombatBuild(spoop, String(body.style || 'melee'));
    result = { ok: true, text: '' };
  } else if (body.action === 'attackstyle') {
    result = e.setAttackStyle(spoop, body.style);
  } else if (body.action === 'equipmode') {
    e.setEquipMode(spoop, body.mode === 'manual' ? 'manual' : 'auto');
    result = { ok: true, text: '' };
  } else if (body.action === 'autosell') {
    e.setAutoSell(spoop, body.on === true || body.on === 'true' || body.on === 1 || body.on === '1');
    result = { ok: true, text: '' };
  } else if (body.action === 'autocrate') {
    e.setAutoCrate(spoop, body.on === true || body.on === 'true' || body.on === 1 || body.on === '1');
    result = { ok: true, text: '' };
  } else if (body.action === 'spend') {
    const rng = e.mulberry32(e.hashString(`${spoop.name}|crate|${now.toISOString()}|${spoop.gold}|${body.crate}|${Math.random()}`));
    result = e.openCrate(spoop, body.crate, now, rng, body.count);
  } else if (body.action === 'open-held') {
    const crateId = String(body.crate || '');
    const rng = e.mulberry32(e.hashString(`${spoop.name}|held|${now.toISOString()}|${crateId}|${spoop.heldCrates && spoop.heldCrates[crateId]}|${Math.random()}`));
    result = e.openHeldCrate(spoop, crateId, now, rng);
  } else if (body.action === 'domain') {
    result = e.enterDomain(state, spoop, body.party, new Date());
    if (result.ok && state.domain && state.domain.run) {
      state.domain.run.fightAt = new Date(Date.now() + 20000).toISOString();
    }
  } else if (body.action === 'debug') {
    if (body.op === 'reset') {
      state = JSON.parse(seeded);
      return { status: 200, payload: e.presentWorld(state, true, ['Back to the preview start.']) };
    }
    if (body.op === 'domain-open' || body.op === 'domain-ready') {
      readyDomainPreview(body.op === 'domain-ready');
      return { status: 200, payload: e.presentWorld(state, true, ['The Gods\' Domain is open in this preview.']) };
    }
    if (body.op === 'domain-now') {
      if (state.domain && state.domain.run) state.domain.run.fightAt = new Date(Date.now() - 1000).toISOString();
      const resolved = e.resolveDomain(state, new Date());
      return { status: 200, payload: e.presentWorld(state, true, resolved ? [resolved.text] : ['No Domain fight was waiting.']) };
    }
    if (body.op === 'domain-end') {
      const Domain = require('../lib/spoop/domain');
      Domain.ensure(state);
      state.domain.open = true;
      state.domain.dormant = true;
      state.domain.endedAt = new Date().toISOString();
      state.domain.endedBy = state.domain.endedBy || 'Preview';
      state.domain.run = null;
      return { status: 200, payload: e.presentWorld(state, true, ['Season 1 is over in this preview.']) };
    }
    const from = new Date(state.clock);
    let target = null;
    if (body.op === 'next') target = (e.nextEventAfter(from, state) || {}).when;
    else if (body.op === 'days') target = new Date(from.getTime() + Math.max(1, Math.min(60, Number(body.days) || 1)) * 864e5);
    if (!target) return { status: 400, payload: { error: 'The preview clock only does next event and +days.' } };
    state.useSim = true;
    const happened = e.advance(state, target).map((ev) => (ev && ev.name ? ev.name + ': ' + ev.text : String(ev || '')));
    state.discordQueue = [];
    return { status: 200, payload: e.presentWorld(state, true, happened) };
  } else {
    return { status: 400, payload: { error: 'That action is not in the local preview.' } };
  }
  if (!result || !result.ok) return { status: 400, payload: { error: (result && result.error) || 'Unknown action' } };
  const payload = e.presentWorld(state, true, result.texts || (result.text ? [result.text] : []));
  if (result.roll) payload.roll = result.roll;
  if (result.rolls) payload.rolls = result.rolls;
  return { status: 200, payload };
}

async function proxyIcon(id, res) {
  try {
    const up = await fetch('https://chisel.weirdgloop.org/static/img/osrs-sprite/' + id + '.png');
    if (!up.ok) throw new Error(String(up.status));
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
    res.end(Buffer.from(await up.arrayBuffer()));
  } catch (_) {
    res.writeHead(404);
    res.end();
  }
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/arena') {
    e.resolveDomain(state, new Date());
    const snap = e.arenaSnapshot(state);
    if (url.searchParams.get('replay') === '1' && (url.searchParams.get('domain') === '1' || url.searchParams.get('domain') === 'true')) {
      return json(res, 200, { domain: snap.domain, last: snap.domainLast, serverNow: new Date().toISOString() });
    }
    return json(res, 200, Object.assign({}, snap, { serverNow: new Date().toISOString() }));
  }
  if (url.pathname === '/api/spoops') {
    if (req.method === 'GET') {
      const icon = url.searchParams.get('icon');
      if (icon) return proxyIcon(parseInt(url.searchParams.get('id'), 10) || 0, res);
      if (url.searchParams.get('tables') === '1' || url.searchParams.get('tables') === 'true') {
        return json(res, 200, e.worldTables());
      }
      e.resolveDomain(state, new Date());
      if (url.searchParams.get('auction') === '1' || url.searchParams.get('auction') === 'true') {
        const view = e.presentWorld(state, true, []);
        return json(res, 200, {
          clock: view.clock,
          clockLabel: view.clockLabel,
          useSim: view.useSim,
          auction: view.auction,
        });
      }
      return json(res, 200, e.presentWorld(state, true, []));
    }
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      try {
        const out = handlePost(JSON.parse(raw || '{}'));
        json(res, out.status, out.payload);
      } catch (err) {
        console.error(err);
        json(res, 500, { error: err.message || String(err) });
      }
    });
    return;
  }
  if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Not in the local preview' });
  const file = path.join(ROOT, 'public', decodeURIComponent(url.pathname === '/' ? '/spoops.html' : url.pathname));
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

pullLive(state)
  .then((note) => console.log('roster: ' + note))
  .catch((err) => console.log('roster: kept the local file (' + err.message + ')'))
  .then(() => {
    seeded = JSON.stringify(state);
    server.listen(PORT, () => console.log('spoop preview on http://localhost:' + PORT + '/spoop.html?name=SpoopSpooply'));
  });
