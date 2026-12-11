/**
 * Skill tree launch day: spends every spoop's leftover points on random open
 * nodes. Shows what it would do unless --apply is passed.
 *
 *   node scripts/spoop-tree-golive.js           preview only
 *   node scripts/spoop-tree-golive.js --apply   write to the world
 *
 * Loads ../.env if DATABASE_URL is unset. Without a DATABASE_URL it works on
 * data/spoop-state.json instead.
 */
const fs = require('fs');
const path = require('path');

function loadEnvFile() {
  const p = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(p)) return;
  fs.readFileSync(p, 'utf8').split('\n').forEach((line) => {
    const t = line.trim();
    if (!t || t.startsWith('#')) return;
    const eq = t.indexOf('=');
    if (eq === -1) return;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (process.env[k] === undefined) process.env[k] = v;
  });
}

function report(filled) {
  if (!filled.length) {
    console.log('Every spoop has already spent all of its points.');
    return;
  }
  for (const row of filled) console.log(`${row.name}: ${row.spent} point${row.spent === 1 ? '' : 's'} -> ${row.nodes.join(', ')}`);
}

async function main() {
  loadEnvFile();
  const apply = process.argv.includes('--apply');
  const { load, save } = require('../lib/spoop/store');
  const { autoFillSkillTrees } = require('../lib/spoop/engine');
  console.log(process.env.DATABASE_URL ? 'World: Neon database' : 'World: data/spoop-state.json (no DATABASE_URL)');

  // Load, fill, and save back to back, and start over if the world ticked in between.
  for (let attempt = 1; attempt <= 5; attempt++) {
    const state = await load();
    const expected = state.clock;
    const filled = autoFillSkillTrees(state, new Date(state.clock));
    report(filled);
    if (!apply) {
      console.log('\nPreview only. Run again with --apply to save.');
      return;
    }
    if (!filled.length) return;
    if (await save(state, expected)) {
      console.log(`\nSaved. ${filled.length} spoop${filled.length === 1 ? '' : 's'} filled.`);
      return;
    }
    console.log(`\nThe world moved while filling (try ${attempt}). Trying again.\n`);
  }
  console.error('Could not save after 5 tries.');
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
