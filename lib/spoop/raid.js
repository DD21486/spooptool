/** Raid bosses. The party fights these one at a time.
 *  A tier is built for a combat level, plus the gear someone at that level usually wears.
 *  Hits are a share of that combat level. Health is what that kit would take the design time to burn.
 *  Higher tiers telegraph less, swing faster, and pay more. Loot is a generic armor pocket, plus a few boss extras.
 *  osrsId is the wiki sprite used when the loot reel rolls.
 */

const { ARMOR, WEAPONS, DHIDE, CLOTH, CUSTOM_HELMS, NAMED_GEAR, TIERS } = require('./data');
const { osrsIdFor } = require('./item-ids');

const ARMOR_SLOTS = new Set(['head', 'body', 'legs', 'shield', 'boots']);
const TIER_NAME = {};
TIERS.forEach((tier) => { TIER_NAME[tier.id] = tier.name; });

// level is the combat the fight is built for. God sits past 126, so the extra is gear.
// length stretches the kill. telegraph, haste, and blunder are how forgiving the dodges are.
// gold is the pile the living split. It does not grow with the party.
const RAID_TIERS = [
  { id: 'trivial', name: 'Trivial', level: 55, length: 0.9, telegraph: 1.08, haste: 0.9, blunder: 0.12, gold: 10000 },
  { id: 'easy', name: 'Easy', level: 70, length: 0.96, telegraph: 1.04, haste: 0.94, blunder: 0.14, gold: 20000 },
  { id: 'medium', name: 'Medium', level: 85, length: 1, telegraph: 1, haste: 1, blunder: 0.16, gold: 35000 },
  { id: 'tough', name: 'Tough', level: 95, length: 1.06, telegraph: 0.94, haste: 1.05, blunder: 0.2, gold: 60000 },
  { id: 'hard', name: 'Hard', level: 105, length: 1.12, telegraph: 0.88, haste: 1.1, blunder: 0.24, gold: 90000 },
  { id: 'elite', name: 'Elite', level: 115, length: 1.18, telegraph: 0.82, haste: 1.16, blunder: 0.3, gold: 120000 },
  { id: 'master', name: 'Master', level: 125, length: 1.24, telegraph: 0.76, haste: 1.22, blunder: 0.36, gold: 150000 },
  { id: 'god', name: 'God', level: 140, length: 1.32, telegraph: 0.68, haste: 1.3, blunder: 0.44, gold: 250000 },
  { id: 'domain', name: 'Domain', level: 112, length: 1.04, telegraph: 0.94, haste: 1.04, blunder: 0.2, gold: 0 },
];

const BRUTUS = {
  id: 'brutus',
  name: 'Brutus',
  monster: 'brutus',
  tiers: ['trivial', 'easy', 'medium', 'tough', 'hard'],
  adds: 'cows',
  sprite: '/assets/bosses/Brutus.png',
  face: 'left',
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 56,
  defence: 36,
  level: 286,
  levelAt: 85,
  radius: 7.2,
  speed: 3.4,
  chargeSpeed: 62,
  opener: 3.6,
  hpCut: 75,
  loot: [
    { name: 'Bones', weight: 8, osrsId: 526 },
    { name: 'Big bones', weight: 5, osrsId: 532 },
    { name: 'Raw beef', weight: 6, osrsId: 2132 },
    { name: 'Cowhide', weight: 5, osrsId: 1739 },
    { name: 'Leather', weight: 4, osrsId: 1741 },
    { name: 'Bullroarer', weight: 2, osrsId: 716 },
    { name: 'Cow mask', weight: 1, osrsId: 12956, rare: true },
  ],
  attacks: [
    { id: 'stomp', kind: 'circle', label: 'STOMP', verb: 'stomps', warn: 1.05, radius: 11.6, damage: [0.26, 0.38], cooldown: 2.5 },
    { id: 'toss', kind: 'mark', label: 'HORN', verb: 'hurls a horn at', warn: 1.28, radius: 5.2, damage: [0.18, 0.28], cooldown: 2.3, aim: 'far' },
    { id: 'charge', kind: 'lane', label: 'CHARGE', verb: 'charges', warn: 0.98, width: 11, reach: 30, damage: [0.34, 0.5], cooldown: 2.7, aim: 'any' },
  ],
};

const MOLE = {
  id: 'mole',
  name: 'Giant Mole',
  monster: 'mole',
  tiers: ['trivial', 'easy', 'medium', 'tough', 'hard'],
  sprite: '/assets/bosses/Giant_mole.png',
  face: 'left',
  hp: null,
  minHp: 64,
  maxHp: 50000,
  fightSeconds: 50,
  defence: 32,
  level: 230,
  levelAt: 85,
  radius: 5.1,
  speed: 4.8,
  chargeSpeed: 54,
  opener: 3.2,
  loot: [
    { name: 'Big bones', weight: 8, osrsId: 532 },
    { name: 'Mole skin', weight: 6, osrsId: 7418 },
    { name: 'Mole claw', weight: 4, osrsId: 7416 },
    { name: 'Baby mole', weight: 1, osrsId: 12646, rare: true },
  ],
  attacks: [
    { id: 'claw', kind: 'circle', label: 'CLAW', verb: 'claws', warn: 0.98, radius: 8.4, damage: [0.22, 0.34], cooldown: 2.2 },
    { id: 'dirt', kind: 'mark', label: 'DIRT', verb: 'flings dirt at', warn: 1.2, radius: 4.8, damage: [0.16, 0.26], cooldown: 2.15, aim: 'far' },
    { id: 'burrow', kind: 'burrow', label: 'DIG', verb: 'erupts under', warn: 1.15, radius: 9.2, damage: [0.3, 0.46], cooldown: 2.5, aim: 'any' },
  ],
};

const SCURRIUS = {
  id: 'scurrius',
  name: 'Scurrius',
  monster: 'scurrius',
  tiers: ['trivial', 'easy', 'medium', 'tough', 'hard'],
  adds: 'rats',
  sprite: '/assets/bosses/scurrius.png',
  face: 'left',
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 62,
  defence: 34,
  level: 252,
  levelAt: 105,
  radius: 6.2,
  speed: 4.2,
  chargeSpeed: 54,
  opener: 3.4,
  rats: {
    every: 9,
    first: 8,
    pack: 2,
    cap: 3,
    hp: 0.48,
    damage: [0.045, 0.07],
    speed: 5.1,
    radius: 1.6,
  },
  loot: [
    { name: 'Bones', weight: 8, osrsId: 526 },
    { name: 'Raw rat meat', weight: 6, osrsId: 2134 },
    { name: 'Bone mace', weight: 2, osrsId: 28792, rare: true },
  ],
  attacks: [
    { id: 'bite', kind: 'circle', label: 'BITE', verb: 'bites', warn: 0.95, radius: 7.6, damage: [0.2, 0.32], cooldown: 2.15 },
    { id: 'rocks', kind: 'rocks', label: 'ROCKS', verb: 'drops a rock on', warn: 1.35, radius: 3.6, count: 4, damage: [0.16, 0.26], cooldown: 2.45 },
    {
      id: 'barrage',
      kind: 'barrage',
      label: 'BARRAGE',
      verb: 'fires at',
      warn: 1.2,
      radius: 3.8,
      damage: [0.28, 0.42],
      cooldown: 2.8,
      shots: [
        { label: 'SPINE', tone: 'spine', verb: 'fires a spine at' },
        { label: 'BOLT', tone: 'bolt', verb: 'fires a bolt at' },
        { label: 'BLAST', tone: 'blast', verb: 'blasts' },
      ],
    },
  ],
};

// A random raid is a map of layers, walked left to right. One boss to start, a fork of two
// quiet rooms, a fork of three bosses, the camp, two or three wider layers, and one boss
// at the end. Every boss layer rolls its tier off these weights, and each layer's weakest
// tier is at least the last one's hardest, so whichever way the party goes, each boss is
// as tough or tougher than the one before. No boss shows up twice on a map. A boss with
// adds fights that swarm first, in the same node.
const MAP_START = { trivial: 1, easy: 4 };
const MAP_FORK = { medium: 1 };
const FORK_BOSSES = 3;
const MAP_MIDDLE = {
  1: [{ medium: 1, tough: 1, hard: 1 }],
  2: [{ medium: 1, tough: 1 }, { tough: 1, hard: 1 }],
  3: [{ medium: 1, tough: 1 }, { tough: 1 }, { tough: 1, hard: 1 }],
};
// The finale starts at the middle's top tier, so it is never easier than the boss before it.
const MAP_FINALE = { hard: 55, elite: 37, master: 8 };
const MIDDLE_KINDS = { boss: 34, swarm: 22, altar: 16, grave: 8, gear: 12, treasure: 8 };
const MAX_TREASURE = 2;
const MAX_ALTAR = 2;
const MAX_GRAVE = 2;
const MAX_GEAR = 2;
const EVENT_CAPS = { treasure: MAX_TREASURE, altar: MAX_ALTAR, grave: MAX_GRAVE, gear: MAX_GEAR };
// Depths 1 through 3 hand out rune. Deeper than that, the chest is dragon.
const RUNE_DEPTH = 3;
const TIER_ORDER = ['trivial', 'easy', 'medium', 'tough', 'hard', 'elite', 'master', 'god', 'domain'];

// The camp after the second boss tops this many hurt spoops back to full.
const CAMP_HEALS = 3;
const CAMP_ICON = 385;
const TREASURE_ICON = 20544;
const ALTAR_ICON = 1718;
const GRAVE_ICON = 526;
// The altar pays this when the party takes the gold and the curse.
const ALTAR_GOLD = 138000;
// Raising one spoop costs the living this. Leaving them and robbing the stone pays the larger pile.
const GRAVE_RAISE = 80000;
const GRAVE_LOOT = 193200;
const GRAVE_QUIET = 34500;
const GEAR_CHESTS = {
  rune: { id: 'rune', name: 'Rune chest', tier: 'rune', rolls: 3, osrsId: 20545 },
  dragon: { id: 'dragon', name: 'Dragon chest', tier: 'dragon', rolls: 2, osrsId: 19836 },
};

function gearChestForLayer(layer) {
  return (Number(layer) || 0) + 1 <= RUNE_DEPTH ? GEAR_CHESTS.rune : GEAR_CHESTS.dragon;
}
// A treasure room is a chest split by whoever walks in alive.
const RAID_CHESTS = [
  { id: 'small', name: 'Small chest', gold: 100000, weight: 60, osrsId: 20545 },
  { id: 'big', name: 'Big chest', gold: 200000, weight: 30, osrsId: 20543 },
  { id: 'huge', name: 'Huge chest', gold: 400000, weight: 10, osrsId: 19836 },
];

// Added to every pot on top of the tier or swarm gold, split by whoever is alive at the end.
const BOSS_KILL_GOLD = 40000;
const STAGE_CLEAR_GOLD = 20000;
// Room piles and treasure chests, 15% above the previous raid payout. Jackpot sales stay flat.
const RAID_GOLD = 1.656;

const SWARMS = {
  cows: {
    id: 'cows',
    name: 'Cows',
    unit: 'Cow',
    monster: 'cow',
    sprite: '/assets/bosses/Cow.png',
    face: 'left',
    scene: 'is-pasture',
    count: 11,
    every: 0,
    wave: { count: 6, at: 10 },
    level: 6,
    hp: 16,
    damage: [1, 3],
    defence: 2,
    speed: 3.2,
    radius: 1.5,
    nip: 3.1,
    gold: 4000,
    verb: 'kicks',
  },
  rats: {
    id: 'rats',
    name: 'Giant rats',
    unit: 'Giant rat',
    monster: 'rat',
    sprite: '/assets/pets/Giant_rat.png',
    face: 'left',
    scene: 'is-sewer',
    count: 12,
    every: 0,
    level: 14,
    hp: 14,
    damage: [1, 3],
    defence: 2,
    speed: 4.8,
    radius: 1.15,
    nip: 2.6,
    gold: 6000,
    verb: 'nips',
  },
  // The three below can roll as their own room anywhere in the middle of a map.
  // levelAt is the tier level their numbers are written for. Deeper layers scale hp and hits.
  spiders: {
    id: 'spiders',
    name: 'Spiderlings',
    unit: 'Spiderling',
    monster: 'spider',
    sprite: '/assets/pets/Venenatis_spiderling.png',
    face: 'left',
    scene: 'is-wild',
    count: 10,
    every: 0,
    wave: { count: 6, at: 12 },
    level: 34,
    levelAt: 95,
    hp: 20,
    damage: [2, 6],
    defence: 8,
    speed: 5.6,
    radius: 1.3,
    nip: 2.2,
    gold: 12000,
    verb: 'bites',
  },
  nibblers: {
    id: 'nibblers',
    name: 'Jal-Nib',
    unit: 'Jal-Nib',
    monster: 'nibbler',
    sprite: '/assets/pets/Jal-nib-rek.png',
    face: 'left',
    scene: 'is-kbdlair',
    count: 14,
    every: 0,
    wave: { count: 8, at: 9 },
    level: 32,
    levelAt: 95,
    hp: 14,
    damage: [1, 5],
    defence: 4,
    speed: 6.2,
    radius: 1.1,
    nip: 1.7,
    gold: 14000,
    verb: 'nibbles',
  },
  hounds: {
    id: 'hounds',
    name: 'Hellhounds',
    unit: 'Hellhound',
    monster: 'hound',
    sprite: '/assets/pets/Hellpuppy.png',
    face: 'left',
    scene: 'is-kennel',
    count: 4,
    every: 0,
    wave: { count: 3, at: 14 },
    level: 122,
    levelAt: 105,
    hp: 64,
    damage: [5, 12],
    defence: 24,
    speed: 4.4,
    radius: 2,
    nip: 2.8,
    gold: 24000,
    verb: 'mauls',
  },
};

// Easy. Slash up close, then dragonfire: a breath down a lane, and a spit at whoever is far.
// She can breathe at range, which is the part that makes her worse than a normal green dragon.
// The swipe is a cone: she spins for the first spin share of the warn, then locks a random way.
// arc is the half-angle in degrees.
const ELVARG = {
  id: 'elvarg',
  name: 'Elvarg',
  monster: 'elvarg',
  home: 'easy',
  tiers: ['easy'],
  sprite: '/assets/bosses/Elvarg.png',
  scene: 'is-crandor',
  face: 'left',
  hp: null,
  minHp: 60,
  maxHp: 50000,
  fightSeconds: 44,
  defence: 26,
  level: 168,
  levelAt: 70,
  radius: 6.2,
  speed: 2.8,
  chargeSpeed: 40,
  opener: 3.6,
  loot: [
    { name: 'Bones', weight: 8, osrsId: 526 },
    { name: 'Green d\'hide body', weight: 4, osrsId: 1135 },
    { name: 'Rune longsword', weight: 3, osrsId: 1305 },
    { name: 'Anti-dragon shield', weight: 2, osrsId: 1540, rare: true },
  ],
  attacks: [
    { id: 'slash', kind: 'circle', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 1.12, radius: 7.4, damage: [0.14, 0.22], cooldown: 2.35 },
    { id: 'fire', kind: 'lane', hold: true, tone: 'fire', label: 'FIRE', verb: 'breathes fire on', style: 'magic', warn: 1.22, width: 9, reach: 24, damage: [0.28, 0.42], cooldown: 2.55, aim: 'any' },
    { id: 'swipe', kind: 'cone', tone: 'swipe', label: 'SWIPE', verb: 'swipes', style: 'melee', warn: 1.8, spin: 0.55, radius: 17, arc: 45, damage: [0.26, 0.31], cooldown: 2.6 },
    { id: 'fire', kind: 'mark', tone: 'fire', label: 'FIRE', verb: 'breathes fire on', style: 'magic', warn: 1.16, radius: 4.6, damage: [0.2, 0.32], cooldown: 2.3, aim: 'far' },
  ],
};

// Hard is the fight she is built for. Elite is the same cloud, meaner.
// Discord is the three-colour hit. Confusion throws you west.
// Madness turns you on the party: for mad seconds you chase and hit whoever is nearest.
const CHAOS = {
  id: 'chaos',
  name: 'Chaos Elemental',
  monster: 'chaos',
  home: 'hard',
  tiers: ['hard', 'elite'],
  sprite: '/assets/bosses/ChaosElemental.png',
  scene: 'is-wild',
  face: 'left',
  hp: null,
  minHp: 80,
  maxHp: 50000,
  fightSeconds: 62,
  defence: 40,
  level: 305,
  levelAt: 105,
  radius: 6.4,
  speed: 3.6,
  chargeSpeed: 48,
  opener: 3.2,
  loot: [
    { name: 'Dragon 2h sword', weight: 3, osrsId: 7158 },
    { name: 'Dragon pickaxe', weight: 2, osrsId: 11920 },
    { name: 'Pet chaos elemental', weight: 1, osrsId: 11995, rare: true },
  ],
  attacks: [
    {
      id: 'discord',
      kind: 'barrage',
      label: 'DISCORD',
      verb: 'hurls discord at',
      warn: 1.08,
      radius: 4.2,
      damage: [0.22, 0.36],
      cooldown: 2.15,
      shots: [
        { label: 'DISCORD', tone: 'discord-magic', verb: 'hurls discord at', style: 'magic' },
        { label: 'DISCORD', tone: 'discord-magic', verb: 'hurls discord at', style: 'magic' },
        { label: 'DISCORD', tone: 'discord-range', verb: 'hurls discord at', style: 'ranged' },
        { label: 'DISCORD', tone: 'discord-melee', verb: 'hurls discord at', style: 'melee' },
      ],
    },
    { id: 'confusion', kind: 'mark', effect: 'blink', label: 'CONFUSION', verb: 'flings', style: 'magic', warn: 1.12, radius: 5.2, damage: [0.1, 0.18], cooldown: 2.4, aim: 'any' },
    { id: 'madness', kind: 'mark', effect: 'madness', mad: 5, label: 'MADNESS', verb: 'drives mad', style: 'magic', warn: 1.2, radius: 4.8, damage: [0, 0], cooldown: 2.7, aim: 'any' },
  ],
};

// The lure stays in the middle of the pool. Orbs are the real volley
// (blue magic, green ranged, orange melee), rocks stay where they land,
// the roar washes everyone to the wall for a chip of 1, and smoke only
// lands if a rock is not between you and him. The bite is the pool edge.
const LEVIATHAN = {
  id: 'leviathan',
  name: 'The Leviathan',
  monster: 'leviathan',
  home: 'master',
  tiers: ['master'],
  rooted: true,
  sprite: '/assets/bosses/Leviathan.png',
  scene: 'is-pool',
  face: 'left',
  hp: null,
  minHp: 200,
  maxHp: 50000,
  fightSeconds: 72,
  defence: 48,
  level: 798,
  levelAt: 125,
  radius: 7.4,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  loot: [
    { name: 'Chromium ingot', weight: 4, osrsId: 28276 },
    { name: "Leviathan's lure", weight: 2, osrsId: 28325, rare: true },
    { name: 'Venator vestige', weight: 2, osrsId: 28283, rare: true },
    { name: "Lil'viathan", weight: 1, osrsId: 28252, rare: true },
  ],
  attacks: [
    { id: 'orb', kind: 'barrage', label: 'ORB', verb: 'spits an orb at', warn: 1.05, radius: 4.1, damage: [0.16, 0.28], cooldown: 1.7,
      shots: [
        { label: 'MAGIC', tone: 'orb-magic', verb: 'spits an orb at', style: 'magic' },
        { label: 'RANGE', tone: 'orb-range', verb: 'spits an orb at', style: 'ranged' },
        { label: 'MELEE', tone: 'orb-melee', verb: 'spits an orb at', style: 'melee' },
        { label: 'MAGIC', tone: 'orb-magic', verb: 'spits an orb at', style: 'magic' },
      ] },
    { id: 'rocks', kind: 'rocks', effect: 'settle', label: 'ROCKS', verb: 'drops rocks on', style: 'ranged', warn: 1.15, radius: 4.4, damage: [0.14, 0.22], cooldown: 2.05 },
    { id: 'roar', kind: 'circle', effect: 'wash', flat: 1, tone: 'wave', label: 'ROAR', verb: 'roars', style: 'magic', warn: 1.35, radius: 48, damage: [1, 1], cooldown: 2.5 },
    { id: 'bite', kind: 'circle', label: 'BITE', verb: 'bites', style: 'melee', warn: 0.7, radius: 15, damage: [0.22, 0.38], cooldown: 1.9 },
    { id: 'smoke', kind: 'circle', effect: 'smoke', tone: 'smoke', label: 'SMOKE', verb: 'blasts', style: 'magic', warn: 1.28, radius: 48, damage: [0.26, 0.4], cooldown: 2.45 },
  ],
};

// Easy. The club is the heavy hit up close. The stomp shakes rocks loose over everyone.
const OBOR = {
  id: 'obor',
  name: 'Obor',
  monster: 'obor',
  home: 'easy',
  tiers: ['easy'],
  sprite: '/assets/bosses/Obor.png',
  scene: 'is-hillcave',
  face: 'left',
  hp: null,
  minHp: 62,
  maxHp: 50000,
  fightSeconds: 46,
  defence: 28,
  level: 106,
  levelAt: 70,
  radius: 6.6,
  speed: 3,
  chargeSpeed: 40,
  opener: 3.6,
  hpCut: 100,
  loot: [
    { name: 'Big bones', weight: 8, osrsId: 532 },
    { name: 'Limpwurt root', weight: 5, osrsId: 225 },
    { name: 'Giant key', weight: 2, osrsId: 20754 },
    { name: 'Hill giant club', weight: 1, osrsId: 20756, rare: true },
  ],
  attacks: [
    { id: 'club', kind: 'circle', label: 'CLUB', verb: 'clubs', style: 'melee', warn: 0.72, radius: 10.4, damage: [0.3, 0.44], cooldown: 2.4 },
    { id: 'rocks', kind: 'rocks', label: 'ROCKS', verb: 'drops a rock on', style: 'ranged', warn: 1.4, radius: 3.8, count: 7, damage: [0.14, 0.22], cooldown: 2.5 },
  ],
};

// Easy. A sword swing up close and a magic blast at whoever hangs back. Every few seconds she
// grows growthlings out of the moss. They are weak alone and a problem if nobody clears them.
const BRYOPHYTA = {
  id: 'bryophyta',
  name: 'Bryophyta',
  monster: 'bryophyta',
  home: 'easy',
  tiers: ['easy'],
  sprite: '/assets/bosses/Bryophyta.png',
  scene: 'is-mossy',
  face: 'left',
  hp: null,
  minHp: 60,
  maxHp: 50000,
  fightSeconds: 42,
  defence: 26,
  level: 128,
  levelAt: 70,
  radius: 5.6,
  speed: 3.2,
  chargeSpeed: 40,
  opener: 3.6,
  rats: {
    name: 'Growthling',
    sprite: '/assets/pets/Growthling.png',
    verb: 'lashes',
    every: 14,
    first: 8,
    pack: 2,
    cap: 3,
    hp: 0.24,
    damage: [0.02, 0.04],
    speed: 4.2,
    radius: 1.5,
  },
  loot: [
    { name: 'Big bones', weight: 8, osrsId: 532 },
    { name: 'Mossy key', weight: 3, osrsId: 22374 },
    { name: "Bryophyta's essence", weight: 1, osrsId: 22372, rare: true },
  ],
  attacks: [
    { id: 'slash', kind: 'circle', tone: 'swing', label: 'SWING', verb: 'swings at', style: 'melee', warn: 1, radius: 8.4, damage: [0.2, 0.3], cooldown: 2.3 },
    { id: 'blast', kind: 'mark', tone: 'moss', label: 'MAGIC', verb: 'casts at', style: 'magic', warn: 1.15, radius: 4.6, damage: [0.12, 0.2], cooldown: 2.3, aim: 'far' },
  ],
};

// Medium. Three heads, three breaths: ice that freezes a spoop where it stands, fire down a lane,
// poison at whoever is far, and a shock that splits across three. Slashes anyone up close.
// The freeze outlasts the next wind-up, so a frozen spoop can't step out of it.
const KBD = {
  id: 'kbd',
  name: 'King Black Dragon',
  monster: 'kbd',
  home: 'medium',
  tiers: ['medium', 'tough'],
  sprite: '/assets/bosses/KingBlackDragon.png',
  scene: 'is-kbdlair',
  face: 'left',
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 54,
  defence: 34,
  level: 276,
  levelAt: 85,
  radius: 7.4,
  speed: 3,
  chargeSpeed: 40,
  opener: 3.4,
  loot: [
    { name: 'Dragon bones', weight: 8, osrsId: 536 },
    { name: 'Black dragonhide', weight: 5, osrsId: 1747 },
    { name: 'Kbd heads', weight: 2, osrsId: 7980 },
    { name: 'Dragon pickaxe', weight: 1, osrsId: 11920, rare: true },
    { name: 'Dragon med helm', weight: 1, osrsId: 1149, rare: true },
    { name: 'Prince black dragon', weight: 1, osrsId: 12653, rare: true },
  ],
  attacks: [
    { id: 'ice', kind: 'mark', effect: 'freeze', freeze: 3.4, tone: 'ice', label: 'ICE', verb: 'freezes', style: 'magic', warn: 1.1, radius: 4.8, damage: [0.1, 0.18], cooldown: 2.2, aim: 'any' },
    { id: 'fire', kind: 'lane', hold: true, tone: 'fire', label: 'FIRE', verb: 'breathes fire on', style: 'magic', warn: 1.15, width: 9, reach: 30, damage: [0.26, 0.38], cooldown: 2.3, aim: 'any' },
    { id: 'slash', kind: 'circle', tone: 'claw', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 1, radius: 10.2, damage: [0.2, 0.3], cooldown: 2.2 },
    { id: 'shock', kind: 'barrage', label: 'SHOCK', verb: 'shocks', warn: 1.05, radius: 4, damage: [0.16, 0.26], cooldown: 2.2,
      shots: [
        { label: 'SHOCK', tone: 'shock', verb: 'shocks', style: 'magic' },
        { label: 'SHOCK', tone: 'shock', verb: 'shocks', style: 'magic' },
        { label: 'SHOCK', tone: 'shock', verb: 'shocks', style: 'magic' },
      ] },
    { id: 'poison', kind: 'mark', tone: 'poison', label: 'POISON', verb: 'breathes poison on', style: 'magic', warn: 1.15, radius: 5, damage: [0.18, 0.28], cooldown: 2.2, aim: 'far' },
  ],
};

// Hard. Two health bars. On the ground she claws up close and casts a bolt that bounces from spoop
// to spoop: it hops to the nearest spoop within hop that it hasn't hit, losing falloff each hop.
// When the first bar runs out she sheds her shell and each forms entry takes over with a fresh bar
// (hp is its share of the first). Her flying form swoops down lanes faster than she ever walked.
const KQ = {
  id: 'kq',
  name: 'Kalphite Queen',
  monster: 'kq',
  home: 'hard',
  tiers: ['hard'],
  sprite: '/assets/bosses/KalphiteQueen.png',
  scene: 'is-kqlair',
  face: 'left',
  hp: null,
  minHp: 80,
  maxHp: 50000,
  fightSeconds: 30,
  defence: 40,
  level: 333,
  levelAt: 105,
  radius: 6.8,
  speed: 3,
  chargeSpeed: 50,
  opener: 3.4,
  loot: [
    { name: 'Grimy ranarr weed', weight: 6, osrsId: 207 },
    { name: 'Battlestaff', weight: 4, osrsId: 1391 },
    { name: 'Dragon chainbody', weight: 1, osrsId: 3140, rare: true },
    { name: 'Dragon 2h sword', weight: 1, osrsId: 7158, rare: true },
    { name: 'Kalphite princess', weight: 1, osrsId: 12647, rare: true },
  ],
  attacks: [
    { id: 'claw', kind: 'circle', label: 'CLAW', verb: 'claws', style: 'melee', warn: 0.95, radius: 9.6, damage: [0.22, 0.34], cooldown: 2.2 },
    { id: 'bounce', kind: 'mark', tone: 'bounce', label: 'MAGIC', verb: 'casts a bolt at', hopVerb: 'bounces the bolt onto', style: 'magic', warn: 1.15, radius: 4.4, damage: [0.16, 0.26], hops: 3, hop: 11, falloff: 0.7, cooldown: 2.3, aim: 'far' },
  ],
  forms: [
    {
      id: 'flying',
      name: 'Kalphite Queen',
      sprite: '/assets/bosses/KalphiteQueenFlying.png',
      verb: 'sheds her shell and takes flight',
      hp: 1,
      speed: 4.4,
      chargeSpeed: 74,
      molt: 1.8,
      attacks: [
        { id: 'swoop', kind: 'lane', label: 'SWOOP', verb: 'swoops through', style: 'melee', warn: 0.82, width: 10, reach: 36, damage: [0.24, 0.36], cooldown: 1.7, aim: 'any' },
        { id: 'bounce', kind: 'mark', tone: 'bounce', label: 'MAGIC', verb: 'casts a bolt at', hopVerb: 'bounces the bolt onto', style: 'magic', warn: 1.05, radius: 4.4, damage: [0.18, 0.28], hops: 4, hop: 12, falloff: 0.72, cooldown: 2.1, aim: 'far' },
        { id: 'swoop', kind: 'lane', label: 'SWOOP', verb: 'swoops through', style: 'melee', warn: 0.82, width: 10, reach: 36, damage: [0.24, 0.36], cooldown: 1.7, aim: 'any' },
      ],
    },
  ],
};

// Stays on the back of the island. The volley is magic, a spike, and fire. The firebomb lands
// where you stood. Every sixth attack is the acid phase: pools cover the floor, he spits at
// whoever he picks, and the party walks laps until it ends. pool is the burn for standing in one.
const VORKATH = {
  id: 'vorkath',
  name: 'Vorkath',
  monster: 'vorkath',
  home: 'hard',
  tiers: ['tough', 'hard'],
  rooted: true,
  at: [50, 27],
  sprite: '/assets/bosses/Vorkath.png',
  scene: 'is-ungael',
  face: 'left',
  hp: null,
  minHp: 90,
  maxHp: 50000,
  fightSeconds: 52,
  defence: 42,
  level: 732,
  levelAt: 105,
  radius: 7.6,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  loot: [
    { name: 'Superior dragon bones', weight: 8, osrsId: 22124 },
    { name: 'Blue dragonhide', weight: 5, osrsId: 1751 },
    { name: "Vorkath's head", weight: 2, osrsId: 21907 },
    { name: 'Dragonbone necklace', weight: 1, osrsId: 22111, rare: true },
    { name: 'Jar of decay', weight: 1, osrsId: 22106, rare: true },
    { name: 'Skeletal visage', weight: 1, osrsId: 22006, rare: true },
    { name: 'Vorki', weight: 1, osrsId: 21992, rare: true },
  ],
  attacks: [
    { id: 'bolt', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 1.05, radius: 4, damage: [0.16, 0.26], cooldown: 1.9,
      shots: [
        { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
        { label: 'SPIKE', tone: 'spike', verb: 'fires a spike at', style: 'ranged' },
        { label: 'FIRE', tone: 'fire', verb: 'breathes fire on', style: 'magic' },
      ] },
    { id: 'breath', kind: 'lane', hold: true, tone: 'fire', label: 'DRAGONFIRE', verb: 'breathes dragonfire on', style: 'magic', warn: 1.2, width: 9, reach: 46, damage: [0.3, 0.44], cooldown: 2.2, aim: 'any' },
    { id: 'bomb', kind: 'mark', tone: 'bomb', label: 'FIREBOMB', verb: 'lobs a firebomb at', style: 'magic', warn: 1.3, radius: 5.4, damage: [0.42, 0.62], cooldown: 2.2, aim: 'any' },
    { id: 'claw', kind: 'circle', label: 'CLAW', verb: 'claws', style: 'melee', warn: 0.95, radius: 13, damage: [0.22, 0.34], cooldown: 2 },
    { id: 'bolt', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 1.05, radius: 4, damage: [0.16, 0.26], cooldown: 1.9,
      shots: [
        { label: 'FIRE', tone: 'fire', verb: 'breathes fire on', style: 'magic' },
        { label: 'SPIKE', tone: 'spike', verb: 'fires a spike at', style: 'ranged' },
        { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
      ] },
    { id: 'acid', kind: 'acid', label: 'ACID', verb: 'spits acid at', style: 'ranged', warn: 0.95, phase: 9, every: 0.55, pools: 16, poolRadius: 3.3, radius: 3.4, damage: [0.1, 0.16], pool: [0.03, 0.06], cooldown: 2.6 },
  ],
};

// Tough. Three heads in one volley, a maul up close, and lava that erupts under every spoop at once.
// Benched: not in RAID_BOSSES, so it never draws. Add it back there to bring it in.
const CERBERUS = {
  id: 'cerberus',
  name: 'Cerberus',
  monster: 'cerberus',
  home: 'tough',
  tiers: ['tough', 'hard'],
  sprite: '/assets/bosses/Cerberus.png',
  scene: 'is-kennel',
  face: 'left',
  hp: null,
  minHp: 84,
  maxHp: 50000,
  fightSeconds: 62,
  defence: 40,
  level: 318,
  levelAt: 95,
  radius: 7,
  speed: 3.2,
  chargeSpeed: 46,
  opener: 3.4,
  loot: [
    { name: 'Ashes', weight: 8, osrsId: 592 },
    { name: 'Key master teleport', weight: 4, osrsId: 13249 },
    { name: 'Smouldering stone', weight: 2, osrsId: 13233, rare: true },
    { name: 'Primordial crystal', weight: 1, osrsId: 13231, rare: true },
    { name: 'Pegasian crystal', weight: 1, osrsId: 13229, rare: true },
    { name: 'Eternal crystal', weight: 1, osrsId: 13227, rare: true },
    { name: 'Hellpuppy', weight: 1, osrsId: 13247, rare: true },
  ],
  attacks: [
    { id: 'maul', kind: 'circle', label: 'MAUL', verb: 'mauls', style: 'melee', warn: 1, radius: 8.6, damage: [0.22, 0.34], cooldown: 2.2 },
    { id: 'heads', kind: 'barrage', label: 'TRIPLE', verb: 'snaps at', warn: 1.1, radius: 4.2, damage: [0.18, 0.3], cooldown: 2.2,
      shots: [
        { label: 'MAGIC', tone: 'orb-magic', verb: 'spits a magic blast at', style: 'magic' },
        { label: 'RANGE', tone: 'orb-range', verb: 'spits a fireball at', style: 'ranged' },
        { label: 'MELEE', tone: 'orb-melee', verb: 'snaps at', style: 'melee' },
      ] },
    { id: 'lava', kind: 'rocks', each: true, tone: 'lava', label: 'LAVA', verb: 'erupts lava under', style: 'magic', warn: 1.25, radius: 4.2, damage: [0.2, 0.32], cooldown: 2.4 },
  ],
};

const NAME_WORDS = {
  obor: ['Hill', 'Club', 'Giant'],
  bryophyta: ['Moss', 'Growth', 'Grove'],
  kbd: ['Lair', 'Breath', 'Wilderness'],
  vorkath: ['Ungael', 'Acid', 'Bone'],
  cerberus: ['Kennel', 'Hound', 'Lava'],
  mole: ['Burrow', 'Dirt', 'Park'],
  brutus: ['Bull', 'Horn', 'Pasture'],
  scurrius: ['Sewer', 'Rat', 'Bone'],
  elvarg: ['Crandor', 'Cave', 'Dragon'],
  chaos: ['Cloud', 'Wild', 'Element'],
  leviathan: ['Pool', 'Lure', 'Strangle'],
  kq: ['Hive', 'Desert', 'Swarm'],
  sarachnis: ['Web', 'Crypt', 'Forthos'],
  grotesque: ['Roof', 'Gargoyle', 'Dawn'],
  skotizo: ['Altar', 'Totem', 'Catacomb'],
  crazy: ['Book', 'Ruin', 'Fedora'],
  zulrah: ['Shrine', 'Venom', 'Zul-Andra'],
  bloodmoon: ['Neypotzli', 'Sigil', 'Blood'],
  sire: ['Abyss', 'Tentacle', 'Spawn'],
  muspah: ['Ghorrock', 'Spike', 'Phantom'],
  barrows: ['Mound', 'Brother', 'Crypt'],
  chicken: ['Coop', 'Egg', 'Peck'],
  hespori: ['Flower', 'Vine', 'Guild'],
  kraken: ['Pool', 'Ink', 'Tentacle'],
  hydra: ['Karuulm', 'Acid', 'Flame'],
  kree: ['Eyrie', 'Storm', 'Armadyl'],
  nex: ['Prison', 'Virus', 'Ancient'],
  whisperer: ['Shadow', 'Sanity', 'Siren'],
  zuk: ['Inferno', 'Shield', 'Fireball'],
  araxxor: ['Web', 'Venom', 'Morytania'],
  yama: ['Chasm', 'Oath', 'Shadowflame'],
  doom: ['Delve', 'Depths', 'Mokhaiotl'],
  sol: ['Colosseum', 'Sunfire', 'Fortis'],
};

// One per raid boss, keyed by boss id. It does nothing but sell, for JACKPOT_GOLD flat.
// It takes JACKPOT_CHANCE of every kill's table on any tier.
// A boss can have its row here before it joins RAID_BOSSES.
const JACKPOT_CHANCE = 0.01;
const JACKPOT_GOLD = 500000;
const RAID_JACKPOTS = {
  brutus: { name: "Brutus's horn", osrsId: 24466 },
  mole: { name: 'Immaculate mole skin', osrsId: 33382 },
  scurrius: { name: "Scurrius' spine", osrsId: 28798 },
  elvarg: { name: "Elvarg's head", osrsId: 11279 },
  chaos: { name: 'Chaos core', osrsId: 25700 },
  leviathan: { name: 'Smoke quartz', osrsId: 28274 },
  obor: { name: "Obor's head", osrsId: 13475 },
  vorkath: { name: 'Draconic visage', osrsId: 11286 },
  cerberus: { name: 'Jar of souls', osrsId: 13245 },
  kq: { name: 'Kq head', osrsId: 7981 },
  bryophyta: { name: "Bryophyta's staff", osrsId: 22368 },
  kbd: { name: 'Draconic visage', osrsId: 11286 },
  sarachnis: { name: 'Sarachnis cudgel', osrsId: 23528 },
  grotesque: { name: 'Black tourmaline core', osrsId: 21730 },
  skotizo: { name: 'Dark claw', osrsId: 21275 },
  crazy: { name: 'Fedora', osrsId: 11990 },
  zulrah: { name: 'Tanzanite mutagen', osrsId: 13200 },
  bloodmoon: { name: 'Dual macuahuitl', osrsId: 28997 },
  sire: { name: 'Unsired', osrsId: 13273 },
  muspah: { name: 'Venator shard', osrsId: 27614 },
  chicken: { name: 'Evil chicken', osrsId: 20439 },
  hespori: { name: 'Bottomless compost bucket', osrsId: 22994 },
  kraken: { name: 'Kraken tentacle', osrsId: 12004 },
  hydra: { name: "Hydra's claw", osrsId: 22966 },
  kree: { name: 'Armadyl hilt', osrsId: 11810 },
  nex: { name: 'Nihil horn', osrsId: 26372 },
  whisperer: { name: 'Wisp', osrsId: 28246 },
  zuk: { name: 'Jal-nib-rek', osrsId: 21291 },
  araxxor: { name: 'Araxyte head', osrsId: 29788 },
  yama: { name: 'Forgotten lockbox', osrsId: 30763 },
  doom: { name: 'Eye of ayak', osrsId: 31115 },
  sol: { name: 'Tonalztics of ralos', osrsId: 28919 },
};

// Easy to medium. She sits in the middle and calls spawns; a couple of spoops peel off to clear them.
const SARACHNIS = {
  id: 'sarachnis',
  name: 'Sarachnis',
  monster: 'sarachnis',
  home: 'easy',
  tiers: ['easy', 'medium'],
  adds: 'spiders',
  sprite: '/assets/bosses/Sarachnis.png',
  scene: 'is-mossy',
  face: 'left',
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 52,
  defence: 30,
  level: 214,
  levelAt: 78,
  radius: 5.4,
  speed: 3.2,
  chargeSpeed: 36,
  opener: 3.2,
  rats: {
    name: 'Spawn',
    sprite: '/assets/pets/Venenatis_spiderling.png',
    every: 10,
    first: 7,
    pack: 2,
    cap: 3,
    hp: 0.36,
    damage: [0.04, 0.065],
    speed: 4.6,
    radius: 1.4,
  },
  loot: [
    { name: 'Grimy ranarr weed', weight: 6, osrsId: 207 },
    { name: 'Rune med helm', weight: 4, osrsId: 1147 },
    { name: 'Dragon med helm', weight: 1, osrsId: 1149, rare: true },
    { name: 'Sarachnis cudgel', weight: 1, osrsId: 23528, rare: true },
  ],
  attacks: [
    { id: 'swipe', kind: 'circle', tone: 'swing', label: 'SWIPE', verb: 'swipes', style: 'melee', warn: 1, radius: 7.2, damage: [0.18, 0.28], cooldown: 2.2 },
    { id: 'web', kind: 'mark', tone: 'web', label: 'WEB', verb: 'webs', style: 'ranged', warn: 1.2, radius: 4.2, damage: [0.12, 0.2], cooldown: 2.4, aim: 'far' },
    { id: 'spit', kind: 'rocks', tone: 'web', label: 'SPIT', verb: 'spits on', style: 'ranged', warn: 1.25, radius: 3.4, count: 3, damage: [0.1, 0.18], cooldown: 2.5 },
  ],
};

// Medium to tough. Dusk holds the left of the roof, Dawn the right. The party splits,
// and a side only crosses once its gargoyle is down.
const GUARDIANS = {
  id: 'grotesque',
  name: 'Grotesque Guardians',
  bossName: 'Dusk',
  monster: 'dusk',
  home: 'medium',
  tiers: ['medium', 'tough'],
  sprite: '/assets/bosses/Dusk.png',
  scene: 'is-hillcave',
  face: 'left',
  at: [24, 34],
  leash: [8, 46],
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 58,
  defence: 36,
  level: 228,
  levelAt: 90,
  radius: 4.2,
  speed: 3.4,
  chargeSpeed: 48,
  opener: 3.4,
  partner: {
    id: 'dawn',
    name: 'Dawn',
    monster: 'dawn',
    sprite: '/assets/bosses/Dawn.png',
    at: [76, 34],
    leash: [54, 92],
    radius: 3.6,
    speed: 3.6,
    hpShare: 0.4,
    opener: 2.8,
    attack: {
      id: 'orb', kind: 'circle', tone: 'bolt', label: 'ORB', verb: 'flings an orb at',
      style: 'ranged', warn: 1.15, radius: 5.2, damage: [0.14, 0.24], cooldown: 2.3,
    },
  },
  loot: [
    { name: 'Granite dust', weight: 6, osrsId: 21726 },
    { name: 'Adamant boots', weight: 4, osrsId: 4129 },
    { name: 'Granite maul', weight: 2, osrsId: 4153, rare: true },
    { name: 'Black tourmaline core', weight: 1, osrsId: 21730, rare: true },
  ],
  attacks: [
    { id: 'slam', kind: 'circle', tone: 'swing', label: 'SLAM', verb: 'slams', style: 'melee', warn: 1.05, radius: 7.4, damage: [0.2, 0.32], cooldown: 2.2 },
    { id: 'wing', kind: 'lane', tone: 'swing', label: 'WING', verb: 'clips', style: 'melee', warn: 1.2, width: 6.5, reach: 28, damage: [0.16, 0.26], cooldown: 2.5 },
    { id: 'stones', kind: 'rocks', tone: 'rock', label: 'STONES', verb: 'drops stone on', style: 'ranged', warn: 1.3, radius: 3.6, count: 3, damage: [0.12, 0.2], cooldown: 2.6 },
  ],
};

// Tough to hard. A demon in the catacombs, between the guardians and Vorkath.
const SKOTIZO = {
  id: 'skotizo',
  name: 'Skotizo',
  monster: 'skotizo',
  home: 'tough',
  tiers: ['tough', 'hard'],
  sprite: '/assets/bosses/Skotizo.png',
  scene: 'is-wild',
  face: 'left',
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 56,
  defence: 38,
  level: 321,
  levelAt: 100,
  radius: 4.6,
  speed: 3.6,
  chargeSpeed: 46,
  opener: 3.2,
  // Four altars rise together. The party leaves him to break them, or he hits harder and mends.
  altars: {
    every: 18,
    first: 7,
    rest: 11,
    hp: 0.42,
    radius: 2.6,
    spots: [[18, 16], [82, 16], [18, 56], [82, 56]],
  },
  rats: {
    name: 'Spawn',
    sprite: '/assets/pets/Greater_demon.png',
    every: 12,
    first: 9,
    pack: 2,
    cap: 4,
    hp: 0.34,
    damage: [0.05, 0.08],
    speed: 4.2,
    radius: 1.7,
    verb: 'claws',
  },
  loot: [
    { name: 'Dark totem base', weight: 5, osrsId: 19679 },
    { name: 'Clue scroll (elite)', weight: 3, osrsId: 12073 },
    { name: 'Uncut onyx', weight: 1, osrsId: 6571, rare: true },
    { name: 'Dark claw', weight: 1, osrsId: 21275, rare: true },
  ],
  attacks: [
    { id: 'claw', kind: 'circle', tone: 'swing', label: 'CLAW', verb: 'claws', style: 'melee', warn: 0.95, radius: 7.2, damage: [0.22, 0.34], cooldown: 2.1 },
    { id: 'smash', kind: 'cone', tone: 'blast', label: 'SMASH', verb: 'smashes', style: 'melee', warn: 1.15, radius: 11, arc: 50, damage: [0.18, 0.3], cooldown: 2.4 },
    { id: 'dark', kind: 'rocks', tone: 'blast', label: 'DARK', verb: 'rains darkness on', style: 'magic', warn: 1.2, radius: 3.8, count: 4, damage: [0.14, 0.22], cooldown: 2.4 },
  ],
};

// Very easy. A wilderness archaeologist. He swings, then rains explosive books.
const CRAZY = {
  id: 'crazy',
  name: 'Crazy archaeologist',
  monster: 'crazy',
  home: 'easy',
  tiers: ['trivial', 'easy'],
  sprite: '/assets/bosses/Crazy_archaeologist.png',
  scene: 'is-wild',
  face: 'left',
  hp: null,
  minHp: 50,
  maxHp: 50000,
  fightSeconds: 34,
  defence: 22,
  level: 98,
  levelAt: 62,
  radius: 2.4,
  speed: 3.2,
  chargeSpeed: 36,
  opener: 3.2,
  loot: [
    { name: 'Rune crossbow', weight: 6, osrsId: 9185 },
    { name: 'Red d\'hide body', weight: 4, osrsId: 2501 },
    { name: 'Odium shard 2', weight: 1, osrsId: 11929, rare: true },
    { name: 'Fedora', weight: 1, osrsId: 11990, rare: true },
  ],
  attacks: [
    { id: 'swing', kind: 'circle', tone: 'swing', label: 'SWING', verb: 'swings at', style: 'melee', warn: 1, radius: 5.4, damage: [0.14, 0.22], cooldown: 2.2 },
    { id: 'book', kind: 'mark', tone: 'blast', label: 'BOOK', verb: 'flings a book at', style: 'ranged', warn: 1.2, radius: 4.4, damage: [0.16, 0.26], cooldown: 2.3, aim: 'far' },
    { id: 'books', kind: 'rocks', tone: 'blast', label: 'BOOKS', verb: 'rains books on', style: 'ranged', warn: 1.35, radius: 3.4, count: 3, damage: [0.12, 0.2], cooldown: 2.6 },
  ],
};

// Tough and elite. One health bar. She starts green on the west of the shrine, then dives on a loop:
// blue magic on the east, red ranged in the middle, green venom back on the west.
// Green leaves venom where the party is standing. The dive hides her until she comes up in the new colour.
const ZULRAH_GREEN = [
  { id: 'cloud', kind: 'rocks', each: true, tone: 'poison', label: 'VENOM', verb: 'spits venom on', style: 'ranged', warn: 1.2, radius: 4.2, damage: [0.14, 0.22], cooldown: 2.15 },
  { id: 'spit', kind: 'mark', tone: 'poison', label: 'VENOM', verb: 'spits venom on', style: 'ranged', warn: 1.1, radius: 4.6, damage: [0.16, 0.26], cooldown: 2.05, aim: 'far' },
];
const ZULRAH_BLUE = [
  { id: 'barrage', kind: 'barrage', label: 'MAGE', verb: 'spits a blast at', warn: 1.05, radius: 4.2, damage: [0.18, 0.3], cooldown: 1.85,
    shots: [
      { label: 'MAGE', tone: 'orb-magic', verb: 'spits a blast at', style: 'magic' },
      { label: 'MAGE', tone: 'orb-magic', verb: 'spits a blast at', style: 'magic' },
    ] },
  { id: 'spit', kind: 'mark', tone: 'orb-magic', label: 'MAGE', verb: 'spits a blast at', style: 'magic', warn: 1.05, radius: 4.4, damage: [0.2, 0.32], cooldown: 1.9, aim: 'any' },
];
const ZULRAH_RED = [
  { id: 'fang', kind: 'lane', hold: true, tone: 'lava', label: 'RANGE', verb: 'spits a bolt down', style: 'ranged', warn: 1.15, width: 8, reach: 40, damage: [0.24, 0.36], cooldown: 2.1, aim: 'any' },
  { id: 'spit', kind: 'mark', tone: 'lava', label: 'RANGE', verb: 'spits a bolt at', style: 'ranged', warn: 1.05, radius: 4.2, damage: [0.16, 0.26], cooldown: 1.95, aim: 'far' },
];
const ZULRAH = {
  id: 'zulrah',
  name: 'Zulrah',
  monster: 'zulrah',
  home: 'tough',
  tiers: ['tough', 'elite'],
  rooted: true,
  at: [22, 28],
  sprite: '/assets/bosses/ZulrahGreen.png',
  scene: 'is-shrine',
  face: 'left',
  hp: null,
  minHp: 84,
  maxHp: 50000,
  fightSeconds: 58,
  defence: 40,
  level: 725,
  levelAt: 95,
  radius: 6.8,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  rotation: {
    every: 13,
    first: 12,
    molt: 1.6,
    forms: [
      { id: 'blue', sprite: '/assets/bosses/ZulrahBlue.png', at: [78, 26], verb: 'rises on the east, blue', attacks: ZULRAH_BLUE },
      { id: 'red', sprite: '/assets/bosses/ZulrahRed.png', at: [50, 20], verb: 'rises in the middle, red', attacks: ZULRAH_RED },
      { id: 'green', sprite: '/assets/bosses/ZulrahGreen.png', at: [22, 28], verb: 'rises on the west, green', attacks: ZULRAH_GREEN },
    ],
  },
  loot: [
    { name: "Zulrah's scales", weight: 8, osrsId: 12934 },
    { name: 'Tanzanite fang', weight: 2, osrsId: 12922, rare: true },
    { name: 'Magic fang', weight: 2, osrsId: 12932, rare: true },
    { name: 'Serpentine visage', weight: 1, osrsId: 12927, rare: true },
    { name: 'Pet snakeling', weight: 1, osrsId: 12921, rare: true },
  ],
  attacks: ZULRAH_GREEN,
};

// Medium to tough. Four moons on the floor. One is lit, and that is the only safe ground:
// the party moves with it, and a slash is a wedge they sidestep without leaving the moon.
// Every few swings the light steps to the next moon. Blood rain puts the light out and
// covers the floor in pools. Standing in one feeds her.
const BLOOD_MOON = {
  id: 'bloodmoon',
  name: 'Blood Moon',
  monster: 'bloodmoon',
  home: 'medium',
  tiers: ['medium', 'tough'],
  at: [42, 31],
  sprite: '/assets/bosses/Blood_Moon.png',
  scene: 'is-ney',
  face: 'left',
  hp: null,
  minHp: 76,
  maxHp: 50000,
  fightSeconds: 58,
  defence: 34,
  level: 246,
  levelAt: 90,
  radius: 3.6,
  speed: 3.8,
  chargeSpeed: 40,
  opener: 3.2,
  glyphs: {
    radius: 8.5,
    shift: 2,
    grace: 3.4,
    tick: 1.2,
    off: [0.045, 0.075],
    spots: [[42, 31], [58, 31], [58, 45], [42, 45]],
  },
  loot: [
    { name: 'Sun-kissed bones', weight: 8, osrsId: 29378 },
    { name: 'Cooked moonlight antelope', weight: 5, osrsId: 29143 },
    { name: 'Blood Moon helm', weight: 1, osrsId: 29028, rare: true },
    { name: 'Blood Moon chestplate', weight: 1, osrsId: 29022, rare: true },
    { name: 'Blood Moon tassets', weight: 1, osrsId: 29025, rare: true },
  ],
  attacks: [
    { id: 'slash', kind: 'cone', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 1.12, radius: 12, arc: 22, spin: 0.34, damage: [0.16, 0.26], cooldown: 2.2 },
    { id: 'slash', kind: 'cone', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 1.12, radius: 12, arc: 22, spin: 0.34, damage: [0.16, 0.26], cooldown: 2.2 },
    { id: 'slash', kind: 'cone', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 1.12, radius: 12, arc: 22, spin: 0.34, damage: [0.16, 0.26], cooldown: 2.2 },
    { id: 'slash', kind: 'cone', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 1.12, radius: 12, arc: 22, spin: 0.34, damage: [0.16, 0.26], cooldown: 2.2 },
    { id: 'rain', kind: 'rain', label: 'BLOOD RAIN', verb: 'rains blood on', style: 'magic', warn: 1.05, phase: 6.2, pools: 12, poolRadius: 4, pool: [0.055, 0.1], damage: [0.08, 0.14], cooldown: 2.2 },
  ],
};

// Hard. He walks the abyss, scythes anyone close, and spits poison at the back line.
// Tentacles reach in from the walls. Every so often he detonates and the party has to step off him.
// When the first bar breaks he plants in the middle and does it harder, and spawns keep coming.
const SIRE = {
  id: 'sire',
  name: 'Abyssal Sire',
  monster: 'sire',
  home: 'hard',
  tiers: ['hard', 'elite'],
  sprite: '/assets/bosses/AbyssalSire.png',
  scene: 'is-abyss',
  face: 'left',
  hp: null,
  minHp: 90,
  maxHp: 50000,
  fightSeconds: 34,
  defence: 40,
  level: 350,
  levelAt: 105,
  radius: 6.6,
  speed: 3.1,
  chargeSpeed: 42,
  opener: 3.4,
  rats: {
    name: 'Spawn',
    sprite: '/assets/pets/Abyssal_orphan.png',
    verb: 'nips',
    every: 12,
    first: 8,
    pack: 2,
    cap: 4,
    hp: 0.2,
    damage: [0.03, 0.05],
    speed: 4.6,
    radius: 1.5,
  },
  loot: [
    { name: 'Abyssal ashes', weight: 8, osrsId: 25775 },
    { name: 'Abyssal whip', weight: 3, osrsId: 4151 },
    { name: 'Abyssal dagger', weight: 2, osrsId: 13265, rare: true },
    { name: 'Unsired', weight: 1, osrsId: 13273, rare: true },
    { name: 'Abyssal orphan', weight: 1, osrsId: 13262, rare: true },
  ],
  attacks: [
    { id: 'scythe', kind: 'circle', tone: 'claw', label: 'SCYTHE', verb: 'scythes', style: 'melee', warn: 0.95, radius: 9.2, damage: [0.22, 0.34], cooldown: 2.1 },
    { id: 'poison', kind: 'mark', tone: 'poison', label: 'POISON', verb: 'spits poison at', style: 'magic', warn: 1.15, radius: 4.6, damage: [0.16, 0.26], cooldown: 2.2, aim: 'far' },
    { id: 'tentacles', kind: 'spikes', tone: 'tentacle', label: 'TENTACLES', verb: 'lashes a tentacle through', style: 'magic', warn: 1.3, width: 7, count: 3, damage: [0.22, 0.34], cooldown: 2.4 },
    { id: 'scythe', kind: 'circle', tone: 'claw', label: 'SCYTHE', verb: 'scythes', style: 'melee', warn: 0.95, radius: 9.2, damage: [0.22, 0.34], cooldown: 2.1 },
    { id: 'blast', kind: 'circle', tone: 'poison', label: 'EXPLODE', verb: 'detonates on', style: 'magic', warn: 1.55, radius: 15, damage: [0.34, 0.5], cooldown: 2.5 },
  ],
  forms: [
    {
      id: 'planted',
      name: 'Abyssal Sire',
      verb: 'erupts and plants in the middle',
      hp: 0.85,
      speed: 0,
      chargeSpeed: 0,
      rooted: true,
      at: [50, 34],
      molt: 1.7,
      attacks: [
        { id: 'blast', kind: 'circle', tone: 'poison', label: 'EXPLODE', verb: 'detonates on', style: 'magic', warn: 1.4, radius: 18, damage: [0.36, 0.52], cooldown: 2.3 },
        { id: 'tentacles', kind: 'spikes', tone: 'tentacle', label: 'TENTACLES', verb: 'lashes a tentacle through', style: 'magic', warn: 1.2, width: 8, count: 4, damage: [0.24, 0.36], cooldown: 2.2 },
        { id: 'poison', kind: 'mark', tone: 'poison', label: 'POISON', verb: 'spits poison at', style: 'magic', warn: 1.05, radius: 4.8, damage: [0.18, 0.28], cooldown: 2, aim: 'any' },
        { id: 'tentacles', kind: 'spikes', tone: 'tentacle', label: 'TENTACLES', verb: 'lashes a tentacle through', style: 'magic', warn: 1.2, width: 8, count: 4, damage: [0.24, 0.36], cooldown: 2.2 },
      ],
    },
  ],
};

// Hard. The ranged form stays on the north wall and fills the floor with spike lanes,
// leaving two corridors. Magic and ranged shots fill the gaps between those.
// When that bar breaks he drops down and charges, and the spikes come back.
const MUSPAH = {
  id: 'muspah',
  name: 'Phantom Muspah',
  monster: 'muspah',
  home: 'hard',
  tiers: ['hard', 'elite'],
  rooted: true,
  at: [50, 16],
  sprite: '/assets/bosses/PhantomMuspah.png',
  scene: 'is-ghorrock',
  face: 'left',
  hp: null,
  minHp: 96,
  maxHp: 50000,
  fightSeconds: 36,
  defence: 42,
  level: 741,
  levelAt: 105,
  radius: 6.2,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.2,
  loot: [
    { name: 'Ancient essence', weight: 6, osrsId: 27616 },
    { name: 'Ancient brew', weight: 4, osrsId: 26340 },
    { name: 'Ancient icon', weight: 2, osrsId: 27627, rare: true },
    { name: 'Venator shard', weight: 1, osrsId: 27614, rare: true },
    { name: 'Venator bow', weight: 1, osrsId: 27612, rare: true },
  ],
  attacks: [
    { id: 'orb', kind: 'mark', tone: 'orb-magic', label: 'MAGIC', verb: 'hurls a magic orb at', style: 'magic', warn: 1.1, radius: 4.4, damage: [0.16, 0.26], cooldown: 2, aim: 'any' },
    { id: 'shot', kind: 'mark', tone: 'spike', label: 'RANGE', verb: 'fires a spike at', style: 'ranged', warn: 1.05, radius: 4.2, damage: [0.16, 0.26], cooldown: 1.95, aim: 'far' },
    { id: 'spikes', kind: 'spikes', fill: true, tone: 'spike', label: 'SPIKES', verb: 'fills the floor under', style: 'ranged', warn: 2, damage: [0.28, 0.42], cooldown: 2.5 },
    { id: 'orb', kind: 'mark', tone: 'orb-magic', label: 'MAGIC', verb: 'hurls a magic orb at', style: 'magic', warn: 1.1, radius: 4.4, damage: [0.16, 0.26], cooldown: 2, aim: 'any' },
    { id: 'spikes', kind: 'spikes', fill: true, tone: 'spike', label: 'SPIKES', verb: 'fills the floor under', style: 'ranged', warn: 2, damage: [0.28, 0.42], cooldown: 2.5 },
  ],
  forms: [
    {
      id: 'melee',
      name: 'Phantom Muspah',
      verb: 'drops to the ground and charges',
      hp: 0.9,
      speed: 3.8,
      chargeSpeed: 58,
      rooted: false,
      molt: 1.6,
      attacks: [
        { id: 'slam', kind: 'circle', tone: 'claw', label: 'SLAM', verb: 'slams', style: 'melee', warn: 0.9, radius: 8.8, damage: [0.24, 0.36], cooldown: 2 },
        { id: 'shock', kind: 'circle', tone: 'shock', label: 'STEP', verb: 'shocks', style: 'magic', warn: 1.35, radius: 14, damage: [0.26, 0.4], cooldown: 2.3 },
        { id: 'rush', kind: 'lane', label: 'CHARGE', verb: 'charges through', style: 'melee', warn: 1.05, width: 8, reach: 36, damage: [0.28, 0.4], cooldown: 2.2, aim: 'any' },
        { id: 'spikes', kind: 'spikes', fill: true, tone: 'spike', label: 'SPIKES', verb: 'fills the floor under', style: 'ranged', warn: 1.9, damage: [0.28, 0.42], cooldown: 2.4 },
      ],
    },
  ],
};

// The six brothers. A raid rolls two, four, or all six, and the chest only pays whoever rose.
const BARROWS_BROTHERS = [
  {
    id: 'dharok', name: 'Dharok', title: 'Dharok the Wretched', gear: ['dharok-helm', 'dharok-body', 'dharok-legs', 'dharok-axe'],
    attack: { id: 'axe', kind: 'circle', tone: 'swing', label: 'AXE', verb: 'swings at', style: 'melee', warn: 1.15, radius: 4.6, damage: [0.14, 0.22], cooldown: 2.8 },
  },
  {
    id: 'guthan', name: 'Guthan', title: 'Guthan the Infested', gear: ['guthan-helm', 'guthan-body', 'guthan-legs', 'guthan-spear'],
    attack: { id: 'spear', kind: 'circle', tone: 'swing', label: 'SPEAR', verb: 'jabs', style: 'melee', warn: 1.1, radius: 5, damage: [0.12, 0.2], cooldown: 2.7 },
  },
  {
    id: 'torag', name: 'Torag', title: 'Torag the Corrupted', gear: ['torag-helm', 'torag-body', 'torag-legs', 'torag-hammers'],
    attack: { id: 'hammers', kind: 'circle', tone: 'swing', label: 'HAMMERS', verb: 'swings at', style: 'melee', warn: 1.2, radius: 4.4, damage: [0.13, 0.21], cooldown: 2.9 },
  },
  {
    id: 'verac', name: 'Verac', title: 'Verac the Defiled', gear: ['verac-helm', 'verac-body', 'verac-legs', 'verac-flail'],
    attack: { id: 'flail', kind: 'circle', tone: 'swing', label: 'FLAIL', verb: 'flails', style: 'melee', warn: 1.05, radius: 4.4, damage: [0.12, 0.2], cooldown: 2.65 },
  },
  {
    id: 'ahrim', name: 'Ahrim', title: 'Ahrim the Blighted', gear: ['ahrim-hood', 'ahrim-top', 'ahrim-skirt', 'ahrim-staff'],
    attack: { id: 'blast', kind: 'mark', tone: 'orb-magic', label: 'BLAST', verb: 'blasts', style: 'magic', warn: 1.25, radius: 3.8, damage: [0.13, 0.21], cooldown: 2.75 },
  },
  {
    id: 'karil', name: 'Karil', title: 'Karil the Tainted', gear: ['karil-coif', 'karil-top', 'karil-skirt', 'karil-bow'],
    attack: { id: 'bolt', kind: 'mark', tone: 'bolt', label: 'BOLT', verb: 'shoots', style: 'ranged', warn: 1.15, radius: 3.6, damage: [0.12, 0.2], cooldown: 2.55 },
  },
];

const BARROWS_MOUNDS = [[16, 14], [50, 11], [84, 14], [16, 60], [50, 63], [84, 60]];
const BARROWS_COUNT = { easy: 2, medium: 4, tough: 6 };
const BARROWS_PRESSURE = { easy: 0.62, medium: 0.58, tough: 0.3 };
const BARROWS_BODIES = { easy: 1.05, medium: 1.22, tough: 1.18 };
const BARROWS_NAMES = { easy: 'Barrows pair', medium: 'Barrows crypt', tough: 'Six brothers' };

// Easy, medium, and tough. The party starts in the middle. The brothers fade in on the mounds.
// Easy is two of them. Medium is four, and the chest is only their armor. Tough is all six.
const BARROWS = {
  id: 'barrows',
  name: 'Barrows brothers',
  monster: 'dharok',
  home: 'medium',
  tiers: ['easy', 'medium', 'tough'],
  crypt: true,
  sprite: '/assets/bosses/Dharok.png',
  scene: 'is-crypt',
  face: 'left',
  hp: null,
  minHp: 70,
  maxHp: 50000,
  fightSeconds: 58,
  defence: 36,
  level: 240,
  levelAt: 85,
  radius: 3.2,
  speed: 3.3,
  chargeSpeed: 40,
  opener: 2.4,
  loot: [],
  attacks: [
    { id: 'axe', kind: 'circle', label: 'AXE', verb: 'swings at', warn: 1.05, radius: 6.4, damage: [0.16, 0.26], cooldown: 2.3 },
  ],
};

// Trivial, and she can open an easy raid. A small chicken that pecks, marks one spoop with an egg,
// and spits a two-shot magic barrage. Short fight, low hits.
const CHICKEN = {
  id: 'chicken',
  name: 'Evil Chicken',
  monster: 'chicken',
  home: 'trivial',
  tiers: ['trivial', 'easy'],
  sprite: '/assets/bosses/EvilChicken.png',
  scene: 'is-coop',
  face: 'left',
  hp: null,
  minHp: 36,
  maxHp: 50000,
  fightSeconds: 28,
  defence: 12,
  level: 48,
  levelAt: 55,
  radius: 1.7,
  speed: 4.6,
  chargeSpeed: 40,
  opener: 2.4,
  loot: [
    { name: 'Feather', weight: 8, osrsId: 314 },
    { name: 'Raw chicken', weight: 5, osrsId: 2138 },
    { name: 'Egg', weight: 4, osrsId: 1944 },
    { name: 'Evil chicken', weight: 1, osrsId: 20439, rare: true },
  ],
  attacks: [
    { id: 'peck', kind: 'circle', tone: 'swing', label: 'PECK', verb: 'pecks', style: 'melee', warn: 0.85, radius: 4.6, damage: [0.1, 0.16], cooldown: 1.9 },
    { id: 'egg', kind: 'mark', tone: 'bomb', label: 'EGG', verb: 'hurls an egg at', style: 'ranged', warn: 1.15, radius: 3.6, damage: [0.1, 0.16], cooldown: 2.2, aim: 'far' },
    { id: 'magic', kind: 'barrage', label: 'MAGIC', verb: 'casts at', warn: 1.05, radius: 3.4, damage: [0.08, 0.14], cooldown: 2.1,
      shots: [
        { label: 'MAGIC', tone: 'orb-magic', verb: 'casts at', style: 'magic' },
        { label: 'MAGIC', tone: 'orb-magic', verb: 'casts at', style: 'magic' },
      ] },
  ],
};

// Easy to medium. She is planted. Flowers sprout and have to be cleared, a vine freezes one spoop,
// and spores drop on the floor.
const HESPORI = {
  id: 'hespori',
  name: 'Hespori',
  monster: 'hespori',
  home: 'easy',
  tiers: ['easy', 'medium'],
  rooted: true,
  at: [50, 34],
  sprite: '/assets/bosses/Hespori.png',
  scene: 'is-garden',
  face: 'left',
  hp: null,
  minHp: 64,
  maxHp: 50000,
  fightSeconds: 46,
  defence: 28,
  level: 150,
  levelAt: 70,
  radius: 4.4,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.2,
  rats: {
    name: 'Flower',
    sprite: '/assets/pets/Tangleroot.png',
    verb: 'lashes',
    every: 14,
    first: 8,
    pack: 1,
    cap: 3,
    hp: 0.18,
    damage: [0.02, 0.035],
    speed: 3.4,
    radius: 1.5,
  },
  loot: [
    { name: 'Hespori seed', weight: 6, osrsId: 22875 },
    { name: 'Clean snapdragon', weight: 4, osrsId: 3000 },
    { name: 'Bottomless compost bucket', weight: 1, osrsId: 22994, rare: true },
    { name: 'Tangleroot', weight: 1, osrsId: 20661, rare: true },
  ],
  attacks: [
    { id: 'vine', kind: 'circle', tone: 'moss', label: 'VINE', verb: 'lashes', style: 'melee', warn: 1.05, radius: 8.2, damage: [0.16, 0.26], cooldown: 2.3 },
    { id: 'snare', kind: 'mark', effect: 'freeze', freeze: 2.6, tone: 'moss', label: 'SNARE', verb: 'roots', style: 'magic', warn: 1.2, radius: 4.2, damage: [0.08, 0.14], cooldown: 2.5, aim: 'any' },
    { id: 'spores', kind: 'rocks', tone: 'moss', label: 'SPORES', verb: 'drops spores on', style: 'ranged', warn: 1.3, radius: 3.6, count: 4, damage: [0.1, 0.18], cooldown: 2.5 },
  ],
};

// Medium to tough. She never leaves the pool. Tentacles come in from the edge, a magic barrage,
// and ink that soaks the floor.
const KRAKEN = {
  id: 'kraken',
  name: 'Kraken',
  monster: 'kraken',
  home: 'medium',
  tiers: ['medium', 'tough'],
  rooted: true,
  at: [50, 36],
  sprite: '/assets/bosses/Kraken.png',
  scene: 'is-cove',
  face: 'left',
  hp: null,
  minHp: 76,
  maxHp: 50000,
  fightSeconds: 54,
  defence: 32,
  level: 291,
  levelAt: 85,
  radius: 7.2,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  rats: {
    name: 'Tentacle',
    sprite: '/assets/pets/Pet_kraken.png',
    verb: 'slaps',
    every: 11,
    first: 6,
    pack: 1,
    cap: 3,
    hp: 0.22,
    damage: [0.03, 0.05],
    speed: 4.2,
    radius: 1.6,
  },
  loot: [
    { name: 'Raw shark', weight: 6, osrsId: 383 },
    { name: 'Seaweed', weight: 4, osrsId: 401 },
    { name: 'Trident of the seas', weight: 2, osrsId: 11905, rare: true },
    { name: 'Kraken tentacle', weight: 1, osrsId: 12004, rare: true },
    { name: 'Pet kraken', weight: 1, osrsId: 12655, rare: true },
  ],
  attacks: [
    { id: 'barrage', kind: 'barrage', label: 'MAGE', verb: 'spits a blast at', warn: 1.05, radius: 4.2, damage: [0.16, 0.26], cooldown: 2,
      shots: [
        { label: 'MAGE', tone: 'orb-magic', verb: 'spits a blast at', style: 'magic' },
        { label: 'MAGE', tone: 'orb-magic', verb: 'spits a blast at', style: 'magic' },
      ] },
    { id: 'ink', kind: 'mark', tone: 'poison', label: 'INK', verb: 'spits ink at', style: 'magic', warn: 1.15, radius: 4.4, damage: [0.12, 0.2], cooldown: 2.2, aim: 'far' },
    { id: 'pool', kind: 'rain', tone: 'poison', label: 'INK', verb: 'soaks the floor under', style: 'magic', warn: 1.2, phase: 4.6, pools: 7, poolRadius: 3.2, pool: [0.03, 0.05], damage: [0.06, 0.1], cooldown: 2.5 },
    { id: 'lash', kind: 'spikes', tone: 'tentacle', label: 'LASH', verb: 'lashes a tentacle through', style: 'melee', warn: 1.2, width: 7, count: 3, damage: [0.18, 0.28], cooldown: 2.3 },
  ],
};

// Tough to hard. One health bar. She cycles poison, lightning, and fire, and slips under between colours.
// Poison leaves acid where the party is standing.
const HYDRA_POISON = [
  { id: 'spit', kind: 'mark', tone: 'poison', label: 'POISON', verb: 'spits poison at', style: 'ranged', warn: 1.05, radius: 4.6, damage: [0.16, 0.26], cooldown: 2, aim: 'far' },
  { id: 'acid', kind: 'acid', tone: 'acid', label: 'ACID', verb: 'spits acid at', style: 'ranged', warn: 1, phase: 7, every: 0.6, pools: 12, poolRadius: 3.2, radius: 3.4, damage: [0.1, 0.16], pool: [0.03, 0.06], cooldown: 2.4 },
];
const HYDRA_LIGHTNING = [
  { id: 'bolt', kind: 'barrage', label: 'SHOCK', verb: 'shocks', warn: 1, radius: 4, damage: [0.16, 0.28], cooldown: 1.85,
    shots: [
      { label: 'SHOCK', tone: 'shock', verb: 'shocks', style: 'magic' },
      { label: 'SHOCK', tone: 'shock', verb: 'shocks', style: 'magic' },
      { label: 'SHOCK', tone: 'shock', verb: 'shocks', style: 'magic' },
    ] },
  { id: 'jolt', kind: 'mark', tone: 'shock', label: 'SHOCK', verb: 'jolts', style: 'magic', warn: 1.05, radius: 4.4, damage: [0.18, 0.3], cooldown: 1.9, aim: 'any' },
];
const HYDRA_FIRE = [
  { id: 'flame', kind: 'lane', hold: true, tone: 'fire', label: 'FIRE', verb: 'breathes fire on', style: 'magic', warn: 1.15, width: 8, reach: 40, damage: [0.24, 0.38], cooldown: 2.1, aim: 'any' },
  { id: 'spit', kind: 'mark', tone: 'fire', label: 'FIRE', verb: 'spits fire at', style: 'magic', warn: 1.05, radius: 4.4, damage: [0.16, 0.26], cooldown: 1.95, aim: 'far' },
];
const HYDRA = {
  id: 'hydra',
  name: 'Alchemical Hydra',
  monster: 'hydra',
  home: 'tough',
  tiers: ['tough', 'hard'],
  sprite: '/assets/bosses/AlchemicalHydra.png',
  scene: 'is-karuulm',
  face: 'left',
  hp: null,
  minHp: 88,
  maxHp: 50000,
  fightSeconds: 60,
  defence: 40,
  level: 426,
  levelAt: 95,
  radius: 6.4,
  speed: 2.6,
  chargeSpeed: 36,
  opener: 3.4,
  rotation: {
    every: 12,
    first: 11,
    molt: 1.5,
    forms: [
      { id: 'poison', sprite: '/assets/bosses/AlchemicalHydra.png', at: [24, 30], verb: 'turns green and spits poison', attacks: HYDRA_POISON },
      { id: 'lightning', sprite: '/assets/bosses/AlchemicalHydra.png', at: [50, 22], verb: 'turns blue and calls lightning', attacks: HYDRA_LIGHTNING },
      { id: 'fire', sprite: '/assets/bosses/AlchemicalHydra.png', at: [76, 30], verb: 'turns red and breathes fire', attacks: HYDRA_FIRE },
    ],
  },
  loot: [
    { name: 'Hydra bones', weight: 6, osrsId: 22786 },
    { name: "Hydra's claw", weight: 2, osrsId: 22966, rare: true },
    { name: 'Hydra leather', weight: 2, osrsId: 22983, rare: true },
    { name: 'Ikkle hydra', weight: 1, osrsId: 22746, rare: true },
  ],
  attacks: HYDRA_POISON,
};

// Hard to elite. He stays on the north wall. Aviansies peel off the sides, tornadoes drop on the floor,
// and a wind circle clears anyone standing in the middle.
const KREE = {
  id: 'kree',
  name: "Kree'arra",
  monster: 'kree',
  home: 'hard',
  tiers: ['hard', 'elite'],
  rooted: true,
  at: [50, 16],
  sprite: '/assets/bosses/Kreearra.png',
  scene: 'is-eyrie',
  face: 'left',
  hp: null,
  minHp: 96,
  maxHp: 50000,
  fightSeconds: 56,
  defence: 44,
  level: 580,
  levelAt: 105,
  radius: 5.2,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.2,
  rats: {
    name: 'Aviansie',
    sprite: "/assets/pets/Pet_kree'arra.png",
    verb: 'pecks',
    every: 12,
    first: 6,
    pack: 1,
    cap: 3,
    hp: 0.24,
    damage: [0.04, 0.06],
    speed: 4.4,
    radius: 1.6,
  },
  loot: [
    { name: 'Rune crossbow', weight: 5, osrsId: 9185 },
    { name: 'Black d\'hide body', weight: 4, osrsId: 2503 },
    { name: 'Armadyl hilt', weight: 1, osrsId: 11810, rare: true },
    { name: 'Armadyl chestplate', weight: 1, osrsId: 11828, rare: true },
    { name: "Pet kree'arra", weight: 1, osrsId: 12649, rare: true },
  ],
  attacks: [
    { id: 'shot', kind: 'mark', tone: 'bolt', label: 'RANGE', verb: 'fires at', style: 'ranged', warn: 1, radius: 4.2, damage: [0.16, 0.26], cooldown: 1.9, aim: 'far' },
    { id: 'storm', kind: 'rocks', tone: 'shock', label: 'TORNADO', verb: 'drops a tornado on', style: 'ranged', warn: 1.25, radius: 4.2, count: 5, damage: [0.14, 0.24], cooldown: 2.3 },
    { id: 'wind', kind: 'circle', tone: 'wave', label: 'WIND', verb: 'blasts', style: 'ranged', warn: 1.3, radius: 10, damage: [0.16, 0.26], cooldown: 2.4 },
    { id: 'volley', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 1, radius: 3.8, damage: [0.14, 0.24], cooldown: 1.85,
      shots: [
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
      ] },
  ],
};

// Elite to master. Smoke coughs across the middle and a virus bounces. When a bar breaks she changes:
// shadow that is safe behind the rocks she drops, blood on the floor, then ice and a last hit.
const NEX = {
  id: 'nex',
  name: 'Nex',
  monster: 'nex',
  home: 'elite',
  tiers: ['elite', 'master'],
  sprite: '/assets/bosses/Nex.png',
  scene: 'is-ancient',
  face: 'left',
  hp: null,
  minHp: 110,
  maxHp: 50000,
  fightSeconds: 48,
  defence: 48,
  level: 1001,
  levelAt: 115,
  radius: 4.2,
  speed: 3.4,
  chargeSpeed: 48,
  opener: 3.2,
  rats: {
    name: 'Reaver',
    sprite: '/assets/pets/Nexling.png',
    verb: 'bites',
    every: 16,
    first: 10,
    pack: 1,
    cap: 2,
    hp: 0.22,
    damage: [0.03, 0.05],
    speed: 4.2,
    radius: 1.5,
  },
  loot: [
    { name: 'Blood rune', weight: 6, osrsId: 565 },
    { name: 'Nihil horn', weight: 2, osrsId: 26372, rare: true },
    { name: 'Torva platebody', weight: 1, osrsId: 26384, rare: true },
    { name: 'Zaryte crossbow', weight: 1, osrsId: 26374, rare: true },
    { name: 'Nexling', weight: 1, osrsId: 26348, rare: true },
  ],
  attacks: [
    { id: 'cough', kind: 'circle', tone: 'smoke', label: 'COUGH', verb: 'coughs on', style: 'magic', warn: 1.15, radius: 9, damage: [0.14, 0.22], cooldown: 2.2 },
    { id: 'virus', kind: 'mark', tone: 'poison', label: 'VIRUS', verb: 'infects', hopVerb: 'spreads the virus to', style: 'magic', warn: 1.1, radius: 4.2, damage: [0.1, 0.16], hops: 2, hop: 11, falloff: 0.65, cooldown: 2.4, aim: 'any' },
    { id: 'slash', kind: 'circle', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 0.95, radius: 7.4, damage: [0.16, 0.26], cooldown: 2.1 },
  ],
  forms: [
    {
      id: 'shadow',
      name: 'Nex',
      verb: 'draws the room into shadow',
      hp: 0.55,
      speed: 3.2,
      chargeSpeed: 44,
      molt: 1.6,
      attacks: [
        { id: 'rocks', kind: 'rocks', effect: 'settle', tone: 'rock', label: 'ROCKS', verb: 'drops rocks on', style: 'ranged', warn: 1.15, radius: 4.2, damage: [0.12, 0.2], cooldown: 2 },
        { id: 'shadow', kind: 'circle', effect: 'smoke', tone: 'smoke', label: 'SHADOW', verb: 'engulfs', style: 'magic', warn: 1.35, radius: 48, damage: [0.28, 0.42], cooldown: 2.4 },
        { id: 'slash', kind: 'circle', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 0.95, radius: 7.4, damage: [0.2, 0.32], cooldown: 2 },
      ],
    },
    {
      id: 'blood',
      name: 'Nex',
      verb: 'starts to siphon',
      hp: 0.55,
      speed: 0,
      chargeSpeed: 0,
      rooted: true,
      at: [50, 34],
      molt: 1.6,
      attacks: [
        { id: 'siphon', kind: 'rain', tone: 'blood', label: 'BLOOD', verb: 'siphons', style: 'magic', warn: 1.1, phase: 6, pools: 12, poolRadius: 3.8, pool: [0.05, 0.09], damage: [0.1, 0.16], cooldown: 2.2 },
        { id: 'slash', kind: 'circle', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 0.95, radius: 8, damage: [0.22, 0.34], cooldown: 2 },
        { id: 'blood', kind: 'mark', tone: 'blood', label: 'BLOOD', verb: 'drains', style: 'magic', warn: 1.1, radius: 4.6, damage: [0.18, 0.3], cooldown: 2.1, aim: 'any' },
      ],
    },
    {
      id: 'ice',
      name: 'Nex',
      verb: 'calls the ice, then contains the room',
      hp: 0.6,
      speed: 3.6,
      chargeSpeed: 52,
      rooted: false,
      molt: 1.7,
      attacks: [
        { id: 'prison', kind: 'mark', effect: 'freeze', freeze: 3.2, tone: 'ice', label: 'ICE', verb: 'imprisons', style: 'magic', warn: 1.15, radius: 4.6, damage: [0.12, 0.2], cooldown: 2.2, aim: 'any' },
        { id: 'ice', kind: 'rocks', tone: 'ice', label: 'ICE', verb: 'drops ice on', style: 'magic', warn: 1.2, radius: 4, count: 4, damage: [0.16, 0.26], cooldown: 2.2 },
        { id: 'contain', kind: 'circle', tone: 'ice', label: 'CONTAIN', verb: 'contains', style: 'magic', warn: 1.35, radius: 22, damage: [0.3, 0.46], cooldown: 2.5 },
        { id: 'slash', kind: 'circle', tone: 'swing', label: 'SLASH', verb: 'slashes', style: 'melee', warn: 0.9, radius: 8.2, damage: [0.24, 0.36], cooldown: 1.9 },
      ],
    },
  ],
};

// Master. She swaps between the room and the shadow realm. The shadow drops pillars, then a scream
// that is safe behind them. A touch of madness pulls a spoop off the plan.
const WHISPER_REAL = [
  { id: 'orb', kind: 'mark', tone: 'orb-magic', label: 'SOUL', verb: 'hurls a soul at', style: 'magic', warn: 1.05, radius: 4.4, damage: [0.16, 0.28], cooldown: 1.9, aim: 'any' },
  { id: 'volley', kind: 'barrage', label: 'SOULS', verb: 'hurls souls at', warn: 1, radius: 4, damage: [0.14, 0.24], cooldown: 1.8,
    shots: [
      { label: 'SOUL', tone: 'orb-magic', verb: 'hurls a soul at', style: 'magic' },
      { label: 'SOUL', tone: 'orb-magic', verb: 'hurls a soul at', style: 'magic' },
    ] },
  { id: 'tentacle', kind: 'spikes', tone: 'tentacle', label: 'TENTACLE', verb: 'lashes through', style: 'magic', warn: 1.2, width: 7, count: 3, damage: [0.2, 0.32], cooldown: 2.2 },
];
const WHISPER_SHADOW = [
  { id: 'pillars', kind: 'rocks', effect: 'settle', tone: 'rock', label: 'PILLARS', verb: 'raises pillars under', style: 'magic', warn: 1.15, radius: 4.2, damage: [0.1, 0.18], cooldown: 2 },
  { id: 'scream', kind: 'circle', effect: 'smoke', tone: 'smoke', label: 'SCREAM', verb: 'screams at', style: 'magic', warn: 1.45, radius: 48, damage: [0.24, 0.38], cooldown: 2.4 },
  { id: 'sanity', kind: 'mark', effect: 'madness', mad: 4.5, label: 'SANITY', verb: 'frays', style: 'magic', warn: 1.15, radius: 4.4, damage: [0, 0], cooldown: 2.5, aim: 'any' },
];
const WHISPERER = {
  id: 'whisperer',
  name: 'The Whisperer',
  monster: 'whisperer',
  home: 'master',
  tiers: ['master'],
  rooted: true,
  at: [50, 28],
  sprite: '/assets/bosses/TheWhisperer.png',
  scene: 'is-shadow',
  face: 'left',
  hp: null,
  minHp: 120,
  maxHp: 50000,
  fightSeconds: 62,
  defence: 46,
  level: 903,
  levelAt: 125,
  radius: 4.6,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.2,
  rats: {
    name: 'Soul',
    sprite: '/assets/pets/Wisp.png',
    verb: 'touches',
    every: 14,
    first: 9,
    pack: 1,
    cap: 2,
    hp: 0.2,
    damage: [0.03, 0.05],
    speed: 4.8,
    radius: 1.4,
  },
  rotation: {
    every: 14,
    first: 16,
    molt: 1.6,
    forms: [
      { id: 'real', sprite: '/assets/bosses/TheWhisperer.png', at: [50, 28], verb: 'returns to the room', attacks: WHISPER_REAL },
      { id: 'shadow', sprite: '/assets/bosses/TheWhisperer.png', at: [50, 28], verb: 'slips into the shadow realm', attacks: WHISPER_SHADOW },
    ],
  },
  loot: [
    { name: 'Ancient essence', weight: 6, osrsId: 27616 },
    { name: 'Virtus mask', weight: 1, osrsId: 26241, rare: true },
    { name: 'Virtus robe top', weight: 1, osrsId: 26243, rare: true },
    { name: "Siren's staff", weight: 1, osrsId: 28323, rare: true },
    { name: 'Wisp', weight: 1, osrsId: 28246, rare: true },
  ],
  attacks: WHISPER_REAL,
};

// God. He holds the back wall. Rocks fall first and are the only cover from the fireball.
// A ranger shot, a mager shot, and jal-nib on the flanks.
const ZUK = {
  id: 'zuk',
  name: 'TzKal-Zuk',
  monster: 'zuk',
  home: 'god',
  tiers: ['god'],
  rooted: true,
  at: [50, 14],
  sprite: '/assets/bosses/TzKalZuk.png',
  scene: 'is-inferno',
  face: 'left',
  hp: null,
  minHp: 140,
  maxHp: 50000,
  fightSeconds: 72,
  defence: 52,
  level: 1400,
  levelAt: 140,
  radius: 6.8,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.6,
  rats: {
    name: 'Jal-Nib',
    sprite: '/assets/pets/Jal-nib-rek.png',
    verb: 'nips',
    every: 14,
    first: 8,
    pack: 1,
    cap: 3,
    hp: 0.14,
    damage: [0.03, 0.05],
    speed: 5.2,
    radius: 1.2,
  },
  loot: [
    { name: 'Tokkul', weight: 6, osrsId: 6529 },
    { name: 'Onyx', weight: 2, osrsId: 6571, rare: true },
    { name: 'Infernal cape', weight: 1, osrsId: 21295, rare: true },
    { name: 'Jal-nib-rek', weight: 1, osrsId: 21291, rare: true },
  ],
  attacks: [
    { id: 'shield', kind: 'rocks', effect: 'settle', tone: 'rock', label: 'SHIELD', verb: 'drops the shield on', style: 'ranged', warn: 1.2, radius: 4.4, damage: [0.1, 0.16], cooldown: 2 },
    { id: 'fireball', kind: 'circle', effect: 'smoke', tone: 'fire', label: 'FIREBALL', verb: 'hurls a fireball at', style: 'magic', warn: 1.6, radius: 48, damage: [0.16, 0.24], cooldown: 2.6 },
    { id: 'ranger', kind: 'mark', tone: 'lava', label: 'RANGER', verb: 'has the ranger shoot', style: 'ranged', warn: 1, radius: 4, damage: [0.18, 0.3], cooldown: 1.8, aim: 'far' },
    { id: 'mager', kind: 'mark', tone: 'orb-magic', label: 'MAGER', verb: 'has the mager blast', style: 'magic', warn: 1, radius: 4.2, damage: [0.18, 0.3], cooldown: 1.8, aim: 'any' },
    { id: 'flame', kind: 'lane', hold: true, tone: 'fire', label: 'FLAME', verb: 'breathes fire down', style: 'magic', warn: 1.15, width: 9, reach: 46, damage: [0.26, 0.4], cooldown: 2.2, aim: 'any' },
  ],
};

// Hard to elite. He walks the web and calls araxytes out of the walls all fight.
// The bite, the venom spit, and the acid splash all poison, and poison keeps ticking after the dodge.
// The web cocoons one spoop where it stands. On the last bar he enrages: faster, a cleave, and a charge.
const ARAXXOR = {
  id: 'araxxor',
  name: 'Araxxor',
  monster: 'araxxor',
  home: 'hard',
  tiers: ['hard', 'elite'],
  sprite: '/assets/bosses/Araxxor.png',
  scene: 'is-webcave',
  face: 'left',
  hp: null,
  minHp: 92,
  maxHp: 50000,
  fightSeconds: 46,
  defence: 42,
  level: 890,
  levelAt: 105,
  radius: 6.8,
  speed: 3.2,
  chargeSpeed: 48,
  opener: 3.3,
  rats: {
    name: 'Araxyte',
    sprite: '/assets/pets/Venenatis_spiderling.png',
    verb: 'bites',
    every: 10,
    first: 6,
    pack: 2,
    cap: 4,
    hp: 0.22,
    damage: [0.035, 0.055],
    speed: 4.8,
    radius: 1.4,
  },
  loot: [
    { name: 'Araxyte venom sack', weight: 6, osrsId: 29784 },
    { name: 'Coagulated venom', weight: 3, osrsId: 29781 },
    { name: 'Noxious point', weight: 1, osrsId: 29790, rare: true },
    { name: 'Noxious blade', weight: 1, osrsId: 29792, rare: true },
    { name: 'Noxious pommel', weight: 1, osrsId: 29794, rare: true },
    { name: 'Araxyte fang', weight: 1, osrsId: 29799, rare: true },
    { name: 'Nid', weight: 1, osrsId: 29836, rare: true },
  ],
  attacks: [
    { id: 'bite', kind: 'circle', tone: 'claw', label: 'BITE', verb: 'bites', style: 'melee', warn: 0.95, radius: 8.6, damage: [0.18, 0.28], poison: [0.027, 0.041], poisonFor: 6, cooldown: 2.1 },
    { id: 'spit', kind: 'mark', tone: 'poison', label: 'VENOM', verb: 'spits venom at', style: 'ranged', warn: 1.1, radius: 4.6, damage: [0.14, 0.22], poison: [0.032, 0.045], poisonFor: 7.5, cooldown: 2.1, aim: 'far' },
    { id: 'acid', kind: 'rocks', each: true, tone: 'poison', label: 'ACID', verb: 'splashes acid on', style: 'magic', warn: 1.25, radius: 4.2, damage: [0.12, 0.2], poison: [0.027, 0.041], poisonFor: 6, cooldown: 2.4 },
    { id: 'web', kind: 'mark', effect: 'freeze', freeze: 2.8, tone: 'web', label: 'WEB', verb: 'cocoons', style: 'magic', warn: 1.15, radius: 4.4, damage: [0.08, 0.14], cooldown: 2.4, aim: 'any' },
  ],
  forms: [
    {
      id: 'enraged',
      name: 'Araxxor',
      verb: 'enrages',
      hp: 0.3,
      speed: 4.2,
      chargeSpeed: 60,
      molt: 1.4,
      attacks: [
        { id: 'cleave', kind: 'cone', tone: 'swing', label: 'CLEAVE', verb: 'cleaves', style: 'melee', warn: 1.2, spin: 0.4, radius: 15, arc: 55, damage: [0.28, 0.4], cooldown: 2.3 },
        { id: 'bite', kind: 'circle', tone: 'claw', label: 'BITE', verb: 'bites', style: 'melee', warn: 0.85, radius: 8.8, damage: [0.2, 0.3], poison: [0.032, 0.045], poisonFor: 6, cooldown: 1.8 },
        { id: 'rush', kind: 'lane', label: 'CHARGE', verb: 'charges through', style: 'melee', warn: 1, width: 9, reach: 34, damage: [0.24, 0.36], cooldown: 2.1, aim: 'any' },
        { id: 'spit', kind: 'mark', tone: 'poison', label: 'VENOM', verb: 'spits venom at', style: 'ranged', warn: 1, radius: 4.6, damage: [0.16, 0.24], poison: [0.036, 0.05], poisonFor: 7.5, cooldown: 1.9, aim: 'far' },
      ],
    },
  ],
};

// Elite to master. He trades fire for shadow and back. Fire drops a meteor on every spoop,
// breathes down a lane, and throws a three-shot volley. Shadow opens with falling rubble, and the
// rubble is the only cover from the shadow crash that follows. Stay out of his slam.
const YAMA_FIRE = [
  { id: 'meteor', kind: 'rocks', each: true, tone: 'fire', label: 'METEOR', verb: 'drops a meteor on', style: 'ranged', warn: 1.2, radius: 4.4, damage: [0.131, 0.213], cooldown: 2.1 },
  { id: 'flame', kind: 'lane', hold: true, tone: 'fire', label: 'FLAME', verb: 'breathes fire down', style: 'ranged', warn: 1.1, width: 9, reach: 44, damage: [0.197, 0.312], cooldown: 2.1, aim: 'any' },
  { id: 'volley', kind: 'barrage', label: 'FIRE', verb: 'hurls fire at', warn: 1, radius: 4.2, damage: [0.131, 0.23], cooldown: 1.85,
    shots: [
      { label: 'FIRE', tone: 'fire', verb: 'hurls fire at', style: 'ranged' },
      { label: 'FIRE', tone: 'fire', verb: 'hurls fire at', style: 'ranged' },
      { label: 'FIRE', tone: 'fire', verb: 'hurls fire at', style: 'ranged' },
    ] },
];
const YAMA_SHADOW = [
  { id: 'rubble', kind: 'rocks', effect: 'settle', tone: 'rock', label: 'RUBBLE', verb: 'brings rubble down on', style: 'magic', warn: 1.15, radius: 4.2, damage: [0.082, 0.148], cooldown: 2 },
  { id: 'volley', kind: 'barrage', label: 'SHADOW', verb: 'hurls shadow at', warn: 1, radius: 4.2, damage: [0.131, 0.23], cooldown: 1.85,
    shots: [
      { label: 'SHADOW', tone: 'orb-magic', verb: 'hurls shadow at', style: 'magic' },
      { label: 'SHADOW', tone: 'orb-magic', verb: 'hurls shadow at', style: 'magic' },
      { label: 'SHADOW', tone: 'orb-magic', verb: 'hurls shadow at', style: 'magic' },
    ] },
  { id: 'crash', kind: 'circle', effect: 'smoke', tone: 'smoke', label: 'SHADOW CRASH', verb: 'crashes shadow onto', style: 'magic', warn: 1.4, radius: 48, damage: [0.23, 0.344], cooldown: 2.4 },
  { id: 'slam', kind: 'circle', tone: 'swing', label: 'SLAM', verb: 'slams', style: 'melee', warn: 0.9, radius: 10, damage: [0.197, 0.295], cooldown: 2 },
];
const YAMA = {
  id: 'yama',
  name: 'Yama',
  monster: 'yama',
  home: 'elite',
  tiers: ['elite', 'master'],
  rooted: true,
  at: [50, 22],
  sprite: '/assets/bosses/Yama.png',
  scene: 'is-chasm',
  face: 'left',
  hp: null,
  minHp: 120,
  maxHp: 50000,
  fightSeconds: 56,
  defence: 48,
  level: 1238,
  levelAt: 115,
  radius: 6.4,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  rotation: {
    every: 13,
    first: 13,
    molt: 1.5,
    forms: [
      { id: 'shadow', sprite: '/assets/bosses/Yama.png', at: [50, 22], verb: 'turns to shadow', attacks: YAMA_SHADOW },
      { id: 'fire', sprite: '/assets/bosses/Yama.png', at: [50, 22], verb: 'turns to fire', attacks: YAMA_FIRE },
    ],
  },
  loot: [
    { name: 'Oathplate shards', weight: 6, osrsId: 30765 },
    { name: 'Barrel of demonic tallow (full)', weight: 3, osrsId: 30795 },
    { name: 'Oathplate helm', weight: 1, osrsId: 30750, rare: true },
    { name: 'Oathplate chest', weight: 1, osrsId: 30753, rare: true },
    { name: 'Oathplate legs', weight: 1, osrsId: 30756, rare: true },
    { name: 'Soulflame horn', weight: 1, osrsId: 30759, rare: true },
    { name: 'Yami', weight: 1, osrsId: 30888, rare: true },
  ],
  attacks: YAMA_FIRE,
};

// Elite to master. The Delve. Every bar is a level deeper, and each level hits harder and swings faster.
// He smashes up close, fires a mixed volley, and burrows to erupt under a spoop. The cave starts
// dropping rocks at delve 2. Delve 3 spits acid until the floor is covered. Delve 4 is all of it.
const DOOM = {
  id: 'doom',
  name: 'Doom of Mokhaiotl',
  monster: 'doom',
  home: 'elite',
  tiers: ['elite', 'master'],
  sprite: '/assets/bosses/DoomofMokhaiotl.png',
  scene: 'is-delve',
  face: 'left',
  hp: null,
  minHp: 110,
  maxHp: 50000,
  fightSeconds: 25,
  defence: 46,
  level: 658,
  levelAt: 115,
  radius: 6,
  speed: 3.4,
  chargeSpeed: 50,
  opener: 3.2,
  loot: [
    { name: 'Demon tear', weight: 6, osrsId: 31111 },
    { name: 'Mokhaiotl cloth', weight: 1, osrsId: 31109, rare: true },
    { name: 'Dom', weight: 1, osrsId: 31130, rare: true },
  ],
  attacks: [
    { id: 'smash', kind: 'circle', tone: 'claw', label: 'SMASH', verb: 'smashes', style: 'melee', warn: 1, radius: 8.6, damage: [0.158, 0.246], cooldown: 2.2 },
    { id: 'volley', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 1.05, radius: 4.2, damage: [0.123, 0.211], cooldown: 2,
      shots: [
        { label: 'RANGE', tone: 'spike', verb: 'fires a spike at', style: 'ranged' },
        { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
      ] },
    { id: 'burrow', kind: 'burrow', label: 'DIG', verb: 'erupts under', style: 'melee', warn: 1.2, radius: 8.6, damage: [0.229, 0.352], cooldown: 2.4, aim: 'any' },
  ],
  forms: [
    {
      id: 'delve2',
      name: 'Doom of Mokhaiotl',
      verb: 'digs down to delve 2',
      hp: 0.75,
      speed: 3.6,
      chargeSpeed: 54,
      molt: 1.6,
      attacks: [
        { id: 'smash', kind: 'circle', tone: 'claw', label: 'SMASH', verb: 'smashes', style: 'melee', warn: 0.95, radius: 8.8, damage: [0.176, 0.264], cooldown: 2.1 },
        { id: 'rocks', kind: 'rocks', tone: 'rock', label: 'ROCKS', verb: 'drops rocks on', style: 'ranged', warn: 1.25, radius: 4, count: 5, damage: [0.123, 0.211], cooldown: 2.3 },
        { id: 'volley', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 1, radius: 4.2, damage: [0.141, 0.229], cooldown: 1.9,
          shots: [
            { label: 'RANGE', tone: 'spike', verb: 'fires a spike at', style: 'ranged' },
            { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
            { label: 'MELEE', tone: 'orb-melee', verb: 'flings a rock at', style: 'melee' },
          ] },
        { id: 'burrow', kind: 'burrow', label: 'DIG', verb: 'erupts under', style: 'melee', warn: 1.15, radius: 9, damage: [0.246, 0.37], cooldown: 2.3, aim: 'any' },
      ],
    },
    {
      id: 'delve3',
      name: 'Doom of Mokhaiotl',
      verb: 'digs down to delve 3',
      hp: 0.8,
      speed: 3.8,
      chargeSpeed: 56,
      molt: 1.6,
      attacks: [
        { id: 'smash', kind: 'circle', tone: 'claw', label: 'SMASH', verb: 'smashes', style: 'melee', warn: 0.9, radius: 9, damage: [0.194, 0.282], cooldown: 2 },
        { id: 'acid', kind: 'acid', tone: 'acid', label: 'ACID', verb: 'spits acid at', style: 'ranged', warn: 1, phase: 6, every: 0.6, pools: 12, poolRadius: 3.2, radius: 3.4, damage: [0.088, 0.141], pool: [0.026, 0.053], cooldown: 2.4 },
        { id: 'volley', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 0.95, radius: 4.2, damage: [0.158, 0.246], cooldown: 1.85,
          shots: [
            { label: 'RANGE', tone: 'spike', verb: 'fires a spike at', style: 'ranged' },
            { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
            { label: 'MELEE', tone: 'orb-melee', verb: 'flings a rock at', style: 'melee' },
          ] },
        { id: 'burrow', kind: 'burrow', label: 'DIG', verb: 'erupts under', style: 'melee', warn: 1.1, radius: 9.2, damage: [0.264, 0.387], cooldown: 2.2, aim: 'any' },
      ],
    },
    {
      id: 'delve4',
      name: 'Doom of Mokhaiotl',
      verb: 'digs to the bottom of the Delve',
      hp: 0.85,
      speed: 4,
      chargeSpeed: 60,
      molt: 1.8,
      attacks: [
        { id: 'smash', kind: 'circle', tone: 'claw', label: 'SMASH', verb: 'smashes', style: 'melee', warn: 0.85, radius: 9.4, damage: [0.211, 0.317], cooldown: 1.9 },
        { id: 'rocks', kind: 'rocks', tone: 'rock', label: 'ROCKS', verb: 'drops rocks on', style: 'ranged', warn: 1.15, radius: 4.2, count: 6, damage: [0.141, 0.229], cooldown: 2.1 },
        { id: 'burrow', kind: 'burrow', label: 'DIG', verb: 'erupts under', style: 'melee', warn: 1.05, radius: 9.6, damage: [0.282, 0.405], cooldown: 2.1, aim: 'any' },
        { id: 'acid', kind: 'acid', tone: 'acid', label: 'ACID', verb: 'spits acid at', style: 'ranged', warn: 0.95, phase: 6, every: 0.5, pools: 14, poolRadius: 3.3, radius: 3.4, damage: [0.106, 0.158], pool: [0.031, 0.057], cooldown: 2.3 },
        { id: 'volley', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 0.9, radius: 4.4, damage: [0.176, 0.264], cooldown: 1.8,
          shots: [
            { label: 'RANGE', tone: 'spike', verb: 'fires a spike at', style: 'ranged' },
            { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
            { label: 'MELEE', tone: 'orb-melee', verb: 'flings a rock at', style: 'melee' },
            { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a magic orb at', style: 'magic' },
          ] },
      ],
    },
  ],
};

// Master. The last wave of the Fortis Colosseum. Spear and shield to start: a thrust down a lane,
// a shield bash, and a sweep that spins before it locks. Every bar he loses adds a trick. Then comes
// the triple strike, then a grapple that pins a spoop, and last the lasers, where only the gaps are safe.
const SOL_TRIPLE = { id: 'triple', kind: 'barrage', label: 'TRIPLE', verb: 'strikes', warn: 0.95, radius: 4.4, damage: [0.281, 0.437], cooldown: 1.67,
  shots: [
    { label: 'SPEAR', tone: 'swing', verb: 'strikes', style: 'melee' },
    { label: 'SPEAR', tone: 'swing', verb: 'strikes', style: 'melee' },
    { label: 'SPEAR', tone: 'swing', verb: 'strikes', style: 'melee' },
  ] };
const SOL_GRAPPLE = { id: 'grapple', kind: 'mark', effect: 'freeze', freeze: 2.4, tone: 'swing', label: 'GRAPPLE', verb: 'grapples', style: 'melee', warn: 1.05, radius: 4.4, damage: [0.312, 0.468], cooldown: 1.94, aim: 'any' };
const SOL_SWEEP = { id: 'sweep', kind: 'cone', tone: 'swing', label: 'SWEEP', verb: 'sweeps his spear across', style: 'melee', warn: 1.3, spin: 0.45, radius: 16, arc: 60, damage: [0.406, 0.593], cooldown: 2.11 };
const SOL_SHIELD = { id: 'shield', kind: 'circle', tone: 'swing', label: 'SHIELD', verb: 'bashes', style: 'melee', warn: 0.95, radius: 9, damage: [0.343, 0.53], cooldown: 1.76 };
const SOL_SPEAR = { id: 'spear', kind: 'lane', hold: true, tone: 'spike', label: 'SPEAR', verb: 'thrusts his spear through', style: 'melee', warn: 1, width: 7, reach: 30, damage: [0.374, 0.562], cooldown: 1.85, aim: 'any' };
const SOL = {
  id: 'sol',
  name: 'Sol Heredit',
  monster: 'sol',
  home: 'master',
  tiers: ['master'],
  sprite: '/assets/bosses/SolHeredit.png',
  scene: 'is-fortis',
  face: 'left',
  hp: null,
  minHp: 130,
  maxHp: 50000,
  fightSeconds: 40,
  defence: 50,
  level: 1563,
  levelAt: 125,
  radius: 4.4,
  speed: 3.6,
  chargeSpeed: 56,
  opener: 3.4,
  loot: [
    { name: 'Sunfire splinters', weight: 6, osrsId: 28924 },
    { name: 'Echo crystal', weight: 2, osrsId: 28942 },
    { name: 'Sunfire fanatic helm', weight: 1, osrsId: 28933, rare: true },
    { name: 'Sunfire fanatic cuirass', weight: 1, osrsId: 28936, rare: true },
    { name: 'Sunfire fanatic chausses', weight: 1, osrsId: 28939, rare: true },
    { name: 'Smol heredit', weight: 1, osrsId: 28960, rare: true },
  ],
  attacks: [SOL_SPEAR, SOL_SHIELD, SOL_SWEEP],
  forms: [
    {
      id: 'triple',
      name: 'Sol Heredit',
      verb: 'quickens his spear',
      hp: 0.6,
      speed: 3.8,
      chargeSpeed: 60,
      molt: 1.4,
      attacks: [SOL_TRIPLE, SOL_SHIELD, SOL_SPEAR, SOL_SWEEP],
    },
    {
      id: 'grapple',
      name: 'Sol Heredit',
      verb: 'reaches for the nearest spoop',
      hp: 0.6,
      speed: 4,
      chargeSpeed: 62,
      molt: 1.4,
      attacks: [SOL_GRAPPLE, SOL_TRIPLE, SOL_SWEEP, SOL_SHIELD],
    },
    {
      id: 'laststand',
      name: 'Sol Heredit',
      verb: 'makes his last stand',
      hp: 0.55,
      speed: 4.2,
      chargeSpeed: 66,
      molt: 1.8,
      attacks: [
        { id: 'lasers', kind: 'spikes', fill: true, tone: 'shock', label: 'LASERS', verb: 'sweeps lasers over', style: 'magic', warn: 1.9, damage: [0.468, 0.686], cooldown: 2.11 },
        SOL_TRIPLE,
        SOL_GRAPPLE,
        SOL_SWEEP,
      ],
    },
  ],
};

// Season finale. These stay out of RAID_BOSSES so nightly raids never draw them.
const ZAMORAK = {
  id: 'zamorak',
  name: 'Zamorak',
  monster: 'zamorak',
  home: 'domain',
  tiers: ['domain'],
  rooted: true,
  at: [50, 16],
  sprite: '/assets/bosses/Zamorak.png',
  scene: 'is-chasm',
  face: 'left',
  hp: null,
  minHp: 140,
  maxHp: 50000,
  fightSeconds: 48,
  defence: 42,
  level: 980,
  levelAt: 112,
  radius: 5.6,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  loot: [{ name: 'Ashes', weight: 1, osrsId: 592 }],
  attacks: [
    { id: 'orb', kind: 'mark', tone: 'orb-magic', label: 'MAGIC', verb: 'hurls a spell at', style: 'magic', warn: 1.15, radius: 4.0, damage: [0.09, 0.15], cooldown: 2.0, aim: 'any' },
    { id: 'shadow', kind: 'circle', tone: 'shadow', label: 'SHADOW', verb: 'opens a shadow under', style: 'magic', warn: 1.35, radius: 8.4, damage: [0.1, 0.16], cooldown: 2.5 },
    { id: 'blood', kind: 'lane', hold: true, tone: 'blood', label: 'BLOOD', verb: 'cuts a blood line through', style: 'magic', warn: 1.25, width: 7.2, reach: 44, damage: [0.12, 0.2], cooldown: 2.4, aim: 'any' },
    { id: 'barrage', kind: 'barrage', label: 'BARRAGE', verb: 'blasts', warn: 1.1, radius: 3.6, damage: [0.08, 0.14], cooldown: 2.1,
      shots: [
        { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a spell at', style: 'magic' },
        { label: 'MAGIC', tone: 'discord-magic', verb: 'hurls a spell at', style: 'magic' },
        { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a spell at', style: 'magic' },
      ] },
  ],
};

const ARMADYL = {
  id: 'armadyl',
  name: 'Armadyl',
  monster: 'armadyl',
  home: 'domain',
  tiers: ['domain'],
  rooted: true,
  at: [50, 16],
  sprite: '/assets/bosses/Armadyl.png',
  scene: 'is-eyrie',
  face: 'left',
  hp: null,
  minHp: 140,
  maxHp: 50000,
  fightSeconds: 48,
  defence: 42,
  level: 980,
  levelAt: 112,
  radius: 5.4,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.4,
  loot: [{ name: 'Ashes', weight: 1, osrsId: 592 }],
  attacks: [
    { id: 'shot', kind: 'mark', tone: 'bolt', label: 'RANGE', verb: 'fires at', style: 'ranged', warn: 1.15, radius: 4.0, damage: [0.09, 0.15], cooldown: 2.0, aim: 'far' },
    { id: 'storm', kind: 'rocks', tone: 'shock', label: 'TORNADO', verb: 'drops a tornado on', style: 'ranged', warn: 1.3, radius: 3.8, count: 3, damage: [0.08, 0.14], cooldown: 2.5 },
    { id: 'wind', kind: 'circle', tone: 'wave', label: 'WIND', verb: 'blasts', style: 'ranged', warn: 1.35, radius: 9, damage: [0.1, 0.16], cooldown: 2.5 },
    { id: 'volley', kind: 'barrage', label: 'VOLLEY', verb: 'fires at', warn: 1.1, radius: 3.6, damage: [0.08, 0.14], cooldown: 2.05,
      shots: [
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
      ] },
  ],
};

const BANDOS = {
  id: 'bandos',
  name: 'Bandos',
  monster: 'bandos',
  home: 'domain',
  tiers: ['domain'],
  sprite: '/assets/bosses/Bandos.png',
  scene: 'is-fortis',
  face: 'left',
  hp: null,
  minHp: 150,
  maxHp: 50000,
  fightSeconds: 50,
  defence: 44,
  level: 1040,
  levelAt: 112,
  radius: 6.2,
  speed: 3.0,
  chargeSpeed: 44,
  opener: 3.4,
  loot: [{ name: 'Ashes', weight: 1, osrsId: 592 }],
  attacks: [
    { id: 'smash', kind: 'circle', tone: 'claw', label: 'SMASH', verb: 'smashes', style: 'melee', warn: 1.15, radius: 8.2, damage: [0.1, 0.17], cooldown: 2.3 },
    { id: 'stomp', kind: 'circle', tone: 'swing', label: 'STOMP', verb: 'stomps', style: 'melee', warn: 1.3, radius: 10, damage: [0.1, 0.16], cooldown: 2.6 },
    { id: 'charge', kind: 'lane', hold: true, tone: 'swipe', label: 'CHARGE', verb: 'charges', style: 'melee', warn: 1.2, width: 8, reach: 42, damage: [0.13, 0.21], cooldown: 2.5, aim: 'any' },
    { id: 'rocks', kind: 'rocks', tone: 'rock', label: 'ROCKS', verb: 'hurls rocks at', style: 'melee', warn: 1.3, radius: 4.0, count: 3, damage: [0.08, 0.14], cooldown: 2.4 },
  ],
};

const GUTHIX = {
  id: 'guthix',
  name: 'Guthix',
  monster: 'guthix',
  home: 'domain',
  tiers: ['domain'],
  rooted: true,
  at: [50, 18],
  sprite: '/assets/bosses/Guthix.png',
  scene: 'is-garden',
  face: 'left',
  hp: null,
  minHp: 120,
  maxHp: 50000,
  fightSeconds: 50,
  defence: 44,
  level: 1100,
  levelAt: 112,
  radius: 5.2,
  speed: 0,
  chargeSpeed: 0,
  opener: 3.6,
  loot: [{ name: 'Ashes', weight: 1, osrsId: 592 }],
  attacks: [
    { id: 'nature', kind: 'circle', tone: 'moss', label: 'NATURE', verb: 'calls the earth under', style: 'magic', warn: 1.35, radius: 8.2, damage: [0.1, 0.16], cooldown: 2.5 },
    { id: 'balance', kind: 'barrage', label: 'BALANCE', verb: 'strikes', warn: 1.2, radius: 3.5, damage: [0.09, 0.15], cooldown: 2.2,
      shots: [
        { label: 'MAGIC', tone: 'orb-magic', verb: 'hurls a spell at', style: 'magic' },
        { label: 'RANGE', tone: 'bolt', verb: 'fires at', style: 'ranged' },
        { label: 'MELEE', tone: 'orb-melee', verb: 'strikes', style: 'melee' },
      ] },
    { id: 'vine', kind: 'mark', tone: 'poison', label: 'VINE', verb: 'snares', style: 'magic', warn: 1.25, radius: 4.0, damage: [0.09, 0.15], cooldown: 2.2, aim: 'any' },
    { id: 'stone', kind: 'rocks', tone: 'rock', label: 'STONE', verb: 'drops stone on', style: 'melee', warn: 1.4, radius: 3.6, count: 3, damage: [0.08, 0.14], cooldown: 2.6 },
    { id: 'wake', kind: 'lane', hold: true, tone: 'wave', label: 'WAKE', verb: 'splits the ground toward', style: 'ranged', warn: 1.3, width: 7, reach: 44, damage: [0.12, 0.19], cooldown: 2.6, aim: 'any' },
  ],
};

const DOMAIN_BOSSES = {
  zamorak: ZAMORAK,
  armadyl: ARMADYL,
  bandos: BANDOS,
  guthix: GUTHIX,
};

const RAID_BOSSES = {
  brutus: BRUTUS,
  mole: MOLE,
  scurrius: SCURRIUS,
  elvarg: ELVARG,
  chaos: CHAOS,
  leviathan: LEVIATHAN,
  obor: OBOR,
  vorkath: VORKATH,
  bryophyta: BRYOPHYTA,
  kbd: KBD,
  kq: KQ,
  sarachnis: SARACHNIS,
  grotesque: GUARDIANS,
  skotizo: SKOTIZO,
  crazy: CRAZY,
  zulrah: ZULRAH,
  bloodmoon: BLOOD_MOON,
  sire: SIRE,
  muspah: MUSPAH,
  barrows: BARROWS,
  chicken: CHICKEN,
  hespori: HESPORI,
  kraken: KRAKEN,
  hydra: HYDRA,
  kree: KREE,
  nex: NEX,
  whisperer: WHISPERER,
  zuk: ZUK,
  araxxor: ARAXXOR,
  yama: YAMA,
  doom: DOOM,
  sol: SOL,
};

function bossPlace(id) {
  const src = RAID_BOSSES[id];
  return (src && src.scene) || id;
}

// Prefer a boss whose home tier is the slot, in a place the lineup has not used yet.
function drawOpenBoss(roll, tier, used, places) {
  const fits = (id) => !used.has(id) && (RAID_BOSSES[id].tiers || []).includes(tier);
  const openPlace = (id) => !places.has(bossPlace(id));
  const home = (id) => RAID_BOSSES[id].home === tier;
  let pool = Object.keys(RAID_BOSSES).filter((id) => fits(id) && openPlace(id) && home(id));
  if (!pool.length) pool = Object.keys(RAID_BOSSES).filter((id) => fits(id) && openPlace(id));
  if (!pool.length) pool = Object.keys(RAID_BOSSES).filter(fits);
  if (!pool.length) return null;
  return pool[Math.floor(roll() * pool.length)];
}

// A fixed lineup runs its rooms in order. A boss room with a tier and no boss draws an
// unused boss at that tier, in a new place when it can, with that boss's adds in front of it.
// A room's except list is never drawn.
function fixedTonight(roll, fixed) {
  const used = new Set(fixed.filter((room) => room.kind === 'boss' && room.boss).map((room) => room.boss));
  fixed.forEach((room) => (room.except || []).forEach((id) => used.add(id)));
  const places = new Set([...used].map(bossPlace));
  const rooms = [];
  for (const room of fixed) {
    if (room.kind !== 'boss' || room.boss) {
      rooms.push(Object.assign({}, room));
      continue;
    }
    const boss = drawOpenBoss(roll, room.tier, used, places);
    if (!boss) continue;
    used.add(boss);
    places.add(bossPlace(boss));
    if (RAID_BOSSES[boss].adds && SWARMS[RAID_BOSSES[boss].adds]) rooms.push({ kind: RAID_BOSSES[boss].adds });
    rooms.push({ kind: 'boss', boss, tier: room.tier });
  }
  return rooms;
}

function pickWeighted(roll, weights, keys) {
  const open = keys || Object.keys(weights).filter((id) => weights[id] > 0);
  const total = open.reduce((sum, id) => sum + weights[id], 0);
  let pick = roll() * total;
  return open.find((id) => (pick -= weights[id]) < 0) || open[open.length - 1];
}

function freeBosses(used, tier) {
  return Object.keys(RAID_BOSSES).filter((id) => !used.has(id) && (RAID_BOSSES[id].tiers || []).includes(tier));
}

// An unused boss at one of the slot's tiers. Strict gives up when none fits.
// Otherwise it takes any unused boss, at whichever of its tiers sits nearest the slot.
function drawBoss(roll, slot, used, strict) {
  const open = Object.keys(slot).filter((tier) => slot[tier] > 0 && freeBosses(used, tier).length);
  let boss = null;
  let tier = null;
  if (open.length) {
    tier = pickWeighted(roll, slot, open);
    // A boss that fits many tiers is in many pools, so it weighs less in each to keep its share even.
    const pool = freeBosses(used, tier);
    const weights = {};
    pool.forEach((id) => { weights[id] = 1 / (RAID_BOSSES[id].tiers || [tier]).length; });
    boss = pickWeighted(roll, weights, pool);
  } else {
    if (strict) return null;
    const want = Math.min(...Object.keys(slot).map((id) => TIER_ORDER.indexOf(id)));
    const spare = Object.keys(RAID_BOSSES).filter((id) => !used.has(id));
    if (!spare.length) return null;
    boss = spare[Math.floor(roll() * spare.length)];
    const tiers = RAID_BOSSES[boss].tiers || [RAID_BOSSES[boss].home || 'medium'];
    tier = tiers.slice().sort((a, b) => Math.abs(TIER_ORDER.indexOf(a) - want) - Math.abs(TIER_ORDER.indexOf(b) - want))[0];
  }
  used.add(boss);
  const node = { kind: 'boss', boss, tier };
  const adds = RAID_BOSSES[boss].adds;
  if (adds && SWARMS[adds]) node.adds = adds;
  return node;
}

function drawSwarm(roll, slot, used) {
  const all = Object.keys(SWARMS);
  const fresh = all.filter((id) => !used.has(id));
  const pool = fresh.length ? fresh : all;
  const swarm = pool[Math.floor(roll() * pool.length)];
  used.add(swarm);
  return { kind: 'swarm', swarm, tier: pickWeighted(roll, slot) };
}

// Edges between two layers never cross: a staircase from the top pair to the bottom pair,
// so every node has a way in and a way out. A node with two ways out is a fork.
function linkLayers(from, to, roll) {
  let i = 0;
  let j = 0;
  from[0].next.push(to[0].id);
  while (i < from.length - 1 || j < to.length - 1) {
    if (i === from.length - 1) j += 1;
    else if (j === to.length - 1) i += 1;
    else {
      const r = roll();
      // Prefer a single step. That leaves the other side for the next pass, so more nodes
      // grow a second way out and the roads fork instead of running in parallel.
      if (r < 0.44) i += 1;
      else if (r < 0.88) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
    if (!from[i].next.includes(to[j].id)) from[i].next.push(to[j].id);
  }
}

function dressNode(node) {
  if (node.kind === 'boss') {
    const src = RAID_BOSSES[node.boss];
    node.name = src.name;
    node.sprite = src.sprite;
    if (node.boss === 'barrows') {
      node.name = BARROWS_NAMES[node.tier] || src.name;
      node.note = node.tier === 'easy'
        ? 'Two brothers. Their gear, and maybe the dragon chest.'
        : 'Their armor is guaranteed.';
    }
  } else if (node.kind === 'swarm') {
    const src = SWARMS[node.swarm];
    node.name = src.name;
    node.sprite = src.sprite;
  } else if (node.kind === 'rest') {
    node.name = 'Camp';
    node.icon = CAMP_ICON;
  } else if (node.kind === 'treasure') {
    node.name = 'Treasure';
    node.icon = TREASURE_ICON;
  } else if (node.kind === 'altar') {
    node.name = 'Altar';
    node.icon = ALTAR_ICON;
  } else if (node.kind === 'grave') {
    node.name = 'Gravestone';
    node.icon = GRAVE_ICON;
  } else if (node.kind === 'gear') {
    const chest = gearChestForLayer(node.layer);
    node.name = chest.name;
    node.icon = chest.osrsId;
    node.chest = chest.id;
  }
  if (node.tier) node.tierName = raidTier(node.tier).name;
  return node;
}

// Coordinates are in the map's 100 by 64 box. Layers run left to right.
function placeLayers(layers, roll) {
  const nodes = [];
  const span = Math.max(1, layers.length - 1);
  layers.forEach((layer, L) => {
    const x = 8 + (L / span) * 84;
    layer.forEach((node, k) => {
      const y = layer.length === 1
        ? 32 + (roll() * 6 - 3)
        : 12 + ((k + 0.5) / layer.length) * 40 + (roll() * 4 - 2);
      node.id = 'n' + nodes.length;
      node.layer = L;
      node.x = Math.round(x * 10) / 10;
      node.y = Math.round(Math.max(9, Math.min(55, y)) * 10) / 10;
      node.next = [];
      nodes.push(dressNode(node));
    });
  });
  for (let L = 0; L < layers.length - 1; L++) linkLayers(layers[L], layers[L + 1], roll);
  return { nodes, layers: layers.length };
}

// A fixed lineup is a straight path. Swarm rooms stay their own node.
// It gets the camp after its second boss unless it lists one itself.
function fixedMap(rooms, roll) {
  const layers = [];
  const hasCamp = rooms.some((room) => room.kind === 'rest');
  let bosses = 0;
  for (const room of rooms) {
    if (room.kind === 'boss') {
      layers.push([{ kind: 'boss', boss: room.boss, tier: room.tier || RAID_BOSSES[room.boss].home || 'medium' }]);
      bosses += 1;
      if (bosses === 2 && !hasCamp) layers.push([{ kind: 'rest' }]);
    } else if (room.kind === 'rest' || room.kind === 'treasure' || room.kind === 'altar' || room.kind === 'grave' || room.kind === 'gear') {
      layers.push([{ kind: room.kind }]);
    } else if (SWARMS[room.kind]) {
      layers.push([{ kind: 'swarm', swarm: room.kind, tier: room.tier || '' }]);
    }
  }
  return placeLayers(layers, roll);
}

function pinnedBoss(spec) {
  const src = RAID_BOSSES[spec.boss];
  const node = { kind: 'boss', boss: spec.boss, tier: spec.tier || src.home || 'medium', pinned: true };
  if (src.adds && SWARMS[src.adds]) node.adds = src.adds;
  return node;
}

// A must-have boss goes in a random layer that rolls one of its tiers, at that layer's top
// tier so the climb still holds. One too tough for any of them sits right before the finale.
function placeBoss(spec, layers, roll) {
  const src = RAID_BOSSES[spec.boss];
  const tiers = spec.tier ? [spec.tier] : (src.tiers || [src.home]);
  const fits = layers.filter((row) => tiers.some((tier) => row.slot[tier] > 0));
  const target = fits.length ? fits[Math.floor(roll() * fits.length)] : layers[layers.length - 1];
  if (!target) return;
  const tier = spec.tier || tiers.filter((tier) => target.slot[tier] > 0).pop() || src.home;
  const spots = target.nodes.map((node, i) => i).filter((i) => !target.nodes[i].pinned);
  if (!spots.length) return;
  target.nodes[spots[Math.floor(roll() * spots.length)]] = pinnedBoss({ boss: spec.boss, tier });
}

// rng must be the night's seeded roll, so the lobby name and the raid draw the same map.
// fixed is a list of rooms for a straight path, or { start, finale, include, except, depth }
// to pin bosses, keep the except list off the map, and force two or three middle layers.
function rollRaidMap(rng, fixed) {
  const roll = typeof rng === 'function' ? rng : Math.random;
  if (Array.isArray(fixed) && fixed.length) return fixedMap(fixedTonight(roll, fixed), roll);
  const plan = fixed && typeof fixed === 'object' ? fixed : {};
  const pins = [plan.start, plan.finale].concat(plan.include || []).filter((spec) => spec && RAID_BOSSES[spec.boss]);
  const used = new Set(pins.map((spec) => spec.boss));
  (Array.isArray(plan.except) ? plan.except : []).forEach((id) => used.add(id));
  const swarmsUsed = new Set();
  const start = plan.start && RAID_BOSSES[plan.start.boss] ? pinnedBoss(plan.start) : drawBoss(roll, MAP_START, used, false);
  const fork = [];
  for (let n = 0; n < FORK_BOSSES; n++) {
    const boss = drawBoss(roll, MAP_FORK, used, false);
    if (boss) fork.push(boss);
  }
  const finale = plan.finale && RAID_BOSSES[plan.finale.boss] ? pinnedBoss(plan.finale) : drawBoss(roll, MAP_FINALE, used, false);
  // bosses: 4 is a shorter map with exactly four on any path: start, the fork, a choice of bosses
  // after camp, and the finale, with a side room (treasure or a swarm) before the finale.
  const four = plan.bosses === 4;
  const depth = four ? 1 : (plan.depth === 1 || plan.depth === 2 || plan.depth === 3) ? plan.depth : roll() < 0.55 ? 2 : 3;
  const counts = { treasure: 0, altar: 0, grave: 0, gear: 0 };
  // Two different quiet rooms after the opening boss, so the road splits before the boss fork.
  const quiet = { altar: 36, gear: 44, grave: 20 };
  const earlyA = pickWeighted(roll, quiet);
  const earlyRest = Object.assign({}, quiet);
  earlyRest[earlyA] = 0;
  const earlyB = pickWeighted(roll, earlyRest);
  counts[earlyA] += 1;
  counts[earlyB] += 1;
  const middle = MAP_MIDDLE[depth].map((slot) => {
    if (four) {
      const size = roll() < 0.35 ? 3 : 2;
      return Array.from({ length: size }, () => drawBoss(roll, slot, used, false)).filter(Boolean);
    }
    const size = roll() < 0.35 ? 4 : 3;
    const layer = [];
    for (let i = 0; i < size; i++) {
      const kinds = Object.assign({}, MIDDLE_KINDS);
      Object.keys(EVENT_CAPS).forEach((id) => {
        if (counts[id] >= EVENT_CAPS[id] || layer.some((node) => node.kind === id)) kinds[id] = 0;
      });
      const kind = pickWeighted(roll, kinds);
      if (kind === 'boss') {
        const boss = drawBoss(roll, slot, used, true);
        if (boss) layer.push(boss);
        else layer.push(drawSwarm(roll, slot, swarmsUsed));
      } else if (EVENT_CAPS[kind]) {
        counts[kind] += 1;
        layer.push({ kind });
      } else layer.push(drawSwarm(roll, slot, swarmsUsed));
    }
    if (!layer.some((node) => node.kind === 'boss')) {
      const boss = drawBoss(roll, slot, used, true);
      const spot = layer.findIndex((node) => node.kind === 'swarm');
      if (boss && spot >= 0) layer[spot] = boss;
    }
    return layer;
  });
  const slots = [{ slot: MAP_FORK, nodes: fork }].concat(middle.map((nodes, i) => ({ slot: MAP_MIDDLE[depth][i], nodes })));
  (plan.include || []).filter((spec) => spec && RAID_BOSSES[spec.boss]).forEach((spec) => placeBoss(spec, slots, roll));
  const side = four ? [[{ kind: 'treasure' }, drawSwarm(roll, MAP_MIDDLE[2][1], swarmsUsed)]] : [];
  const layers = [[start], [{ kind: earlyA }, { kind: earlyB }], fork, [{ kind: 'rest' }]].concat(middle, side, [[finale]]).filter((layer) => layer.length && layer.every(Boolean));
  return placeLayers(layers, roll);
}

function mapTitleIds(map) {
  const bosses = ((map && map.nodes) || []).filter((node) => node.kind === 'boss').map((node) => node.boss);
  if (bosses.length <= 3) return bosses;
  return [bosses[0], bosses[1], bosses[bosses.length - 1]];
}

// The newer swarms carry levelAt and grow with the tier of the layer they sit in.
function swarmSpec(kind, tierId) {
  const src = SWARMS[kind];
  if (!src) return null;
  const spec = JSON.parse(JSON.stringify(src));
  spec.gold = Math.round(((spec.gold || 0) + STAGE_CLEAR_GOLD) * RAID_GOLD);
  if (spec.levelAt && tierId) {
    const scale = Math.max(0.8, Math.min(1.6, raidTier(tierId).level / spec.levelAt));
    spec.hp = Math.max(1, Math.round(spec.hp * scale));
    const lo = Math.max(1, Math.round(spec.damage[0] * scale));
    spec.damage = [lo, Math.max(lo, Math.round(spec.damage[1] * scale))];
  }
  return spec;
}

function rollChest(rng) {
  const weights = {};
  RAID_CHESTS.forEach((chest) => { weights[chest.id] = chest.weight; });
  const id = pickWeighted(rng, weights);
  const chest = Object.assign({}, RAID_CHESTS.find((chest) => chest.id === id));
  chest.gold = Math.round((chest.gold || 0) * RAID_GOLD);
  return chest;
}

function raidTitle(ids, rng) {
  const roll = typeof rng === 'function' ? rng : Math.random;
  const words = (ids || []).map((id) => {
    const list = NAME_WORDS[id] || ['Path'];
    return list[Math.floor(roll() * list.length)];
  });
  if (words.length >= 3) return 'The ' + words.slice(0, -1).join(', the ') + ', and the ' + words[words.length - 1];
  if (words.length) return 'The ' + words.join(' and ');
  return 'The raid';
}

function raidBoss(id) {
  const src = RAID_BOSSES[id] || DOMAIN_BOSSES[id] || RAID_BOSSES.brutus;
  return JSON.parse(JSON.stringify(src));
}

function raidTier(id) {
  const wanted = String(id || 'medium').toLowerCase();
  return RAID_TIERS.find((tier) => tier.id === wanted) || RAID_TIERS[2];
}

function combatOf(levels) {
  const base = 0.25 * (levels.defence + levels.hitpoints + Math.floor(levels.prayer / 2));
  const melee = 0.325 * (levels.attack + levels.strength);
  return Math.min(126, Math.floor(base + melee));
}

function metalForCombat(combat) {
  let best = TIERS[0];
  TIERS.forEach((tier) => {
    if (combat >= tier.minCombat) best = tier;
  });
  return best;
}

// A spoop at this combat in a normal kit: weapon, amulet, ring, and a full armour set.
// Past 126 the skills stay at 99 and the metal bonus keeps climbing, which is the god band.
function referenceRaider(combat) {
  const target = Math.max(3, Number(combat) || 3);
  let levels;
  if (target > 126) {
    levels = { attack: 99, strength: 99, defence: 99, hitpoints: 99, prayer: 99 };
  } else {
    let best = null;
    for (let L = 10; L <= 99; L++) {
      const prayers = [Math.max(1, Math.round(L * 0.7)), Math.min(99, L), 99];
      prayers.forEach((prayer) => {
        const gap = Math.abs(combatOf({
          attack: L, strength: L, defence: L, hitpoints: L, prayer,
        }) - target);
        const score = L + prayer * 0.15;
        if (!best || gap < best.gap || (gap === best.gap && score < best.score)) {
          best = { L, prayer, gap, score };
        }
      });
    }
    levels = {
      attack: best.L,
      strength: best.L,
      defence: best.L,
      hitpoints: best.L,
      prayer: best.prayer,
    };
  }
  const metal = metalForCombat(Math.min(126, target));
  const power = target > 126 ? metal.power * (target / 126) : metal.power;
  const acc = levels.attack + 1 + power * 4 + power;
  const max = Math.max(1, Math.floor(levels.strength / 8 + 1 + (power * 3 + power * 0.6) / 3));
  return { acc, max, hp: levels.hitpoints, interval: 4.4, power };
}

// Band budgets are the whole metal's share of the table, not a weight per piece.
// Dragon stays the base from elite upward. Barrows and raid only roll named pieces.
const RAID_POCKETS = {
  trivial: [
    { tier: 'steel', budget: 46 },
    { tier: 'mithril', budget: 36 },
    { tier: 'adamant', budget: 12 },
    { tier: 'rune', budget: 4, rare: true },
  ],
  easy: [
    { tier: 'mithril', budget: 40 },
    { tier: 'adamant', budget: 34 },
    { tier: 'rune', budget: 12 },
    { tier: 'dragon', budget: 4, rare: true, named: true },
  ],
  medium: [
    { tier: 'adamant', budget: 38 },
    { tier: 'rune', budget: 34 },
    { tier: 'dragon', budget: 12, rare: true, named: true },
  ],
  tough: [
    { tier: 'adamant', budget: 10 },
    { tier: 'rune', budget: 40 },
    { tier: 'dragon', budget: 12, rare: true, named: true },
    { tier: 'barrows', budget: 4, rare: true },
  ],
  hard: [
    { tier: 'rune', budget: 16 },
    { tier: 'dragon', budget: 36, named: true },
    { tier: 'barrows', budget: 10, rare: true },
    { tier: 'raid', budget: 3, rare: true },
  ],
  elite: [
    { tier: 'dragon', budget: 42, named: true },
    { tier: 'barrows', budget: 16, rare: true },
    { tier: 'raid', budget: 6, rare: true },
  ],
  master: [
    { tier: 'dragon', budget: 34, named: true },
    { tier: 'barrows', budget: 20, rare: true },
    { tier: 'raid', budget: 12, rare: true },
  ],
  god: [
    { tier: 'dragon', budget: 28, named: true },
    { tier: 'barrows', budget: 22, rare: true },
    { tier: 'raid', budget: 20, rare: true },
  ],
};

const FLAVOR_SCALE = {
  trivial: 1,
  easy: 0.8,
  medium: 0.5,
  tough: 0.32,
  hard: 0.18,
  elite: 0.1,
  master: 0.06,
  god: 0.04,
};

function capName(text) {
  const s = String(text || '');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function dedupe(pool) {
  const seen = new Set();
  return pool.filter((row) => {
    if (!row || !row.osrsId || seen.has(row.osrsId)) return false;
    seen.add(row.osrsId);
    return true;
  });
}

// gear points back at the catalog row, so a won drop becomes the real piece rather than a name.
function metalPool(tierId) {
  const pool = [];
  ARMOR.forEach((armor) => {
    if (!ARMOR_SLOTS.has(armor.slot)) return;
    const spec = { baseId: armor.id, tier: tierId };
    pool.push({
      name: capName((TIER_NAME[tierId] || tierId) + ' ' + armor.name),
      osrsId: osrsIdFor(spec),
      kind: 'armor',
      gear: { list: 'armor', id: armor.id, tier: tierId },
    });
  });
  WEAPONS.forEach((weapon) => {
    if (weapon.style !== 'melee') return;
    const spec = { baseId: weapon.id, tier: tierId };
    pool.push({
      name: capName((TIER_NAME[tierId] || tierId) + ' ' + weapon.name),
      osrsId: osrsIdFor(spec),
      kind: 'weapon',
      style: 'melee',
      gear: { list: 'weapon', id: weapon.id, tier: tierId },
    });
  });
  CUSTOM_HELMS.forEach((helm) => {
    if (helm.tier !== tierId) return;
    pool.push({
      name: capName(helm.name),
      osrsId: helm.osrsId,
      kind: 'armor',
      gear: { list: 'helm', id: helm.id },
    });
  });
  return dedupe(pool);
}

function dhidePool(tierId) {
  return DHIDE.filter((piece) => piece.tiers && piece.tiers[tierId]).map((piece) => ({
    name: capName(piece.name),
    osrsId: piece.osrsId,
    weight: piece.tiers[tierId],
    kind: 'armor',
    gear: { list: 'dhide', id: piece.id },
  }));
}

function clothPool(tierId) {
  return CLOTH.filter((piece) => piece.tiers && piece.tiers[tierId]).map((piece) => ({
    name: capName(piece.name),
    osrsId: piece.osrsId,
    weight: piece.tiers[tierId],
    kind: 'armor',
    gear: { list: 'cloth', id: piece.id },
  }));
}

function namedPool(tierId) {
  return dedupe(NAMED_GEAR.filter((piece) => piece.tier === tierId && !piece.limited).map((piece) => ({
    name: capName(piece.name),
    osrsId: piece.osrsId,
    weight: piece.weight || 1,
    rare: !!piece.rare,
    kind: piece.slot === 'weapon' ? 'weapon' : 'armor',
    style: piece.style || null,
    gear: { list: 'named', id: piece.id },
  })));
}

// Below dragon the named list is real bows, staves, and accessories, so it always joins.
function bandPool(band) {
  if (band.tier === 'barrows' || band.tier === 'raid') return dedupe(namedPool(band.tier).concat(dhidePool(band.tier), clothPool(band.tier)));
  const metal = metalPool(band.tier).concat(dhidePool(band.tier), clothPool(band.tier));
  if (band.tier === 'dragon' && !band.named) return dedupe(metal);
  return dedupe(metal.concat(namedPool(band.tier)));
}

// The weapon share splits evenly by style, so a melee-heavy tier still pays bows and staves.
function addPool(table, pool, budget, rare, tierId, splitKinds) {
  if (!pool.length || budget <= 0) return;
  if (splitKinds) {
    const armor = pool.filter((piece) => piece.kind !== 'weapon');
    const weapons = pool.filter((piece) => piece.kind === 'weapon');
    if (armor.length && weapons.length) {
      addPool(table, armor, budget * 0.72, rare, tierId, false);
      const styles = [...new Set(weapons.map((piece) => piece.style || 'melee'))];
      styles.forEach((style) => {
        const group = weapons.filter((piece) => (piece.style || 'melee') === style);
        addPool(table, group, budget * 0.28 / styles.length, rare, tierId, false);
      });
    } else {
      addPool(table, pool, budget, rare, tierId, false);
    }
    return;
  }
  const sum = pool.reduce((total, piece) => total + (piece.weight || 1), 0) || 1;
  pool.forEach((piece) => {
    table.push({
      name: piece.name,
      osrsId: piece.osrsId,
      tier: tierId,
      weight: budget * ((piece.weight || 1) / sum),
      rare: !!(rare || piece.rare),
      gear: piece.gear || null,
    });
  });
}

function raidPocket(tierId, flavor) {
  const tier = raidTier(tierId);
  const bands = RAID_POCKETS[tier.id] || RAID_POCKETS.medium;
  const table = [];
  bands.forEach((band) => {
    addPool(table, bandPool(band), band.budget, !!band.rare, band.tier, true);
  });
  const scale = FLAVOR_SCALE[tier.id] == null ? 0.5 : FLAVOR_SCALE[tier.id];
  (flavor || []).forEach((row) => {
    const weight = Math.round((row.weight || 1) * scale * 10) / 10;
    if (weight <= 0 || !row.name) return;
    table.push({
      name: row.name,
      osrsId: row.osrsId || null,
      tier: '',
      weight,
      rare: !!row.rare,
    });
  });
  return table;
}

// Dragons only. The share of that kill's drop rises with the tier the fight was rolled at.
const DRAGON_BOSSES = new Set(['elvarg', 'kbd', 'vorkath']);
const LANCE_BOSS_CHANCE = {
  easy: 0.008,
  medium: 0.016,
  tough: 0.032,
  hard: 0.05,
  elite: 0.07,
  master: 0.09,
  god: 0.11,
};

function withLance(table, bossId, tierId) {
  const chance = DRAGON_BOSSES.has(bossId) ? LANCE_BOSS_CHANCE[tierId] : 0;
  const piece = NAMED_GEAR.find((row) => row.id === 'dragon-hunter-lance');
  if (!chance || !piece || !table.length) return table;
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  table.push({
    name: capName(piece.name),
    osrsId: piece.osrsId,
    tier: piece.tier,
    weight: total * chance / (1 - chance),
    rare: true,
    gear: { list: 'named', id: piece.id, quality: 'masterwork' },
  });
  return table;
}

// Gear that belongs to that boss. A kill moves SIGNATURE_NUDGE of the table onto the kit,
// split by whatever share those pieces already had. Jackpots stay on their own rate.
const SIGNATURE_NUDGE = 0.04;
const BOSS_GEAR = {
  elvarg: ['dragon-hunter-lance'],
  kbd: ['dragon-hunter-lance'],
  vorkath: ['dragon-hunter-lance', 'dragonbone'],
  bloodmoon: ['blood-helm', 'blood-body', 'blood-legs', 'blood-weapon'],
  sire: ['whip', 'abyssal-dagger', 'bludgeon'],
  zulrah: ['blowpipe', 'serpentine', 'toxic-sotd'],
  muspah: ['venator'],
  grotesque: ['guardian-boots', 'granite-maul'],
  cerberus: ['prims', 'pegs', 'eternals'],
  kraken: ['trident', 'abyssal-tentacle'],
  hydra: ['ferocious'],
  kree: ['arma-helm', 'arma-body', 'arma-legs', 'armadyl-crossbow', 'ags'],
  nex: ['zaryte', 'torva-helm', 'torva-body', 'torva-legs'],
  whisperer: ['virtus-mask', 'virtus-top', 'virtus-bottom'],
  zuk: ['infernal-cape'],
  araxxor: ['noxious', 'rancour'],
};

function nudgeBossGear(table, bossId) {
  const names = BOSS_GEAR[bossId];
  if (!names || !table.length) return table;
  const ids = new Set(names);
  const osrs = new Set();
  NAMED_GEAR.forEach((piece) => {
    if (ids.has(piece.id)) osrs.add(piece.osrsId);
  });
  const hits = table.filter((row) => !row.jackpot && (osrs.has(row.osrsId) || (row.gear && ids.has(row.gear.id))));
  if (!hits.length) return table;
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  const sig = hits.reduce((sum, row) => sum + row.weight, 0);
  if (sig <= 0 || total <= 0) return table;
  const next = Math.min(0.9, sig / total + SIGNATURE_NUDGE);
  const k = (next * (total - sig)) / (sig * (1 - next));
  if (!(k > 1)) return table;
  hits.forEach((row) => { row.weight *= k; });
  return table;
}

function withJackpot(table, bossId) {
  const prize = RAID_JACKPOTS[bossId];
  if (!prize || !table.length) return table;
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  table.push({
    name: prize.name,
    osrsId: prize.osrsId,
    tier: '',
    weight: total * JACKPOT_CHANCE / (1 - JACKPOT_CHANCE),
    rare: true,
    jackpot: bossId,
  });
  return table;
}

function rollWeighted(table, rng) {
  const total = table.reduce((sum, row) => sum + row.weight, 0) || 1;
  let roll = rng() * total;
  for (let i = 0; i < table.length; i++) {
    roll -= table[i].weight;
    if (roll < 0) return i;
  }
  return table.length - 1;
}

function lootCard(row) {
  const card = {
    name: row.name,
    osrsId: row.osrsId || null,
    rare: !!row.rare,
  };
  if (row.jackpot) card.jackpot = row.jackpot;
  return card;
}

function buildRaidRoll(table, rng) {
  if (!table || !table.length) return null;
  const index = rollWeighted(table, rng);
  const winner = lootCard(table[index]);
  const winIndex = 36;
  const reel = [];
  for (let i = 0; i < 56; i++) reel.push(lootCard(table[rollWeighted(table, rng)]));
  reel[winIndex] = winner;
  const roll = {
    name: winner.name,
    osrsId: winner.osrsId,
    rare: winner.rare,
    winIndex,
    reel,
  };
  if (winner.jackpot) roll.jackpot = winner.jackpot;
  if (table[index].gear) roll.gear = table[index].gear;
  return roll;
}

function shufflePick(list, rng) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

function scaleBrotherHit(atk, tier, pressure) {
  const power = tier.level;
  const spread = 1 + Math.max(0, 1 - tier.telegraph) * 0.18;
  const lo = Math.max(1, Math.round(power * atk.damage[0] * pressure));
  const hi = Math.max(lo, Math.round(power * atk.damage[1] * pressure));
  return Object.assign({}, atk, {
    warn: Math.max(0.42, Math.round(atk.warn * tier.telegraph * 100) / 100),
    radius: Math.round((atk.radius || 5) * spread * 10) / 10,
    cooldown: Math.max(0.8, Math.round(atk.cooldown / tier.haste * 100) / 100),
    damage: [lo, hi],
  });
}

function brotherRows(brothers) {
  const want = new Set();
  brothers.forEach((brother) => brother.gear.forEach((id) => want.add(id)));
  return NAMED_GEAR.filter((piece) => want.has(piece.id)).map((piece) => ({
    name: capName(piece.name),
    osrsId: piece.osrsId,
    tier: 'barrows',
    weight: piece.weight || 1,
    rare: true,
    gear: { list: 'named', id: piece.id },
  }));
}

// Easy mixes the dragon chest in half the time, at the same total weight as the brothers.
// Medium and tough stay on the brothers who rose, so the piece is one of theirs.
function barrowsTable(brothers, tierId, rng) {
  const table = brotherRows(brothers);
  if (tierId !== 'easy' || rng() >= 0.5 || !table.length) return table;
  const dragon = bandPool({ tier: 'dragon', named: true });
  if (!dragon.length) return table;
  const brotherSum = table.reduce((sum, row) => sum + row.weight, 0);
  const dragonSum = dragon.reduce((sum, piece) => sum + (piece.weight || 1), 0) || 1;
  dragon.forEach((piece) => {
    table.push({
      name: piece.name,
      osrsId: piece.osrsId,
      tier: 'dragon',
      weight: brotherSum * ((piece.weight || 1) / dragonSum),
      rare: !!piece.rare,
      gear: piece.gear || null,
    });
  });
  return table;
}

function rollBarrowsCrypt(spec, rng) {
  const tierId = spec.tier || 'medium';
  const count = BARROWS_COUNT[tierId] || (TIER_ORDER.indexOf(tierId) >= TIER_ORDER.indexOf('tough') ? 6 : 2);
  const roll = typeof rng === 'function' ? rng : Math.random;
  const brothers = shufflePick(BARROWS_BROTHERS, roll).slice(0, count);
  const mounds = shufflePick(BARROWS_MOUNDS, roll);
  const tier = raidTier(tierId);
  const pressure = BARROWS_PRESSURE[tierId] || 0.6;
  spec.roster = brothers.map((brother, i) => ({
    id: brother.id,
    name: brother.name,
    title: brother.title,
    monster: brother.id,
    sprite: '/assets/bosses/' + brother.name + '.png',
    at: mounds[i],
    rise: Math.round((0.85 + i * 0.62) * 100) / 100,
    attack: scaleBrotherHit(brother.attack, tier, pressure),
  }));
  spec.cryptBodies = BARROWS_BODIES[tierId] || 2;
  spec.attacks = spec.roster.map((brother) => brother.attack);
  spec.loot = barrowsTable(brothers, tierId, roll);
  spec.name = BARROWS_NAMES[tierId] || 'Barrows brothers';
  spec.cryptName = spec.name;
  spec.cryptTip = count >= 4
    ? 'A piece of their armor is guaranteed.'
    : 'Their gear is in the chest. Half the time a dragon chest is mixed in.';
  if (spec.roster[0]) spec.sprite = spec.roster[0].sprite;
  return spec;
}

function scaleRaidBoss(boss, meter, tierId) {
  const tier = raidTier(tierId);
  const copy = JSON.parse(JSON.stringify(boss));
  const ref = referenceRaider(tier.level);
  const count = Math.max(1, Number(meter && meter.count) || 1);
  const power = tier.level;
  const spread = 1 + Math.max(0, 1 - tier.telegraph) * 0.18;
  const chance = 1 / 1.75;
  const dps = chance * ((1 + ref.max) / 2) / ref.interval * 0.7;
  copy.tier = tier.id;
  copy.tierName = tier.name;
  copy.forLevel = tier.level;
  const anchor = boss.levelAt || tier.level || 1;
  copy.level = Math.max(1, Math.round((boss.level || tier.level) * tier.level / anchor));
  copy.blunder = tier.blunder;
  copy.defence = Math.max(8, Math.round(ref.acc * 0.75));
  copy.fightSeconds = Math.round((boss.fightSeconds || 56) * (tier.length || 1));
  copy.speed = Math.round((boss.speed || 3.4) * tier.haste * 10) / 10;
  copy.chargeSpeed = Math.round((boss.chargeSpeed || 62) * (0.9 + tier.haste * 0.1));
  copy.opener = Math.round((boss.opener || 3.6) * Math.max(0.7, tier.telegraph) * 10) / 10;
  copy.gold = Math.round((tier.gold + BOSS_KILL_GOLD) * RAID_GOLD);
  copy.goldEach = 0;
  const pool = Math.round(dps * count * copy.fightSeconds);
  copy.hp = Math.max(48, Math.min(boss.maxHp || 50000, pool));
  if (boss.hpCut) copy.hp = Math.max(1, copy.hp - boss.hpCut);
  copy.minHp = copy.hp;
  const scaleAttacks = (list) => (list || []).map((atk) => {
    const lo = atk.flat ? atk.flat : Math.max(1, Math.round(power * atk.damage[0]));
    const hi = atk.flat ? atk.flat : Math.max(lo, Math.round(power * atk.damage[1]));
    const scaled = Object.assign({}, atk, {
      warn: Math.max(0.42, Math.round(atk.warn * tier.telegraph * 100) / 100),
      radius: atk.radius ? Math.round(atk.radius * spread * 10) / 10 : atk.radius,
      width: atk.width ? Math.round(atk.width * spread * 10) / 10 : atk.width,
      cooldown: Math.max(0.8, Math.round(atk.cooldown / tier.haste * 100) / 100),
      damage: [lo, hi],
    });
    if (atk.every) scaled.every = Math.max(0.3, Math.round(atk.every / tier.haste * 100) / 100);
    if (atk.pool) {
      const poolLo = Math.max(1, Math.round(power * atk.pool[0]));
      scaled.pool = [poolLo, Math.max(poolLo, Math.round(power * atk.pool[1]))];
    }
    if (atk.poison) {
      const poisonLo = Math.max(1, Math.round(power * atk.poison[0]));
      scaled.poison = [poisonLo, Math.max(poisonLo, Math.round(power * atk.poison[1]))];
    }
    return scaled;
  });
  copy.attacks = scaleAttacks(copy.attacks);
  if (copy.forms) {
    copy.forms = copy.forms.map((form) => Object.assign({}, form, {
      speed: Math.round((form.speed || boss.speed || 3.4) * tier.haste * 10) / 10,
      chargeSpeed: Math.round((form.chargeSpeed || boss.chargeSpeed || 62) * (0.9 + tier.haste * 0.1)),
      attacks: scaleAttacks(form.attacks),
    }));
  }
  if (copy.rotation && copy.rotation.forms) {
    copy.rotation.every = Math.max(6, Math.round((copy.rotation.every || 12) / tier.haste * 100) / 100);
    copy.rotation.molt = Math.max(0.7, Math.round((copy.rotation.molt || 1.5) * Math.max(0.7, tier.telegraph) * 100) / 100);
    copy.rotation.forms = copy.rotation.forms.map((form) => Object.assign({}, form, {
      attacks: scaleAttacks(form.attacks),
    }));
  }
  copy.loot = nudgeBossGear(withLance(withJackpot(raidPocket(tier.id, boss.loot || []), boss.id), boss.id, tier.id), boss.id);
  if (copy.partner && copy.partner.attack) {
    copy.partner = Object.assign({}, copy.partner, {
      defence: Math.max(8, Math.round(ref.acc * 0.62)),
      attack: scaleAttacks([copy.partner.attack])[0],
    });
  }
  if (copy.altars) {
    copy.altars = Object.assign({}, copy.altars, {
      hp: Math.max(24, Math.round(power * (copy.altars.hp || 0.42))),
    });
  }
  if (copy.glyphs && copy.glyphs.off) {
    const lo = Math.max(1, Math.round(power * copy.glyphs.off[0]));
    const hi = Math.max(lo, Math.round(power * copy.glyphs.off[1]));
    copy.glyphs = Object.assign({}, copy.glyphs, { off: [lo, hi] });
  }
  if (copy.rats) {
    const rats = copy.rats;
    const lo = Math.max(1, Math.round(power * rats.damage[0]));
    const hi = Math.max(lo, Math.round(power * rats.damage[1]));
    copy.rats = Object.assign({}, rats, {
      hp: Math.max(16, Math.round(power * (rats.hp || 0.32))),
      damage: [lo, hi],
    });
  }
  return copy;
}

module.exports = {
  RAID_BOSSES,
  DOMAIN_BOSSES,
  RAID_TIERS,
  RAID_JACKPOTS,
  JACKPOT_GOLD,
  RAID_CHESTS,
  CAMP_HEALS,
  ALTAR_GOLD,
  GRAVE_RAISE,
  GRAVE_LOOT,
  GRAVE_QUIET,
  GEAR_CHESTS,
  gearChestForLayer,
  SWARMS,
  raidBoss,
  raidTier,
  rollRaidMap,
  mapTitleIds,
  swarmSpec,
  rollChest,
  raidTitle,
  referenceRaider,
  scaleRaidBoss,
  raidPocket,
  buildRaidRoll,
  rollBarrowsCrypt,
};
