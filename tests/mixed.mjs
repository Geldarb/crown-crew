import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8000/';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 664);
const tag = (base.includes('onrender') ? 'live-' : 'local-') + W + 'x' + H;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
const wait = (ms) => p.waitForTimeout(ms);
await p.goto(base + (base.includes('?') ? '&' : '?') + 'test=1&seed=9');
await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(1200);
await p.click('#btnPlay'); await wait(400);
await p.evaluate(() => {
  const D = __cc.D, run = __cc.run;
  const add = (cls, lvl, slot, gear) => { const m = D.makeMember(slot, lvl, run.bonus); m.cls = cls; if (gear) for (const [k, q] of Object.entries(gear)) m.gear[k] = { q, val: D.gearValue(k, q, 6) }; D.recalc(m, run.bonus); m.hp = m.maxHp * 0.8; m.x = run.x; m.z = run.z; m.lunge = 0; m.hit = 0; m.bob = Math.random() * 6; m.anim = 1; run.team.push(m); };
  run.team[0].cls = 'knight'; run.team[0].level = 6; run.team[0].gear.shield = { q: 1, val: 10 }; D.recalc(run.team[0], run.bonus);
  add('berserker', 5, 0, { sword: 2 });
  add('peasant', 3, 2, { helmet: 1 });
  add('spearman', 7, 3, {});
  add('monk', 5, 4, {});
  __cc.jumpToFight(6);
});
let t0 = 0;
for (let i = 0; i < 400; i++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, phase: __cc.run.phase, round: __cc.run.round }));
  if (s.mode === 'fight' && s.phase !== 'intro') { if (!t0) t0 = Date.now(); if (Date.now() - t0 > 1500) break; }
  await wait(80);
}
await p.screenshot({ path: 'shots/m-mixed-' + tag + '.png' });
const info = await p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run.fightNo, team: __cc.run.team.map(m => m.cls + m.level + '@' + m.slot), mons: __cc.run.monsters.map(m => m.kind) }));
// let fight finish and time it
const start = Date.now();
let secs = null;
for (let i = 0; i < 600; i++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, secs: __cc.run.lastFightSecs }));
  if (s.mode !== 'fight') { secs = s.secs; break; }
  await wait(100);
}
console.log(JSON.stringify({ tag, info, fightSecs: secs && +secs.toFixed(1), errors: errs }));
await b.close();
