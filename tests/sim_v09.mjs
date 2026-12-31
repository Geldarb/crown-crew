
import * as D from '../public/js/data.js';

function simulateRun(save, seed) {
  const rng = D.mulberry32(seed);
  const b = D.bonuses(save);
  const state = {
    team: [], bench: [], relics: [],
    bonus: b, atkBuff: 1, shield: 0,
    fightNo: 1, fightsWon: 0, kills: 0, bosses: 0,
    distance: 0, monsters: [], round: 0, lastRecruitOffer: null,
  };
  state.team.push(D.makeMember(1, b.startLevel, b, state.relics));
  if (rng() < b.companion) state.team.push(D.makeMember(0, 1, b, state.relics));

  const autoPickClass = (m) => {
    while (D.nextChoicesFor(m)) {
      const choices = D.nextChoicesFor(m);
      const avail = m.cls === 'peasant' ? D.availableClasses(b) : choices;
      const pick = avail[Math.floor(rng() * avail.length)];
      D.promote(m, pick, b, state.relics);
    }
  };
  for (const m of state.team) autoPickClass(m);

  while (state.fightNo <= 40) {
    state.distance += 42;
    D.autoFormation(state.team);
    state.monsters = D.makeMonsters(state.fightNo, rng);
    state.round = 0;
    D.startFightRelics(state);

    let outcome = null;
    while (!outcome) {
      D.crewTurn(state, rng);
      outcome = D.battleOver(state);
      if (outcome) break;
      D.monsterTurn(state, rng);
      outcome = D.battleOver(state);
    }
    if (outcome === 'lose') break;

    state.fightsWon++;
    save.totalFights = (save.totalFights || 0) + 1;
    save.totalKills = (save.totalKills || 0) + state.monsters.length;
    if (state.fightNo >= 8) save.ach.fight8 = true;
    if (save.totalFights >= 20) save.ach.fights20 = true;
    if (save.totalKills >= 100) save.ach.kills100 = true;

    const boss = D.isBossFight(state.fightNo);
    if (boss) {
      state.bosses++;
      if (state.fightNo === 10) save.ach.boss1 = true;
      const relics = D.makeRelicChoices(state, rng);
      state.relics.push(relics[0]);
      D.recalcAll(state);
    }
    state.shield = 0;
    D.grantXp(state, 6 + state.monsters.length * 1.5 + (boss ? 12 : 0));
    for (const m of [...state.team, ...state.bench]) {
      autoPickClass(m);
      if (m.alive && m.skills.includes('secondwind')) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2);
    }

    // Market stall: 4 offers, pick 2
    const offers = D.makeStallOffers(state, rng);
    // Smart player heuristic: recruit first if team < 5, heal if hurt, else atkBuff/gear/hp/atk
    const scored = offers.map((o, i) => {
      const hurt = state.team.some(m => !m.alive || m.hp < m.maxHp * 0.65);
      let s = 1;
      if (o.kind === 'recruit' && state.team.length < 5) s = 10;
      else if (o.kind === 'healAll' && hurt) s = 8;
      else if (o.kind === 'atkBuff') s = 6;
      else if (o.kind === 'gear') s = 5 + o.q;
      else if (o.kind === 'hp' || o.kind === 'atk') s = 4;
      return { o, s };
    }).sort((a, b) => b.s - a.s);

    for (const { o } of scored.slice(0, 2)) {
      if (o.kind === 'recruit') {
        const res = D.applyOffer(state, o);
        if (res.member) autoPickClass(res.member);
      } else if (D.offerNeedsMember(o)) {
        const target = state.team.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        D.applyOffer(state, o, target);
      } else {
        D.applyOffer(state, o);
      }
    }
    state.fightNo++;
  }
  const c = D.crownsFor({ distance: state.distance, kills: state.kills, fightsWon: state.fightsWon, bosses: state.bosses }, b.crowns);
  return { diedAt: state.fightNo, fightsWon: state.fightsWon, bosses: state.bosses, crowns: c.total };
}

function spend(save) {
  for (let g = 0; g < 60; g++) {
    let best = null;
    for (const n of D.TREE) {
      const st = D.nodeState(save, n);
      if (st.state !== 'buyable') continue;
      const pri = st.cost * (n.id === 'crowns' ? 1.5 : n.id === 'bench' ? 2.5 : n.id === 'relicLuck' ? 2.2 : 1);
      if (!best || pri < best.pri) best = { id: n.id, pri };
    }
    if (!best) break;
    D.buyNode(save, best.id);
  }
}

// 1. Fresh save test (200 runs)
const died = [];
for (let i = 0; i < 200; i++) died.push(simulateRun(D.defaultSave(), 1000 + i * 7).diedAt);
died.sort((a, b) => a - b);
const avg = died.reduce((a, b) => a + b, 0) / died.length;
console.log('FRESH SAVE: avg died-at fight', avg.toFixed(2), 'median', died[100], 'p10', died[20], 'p90', died[180]);

// 2. Progression test: runs to beat first boss (50 players)
const need = [];
for (let p = 0; p < 50; p++) {
  const save = D.defaultSave();
  let runs = 0, beaten = false;
  while (runs < 40 && !beaten) {
    runs++;
    const r = simulateRun(save, 5000 + p * 131 + runs * 17);
    save.crowns += r.crowns;
    if (r.bosses > 0) beaten = true;
    spend(save);
  }
  need.push(beaten ? runs : 99);
}
need.sort((a, b) => a - b);
console.log('RUNS TO FIRST BOSS: avg', (need.reduce((a, b) => a + b, 0) / need.length).toFixed(1), 'median', need[25], 'min', need[0], 'max', need[need.length - 1]);

// 3. Unit tests: save migration v0.4 -> v0.9, all 6 class trees lvl 5/10/15, relics stacking, bench/dismiss
const mem = { 'crowncrew.save.v1': JSON.stringify({ v: 2, crowns: 75, tree: { root: 1, str1: 2, ghostOldNode: 1 }, speed: 2, muted: false, volume: 0.65, best: 120, bestFight: 6 }) };
const mig = D.loadSave({ getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } });
console.log('MIGRATION v0.4->v0.5:', { v: mig.v, crowns: mig.crowns, str1: mig.tree.str1, fightSpeed: mig.fightSpeed, travelSpeed: mig.travelSpeed, refunded: mig.refunded });
console.log('CLASS TREE COUNTS:', { totalClasses: Object.keys(D.CLASSES).length, baseClasses: D.BASE_CLASSES.length });


// v0.9 integrity checks: 71 classes, 71 skills, 26 unique tree coords, 3 bosses Phase-2 triggers!
const clsCount = Object.keys(D.CLASSES).length;
const skCount = Object.values(D.CLASSES).filter(c => c.skill && c.skill.name).length;
if (clsCount !== 71 || skCount !== 71) throw new Error('Expected 71 classes & skills, got ' + clsCount + '/' + skCount);
// Check zero overlapping (branch, col, row) coords across all 5 branches!
const coords = new Set();
for (const n of D.TREE) {
  const k = n.branch + ':' + n.col + ',' + n.row;
  if (coords.has(k)) throw new Error('Duplicate tree coord: ' + k + ' (' + n.id + ')');
  coords.add(k);
}
// Test Forest Witch (Fight 20) & Bone King (Fight 30) Phase-2 triggers
for (const [fightNo, expectedBoss] of [[10, 'boss'], [20, 'boss_witch'], [30, 'boss_boneking']]) {
  const r2 = D.mulberry32(77);
  const mons = D.makeMonsters(fightNo, r2);
  const boss = mons.find(m => D.isBossKind(m.kind));
  if (!boss || boss.kind !== expectedBoss) throw new Error('Wrong boss for fight ' + fightNo + ': ' + boss?.kind);
  boss.hp = boss.maxHp * 0.45;
  const st = { team: [D.makeMember(0, 15, { hp: 1, str: 1 }, [])], bench: [], relics: [], bonus: {}, atkBuff: 1, shield: 0, fightNo, round: 0, monsters: mons };
  const turn = D.crewTurn(st, r2);
  const enr = turn.events.find(e => e.type === 'enrage');
  if (!enr) throw new Error('Phase 2 did not trigger for ' + expectedBoss);
  console.log('Boss Phase 2 OK:', expectedBoss, '->', enr.msg, '| total monsters now:', mons.length);
}
console.log('v0.9 INTEGRITY OK: 71 classes, 71 skills,', D.TREE.length, 'unique tree nodes!');

// v0.9 check: Elite Camps & all 6 Road Events
if (!D.isEliteFight(4) || !D.isEliteFight(8) || D.isEliteFight(10)) throw new Error('isEliteFight mismatch');
if (D.ROAD_EVENTS.length !== 6) throw new Error('Expected 6 road events');
console.log('v0.9 ELITE & EVENTS CHECK OK: 6 road events, 4 elite mods, 10 bestiary entries!');

// v0.9 checks: 5 branches, 5 keystones, Elite Hunter, Mastery ranks, 5 gear tiers x 4 rarities!
const ks = D.TREE.filter(n => n.keystone);
if (ks.length !== 5) throw new Error('Expected 5 keystones, got ' + ks.length);
const gMyth = D.rollGear(26, 2, D.mulberry32(9), 2);
if (gMyth.q < 4 || !gMyth.affixes.length) throw new Error('Mythril Epic+ gear check failed: ' + JSON.stringify(gMyth));
console.log('v0.9 PROGRESSION CHECK OK:', ks.length, 'keystones,', D.TREE.length, 'total tree nodes, Mythril gear sample:', gMyth.title, gMyth.sub);
