// Headless balance sim: drives the real game logic through __cc hooks, but skips rendering waits.
import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const seed = process.argv[2] || 1, tree = process.argv[3] || '{}';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 200, height: 360 } });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:8123/index.html?test=1&seed=' + seed);
await p.evaluate((t) => localStorage.setItem('crowncrew.save.v1', JSON.stringify({ crowns: 0, tree: JSON.parse(t), speed: 4 })), tree);
await p.reload(); await p.waitForTimeout(500);
await p.click('#btnPlay');
await p.evaluate(() => { __cc.setSimScale(3); __cc.run.speed = 4; });
const t0 = Date.now();
let lastFight = 0;
for (let i = 0; i < 4000; i++) {
  const s = await p.evaluate(() => {
    const r = __cc.run; if (!r) return { mode: __cc.mode };
    if (__cc.mode === 'run') {
      const up = r.stalls.filter(s => !s.taken && s.dist > r.dist - 1).sort((a, b) => a.dist - b.dist)[0];
      r.targetX = up && up.dist - r.dist < 40 ? up.x : 0;
    }
    if (__cc.mode === 'cards') {
      const cards = r.cards; const alive = r.crew.filter(c => c.alive);
      const knights = alive.filter(c => c.type === 'knight').length;
      let idx = 0;
      if (knights < alive.length * 0.3) { const k = cards.findIndex(c => c.type === 'knight'); if (k >= 0) idx = k; }
      __cc.pickCard(idx);
      if (r.picksLeft > 0) { const j = cards.findIndex((c, i) => !r.picked.includes(i)); if (j >= 0) __cc.pickCard(j); }
    }
    return { mode: __cc.mode, fight: r.fightNo, crew: __cc.crewAlive(), time: Math.round(r.time), dist: Math.round(r.dist), won: r.fightsWon, knights: r.crew.filter(c => c.alive && c.type === 'knight').length, stalls: r.stats.stalls, atk: +r.atkBuff.toFixed(2) };
  });
  if (s.fight !== lastFight && s.mode === 'fight') { lastFight = s.fight; console.log('F' + s.fight + ' t=' + s.time + 's crew=' + s.crew + ' k=' + s.knights + ' stalls=' + s.stalls + ' atk=' + s.atk); }
  if (s.mode === 'end') { console.log('END', JSON.stringify(s), 'wall', ((Date.now() - t0) / 1000).toFixed(1)); break; }
  await p.waitForTimeout(250);
}
await b.close();
