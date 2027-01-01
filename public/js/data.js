// Crown Crew v1.1: data, saving/migration, 10-rank mastery + perks, class skill-tree nodes, parchment biome map.
// market stalls (pick 2 of 4), reserve bench, and pure battle engine (no DOM, no Three.js).

export const VERSION = 'v1.1';
export const SAVE_KEY = 'crowncrew.save.v1';
export const SAVE_VERSION = 9;
export const SKILL_MAX = 100;
export const SKILL_GAIN = 25;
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

  // Squire tree (front-row shield-bearer who guards the back row)
  squire:         { name: 'Squire',          root: 'squire', tier: 1, next: ['shieldbearer', 'bannerman'],   hp: 76,  atk: 8,  def: 0.22, reach: false, heal: false, ranged: false, front: true, ico: '🛡️', colour: '#5dade2', desc: 'Shield-bearer: absorbs 40% of damage aimed at the back row.' },
  shieldbearer:   { name: 'Shieldbearer',    root: 'squire', tier: 2, next: ['aegisknight', 'sentinel'],     hp: 102, atk: 11, def: 0.34, reach: false, heal: false, ranged: false, front: true, ico: '🧱', colour: '#3498db', desc: 'Stalwart Guard: absorbs 55% of back-row hits.' },
  bannerman:      { name: 'Bannerman',       root: 'squire', tier: 2, next: ['herald', 'standardbearer'],    hp: 94,  atk: 13, def: 0.28, reach: false, heal: false, ranged: false, front: true, ico: '🚩', colour: '#85c1e9', desc: 'Guards back row & grants front allies +12% ATK.' },
  aegisknight:    { name: 'Aegis Knight',    root: 'squire', tier: 3, hp: 128, atk: 14, def: 0.42, reach: false, heal: false, ranged: false, front: true, ico: '⚜️', colour: '#2471a3', desc: 'Absorbs 65% of back-row hits & reflects 30% dmg.' },
  sentinel:       { name: 'Sentinel',        root: 'squire', tier: 3, hp: 118, atk: 15, def: 0.38, reach: false, heal: false, ranged: false, front: true, ico: '👁️', colour: '#5499c7', desc: 'Guards back row & grants +8 team shield each round.' },
  herald:         { name: 'Herald',          root: 'squire', tier: 3, hp: 112, atk: 16, def: 0.32, reach: false, heal: false, ranged: false, front: true, ico: '🎺', colour: '#aed6f1', desc: 'Guards back row & boosts team ATK +18%.' },
  standardbearer: { name: 'Standard Bearer', root: 'squire', tier: 3, hp: 116, atk: 17, def: 0.34, reach: false, heal: false, ranged: false, front: true, ico: '🏴', colour: '#2e86c1', desc: 'Guards back row, +12% team ATK & +8 shield/turn.' },

  // Axeman tree (front-row cleaver hitting 2+ enemies)
  axeman:      { name: 'Axeman',      root: 'axeman', tier: 1, next: ['executioner', 'marauder'],  hp: 70,  atk: 13, def: 0.04, reach: false, heal: false, ranged: false, front: true, ico: '🪓', colour: '#d35400', desc: 'Heavy Cleaver: hits 2 enemies every turn (100% + 75%).' },
  executioner: { name: 'Executioner', root: 'axeman', tier: 2, next: ['headsman', 'butcher'],      hp: 90,  atk: 19, def: 0.06, reach: false, heal: false, ranged: false, front: true, ico: '⚔️', colour: '#ba4a00', desc: 'Cleaves 2 foes; +50% dmg vs enemies below 50% HP.' },
  marauder:    { name: 'Marauder',    root: 'axeman', tier: 2, next: ['raiderking', 'juggernaut'], hp: 96,  atk: 17, def: 0.08, reach: false, heal: false, ranged: false, front: true, ico: '🔥', colour: '#e67e22', desc: 'Cleaves 2 foes & heals self 15% of damage dealt.' },
  headsman:    { name: 'Headsman',    root: 'axeman', tier: 3, hp: 108, atk: 24, def: 0.08, reach: false, heal: false, ranged: false, front: true, ico: '💀', colour: '#a04000', desc: 'Cleaves 2 foes; +75% dmg vs wounded enemies.' },
  butcher:     { name: 'Butcher',     root: 'axeman', tier: 3, hp: 106, atk: 22, def: 0.06, reach: false, heal: false, ranged: false, front: true, ico: '🥩', colour: '#dc7633', desc: 'Cleaves 3 foes for 85% & inflicts bleeding burns.' },
  raiderking:  { name: 'Raider King', root: 'axeman', tier: 3, hp: 114, atk: 22, def: 0.10, reach: false, heal: false, ranged: false, front: true, ico: '👑', colour: '#f39c12', desc: 'Cleaves 3 foes & heals self 20% of damage dealt.' },
  juggernaut:  { name: 'Juggernaut',  root: 'axeman', tier: 3, hp: 126, atk: 20, def: 0.24, reach: false, heal: false, ranged: false, front: true, ico: '🛡️', colour: '#ca6f1e', desc: 'Armoured cleaver: hits 2 foes & +10 team shield/turn.' },

  // Duelist tree (fast rapier, high dodge & crit)
  duelist:      { name: 'Duelist',       root: 'duelist', tier: 1, next: ['fencer', 'swashbuckler'],    hp: 58,  atk: 14, def: 0.04, dodge: 0.25, crit: 0.30, reach: false, heal: false, ranged: false, front: true, ico: '🤺', colour: '#e74c3c', desc: 'Swift rapier: 25% dodge & 30% crit (1.75x dmg).' },
  fencer:       { name: 'Fencer',        root: 'duelist', tier: 2, next: ['blademaster', 'phantomblade'],hp: 76,  atk: 19, def: 0.06, dodge: 0.32, crit: 0.40, reach: false, heal: false, ranged: false, front: true, ico: '⚔️', colour: '#ec7063', desc: '32% dodge & 40% crit; strikes twice on crits.' },
  swashbuckler: { name: 'Swashbuckler',  root: 'duelist', tier: 2, next: ['corsair', 'cavalier'],       hp: 82,  atk: 18, def: 0.08, dodge: 0.30, crit: 0.32, reach: false, heal: false, ranged: false, front: true, ico: '🏴‍☠️', colour: '#cb4335', desc: '30% dodge & counters attackers for 60% ATK on dodge.' },
  blademaster:  { name: 'Blade Master',  root: 'duelist', tier: 3, hp: 94,  atk: 24, def: 0.08, dodge: 0.38, crit: 0.55, reach: false, heal: false, ranged: false, front: true, ico: '✨', colour: '#f1948a', desc: '38% dodge & 55% crit (2.0x dmg).' },
  phantomblade: { name: 'Phantom Blade', root: 'duelist', tier: 3, hp: 88,  atk: 23, def: 0.06, dodge: 0.45, crit: 0.45, reach: false, heal: false, ranged: false, front: true, ico: '👻', colour: '#b03a2e', desc: '45% dodge & targets weakest foe with 45% crits.' },
  corsair:      { name: 'Corsair',       root: 'duelist', tier: 3, hp: 98,  atk: 22, def: 0.10, dodge: 0.35, crit: 0.38, reach: false, heal: false, ranged: false, front: true, ico: '⚓', colour: '#943126', desc: '35% dodge, counters on dodge & heals 20% of crits.' },
  cavalier:     { name: 'Cavalier',      root: 'duelist', tier: 3, hp: 102, atk: 21, def: 0.16, dodge: 0.35, crit: 0.35, reach: false, heal: false, ranged: false, front: true, ico: '🪶', colour: '#e6b0aa', desc: '35% dodge & cleaves 2 foes with flourish.' },

  // Bard tree (lute-bonking support from either row, team ATK aura)
  bard:        { name: 'Bard',        root: 'bard', tier: 1, next: ['skald', 'minstrel'],        hp: 60,  atk: 9,  def: 0.06, aura: 0.12, reach: true, heal: false, ranged: false, front: false, ico: '🪕', colour: '#16a085', desc: 'Lute support (either row): +12% team ATK aura.' },
  skald:       { name: 'Skald',       root: 'bard', tier: 2, next: ['wardrummer', 'hypeherald'], hp: 82,  atk: 15, def: 0.10, aura: 0.18, reach: true, heal: false, ranged: false, front: false, ico: '🥁', colour: '#138d75', desc: 'War-chanter (either row): +18% team ATK aura.' },
  minstrel:    { name: 'Minstrel',    root: 'bard', tier: 2, next: ['troubadour', 'virtuoso'],   hp: 78,  atk: 11, def: 0.10, aura: 0.15, reach: true, heal: false, ranged: false, front: false, ico: '🎶', colour: '#48c9b0', desc: '+15% team ATK aura & mends weakest ally each turn.' },
  wardrummer:  { name: 'War Drummer', root: 'bard', tier: 3, hp: 98,  atk: 19, def: 0.14, aura: 0.25, reach: true, heal: false, ranged: false, front: false, ico: '🪘', colour: '#117a65', desc: '+25% team ATK aura & shocks 2 foes each turn.' },
  hypeherald:  { name: 'Hype Herald', root: 'bard', tier: 3, hp: 94,  atk: 20, def: 0.12, aura: 0.28, reach: true, heal: false, ranged: false, front: false, ico: '📣', colour: '#1abc9c', desc: '+28% team ATK aura & heavy lute bonks.' },
  troubadour:  { name: 'Troubadour',  root: 'bard', tier: 3, hp: 96,  atk: 14, def: 0.14, aura: 0.20, reach: true, heal: false, ranged: false, front: false, ico: '🎻', colour: '#76d7c4', desc: '+20% team ATK aura & heals 2 hurt allies each turn.' },
  virtuoso:    { name: 'Virtuoso',    root: 'bard', tier: 3, hp: 94,  atk: 17, def: 0.14, aura: 0.22, reach: true, heal: false, ranged: false, front: false, ico: '🎼', colour: '#45b39d', desc: '+22% team ATK aura & sonic bonk may stun.' },

  stormcaller:   { name: 'Storm Caller',  root: 'mage', tier: 3, hp: 84,  atk: 22, def: 0.06, reach: true, heal: false, ranged: true, front: false, ico: '⚡', colour: '#a569bd', desc: 'Chain Lightning: arcs through up to 3 enemies for 75% damage each.' },
};

export const BASE_CLASSES = ['knight', 'spearman', 'monk', 'berserker', 'ranger', 'mage', 'squire', 'axeman', 'duelist', 'bard'];

export function classPlural(cls) {
  if (cls === 'spearman') return 'Spearmen';
  if (cls === 'axeman') return 'Axemen';
  return (CLASSES[cls]?.name || cls) + 's';
}

// ---------- Unique Auto-Firing Unit Skills (all 43 classes, ~every 4 turns) ----------
export const CLASS_SKILLS = {
  peasant:      { name: 'Pitchfork Flurry', ico: '🌾', kind: 'multi',    hits: 2, mul: 0.78, desc: 'Strikes a front foe twice for 78% dmg each.' },
  // Knight tree
  knight:       { name: 'Shield Bash',      ico: '🛡️', kind: 'stunHit',  mul: 1.35, stuns: 1, desc: 'Heavy bash (135% dmg) that stuns the target.' },
  paladin:      { name: 'Consecrate',       ico: '✨', kind: 'hitHeal',  mul: 1.40, healPct: 0.16, healCount: 2, desc: 'Holy strike (140%) & heals 2 hurt allies for 16% HP.' },
  guardian:     { name: 'Shield Wall',      ico: '🏰', kind: 'shieldStun', shield: 28, stuns: 1, mul: 0.85, desc: '+28 team shield & stuns a front enemy.' },
  templar:      { name: 'Holy Smite',       ico: '☀️', kind: 'hitHeal',  mul: 1.60, healPct: 0.15, healCount: 5, desc: 'Radiant blow (160%) & heals the whole team 15% HP.' },
  crusader:     { name: 'Judgement',        ico: '⚔️', kind: 'cleave',   targets: 2, mul: 1.45, desc: 'Blasts 2 enemies with 145% holy damage.' },
  bulwark:      { name: 'Iron Bastion',     ico: '🧱', kind: 'shieldHeal', shield: 45, healPct: 0.18, desc: '+45 team shield & mends self for 18% HP.' },
  warden:       { name: 'Vengeful Aegis',   ico: '🛡️', kind: 'shieldAoe', shield: 32, targets: 3, mul: 0.90, desc: '+32 team shield & strikes 3 foes for 90% dmg.' },
  // Spearman tree
  spearman:     { name: 'Impale',           ico: '🔱', kind: 'single',   mul: 1.65, desc: 'Piercing thrust for 165% damage.' },
  halberdier:   { name: 'Crescent Sweep',   ico: '⚜️', kind: 'cleave',   targets: 3, mul: 0.95, desc: 'Sweeps 3 enemies for 95% damage each.' },
  lancer:       { name: 'Full Charge',      ico: '🏇', kind: 'single',   mul: 2.10, desc: 'Devastating 210% lance charge.' },
  pikeman:      { name: 'Phalanx Thrust',   ico: '📍', kind: 'pierceStun', targets: 2, mul: 1.45, desc: 'Pierces 2 foes (145%) & stuns the first.' },
  glaivemaster: { name: 'Tempest Arc',      ico: '🌙', kind: 'aoe',      mul: 0.92, desc: 'Whirling arc hitting ALL enemies for 92% dmg.' },
  dragoon:      { name: 'Dragon Dive',      ico: '🐉', kind: 'dive',     mul: 2.30, splash: 0.65, desc: 'Soaring 230% dive (+35% vs bosses) & 65% splash.' },
  skirmisher:   { name: 'Flurry of Spears', ico: '⚡', kind: 'multi',    hits: 3, mul: 0.85, desc: '3 rapid thrusts for 85% damage each.' },
  // Monk tree
  monk:         { name: 'Prayer',           ico: '🙏', kind: 'teamHeal', healPct: 0.18, shield: 0, desc: 'Heals the entire team for 18% max HP.' },
  abbot:        { name: 'Sanctuary',        ico: '📿', kind: 'teamHeal', healPct: 0.22, shield: 16, desc: 'Heals team 22% HP & grants +16 shield.' },
  battlepriest: { name: 'Mending Smite',    ico: '🔨', kind: 'hitHeal',  mul: 1.45, healPct: 0.15, healCount: 5, desc: 'Strikes for 145% & heals team 15% HP.' },
  saint:        { name: 'Divine Miracle',   ico: '🕊️', kind: 'teamHeal', healPct: 0.28, shield: 28, desc: 'Heals team 28% HP & grants +28 shield.' },
  inquisitor:   { name: 'Sacred Purge',     ico: '🔥', kind: 'hitHeal',  mul: 1.70, healPct: 0.16, healCount: 5, desc: 'Heals team 16% HP & smites a foe (170%).' },
  zealot:       { name: 'Crusade Hymn',     ico: '⚡', kind: 'cleaveHeal', targets: 2, mul: 1.20, healPct: 0.16, desc: 'Strikes 2 foes (120%) & heals team 16% HP.' },
  hermit:       { name: 'Spirit Ward',      ico: '🌿', kind: 'teamHeal', healPct: 0.18, shield: 36, desc: '+36 team shield & heals team 18% HP.' },
  // Berserker tree
  berserker:    { name: 'Whirlwind',        ico: '🌪️', kind: 'aoe',      mul: 0.95, desc: 'Spins axe hitting ALL enemies for 95% dmg.' },
  warlord:      { name: 'War Cry',          ico: '📯', kind: 'shieldAoe', shield: 14, targets: 3, mul: 1.15, desc: 'Hits 3 front foes (115%) & +14 team shield.' },
  bloodrager:   { name: 'Blood Frenzy',     ico: '🩸', kind: 'lifesteal', targets: 1, mul: 1.85, ls: 0.35, desc: 'Furious 185% strike & heals self 35% of dmg.' },
  warchief:     { name: 'Ragnarok Cleave',  ico: '👑', kind: 'aoeSelfHeal', mul: 1.20, healPct: 0.15, desc: 'Hits ALL enemies (120%) & heals self 15% HP.' },
  reaver:       { name: 'Skullsplitter',    ico: '💀', kind: 'cleave',   targets: 3, mul: 1.38, desc: 'Massive 138% cleave across 3 front foes.' },
  ravager:      { name: 'Savage Rampage',   ico: '🔥', kind: 'multi',    hits: 3, mul: 0.90, desc: '3 savage strikes (90% each, scales with missing HP).' },
  wildheart:    { name: 'Primal Drain',     ico: '🐺', kind: 'lifesteal', targets: 2, mul: 1.35, ls: 0.50, desc: 'Strikes 2 foes (135%) & drains 50% as HP.' },
  // Ranger tree
  ranger:       { name: 'Volley',           ico: '🏹', kind: 'cleave',   targets: 3, mul: 0.85, proj: 'arrow', desc: 'Fires arrows at 3 enemies for 85% dmg each.' },
  marksman:     { name: 'Piercing Shot',    ico: '🎯', kind: 'weakest',  mul: 1.95, proj: 'arrow', desc: 'High-crit 195% arrow at the weakest enemy.' },
  hunter:       { name: 'Pack Call',        ico: '🐾', kind: 'markMulti', hits: 2, mul: 1.12, proj: 'arrow', desc: 'Marks target (+30% dmg) & fires 2 arrows (112%).' },
  sniper:       { name: 'Headshot',         ico: '🦅', kind: 'weakest',  mul: 2.60, proj: 'arrow', desc: 'Lethal 260% critical shot at the weakest foe.' },
  arbalest:     { name: 'Siege Bolt',       ico: '⚙️', kind: 'cleave',   targets: 3, mul: 1.25, proj: 'arrow', desc: 'Pierces 3 enemies in a line for 125% each.' },
  beastmaster:  { name: 'Wolf Pack',        ico: '🐺', kind: 'cleave',   targets: 3, mul: 1.18, proj: 'arrow', desc: 'Summons wolves biting 3 foes for 118% each.' },
  trapper:      { name: 'Snare Net',        ico: '🪤', kind: 'snareAoe', targets: 2, mul: 0.95, proj: 'arrow', desc: 'Snares 2 foes (skip turn) & deals 95% dmg.' },
  // Mage tree
  mage:         { name: 'Meteor',           ico: '☄️', kind: 'aoe',      mul: 0.95, proj: 'fire', desc: 'Calls down a meteor hitting ALL foes for 95%.' },
  pyromancer:   { name: 'Firestorm',        ico: '🔥', kind: 'burnAoe',  mul: 1.08, burn: 0.30, proj: 'fire', desc: 'Blasts ALL enemies (108%) & ignites burns.' },
  frostmage:    { name: 'Blizzard',         ico: '❄️', kind: 'freezeAoe', mul: 0.85, freezes: 2, proj: 'ice', desc: 'Chills ALL foes (85%) & freezes up to 2.' },
  infernolord:  { name: 'Cataclysm',        ico: '🌋', kind: 'burnAoe',  mul: 1.35, burn: 0.40, proj: 'fire', desc: 'Massive 135% firestorm to ALL foes & heavy burn.' },
  emberwitch:   { name: 'Cinder Plague',    ico: '🕯️', kind: 'burnCleave', targets: 3, mul: 1.05, burn: 0.45, proj: 'fire', desc: 'Strikes 3 foes (105%) with spreading burns.' },
  glacierwarden:{ name: 'Permafrost',       ico: '🧊', kind: 'freezeShield', mul: 0.85, freezes: 1, shield: 30, proj: 'ice', desc: 'Hits ALL (85%), freezes 1, & +30 team shield.' },

  // Squire tree
  squire:         { name: 'Guard Stance',     ico: '🛡️', kind: 'shieldAoe',  shield: 22, targets: 1, mul: 1.15, desc: '+22 team shield & strikes front foe (115%).' },
  shieldbearer:   { name: 'Phalanx Cover',    ico: '🧱', kind: 'shieldStun', shield: 32, stuns: 1, mul: 1.05, desc: '+32 team shield & stuns a front enemy.' },
  bannerman:      { name: 'Rallying Banner',  ico: '🚩', kind: 'teamHeal',   healPct: 0.14, shield: 20, desc: '+20 team shield & heals team 14% HP.' },
  aegisknight:    { name: 'Unbreakable Wall', ico: '⚜️', kind: 'shieldHeal', shield: 48, healPct: 0.22, desc: '+48 team shield & mends self 22% HP.' },
  sentinel:       { name: 'Vigilant Counter', ico: '👁️', kind: 'shieldAoe',  shield: 34, targets: 2, mul: 1.18, desc: '+34 team shield & strikes 2 foes (118%).' },
  herald:         { name: 'Trumpet of Dawn',  ico: '🎺', kind: 'cleaveHeal', targets: 2, mul: 1.25, healPct: 0.20, desc: 'Heals team 20% HP & strikes 2 foes (125%).' },
  standardbearer: { name: 'Royal Charge',     ico: '🏴', kind: 'shieldAoe',  shield: 26, targets: 3, mul: 1.08, desc: '+26 team shield & strikes 3 foes (108%).' },
  // Axeman tree
  axeman:         { name: 'Twin Cleave',      ico: '🪓', kind: 'cleave',     targets: 2, mul: 1.35, desc: 'Heavy cleave hitting 2 foes for 135% each.' },
  executioner:    { name: 'Guillotine',       ico: '⚔️', kind: 'dive',       mul: 2.10, splash: 0.90, desc: 'Brutal 210% chop & 90% splash.' },
  marauder:       { name: 'Raider Swing',     ico: '🔥', kind: 'lifesteal',  targets: 3, mul: 1.10, ls: 0.30, desc: 'Cleaves 3 foes (110%) & drains 30% as HP.' },
  headsman:       { name: 'Final Verdict',    ico: '💀', kind: 'weakest',    mul: 2.55, desc: 'Lethal 255% execute on the weakest enemy.' },
  butcher:        { name: 'Bloody Harvest',   ico: '🥩', kind: 'burnAoe',    mul: 1.05, burn: 0.38, desc: 'Cleaves ALL enemies (105%) with heavy bleed.' },
  raiderking:     { name: 'Pillage Storm',    ico: '👑', kind: 'aoeSelfHeal',mul: 1.18, healPct: 0.18, desc: 'Hits ALL foes (118%) & heals self 18% HP.' },
  juggernaut:     { name: 'Shatterquake',     ico: '🛡️', kind: 'pierceStun', targets: 3, mul: 1.25, desc: 'Smashes 3 foes (125%) & stuns the first.' },
  // Duelist tree
  duelist:        { name: 'Riposte',          ico: '🤺', kind: 'shieldAoe',  shield: 12, targets: 1, mul: 1.85, desc: 'Swift 185% crit lunge & +12 shield.' },
  fencer:         { name: 'Flèche',           ico: '⚔️', kind: 'multi',      hits: 3, mul: 0.95, desc: '3 rapid rapier thrusts (95% each).' },
  swashbuckler:   { name: 'Daring Flourish',  ico: '🏴‍☠️', kind: 'shieldAoe',  shield: 16, targets: 2, mul: 1.35, desc: 'Strikes 2 foes (135%) & +16 shield.' },
  blademaster:    { name: 'Thousand Cuts',    ico: '✨', kind: 'multi',      hits: 4, mul: 0.90, desc: '4 dazzling thrusts (90% each).' },
  phantomblade:   { name: 'Shadow Lunge',     ico: '👻', kind: 'weakest',    mul: 2.50, desc: '250% lethal strike on weakest enemy.' },
  corsair:        { name: 'Broadside Slash',  ico: '⚓', kind: 'lifesteal',  targets: 3, mul: 1.15, ls: 0.35, desc: 'Cleaves 3 foes (115%) & drains 35% HP.' },
  cavalier:       { name: 'Grand En Garde',   ico: '🪶', kind: 'shieldAoe',  shield: 30, targets: 2, mul: 1.45, desc: '+30 team shield & hits 2 foes (145%).' },
  // Bard tree
  bard:           { name: 'Battle Ballad',    ico: '🪕', kind: 'hitHeal',    mul: 1.15, healPct: 0.14, healCount: 5, desc: 'Bonks a foe (115%) & heals team 14% HP.' },
  skald:          { name: 'War Anthem',       ico: '🥁', kind: 'shieldAoe',  shield: 20, targets: 2, mul: 1.22, desc: 'Strikes 2 foes (122%) & +20 team shield.' },
  minstrel:       { name: 'Soothing Aria',    ico: '🎶', kind: 'teamHeal',   healPct: 0.22, shield: 16, desc: 'Heals entire team 22% HP & +16 shield.' },
  wardrummer:     { name: 'Thunderous March', ico: '🪘', kind: 'shieldAoe',  shield: 24, targets: 5, mul: 1.05, desc: 'Hits ALL foes (105%) & +24 team shield.' },
  hypeherald:     { name: 'Encore Finale',    ico: '📣', kind: 'cleaveHeal', targets: 3, mul: 1.22, healPct: 0.15, desc: 'Hits 3 foes (122%) & heals team 15% HP.' },
  troubadour:     { name: 'Golden Melody',    ico: '🎻', kind: 'teamHeal',   healPct: 0.26, shield: 24, desc: 'Heals entire team 26% HP & +24 shield.' },
  virtuoso:       { name: 'Crescendo',        ico: '🎼', kind: 'freezeShield', mul: 0.98, freezes: 1, shield: 20, desc: 'Sonic blast hits ALL (98%), stuns 1 & +20 shield.' },

  stormcaller:  { name: 'Thunderstorm',     ico: '⚡', kind: 'cleave',   targets: 4, mul: 1.25, proj: 'bolt', desc: 'Chains lightning through 4 foes for 125% each.' },
};
for (const k of Object.keys(CLASSES)) CLASSES[k].skill = CLASS_SKILLS[k] || CLASS_SKILLS.peasant;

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
  goblin:        { name: 'Goblin',          ico: '👺', hp: 12,  atk: 2.5, swarm: true, r: 0.45, desc: 'Rowdy swarm raider. Weak to Knights.' },
  wolf:          { name: 'Dire Wolf',       ico: '🐺', hp: 15,  atk: 4.2, fast: true, swarm: true, r: 0.55, desc: 'Fast pack hunter — bites twice each turn.' },
  skeleton:      { name: 'Skeleton Archer', ico: '💀', hp: 16,  atk: 5,   ranged: true, r: 0.5, desc: 'Shoots arrows straight at your back row.' },
  bandit:        { name: 'Highway Bandit',  ico: '🗡️', hp: 26,  atk: 5.4, dodge: 0.28, r: 0.52, desc: 'Dodges 28% of hits and strips team shields.' },
  troll:         { name: 'Troll',           ico: '👹', hp: 60,  atk: 9,   big: true,   r: 1.0, desc: 'Heavy bruiser with huge HP. Weak to Spearmen.' },
  cultist:       { name: 'Dark Cultist',    ico: '🔮', hp: 28,  atk: 4.0, support: true, r: 0.55, desc: 'Heals (+18% HP) and buffs (+12% ATK) hurt allies.' },
  wraith:        { name: 'Dread Wraith',    ico: '👻', hp: 34,  atk: 6.4, dodge: 0.35, drain: true, r: 0.60, desc: 'Dodges 35% of hits and drains 40% damage as HP.' },
  boss:          { name: 'Ogre Warlord',    ico: '👑', hp: 365, atk: 12,  boss: true, big: true, r: 2.2, desc: 'Meadow Boss. Phase 2 (≤50% HP): Enrages & hits both rows!' },
  boss_witch:    { name: 'Forest Witch',    ico: '🧙‍♀️', hp: 540, atk: 13,  boss: true, big: true, r: 1.8, desc: 'Dark Forest Boss. Phase 2: Summons 2 Wolves & curses ATK!' },
  boss_boneking: { name: 'Bone King',       ico: '☠️', hp: 620, atk: 15,  boss: true, big: true, r: 2.0, desc: 'Dusk/Haunted Boss. Phase 2: Raises 2 Skeletons & powers up!' },
};
export const MONSTER_KEYS = Object.keys(MONSTERS);

export const ELITE_MODS = {
  armoured: { id: 'armoured', name: 'Armoured', ico: '🛡️', colour: '#66b8ff', desc: '+28% HP & takes 18% less damage.' },
  enraged:  { id: 'enraged',  name: 'Enraged',  ico: '🔥', colour: '#ff5e42', desc: '+22% ATK with fiery aura.' },
  vampiric: { id: 'vampiric', name: 'Vampiric', ico: '🩸', colour: '#d65cff', desc: 'Heals for 30% of damage dealt.' },
  swift:    { id: 'swift',    name: 'Swift',    ico: '⚡', colour: '#ffe04a', desc: '+18% dodge chance & +12% ATK.' },
};
export const ELITE_MOD_KEYS = Object.keys(ELITE_MODS);
export function isEliteFight(fightNo) { return fightNo >= 4 && !isBossFight(fightNo) && fightNo % 4 === 0; }

export function isBossKind(k) { return k === 'boss' || k === 'boss_witch' || k === 'boss_boneking'; }
export function bossKindForAct(act) {
  const m = act % 3;
  return m === 0 ? 'boss' : m === 1 ? 'boss_witch' : 'boss_boneking';
}

export const BIOMES = [
  { name: 'Lush Meadow Trail', skyTop: '#1678f2', skyMid: '#68c8ff', skyHor: '#fff4c8', fog: '#b5e3ff', fogNear: 48, fogFar: 195, ground: '#4dbd39', road: '#d2b06f', roadEdge: '#79a13c', sun: '#fff3ba', sunInt: 2.15, hemiSky: '#eaf7ff', hemiGnd: '#4d8a34', hemiInt: 1.2, mtn1: '#649fd1', mtn2: '#467db3', grass: '#3bc934', rayColor: '#fff5b8', hasVillagers: true, torches: false },
  { name: 'Dark Forest Canopy', skyTop: '#12332e', skyMid: '#24594a', skyHor: '#3e7d64', fog: '#214a3e', fogNear: 28, fogFar: 128, ground: '#2a5e38', road: '#6f654e', roadEdge: '#396138', sun: '#d8ffc4', sunInt: 1.5, hemiSky: '#8fd4ad', hemiGnd: '#234a30', hemiInt: 1.1, mtn1: '#234d3d', mtn2: '#163329', grass: '#297a42', rayColor: '#e2ff9e', hasVillagers: false, torches: true },
  { name: 'Golden Dusk Road', skyTop: '#4c2675', skyMid: '#d95d6e', skyHor: '#ffc470', fog: '#f0a678', fogNear: 40, fogFar: 175, ground: '#739e38', road: '#c9975e', roadEdge: '#8a6539', sun: '#ffc578', sunInt: 1.9, hemiSky: '#ffdbb3', hemiGnd: '#665738', hemiInt: 1.08, mtn1: '#754e75', mtn2: '#52345c', grass: '#63942f', rayColor: '#ffda99', hasVillagers: true, torches: true },
  { name: 'Haunted Woods', skyTop: '#241642', skyMid: '#482d73', skyHor: '#754d99', fog: '#48316e', fogNear: 32, fogFar: 155, ground: '#3b4163', road: '#655c75', roadEdge: '#473e54', sun: '#dfc7ff', sunInt: 1.35, hemiSky: '#a285d6', hemiGnd: '#2b2742', hemiInt: 1.0, mtn1: '#3a295c', mtn2: '#251a40', grass: '#4a4c7a', rayColor: '#d4bdff', hasVillagers: false, torches: true },
  { name: 'Frozen Highlands', skyTop: '#3e8fe0', skyMid: '#94cdfa', skyHor: '#f2f9ff', fog: '#d4ecff', fogNear: 42, fogFar: 180, ground: '#e3eff7', road: '#b8c7d1', roadEdge: '#8798a3', sun: '#ffffff', sunInt: 1.85, hemiSky: '#f2faff', hemiGnd: '#94b2c7', hemiInt: 1.25, mtn1: '#86b0d4', mtn2: '#648db5', grass: '#9ec4d9', rayColor: '#eef8ff', hasVillagers: true, torches: false },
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

export const GEAR_TIERS = [
  { id: 0, name: 'Wood',    colour: '#a67c52', mul: 1.00 },
  { id: 1, name: 'Iron',    colour: '#c0cbd6', mul: 1.45 },
  { id: 2, name: 'Steel',   colour: '#7ea8cc', mul: 1.95 },
  { id: 3, name: 'Gold',    colour: '#f2c94c', mul: 2.55 },
  { id: 4, name: 'Mythril', colour: '#6ef5ff', mul: 3.30 },
];
export const QUALITY = GEAR_TIERS;

export const GEAR_RARITIES = {
  common:    { id: 'common',    idx: 0, name: 'Common',    colour: '#cfd8e3', mul: 1.00, affixes: 0, weight: 58 },
  rare:      { id: 'rare',      idx: 1, name: 'Rare',      colour: '#5ab4ff', mul: 1.18, affixes: 1, weight: 28 },
  epic:      { id: 'epic',      idx: 2, name: 'Epic',      colour: '#c678ff', mul: 1.38, affixes: 2, weight: 11 },
  legendary: { id: 'legendary', idx: 3, name: 'Legendary', colour: '#ffd24a', mul: 1.65, affixes: 2, weight: 3  },
};
export const GEAR_RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

export const GEAR_AFFIXES = {
  crit:      { id: 'crit',      name: 'Crit',      fmt: v => '+' + Math.round(v * 100) + '% Crit',      base: 0.08, perTier: 0.02 },
  lifesteal: { id: 'lifesteal', name: 'Lifesteal', fmt: v => '+' + Math.round(v * 100) + '% Lifesteal', base: 0.08, perTier: 0.02 },
  dodge:     { id: 'dodge',     name: 'Dodge',     fmt: v => '+' + Math.round(v * 100) + '% Dodge',     base: 0.06, perTier: 0.02 },
  charge:    { id: 'charge',    name: 'Charge',    fmt: v => '+' + Math.round(v) + ' Skill Charge',     base: 4,    perTier: 1    },
  thorns:    { id: 'thorns',    name: 'Thorns',    fmt: v => '+' + Math.round(v) + ' Thorns',           base: 5,    perTier: 2    },
};
const AFFIX_KEYS = Object.keys(GEAR_AFFIXES);

export const GEAR = {
  sword:  { name: 'Sword',  ico: '⚔️', stat: 'atk', base: 4 },
  shield: { name: 'Shield', ico: '🛡️', stat: 'def', base: 0.06 },
  helmet: { name: 'Helmet', ico: '🪖', stat: 'hp',  base: 22 },
};

export function rollGear(fightNo, bonusQ, rng, minRarityIdx = 0) {
  const k = ['sword', 'shield', 'helmet'][Math.floor(rng() * 3)];
  // Depth-based material tier: Wood (1-4) -> Iron (5-9) -> Steel (10-16) -> Gold (17-24) -> Mythril (25+)
  const depthTier = fightNo >= 25 ? 4 : fightNo >= 17 ? 3 : fightNo >= 10 ? 2 : fightNo >= 5 ? 1 : 0;
  const q = Math.min(4, Math.max(0, depthTier + (rng() < (bonusQ || 0) * 0.25 ? 1 : 0)));
  // Rarity roll
  const pool = GEAR_RARITY_ORDER.filter(r => GEAR_RARITIES[r].idx >= minRarityIdx);
  let tot = 0;
  for (const r of pool) tot += GEAR_RARITIES[r].weight * (1 + (r !== 'common' ? (bonusQ || 0) * 0.25 : 0));
  let roll = rng() * tot;
  let rarity = pool[0];
  for (const r of pool) {
    roll -= GEAR_RARITIES[r].weight * (1 + (r !== 'common' ? (bonusQ || 0) * 0.25 : 0));
    if (roll <= 0) { rarity = r; break; }
  }
  const rar = GEAR_RARITIES[rarity];
  const tier = GEAR_TIERS[q];
  const depthScale = 1 + Math.min(1.5, fightNo * 0.03);
  const raw = GEAR[k].base * tier.mul * rar.mul * (k === 'shield' ? 1 : depthScale);
  const val = k === 'shield' ? +Math.min(0.32, raw).toFixed(2) : Math.round(raw);
  const affixes = [];
  const used = new Set();
  for (let i = 0; i < rar.affixes; i++) {
    const ak = AFFIX_KEYS[Math.floor(rng() * AFFIX_KEYS.length)];
    if (used.has(ak)) continue;
    used.add(ak);
    const af = GEAR_AFFIXES[ak];
    const aval = af.base + af.perTier * q * (rarity === 'legendary' ? 1.35 : 1);
    affixes.push({ id: ak, val: ak === 'charge' || ak === 'thorns' ? Math.round(aval) : +aval.toFixed(2), text: af.fmt(aval) });
  }
  const stat = k === 'shield' ? '+' + Math.round(val * 100) + '% DEF' : k === 'sword' ? '+' + val + ' ATK' : '+' + val + ' HP';
  const afText = affixes.length ? ' · ' + affixes.map(a => a.text).join(', ') : '';
  return { kind: 'gear', gear: k, q, rarity, val, affixes, ico: GEAR[k].ico, title: tier.name + ' ' + GEAR[k].name, sub: rar.name + ' · ' + stat + afText, cls: 'gear rar-' + rarity };
}

export function gearAffixSum(m, id) {
  let sum = 0;
  for (const k of ['sword', 'shield', 'helmet']) {
    const g = m.gear?.[k];
    if (g && g.affixes) for (const a of g.affixes) if (a.id === id) sum += a.val;
  }
  return sum;
}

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
  squire:    { name: 'Banner of the Guard', ico: '🚩', stat: 'hp',  special: 'squireGuard',   specialText: 'Squires grant +20 team shield each fight.' },
  axeman:    { name: 'Cleaver of Giants',   ico: '🪓', stat: 'atk', special: 'axeCleave',     specialText: 'Axemen deal +25% cleave splash damage.' },
  duelist:   { name: 'Gilded Rapier',       ico: '🤺', stat: 'atk', special: 'duelistDodge',  specialText: 'Duelists gain +15% dodge chance.' },
  bard:      { name: 'Golden Lute',         ico: '🪕', stat: 'atk', special: 'bardAura',      specialText: 'Bards add +10% extra team ATK aura.' },
  mage:      { name: "Archmage's Prism",    ico: '💎', stat: 'atk', special: 'mageBurn',      specialText: 'Mage spells burn targets each round.' },
};

const RELIC_NAMES = {
  knight:    { hp: 'Iron Crest',       atk: 'Templar Signet',   ico: '🛡️' },
  spearman:  { hp: 'Pike Pennant',     atk: 'Honed Spearhead',  ico: '🔱' },
  monk:      { hp: 'Prayer Beads',     atk: 'Sanctified Bell',  ico: '📿' },
  berserker: { hp: 'Wolf Pelt',        atk: 'Blood Whetstone',  ico: '🪓' },
  ranger:    { hp: 'Forest Cloak',     atk: 'Fletcher Feather', ico: '🏹' },
  squire:    { hp: 'Buckler Crest',    atk: 'Page Pennant',     ico: '🛡️' },
  axeman:    { hp: 'Iron Pauldron',    atk: 'Notched Greataxe', ico: '🪓' },
  duelist:   { hp: 'Silk Doublet',     atk: 'Silver Foil',      ico: '🤺' },
  bard:      { hp: 'Velvet Cap',       atk: 'Tuned Strings',    ico: '🪕' },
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
        desc: `${classPlural(cls)} +${Math.round(val * 100)}% ${sp.stat.toUpperCase()}. ${sp.specialText}`,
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
        desc: `${classPlural(cls)} +${Math.round(val * 100)}% ${stat.toUpperCase()} for this run.`,
      };
    }
    if (used.has(relic.id) && avail.length > 1) {
      const alt = avail.find(c => !used.has(`${rarity}_${c}_${relic.stat}`)) || cls;
      relic.cls = alt;
      relic.id = `${rarity}_${alt}_${relic.stat}`;
      relic.name = `${rar.name} ${RELIC_NAMES[alt][relic.stat]}`;
      relic.ico = RELIC_NAMES[alt].ico;
      relic.desc = `${classPlural(alt)} +${Math.round(relic.val * 100)}% ${relic.stat.toUpperCase()} for this run.`;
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

// ---------- Class Mastery (all 10 base classes, 10 ranks + Rank 6 & Rank 8 subclass perks) ----------
export const MASTERY_RANKS = [
  { rank: 1,  xp: 20,   cost: 30,   hp: 0.08, atk: 0.08, skillPow: 0,    charge: 0, relicBoost: 0,    desc: '+8% HP & +8% ATK for this class.' },
  { rank: 2,  xp: 55,   cost: 60,   hp: 0,    atk: 0,    skillPow: 0.15, charge: 0, relicBoost: 0,    desc: '+15% skill power for this class.' },
  { rank: 3,  xp: 110,  cost: 100,  hp: 0,    atk: 0,    skillPow: 0,    charge: 5, relicBoost: 0,    desc: '+5 extra skill charge per turn.' },
  { rank: 4,  xp: 180,  cost: 150,  hp: 0.12, atk: 0.12, skillPow: 0,    charge: 0, relicBoost: 0,    desc: '+12% HP & +12% ATK (total +20%).' },
  { rank: 5,  xp: 280,  cost: 220,  hp: 0,    atk: 0,    skillPow: 0.15, charge: 0, relicBoost: 0.35, desc: '+15% skill power & +35% class relic odds.' },
  { rank: 6,  xp: 420,  cost: 320,  hp: 0,    atk: 0,    skillPow: 0,    charge: 0, relicBoost: 0,    perkTier: 6, desc: 'Choose 1 of 2 subclass-aligned Mastery Perks (Tier I).' },
  { rank: 7,  xp: 600,  cost: 450,  hp: 0.12, atk: 0.12, skillPow: 0,    charge: 0, relicBoost: 0,    desc: '+12% HP & +12% ATK for this class.' },
  { rank: 8,  xp: 820,  cost: 620,  hp: 0,    atk: 0,    skillPow: 0,    charge: 0, relicBoost: 0,    perkTier: 8, desc: 'Choose 1 of 2 subclass-aligned Mastery Perks (Tier II).' },
  { rank: 9,  xp: 1100, cost: 850,  hp: 0,    atk: 0,    skillPow: 0.20, charge: 5, relicBoost: 0,    desc: '+20% skill power & +5 skill charge per turn.' },
  { rank: 10, xp: 1450, cost: 1200, hp: 0.15, atk: 0.15, skillPow: 0.20, charge: 0, relicBoost: 0.35, desc: 'Grandmaster: +15% HP/ATK, +20% skill power & +35% relic odds.' },
];

export const MASTERY_PERKS = {
  knight: {
    6: {
      a: { sub: 'Paladin',  name: 'Holy Light',    desc: 'Heals 5% max HP after each turn.',          regen: 0.05 },
      b: { sub: 'Guardian', name: 'Shield Wall',   desc: '+8% DEF for all Knights.',                  def: 0.08 },
    },
    8: {
      a: { sub: 'Paladin',  name: 'Blessed Smite', desc: '+25% skill power & +10% lifesteal.',        skillPow: 0.25, lifesteal: 0.10 },
      b: { sub: 'Guardian', name: 'Bastion',       desc: '+25 team shield at fight start per Knight.', fightShield: 25 },
    },
  },
  spearman: {
    6: {
      a: { sub: 'Halberdier', name: 'Long Reach',    desc: '+18% ATK for all Spearmen.',             atk: 0.18 },
      b: { sub: 'Lancer',     name: 'First Charge',  desc: '+40% damage on round 1 of each fight.',  firstRound: 0.40 },
    },
    8: {
      a: { sub: 'Halberdier', name: 'Halberd Sweep', desc: '+25% skill power & +5 skill charge.',    skillPow: 0.25, charge: 5 },
      b: { sub: 'Lancer',     name: 'Piercing Lance',desc: '+20% crit chance for all Spearmen.',     crit: 0.20 },
    },
  },
  monk: {
    6: {
      a: { sub: 'Abbot',        name: 'Merciful Touch',   desc: '+25% heal & skill power.',         skillPow: 0.25 },
      b: { sub: 'Battle Priest',name: 'Zealous Staff',    desc: '+20% ATK & +12% HP.',              atk: 0.20, hp: 0.12 },
    },
    8: {
      a: { sub: 'Abbot',        name: 'Sanctuary',        desc: '+25 team shield at fight start per Monk.', fightShield: 25 },
      b: { sub: 'Battle Priest',name: 'Smite the Wicked', desc: '+15% crit & +8 skill charge.',     crit: 0.15, charge: 8 },
    },
  },
  berserker: {
    6: {
      a: { sub: 'Warlord',    name: 'Iron Grit',    desc: '+22% HP & +6% DEF.',                      hp: 0.22, def: 0.06 },
      b: { sub: 'Bloodrager', name: 'Blood Frenzy', desc: '+15% lifesteal for all Berserkers.',      lifesteal: 0.15 },
    },
    8: {
      a: { sub: 'Warlord',    name: 'Warcry',       desc: '+10% team ATK aura per Berserker.',       aura: 0.10 },
      b: { sub: 'Bloodrager', name: 'Rampage',      desc: '+20% crit & +15% ATK.',                   crit: 0.20, atk: 0.15 },
    },
  },
  ranger: {
    6: {
      a: { sub: 'Marksman', name: 'Keen Sight',     desc: '+18% crit chance for all Rangers.',       crit: 0.18 },
      b: { sub: 'Hunter',   name: 'Swift Quiver',   desc: '+8 skill charge per turn.',               charge: 8 },
    },
    8: {
      a: { sub: 'Marksman', name: 'Heartseeker',    desc: '+22% ATK for all Rangers.',               atk: 0.22 },
      b: { sub: 'Hunter',   name: 'Wilderness Lore',desc: '+25% skill power & +12% dodge.',          skillPow: 0.25, dodge: 0.12 },
    },
  },
  mage: {
    6: {
      a: { sub: 'Pyromancer', name: 'Kindle Flame',  desc: '+20% ATK for all Mages.',                atk: 0.20 },
      b: { sub: 'Frost Mage', name: 'Frost Ward',    desc: '+20% HP & +15 fight-start shield.',      hp: 0.20, fightShield: 15 },
    },
    8: {
      a: { sub: 'Pyromancer', name: 'Arcane Surge',  desc: '+30% skill power for all Mages.',        skillPow: 0.30 },
      b: { sub: 'Frost Mage', name: 'Glacial Focus', desc: '+10 skill charge & +10% dodge.',         charge: 10, dodge: 0.10 },
    },
  },
  squire: {
    6: {
      a: { sub: 'Shieldbearer', name: 'Tower Shield',     desc: '+8% DEF & +15% HP.',                def: 0.08, hp: 0.15 },
      b: { sub: 'Bannerman',    name: 'Rallying Pennant', desc: '+10% team ATK aura per Squire.',    aura: 0.10 },
    },
    8: {
      a: { sub: 'Shieldbearer', name: 'Vanguard Aegis',   desc: '+30 team shield at fight start.',   fightShield: 30 },
      b: { sub: 'Bannerman',    name: 'Inspiring Cry',    desc: '+10 skill charge & +20% skill power.', charge: 10, skillPow: 0.20 },
    },
  },
  axeman: {
    6: {
      a: { sub: 'Executioner', name: 'Heavy Blade',    desc: '+18% crit chance for all Axemen.',     crit: 0.18 },
      b: { sub: 'Marauder',    name: "Raider's Vigour",desc: '+15% lifesteal for all Axemen.',       lifesteal: 0.15 },
    },
    8: {
      a: { sub: 'Executioner', name: 'Cleaving Might', desc: '+22% ATK for all Axemen.',             atk: 0.22 },
      b: { sub: 'Marauder',    name: 'Plunderer',      desc: '+22% HP & +20% skill power.',          hp: 0.22, skillPow: 0.20 },
    },
  },
  duelist: {
    6: {
      a: { sub: 'Fencer',       name: 'Riposte Edge',    desc: '+18% crit chance for all Duelists.', crit: 0.18 },
      b: { sub: 'Swashbuckler', name: 'Nimble Footwork', desc: '+12% dodge for all Duelists.',       dodge: 0.12 },
    },
    8: {
      a: { sub: 'Fencer',       name: 'Master Flourish', desc: '+25% skill power & +12% ATK.',       skillPow: 0.25, atk: 0.12 },
      b: { sub: 'Swashbuckler', name: 'Dashing Rogue',   desc: '+15% lifesteal & +8 skill charge.',  lifesteal: 0.15, charge: 8 },
    },
  },
  bard: {
    6: {
      a: { sub: 'Skald',    name: 'Battle Anthem', desc: '+10% extra team ATK aura.',                aura: 0.10 },
      b: { sub: 'Minstrel', name: 'Soothing Verse',desc: '+25% skill & heal power.',                 skillPow: 0.25 },
    },
    8: {
      a: { sub: 'Skald',    name: 'War Tempo',     desc: '+20% ATK & +8 skill charge.',              atk: 0.20, charge: 8 },
      b: { sub: 'Minstrel', name: 'Encore Shield', desc: '+25 team shield at fight start per Bard.', fightShield: 25 },
    },
  },
};

export function masteryEntry(save, baseCls) {
  if (!save.mastery) save.mastery = {};
  if (!save.mastery[baseCls]) save.mastery[baseCls] = { xp: 0, rank: 0, perks: {} };
  if (!save.mastery[baseCls].perks || typeof save.mastery[baseCls].perks !== 'object') save.mastery[baseCls].perks = {};
  return save.mastery[baseCls];
}

export function masteryBonusesFor(save, cls) {
  const root = classRoot(cls);
  const entry = save?.mastery?.[root];
  const rank = entry?.rank || 0;
  const perks = entry?.perks || {};
  const out = { hp: 1, atk: 1, def: 0, crit: 0, dodge: 0, lifesteal: 0, skillPow: 1, charge: 0, relicBoost: 0, aura: 0, fightShield: 0, regen: 0, firstRound: 0 };
  for (let i = 0; i < rank && i < MASTERY_RANKS.length; i++) {
    const r = MASTERY_RANKS[i];
    out.hp += r.hp; out.atk += r.atk; out.skillPow += r.skillPow; out.charge += r.charge; out.relicBoost += r.relicBoost;
    if (r.perkTier && perks[r.perkTier]) {
      const pk = MASTERY_PERKS[root]?.[r.perkTier]?.[perks[r.perkTier]];
      if (pk) {
        if (pk.hp) out.hp += pk.hp;
        if (pk.atk) out.atk += pk.atk;
        if (pk.def) out.def += pk.def;
        if (pk.crit) out.crit += pk.crit;
        if (pk.dodge) out.dodge += pk.dodge;
        if (pk.lifesteal) out.lifesteal += pk.lifesteal;
        if (pk.skillPow) out.skillPow += pk.skillPow;
        if (pk.charge) out.charge += pk.charge;
        if (pk.aura) out.aura += pk.aura;
        if (pk.fightShield) out.fightShield += pk.fightShield;
        if (pk.regen) out.regen += pk.regen;
        if (pk.firstRound) out.firstRound += pk.firstRound;
      }
    }
  }
  return out;
}

export function grantMasteryXp(save, state, amount) {
  const give = (list, mul) => {
    for (const m of list) {
      const root = classRoot(m.cls);
      if (!BASE_CLASSES.includes(root)) continue;
      const e = masteryEntry(save, root);
      e.xp += Math.round(amount * mul);
    }
  };
  give(state.team, 1.0);
  give(state.bench || [], 0.5);
}

export function buyMasteryRank(save, baseCls, perkChoice = null) {
  const e = masteryEntry(save, baseCls);
  if (e.rank >= MASTERY_RANKS.length) return { ok: false, why: 'maxed' };
  const next = MASTERY_RANKS[e.rank];
  if (next.perkTier && perkChoice !== 'a' && perkChoice !== 'b') return { ok: false, why: 'perk' };
  if (e.xp < next.xp) return { ok: false, why: 'xp' };
  if (save.crowns < next.cost) return { ok: false, why: 'crowns' };
  save.crowns -= next.cost;
  e.rank++;
  if (next.perkTier) e.perks[next.perkTier] = perkChoice;
  return { ok: true, rank: e.rank, cost: next.cost, perk: perkChoice };
}

// ---------- 5-Branch Skill Tree + 5 Keystones + Elite Hunter (v0.9) ----------
export const TREE_BRANCHES = [
  { id: 'might',   name: 'Might',   ico: '⚔️', colour: '#e05a47', desc: 'Attack power, boss slaying & frontline strikers.' },
  { id: 'guard',   name: 'Guard',   ico: '🛡️', colour: '#4f9be8', desc: 'Health, defence, Fortify, Second Wind & Squire.' },
  { id: 'faith',   name: 'Faith',   ico: '✨', colour: '#b870ff', desc: 'XP, skills, healing & caster/support classes.' },
  { id: 'fortune', name: 'Fortune', ico: '👑', colour: '#f2b632', desc: 'Crowns, stalls, Haggler, War Chest, Relics & Elites.' },
  { id: 'command', name: 'Command', ico: '🚩', colour: '#46c478', desc: 'Starting level, recruits, Reserve Bench & Ranger.' },
];

export const TREE = [
  // Shared Root (shown at row 0 of every branch)
  { id: 'root',        branch: 'all',     name: 'Royal Charter',       icon: '📜', col: 1, row: 0, max: 1, base: 8,   req: [],            desc: 'Opens the royal coffers. Unlocks all 5 branches.' },

  // --- MIGHT BRANCH ---
  { id: 'str1',        branch: 'might',   name: 'Warband Strength',    icon: '⚔️', col: 1, row: 1, max: 5, base: 10,  req: ['root'],      stat: 'str',        per: 0.06, desc: '+6% damage for every member, per level.' },
  { id: 'axeman',      branch: 'might',   name: 'Axeman Class',        icon: '🪓', col: 0, row: 2, max: 1, base: 90,  req: ['str1'],      unit: true, achievement: 'kills50',  desc: 'Lets Peasants choose Axeman (cleaves 2 foes) at level 5.' },
  { id: 'bossslayer',  branch: 'might',   name: 'Boss Slayer',         icon: '🗡️', col: 1, row: 2, max: 4, base: 45,  req: ['str1'],      stat: 'bossSlayer', per: 0.08, desc: '+8% extra damage vs Bosses per level.' },
  { id: 'duelist',     branch: 'might',   name: 'Duelist Class',       icon: '🤺', col: 2, row: 2, max: 1, base: 125, req: ['str1'],      unit: true, achievement: 'fights15', desc: 'Lets Peasants choose Duelist (high dodge & crit) at level 5.' },
  { id: 'berserker',   branch: 'might',   name: 'Berserker Class',     icon: '🔥', col: 0, row: 3, max: 1, base: 200, req: ['bossslayer'],unit: true, achievement: 'boss1',    desc: 'Lets Peasants choose Berserker at level 5.' },
  { id: 'str2',        branch: 'might',   name: 'Warband Strength II', icon: '⚔️', col: 2, row: 3, max: 5, base: 70,  req: ['bossslayer'],stat: 'str',        per: 0.07, desc: '+7% damage per level.' },
  { id: 'cls_axeman',  branch: 'might',   name: 'Cleaver Mastery',     icon: '🪓', col: 0, row: 4, max: 3, base: 55,  req: ['axeman'],    classBoost: 'axeman',    boost: { atk: 0.10, lifesteal: 0.05 }, desc: 'Axemen gain +10% ATK & +5% lifesteal per level.' },
  { id: 'cls_berserker',branch:'might',   name: 'Fury Training',       icon: '🔥', col: 1, row: 4, max: 3, base: 65,  req: ['berserker'], classBoost: 'berserker', boost: { atk: 0.12, hp: 0.08 },        desc: 'Berserkers gain +12% ATK & +8% HP per level.' },
  { id: 'cls_duelist', branch: 'might',   name: 'Rapier Finesse',      icon: '🤺', col: 2, row: 4, max: 3, base: 60,  req: ['duelist'],   classBoost: 'duelist',   boost: { crit: 0.08, dodge: 0.05 },    desc: 'Duelists gain +8% crit & +5% dodge per level.' },
  { id: 'ks_might',    branch: 'might',   name: 'Bloodlust',           icon: '🩸', col: 1, row: 5, max: 1, base: 260, req: ['str2'],      keystone: true, stat: 'ksMight', per: 1, desc: 'KEYSTONE: All units gain +22% ATK & +10% lifesteal, but take +10% more damage.' },

  // --- GUARD BRANCH ---
  { id: 'hp1',         branch: 'guard',   name: 'Warband Health',      icon: '❤️', col: 1, row: 1, max: 5, base: 10,  req: ['root'],      stat: 'hp',         per: 0.06, desc: '+6% HP for every member, per level.' },
  { id: 'cls_knight',  branch: 'guard',   name: 'Knightly Armour',     icon: '🛡️', col: 0, row: 2, max: 3, base: 45,  req: ['hp1'],       classBoost: 'knight',    boost: { hp: 0.10, def: 0.04 },        desc: 'Knights gain +10% HP & +4% DEF per level.' },
  { id: 'fortify',     branch: 'guard',   name: 'Fortify',             icon: '🛡️', col: 1, row: 2, max: 4, base: 18,  req: ['hp1'],       stat: 'fortify',    per: 0.05, desc: 'Front-row units take 5% less damage per level.' },
  { id: 'cls_spearman',branch: 'guard',   name: 'Pike Drill',          icon: '🔱', col: 2, row: 2, max: 3, base: 45,  req: ['hp1'],       classBoost: 'spearman',  boost: { atk: 0.10, crit: 0.06 },      desc: 'Spearmen gain +10% ATK & +6% crit per level.' },
  { id: 'squire',      branch: 'guard',   name: 'Squire Class',        icon: '🛡️', col: 0, row: 3, max: 1, base: 75,  req: ['fortify'],   unit: true, achievement: 'fights10', desc: 'Lets Peasants choose Squire (guards back row) at level 5.' },
  { id: 'secondwind',  branch: 'guard',   name: 'Second Wind',         icon: '💫', col: 1, row: 3, max: 1, base: 95,  req: ['fortify'],   stat: 'secondWind', per: 1,    desc: 'Once per run, the first unit to die revives at 30% HP.' },
  { id: 'hp2',         branch: 'guard',   name: 'Warband Health II',   icon: '💖', col: 2, row: 3, max: 5, base: 70,  req: ['fortify'],   stat: 'hp',         per: 0.07, desc: '+7% HP per level.' },
  { id: 'cls_squire',  branch: 'guard',   name: 'Shield Discipline',   icon: '🚩', col: 0, row: 4, max: 3, base: 55,  req: ['squire'],    classBoost: 'squire',    boost: { hp: 0.10, fightShield: 10 },  desc: 'Squires gain +10% HP & +10 fight-start shield per level.' },
  { id: 'ks_guard',    branch: 'guard',   name: 'Iron Discipline',     icon: '🏰', col: 1, row: 5, max: 1, base: 260, req: ['secondwind'],keystone: true, stat: 'ksGuard', per: 1, desc: 'KEYSTONE: Start every fight with +45 team shield; front row gains +12% DEF & reflects 15% dmg.' },

  // --- FAITH BRANCH ---
  { id: 'xp',          branch: 'faith',   name: 'Drill Sergeant',      icon: '📈', col: 1, row: 1, max: 4, base: 14,  req: ['root'],      stat: 'xp',         per: 0.10, desc: '+10% XP gained per level.' },
  { id: 'monk',        branch: 'faith',   name: 'Monk Class',          icon: '🙏', col: 0, row: 2, max: 1, base: 120, req: ['xp'],        unit: true, achievement: 'fight8',   desc: 'Lets Peasants choose Monk (healer) at level 5.' },
  { id: 'bard',        branch: 'faith',   name: 'Bard Class',          icon: '🪕', col: 1, row: 2, max: 1, base: 100, req: ['xp'],        unit: true, achievement: 'runs3',    desc: 'Lets Peasants choose Bard (lute support + ATK aura) at level 5.' },
  { id: 'mage',        branch: 'faith',   name: 'Mage Class',          icon: '🔮', col: 2, row: 2, max: 1, base: 160, req: ['xp'],        unit: true, achievement: 'kills100', desc: 'Lets Peasants choose Mage (back-row caster) at level 5.' },
  { id: 'cls_monk',    branch: 'faith',   name: 'Sacred Vows',         icon: '🙏', col: 0, row: 3, max: 3, base: 55,  req: ['monk'],      classBoost: 'monk',      boost: { skillPow: 0.12, hp: 0.08 },   desc: 'Monks gain +12% heal/skill power & +8% HP per level.' },
  { id: 'cls_bard',    branch: 'faith',   name: 'Royal Ballads',       icon: '🪕', col: 1, row: 3, max: 3, base: 55,  req: ['bard'],      classBoost: 'bard',      boost: { aura: 0.04, atk: 0.08 },      desc: 'Bards add +4% extra team ATK aura & +8% ATK per level.' },
  { id: 'cls_mage',    branch: 'faith',   name: 'Arcane Lore',         icon: '🔮', col: 2, row: 3, max: 3, base: 55,  req: ['mage'],      classBoost: 'mage',      boost: { atk: 0.10, charge: 4 },       desc: 'Mages gain +10% ATK & +4 skill charge per level.' },
  { id: 'ks_faith',    branch: 'faith',   name: 'Divine Favour',       icon: '🕊️', col: 1, row: 4, max: 1, base: 260, req: ['xp'],        keystone: true, stat: 'ksFaith', per: 1, desc: 'KEYSTONE: All units gain +8 skill charge per turn (faster skills) & +20% skill/heal power.' },

  // --- FORTUNE BRANCH ---
  { id: 'crowns',      branch: 'fortune', name: 'Crown Bonus',         icon: '👑', col: 1, row: 1, max: 5, base: 20,  req: ['root'],      stat: 'crowns',     per: 0.08, desc: '+8% Crowns earned per level.' },
  { id: 'stall',       branch: 'fortune', name: 'Merchant Guild',      icon: '🏪', col: 0, row: 2, max: 4, base: 22,  req: ['crowns'],    stat: 'stall',      per: 0.15, desc: 'Market stall buffs & heals are 15% stronger per level.' },
  { id: 'warchest',    branch: 'fortune', name: 'War Chest',           icon: '🧰', col: 1, row: 2, max: 1, base: 65,  req: ['crowns'],    stat: 'warChest',   per: 1,    desc: 'Start each run with a free Market Stall pick.' },
  { id: 'relicLuck',   branch: 'fortune', name: 'Relic Hunter',        icon: '🏺', col: 2, row: 2, max: 4, base: 45,  req: ['crowns'],    stat: 'relicLuck',  per: 0.25, desc: '+25% Rare, Epic & Legendary boss relic odds per level.' },
  { id: 'haggler',     branch: 'fortune', name: 'Haggler',             icon: '🛒', col: 0, row: 3, max: 1, base: 55,  req: ['stall'],     stat: 'haggler',    per: 1,    desc: 'Market stalls show 5 offers instead of 4.' },
  { id: 'quality',     branch: 'fortune', name: 'Royal Smiths',        icon: '🔨', col: 1, row: 3, max: 3, base: 40,  req: ['stall'],     stat: 'quality',    per: 1,    desc: 'Higher gear tiers & rarity odds at stalls, per level.' },
  { id: 'elitehunter', branch: 'fortune', name: 'Elite Hunter',        icon: '☠️', col: 2, row: 3, max: 3, base: 40,  req: ['quality'],   stat: 'eliteHunter',per: 1,    desc: 'Elites give +10 bonus Crowns, +15% relic odds per level & Epic+ gear.' },
  { id: 'ks_fortune',  branch: 'fortune', name: 'Royal Treasury',      icon: '💎', col: 1, row: 4, max: 1, base: 260, req: ['quality'],   keystone: true, stat: 'ksFortune', per: 1, desc: 'KEYSTONE: +30% Crowns earned & +1 free Market Stall pick at every stall!' },

  // --- COMMAND BRANCH ---
  { id: 'veteran',     branch: 'command', name: 'Seasoned Peasant',    icon: '🎖️', col: 1, row: 1, max: 3, base: 30,  req: ['root'],      stat: 'startLevel', per: 1,    desc: 'Your first Peasant starts +1 level higher, per level.' },
  { id: 'companion',   branch: 'command', name: 'Loyal Companion',     icon: '🤝', col: 0, row: 2, max: 3, base: 45,  req: ['veteran'],   stat: 'companion',  per: 0.20, desc: '+20% chance per level to start with a 2nd Peasant.' },
  { id: 'bench',       branch: 'command', name: 'Reserve Bench',       icon: '🪑', col: 2, row: 2, max: 4, base: 35,  req: ['veteran'],   stat: 'bench',      per: 1,    desc: '+1 reserve bench slot per level (up to 5). Benched units earn 50% XP.' },
  { id: 'ranger',      branch: 'command', name: 'Ranger Class',        icon: '🏹', col: 1, row: 2, max: 1, base: 110, req: ['veteran'],   unit: true, achievement: 'fights20', desc: 'Lets Peasants choose Ranger (back-row archer) at level 5.' },
  { id: 'cls_ranger',  branch: 'command', name: 'Longbow Fletcher',    icon: '🏹', col: 1, row: 3, max: 3, base: 55,  req: ['ranger'],    classBoost: 'ranger',    boost: { atk: 0.10, crit: 0.06 },      desc: 'Rangers gain +10% ATK & +6% crit per level.' },
  { id: 'ks_command',  branch: 'command', name: 'Last Stand',          icon: '🚩', col: 1, row: 4, max: 1, base: 260, req: ['bench'],     keystone: true, stat: 'ksCommand', per: 1, desc: 'KEYSTONE: When an ally falls, survivors heal 15% HP, gain +25 skill charge & +20% ATK for the fight!' },
];

export const ACH_TEXT = {
  fight8: 'reach fight 8',
  boss1: 'beat the first boss',
  boss2: 'beat the second boss',
  fights20: 'win 20 fights total',
  kills100: 'slay 100 monsters total',
  fights10: 'win 10 fights total',
  fights15: 'win 15 fights total',
  kills50: 'slay 50 monsters total',
  runs3: 'complete 3 runs',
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
  if (node.stat === 'haggler') return level > 0 ? '5 offers at every stall' : '4 offers -> 5 offers at stalls';
  if (node.stat === 'warChest') return level > 0 ? '1 free stall pick at run start' : 'Start runs with 1 free stall pick';
  if (node.stat === 'secondWind') return level > 0 ? '1st fallen unit revives at 30% HP' : 'Revive 1st fallen unit at 30% HP';
  if (node.stat === 'fortify') return '-' + Math.round(level * node.per * 100) + '% front-row damage taken';
  if (node.stat === 'bossSlayer') return '+' + Math.round(level * node.per * 100) + '% damage vs Bosses';
  if (node.stat === 'eliteHunter') return '+' + (level * 10) + ' Elite Crowns, +' + (level * 15) + '% Elite relic odds & Epic+ loot';
  if (node.classBoost && node.boost) {
    const parts = [];
    const bs = node.boost;
    if (bs.atk) parts.push('+' + Math.round(level * bs.atk * 100) + '% ATK');
    if (bs.hp) parts.push('+' + Math.round(level * bs.hp * 100) + '% HP');
    if (bs.def) parts.push('+' + Math.round(level * bs.def * 100) + '% DEF');
    if (bs.crit) parts.push('+' + Math.round(level * bs.crit * 100) + '% crit');
    if (bs.dodge) parts.push('+' + Math.round(level * bs.dodge * 100) + '% dodge');
    if (bs.lifesteal) parts.push('+' + Math.round(level * bs.lifesteal * 100) + '% lifesteal');
    if (bs.skillPow) parts.push('+' + Math.round(level * bs.skillPow * 100) + '% skill/heal');
    if (bs.aura) parts.push('+' + Math.round(level * bs.aura * 100) + '% team aura');
    if (bs.charge) parts.push('+' + (level * bs.charge) + ' charge');
    if (bs.fightShield) parts.push('+' + (level * bs.fightShield) + ' start shield');
    return classPlural(node.classBoost) + ': ' + parts.join(', ');
  }
  if (node.keystone) return level > 0 ? 'Keystone Active' : 'Unlock Keystone';
  return 'Lv ' + level;
}

const OLD_TREE_V1 = { root: [10, 1], str1: [15, 5], hp1: [15, 5], size1: [20, 4], stall: [30, 4], knights: [40, 3], crowns: [25, 5], str2: [60, 5], hp2: [60, 5], spearman: [150, 1], size2: [90, 4], monk: [250, 1] };
function oldCost(base, level) { return Math.round(base * Math.pow(1.6, level)); }

export function defaultSave() {
  return {
    crowns: 0, tree: {}, ach: {}, bestiary: {}, mastery: {}, lastFinishedRun: null,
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
    d.lastFinishedRun = typeof o.lastFinishedRun === 'string' ? o.lastFinishedRun : null;
    d.crowns = Math.max(0, Math.floor(+o.crowns || 0));
    d.best = Math.max(0, Math.floor(+o.best || 0));
    d.bestFight = Math.max(0, Math.floor(+o.bestFight || 0));
    d.runs = Math.max(0, Math.floor(+o.runs || 0));
    d.totalFights = Math.max(0, Math.floor(+o.totalFights || d.bestFight || 0));
    d.totalKills = Math.max(0, Math.floor(+o.totalKills || 0));
    if (o.mastery && typeof o.mastery === 'object') {
      for (const k of BASE_CLASSES) {
        if (o.mastery[k]) {
          const perks = {};
          if (o.mastery[k].perks && typeof o.mastery[k].perks === 'object') {
            for (const tier of [6, 8]) {
              const pk = o.mastery[k].perks[tier];
              if (pk === 'a' || pk === 'b') perks[tier] = pk;
            }
          }
          d.mastery[k] = { xp: Math.max(0, Math.floor(+o.mastery[k].xp || 0)), rank: Math.max(0, Math.min(MASTERY_RANKS.length, Math.floor(+o.mastery[k].rank || 0))), perks };
        }
      }
    }
    if (o.bestiary && typeof o.bestiary === 'object') {
      for (const k of MONSTER_KEYS) {
        if (o.bestiary[k]) d.bestiary[k] = { seen: !!o.bestiary[k].seen, kills: Math.max(0, Math.floor(+o.bestiary[k].kills || 0)) };
      }
    }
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

export function recordBestiary(save, kind, killed = false) {
  if (!save.bestiary) save.bestiary = {};
  if (!save.bestiary[kind]) save.bestiary[kind] = { seen: true, kills: 0 };
  save.bestiary[kind].seen = true;
  if (killed) save.bestiary[kind].kills++;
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
  const b = { str: 1, hp: 1, xp: 1, stall: 1, crowns: 1, startLevel: 1, companion: 0, quality: 0, bench: 1, relicLuck: 0, haggler: 0, warChest: 0, secondWind: 0, fortify: 0, bossSlayer: 0, eliteHunter: 0, ksMight: 0, ksGuard: 0, ksFaith: 0, ksFortune: 0, ksCommand: 0, monk: false, berserker: false, ranger: false, mage: false, squire: false, axeman: false, duelist: false, bard: false };
  for (const n of TREE) {
    const l = levelOf(save, n.id);
    if (!l) continue;
    if (n.unit) { b[n.id] = true; continue; }
    if (!n.stat) continue;
    b[n.stat] += n.per * l;
  }
  return b;
}

export function classTreeBonusesFor(save, cls) {
  const root = classRoot(cls);
  const out = { hp: 1, atk: 1, def: 0, crit: 0, dodge: 0, lifesteal: 0, skillPow: 1, charge: 0, aura: 0, fightShield: 0 };
  if (!save) return out;
  for (const n of TREE) {
    if (n.classBoost !== root) continue;
    const l = levelOf(save, n.id);
    if (!l || !n.boost) continue;
    const bs = n.boost;
    if (bs.hp) out.hp += bs.hp * l;
    if (bs.atk) out.atk += bs.atk * l;
    if (bs.def) out.def += bs.def * l;
    if (bs.crit) out.crit += bs.crit * l;
    if (bs.dodge) out.dodge += bs.dodge * l;
    if (bs.lifesteal) out.lifesteal += bs.lifesteal * l;
    if (bs.skillPow) out.skillPow += bs.skillPow * l;
    if (bs.charge) out.charge += bs.charge * l;
    if (bs.aura) out.aura += bs.aura * l;
    if (bs.fightShield) out.fightShield += bs.fightShield * l;
  }
  return out;
}

export function availableClasses(bonus) {
  const out = ['knight', 'spearman'];
  if (bonus.monk) out.push('monk');
  if (bonus.berserker) out.push('berserker');
  if (bonus.ranger) out.push('ranger');
  if (bonus.mage) out.push('mage');
  if (bonus.squire) out.push('squire');
  if (bonus.axeman) out.push('axeman');
  if (bonus.duelist) out.push('duelist');
  if (bonus.bard) out.push('bard');
  return out;
}

// ---------- Difficulty ----------
export function actOf(fightNo) { return Math.floor((fightNo - 1) / 10); }
export function isBossFight(fightNo) { return fightNo % 10 === 0; }

export const DIFF = { hpPer: 0.222, atkPer: 0.134, hpAct: 0.52, atkAct: 0.38, late: 1.05, lateFrom: 10 };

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
    const bk = bossKindForAct(act);
    list.push(bk);
    const adds = 2 + Math.min(2, act);
    for (let i = 0; i < adds; i++) {
      if (bk === 'boss_witch') list.push(i % 2 ? 'cultist' : 'wolf');
      else if (bk === 'boss_boneking') list.push(i % 2 ? 'wraith' : 'skeleton');
      else list.push(i % 2 ? 'skeleton' : 'goblin');
    }
    return list;
  }
  const inAct = ((fightNo - 1) % 10) + 1;
  const total = Math.min(9, 2 + Math.floor((inAct - 1) * 0.6) + act * 2);
  for (let i = 0; i < total; i++) {
    const r = rng();
    let kind = 'goblin';
    if (act === 0) {
      if (fightNo >= 4 && r > 0.82) kind = 'troll';
      else if (fightNo >= 6 && r > 0.68) kind = 'bandit';
      else if (fightNo >= 3 && r > 0.52) kind = 'skeleton';
      else if (fightNo >= 2 && r > 0.34) kind = 'wolf';
    } else if (act === 1) {
      // Dark Forest: wolves, cultists, bandits, trolls, wraiths
      if (r > 0.84) kind = 'troll';
      else if (r > 0.68) kind = 'cultist';
      else if (r > 0.50) kind = 'wraith';
      else if (r > 0.30) kind = 'bandit';
      else kind = 'wolf';
    } else {
      // Haunted / Dusk / Highlands: wraiths, cultists, skeletons, bandits, trolls
      if (r > 0.82) kind = 'troll';
      else if (r > 0.64) kind = 'wraith';
      else if (r > 0.46) kind = 'cultist';
      else if (r > 0.28) kind = 'bandit';
      else kind = 'skeleton';
    }
    if (kind === 'troll' && list.filter(k => k === 'troll').length >= 1 + act) kind = act === 0 ? 'goblin' : 'wolf';
    if (kind === 'cultist' && list.filter(k => k === 'cultist').length >= 2) kind = 'bandit';
    list.push(kind);
  }
  if (fightNo >= 5 && !list.includes('troll') && rng() < 0.5) list[list.length - 1] = 'troll';
  if (fightNo >= 3 && act === 0 && !list.includes('skeleton')) list[0] = 'skeleton';
  return list;
}

export function crownsFor(run, bonusMul) {
  const distance = Math.floor(run.distance / 4);
  const kills = Math.floor(run.kills * 0.5);
  const fights = run.fightsWon * 9;
  const bosses = run.bosses * 45;
  const elites = (run.elites || 0) * (15 + (run.eliteCrownBonus || 0));
  const sub = distance + kills + fights + bosses + elites;
  const total = Math.round(sub * bonusMul * (run.ksFortune ? 1.3 : 1));
  return { distance, kills, fights, bosses, elites, bonus: total - sub, total };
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
    pendingChoice: false, skillCharge: 0, stats: { dealt: 0, taken: 0, kills: 0 },
  };
  recalc(m, bonus, relics);
  m.hp = m.maxHp;
  if (nextChoicesFor(m)) m.pendingChoice = true;
  return m;
}

export function ensureMemberIds(members) {
  for (const m of members) if (Number.isFinite(m.id)) nextId = Math.max(nextId, m.id + 1);
}

export function recalc(m, bonus, relics = [], save = null) {
  const c = CLASSES[m.cls] || CLASSES.peasant;
  const rb = relicBonusesFor(relics, m.cls);
  const mb = masteryBonusesFor(save, m.cls);
  const cb = classTreeBonusesFor(save, m.cls);
  const lm = levelMul(m.level);
  const gearHp = m.gear.helmet ? m.gear.helmet.val : 0;
  const oldMax = m.maxHp;
  m.maxHp = Math.round(((c.hp + m.bonusHp + gearHp) * lm) * (bonus.hp || 1) * rb.hp * mb.hp * cb.hp);
  if (oldMax > 1 && m.alive) m.hp = Math.min(m.maxHp, m.hp + Math.max(0, m.maxHp - oldMax));
  else if (m.alive) m.hp = Math.min(m.maxHp, m.hp);
  const gearAtk = m.gear.sword ? m.gear.sword.val : 0;
  m.atk = +(((c.atk + m.bonusAtk + gearAtk) * lm) * (bonus.str || 1) * rb.atk * mb.atk * cb.atk * (bonus.ksMight ? 1.22 : 1)).toFixed(2);
  const gearDef = m.gear.shield ? m.gear.shield.val : 0;
  m.def = Math.min(0.70, c.def + gearDef + mb.def + cb.def + (m.skills.includes('tough') ? 0.15 : 0) + (bonus.ksGuard && rowOf(m) === 0 ? 0.12 : 0));
}

export function recalcAll(state) {
  for (const m of state.team) recalc(m, state.bonus, state.relics, state.saveRef);
  for (const m of (state.bench || [])) recalc(m, state.bonus, state.relics, state.saveRef);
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
export function makeMonsters(fightNo, rng, opts = {}) {
  const effFight = opts.forceBoss ? (actOf(fightNo) + 1) * 10 : fightNo;
  const kinds = encounterFor(effFight, rng);
  const sc = enemyScale(effFight);
  const armoured = actOf(effFight) >= 1;
  const wantElite = opts.forceElite != null ? !!opts.forceElite : isEliteFight(effFight);
  const eliteMod = (wantElite && !opts.forceBoss && !isBossFight(effFight)) ? ELITE_MOD_KEYS[Math.floor(rng() * ELITE_MOD_KEYS.length)] : null;
  return kinds.map((k, i) => {
    const m = MONSTERS[k];
    let hp = m.hp * sc.hp * (armoured && !isBossKind(k) ? 1.3 : 1);
    let atk = m.atk * sc.atk * (armoured && !isBossKind(k) ? 1.15 : 1);
    if (eliteMod === 'armoured') hp *= 1.28;
    if (eliteMod === 'enraged') atk *= 1.22;
    if (eliteMod === 'swift') atk *= 1.12;
    return { kind: k, hp, maxHp: hp, atk, alive: true, armoured: armoured && !isBossKind(k), eliteMod, enraged: false, marked: false, snared: false, burn: 0, idx: i };
  });
}

function living(ms) { return ms.filter(m => m.alive); }

export function startFightRelics(state) {
  const events = [];
  state.lastStandMul = 1;
  if (state.bonus?.ksGuard) {
    state.shield = (state.shield || 0) + 45;
    if (state.team[0]) events.push({ type: 'absorb', target: state.team[0], amt: 45 });
  }
  for (const m of state.team) {
    m.skillCharge = Math.min(50, m.skillCharge || 0);
    if (!m.alive) continue;
    const rb = relicBonusesFor(state.relics, m.cls);
    const mb = masteryBonusesFor(state.saveRef, m.cls);
    const cb = classTreeBonusesFor(state.saveRef, m.cls);
    const bonusShield = (mb.fightShield || 0) + (cb.fightShield || 0);
    if (bonusShield > 0) {
      state.shield = (state.shield || 0) + bonusShield;
      events.push({ type: 'absorb', target: m, amt: bonusShield });
    }
    if (rb.specials.has('squireGuard')) {
      state.shield = (state.shield || 0) + 20;
      events.push({ type: 'absorb', target: m, amt: 20 });
    }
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

function combatRandom(state) {
  return typeof state.battleRng === 'function' ? state.battleRng() : Math.random();
}
function hitMonster(state, m, t, dmg, events, proj = null, crit = false) {
  // Bandit & Wraith dodge check
  const monDodge = (MONSTERS[t.kind]?.dodge || 0) + (t.eliteMod === 'swift' ? 0.18 : 0);
  if (monDodge > 0 && combatRandom(state) < monDodge) {
    events.push({ type: 'dodge', target: t, side: 'enemy' });
    return 0;
  }
  const root = classRoot(m.cls);
  if (root === 'knight' && MONSTERS[t.kind].swarm) dmg *= 1.5;
  if (root === 'spearman' && MONSTERS[t.kind].big) dmg *= 1.6;
  if (m.cls === 'inquisitor' && (t.kind === 'skeleton' || isBossKind(t.kind))) dmg *= 1.8;
  if (m.cls === 'dragoon' && isBossKind(t.kind)) dmg *= 1.25;
  if (isBossKind(t.kind) && state.bonus?.bossSlayer) dmg *= (1 + state.bonus.bossSlayer);
  if (m.cls === 'executioner' && t.hp < t.maxHp * 0.5) dmg *= 1.5;
  if (m.cls === 'headsman' && t.hp < t.maxHp * 0.5) dmg *= 1.75;
  if (t.marked) dmg *= 1.3;
  if (t.eliteMod === 'armoured') dmg *= 0.82;
  t.hp -= dmg; t.hit = 1;
  if (m && m.stats) m.stats.dealt += dmg;
  const killed = t.hp <= 0 && t.alive;
  if (killed && m && m.stats) m.stats.kills++;
  if (killed) {
    t.alive = false;
    // Ember Witch burn spreads on kill
    if (t.burn > 0) {
      const next = living(state.monsters)[0];
      if (next) next.burn = Math.max(next.burn, t.burn);
    }
  }
  events.push({ type: 'hit', src: m.id, target: t, dmg, killed, proj, crit });
  return killed ? 1 : 0;
}


function fireUnitSkill(state, m, base, events, rng) {
  const sk = CLASS_SKILLS[m.cls] || CLASS_SKILLS.peasant;
  const mons = state.monsters;
  const team = state.team;
  const proj = sk.proj || null;
  let kills = 0;
  events.push({ type: 'skill', src: m.id, name: sk.name, ico: sk.ico, cls: m.cls });

  const healAllies = (count, pct) => {
    const targets = teamAlive(team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, count);
    for (const a of targets) {
      const amt = Math.min(a.maxHp - a.hp, a.maxHp * pct);
      a.hp += amt;
      if (amt > 0.1) events.push({ type: 'heal', src: m.id, target: a, amt });
    }
  };
  const pickTargets = (n, weakestFirst = false) => {
    const al = living(mons);
    if (weakestFirst) return al.slice().sort((a, b) => a.hp - b.hp).slice(0, n);
    return al.slice(0, n);
  };

  const k = sk.kind;
  if (k === 'single') {
    const t = pickMonsterFor(m, mons, rng);
    if (t) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
  } else if (k === 'weakest') {
    const t = pickTargets(1, true)[0];
    if (t) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
  } else if (k === 'multi') {
    for (let h = 0; h < sk.hits; h++) {
      const t = pickMonsterFor(m, mons, rng);
      if (t) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
    }
  } else if (k === 'markMulti') {
    const t0 = pickMonsterFor(m, mons, rng);
    if (t0) t0.marked = true;
    for (let h = 0; h < sk.hits; h++) {
      const t = (t0 && t0.alive) ? t0 : pickMonsterFor(m, mons, rng);
      if (t) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
    }
  } else if (k === 'stunHit') {
    const t = pickMonsterFor(m, mons, rng);
    if (t) {
      kills += hitMonster(state, m, t, base * sk.mul, events, proj);
      if (t.alive) t.snared = true;
    }
  } else if (k === 'hitHeal') {
    const t = pickMonsterFor(m, mons, rng);
    if (t) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
    healAllies(sk.healCount || 5, sk.healPct);
  } else if (k === 'shieldStun') {
    state.shield = (state.shield || 0) + sk.shield;
    events.push({ type: 'absorb', target: m, amt: sk.shield });
    const t = pickMonsterFor(m, mons, rng);
    if (t) { kills += hitMonster(state, m, t, base * sk.mul, events, proj); if (t.alive) t.snared = true; }
  } else if (k === 'shieldHeal') {
    state.shield = (state.shield || 0) + sk.shield;
    events.push({ type: 'absorb', target: m, amt: sk.shield });
    const amt = Math.min(m.maxHp - m.hp, m.maxHp * sk.healPct);
    m.hp += amt;
    if (amt > 0.1) events.push({ type: 'heal', src: m.id, target: m, amt });
  } else if (k === 'shieldAoe') {
    state.shield = (state.shield || 0) + sk.shield;
    events.push({ type: 'absorb', target: m, amt: sk.shield });
    for (const t of pickTargets(sk.targets)) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
  } else if (k === 'cleave') {
    for (const t of pickTargets(sk.targets)) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
  } else if (k === 'pierceStun') {
    const ts = pickTargets(sk.targets);
    ts.forEach((t, idx) => {
      kills += hitMonster(state, m, t, base * sk.mul, events, proj);
      if (idx === 0 && t.alive) t.snared = true;
    });
  } else if (k === 'dive') {
    const ts = pickTargets(2);
    if (ts[0]) kills += hitMonster(state, m, ts[0], base * sk.mul * (ts[0].kind === 'boss' ? 1.35 : 1), events, proj);
    if (ts[1]) kills += hitMonster(state, m, ts[1], base * sk.splash, events, proj);
  } else if (k === 'aoe') {
    for (const t of living(mons).slice()) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
  } else if (k === 'aoeSelfHeal') {
    for (const t of living(mons).slice()) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
    const amt = Math.min(m.maxHp - m.hp, m.maxHp * sk.healPct);
    m.hp += amt;
    if (amt > 0.1) events.push({ type: 'heal', src: m.id, target: m, amt });
  } else if (k === 'teamHeal') {
    healAllies(5, sk.healPct);
    if (sk.shield) { state.shield = (state.shield || 0) + sk.shield; events.push({ type: 'absorb', target: m, amt: sk.shield }); }
  } else if (k === 'cleaveHeal') {
    for (const t of pickTargets(sk.targets)) kills += hitMonster(state, m, t, base * sk.mul, events, proj);
    healAllies(5, sk.healPct);
  } else if (k === 'lifesteal') {
    let dealt = 0;
    for (const t of pickTargets(sk.targets)) {
      const d = base * sk.mul;
      kills += hitMonster(state, m, t, d, events, proj);
      dealt += d;
    }
    const amt = Math.min(m.maxHp - m.hp, dealt * sk.ls);
    m.hp += amt;
    if (amt > 0.1) events.push({ type: 'heal', src: m.id, target: m, amt });
  } else if (k === 'snareAoe') {
    for (const t of pickTargets(sk.targets)) {
      kills += hitMonster(state, m, t, base * sk.mul, events, proj);
      if (t.alive) t.snared = true;
    }
  } else if (k === 'burnAoe') {
    for (const t of living(mons).slice()) {
      kills += hitMonster(state, m, t, base * sk.mul, events, proj);
      if (t.alive) t.burn = Math.max(t.burn || 0, base * sk.burn);
    }
  } else if (k === 'burnCleave') {
    for (const t of pickTargets(sk.targets)) {
      kills += hitMonster(state, m, t, base * sk.mul, events, proj);
      if (t.alive) t.burn = Math.max(t.burn || 0, base * sk.burn);
    }
  } else if (k === 'freezeAoe' || k === 'freezeShield') {
    let fr = sk.freezes || 1;
    for (const t of living(mons).slice()) {
      kills += hitMonster(state, m, t, base * sk.mul, events, proj);
      if (t.alive && fr > 0) { t.snared = true; fr--; }
    }
    if (sk.shield) { state.shield = (state.shield || 0) + sk.shield; events.push({ type: 'absorb', target: m, amt: sk.shield }); }
  }
  return kills;
}

export function crewTurn(state, rng) {
  const events = [];
  let kills = 0;
  const team = state.team;
  const mons = state.monsters;
  const hasWarchief = team.some(u => u.alive && u.cls === 'warchief');
  let teamAura = 1 + (hasWarchief ? 0.15 : 0);
  for (const u of team) {
    if (!u.alive) continue;
    const uc = CLASSES[u.cls];
    if (uc?.aura) {
      teamAura += uc.aura;
      if (relicBonusesFor(state.relics, u.cls).specials.has('bardAura')) teamAura += 0.10;
    }
    if (u.cls === 'bannerman' || u.cls === 'standardbearer') teamAura += 0.12;
    if (u.cls === 'herald') teamAura += 0.18;
    const umb = masteryBonusesFor(state.saveRef, u.cls);
    const ucb = classTreeBonusesFor(state.saveRef, u.cls);
    teamAura += (umb.aura || 0) + (ucb.aura || 0);
  }

  for (const m of team) {
    if (!m.alive) continue;
    const c = CLASSES[m.cls];
    const rb = relicBonusesFor(state.relics, m.cls);
    const mb = masteryBonusesFor(state.saveRef, m.cls);
    const cb = classTreeBonusesFor(state.saveRef, m.cls);
    if (mb.regen > 0 && m.hp < m.maxHp) {
      const reg = Math.min(m.maxHp - m.hp, m.maxHp * mb.regen);
      m.hp += reg;
      if (reg >= 1) events.push({ type: 'heal', src: m.id, target: m, amt: reg });
    }
    if (canAct(m) && living(mons).length) {
      const extraChg = (state.bonus?.ksFaith ? 8 : 0) + mb.charge + cb.charge + gearAffixSum(m, 'charge');
      m.skillCharge = (m.skillCharge || 0) + SKILL_GAIN + extraChg;
      if (m.skillCharge >= SKILL_MAX) {
        m.skillCharge = 0;
        m.acted = 1;
        let skBase = m.atk * (state.atkBuff || 1) * teamAura * (state.lastStandMul || 1) * mb.skillPow * cb.skillPow * (state.bonus?.ksFaith ? 1.20 : 1) * (0.92 + rng() * 0.16);
        if (m.cls === 'bloodrager' || m.cls === 'ravager') skBase *= (1 + (1 - m.hp / m.maxHp) * 0.75);
        kills += fireUnitSkill(state, m, skBase, events, rng);
        continue;
      }
    }

    // Pure / hybrid healers (Monk, Abbot, Saint, Inquisitor)
    if (c.heal) {
      const hurt = teamAlive(team).filter(a => a.hp < a.maxHp - 0.5).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      const count = m.cls === 'saint' ? hurt.length : m.cls === 'abbot' ? 2 : 1;
      if (hurt.length) {
        m.acted = 1;
        for (let i = 0; i < count && i < hurt.length; i++) {
          const a = hurt[i];
          const amt = Math.min(a.maxHp - a.hp, m.atk * (m.cls === 'saint' ? 1.55 : m.cls === 'abbot' ? 1.65 : 1.85) * state.atkBuff * mb.skillPow * cb.skillPow);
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
    if (mb.firstRound > 0 && state.round === 0) dmg *= (1 + mb.firstRound);

    // Crits
    let critChance = 0;
    if (m.cls === 'marksman') critChance += 0.30;
    if (m.cls === 'sniper') critChance = 1.0;
    if (m.cls === 'ravager') critChance += 0.25;
    if (rb.specials.has('spearCrit')) critChance += 0.30;
    critChance = Math.min(1, critChance + mb.crit + cb.crit + gearAffixSum(m, 'crit'));
    const isCrit = critChance > 0 && rng() < critChance;
    if (isCrit) dmg *= (m.cls === 'sniper' ? 2.2 : 1.8);

    const proj = c.ranged ? (classRoot(m.cls) === 'mage' ? (m.cls === 'frostmage' || m.cls === 'glacierwarden' ? 'ice' : m.cls === 'stormcaller' ? 'bolt' : 'fire') : 'arrow') : null;

    // Multi-target & special attack patterns
    if (m.cls === 'infernolord') {
      for (const foe of living(mons)) kills += hitMonster(state, m, foe, dmg * 0.70, events, 'fire', isCrit);
    } else if (m.cls === 'reaver') {
      const aliveFoes = living(mons);
      const frontFoes = aliveFoes.slice(0, Math.min(4, aliveFoes.length));
      for (const foe of frontFoes) kills += hitMonster(state, m, foe, dmg * 0.75, events, proj, isCrit);
    } else if (m.cls === 'pikeman') {
      const aliveFoes = living(mons);
      kills += hitMonster(state, m, t, dmg * 0.9, events, proj, isCrit);
      const second = aliveFoes.find(x => x !== t);
      if (second) kills += hitMonster(state, m, second, dmg * 0.9, events, proj, isCrit);
    } else if (m.cls === 'glaivemaster' || m.cls === 'arbalest' || m.cls === 'stormcaller') {
      const targets = [t, ...living(mons).filter(x => x !== t).slice(0, 2)];
      const mul = m.cls === 'arbalest' ? 0.80 : m.cls === 'stormcaller' ? 0.75 : 0.65;
      for (const foe of targets) kills += hitMonster(state, m, foe, dmg * mul, events, proj, isCrit);
    } else if (m.cls === 'skirmisher' || m.cls === 'zealot') {
      kills += hitMonster(state, m, t, dmg * 0.65, events, proj, isCrit);
      const t2 = t.alive ? t : pickMonsterFor(m, mons, rng);
      if (t2) kills += hitMonster(state, m, t2, dmg * 0.65, events, proj, isCrit);
      if (m.cls === 'zealot') {
        const hurt = teamAlive(team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (hurt && hurt.hp < hurt.maxHp) { const amt = Math.min(hurt.maxHp - hurt.hp, dmg * 0.45); hurt.hp += amt; events.push({ type: 'heal', src: m.id, target: hurt, amt }); }
      }
    } else {
      kills += hitMonster(state, m, t, dmg, events, proj, isCrit);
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
    const ls = (m.cls === 'wildheart' ? 0.30 : 0) + (rb.specials.has('zerkLifesteal') ? 0.20 : 0) + (state.bonus?.ksMight ? 0.10 : 0) + mb.lifesteal + cb.lifesteal + gearAffixSum(m, 'lifesteal');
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
    if (m.cls === 'sentinel' || m.cls === 'standardbearer') { state.shield = (state.shield || 0) + 8; }
    if (m.cls === 'juggernaut') { state.shield = (state.shield || 0) + 10; }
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
  const boss = mons.find(x => isBossKind(x.kind));
  if (boss && boss.alive && !boss.enraged && boss.hp <= boss.maxHp * 0.5) {
    boss.enraged = true;
    const sc = enemyScale(state.fightNo || 10);
    if (boss.kind === 'boss_witch') {
      // Phase 2: Forest Witch summons 2 Wolves & curses warband ATK!
      state.atkBuff = Math.max(0.75, +(state.atkBuff * 0.85).toFixed(2));
      for (let s = 0; s < 2; s++) {
        const w = MONSTERS.wolf;
        mons.push({ kind: 'wolf', hp: w.hp * sc.hp, maxHp: w.hp * sc.hp, atk: w.atk * sc.atk, alive: true, armoured: false, enraged: false, marked: false, snared: false, burn: 0, idx: mons.length, ox: (s === 0 ? -1.8 : 1.8), oz: 0.4, anim: 0, lunge: 0, hit: 0 });
      }
      events.push({ type: 'enrage', target: boss, msg: '🧙‍♀️ Forest Witch summons Wolves & curses you!' });
    } else if (boss.kind === 'boss_boneking') {
      // Phase 2: Bone King raises 2 Skeleton Archers & powers up!
      boss.atk *= 1.15;
      for (let s = 0; s < 2; s++) {
        const sk = MONSTERS.skeleton;
        mons.push({ kind: 'skeleton', hp: sk.hp * sc.hp, maxHp: sk.hp * sc.hp, atk: sk.atk * sc.atk, alive: true, armoured: true, enraged: false, marked: false, snared: false, burn: 0, idx: mons.length, ox: (s === 0 ? -1.8 : 1.8), oz: 0.4, anim: 0, lunge: 0, hit: 0 });
      }
      events.push({ type: 'enrage', target: boss, msg: '💀 Bone King raises Skeletons from the grave!' });
    } else {
      events.push({ type: 'enrage', target: boss, msg: '😡 The Ogre Warlord is ENRAGED!' });
    }
  }
  return { events, kills };
}

export function damageMember(state, c, dmg, events, src) {
  const cc = CLASSES[c.cls];
  // Duelist dodge check
  const rb = relicBonusesFor(state.relics, c.cls);
  const mbD = masteryBonusesFor(state.saveRef, c.cls);
  const cbD = classTreeBonusesFor(state.saveRef, c.cls);
  const dodge = Math.min(0.65, (cc?.dodge || 0) + (rb.specials.has('duelistDodge') ? 0.15 : 0) + mbD.dodge + cbD.dodge + gearAffixSum(c, 'dodge'));
  if (dodge > 0 && combatRandom(state) < dodge) {
    events.push({ type: 'dodge', target: c, side: 'crew' });
    if ((c.cls === 'swashbuckler' || c.cls === 'corsair') && src && src.alive) {
      const counterDmg = c.atk * 0.6;
      src.hp -= counterDmg; if (src.hp <= 0) src.alive = false;
      events.push({ type: 'hit', src: c.id, target: src, dmg: counterDmg, killed: !src.alive });
    }
    return false;
  }
  // Squire guards back-row units (absorbs 40% / 55% / 65% of damage aimed at back row!)
  if (rowOf(c) === 1) {
    const squire = teamAlive(state.team).find(u => rowOf(u) === 0 && classRoot(u.cls) === 'squire');
    if (squire) {
      const share = squire.cls === 'aegisknight' ? 0.65 : squire.cls === 'shieldbearer' ? 0.55 : 0.40;
      const redirected = dmg * share;
      dmg -= redirected;
      damageMember(state, squire, redirected, events, src);
    }
  }
  const raw = dmg;
  if (rowOf(c) === 0 && state.bonus?.fortify) dmg *= (1 - Math.min(0.4, state.bonus.fortify));
  if (state.bonus?.ksMight) dmg *= 1.10;
  dmg *= (1 - c.def);
  if (state.shield > 0) { const absorbed = Math.min(state.shield, dmg); state.shield -= absorbed; dmg -= absorbed; if (absorbed > 0) events.push({ type: 'absorb', target: c, amt: absorbed }); }
  c.hp -= dmg; c.hit = 1;
  if (c.stats) c.stats.taken += dmg;
  let died = c.hp <= 0 && c.alive;
  if (died) {
    if (state.bonus?.secondWind && !state.secondWindUsed) {
      state.secondWindUsed = true;
      c.hp = Math.max(1, Math.round(c.maxHp * 0.30));
      c.alive = true;
      died = false;
      events.push({ type: 'revive', target: c, amt: c.hp });
    } else {
      c.alive = false; c.hp = 0;
      if (src) state.lastKiller = MONSTERS[src.kind]?.name || src.kind;
      // Last Stand keystone: surviving allies heal 15%, +25 skill charge, +20% ATK for the fight!
      if (state.bonus?.ksCommand) {
        state.lastStandMul = (state.lastStandMul || 1) + 0.20;
        for (const a of teamAlive(state.team)) {
          const hAmt = Math.min(a.maxHp - a.hp, a.maxHp * 0.15);
          a.hp += hAmt;
          a.skillCharge = Math.min(SKILL_MAX, (a.skillCharge || 0) + 25);
          if (hAmt > 0.1) events.push({ type: 'heal', src: c.id, target: a, amt: hAmt });
        }
      }
    }
  }
  events.push({ type: 'hurt', src, target: c, dmg, died });
  if (src && src.alive) {
    let refl = (c.skills.includes('thorns') ? 3 : 0) + gearAffixSum(c, 'thorns') + (state.bonus?.ksGuard && rowOf(c) === 0 ? raw * 0.15 : 0);
    if (c.cls === 'warden') refl += raw * 0.35;
    if (c.cls === 'aegisknight') refl += raw * 0.30;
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
    if (isBossKind(mon.kind)) {
      const alive = teamAlive(state.team);
      const front = alive.filter(c => rowOf(c) === 0);
      const targets = mon.enraged ? alive : (front.length ? front : alive);
      for (const c of targets) {
        const dmg = mon.atk * (mon.enraged ? 1.32 : 1) * (rowOf(c) === 1 && mon.enraged ? 0.7 : 1) * (0.9 + rng() * 0.2);
        damageMember(state, c, dmg, events, mon);
      }
      continue;
    }
    // Cultist heals & buffs another hurt living monster!
    if (mon.kind === 'cultist') {
      const allies = living(state.monsters).filter(x => x !== mon);
      if (allies.length) {
        const hurt = allies.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const amt = Math.min(hurt.maxHp - hurt.hp, hurt.maxHp * 0.18);
        hurt.hp += amt;
        hurt.atk = +(hurt.atk * 1.12).toFixed(2);
        events.push({ type: 'monBuff', src: mon, target: hurt, amt });
        continue;
      }
    }
    const pool = monsterTargets(state, mon);
    if (!pool.length) break;
    if (mon.kind === 'wolf') {
      // Fast Wolf strikes twice for 60% dmg each!
      for (let h = 0; h < 2; h++) {
        const p2 = monsterTargets(state, mon);
        if (!p2.length) break;
        const t = p2[Math.floor(rng() * p2.length)];
        damageMember(state, t, mon.atk * 0.60 * (0.9 + rng() * 0.2), events, mon);
      }
      continue;
    }
    const t = pool[Math.floor(rng() * pool.length)];
    const hitDmg = mon.atk * (0.9 + rng() * 0.2);
    if (mon.kind === 'bandit' && state.shield > 0) {
      state.shield = Math.max(0, state.shield - 8);
    }
    damageMember(state, t, hitDmg, events, mon);
    const monLs = (mon.kind === 'wraith' ? 0.40 : 0) + (mon.eliteMod === 'vampiric' ? 0.30 : 0);
    if (monLs > 0 && mon.alive && mon.hp < mon.maxHp) {
      mon.hp = Math.min(mon.maxHp, mon.hp + hitDmg * monLs);
    }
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

export function makeStallOffers(state, rng, eliteLoot = false) {
  const f = state.fightNo;
  const b = state.bonus;
  const offers = [];

  // Recruit appears roughly every 3rd stall (fights 2, 5, 8, 11, ...)
  const recruitDue = state.team.length < 3 || (f - (state.lastRecruitOffer ?? -3)) >= 2;
  if (eliteLoot) {
    const minRar = (b.eliteHunter || 0) > 0 ? 2 : 1; // Rare+, or Epic+ with Elite Hunter!
    const g = rollGear(f, (b.quality || 0) + 1, rng, minRar);
    g.title = '⭐ ' + g.title;
    offers.push(g);
  }
  if (recruitDue) {
    offers.push({ kind: 'recruit', ico: '🧑‍🌾', title: 'New Peasant', sub: 'Joins your team or bench!', cls: 'recruit' });
    state.lastRecruitOffer = f;
  }

  const atkPct = Math.round(15 * (b.stall || 1));
  const healPct = Math.round(45 * (b.stall || 1));

  const generators = [
    () => ({ kind: 'atkBuff', ico: '⚒️', title: '+' + atkPct + '% Warband ATK', sub: 'Permanent attack buff this run', val: atkPct / 100, cls: 'up' }),
    () => ({ kind: 'healAll', ico: '✚', title: 'Field Healer', sub: `Heal all +${healPct}% & revive fallen`, val: healPct / 100, cls: 'recruit' }),
    () => rollGear(f, b.quality, rng, 0),
    () => {
      const val = Math.round((22 + f * 2.2) * (1 + b.quality * 0.15));
      return { kind: 'hp', val, ico: '❤️', title: '+' + val + ' Max HP', sub: 'Boosts one unit + heals', cls: 'up' };
    },
    () => {
      const val = +(4.8 + f * 0.45 + b.quality * 0.8).toFixed(1);
      return { kind: 'atk', val, ico: '⚔️', title: '+' + val + ' Base ATK', sub: 'Boosts one unit permanently', cls: 'up' };
    },
    () => {
      const sk = SKILL_KEYS[Math.floor(rng() * SKILL_KEYS.length)];
      return { kind: 'skill', skill: sk, ico: SKILLS[sk].ico, title: SKILLS[sk].name, sub: SKILLS[sk].desc, cls: 'skill' };
    },
  ];

  const offerCount = b.haggler ? 5 : 4;
  let guard = 0;
  while (offers.length < offerCount && guard++ < 50) {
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
  if (offer.kind === 'treasureCrowns') {
    state.eventCrowns = (state.eventCrowns || 0) + (offer.crowns || 25);
    grantXp(state, offer.xp || 18);
    return { ok: true };
  }
  if (offer.kind === 'treasureHoard') {
    state.atkBuff = +(state.atkBuff + (offer.val || 0.15)).toFixed(2);
    for (const c of [...state.team, ...(state.bench || [])]) {
      if (c.alive) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.30);
    }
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
    member.gear[offer.gear] = {
      q: offer.q, val: offer.val, replaced: cur ? cur.val : 0,
      rarity: offer.rarity || 'common',
      affixes: (offer.affixes || []).map(a => ({ ...a })),
    };
    recalc(member, b, state.relics);
  }
  return { ok: true };
}


// ---------- 6 Random Road Events (v0.8 — readable tradeoffs, no coin-flip gambles) ----------
export const ROAD_EVENTS = [
  {
    id: 'merchant', ico: '🧳', title: 'Travelling Merchant',
    text: 'A cloaked peddler opens a heavy trunk of gleaming steel by the roadside. "No coin needed — just a bit of sweat and blood."',
    choices: [
      { label: '⚔️ Trade 20% crew HP → Gold Sword (+9 ATK) for strongest unit', tag: 'risk' },
      { label: '⚒️ Trade 15% crew HP → +18% Warband ATK for this run', tag: 'risk' },
      { label: '👋 Decline politely and keep marching', tag: 'safe' },
    ],
  },
  {
    id: 'shrine', ico: '⛩️', title: 'Cursed Shrine',
    text: 'An ancient mossy altar hums with dark crimson energy. Offerings grant fierce strength — at a price.',
    choices: [
      { label: '🩸 Drink the Dark Wine (+28% Warband ATK, lose 25% current HP)', tag: 'risk' },
      { label: '🔨 Shatter the Altar (+25 shield next fight & +10 bonus Crowns)', tag: 'reward' },
      { label: '🚶 Walk past quietly', tag: 'safe' },
    ],
  },
  {
    id: 'knight', ico: '🛡️', title: 'Wounded Knight',
    text: 'A battered knight leans against a milestone, clutching a dented shield. "Spare a bandage, friend, and my blade is yours."',
    choices: [
      { label: '🩹 Tend his wounds (-20% crew HP → Knight joins team/bench, or +22% ATK if full)', tag: 'recruit' },
      { label: '🍞 Share rations (-10% crew HP → +22 XP for every unit)', tag: 'reward' },
      { label: '🚶 Leave him to rest', tag: 'safe' },
    ],
  },
  {
    id: 'tavern', ico: '🍺', title: 'Roadside Tavern Brawl',
    text: 'Chairs fly out of the Prancing Boar inn! The barkeep waves you in — either to break heads or buy a round.',
    choices: [
      { label: '🥊 Join the scrap! (+25 XP & +3 Base ATK to all, take 18% HP bruises)', tag: 'risk' },
      { label: '🍻 Buy a round of ale (Heal entire crew +35% HP & +12 shield)', tag: 'heal' },
      { label: '🚪 Slip past the doorway', tag: 'safe' },
    ],
  },
  {
    id: 'well', ico: '⛲', title: 'Mysterious Wishing Well',
    text: 'Silver moonlight shimmers at the bottom of a stone well. Its waters mend every wound, though legends warn of drowsiness.',
    choices: [
      { label: '💧 Drink deep (Full heal & revive fallen, but -8% Warband ATK)', tag: 'heal' },
      { label: '🏺 Drop a charm (-15% crew HP → claim a random Common/Rare class Relic)', tag: 'risk' },
      { label: '🚶 Move on', tag: 'safe' },
    ],
  },
  {
    id: 'peddler', ico: '🎒', title: 'Lost Peddler',
    text: 'A cartwheel lies snapped in the ditch. The frantic peddler begs for a quick escort to the next signpost.',
    choices: [
      { label: '🛡️ Escort him (-12% crew HP → Iron Shield +13% DEF & +12 bonus Crowns)', tag: 'reward' },
      { label: '🗺️ Trade stories for his maps (+16 XP to all & +15 team shield)', tag: 'reward' },
      { label: '👋 Wish him luck', tag: 'safe' },
    ],
  },
];

export function pickRoadEvent(state, rng) {
  const seen = state.seenEvents || [];
  const pool = ROAD_EVENTS.filter(e => !seen.includes(e.id));
  const list = pool.length ? pool : ROAD_EVENTS;
  const ev = list[Math.floor(rng() * list.length)];
  if (!state.seenEvents) state.seenEvents = [];
  state.seenEvents.push(ev.id);
  return ev;
}

function hurtCrewPct(state, pct) {
  for (const c of state.team) {
    if (!c.alive) continue;
    c.hp = Math.max(1, Math.round(c.hp * (1 - pct)));
  }
}

export function applyRoadEvent(state, ev, idx, rng = Math.random) {
  if (!ev || idx === 2) return { msg: 'You march on.' };
  const livingTeam = teamAlive(state.team);
  if (ev.id === 'merchant') {
    if (idx === 0) {
      hurtCrewPct(state, 0.20);
      const best = livingTeam.slice().sort((a, b) => b.atk - a.atk)[0];
      if (best) { best.gear.sword = { q: 3, val: 9, rarity: 'common', affixes: [] }; recalc(best, state.bonus, state.relics); }
      return { msg: 'Equipped Gold Sword (+9 ATK)!' };
    }
    hurtCrewPct(state, 0.15);
    state.atkBuff = +(state.atkBuff + 0.18).toFixed(2);
    return { msg: '+18% Warband ATK!' };
  }
  if (ev.id === 'shrine') {
    if (idx === 0) {
      hurtCrewPct(state, 0.25);
      state.atkBuff = +(state.atkBuff + 0.28).toFixed(2);
      return { msg: '+28% Warband ATK from the Dark Wine!' };
    }
    state.shield = (state.shield || 0) + 25;
    state.eventCrowns = (state.eventCrowns || 0) + 10;
    return { msg: '+25 Shield & +10 Crowns!' };
  }
  if (ev.id === 'knight') {
    if (idx === 0) {
      hurtCrewPct(state, 0.20);
      const st = recruitStatus(state);
      if (st === 'full') {
        state.atkBuff = +(state.atkBuff + 0.22).toFixed(2);
        return { msg: 'Roster full — the Knight trains your crew (+22% ATK)!' };
      }
      const m = makeRecruitMember(state);
      m.level = Math.max(5, m.level);
      promote(m, 'knight', state.bonus, state.relics);
      m.hp = m.maxHp;
      if (st === 'team') { m.slot = freeSlot(state.team); state.team.push(m); return { msg: 'A Knight joined your active team!', member: m, where: 'team' }; }
      state.bench.push(m);
      return { msg: 'A Knight joined your Reserve Bench!', member: m, where: 'bench' };
    }
    hurtCrewPct(state, 0.10);
    grantXp(state, 22);
    return { msg: '+22 XP to the whole crew!' };
  }
  if (ev.id === 'tavern') {
    if (idx === 0) {
      hurtCrewPct(state, 0.18);
      for (const m of [...state.team, ...(state.bench || [])]) { m.bonusAtk += 3; }
      grantXp(state, 25);
      recalcAll(state);
      return { msg: '+25 XP & +3 Base ATK to all!' };
    }
    for (const c of [...state.team, ...(state.bench || [])]) {
      if (c.alive) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.35);
    }
    state.shield = (state.shield || 0) + 12;
    return { msg: 'Healed +35% HP & +12 Shield!' };
  }
  if (ev.id === 'well') {
    if (idx === 0) {
      for (const c of [...state.team, ...(state.bench || [])]) { c.alive = true; c.hp = c.maxHp; }
      state.atkBuff = Math.max(0.75, +(state.atkBuff - 0.08).toFixed(2));
      return { msg: 'Crew fully healed & revived (-8% ATK)!' };
    }
    hurtCrewPct(state, 0.15);
    const choices = makeRelicChoices(state, rng);
    const r = choices[0];
    state.relics.push(r);
    recalcAll(state);
    return { msg: `Claimed ${r.ico} ${r.name}!`, relic: r };
  }
  if (ev.id === 'peddler') {
    if (idx === 0) {
      hurtCrewPct(state, 0.12);
      const front = livingTeam.find(c => rowOf(c) === 0) || livingTeam[0];
      if (front) { front.gear.shield = { q: 1, val: 0.13 }; recalc(front, state.bonus, state.relics); }
      state.eventCrowns = (state.eventCrowns || 0) + 12;
      return { msg: 'Iron Shield (+13% DEF) & +12 Crowns!' };
    }
    grantXp(state, 16);
    state.shield = (state.shield || 0) + 15;
    return { msg: '+16 XP & +15 Shield!' };
  }
  return { msg: 'Onward!' };
}


// ---------- Parchment Biome Map (v1.0: branching 10-layer DAG converging on the Boss) ----------
export const MAP_NODE_TYPES = {
  fight:    { id: 'fight',    ico: '⚔️', label: 'Fight',    desc: 'Battle a band of monsters for XP & Crowns.' },
  elite:    { id: 'elite',    ico: '☠️', label: 'Elite',    desc: 'Tougher modified camp. Bonus Crowns, Epic+ loot & relic odds.' },
  stall:    { id: 'stall',    ico: '🏪', label: 'Market',   desc: 'Free Market Stall: pick upgrades, gear, heals or recruits.' },
  event:    { id: 'event',    ico: '❓', label: 'Event',    desc: 'A roadside encounter with tactical choices.' },
  shrine:   { id: 'shrine',   ico: '⛩️', label: 'Shrine',   desc: 'Ancient altar offering powerful blessings at a price.' },
  treasure: { id: 'treasure', ico: '💰', label: 'Loot', desc: 'A hidden chest: claim free Rare+ gear, Crowns or warband buffs.' },
  boss:     { id: 'boss',     ico: '👑', label: 'Boss',     desc: 'Biome Boss! Defeat to claim a Class Relic and enter the next biome.' },
};

export function generateBiomeMap(act, rng) {
  const biome = BIOMES[act % BIOMES.length];
  const rowLayouts = [
    ['fight', 'fight', 'fight'],                 // Row 0: Entry fights
    ['stall', 'fight', 'event'],                 // Row 1: Early stall / fight / event
    ['fight', 'treasure', 'fight'],              // Row 2: Combat or treasure
    ['elite', 'fight', 'stall'],                 // Row 3: First Elite option
    ['shrine', 'event', 'fight'],                // Row 4: Mid-biome Shrine / Event / Fight
    ['fight', 'stall', 'treasure'],              // Row 5: Mid-biome Stall / Treasure
    ['elite', 'fight', 'shrine'],                // Row 6: Second Elite / Shrine
    ['fight', 'event', 'fight'],                 // Row 7: Late biome clash
    ['stall', 'shrine'],                         // Row 8: Pre-boss prep (guaranteed Stall!)
    ['boss'],                                    // Row 9: Biome Boss
  ];

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const nodes = [];
  const rows = [];
  let nid = 0;

  for (let r = 0; r < rowLayouts.length; r++) {
    let types = rowLayouts[r];
    if (r === 0) {
      types = rng() < 0.5 ? ['fight', 'fight'] : ['fight', 'fight', 'fight'];
    } else if (r >= 1 && r <= 7) {
      types = shuffle(types);
      if (r !== 1 && r !== 3 && rng() < 0.25) types = types.slice(0, 2);
    } else if (r === 8) {
      types = rng() < 0.5 ? ['stall', 'shrine'] : ['shrine', 'stall'];
    }

    const rowIds = [];
    const count = types.length;
    for (let i = 0; i < count; i++) {
      const id = 'n' + (nid++);
      const baseX = count === 1 ? 50 : count === 2 ? (i === 0 ? 30 : 70) : (i === 0 ? 20 : i === 1 ? 50 : 80);
      const jitter = count === 1 ? 0 : Math.round((rng() - 0.5) * 8);
      const node = {
        id,
        row: r,
        col: i,
        x: Math.max(14, Math.min(86, baseX + jitter)),
        type: types[i],
        fightNo: act * 10 + r + 1,
        next: [],
      };
      nodes.push(node);
      rowIds.push(id);
    }
    rows.push(rowIds);
  }

  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  for (let r = 0; r < rows.length - 1; r++) {
    const cur = rows[r].map(id => byId[id]);
    const nxt = rows[r + 1].map(id => byId[id]);
    if (nxt.length === 1) {
      for (const a of cur) a.next.push(nxt[0].id);
      continue;
    }
    const incoming = new Set();
    for (const a of cur) {
      const sorted = nxt.slice().sort((u, v) => Math.abs(u.x - a.x) - Math.abs(v.x - a.x));
      a.next.push(sorted[0].id);
      incoming.add(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].x - a.x) <= 46 && rng() < 0.62) {
        a.next.push(sorted[1].id);
        incoming.add(sorted[1].id);
      }
    }
    for (const b of nxt) {
      if (incoming.has(b.id)) continue;
      const closest = cur.slice().sort((u, v) => Math.abs(u.x - b.x) - Math.abs(v.x - b.x))[0];
      if (!closest.next.includes(b.id)) closest.next.push(b.id);
    }
  }

  return {
    act,
    biomeName: biome.name,
    rows,
    nodes,
    currentNodeId: null,
    pendingNodeId: null,
    visited: [],
  };
}

export function mapNodeById(map, id) {
  return map?.nodes?.find(n => n.id === id) || null;
}

export function reachableMapNodes(map) {
  if (!map || !map.rows?.length) return [];
  if (!map.currentNodeId) return map.rows[0].slice();
  const cur = mapNodeById(map, map.currentNodeId);
  return cur ? cur.next.slice() : [];
}

// ---------- Shrines (Blessing / Curse Trades) ----------
export const SHRINES = [
  {
    id: 'war_altar', ico: '⛩️', title: 'Altar of War',
    text: 'An iron brazier blazes beside a carved sword. The inscription promises battle-fury to those who bleed.',
    choices: [
      { label: '🔥 Blood Blessing (+25% Warband ATK, lose 25% current HP)', tag: 'risk' },
      { label: '🛡️ Iron Vow (+40 Shield next fight & +30 Base HP to all, -6% ATK)', tag: 'reward' },
      { label: '🚶 Bow and depart', tag: 'safe' },
    ],
  },
  {
    id: 'youth_fountain', ico: '⛲', title: 'Shrine of Renewal',
    text: 'Clear spring water pools in a mossy basin. Drinking restores broken bones, or tempers the mind.',
    choices: [
      { label: '💧 Full Restoration (Full heal & revive fallen, -10% Warband ATK)', tag: 'heal' },
      { label: '✨ Sacred Vigour (+32 XP to every unit, lose 18% current HP)', tag: 'risk' },
      { label: '🚶 Leave the basin undisturbed', tag: 'safe' },
    ],
  },
  {
    id: 'fortune_shrine', ico: '🏺', title: 'Shrine of Fortune',
    text: 'Golden chalices gleam atop a weathered stone plinth. The spirits demand a toll of vitality.',
    choices: [
      { label: '👑 Golden Tithe (+30 bonus Crowns & +15% Warband ATK, lose 20% HP)', tag: 'risk' },
      { label: '🏺 Relic Offering (Claim a random Class Relic, lose 28% current HP)', tag: 'risk' },
      { label: '🚶 Keep walking', tag: 'safe' },
    ],
  },
  {
    id: 'titan_forge', ico: '⚒️', title: 'Forge of Titans',
    text: 'Spectral bellows fan white-hot coals. Any blade or helm thrust inside emerges mightier.',
    choices: [
      { label: '⚔️ Tempered Blades (+6 Base ATK to all units, lose 22% current HP)', tag: 'risk' },
      { label: '🪖 Tempered Helms (+35 Base HP to all & heal +20%, -5% Warband ATK)', tag: 'reward' },
      { label: '🚶 Step away from the heat', tag: 'safe' },
    ],
  },
];

export function pickShrine(state, rng) {
  const seen = state.seenShrines || [];
  const pool = SHRINES.filter(x => !seen.includes(x.id));
  const list = pool.length ? pool : SHRINES;
  const sh = list[Math.floor(rng() * list.length)];
  if (!state.seenShrines) state.seenShrines = [];
  state.seenShrines.push(sh.id);
  return sh;
}

export function applyShrine(state, sh, idx, rng = Math.random) {
  if (!sh || idx === 2) return { msg: 'You depart the shrine.' };
  const all = [...state.team, ...(state.bench || [])];
  if (sh.id === 'war_altar') {
    if (idx === 0) {
      hurtCrewPct(state, 0.25);
      state.atkBuff = +(state.atkBuff + 0.25).toFixed(2);
      return { msg: 'Blood Blessing: +25% Warband ATK!' };
    }
    state.shield = (state.shield || 0) + 40;
    for (const m of all) m.bonusHp += 30;
    state.atkBuff = Math.max(0.75, +(state.atkBuff - 0.06).toFixed(2));
    recalcAll(state);
    return { msg: 'Iron Vow: +40 Shield & +30 Base HP to all!' };
  }
  if (sh.id === 'youth_fountain') {
    if (idx === 0) {
      for (const c of all) { c.alive = true; c.hp = c.maxHp; }
      state.atkBuff = Math.max(0.75, +(state.atkBuff - 0.10).toFixed(2));
      return { msg: 'Crew fully restored (-10% ATK)!' };
    }
    hurtCrewPct(state, 0.18);
    grantXp(state, 32);
    return { msg: 'Sacred Vigour: +32 XP to every unit!' };
  }
  if (sh.id === 'fortune_shrine') {
    if (idx === 0) {
      hurtCrewPct(state, 0.20);
      state.eventCrowns = (state.eventCrowns || 0) + 30;
      state.atkBuff = +(state.atkBuff + 0.15).toFixed(2);
      return { msg: 'Golden Tithe: +30 Crowns & +15% ATK!' };
    }
    hurtCrewPct(state, 0.28);
    const choices = makeRelicChoices(state, rng);
    const r = choices[0];
    state.relics.push(r);
    recalcAll(state);
    return { msg: 'Shrine Relic: ' + r.ico + ' ' + r.name + '!', relic: r };
  }
  if (sh.id === 'titan_forge') {
    if (idx === 0) {
      hurtCrewPct(state, 0.22);
      for (const m of all) m.bonusAtk += 6;
      recalcAll(state);
      return { msg: 'Tempered Blades: +6 Base ATK to all!' };
    }
    for (const m of all) {
      m.bonusHp += 35;
      if (m.alive) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.20);
    }
    state.atkBuff = Math.max(0.75, +(state.atkBuff - 0.05).toFixed(2));
    recalcAll(state);
    return { msg: 'Tempered Helms: +35 Base HP & +20% Heal!' };
  }
  return { msg: 'Onward!' };
}

// ---------- Treasure Chest Offers (Pick 1 of 3 free loots) ----------
export function makeTreasureOffers(state, rng) {
  const f = state.fightNo;
  const b = state.bonus;
  const gear = rollGear(f, (b.quality || 0) + 1, rng, 1);
  const crowns = 22 + f * 2;
  const xp = 18 + Math.floor(f * 1.2);
  return [
    gear,
    { kind: 'treasureCrowns', crowns, xp, ico: '👑', title: '+' + crowns + ' Crowns & +' + xp + ' XP', sub: 'Instant Royal Treasury & crew XP', cls: 'up' },
    { kind: 'treasureHoard', val: 0.15, ico: '💎', title: '+15% ATK & +30% Heal', sub: 'Permanent warband buff & field mend', cls: 'recruit' },
  ];
}
