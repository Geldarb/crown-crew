import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 664 } });
await p.goto('http://localhost:8000/index.html?test=1&seed=9');
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1000);
await p.click('#btnPlay'); await p.waitForTimeout(400);
await p.evaluate(() => {
  const D = __cc.D, run = __cc.run;
  const add = (cls, lvl, slot) => { const m = D.makeMember(slot, lvl, run.bonus); m.cls = cls; D.recalc(m, run.bonus); m.x = run.x; m.z = run.z; m.lunge = 0; m.hit = 0; m.bob = 1; m.anim = 1; run.team.push(m); };
  run.team[0].cls = 'knight'; D.recalc(run.team[0], run.bonus);
  add('berserker', 5, 0); add('peasant', 3, 2); add('spearman', 7, 3); add('monk', 5, 4);
  __cc.jumpToFight(6);
});
for (let i = 0; i < 60; i++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, z: __cc.run.z, x: __cc.run.x, ff: __cc.run.fightFront, fx: __cc.run.fightX, team: __cc.run.team.map(m => [m.cls, +m.x.toFixed(2), +m.z.toFixed(2), m.ox, m.oz, m.slot]), mons: __cc.run.monsters.map(m => [m.kind, m.ox, m.oz]) }));
  if (i % 10 === 0 || s.mode === 'fight') console.log(JSON.stringify(s));
  if (s.mode === 'fight' && i > 30) break;
  await p.waitForTimeout(150);
}
await p.screenshot({ path: 'shots/pos.png' });
await b.close();
