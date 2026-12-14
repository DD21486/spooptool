/**
 * Print the private spoop address notes for the operator.
 * Usage: node scripts/spoop-who.js [name or address fragment]
 * Loads .env then .env.local. Does not print the database URL.
 */
const fs = require('fs');
const path = require('path');

function loadEnv(file, override) {
  const envPath = path.join(__dirname, '..', file);
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eq = trimmed.indexOf('=');
    if (eq === -1) return;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (override || process.env[key] === undefined) process.env[key] = value;
  });
}

loadEnv('.env', false);
loadEnv('.env.local', true);

const { loadProfile } = require('../lib/spoop/touch');

function wanted(row, needle) {
  if (!needle) return true;
  const hay = [
    row.spoop,
    row.ip,
    row.usualIp,
    row.action,
    row.detail,
    ...(row.ips || []).map((ip) => ip.ip + ' ' + (ip.devices || []).join(' ')),
    ...(row.spoops || []).map((spoop) => spoop.spoop),
  ].join(' ').toLowerCase();
  return hay.includes(needle);
}

function fmtWhen(iso) {
  if (!iso) return '';
  return String(iso).replace('T', ' ').replace(/\.\d+Z$/, 'Z');
}

async function main() {
  const needle = process.argv.slice(2).join(' ').trim().toLowerCase();
  const profile = await loadProfile();
  const spoops = profile.spoops.filter((row) => wanted(row, needle));
  const addresses = profile.addresses.filter((row) => wanted(row, needle));
  const recent = profile.recent.filter((row) => wanted(row, needle)).slice(0, 20);

  if (!spoops.length && !addresses.length) {
    console.log(needle ? 'No notes match that.' : 'No notes yet.');
    return;
  }

  console.log('Who plays whom');
  for (const row of spoops) {
    const ips = row.ips.map((ip) => {
      const kind = ip.looks && !ip.actions ? 'visits' : 'notes';
      const device = ip.devices.length ? ', ' + ip.devices.join('/') : '';
      return ip.ip + ' (' + ip.hits + ' ' + kind + device + ')';
    }).join('; ');
    console.log(row.spoop + ': usual ' + row.usualIp + '. ' + ips);
  }

  if (addresses.length) {
    console.log('\nBy address');
    for (const row of addresses) {
      const played = row.spoops.map((spoop) => spoop.spoop + ' (' + spoop.hits + ')').join('; ');
      console.log(row.ip + ': ' + played);
    }
  }

  const odd = recent.filter((row) => row.odd && row.money);
  if (odd.length) {
    console.log('\nOdd sales');
    for (const row of odd) {
      console.log(fmtWhen(row.at) + ' ' + row.action + ' on ' + row.spoop + ' from ' + row.ip + (row.detail ? ' · ' + row.detail : ''));
    }
  }

  if (recent.length) {
    console.log('\nRecent actions');
    for (const row of recent) {
      if (row.action === 'look') continue;
      console.log(fmtWhen(row.at) + ' ' + row.spoop + ' ' + row.action + ' from ' + row.ip + (row.device ? ' ' + row.device : '') + (row.detail ? ' · ' + row.detail : ''));
    }
  }
}

main().catch((err) => {
  console.error(err && err.message ? err.message : err);
  process.exit(1);
});
