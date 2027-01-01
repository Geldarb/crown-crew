// Crown Crew v1.1.1 - Linear auto-walk runs, 10-rank Mastery + Perks, Class Skill-Tree Nodes.
// boss relics (4 rarities + Legendary specials), reserve bench & dismiss, 6 full 3-tier class trees.
import * as THREE from '../vendor/three.module.js';
import * as M from './models.js';
import * as D from './data.js';
import {
  VERSION, MONSTERS, BIOMES, TREE, loadSave, writeSave, nodeState, buyNode,
  bonuses, actOf, isBossFight, crownsFor, levelOf,
} from './data.js';
import { createAudio } from './audio.js';
import { createFX } from './fx.js';
import { createWorld, roadX } from './world.js';
import { loadCharacterModels, isModelsReady, createCrewRig, createMonsterRig } from './characters.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SEED = params.get('seed');

function makeRng(seed) {
  const initial = seed >>> 0;
  let a = initial;
  const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.seed = initial;
  f.getState = () => a >>> 0;
  return f;
}
const randomSeed = () => (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
let rng = makeRng(SEED ? +SEED : randomSeed());

const store = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
let save = loadSave(store);
const persist = () => writeSave(store, save);

const AudioFX = createAudio(() => save);
window.addEventListener('pointerdown', () => AudioFX.unlock(), { passive: true });
window.addEventListener('click', (e) => {
  AudioFX.unlock();
  if (e.target && e.target.closest && e.target.closest('button')) AudioFX.click();
});

loadCharacterModels();

// ---------------- Renderer ----------------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 360);
const hemi = new THREE.HemisphereLight('#e4f5ff', '#4f7d36', 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6d6', 1.85);
sun.position.set(8, 16, 10);
scene.add(sun);
scene.fog = new THREE.Fog('#c8e8fa', 42, 175);
scene.background = new THREE.Color('#8fd0ff');

const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.8 ? 66 : 55;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', () => { resize(); if (run) fitRosterNames(); });
resize();

// ---------------- Shadows & Market Stall Tent ----------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

class Pool {
  constructor(geo, cap, material = flatMat) {
    this.cap = cap; this.count = 0;
    this.mesh = new THREE.InstancedMesh(geo, material, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  begin() { this.count = 0; }
  push(px, py, pz, ry, sx, sy, sz) {
    if (this.count >= this.cap) return;
    _p.set(px, py, pz); _q.setFromAxisAngle(_up, ry); _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    this.mesh.setMatrixAt(this.count++, _m);
  }
  end() { this.mesh.count = this.count; this.mesh.instanceMatrix.needsUpdate = true; }
}

const shadowGeo = new THREE.CircleGeometry(0.48, 12); shadowGeo.rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.24, depthWrite: false });
const shadows = new Pool(shadowGeo, 128, shadowMat);
const marketPool = new Pool(M.blacksmithGeo(), 4, flatMat);

const world = createWorld(scene, hemi, sun);
const fx = createFX(scene);

// ---------------- Rig pools ----------------
const crewRigs = new Map();
const monsterRigs = new Map();
let menuRigs = [];
let menuBuiltReady = false;

function clearCrewRigs() {
  for (const { rig } of crewRigs.values()) { scene.remove(rig.root); rig.dispose(); }
  crewRigs.clear();
}
function clearMonsterRigs() {
  for (const { rig } of monsterRigs.values()) { scene.remove(rig.root); rig.dispose(); }
  monsterRigs.clear();
}
function clearMenuRigs() {
  for (const r of menuRigs) { scene.remove(r.root); r.dispose(); }
  menuRigs = []; menuBuiltReady = false;
}
function syncCrewRigPruning() {
  if (!run) return;
  const activeIds = new Set(run.team.map(c => c.id));
  for (const [id, entry] of crewRigs.entries()) {
    if (!activeIds.has(id)) { scene.remove(entry.rig.root); entry.rig.dispose(); crewRigs.delete(id); }
  }
}

function getCrewRig(c) {
  const ready = isModelsReady();
  let entry = crewRigs.get(c.id);
  if (!entry || entry.cls !== c.cls || (!entry.builtReady && ready)) {
    if (entry) { scene.remove(entry.rig.root); entry.rig.dispose(); }
    const rig = createCrewRig(c.cls);
    scene.add(rig.root);
    entry = { rig, cls: c.cls, builtReady: ready };
    crewRigs.set(c.id, entry);
  }
  return entry.rig;
}

function getMonsterRig(m) {
  const ready = isModelsReady();
  let entry = monsterRigs.get(m);
  const usesModel = m.kind === 'skeleton' || m.kind === 'bandit' || m.kind === 'cultist' || m.kind === 'boss_witch' || m.kind === 'boss_boneking';
  if (!entry || (!entry.builtReady && ready && usesModel)) {
    if (entry) { scene.remove(entry.rig.root); entry.rig.dispose(); }
    const eliteCol = m.eliteMod ? D.ELITE_MODS[m.eliteMod]?.colour : null;
    const rig = createMonsterRig(m.kind, !!m.armoured, eliteCol);
    scene.add(rig.root);
    entry = { rig, builtReady: ready };
    monsterRigs.set(m, entry);
  }
  return entry.rig;
}

function ensureMenuRigs() {
  const ready = isModelsReady();
  if (menuRigs.length && (menuBuiltReady || !ready)) return;
  clearMenuRigs();
  const showcase = [
    ['knight', -1.6, -1.6, 0.2],
    ['ranger', 0, -1.2, 0],
    ['mage', 1.6, -1.6, -0.2],
    ['berserker', -0.85, -3.1, 0.12],
    ['monk', 0.85, -3.1, -0.12],
  ];
  for (const [cls, x, z, ry] of showcase) {
    const rig = createCrewRig(cls);
    rig.root.position.set(roadX(0) + x, 0, z);
    rig.root.rotation.y = ry;
    rig.setState('idle');
    scene.add(rig.root);
    menuRigs.push(rig);
  }
  menuBuiltReady = ready;
}

// ---------------- World & Run state ----------------
const CREW_SPEED = 9.0;
const SLOT_POS = [
  { ox: -1.5, oz: 0 }, { ox: 0, oz: 0 }, { ox: 1.5, oz: 0 },
  { ox: -0.85, oz: 1.9 }, { ox: 0.85, oz: 1.9 },
];

let mode = 'menu'; // menu | run | fight | stall | event | relic | pick | class | form | relics | bestiary | end
let paused = false;
let simScale = 1;
let run = null;
let biomeIdx = 0;
let camX = roadX(0), camY = 5.4, camZOff = 8.4, camLookY = 1.8, camLookZOff = -14, camRoll = 0;
let stepTimer = 0;

function decorate(m) {
  const cx = run ? roadX(run.dist) : roadX(0);
  m.x = cx; m.z = run ? run.z : 0;
  m.anim = Math.random() * 6.28; m.bob = Math.random() * 6.28;
  m.lunge = 0; m.hit = 0; m.acted = 0;
  return m;
}

function newRun() {
  clearCrewRigs();
  clearMonsterRigs();
  clearMenuRigs();
  const b = bonuses(save);
  run = {
    z: 0, x: 0, dist: 0,
    team: [], bench: [], relics: [],
    bonus: b, saveRef: save, lastStandMul: 1,
    atkBuff: 1, shield: 0,
    fightNo: 1, fightsWon: 0, kills: 0, bosses: 0, elites: 0, eventCrowns: 0,
    nextFightDist: 24,
    marketDist: -1, marketVisited: true,
    eventDist: -1, eventVisited: true, activeEvent: null, seenEvents: [],
    eliteStallBonus: false, lastKiller: null,
    bossSwapped: false,
    monsters: [], encounterDist: 0, hornPlayed: false,
    travelSpeed: save.travelSpeed || 1,
    fightSpeed: save.fightSpeed || 1,
    time: 0, fightTime: 0,
    phase: 'crew', phaseT: 0, round: 0,
    secondWindUsed: false,
    offers: null, picksLeft: 0, picksTotal: 2, stallHeading: '🏪 Market Stall', pickedOffers: [], pendingOffer: null, pendingOfferIdx: -1, pickMode: 'offer',
    relicChoices: null,
    lastRecruitOffer: null,
    queue: [],
    formReturn: 'run',
    relicsReturn: 'run',
  };
  run.crew = run.team;
  run.uid = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  Object.defineProperty(run, 'battleRng', { value: () => rng(), enumerable: false, configurable: true });
  run.team.push(decorate(D.makeMember(1, b.startLevel, b, run.relics)));
  if (rng() < b.companion) run.team.push(decorate(D.makeMember(0, 1, b, run.relics)));
  for (const m of run.team) if (D.nextChoicesFor(m)) run.queue.push(m.id);
  layoutCrew();
  biomeIdx = 0;
  applyBiome(0);
  camX = roadX(0);
  prepareEncounter();
}

function layoutCrew() {
  const cx = run ? roadX(run.dist) : roadX(0);
  for (const c of run.team) {
    if (c.x == null || Number.isNaN(c.x)) decorate(c);
    const p = SLOT_POS[c.slot] || SLOT_POS[1];
    c.ox = p.ox; c.oz = p.oz; c.row = c.slot < 3 ? 0 : 1;
    if (mode === 'menu') { c.x = cx + c.ox; c.z = (run ? run.z : 0) + c.oz; }
  }
  syncCrewRigPruning();
}

function crewAlive() { let n = 0; for (const c of run.team) if (c.alive) n++; return n; }
function allMembers() { return run ? [...run.team, ...run.bench] : []; }
function memberById(id) { return allMembers().find(m => m.id === id); }

function prepareEncounter() {
  clearMonsterRigs();
  const mons = D.makeMonsters(run.fightNo, rng);
  const boss = mons.find(m => D.isBossKind(m.kind));
  const others = mons.filter(m => !D.isBossKind(m.kind));
  const rank = { goblin: 0, wolf: 0, bandit: 1, troll: 1, skeleton: 2, cultist: 2, wraith: 2 };
  others.sort((a, b) => rank[a.kind] - rank[b.kind]);
  const cols = Math.max(1, Math.min(5, others.length));
  others.forEach((m, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, others.length - row * cols), col = i - row * cols;
    const spacing = others.some(o => o.kind === 'troll') ? 1.55 : 1.25;
    m.ox = (col - (inRow - 1) / 2) * spacing;
    m.oz = -row * 1.4;
    m.anim = rng() * 6.28; m.lunge = 0; m.hit = 0;
  });
  if (boss) {
    const depth = Math.ceil(others.length / cols) * 1.4;
    boss.ox = 0; boss.oz = -depth - 1.3;
    boss.anim = 0; boss.lunge = 0; boss.hit = 0;
  }
  run.monsters = mons;
  for (const m of mons) D.recordBestiary(save, m.kind, false);
  persist();
  run.encounterDist = run.nextFightDist;
  run.hornPlayed = false;
}

function biomeFor(idx) { return BIOMES[idx % BIOMES.length]; }
function applyBiome(idx) { biomeIdx = idx; world.applyBiome(biomeFor(idx)); }

// ---------------- Floating texts ----------------
const floatPool = [];
function floatText(text, wx, wy, wz, cls = '', dur = 0.65) {
  let f = floatPool.find(x => !x.active);
  if (!f) {
    const el = document.createElement('div'); el.className = 'float';
    $('app').appendChild(el);
    f = { el, active: false }; floatPool.push(f);
  }
  f.active = true; f.t = 0; f.dur = dur; f.wx = wx; f.wy = wy; f.wz = wz;
  f.el.textContent = text; f.el.className = 'float ' + cls; f.el.style.opacity = '1';
}
const _v3 = new THREE.Vector3();
function project(wx, wy, wz) {
  _v3.set(wx, wy, wz).project(camera);
  return [(_v3.x * 0.5 + 0.5) * window.innerWidth, (-_v3.y * 0.5 + 0.5) * window.innerHeight, _v3.z];
}
function updateFloats(dt) {
  for (const f of floatPool) {
    if (!f.active) continue;
    f.t += dt;
    if (f.t >= f.dur) { f.active = false; f.el.style.opacity = '0'; continue; }
    const p = f.t / f.dur;
    const [sx, sy] = project(f.wx, f.wy + p * 1.4, f.wz);
    f.el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    f.el.style.opacity = String(1 - p * p);
  }
}

let bannerTimer = 0;
let turnRibbonTimer = 0;
let camZoom = null;
const __v11 = { closeups: 0, banners: 0, slashes: 0 };
if (typeof window !== 'undefined') window.__v11 = __v11;

const CLASS_PORTRAIT = {
  peasant: '🧑‍🌾', knight: '🛡️', spearman: '🔱', monk: '🙏', berserker: '🪓',
  ranger: '🏹', squire: '⚔️', axeman: '🪓', duelist: '🤺', mage: '🧙', bard: '🎵',
};

function showTurnBanner(text, kind = 'player') {
  const el = $('turnRibbon');
  if (!el) return;
  el.textContent = text;
  el.className = 'turn-ribbon show ' + kind;
  const b = $('banner');
  if (b && b.classList.contains('show')) { b.classList.remove('show'); bannerTimer = 0; }
  const sp = run ? run.fightSpeed : 1;
  turnRibbonTimer = Math.max(0.16, 0.44 / Math.max(1, sp * 0.85));
  __v11.banners++;
}

function triggerCamCloseUp(wx, wy, wz, kind = 'skill') {
  if (!run || mode !== 'fight') return;
  const sp = run.fightSpeed || 1;
  const dur = Math.max(0.12, (kind === 'boss' ? 0.42 : 0.34) / Math.max(1, sp * 0.85));
  const cz = run.z;
  const baseX = run.fightRoadX ?? roadX(run.encounterDist);
  const dx = wx - baseX;
  camZoom = {
    t: 0, dur, kind,
    tx: wx - Math.sign(dx || 1) * 1.15,
    ty: Math.max(1.75, wy + 0.55),
    tzOff: (wz - cz) + (kind === 'boss' ? 5.2 : 3.9),
    lx: wx, ly: wy + 0.1, lzOff: wz - cz,
  };
  __v11.closeups++;
}
function banner(text, dur = 1.0) { const b = $('banner'); b.textContent = text; b.classList.add('show'); bannerTimer = dur; }

// ---------------- Combat ----------------
const TURN_TIME = 0.36;
const INTRO_TIME = 0.28;

function startFight() {
  mode = 'fight';
  fightCheckpoint = buildRunSnapshot('fight-start');
  saveCurrentRun();
  run.phase = 'intro'; run.phaseT = 0; run.round = 0;
  run.fightTime = 0;
  run.fightStart = performance.now();
  layoutCrew();
  run.fightFront = run.z;
  run.fightRoadX = roadX(run.encounterDist);
  AudioFX.setMusicMode('battle');
  const startEv = D.startFightRelics(run);
  if (startEv.length) showEvents(startEv);
  if (isBossFight(run.fightNo)) { const bk = run.monsters.find(m => D.isBossKind(m.kind)); banner('⚔️ BOSS: ' + (bk ? MONSTERS[bk.kind].name : 'Boss') + '!', 1.6); AudioFX.boss(); }
  else if (typeof run.legacyElite === 'boolean' ? run.legacyElite : D.isEliteFight(run.fightNo)) {
    const em = run.monsters[0]?.eliteMod ? D.ELITE_MODS[run.monsters[0].eliteMod] : null;
    if (!run.hornPlayed) { run.hornPlayed = true; AudioFX.boss(); }
    banner('☠️ ELITE CAMP: ' + (em ? em.ico + ' ' + em.name : 'Elite') + '!', 1.6);
  } else { if (!run.hornPlayed) { run.hornPlayed = true; AudioFX.horn(); } banner('Fight ' + run.fightNo, 0.85); }
  updateHud();
}

function livingMonsters() { return run.monsters.filter(m => m.alive); }
function monsterX(m) {
  // Keep wide monster lines inside narrow portrait screens.
  const spread = camera.aspect < 0.5 ? 0.72 : camera.aspect < 0.8 ? 0.88 : 1;
  return m.ox * spread;
}

function monsterPos(m) {
  const inFightView = mode !== 'run' && mode !== 'menu';
  const base = inFightView ? run.fightFront : run.z - (run.encounterDist - run.dist);
  const rx = inFightView ? (run.fightRoadX ?? roadX(run.encounterDist)) : roadX(run.encounterDist);
  return [monsterX(m) + rx, base - 4.3 + m.oz];
}

function showEvents(events) {
  const sp = run ? run.fightSpeed : 1;
  for (const e of events) {
    if (e.type === 'skill') {
      const src = memberById(e.src);
      if (src) {
        src.lunge = 1;
        const cr = crewRigs.get(src.id)?.rig;
        if (cr) cr.triggerAttack(sp);
        fx.spawnSkillBurst(src.x, 1.35, src.z, D.CLASSES[e.cls]?.colour || '#ffd84d');
        triggerCamCloseUp(src.x, 1.45, src.z, 'skill');
        fx.addShake(0.18);
        AudioFX.skill();
        floatText(e.ico + ' ' + e.name + '!', src.x, 2.45 + (src.slot % 3) * 0.52, src.z, 'skill', 1.05);
      }
    } else if (e.type === 'revive') {
      const c = e.target;
      fx.spawnSkillBurst(c.x, 1.2, c.z, '#9effa8');
      AudioFX.revive();
      floatText('💫 Second Wind!', c.x, 2.65, c.z, 'revive', 1.15);
    } else if (e.type === 'hit') {
      const src = memberById(e.src);
      if (src) {
        src.lunge = 1;
        const cr = crewRigs.get(src.id)?.rig;
        if (cr) cr.triggerAttack(sp);
      }
      const mr = monsterRigs.get(e.target)?.rig;
      if (mr) {
        if (!e.target.alive) mr.triggerDeath();
        else mr.triggerHit(sp);
      }
      const [x, z] = monsterPos(e.target);
      const isB = D.isBossKind(e.target.kind);
      const hy = isB ? 2.4 : e.target.kind === 'troll' ? 1.6 : 1.05;
      if (e.proj && src) {
        fx.spawnProjectile(src.x, 1.35, src.z, x, hy, z, e.proj);
        if (e.proj === 'arrow') AudioFX.arrow();
        else AudioFX.spell(e.proj);
      }
      const big = e.crit || e.dmg >= 14 || isB || !e.target.alive;
      if (!e.proj) {
        fx.spawnSlash(x, hy, z, e.crit ? '#ffe866' : '#ffffff', e.crit ? 1.42 : 1.12);
        __v11.slashes++;
      }
      if (e.crit) triggerCamCloseUp(x, hy, z, 'crit');
      fx.spawnSparks(x, hy, z, e.crit ? '#ffe866' : !e.target.alive ? '#ffec70' : '#ffd24a', e.crit ? 12 : big ? 8 : 4);
      fx.spawnBonk(x, hy, z, big);
      AudioFX.bonk(big);
      if (big) { fx.triggerHitStop(0.042); fx.addShake(isB ? 0.24 : 0.14); }
      if (!e.target.alive) {
        AudioFX.death();
        if (isB) {
          fx.triggerBossSlowMo();
          triggerCamCloseUp(x, hy + 0.4, z, 'boss');
          fx.spawnSparks(x, hy + 0.5, z, '#fff5a8', 18);
          AudioFX.horn();
        }
      }
      floatText((e.crit ? '💥 ' : '-') + Math.max(1, Math.round(e.dmg)) + (e.crit ? '!' : ''), x, isB ? 5.2 : e.target.kind === 'troll' ? 3.2 : 2.3, z, e.crit ? 'skill' : 'dmg-enemy');
    } else if (e.type === 'hurt') {
      if (e.src) {
        e.src.lunge = 1;
        const mr = monsterRigs.get(e.src)?.rig;
        if (mr) mr.triggerAttack(sp);
      }
      const c = e.target;
      const cr = crewRigs.get(c.id)?.rig;
      if (cr) {
        if (e.died) cr.triggerDeath();
        else cr.triggerHit(sp);
      }
      if (e.dmg >= 0.5) {
        const isBossAtk = !!(e.src && D.isBossKind(e.src.kind));
        const big = e.dmg >= 12 || isBossAtk;
        fx.spawnSlash(c.x, 1.15, c.z, isBossAtk ? '#ff7b54' : '#ffffff', isBossAtk ? 1.5 : 1.0);
        fx.spawnSparks(c.x, 1.1, c.z, '#ff8b6b', big ? 7 : 4);
        fx.spawnBonk(c.x, 1.1, c.z, big);
        if (isBossAtk) {
          const [bx, bz] = monsterPos(e.src);
          triggerCamCloseUp(bx, 2.4, bz, 'boss');
        }
        if (big) fx.addShake(isBossAtk ? 0.28 : 0.18);
        floatText('-' + Math.max(1, Math.round(e.dmg)), c.x, 2.1, c.z, 'dmg-crew');
      }
      if (e.died) { AudioFX.death(); floatText('✖', c.x, 2.6, c.z, 'dmg-crew'); }
    } else if (e.type === 'snared') {
      const [x, z] = monsterPos(e.target);
      floatText('❄️ Skipped!', x, 2.2, z, 'buff');
    } else if (e.type === 'absorb') {
      const c = e.target;
      floatText('✨' + Math.round(e.amt), c.x + 0.3, 2.5, c.z, 'buff');
    } else if (e.type === 'heal') {
      const src = memberById(e.src);
      if (src) {
        src.lunge = 1;
        const cr = crewRigs.get(src.id)?.rig;
        if (cr) cr.triggerAttack(sp);
      }
      const c = e.target;
      if (e.amt >= 0.5) floatText('+' + Math.max(1, Math.round(e.amt)), c.x, 2.2, c.z, 'heal');
    } else if (e.type === 'dodge') {
      if (e.side === 'crew') floatText('💨 Dodge!', e.target.x, 2.2, e.target.z, 'buff');
      else { const [x, z] = monsterPos(e.target); floatText('💨 Miss!', x, 2.0, z, 'idle'); }
    } else if (e.type === 'monBuff') {
      const [x, z] = monsterPos(e.target);
      floatText('🔮 +ATK/HP', x, 2.2, z, 'dmg-crew');
    } else if (e.type === 'enrage') {
      const boss = e.target || run.monsters.find(m => D.isBossKind(m.kind));
      const mr = boss ? monsterRigs.get(boss)?.rig : null;
      if (mr) mr.enraged = true;
      if (boss) { const [bx, bz] = monsterPos(boss); triggerCamCloseUp(bx, 2.8, bz, 'boss'); }
      banner(e.msg || '😡 Boss Phase 2!', 1.7);
      AudioFX.boss();
    } else if (e.type === 'idle') {
      const src = memberById(e.src);
      if (src) floatText('…', src.x, 2.1, src.z, 'idle');
    }
  }
}

function crewTurn() {
  const res = D.crewTurn(run, rng);
  showEvents(res.events);
  if (res.events.some(e => e.type === 'hit' && !e.proj)) AudioFX.swing();
  checkFightEnd();
}

function monsterTurn() {
  const res = D.monsterTurn(run, rng);
  showEvents(res.events);
  if (res.events.some(e => e.type === 'hurt')) AudioFX.hit();
  updateHud();
  checkFightEnd();
}

function checkFightEnd() {
  if (mode !== 'fight') return;
  const r = D.battleOver(run);
  if (r === 'win') return winFight();
  if (r === 'lose') return loseRun();
}

function winFight() {
  fightCheckpoint = null;
  run.fightsWon++;
  run.lastFightSecs = (performance.now() - run.fightStart) / 1000;
  save.totalFights = (save.totalFights || 0) + 1;
  const kills = run.monsters.length;
  save.totalKills = (save.totalKills || 0) + kills;
  for (const m of run.monsters) D.recordBestiary(save, m.kind, true);

  const boss = isBossFight(run.fightNo);
  if (boss) {
    run.bosses++;
    if (run.fightNo === 10) save.ach.boss1 = true;
    if (run.fightNo === 20) save.ach.boss2 = true;
  }
  if (run.fightNo >= 8 && !save.ach.fight8) { save.ach.fight8 = true; banner('🙏 Achievement: Monk class unlocked in Skill Tree!', 2.0); }
  if (save.totalFights >= 20 && !save.ach.fights20) { save.ach.fights20 = true; banner('🏹 Achievement: Ranger class unlocked in Skill Tree!', 2.0); }
  if (save.totalFights >= 10 && !save.ach.fights10) { save.ach.fights10 = true; banner('🛡️ Achievement: Squire class unlocked in Skill Tree!', 2.0); }
  if (save.totalFights >= 15 && !save.ach.fights15) { save.ach.fights15 = true; banner('🤺 Achievement: Duelist class unlocked in Skill Tree!', 2.0); }
  if (save.totalKills >= 50 && !save.ach.kills50) { save.ach.kills50 = true; banner('🪓 Achievement: Axeman class unlocked in Skill Tree!', 2.0); }
  if (save.totalKills >= 100 && !save.ach.kills100) { save.ach.kills100 = true; banner('🔮 Achievement: Mage class unlocked in Skill Tree!', 2.0); }
  persist();

  run.shield = 0;
  AudioFX.win();
  const ev = D.grantXp(run, 6 + kills * 1.5 + (boss ? 12 : 0));
  const ups = [...new Set(ev.filter(e => e.type === 'level').map(e => e.id))];
  if (ups.length) setTimeout(() => { if (run) for (const id of ups) { const m = memberById(id); if (m && m.slot >= 0) floatText('Lv ' + m.level + '!', m.x, 2.4, m.z, 'buff'); } }, 120);
  for (const m of allMembers()) {
    if (m.alive && m.skills.includes('secondwind')) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2);
    if (D.nextChoicesFor(m) && !run.queue.includes(m.id)) run.queue.push(m.id);
  }

  const elite = typeof run.legacyElite === 'boolean' ? run.legacyElite : D.isEliteFight(run.fightNo);
  delete run.legacyElite;
  D.grantMasteryXp(save, run, boss ? 25 : elite ? 15 : 10);
  persist();
  const eliteRelicOdds = 0.30 + (run.bonus.eliteHunter || 0) * 0.15;
  if (elite) {
    run.elites++;
    run.eliteStallBonus = true;
    banner('☠️ Elite Cleared! +' + (15 + (run.bonus.eliteHunter || 0) * 10) + ' 👑 & Bonus Stall Loot!', 1.6);
  }
  if (boss) {
    showRelicPick(true);
  } else if (elite && rng() < eliteRelicOdds) {
    showRelicPick(false);
  } else {
    processQueue('next');
  }
}

function loseRun() {
  mode = 'end';
  AudioFX.setMusicMode('travel');
  AudioFX.lose();
  finishRun();
}

// ---------------- Boss Relic Pick (1 of 3) & Owned Relics Modal ----------------
let relicWasBoss = true;
function showRelicPick(wasBoss = true, restore = false) {
  relicWasBoss = wasBoss;
  mode = 'relic';
  $('relicTitle').textContent = wasBoss ? '👑 Boss Defeated!' : '☠️ Elite Relic Drop!';
  if (!restore) run.relicChoices = D.makeRelicChoices(run, rng);
  const list = $('relicPickList');
  list.innerHTML = '';
  run.relicChoices.forEach((r, i) => {
    const b = document.createElement('button');
    b.className = 'relic-card ' + r.rarity;
    b.dataset.i = i;
    b.innerHTML = `<div class="ri">${r.ico}</div><div class="rg"><div class="rn">${r.name} <span class="rtag">${D.RELIC_RARITIES[r.rarity].name}</span></div><div class="rd">${r.desc}</div></div>`;
    b.addEventListener('click', () => pickRelic(i));
    list.appendChild(b);
  });
  hideAllScreens();
  show('screen-relic-pick');
}

function pickRelic(i) {
  if (mode !== 'relic' || !run.relicChoices || !run.relicChoices[i]) return;
  const r = run.relicChoices[i];
  run.relics.push(r);
  D.recalcAll(run);
  AudioFX.card();
  banner(`${r.ico} Claimed ${r.name}!`, 1.5);
  hide('screen-relic-pick');
  updateHud();
  processQueue(relicWasBoss ? 'nextBoss' : 'next');
}

function openRelics() {
  if (!run) return;
  run.relicsReturn = mode;
  mode = 'relics';
  const el = $('ownedRelicsList');
  if (!run.relics.length) {
    el.innerHTML = '<p>No relics yet. Defeat a Boss (every 10th fight) to claim a class relic!</p>';
  } else {
    const grouped = new Map();
    for (const r of run.relics) {
      const cur = grouped.get(r.id);
      if (cur) cur.count++;
      else grouped.set(r.id, { ...r, count: 1 });
    }
    el.innerHTML = [...grouped.values()].map(r =>
      `<div class="relic-card ${r.rarity}"><div class="ri">${r.ico}</div><div class="rg"><div class="rn">${r.name}${r.count > 1 ? ' ×' + r.count : ''} <span class="rtag">${D.RELIC_RARITIES[r.rarity].name}</span></div><div class="rd">${r.desc}</div></div></div>`
    ).join('');
  }
  hideAllScreens();
  show('screen-relics');
}

// ---------------- Market Stall (Free, Pick 2 of 4 + Team/Bench swap) ----------------
function marchToNextStall(wasBoss) {
  hideAllScreens();
  run.fightNo++;
  run.bossSwapped = false;
  run.monsters = [];
  clearMonsterRigs();
  run.marketDist = run.dist + 15;
  run.marketVisited = false;
  const wantEvent = !isBossFight(run.fightNo) && (run.fightNo % 2 === 0 || rng() < 0.4);
  run.eventDist = wantEvent ? run.dist + 29 : -1;
  run.eventVisited = !wantEvent;
  run.nextFightDist = run.dist + 44 + Math.min(10, Math.floor(run.fightNo * 0.4));
  mode = 'run';
  AudioFX.setMusicMode('travel');
  if (wasBoss) {
    const idx = actOf(run.fightNo);
    applyBiome(idx);
    banner('🌲 Entering: ' + biomeFor(idx).name, 1.8);
  }
  prepareEncounter();
  layoutCrew();
  updateHud();
}

function openMarketStall(picks = 2, heading = '🏪 Market Stall') {
  mode = 'stall';
  run.marketVisited = true;
  const eliteBonus = !!run.eliteStallBonus && heading === '🏪 Market Stall';
  run.eliteStallBonus = false;
  const totalPicks = picks + (eliteBonus ? 1 : 0) + (run.bonus.ksFortune && heading !== '🧰 War Chest' ? 1 : 0);
  run.offers = D.makeStallOffers(run, rng, eliteBonus);
  run.picksTotal = totalPicks;
  run.picksLeft = totalPicks;
  run.stallHeading = eliteBonus ? '☠️ Elite Loot Stall' : heading;
  run.pickedOffers = [];
  AudioFX.stall();
  renderMarketStall();
  hideAllScreens();
  show('screen-stall');
}

function renderMarketStall() {
  $('stallTitle').textContent = run.stallHeading || '🏪 Market Stall';
  $('stallSub').textContent = `Free! Pick ${run.picksTotal} of ${run.offers.length} offers (${run.picksLeft} left)`;
  const list = $('stallList');
  list.classList.toggle('five', run.offers.length >= 5);
  list.innerHTML = '';
  run.offers.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'card ' + o.cls + (run.pickedOffers.includes(i) ? ' picked' : '');
    b.dataset.i = i;
    b.disabled = run.pickedOffers.includes(i);
    const gearRarity = o.rarity && D.GEAR_RARITIES[o.rarity];
    const rarityHtml = gearRarity ? '<span class="card-rarity ' + o.rarity + '">' + gearRarity.name + '</span>' : '';
    b.innerHTML = rarityHtml + `<div class="ico">${o.ico}</div><div class="amt">${o.title}</div><div class="sub2">${o.sub}</div>`;
    b.addEventListener('click', () => pickOffer(i));
    list.appendChild(b);
  });
}

function pickOffer(i) {
  if (mode !== 'stall' || run.pickedOffers.includes(i) || run.picksLeft <= 0) return;
  const o = run.offers[i];
  if (o.kind === 'recruit') {
    if (D.recruitStatus(run) === 'full') {
      run.pendingOffer = o; run.pendingOfferIdx = i; run.pickMode = 'replace';
      showPickMember(o, true);
      return;
    }
    const res = D.applyOffer(run, o);
    if (res.member) {
      if (res.where === 'team') decorate(res.member);
      if (D.nextChoicesFor(res.member)) run.queue.push(res.member.id);
    }
    finishOfferPick(i);
    return;
  }
  if (D.offerNeedsMember(o)) {
    run.pendingOffer = o; run.pendingOfferIdx = i; run.pickMode = 'offer';
    showPickMember(o, false);
    return;
  }
  // Immediate buff / healAll
  D.applyOffer(run, o);
  if (o.kind === 'healAll') {
    // Recreate rigs for revived crew members
    for (const c of run.team) {
      const entry = crewRigs.get(c.id);
      if (entry && entry.rig.dead) { scene.remove(entry.rig.root); entry.rig.dispose(); crewRigs.delete(c.id); }
    }
  }
  finishOfferPick(i);
}

function finishOfferPick(i) {
  run.pickedOffers.push(i);
  run.picksLeft--;
  AudioFX.card();
  layoutCrew();
  updateHud();
  if (run.picksLeft <= 0) {
    hide('screen-stall');
    processQueue('travel');
  } else {
    mode = 'stall';
    renderMarketStall();
    hideAllScreens();
    show('screen-stall');
  }
}

const fmt = n => Math.round(Number(n) || 0).toLocaleString('en-GB');
const pct = n => Math.round((Number(n) || 0) * 100) + '%';
function gearInfo(k, it) {
  const rarity = D.GEAR_RARITIES[it?.rarity] || D.GEAR_RARITIES.common;
  const tier = D.GEAR_TIERS[it?.q] || D.GEAR_TIERS[0];
  return { rarity, name: tier.name + ' ' + D.GEAR[k].name, ico: D.GEAR[k].ico };
}
function gearChip(k, it) {
  const g = gearInfo(k, it);
  return `<span class="gear-chip" style="color:${g.rarity.colour};border-color:${g.rarity.colour}">${g.ico} ${g.name} (${g.rarity.name})</span>`;
}
function gearText(m) {
  return ['sword', 'shield', 'helmet'].map(k => {
    const it = m.gear?.[k];
    return it ? k + it.q + (it.rarity || '') : '';
  }).join(',');
}
function memberLocation(m, isBench = run?.bench.includes(m)) {
  return isBench ? 'Bench' : (m.slot < 3 ? 'Front' : 'Back');
}
function memberTitle(m, isBench) {
  const c = D.CLASSES[m.cls];
  return `${c.ico} ${c.name} · Lv ${fmt(m.level)} · ${memberLocation(m, isBench)}${m.alive ? '' : ' · Fallen'}`;
}
function hpNumber(m) {
  return m.alive ? Math.min(m.maxHp, Math.max(0, Math.ceil(m.hp))) : 0;
}
function unitCardHTML(m, extra = '', isBench = run?.bench.includes(m), action = '') {
  const c = D.CLASSES[m.cls];
  const ratio = m.alive ? Math.max(0, Math.min(100, m.hp / Math.max(1, m.maxHp) * 100)) : 0;
  const gear = ['sword', 'shield', 'helmet'].filter(k => m.gear?.[k]).map(k => gearChip(k, m.gear[k])).join('');
  const passives = (m.skills || []).filter(k => D.SKILLS[k]).map(k => `<span class="gear-chip passive-chip">${D.SKILLS[k].ico} ${D.SKILLS[k].name}</span>`).join('');
  return `<div class="pn">${memberTitle(m, isBench)}</div>
    <div class="uc-stats">
      <div class="pbar" aria-label="Health"><i style="width:${ratio}%"></i><span>HP ${fmt(hpNumber(m))} / ${fmt(m.maxHp)}</span></div>
      <div class="uc-combat"><span>⚔️ ATK <b>${fmt(m.atk)}</b></span><span>🛡️ DEF <b>${pct(m.def)}</b></span>${action}</div>
    </div>
    <div class="uc-gear">${gear || '<span class="uc-none">No gear</span>'}${passives}</div>
    ${c.skill ? `<div class="pd uc-skill"><b>⚡ ${c.skill.name}</b>: ${c.skill.desc}</div>` : ''}${extra}`;
}
function attachUnitInspect(el, getId, choose = null) {
  let timer = null, x0 = 0, y0 = 0, moved = false, held = false;
  const cancel = () => { if (timer) clearTimeout(timer); timer = null; };
  el.addEventListener('pointerdown', e => {
    cancel(); moved = false; held = false; x0 = e.clientX; y0 = e.clientY;
    if (e.target.closest('.uc-choose')) return;
    timer = setTimeout(() => {
      timer = null; held = true;
      const id = getId();
      if (id != null) openUnitDetail(id);
    }, 480);
  });
  el.addEventListener('pointermove', e => {
    if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) { moved = true; cancel(); }
  });
  el.addEventListener('pointerup', cancel);
  el.addEventListener('pointercancel', () => { cancel(); moved = true; });
  el.addEventListener('pointerleave', cancel);
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('click', e => {
    if (held) { held = false; e.stopImmediatePropagation(); e.preventDefault(); return; }
    const btn = e.target.closest('.uc-choose');
    if (btn) {
      e.stopImmediatePropagation();
      if (choose && !btn.disabled) choose();
      return;
    }
    if (moved && e.detail !== 0) { moved = false; e.stopImmediatePropagation(); return; }
    const id = getId();
    if (id != null) { e.stopImmediatePropagation(); openUnitDetail(id); }
  }, true);
}
function memberRow(m, extra, isBench = false, canChoose = true) {
  const b = document.createElement('div');
  b.className = 'pick unit-card' + (m.alive ? '' : ' down') + (canChoose ? '' : ' unavailable');
  b.dataset.id = m.id;
  b.tabIndex = 0;
  b.setAttribute('role', 'group');
  const label = run.pickMode === 'replace' ? 'Replace' : (run.pendingOffer?.kind === 'gear' ? 'Equip' : 'Choose');
  const action = `<button type="button" class="uc-choose"${canChoose ? '' : ' disabled'}>${label}</button>`;
  b.innerHTML = unitCardHTML(m, extra, isBench, action);
  attachUnitInspect(b, () => m.id, canChoose ? () => applyPendingOffer(m) : null);
  b.addEventListener('keydown', e => {
    if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openUnitDetail(m.id); }
  });
  return b;
}

let detailState = null;
function openUnitDetail(id) {
  if (!run) return;
  const m = memberById(id);
  if (!m) return;
  const c = D.CLASSES[m.cls];
  const rb = D.relicBonusesFor(run.relics, m.cls);
  const mb = D.masteryBonusesFor(save, m.cls);
  const cb = D.classTreeBonusesFor(save, m.cls);
  const root = D.classRoot(m.cls);
  const mastery = save.mastery?.[root] || { xp: 0, rank: 0, perks: {} };
  const nextMastery = D.MASTERY_RANKS[mastery.rank];
  const af = k => D.gearAffixSum(m, k);
  let crit = 0;
  if (m.cls === 'marksman') crit += 0.30;
  if (m.cls === 'sniper') crit = 1;
  if (m.cls === 'ravager') crit += 0.25;
  if (rb.specials.has('spearCrit')) crit += 0.30;
  crit = Math.min(1, crit + mb.crit + cb.crit + af('crit'));
  const dodge = Math.min(0.65, (c.dodge || 0) + (rb.specials.has('duelistDodge') ? 0.15 : 0) + mb.dodge + cb.dodge + af('dodge'));
  const ls = (m.cls === 'wildheart' ? 0.30 : 0) + (rb.specials.has('zerkLifesteal') ? 0.20 : 0) + (run.bonus.ksMight ? 0.10 : 0) + mb.lifesteal + cb.lifesteal + af('lifesteal');
  const charge = D.SKILL_GAIN + (run.bonus.ksFaith ? 8 : 0) + mb.charge + cb.charge + af('charge');
  const stats = [
    ['Health', fmt(hpNumber(m)) + ' / ' + fmt(m.maxHp)],
    ['Attack', fmt(m.atk)],
    ['With warband buff', fmt(m.atk * (run.atkBuff || 1))],
    ['Defence', pct(m.def)],
    ['Critical chance', pct(crit)],
    ['Dodge', pct(dodge)],
    ['Lifesteal', pct(ls)],
    ['Thorns', fmt(af('thorns')) + (m.skills.includes('thorns') ? ' + Thorns' : '')],
    ['Level XP', m.level >= D.MAX_LEVEL ? 'Max level' : fmt(m.xp) + ' / ' + fmt(D.xpNeeded(m.level))],
    ['Skill charge', fmt(m.skillCharge || 0) + ' / ' + fmt(D.SKILL_MAX)],
    ['Charge per turn', '+' + fmt(charge)],
    ['Upgrade base stats', '+' + fmt(m.bonusAtk) + ' ATK, +' + fmt(m.bonusHp) + ' HP'],
    ['Damage dealt', fmt(m.stats?.dealt)],
    ['Damage taken', fmt(m.stats?.taken)],
    ['Kills', fmt(m.stats?.kills)],
    ['Team shield', fmt(run.shield)],
  ];
  const gear = ['sword', 'shield', 'helmet'].map(k => {
    const it = m.gear[k];
    if (!it) return `<div class="ud-item"><span class="uc-none">${D.GEAR[k].ico} ${D.GEAR[k].name}: empty</span></div>`;
    const value = k === 'shield' ? '+' + pct(it.val) + ' DEF' : '+' + fmt(it.val) + (k === 'sword' ? ' base ATK' : ' base HP');
    const affixes = it.affixes?.length ? it.affixes.map(a => '<div class="ud-affix">• ' + (a.text || D.GEAR_AFFIXES[a.id]?.fmt(a.val) || '') + '</div>').join('') : '<div class="ud-affix">No affixes</div>';
    return `<div class="ud-item">${gearChip(k, it)} <b>${value}</b>${affixes}</div>`;
  }).join('');
  const relics = run.relics.filter(r => r.cls === root);
  const relicHTML = relics.length ? relics.map(r => {
    const rr = D.RELIC_RARITIES[r.rarity] || D.RELIC_RARITIES.common;
    return `<div class="ud-item"><b style="color:${rr.colour}">${r.ico} ${r.name} (${rr.name})</b><div>${r.desc}</div></div>`;
  }).join('') : '<div class="uc-none">No relics affect this unit.</div>';
  const passives = (m.skills || []).filter(k => D.SKILLS[k]).map(k => `<div class="ud-item"><b>${D.SKILLS[k].ico} ${D.SKILLS[k].name}</b>: ${D.SKILLS[k].desc}</div>`).join('');
  const masteryHTML = D.BASE_CLASSES.includes(root)
    ? `<b>${D.CLASSES[root].name} · Rank ${fmt(mastery.rank)} / ${D.MASTERY_RANKS.length}</b><div>${fmt(mastery.xp)} XP${nextMastery ? ' · next rank at ' + fmt(nextMastery.xp) + ' XP' : ' · maximum rank'}</div><div>Mastery bonuses: +${pct(mb.hp - 1)} HP, +${pct(mb.atk - 1)} ATK, +${pct(mb.skillPow - 1)} skill power, +${fmt(mb.charge)} charge</div>`
    : 'Choose a class at level 5 to build mastery.';
  $('unitTitle').textContent = c.name + ' details';
  $('unitBody').innerHTML = `
    <div class="pn ud-name">${memberTitle(m)}</div>
    <p>${c.desc || ''}</p>
    <section><h3>Stats</h3><div class="ud-grid">${stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div></section>
    <section><h3>Gear</h3>${gear}</section>
    <section><h3>Relics</h3>${relicHTML}</section>
    <section><h3>Skill</h3><div class="ud-item"><b>⚡ ${c.skill.name}</b><div>${c.skill.desc}</div></div>
      ${passives ? '<h3 class="ud-subhead">Passives</h3>' + passives : '<div class="uc-none">No passive skills learned.</div>'}</section>
    <section><h3>Mastery</h3><div class="ud-item">${masteryHTML}</div></section>`;
  $('unitBody').scrollTop = 0;
  const action = $('btnUnitChoose');
  const picking = mode === 'pick' && !!run.pendingOffer;
  action.classList.toggle('hidden', !picking);
  if (picking) {
    const o = run.pendingOffer;
    action.disabled = o.kind === 'skill' && m.skills.includes(o.skill);
    action.textContent = action.disabled ? 'Already knows this' : run.pickMode === 'replace' ? 'Replace ' + c.name : (o.kind === 'gear' ? 'Equip on ' : 'Choose ') + c.name;
  }
  if (!detailState) detailState = { wasPaused: paused };
  detailState.id = id;
  paused = true;
  show('screen-unit');
}
function closeUnitDetail() {
  hide('screen-unit');
  if (detailState) paused = detailState.wasPaused;
  detailState = null;
}

function showPickMember(o, isReplace) {
  mode = 'pick';
  hideAllScreens();
  if (isReplace) {
    $('pickTitle').textContent = 'Team & Bench Full!';
    $('pickSub').textContent = 'Who leaves to make room for the new Peasant? Tap a card for details.';
  } else {
    $('pickTitle').textContent = o.kind === 'gear' ? 'Equip ' + o.title : o.title;
    $('pickSub').textContent = o.sub + '. Tap or hold a card for details.';
  }
  const list = $('pickList');
  list.innerHTML = '';
  const addGroup = (label, arr, isBench) => {
    if (!arr.length) return;
    const hdr = document.createElement('div');
    hdr.className = 'pick-sub-hdr';
    hdr.textContent = label;
    list.appendChild(hdr);
    for (const m of arr) {
      let extra = '';
      const known = !isReplace && o.kind === 'skill' && m.skills.includes(o.skill);
      if (!isReplace && o.kind === 'gear' && m.gear[o.gear]) {
        const g = gearInfo(o.gear, m.gear[o.gear]);
        extra = '<div class="pd uc-replace">Replaces ' + g.name + ' (' + g.rarity.name + ')</div>';
      }
      if (known) extra = '<div class="pd uc-replace">Already knows this</div>';
      const b = memberRow(m, extra, isBench, !known);
      list.appendChild(b);
    }
  };
  addGroup('Active Team', run.team, false);
  addGroup('Reserve Bench', run.bench, true);
  show('screen-pick');
}

function applyPendingOffer(m) {
  if (mode !== 'pick' || !run.pendingOffer) return;
  const o = run.pendingOffer;
  const i = run.pendingOfferIdx;
  const res = D.applyOffer(run, o, m);
  if (res.member && res.where === 'team') decorate(res.member);
  if (res.member && D.nextChoicesFor(res.member)) run.queue.push(res.member.id);
  run.pendingOffer = null;
  hide('screen-pick');
  finishOfferPick(i);
}

// ---------------- 3-Tier Class Tree Picker (Lv 5 / Lv 10 / Lv 15) ----------------
let queueDoneCb = null;
function runQueueFlow(key) {
  if (key === 'next') return marchToNextStall(false);
  if (key === 'nextBoss') return marchToNextStall(true);
  if (key === 'start' && run.bonus.warChest > 0) return openMarketStall(1, '🧰 War Chest');
  mode = 'run'; hideAllScreens(); updateHud();
}
function processQueue(onDone) {
  if (typeof onDone === 'string') {
    run.afterQueue = onDone;
    queueDoneCb = () => runQueueFlow(onDone);
  } else if (onDone) queueDoneCb = onDone;
  run.activeClassId = null;
  while (run.queue.length) {
    const id = run.queue.shift();
    const m = memberById(id);
    if (m && D.nextChoicesFor(m)) { showClassChoice(m); return; }
  }
  const cb = queueDoneCb;
  queueDoneCb = null;
  run.afterQueue = null;
  if (cb) cb();
  scheduleRunSave();
}

function showClassChoice(m) {
  mode = 'class';
  run.activeClassId = m.id;
  hideAllScreens();
  const choices = D.nextChoicesFor(m);
  const isBase = m.cls === 'peasant';
  const avail = isBase ? D.availableClasses(run.bonus) : choices;
  const tierLbl = isBase ? 'Level 5! Choose a Class' : (D.CLASSES[m.cls].tier === 1 ? 'Level 10! Choose a Subclass' : 'Level 15! Master Specialisation');
  $('classTitle').textContent = tierLbl;
  $('classSub').textContent = memberTitle(m) + ' is ready to promote. ';
  const inspectBtn = document.createElement('button');
  inspectBtn.type = 'button'; inspectBtn.className = 'class-unit-btn'; inspectBtn.textContent = 'View unit';
  $('classSub').appendChild(inspectBtn);
  attachUnitInspect(inspectBtn, () => m.id);
  const list = $('classList');
  list.innerHTML = '';
  for (const cls of choices) {
    const c = D.CLASSES[cls];
    const ok = avail.includes(cls);
    const treeNode = TREE.find(n => n.id === cls);
    const lockMsg = treeNode && treeNode.achievement
      ? `Unlock in Skill Tree (${D.ACH_TEXT[treeNode.achievement]})`
      : 'Unlock in Skill Tree';
    const b = document.createElement('button');
    b.className = 'class-opt';
    b.dataset.cls = cls;
    b.disabled = !ok;
    b.style.borderColor = ok ? c.colour : '#7a6a55';
    b.innerHTML = `<div class="ci">${c.ico}</div><div class="cn">${c.name}</div><div class="cd">${ok ? c.desc : lockMsg}</div><div class="cskill">⚡ <b>${c.skill.name}</b>: ${c.skill.desc}</div><div class="cstats">Base HP ${fmt(c.hp)} · ATK ${fmt(c.atk)} · DEF ${pct(c.def)}</div>`;
    b.addEventListener('click', () => chooseClass(m, cls));
    list.appendChild(b);
  }
  show('screen-class');
}

function chooseClass(m, cls) {
  const choices = D.nextChoicesFor(m);
  if (mode !== 'class' || !choices || !choices.includes(cls)) return;
  if (m.cls === 'peasant' && !D.availableClasses(run.bonus).includes(cls)) return;
  D.promote(m, cls, run.bonus, run.relics);
  AudioFX.win();
  banner(D.CLASSES[cls].ico + ' ' + D.CLASSES[cls].name + '!', 1.3);
  hide('screen-class');
  if (D.nextChoicesFor(m)) run.queue.unshift(m.id);
  processQueue();
}

// ---------------- Formation, Reserve Bench & Dismiss ----------------
// sel: null | { kind: 'active', slot: 0..4 } | { kind: 'bench', idx: 0..4 }
let formSel = null;
function openFormation(from = 'run') {
  if (!run) return;
  run.formReturn = from;
  mode = 'form';
  formSel = null;
  hideAllScreens();
  $('formTitle').textContent = from === 'preboss' ? '👑 Boss Ahead! Swap Team & Bench?' : 'Team & Bench';
  $('btnFormDone').textContent = from === 'preboss' ? '⚔️ Fight Boss!' : 'Done';
  renderFormation();
  show('screen-form');
}

function selectedMemberObj() {
  if (!formSel || !run) return null;
  if (formSel.kind === 'active') return run.team.find(x => x.slot === formSel.slot) || null;
  return run.bench[formSel.idx] || null;
}

function renderFormation() {
  const g = $('formGrid');
  g.innerHTML = '';
  const mkRow = (label, slots) => {
    const row = document.createElement('div'); row.className = 'form-row';
    row.innerHTML = `<div class="rl">${label}</div>`;
    for (const s of slots) {
      const m = run.team.find(x => x.slot === s);
      const isSel = formSel && formSel.kind === 'active' && formSel.slot === s;
      const b = document.createElement('button');
      b.className = 'slot' + (m ? ' filled' : '') + (isSel ? ' sel' : '') + (m && !m.alive ? ' down' : '');
      b.dataset.slot = s;
      b.innerHTML = m
        ? `<div class="si">${D.CLASSES[m.cls].ico}</div><div class="sn">${D.CLASSES[m.cls].name}</div><div class="sl">Lv ${fmt(m.level)}<br>HP ${fmt(hpNumber(m))}/${fmt(m.maxHp)}</div>`
        : '<div class="sl">Empty</div>';
      b.addEventListener('click', () => tapSlot({ kind: 'active', slot: s }));
      row.appendChild(b);
    }
    g.appendChild(row);
  };
  mkRow('Front', D.FRONT_SLOTS);
  mkRow('Back', D.BACK_SLOTS);

  // Reserve Bench row
  const maxBench = run.bonus.bench || 1;
  const bRow = document.createElement('div');
  bRow.className = 'form-row bench-row';
  bRow.innerHTML = `<div class="rl">Bench</div>`;
  for (let i = 0; i < maxBench; i++) {
    const m = run.bench[i];
    const isSel = formSel && formSel.kind === 'bench' && formSel.idx === i;
    const b = document.createElement('button');
    b.className = 'slot' + (m ? ' filled' : '') + (isSel ? ' sel' : '') + (m && !m.alive ? ' down' : '');
    b.dataset.bench = i;
    b.innerHTML = m
      ? `<div class="si">${D.CLASSES[m.cls].ico}</div><div class="sn">${D.CLASSES[m.cls].name}</div><div class="sl">Lv ${m.level}</div>`
      : '<div class="sl">Bench</div>';
    b.addEventListener('click', () => tapSlot({ kind: 'bench', idx: i }));
    bRow.appendChild(b);
  }
  g.appendChild(bRow);

  const selM = selectedMemberObj();
  const canDismiss = !!selM && (run.team.length + run.bench.length > 1);
  $('btnFormDismiss').disabled = !canDismiss;
  const tip = $('formTip');
  if (tip) {
    if (selM) {
      tip.innerHTML = unitCardHTML(selM, '<div class="pd uc-hint">Tap or hold for full details</div>', formSel.kind === 'bench');
      tip.classList.add('unit-card');
    } else {
      tip.classList.remove('unit-card');
      tip.textContent = 'Tap a unit to inspect it, or tap two slots to swap. Hold a unit for full details.';
    }
  }
}

function tapSlot(target) {
  if (typeof target === 'number') target = { kind: 'active', slot: target };
  if (!formSel) {
    const hasUnit = target.kind === 'active'
      ? run.team.some(x => x.slot === target.slot)
      : !!run.bench[target.idx];
    if (hasUnit) { formSel = target; renderFormation(); }
    return;
  }
  if (formSel.kind === target.kind && (formSel.slot === target.slot && formSel.idx === target.idx)) {
    formSel = null; renderFormation(); return;
  }
  if (formSel.kind === 'active' && target.kind === 'active') {
    D.swapSlots(run.team, formSel.slot, target.slot);
  } else if (formSel.kind === 'active' && target.kind === 'bench') {
    D.swapTeamBench(run, formSel.slot, target.idx);
  } else if (formSel.kind === 'bench' && target.kind === 'active') {
    D.swapTeamBench(run, target.slot, formSel.idx);
  } else if (formSel.kind === 'bench' && target.kind === 'bench') {
    const a = run.bench[formSel.idx], b = run.bench[target.idx];
    if (a && b) { run.bench[formSel.idx] = b; run.bench[target.idx] = a; }
  }
  formSel = null;
  layoutCrew();
  renderFormation();
  scheduleRunSave();
}

function dismissSelected() {
  const m = selectedMemberObj();
  if (!m) return false;
  const ok = D.dismissMember(run, m.id);
  if (ok) {
    scheduleRunSave();
    formSel = null;
    layoutCrew();
    renderFormation();
    updateHud();
  }
  return ok;
}

function closeFormation() {
  hide('screen-form');
  if (run.formReturn === 'preboss') {
    run.bossSwapped = true;
    startFight();
    return;
  }
  if (run.formReturn === 'stall') {
    mode = 'stall';
    renderMarketStall();
    show('screen-stall');
    return;
  }
  mode = 'run';
  updateHud();
}


// ---------------- Random Road Events (v0.8) ----------------
function openRoadEvent(forcedId = null, restoring = false) {
  mode = 'event';
  run.eventVisited = true;
  run.activeEvent = forcedId
    ? (D.ROAD_EVENTS.find(e => e.id === forcedId) || D.pickRoadEvent(run, rng))
    : D.pickRoadEvent(run, rng);
  const ev = run.activeEvent;
  $('evIco').textContent = ev.ico;
  $('evTitle').textContent = ev.title;
  $('evText').textContent = ev.text;
  const box = $('evChoices');
  box.innerHTML = '';
  ev.choices.forEach((ch, idx) => {
    const b = document.createElement('button');
    b.className = 'ev-choice ' + (ch.tag || '');
    b.dataset.i = idx;
    b.textContent = ch.label;
    b.addEventListener('click', () => chooseEvent(idx));
    box.appendChild(b);
  });
  if (!restoring) AudioFX.stall();
  hideAllScreens();
  show('screen-event');
}

function chooseEvent(idx) {
  if (mode !== 'event' || !run.activeEvent) return;
  const res = D.applyRoadEvent(run, run.activeEvent, idx, rng);
  if (res.member && res.where === 'team') decorate(res.member);
  for (const m of allMembers()) if (D.nextChoicesFor(m) && !run.queue.includes(m.id)) run.queue.push(m.id);
  run.activeEvent = null;
  AudioFX.card();
  banner(res.msg || 'Onward!', 1.5);
  hide('screen-event');
  layoutCrew();
  updateHud();
  processQueue('travel');
}

// ---------------- Bestiary (v0.8) ----------------
function openBestiary() {
  mode = 'bestiary';
  const el = $('bestiaryList');
  const seenCount = D.MONSTER_KEYS.filter(k => save.bestiary?.[k]?.seen).length;
  el.innerHTML = `<p style="margin:0 0 6px;font-size:12px;opacity:.85">Discovered: ${seenCount} / ${D.MONSTER_KEYS.length} monsters &amp; bosses</p>` +
    D.MONSTER_KEYS.map(k => {
      const m = MONSTERS[k];
      const b = save.bestiary?.[k];
      if (!b || !b.seen) {
        return `<div class="best-card unseen"><div class="bi">${m.ico}</div><div class="bg"><div class="bn"><span>???</span><span>Kills: 0</span></div><div class="bd">Not yet encountered on the road.</div></div></div>`;
      }
      return `<div class="best-card"><div class="bi">${m.ico}</div><div class="bg"><div class="bn"><span>${m.name}${m.boss ? ' (Boss)' : ''}</span><span>☠️ ${b.kills}</span></div><div class="bs">Base HP ${m.hp} · Base ATK ${m.atk}</div><div class="bd">${m.desc}</div></div></div>`;
    }).join('');
  hideAllScreens();
  show('screen-bestiary');
}

// ---------------- Skip to Next Stop (Respects Stalls & Events!) ----------------
function skipToNextStop() {
  if (!run || mode !== 'run') return;
  let target = run.nextFightDist;
  if (!run.marketVisited && run.marketDist > run.dist) target = Math.min(target, run.marketDist);
  if (!run.eventVisited && run.eventDist > run.dist) target = Math.min(target, run.eventDist);
  const delta = Math.max(0, target - run.dist);
  if (delta <= 0) return;
  run.dist += delta;
  run.z -= delta;
  AudioFX.click();
  if (!run.marketVisited && run.marketDist > 0 && run.dist >= run.marketDist) { openMarketStall(); return; }
  if (!run.eventVisited && run.eventDist > 0 && run.dist >= run.eventDist) { openRoadEvent(); return; }
  if (run.dist >= run.nextFightDist) {
    if (isBossFight(run.fightNo) && !run.bossSwapped && (run.bench.length > 0 || run.team.length > 1)) openFormation('preboss');
    else startFight();
  }
}

// ---------------- End of run ----------------
function finishRun() {
  if (!run || run.ended) return;
  run.ended = true;
  fightCheckpoint = null;
  detailState = null;
  paused = false;
  const res = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses, elites: run.elites, eliteCrownBonus: (run.bonus.eliteHunter || 0) * 10, ksFortune: run.bonus.ksFortune }, run.bonus.crowns);
  res.total += (run.eventCrowns || 0);
  save.crowns += res.total;
  save.runs++;
  save.lastFinishedRun = run.uid || null;
  if (save.runs >= 3 && !save.ach.runs3) save.ach.runs3 = true;
  const newBest = Math.floor(run.dist) > (save.best || 0);
  save.best = Math.max(save.best || 0, Math.floor(run.dist));
  save.bestFight = Math.max(save.bestFight || 0, run.fightsWon);
  persist();
  clearSavedRun();
  const rows = [
    ['Reached fight ' + run.fightNo + ' · ' + fmt(Math.floor(run.dist)) + ' m', res.distance],
    ['Monsters slain ' + fmt(run.kills), res.kills],
    ['Fights won ' + run.fightsWon, res.fights],
    ['Elites beaten ' + (run.elites || 0), res.elites || 0],
    ['Bosses beaten ' + run.bosses, res.bosses],
  ];
  if (run.eventCrowns > 0) rows.push(['Road Event Crowns', run.eventCrowns]);

  // Populate Post-Run Stats Screen (#endStats)
  const membersAll = [...run.team, ...run.bench];
  const hiLvl = membersAll.reduce((mx, m) => Math.max(mx, m.level), 1);
  const mvp = membersAll.slice().sort((a, b) => (b.stats?.dealt || 0) - (a.stats?.dealt || 0))[0];
  const esEl = $('endStats');
  if (esEl) {
    esEl.innerHTML =
      `<div class="es-grid"><span>⚔️ Fights: <b>${run.fightsWon}</b></span><span>💀 Kills: <b>${run.kills}</b></span><span>☠️ Elites: <b>${run.elites || 0}</b></span><span>⭐ Max Lv: <b>${hiLvl}</b></span><span>🏺 Relics: <b>${run.relics.length}</b></span><span class="es-cause">Fallen to: <b>${run.lastKiller || 'Retreat'}</b></span></div>` +
      (mvp ? `<div class="es-mvp">🏆 MVP: ${D.CLASSES[mvp.cls].ico} ${D.CLASSES[mvp.cls].name} (Lv ${mvp.level}) — ${fmt(mvp.stats?.dealt || 0)} DMG</div>` : '') +
      membersAll.map(m => `<div class="es-unit"><span>${D.CLASSES[m.cls].ico} ${D.CLASSES[m.cls].name} Lv${m.level}</span><span>⚔️ ${fmt(m.stats?.dealt || 0)} · 🛡️ ${fmt(m.stats?.taken || 0)}</span></div>`).join('');
  }
  if (run.bonus.crowns > 1) rows.push(['Crown bonus +' + Math.round((run.bonus.crowns - 1) * 100) + '%', res.bonus]);
  const tally = $('tally');
  tally.innerHTML = rows.map((l, i) => `<div class="line" data-i="${i}"><span>${l[0]}</span><b>+${fmt(l[1])} 👑</b></div>`).join('') +
    `<div class="line total" data-i="t"><span>Total</span><b id="tallyTotal">0 👑</b></div>` +
    `<div class="line best" data-i="b">${newBest ? '🏆 New best distance!' : 'Best ' + save.best + ' m'} · Purse: ${fmt(save.crowns)} 👑</div>`;
  hideAllScreens();
  show('screen-end');
  hide('hud');
  const els = [...tally.querySelectorAll('.line')];
  els.forEach((el, i) => setTimeout(() => { el.classList.add('show'); AudioFX.coin(); }, 160 * (i + 1)));
  const totalEl = $('tallyTotal');
  const start = performance.now() + 160 * (rows.length + 1);
  const dur = 420;
  function tick(now) {
    if (!totalEl.isConnected) return;
    const t = Math.max(0, Math.min(1, (now - start) / dur));
    totalEl.textContent = fmt(res.total * t) + ' 👑';
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ---------------- HUD & screens ----------------
function show(id) {
  $(id).classList.remove('hidden');
  if (SCREENS.includes(id)) scheduleRunSave();
  syncOverlaySpeeds();
}
function hide(id) { $(id).classList.add('hidden'); if (typeof syncOverlaySpeeds === 'function' && id !== 'hud') syncOverlaySpeeds(); }
const SCREENS = ['screen-menu', 'screen-stall', 'screen-event', 'screen-bestiary', 'screen-relic-pick', 'screen-relics', 'screen-pick', 'screen-class', 'screen-form', 'screen-end', 'screen-tree', 'screen-pause', 'screen-how', 'screen-credits', 'screen-unit'];
function hideAllScreens() {
  if (detailState) closeUnitDetail();
  SCREENS.forEach(hide);
}

function updateHud() {
  if (!run) return;
  $('hudCrew').textContent = '👥 ' + crewAlive() + '/' + run.team.length + (run.bench.length ? ' (+' + run.bench.length + ')' : '');
  $('hudFight').textContent = (isBossFight(run.fightNo) ? '👑 ' : D.isEliteFight(run.fightNo) ? '☠️ ' : '') + 'Fight ' + run.fightNo;
  const est = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses, elites: run.elites, eliteCrownBonus: (run.bonus.eliteHunter || 0) * 10, ksFortune: run.bonus.ksFortune }, run.bonus.crowns).total;
  $('hudCrowns').textContent = '👑 ' + fmt(est);
  for (const [id, label, value] of [['btnTravelSpeed', 'Travel', run.travelSpeed], ['btnFightSpeed', 'Fight', run.fightSpeed]]) {
    const btn = $(id);
    const html = '<span class="speed-label">' + label + '</span><span class="speed-value">' + value + 'x</span>';
    if (btn.innerHTML !== html) btn.innerHTML = html;
    btn.setAttribute('aria-label', label + ' speed ' + value + 'x');
  }
  syncOverlaySpeeds();
  $('btnForm').style.display = mode === 'run' ? '' : 'none';
  $('btnSkip').style.display = mode === 'run' ? '' : 'none';
  const relBtn = $('btnRelics');
  if (run.relics.length > 0) {
    relBtn.classList.remove('hidden');
    relBtn.textContent = '🏺 ' + run.relics.length;
  } else {
    relBtn.classList.add('hidden');
  }
  const b = [];
  if (run.atkBuff > 1.001) b.push('<span>⚒️ +' + Math.round((run.atkBuff - 1) * 100) + '%</span>');
  if (run.shield > 0) b.push('<span>✨ ' + fmt(run.shield) + '</span>');
  $('hudBuffs').innerHTML = b.join('');
}

function refreshMenu() {
  refreshSavedRunMenu();
  $('menuCrowns').textContent = '👑 ' + fmt(save.crowns);
  $('menuBest').textContent = 'Best fight ' + (save.bestFight || 0);
  const vol = typeof save.volume === 'number' ? save.volume : 0.7;
  const mt = save.muted ? '🔇 Sound off' : vol >= 0.9 ? '🔊 Sound 100%' : vol >= 0.5 ? '🔉 Sound 65%' : '🔈 Sound 30%';
  $('btnMute').textContent = mt; $('btnPauseMute').textContent = mt;
}

function goMenu() {
  if (run && !run.ended) saveCurrentRun();
  if (detailState) closeUnitDetail();
  mode = 'menu'; paused = false; run = null;
  fightCheckpoint = null;
  queueDoneCb = null;
  hideAllScreens();
  clearCrewRigs();
  clearMonsterRigs();
  hide('hud'); hideAllScreens();
  AudioFX.setMusicMode('travel');
  biomeIdx = 0; applyBiome(0);
  camX = roadX(0);
  refreshMenu();
  show('screen-menu');
}

function startRun() {
  hideAllScreens();
  clearSavedRun();
  fightCheckpoint = null;
  queueDoneCb = null;
  if (!SEED) rng = makeRng(randomSeed());
  newRun();
  mode = 'run'; paused = false;
  show('hud');
  updateHud();
  if (run.queue.length) processQueue('start');
  else runQueueFlow('start');
  saveCurrentRun();
}

// ---------------- Skill Tree + Touch Tooltips ----------------
let treeReturn = 'menu';
let selectedNodeId = null;

function updateTreeTooltip(id) {
  selectedNodeId = id;
  const n = TREE.find(q => q.id === id);
  const buyBtn = $('btnTipBuy');
  if (!n) {
    $('tipIcon').textContent = '📜';
    $('tipName').textContent = 'Tap any upgrade';
    $('tipLvl').textContent = '';
    $('tipDesc').textContent = 'Tap or hold a node to see what it does, its current and next-level effect, and cost.';
    $('tipEffect').textContent = '';
    $('tipCost').textContent = '';
    buyBtn.classList.add('hidden');
    return;
  }
  const st = nodeState(save, n);
  $('tipIcon').textContent = n.icon;
  $('tipName').textContent = n.name;
  $('tipLvl').textContent = n.max > 1 ? `Lv ${st.lvl}/${n.max}` : (st.lvl > 0 ? 'Owned' : 'Unowned');
  $('tipDesc').textContent = n.desc;

  let eff = '';
  if (st.state === 'maxed') eff = 'Maxed: ' + D.nodeEffectText(n, st.lvl);
  else if (st.lvl > 0) eff = 'Current: ' + D.nodeEffectText(n, st.lvl) + '  →  Next: ' + D.nodeEffectText(n, st.lvl + 1);
  else eff = 'Next: ' + D.nodeEffectText(n, 1);
  $('tipEffect').textContent = eff;

  if (st.state === 'buyable') {
    $('tipCost').textContent = 'Cost: 👑 ' + st.cost;
    buyBtn.textContent = st.lvl > 0 ? 'Upgrade · 👑 ' + st.cost : 'Unlock · 👑 ' + st.cost;
    buyBtn.disabled = false;
    buyBtn.classList.remove('hidden');
  } else if (st.state === 'poor') {
    $('tipCost').textContent = 'Needs 👑 ' + st.cost + ' (have ' + save.crowns + ')';
    buyBtn.textContent = '👑 ' + st.cost;
    buyBtn.disabled = true;
    buyBtn.classList.remove('hidden');
  } else if (st.state === 'locked') {
    const reqNames = n.req.map(r => TREE.find(q => q.id === r)?.name || r).join(', ');
    $('tipCost').textContent = '🔒 Requires: ' + reqNames;
    buyBtn.classList.add('hidden');
  } else if (st.state === 'achievement') {
    $('tipCost').textContent = '🔒 Achievement: ' + D.ACH_TEXT[n.achievement] + ' (then 👑 ' + st.cost + ')';
    buyBtn.classList.add('hidden');
  } else {
    $('tipCost').textContent = '✓ Fully upgraded';
    buyBtn.classList.add('hidden');
  }
}

function buySelectedNode() {
  if (!selectedNodeId) return false;
  const n = TREE.find(q => q.id === selectedNodeId);
  if (!n) return false;
  const st = nodeState(save, n);
  if (st.state !== 'buyable') return false;
  const r = buyNode(save, selectedNodeId);
  if (r.ok) { persist(); AudioFX.buy(); renderTree(); updateTreeTooltip(selectedNodeId); return true; }
  return false;
}

let activeBranch = 'might';
let activeProgTab = 'tree'; // 'tree' | 'mastery'

function setProgTab(tab) {
  activeProgTab = tab;
  $('tabTree').classList.toggle('active', tab === 'tree');
  $('tabMastery').classList.toggle('active', tab === 'mastery');
  $('branchTabs').classList.toggle('hidden', tab !== 'tree');
  $('treeScroll').classList.toggle('hidden', tab !== 'tree');
  $('treeTip').classList.toggle('hidden', tab !== 'tree');
  $('masteryPanel').classList.toggle('hidden', tab !== 'mastery');
  if (tab === 'tree') renderTree();
  else renderMastery();
}

function setTreeBranch(branchId) {
  activeBranch = branchId;
  const firstInBranch = TREE.find(n => n.branch === branchId);
  if (firstInBranch) selectedNodeId = firstInBranch.id;
  renderTree();
  updateTreeTooltip(selectedNodeId);
}

function renderBranchTabs() {
  const el = $('branchTabs');
  el.innerHTML = D.TREE_BRANCHES.map(b =>
    `<button class="btab${b.id === activeBranch ? ' active' : ''}" data-b="${b.id}">${b.ico} ${b.name}</button>`
  ).join('');
  el.querySelectorAll('.btab').forEach(btn => {
    btn.addEventListener('click', () => setTreeBranch(btn.dataset.b));
  });
}

function renderTree() {
  $('treeCrowns').textContent = '👑 ' + fmt(save.crowns);
  renderBranchTabs();
  const branchNodes = TREE.filter(n => n.branch === 'all' || n.branch === activeBranch);
  const tree = $('tree');
  const rows = Math.max(...branchNodes.map(n => n.row)) + 1;
  const rowH = 104;
  tree.style.height = rows * rowH + 14 + 'px';
  const pos = (n) => ({ x: 18 + n.col * 32, y: n.row * rowH + 10 });
  let svg = '<svg viewBox="0 0 100 ' + (rows * rowH + 14) + '" preserveAspectRatio="none">';
  for (const n of branchNodes) {
    for (const r of n.req) {
      const p = branchNodes.find(q => q.id === r);
      if (!p) continue;
      const a = pos(p), b = pos(n);
      const on = levelOf(save, r) > 0;
      svg += `<line x1="${a.x}" y1="${a.y + 40}" x2="${b.x}" y2="${b.y + 40}" stroke="${on ? '#e8c36a' : '#7a6a55'}" stroke-width="1.2" vector-effect="non-scaling-stroke" />`;
    }
  }
  svg += '</svg>';
  let html = svg;
  for (const n of branchNodes) {
    const st = nodeState(save, n);
    const p = pos(n);
    let cls = 'node';
    if (n.unit) cls += ' unit';
    if (n.classBoost) cls += ' cls-boost';
    if (n.keystone) cls += ' keystone';
    if (st.state === 'maxed') cls += ' maxed';
    else if (st.state === 'locked' || st.state === 'achievement') cls += ' locked';
    else if (st.state === 'buyable') cls += ' avail';
    if (n.id === selectedNodeId) cls += ' selected';
    let label;
    if (st.state === 'maxed') label = n.max > 1 ? 'MAX' : 'Owned';
    else if (st.state === 'locked') label = '🔒 Locked';
    else if (st.state === 'achievement') label = '🔒 ' + D.ACH_TEXT[n.achievement];
    else label = '👑 ' + st.cost;
    const lvl = n.max > 1 ? `<div class="nl">Lv ${st.lvl}/${n.max}</div>` : (n.keystone ? '<div class="nl">KEYSTONE</div>' : '');
    html += `<button class="${cls}" data-id="${n.id}" style="left:${p.x}%;top:${p.y}px"><div class="ni">${n.icon}</div><div class="nn">${n.name}</div>${lvl}<div class="nc">${label}</div></button>`;
  }
  tree.innerHTML = html;
  tree.querySelectorAll('.node').forEach(btn => {
    const id = btn.dataset.id;
    let holdTimer = null, held = false;
    btn.addEventListener('pointerdown', () => {
      held = false;
      holdTimer = setTimeout(() => { held = true; selectTreeNode(id); }, 320);
    });
    const cancelHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
    btn.addEventListener('click', () => {
      cancelHold();
      if (held) { held = false; return; }
      if (selectedNodeId === id) { if (!buySelectedNode()) selectTreeNode(id); }
      else selectTreeNode(id);
    });
  });
}

function renderMastery() {
  $('treeCrowns').textContent = '👑 ' + fmt(save.crowns);
  const el = $('masteryPanel');
  el.innerHTML = D.BASE_CLASSES.map(cls => {
    const c = D.CLASSES[cls];
    const e = D.masteryEntry(save, cls);
    const next = D.MASTERY_RANKS[e.rank];
    const prog = next ? Math.min(100, Math.round((e.xp / next.xp) * 100)) : 100;
    const canBuy = next && e.xp >= next.xp && save.crowns >= next.cost;
    const pickedTags = [6, 8].map(tier => {
      const choice = e.perks?.[tier];
      const pk = choice ? D.MASTERY_PERKS[cls]?.[tier]?.[choice] : null;
      return pk ? '<span class="mast-perk-tag">R' + tier + ' · ' + pk.sub + ': ' + pk.name + '</span>' : '';
    }).filter(Boolean).join('');
    let actionHtml = '';
    let perkRowHtml = '';
    if (!next) {
      actionHtml = '<button class="mast-btn" disabled>MAX</button>';
    } else if (next.perkTier) {
      const pair = D.MASTERY_PERKS[cls]?.[next.perkTier];
      actionHtml = '<button class="mast-btn" disabled>Pick<br>👑 ' + fmt(next.cost) + '</button>';
      if (pair) {
        perkRowHtml = '<div class="mast-perk-row">' + ['a', 'b'].map(k => {
          const pk = pair[k];
          return '<button type="button" class="mast-perk-btn" data-cls="' + cls + '" data-perk="' + k + '"' + (canBuy ? '' : ' disabled') + '>' +
            '<div class="pk-sub">' + pk.sub + ' Path</div>' +
            '<div class="pk-name">' + pk.name + ' · 👑 ' + fmt(next.cost) + '</div>' +
            '<div class="pk-desc">' + pk.desc + '</div></button>';
        }).join('') + '</div>';
      }
    } else {
      actionHtml = '<button class="mast-btn" data-cls="' + cls + '"' + (canBuy ? '' : ' disabled') + '>Rank ' + (e.rank + 1) + '<br>👑 ' + fmt(next.cost) + '</button>';
    }
    const sub = next
      ? 'XP ' + fmt(e.xp) + '/' + fmt(next.xp) + ' · Next: ' + next.desc
      : 'XP ' + fmt(e.xp) + ' · Grandmaster! All 10 ranks unlocked.';
    return '<div class="mast-card" data-cls="' + cls + '">' +
      '<div class="mast-top"><div class="mi">' + c.ico + '</div><div class="mg">' +
      '<div class="mn"><span>' + c.name + '</span><span>Rank ' + e.rank + '/' + D.MASTERY_RANKS.length + '</span></div>' +
      '<div class="md">' + sub + '</div>' +
      (pickedTags ? '<div class="mast-perks-picked">' + pickedTags + '</div>' : '') +
      '<div class="mast-bar"><i style="width:' + prog + '%"></i></div></div>' + actionHtml + '</div>' +
      perkRowHtml + '</div>';
  }).join('');
  el.querySelectorAll('.mast-btn[data-cls]').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = D.buyMasteryRank(save, btn.dataset.cls);
      if (r.ok) { persist(); AudioFX.buy(); renderMastery(); }
    });
  });
  el.querySelectorAll('.mast-perk-btn[data-cls]').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = D.buyMasteryRank(save, btn.dataset.cls, btn.dataset.perk);
      if (r.ok) { persist(); AudioFX.buy(); renderMastery(); }
    });
  });
}

function selectTreeNode(id) {
  const n = TREE.find(q => q.id === id);
  if (n && n.branch && n.branch !== 'all') activeBranch = n.branch;
  selectedNodeId = id;
  renderTree();
  updateTreeTooltip(id);
}
function openTree(from, tab = 'tree') {
  treeReturn = from;
  hideAllScreens();
  selectedNodeId = selectedNodeId || 'root';
  setProgTab(tab);
  updateTreeTooltip(selectedNodeId);
  show('screen-tree');
}

// ---------------- Buttons ----------------
$('btnPlay').addEventListener('click', () => { AudioFX.unlock(); startRun(); });
$('btnTree').addEventListener('click', () => openTree('menu', 'tree'));
$('tabTree').addEventListener('click', () => setProgTab('tree'));
$('tabMastery').addEventListener('click', () => setProgTab('mastery'));
$('btnTipBuy').addEventListener('click', () => buySelectedNode());
$('btnTreeBack').addEventListener('click', () => {
  hide('screen-tree');
  if (treeReturn === 'end') show('screen-end'); else { show('screen-menu'); refreshMenu(); }
});
$('btnSpend').addEventListener('click', () => openTree('end'));
$('btnAgain').addEventListener('click', () => startRun());
$('btnEndMenu').addEventListener('click', goMenu);
$('btnMenu').addEventListener('click', () => { if (mode === 'run' || mode === 'fight') { paused = true; show('screen-pause'); refreshMenu(); } });
$('btnResume').addEventListener('click', () => { paused = false; hide('screen-pause'); });
$('btnPauseBack').addEventListener('click', () => { paused = false; hide('screen-pause'); });
$('btnQuit').addEventListener('click', () => { hide('screen-pause'); paused = false; if (run) { mode = 'end'; finishRun(); } });

// Separate Travel Speed & Fight Speed buttons (1x / 2x / 4x, saved locally)
$('btnTravelSpeed').addEventListener('click', () => {
  if (!run) return;
  run.travelSpeed = run.travelSpeed === 1 ? 2 : run.travelSpeed === 2 ? 4 : 1;
  save.travelSpeed = run.travelSpeed;
  persist(); updateHud();
});
$('btnFightSpeed').addEventListener('click', () => {
  if (!run) return;
  run.fightSpeed = run.fightSpeed === 1 ? 2 : run.fightSpeed === 2 ? 4 : 1;
  save.fightSpeed = run.fightSpeed;
  persist(); updateHud();
});

$('btnRelics').addEventListener('click', openRelics);
$('btnRelicsBack').addEventListener('click', () => {
  hide('screen-relics');
  mode = run ? (run.relicsReturn || 'run') : 'menu';
});
$('btnStallForm').addEventListener('click', () => openFormation('stall'));
$('btnSkip').addEventListener('click', skipToNextStop);
$('btnBestiary').addEventListener('click', openBestiary);
$('btnBestiaryBack').addEventListener('click', () => { hide('screen-bestiary'); mode = 'menu'; show('screen-menu'); });
$('btnForm').addEventListener('click', () => { if (mode === 'run') openFormation('run'); });
$('btnFormDone').addEventListener('click', closeFormation);
$('btnFormAuto').addEventListener('click', () => { D.autoFormation(run.team); layoutCrew(); formSel = null; renderFormation(); });
$('btnFormDismiss').addEventListener('click', dismissSelected);
$('btnPickBack').addEventListener('click', () => {
  if (mode !== 'pick') return;
  run.pendingOffer = null;
  mode = 'stall';
  hide('screen-pick');
  show('screen-stall');
});

let howReturn = 'menu';
$('btnHow').addEventListener('click', () => { howReturn = 'menu'; hideAllScreens(); show('screen-how'); });
$('btnHow2').addEventListener('click', () => { howReturn = 'pause'; hide('screen-pause'); show('screen-how'); });
$('btnHowBack').addEventListener('click', () => { hide('screen-how'); show(howReturn === 'pause' ? 'screen-pause' : 'screen-menu'); });
$('btnCredits').addEventListener('click', () => { hideAllScreens(); show('screen-credits'); });
$('btnCreditsBack').addEventListener('click', () => { hide('screen-credits'); show('screen-menu'); });

function toggleMute() {
  const vol = typeof save.volume === 'number' ? save.volume : 0.7;
  if (save.muted) { save.muted = false; save.volume = 1.0; }
  else if (vol >= 0.9) { save.volume = 0.65; }
  else if (vol >= 0.5) { save.volume = 0.3; }
  else { save.muted = true; }
  AudioFX.syncMute();
  persist();
  refreshMenu();
}
$('btnMute').addEventListener('click', toggleMute);
$('btnPauseMute').addEventListener('click', toggleMute);

const canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
if (!canFs) document.querySelectorAll('.fs-btn').forEach(b => b.classList.add('hidden'));
function toggleFs() {
  const d = document;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
  else (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)?.call(d.documentElement);
}
$('btnFs').addEventListener('click', toggleFs);
$('btnPauseFs').addEventListener('click', toggleFs);

function checkRotate() {
  const rot = window.innerWidth > window.innerHeight && window.innerHeight < 460 && 'ontouchstart' in window;
  $('rotate').classList.toggle('hidden', !rot);
}
window.addEventListener('resize', checkRotate);
checkRotate();

// ---------------- Update (Auto-Walk + Separate Travel/Fight Speeds) ----------------
function updateRun(dt) {
  const tdt = dt * run.travelSpeed;
  run.time += tdt;
  const dz = CREW_SPEED * tdt;
  run.z -= dz;
  run.dist += dz;

  if (!run.monsters.length) prepareEncounter();

  // Market Stall stop between fights
  if (!run.marketVisited && run.marketDist > 0 && run.dist >= run.marketDist) {
    openMarketStall();
    return;
  }
  // Random Road Event stop between stall and fight
  if (!run.eventVisited && run.eventDist > 0 && run.dist >= run.eventDist) {
    openRoadEvent();
    return;
  }

  // Battle horn on monster approach
  if (!run.hornPlayed && run.encounterDist - run.dist < 18) {
    run.hornPlayed = true;
    AudioFX.horn();
  }

  // Rhythmic footsteps, armour clank, and dust puffs
  stepTimer -= tdt;
  if (stepTimer <= 0) {
    stepTimer = 0.33;
    const hasArmour = run.team.some(m => m.alive && D.classRoot(m.cls) === 'knight');
    AudioFX.footstep(hasArmour);
    for (const c of run.team) if (c.alive) fx.spawnDust(c.x, c.z);
  }

  if (run.dist >= run.nextFightDist) {
    if (isBossFight(run.fightNo) && !run.bossSwapped && (run.bench.length > 0 || run.team.length > 1)) {
      openFormation('preboss');
    } else {
      startFight();
    }
    return;
  }
  updateHud();
}

function updateFight(dt) {
  const fdt = dt * run.fightSpeed;
  run.fightTime += dt;
  run.phaseT += fdt;
  if (run.phase === 'intro') {
    if (run.phaseT >= INTRO_TIME) { run.phase = 'crew'; run.phaseT = 0; showTurnBanner('YOUR TURN!', 'player'); }
    return;
  }
  if (run.phaseT >= TURN_TIME) {
    run.phaseT = 0;
    if (run.phase === 'crew') { crewTurn(); if (mode === 'fight') { run.phase = 'monster'; showTurnBanner('ENEMY TURN', 'enemy'); } }
    else { monsterTurn(); if (mode === 'fight') { run.phase = 'crew'; run.round++; showTurnBanner('YOUR TURN!', 'player'); } }
  }
}

// ---------------- Draw ----------------
function drawUnits(t, dt) {
  shadows.begin();
  marketPool.begin();

  if (run) {
    const moving = mode === 'run';
    const sp = mode === 'fight' ? run.fightSpeed : run.travelSpeed;
    const roadCenter = roadX(run.dist);

    for (const c of run.team) {
      const rig = getCrewRig(c);
      if (!c.alive) {
        if (!rig.dead) rig.triggerDeath();
        rig.update(dt, sp, t);
        rig.root.visible = rig.deathTimer < 1.1;
        continue;
      }
      rig.root.visible = true;
      const tx = roadCenter + c.ox;
      const tz = run.z + c.oz;
      const kk = 1 - Math.exp(-dt * 12);
      c.x += (tx - c.x) * kk;
      c.z += (tz - c.z) * kk;
      c.lunge = Math.max(0, c.lunge - dt * 4.5 * sp);
      const lz = -Math.sin(c.lunge * Math.PI) * 0.65;

      rig.setState(moving ? 'walk' : 'idle');
      rig.syncGear(c.gear);
      rig.update(moving ? dt * Math.min(2.2, run.travelSpeed) : dt, sp, t);
      rig.root.position.set(c.x, 0, c.z + lz);
      rig.root.rotation.y = Math.PI;
      shadows.push(c.x, 0.02, c.z + lz, 0, 1.1, 1, 1.1);
    }

    // Visible Market Stall tent on the roadside between fights
    if (run.marketDist > 0) {
      const mz = run.z - (run.marketDist - run.dist);
      if (mz < run.z + 18 && mz > run.z - 120) {
        marketPool.push(roadX(run.marketDist) + 3.6, 0, mz, -Math.PI * 0.25, 1.1, 1.1, 1.1);
      }
    }

    const inFightView = mode !== 'run' && mode !== 'menu';
    const base = inFightView ? run.fightFront : run.z - (run.encounterDist - run.dist);
    const campRoadX = inFightView ? (run.fightRoadX ?? roadX(run.encounterDist)) : roadX(run.encounterDist);

    for (const m of run.monsters) {
      const rig = getMonsterRig(m);
      if (!m.alive) {
        if (!rig.dead) rig.triggerDeath();
        rig.update(dt, sp, t);
        rig.root.visible = rig.deathTimer < 0.9;
        continue;
      }
      rig.root.visible = true;
      m.lunge = Math.max(0, (m.lunge || 0) - dt * 4.5 * sp);
      const lz = Math.sin((m.lunge || 0) * Math.PI) * 0.65;
      rig.setState('idle');
      rig.update(dt, sp, t);
      const mx = monsterX(m) + campRoadX;
      const mz = base - 4.3 + m.oz + lz;
      rig.root.position.set(mx, 0, mz);
      rig.root.rotation.y = 0;
      const sr = MONSTERS[m.kind].r * 2.1;
      shadows.push(mx, 0.02, mz, 0, sr, 1, sr);
    }
  } else {
    ensureMenuRigs();
    for (const r of menuRigs) {
      r.update(dt, 1, t);
      shadows.push(r.root.position.x, 0.02, r.root.position.z, 0, 1.1, 1, 1.1);
    }
  }

  marketPool.end();
  shadows.end();
}

// HP / XP bars & bottom roster
const barPool = [];
function getBar(i) {
  while (barPool.length <= i) {
    const d = document.createElement('div');
    d.className = 'ubar';
    d.innerHTML = '<div class="lbl"></div><div class="hp"><i></i></div><div class="sk"><i></i></div><div class="xp"><i></i></div>';
    $('bars').appendChild(d);
    barPool.push(d);
  }
  return barPool[i];
}
function updateBars() {
  let i = 0;
  const visible = run && mode !== 'end' && mode !== 'menu';
  if (visible) {
    for (const c of run.team) {
      if (!c.alive) continue;
      const d = getBar(i++);
      const [x, y] = project(c.x, 2.05, c.z);
      d.style.display = '';
      d.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      d.className = 'ubar' + (c.slot >= 3 ? ' back' : '');
      d.querySelector('.hp i').style.width = Math.max(0, c.hp / c.maxHp * 100) + '%';
      d.querySelector('.hp i').style.background = c.hp / c.maxHp < 0.3 ? '#f0a04a' : '#4fd15a';
      const skEl = d.querySelector('.sk');
      skEl.style.display = '';
      const skPct = Math.min(100, ((c.skillCharge || 0) / D.SKILL_MAX) * 100);
      skEl.classList.toggle('hot', skPct >= 75);
      skEl.querySelector('i').style.width = skPct + '%';
      d.querySelector('.xp').style.display = '';
      d.querySelector('.xp i').style.width = Math.min(100, c.xp / D.xpNeeded(c.level) * 100) + '%';
    }
    const inFightView = mode !== 'run';
    const base = inFightView ? run.fightFront : run.z - (run.encounterDist - run.dist);
    const campRoadX = inFightView ? (run.fightRoadX ?? roadX(run.encounterDist)) : roadX(run.encounterDist);
    for (const m of run.monsters) {
      if (!m.alive) continue;
      const isB = D.isBossKind(m.kind);
      const h = m.kind === 'boss' ? 4.5 : isB ? 5.6 : m.kind === 'troll' ? 3.35 : 2.35;
      const [x, y, pz] = project(monsterX(m) + campRoadX, h, base - 4.3 + m.oz);
      if (pz > 1) continue;
      const d = getBar(i++);
      d.style.display = '';
      d.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      d.className = 'ubar foe' + (isB ? ' boss' : m.eliteMod ? ' elite' : '');
      d.querySelector('.lbl').textContent = isB ? MONSTERS[m.kind].name + (m.enraged ? ' ⚡' : '') : (m.eliteMod ? '☠️ ' + D.ELITE_MODS[m.eliteMod].ico : '');
      d.querySelector('.hp i').style.width = Math.max(0, m.hp / m.maxHp * 100) + '%';
      d.querySelector('.sk').style.display = 'none';
      d.querySelector('.xp').style.display = 'none';
    }
  }
  for (; i < barPool.length; i++) barPool[i].style.display = 'none';
  updateRoster(visible);
}

let rosterSig = '';
function updateRoster(visible) {
  const el = $('roster');
  if (!visible) { el.classList.add('hidden'); rosterSig = ''; return; }
  el.classList.remove('hidden');
  const sig = run.team.map(c => [c.id, c.cls, c.level, Math.ceil(c.hp), c.maxHp, Math.round(c.xp), c.skillCharge || 0, c.slot, c.alive, gearText(c)].join(',')).join('|');
  if (sig === rosterSig) return;
  rosterSig = sig;
  const order = run.team.slice().sort((a, b) => a.slot - b.slot);
  el.innerHTML = order.map(c => {
    const cl = D.CLASSES[c.cls];
    const ico = CLASS_PORTRAIT[D.classRoot(c.cls)] || '⚔️';
    return `<div class="rc${c.slot >= 3 ? ' back' : ''}${c.alive ? '' : ' down'}" data-id="${c.id}" role="button" tabindex="0" aria-label="${cl.name} details"><div class="rhead"><span class="rp">${ico}</span><div class="rmeta"><div class="rr">Lv${fmt(c.level)} · ${c.slot < 3 ? 'F' : 'B'}</div></div></div><div class="rn" title="${cl.name}">${cl.name}</div><div class="hp"><i style="width:${c.alive ? Math.max(0, c.hp / c.maxHp * 100) : 0}%"></i></div><div class="rh">${c.alive ? fmt(hpNumber(c)) + '/' + fmt(c.maxHp) : 'Fallen'}</div><div class="sk"><i style="width:${c.alive ? Math.min(100, ((c.skillCharge || 0) / D.SKILL_MAX) * 100) : 0}%"></i></div><div class="xp"><i style="width:${Math.min(100, c.xp / D.xpNeeded(c.level) * 100)}%"></i></div></div>`;
  }).join('');
  fitRosterNames();
}

let camLookX = 0;
function fitRosterNames() {
  for (const el of document.querySelectorAll('#roster .rn')) {
    el.style.fontSize = '';
    let size = 12;
    el.style.whiteSpace = 'nowrap';
    while (size > 10 && el.scrollWidth > el.clientWidth + 0.5) {
      size -= 0.5;
      el.style.fontSize = size + 'px';
    }
    if (el.scrollWidth > el.clientWidth + 0.5) {
      const full = el.title;
      if (full.includes(' ')) {
        el.style.whiteSpace = 'normal';
      } else {
        const short = full.slice(0, 6);
        el.textContent = short + '.';
      }
    }
  }
}
function updateCamera(dt) {
  const cz = run ? run.z : 0;
  const cd = run ? run.dist : 0;
  const stepDt = Math.min(0.05, dt || 0.016);
  const k = 1 - Math.exp(-stepDt * 6.0);
  const inTravel = run && mode === 'run';
  const inMenu = !run;

  let tX = roadX(cd + 1.5);
  let tY = 3.35;
  let tZOff = 7.2;
  let tLookX = tX;
  let tLookY = 1.85;
  let tLookZOff = -7.0;
  let tRoll = 0;

  if (inTravel) {
    const distToCamp = Math.max(0, run.encounterDist - run.dist);
    const approach = Math.max(0, Math.min(1, 1 - distToCamp / 18));
    tX = roadX(cd + 1.2);
    tY = 5.8 - approach * 0.15;
    tZOff = 11.8 - approach * 0.25;
    tLookX = tX + (roadX(cd + 16) - tX) * 0.42;
    tLookY = camera.aspect < 0.5 ? 1.8 : 1.0;
    tLookZOff = -12.0;
    const roadCurve = roadX(cd + 8) - roadX(cd);
    tRoll = Math.max(-0.025, Math.min(0.025, -roadCurve * 0.006));
  } else if (inMenu) {
    tX = roadX(0) - 0.8; tY = 5.2; tZOff = 10.0;
    tLookX = roadX(0) + 0.3; tLookY = 1.8; tLookZOff = -12.0;
  } else if (run) {
    const fxRoad = run.fightRoadX ?? roadX(run.encounterDist);
    const narrow = camera.aspect < 0.44 ? 1.04 : 1;
    const hasBoss = run.monsters.some(m => m.alive && D.isBossKind(m.kind));
    tX = fxRoad - 0.25;
    tY = hasBoss ? 6.2 : 6.0;
    tZOff = (hasBoss ? 12.5 : 12.0) * narrow * (camera.aspect < 0.5 ? 1.04 : 1);
    tLookX = fxRoad;
    tLookY = (hasBoss ? 2.0 : 1.8) + (camera.aspect < 0.5 ? 0.65 : 0);
    tLookZOff = -3.5;
  }

  if (camZoom && mode === 'fight') {
    camZoom.t += stepDt;
    if (camZoom.t >= camZoom.dur) {
      camZoom = null;
    } else {
      // Brief, gentle push-in that stays well behind the back row.
      const w = Math.sin((camZoom.t / camZoom.dur) * Math.PI);
      tZOff -= 0.8 * w;
      tY -= 0.35 * w;
      tX += (camZoom.lx - tX) * w * 0.10;
      tLookX += (camZoom.lx - tLookX) * w * 0.16;
    }
  } else if (camZoom && mode !== 'fight') {
    camZoom = null;
  }

  camX += (tX - camX) * k;
  camY += (tY - camY) * k;
  camZOff += (tZOff - camZOff) * k;
  camLookX += (tLookX - camLookX) * k;
  camLookY += (tLookY - camLookY) * k;
  camLookZOff += (tLookZOff - camLookZOff) * k;
  camRoll += (tRoll - camRoll) * k;

  const swayY = inTravel ? Math.sin(elapsed * 6.4) * 0.024 : 0;
  const swayX = inTravel ? Math.cos(elapsed * 3.2) * 0.018 : 0;
  const [shX, shY] = fx.getShakeOffset(elapsed);

  camera.position.set(camX + swayX + shX, camY + swayY + shY, cz + camZOff);
  camera.lookAt(camLookX, camLookY, cz + camLookZOff);
  camera.rotation.z += camRoll;
}

// ---------------- Loop ----------------
let last = performance.now();
let elapsed = 0;
const perf = { frames: 0, time: 0, fps: 0, worst: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.05, (now - last) / 1000);
  last = now;
  perf.frames++; perf.time += raw; if (raw > perf.worst) perf.worst = raw;
  if (perf.time >= 1) { perf.fps = Math.round(perf.frames / perf.time); perf.frames = 0; perf.time = 0; }
  const stepped = paused ? 0 : fx.stepTimers(raw);
  const dt = stepped * simScale;
  elapsed += dt;
  if (bannerTimer > 0) { bannerTimer -= raw; if (bannerTimer <= 0) $('banner').classList.remove('show'); }
  if (turnRibbonTimer > 0) { turnRibbonTimer -= raw; if (turnRibbonTimer <= 0) { const tr = $('turnRibbon'); if (tr) tr.classList.remove('show'); } }
  if (!paused && run) {
    if (mode === 'run') updateRun(dt);
    else if (mode === 'fight') updateFight(dt);
    if (run && mode === 'run' && now - lastRunSave > 1000) saveCurrentRun();
  }
  world.update(elapsed, dt, run, biomeIdx);
  drawUnits(elapsed, dt);
  updateCamera(raw);
  const curB = biomeFor(biomeIdx);
  fx.update(dt, elapsed, roadX(run ? run.dist : 0), run ? run.z : 0, biomeIdx, camera);
  AudioFX.update(raw, biomeIdx, !!(curB && curB.torches), !paused && mode !== 'end');
  updateFloats(raw);
  updateBars();
  renderer.render(scene, camera);
}

// ---------------- Service worker ----------------
if ('serviceWorker' in navigator && !location.search.includes('nosw')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      const prompt = (w) => {
        $('updateToast').classList.remove('hidden');
        $('btnUpdate').onclick = () => { w.postMessage({ type: 'SKIP_WAITING' }); };
      };
      if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) prompt(nw); });
      });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
  });
}

// ---------------- Speed controls on in-game menus ----------------
function syncOverlaySpeeds() {
  for (const id of SCREENS) {
    const screen = $(id);
    if (!screen || id === 'screen-menu') continue;
    let bar = screen.querySelector(':scope > .overlay-speeds');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'overlay-speeds';
      bar.innerHTML = '<button type="button" class="overlay-speed" data-speed="travel" aria-label="Travel speed"></button><button type="button" class="overlay-speed" data-speed="fight" aria-label="Fight speed"></button>';
      bar.addEventListener('click', e => {
        const b = e.target.closest('.overlay-speed');
        if (!b || !run) return;
        $(b.dataset.speed === 'travel' ? 'btnTravelSpeed' : 'btnFightSpeed').click();
        saveCurrentRun();
      });
      screen.prepend(bar);
    }
    const active = !!run && !run.ended && mode !== 'menu' && mode !== 'end';
    bar.classList.toggle('hidden', !active);
    screen.classList.toggle('has-speeds', active);
    if (active) {
      bar.querySelector('[data-speed="travel"]').textContent = '🏃 Travel ' + run.travelSpeed + 'x';
      bar.querySelector('[data-speed="fight"]').textContent = '⚔️ Fight ' + run.fightSpeed + 'x';
    }
  }
  // When dialogs are stacked, keep speed controls only on the topmost dialog.
  const opened = SCREENS.filter(id => id !== 'screen-menu' && $(id) && !$(id).classList.contains('hidden'));
  if (opened.length > 1) {
    let top = opened[0];
    for (const id of opened) {
      const z = parseInt(getComputedStyle($(id)).zIndex, 10) || 0;
      const tz = parseInt(getComputedStyle($(top)).zIndex, 10) || 0;
      const later = !!( $(top).compareDocumentPosition($(id)) & Node.DOCUMENT_POSITION_FOLLOWING );
      if (z > tz || (z === tz && later)) top = id;
    }
    for (const id of opened) {
      if (id !== top) $(id).querySelector(':scope > .overlay-speeds')?.classList.add('hidden');
    }
  }
  const overlay = !!run && !run.ended && mode !== 'menu' && mode !== 'end'
    && SCREENS.some(id => id !== 'screen-menu' && $(id) && !$(id).classList.contains('hidden'));
  $('hud').classList.toggle('under-overlay', overlay);
}

// ---------------- Persistent current run ----------------
const RUN_KEY = 'crowncrew.run.v1';
let fightCheckpoint = null;
let restoringRun = false;
let runSavePending = false;
let lastRunSave = 0;

function earnedCrowns(r = run) {
  if (!r) return 0;
  const res = crownsFor({
    distance: r.dist, kills: r.kills, fightsWon: r.fightsWon, bosses: r.bosses,
    elites: r.elites, eliteCrownBonus: (r.bonus.eliteHunter || 0) * 10, ksFortune: r.bonus.ksFortune,
  }, r.bonus.crowns);
  return res.total + (r.eventCrowns || 0);
}

function buildRunSnapshot(forceMode = null) {
  if (!run || run.ended) return null;
  const data = JSON.parse(JSON.stringify(run, (k, v) => (k === 'saveRef' || k === 'crew') ? undefined : v));
  data.crownsSoFar = earnedCrowns();
  return {
    v: 1, gameVersion: VERSION, savedAt: Date.now(),
    mode: forceMode || mode, biomeIdx, relicWasBoss,
    rngSeed: rng.seed, rngState: rng.getState(),
    run: data,
  };
}

function saveCurrentRun() {
  if (restoringRun || !run || run.ended || mode === 'menu' || mode === 'end') return false;
  try {
    let snap;
    if (fightCheckpoint) {
      snap = JSON.parse(JSON.stringify(fightCheckpoint));
      snap.savedAt = Date.now();
    } else {
      snap = buildRunSnapshot();
    }
    if (!snap) return false;
    store.setItem(RUN_KEY, JSON.stringify(snap));
    lastRunSave = performance.now();
    return true;
  } catch (e) {
    console.warn('Could not save current run', e);
    return false;
  }
}

function scheduleRunSave() {
  if (runSavePending || restoringRun) return;
  runSavePending = true;
  queueMicrotask(() => {
    runSavePending = false;
    saveCurrentRun();
  });
}

function clearSavedRun() {
  try { store.removeItem(RUN_KEY); } catch (e) {}
}

function readSavedRun() {
  try {
    const raw = store.getItem(RUN_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || !d.run || !Array.isArray(d.run.team) || !d.run.team.length) {
      clearSavedRun(); return null;
    }
    if (d.run.uid && d.run.uid === save.lastFinishedRun) {
      clearSavedRun(); return null;
    }
    if ([...d.run.team, ...(d.run.bench || [])].some(m => !m || !D.CLASSES[m.cls])) {
      clearSavedRun(); return null;
    }
    return d;
  } catch (e) {
    clearSavedRun(); return null;
  }
}

function refreshSavedRunMenu() {
  const box = $('savedRunBox');
  if (!box) return;
  const d = (!run || mode === 'menu' || run.ended) ? readSavedRun() : null;
  box.classList.toggle('hidden', !d);
  $('btnPlay').classList.toggle('hidden', !!d);
  $('screen-menu').classList.toggle('has-saved', !!d);
  $('abandonConfirm').classList.add('hidden');
  $('btnAbandon').classList.remove('hidden');
  if (d) {
    const r = d.run;
    const biome = biomeFor(d.biomeIdx || 0).name;
    $('savedRunInfo').textContent = 'Fight ' + fmt(r.fightNo) + ' · ' + biome + ' · 👑 ' + fmt(r.crownsSoFar || 0)
      + (d.mode === 'fight-start' ? ' · Fight restarts from the beginning' : '');
    $('btnAbandon').textContent = 'Abandon run (bank ' + fmt(r.crownsSoFar || 0) + ' 👑)';
  }
}

function loadSavedRun(d) {
  const r = d.run;
  clearCrewRigs(); clearMonsterRigs(); clearMenuRigs();
  r.bench ||= []; r.relics ||= []; r.queue ||= []; r.monsters ||= [];
  r.seenEvents ||= []; r.pickedOffers ||= [];
  r.bonus ||= bonuses(save);
  r.shield ||= 0; r.atkBuff ||= 1;
  r.eventCrowns ||= 0;
  r.saveRef = save;
  r.crew = r.team;
  Object.defineProperty(r, 'battleRng', { value: () => rng(), enumerable: false, configurable: true });
  for (const m of [...r.team, ...r.bench]) {
    m.skills ||= [];
    m.gear ||= {};
    for (const k of ['sword', 'shield', 'helmet']) {
      if (!m.gear[k]) m.gear[k] = null;
      else {
        m.gear[k].rarity ||= 'common';
        m.gear[k].affixes ||= [];
      }
    }
    m.stats ||= { dealt: 0, taken: 0, kills: 0 };
    m.bonusHp ||= 0; m.bonusAtk ||= 0;
  }
  D.ensureMemberIds([...r.team, ...r.bench]);
  run = r;
  const restoredRng = makeRng(d.rngState >>> 0);
  restoredRng.seed = d.rngSeed;
  rng = restoredRng;
  run.travelSpeed = [1, 2, 4].includes(save.travelSpeed) ? save.travelSpeed : 1;
  run.fightSpeed = [1, 2, 4].includes(save.fightSpeed) ? save.fightSpeed : 1;
  paused = false;
  fightCheckpoint = null;
  queueDoneCb = null;
  detailState = null;
}

// Convert v1.0/v1.1 map runs to the linear road. Called once on Continue;
// the migrated snapshot is saved immediately so saved offers cannot be rerolled.
function migrateMapRun(d) {
  const r = d && d.run;
  if (!r) return false;
  const legacyKeys = ['map', 'mapAct', 'mapChoosing', 'mapReturn', 'nextStopDist', 'activeShrine', 'seenShrines'];
  if (!legacyKeys.some(k => Object.prototype.hasOwnProperty.call(r, k)) && d.mode !== 'map' && d.mode !== 'shrine') return false;

  let m = d.mode;
  if (m === 'relics') m = r.relicsReturn || 'run';
  const map = r.map && typeof r.map === 'object' ? r.map : {};
  const nodes = Array.isArray(map.nodes) ? map.nodes : [];
  const current = nodes.find(n => n && n.id === map.currentNodeId) || null;
  const pending = nodes.find(n => n && n.id === map.pendingNodeId) || null;
  const act = Math.max(0, Math.floor(Number(map.act ?? r.mapAct ?? d.biomeIdx ?? actOf(r.fightNo || 1)) || 0));
  const first = act * 10 + 1, last = first + 9;
  const clamp = n => Math.max(first, Math.min(last, Math.floor(Number(n) || first)));
  const dist = Number.isFinite(r.dist) ? r.dist : 0;
  r.dist = dist;
  r.monsters ||= [];
  const localRng = makeRng(((d.rngState >>> 0) ^ 0x51a7c3) >>> 0);

  // Keep Crowns already earned under the map-era formula.
  if (r.bonus) {
    const calc = {
      distance: dist, kills: r.kills, fightsWon: r.fightsWon, bosses: r.bosses,
      elites: r.elites, eliteCrownBonus: (r.bonus.eliteHunter || 0) * 10, ksFortune: r.bonus.ksFortune,
    };
    const now = crownsFor(calc, r.bonus.crowns || 0);
    const oldSub = now.distance + now.kills + now.fights + now.bosses + now.elites
      - Math.floor(dist / 7) + Math.floor(dist / 4) + (r.fightsWon || 0) * 6;
    const oldTotal = Math.round(oldSub * (r.bonus.crowns || 0) * (r.bonus.ksFortune ? 1.3 : 1));
    if (Number.isFinite(oldTotal) && oldTotal > now.total) r.eventCrowns = (r.eventCrowns || 0) + oldTotal - now.total;
  }

  const inFight = m === 'fight-start' || m === 'fight' || (m === 'form' && r.formReturn === 'preboss');
  const afterFight = m === 'relic' || (m === 'class' && (r.afterQueue === 'next' || r.afterQueue === 'nextBoss'));
  const activeStop = m === 'stall' || m === 'pick' || m === 'event' || m === 'shrine'
    || (m === 'form' && r.formReturn === 'stall')
    || (m === 'class' && !afterFight);

  function setMode(next) {
    if (d.mode === 'relics') r.relicsReturn = next;
    else d.mode = next;
  }

  if (inFight) {
    const node = current || pending;
    const monsters = r.monsters;
    const wasBoss = monsters.some(x => D.isBossKind(x.kind)) || (!monsters.length && node?.type === 'boss');
    r.fightNo = wasBoss ? last : Math.min(last - 1, clamp(r.fightNo));
    if (!monsters.length) {
      r.monsters = D.makeMonsters(r.fightNo, localRng);
    }
    const wasElite = r.monsters.some(x => !!x.eliteMod);
    if (!wasBoss && wasElite !== D.isEliteFight(r.fightNo)) r.legacyElite = wasElite;
    r.nextFightDist = dist;
    r.encounterDist = dist;
    r.marketDist = -1; r.marketVisited = true;
    r.eventDist = -1; r.eventVisited = true;
    if (m === 'form' && !wasBoss) { setMode(r.monsters.length ? 'fight-start' : 'run'); r.formReturn = 'run'; }
  } else if (afterFight) {
    const wasBoss = r.afterQueue === 'nextBoss' || (m === 'relic' && d.relicWasBoss !== false) || current?.type === 'boss';
    r.fightNo = wasBoss ? last : Math.min(last - 1, clamp(r.fightNo));
    r.marketDist = -1; r.marketVisited = true;
    r.eventDist = -1; r.eventVisited = true;
  } else {
    let next;
    if (pending) next = clamp(pending.fightNo);
    else if (current) next = clamp((current.fightNo || r.fightNo || first) + 1);
    else next = first;

    const fresh = !current && !pending && (r.fightsWon || 0) === 0 && act === 0;
    const completedStall = !pending && current && current.type === 'stall';
    const wantStall = !fresh && !activeStop && (!completedStall || !!r.eliteStallBonus);
    const wantEvent = !fresh && !activeStop && !isBossFight(next)
      && (next % 2 === 0 || localRng() < 0.4 || (pending && ['event', 'shrine'].includes(pending.type)));

    r.fightNo = next;
    r.bossSwapped = false;
    r.marketDist = wantStall ? dist + 15 : -1;
    r.marketVisited = !wantStall;
    r.eventDist = wantEvent ? dist + 29 : -1;
    r.eventVisited = !wantEvent;
    r.nextFightDist = dist + (fresh ? 24 : 44 + Math.min(10, Math.floor(next * 0.4)));
    r.encounterDist = r.nextFightDist;
    r.hornPlayed = false;

    const old = r.monsters;
    const oldMatches = pending && old.length
      && old.some(x => D.isBossKind(x.kind)) === isBossFight(next)
      && old.some(x => !!x.eliteMod) === D.isEliteFight(next);
    if (!oldMatches) {
      const mons = D.makeMonsters(next, localRng);
      const others = mons.filter(x => !D.isBossKind(x.kind));
      const cols = Math.max(1, Math.min(5, others.length));
      others.forEach((x, i) => {
        const row = Math.floor(i / cols), inRow = Math.min(cols, others.length - row * cols);
        x.ox = ((i - row * cols) - (inRow - 1) / 2) * 1.4;
        x.oz = -row * 1.4;
        x.anim = localRng() * 6.28; x.lunge = 0; x.hit = 0;
      });
      for (const b of mons) if (D.isBossKind(b.kind)) {
        b.ox = 0; b.oz = -Math.ceil(others.length / cols) * 1.4 - 1.3;
        b.anim = localRng() * 6.28; b.lunge = 0; b.hit = 0;
      }
      r.monsters = mons;
    }

    if (m === 'shrine') {
      if (r.activeShrine) {
        const ev = D.ROAD_EVENTS.find(e => e.id === 'shrine') || D.ROAD_EVENTS[0];
        r.activeEvent = JSON.parse(JSON.stringify(ev));
        r.eventVisited = true;
        setMode('event');
      } else setMode('run');
    } else if (m === 'map') {
      setMode('run');
    } else if (m === 'form' && r.formReturn === 'map') {
      setMode('run');
    }
    if (r.afterQueue === 'map') r.afterQueue = 'travel';
  }

  if (r.formReturn === 'map') r.formReturn = 'run';
  if (r.relicsReturn === 'map') r.relicsReturn = 'run';
  if (r.afterQueue === 'map') r.afterQueue = 'travel';
  for (const k of legacyKeys) delete r[k];
  d.biomeIdx = act;
  return true;
}

function continueRun() {
  const d = readSavedRun();
  if (!d) { refreshMenu(); return false; }
  migrateMapRun(d);
  restoringRun = true;
  try {
    hideAllScreens();
    loadSavedRun(d);
    applyBiome(d.biomeIdx || 0);
    relicWasBoss = d.relicWasBoss !== false;
    let m = d.mode;
    if (m === 'relics') m = run.relicsReturn || 'run';
    mode = 'run';
    layoutCrew();
    for (const c of run.team) {
      c.x = roadX(run.dist) + c.ox;
      c.z = run.z + c.oz;
      c.lunge = 0; c.hit = 0;
    }
    camX = roadX(run.dist);
    rosterSig = '';
    show('hud');
    AudioFX.setMusicMode('travel');
    if (m === 'fight-start' || m === 'fight') {
      startFight();
    } else if (m === 'stall') {
      restoreStall();
    } else if (m === 'pick') {
      if (run.pendingOffer) showPickMember(run.pendingOffer, run.pickMode === 'replace');
      else restoreStall();
    } else if (m === 'event' && run.activeEvent) {
      restoreRoadEvent();
    } else if (m === 'relic' && run.relicChoices) {
      showRelicPick(relicWasBoss, true);
    } else if (m === 'class') {
      if (run.activeClassId != null) run.queue.unshift(run.activeClassId);
      run.activeClassId = null;
      processQueue(run.afterQueue || 'travel');
    } else if (m === 'form') {
      openFormation(run.formReturn || 'run');
    } else {
      mode = 'run';
    }
    updateHud();
  } finally {
    restoringRun = false;
  }
  saveCurrentRun();
  return true;
}

function restoreStall() {
  mode = 'stall';
  renderMarketStall();
  hideAllScreens();
  show('screen-stall');
}

function restoreRoadEvent() {
  const ev = run.activeEvent;
  run.activeEvent = D.ROAD_EVENTS.find(e => e.id === ev.id) || ev;
  openRoadEvent(run.activeEvent.id, true);
}

function abandonSavedRun() {
  const d = readSavedRun();
  if (!d) { refreshMenu(); return; }
  restoringRun = true;
  try {
    hideAllScreens();
    migrateMapRun(d);
    loadSavedRun(d);
    mode = 'end';
    AudioFX.setMusicMode('travel');
    finishRun();
  } finally {
    restoringRun = false;
  }
}

$('btnContinue').addEventListener('click', () => { AudioFX.unlock(); continueRun(); });
$('btnAbandon').addEventListener('click', () => {
  $('btnAbandon').classList.add('hidden');
  $('abandonConfirm').classList.remove('hidden');
});
$('btnAbandonYes').addEventListener('click', abandonSavedRun);
$('btnAbandonNo').addEventListener('click', refreshSavedRunMenu);
$('btnPlay').addEventListener('click', e => {
  if ((!run || run.ended) && readSavedRun()) {
    e.stopImmediatePropagation();
    refreshMenu();
  }
}, true);
$('btnSaveExit').addEventListener('click', () => {
  saveCurrentRun();
  persist();
  paused = false;
  goMenu();
});
$('btnUnitBack').addEventListener('click', closeUnitDetail);
$('btnUnitChoose').addEventListener('click', () => {
  if (!detailState || !run) return;
  const m = memberById(detailState.id);
  if (!m) return closeUnitDetail();
  closeUnitDetail();
  applyPendingOffer(m);
});

attachUnitInspect($('formTip'), () => selectedMemberObj()?.id ?? null);

// Formation slots keep their tap-to-swap behaviour; holding one opens details.
{
  let holdTimer = null, hx = 0, hy = 0, heldFormation = false;
  const cancel = () => { if (holdTimer) clearTimeout(holdTimer); holdTimer = null; };
  $('formGrid').addEventListener('pointerdown', e => {
    cancel(); heldFormation = false;
    const slot = e.target.closest('.slot');
    if (!slot || !run) return;
    const m = slot.dataset.bench != null ? run.bench[+slot.dataset.bench] : run.team.find(c => c.slot === +slot.dataset.slot);
    if (!m) return;
    hx = e.clientX; hy = e.clientY;
    holdTimer = setTimeout(() => { holdTimer = null; heldFormation = true; openUnitDetail(m.id); }, 480);
  });
  $('formGrid').addEventListener('pointermove', e => {
    if (Math.abs(e.clientX - hx) > 10 || Math.abs(e.clientY - hy) > 10) cancel();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('formGrid').addEventListener(ev, cancel);
  $('formGrid').addEventListener('contextmenu', e => e.preventDefault());
  $('formGrid').addEventListener('click', e => {
    if (heldFormation) { heldFormation = false; e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
}

function flushSavedGame() {
  if (run && !run.ended) {
    saveCurrentRun();
    persist();
  }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSavedGame(); });
window.addEventListener('pagehide', flushSavedGame);
window.addEventListener('beforeunload', flushSavedGame);
document.addEventListener('freeze', flushSavedGame);

// Capture completed menu actions after their handlers, including dismiss and formation changes.
document.addEventListener('click', () => {
  scheduleRunSave();
  queueMicrotask(syncOverlaySpeeds);
});


{
  const roster = $('roster');
  let timer = null, held = false, startId = null;
  const cancel = () => { if (timer) clearTimeout(timer); timer = null; };
  roster.addEventListener('pointerdown', e => {
    const rc = e.target.closest('.rc');
    cancel(); held = false;
    startId = rc ? +rc.dataset.id : null;
    if (rc) timer = setTimeout(() => { timer = null; held = true; openUnitDetail(startId); }, 480);
  });
  for (const ev of ['pointerup','pointercancel','pointerleave']) roster.addEventListener(ev, cancel);
  roster.addEventListener('contextmenu', e => e.preventDefault());
  roster.addEventListener('click', e => {
    const rc = e.target.closest('.rc');
    if (held) { held = false; return; }
    if (rc) openUnitDetail(+rc.dataset.id);
  });
  roster.addEventListener('keydown', e => {
    const rc = e.target.closest('.rc');
    if (rc && (e.key === 'Enter' || e.key === ' ')) openUnitDetail(+rc.dataset.id);
  });
}

// ---------------- Test hooks ----------------
window.__cc = {
  version: VERSION,
  get mode() { return mode; },
  get run() { return run; },
  get save() { return save; },
  perf,
  modelsReady: isModelsReady,
  setBiome: (idx) => applyBiome(idx),
  audio: AudioFX,
  roadX,
  project, camera: () => camera.position.toArray(),
  startRun, goMenu, continueRun, abandonSavedRun, saveCurrentRun, openUnitDetail, closeUnitDetail,
  showRelicPick,
  get rngState() { return rng.getState(); },
  crewAlive,
  aliveMonsters: () => (run ? livingMonsters().length : 0),
  killCrew: () => { if (run) { for (const c of run.team) c.alive = false; loseRun(); } },
  winFightNow: () => { if (run && mode === 'fight') { for (const m of run.monsters) m.alive = false; winFight(); } },
  openMarketStall,
  openRoadEvent,
  chooseEvent,
  openBestiary,
  skipToNextStop,
  pickOffer,
  pickMember: (id) => { const m = id == null ? run.team[0] : memberById(id); if (m) applyPendingOffer(m); },
  pickRelic,
  openRelics,
  chooseClass: (cls) => { const b = document.querySelector(`.class-opt[data-cls=${cls}]`); if (b && !b.disabled) b.click(); },
  openFormation,
  tapSlot,
  dismissSelected,
  closeFormation,
  selectTreeNode,
  buySelectedNode,
  setTreeBranch,
  setProgTab,
  buyMasteryRank: (cls, perk = null) => { const r = D.buyMasteryRank(save, cls, perk); if (r.ok) { persist(); renderMastery(); } return r; },
  setSimScale: (n) => { simScale = n; },
  jumpToFight: (n) => { if (!run) return; run.fightNo = n; run.bossSwapped = false; run.marketVisited = true; run.nextFightDist = run.dist + 5; run.monsters = []; prepareEncounter(); },
  addXp: (n) => { if (run) { D.grantXp(run, n); for (const m of allMembers()) if (D.nextChoicesFor(m) && !run.queue.includes(m.id)) run.queue.push(m.id); } },
  D,
  renderer,
  scene,
  crewRigs,
  monsterRigs,
};

persist();
goMenu();
requestAnimationFrame(frame);
