// Headless balance simulation for Crown Crew v0.2.
// Usage: node tests/sim2.mjs [runs]
import * as D from '../public/js/data.js';

const RUNS = +(process.argv[2] || 300);

function freshSave() { return D.defaultSave(); }

function chooseClassFor(team, m, bonus, rng) {
  const opts = D.availableClasses(bonus);
  const have = (c) => team.filter(x => x.alive && (x.cls === c || D.CLASSES[x.cls].from === c)).length;
  // sensible: first pick a knight (tank), then a spearman, then monk if unlocked, else berserker/knight
  if (!have('knight') && opts.includes('knight')) return 'knight';
  if (!have('spearman') && opts.includes('spearman')) return 'spearman';
  if (opts.includes('monk') && !have('monk')) return 'monk';
  if (opts.includes('berserker') && have('knight')) return 'berserker';
  return have('knight') <= have('spearman') ? 'knight' : 'spearman';
}

function cardScore(state, c) {
  const team = state.team;
  if (c.kind === 'recruit') return team.length < 3 ? 100 : 60;
  if (c.kind === 'gear') return 20 + c.q * 8 + (c.gear === 'sword' ? 3 : 0);
  if (c.kind === 'skill') return 18;
  if (c.kind === 'atk') return 14 + c.q * 3;
  return 12 + c.q * 3;
}
function memberFor(state, c) {
  const alive = D.teamAlive(state.team);
  if (c.kind === 'skill') { const ok = alive.filter(m => !m.skills.includes(c.skill)); return ok[0] || alive[0]; }
  if (c.kind === 'gear') {
    // give swords to damage dealers, shields/helmets to front liners; upgrade if better
    const sorted = alive.slice().sort((a, b) => c.gear === 'sword' ? b.atk - a.atk : (D.rowOf(a) - D.rowOf(b)) || b.maxHp - a.maxHp);
    const better = sorted.find(m => !m.gear[c.gear] || m.gear[c.gear].val < c.val);
    return better || null;
  }
  // upgrades: strongest member
  return alive.slice().sort((a, b) => b.level - a.level || b.atk - a.atk)[0];
}

export function simulateRun(save, seed, opts = {}) {
  const rng = D.mulberry32(seed);
  const bonus = D.bonuses(save);
  const team = [];
  const first = D.makeMember(1, bonus.startLevel, bonus);
  if (first.level >= 5) first.pendingClass = true;
  team.push(first);
  if (rng() < bonus.companion) team.push(D.makeMember(0, 1, bonus));
  const state = { team, bonus, fightNo: 1, shield: 0, atkBuff: 1, kills: 0, monsters: [], round: 0, lastRecruitOffer: null };
  let fightsWon = 0, bosses = 0, dist = 0, stalls = 0;
  const log = [];
  for (let guard = 0; guard < 200; guard++) {
    const f = state.fightNo;
    dist += f === 1 ? 50 : 85;
    // stalls: about 3 per stretch, the player hits ~60% of them
    for (let s = 0; s < 3; s++) {
      if (rng() > 0.6) continue;
      stalls++;
      const k = Math.floor(rng() * 3), p = bonus.stall;
      if (k === 0) state.atkBuff += 0.08 * p;
      else if (k === 1) { for (const m of team) { if (m.alive) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.35 * p); else if (rng() < 0.5) { m.alive = true; m.hp = m.maxHp * 0.5; } } }
      else state.shield += team.filter(m => m.alive).reduce((a, m) => a + m.maxHp, 0) * 0.15 * p;
    }
    state.monsters = D.makeMonsters(f, rng);
    state.round = 0;
    let rounds = 0, result = null;
    while (!(result = D.battleOver(state))) {
      D.crewTurn(state, rng);
      if (D.battleOver(state)) { result = D.battleOver(state); break; }
      D.monsterTurn(state, rng);
      rounds++;
    }
    if (opts.trace) log.push({ f, result, rounds, team: team.map(m => m.cls[0] + m.level + ':' + Math.round(m.hp) + '/' + m.maxHp + '@' + m.slot).join(' '), mons: state.monsters.length });
    if (result !== 'win') break;
    fightsWon++;
    const boss = D.isBossFight(f);
    if (boss) { bosses++; if (f === 10) save.ach.boss1 = true; if (f === 20) save.ach.boss2 = true; }
    if (f >= 8) save.ach.fight8 = true;
    state.shield = 0;
    // XP
    const kills = state.monsters.length;
    D.grantXp(team, 6 + kills * 1.5 + (boss ? 12 : 0), bonus);
    for (const m of team) {
      if (m.pendingAdvance) D.advance(m, bonus);
      if (m.pendingClass) D.promote(m, chooseClassFor(team, m, bonus, rng), bonus);
      if (m.alive && m.skills.includes('secondwind')) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2);
    }
    // cards
    const picks = boss ? 2 : 1;
    for (let p = 0; p < picks; p++) {
      const cards = D.makeCards(state, boss, rng);
      const sorted = cards.slice().sort((a, b) => cardScore(state, b) - cardScore(state, a));
      let done = false;
      for (const c of sorted) {
        if (c.kind === 'recruit') { D.applyCard(state, c); done = true; break; }
        const mem = memberFor(state, c);
        if (mem) { D.applyCard(state, c, mem); done = true; break; }
      }
      if (!done) { const c = sorted.find(x => x.kind !== 'gear'); if (c) D.applyCard(state, c, D.teamAlive(team)[0]); }
    }
    for (const m of team) if (m.pendingClass) D.promote(m, chooseClassFor(team, m, bonus, rng), bonus);
    D.autoFormation(team);
    state.fightNo++;
  }
  const res = D.crownsFor({ distance: dist, kills: state.kills, fightsWon, bosses }, bonus.crowns);
  return { diedAt: state.fightNo, fightsWon, bosses, crowns: res.total, team: team.length, log, levels: team.map(m => m.cls + m.level).join(',') };
}

// Meta progression: after each run, spend crowns greedily on the cheapest useful node.
function spend(save) {
  for (let guard = 0; guard < 50; guard++) {
    let best = null;
    for (const n of D.TREE) {
      const st = D.nodeState(save, n);
      if (st.state !== 'buyable') continue;
      // crown bonus is lower priority
      const pri = st.cost * (n.id === 'crowns' ? 1.6 : 1);
      if (!best || pri < best.pri) best = { id: n.id, pri };
    }
    if (!best) break;
    D.buyNode(save, best.id);
  }
}

if (process.argv[1] && process.argv[1].endsWith('sim2.mjs')) {
  const died = [];
  for (let i = 0; i < RUNS; i++) died.push(simulateRun(freshSave(), 1000 + i * 7).diedAt);
  died.sort((a, b) => a - b);
  const avg = died.reduce((a, b) => a + b, 0) / died.length;
  const within = died.filter(d => d >= 4 && d <= 7).length / died.length;
  console.log('fresh save: avg died-at fight', avg.toFixed(2), 'median', died[Math.floor(died.length / 2)], 'p10', died[Math.floor(died.length * 0.1)], 'p90', died[Math.floor(died.length * 0.9)], 'share in 4-7', (within * 100).toFixed(0) + '%');
  const hist = {};
  for (const d of died) hist[d] = (hist[d] || 0) + 1;
  console.log('hist', JSON.stringify(hist));
  // meta: runs until first boss beaten
  const need = [];
  let maxFight = 0;
  for (let p = 0; p < 60; p++) {
    const save = freshSave();
    let runs = 0, beaten = false;
    while (runs < 80 && !beaten) {
      runs++;
      const r = simulateRun(save, 5000 + p * 131 + runs * 17);
      save.crowns += r.crowns;
      maxFight = Math.max(maxFight, r.fightsWon);
      if (r.bosses > 0) beaten = true;
      spend(save);
    }
    need.push(beaten ? runs : 99);
  }
  need.sort((a, b) => a - b);
  console.log('runs to beat first boss: avg', (need.reduce((a, b) => a + b, 0) / need.length).toFixed(1), 'median', need[30], 'min', need[0], 'max', need[need.length - 1]);
  if (process.argv.includes('--trace')) console.log(JSON.stringify(simulateRun(freshSave(), 1007, { trace: true }), null, 0));
}
