import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8123/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [W, H] of [[844, 340], [740, 360], [1280, 800]]) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + (base.includes('?') ? '&' : '?') + 'test=1');
  await p.waitForTimeout(1200);
  const tag = `${W}x${H}`;
  await p.screenshot({ path: `shots/s-menu-${tag}.png` });
  const info = await p.evaluate(() => ({ rotate: !document.getElementById('rotate').classList.contains('hidden'), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight }));
  if (!info.rotate) {
    for (const [btn, name, back] of [['#btnTree', 'tree', '#btnTreeBack'], ['#btnCredits', 'credits', '#btnCreditsBack']]) {
      await p.click(btn); await p.waitForTimeout(300);
      const fit = await p.evaluate((back) => { const r = document.querySelector(back).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, back);
      await p.screenshot({ path: `shots/s-${name}-${tag}.png` });
      info[name + 'BackVisible'] = fit;
      await p.click(back); await p.waitForTimeout(200);
    }
  }
  console.log(tag, JSON.stringify(info), 'errors', errs);
  await p.close();
}
await b.close();
