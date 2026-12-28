import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://localhost:8000/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
const wait = (ms) => p.waitForTimeout(ms);
await p.goto(base + (base.includes('?') ? '&' : '?') + 'test=1&seed=5');
await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(1200);
await p.click('#btnPlay'); await wait(500);
const team = () => p.evaluate(() => __cc.run.team.map(m => ({ cls: m.cls, lvl: m.level, xp: Math.round(m.xp), hp: Math.ceil(m.hp), max: m.maxHp, atk: +m.atk.toFixed(1), slot: m.slot, alive: m.alive, gear: Object.fromEntries(Object.entries(m.gear).map(([k, v]) => [k, v && v.q])) })));
const out = {};
// level the peasant to 5 directly, then win a fight to trigger the choice
await p.evaluate(() => { __cc.addXp(400); __cc.jumpToFight(3); });
out.levelled = await team();
let shot = false; const seen = [];
for (let i = 0; i < 1500; i++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, fight: __cc.run.fightNo, cards: __cc.run.cards && __cc.run.cards.map(c => c.kind + (c.gear ? ':' + c.gear : '')), picked: __cc.run.picked }));
  if (s.mode === 'fight') await p.evaluate(() => { for (const m of __cc.run.team) { m.alive = true; m.hp = m.maxHp; } for (const m of __cc.run.team) m.hp = m.maxHp; });
  if (s.mode === 'cards') {
    seen.push(s.fight + ':' + s.cards.join(','));
    let idx = s.cards.findIndex((c, i) => !s.picked.includes(i) && c !== 'recruit');
    if (idx < 0) idx = s.cards.findIndex((c, i) => !s.picked.includes(i));
    await p.evaluate((i) => __cc.pickCard(i), idx); await wait(450);
  } else if (s.mode === 'pick') {
    await p.evaluate(() => __cc.pickMember(__cc.run.team[0].id)); await wait(300);
  } else if (s.mode === 'class') {
    if (!shot) { await p.screenshot({ path: 'shots/c-class.png' }); shot = true; out.classOptions = await p.evaluate(() => [...document.querySelectorAll('.class-opt')].map(b => b.dataset.cls + (b.disabled ? '(locked)' : ''))); out.beforeClass = await team(); }
    const t = await team();
    const want = t.some(m => m.cls === 'knight' || m.cls === 'paladin') ? 'spearman' : 'knight';
    await p.evaluate((c) => __cc.chooseClass(c), want); await wait(300);
    out.afterClass = await team();
  } else if (s.mode === 'form') { await p.click('#btnFormDone'); await wait(250); }
  else if (s.mode === 'end') break;
  const t = await team();
  if (t.some(m => m.lvl >= 10 && m.cls !== 'peasant')) { out.advanced = t; break; }
  if (s.fight > 14) break;
  await wait(100);
}
out.seen = seen;
out.final = await team();
// mixed team screenshot mid-fight
for (let i = 0; i < 600; i++) {
  const s = await p.evaluate(() => ({ mode: __cc.mode, phase: __cc.run.phase }));
  if (s.mode === 'fight' && s.phase !== 'intro') { await wait(800); break; }
  if (['cards', 'pick', 'class', 'form'].includes(s.mode)) {
    if (s.mode === 'form') await p.click('#btnFormDone'); else if (s.mode === 'class') await p.evaluate(() => __cc.chooseClass('knight')); else if (s.mode === 'pick') await p.evaluate(() => __cc.pickMember(__cc.run.team[0].id)); else await p.evaluate(() => __cc.pickCard(0));
  }
  await wait(100);
}
await p.evaluate(() => { for (const m of __cc.run.team) m.hp = m.maxHp; });
await p.screenshot({ path: 'shots/c-mixed-fight.png' });
out.mixed = await team();
out.mode = await p.evaluate(() => __cc.mode);
out.errors = errs;
console.log(JSON.stringify(out, null, 1));
await b.close();
