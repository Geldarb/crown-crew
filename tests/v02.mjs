import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8000/';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 664);
const tag = (base.includes('onrender') ? 'live-' : 'local-') + W + 'x' + H;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
const out = { tag };
const sep = base.includes('?') ? '&' : '?';
const wait = (ms) => p.waitForTimeout(ms);
await p.goto(base + sep + 'test=1&seed=11');
await p.evaluate(() => localStorage.clear());
await p.reload(); await wait(1500);
out.version = await p.evaluate(() => __cc.version);
const scroll = () => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight }));
out.menuScroll = await scroll();
await p.screenshot({ path: 'shots/t-menu-' + tag + '.png' });
for (const [btn, scr, back] of [['#btnHow', 'screen-how', '#btnHowBack'], ['#btnCredits', 'screen-credits', '#btnCreditsBack'], ['#btnTree', 'screen-tree', '#btnTreeBack']]) {
  await p.click(btn); await wait(300);
  out[scr] = await p.evaluate((s) => { const el = document.getElementById(s); const pan = el.querySelector('.panel'); const bk = el.querySelector('.back'); const r = pan.getBoundingClientRect(); return { visible: !el.classList.contains('hidden'), fits: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, back: !!bk && bk.getBoundingClientRect().height > 0 }; }, scr);
  await p.screenshot({ path: 'shots/t-' + scr + '-' + tag + '.png' });
  await p.click(back); await wait(200);
}
await p.click('#btnPlay'); await wait(600);
const st = () => p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run?.fightNo, team: __cc.run?.team.map(m => m.cls + m.level + '@' + m.slot + ':' + Math.ceil(m.hp) + '/' + m.maxHp + (m.gear.sword ? 'S' : '') + (m.gear.shield ? 'D' : '') + (m.gear.helmet ? 'H' : '')), x: +(__cc.run?.x || 0).toFixed(2) }));
out.start = await st();
// steering
await p.mouse.move(W / 2, H * 0.6); await p.mouse.down(); await p.mouse.move(W / 2 + 90, H * 0.6, { steps: 10 }); await p.mouse.up();
await wait(500);
const right = await st();
await p.mouse.move(W / 2 + 90, H * 0.6); await p.mouse.down(); await p.mouse.move(W / 2 - 110, H * 0.6, { steps: 10 }); await p.mouse.up();
await wait(500);
const left = await st();
out.steer = { right: right.x, left: left.x, ok: right.x > 0.8 && left.x < -0.8 };
await p.evaluate(() => __cc.setTargetX(0));
// jitter while running
out.jitter = await p.evaluate(() => new Promise(res => {
  const cams = []; let n = 0;
  function f() { cams.push(__cc.camera()[2] - __cc.run.z); if (++n < 90) requestAnimationFrame(f); else { const d = cams.map(c => +c.toFixed(3)); res({ min: Math.min(...d), max: Math.max(...d), spread: +(Math.max(...d) - Math.min(...d)).toFixed(3) }); } }
  requestAnimationFrame(f);
}));

// helper: handle any post-fight screens with sensible choices
async function handleScreens(prefer) {
  for (let k = 0; k < 12; k++) {
    const m = await p.evaluate(() => __cc.mode);
    if (m === 'cards') {
      const info = await p.evaluate(() => __cc.run.cards.map(c => c.kind + (c.gear ? ':' + c.gear : '')));
      out.cardsSeen = (out.cardsSeen || []).concat([info.join(',')]);
      let idx = -1;
      if (prefer) idx = info.findIndex(s => s.startsWith(prefer));
      if (idx < 0) { idx = info.findIndex(s => s === 'recruit'); }
      if (idx < 0) idx = info.findIndex((s, i) => true);
      // skip already picked
      const picked = await p.evaluate(() => __cc.run.picked);
      if (picked.includes(idx)) idx = info.findIndex((s, i) => !picked.includes(i));
      await p.evaluate((i) => __cc.pickCard(i), idx);
      await wait(450);
    } else if (m === 'pick') {
      await p.screenshot({ path: 'shots/t-pick-' + tag + '.png' });
      out.pickSeen = true;
      await p.evaluate(() => { const alive = __cc.run.team.filter(x => x.alive); __cc.pickMember(alive[0].id); });
      await wait(300);
    } else if (m === 'class') {
      await p.screenshot({ path: 'shots/t-class-' + tag + '.png' });
      const opts = await p.evaluate(() => [...document.querySelectorAll('.class-opt')].map(b => b.dataset.cls + (b.disabled ? '(locked)' : '')));
      out.classOptions = opts;
      const team = await p.evaluate(() => __cc.run.team.map(x => x.cls));
      const want = team.includes('knight') ? 'spearman' : 'knight';
      await p.evaluate((c) => __cc.chooseClass(c), want);
      await wait(300);
    } else if (m === 'form') {
      if (!out.formSeen) {
        out.formSeen = true;
        await p.screenshot({ path: 'shots/t-form-' + tag + '.png' });
        out.formBefore = await p.evaluate(() => __cc.run.team.map(x => x.cls + '@' + x.slot));
        // swap slot of first member with a back slot
        const a = await p.evaluate(() => __cc.run.team[0].slot);
        const target = a < 3 ? 3 : 1;
        await p.click('.slot[data-slot="' + a + '"]'); await p.click('.slot[data-slot="' + target + '"]');
        out.formAfter = await p.evaluate(() => __cc.run.team.map(x => x.cls + '@' + x.slot));
        await p.screenshot({ path: 'shots/t-form-swapped-' + tag + '.png' });
      }
      await p.click('#btnFormDone'); await wait(300);
    } else break;
  }
}

// play through fights, making the team strong enough to reach level 5 by buffing via test hooks
const fights = [];
let shotFight = false;
for (let step = 0; step < 400; step++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run?.fightNo, phase: __cc.run?.phase }));
  if (s.mode === 'fight' && !shotFight && s.fight >= 2) {
    await wait(900);
    await p.screenshot({ path: 'shots/t-fight-' + tag + '.png' });
    shotFight = true;
    out.fightShotAt = s.fight;
  }
  if (s.mode === 'fight') {
    // keep team alive for the test so we can see levelling
    await p.evaluate(() => { for (const m of __cc.run.team) { if (m.alive) m.hp = m.maxHp; } });
  }
  if (['cards', 'pick', 'class', 'form'].includes(s.mode)) {
    const t0 = fights.length;
    await handleScreens();
    if (!fights.includes(s.fight)) fights.push(s.fight);
  }
  if (s.mode === 'end') break;
  if (fights.length >= 7) break;
  await wait(120);
}
out.fightsHandled = fights;
out.afterFights = await st();
out.maxTeam = await p.evaluate(() => __cc.run.team.length);

// formation button during run
if ((await p.evaluate(() => __cc.mode)) === 'run') {
  await p.click('#btnForm'); await wait(300);
  out.formBtn = await p.evaluate(() => ({ mode: __cc.mode, visible: !document.getElementById('screen-form').classList.contains('hidden') }));
  await p.screenshot({ path: 'shots/t-formbtn-' + tag + '.png' });
  await p.click('#btnFormDone'); await wait(200);
  out.formBtnClosed = await p.evaluate(() => __cc.mode);
}

// targeting test: set up a team with one front and one back, fight goblins only, record who gets hurt
out.targeting = await p.evaluate(async () => {
  const D = __cc.D;
  const run = __cc.run;
  // build a controlled team
  while (run.team.length < 2) { const m = D.makeMember(3, 1, run.bonus); m.x = run.x; m.z = run.z; m.lunge = 0; m.hit = 0; m.bob = 0; run.team.push(m); }
  const a = run.team[0], b = run.team[1];
  a.slot = 1; b.slot = 3;
  for (const m of run.team) { m.alive = true; m.hp = m.maxHp = 5000; }
  const trial = (kinds) => {
    const state = { team: [a, b], monsters: kinds.map(k => ({ kind: k, hp: 1e6, maxHp: 1e6, atk: 5, alive: true })), shield: 0, atkBuff: 1, round: 0 };
    const hits = { front: 0, back: 0 };
    for (let i = 0; i < 40; i++) { const r = D.monsterTurn(state, Math.random); for (const e of r.events) if (e.type === 'hurt') hits[e.target === a ? 'front' : 'back']++; }
    return hits;
  };
  const goblins = trial(['goblin', 'goblin']);
  const archers = trial(['skeleton', 'skeleton']);
  // swap and retest goblins
  a.slot = 3; b.slot = 1;
  const goblinsSwapped = trial(['goblin']);
  a.slot = 1; b.slot = 3;
  // back-row peasant cannot attack, back-row spearman can
  a.cls = 'peasant'; b.cls = 'peasant';
  const st1 = { team: [a, b], monsters: [{ kind: 'goblin', hp: 1e6, maxHp: 1e6, atk: 1, alive: true }], shield: 0, atkBuff: 1, round: 0 };
  const idleBack = D.crewTurn(st1, Math.random).events.filter(e => e.type === 'idle').length;
  b.cls = 'spearman'; D.recalc(b, run.bonus);
  const spearBack = D.crewTurn(st1, Math.random).events.filter(e => e.type === 'idle').length;
  b.cls = 'peasant'; D.recalc(b, run.bonus);
  return { goblins, archers, goblinsSwapped, idleBackPeasant: idleBack, idleBackSpearman: spearBack };
});

// team cap: force recruits
out.cap = await p.evaluate(() => {
  const D = __cc.D; const run = __cc.run;
  for (let i = 0; i < 5; i++) D.applyCard(run, { kind: 'recruit' });
  return run.team.length;
});

// death and tally
await p.evaluate(() => __cc.killCrew()); await wait(3200);
out.end = await p.evaluate(() => ({ mode: __cc.mode, tally: document.getElementById('tally').innerText.replace(/\n/g, ' | '), crowns: __cc.save.crowns }));
await p.screenshot({ path: 'shots/t-end-' + tag + '.png' });
await p.reload(); await wait(1200);
out.afterReload = await p.evaluate(() => ({ crowns: __cc.save.crowns, v: __cc.save.v }));
// tree purchase persists
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('crowncrew.save.v1')); s.crowns = Math.max(s.crowns, 300); localStorage.setItem('crowncrew.save.v1', JSON.stringify(s)); });
await p.reload(); await wait(1000);
await p.click('#btnTree'); await wait(300);
for (const id of ['root', 'str1', 'hp1']) { await p.click('.node[data-id=' + id + ']'); await wait(150); }
await p.screenshot({ path: 'shots/t-tree-' + tag + '.png' });
const treeBefore = await p.evaluate(() => JSON.stringify({ c: __cc.save.crowns, t: __cc.save.tree }));
await p.reload(); await wait(1000);
out.tree = { before: treeBefore, after: await p.evaluate(() => JSON.stringify({ c: __cc.save.crowns, t: __cc.save.tree })) };
// restart
await p.click('#btnPlay'); await wait(800);
out.restart = await st();
await p.evaluate(() => __cc.killCrew()); await wait(600);
await p.click('#btnAgain'); await wait(800);
out.marchAgain = await st();
// natural death: no healing, see where a fresh run ends and how long fights take
await p.evaluate(() => { __cc.killCrew(); }); await wait(300);
await p.evaluate(() => __cc.startRun());
const nat = [];
let fightTimes = [];
for (let step = 0; step < 3000; step++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run?.fightNo, secs: __cc.run?.lastFightSecs }));
  if (s.secs) fightTimes.push(+s.secs.toFixed(1));
  if (['cards', 'pick', 'class', 'form'].includes(s.mode)) await handleScreens();
  if (s.mode === 'end') { nat.push(s.fight); break; }
  await wait(100);
}
out.naturalDeathFight = nat[0];
out.fightSeconds = [...new Set(fightTimes)];
out.errors = errs;
console.log(JSON.stringify(out, null, 1));
await b.close();
