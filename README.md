# Crown Crew (v1.1.1)

A cartoon medieval 3D warband roguelike for phone browsers, designed by Bradley Errock.

- **Live game:** https://crown-crew.onrender.com
- **Run locally:** `npm start` (serves `./public` on port 8000)

## What's in v1.1.1
- Linear auto-walk runs restored: a market stall after every fight, random road events, elite camps and a boss every 10 fights. The parchment biome map has been removed; saved map runs continue on the linear road.
- Wider travel and fight cameras, a redesigned articulated Ogre Warlord, and darker, higher-contrast cards and controls.

## What's in v1.0
- 10-Rank Class Mastery: all 10 base classes progress to Rank 10 with permanent subclass-aligned Perk choices at Ranks 6 & 8.
- Class-Support Skill Tree Nodes: 10 dedicated class-support nodes across the 5 themed branches so every class has tree support.

## What's in v0.9.1
- Speed controls on every in-game menu.
- Readable member cards, formatted numbers and detailed unit views.
- Gear keeps its rarity and affixes when equipped.
- Current runs save automatically; continue or abandon from the main menu.

## What's in v0.9 (Systems Redesign)
- **Auto-walk & dual speed controls:** Crew marches automatically along the winding trail with separate saved **Travel Speed** (1x/2x/4x) and **Fight Speed** (1x/2x/4x) buttons.
- **Market Stall between every fight:** Free 4-offer market stall (pick 2) with attack buffs, heal all, gear, unit upgrades, and Peasant recruits every ~3rd stall — replacing post-fight card screens. Swap team & bench right at every stall.
- **Boss Relics:** Bosses drop a 1-of-3 class-specific relic (Common / Rare / Epic / Legendary with special Legendary powers) plus bonus Crowns. Duplicates stack, owned relics show in the HUD, and the new **Relic Hunter** skill-tree node raises rare+ odds.
- **Reserve Bench & Team Management:** Max 5 active (3 front, 2 back) + 1–5 reserve bench slots (upgradable via **Reserve Bench** in the Skill Tree). Benched units earn 50% XP. Includes a Dismiss button, full-roster replacement picker, and a pre-boss swap prompt.
- **6 Full 3-Tier Class Trees (Lv 5 / 10 / 15):** Knight, Spearman, Monk, Berserker, plus new back-row ranged **Ranger** and **Mage** (43 distinct classes total with branching subclasses, abilities, tooltips, and ranged projectiles).
- **Safe Save Migration:** Migrates v0.4 saves cleanly to v0.9 (preserving Crowns & valid upgrades, migrating speed settings, refunding any removed node).

## Credits & Licences (all CC0 1.0 / MIT)
- **KayKit Character Pack: Adventurers (1.0)**, **Skeletons (1.0)**, and **Medieval Hexagon Pack (1.0)** by Kay Lousberg (https://www.kaylousberg.com) — **CC0 1.0 Public Domain**.
- **"Medieval: Minstrel Dance"** by RandomMind (OpenGameArt.org) — **CC0 1.0 Public Domain**.
- **"RPG Battle Theme II"** by CleytonKauffman (OpenGameArt.org) — **CC0 1.0 Public Domain**.
- **Three.js r160** — MIT licence.
