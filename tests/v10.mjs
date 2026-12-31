import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';
import assert from 'assert';

const URL = process.argv[2] || 'http://127.0.0.1:3089/?nosw=1&seed=101';
const SHOT = '/workspace/crown-crew/shots';
mkdirSync(SHOT, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
});

const errors = [];
const allSizes = [[360, 640], [390, 844], [412, 915]];
const sizes = process.env.CC_SIZE ? allSizes.filter(s => String(s[0]) === process.env.CC_SIZE) : allSizes;

try {
  for (const [width, height] of sizes) {
    const tag = width + 'x' + height;
    const ctx = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on('console', m => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
    page.on('pageerror', e => errors.push(tag + ': ' + e.message));

    // Seed a v0.9.1 save (v: 8) to verify safe migration to v1.0 (v: 9)
    await page.addInitScript(() => {
      if (!localStorage.getItem('crowncrew.save.v1')) {
        localStorage.setItem('crowncrew.save.v1', JSON.stringify({
          v: 8,
          crowns: 6500,
          tree: { root: 1, hp1: 2, str1: 2, xp: 1 },
          ach: { kills50: true, fights10: true, fights15: true, fights20: true, fight8: true, kills100: true, runs3: true, boss1: true },
          mastery: {
            knight: { xp: 1600, rank: 5 },
            ranger: { xp: 900, rank: 5 },
            spearman: { xp: 450, rank: 5 },
          },
          bestiary: { goblin: { seen: true, kills: 14 } },
          best: 240,
          bestFight: 9,
          runs: 8,
          travelSpeed: 1,
          fightSpeed: 1,
          muted: true,
        }));
      }
    });

    await page.goto(URL);
    await page.waitForFunction(() => window.__cc && window.__cc.mode === 'menu');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const mode = () => ev(() => window.__cc.mode);

    // 1. Check save migration & version
    const mig = await ev(() => ({
      ver: __cc.version,
      v: __cc.save.v,
      crowns: __cc.save.crowns,
      kRank: __cc.save.mastery.knight.rank,
      kPerks: __cc.save.mastery.knight.perks,
      gKills: __cc.save.bestiary.goblin.kills,
    }));
    assert.equal(mig.ver, 'v1.0', tag + ' version');
    assert.equal(mig.v, 9, tag + ' save version');
    assert.equal(mig.crowns, 6500, tag + ' crowns migrated');
    assert.equal(mig.kRank, 5, tag + ' mastery rank carried over');
    assert.deepEqual(mig.kPerks, {}, tag + ' mastery perks initialized');
    assert.equal(mig.gKills, 14, tag + ' bestiary migrated');

    // 2. Test Skill Tree Class-Support Nodes (Guard branch: Knightly Armour & Pike Drill)
    await page.click('#btnTree');
    await page.waitForTimeout(150);
    await ev(() => {
      __cc.setTreeBranch('guard');
      __cc.selectTreeNode('cls_knight');
    });
    await page.waitForTimeout(150);
    await page.click('#btnTipBuy');
    await page.waitForTimeout(100);
    const knightNodeLvl = await ev(() => __cc.save.tree.cls_knight);
    assert.equal(knightNodeLvl, 1, tag + ' cls_knight purchase');
    const tipEff = await page.locator('#tipEffect').innerText();
    assert(tipEff.includes('Knights'), tag + ' cls_knight tooltip effect: ' + tipEff);
    if (width === 390) await page.screenshot({ path: SHOT + '/v10-skill-tree-classes.png' });

    // 3. Test 10-Rank Mastery + Rank 6 & Rank 8 Perk Choices via UI!
    await page.click('#tabMastery');
    await page.waitForTimeout(150);
    // Knight is at Rank 5 with 1600 XP -> Rank 6 perk buttons should be visible & enabled!
    const perkBtns = page.locator('.mast-perk-btn[data-cls="knight"]');
    assert.equal(await perkBtns.count(), 2, tag + ' 2 perk buttons for Knight Rank 6');
    if (width === 390) await page.screenshot({ path: SHOT + '/v10-mastery-perks.png' });
    // Pick Paladin Path (perk 'a') for Rank 6
    await page.click('.mast-perk-btn[data-cls="knight"][data-perk="a"]');
    await page.waitForTimeout(100);
    assert.equal(await ev(() => __cc.save.mastery.knight.rank), 6, tag + ' Knight rank 6');
    assert.equal(await ev(() => __cc.save.mastery.knight.perks[6]), 'a', tag + ' Knight perk 6a');
    // Buy Rank 7, Rank 8 (perk 'b': Bastion), Rank 9, Rank 10 (Grandmaster)!
    await page.click('.mast-btn[data-cls="knight"]');
    await page.click('.mast-perk-btn[data-cls="knight"][data-perk="b"]');
    await page.click('.mast-btn[data-cls="knight"]');
    await page.click('.mast-btn[data-cls="knight"]');
    const kDone = await ev(() => __cc.save.mastery.knight);
    assert.equal(kDone.rank, 10, tag + ' Knight reached Rank 10');
    assert.equal(kDone.perks[8], 'b', tag + ' Knight perk 8b');
    await page.click('#btnTreeBack');
    await page.waitForTimeout(120);

    // 4. Start Run -> Parchment Biome Map!
    await page.click('#btnPlay');
    await page.waitForFunction(() => __cc.mode === 'map');
    await ev(() => __cc.setSimScale(0));

    // Verify speed buttons on map screen are visible, tappable, and non-overlapping
    const mapSpeeds = await ev(() => {
      const s = document.getElementById('screen-map');
      const p = s.querySelector(':scope > .panel').getBoundingClientRect();
      return [...s.querySelectorAll('.overlay-speed')].map(b => {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { w: r.width, h: r.height, bottom: r.bottom, panelTop: p.top, hit: hit === b || b.contains(hit) };
      });
    });
    assert.equal(mapSpeeds.length, 2, tag + ' map speed buttons count');
    for (const b of mapSpeeds) {
      assert(b.w >= 100 && b.h >= 44 && b.bottom <= b.panelTop + 1 && b.hit, tag + ' map speed button layout ' + JSON.stringify(b));
    }

    // Verify map structure & screenshot
    const mapInfo = await ev(() => ({
      act: __cc.run.map.act,
      rows: __cc.run.map.rows.length,
      nodes: __cc.run.map.nodes.length,
      reach: __cc.D.reachableMapNodes(__cc.run.map),
    }));
    assert.equal(mapInfo.rows, 10, tag + ' map 10 rows');
    assert(mapInfo.reach.length >= 2, tag + ' row 0 reachable choices');
    await page.screenshot({ path: SHOT + '/v10-parchment-map' + (width === 390 ? '' : '-' + width) + '.png' });

    // Test reload/continue on Map (no rerolling!)
    const mapSnap = await ev(() => { __cc.saveCurrentRun(); return JSON.stringify(__cc.run.map); });
    await page.reload();
    await page.waitForFunction(() => window.__cc && window.__cc.mode === 'menu');
    assert(await page.locator('#btnContinue').isVisible(), tag + ' continue visible on menu');
    await page.click('#btnContinue');
    await page.waitForFunction(() => __cc.mode === 'map');
    await ev(() => __cc.setSimScale(0));
    const mapAfter = await ev(() => JSON.stringify(__cc.run.map));
    assert.equal(mapAfter, mapSnap, tag + ' map restored identically without reroll');

    // Make crew strong so we can play through every node type and beat the Boss cleanly!
    await ev(() => {
      const m = __cc.run.team[0];
      m.level = 10;
      __cc.D.promote(m, 'knight', __cc.run.bonus, __cc.run.relics);
      m.bonusHp = 600; m.bonusAtk = 220;
      __cc.D.recalcAll(__cc.run);
      m.hp = m.maxHp;
    });

    // Pick first reachable node (Row 0 Fight) via UI click
    await page.locator('#mapCanvas .map-node.reachable').first().click();
    assert.equal(await mode(), 'run', tag + ' traveling to chosen node');

    // Check HUD Map view-only button works during travel!
    await page.click('#btnMap');
    assert.equal(await mode(), 'map', tag + ' viewing map from HUD');
    assert(await page.locator('#btnMapClose').isVisible(), tag + ' Back button shown in view-only map');
    await page.click('#btnMapClose');
    assert.equal(await mode(), 'run', tag + ' returned to travel from view-only map');

    // Skip to Row 0 Fight and resolve a real fight!
    await page.click('#btnSkip');
    assert.equal(await mode(), 'fight', tag + ' arrived at Row 0 Fight');
    await ev(() => __cc.setSimScale(20));
    await page.waitForFunction(() => __cc.mode !== 'fight', null, { timeout: 25000 });
    await ev(() => __cc.setSimScale(0));
    // Drain any class promotion modals
    for (let i = 0; i < 10 && await mode() === 'class'; i++) {
      await ev(() => document.querySelector('#classList .class-opt:not(:disabled)').click());
    }
    assert.equal(await mode(), 'map', tag + ' returned to map after fight win');

    // Test every remaining node type: Shrine (+ reload/continue), Treasure, Event, Stall, Elite, and Boss -> Biome 2 Map!
    // Shrine + continue-run
    await ev(() => __cc.openShrine('war_altar'));
    assert.equal(await mode(), 'shrine', tag + ' shrine opened');
    const shSnap = await ev(() => { __cc.saveCurrentRun(); return __cc.run.activeShrine.id; });
    await page.reload();
    await page.waitForFunction(() => window.__cc && window.__cc.mode === 'menu');
    await page.click('#btnContinue');
    await page.waitForFunction(() => __cc.mode === 'shrine');
    await ev(() => __cc.setSimScale(0));
    assert.equal(await ev(() => __cc.run.activeShrine.id), shSnap, tag + ' shrine restored identically');
    await page.click('#shChoices .ev-choice[data-i="0"]');
    for (let i = 0; i < 10 && await mode() === 'class'; i++) await ev(() => document.querySelector('#classList .class-opt:not(:disabled)').click());
    assert.equal(await mode(), 'map', tag + ' shrine returned to map');

    // Treasure Chest
    await ev(() => __cc.openTreasure());
    assert.equal(await mode(), 'stall', tag + ' treasure chest opened');
    await page.click('#stallList .card[data-i="1"]'); // Crowns & XP offer
    for (let i = 0; i < 10 && await mode() === 'class'; i++) await ev(() => document.querySelector('#classList .class-opt:not(:disabled)').click());
    assert.equal(await mode(), 'map', tag + ' treasure returned to map');

    // Road Event
    await ev(() => __cc.openRoadEvent());
    assert.equal(await mode(), 'event', tag + ' road event opened');
    await page.click('#evChoices .ev-choice[data-i="2"]');
    assert.equal(await mode(), 'map', tag + ' road event returned to map');

    // Market Stall
    await ev(() => __cc.openMarketStall(2, '🏪 Market Stall'));
    assert.equal(await mode(), 'stall', tag + ' stall opened');
    await ev(() => { __cc.run.picksLeft = 1; });
    await page.click('#stallList .card:not(.picked)');
    if (await mode() === 'pick') await page.locator('#pickList .pick .uc-choose:not([disabled])').first().click();
    for (let i = 0; i < 10 && await mode() === 'class'; i++) await ev(() => document.querySelector('#classList .class-opt:not(:disabled)').click());
    assert.equal(await mode(), 'map', tag + ' stall returned to map');

    // Boss node -> Pre-Boss or Fight -> Relic Pick -> New Biome Map (Act 1: Dark Forest Canopy)!
    await ev(() => {
      const map = __cc.run.map;
      const preBossId = map.rows[8][0];
      map.currentNodeId = preBossId;
      if (!map.visited.includes(preBossId)) map.visited.push(preBossId);
      __cc.openMap(true);
    });
    const bossReach = await ev(() => __cc.D.reachableMapNodes(__cc.run.map));
    assert.equal(bossReach.length, 1, tag + ' single boss node reachable from row 8');
    await page.locator('#mapCanvas .map-node.reachable.boss').click();
    assert.equal(await mode(), 'run', tag + ' marching to Boss');
    await page.click('#btnSkip');
    if (await mode() === 'form') await page.click('#btnFormDone');
    assert.equal(await mode(), 'fight', tag + ' Boss fight started');
    await ev(() => __cc.winFightNow());
    assert.equal(await mode(), 'relic', tag + ' Boss relic pick');
    await page.click('#relicPickList .relic-card[data-i="0"]');
    for (let i = 0; i < 10 && await mode() === 'class'; i++) await ev(() => document.querySelector('#classList .class-opt:not(:disabled)').click());
    assert.equal(await mode(), 'map', tag + ' Act 2 map opened after Boss');
    const act2 = await ev(() => ({ act: __cc.run.map.act, name: __cc.run.map.biomeName, visited: __cc.run.map.visited.length }));
    assert.equal(act2.act, 1, tag + ' biome transitioned to Act 1');
    assert.equal(act2.name, 'Dark Forest Canopy', tag + ' biome 2 name');
    assert.equal(act2.visited, 0, tag + ' fresh biome map');

    // Quick FPS check
    await ev(() => __cc.setSimScale(1));
    await page.waitForTimeout(1100);
    const fps = await ev(() => __cc.perf.fps);
    console.log(tag, 'ALL v1.0 CHECKS PASSED! FPS:', fps);
    await ctx.close();
  }
  assert.deepEqual(errors, [], 'Browser errors: ' + errors.join('; '));
} finally {
  await browser.close();
}
