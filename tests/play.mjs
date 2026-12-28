import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const url = process.argv[2] || 'http://localhost:8123/index.html?test=1&seed=7';
const W = +(process.argv[3] || 390), H = +(process.argv[4] || 664);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' ' + e.stack));
await p.goto(url);
await p.waitForTimeout(1500);
const st = () => p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run?.fightNo, crew: __cc.crewAlive(), mons: __cc.aliveMonsters(), dist: Math.round(__cc.run?.dist||0), x: +(__cc.run?.x||0).toFixed(2), stalls: __cc.run?.stalls.map(s => [s.kind, Math.round(s.dist), s.x, s.taken]), atk: __cc.run?.atkBuff, shield: __cc.run?.shield, fps: +__cc.perf.fps.toFixed(1) }));
await p.click('#btnPlay');
// steering test
await p.mouse.move(200, 400); await p.mouse.down(); await p.mouse.move(300, 400, { steps: 8 }); await p.mouse.up();
await p.waitForTimeout(500);
console.log('after drag right', JSON.stringify(await st()));
await p.mouse.move(300, 400); await p.mouse.down(); await p.mouse.move(80, 400, { steps: 8 }); await p.mouse.up();
await p.waitForTimeout(500);
console.log('after drag left', JSON.stringify(await st()));
let shotFight = false, shotCards = false, last = '';
for (let i = 0; i < 240; i++) {
  const s = await st();
  const key = s.mode + s.fight + s.crew;
  if (key !== last) { console.log(i, JSON.stringify(s)); last = key; }
  if (s.mode === 'fight' && !shotFight) { await p.waitForTimeout(900); await p.screenshot({ path: 'shots/fight.png' }); shotFight = true; }
  if (s.mode === 'cards') { if (!shotCards) { await p.screenshot({ path: 'shots/cards.png' }); shotCards = true; } await p.evaluate(() => __cc.pickCard(0)); }
  if (s.mode === 'end') break;
  if (s.fight >= 4 && s.mode === 'run') break;
  await p.waitForTimeout(500);
}
console.log('final', JSON.stringify(await st()));
console.log('errors', errs);
await b.close();
