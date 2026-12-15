// The spoop skill tree. One point per POINT_EVERY combat levels, spent on six
// branches that grow out of a shared core: four for combat, one for XP, one for
// gold. Ranks stack their effects; a node opens once any one of its parents has
// a rank. Capstones and keystones also need points already spent in their
// branch. Rare nodes sit on the border between two branches, open from either
// side, and count toward neither.

const POINT_EVERY = 4;
// Resets each spoop gets once the tree is live. Localhost stays unlimited.
const RESET_LIMIT = 3;

// Points can be spent before launch; they only change the game once SPOOP_TREE_LIVE=1.
// previewLive flips that for a local preview only and is never saved.
let previewLive = false;
let forcedLive = 0;

function isLive() {
  return forcedLive > 0 || previewLive || process.env.SPOOP_TREE_LIVE === '1';
}

function setPreviewLive(on) {
  previewLive = !!on;
}

function withTreeLive(fn) {
  forcedLive += 1;
  try {
    return fn();
  } finally {
    forcedLive -= 1;
  }
}

const RING = 118;
const LANE = 84;

const BRANCHES = [
  { id: 'melee', name: 'Melee', blurb: 'Accuracy, max hit, and weapon mastery for close combat.', angle: 300, color: '#ef4444', icon: 1215 },
  { id: 'ranged', name: 'Ranged', blurb: 'Bows, crossbows, ammo, and hides.', angle: 0, color: '#22c55e', icon: 861 },
  { id: 'magic', name: 'Magic', blurb: 'Staves, robes, and spell power.', angle: 60, color: '#3b82f6', icon: 1387 },
  { id: 'fortune', name: 'Fortune', blurb: 'More gold from training, bosses, quests, clues, and sales.', angle: 120, color: '#eab308', icon: 995 },
  { id: 'wisdom', name: 'Wisdom', blurb: 'More XP, overall and skill by skill.', angle: 180, color: '#a855f7', icon: 4447 },
  { id: 'guardian', name: 'Guardian', blurb: 'Defence, hitpoints, prayer, and matched armour.', angle: 240, color: '#94a3b8', icon: 1201 },
];

const RARE = { id: 'rare', name: 'Rare finds', color: '#fde047' };

// fx are per rank. kind: 'capstone' needs 8 points in the branch, 'keystone' needs 14.
const NODES = [
  { id: 'core', branch: null, depth: 0, lane: 0, name: 'Spoop Spirit', max: 0, fx: {}, req: [], icon: null, text: 'Every spoop starts here. A point comes every few combat levels.' },

  { id: 'm-edge', branch: 'melee', depth: 1, lane: 0, name: 'Sharpened Edge', max: 3, fx: { 'acc.melee': 1 }, req: ['core'], icon: 2436 },
  { id: 'm-brute', branch: 'melee', depth: 2, lane: -1, name: 'Brute Force', max: 3, fx: { 'dmg.melee': 3 }, req: ['m-edge'], icon: 2440 },
  { id: 'm-quick', branch: 'melee', depth: 2, lane: 1, name: 'Quick Strikes', max: 2, fx: { 'speed.melee': 2 }, req: ['m-edge'], icon: 13652 },
  { id: 'm-long', branch: 'melee', depth: 3, lane: -2, name: 'Two-Hander', max: 3, fx: { 'weapon.longsword': 3 }, req: ['m-brute'], icon: 4718 },
  { id: 'm-mace', branch: 'melee', depth: 3, lane: -1, name: 'Crusher', max: 3, fx: { 'weapon.mace': 3 }, req: ['m-brute'], icon: 1434 },
  { id: 'm-sword', branch: 'melee', depth: 3, lane: 0, name: 'Duelist', max: 3, fx: { 'weapon.sword': 3 }, req: ['m-brute', 'm-quick'], icon: 1289 },
  { id: 'm-scim', branch: 'melee', depth: 3, lane: 1, name: 'Whirlwind', max: 3, fx: { 'weapon.scimitar': 3 }, req: ['m-quick'], icon: 4151 },
  { id: 'm-dagger', branch: 'melee', depth: 3, lane: 2, name: 'Backstab', max: 3, fx: { 'weapon.dagger': 3 }, req: ['m-quick'], icon: 1215 },
  { id: 'm-heavy', branch: 'melee', depth: 4, lane: -1.3, name: 'Heavy Hands', max: 2, fx: { 'flat.melee': 1 }, req: ['m-long', 'm-mace', 'm-sword'], icon: 4153 },
  { id: 'm-plate', branch: 'melee', depth: 4, lane: 0, name: 'Plate Discipline', max: 2, fx: { 'disc.melee': 4 }, req: ['m-mace', 'm-sword', 'm-scim'], icon: 1127 },
  { id: 'm-crit', branch: 'melee', depth: 4, lane: 1.3, name: 'Killing Blow', max: 2, fx: { 'crit.melee': 3 }, req: ['m-sword', 'm-scim', 'm-dagger'], icon: 4587 },
  { id: 'm-cap', branch: 'melee', depth: 5, lane: 0, name: 'Berserker', kind: 'capstone', max: 1, fx: { 'dmg.melee': 8, 'acc.melee': 4 }, req: ['m-heavy', 'm-plate', 'm-crit'], icon: 6737 },
  { id: 'm-key', branch: 'melee', depth: 6, lane: 0, name: 'Overpower', kind: 'keystone', max: 1, fx: { 'flat.melee': 2, 'speed.melee': 5 }, req: ['m-cap'], icon: 21295 },

  { id: 'r-aim', branch: 'ranged', depth: 1, lane: 0, name: 'Steady Aim', max: 3, fx: { 'acc.ranged': 1 }, req: ['core'], icon: 2444 },
  { id: 'r-eye', branch: 'ranged', depth: 2, lane: -1, name: 'Eagle Eye', max: 3, fx: { 'dmg.ranged': 3 }, req: ['r-aim'], icon: 892 },
  { id: 'r-rapid', branch: 'ranged', depth: 2, lane: 1, name: 'Rapid Fire', max: 2, fx: { 'speed.ranged': 2 }, req: ['r-aim'], icon: 12926 },
  { id: 'r-bow', branch: 'ranged', depth: 3, lane: -1.3, name: 'Bowyer', max: 3, fx: { 'weapon.shortbow': 3 }, req: ['r-eye'], icon: 9185 },
  { id: 'r-quiver', branch: 'ranged', depth: 3, lane: 0, name: "Fletcher's Quiver", max: 2, fx: { ammo: 15 }, req: ['r-eye', 'r-rapid'], icon: 10499 },
  { id: 'r-hide', branch: 'ranged', depth: 3, lane: 1.3, name: 'Hide Discipline', max: 2, fx: { 'disc.ranged': 4 }, req: ['r-rapid'], icon: 2503 },
  { id: 'r-pin', branch: 'ranged', depth: 4, lane: -1.3, name: 'Pinpoint', max: 2, fx: { 'flat.ranged': 1 }, req: ['r-bow', 'r-quiver'], icon: 11212 },
  { id: 'r-crit', branch: 'ranged', depth: 4, lane: 0, name: 'Headshot', max: 2, fx: { 'crit.ranged': 3 }, req: ['r-bow', 'r-quiver', 'r-hide'], icon: 861 },
  { id: 'r-kite', branch: 'ranged', depth: 4, lane: 1.3, name: 'Kiting', max: 3, fx: { 'guard.ranged': 2 }, req: ['r-quiver', 'r-hide'], icon: 2577 },
  { id: 'r-cap', branch: 'ranged', depth: 5, lane: 0, name: 'Deadeye', kind: 'capstone', max: 1, fx: { 'dmg.ranged': 8, 'acc.ranged': 4 }, req: ['r-pin', 'r-crit', 'r-kite'], icon: 11785 },
  { id: 'r-key', branch: 'ranged', depth: 6, lane: 0, name: 'Twisted Fate', kind: 'keystone', max: 1, fx: { 'flat.ranged': 2, 'speed.ranged': 5 }, req: ['r-cap'], icon: 20997 },

  { id: 'a-focus', branch: 'magic', depth: 1, lane: 0, name: 'Focus', max: 3, fx: { 'acc.magic': 1 }, req: ['core'], icon: 3040 },
  { id: 'a-power', branch: 'magic', depth: 2, lane: -1, name: 'Empowered Spells', max: 3, fx: { 'dmg.magic': 3 }, req: ['a-focus'], icon: 565 },
  { id: 'a-quick', branch: 'magic', depth: 2, lane: 1, name: 'Quick Casting', max: 2, fx: { 'speed.magic': 2 }, req: ['a-focus'], icon: 560 },
  { id: 'a-staff', branch: 'magic', depth: 3, lane: -1.3, name: 'Staff Mastery', max: 3, fx: { 'weapon.staff': 3 }, req: ['a-power'], icon: 1387 },
  { id: 'a-ward', branch: 'magic', depth: 3, lane: 0, name: 'Arcane Ward', max: 3, fx: { 'guard.magic': 2 }, req: ['a-power', 'a-quick'], icon: 6889 },
  { id: 'a-robe', branch: 'magic', depth: 3, lane: 1.3, name: 'Robe Discipline', max: 2, fx: { 'disc.magic': 4 }, req: ['a-quick'], icon: 4091 },
  { id: 'a-fire', branch: 'magic', depth: 4, lane: -1.3, name: 'Wildfire', max: 2, fx: { 'flat.magic': 1 }, req: ['a-staff', 'a-ward'], icon: 554 },
  { id: 'a-crit', branch: 'magic', depth: 4, lane: 0, name: 'Overload', max: 2, fx: { 'crit.magic': 3 }, req: ['a-staff', 'a-ward', 'a-robe'], icon: 21880 },
  { id: 'a-lore', branch: 'magic', depth: 4, lane: 1.3, name: 'Ancient Lore', max: 2, fx: { 'acc.magic': 3, 'guard.magic': 1 }, req: ['a-ward', 'a-robe'], icon: 4675 },
  { id: 'a-cap', branch: 'magic', depth: 5, lane: 0, name: 'Archmage', kind: 'capstone', max: 1, fx: { 'dmg.magic': 8, 'acc.magic': 4 }, req: ['a-fire', 'a-crit', 'a-lore'], icon: 21006 },
  { id: 'a-key', branch: 'magic', depth: 6, lane: 0, name: 'Ancient Power', kind: 'keystone', max: 1, fx: { 'flat.magic': 2, 'acc.magic': 10 }, req: ['a-cap'], icon: 22323 },

  { id: 'f-purse', branch: 'fortune', depth: 1, lane: 0, name: 'Coin Purse', max: 3, fx: { 'gold.train': 2 }, req: ['core'], icon: 22521 },
  { id: 'f-bounty', branch: 'fortune', depth: 2, lane: -1, name: 'Bounty Hunter', max: 3, fx: { 'gold.quest': 8 }, req: ['f-purse'], icon: 1004 },
  { id: 'f-blood', branch: 'fortune', depth: 2, lane: 1, name: 'Blood Money', max: 3, fx: { 'gold.boss': 6 }, req: ['f-purse'], icon: 13576 },
  { id: 'f-haggle', branch: 'fortune', depth: 3, lane: -1.4, name: 'Haggler', max: 3, fx: { crate: 2 }, req: ['f-bounty'], icon: 2347 },
  { id: 'f-merchant', branch: 'fortune', depth: 3, lane: 0, name: 'Merchant', max: 2, fx: { ge: 6 }, req: ['f-bounty', 'f-blood'], icon: 995 },
  { id: 'f-clue', branch: 'fortune', depth: 3, lane: 1.4, name: 'Treasure Hunter', max: 2, fx: { 'gold.clue': 10 }, req: ['f-blood'], icon: 405 },
  { id: 'f-prize', branch: 'fortune', depth: 4, lane: -1, name: 'Prize Fighter', max: 2, fx: { arena: 5 }, req: ['f-haggle', 'f-merchant'], icon: 10551 },
  { id: 'f-goblin', branch: 'fortune', depth: 4, lane: 1, name: 'Loot Goblin', max: 2, fx: { 'gold.event': 15 }, req: ['f-merchant', 'f-clue'], icon: 3062 },
  { id: 'f-cap', branch: 'fortune', depth: 5, lane: 0, name: 'Tycoon', kind: 'capstone', max: 1, fx: { 'gold.all': 8 }, req: ['f-prize', 'f-goblin'], icon: 3481 },
  { id: 'f-key', branch: 'fortune', depth: 6, lane: 0, name: 'Midas Touch', kind: 'keystone', max: 1, fx: { 'gold.all': 15 }, req: ['f-cap'], icon: 2572 },

  { id: 'w-study', branch: 'wisdom', depth: 1, lane: 0, name: 'Studious', max: 3, fx: { 'xp.all': 1 }, req: ['core'], icon: 11640 },
  { id: 'w-quest', branch: 'wisdom', depth: 2, lane: -1, name: 'Adventurer', max: 3, fx: { 'xp.quest': 6 }, req: ['w-study'], icon: 13125 },
  { id: 'w-boss', branch: 'wisdom', depth: 2, lane: 1, name: 'Battle Hardened', max: 3, fx: { 'xp.boss': 5 }, req: ['w-study'], icon: 11864 },
  { id: 'w-attack', branch: 'wisdom', depth: 3, lane: -2, name: 'Sword Drills', max: 2, fx: { 'xp.attack': 5 }, req: ['w-quest'], icon: '/assets/Attack_icon.png' },
  { id: 'w-strength', branch: 'wisdom', depth: 3, lane: -1, name: 'Heavy Lifting', max: 2, fx: { 'xp.strength': 5 }, req: ['w-quest'], icon: '/assets/Strength_icon.png' },
  { id: 'w-defence', branch: 'wisdom', depth: 3, lane: 0, name: 'Sparring Partner', max: 2, fx: { 'xp.defence': 5 }, req: ['w-quest', 'w-boss'], icon: '/assets/Defence_icon.png' },
  { id: 'w-ranged', branch: 'wisdom', depth: 3, lane: 1, name: 'Target Practice', max: 2, fx: { 'xp.ranged': 5 }, req: ['w-boss'], icon: '/assets/Ranged_icon.png' },
  { id: 'w-magic', branch: 'wisdom', depth: 3, lane: 2, name: 'Rune Study', max: 2, fx: { 'xp.magic': 5 }, req: ['w-boss'], icon: '/assets/Magic_icon.png' },
  { id: 'w-clue', branch: 'wisdom', depth: 4, lane: -1.3, name: 'Puzzle Solver', max: 2, fx: { 'xp.clue': 10 }, req: ['w-attack', 'w-strength', 'w-defence'], icon: 2677 },
  { id: 'w-prayer', branch: 'wisdom', depth: 4, lane: 0, name: 'Bone Grinder', max: 2, fx: { 'xp.prayer': 8 }, req: ['w-strength', 'w-defence', 'w-ranged'], icon: '/assets/Prayer_icon.png' },
  { id: 'w-hp', branch: 'wisdom', depth: 4, lane: 1.3, name: 'Constitution', max: 2, fx: { 'xp.hitpoints': 8 }, req: ['w-defence', 'w-ranged', 'w-magic'], icon: '/assets/Hitpoints_icon.png' },
  { id: 'w-cap', branch: 'wisdom', depth: 5, lane: 0, name: 'Sage', kind: 'capstone', max: 1, fx: { 'xp.all': 6, 'xp.quest': 10 }, req: ['w-clue', 'w-prayer', 'w-hp'], icon: 9813 },
  { id: 'w-key', branch: 'wisdom', depth: 6, lane: 0, name: 'Enlightened', kind: 'keystone', max: 1, fx: { 'xp.all': 12 }, req: ['w-cap'], icon: 13280 },

  { id: 'x-slayer', branch: 'rare', kind: 'rare', angle: 330, depth: 2.5, lane: 0, name: "Slayer's Eye", max: 1, fx: { bossRare: 3 }, req: ['m-quick', 'r-eye'], icon: 6570 },
  { id: 'x-deathless', branch: 'rare', kind: 'rare', angle: 330, depth: 4.5, lane: 0, name: 'Deathless', max: 1, fx: { bossSafety: 5 }, req: ['m-crit', 'r-pin'], icon: 11090 },
  { id: 'x-prospector', branch: 'rare', kind: 'rare', angle: 30, depth: 2.5, lane: 0, name: 'Lucky Prospector', max: 1, fx: { crateLuck: 2 }, req: ['r-rapid', 'a-power'], icon: 6199 },
  { id: 'x-mega', branch: 'rare', kind: 'rare', angle: 30, depth: 4.5, lane: 0, name: 'Megarare Whisper', max: 1, fx: { megaLuck: 3 }, req: ['r-kite', 'a-fire'], icon: 20724 },
  { id: 'x-genie', branch: 'rare', kind: 'rare', angle: 90, depth: 2.5, lane: 0, name: "Genie's Favour", max: 1, fx: { 'xp.lamp': 5 }, req: ['a-quick', 'f-bounty'], icon: 2528 },
  { id: 'x-lamplighter', branch: 'rare', kind: 'rare', angle: 90, depth: 4.5, lane: 0, name: 'Lamplighter', max: 1, fx: { lamp: 10 }, req: ['a-lore', 'f-prize'], icon: 4447 },
  { id: 'x-clue', branch: 'rare', kind: 'rare', angle: 150, depth: 2.5, lane: 0, name: 'Clue Sense', max: 1, fx: { clueRare: 10 }, req: ['f-blood', 'w-quest'], icon: 19835 },
  { id: 'x-pet', branch: 'rare', kind: 'rare', angle: 150, depth: 4.5, lane: 0, name: 'Pet Whisperer', max: 1, fx: { pet: 25 }, req: ['f-goblin', 'w-clue'], icon: 12646 },
  { id: 'x-wander', branch: 'rare', kind: 'rare', angle: 210, depth: 2.5, lane: 0, name: 'Wanderer', max: 1, fx: { questChance: 10 }, req: ['w-boss', 'd-vital'], icon: 88 },
  { id: 'x-strange', branch: 'rare', kind: 'rare', angle: 210, depth: 4.5, lane: 0, name: 'Strange Happenings', max: 1, fx: { event: 10 }, req: ['w-hp', 'd-wind'], icon: 3695 },
  { id: 'x-scavenger', branch: 'rare', kind: 'rare', angle: 270, depth: 2.5, lane: 0, name: 'Scavenger', max: 1, fx: { tickLoot: 5 }, req: ['d-devote', 'm-brute'], icon: 11941 },
  { id: 'x-pockets', branch: 'rare', kind: 'rare', angle: 270, depth: 4.5, lane: 0, name: 'Deep Pockets', max: 1, fx: { bank: 6 }, req: ['d-sets', 'm-heavy'], icon: 12791 },

  { id: 'd-skin', branch: 'guardian', depth: 1, lane: 0, name: 'Thick Skin', max: 3, fx: { def: 1 }, req: ['core'], icon: 2442 },
  { id: 'd-vital', branch: 'guardian', depth: 2, lane: -1, name: 'Vitality', max: 3, fx: { hp: 2 }, req: ['d-skin'], icon: 385 },
  { id: 'd-devote', branch: 'guardian', depth: 2, lane: 1, name: 'Devotion', max: 2, fx: { prayer: 10 }, req: ['d-skin'], icon: 1718 },
  { id: 'd-matched', branch: 'guardian', depth: 3, lane: -1.4, name: 'Matched Set', max: 2, fx: { matched: 3 }, req: ['d-vital'], icon: 1163 },
  { id: 'd-shield', branch: 'guardian', depth: 3, lane: 0, name: 'Shield Wall', max: 2, fx: { shield: 3 }, req: ['d-vital', 'd-devote'], icon: 1201 },
  { id: 'd-will', branch: 'guardian', depth: 3, lane: 1.4, name: 'Iron Will', max: 2, fx: { prayerTime: 15 }, req: ['d-devote'], icon: 2434 },
  { id: 'd-wind', branch: 'guardian', depth: 4, lane: -1, name: 'Second Wind', max: 2, fx: { hpPct: 4 }, req: ['d-matched', 'd-shield'], icon: 6685 },
  { id: 'd-sets', branch: 'guardian', depth: 4, lane: 1, name: 'Set Collector', max: 2, fx: { sets: 25 }, req: ['d-shield', 'd-will'], icon: 11832 },
  { id: 'd-cap', branch: 'guardian', depth: 5, lane: 0, name: 'Juggernaut', kind: 'capstone', max: 1, fx: { def: 6, hp: 6 }, req: ['d-wind', 'd-sets'], icon: 12954 },
  { id: 'd-key', branch: 'guardian', depth: 6, lane: 0, name: 'Immortal', kind: 'keystone', max: 1, fx: { hpPct: 10, def: 10 }, req: ['d-cap'], icon: 12817 },
];

const GATE = { capstone: 8, keystone: 14 };

const WEAPON_WORDS = {
  dagger: 'daggers',
  sword: 'swords and spears',
  scimitar: 'scimitars and whips',
  longsword: 'two-handers and axes',
  mace: 'maces and hammers',
  shortbow: 'bows and crossbows',
  staff: 'staves and wands',
};

// group decides which heading a bonus lands under in the summary.
const FX = {
  'acc.melee': { group: 'melee', line: (v) => `+${v}% melee accuracy` },
  'dmg.melee': { group: 'melee', line: (v) => `+${v}% melee max hit` },
  'flat.melee': { group: 'melee', line: (v) => `+${v} damage on every melee hit` },
  'speed.melee': { group: 'melee', line: (v) => `${v}% faster melee attacks` },
  'crit.melee': { group: 'melee', line: (v) => `${v}% of melee hits land at max` },
  'disc.melee': { group: 'melee', line: (v) => `+${v}% melee max hit in 3+ plate pieces` },
  'acc.ranged': { group: 'ranged', line: (v) => `+${v}% ranged accuracy` },
  'dmg.ranged': { group: 'ranged', line: (v) => `+${v}% ranged max hit` },
  'flat.ranged': { group: 'ranged', line: (v) => `+${v} damage on every ranged hit` },
  'speed.ranged': { group: 'ranged', line: (v) => `${v}% faster ranged attacks` },
  'crit.ranged': { group: 'ranged', line: (v) => `${v}% of ranged hits land at max` },
  'disc.ranged': { group: 'ranged', line: (v) => `+${v}% ranged max hit in 3+ hide pieces` },
  'guard.ranged': { group: 'ranged', line: (v) => `+${v}% defence while using ranged` },
  ammo: { group: 'ranged', line: (v) => `+${v}% ammo strength` },
  'acc.magic': { group: 'magic', line: (v) => `+${v}% magic accuracy` },
  'dmg.magic': { group: 'magic', line: (v) => `+${v}% magic max hit` },
  'flat.magic': { group: 'magic', line: (v) => `+${v} damage on every magic hit` },
  'speed.magic': { group: 'magic', line: (v) => `${v}% faster casts` },
  'crit.magic': { group: 'magic', line: (v) => `${v}% of magic hits land at max` },
  'disc.magic': { group: 'magic', line: (v) => `+${v}% magic max hit in 3+ robe pieces` },
  'guard.magic': { group: 'magic', line: (v) => `+${v}% defence while casting` },
  def: { group: 'guardian', line: (v) => `+${v}% defence` },
  hp: { group: 'guardian', line: (v) => `+${v} max hitpoints` },
  hpPct: { group: 'guardian', line: (v) => `+${v}% max hitpoints` },
  prayer: { group: 'guardian', line: (v) => `+${v}% prayer boost strength` },
  prayerTime: { group: 'guardian', line: (v) => `+${v}% prayer duration` },
  matched: { group: 'guardian', line: (v) => `+${v}% defence and accuracy in a matched metal set` },
  shield: { group: 'guardian', line: (v) => `+${v}% defence while holding a shield` },
  sets: { group: 'guardian', line: (v) => `+${v}% from gear set bonuses` },
  'gold.train': { group: 'fortune', line: (v) => `+${v}% gold from training and bosses` },
  'gold.boss': { group: 'fortune', line: (v) => `+${v}% gold from bosses` },
  'gold.quest': { group: 'fortune', line: (v) => `+${v}% quest gold` },
  'gold.clue': { group: 'fortune', line: (v) => `+${v}% clue gold` },
  'gold.event': { group: 'fortune', line: (v) => `+${v}% random event gold` },
  'gold.all': { group: 'fortune', line: (v) => `+${v}% all gold income` },
  crate: { group: 'fortune', line: (v) => `${v}% cheaper crates` },
  ge: { group: 'fortune', line: (v) => `+${v}% gold from Grand Exchange sales` },
  arena: { group: 'fortune', line: (v) => `+${v}% arena winnings` },
  'xp.all': { group: 'wisdom', line: (v) => `+${v}% XP in every skill` },
  'xp.quest': { group: 'wisdom', line: (v) => `+${v}% quest XP` },
  'xp.boss': { group: 'wisdom', line: (v) => `+${v}% boss XP` },
  'xp.clue': { group: 'wisdom', line: (v) => `+${v}% clue XP` },
  'xp.attack': { group: 'wisdom', line: (v) => `+${v}% Attack XP` },
  'xp.strength': { group: 'wisdom', line: (v) => `+${v}% Strength XP` },
  'xp.defence': { group: 'wisdom', line: (v) => `+${v}% Defence XP` },
  'xp.ranged': { group: 'wisdom', line: (v) => `+${v}% Ranged XP` },
  'xp.magic': { group: 'wisdom', line: (v) => `+${v}% Magic XP` },
  'xp.prayer': { group: 'wisdom', line: (v) => `+${v}% Prayer XP` },
  'xp.hitpoints': { group: 'wisdom', line: (v) => `+${v}% Hitpoints XP` },
  bossRare: { group: 'rare', line: (v) => `+${v}% boss unique drop chance` },
  bossSafety: { group: 'rare', line: (v) => `${v}% less likely to die to a boss` },
  crateLuck: { group: 'rare', line: (v) => `${v}% chance a crate item gets a lucky roll toward rarer quality` },
  megaLuck: { group: 'rare', line: (v) => `+${v}% megarare chance from crates and raid bosses` },
  'xp.lamp': { group: 'rare', line: (v) => `+${v}% XP from lamps` },
  lamp: { group: 'rare', line: (v) => `+${v}% XP lamp find chance` },
  clueRare: { group: 'rare', line: (v) => `+${v}% chance of a rare clue reward` },
  pet: { group: 'rare', line: (v) => `+${v}% pet chance` },
  questChance: { group: 'rare', line: (v) => `+${v}% chance to pick up a quest` },
  event: { group: 'rare', line: (v) => `+${v}% random event chance` },
  tickLoot: { group: 'rare', line: (v) => `+${v}% chance to find gear while training` },
  bank: { group: 'rare', line: (v) => `+${v} bank slots` },
};
for (const [base, words] of Object.entries(WEAPON_WORDS)) {
  const group = base === 'shortbow' ? 'ranged' : base === 'staff' ? 'magic' : 'melee';
  FX['weapon.' + base] = { group, line: (v) => `+${v}% max hit with ${words}` };
}

const NODE_BY_ID = new Map(NODES.map((node) => [node.id, node]));
const BRANCH_BY_ID = new Map(BRANCHES.map((branch) => [branch.id, branch]));

function round1(n) {
  return Math.round(n * 10) / 10;
}

function nodePosition(node) {
  if (!node.branch) return { x: 0, y: 0 };
  const angle = node.angle != null ? node.angle : BRANCH_BY_ID.get(node.branch).angle;
  const r = node.depth * RING;
  const theta = (angle * Math.PI) / 180 + (node.lane * LANE) / r;
  return { x: round1(Math.sin(theta) * r), y: round1(-Math.cos(theta) * r) };
}

for (const node of NODES) {
  for (const id of node.req) {
    if (!NODE_BY_ID.has(id)) throw new Error('Skill tree node ' + node.id + ' needs missing ' + id);
  }
  for (const key of Object.keys(node.fx)) {
    if (!FX[key]) throw new Error('Skill tree node ' + node.id + ' has unknown effect ' + key);
  }
  Object.assign(node, nodePosition(node));
}

function treeOf(spoop) {
  if (!spoop.tree || typeof spoop.tree !== 'object') spoop.tree = { ranks: {}, resets: 0 };
  if (!spoop.tree.ranks || typeof spoop.tree.ranks !== 'object') spoop.tree.ranks = {};
  return spoop.tree;
}

function rankOf(ranks, id) {
  const node = NODE_BY_ID.get(id);
  if (!node) return 0;
  if (!node.branch) return 1;
  return Math.max(0, Math.min(node.max, Math.floor(Number(ranks && ranks[id]) || 0)));
}

function pointsEarned(combat, every) {
  const step = every > 0 ? every : POINT_EVERY;
  return Math.max(0, Math.floor((Number(combat) || 0) / step));
}

function pointsSpent(ranks) {
  let total = 0;
  for (const node of NODES) if (node.branch) total += rankOf(ranks, node.id);
  return total;
}

function branchSpent(ranks, branchId) {
  let total = 0;
  for (const node of NODES) if (node.branch === branchId) total += rankOf(ranks, node.id);
  return total;
}

function nodeOpen(ranks, node) {
  if (!node.branch) return true;
  if (!node.req.some((id) => rankOf(ranks, id) > 0)) return false;
  const gate = GATE[node.kind];
  return !gate || branchSpent(ranks, node.branch) >= gate;
}

function effectsFromRanks(ranks) {
  const fx = {};
  for (const node of NODES) {
    const rank = rankOf(ranks, node.id);
    if (!rank) continue;
    for (const [key, per] of Object.entries(node.fx)) fx[key] = (fx[key] || 0) + per * rank;
  }
  return fx;
}

const EMPTY = Object.freeze({});

function treeEffects(spoop) {
  if (!isLive() || !spoop || !spoop.tree || !spoop.tree.ranks) return EMPTY;
  return effectsFromRanks(spoop.tree.ranks);
}

function learnNode(spoop, nodeId, combat, every) {
  const node = NODE_BY_ID.get(String(nodeId || ''));
  if (!node || !node.branch) return { ok: false, error: 'No skill by that name.' };
  const tree = treeOf(spoop);
  const rank = rankOf(tree.ranks, node.id);
  if (rank >= node.max) return { ok: false, error: node.name + ' is already maxed.' };
  if (pointsSpent(tree.ranks) >= pointsEarned(combat, every)) return { ok: false, error: 'No skill points left.' };
  if (!node.req.some((id) => rankOf(tree.ranks, id) > 0)) return { ok: false, error: 'Learn a skill next to ' + node.name + ' first.' };
  const gate = GATE[node.kind];
  if (gate && branchSpent(tree.ranks, node.branch) < gate) {
    return { ok: false, error: node.name + ' needs ' + gate + ' points in ' + BRANCH_BY_ID.get(node.branch).name + '.' };
  }
  tree.ranks[node.id] = rank + 1;
  return { ok: true, text: `${spoop.name} learned ${node.name} (rank ${rank + 1}/${node.max}).` };
}

// A whole build in one go, for the save button. Ranks can only go up from what
// is saved, and every learned node needs a learned parent; parents always sit
// nearer the core, so that is enough to keep the build joined to it.
function saveRanks(spoop, wanted, combat, every) {
  if (!wanted || typeof wanted !== 'object' || Array.isArray(wanted)) return { ok: false, error: 'Nothing to save.' };
  const tree = treeOf(spoop);
  const next = {};
  for (const [id, raw] of Object.entries(wanted)) {
    const node = NODE_BY_ID.get(id);
    if (!node || !node.branch) return { ok: false, error: 'No skill by that name.' };
    const rank = Math.floor(Number(raw) || 0);
    if (rank < 0 || rank > node.max) return { ok: false, error: node.name + ' only goes to rank ' + node.max + '.' };
    if (rank) next[id] = rank;
  }
  const added = [];
  for (const node of NODES) {
    if (!node.branch) continue;
    const had = rankOf(tree.ranks, node.id);
    const want = next[node.id] || 0;
    if (want < had) return { ok: false, error: 'Saved points can only be cleared with a reset.' };
    if (want > had) added.push(node);
  }
  if (!added.length) return { ok: false, error: 'No new points to save.' };
  if (pointsSpent(next) > pointsEarned(combat, every)) return { ok: false, error: 'That build needs more skill points than you have.' };
  for (const node of NODES) {
    if (!node.branch || !next[node.id]) continue;
    if (!node.req.some((id) => rankOf(next, id) > 0)) return { ok: false, error: node.name + ' needs a learned skill next to it.' };
    const gate = GATE[node.kind];
    if (gate && branchSpent(next, node.branch) < gate) {
      return { ok: false, error: node.name + ' needs ' + gate + ' points in ' + BRANCH_BY_ID.get(node.branch).name + '.' };
    }
  }
  const spent = pointsSpent(next) - pointsSpent(tree.ranks);
  tree.ranks = next;
  const names = added.map((node) => node.name);
  const list = names.length > 3 ? names.slice(0, 3).join(', ') + ' and ' + (names.length - 3) + ' more' : names.join(', ');
  return { ok: true, spent, text: `${spoop.name} spent ${spent} skill point${spent === 1 ? '' : 's'}: ${list}.` };
}

function resetsUsed(spoop) {
  return Math.max(0, Math.floor(Number(spoop && spoop.tree && spoop.tree.resets) || 0));
}

function purchasedResets(spoop) {
  return Math.max(0, Math.floor(Number(spoop && spoop.tree && spoop.tree.purchasedResets) || 0));
}

function resetLimit(spoop) {
  return RESET_LIMIT + purchasedResets(spoop);
}

function resetsLeft(spoop) {
  return Math.max(0, resetLimit(spoop) - resetsUsed(spoop));
}

function buyResetCredit(spoop) {
  if (!isLive()) return { ok: false, error: 'Skill tree resets open when the tree goes live.' };
  const tree = treeOf(spoop);
  tree.purchasedResets = purchasedResets(spoop) + 1;
  const left = resetsLeft(spoop);
  return {
    ok: true,
    left,
    text: `${spoop.name} bought another skill tree reset (${left} of ${resetLimit(spoop)} left).`,
  };
}

// Spends whatever is left on random open nodes, one rank at a time, for launch day.
function autoFill(spoop, combat, every, rng) {
  const tree = treeOf(spoop);
  const added = {};
  let left = pointsEarned(combat, every) - pointsSpent(tree.ranks);
  while (left > 0) {
    const open = NODES.filter((node) => node.branch && rankOf(tree.ranks, node.id) < node.max && nodeOpen(tree.ranks, node));
    if (!open.length) break;
    const node = open[Math.floor(rng() * open.length)];
    tree.ranks[node.id] = rankOf(tree.ranks, node.id) + 1;
    added[node.id] = (added[node.id] || 0) + 1;
    left -= 1;
  }
  const spent = Object.values(added).reduce((sum, n) => sum + n, 0);
  const names = Object.keys(added).map((id) => NODE_BY_ID.get(id).name + (added[id] > 1 ? ' x' + added[id] : ''));
  return { spent, names };
}

function resetTree(spoop) {
  const tree = treeOf(spoop);
  const refunded = pointsSpent(tree.ranks);
  tree.ranks = {};
  tree.resets = (Number(tree.resets) || 0) + 1;
  return { ok: true, refunded, text: `${spoop.name} reset the skill tree and got ${refunded} point${refunded === 1 ? '' : 's'} back.` };
}

function bonusSummary(fx) {
  const groups = BRANCHES.concat(RARE).map((branch) => ({ id: branch.id, name: branch.name, color: branch.color, lines: [] }));
  const byId = new Map(groups.map((group) => [group.id, group]));
  for (const [key, value] of Object.entries(fx)) {
    if (!value) continue;
    const meta = FX[key];
    byId.get(meta.group).lines.push(meta.line(round1(value)));
  }
  return groups.filter((group) => group.lines.length);
}

function nodeEffectText(node) {
  return Object.entries(node.fx).map(([key, per]) => FX[key].line(per));
}

const EFFECT_TEXT = {};
for (const [key, meta] of Object.entries(FX)) EFFECT_TEXT[key] = { group: meta.group, text: meta.line('{v}') };

const TREE_VIEW = {
  ring: RING,
  gates: GATE,
  branches: BRANCHES,
  rare: RARE,
  effects: EFFECT_TEXT,
  nodes: NODES.map((node) => ({
    id: node.id,
    branch: node.branch,
    depth: node.depth,
    name: node.name,
    kind: node.kind || (node.branch ? 'skill' : 'core'),
    max: node.max,
    req: node.req,
    fx: node.fx,
    icon: node.icon,
    x: node.x,
    y: node.y,
    text: node.text || null,
    perRank: nodeEffectText(node),
  })),
};

function presentTree(spoop, combat, every, opts) {
  const ranks = (spoop.tree && spoop.tree.ranks) || {};
  const step = every > 0 ? every : POINT_EVERY;
  const earned = pointsEarned(combat, step);
  const spent = pointsSpent(ranks);
  const clean = {};
  const open = [];
  for (const node of NODES) {
    if (!node.branch) continue;
    const rank = rankOf(ranks, node.id);
    if (rank) clean[node.id] = rank;
    if (rank < node.max && nodeOpen(ranks, node)) open.push(node.id);
  }
  const spentBy = {};
  for (const branch of BRANCHES) spentBy[branch.id] = branchSpent(ranks, branch.id);
  return {
    every: step,
    earned,
    spent,
    available: Math.max(0, earned - spent),
    nextPointAt: (earned + 1) * step,
    ranks: clean,
    open,
    branchSpent: spentBy,
    resets: Number(spoop.tree && spoop.tree.resets) || 0,
    canReset: !!(opts && opts.debug) || (isLive() && resetsLeft(spoop) > 0),
    unlimitedResets: !!(opts && opts.debug),
    resetLimit: resetLimit(spoop),
    purchasedResets: purchasedResets(spoop),
    resetsLeft: resetsLeft(spoop),
    live: isLive(),
    bonuses: bonusSummary(effectsFromRanks(ranks)),
  };
}

module.exports = {
  POINT_EVERY,
  TREE_VIEW,
  WEAPON_WORDS,
  treeEffects,
  learnNode,
  saveRanks,
  resetTree,
  buyResetCredit,
  autoFill,
  resetsLeft,
  resetLimit,
  RESET_LIMIT,
  isLive,
  setPreviewLive,
  withTreeLive,
  presentTree,
  pointsEarned,
};
