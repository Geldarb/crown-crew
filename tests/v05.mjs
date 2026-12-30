import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';

const URL = process.argv[2] || 'http://127.0.0.1:3085/?nosw=1&seed=42';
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

// 1. Test v0.4 -> v0.5 save migration first
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  localStorage.setItem('crowncrew.save.v1', JSON.stringify({
    v: 2, crowns: 500, best: 120, bestFight: 7, runs: 5,
    tree: { root: 1, hp1: 2, dead_old_node: 2 },
    ach: { fight8: true, fights20: true, kills100: true },
    speed: 2, muted: false, volume: 0.7,
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 15000 });

const mig = await page.evaluate(() => ({
  version: window.__cc.version,
  v: window.__cc.save.v,
  crowns: window.__cc.save.crowns,
  fightSpeed: window.__cc.save.fightSpeed,
  travelSpeed: window.__cc.save.travelSpeed,
  hasOld: 'dead_old_node' in window.__cc.save.tree,
  hp1: window.__cc.save.tree.hp1,
}));
console.log('Migration check:', JSON.stringify(mig));
assert(mig.version === 'v0.5', 'version should be v0.5');
assert(mig.v === 3, 'save version should be 3');
assert(mig.fightSpeed === 2, 'v0.4 speed should migrate to fightSpeed');
assert(mig.crowns > 500, 'removed node should refund crowns');
assert(!mig.hasOld && mig.hp1 === 2, 'valid nodes kept, old removed');

// Unlock Ranger, Mage, Bench, RelicLuck in Skill Tree via UI + helper
await page.click('#btnTree');
await page.waitForTimeout(200);
await page.evaluate(() => {
  window.__cc.save.crowns = 2000;
  for (const id of ['str1', 'hp1', 'xp', 'stall', 'crowns', 'veteran', 'quality', 'companion', 'bench', 'relicLuck', 'ranger', 'mage']) {
    window.__cc.selectTreeNode(id);
    window.__cc.buySelectedNode();
  }
});
const unlocked = await page.evaluate(() => ({
  ranger: window.__cc.save.tree.ranger,
  mage: window.__cc.save.tree.mage,
  bench: window.__cc.save.tree.bench,
  relicLuck: window.__cc.save.tree.relicLuck,
}));
console.log('Skill tree unlocked:', JSON.stringify(unlocked));
assert(unlocked.ranger === 1 && unlocked.mage === 1 && unlocked.bench === 1 && unlocked.relicLuck === 1, 'tree unlocks failed');
await page.click('#btnTreeBack');

// 2. Start run & test auto-walk + dual speed buttons
await page.click('#btnPlay');
await page.waitForTimeout(450);
const d1 = await page.evaluate(() => window.__cc.run.dist);
await page.waitForTimeout(450);
const d2 = await page.evaluate(() => window.__cc.run.dist);
assert(d2 > d1 + 1, 'crew should auto-walk forward: ' + d1 + ' -> ' + d2);

await page.click('#btnTravelSpeed');
await page.click('#btnFightSpeed');
const speeds = await page.evaluate(() => ({
  travel: window.__cc.run.travelSpeed,
  fight: window.__cc.run.fightSpeed,
  savedTravel: window.__cc.save.travelSpeed,
  savedFight: window.__cc.save.fightSpeed,
}));
console.log('Speeds:', JSON.stringify(speeds));
assert(speeds.travel === 2 && speeds.savedTravel === 2, 'travel speed should toggle & save');
assert(speeds.fight === 4 && speeds.savedFight === 4, 'fight speed should toggle & save');

// 3. Let Fight 1 start & win -> walk to Market Stall (pick 2 of 4)
await page.evaluate(() => window.__cc.setSimScale(4));
await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 10000 });
await page.evaluate(() => window.__cc.winFightNow());
await page.waitForFunction(() => window.__cc.mode === 'stall', { timeout: 10000 });
await page.evaluate(() => window.__cc.setSimScale(1));
await page.waitForTimeout(300);

const stallInfo = await page.evaluate(() => ({
  offers: window.__cc.run.offers.length,
  picksLeft: window.__cc.run.picksLeft,
}));
console.log('Market Stall:', JSON.stringify(stallInfo));
assert(stallInfo.offers === 4 && stallInfo.picksLeft === 2, 'stall should offer 4, pick 2');
await page.screenshot({ path: SHOT_DIR + '/v05-stall.png' });

// Pick 2 offers at the stall
for (let k = 0; k < 2; k++) {
  await page.click(`#stallList .card[data-i="${k}"]`);
  await page.waitForTimeout(200);
  const m = await page.evaluate(() => window.__cc.mode);
  if (m === 'pick') {
    await page.click('#pickList .pick:not([disabled])');
    await page.waitForTimeout(200);
  }
}
const afterStall = await page.evaluate(() => window.__cc.mode);
console.log('After picking 2 stall offers, mode:', afterStall);
assert(afterStall === 'run' || afterStall === 'class', 'stall should finish after 2 picks');

// 4. Test Lv 5 / 10 / 15 class tree picks incl. Ranger & Mage
await page.evaluate(() => {
  const { run, D } = window.__cc;
  // Build a 4-unit team + 1 bench unit
  while (run.team.length < 4) {
    const slot = [0, 1, 2, 3, 4].find(s => !run.team.some(x => x.slot === s));
    const m = D.makeMember(slot, 1, run.bonus, run.relics);
    run.team.push(m);
  }
  // Level up slot 3 to Lv 5 to pick Ranger
  run.team[3].level = 5; run.team[3].xp = 0;
  run.queue.push(run.team[3].id);
});
// Trigger class modal via winFight or directly via openClass
await page.evaluate(() => {
  window.__cc.jumpToFight(2);
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 10000 });
await page.evaluate(() => { window.__cc.setSimScale(1); window.__cc.winFightNow(); });
await page.waitForFunction(() => window.__cc.mode === 'class', { timeout: 10000 });
await page.waitForTimeout(250);
await page.screenshot({ path: SHOT_DIR + '/v05-class-tree.png' });

// Pick Ranger -> then test Lv 10 Marksman -> Lv 15 Sniper, and also promote another to Mage -> Pyromancer -> Inferno Lord
await page.evaluate(() => {
  window.__cc.chooseClass('ranger');
  const { run, D } = window.__cc;
  const rngUnit = run.team.find(m => m.cls === 'ranger');
  assert = (c, m) => { if (!c) throw new Error(m); };
  assert(rngUnit, 'should have ranger');
  // Promote Ranger -> Marksman -> Sniper
  rngUnit.level = 10; D.promote(rngUnit, 'marksman', run.bonus, run.relics);
  rngUnit.level = 15; D.promote(rngUnit, 'sniper', run.bonus, run.relics);
  // Promote slot 4 to Mage -> Pyromancer -> Inferno Lord
  const mage = D.makeMember(4, 5, run.bonus, run.relics);
  D.promote(mage, 'mage', run.bonus, run.relics);
  mage.level = 10; D.promote(mage, 'pyromancer', run.bonus, run.relics);
  mage.level = 15; D.promote(mage, 'infernolord', run.bonus, run.relics);
  run.team.push(mage);
  // Promote front units to Knight & Spearman
  run.team[0].level = 5; D.promote(run.team[0], 'knight', run.bonus, run.relics);
  run.team[1].level = 5; D.promote(run.team[1], 'spearman', run.bonus, run.relics);
  // Add a bench unit
  run.bench.push(D.makeMember(-1, 3, run.bonus, run.relics));
});

const classesCheck = await page.evaluate(() => window.__cc.run.team.map(m => m.cls));
console.log('Team classes:', classesCheck.join(', '));
assert(classesCheck.includes('sniper') && classesCheck.includes('infernolord'), 'Lv15 Ranger & Mage classes should be active');

// 5. Fight with Ranger & Mage (screenshot mid-fight!)
await page.evaluate(() => { window.__cc.jumpToFight(3); window.__cc.setSimScale(4); });
await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 10000 });
await page.evaluate(() => window.__cc.setSimScale(1));
await page.waitForTimeout(500);
await page.screenshot({ path: SHOT_DIR + '/v05-fight-ranger-mage.png' });

// 6. Test Bench swap & Dismiss in Formation screen
await page.evaluate(() => window.__cc.openFormation('run'));
await page.waitForTimeout(200);
const beforeSwap = await page.evaluate(() => ({
  teamLen: window.__cc.run.team.length,
  benchLen: window.__cc.run.bench.length,
  benchId: window.__cc.run.bench[0].id,
}));
await page.click('#formGrid .slot[data-slot="2"]');
await page.click('#formGrid .slot[data-bench="0"]');
const afterSwap = await page.evaluate(() => ({
  teamHasOldBench: window.__cc.run.team.some(m => m.id === window.__cc.run.team.find(x => x.slot === 2)?.id),
  slot2Id: window.__cc.run.team.find(x => x.slot === 2)?.id,
}));
assert(afterSwap.slot2Id === beforeSwap.benchId, 'bench unit should swap into slot 2');
// Dismiss bench unit
await page.click('#formGrid .slot[data-bench="0"]');
await page.click('#btnFormDismiss');
const afterDismiss = await page.evaluate(() => window.__cc.run.bench.length);
assert(afterDismiss === 0, 'dismiss should remove selected unit');
await page.click('#btnFormDone');

// Put a bench unit back so pre-boss swap triggers at Fight 10
await page.evaluate(() => {
  const { run, D } = window.__cc;
  run.bench.push(D.makeMember(-1, 4, run.bonus, run.relics));
  window.__cc.jumpToFight(10);
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'form', { timeout: 10000 });
const preBossTitle = await page.textContent('#formTitle');
console.log('Pre-boss swap prompt:', preBossTitle);
assert(preBossTitle.includes('Boss Ahead'), 'pre-boss swap should open before Fight 10');
await page.click('#btnFormDone');
await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 10000 });
await page.evaluate(() => { window.__cc.setSimScale(1); window.__cc.winFightNow(); });

// 7. Boss Relic Pick (1 of 3) + Owned Relics HUD
await page.waitForFunction(() => window.__cc.mode === 'relic', { timeout: 10000 });
await page.waitForTimeout(250);
const relicCount = await page.locator('#relicPickList .relic-card').count();
assert(relicCount === 3, 'boss should offer 3 relics');
await page.screenshot({ path: SHOT_DIR + '/v05-relic-pick.png' });
await page.click('#relicPickList .relic-card[data-i="0"]');
await page.waitForTimeout(250);

const hudRelics = await page.evaluate(() => ({
  owned: window.__cc.run.relics.length,
  btnHidden: document.getElementById('btnRelics').classList.contains('hidden'),
  btnText: document.getElementById('btnRelics').textContent,
}));
console.log('Owned relics HUD:', JSON.stringify(hudRelics));
assert(hudRelics.owned === 1 && !hudRelics.btnHidden, 'owned relic should show in HUD');
await page.click('#btnRelics');
await page.waitForTimeout(150);
assert(await page.locator('#ownedRelicsList .relic-card').count() === 1, 'relics modal should list owned relic');
await page.click('#btnRelicsBack');

// 8. Run end & restart + FPS check
const fps = await page.evaluate(() => window.__cc.perf.fps);
await page.evaluate(() => window.__cc.killCrew());
await page.waitForFunction(() => window.__cc.mode === 'end', { timeout: 5000 });
await page.waitForTimeout(300);
await page.click('#btnAgain');
await page.waitForFunction(() => window.__cc.mode === 'run', { timeout: 5000 });

// 9. Mobile-fit viewport sweep
const viewports = [
  [390, 844], [390, 664], [360, 640], [844, 340], [1280, 800],
];
for (const [w, h] of viewports) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(150);
  const ov = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    ch: document.documentElement.clientHeight,
  }));
  assert(ov.sw <= ov.cw + 1 && ov.sh <= ov.ch + 1, `overflow at ${w}x${h}: ${JSON.stringify(ov)}`);
}

await browser.close();
console.log('FPS sample:', fps, '| Errors:', errors.length);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('ALL v0.5 PLAYWRIGHT CHECKS PASSED!');
