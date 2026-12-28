import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8123/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(base + (base.includes('?') ? '&' : '?') + 'test=1&seed=3');
await p.waitForTimeout(1000);
await p.click('#btnPlay');
await p.evaluate(() => { __cc.addCrewUnits('knight', 25); __cc.addCrewUnits('peasant', 60); __cc.jumpToFight(10); });
let enraged = false, res = {};
for (let i = 0; i < 200; i++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, crew: __cc.crewAlive(), boss: __cc.run.monsters.find(m => m.kind === 'boss'), biome: __cc.scene.background.getHexString() }));
  if (s.boss && s.boss.enraged) enraged = true;
  if (s.mode === 'fight' && !res.shot) { await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/boss2.png' }); res.shot = true; }
  if (s.mode === 'cards') {
    res.cards = await p.evaluate(() => document.getElementById('cardsSub').textContent);
    res.crewBefore = s.crew;
    await p.screenshot({ path: 'shots/bosscards.png' });
    await p.evaluate(() => { __cc.pickCard(0); });
    await p.waitForTimeout(200);
    res.modeAfterOne = await p.evaluate(() => __cc.mode);
    await p.evaluate(() => { __cc.pickCard(1); });
    await p.waitForTimeout(1200);
    res.after = await p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run.fightNo, crew: __cc.crewAlive(), biome: __cc.scene.background.getHexString(), ach: __cc.save.ach, banner: document.getElementById('banner').textContent }));
    await p.screenshot({ path: 'shots/forest.png' });
    break;
  }
  if (s.mode === 'end') { res.end = true; break; }
  await p.waitForTimeout(300);
}
res.enraged = enraged; res.errors = errs;
console.log(JSON.stringify(res));
await b.close();
