import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';

const URL = process.argv[2] || 'http://127.0.0.1:3089/?nosw=1&seed=42';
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

// 1. Test v0.8 -> v0.9 save migration
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  localStorage.setItem('crowncrew.save.v1', JSON.stringify({
    v: 6, crowns: 2000, best: 350, bestFight: 18, runs: 12,
    tree: { root: 1, str1: 2, hp1: 2, crowns: 1, stall: 1, quality: 1, xp: 1, veteran: 1, bench: 1 },
    ach: { fight8: true, fights10: true, boss1: true },
    bestiary: { goblin: { seen: true, kills: 25 } },
    travelSpeed: 2, fightSpeed: 2, muted: false, volume: 0.7,
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), null, { timeout: 15000 });

const mig = await page.evaluate(() => ({
  version: window.__cc.version,
  v: window.__cc.save.v,
  crowns: window.__cc.save.crowns,
  quality: window.__cc.save.tree.quality,
  goblinKills: window.__cc.save.bestiary?.goblin?.kills,
  hasMastery: typeof window.__cc.save.mastery === 'object',
}));
console.log('Migration v0.8->v0.9:', JSON.stringify(mig));
assert(mig.version === 'v0.9' && mig.v === 7 && mig.crowns === 2000 && mig.quality === 1 && mig.goblinKills === 25 && mig.hasMastery, 'v0.8->v0.9 migration failed');

// 2. Test 5-Branch Skill Tree, Elite Hunter & Keystones + screenshot!
await page.click('#btnTree');
await page.waitForTimeout(200);
const branchCount = await page.locator('#branchTabs .btab').count();
assert(branchCount === 5, 'Should have 5 themed branch tabs');

await page.evaluate(() => {
  for (const id of ['elitehunter', 'ks_fortune', 'bossslayer', 'str2', 'ks_might']) {
    window.__cc.selectTreeNode(id);
    window.__cc.buySelectedNode();
  }
  window.__cc.setTreeBranch('fortune');
  window.__cc.selectTreeNode('ks_fortune');
});
await page.waitForTimeout(250);
await page.screenshot({ path: SHOT_DIR + '/v09-skill-tree-branches.png' });

const ksCheck = await page.evaluate(() => ({
  elitehunter: window.__cc.save.tree.elitehunter,
  ks_fortune: window.__cc.save.tree.ks_fortune,
  ks_might: window.__cc.save.tree.ks_might,
}));
console.log('Keystones & Elite Hunter:', JSON.stringify(ksCheck));
assert(ksCheck.elitehunter === 1 && ksCheck.ks_fortune === 1 && ksCheck.ks_might === 1, 'Elite Hunter & keystones must buy cleanly');

// 3. Test Class Mastery Tab (10 classes, XP earned + rank purchase + screenshot!)
await page.evaluate(() => {
  window.__cc.save.mastery = {
    knight: { xp: 75, rank: 1 },
    spearman: { xp: 35, rank: 0 },
    ranger: { xp: 120, rank: 2 },
    mage: { xp: 60, rank: 1 },
  };
  window.__cc.setProgTab('mastery');
});
await page.waitForTimeout(200);
const mastCount = await page.locator('#masteryPanel .mast-card').count();
assert(mastCount === 10, 'Mastery tab must list all 10 base classes');
// Buy Rank 1 on Spearman via the UI button!
await page.click('#masteryPanel .mast-btn[data-cls="spearman"]');
await page.waitForTimeout(200);
const spearRank = await page.evaluate(() => window.__cc.save.mastery.spearman.rank);
console.log('Mastery cards:', mastCount, '| Spearman rank after buy:', spearRank);
assert(spearRank === 1, 'Spearman mastery rank should upgrade to 1');
await page.screenshot({ path: SHOT_DIR + '/v09-mastery-tab.png' });
await page.click('#btnTreeBack');

// 4. Test Equipment Scaling (5 tiers x 4 rarities + affixes) + Elite Hunter Loot + Mastery XP gain in fight!
await page.click('#btnPlay');
await page.waitForTimeout(200);
await page.evaluate(() => {
  const { run, D } = window.__cc;
  // Promote starter to Knight so Knight earns Mastery XP on win
  run.team[0].level = 5;
  D.promote(run.team[0], 'knight', run.bonus, run.relics);
  run.fightNo = 20;
  run.eliteStallBonus = true; // Simulate post-Elite Hunter stall
  // Open stall & populate 4 colour-coded rarity gear offers across tiers so Bradley sees Common/Rare/Epic/Legendary!
  window.__cc.openMarketStall(2, '☠️ Elite Loot Stall');
  const rng = D.mulberry32(123);
  run.offers = [
    D.rollGear(26, 2, rng, 3), // Mythril Legendary
    D.rollGear(19, 1, rng, 2), // Gold Epic
    D.rollGear(12, 1, rng, 1), // Steel Rare
    D.rollGear(6,  0, rng, 0), // Iron Common
  ];
  // Re-render stall list via opening with those offers
  const list = document.getElementById('stallList');
  list.innerHTML = '';
  run.offers.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'card ' + o.cls;
    b.dataset.i = i;
    b.innerHTML = `<div class="ico">${o.ico}</div><div class="amt">${o.title}</div><div class="sub2">${o.sub}</div>`;
    b.addEventListener('click', () => window.__cc.pickOffer(i));
    list.appendChild(b);
  });
});
await page.waitForTimeout(250);
const gearOffers = await page.evaluate(() => window.__cc.run.offers.map(o => o.title + ' [' + o.rarity + '] ' + o.sub));
console.log('Gear offers:', JSON.stringify(gearOffers));
assert(gearOffers[0].includes('Mythril') && gearOffers[0].includes('legendary'), 'Mythril Legendary gear must roll cleanly');
await page.screenshot({ path: SHOT_DIR + '/v09-gear-rarities.png' });

// Pick all remaining offers in the Royal Treasury stall (proving +1 stall pick works!)
const picksTotal = await page.evaluate(() => window.__cc.run.picksLeft);
console.log('Royal Treasury stall picks:', picksTotal);
assert(picksTotal >= 3, 'Royal Treasury must grant +1 stall pick');
for (let k = 0; k < picksTotal; k++) {
  await page.click(`#stallList .card[data-i="${k}"]`);
  await page.waitForTimeout(150);
  if (await page.evaluate(() => window.__cc.mode) === 'pick') {
    await page.click('#pickList .pick:not([disabled])');
    await page.waitForTimeout(150);
  }
}

// Verify Mastery XP increases on winning a fight!
const xpBefore = await page.evaluate(() => window.__cc.save.mastery.knight.xp);
await page.evaluate(() => {
  window.__cc.jumpToFight(1);
  window.__cc.run.eventVisited = true;
  window.__cc.run.marketVisited = true;
  window.__cc.skipToNextStop();
});
await page.waitForFunction(() => window.__cc.mode === 'fight', null, { timeout: 6000 });
await page.evaluate(() => window.__cc.winFightNow());
await page.waitForTimeout(200);
const xpAfter = await page.evaluate(() => window.__cc.save.mastery.knight.xp);
console.log('Knight Mastery XP:', xpBefore, '->', xpAfter);
assert(xpAfter > xpBefore, 'Knight Mastery XP must increase after winning a fight');

// 5. Run end & restart + FPS + 5-viewport mobile-fit sweep
const fps = await page.evaluate(() => window.__cc.perf.fps);
await page.evaluate(() => window.__cc.killCrew());
await page.waitForFunction(() => window.__cc.mode === 'end', null, { timeout: 5000 });
await page.click('#btnAgain');
await page.waitForFunction(() => window.__cc.mode === 'run' || window.__cc.mode === 'stall', null, { timeout: 5000 });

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
console.log('ALL v0.9 PLAYWRIGHT CHECKS PASSED!');
