// Crown Crew v0.5: data, saving/migration, 6 class trees (lvl 5/10/15), relics,
// market stalls (pick 2 of 4), reserve bench, and pure battle engine (no DOM, no Three.js).

export const VERSION = 'v0.5';
export const SAVE_KEY = 'crowncrew.save.v1';
export const SAVE_VERSION = 3;
export const MAX_TEAM = 5;
export const FRONT_SLOTS = [0, 1, 2];
export const BACK_SLOTS = [3, 4];
export const MAX_LEVEL = 20;

// ---------- 6 Full Class Trees (Lv 5 -> Lv 10 -> Lv 15) ----------
export const CLASSES = {
  // Tier 0
  peasant: { name: 'Peasant', root: 'peasant', tier: 0, hp: 48, atk: 8, def: 0, reach: false, heal: false, ranged: false, front: true, ico: '🧑‍🌾', colour: '#2f6fe0', desc: 'Humble starter. Specialises at Lv 5.' },

  // Knight tree
  knight:   { name: 'Knight',   root: 'knight', tier: 1, next: ['paladin', 'guardian'],   hp: 82,  atk: 9,  def: 0.25, reach: false, heal: false, ranged: false, front: true, ico: '🛡️', colour: '#d9dee8', desc: 'Front-line tank. Blocks 25% dmg & +50% vs Goblins.' },
  paladin:  { name: 'Paladin',  root: 'knight', tier: 2, next: ['templar', 'crusader'],   hp: 98,  atk: 13, def: 0.32, reach: false, heal: false, ranged: false, front: true, ico: '✨', colour: '#f2d16b', desc: 'Holy Guard: heals 6% max HP every round.' },
  guardian: { name: 'Guardian', root: 'knight', tier: 2, next: ['bulwark', 'warden'],     hp: 112, atk: 11, def: 0.36, reach: false, heal: false, ranged: false, front: true, ico: '🏰', colour: '#9fb4cc', desc: 'Shield Wall: draws melee attacks first (taunt).' },
  templar:  { name: 'Templar',  root: 'knight', tier: 3, hp: 118, atk: 17, def: 0.36, reach: false, heal: false, ranged: false, front: true, ico: '☀️', colour: '#ffe680', desc: 'Holy Strike: hits heal the most hurt ally for 25% of damage.' },
  crusader: { name: 'Crusader', root: 'knight', tier: 3, hp: 110, atk: 20, def: 0.32, reach: false, heal: false, ranged: false, front: true, ico: '⚔️', colour: '#f5b041', desc: 'Smite: +35% damage & splashes 40% holy damage to a second foe.' },
  bulwark:  { name: 'Bulwark',  root: 'knight', tier: 3, hp: 138, atk: 13, def: 0.45, reach: false, heal: false, ranged: false, front: true, ico: '🧱', colour: '#7f9cb8', desc: 'Fortress: 45% DEF, taunts melee, grants +10 team shield each round.' },
  warden:   { name: 'Warden',   root: 'knight', tier: 3, hp: 126, atk: 15, def: 0.40, reach: false, heal: false, ranged: false, front: true, ico: '🛡️', colour: '#5d8aa8', desc: 'Counter-Guard: taunts melee & reflects 35% of incoming hits back.' },

  // Spearman tree
  spearman:     { name: 'Spearman',     root: 'spearman', tier: 1, next: ['halberdier', 'lancer'],      hp: 62, atk: 11, def: 0.05, reach: true, heal: false, ranged: false, front: false, ico: '🔱', colour: '#3f9f4f', desc: 'Reach: strikes from either row. +60% vs big monsters.' },
  halberdier:   { name: 'Halberdier',   root: 'spearman', tier: 2, next: ['pikeman', 'glaivemaster'],   hp: 86, atk: 16, def: 0.10, reach: true, heal: false, ranged: false, front: false, ico: '⚜️', colour: '#1f7a6a', desc: 'Sweep: also hits a second monster for 50% damage.' },
  lancer:       { name: 'Lancer',       root: 'spearman', tier: 2, next: ['dragoon', 'skirmisher'],     hp: 80, atk: 18, def: 0.08, reach: true, heal: false, ranged: false, front: false, ico: '🏇', colour: '#52be80', desc: 'Charge: +65% damage on the first round of every fight.' },
  pikeman:      { name: 'Pikeman',      root: 'spearman', tier: 3, hp: 102, atk: 21, def: 0.14, reach: true, heal: false, ranged: false, front: false, ico: '📍', colour: '#148f77', desc: 'Line Pierce: pierces 2 monsters in a line for 90% damage each.' },
  glaivemaster: { name: 'Glaive Master',root: 'spearman', tier: 3, hp: 96,  atk: 20, def: 0.12, reach: true, heal: false, ranged: false, front: false, ico: '🌙', colour: '#1abc9c', desc: 'Whirling Arc: sweeps 3 monsters for 65% damage each.' },
  dragoon:      { name: 'Dragoon',      root: 'spearman', tier: 3, hp: 98,  atk: 23, def: 0.12, reach: true, heal: false, ranged: false, front: false, ico: '🐉', colour: '#27ae60', desc: 'Sky Dive: massive 2.4x first strike on round 1, +25% vs bosses.' },
  skirmisher:   { name: 'Skirmisher',   root: 'spearman', tier: 3, hp: 92,  atk: 21, def: 0.10, reach: true, heal: false, ranged: false, front: false, ico: '⚡', colour: '#82e0aa', desc: 'Twin Thrust: attacks twice every turn for 65% damage.' },

  // Monk tree
  monk:         { name: 'Monk',         root: 'monk', tier: 1, next: ['abbot', 'battlepriest'],   hp: 58, atk: 6,  def: 0.05, reach: true, heal: true,  ranged: false, front: false, ico: '🙏', colour: '#f08a24', desc: 'Healer: mends the most hurt ally each turn from either row.' },
  abbot:        { name: 'Abbot',        root: 'monk', tier: 2, next: ['saint', 'inquisitor'],     hp: 80, atk: 9,  def: 0.10, reach: true, heal: true,  ranged: false, front: false, ico: '📿', colour: '#8e44ad', desc: 'Blessing: heals the 2 most hurt allies each turn.' },
  battlepriest: { name: 'Battle Priest',root: 'monk', tier: 2, next: ['zealot', 'hermit'],        hp: 86, atk: 14, def: 0.14, reach: true, heal: false, ranged: false, front: false, ico: '🔨', colour: '#e67e22', desc: 'Combat Mend: strikes a foe & heals the weakest ally for 50% of dmg.' },
  saint:        { name: 'Saint',        root: 'monk', tier: 3, hp: 98,  atk: 11, def: 0.15, reach: true, heal: true,  ranged: false, front: false, ico: '🕊️', colour: '#d2b4de', desc: 'Miracle: heals ALL living allies & grants +8 team shield each round.' },
  inquisitor:   { name: 'Inquisitor',   root: 'monk', tier: 3, hp: 92,  atk: 16, def: 0.12, reach: true, heal: true,  ranged: false, front: false, ico: '🔥', colour: '#9b59b6', desc: 'Purge: heals 1 ally AND smites a foe (+80% vs Skeletons & Bosses).' },
  zealot:       { name: 'Zealot',       root: 'monk', tier: 3, hp: 98,  atk: 18, def: 0.14, reach: true, heal: false, ranged: false, front: false, ico: '⚡', colour: '#d35400', desc: 'Righteous Fury: strikes twice, healing an ally on every hit.' },
  hermit:       { name: 'Hermit',       root: 'monk', tier: 3, hp: 106, atk: 17, def: 0.22, reach: true, heal: false, ranged: false, front: false, ico: '🌿', colour: '#f5b041', desc: 'Inner Peace: +40% strike power & grants +12 shield each turn.' },

  // Berserker tree
  berserker:  { name: 'Berserker',  root: 'berserker', tier: 1, next: ['warlord', 'bloodrager'],  hp: 64,  atk: 18, def: -0.15, reach: false, heal: false, ranged: false, front: true, ico: '🪓', colour: '#c0392b', desc: 'Furious front-liner. Huge damage, takes 15% extra damage.' },
  warlord:    { name: 'Warlord',    root: 'berserker', tier: 2, next: ['warchief', 'reaver'],     hp: 90,  atk: 26, def: -0.10, reach: false, heal: false, ranged: false, front: true, ico: '👑', colour: '#7b1f2b', desc: 'Bloodlust: +30% damage while below half HP.' },
  bloodrager: { name: 'Bloodrager', root: 'berserker', tier: 2, next: ['ravager', 'wildheart'],   hp: 88,  atk: 24, def: -0.12, reach: false, heal: false, ranged: false, front: true, ico: '💢', colour: '#e74c3c', desc: 'Fury: gains up to +80% damage as HP drops.' },
  warchief:   { name: 'Warchief',   root: 'berserker', tier: 3, hp: 112, atk: 30, def: -0.05, reach: false, heal: false, ranged: false, front: true, ico: '📯', colour: '#922b21', desc: 'Warcry: grants +20% ATK aura to all front-row allies.' },
  reaver:     { name: 'Reaver',     root: 'berserker', tier: 3, hp: 104, atk: 29, def: -0.10, reach: false, heal: false, ranged: false, front: true, ico: '🩸', colour: '#641e16', desc: 'Front Cleave: cleaves ALL front enemies at once for 75% damage.' },
  ravager:    { name: 'Ravager',    root: 'berserker', tier: 3, hp: 102, atk: 30, def: -0.12, reach: false, heal: false, ranged: false, front: true, ico: '💀', colour: '#cb4335', desc: 'Frenzy: up to +120% damage as HP drops & +25% crit chance.' },
  wildheart:  { name: 'Wildheart',  root: 'berserker', tier: 3, hp: 114, atk: 28, def: -0.06, reach: false, heal: false, ranged: false, front: true, ico: '🐺', colour: '#b03a2e', desc: 'Savage Lifesteal: heals itself for 30% of all damage dealt.' },

  // NEW Ranger tree (back row, ranged)
  ranger:      { name: 'Ranger',      root: 'ranger', tier: 1, next: ['marksman', 'hunter'],       hp: 54, atk: 12, def: 0.02, reach: true, heal: false, ranged: true, front: false, ico: '🏹', colour: '#58b368', desc: 'Ranged archer. Fires arrows safely from the back row.' },
  marksman:    { name: 'Marksman',    root: 'ranger', tier: 2, next: ['sniper', 'arbalest'],       hp: 72, atk: 17, def: 0.05, reach: true, heal: false, ranged: true, front: false, ico: '🎯', colour: '#2ecc71', desc: 'Deadeye: 30% chance to land a 1.8x critical shot.' },
  hunter:      { name: 'Hunter',      root: 'ranger', tier: 2, next: ['beastmaster', 'trapper'],   hp: 76, atk: 16, def: 0.06, reach: true, heal: false, ranged: true, front: false, ico: '🐾', colour: '#7dcea0', desc: "Hunter's Mark: marks target so the warband deals +30% dmg to it." },
  sniper:      { name: 'Sniper',      root: 'ranger', tier: 3, hp: 86,  atk: 21, def: 0.06, reach: true, heal: false, ranged: true, front: false, ico: '🦅', colour: '#1e8449', desc: 'Execution Shot: aims at the weakest foe with guaranteed 2.2x crits.' },
  arbalest:    { name: 'Arbalest',    root: 'ranger', tier: 3, hp: 90,  atk: 22, def: 0.08, reach: true, heal: false, ranged: true, front: false, ico: '⚔️', colour: '#239b56', desc: 'Piercing Bolt: heavy bolt pierces 3 enemies in a line for 80% each.' },
  beastmaster: { name: 'Beastmaster', root: 'ranger', tier: 3, hp: 96,  atk: 20, def: 0.10, reach: true, heal: false, ranged: true, front: false, ico: '🐺', colour: '#52be80', desc: 'Wolf Companion: marks target & wolf bites a second foe for 75%.' },
  trapper:     { name: 'Trapper',     root: 'ranger', tier: 3, hp: 92,  atk: 19, def: 0.08, reach: true, heal: false, ranged: true, front: false, ico: '🪤', colour: '#45b39d', desc: 'Snare: 45% chance to trap target so it skips its next turn.' },

  // NEW Mage tree (back row, ranged magic)
  mage:          { name: 'Mage',          root: 'mage', tier: 1, next: ['pyromancer', 'frostmage'],      hp: 50, atk: 13, def: 0.00, reach: true, heal: false, ranged: true, front: false, ico: '🔮', colour: '#5dade2', desc: 'Arcane caster. Hurls magic bolts from the back row.' },
  pyromancer:    { name: 'Pyromancer',    root: 'mage', tier: 2, next: ['infernolord', 'emberwitch'],    hp: 68, atk: 19, def: 0.02, reach: true, heal: false, ranged: true, front: false, ico: '🔥', colour: '#ff6f3c', desc: 'Fireball: blasts target & scorches a second foe for 55%.' },
  frostmage:     { name: 'Frost Mage',    root: 'mage', tier: 2, next: ['glacierwarden', 'stormcaller'], hp: 74, atk: 16, def: 0.06, reach: true, heal: false, ranged: true, front: false, ico: '❄️', colour: '#54c6eb', desc: 'Chill: 35% chance to freeze target so it skips its next turn.' },
  infernolord:   { name: 'Inferno Lord',  root: 'mage', tier: 3, hp: 82,  atk: 23, def: 0.04, reach: true, heal: false, ranged: true, front: false, ico: '☄️', colour: '#e74c3c', desc: 'Meteor: massive firestorm hitting ALL enemies for 70% damage.' },
  emberwitch:    { name: 'Ember Witch',   root: 'mage', tier: 3, hp: 84,  atk: 22, def: 0.05, reach: true, heal: false, ranged: true, front: false, ico: '🕯️', colour: '#f39c12', desc: 'Spreading Burn: ignites foes for DoT that spreads to another on kill.' },
  glacierwarden: { name: 'Glacier Warden',root: 'mage', tier: 3, hp: 94,  atk: 20, def: 0.12, reach: true, heal: false, ranged: true, front: false, ico: '🧊', colour: '#85c1e9', desc: 'Frost Barrier: chills foe & grants +16 ice shield to the warband.' },
  stormcaller:   { name: 'Storm Caller',  root: 'mage', tier: 3, hp: 84,  atk: 22, def: 0.06, reach: true, heal: false, ranged: true, front: false, ico: '⚡', colour: '#a569bd', desc: 'Chain Lightning: arcs through up to 3 enemies for 75% damage each.' },
};

export const BASE_CLASSES = ['knight', 'spearman', 'monk', 'berserker', 'ranger', 'mage'];
export function classRoot(cls) { return CLASSES[cls]?.root || cls; }
export function nextChoicesFor(m) {
  if (m.cls === 'peasant' && m.level >= 5) return BASE_CLASSES;
  const c = CLASSES[m.cls];
  if (!c || !c.next) return null;
  if (c.tier === 1 && m.level >= 10) return c.next;
  if (c.tier === 2 && m.level >= 15) return c.next;
  return null;
}

export const MONSTERS = {
  goblin:   { name: 'Goblin',          hp: 12,  atk: 2.5, swarm: true, r: 0.45 },
  troll:    { name: 'Troll',           hp: 60,  atk: 9,   big: true,   r: 1.0 },
  skeleton: { name: 'Skeleton Archer', hp: 16,  atk: 5,   ranged: true, r: 0.5 },
  boss:     { name: 'Ogre Warlord',    hp: 580, atk: 14,  boss: true, big: true, r: 2.2 },
};

export const BIOMES = [
  { name: 'Lush Meadow Trail', skyTop: '#2f95f0', skyMid: '#86d6ff', skyHor: '#fff4d1', fog: '#c8e8fa', fogNear: 42, fogFar: 175, ground: '#5db840', road: '#c8a86b', roadEdge: '#7d8a45', sun: '#fff6d6', sunInt: 1.85, hemiSky: '#e4f5ff', hemiGnd: '#4f7d36', hemiInt: 1.1, mtn1: '#6a9ec4', mtn2: '#4f82ab', grass: '#44a834', rayColor: '#fff4b8', hasVillagers: true, torches: false },
  { name: 'Dark Forest Canopy', skyTop: '#0d1f1c', skyMid: '#1b3d34', skyHor: '#2d5949', fog: '#1b3830', fogNear: 24, fogFar: 112, ground: '#21472c', road: '#5d5542', roadEdge: '#2f4a2e', sun: '#c9ffba', sunInt: 1.25, hemiSky: '#7ab896', hemiGnd: '#1b3624', hemiInt: 0.95, mtn1: '#1a382c', mtn2: '#10261e', grass: '#1f5732', rayColor: '#d8ff99', hasVillagers: false, torches: true },
  { name: 'Golden Dusk Road', skyTop: '#4e2d68', skyMid: '#c45b63', skyHor: '#ffba73', fog: '#e89d73', fogNear: 36, fogFar: 162, ground: '#6e8c37', road: '#b88b58', roadEdge: '#7d5b35', sun: '#ffbd75', sunInt: 1.65, hemiSky: '#ffd3a8', hemiGnd: '#5a4d34', hemiInt: 0.95, mtn1: '#6b4768', mtn2: '#4a3152', grass: '#5a7d2e', rayColor: '#ffd494', hasVillagers: true, torches: true },
  { name: 'Haunted Woods', skyTop: '#19112b', skyMid: '#362354', skyHor: '#5a3d73', fog: '#3b2957', fogNear: 28, fogFar: 142, ground: '#30344d', road: '#554d60', roadEdge: '#393242', sun: '#d4b8ff', sunInt: 1.1, hemiSky: '#8c72b8', hemiGnd: '#221f33', hemiInt: 0.88, mtn1: '#2e2047', mtn2: '#1e1433', grass: '#3a3b5e', rayColor: '#c9b0ff', hasVillagers: false, torches: true },
  { name: 'Frozen Highlands', skyTop: '#5ca0db', skyMid: '#a9d4f5', skyHor: '#eef7ff', fog: '#d7ebfc', fogNear: 38, fogFar: 166, ground: '#dce8f0', road: '#aebbc4', roadEdge: '#7d8c96', sun: '#ffffff', sunInt: 1.6, hemiSky: '#eef8ff', hemiGnd: '#8ba4b5', hemiInt: 1.15, mtn1: '#8fb3cf', mtn2: '#6d93b5', grass: '#a6c4d4', rayColor: '#e8f6ff', hasVillagers: true, torches: false },
];

// ---------- Skills & Gear ----------
export const SKILLS = {
  tough:      { name: 'Tough',       ico: '🪨', desc: 'Takes 15% less damage.' },
  keen:       { name: 'Keen Edge',   ico: '🗡️', desc: '+20% damage.' },
  cleave:     { name: 'Cleave',      ico: '🌪️', desc: 'Hits a second monster for 50%.' },
  thorns:     { name: 'Thorns',      ico: '🌵', desc: 'Hurts attackers back.' },
  secondwind: { name: 'Second Wind', ico: '💨', desc: 'Heals 20% HP after each fight.' },
};
export const SKILL_KEYS = Object.keys(SKILLS);

export const QUALITY = [
  { name: 'Bronze', colour: '#cd7f32', mul: 1 },
  { name: 'Iron',   colour: '#cfd6e0', mul: 1.6 },
  { name: 'Gold',   colour: '#f2c94c', mul: 2.35 },
];
export const GEAR = {
  sword:  { name: 'Sword',  ico: '⚔️', stat: 'atk', base: 4 },
  shield: { name: 'Shield', ico: '🛡️', stat: 'def', base: 0.08 },
  helmet: { name: 'Helmet', ico: '🪖', stat: 'hp',  base: 24 },
};

// ---------- Boss Relics (1 of 3 pick, class-specific, 4 rarities, Legendary special!) ----------
export const RELIC_RARITIES = {
  common:    { name: 'Common',    colour: '#cfd8e3', weight: 55, hp: 0.18, atk: 0.15 },
  rare:      { name: 'Rare',      colour: '#5ab4ff', weight: 30, hp: 0.28, atk: 0.24 },
  epic:      { name: 'Epic',      colour: '#c678ff', weight: 12, hp: 0.42, atk: 0.36 },
  legendary: { name: 'Legendary', colour: '#ffd24a', weight: 3,  hp: 0.55, atk: 0.50 },
};

const LEGENDARY_SPECIALS = {
  knight:    { name: 'Aegis of the Crown',  ico: '🛡️', stat: 'hp',  special: 'knightShield',  specialText: 'Start every fight with +35 team shield.' },
  spearman:  { name: 'Dragonbone Pike',     ico: '🔱', stat: 'atk', special: 'spearCrit',     specialText: 'Spearmen gain +30% crit chance.' },
  monk:      { name: 'Chalice of Dawn',     ico: '🏆', stat: 'hp',  special: 'monkRevive',    specialText: 'Revive 1 fallen ally at 30% HP each fight.' },
  berserker: { name: 'Furybrand Horn',      ico: '📯', stat: 'atk', special: 'zerkLifesteal', specialText: 'Berserkers gain +20% lifesteal.' },
  ranger:    { name: 'Eagle-Eye Quiver',    ico: '🏹', stat: 'atk', special: 'rangerExtra',   specialText: 'Rangers fire an extra arrow for 60% dmg.' },
  mage:      { name: "Archmage's Prism",    ico: '💎', stat: 'atk', special: 'mageBurn',      specialText: 'Mage spells burn targets each round.' },
};

const RELIC_NAMES = {
  knight:    { hp: 'Iron Crest',       atk: 'Templar Signet',   ico: '🛡️' },
  spearman:  { hp: 'Pike Pennant',     atk: 'Honed Spearhead',  ico: '🔱' },
  monk:      { hp: 'Prayer Beads',     atk: 'Sanctified Bell',  ico: '📿' },
  berserker: { hp: 'Wolf Pelt',        atk: 'Blood Whetstone',  ico: '🪓' },
  ranger:    { hp: 'Forest Cloak',     atk: 'Fletcher Feather', ico: '🏹' },
  mage:      { hp: 'Runed Amulet',     atk: 'Arcane Focus',     ico: '🔮' },
};

function rollRarity(relicLuck, rng) {
  const boost = 1 + (relicLuck || 0);
  const w = {
    common: RELIC_RARITIES.common.weight,
    rare: RELIC_RARITIES.rare.weight * boost,
    epic: RELIC_RARITIES.epic.weight * (1 + (relicLuck || 0) * 1.4),
    legendary: RELIC_RARITIES.legendary.weight * (1 + (relicLuck || 0) * 2.0),
  };
  const tot = w.common + w.rare + w.epic + w.legendary;
  let r = rng() * tot;
  for (const k of ['common', 'rare', 'epic', 'legendary']) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return 'common';
}

export function makeRelicChoices(state, rng) {
  const allUnits = [...state.team, ...(state.bench || [])];
  const rootsPresent = [...new Set(allUnits.map(m => classRoot(m.cls)).filter(r => BASE_CLASSES.includes(r)))];
  const avail = availableClasses(state.bonus);
  const poolRoots = rootsPresent.length ? rootsPresent : avail;
  const out = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    const rarity = rollRarity(state.bonus.relicLuck || 0, rng);
    const rar = RELIC_RARITIES[rarity];
    const cls = (i < poolRoots.length ? poolRoots[i] : avail[Math.floor(rng() * avail.length)]);
    let relic;
    if (rarity === 'legendary') {
      const sp = LEGENDARY_SPECIALS[cls];
      const val = sp.stat === 'hp' ? rar.hp : rar.atk;
      relic = {
        id: `leg_${cls}`,
        name: sp.name,
        ico: sp.ico,
        cls,
        rarity,
        stat: sp.stat,
        val,
        special: sp.special,
        desc: `${CLASSES[cls].name}s +${Math.round(val * 100)}% ${sp.stat.toUpperCase()}. ${sp.specialText}`,
      };
    } else {
      const stat = rng() < 0.5 ? 'hp' : 'atk';
      const val = stat === 'hp' ? rar.hp : rar.atk;
      const rn = RELIC_NAMES[cls];
      relic = {
        id: `${rarity}_${cls}_${stat}`,
        name: `${rar.name} ${rn[stat]}`,
        ico: rn.ico,
        cls,
        rarity,
        stat,
        val,
        special: null,
        desc: `${CLASSES[cls].name}s +${Math.round(val * 100)}% ${stat.toUpperCase()} for this run.`,
      };
    }
    if (used.has(relic.id) && avail.length > 1) {
      const alt = avail.find(c => !used.has(`${rarity}_${c}_${relic.stat}`)) || cls;
      relic.cls = alt;
      relic.id = `${rarity}_${alt}_${relic.stat}`;
      relic.name = `${rar.name} ${RELIC_NAMES[alt][relic.stat]}`;
      relic.ico = RELIC_NAMES[alt].ico;
      relic.desc = `${CLASSES[alt].name}s +${Math.round(relic.val * 100)}% ${relic.stat.toUpperCase()} for this run.`;
    }
    used.add(relic.id);
    out.push(relic);
  }
  return out;
}

export function relicBonusesFor(relics, cls) {
  const root = classRoot(cls);
  const out = { hp: 1, atk: 1, specials: new Set() };
  for (const r of (relics || [])) {
    if (r.cls !== root) continue;
    if (r.stat === 'hp') out.hp += r.val;
    else if (r.stat === 'atk') out.atk += r.val;
    if (r.special) out.specials.add(r.special);
  }
  return out;
}

// ---------- XP & levelling ----------
export function xpNeeded(level) { return Math.round(12 + 7 * (level - 1) + 1.4 * (level - 1) * (level - 1)); }
export function levelMul(level) { return 1 + 0.09 * (level - 1); }

// ---------- Skill Tree (v0.5: adds Reserve Bench, Relic Hunter, Ranger, Mage) ----------
export const TREE = [
  { id: 'root',      name: 'Royal Charter',       icon: '📜', col: 1, row: 0, max: 1, base: 8,   req: [],            desc: 'Opens the royal coffers. Unlocks the first branches.' },
  { id: 'str1',      name: 'Warband Strength',    icon: '⚔️', col: 0, row: 1, max: 5, base: 10,  req: ['root'],      stat: 'str',       per: 0.06, desc: '+6% damage for every member, per level.' },
  { id: 'hp1',       name: 'Warband Health',      icon: '❤️', col: 1, row: 1, max: 5, base: 10,  req: ['root'],      stat: 'hp',        per: 0.06, desc: '+6% HP for every member, per level.' },
  { id: 'xp',        name: 'Drill Sergeant',      icon: '📈', col: 2, row: 1, max: 4, base: 14,  req: ['root'],      stat: 'xp',        per: 0.10, desc: '+10% XP gained per level.' },
  { id: 'stall',     name: 'Market Haggler',      icon: '🏪', col: 0, row: 2, max: 4, base: 22,  req: ['str1'],      stat: 'stall',     per: 0.15, desc: 'Market stall buffs & heals are 15% stronger per level.' },
  { id: 'crowns',    name: 'Crown Bonus',         icon: '👑', col: 1, row: 2, max: 5, base: 20,  req: ['hp1'],       stat: 'crowns',    per: 0.08, desc: '+8% Crowns earned per level.' },
  { id: 'veteran',   name: 'Seasoned Peasant',    icon: '🎖️', col: 2, row: 2, max: 3, base: 30,  req: ['xp'],        stat: 'startLevel',per: 1,    desc: 'Your first Peasant starts +1 level higher, per level.' },
  { id: 'quality',   name: 'Royal Smiths',        icon: '🔨', col: 0, row: 3, max: 3, base: 40,  req: ['stall'],     stat: 'quality',   per: 1,    desc: 'Better gear quality and market offers, per level.' },
  { id: 'monk',      name: 'Monk Class',          icon: '🙏', col: 1, row: 3, max: 1, base: 120, req: ['crowns'],    unit: true, achievement: 'fight8',   desc: 'Lets Peasants choose Monk (healer) at level 5.' },
  { id: 'companion', name: 'Loyal Companion',     icon: '🤝', col: 2, row: 3, max: 3, base: 45,  req: ['veteran'],   stat: 'companion', per: 0.20, desc: '+20% chance per level to start with a 2nd Peasant.' },
  { id: 'bench',     name: 'Reserve Bench',       icon: '🪑', col: 0, row: 4, max: 4, base: 35,  req: ['quality'],   stat: 'bench',     per: 1,    desc: '+1 reserve bench slot per level (up to 5). Benched units earn 50% XP.' },
  { id: 'berserker', name: 'Berserker Class',     icon: '🪓', col: 1, row: 4, max: 1, base: 200, req: ['monk'],      unit: true, achievement: 'boss1',    desc: 'Lets Peasants choose Berserker at level 5.' },
  { id: 'relicLuck', name: 'Relic Hunter',        icon: '🏺', col: 2, row: 4, max: 4, base: 45,  req: ['companion'], stat: 'relicLuck', per: 0.25, desc: '+25% Rare, Epic & Legendary boss relic odds per level.' },
  { id: 'ranger',    name: 'Ranger Class',        icon: '🏹', col: 0, row: 5, max: 1, base: 110, req: ['bench'],     unit: true, achievement: 'fights20', desc: 'Lets Peasants choose Ranger (back-row archer) at level 5.' },
  { id: 'str2',      name: 'Warband Strength II', icon: '🗡️', col: 1, row: 5, max: 5, base: 70,  req: ['berserker'], stat: 'str',       per: 0.07, desc: '+7% damage per level.' },
  { id: 'mage',      name: 'Mage Class',          icon: '🔮', col: 2, row: 5, max: 1, base: 160, req: ['relicLuck'], unit: true, achievement: 'kills100', desc: 'Lets Peasants choose Mage (back-row caster) at level 5.' },
  { id: 'hp2',       name: 'Warband Health II',   icon: '💖', col: 1, row: 6, max: 5, base: 70,  req: ['str2'],      stat: 'hp',        per: 0.07, desc: '+7% HP per level.' },
];

export const ACH_TEXT = {
  fight8: 'reach fight 8',
  boss1: 'beat the first boss',
  boss2: 'beat the second boss',
  fights20: 'win 20 fights total',
  kills100: 'slay 100 monsters total',
};

export function nodeCost(node, level) {
  return Math.round(node.base * Math.pow(1.65, level));
}

export function nodeEffectText(node, level) {
  if (node.id === 'root') return level > 0 ? 'Branches unlocked' : 'Unlocks the first branches';
  if (node.unit) {
    const label = CLASSES[node.id]?.name || node.id;
    return level > 0 ? label + ' unlocked at Lv 5' : 'Unlocks ' + label + ' at Lv 5';
  }
  if (node.stat === 'str') return '+' + Math.round(level * node.per * 100) + '% damage';
  if (node.stat === 'hp') return '+' + Math.round(level * node.per * 100) + '% HP';
  if (node.stat === 'xp') return '+' + Math.round(level * node.per * 100) + '% XP';
  if (node.stat === 'stall') return '+' + Math.round(level * node.per * 100) + '% stall power';
  if (node.stat === 'crowns') return '+' + Math.round(level * node.per * 100) + '% Crowns';
  if (node.stat === 'startLevel') return 'Start at Lv ' + (1 + level * node.per);
  if (node.stat === 'quality') return '+' + (level * node.per) + ' gear quality';
  if (node.stat === 'companion') return Math.round(level * node.per * 100) + '% chance of 2nd Peasant';
  if (node.stat === 'bench') return (1 + level * node.per) + ' bench slots';
  if (node.stat === 'relicLuck') return '+' + Math.round(level * node.per * 100) + '% rare+ relic odds';
  return 'Lv ' + level;
}

const OLD_TREE_V1 = { root: [10, 1], str1: [15, 5], hp1: [15, 5], size1: [20, 4], stall: [30, 4], knights: [40, 3], crowns: [25, 5], str2: [60, 5], hp2: [60, 5], spearman: [150, 1], size2: [90, 4], monk: [250, 1] };
function oldCost(base, level) { return Math.round(base * Math.pow(1.6, level)); }

export function defaultSave() {
  return {
    crowns: 0, tree: {}, ach: {},
    best: 0, bestFight: 0, runs: 0,
    totalFights: 0, totalKills: 0,
    muted: false, volume: 0.7,
    travelSpeed: 1, fightSpeed: 1,
    v: SAVE_VERSION, refunded: 0, refundNotice: false,
  };
}

export function loadSave(storage) {
  const d = defaultSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return d;
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return d;
    d.crowns = Math.max(0, Math.floor(+o.crowns || 0));
    d.best = Math.max(0, Math.floor(+o.best || 0));
    d.bestFight = Math.max(0, Math.floor(+o.bestFight || 0));
    d.runs = Math.max(0, Math.floor(+o.runs || 0));
    d.totalFights = Math.max(0, Math.floor(+o.totalFights || d.bestFight || 0));
    d.totalKills = Math.max(0, Math.floor(+o.totalKills || 0));
    d.muted = !!o.muted;
    d.volume = typeof o.volume === 'number' ? Math.max(0, Math.min(1, o.volume)) : 0.7;
    const oldSp = [1, 2, 4].includes(o.speed) ? o.speed : 1;
    d.fightSpeed = [1, 2, 4].includes(o.fightSpeed) ? o.fightSpeed : oldSp;
    d.travelSpeed = [1, 2, 4].includes(o.travelSpeed) ? o.travelSpeed : 1;
    if (o.ach && typeof o.ach === 'object') for (const k of Object.keys(o.ach)) if (o.ach[k]) d.ach[k] = true;

    const ver = +o.v || 1;
    if (ver < 2) {
      let refund = 0;
      if (o.tree && typeof o.tree === 'object') for (const id of Object.keys(OLD_TREE_V1)) {
        const [base, max] = OLD_TREE_V1[id];
        const l = Math.min(max, Math.max(0, Math.floor(+o.tree[id] || 0)));
        for (let i = 0; i < l; i++) refund += oldCost(base, i);
      }
      d.crowns += refund; d.refunded = refund; d.refundNotice = refund > 0; d.tree = {};
    } else {
      // Safe v0.2-v0.4 -> v0.5 migration: keep all matching nodes, refund any removed node
      let refund = 0;
      if (o.tree && typeof o.tree === 'object') {
        for (const id of Object.keys(o.tree)) {
          const n = TREE.find(q => q.id === id);
          const l = Math.max(0, Math.floor(+o.tree[id] || 0));
          if (!l) continue;
          if (n) d.tree[id] = Math.min(n.max, l);
          else { for (let i = 0; i < l; i++) refund += Math.round(20 * Math.pow(1.65, i)); }
        }
      }
      d.crowns += refund;
      d.refunded = Math.max(0, Math.floor(+o.refunded || 0)) + refund;
      d.refundNotice = !!o.refundNotice || refund > 0;
    }
  } catch (e) {}
  return d;
}

export function writeSave(storage, save) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch (e) { return false; }
}

export function levelOf(save, id) { return save.tree[id] | 0; }
export function prereqMet(save, node) { return !node.req.length || node.req.every(r => levelOf(save, r) > 0); }

export function nodeState(save, node) {
  const lvl = levelOf(save, node.id);
  if (lvl >= node.max) return { state: 'maxed', lvl };
  if (!prereqMet(save, node)) return { state: 'locked', lvl };
  if (node.achievement && !save.ach[node.achievement]) return { state: 'achievement', lvl };
  const cost = nodeCost(node, lvl);
  return { state: save.crowns >= cost ? 'buyable' : 'poor', lvl, cost };
}

export function buyNode(save, id) {
  const node = TREE.find(n => n.id === id);
  if (!node) return { ok: false, why: 'unknown' };
  const st = nodeState(save, node);
  if (st.state !== 'buyable') return { ok: false, why: st.state };
  save.crowns -= st.cost;
  save.tree[id] = st.lvl + 1;
  return { ok: true, cost: st.cost };
}

export function bonuses(save) {
  const b = { str: 1, hp: 1, xp: 1, stall: 1, crowns: 1, startLevel: 1, companion: 0, quality: 0, bench: 1, relicLuck: 0, monk: false, berserker: false, ranger: false, mage: false };
  for (const n of TREE) {
    const l = levelOf(save, n.id);
    if (!l) continue;
    if (n.unit) { b[n.id] = true; continue; }
    if (!n.stat) continue;
    b[n.stat] += n.per * l;
  }
  return b;
}

export function availableClasses(bonus) {
  const out = ['knight', 'spearman'];
  if (bonus.monk) out.push('monk');
  if (bonus.berserker) out.push('berserker');
  if (bonus.ranger) out.push('ranger');
  if (bonus.mage) out.push('mage');
  return out;
}

// ---------- Difficulty ----------
export function actOf(fightNo) { return Math.floor((fightNo - 1) / 10); }
export function isBossFight(fightNo) { return fightNo % 10 === 0; }

export const DIFF = { hpPer: 0.21, atkPer: 0.125, hpAct: 0.50, atkAct: 0.35, late: 1.05, lateFrom: 10 };

export function enemyScale(fightNo) {
  const act = actOf(fightNo);
  const f = fightNo - 1;
  const late = Math.pow(DIFF.late, Math.max(0, fightNo - DIFF.lateFrom));
  return {
    hp: (1 + DIFF.hpPer * f) * (1 + DIFF.hpAct * act) * late,
    atk: (1 + DIFF.atkPer * f) * (1 + DIFF.atkAct * act) * late,
    act,
  };
}

export function encounterFor(fightNo, rng = Math.random) {
  const list = [];
  const act = actOf(fightNo);
  if (isBossFight(fightNo)) {
    list.push('boss');
    const adds = 2 + act;
    for (let i = 0; i < adds; i++) list.push(i % 2 ? 'skeleton' : 'goblin');
    return list;
  }
  const inAct = ((fightNo - 1) % 10) + 1;
  const total = Math.min(9, 2 + Math.floor((inAct - 1) * 0.6) + act * 2);
  for (let i = 0; i < total; i++) {
    const r = rng();
    let kind = 'goblin';
    if (fightNo >= 4 && r > 0.8) kind = 'troll';
    else if (fightNo >= 3 && r > 0.62 && r <= 0.8) kind = 'skeleton';
    if (kind === 'troll' && list.filter(k => k === 'troll').length >= 1 + act) kind = 'goblin';
    list.push(kind);
  }
  if (fightNo >= 5 && !list.includes('troll') && rng() < 0.5) list[list.length - 1] = 'troll';
  if (fightNo >= 3 && !list.includes('skeleton')) list[0] = 'skeleton';
  return list;
}

export function crownsFor(run, bonusMul) {
  const distance = Math.floor(run.distance / 7);
  const kills = Math.floor(run.kills * 0.5);
  const fights = run.fightsWon * 3;
  const bosses = run.bosses * 45;
  const sub = distance + kills + fights + bosses;
  const total = Math.round(sub * bonusMul);
  return { distance, kills, fights, bosses, bonus: total - sub, total };
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Warband & Bench Members ----------
let nextId = 1;
export function makeMember(slot, level = 1, bonus = { hp: 1, str: 1 }, relics = []) {
  const m = {
    id: nextId++, cls: 'peasant', level, xp: 0, slot, hp: 1, maxHp: 1, alive: true,
    bonusHp: 0, bonusAtk: 0, skills: [], gear: { sword: null, shield: null, helmet: null },
    pendingChoice: false,
  };
  recalc(m, bonus, relics);
  m.hp = m.maxHp;
  if (nextChoicesFor(m)) m.pendingChoice = true;
  return m;
}

export function recalc(m, bonus, relics = []) {
  const c = CLASSES[m.cls] || CLASSES.peasant;
  const rb = relicBonusesFor(relics, m.cls);
  const lm = levelMul(m.level);
  const gearHp = m.gear.helmet ? m.gear.helmet.val : 0;
  const oldMax = m.maxHp;
  m.maxHp = Math.round(((c.hp + m.bonusHp + gearHp) * lm) * (bonus.hp || 1) * rb.hp);
  if (oldMax > 1 && m.alive) m.hp = Math.min(m.maxHp, m.hp + Math.max(0, m.maxHp - oldMax));
  else if (m.alive) m.hp = Math.min(m.maxHp, m.hp);
  const gearAtk = m.gear.sword ? m.gear.sword.val : 0;
  m.atk = +(((c.atk + m.bonusAtk + gearAtk) * lm) * (bonus.str || 1) * rb.atk).toFixed(2);
  const gearDef = m.gear.shield ? m.gear.shield.val : 0;
  m.def = Math.min(0.65, c.def + gearDef + (m.skills.includes('tough') ? 0.15 : 0));
}

export function recalcAll(state) {
  for (const m of state.team) recalc(m, state.bonus, state.relics);
  for (const m of (state.bench || [])) recalc(m, state.bonus, state.relics);
}

export function rowOf(m) { return m.slot < 3 ? 0 : 1; }
export function teamAlive(team) { return team.filter(m => m.alive); }
export function freeSlot(team) {
  for (const s of [0, 1, 2, 3, 4]) if (!team.some(m => m.slot === s)) return s;
  return -1;
}

export function swapSlots(team, s1, s2) {
  const a = team.find(m => m.slot === s1);
  const b = team.find(m => m.slot === s2);
  if (a) a.slot = s2;
  if (b) b.slot = s1;
}

export function swapTeamBench(state, activeSlot, benchIdx) {
  const bench = state.bench || [];
  const active = state.team.find(m => m.slot === activeSlot);
  const reserve = bench[benchIdx];
  if (!active && !reserve) return false;
  if (active && reserve) {
    reserve.slot = activeSlot;
    active.slot = -1;
    state.team = state.team.filter(m => m !== active);
    state.team.push(reserve);
    bench[benchIdx] = active;
    return true;
  }
  if (!active && reserve && state.team.length < MAX_TEAM) {
    reserve.slot = activeSlot;
    bench.splice(benchIdx, 1);
    state.team.push(reserve);
    return true;
  }
  if (active && !reserve && state.team.length > 1 && bench.length < (state.bonus.bench || 1)) {
    active.slot = -1;
    state.team = state.team.filter(m => m !== active);
    bench.push(active);
    return true;
  }
  return false;
}

export function dismissMember(state, id) {
  const total = state.team.length + (state.bench?.length || 0);
  if (total <= 1) return false;
  const ti = state.team.findIndex(m => m.id === id);
  if (ti >= 0) {
    if (state.team.length === 1 && state.bench?.length) {
      // Promote first bench unit into vacated slot
      const promoted = state.bench.shift();
      promoted.slot = state.team[ti].slot;
      state.team.splice(ti, 1, promoted);
    } else if (state.team.length > 1) {
      state.team.splice(ti, 1);
    } else return false;
    return true;
  }
  const bi = (state.bench || []).findIndex(m => m.id === id);
  if (bi >= 0) { state.bench.splice(bi, 1); return true; }
  return false;
}

export function grantXp(state, amount) {
  const events = [];
  const amt = amount * (state.bonus.xp || 1);
  const give = (list, mul) => {
    for (const m of list) {
      if (m.level >= MAX_LEVEL) continue;
      m.xp += amt * mul;
      while (m.level < MAX_LEVEL && m.xp >= xpNeeded(m.level)) {
        m.xp -= xpNeeded(m.level);
        m.level++;
        events.push({ type: 'level', id: m.id, level: m.level });
        if (nextChoicesFor(m)) m.pendingChoice = true;
      }
      recalc(m, state.bonus, state.relics);
    }
  };
  give(state.team, 1.0);
  give(state.bench || [], 0.5); // Benched units gain half XP!
  return events;
}

export function promote(m, cls, bonus, relics = []) {
  m.cls = cls;
  m.pendingChoice = !!nextChoicesFor(m);
  recalc(m, bonus, relics);
  m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.35);
}

export function autoFormation(team) {
  const alive = team.filter(m => m.alive);
  const score = (m) => (CLASSES[m.cls].front ? 0 : 2) - (CLASSES[m.cls].def || 0);
  const sorted = alive.slice().sort((a, b) => score(a) - score(b));
  const frontCount = Math.min(3, Math.max(1, alive.length - Math.min(2, sorted.filter(m => !CLASSES[m.cls].front).length)));
  const slots = [];
  sorted.forEach((m, i) => slots.push(i < frontCount ? i : 3 + (i - frontCount)));
  sorted.forEach((m, i) => { m.slot = slots[i]; });
  for (const m of team) if (!m.alive) { if (team.some(o => o !== m && o.slot === m.slot)) { const f = freeSlot(team.filter(o => o !== m)); if (f >= 0) m.slot = f; } }
}

// ---------- Battle Engine (all 6 class trees + relics + projectiles + status effects) ----------
export function makeMonsters(fightNo, rng) {
  const kinds = encounterFor(fightNo, rng);
  const sc = enemyScale(fightNo);
  const armoured = actOf(fightNo) >= 1;
  return kinds.map((k, i) => {
    const m = MONSTERS[k];
    const hp = m.hp * sc.hp * (armoured && k !== 'boss' ? 1.3 : 1);
    return { kind: k, hp, maxHp: hp, atk: m.atk * sc.atk * (armoured && k !== 'boss' ? 1.15 : 1), alive: true, armoured: armoured && k !== 'boss', enraged: false, marked: false, snared: false, burn: 0, idx: i };
  });
}

function living(ms) { return ms.filter(m => m.alive); }

export function startFightRelics(state) {
  const events = [];
  for (const m of state.team) {
    if (!m.alive) continue;
    const rb = relicBonusesFor(state.relics, m.cls);
    if (rb.specials.has('knightShield')) {
      state.shield = (state.shield || 0) + 35;
      events.push({ type: 'absorb', target: m, amt: 35 });
    }
    if (rb.specials.has('monkRevive')) {
      const fallen = state.team.find(a => !a.alive);
      if (fallen) {
        fallen.alive = true; fallen.hp = Math.round(fallen.maxHp * 0.3);
        events.push({ type: 'heal', src: m.id, target: fallen, amt: fallen.hp });
      }
    }
  }
  return events;
}

export function canAct(m) {
  const c = CLASSES[m.cls];
  if (!m.alive) return false;
  if (rowOf(m) === 0) return true;
  return c.reach || c.heal || c.ranged;
}

function pickMonsterFor(m, mons, rng) {
  const alive = living(mons);
  if (!alive.length) return null;
  if (m.cls === 'sniper') {
    return alive.slice().sort((a, b) => a.hp - b.hp)[0];
  }
  const root = classRoot(m.cls);
  if (root === 'knight') {
    const g = alive.filter(x => MONSTERS[x.kind].swarm);
    if (g.length) return g[Math.floor(rng() * g.length)];
  }
  if (root === 'spearman') {
    const b = alive.filter(x => MONSTERS[x.kind].big);
    if (b.length) return b[Math.floor(rng() * b.length)];
  }
  return alive[Math.floor(rng() * alive.length)];
}

function hitMonster(state, m, t, dmg, events, proj = null) {
  const root = classRoot(m.cls);
  if (root === 'knight' && MONSTERS[t.kind].swarm) dmg *= 1.5;
  if (root === 'spearman' && MONSTERS[t.kind].big) dmg *= 1.6;
  if (m.cls === 'inquisitor' && (t.kind === 'skeleton' || t.kind === 'boss')) dmg *= 1.8;
  if (m.cls === 'dragoon' && t.kind === 'boss') dmg *= 1.25;
  if (t.marked) dmg *= 1.3;
  t.hp -= dmg; t.hit = 1;
  const killed = t.hp <= 0 && t.alive;
  if (killed) {
    t.alive = false;
    // Ember Witch burn spreads on kill
    if (t.burn > 0) {
      const next = living(state.monsters)[0];
      if (next) next.burn = Math.max(next.burn, t.burn);
    }
  }
  events.push({ type: 'hit', src: m.id, target: t, dmg, killed, proj });
  return killed ? 1 : 0;
}

export function crewTurn(state, rng) {
  const events = [];
  let kills = 0;
  const team = state.team;
  const mons = state.monsters;
  const hasWarchief = team.some(u => u.alive && u.cls === 'warchief');

  for (const m of team) {
    if (!m.alive) continue;
    const c = CLASSES[m.cls];
    const rb = relicBonusesFor(state.relics, m.cls);

    // Pure / hybrid healers (Monk, Abbot, Saint, Inquisitor)
    if (c.heal) {
      const hurt = teamAlive(team).filter(a => a.hp < a.maxHp - 0.5).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      const count = m.cls === 'saint' ? hurt.length : m.cls === 'abbot' ? 2 : 1;
      if (hurt.length) {
        m.acted = 1;
        for (let i = 0; i < count && i < hurt.length; i++) {
          const a = hurt[i];
          const amt = Math.min(a.maxHp - a.hp, m.atk * (m.cls === 'saint' ? 1.55 : m.cls === 'abbot' ? 1.65 : 1.85) * state.atkBuff);
          a.hp += amt;
          events.push({ type: 'heal', src: m.id, target: a, amt });
        }
        if (m.cls === 'saint') { state.shield = (state.shield || 0) + 8; }
        if (m.cls !== 'inquisitor') continue;
      }
    }

    if (!canAct(m)) { events.push({ type: 'idle', src: m.id }); continue; }
    const t = pickMonsterFor(m, mons, rng);
    if (!t) break;
    m.acted = 1;

    let dmg = m.atk * state.atkBuff * (c.heal ? 0.9 : 1) * (0.9 + rng() * 0.2);
    if (m.skills.includes('keen')) dmg *= 1.2;
    if (hasWarchief && rowOf(m) === 0) dmg *= 1.2;
    if (m.cls === 'crusader') dmg *= 1.35;
    if (m.cls === 'hermit') dmg *= 1.4;
    if (m.cls === 'warlord' && m.hp < m.maxHp * 0.5) dmg *= 1.3;
    if (m.cls === 'bloodrager') dmg *= 1 + 0.8 * (1 - m.hp / m.maxHp);
    if (m.cls === 'ravager') dmg *= 1 + 1.2 * (1 - m.hp / m.maxHp);
    if (m.cls === 'lancer' && state.round === 0) dmg *= 1.65;
    if (m.cls === 'dragoon' && state.round === 0) dmg *= 2.4;

    // Crits
    let critChance = 0;
    if (m.cls === 'marksman') critChance += 0.30;
    if (m.cls === 'sniper') critChance = 1.0;
    if (m.cls === 'ravager') critChance += 0.25;
    if (rb.specials.has('spearCrit')) critChance += 0.30;
    if (critChance > 0 && rng() < critChance) dmg *= (m.cls === 'sniper' ? 2.2 : 1.8);

    const proj = c.ranged ? (classRoot(m.cls) === 'mage' ? (m.cls === 'frostmage' || m.cls === 'glacierwarden' ? 'ice' : m.cls === 'stormcaller' ? 'bolt' : 'fire') : 'arrow') : null;

    // Multi-target & special attack patterns
    if (m.cls === 'infernolord') {
      for (const foe of living(mons)) kills += hitMonster(state, m, foe, dmg * 0.70, events, 'fire');
    } else if (m.cls === 'reaver') {
      const aliveFoes = living(mons);
      const frontFoes = aliveFoes.slice(0, Math.min(4, aliveFoes.length));
      for (const foe of frontFoes) kills += hitMonster(state, m, foe, dmg * 0.75, events, proj);
    } else if (m.cls === 'pikeman') {
      const aliveFoes = living(mons);
      kills += hitMonster(state, m, t, dmg * 0.9, events, proj);
      const second = aliveFoes.find(x => x !== t);
      if (second) kills += hitMonster(state, m, second, dmg * 0.9, events, proj);
    } else if (m.cls === 'glaivemaster' || m.cls === 'arbalest' || m.cls === 'stormcaller') {
      const targets = [t, ...living(mons).filter(x => x !== t).slice(0, 2)];
      const mul = m.cls === 'arbalest' ? 0.80 : m.cls === 'stormcaller' ? 0.75 : 0.65;
      for (const foe of targets) kills += hitMonster(state, m, foe, dmg * mul, events, proj);
    } else if (m.cls === 'skirmisher' || m.cls === 'zealot') {
      kills += hitMonster(state, m, t, dmg * 0.65, events, proj);
      const t2 = t.alive ? t : pickMonsterFor(m, mons, rng);
      if (t2) kills += hitMonster(state, m, t2, dmg * 0.65, events, proj);
      if (m.cls === 'zealot') {
        const hurt = teamAlive(team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (hurt && hurt.hp < hurt.maxHp) { const amt = Math.min(hurt.maxHp - hurt.hp, dmg * 0.45); hurt.hp += amt; events.push({ type: 'heal', src: m.id, target: hurt, amt }); }
      }
    } else {
      kills += hitMonster(state, m, t, dmg, events, proj);
      // Secondary cleave / fireball / crusader / beastmaster / ranger legendary
      if (m.cls === 'halberdier' || m.cls === 'pyromancer' || m.cls === 'crusader' || m.cls === 'beastmaster' || m.skills.includes('cleave') || rb.specials.has('rangerExtra')) {
        const others = living(mons).filter(x => x !== t);
        const sec = others.length ? others[Math.floor(rng() * others.length)] : (rb.specials.has('rangerExtra') && t.alive ? t : null);
        if (sec) {
          const mul = m.cls === 'beastmaster' ? 0.75 : m.cls === 'pyromancer' ? 0.55 : m.cls === 'crusader' ? 0.40 : rb.specials.has('rangerExtra') ? 0.60 : 0.50;
          kills += hitMonster(state, m, sec, dmg * mul, events, proj);
        }
      }
    }

    // Status effects & on-hit utility
    if (m.cls === 'hunter' || m.cls === 'beastmaster') t.marked = true;
    if (m.cls === 'trapper' && t.alive && rng() < 0.45) t.snared = true;
    if ((m.cls === 'frostmage' || m.cls === 'glacierwarden') && t.alive && rng() < 0.35) t.snared = true;
    if (m.cls === 'emberwitch' || rb.specials.has('mageBurn')) { if (t.alive) t.burn = Math.max(t.burn, dmg * 0.25); }
    if (m.cls === 'glacierwarden') { state.shield = (state.shield || 0) + 16; }
    if (m.cls === 'hermit') { state.shield = (state.shield || 0) + 12; }
    if (m.cls === 'templar' || m.cls === 'battlepriest') {
      const hurt = teamAlive(team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt && hurt.hp < hurt.maxHp) {
        const amt = Math.min(hurt.maxHp - hurt.hp, dmg * (m.cls === 'battlepriest' ? 0.50 : 0.25));
        hurt.hp += amt;
        events.push({ type: 'heal', src: m.id, target: hurt, amt });
      }
    }
    // Lifesteal (Wildheart or Berserker Legendary)
    const ls = (m.cls === 'wildheart' ? 0.30 : 0) + (rb.specials.has('zerkLifesteal') ? 0.20 : 0);
    if (ls > 0 && m.alive && m.hp < m.maxHp) {
      const amt = Math.min(m.maxHp - m.hp, dmg * ls);
      m.hp += amt;
      events.push({ type: 'heal', src: m.id, target: m, amt });
    }
  }

  // Round-end passives: Paladin self-heal, Bulwark shield, Monster burns
  for (const m of team) {
    if (!m.alive) continue;
    if (m.cls === 'paladin' && m.hp < m.maxHp) {
      const amt = Math.min(m.maxHp - m.hp, m.maxHp * 0.06);
      m.hp += amt;
      events.push({ type: 'heal', src: m.id, target: m, amt });
    }
    if (m.cls === 'bulwark') { state.shield = (state.shield || 0) + 10; }
  }
  for (const foe of living(mons)) {
    if (foe.burn > 0) {
      foe.hp -= foe.burn;
      if (foe.hp <= 0) {
        foe.alive = false; kills++;
        const next = living(mons)[0];
        if (next) next.burn = Math.max(next.burn, foe.burn);
      }
      events.push({ type: 'hit', src: team[0]?.id, target: foe, dmg: foe.burn, killed: !foe.alive, proj: 'fire' });
    }
  }

  state.kills = (state.kills || 0) + kills;
  const boss = mons.find(x => x.kind === 'boss');
  if (boss && boss.alive && !boss.enraged && boss.hp <= boss.maxHp * 0.5) { boss.enraged = true; events.push({ type: 'enrage', target: boss }); }
  return { events, kills };
}

export function damageMember(state, c, dmg, events, src) {
  const raw = dmg;
  dmg *= (1 - c.def);
  if (state.shield > 0) { const absorbed = Math.min(state.shield, dmg); state.shield -= absorbed; dmg -= absorbed; if (absorbed > 0) events.push({ type: 'absorb', target: c, amt: absorbed }); }
  c.hp -= dmg; c.hit = 1;
  const died = c.hp <= 0 && c.alive;
  if (died) { c.alive = false; c.hp = 0; }
  events.push({ type: 'hurt', src, target: c, dmg, died });
  if (src && src.alive) {
    let refl = c.skills.includes('thorns') ? 3 : 0;
    if (c.cls === 'warden') refl += raw * 0.35;
    if (refl > 0) {
      src.hp -= refl;
      if (src.hp <= 0) { src.alive = false; state.kills = (state.kills || 0) + 1; events.push({ type: 'thorns', target: src, killed: true }); }
    }
  }
  return died;
}

export function monsterTargets(state, mon) {
  const alive = teamAlive(state.team);
  const front = alive.filter(c => rowOf(c) === 0);
  const back = alive.filter(c => rowOf(c) === 1);
  if (MONSTERS[mon.kind].ranged) return back.length ? back : front;
  // Taunt: Guardian / Bulwark / Warden draw melee aggro first!
  const taunts = front.filter(c => c.cls === 'guardian' || c.cls === 'bulwark' || c.cls === 'warden');
  if (taunts.length) return taunts;
  return front.length ? front : back;
}

export function monsterTurn(state, rng) {
  const events = [];
  for (const mon of state.monsters) {
    if (!mon.alive) continue;
    if (mon.snared) {
      mon.snared = false;
      events.push({ type: 'snared', target: mon });
      continue;
    }
    mon.acted = 1;
    if (mon.kind === 'boss') {
      const alive = teamAlive(state.team);
      const front = alive.filter(c => rowOf(c) === 0);
      const targets = mon.enraged ? alive : (front.length ? front : alive);
      for (const c of targets) {
        const dmg = mon.atk * (mon.enraged ? 1.35 : 1) * (rowOf(c) === 1 && mon.enraged ? 0.7 : 1) * (0.9 + rng() * 0.2);
        damageMember(state, c, dmg, events, mon);
      }
      continue;
    }
    const pool = monsterTargets(state, mon);
    if (!pool.length) break;
    const t = pool[Math.floor(rng() * pool.length)];
    damageMember(state, t, mon.atk * (0.9 + rng() * 0.2), events, mon);
  }
  state.round = (state.round || 0) + 1;
  return { events };
}

export function battleOver(state) {
  if (!living(state.monsters).length) return 'win';
  if (!teamAlive(state.team).length) return 'lose';
  if (state.round > 60) return 'lose';
  return null;
}

// ---------- Market Stall Offers (Free, 4 offers, pick 2!) ----------
function pickQuality(fightNo, bonusQ, rng) {
  const score = (fightNo / 16) + bonusQ * 0.35 + rng();
  if (score > 1.55) return 2;
  if (score > 0.85) return 1;
  return 0;
}

export function makeStallOffers(state, rng) {
  const f = state.fightNo;
  const b = state.bonus;
  const offers = [];

  // Recruit appears roughly every 3rd stall (fights 2, 5, 8, 11, ...)
  const recruitDue = (f - (state.lastRecruitOffer || -1)) >= 3;
  if (recruitDue) {
    offers.push({ kind: 'recruit', ico: '🧑‍🌾', title: 'New Peasant', sub: 'Joins your team or bench!', cls: 'recruit' });
    state.lastRecruitOffer = f;
  }

  const atkPct = Math.round(10 * (b.stall || 1));
  const healPct = Math.round(45 * (b.stall || 1));

  const generators = [
    () => ({ kind: 'atkBuff', ico: '⚒️', title: '+' + atkPct + '% Warband ATK', sub: 'Permanent attack buff this run', val: atkPct / 100, cls: 'up' }),
    () => ({ kind: 'healAll', ico: '✚', title: 'Field Healer', sub: `Heal all +${healPct}% & revive fallen`, val: healPct / 100, cls: 'recruit' }),
    () => {
      const k = ['sword', 'shield', 'helmet'][Math.floor(rng() * 3)];
      const q = pickQuality(f, b.quality, rng);
      const val = k === 'shield' ? +(GEAR[k].base * QUALITY[q].mul).toFixed(2) : Math.round(GEAR[k].base * QUALITY[q].mul);
      const stat = k === 'shield' ? '+' + Math.round(val * 100) + '% DEF' : k === 'sword' ? '+' + val + ' ATK' : '+' + val + ' HP';
      return { kind: 'gear', gear: k, q, val, ico: GEAR[k].ico, title: QUALITY[q].name + ' ' + GEAR[k].name, sub: stat + ' for one unit', cls: 'gear q' + q };
    },
    () => {
      const val = Math.round((16 + f * 1.8) * (1 + b.quality * 0.15));
      return { kind: 'hp', val, ico: '❤️', title: '+' + val + ' Max HP', sub: 'Boosts one unit + heals', cls: 'up' };
    },
    () => {
      const val = +(3.5 + f * 0.35 + b.quality * 0.7).toFixed(1);
      return { kind: 'atk', val, ico: '⚔️', title: '+' + val + ' Base ATK', sub: 'Boosts one unit permanently', cls: 'up' };
    },
    () => {
      const sk = SKILL_KEYS[Math.floor(rng() * SKILL_KEYS.length)];
      return { kind: 'skill', skill: sk, ico: SKILLS[sk].ico, title: SKILLS[sk].name, sub: SKILLS[sk].desc, cls: 'skill' };
    },
  ];

  let guard = 0;
  while (offers.length < 4 && guard++ < 40) {
    const o = generators[Math.floor(rng() * generators.length)]();
    if (offers.some(x => x.kind === o.kind && x.gear === o.gear && x.skill === o.skill)) continue;
    offers.push(o);
  }
  for (let i = offers.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [offers[i], offers[j]] = [offers[j], offers[i]]; }
  return offers;
}

export function offerNeedsMember(offer) {
  return offer.kind === 'gear' || offer.kind === 'hp' || offer.kind === 'atk' || offer.kind === 'skill';
}

export function recruitStatus(state) {
  if (state.team.length < MAX_TEAM) return 'team';
  if ((state.bench || []).length < (state.bonus.bench || 1)) return 'bench';
  return 'full';
}

export function makeRecruitMember(state) {
  const all = [...state.team, ...(state.bench || [])];
  const avg = all.reduce((s, x) => s + x.level, 0) / Math.max(1, all.length);
  const lvl = Math.max(1, Math.floor(avg * 0.6));
  const m = makeMember(-1, lvl, state.bonus, state.relics);
  m.hp = m.maxHp;
  return m;
}

export function applyOffer(state, offer, member = null) {
  const b = state.bonus;
  if (offer.kind === 'atkBuff') {
    state.atkBuff = +(state.atkBuff + offer.val).toFixed(2);
    return { ok: true };
  }
  if (offer.kind === 'healAll') {
    for (const c of [...state.team, ...(state.bench || [])]) {
      if (c.alive) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * offer.val);
      else { c.alive = true; c.hp = Math.round(c.maxHp * 0.45); }
    }
    return { ok: true };
  }
  if (offer.kind === 'recruit') {
    const m = makeRecruitMember(state);
    const st = recruitStatus(state);
    if (st === 'team') {
      const slot = freeSlot(state.team);
      m.slot = slot < 0 ? 3 : slot;
      state.team.push(m);
      return { ok: true, member: m, where: 'team' };
    }
    if (st === 'bench') {
      m.slot = -1;
      state.bench.push(m);
      return { ok: true, member: m, where: 'bench' };
    }
    // Both team and bench are full: caller must choose who leaves (member = unit to dismiss)
    if (member) {
      const inTeam = state.team.findIndex(x => x.id === member.id);
      if (inTeam >= 0) {
        m.slot = state.team[inTeam].slot;
        state.team.splice(inTeam, 1, m);
        return { ok: true, member: m, where: 'team', replaced: member };
      }
      const inBench = (state.bench || []).findIndex(x => x.id === member.id);
      if (inBench >= 0) {
        m.slot = -1;
        state.bench.splice(inBench, 1, m);
        return { ok: true, member: m, where: 'bench', replaced: member };
      }
    }
    return { ok: false, needsReplace: true };
  }
  if (!member) return { ok: false };
  if (offer.kind === 'hp') {
    member.bonusHp += offer.val;
    recalc(member, b, state.relics);
    member.hp = Math.min(member.maxHp, member.hp + offer.val * levelMul(member.level));
  } else if (offer.kind === 'atk') {
    member.bonusAtk += offer.val;
    recalc(member, b, state.relics);
  } else if (offer.kind === 'skill') {
    if (!member.skills.includes(offer.skill)) member.skills.push(offer.skill);
    recalc(member, b, state.relics);
  } else if (offer.kind === 'gear') {
    const cur = member.gear[offer.gear];
    member.gear[offer.gear] = { q: offer.q, val: offer.val, replaced: cur ? cur.val : 0 };
    recalc(member, b, state.relics);
  }
  return { ok: true };
}
