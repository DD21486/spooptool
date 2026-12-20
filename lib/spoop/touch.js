const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

// Private notes on which address opens or acts on which spoop.
// Kept out of the world document the pages receive. Rows older than KEEP_DAYS go away.

const KEEP_DAYS = 30;
const FILE = path.join(__dirname, '../../data/spoop-touch.json');
const MONEY = new Set(['sell', 'sell-jackpot', 'auction-list', 'auction-buy', 'auction-cancel', 'crate-open']);

let sqlClient = null;
let tableReady = null;

function databaseUrl() {
  return String(process.env.DATABASE_URL || '').trim();
}

function enabled() {
  const flag = String(process.env.SPOOP_TOUCH || '').trim().toLowerCase();
  return flag !== '0' && flag !== 'off' && flag !== 'false';
}

function db() {
  if (!sqlClient) sqlClient = neon(databaseUrl());
  return sqlClient;
}

function ensureTable() {
  if (!tableReady) {
    const sql = db();
    tableReady = sql`
      CREATE TABLE IF NOT EXISTS spoop_touch (
        id bigserial PRIMARY KEY,
        ip text NOT NULL,
        spoop text NOT NULL,
        action text NOT NULL,
        detail text NOT NULL DEFAULT '',
        ua text NOT NULL DEFAULT '',
        at timestamptz NOT NULL DEFAULT NOW()
      )
    `.then(() => sql`
      CREATE INDEX IF NOT EXISTS spoop_touch_at_idx ON spoop_touch (at DESC)
    `).catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  return tableReady;
}

function normalizeIp(value) {
  let ip = String(value || '').trim();
  if (!ip || ip.toLowerCase() === 'unknown') return '';
  if (ip.startsWith('"') && ip.endsWith('"')) ip = ip.slice(1, -1).trim();
  const bracket = ip.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracket) ip = bracket[1];
  const v4port = ip.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  if (v4port) ip = v4port[1];
  if (ip.toLowerCase().startsWith('::ffff:')) ip = ip.slice(7);
  if (!/^[\da-fA-F:.]+$/.test(ip) || ip.length > 64) return '';
  return ip;
}

function headerValue(req, name) {
  const raw = req && req.headers && req.headers[name];
  if (!raw) return '';
  return Array.isArray(raw) ? raw.join(',') : String(raw);
}

// Vercel overwrites these. x-vercel-forwarded-for stays Vercel's view even if a proxy in front rewrites the others.
function clientIp(req) {
  const chain = headerValue(req, 'x-vercel-forwarded-for')
    || headerValue(req, 'x-real-ip')
    || headerValue(req, 'x-forwarded-for');
  const fromHeader = normalizeIp(chain.split(',')[0]);
  if (fromHeader) return fromHeader;
  const sock = req && req.socket && req.socket.remoteAddress;
  return normalizeIp(sock);
}

function coarseUa(ua) {
  const s = String(ua || '');
  if (/iPhone|iPad/.test(s)) return 'iOS';
  if (/Android/.test(s)) return 'Android';
  if (/Windows/.test(s)) return 'Windows';
  if (/Mac OS|Macintosh/.test(s)) return 'Mac';
  if (/Linux/.test(s)) return 'Linux';
  if (!s) return '';
  return 'other';
}

function touchDetail(body) {
  const bits = [];
  if (body.op) bits.push(String(body.op).slice(0, 24));
  if (body.item != null && body.item !== '') bits.push('item ' + String(body.item).slice(0, 48));
  if (body.crate) bits.push('crate ' + String(body.crate).slice(0, 40));
  if (body.price != null && body.price !== '') bits.push('price ' + String(body.price).slice(0, 20));
  if (body.listing) bits.push('listing ' + String(body.listing).slice(0, 40));
  if (body.jackpot) bits.push(String(body.jackpot).slice(0, 40));
  if (body.target) bits.push('target ' + String(body.target).slice(0, 40));
  if (body.gold != null && body.gold !== '') bits.push('gold ' + String(body.gold).slice(0, 20));
  if (body.style) bits.push(String(body.style).slice(0, 16));
  if (body.skill) bits.push(String(body.skill).slice(0, 24));
  if (body.mode) bits.push(String(body.mode).slice(0, 16));
  return bits.join(' · ').slice(0, 180);
}

function secretOk(got, want) {
  const a = Buffer.from(String(got || ''));
  const b = Buffer.from(String(want || ''));
  if (!b.length || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function iso(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

function readFileRows() {
  try {
    const rows = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    if (err && err.code !== 'ENOENT') console.error('spoop touch read', err.message || err);
    return [];
  }
}

function writeFileRows(rows) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(rows));
  fs.renameSync(tmp, FILE);
}

function groupRows(events) {
  const map = new Map();
  for (const ev of events) {
    const key = [ev.ip, ev.spoop, ev.action, ev.ua || ''].join('\0');
    let row = map.get(key);
    if (!row) {
      row = {
        ip: ev.ip,
        spoop: ev.spoop,
        action: ev.action,
        ua: ev.ua || '',
        hits: 0,
        first_at: ev.at,
        last_at: ev.at,
      };
      map.set(key, row);
    }
    row.hits += 1;
    if (String(ev.at) < String(row.first_at)) row.first_at = ev.at;
    if (String(ev.at) > String(row.last_at)) row.last_at = ev.at;
  }
  return [...map.values()];
}

function blankIp() {
  return { hits: 0, looks: 0, actions: 0, money: 0, first: '', last: '', devices: [] };
}

function addHit(bucket, row) {
  const hits = Number(row.hits) || 0;
  bucket.hits += hits;
  if (row.action === 'look') bucket.looks += hits;
  else bucket.actions += hits;
  if (MONEY.has(row.action)) bucket.money += hits;
  const first = iso(row.first_at);
  const last = iso(row.last_at);
  if (first && (!bucket.first || first < bucket.first)) bucket.first = first;
  if (last && (!bucket.last || last > bucket.last)) bucket.last = last;
  if (row.ua && !bucket.devices.includes(row.ua)) bucket.devices.push(row.ua);
}

// An address is odd on a spoop when it barely shows up and another address already owns the history.
function isOdd(ips, ip) {
  const mine = ips[ip];
  if (!mine) return false;
  let otherMax = 0;
  for (const [key, row] of Object.entries(ips)) {
    if (key !== ip && row.hits > otherMax) otherMax = row.hits;
  }
  return mine.hits <= 2 && otherMax >= 5;
}

function buildProfile(grouped, recent) {
  const bySpoop = new Map();
  const byIp = new Map();
  for (const row of grouped || []) {
    if (!row || !row.ip || !row.spoop) continue;
    if (!bySpoop.has(row.spoop)) bySpoop.set(row.spoop, {});
    if (!byIp.has(row.ip)) byIp.set(row.ip, {});
    const spoopIps = bySpoop.get(row.spoop);
    const ipSpoops = byIp.get(row.ip);
    if (!spoopIps[row.ip]) spoopIps[row.ip] = blankIp();
    if (!ipSpoops[row.spoop]) ipSpoops[row.spoop] = blankIp();
    addHit(spoopIps[row.ip], row);
    addHit(ipSpoops[row.spoop], row);
  }

  function usualOf(ips) {
    let usual = '';
    let best = -1;
    for (const [ip, row] of Object.entries(ips)) {
      if (row.hits > best || (row.hits === best && ip < usual)) {
        best = row.hits;
        usual = ip;
      }
    }
    return usual;
  }

  const spoops = [...bySpoop.entries()]
    .map(([name, ips]) => {
      const usualIp = usualOf(ips);
      const list = Object.entries(ips)
        .map(([ip, row]) => Object.assign({ ip }, row))
        .sort((a, b) => b.hits - a.hits || a.ip.localeCompare(b.ip));
      return { spoop: name, usualIp, ips: list };
    })
    .sort((a, b) => a.spoop.localeCompare(b.spoop));

  const addresses = [...byIp.entries()]
    .map(([ip, spoopsForIp]) => ({
      ip,
      spoops: Object.entries(spoopsForIp)
        .map(([spoop, row]) => Object.assign({ spoop }, row))
        .sort((a, b) => b.hits - a.hits || a.spoop.localeCompare(b.spoop)),
    }))
    .sort((a, b) => {
      const ah = a.spoops.reduce((n, row) => n + row.hits, 0);
      const bh = b.spoops.reduce((n, row) => n + row.hits, 0);
      return bh - ah || a.ip.localeCompare(b.ip);
    });

  const spoopIps = new Map(spoops.map((row) => [row.spoop, bySpoop.get(row.spoop)]));
  const events = (recent || []).map((row) => {
    const ips = spoopIps.get(row.spoop) || {};
    return {
      at: iso(row.at),
      ip: row.ip,
      spoop: row.spoop,
      action: row.action,
      detail: row.detail || '',
      device: row.ua || '',
      money: MONEY.has(row.action),
      odd: isOdd(ips, row.ip),
    };
  });

  const lines = spoops.map((row) => {
    const rest = row.ips
      .map((ip) => ip.ip + ' (' + ip.hits + (ip.hits === 1 ? ' note' : ' notes') + (ip.devices.length ? ', ' + ip.devices.join('/') : '') + ')')
      .join('; ');
    return row.spoop + ' — usual ' + (row.usualIp || 'unknown') + '. ' + rest;
  });
  const alerts = events.filter((row) => row.odd && row.money).map((row) => {
    const usual = (spoops.find((spoop) => spoop.spoop === row.spoop) || {}).usualIp || 'someone else';
    return row.at + ' ' + row.action + ' on ' + row.spoop + ' from ' + row.ip + ' (usual is ' + usual + ')' + (row.detail ? ' · ' + row.detail : '');
  });

  return {
    keptDays: KEEP_DAYS,
    note: 'The usual address is the one with the most notes on that spoop. A sale or listing is odd when its address has 2 or fewer notes there and another address has 5 or more. Notes cover page opens and actions, and drop off after ' + KEEP_DAYS + ' days.',
    lines,
    alerts,
    spoops,
    addresses,
    recent: events,
  };
}

async function writeTouchRow(row) {
  if (!databaseUrl()) {
    const cutoff = Date.now() - KEEP_DAYS * 24 * 3600 * 1000;
    const rows = readFileRows().filter((item) => Date.parse(item.at) >= cutoff);
    rows.push(row);
    writeFileRows(rows.slice(-5000));
    return;
  }
  await ensureTable();
  const sql = db();
  await sql`
    INSERT INTO spoop_touch (ip, spoop, action, detail, ua)
    VALUES (${row.ip}, ${row.spoop}, ${row.action}, ${row.detail}, ${row.ua})
  `;
  if (Math.random() < 0.05) {
    await sql`DELETE FROM spoop_touch WHERE at < NOW() - INTERVAL '30 days'`;
  }
}

async function latestIpForSpoop(spoopName) {
  const name = String(spoopName || '').trim().slice(0, 40);
  if (!name) return { ip: '', ua: '' };
  try {
    if (!databaseUrl()) {
      const rows = readFileRows()
        .filter((item) => item.spoop === name && item.ip && item.ip !== 'unknown')
        .sort((a, b) => String(b.at).localeCompare(String(a.at)));
      const hit = rows[0];
      return hit ? { ip: hit.ip, ua: hit.ua || '' } : { ip: '', ua: '' };
    }
    await ensureTable();
    const sql = db();
    const rows = await sql`
      SELECT ip, ua FROM spoop_touch
      WHERE spoop = ${name} AND ip <> '' AND ip <> 'unknown'
      ORDER BY at DESC
      LIMIT 1
    `;
    return rows[0] ? { ip: rows[0].ip, ua: rows[0].ua || '' } : { ip: '', ua: '' };
  } catch (err) {
    console.error('spoop touch latest ip', err && err.message ? err.message : err);
    return { ip: '', ua: '' };
  }
}

async function noteTouch(req, { spoop, action, detail }) {
  if (!enabled()) return;
  const ip = clientIp(req);
  const name = String(spoop || '').trim().slice(0, 40);
  const act = String(action || '').trim().slice(0, 32);
  if (!ip || !name || !act) return;
  const row = {
    ip,
    spoop: name,
    action: act,
    detail: String(detail || '').slice(0, 180),
    ua: coarseUa(headerValue(req, 'user-agent')),
    at: new Date().toISOString(),
  };
  try {
    await writeTouchRow(row);
  } catch (err) {
    console.error('spoop touch', err && err.message ? err.message : err);
  }
}

// Every crate open gets an address: the live request when there is one, else the last notes on that spoop.
async function noteCrateOpen(req, { spoop, crateId, source }) {
  if (!enabled()) return;
  const name = String(spoop || '').trim().slice(0, 40);
  const crate = String(crateId || '').trim().slice(0, 40);
  if (!name || !crate) return;
  let ip = req ? clientIp(req) : '';
  let ua = req ? coarseUa(headerValue(req, 'user-agent')) : '';
  if (!ip) {
    const last = await latestIpForSpoop(name);
    ip = last.ip;
    if (!ua) ua = last.ua;
  }
  if (!ip) ip = 'unknown';
  const src = String(source || 'open').slice(0, 16);
  const row = {
    ip,
    spoop: name,
    action: 'crate-open',
    detail: (`crate ${crate} · ${src}`).slice(0, 180),
    ua: ua || '',
    at: new Date().toISOString(),
  };
  try {
    await writeTouchRow(row);
  } catch (err) {
    console.error('spoop crate touch', err && err.message ? err.message : err);
  }
}

async function loadProfile() {
  const cutoff = Date.now() - KEEP_DAYS * 24 * 3600 * 1000;
  if (!databaseUrl()) {
    const rows = readFileRows().filter((row) => Date.parse(row.at) >= cutoff);
    const recent = rows
      .filter((row) => row.action !== 'look')
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 60);
    return buildProfile(groupRows(rows), recent);
  }
  await ensureTable();
  const sql = db();
  const grouped = await sql`
    SELECT ip, spoop, action, ua,
      COUNT(*)::int AS hits,
      MIN(at) AS first_at,
      MAX(at) AS last_at
    FROM spoop_touch
    WHERE at > NOW() - INTERVAL '30 days'
    GROUP BY ip, spoop, action, ua
  `;
  const recent = await sql`
    SELECT ip, spoop, action, detail, ua, at
    FROM spoop_touch
    WHERE action <> 'look'
      AND at > NOW() - INTERVAL '30 days'
    ORDER BY at DESC
    LIMIT 60
  `;
  return buildProfile(grouped, recent);
}

module.exports = {
  KEEP_DAYS,
  clientIp,
  coarseUa,
  touchDetail,
  secretOk,
  buildProfile,
  noteTouch,
  noteCrateOpen,
  latestIpForSpoop,
  loadProfile,
};
