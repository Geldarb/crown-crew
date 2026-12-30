
import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const base = process.argv[2] || 'http://localhost:8016/';
const tag = base.includes('onrender') ? 'live' : 'local';
fs.mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const results = { tag, errs: [] };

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
  await page.waitForTimeout(900);

  results.version = await page.evaluate(() => window.__cc.version);
  results.modelsReady = await page.evaluate(() => window.__cc.modelsReady());

  // Check Credits contain KayKit + RandomMind + CleytonKauffman CC0
  await page.click('#btnCredits');
  await page.waitForTimeout(150);
  results.creditsOk = await page.evaluate(() => {
    const t = document.getElementById('screen-credits').innerText;
    return t.includes('Kay Lousberg') && t.includes('RandomMind') && t.includes('CleytonKauffman') && t.includes('CC0');
  });
  await page.click('#btnCreditsBack');
  await page.waitForTimeout(150);

  // Volume/mute toggle & persistence check
  const volBefore = await page.evaluate(() => document.getElementById('btnMute').textContent);
  await page.click('#btnMute');
  await page.waitForTimeout(120);
  const volAfter = await page.evaluate(() => ({ text: document.getElementById('btnMute').textContent, muted: window.__cc.save.muted, volume: window.__cc.save.volume }));
  results.audioToggle = { volBefore, volAfter };

  // Start run -> Lush Meadow Trail (low hero-height camera)
  await page.click('#btnPlay');
  await page.waitForTimeout(700);

  // Verify travel camera height & smoothness
  const travelCam = await page.evaluate(() => ({
    y: +window.__cc.camera()[1].toFixed(2),
    audio: window.__cc.audio.status,
  }));

  // Steering test
  await page.mouse.move(W / 2, H * 0.6);
  await page.mouse.down();
  await page.mouse.move(W / 2 + 95, H * 0.6, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const rightX = await page.evaluate(() => +window.__cc.run.x.toFixed(2));
  await page.mouse.move(W / 2 + 95, H * 0.6);
  await page.mouse.down();
  await page.mouse.move(W / 2 - 115, H * 0.6, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const leftX = await page.evaluate(() => +window.__cc.run.x.toFixed(2));
  results.steer = { rightX, leftX, ok: rightX > 0.8 && leftX < -0.8 };
  await page.evaluate(() => window.__cc.setTargetX(0));
  await page.waitForTimeout(350);

  // Screenshot 1: Lush Meadow Trail (Ulala left panel vibe)
  await page.screenshot({ path: `shots/v04-meadow-${tag}-390x844.png` });

  // Camera smoothness / jitter test while running
  results.jitter = await page.evaluate(() => new Promise(res => {
    const xs = [], ys = []; let n = 0;
    function step() {
      const c = window.__cc.camera();
      xs.push(c[0]); ys.push(c[1]);
      if (++n < 24) requestAnimationFrame(step);
      else {
        let maxDx = 0, maxDy = 0;
        for (let i = 1; i < xs.length; i++) {
          maxDx = Math.max(maxDx, Math.abs(xs[i] - xs[i - 1]));
          maxDy = Math.max(maxDy, Math.abs(ys[i] - ys[i - 1]));
        }
        res({ maxDx: +maxDx.toFixed(3), maxDy: +maxDy.toFixed(3), fps: window.__cc.perf.fps });
      }
    }
    requestAnimationFrame(step);
  }));

  // Wait for Fight 1 -> verify camera rises smoothly to tactical fight framing & audio switches to battle
  await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 15000 });
  await page.waitForTimeout(750);
  const fightCam = await page.evaluate(() => ({
    y: +window.__cc.camera()[1].toFixed(2),
    musicMode: window.__cc.audio.status.musicMode,
  }));
  await page.waitForFunction(() => window.__cc.mode === 'cards' || window.__cc.mode === 'end', { timeout: 15000 });
  const fight1Secs = await page.evaluate(() => +(window.__cc.run.lastFightSecs || 0).toFixed(2));

  // Build mixed 5-hero warband and jump to Dark Forest Canopy Tunnel (Biome 1)!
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
  await page.evaluate(() => { window.__cc.setBiome(1); });
  await page.waitForTimeout(900);

  // Screenshot 2: Dark Forest Canopy Tunnel (overhanging trees, ferns, vines, god rays, fireflies!)
  await page.screenshot({ path: `shots/v04-forest-${tag}-390x844.png` });

  // Jump into a fight inside Dark Forest to capture a crisp fight screenshot with mixed warband!
  await page.evaluate(() => window.__cc.jumpToFight(5));
  await page.waitForFunction(() => window.__cc.mode === 'fight', { timeout: 10000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `shots/v04-fight-${tag}-390x844.png` });

  // End run -> verify crowns persist across reload -> restart
  await page.evaluate(() => window.__cc.killCrew());
  await page.waitForTimeout(250);
  const crownsEnd = await page.evaluate(() => window.__cc.save.crowns);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 20000 });
  const crownsReload = await page.evaluate(() => window.__cc.save.crowns);
  await page.click('#btnPlay');
  await page.waitForTimeout(300);
  const restartedMode = await page.evaluate(() => window.__cc.mode);

  results.camera = { travelY: travelCam.y, fightY: fightCam.y, roseForFight: fightCam.y > travelCam.y + 3.0, battleMusic: fightCam.musicMode === 'battle' };
  results.fight1Secs = fight1Secs;
  results.persistence = { crownsEnd, crownsReload, savedOk: crownsEnd > 0 && crownsEnd === crownsReload, restartedMode };
  await page.close();
}

// Multi-viewport mobile-fit check
results.viewports = {};
for (const [W, H] of [[390, 664], [360, 640], [844, 340], [1280, 800]]) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: W < 1000, isMobile: W < 1000, deviceScaleFactor: 1 });
  const sep = base.includes('?') ? '&' : '?';
  await page.goto(base + sep + 'nosw=1&seed=11', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__cc && window.__cc.modelsReady(), { timeout: 20000 });
  await page.waitForTimeout(250);
  const scroll = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight }));
  results.viewports[`${W}x${H}`] = { noScroll: scroll.sw <= scroll.iw && scroll.sh <= scroll.ih };
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
if (results.errs.length) process.exit(1);
