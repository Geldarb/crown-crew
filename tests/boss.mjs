import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const url = process.argv[2] || 'http://localhost:8123/index.html?test=1&seed=3';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + e.stack));
await p.goto(url);
await p.waitForTimeout(1200);
await p.click('#btnPlay');
await p.evaluate(() => { __cc.addCrewUnits('knight', 8); __cc.addCrewUnits('peasant', 30); __cc.jumpToFight(10); });
const st = () => p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run?.fightNo, crew: __cc.crewAlive(), mons: __cc.run?.monsters.map(m => m.kind + ':' + Math.round(m.hp) + (m.enraged ? 'E' : '') + (m.alive ? '' : 'x')).join(','), bossHp: Math.round(__cc.run?.monsters.find(m => m.kind==='boss')?.hp || 0), dist: Math.round(__cc.run?.dist||0), fps: +__cc.perf.fps.toFixed(1), cards: document.getElementById('cardsSub').textContent }));
let shot = false, t0 = null;
for (let i = 0; i < 120; i++) {
  const s = await st();
  console.log(i, JSON.stringify(s));
  if (s.mode === 'fight' && !shot) { await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/boss.png' }); shot = true; }
  if (s.mode === 'cards') { await p.screenshot({ path: 'shots/bosscards.png' }); await p.evaluate(() => { __cc.pickCard(0); __cc.pickCard(1); }); await p.waitForTimeout(800); await p.screenshot({ path: 'shots/forest.png' }); break; }
  if (s.mode === 'end') { await p.screenshot({ path: 'shots/end.png' }); break; }
  await p.waitForTimeout(500);
}
console.log('after', JSON.stringify(await st()));
console.log('errors', errs);
await b.close();
