import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8123/';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 664);
const tag = `${W}x${H}`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
const out = {};
const sep = base.includes('?') ? '&' : '?';
await p.goto(base + sep + 'test=1&seed=7');
await p.evaluate(() => localStorage.clear());
await p.reload(); await p.waitForTimeout(1500);
const scroll = () => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight, by: scrollY }));
out.menuScroll = await scroll();
await p.screenshot({ path: `shots/v-menu-${tag}.png` });
// menus
for (const [btn, scr, back] of [['#btnHow', 'screen-how', '#btnHowBack'], ['#btnCredits', 'screen-credits', '#btnCreditsBack'], ['#btnTree', 'screen-tree', '#btnTreeBack']]) {
  await p.click(btn); await p.waitForTimeout(300);
  out[scr] = await p.evaluate((s) => { const el = document.getElementById(s); const pan = el.querySelector('.panel'); const bk = el.querySelector('.back'); const r = pan.getBoundingClientRect(); return { visible: !el.classList.contains('hidden'), fits: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, back: !!bk && bk.getBoundingClientRect().height > 0 }; }, scr);
  await p.screenshot({ path: `shots/v-${scr}-${tag}.png` });
  await p.click(back); await p.waitForTimeout(200);
}
await p.click('#btnPlay'); await p.waitForTimeout(600);
const st = () => p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run?.fightNo, crew: __cc.crewAlive(), x: +(__cc.run?.x || 0).toFixed(2), tx: +(__cc.run?.targetX || 0).toFixed(2), dist: Math.round(__cc.run?.dist || 0), atk: __cc.run?.atkBuff, shield: __cc.run?.shield, stalls: __cc.run?.stats.stalls, mons: __cc.aliveMonsters() }));
// steering with touch-like mouse drag
await p.mouse.move(W / 2, H * 0.6); await p.mouse.down(); await p.mouse.move(W / 2 + 90, H * 0.6, { steps: 10 }); await p.mouse.up();
await p.waitForTimeout(500);
const right = await st();
await p.mouse.move(W / 2 + 90, H * 0.6); await p.mouse.down(); await p.mouse.move(W / 2 - 110, H * 0.6, { steps: 10 }); await p.mouse.up();
await p.waitForTimeout(500);
const left = await st();
out.steer = { right: right.x, left: left.x, ok: right.x > 0.8 && left.x < -0.8 };
// jitter: sample camera and crew positions each frame while running straight
const jit = await p.evaluate(() => new Promise(res => {
  const cams = [], xs = [];
  let n = 0;
  function f() {
    const c = __cc.camera(); cams.push(c[2] - __cc.run.z); xs.push(__cc.run.x);
    if (++n < 90) requestAnimationFrame(f); else {
      const d = []; for (let i = 1; i < cams.length; i++) d.push(cams[i] - cams[i - 1]);
      const dx = []; for (let i = 1; i < xs.length; i++) dx.push(Math.abs(xs[i] - xs[i - 1]));
      res({ camRelSpread: +(Math.max(...cams) - Math.min(...cams)).toFixed(4), maxCrewStep: +Math.max(...dx).toFixed(4) });
    }
  }
  requestAnimationFrame(f);
}));
out.jitter = jit;
// play until 3 fights done, steering into stalls
const fights = [];
let fightStart = null, stallSeen = [];
for (let i = 0; i < 1500; i++) {
  const s = await p.evaluate(() => {
    const r = __cc.run;
    if (__cc.mode === 'run') {
      const up = r.stalls.filter(s => !s.taken && s.dist > r.dist - 1).sort((a, b) => a.dist - b.dist)[0];
      r.targetX = up && up.dist - r.dist < 40 ? up.x : 0;
    }
    if (__cc.mode === 'cards') __cc.pickCard(0);
    return { mode: __cc.mode, fight: r.fightNo, crew: __cc.crewAlive(), stalls: r.stats.stalls, atk: +r.atkBuff.toFixed(2), shield: r.shield, t: performance.now() };
  });
  if (s.mode === 'fight' && fightStart === null) fightStart = s.t;
  if (s.mode === 'cards' && fightStart !== null) { fights.push(+((s.t - fightStart) / 1000).toFixed(1)); fightStart = null; if (!out.cardsShot) { await p.screenshot({ path: `shots/v-cards-${tag}.png` }); out.cardsShot = true; } }
  if (s.mode === 'fight' && !out.fightShot) { await p.waitForTimeout(1200); await p.screenshot({ path: `shots/v-fight-${tag}.png` }); out.fightShot = true; }
  stallSeen.push([s.stalls, s.atk, s.shield]);
  if (s.fight >= 4 && s.mode === 'run') break;
  if (s.mode === 'end') break;
  await p.waitForTimeout(150);
}
out.fightSecondsAt1x = fights;
out.stalls = { taken: Math.max(...stallSeen.map(s => s[0])), maxAtk: Math.max(...stallSeen.map(s => s[1])), maxShield: Math.max(...stallSeen.map(s => s[2])) };
await p.screenshot({ path: `shots/v-run-${tag}.png` });
// pause menu
await p.click('#btnMenu'); await p.waitForTimeout(200);
out.pause = await p.evaluate(() => !document.getElementById('screen-pause').classList.contains('hidden'));
await p.screenshot({ path: `shots/v-pause-${tag}.png` });
await p.click('#btnResume');
// death
await p.evaluate(() => { __cc.run.dist = Math.max(__cc.run.dist, 400); __cc.killCrew(); });
await p.waitForTimeout(3500);
out.end = await p.evaluate(() => ({ mode: __cc.mode, tally: document.getElementById('tally').innerText.replace(/\n/g, ' | '), crowns: __cc.save.crowns, best: __cc.save.best }));
out.endScroll = await scroll();
await p.screenshot({ path: `shots/v-end-${tag}.png` });
// reload persistence
await p.reload(); await p.waitForTimeout(1200);
out.afterReload = await p.evaluate(() => ({ crowns: __cc.save.crowns, best: __cc.save.best, menu: document.getElementById('menuCrowns').textContent }));
// tree purchase
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('crowncrew.save.v1')); s.crowns = Math.max(s.crowns, 300); localStorage.setItem('crowncrew.save.v1', JSON.stringify(s)); });
await p.reload(); await p.waitForTimeout(1000);
await p.click('#btnTree'); await p.waitForTimeout(300);
const before = await p.evaluate(() => JSON.stringify(__cc.save));
for (const id of ['root', 'str1', 'hp1']) { await p.click(`.node[data-id=${id}]`); await p.waitForTimeout(150); }
await p.screenshot({ path: `shots/v-tree-${tag}.png` });
await p.reload(); await p.waitForTimeout(1000);
out.tree = { before, after: await p.evaluate(() => JSON.stringify(__cc.save)) };
// restart
await p.click('#btnPlay'); await p.waitForTimeout(800);
out.restart = await st();
await p.evaluate(() => __cc.killCrew()); await p.waitForTimeout(500);
await p.click('#btnAgain'); await p.waitForTimeout(800);
out.marchAgain = await st();
out.errors = errs;
console.log(JSON.stringify(out, null, 1));
await b.close();
