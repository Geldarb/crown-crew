import * as D from '../public/js/data.js';

// 1. Integrity checks: 10 mastery ranks + perks for all 10 classes, 10 class-support tree nodes, zero duplicate tree coords
if (D.MASTERY_RANKS.length !== 10) throw new Error('Expected 10 mastery ranks, got ' + D.MASTERY_RANKS.length);
for (const cls of D.BASE_CLASSES) {
  const pk = D.MASTERY_PERKS[cls];
  if (!pk || !pk[6]?.a || !pk[6]?.b || !pk[8]?.a || !pk[8]?.b) throw new Error('Missing mastery perks for ' + cls);
  const tn = D.TREE.find(n => n.classBoost === cls);
  if (!tn) throw new Error('Missing class-support tree node for ' + cls);
}
const coords = new Set();
for (const n of D.TREE) {
  const k = n.branch + ':' + n.col + ',' + n.row;
  if (coords.has(k)) throw new Error('Duplicate tree coord: ' + k + ' (' + n.id + ')');
  coords.add(k);
}
console.log('TREE & MASTERY INTEGRITY OK:', D.TREE.length, 'nodes,', D.MASTERY_RANKS.length, 'mastery ranks, 10/10 class nodes & perks');

// 2. Test Mastery 10-rank purchase & perk bonuses + Class Tree node bonuses
{
  const sv = D.defaultSave();
  sv.crowns = 10000;
  sv.mastery.ranger = { xp: 2000, rank: 0, perks: {} };
  for (let r = 1; r <= 10; r++) {
    const res = D.buyMasteryRank(sv, 'ranger', (r === 6 || r === 8) ? 'a' : null);
    if (!res.ok) throw new Error('Mastery buy failed at rank ' + r + ': ' + JSON.stringify(res));
  }
  const mb = D.masteryBonusesFor(sv, 'marksman');
  if (mb.crit < 0.17 || mb.atk < 1.6) throw new Error('Ranger mastery perk bonus missing: ' + JSON.stringify(mb));
  sv.tree.root = 1; sv.tree.veteran = 1; sv.tree.ranger = 1; sv.tree.cls_ranger = 3;
  const cb = D.classTreeBonusesFor(sv, 'sniper');
  if (cb.atk < 1.29 || cb.crit < 0.17) throw new Error('Ranger class tree bonus missing: ' + JSON.stringify(cb));
  console.log('MASTERY & CLASS TREE BONUSES OK:', { mbAtk: +mb.atk.toFixed(2), mbCrit: +mb.crit.toFixed(2), cbAtk: +cb.atk.toFixed(2), cbCrit: +cb.crit.toFixed(2) });
}

// 3. Map generator integrity across 100 random maps
const seenTypes = new Set();
for (let i = 0; i < 100; i++) {
  const m = D.generateBiomeMap(i % 5, D.mulberry32(900 + i));
  if (m.rows.length !== 10) throw new Error('Expected 10 rows');
  const boss = D.mapNodeById(m, m.rows[9][0]);
  if (!boss || boss.type !== 'boss') throw new Error('Row 9 must be boss');
  for (const n of m.nodes) {
    seenTypes.add(n.type);
    if (n.row < 9 && !n.next.length) throw new Error('Dead-end node ' + n.id);
  }
  // Verify every node is reachable from row 0
  const reach = new Set(m.rows[0]);
  for (let r = 0; r < 9; r++) {
    for (const id of m.rows[r]) {
      if (!reach.has(id)) continue;
      for (const nx of D.mapNodeById(m, id).next) reach.add(nx);
    }
  }
  if (reach.size !== m.nodes.length) throw new Error('Unreachable nodes on map ' + i);
}
if (seenTypes.size !== 7) throw new Error('Expected all 7 map node types, got ' + [...seenTypes].join(','));
console.log('MAP GENERATOR INTEGRITY OK: 100 maps, 0 orphans, all 7 node types:', [...seenTypes].join(', '));

// 4. Full map-based balance simulation
function simulateMapRun(save, seed) {
  const rng = D.mulberry32(seed);
  const b = D.bonuses(save);
  const state = {
    team: [], bench: [], relics: [],
    bonus: b, saveRef: save, atkBuff: 1, shield: 0, lastStandMul: 1,
    fightNo: 1, fightsWon: 0, kills: 0, bosses: 0, elites: 0, eventCrowns: 0,
    distance: 0, monsters: [], round: 0, lastRecruitOffer: -3, seenEvents: [], seenShrines: [],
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

  const pickStall = (offers, picks) => {
    const hurt = state.team.some(m => !m.alive || m.hp < m.maxHp * 0.65);
    const scored = offers.map(o => {
      let s = 1;
      if (o.kind === 'recruit' && state.team.length < 5) s = 10;
      else if (o.kind === 'healAll' && hurt) s = 8;
      else if (o.kind === 'atkBuff' || o.kind === 'treasureHoard') s = 6;
      else if (o.kind === 'gear') s = 5 + o.q;
      else if (o.kind === 'hp' || o.kind === 'atk' || o.kind === 'treasureCrowns') s = 4;
      return { o, s };
    }).sort((a, b) => b.s - a.s);
    for (const { o } of scored.slice(0, picks)) {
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
  };

  if (b.warChest > 0) pickStall(D.makeStallOffers(state, rng, false), 1);

  let diedStep = 0;
  for (let act = 0; act < 4; act++) {
    const map = D.generateBiomeMap(act, rng);
    for (let r = 0; r < 10; r++) {
      const reachIds = D.reachableMapNodes(map);
      // Heuristic path picker: prefer stall if hurt or <5 crew, else treasure/fight/shrine, avoid early elite when weak
      const hurt = state.team.some(m => !m.alive || m.hp < m.maxHp * 0.65);
      const chosenId = reachIds.slice().sort((ia, ib) => {
        const na = D.mapNodeById(map, ia), nb = D.mapNodeById(map, ib);
        const sc = (n) => {
          if (n.type === 'stall') return (hurt || state.team.length < 5) ? 10 : 7;
          if (n.type === 'treasure') return 8;
          if (n.type === 'fight') return 6;
          if (n.type === 'event') return 5;
          if (n.type === 'shrine') return 4;
          if (n.type === 'elite') return state.team.length >= 3 ? 5 : 1;
          return 1;
        };
        return sc(nb) - sc(na);
      })[0];
      const node = D.mapNodeById(map, chosenId);
      map.currentNodeId = node.id;
      map.visited.push(node.id);
      state.distance += 36;
      state.fightNo = node.fightNo;

      if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
        D.autoFormation(state.team);
        state.monsters = D.makeMonsters(node.fightNo, rng, { forceElite: node.type === 'elite', forceBoss: node.type === 'boss' });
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
        if (outcome === 'lose') {
          diedStep = node.fightNo;
          break;
        }
        state.fightsWon++;
        state.kills += state.monsters.length;
        save.totalFights = (save.totalFights || 0) + 1;
        save.totalKills = (save.totalKills || 0) + state.monsters.length;
        if (state.fightNo >= 8) save.ach.fight8 = true;
        if (save.totalFights >= 10) save.ach.fights10 = true;
        if (save.totalFights >= 15) save.ach.fights15 = true;
        if (save.totalFights >= 20) save.ach.fights20 = true;
        if (save.totalKills >= 50) save.ach.kills50 = true;
        if (save.totalKills >= 100) save.ach.kills100 = true;
        if (node.type === 'boss') {
          state.bosses++;
          if (act === 0) save.ach.boss1 = true;
          const relics = D.makeRelicChoices(state, rng);
          state.relics.push(relics[0]);
          D.recalcAll(state);
        } else if (node.type === 'elite') {
          state.elites++;
          if (rng() < 0.30 + (b.eliteHunter || 0) * 0.15) {
            state.relics.push(D.makeRelicChoices(state, rng)[0]);
            D.recalcAll(state);
          }
          pickStall(D.makeStallOffers(state, rng, true), 1 + (b.ksFortune ? 1 : 0));
        }
        state.shield = 0;
        D.grantXp(state, 12 + state.monsters.length * 2.6 + (node.type === 'boss' ? 16 : 0));
        D.grantMasteryXp(save, state, node.type === 'boss' ? 25 : node.type === 'elite' ? 15 : 10);
        for (const m of [...state.team, ...state.bench]) {
          autoPickClass(m);
          if (m.alive && m.skills.includes('secondwind')) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2);
        }
      } else if (node.type === 'stall') {
        pickStall(D.makeStallOffers(state, rng, false), 2 + (b.ksFortune ? 1 : 0));
      } else if (node.type === 'treasure') {
        pickStall(D.makeTreasureOffers(state, rng), 1); D.grantXp(state, 10);
      } else if (node.type === 'event') {
        const ev = D.pickRoadEvent(state, rng);
        const res = D.applyRoadEvent(state, ev, hurt ? 1 : 0, rng);
        if (res.member) autoPickClass(res.member);
        for (const m of [...state.team, ...state.bench]) autoPickClass(m);
      } else if (node.type === 'shrine') {
        const sh = D.pickShrine(state, rng);
        D.applyShrine(state, sh, hurt ? 1 : 0, rng);
        for (const m of [...state.team, ...state.bench]) autoPickClass(m);
      }
    }
    if (diedStep) break;
  }
  const c = D.crownsFor({ distance: state.distance, kills: state.kills, fightsWon: state.fightsWon, bosses: state.bosses, elites: state.elites, eliteCrownBonus: (b.eliteHunter || 0) * 10, ksFortune: b.ksFortune }, b.crowns);
  return { diedAt: diedStep || 41, fightsWon: state.fightsWon, bosses: state.bosses, crowns: c.total + (state.eventCrowns || 0) };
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

const died = [];
for (let i = 0; i < 200; i++) died.push(simulateMapRun(D.defaultSave(), 1000 + i * 7).diedAt);
died.sort((a, b) => a - b);
const avg = died.reduce((a, b) => a + b, 0) / died.length;
console.log('FRESH SAVE (MAP): avg died-at step', avg.toFixed(2), 'median', died[100], 'p10', died[20], 'p90', died[180]);

const need = [];
for (let p = 0; p < 50; p++) {
  const save = D.defaultSave();
  let runs = 0, beaten = false;
  while (runs < 40 && !beaten) {
    runs++;
    const r = simulateMapRun(save, 5000 + p * 131 + runs * 17);
    save.crowns += r.crowns;
    save.runs++;
    if (save.runs >= 3) save.ach.runs3 = true;
    if (r.bosses > 0) beaten = true;
    spend(save);
  }
  need.push(beaten ? runs : 99);
}
need.sort((a, b) => a - b);
console.log('RUNS TO FIRST BOSS (MAP): avg', (need.reduce((a, b) => a + b, 0) / need.length).toFixed(1), 'median', need[25], 'min', need[0], 'max', need[need.length - 1]);
