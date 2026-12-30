import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';

const URL = process.argv[2] || 'http://127.0.0.1:3086/?nosw=1&seed=42';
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

// 1. Test v0.5 -> v0.6 save migration
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => {
  localStorage.setItem('crowncrew.save.v1', JSON.stringify({
    v: 3, crowns: 600, best: 180, bestFight: 9, runs: 8,
    tree: { root: 1, str1: 2, hp1: 2, stall: 1, crowns: 1, xp: 1, veteran: 1 },
    ach: { fight8: true, fights20: true, kills100: true, boss1: true },
    travelSpeed: 2, fightSpeed: 2, muted: false, volume: 0.7,
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 15000 });

const mig = await page.evaluate(() => ({
  version: window.__cc.version,
  v: window.__cc.save.v,
  crowns: window.__cc.save.crowns,
  travelSpeed: window.__cc.save.travelSpeed,
  fightSpeed: window.__cc.save.fightSpeed,
  stall: window.__cc.save.tree.stall,
  plural: window.__cc.D.classPlural('spearman'),
}));
console.log('Migration v0.5->v0.6:', JSON.stringify(mig));
assert(mig.version === 'v0.6', 'version must be v0.6');
assert(mig.v === 4, 'save version must be 4');
assert(mig.crowns === 600 && mig.stall === 1 && mig.travelSpeed === 2 && mig.fightSpeed === 2, 'v0.5 save fields must persist');
assert(mig.plural === 'Spearmen', 'Spearman plural must be Spearmen');

// 2. Open Skill Tree, buy all 5 new v0.6 upgrades, take screenshot
await page.click('#btnTree');
await page.waitForTimeout(200);
await page.evaluate(() => {
  window.__cc.save.crowns = 3000;
  for (const id of ['haggler', 'fortify', 'bossslayer', 'warchest', 'secondwind']) {
    window.__cc.selectTreeNode(id);
    window.__cc.buySelectedNode();
  }
  window.__cc.selectTreeNode('warchest');
});
await page.waitForTimeout(250);
// Scroll tree slightly so rows 2-6 (with all 5 new nodes) are clearly visible
await page.evaluate(() => {
  const sc = document.querySelector('.tree-scroll');
  if (sc) sc.scrollTop = 180;
});
await page.waitForTimeout(150);
await page.screenshot({ path: SHOT_DIR + '/v06-skill-tree.png' });

const newNodes = await page.evaluate(() => ({
  haggler: window.__cc.save.tree.haggler,
  fortify: window.__cc.save.tree.fortify,
  bossslayer: window.__cc.save.tree.bossslayer,
  warchest: window.__cc.save.tree.warchest,
  secondwind: window.__cc.save.tree.secondwind,
  tipText: document.getElementById('tipEffect')?.textContent,
}));
console.log('New v0.6 tree nodes:', JSON.stringify(newNodes));
assert(newNodes.haggler === 1 && newNodes.fortify === 1 && newNodes.bossslayer === 1 && newNodes.warchest === 1 && newNodes.secondwind === 1, 'all 5 new nodes must be buyable');
await page.click('#btnTreeBack');

// 3. Start run -> War Chest opens immediately with 5 offers (Haggler) & 1 free pick!
await page.click('#btnPlay');
await page.waitForFunction(() => window.__cc.mode === 'stall', { timeout: 5000 });
const wcInfo = await page.evaluate(() => ({
  title: document.getElementById('stallTitle').textContent,
  offers: window.__cc.run.offers.length,
  picksLeft: window.__cc.run.picksLeft,
}));
console.log('War Chest + Haggler:', JSON.stringify(wcInfo));
assert(wcInfo.title.includes('War Chest'), 'War Chest should open at run start');
assert(wcInfo.offers === 5, 'Haggler should show 5 offers');
assert(wcInfo.picksLeft === 1, 'War Chest should give 1 free pick');

// Pick 1 offer from War Chest -> run starts!
await page.click('#stallList .card[data-i="0"]');
await page.waitForTimeout(200);
if (await page.evaluate(() => window.__cc.mode) === 'pick') {
  await page.click('#pickList .pick:not([disabled])');
  await page.waitForTimeout(200);
}
assert(await page.evaluate(() => window.__cc.mode) === 'run', 'run should resume after War Chest');

// 4. Test Unit Skills firing mid-fight (including promoted classes) + skill bars + screenshot
await page.evaluate(() => {
  const { run, D } = window.__cc;
  run.team = [];
  const specs = [
    [0, 'templar', 15],
    [1, 'berserker', 5],
    [2, 'dragoon', 15],
    [3, 'sniper', 15],
    [4, 'frostmage', 10],
  ];
  for (const [slot, cls, lvl] of specs) {
    const m = D.makeMember(slot, lvl, run.bonus, run.relics);
    D.promote(m, cls, run.bonus, run.relics);
    m.skillCharge = 75; // Fires on the very first turn!
    run.team.push(m);
  }
  run.crew = run.team;
  window.__cc.jumpToFight(10);
  window.__cc.run.bossSwapped = true;
  window.__cc.setSimScale(4);
});
await page.waitForFunction(() => window.__cc.mode === 'fight', null, { timeout: 10000 });
await page.evaluate(() => {
  window.__cc.setSimScale(1);
  window.__cc.run.fightSpeed = 1;
  for (const m of window.__cc.run.team) m.skillCharge = 75;
  window.__cc.run.phase = 'crew';
  window.__cc.run.phaseT = 0.30;
});
// Wait for crew turn to fire skills!
await page.waitForFunction(() => {
  const floats = [...document.querySelectorAll('.float.skill')];
  return floats.some(el => parseFloat(el.style.opacity || '0') > 0.1 && el.textContent.trim().length > 0);
}, null, { timeout: 8000 });
await page.waitForTimeout(120);
await page.screenshot({ path: SHOT_DIR + '/v06-skill-firing.png' });

const skillCheck = await page.evaluate(() => ({
  popups: [...document.querySelectorAll('.float.skill')].filter(e => e.style.opacity !== '0').map(e => e.textContent),
  barsCount: document.querySelectorAll('#roster .rc .sk').length,
  chargesAfter: window.__cc.run.team.map(m => m.skillCharge),
}));
console.log('Skill fire check:', JSON.stringify(skillCheck));
assert(skillCheck.popups.length >= 1, 'at least one skill popup should show');
assert(skillCheck.barsCount === 5, 'all 5 roster cards should have skill bars');

// 5. Test Second Wind revive (1st unit to die revives at 30% HP)
const swCheck = await page.evaluate(() => {
  const { run, D } = window.__cc;
  const target = run.team[0];
  target.hp = 5;
  run.shield = 0;
  const ev = [];
  const died = D.damageMember(run, target, 999, ev, null);
  return { died, alive: target.alive, hp: target.hp, maxHp: target.maxHp, used: run.secondWindUsed, hasReviveEv: ev.some(e => e.type === 'revive') };
});
console.log('Second Wind check:', JSON.stringify(swCheck));
assert(!swCheck.died && swCheck.alive && swCheck.used && swCheck.hasReviveEv, 'Second Wind must revive first fallen unit at 30% HP');
assert(Math.abs(swCheck.hp / swCheck.maxHp - 0.30) < 0.05, 'Second Wind HP should be ~30%');

// 6. Test Formation tooltip shows unit skill
await page.evaluate(() => window.__cc.openFormation('run'));
await page.waitForTimeout(150);
await page.click('#formGrid .slot[data-slot="0"]');
const formTip = await page.textContent('#formTip');
console.log('Formation skill tooltip:', formTip);
assert(formTip.includes('Holy Smite'), 'formation tooltip must show promoted unit skill');
await page.click('#btnFormDone');

// 7. Test run end & restart + FPS
const fps = await page.evaluate(() => window.__cc.perf.fps);
await page.evaluate(() => window.__cc.killCrew());
await page.waitForFunction(() => window.__cc.mode === 'end', { timeout: 5000 });
await page.click('#btnAgain');
await page.waitForFunction(() => window.__cc.mode === 'stall' || window.__cc.mode === 'run', { timeout: 5000 });

// 8. Mobile-fit viewport sweep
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
console.log('ALL v0.6 PLAYWRIGHT CHECKS PASSED!');
