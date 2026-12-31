import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';

const URL = process.argv[2] || 'http://127.0.0.1:3087/?nosw=1&seed=42';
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

// 1. Test v0.6 -> v0.7 save migration
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  localStorage.setItem('crowncrew.save.v1', JSON.stringify({
    v: 4, crowns: 1200, best: 240, bestFight: 12, runs: 5,
    tree: { root: 1, str1: 2, hp1: 2, xp: 1, crowns: 1, fortify: 1 },
    ach: { fight8: true, fights10: true, fights15: true, fights20: true, kills50: true, kills100: true, runs3: true, boss1: true },
    travelSpeed: 2, fightSpeed: 2, muted: false, volume: 0.7,
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), null, { timeout: 15000 });

const mig = await page.evaluate(() => ({
  version: window.__cc.version,
  v: window.__cc.save.v,
  crowns: window.__cc.save.crowns,
  fortify: window.__cc.save.tree.fortify,
}));
console.log('Migration v0.6->v0.7:', JSON.stringify(mig));
assert(mig.version === 'v0.7' && mig.v === 5 && mig.crowns === 1200 && mig.fortify === 1, 'v0.6->v0.7 migration failed');

// 2. Unlock Squire, Axeman, Duelist, Bard in Skill Tree
await page.click('#btnTree');
await page.waitForTimeout(200);
await page.evaluate(() => {
  for (const id of ['squire', 'axeman', 'bard', 'duelist']) {
    window.__cc.selectTreeNode(id);
    window.__cc.buySelectedNode();
  }
});
const unlocked = await page.evaluate(() => ({
  squire: window.__cc.save.tree.squire,
  axeman: window.__cc.save.tree.axeman,
  duelist: window.__cc.save.tree.duelist,
  bard: window.__cc.save.tree.bard,
}));
console.log('Unlocked 4 new classes:', JSON.stringify(unlocked));
assert(unlocked.squire === 1 && unlocked.axeman === 1 && unlocked.duelist === 1 && unlocked.bard === 1, 'new classes failed to unlock');
await page.click('#btnTreeBack');

// 3. Start run & open Level 5 Class Picker showing all 10 classes incl. Squire, Axeman, Duelist, Bard
await page.click('#btnPlay');
await page.waitForTimeout(250);
await page.evaluate(() => {
  const { run } = window.__cc;
  run.team[0].level = 5; run.team[0].xp = 0;
  run.queue.push(run.team[0].id);
  window.__cc.jumpToFight(1);
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'fight', null, { timeout: 10000 });
await page.evaluate(() => { window.__cc.setSimScale(1); window.__cc.winFightNow(); });
await page.waitForFunction(() => window.__cc.mode === 'class', null, { timeout: 10000 });
await page.waitForTimeout(200);
// Scroll class list down so Squire, Axeman, Duelist, Bard are clearly visible in the screenshot!
await page.evaluate(() => {
  const cl = document.getElementById('classList');
  if (cl) cl.scrollTop = 260;
});
await page.waitForTimeout(150);
const classOptCount = await page.locator('#classList .class-opt').count();
console.log('Base class options in picker:', classOptCount);
assert(classOptCount === 10, 'should show 10 base classes in Lv 5 picker');
await page.screenshot({ path: SHOT_DIR + '/v07-class-picker.png' });

// Pick Squire to close class picker
await page.evaluate(() => window.__cc.chooseClass('squire'));
await page.waitForTimeout(150);

// 4. Build team with all 4 new classes promoted to Lv 15 (Aegis Knight, Butcher, Blade Master, Virtuoso) + Ranger
//    and fight new monsters (Wolf, Bandit, Cultist, Wraith) -> verify skills fire + screenshot!
await page.evaluate(() => {
  const { run, D } = window.__cc;
  run.team = [];
  const specs = [
    [0, 'aegisknight', 15],
    [1, 'butcher', 15],
    [2, 'blademaster', 15],
    [3, 'virtuoso', 15],
    [4, 'sniper', 15],
  ];
  for (const [slot, cls, lvl] of specs) {
    const m = D.makeMember(slot, lvl, run.bonus, run.relics);
    D.promote(m, cls, run.bonus, run.relics);
    run.team.push(m);
  }
  run.crew = run.team;
  window.__cc.setBiome(1); // Dark Forest
  window.__cc.jumpToFight(14); // Act 1 Dark Forest encounter with Wolves, Bandits, Cultists, Wraiths
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'fight', null, { timeout: 10000 });
await page.evaluate(() => {
  window.__cc.setSimScale(1);
  window.__cc.run.fightSpeed = 1;
  // Ensure all 4 new monsters are present for visual verification
  const sc = window.__cc.D.enemyScale(14);
  const kinds = ['wolf', 'bandit', 'cultist', 'wraith'];
  window.__cc.run.monsters = kinds.map((k, i) => {
    const m = window.__cc.D.MONSTERS[k];
    return { kind: k, hp: m.hp * sc.hp * 2, maxHp: m.hp * sc.hp * 2, atk: m.atk * sc.atk, alive: true, armoured: false, enraged: false, marked: false, snared: false, burn: 0, idx: i, ox: (i - 1.5) * 1.4, oz: i >= 2 ? -1.4 : 0, anim: 0, lunge: 0, hit: 0 };
  });
  for (const m of window.__cc.run.team) m.skillCharge = 75;
  window.__cc.run.phase = 'crew';
  window.__cc.run.phaseT = 0.34;
});
await page.waitForFunction(() => {
  const floats = [...document.querySelectorAll('.float.skill')];
  return floats.some(el => parseFloat(el.style.opacity || '0') > 0.1);
}, null, { timeout: 8000 });
await page.waitForTimeout(120);
await page.screenshot({ path: SHOT_DIR + '/v07-new-units-fight.png' });

const newSkillPopups = await page.evaluate(() => [...document.querySelectorAll('.float.skill')].filter(e => parseFloat(e.style.opacity || '0') > 0.05).map(e => e.textContent));
console.log('New class skills fired:', JSON.stringify(newSkillPopups));
assert(newSkillPopups.length >= 2, 'new class skills must fire');

// 5. Test Forest Witch Boss (Fight 20, Dark Forest) + Phase 2 summons/curse + screenshot!
await page.evaluate(() => {
  window.__cc.setBiome(1);
  window.__cc.jumpToFight(20);
  window.__cc.run.bossSwapped = true;
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'fight' && window.__cc.run.monsters.some(m => m.kind === 'boss_witch'), null, { timeout: 10000 });
await page.evaluate(() => {
  window.__cc.setSimScale(1);
  const witch = window.__cc.run.monsters.find(m => m.kind === 'boss_witch');
  witch.hp = witch.maxHp * 0.48;
  window.__cc.run.phase = 'crew';
  window.__cc.run.phaseT = 0.35;
});
await page.waitForFunction(() => {
  const witch = window.__cc.run.monsters.find(m => m.kind === 'boss_witch');
  return witch && witch.enraged;
}, null, { timeout: 8000 });
await page.waitForTimeout(250);
const witchCheck = await page.evaluate(() => ({
  bossName: window.__cc.D.MONSTERS.boss_witch.name,
  enraged: window.__cc.run.monsters.find(m => m.kind === 'boss_witch')?.enraged,
  wolvesCount: window.__cc.run.monsters.filter(m => m.kind === 'wolf').length,
  banner: document.getElementById('banner').textContent,
}));
console.log('Forest Witch Phase 2:', JSON.stringify(witchCheck));
assert(witchCheck.enraged && witchCheck.wolvesCount >= 2, 'Forest Witch Phase 2 must summon wolves');
await page.screenshot({ path: SHOT_DIR + '/v07-new-boss.png' });

// 6. Test Bone King Boss (Fight 30) + Phase 2 raises skeletons!
await page.evaluate(() => {
  window.__cc.setBiome(2);
  window.__cc.jumpToFight(30);
  window.__cc.run.bossSwapped = true;
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'fight' && window.__cc.run.monsters.some(m => m.kind === 'boss_boneking'), null, { timeout: 10000 });
await page.evaluate(() => {
  window.__cc.setSimScale(1);
  const king = window.__cc.run.monsters.find(m => m.kind === 'boss_boneking');
  king.hp = king.maxHp * 0.48;
  window.__cc.run.phase = 'crew';
  window.__cc.run.phaseT = 0.35;
});
await page.waitForFunction(() => {
  const king = window.__cc.run.monsters.find(m => m.kind === 'boss_boneking');
  return king && king.enraged;
}, null, { timeout: 8000 });
const boneCheck = await page.evaluate(() => ({
  enraged: window.__cc.run.monsters.find(m => m.kind === 'boss_boneking')?.enraged,
  skeletons: window.__cc.run.monsters.filter(m => m.kind === 'skeleton').length,
}));
console.log('Bone King Phase 2:', JSON.stringify(boneCheck));
assert(boneCheck.enraged && boneCheck.skeletons >= 2, 'Bone King Phase 2 must raise skeletons');

// 7. Run end & restart + FPS + 5-viewport mobile-fit sweep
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
console.log('ALL v0.7 PLAYWRIGHT CHECKS PASSED!');
