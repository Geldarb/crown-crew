// Crown Crew: data, saving and pure rules (no DOM, no Three.js) so they can be tested in Node.

export const VERSION = 'v0.1';
export const SAVE_KEY = 'crowncrew.save.v1';

export const UNITS = {
  peasant: { name: 'Peasant', hp: 12, atk: 3, front: true },
  knight: { name: 'Knight', hp: 36, atk: 10, front: true },
  spearman: { name: 'Spearman', hp: 18, atk: 7, front: false },
};

export const MONSTERS = {
  goblin: { name: 'Goblin', hp: 9, atk: 2.4, swarm: true, r: 0.45 },
  troll: { name: 'Troll', hp: 75, atk: 8, big: true, r: 1.0 },
  skeleton: { name: 'Skeleton Archer', hp: 15, atk: 3.5, ranged: true, r: 0.5 },
  boss: { name: 'Ogre Warlord', hp: 900, atk: 6, boss: true, big: true, r: 2.2 },
};

export const BIOMES = [
  { name: 'Village Road', sky: '#8fd0ff', fog: '#bfe3ff', ground: '#6dbb4a', road: '#c9a36a', tint: '#ffffff' },
  { name: 'Dark Forest', sky: '#2c3a5e', fog: '#33436a', ground: '#2f5a3a', road: '#6f6252', tint: '#ffffff' },
  { name: 'Village Road at Dusk', sky: '#f2a36b', fog: '#f4b98a', ground: '#7a9a3e', road: '#b98f5a', tint: '#ffd8b0' },
  { name: 'Haunted Forest', sky: '#3a2a55', fog: '#463465', ground: '#3a3f55', road: '#5e5668', tint: '#d8c8ff' },
  { name: 'Frozen Village', sky: '#cfe8ff', fog: '#e2f1ff', ground: '#e6f0f5', road: '#b9c4cc', tint: '#e8f4ff' },
];

// ---------- Skill tree ----------
// col: 0..2 horizontal position. row: vertical. req: prerequisite node ids.
export const TREE = [
  { id: 'root', name: 'Royal Charter', icon: '📜', col: 1, row: 0, max: 1, base: 10, req: [], desc: 'Opens the royal coffers. Unlocks the first branches.' },
  { id: 'str1', name: 'Crew Strength I', icon: '⚔️', col: 0, row: 1, max: 5, base: 15, req: ['root'], stat: 'str', per: 0.08, desc: '+8% crew damage per level.' },
  { id: 'hp1', name: 'Crew Health I', icon: '❤️', col: 1, row: 1, max: 5, base: 15, req: ['root'], stat: 'hp', per: 0.08, desc: '+8% crew health per level.' },
  { id: 'size1', name: 'Starting Crew I', icon: '👥', col: 2, row: 1, max: 4, base: 20, req: ['root'], stat: 'start', per: 2, desc: '+2 starting peasants per level.' },
  { id: 'stall', name: 'Stall Power', icon: '🏪', col: 0, row: 2, max: 4, base: 30, req: ['str1'], stat: 'stall', per: 0.2, desc: 'Roadside stalls are 20% stronger per level.' },
  { id: 'knights', name: 'Starting Knights', icon: '🛡️', col: 2, row: 2, max: 3, base: 40, req: ['size1'], stat: 'knights', per: 1, desc: '+1 starting knight per level.' },
  { id: 'crowns', name: 'Crown Bonus', icon: '👑', col: 1, row: 2, max: 5, base: 25, req: ['hp1'], stat: 'crowns', per: 0.1, desc: '+10% Crowns earned per level.' },
  { id: 'str2', name: 'Crew Strength II', icon: '🗡️', col: 0, row: 3, max: 5, base: 60, req: ['stall'], stat: 'str', per: 0.1, desc: '+10% crew damage per level.' },
  { id: 'hp2', name: 'Crew Health II', icon: '💖', col: 1, row: 3, max: 5, base: 60, req: ['crowns'], stat: 'hp', per: 0.1, desc: '+10% crew health per level.' },
  { id: 'spearman', name: 'Spearman', icon: '🔱', col: 2, row: 3, max: 1, base: 150, req: ['knights'], unit: true, achievement: 'boss1', soon: true, desc: 'Reach from the back row, strong vs Trolls. Coming soon.' },
  { id: 'size2', name: 'Starting Crew II', icon: '👨‍👩‍👧‍👦', col: 2, row: 4, max: 4, base: 90, req: ['spearman'], altReq: ['knights'], stat: 'start', per: 3, desc: '+3 starting peasants per level.' },
  { id: 'monk', name: 'Monk', icon: '🙏', col: 1, row: 4, max: 1, base: 250, req: ['hp2'], unit: true, achievement: 'boss2', soon: true, desc: 'Heals nearby allies. Coming soon.' },
];

export function nodeCost(node, level) {
  // cheap early, steeper later
  return Math.round(node.base * Math.pow(1.6, level));
}

export function defaultSave() {
  return { crowns: 0, tree: {}, ach: {}, best: 0, bestFight: 0, runs: 0, muted: false, speed: 1, v: 1 };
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
    if (o.tree && typeof o.tree === 'object') for (const n of TREE) { const l = Math.floor(+o.tree[n.id] || 0); if (l > 0) d.tree[n.id] = Math.min(n.max, l); }
    if (o.ach && typeof o.ach === 'object') for (const k of Object.keys(o.ach)) if (o.ach[k]) d.ach[k] = true;
  } catch (e) { /* corrupt save: start fresh */ }
  return d;
}

export function writeSave(storage, save) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch (e) { return false; }
}

export function levelOf(save, id) { return save.tree[id] | 0; }

export function prereqMet(save, node) {
  if (!node.req.length) return true;
  const main = node.req.every(r => levelOf(save, r) > 0);
  if (main) return true;
  if (node.altReq) return node.altReq.every(r => levelOf(save, r) > 0);
  return false;
}

export function nodeState(save, node) {
  const lvl = levelOf(save, node.id);
  if (node.soon) return { state: 'soon', lvl };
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
  const b = { str: 1, hp: 1, start: 8, knights: 0, stall: 1, crowns: 1 };
  for (const n of TREE) {
    const l = levelOf(save, n.id);
    if (!l || !n.stat) continue;
    if (n.stat === 'str') b.str += n.per * l;
    else if (n.stat === 'hp') b.hp += n.per * l;
    else if (n.stat === 'start') b.start += n.per * l;
    else if (n.stat === 'knights') b.knights += n.per * l;
    else if (n.stat === 'stall') b.stall += n.per * l;
    else if (n.stat === 'crowns') b.crowns += n.per * l;
  }
  return b;
}

// ---------- Difficulty ----------
export function actOf(fightNo) { return Math.floor((fightNo - 1) / 10); } // 0 for fights 1-10
export function isBossFight(fightNo) { return fightNo % 10 === 0; }

export function enemyScale(fightNo) {
  const act = actOf(fightNo);
  const f = fightNo - 1;
  // smooth climb, a jump each act, and a late surge so runs end rather than snowball forever
  const late = Math.pow(1.06, Math.max(0, fightNo - 12));
  const hp = (1 + 0.10 * f) * (1 + 0.25 * act) * late;
  const atk = (1 + 0.06 * f) * (1 + 0.18 * act) * Math.pow(late, 1.35);
  return { hp, atk, act };
}

// Returns list of monster kinds for a fight.
export function encounterFor(fightNo, rng = Math.random) {
  const list = [];
  if (isBossFight(fightNo)) {
    list.push('boss');
    const adds = 2 + actOf(fightNo) * 2;
    for (let i = 0; i < adds; i++) list.push(i % 2 ? 'skeleton' : 'goblin');
    return list;
  }
  const act = actOf(fightNo);
  const total = Math.round(5 + fightNo * 1.1 + act * 3);
  const inAct = ((fightNo - 1) % 10) + 1;
  for (let i = 0; i < total; i++) {
    const r = rng();
    let kind = 'goblin';
    if (inAct >= 3 && r > 0.84) kind = 'troll';
    if (inAct >= 4 && r > 0.66 && r <= 0.84) kind = 'skeleton';
    else if (fightNo >= 2 && r > 0.92) kind = 'skeleton';
    if (kind === 'troll' && list.filter(k => k === 'troll').length >= 1 + Math.floor(fightNo / 4)) kind = 'goblin';
    list.push(kind);
  }
  // ensure variety promised: fight 3+ has a troll sometimes; keep simple
  return list;
}

export function crownsFor(run, bonusMul) {
  const distance = Math.floor(run.distance / 10);
  const kills = Math.floor(run.kills * 0.5);
  const fights = run.fightsWon * 4;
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
