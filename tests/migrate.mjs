import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8000/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 664 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto(base + (base.includes('?') ? '&' : '?') + 'test=1');
// v0.1 save: root(10) + str1 lv2 (15+24) + hp1 lv1 (15) = 64 spent, 40 unspent
await p.evaluate(() => localStorage.setItem('crowncrew.save.v1', JSON.stringify({ crowns: 40, tree: { root: 1, str1: 2, hp1: 1 }, ach: {}, best: 900, bestFight: 9, runs: 5, muted: false, speed: 2 })));
await p.reload(); await p.waitForTimeout(1200);
const s1 = await p.evaluate(() => JSON.stringify(__cc.save));
await p.reload(); await p.waitForTimeout(1000);
const s2 = await p.evaluate(() => JSON.stringify(__cc.save));
console.log(JSON.stringify({ s1, s2, errs }));
await b.close();
