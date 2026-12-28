import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8000/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = {};
for (const [W, H] of [[1280, 800], [390, 664]]) {
  const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base + (base.includes('?') ? '&' : '?') + 'test=1&seed=3');
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1200);
  await p.click('#btnPlay'); await p.waitForTimeout(300);
  await p.evaluate(() => {
    const D = __cc.D, run = __cc.run;
    const add = (cls, lvl, slot) => { const m = D.makeMember(slot, lvl, run.bonus); m.cls = cls; D.recalc(m, run.bonus); m.hp = m.maxHp; run.team.push(m); };
    run.team[0].cls = 'paladin'; run.team[0].level = 10; D.recalc(run.team[0], run.bonus);
    add('warlord', 10, 0); add('halberdier', 10, 2); add('spearman', 8, 3); add('abbot', 10, 4);
    __cc.jumpToFight(10);
  });
  let enraged = false, cardsInfo = null;
  for (let i = 0; i < 900; i++) {
    const s = await p.evaluate(() => ({ mode: __cc.mode, enr: __cc.run.monsters.some(m => m.enraged), cards: __cc.run.cards, picks: __cc.run.picksLeft, biome: document.title }));
    if (s.enr && !enraged) { enraged = true; await p.screenshot({ path: `shots/b-boss-${W}x${H}.png` }); }
    if (s.mode === 'fight') await p.evaluate(() => { for (const m of __cc.run.team) { m.alive = true; m.hp = m.maxHp; } });
    if (s.mode === 'cards') { cardsInfo = { picksLeft: s.picks, title: await p.evaluate(() => document.getElementById('cardsTitle').textContent + ' / ' + document.getElementById('cardsSub').textContent) }; await p.screenshot({ path: `shots/b-bosscards-${W}x${H}.png` }); break; }
    if (s.mode === 'end') break;
    await p.waitForTimeout(80);
  }
  // pick 2
  let picks = 0;
  for (let k = 0; k < 8; k++) {
    const m = await p.evaluate(() => __cc.mode);
    if (m === 'cards') { const i = await p.evaluate(() => __cc.run.cards.findIndex((c, i) => !__cc.run.picked.includes(i) && c.kind !== 'recruit')); await p.evaluate((i) => __cc.pickCard(i), i); picks++; await p.waitForTimeout(400); }
    else if (m === 'pick') { await p.evaluate(() => __cc.pickMember(__cc.run.team.find(x => x.alive).id)); await p.waitForTimeout(300); }
    else break;
  }
  for (let k = 0; k < 6; k++) { const m = await p.evaluate(() => __cc.mode); if (m === 'form') { await p.screenshot({ path: `shots/b-form-${W}x${H}.png` }); await p.click('#btnFormDone'); } else if (m === 'class') { await p.evaluate(() => __cc.chooseClass('knight')); } await p.waitForTimeout(250); }
  const after = await p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run.fightNo, bosses: __cc.run.bosses, ach: __cc.save.ach, sky: null }));
  await p.screenshot({ path: `shots/b-after-${W}x${H}.png` });
  out[W + 'x' + H] = { enraged, cardsInfo, picks, after, errs };
  await p.close();
}
console.log(JSON.stringify(out, null, 1));
await b.close();
