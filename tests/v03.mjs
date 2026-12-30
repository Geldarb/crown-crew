
import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const base = process.argv[2] || 'http://localhost:8011/';
const tag = base.includes('onrender') ? 'live' : 'local';
fs.mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const results = { tag, errs: [] };

// 1. Main phone test at 390x844
{
  const W = 390, H = 844;
  const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error') results.errs.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => results.errs.push('PAGEERROR: ' + e.message));

  const sep = base.includes('?') ? '&' : '?';
  await page.goto(base + sep + 'nosw=1&seed=11', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 20000 });
  await page.waitForTimeout(800);

  results.version = await page.evaluate(() => window.__cc.version);
  results.modelsReady = await page.evaluate(() => window.__cc.modelsReady());
  await page.screenshot({ path: `shots/v03-menu-${tag}-390x844.png` });

  // Credits check
  await page.click('#btnCredits');
  await page.waitForTimeout(200);
  results.creditsHasKayKit = await page.evaluate(() => document.getElementById('screen-credits').innerText.includes('Kay Lousberg') && document.getElementById('screen-credits').innerText.includes('CC0'));
  await page.click('#btnCreditsBack');
  await page.waitForTimeout(150);

  // Skill tree tooltip test
  await page.evaluate(() => { window.__cc.save.crowns = 50; });
  await page.click('#btnTree');
  await page.waitForTimeout(250);
  // Tap str1 (locked) -> verify tooltip shows requirement
  await page.click('.node[data-id="str1"]');
  await page.waitForTimeout(150);
  const tipLocked = await page.evaluate(() => ({
    name: document.getElementById('tipName').textContent,
    desc: document.getElementById('tipDesc').textContent,
    eff: document.getElementById('tipEffect').textContent,
    cost: document.getElementById('tipCost').textContent,
    crowns: window.__cc.save.crowns,
  }));
  // Tap root -> first tap selects without buying!
  await page.click('.node[data-id="root"]');
  await page.waitForTimeout(150);
  const tipRootBefore = await page.evaluate(() => ({
    name: document.getElementById('tipName').textContent,
    crowns: window.__cc.save.crowns,
    buyVisible: !document.getElementById('btnTipBuy').classList.contains('hidden'),
  }));
  await page.screenshot({ path: `shots/v03-tree-${tag}-390x844.png` });
  // Tap Buy button -> upgrades root
  await page.click('#btnTipBuy');
  await page.waitForTimeout(150);
  // Tap str1 -> select, then buy via button -> verify Current -> Next!
  await page.click('.node[data-id="str1"]');
  await page.waitForTimeout(120);
  await page.click('#btnTipBuy');
  await page.waitForTimeout(120);
  const tipStrAfter = await page.evaluate(() => ({
    lvl: document.getElementById('tipLvl').textContent,
    eff: document.getElementById('tipEffect').textContent,
    cost: document.getElementById('tipCost').textContent,
    crowns: window.__cc.save.crowns,
  }));
  results.tooltips = { tipLocked, tipRootBefore, tipStrAfter };
  await page.click('#btnTreeBack');
  await page.waitForTimeout(150);

  // Reset to clean save for gameplay & fight duration measurement
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 20000 });
  await page.waitForTimeout(400);

  await page.click('#btnPlay');
  await page.waitForTimeout(500);

  // Verify walk animation on road
  results.roadAnim = await page.evaluate(() => {
    const first = window.__cc.run.team[0];
    const rig = window.__cc.crewRigs.get(first.id)?.rig;
    return { mode: window.__cc.mode, clip: rig?.curAction?.getClip()?.name || null, state: rig?.state };
  });

  // Steering test
  await page.mouse.move(W / 2, H * 0.6);
  await page.mouse.down();
  await page.mouse.move(W / 2 + 95, H * 0.6, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  const rightX = await page.evaluate(() => +window.__cc.run.x.toFixed(2));
  await page.mouse.move(W / 2 + 95, H * 0.6);
  await page.mouse.down();
  await page.mouse.move(W / 2 - 115, H * 0.6, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  const leftX = await page.evaluate(() => +window.__cc.run.x.toFixed(2));
  results.steer = { rightX, leftX, ok: rightX > 0.8 && leftX < -0.8 };
  await page.evaluate(() => window.__cc.setTargetX(0));

  // Take road screenshot (with monster camp visible ahead)
  await page.waitForTimeout(350);
  await page.screenshot({ path: `shots/v03-road-${tag}-390x844.png` });

  // Camera smoothness / jitter test while running
  results.jitter = await page.evaluate(() => new Promise(res => {
    const ys = [], xs = []; let n = 0;
    function step() {
      const c = window.__cc.camera();
      xs.push(c[0]); ys.push(c[1]);
      if (++n < 25) requestAnimationFrame(step);
      else {
        let maxDx = 0;
        for (let i = 1; i < xs.length; i++) maxDx = Math.max(maxDx, Math.abs(xs[i] - xs[i - 1]));
        res({ maxDx: +maxDx.toFixed(3), ySpan: +(Math.max(...ys) - Math.min(...ys)).toFixed(3), fps: window.__cc.perf.fps });
      }
    }
    requestAnimationFrame(step);
  }));

  // Wait for Fight 1 to start and finish at 1x speed (measure real fight duration!)
  await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 15000 });
  await page.waitForTimeout(450);
  await page.screenshot({ path: `shots/v03-fight-${tag}-390x844.png` });
  await page.waitForFunction(() => window.__cc.mode === 'cards' || window.__cc.mode === 'end', { timeout: 15000 });
  const fight1Secs = await page.evaluate(() => +(window.__cc.run.lastFightSecs || 0).toFixed(2));

  // Pick a card and measure Fight 2 at 1x
  await page.evaluate(() => { window.__cc.pickCard(0); });
  await page.waitForTimeout(150);
  if (await page.evaluate(() => window.__cc.mode === 'pick')) {
    await page.evaluate(() => window.__cc.pickMember());
  }
  await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 15000 });
  await page.waitForFunction(() => window.__cc.mode === 'cards' || window.__cc.mode === 'end', { timeout: 15000 });
  const fight2Secs = await page.evaluate(() => +(window.__cc.run.lastFightSecs || 0).toFixed(2));

  // Showcase a mixed warband (Knight, Berserker, Spearman, Monk, Paladin) vs Skeleton + Troll + Goblin for visual inspection
  await page.evaluate(() => {
    const r = window.__cc.run;
    const D = window.__cc.D;
    r.team = [
      D.makeMember(0, 6, r.bonus),
      D.makeMember(1, 10, r.bonus),
      D.makeMember(2, 6, r.bonus),
      D.makeMember(3, 6, r.bonus),
      D.makeMember(4, 6, r.bonus),
    ];
    D.promote(r.team[0], 'knight', r.bonus);
    D.promote(r.team[1], 'berserker', r.bonus); D.advance(r.team[1], r.bonus);
    D.promote(r.team[2], 'spearman', r.bonus);
    D.promote(r.team[3], 'monk', r.bonus);
    D.promote(r.team[4], 'knight', r.bonus); D.advance(r.team[4], r.bonus);
    r.crew = r.team;
    window.__cc.pickCard(0);
  });
  await page.waitForTimeout(150);
  if (await page.evaluate(() => window.__cc.mode === 'pick')) {
    await page.evaluate(() => window.__cc.pickMember());
  }
  await page.evaluate(() => window.__cc.jumpToFight(5));
  await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 10000 });
  await page.waitForTimeout(550);
  await page.screenshot({ path: `shots/v03-mixed-fight-${tag}-390x844.png` });

  // End run, check crowns persist across reload, and restart
  await page.evaluate(() => window.__cc.killCrew());
  await page.waitForTimeout(250);
  const crownsAfterEnd = await page.evaluate(() => window.__cc.save.crowns);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 20000 });
  const crownsAfterReload = await page.evaluate(() => window.__cc.save.crowns);
  await page.click('#btnPlay');
  await page.waitForTimeout(300);
  const restartedMode = await page.evaluate(() => window.__cc.mode);

  results.fights = { fight1Secs, fight2Secs };
  results.persistence = { crownsAfterEnd, crownsAfterReload, savedOk: crownsAfterEnd > 0 && crownsAfterEnd === crownsAfterReload, restartedMode };
  await page.close();
}

// 2. Multi-viewport mobile-fit check (ship-web-game section 2)
results.viewports = {};
for (const [W, H] of [[390, 664], [360, 640], [844, 340], [1280, 800]]) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: W < 1000, isMobile: W < 1000, deviceScaleFactor: 1 });
  const sep = base.includes('?') ? '&' : '?';
  await page.goto(base + sep + 'nosw=1&seed=11', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 20000 });
  await page.waitForTimeout(300);
  const scroll = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight }));
  const rotateShown = await page.evaluate(() => !document.getElementById('rotate').classList.contains('hidden'));
  if (W > H && H < 460) {
    results.viewports[`${W}x${H}`] = { noScroll: scroll.sw <= scroll.iw && scroll.sh <= scroll.ih, rotateShown };
    await page.close();
    continue;
  }
  const screens = {};
  for (const [btn, scr, back] of [['#btnTree', 'screen-tree', '#btnTreeBack'], ['#btnHow', 'screen-how', '#btnHowBack'], ['#btnCredits', 'screen-credits', '#btnCreditsBack']]) {
    await page.click(btn);
    await page.waitForTimeout(150);
    screens[scr] = await page.evaluate((s) => {
      const el = document.getElementById(s);
      const pan = el.querySelector('.panel');
      const bk = el.querySelector('.back');
      const r = pan.getBoundingClientRect();
      return {
        fits: r.top >= -1 && r.bottom <= innerHeight + 2 && r.left >= -1 && r.right <= innerWidth + 2,
        backOk: !!bk && bk.getBoundingClientRect().height > 0,
      };
    }, scr);
    await page.click(back);
    await page.waitForTimeout(120);
  }
  results.viewports[`${W}x${H}`] = { noScroll: scroll.sw <= scroll.iw && scroll.sh <= scroll.ih, screens };
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
if (results.errs.length) process.exit(1);
