import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';

const URL = process.argv[2] || 'http://127.0.0.1:3088/?nosw=1&seed=42';
const SHOT_DIR = '/workspace/crown-crew/shots';
mkdirSync(SHOT_DIR, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
}

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
});

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));

// 1. Test v0.7 -> v0.8 save migration
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  localStorage.setItem('crowncrew.save.v1', JSON.stringify({
    v: 5, crowns: 900, best: 300, bestFight: 15, runs: 10,
    tree: { root: 1, str1: 2, hp1: 2, bench: 2 },
    ach: { fight8: true, fights10: true, boss1: true },
    travelSpeed: 2, fightSpeed: 2, muted: false, volume: 0.7,
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), null, { timeout: 15000 });

const mig = await page.evaluate(() => ({
  version: window.__cc.version,
  v: window.__cc.save.v,
  crowns: window.__cc.save.crowns,
  bench: window.__cc.save.tree.bench,
  hasBestiary: typeof window.__cc.save.bestiary === 'object',
}));
console.log('Migration v0.7->v0.8:', JSON.stringify(mig));
assert(mig.version === 'v0.8' && mig.v === 6 && mig.crowns === 900 && mig.bench === 2 && mig.hasBestiary, 'v0.7->v0.8 migration failed');

// 2. Start run & test Skip-to-Fight button
await page.click('#btnPlay');
await page.waitForFunction(() => window.__cc.mode === 'run', null, { timeout: 5000 });
await page.click('#btnSkip');
await page.waitForFunction(() => window.__cc.mode === 'fight', null, { timeout: 5000 });
console.log('Skip-to-Fight OK: jumped directly to Fight 1!');

// 3. Test Elite Camp (Fight 4) + aura + payout + screenshot!
await page.evaluate(() => {
  const { run, D } = window.__cc;
  // Build a strong 4-unit team so stats & elite fight look great
  run.team = [];
  for (const [slot, cls, lvl] of [[0, 'knight', 6], [1, 'axeman', 6], [2, 'duelist', 6], [3, 'mage', 6]]) {
    const m = D.makeMember(slot, lvl, run.bonus, run.relics);
    D.promote(m, cls, run.bonus, run.relics);
    run.team.push(m);
  }
  run.crew = run.team;
  window.__cc.winFightNow();
});
await page.waitForFunction(() => window.__cc.mode === 'run', null, { timeout: 5000 });
await page.evaluate(() => {
  window.__cc.jumpToFight(4);
  window.__cc.run.eventVisited = true;
  window.__cc.skipToNextStop();
});
await page.waitForFunction(() => window.__cc.mode === 'fight' && window.__cc.run.fightNo === 4, null, { timeout: 8000 });
await page.waitForTimeout(450);

const eliteInfo = await page.evaluate(() => ({
  hudFight: document.getElementById('hudFight').textContent,
  mod: window.__cc.run.monsters[0]?.eliteMod,
  banner: document.getElementById('banner').textContent,
}));
console.log('Elite Camp:', JSON.stringify(eliteInfo));
assert(eliteInfo.hudFight.includes('☠️') && !!eliteInfo.mod, 'Fight 4 must be an Elite Camp');
await page.screenshot({ path: SHOT_DIR + '/v08-elite-fight.png' });

// Win Elite Fight -> skip to next Market Stall -> verify 3 picks (extra stall pick!)
await page.evaluate(() => window.__cc.winFightNow());
await page.waitForTimeout(200);
if (await page.evaluate(() => window.__cc.mode) === 'relic') {
  await page.click('#relicPickList .relic-card[data-i="0"]');
  await page.waitForTimeout(200);
}
await page.waitForFunction(() => window.__cc.mode === 'run', null, { timeout: 5000 });
await page.click('#btnSkip'); // Should stop at Market Stall, NOT skip past it!
await page.waitForFunction(() => window.__cc.mode === 'stall', null, { timeout: 5000 });
const eliteStall = await page.evaluate(() => ({
  title: document.getElementById('stallTitle').textContent,
  picksLeft: window.__cc.run.picksLeft,
  elitesCount: window.__cc.run.elites,
}));
console.log('Elite Loot Stall (Skip respected Stall!):', JSON.stringify(eliteStall));
assert(eliteStall.picksLeft === 3 && eliteStall.elitesCount === 1, 'Elite win should grant 3 stall picks');

// Close stall by picking 3 offers
for (let k = 0; k < 3; k++) {
  await page.click(`#stallList .card[data-i="${k}"]`);
  await page.waitForTimeout(150);
  if (await page.evaluate(() => window.__cc.mode) === 'pick') {
    await page.click('#pickList .pick:not([disabled])');
    await page.waitForTimeout(150);
  }
}

// 4. Test all 6 Random Road Events + screenshot of Wounded Knight!
await page.evaluate(() => window.__cc.openRoadEvent('knight'));
await page.waitForTimeout(200);
assert(await page.locator('#evChoices .ev-choice').count() === 3, 'Event should have 3 choices');
await page.screenshot({ path: SHOT_DIR + '/v08-event.png' });
await page.click('#evChoices .ev-choice[data-i="0"]'); // Recruit Knight!
await page.waitForTimeout(200);

for (const id of ['merchant', 'shrine', 'tavern', 'well', 'peddler']) {
  await page.evaluate((eid) => window.__cc.openRoadEvent(eid), id);
  await page.waitForTimeout(100);
  await page.click('#evChoices .ev-choice[data-i="1"]');
  await page.waitForTimeout(100);
}
console.log('All 6 Road Events tested cleanly! Team size:', await page.evaluate(() => window.__cc.run.team.length));

// 5. Trigger Run End -> verify Post-Run Stats Screen (#endStats) + screenshot!
await page.evaluate(() => {
  window.__cc.run.lastKiller = 'Dire Wolf';
  window.__cc.killCrew();
});
await page.waitForFunction(() => window.__cc.mode === 'end', null, { timeout: 5000 });
await page.waitForTimeout(600);
const statsText = await page.textContent('#endStats');
console.log('Post-run stats:', statsText.slice(0, 140));
assert(statsText.includes('MVP:') && statsText.includes('Dire Wolf') && statsText.includes('Elites:'), 'Post-run stats must show MVP, cause of death & elites');
await page.screenshot({ path: SHOT_DIR + '/v08-stats.png' });

// 6. Test Bestiary persistence across reload + screenshot!
await page.click('#btnEndMenu');
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), null, { timeout: 15000 });
await page.click('#btnBestiary');
await page.waitForTimeout(250);
const bestCheck = await page.evaluate(() => ({
  total: document.querySelectorAll('#bestiaryList .best-card').length,
  seen: document.querySelectorAll('#bestiaryList .best-card:not(.unseen)').length,
  unseen: document.querySelectorAll('#bestiaryList .best-card.unseen').length,
}));
console.log('Bestiary persisted:', JSON.stringify(bestCheck));
assert(bestCheck.total === 10 && bestCheck.seen >= 1 && bestCheck.unseen >= 1, 'Bestiary must show seen & unseen silhouettes');
await page.screenshot({ path: SHOT_DIR + '/v08-bestiary.png' });
await page.click('#btnBestiaryBack');

// 7. Restart run + FPS + 5-viewport mobile-fit sweep
await page.click('#btnPlay');
await page.waitForFunction(() => window.__cc.mode === 'run', null, { timeout: 5000 });
const fps = await page.evaluate(() => window.__cc.perf.fps);

for (const [w, h] of [[390, 844], [390, 664], [360, 640], [844, 340], [1280, 800]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(120);
  const ov = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight,
  }));
  assert(ov.sw <= ov.cw + 1 && ov.sh <= ov.ch + 1, `overflow at ${w}x${h}: ${JSON.stringify(ov)}`);
}

await browser.close();
console.log('FPS sample:', fps, '| Errors:', errors.length);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('ALL v0.8 PLAYWRIGHT CHECKS PASSED!');
