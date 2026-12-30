// Crown Crew v0.2: data, saving, warband rules and the pure battle engine (no DOM, no Three.js),
// so the same rules run in the browser and in the headless balance simulation.

export const VERSION = 'v0.4';
export const SAVE_KEY = 'crowncrew.save.v1';
export const SAVE_VERSION = 2;
export const MAX_TEAM = 5;
export const FRONT_SLOTS = [0, 1, 2];
export const BACK_SLOTS = [3, 4];

// ---------- Classes ----------
// hp/atk are the base at level 1 (peasants) — class bases replace them on promotion.
// reach: can attack from the back row. heal: heals instead of attacking. def: fraction of damage blocked.
export const CLASSES = {
  peasant:   { name: 'Peasant',    hp: 48, atk: 8,   def: 0,    reach: false, heal: false, front: true,  ico: '🧑‍🌾', colour: '#2f6fe0' },
  knight:    { name: 'Knight',     hp: 80, atk: 9,   def: 0.25, reach: false, heal: false, front: true,  ico: '🛡️', colour: '#d9dee8' },
  spearman:  { name: 'Spearman',   hp: 62, atk: 11,   def: 0.05, reach: true,  heal: false, front: false, ico: '🔱', colour: '#3f9f4f' },
  monk:      { name: 'Monk',       hp: 58, atk: 6,   def: 0.05, reach: true,  heal: true,  front: false, ico: '🙏', colour: '#f08a24' },
  berserker: { name: 'Berserker',  hp: 64, atk: 18,  def: -0.15, reach: false, heal: false, front: true, ico: '🪓', colour: '#c0392b' },
  paladin:   { name: 'Paladin',    hp: 92, atk: 13,  def: 0.32, reach: false, heal: false, front: true,  ico: '✨', colour: '#f2d16b', from: 'knight', advanced: true },
  halberdier:{ name: 'Halberdier', hp: 86, atk: 16,  def: 0.1,  reach: true,  heal: false, front: false, ico: '⚜️', colour: '#1f7a6a', from: 'spearman', advanced: true },
  abbot:     { name: 'Abbot',      hp: 80, atk: 8,   def: 0.1,  reach: true,  heal: true,  front: false, ico: '📿', colour: '#8e44ad', from: 'monk', advanced: true },
  warlord:   { name: 'Warlord',    hp: 88, atk: 26,  def: -0.1, reach: false, heal: false, front: true,  ico: '👑', colour: '#7b1f2b', from: 'berserker', advanced: true },
};
export const BASE_CLASSES = ['knight', 'spearman', 'monk', 'berserker'];
export const ADVANCE = { knight: 'paladin', spearman: 'halberdier', monk: 'abbot', berserker: 'warlord' };
export const CLASS_DESC = {
  knight: 'Tank. High HP, blocks 25% of damage. Loves the front row.',
  spearman: 'Reach: strikes from the back row. +60% damage vs big monsters.',
  monk: 'Healer: mends the most hurt ally each turn, from either row.',
  berserker: 'High damage, but takes 15% extra damage.',
};
export const ADV_DESC = {
  paladin: 'Holy Guard: heals itself a little each round.',
  halberdier: 'Sweep: also hits a second monster for 50%.',
  abbot: 'Blessing: heals the two most hurt allies.',
  warlord: 'Bloodlust: +30% damage while below half HP.',
};

export const MONSTERS = {
  goblin: { name: 'Goblin', hp: 12, atk: 2.5, swarm: true, r: 0.45 },
  troll: { name: 'Troll', hp: 60, atk: 9, big: true, r: 1.0 },
  skeleton: { name: 'Skeleton Archer', hp: 16, atk: 5, ranged: true, r: 0.5 },
  boss: { name: 'Ogre Warlord', hp: 520, atk: 13, boss: true, big: true, r: 2.2 },
};

export const BIOMES = [
  { name: 'Lush Meadow Trail', skyTop: '#2f95f0', skyMid: '#86d6ff', skyHor: '#fff4d1', fog: '#c8e8fa', fogNear: 42, fogFar: 175, ground: '#5db840', road: '#c8a86b', roadEdge: '#7d8a45', sun: '#fff6d6', sunInt: 1.85, hemiSky: '#e4f5ff', hemiGnd: '#4f7d36', hemiInt: 1.1, mtn1: '#6a9ec4', mtn2: '#4f82ab', grass: '#44a834', rayColor: '#fff4b8', hasVillagers: true, torches: false },
  { name: 'Dark Forest Canopy', skyTop: '#0d1f1c', skyMid: '#1b3d34', skyHor: '#2d5949', fog: '#1b3830', fogNear: 24, fogFar: 112, ground: '#21472c', road: '#5d5542', roadEdge: '#2f4a2e', sun: '#c9ffba', sunInt: 1.25, hemiSky: '#7ab896', hemiGnd: '#1b3624', hemiInt: 0.95, mtn1: '#1a382c', mtn2: '#10261e', grass: '#1f5732', rayColor: '#d8ff99', hasVillagers: false, torches: true },
  { name: 'Golden Dusk Road', skyTop: '#4e2d68', skyMid: '#c45b63', skyHor: '#ffba73', fog: '#e89d73', fogNear: 36, fogFar: 162, ground: '#6e8c37', road: '#b88b58', roadEdge: '#7d5b35', sun: '#ffbd75', sunInt: 1.65, hemiSky: '#ffd3a8', hemiGnd: '#5a4d34', hemiInt: 0.95, mtn1: '#6b4768', mtn2: '#4a3152', grass: '#5a7d2e', hasVillagers: true, torches: true },
  { name: 'Haunted Woods', skyTop: '#19112b', skyMid: '#362354', skyHor: '#5a3d73', fog: '#3b2957', fogNear: 28, fogFar: 142, ground: '#30344d', road: '#554d60', roadEdge: '#393242', sun: '#d4b8ff', sunInt: 1.1, hemiSky: '#8c72b8', hemiGnd: '#221f33', hemiInt: 0.88, mtn1: '#2e2047', mtn2: '#1e1433', grass: '#3a3b5e', hasVillagers: false, torches: true },
  { name: 'Frozen Highlands', skyTop: '#5ca0db', skyMid: '#a9d4f5', skyHor: '#eef7ff', fog: '#d7ebfc', fogNear: 38, fogFar: 166, ground: '#dce8f0', road: '#aebbc4', roadEdge: '#7d8c96', sun: '#ffffff', sunInt: 1.6, hemiSky: '#eef8ff', hemiGnd: '#8ba4b5', hemiInt: 1.15, mtn1: '#8fb3cf', mtn2: '#6d93b5', grass: '#a6c4d4', hasVillagers: true, torches: false },
];

// ---------- Skills (from cards) ----------
export const SKILLS = {
  tough: { name: 'Tough', ico: '🪨', desc: 'Takes 15% less damage.' },
  keen: { name: 'Keen Edge', ico: '🗡️', desc: '+20% damage.' },
  secondwind: { name: 'Second Wind', ico: '💨', desc: 'Heals 20% HP after each fight.' },
  cleave: { name: 'Cleave', ico: '🌀', desc: 'Also hits a second monster for 50%.' },
  thorns: { name: 'Spiked Armour', ico: '🌵', desc: 'Attackers take 3 damage back.' },
};

// ---------- Gear ----------
export const GEAR = {
  sword: { name: 'Sword', ico: '⚔️', desc: 'damage' },
  shield: { name: 'Shield', ico: '🛡️', desc: 'less damage taken' },
  helmet: { name: 'Helmet', ico: '⛑️', desc: 'HP' },
};
export const QUALITY = [
  { name: 'Worn', mul: 1, colour: '#b08d57' },
  { name: 'Fine', mul: 1.6, colour: '#cfd6e0' },
  { name: 'Royal', mul: 2.4, colour: '#ffd24a' },
];
export function gearValue(kind, q, fightNo) {
  const tier = 1 + Math.floor((fightNo - 1) / 5) * 0.35;
  const m = QUALITY[q].mul * tier;
  if (kind === 'sword') return Math.round(2 * m);
  if (kind === 'shield') return Math.round(6 * m); // percent
  return Math.round(8 * m); // helmet hp
}

// ---------- Levels ----------
export const MAX_LEVEL = 20;
export function xpNeeded(level) { return Math.round(8 + level * 5); } // xp to go from level -> level+1
export function levelMul(level) { return 1 + 0.09 * (level - 1); }

// ---------- Skill tree ----------
export const TREE = [
  { id: 'root', name: 'Royal Charter', icon: '📜', col: 1, row: 0, max: 1, base: 8, req: [], desc: 'Opens the royal coffers. Unlocks the first branches.' },
  { id: 'str1', name: 'Warband Strength', icon: '⚔️', col: 0, row: 1, max: 5, base: 10, req: ['root'], stat: 'str', per: 0.06, desc: '+6% damage for every member, per level.' },
  { id: 'hp1', name: 'Warband Health', icon: '❤️', col: 1, row: 1, max: 5, base: 10, req: ['root'], stat: 'hp', per: 0.06, desc: '+6% HP for every member, per level.' },
  { id: 'xp', name: 'Drill Sergeant', icon: '📈', col: 2, row: 1, max: 4, base: 14, req: ['root'], stat: 'xp', per: 0.1, desc: '+10% XP gained per level.' },
  { id: 'stall', name: 'Stall Power', icon: '🏪', col: 0, row: 2, max: 4, base: 22, req: ['str1'], stat: 'stall', per: 0.15, desc: 'Roadside stalls are 15% stronger per level.' },
  { id: 'crowns', name: 'Crown Bonus', icon: '👑', col: 1, row: 2, max: 5, base: 20, req: ['hp1'], stat: 'crowns', per: 0.08, desc: '+8% Crowns earned per level.' },
  { id: 'veteran', name: 'Seasoned Peasant', icon: '🎖️', col: 2, row: 2, max: 3, base: 30, req: ['xp'], stat: 'startLevel', per: 1, desc: 'Your first Peasant starts +1 level higher, per level.' },
  { id: 'quality', name: 'Royal Smiths', icon: '🔨', col: 0, row: 3, max: 3, base: 40, req: ['stall'], stat: 'quality', per: 1, desc: 'Better card rarity and gear quality, per level.' },
  { id: 'companion', name: 'Loyal Companion', icon: '🤝', col: 2, row: 3, max: 3, base: 45, req: ['veteran'], stat: 'companion', per: 0.2, desc: '+20% chance per level to start a run with a second Peasant.' },
  { id: 'monk', name: 'Monk Class', icon: '🙏', col: 1, row: 3, max: 1, base: 120, req: ['crowns'], unit: true, achievement: 'fight8', desc: 'Lets Peasants choose Monk (healer) at level 5.' },
  { id: 'berserker', name: 'Berserker Class', icon: '🪓', col: 1, row: 4, max: 1, base: 200, req: ['monk'], unit: true, achievement: 'boss1', desc: 'Lets Peasants choose Berserker at level 5.' },
  { id: 'str2', name: 'Warband Strength II', icon: '🗡️', col: 0, row: 4, max: 5, base: 70, req: ['quality'], stat: 'str', per: 0.07, desc: '+7% damage per level.' },
  { id: 'hp2', name: 'Warband Health II', icon: '💖', col: 2, row: 4, max: 5, base: 70, req: ['companion'], stat: 'hp', per: 0.07, desc: '+7% HP per level.' },
];
export const ACH_TEXT = { fight8: 'reach fight 8', boss1: 'beat the first boss', boss2: 'beat the second boss' };

export function nodeCost(node, level) {
  return Math.round(node.base * Math.pow(1.65, level));
}
export function nodeEffectText(node, level) {
  if (node.id === 'root') return level > 0 ? 'Branches unlocked' : 'Unlocks the first branches';
  if (node.unit) {
    const cls = node.id === 'monk' ? 'Monk (healer)' : 'Berserker (high damage)';
    return level > 0 ? cls + ' unlocked at Lv 5' : 'Unlocks ' + cls + ' at Lv 5';
  }
  const fmt = (lvl) => {
    if (node.stat === 'str') return '+' + Math.round(lvl * node.per * 100) + '% damage';
    if (node.stat === 'hp') return '+' + Math.round(lvl * node.per * 100) + '% HP';
    if (node.stat === 'xp') return '+' + Math.round(lvl * node.per * 100) + '% XP';
    if (node.stat === 'stall') return '+' + Math.round(lvl * node.per * 100) + '% stall power';
    if (node.stat === 'crowns') return '+' + Math.round(lvl * node.per * 100) + '% Crowns';
    if (node.stat === 'startLevel') return 'Start at Lv ' + (1 + lvl * node.per);
    if (node.stat === 'quality') return '+' + (lvl * node.per) + ' gear & card quality';
    if (node.stat === 'companion') return Math.round(lvl * node.per * 100) + '% chance of 2nd Peasant';
    return 'Lv ' + lvl;
  };
  return fmt(level);
}


// v0.1 tree, kept only to refund Crowns spent on it.
const OLD_TREE = { root: [10, 1], str1: [15, 5], hp1: [15, 5], size1: [20, 4], stall: [30, 4], knights: [40, 3], crowns: [25, 5], str2: [60, 5], hp2: [60, 5], spearman: [150, 1], size2: [90, 4], monk: [250, 1] };
function oldCost(base, level) { return Math.round(base * Math.pow(1.6, level)); }

export function defaultSave() {
  return { crowns: 0, tree: {}, ach: {}, best: 0, bestFight: 0, runs: 0, muted: false, speed: 1, v: SAVE_VERSION, refunded: 0, refundNotice: false };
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
    d.muted = !!o.muted;
    d.speed = [1, 2, 4].includes(o.speed) ? o.speed : 1;
    if (o.ach && typeof o.ach === 'object') for (const k of Object.keys(o.ach)) if (o.ach[k]) d.ach[k] = true;
    const old = !(o.v >= SAVE_VERSION);
    if (old) {
      // migrate v0.1: the tree changed, so refund everything spent on the old nodes
      let refund = 0;
      if (o.tree && typeof o.tree === 'object') for (const id of Object.keys(OLD_TREE)) {
        const [base, max] = OLD_TREE[id];
        const l = Math.min(max, Math.max(0, Math.floor(+o.tree[id] || 0)));
        for (let i = 0; i < l; i++) refund += oldCost(base, i);
      }
      d.crowns += refund;
      d.refunded = refund;
      d.refundNotice = refund > 0;
      d.tree = {};
    } else {
      d.refunded = Math.max(0, Math.floor(+o.refunded || 0));
      d.refundNotice = !!o.refundNotice;
      if (o.tree && typeof o.tree === 'object') for (const n of TREE) { const l = Math.floor(+o.tree[n.id] || 0); if (l > 0) d.tree[n.id] = Math.min(n.max, l); }
    }
  } catch (e) { /* corrupt save: start fresh */ }
  return d;
}

export function writeSave(storage, save) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch (e) { return false; }
}

export function levelOf(save, id) { return save.tree[id] | 0; }

export function prereqMet(save, node) {
  if (!node.req.length) return true;
  return node.req.every(r => levelOf(save, r) > 0);
}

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
  const b = { str: 1, hp: 1, xp: 1, stall: 1, crowns: 1, startLevel: 1, companion: 0, quality: 0, monk: false, berserker: false };
  for (const n of TREE) {
    const l = levelOf(save, n.id);
    if (!l) continue;
    if (n.id === 'monk') b.monk = true;
    if (n.id === 'berserker') b.berserker = true;
    if (!n.stat) continue;
    if (n.stat === 'startLevel' || n.stat === 'quality') b[n.stat] += n.per * l;
    else if (n.stat === 'companion') b.companion += n.per * l;
    else b[n.stat] += n.per * l;
  }
  return b;
}

export function availableClasses(bonus) {
  const out = ['knight', 'spearman'];
  if (bonus.monk) out.push('monk');
  if (bonus.berserker) out.push('berserker');
  return out;
}

// ---------- Difficulty ----------
export function actOf(fightNo) { return Math.floor((fightNo - 1) / 10); }
export function isBossFight(fightNo) { return fightNo % 10 === 0; }

export const DIFF = { hpPer: 0.17, atkPer: 0.09, hpAct: 0.45, atkAct: 0.3, late: 1.045, lateFrom: 10 };

export function enemyScale(fightNo) {
  const act = actOf(fightNo);
  const f = fightNo - 1;
  const late = Math.pow(DIFF.late, Math.max(0, fightNo - DIFF.lateFrom));
  const hp = (1 + DIFF.hpPer * f) * (1 + DIFF.hpAct * act) * late;
  const atk = (1 + DIFF.atkPer * f) * (1 + DIFF.atkAct * act) * late;
  return { hp, atk, act };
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
  const total = Math.min(9, 2 + Math.floor((inAct - 1) * 0.6) + act * 2 + (fightNo === 1 ? 0 : 0));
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
  const bosses = run.bosses * 40;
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

// ---------- Warband members ----------
let nextId = 1;
export function makeMember(slot, level = 1, bonus = { hp: 1, str: 1 }) {
  const m = { id: nextId++, cls: 'peasant', level, xp: 0, slot, hp: 1, maxHp: 1, alive: true,
    bonusHp: 0, bonusAtk: 0, skills: [], gear: { sword: null, shield: null, helmet: null }, pendingClass: false, pendingAdvance: false };
  recalc(m, bonus);
  m.hp = m.maxHp;
  return m;
}

export function recalc(m, bonus) {
  const c = CLASSES[m.cls];
  const lm = levelMul(m.level);
  const gearHp = m.gear.helmet ? m.gear.helmet.val : 0;
  const oldMax = m.maxHp;
  m.maxHp = Math.round(((c.hp + m.bonusHp + gearHp) * lm) * bonus.hp);
  if (oldMax && m.alive) m.hp = Math.min(m.maxHp, m.hp + Math.max(0, m.maxHp - oldMax));
  const gearAtk = m.gear.sword ? m.gear.sword.val : 0;
  m.atk = (c.atk + m.bonusAtk + gearAtk) * lm * bonus.str;
  let def = c.def + (m.gear.shield ? m.gear.shield.val / 100 : 0) + (m.skills.includes('tough') ? 0.15 : 0);
  m.def = Math.min(0.7, def);
  return m;
}

export function rowOf(m) { return m.slot < 3 ? 0 : 1; }
export function displayName(m) { return CLASSES[m.cls].name; }

// Give shared XP to every member (alive or fallen). Returns events.
export function grantXp(team, amount, bonus) {
  const events = [];
  const amt = amount * bonus.xp;
  for (const m of team) {
    if (m.level >= MAX_LEVEL) continue;
    m.xp += amt;
    while (m.level < MAX_LEVEL && m.xp >= xpNeeded(m.level)) {
      m.xp -= xpNeeded(m.level);
      m.level++;
      events.push({ type: 'level', id: m.id, level: m.level });
      if (m.level >= 5 && m.cls === 'peasant') m.pendingClass = true;
      if (m.level >= 10 && ADVANCE[m.cls]) m.pendingAdvance = true;
    }
    recalc(m, bonus);
  }
  return events;
}

export function promote(m, cls, bonus) {
  m.cls = cls; m.pendingClass = false;
  if (m.level >= 10 && ADVANCE[m.cls]) m.pendingAdvance = true;
  recalc(m, bonus);
  m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.3);
}
export function advance(m, bonus) {
  const to = ADVANCE[m.cls];
  if (!to) { m.pendingAdvance = false; return null; }
  m.cls = to; m.pendingAdvance = false;
  recalc(m, bonus);
  m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.4);
  return to;
}

export function teamAlive(team) { return team.filter(m => m.alive); }
export function freeSlot(team) {
  for (const s of [0, 1, 2, 3, 4]) if (!team.some(m => m.slot === s)) return s;
  return -1;
}

// Auto formation: tanks/front-liners to the front, reach/healers to the back. Used for new joins and by the sim.
export function autoFormation(team) {
  const alive = team.filter(m => m.alive);
  const score = (m) => (CLASSES[m.cls].front ? 0 : 2) - (CLASSES[m.cls].def || 0);
  const sorted = alive.slice().sort((a, b) => score(a) - score(b));
  const frontCount = Math.min(3, Math.max(1, alive.length - Math.min(2, sorted.filter(m => !CLASSES[m.cls].front).length)));
  const slots = [];
  sorted.forEach((m, i) => slots.push(i < frontCount ? i : 3 + (i - frontCount)));
  sorted.forEach((m, i) => { m.slot = slots[i]; });
  // fallen keep slots only if free
  for (const m of team) if (!m.alive) { if (team.some(o => o !== m && o.slot === m.slot)) { const f = freeSlot(team.filter(o => o !== m)); if (f >= 0) m.slot = f; } }
}

// ---------- Battle engine ----------
// state: { team, monsters, shield, atkBuff, fightNo, round }
export function makeMonsters(fightNo, rng) {
  const kinds = encounterFor(fightNo, rng);
  const sc = enemyScale(fightNo);
  const armoured = actOf(fightNo) >= 1;
  return kinds.map((k, i) => {
    const m = MONSTERS[k];
    const hp = m.hp * sc.hp * (armoured && k !== 'boss' ? 1.3 : 1);
    return { kind: k, hp, maxHp: hp, atk: m.atk * sc.atk * (armoured && k !== 'boss' ? 1.15 : 1), alive: true, armoured: armoured && k !== 'boss', enraged: false, idx: i };
  });
}

function living(ms) { return ms.filter(m => m.alive); }

export function canAct(m) {
  const c = CLASSES[m.cls];
  if (!m.alive) return false;
  if (rowOf(m) === 0) return true;
  return c.reach || c.heal;
}

function pickMonsterFor(m, mons, rng) {
  const alive = living(mons);
  if (!alive.length) return null;
  if (m.cls === 'knight' || m.cls === 'paladin') {
    const g = alive.filter(x => MONSTERS[x.kind].swarm);
    if (g.length) return g[Math.floor(rng() * g.length)];
  }
  if (m.cls === 'spearman' || m.cls === 'halberdier') {
    const b = alive.filter(x => MONSTERS[x.kind].big);
    if (b.length) return b[Math.floor(rng() * b.length)];
  }
  return alive[Math.floor(rng() * alive.length)];
}

function hitMonster(state, m, t, dmg, events) {
  if (m.cls === 'knight' || m.cls === 'paladin') { if (MONSTERS[t.kind].swarm) dmg *= 1.5; }
  if (m.cls === 'spearman' || m.cls === 'halberdier') { if (MONSTERS[t.kind].big) dmg *= 1.6; }
  t.hp -= dmg; t.hit = 1;
  const killed = t.hp <= 0 && t.alive;
  if (killed) t.alive = false;
  events.push({ type: 'hit', src: m.id, target: t, dmg, killed });
  return killed ? 1 : 0;
}

export function crewTurn(state, rng) {
  const events = [];
  let kills = 0;
  const team = state.team;
  for (const m of team) {
    if (!m.alive) continue;
    const c = CLASSES[m.cls];
    if (c.heal) {
      // heal the most hurt allies
      const hurt = teamAlive(team).filter(a => a.hp < a.maxHp - 0.5).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      const n = m.cls === 'abbot' ? 2 : 1;
      if (hurt.length) {
        m.acted = 1;
        for (let i = 0; i < n && i < hurt.length; i++) {
          const a = hurt[i];
          const amt = Math.min(a.maxHp - a.hp, m.atk * (m.cls === 'abbot' ? 1.6 : 1.8) * state.atkBuff);
          a.hp += amt;
          events.push({ type: 'heal', src: m.id, target: a, amt });
        }
        continue;
      }
      // nobody hurt: a weak bonk
    }
    if (!canAct(m) && !c.heal) { events.push({ type: 'idle', src: m.id }); continue; }
    const mons = state.monsters;
    const t = pickMonsterFor(m, mons, rng);
    if (!t) break;
    m.acted = 1;
    let dmg = m.atk * state.atkBuff * (c.heal ? 0.8 : 1) * (0.9 + rng() * 0.2);
    if (m.skills.includes('keen')) dmg *= 1.2;
    if (m.cls === 'warlord' && m.hp < m.maxHp * 0.5) dmg *= 1.3;
    kills += hitMonster(state, m, t, dmg, events);
    const sweep = m.cls === 'halberdier' || m.skills.includes('cleave');
    if (sweep) {
      const others = living(mons).filter(x => x !== t);
      if (others.length) kills += hitMonster(state, m, others[Math.floor(rng() * others.length)], dmg * 0.5, events);
    }
  }
  // paladin self heal
  for (const m of team) if (m.alive && m.cls === 'paladin' && m.hp < m.maxHp) { const amt = Math.min(m.maxHp - m.hp, m.maxHp * 0.06); m.hp += amt; events.push({ type: 'heal', src: m.id, target: m, amt }); }
  state.kills = (state.kills || 0) + kills;
  const boss = state.monsters.find(x => x.kind === 'boss');
  if (boss && boss.alive && !boss.enraged && boss.hp <= boss.maxHp * 0.5) { boss.enraged = true; events.push({ type: 'enrage', target: boss }); }
  return { events, kills };
}

export function damageMember(state, c, dmg, events, src) {
  dmg *= (1 - c.def);
  if (state.shield > 0) { const absorbed = Math.min(state.shield, dmg); state.shield -= absorbed; dmg -= absorbed; if (absorbed > 0) events.push({ type: 'absorb', target: c, amt: absorbed }); }
  c.hp -= dmg; c.hit = 1;
  const died = c.hp <= 0 && c.alive;
  if (died) { c.alive = false; c.hp = 0; }
  events.push({ type: 'hurt', src, target: c, dmg, died });
  if (src && c.skills.includes('thorns') && src.alive) { src.hp -= 3; if (src.hp <= 0) { src.alive = false; state.kills = (state.kills || 0) + 1; events.push({ type: 'thorns', target: src, killed: true }); } }
  return died;
}

// Melee monsters hit the front row (back row only once the front has fallen).
// Archers shoot the back row (front if nobody is behind). The boss slams the front and, enraged, pounds everyone.
export function monsterTargets(state, mon) {
  const alive = teamAlive(state.team);
  const front = alive.filter(c => rowOf(c) === 0);
  const back = alive.filter(c => rowOf(c) === 1);
  if (MONSTERS[mon.kind].ranged) return back.length ? back : front;
  return front.length ? front : back;
}

export function monsterTurn(state, rng) {
  const events = [];
  for (const mon of state.monsters) {
    if (!mon.alive) continue;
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

// ---------- Reward cards ----------
export function rollQuality(rng, bonus, boss) {
  const r = rng() - bonus.quality * 0.12 - (boss ? 0.2 : 0);
  if (r < 0.12) return 2;
  if (r < 0.45) return 1;
  return 0;
}

export function makeCards(state, boss, rng) {
  const f = state.fightNo;
  const team = state.team;
  const cards = [];
  const pool = [];
  const q = () => rollQuality(rng, state.bonus, boss);
  const tier = 1 + Math.floor((f - 1) / 5) * 0.3;
  pool.push(() => { const qq = q(); const v = Math.round((6 + 3 * qq) * tier); return { kind: 'hp', q: qq, val: v, ico: '❤️', title: '+' + v + ' HP', sub: 'for one member', cls: 'up' }; });
  pool.push(() => { const qq = q(); const v = Math.round((2 + qq) * tier * 10) / 10; return { kind: 'atk', q: qq, val: v, ico: '💪', title: '+' + v + ' Damage', sub: 'for one member', cls: 'up' }; });
  pool.push(() => {
    const ids = Object.keys(SKILLS).filter(s => team.some(m => !m.skills.includes(s)));
    if (!ids.length) return null;
    const s = ids[Math.floor(rng() * ids.length)];
    return { kind: 'skill', skill: s, q: 1, ico: SKILLS[s].ico, title: SKILLS[s].name, sub: SKILLS[s].desc, cls: 'skill' };
  });
  for (const g of ['sword', 'shield', 'helmet']) pool.push(() => {
    const qq = q(); const v = gearValue(g, qq, f);
    const unit = g === 'sword' ? '+' + v + ' dmg' : g === 'shield' ? '-' + v + '% dmg taken' : '+' + v + ' HP';
    return { kind: 'gear', gear: g, q: qq, val: v, ico: GEAR[g].ico, title: QUALITY[qq].name + ' ' + GEAR[g].name, sub: unit + ' · equip to one', cls: 'gear q' + qq };
  });
  // shuffle pool and take
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const recruitOk = team.length < MAX_TEAM;
  const recruitDue = recruitOk && (f % 3 === 0 || (state.lastRecruitOffer != null && f - state.lastRecruitOffer >= 3) || (state.lastRecruitOffer == null && f >= 3));
  if (recruitDue) {
    cards.push({ kind: 'recruit', ico: '🧑‍🌾', title: 'New Peasant', sub: 'joins your warband!', cls: 'recruit' });
    state.lastRecruitOffer = f;
  }
  let guard = 0;
  while (cards.length < 3 && guard++ < 30) {
    const c = pool[(guard - 1) % pool.length]();
    if (!c) continue;
    if (cards.some(o => o.kind === c.kind && o.gear === c.gear && o.skill === c.skill)) continue;
    cards.push(c);
  }
  // shuffle
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return cards;
}

export function cardNeedsMember(card) { return card.kind !== 'recruit'; }

export function applyCard(state, card, member) {
  const b = state.bonus;
  if (card.kind === 'recruit') {
    if (state.team.length >= MAX_TEAM) return false;
    const slot = freeSlot(state.team);
    const m = makeMember(slot < 0 ? 3 : slot, 1, b);
    // new recruits catch up a little: half the average level of the team
    const avg = state.team.reduce((s, x) => s + x.level, 0) / Math.max(1, state.team.length);
    m.level = Math.max(1, Math.floor(avg * 0.6));
    if (m.level >= 5) m.pendingClass = true;
    recalc(m, b); m.hp = m.maxHp;
    state.team.push(m);
    state.lastRecruit = state.fightNo;
    return m;
  }
  if (!member) return false;
  if (card.kind === 'hp') { member.bonusHp += card.val; recalc(member, b); member.hp = Math.min(member.maxHp, member.hp + card.val * levelMul(member.level)); }
  else if (card.kind === 'atk') { member.bonusAtk += card.val; recalc(member, b); }
  else if (card.kind === 'skill') { if (!member.skills.includes(card.skill)) member.skills.push(card.skill); recalc(member, b); }
  else if (card.kind === 'gear') {
    const cur = member.gear[card.gear];
    member.gear[card.gear] = { q: card.q, val: card.val, replaced: cur ? cur.val : 0 };
    recalc(member, b);
  }
  return true;
}
