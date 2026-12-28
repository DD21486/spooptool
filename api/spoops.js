const { load, save, keepReminderMarks, peekArenaCard, peekAuctionBoard, saveArenaCard, peekDuelFlags, peekDuelState, loadReplays, attachReplays } = require('../lib/spoop/store');
const { advance, openCrate, openHeldCrate, openMegaChest, useLamps, sellBankItem, sellJackpot, listAuctionItem, buyAuctionItem, cancelAuctionItem, equipBankItem, unequipItem, applyWearRules, setCombatBuild, setTrainingFocus, setAutoSell, setAutoCrate, setEquipMode, setAttackStyle, issueDuel, cancelDuel, declineDuel, acceptDuel, presentWorld, presentAuction, worldTables, presentDuelWatch, nextEventAfter, hungerNightBetween, STARTER_NAME, createWorld, hashString, mulberry32, arenaSnapshot, noteOddsHour, testArena, testRaid, testRaidNight, learnTreeNode, saveSkillTree, resetSkillTree, setTreePreviewLive, enterDomain, resolveDomain, takeDomainPosts, domainDormant, formatEt } = require('../lib/spoop/engine');
const { publishEvents, publishArena, publishPk, publishDomain, takeDiscordQueue, deliverDiscord } = require('../lib/spoop/publish');
const { sendDueArenaReminders } = require('../lib/spoop/arena-reminders');
const { syncPk } = require('../lib/spoop/pk-settle');
const { postDuelChallenge } = require('../lib/spoop/discord');
const { worldHeld } = require('../lib/spoop/hold');
const { sendIfFrozen } = require('../lib/spoop/outage');
const { noteTouch, noteCrateOpen, loadProfile, touchDetail, secretOk } = require('../lib/spoop/touch');

// GitHub delivers the 5-minute schedule only a few times a day. A hole that
// size is still the spoops' day, so play it and post it. A multi-day outage
// is not: jump ahead instead of replaying the freeze.
const CATCHUP_MS = 30 * 60 * 60 * 1000;
// A hunger games caught inside a real outage still runs, if it started no longer ago than this.
const HUNGER_LATE_MS = 60 * 60 * 1000;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function debugAllowed(req) {
  const host = String(req.headers.host || '');
  const name = host.split(':')[0];
  return name === 'localhost' || name === '127.0.0.1' || name === '::1';
}

let chain = Promise.resolve();
function locked(fn) {
  const run = chain.then(fn, fn);
  chain = run.then(() => {}, () => {});
  return run;
}

function spoopOf(state, name) {
  if (name && state.spoops[name]) return state.spoops[name];
  if (name) {
    const wanted = String(name).toLowerCase();
    const found = Object.values(state.spoops).find((spoop) =>
      String(spoop.name || '').toLowerCase() === wanted ||
      String(spoop.owner || '').toLowerCase() === wanted
    );
    if (found) return found;
  }
  return state.spoops[STARTER_NAME];
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  return JSON.parse(raw);
}

function happenedLines(events) {
  return (events || []).map((event) => (event && event.name ? event.name + ': ' + event.text : String(event || '')));
}

function heldView(state, debug) {
  const view = presentWorld(state, debug, []);
  view.held = true;
  return view;
}

function auctionBoard(state) {
  const clock = state && state.clock ? new Date(state.clock) : new Date();
  return {
    clock: state && state.clock,
    clockLabel: formatEt(clock),
    useSim: !!(state && state.useSim),
    auction: presentAuction(state || { auction: [], spoops: {} }),
    held: !!(state && state.held),
  };
}

// The live pages only advance when the card says a tick is due. Record that
// time without rewriting the world.
async function stampTick(state, upcoming) {
  const want = upcoming && upcoming.when ? upcoming.when.toISOString() : '';
  let card = null;
  try {
    card = await peekArenaCard();
  } catch (err) {
    console.error('arena card', err && err.message ? err.message : err);
    return;
  }
  const next = arenaSnapshot(state);
  if (card && card.tickAt === want && card.nextKind === next.nextKind && card.nextTitle === next.nextTitle) return;
  try {
    await saveArenaCard(state);
  } catch (err) {
    console.error('arena card', err && err.message ? err.message : err);
  }
}

// Post anything still queued, then save the shorter queue. A sync that has no
// new tick still has to finish this, or a partial send sits there forever.
async function drainDiscord(state, expected) {
  if (!state || !Array.isArray(state.discordQueue) || !state.discordQueue.length) return expected;
  const claimed = takeDiscordQueue(state, []);
  const saved = await save(state, expected);
  if (!saved) return null;
  const delivered = await deliverDiscord(state, claimed);
  if (delivered || (state.discordQueue && state.discordQueue.length)) await save(state, state.clock);
  return state.clock;
}

async function syncWorld(debug) {
  if (worldHeld()) return heldView(await load(), debug);
  try {
    await sendDueArenaReminders(new Date());
  } catch (err) {
    console.error('arena reminder', err && err.message ? err.message : err);
  }
  const state = await load();
  let expected = state.clock;
  if (domainDormant(state)) {
    if (await publishDomain(state)) await save(state, expected);
    return presentWorld(state, debug, []);
  }
  if (!state.useSim && state.lastArena && state.lastArena.needsPost && state.lastArena.at) {
    const due = new Date(state.lastArena.at);
    if (due <= new Date(state.clock)) {
      if (await publishArena(state)) {
        keepReminderMarks(state);
        if (await save(state, expected)) expected = state.clock;
      }
    }
  }
  let events = [];
  for (const spoop of Object.values(state.spoops)) {
    for (const text of applyWearRules(spoop, new Date(state.clock))) {
      events.push({ name: spoop.name, text });
    }
  }
  const changedGear = events.length > 0;
  if (!state.useSim) {
    const now = new Date();
    const clock = new Date(state.clock);
    const gap = now - clock;
    const missedHunger = gap > CATCHUP_MS ? hungerNightBetween(clock, now, state) : null;
    if (missedHunger && now - missedHunger < HUNGER_LATE_MS) {
      state.clock = new Date(missedHunger.getTime() - 1000).toISOString();
    } else if (gap > CATCHUP_MS) {
      const drained = await drainDiscord(state, expected);
      if (drained == null) return presentWorld(await load(), debug, []);
      expected = drained;
      state.clock = now.toISOString();
      const saved = await save(state, expected);
      if (!saved) return presentWorld(await load(), debug, []);
      return presentWorld(state, debug, []);
    }
    const upcoming = nextEventAfter(new Date(state.clock), state);
    const domainDue = !!(state.domain && state.domain.run && Date.parse(state.domain.run.fightAt) <= Date.now());
    if (!changedGear && !domainDue && !(upcoming && upcoming.when <= now)) {
      const opened = resolveDomain(state, now);
      if (opened) events.push({ name: opened.leader, text: opened.text, kind: 'domain' });
      const posted = await publishDomain(state);
      if (opened || posted) {
        const savedDomain = await save(state, expected);
        if (!savedDomain) return presentWorld(await load(), debug, []);
        expected = state.clock;
      }
      const drained = await drainDiscord(state, expected);
      if (drained == null) return presentWorld(await load(), debug, []);
      await stampTick(state, upcoming);
      return presentWorld(state, debug, happenedLines(events));
    }
    events = events.concat(advance(state, now));
    const resolved = resolveDomain(state, now);
    if (resolved) events.push({ name: resolved.leader, text: resolved.text, kind: 'domain' });
    noteOddsHour(state, new Date(state.clock));
    const claimed = takeDiscordQueue(state, events);
    const saved = await save(state, expected);
    if (!saved) return presentWorld(await load(), debug, []);
    const delivered = await deliverDiscord(state, claimed);
    const published = await publishEvents([], state);
    const domainPosted = await publishDomain(state);
    if (published || delivered || domainPosted || (state.discordQueue && state.discordQueue.length)) {
      await save(state, state.clock);
    }
  } else if (changedGear) {
    await save(state, expected);
  }
  return presentWorld(state, debug, happenedLines(events));
}

async function handlePost(req) {
  const body = await readBody(req);
  const action = body.action;
  if (worldHeld() && action !== 'arena-test' && action !== 'raid-test') {
    return { status: 409, payload: { error: 'The world is held at the last save. Nothing can change it.' } };
  }
  if (action !== 'arena-test' && action !== 'raid-test') {
    const held = await load();
    if (domainDormant(held)) {
      return { status: 409, payload: { error: 'Season 1 is over. The world is dormant until Season 2.' } };
    }
  }
  if (action === 'arena-test') {
    const state = await load();
    const seed = String(body.seed || '').trim().slice(0, 80) || String(Date.now());
    const names = Array.isArray(body.names) ? body.names.slice(0, 16) : [];
    const result = testArena(state, names, seed, body.formation);
    if (result.error) return { status: 400, payload: { error: result.error } };
    return { status: 200, payload: result };
  }
  if (action === 'raid-test') {
    const state = await load();
    const seed = String(body.seed || '').trim().slice(0, 80) || String(Date.now());
    const names = Array.isArray(body.names) ? body.names.slice(0, 16) : [];
    const result = String(body.boss || '') === 'raid'
      ? testRaidNight(state, names, seed)
      : testRaid(state, names, seed, body.boss, body.tier);
    if (result.error) return { status: 400, payload: { error: result.error } };
    return { status: 200, payload: result };
  }
  const state = await load();
  const expected = state.clock;
  const debug = debugAllowed(req);
  const spoop = spoopOf(state, body.name || STARTER_NAME);
  if (!spoop) return { status: 404, payload: { error: 'No spoop by that name' } };
  if (action && action !== 'debug') {
    await noteTouch(req, { spoop: spoop.name, action, detail: touchDetail(body) });
  }
  const wearNotes = applyWearRules(spoop, new Date(state.clock));
  const domainMove = resolveDomain(state, new Date());
  if (wearNotes.length || domainMove) await save(state, expected);

  if (action === 'spend') {
    const now = new Date(state.clock);
    const rng = mulberry32(hashString(`${spoop.name}|crate|${now.toISOString()}|${spoop.gold}|${body.crate}|${Math.random()}`));
    const result = openCrate(spoop, body.crate, now, rng, body.count);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    await noteCrateOpen(req, { spoop: spoop.name, crateId: body.crate, source: 'buy' });
    const saved = await save(state, state.clock);
    if (saved && await publishEvents([{
      name: spoop.name,
      text: result.text,
      discord: result.discord,
      kind: 'crate',
      icon: result.icon,
      stats: result.stats,
    }], state)) {
      await save(state, state.clock);
    }
    const payload = presentWorld(state, debug, result.texts || [result.text]);
    payload.roll = result.roll;
    if (result.rolls) payload.rolls = result.rolls;
    return { status: 200, payload };
  }

  if (action === 'open-held') {
    const now = new Date(state.clock);
    const crateId = String(body.crate || '');
    const rng = mulberry32(hashString(`${spoop.name}|held|${now.toISOString()}|${crateId}|${spoop.heldCrates && spoop.heldCrates[crateId]}|${Math.random()}`));
    const result = openHeldCrate(spoop, crateId, now, rng);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    await noteCrateOpen(req, { spoop: spoop.name, crateId, source: 'held' });
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    if (await publishEvents([{
      name: spoop.name,
      text: result.text,
      discord: result.discord,
      kind: 'crate',
      icon: result.icon,
      stats: result.stats,
    }], state)) {
      await save(state, state.clock);
    }
    const payload = presentWorld(state, debug, [result.text]);
    payload.roll = result.roll;
    return { status: 200, payload };
  }

  if (action === 'open-mega') {
    const now = new Date(state.clock);
    const rng = mulberry32(hashString(`${spoop.name}|mega|${now.toISOString()}|${spoop.megaChests}|${Math.random()}`));
    const result = openMegaChest(spoop, now, rng, state);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    if (await publishEvents([{
      name: spoop.name,
      text: result.text,
      discord: result.discord,
      kind: 'mega',
      icon: result.icon,
      stats: result.stats,
    }], state)) {
      await save(state, state.clock);
    }
    const payload = presentWorld(state, debug, [result.text]);
    payload.roll = result.roll;
    return { status: 200, payload };
  }

  if (action === 'use-lamp') {
    const now = new Date(state.clock);
    const uses = Array.isArray(body.lamps) && body.lamps.length
      ? body.lamps
      : [{ lamp: body.lamp, skill: body.skill, count: body.count }];
    const result = useLamps(spoop, uses, now);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    if (await publishEvents([{
      name: spoop.name,
      text: result.text,
      discord: result.discord,
      kind: 'lamp',
      icon: result.icon,
      stats: result.stats,
      count: result.count,
    }], state)) {
      await save(state, state.clock);
    }
    const payload = presentWorld(state, debug, result.texts || [result.text]);
    if (result.summary) payload.lampSummary = result.summary;
    if (result.warning) payload.warning = result.warning;
    return { status: 200, payload };
  }

  if (action === 'build') {
    const style = String(body.style || '').toLowerCase();
    if (!['melee', 'ranged', 'magic'].includes(style)) {
      return { status: 400, payload: { error: 'Pick melee, ranged, or magic' } };
    }
    setCombatBuild(spoop, style);
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug) };
  }

  if (action === 'tree') {
    const now = new Date(state.clock);
    const op = String(body.op || '');
    let result;
    if (op === 'save') {
      result = saveSkillTree(state, spoop, body.ranks, now);
    } else if (op === 'learn') {
      result = learnTreeNode(state, spoop, body.node, now);
    } else if (op === 'reset') {
      // Localhost resets are unlimited; everyone else gets a few once the tree is live.
      result = resetSkillTree(spoop, now, { unlimited: debug });
    } else if (op === 'live') {
      if (!debug) return { status: 403, payload: { error: 'Not available.' } };
      setTreePreviewLive(!!body.live);
      return { status: 200, payload: presentWorld(state, debug, [body.live ? 'Skill tree effects on for this preview.' : 'Skill tree effects off.']) };
    } else {
      result = { ok: false, error: 'Unknown skill tree action' };
    }
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug, [result.text]) };
  }

  if (action === 'focus') {
    setTrainingFocus(spoop, body.skill);
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug) };
  }

  if (action === 'autosell') {
    setAutoSell(spoop, body.on === true || body.on === 'true' || body.on === 1 || body.on === '1');
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug) };
  }

  if (action === 'autocrate') {
    setAutoCrate(spoop, body.on === true || body.on === 'true' || body.on === 1 || body.on === '1');
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug) };
  }

  if (action === 'domain') {
    const result = enterDomain(state, spoop, body.party, new Date());
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    if (await publishDomain(state)) await save(state, state.clock);
    return { status: 200, payload: presentWorld(state, debug, result.text ? [result.text] : []) };
  }

  if (action === 'duel') {
    const now = new Date(state.clock);
    const op = String(body.op || '');
    const result = op === 'issue'
      ? issueDuel(state, spoop, body.target, body.gold, now)
      : op === 'cancel'
        ? cancelDuel(state, spoop, body.id, now)
        : op === 'decline'
          ? declineDuel(state, spoop, body.id, now)
          : op === 'accept'
            ? acceptDuel(state, spoop, body.id, now)
            : { ok: false, error: 'Unknown duel action' };
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    if (result.challenge) await postDuelChallenge(result.challenge);
    if (result.call && await publishEvents([result.call], state)) {
      await save(state, state.clock);
    }
    return { status: 200, payload: presentWorld(state, debug, result.text ? [result.text] : []) };
  }

  if (action === 'attackstyle') {
    const result = setAttackStyle(spoop, body.style);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug) };
  }

  if (action === 'equipmode') {
    const mode = String(body.mode || '').toLowerCase();
    if (mode !== 'auto' && mode !== 'manual') {
      return { status: 400, payload: { error: 'Pick auto or manual' } };
    }
    setEquipMode(spoop, mode);
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug) };
  }

  if (action === 'wear') {
    const now = new Date(state.clock);
    const op = String(body.op || '');
    const result = op === 'unequip'
      ? unequipItem(spoop, body.item, now)
      : op === 'equip'
        ? equipBankItem(spoop, body.item, now)
        : { ok: false, error: 'Unknown wear action' };
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug, [result.text]) };
  }

  if (action === 'sell') {
    const now = new Date(state.clock);
    const result = sellBankItem(spoop, body.item, now);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try the sale again.' } };
    return { status: 200, payload: presentWorld(state, debug, [result.text]) };
  }

  if (action === 'sell-jackpot') {
    const now = new Date(state.clock);
    const result = sellJackpot(spoop, String(body.jackpot || ''), now);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try the sale again.' } };
    return { status: 200, payload: presentWorld(state, debug, [result.text]) };
  }

  if (action === 'auction-list' || action === 'auction-buy' || action === 'auction-cancel') {
    const now = new Date(state.clock);
    const result = action === 'auction-list'
      ? listAuctionItem(state, spoop, body.item, body.price, now)
      : action === 'auction-buy'
        ? buyAuctionItem(state, spoop, body.listing, now)
        : cancelAuctionItem(state, spoop, body.listing, now);
    if (!result.ok) return { status: 400, payload: { error: result.error } };
    const saved = await save(state, state.clock);
    if (!saved) return { status: 409, payload: { error: 'The world moved. Try again.' } };
    return { status: 200, payload: presentWorld(state, debug, [result.text]) };
  }

  if (action === 'debug') {
    if (!debug) return { status: 403, payload: { error: 'Debug is only available on localhost' } };
    let happened = [];
    if (body.op === 'reset') {
      const fresh = createWorld(new Date());
      await save(fresh);
      return { status: 200, payload: presentWorld(fresh, true, ['Reset SpoopSpooply.']) };
    }
    if (body.op === 'real') {
      state.useSim = false;
      const fromClock = state.clock;
      happened = advance(state, new Date());
      const saved = await save(state, fromClock);
      if (saved && await publishEvents(happened, state)) await save(state, state.clock);
      return { status: 200, payload: presentWorld(state, true, happenedLines(happened)) };
    }
    state.useSim = true;
    const fromClock = state.clock;
    const from = new Date(fromClock);
    let target = null;
    if (body.op === 'next') {
      const ev = nextEventAfter(from, state);
      if (!ev) return { status: 400, payload: { error: 'No upcoming event' } };
      target = ev.when;
    } else if (body.op === 'hours') {
      const hours = Math.max(1, Math.min(48, parseInt(body.hours, 10) || 4));
      target = new Date(from.getTime() + hours * 3600 * 1000);
    } else if (body.op === 'days') {
      const days = Math.max(1, Math.min(60, parseInt(body.days, 10) || 1));
      target = new Date(from.getTime() + days * 24 * 3600 * 1000);
    } else {
      return { status: 400, payload: { error: 'Unknown debug op' } };
    }
    happened = advance(state, target);
    await save(state, fromClock);
    return { status: 200, payload: presentWorld(state, true, happenedLines(happened)) };
  }

  return { status: 400, payload: { error: 'Unknown action' } };
}

const SPRITE_URLS = [
  (id) => 'https://chisel.weirdgloop.org/static/img/osrs-sprite/' + id + '.png',
];

async function proxySprite(req, res) {
  const id = req.query.id != null ? parseInt(req.query.id, 10) : NaN;
  if (Number.isNaN(id) || id < 0) return res.status(400).end();
  for (const urlFn of SPRITE_URLS) {
    try {
      const resp = await fetch(urlFn(id), { headers: { Accept: 'image/png, image/*' } });
      if (!resp.ok) continue;
      const buf = Buffer.from(await resp.arrayBuffer());
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.status(200).end(buf);
    } catch (_) {
      continue;
    }
  }
  return res.status(404).end();
}

function cardNeedsSync(card) {
  if (!card || !card.now) return true;
  if (!card.domain) return true;
  if (card.useSim) return false;
  const nextAt = Date.parse(card.nextAt || '');
  if (Number.isFinite(nextAt) && nextAt <= Date.now() + 20000) {
    const lastAt = card.last && Date.parse(card.last.at);
    if (!(Number.isFinite(lastAt) && Math.abs(lastAt - nextAt) < 120000)) return true;
  }
  // A special raid due now needs the world advanced so it runs on time.
  const specialAt = card.special && Date.parse(card.special.at || '');
  if (Number.isFinite(specialAt) && specialAt <= Date.now() + 20000) return true;
  const pkAt = card.pk && Date.parse(card.pk.fightAt || '');
  if (Number.isFinite(pkAt) && pkAt <= Date.now() + 20000) return true;
  // Training ticks are what the Discord feed is made of. The live pages poll
  // this card, so a due tick has to advance the world or the feed stays quiet.
  const tickAt = Date.parse(card.tickAt || '');
  if (Number.isFinite(tickAt) && tickAt <= Date.now()) return true;
  const domainAt = card.domain && card.domain.run && Date.parse(card.domain.run.fightAt || '');
  if (Number.isFinite(domainAt) && domainAt <= Date.now() + 20000) return true;
  return false;
}

async function replaySnapshot() {
  const state = await load();
  attachReplays(state, await loadReplays());
  return arenaSnapshot(state);
}

/** GET /api/arena (rewrite → ?path=arena). Countdown reads a small card.
 *  The full fight replay is loaded only for ?replay=1. */
async function handleArena(req, res) {
  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    res.setHeader('Cache-Control', 'private, no-store');
    const replay = req.query.replay === '1' || req.query.replay === 'true';
    if (worldHeld()) {
      if (replay) return res.status(200).json(Object.assign({ held: true }, await replaySnapshot()));
      const card = await peekArenaCard();
      if (!card) return res.status(503).json({ error: 'The saved world is not available.' });
      return res.status(200).json(Object.assign({}, card, { held: true, serverNow: new Date().toISOString() }));
    }
    if (replay) {
      const snap = await replaySnapshot();
      if (req.query.domain === '1' || req.query.domain === 'true') {
        return res.status(200).json({ domain: snap.domain, last: snap.domainLast, serverNow: new Date().toISOString() });
      }
      return res.status(200).json(snap);
    }
    let card = await peekArenaCard();
    if (cardNeedsSync(card)) {
      await locked(() => syncWorld(false));
      card = await peekArenaCard();
    }
    if (!card) return res.status(503).json({ error: 'The saved world is not available.' });
    return res.status(200).json({ ...card, serverNow: new Date().toISOString() });
  } catch (err) {
    console.error('arena', err);
    if (sendIfFrozen(res, err)) return;
    return res.status(500).json({ error: 'Could not load the Spoopfight', detail: err.message || String(err) });
  }
}

async function handleAuctionBoard(req, res) {
  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    res.setHeader('Cache-Control', 'private, no-store');
    if (worldHeld()) {
      const view = auctionBoard(await load());
      view.held = true;
      return res.status(200).json(view);
    }
    let card = await peekArenaCard();
    if (cardNeedsSync(card)) {
      await locked(() => syncWorld(false));
    }
    const board = await peekAuctionBoard();
    if (board) return res.status(200).json(auctionBoard(board));
    const state = await load();
    return res.status(200).json(auctionBoard(state));
  } catch (err) {
    console.error('auction', err);
    if (sendIfFrozen(res, err)) return;
    return res.status(500).json({ error: 'Could not load the Auction House', detail: err.message || String(err) });
  }
}

async function handleDuel(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'private, no-store');
  const token = String(req.query.w || '').trim().slice(0, 40);
  if (!/^[a-z0-9]+$/i.test(token)) return res.status(404).json({ error: 'That duel is not here.' });
  try {
    const view = await locked(async () => {
      if (!worldHeld()) {
        const flags = await peekDuelFlags(token);
        if (flags.due || flags.post) {
          let state = await load();
          const pending = state && state.pk && state.pk.staked && state.pk.watch === token ? state.pk : null;
          if (pending && new Date(pending.fightAt) <= new Date()) {
            await syncPk(new Date());
            state = await load();
          }
          const result = state && state.lastPk && state.lastPk.staked && state.lastPk.watch === token ? state.lastPk : null;
          if (result && result.needsPost && new Date(result.revealAt || 0) <= new Date() && await publishPk(state)) {
            keepReminderMarks(state);
            await save(state, state.clock);
            state = await load();
          }
          attachReplays(state, await loadReplays());
          const settled = presentDuelWatch(state, token, new Date());
          if (!settled) return null;
          settled.serverNow = new Date().toISOString();
          return settled;
        }
      }
      const state = await peekDuelState();
      let card = presentDuelWatch(state, token, new Date());
      if (card && card.phase === 'live' && !card.bout) {
        const replays = await loadReplays();
        if (replays.pk && state.lastPk) state.lastPk.bout = replays.pk;
        card = presentDuelWatch(state, token, new Date());
      }
      if (!card) return null;
      card.serverNow = new Date().toISOString();
      return card;
    });
    if (!view) return res.status(404).json({ error: 'That duel is not here.' });
    return res.status(200).json(view);
  } catch (err) {
    console.error('duel watch', err && err.message ? err.message : err);
    if (sendIfFrozen(res, err)) return;
    return res.status(500).json({ error: 'Could not load the duel' });
  }
}

function spoopNamed(payload, name) {
  const wanted = String(name || '').trim().toLowerCase();
  if (!wanted || !payload || !Array.isArray(payload.spoops)) return '';
  const found = payload.spoops.find((spoop) =>
    String(spoop.name || '').toLowerCase() === wanted ||
    String(spoop.owner || '').toLowerCase() === wanted
  );
  return found ? found.name : '';
}

// Private read of the address notes. A wrong or missing secret looks like a missing path.
async function handleTrace(req, res) {
  if (req.method !== 'GET') return res.status(404).json({ error: 'Not found' });
  const secret = String(process.env.SPOOP_TRACE_SECRET || process.env.CRON_SECRET || '');
  const auth = String(req.headers.authorization || '');
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const querySecret = req.query && req.query.secret;
  const got = bearer || (Array.isArray(querySecret) ? querySecret[0] : querySecret) || '';
  if (!secretOk(got, secret)) return res.status(404).json({ error: 'Not found' });
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    return res.status(200).json(await loadProfile());
  } catch (err) {
    console.error('spoop trace', err && err.message ? err.message : err);
    return res.status(500).json({ error: 'Could not read the notes' });
  }
}

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if ((req.query.path || '') === 'arena') return handleArena(req, res);
  if ((req.query.path || '') === 'duel') return handleDuel(req, res);
  if ((req.query.path || '') === 'trace') return handleTrace(req, res);
  try {
    if (req.method === 'GET' && (req.query.icon === '1' || req.query.icon === 'true')) {
      return proxySprite(req, res);
    }
    if (req.method === 'GET' && (req.query.tables === '1' || req.query.tables === 'true')) {
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
      return res.status(200).json(worldTables());
    }
    if (req.method === 'GET' && (req.query.auction === '1' || req.query.auction === 'true')) {
      return handleAuctionBoard(req, res);
    }
    if (req.method === 'GET') {
      const payload = await locked(() => syncWorld(debugAllowed(req)));
      const looked = spoopNamed(payload, req.query.name);
      if (looked) await noteTouch(req, { spoop: looked, action: 'look', detail: '' });
      return res.status(200).json(payload);
    }
    if (req.method === 'POST') {
      const result = await locked(() => handlePost(req));
      return res.status(result.status).json(result.payload);
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('spoops', err);
    if (sendIfFrozen(res, err)) return;
    return res.status(500).json({ error: 'Server error', detail: err.message || String(err) });
  }
}

module.exports = handler;
module.exports.syncWorld = syncWorld;
