// Crown Crew v0.4 - immersion update (hero camera, CC0 audio, impact juice, particles, Ulala biomes)
import * as THREE from '../vendor/three.module.js';
import * as M from './models.js';
import * as D from './data.js';
import {
  VERSION, MONSTERS, BIOMES, TREE, loadSave, writeSave, nodeState, buyNode,
  bonuses, actOf, isBossFight, crownsFor, levelOf,
} from './data.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const SEED = params.get('seed');

// seeded rng if requested (tests)
function makeRng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let rng = SEED ? makeRng(+SEED) : Math.random;

const store = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; } })();
let save = loadSave(store);
const persist = () => writeSave(store, save);

import { createAudio } from './audio.js';
import { createFX } from './fx.js';
import { createWorld, roadX, ROAD_HALF } from './world.js';

const AudioFX = createAudio(() => save);
// Mobile autoplay rule: unlock audio on first user gesture anywhere
const firstGesture = () => { AudioFX.unlock(); };
window.addEventListener('pointerdown', firstGesture, { passive: true });
window.addEventListener('click', (e) => {
  AudioFX.unlock();
  if (e.target && e.target.closest && e.target.closest('button')) AudioFX.click();
});
import { loadCharacterModels, isModelsReady, createCrewRig, createMonsterRig } from './characters.js';

// Start loading KayKit CC0 GLB models immediately
loadCharacterModels();

// ---------------- Renderer ----------------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 360);
const hemi = new THREE.HemisphereLight('#dff0ff', '#597a3e', 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4d4', 1.75);
sun.position.set(8, 16, 10);
scene.add(sun);
scene.fog = new THREE.Fog('#cde6fa', 38, 138);
scene.background = new THREE.Color('#8fd0ff');

const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.8 ? 62 : 55;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------------- Instanced pools (shadows & roadside stalls) ----------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

class Pool {
  constructor(geo, cap, material = flatMat) {
    this.cap = cap; this.count = 0;
    this.mesh = new THREE.InstancedMesh(geo, material, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    const col = new Float32Array(cap * 3).fill(1);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(col, 3);
    scene.add(this.mesh);
  }
  begin() { this.count = 0; }
  push(px, py, pz, ry, sx, sy, sz, tint) {
    if (this.count >= this.cap) return;
    _p.set(px, py, pz); _q.setFromAxisAngle(_up, ry); _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    this.mesh.setMatrixAt(this.count, _m);
    if (tint) this.mesh.instanceColor.setXYZ(this.count, tint[0], tint[1], tint[2]);
    else this.mesh.instanceColor.setXYZ(this.count, 1, 1, 1);
    this.count++;
  }
  end() {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

const shadowGeo = new THREE.CircleGeometry(0.48, 12); shadowGeo.rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.24, depthWrite: false });
const shadows = new Pool(shadowGeo, 128, shadowMat);

const stallPools = {
  smith: new Pool(M.blacksmithGeo(), 8, flatMat),
  healer: new Pool(M.healerGeo(), 8, flatMat),
  shrine: new Pool(M.shrineGeo(), 8, flatMat),
};

const world = createWorld(scene, hemi, sun);
const fx = createFX(scene);

// ---------------- Rig pools for KayKit crew, monsters & menu showcase ----------------
const crewRigs = new Map();    // member.id -> { rig, cls, builtReady }
const monsterRigs = new Map(); // monster obj -> { rig, builtReady }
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
  menuRigs = [];
  menuBuiltReady = false;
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
  if (!entry || (!entry.builtReady && ready && m.kind === 'skeleton')) {
    if (entry) { scene.remove(entry.rig.root); entry.rig.dispose(); }
    const rig = createMonsterRig(m.kind, !!m.armoured);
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
    ['knight', -1.5, -1.6, 0.2],
    ['peasant', 0, -1.2, 0],
    ['berserker', 1.5, -1.6, -0.2],
    ['spearman', -0.85, -3.1, 0.12],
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

// ---------------- World constants (v0.3 brisker pace) ----------------
const CREW_SPEED = 9.0; // units per second
const SLOT_POS = [
  { ox: -1.5, oz: 0 }, { ox: 0, oz: 0 }, { ox: 1.5, oz: 0 }, // front row (3)
  { ox: -0.8, oz: 1.9 }, { ox: 0.8, oz: 1.9 },               // back row (2)
];

// ---------------- Run state ----------------
let mode = 'menu'; // menu | run | fight | cards | pick | class | form | end
let paused = false;
let simScale = 1;
let run = null;
let biomeIdx = 0;
let camX = roadX(0), camY = 5.4, camZOff = 8.4, camLookY = 1.8, camLookZOff = -14, camRoll = 0;
let stepTimer = 0;

function decorate(m) {
  const cx = run ? roadX(run.dist) + run.x : roadX(0);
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
    z: 0, x: 0, targetX: 0, dist: 0,
    team: [], crew: null,
    bonus: b,
    atkBuff: 1, shield: 0,
    fightNo: 1, fightsWon: 0, kills: 0, bosses: 0,
    nextFightDist: 26, // ~halved from v0.2's 50
    stalls: [], nextStallDist: 10,
    monsters: [], encounterDist: 0,
    speed: save.speed || 1,
    time: 0, fightTime: 0,
    crownsRun: 0,
    phase: 'crew', phaseT: 0, round: 0,
    cards: null, picksLeft: 0, picked: [], pendingCard: null, pendingIdx: -1,
    lastRecruitOffer: null,
    bossEnraged: false,
    stats: { stalls: 0 },
    queue: [],
    formReturn: 'run',
  };
  run.crew = run.team;
  run.team.push(decorate(D.makeMember(1, b.startLevel, b)));
  if (rng() < b.companion) run.team.push(decorate(D.makeMember(0, 1, b)));
  for (const m of run.team) if (m.pendingClass) run.queue.push(m.id);
  layoutCrew();
  biomeIdx = 0;
  applyBiome(0, true);
  camX = roadX(0);
  AudioFX.setMusicMode('travel');
  spawnAhead();
  prepareEncounter();
}

function layoutCrew() {
  const cx = run ? roadX(run.dist) + run.x : roadX(0);
  for (const c of run.team) {
    if (c.x == null || Number.isNaN(c.x)) decorate(c);
    const p = SLOT_POS[c.slot] || SLOT_POS[1];
    c.ox = p.ox; c.oz = p.oz; c.row = c.slot < 3 ? 0 : 1;
    if (mode === 'menu') { c.x = cx + c.ox; c.z = (run ? run.z : 0) + c.oz; }
  }
}

function crewAlive() { let n = 0; for (const c of run.team) if (c.alive) n++; return n; }
function memberById(id) { return run.team.find(m => m.id === id); }

// ---------------- Spawning ----------------
function spawnAhead() {
  while (run.nextStallDist < run.dist + 160) {
    if (run.nextStallDist < run.nextFightDist - 6 && run.nextStallDist > run.dist + 4) {
      const kinds = ['smith', 'healer', 'shrine'];
      const kind = kinds[Math.floor(rng() * 3)];
      const side = rng() < 0.5 ? -1 : 1;
      run.stalls.push({ kind, x: side * 2.8, dist: run.nextStallDist, taken: false });
    }
    run.nextStallDist += 11 + rng() * 6;
  }
  run.stalls = run.stalls.filter(s => s.dist > run.dist - 15);
}

function prepareEncounter() {
  clearMonsterRigs();
  const mons = D.makeMonsters(run.fightNo, rng);
  const boss = mons.find(m => m.kind === 'boss');
  const others = mons.filter(m => m.kind !== 'boss');
  const rank = { goblin: 0, troll: 1, skeleton: 2 };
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
  run.encounterDist = run.nextFightDist;
  run.hornPlayed = false;
  run.stalls = run.stalls.filter(s => Math.abs(s.dist - run.encounterDist) > 8);
}

// ---------------- Biomes ----------------
function biomeFor(idx) { return BIOMES[idx % BIOMES.length]; }
function applyBiome(idx) {
  biomeIdx = idx;
  world.applyBiome(biomeFor(idx));
}

// ---------------- Floating texts (pooled DOM) ----------------
const floatPool = [];
function floatText(text, wx, wy, wz, cls = '') {
  let f = floatPool.find(x => !x.active);
  if (!f) {
    const el = document.createElement('div'); el.className = 'float';
    $('app').appendChild(el);
    f = { el, active: false }; floatPool.push(f);
  }
  f.active = true; f.t = 0; f.dur = 0.65; f.wx = wx; f.wy = wy; f.wz = wz;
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
function banner(text, dur = 1.0) { const b = $('banner'); b.textContent = text; b.classList.add('show'); bannerTimer = dur; }

// ---------------- Input: drag steering ----------------
const ROAD_LIMIT = ROAD_HALF - 0.9;
let dragging = false, dragPid = null, dragStartX = 0, dragOriginX = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'run' || paused) return;
  AudioFX.unlock();
  dragging = true; dragPid = e.pointerId; dragStartX = e.clientX; dragOriginX = run.targetX;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging || e.pointerId !== dragPid || mode !== 'run') return;
  const dx = (e.clientX - dragStartX) / Math.min(window.innerWidth, 500) * (ROAD_LIMIT * 2.5);
  run.targetX = Math.max(-ROAD_LIMIT, Math.min(ROAD_LIMIT, dragOriginX + dx));
});
function endDrag(e) { if (e.pointerId === dragPid) { dragging = false; dragPid = null; } }
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---------------- Combat (v0.3: old 2x is the new 1x!) ----------------
const TURN_TIME = 0.36; // seconds per side at 1x (was 0.7 in v0.2)
const INTRO_TIME = 0.28; // snappy fight start (was 0.7 in v0.2)

function startFight() {
  mode = 'fight';
  run.phase = 'intro'; run.phaseT = 0; run.round = 0;
  run.fightTime = 0;
  run.fightStart = performance.now();
  layoutCrew();
  run.fightFront = run.z;
  run.fightX = roadX(run.dist) + run.x;
  run.fightRoadX = roadX(run.encounterDist);
  AudioFX.setMusicMode('battle');
  if (isBossFight(run.fightNo)) { banner('⚔️ BOSS: Ogre Warlord!', 1.6); AudioFX.boss(); }
  else { if (!run.hornPlayed) { run.hornPlayed = true; AudioFX.horn(); } banner('Fight ' + run.fightNo, 0.85); }
  updateHud();
}

function livingMonsters() { return run.monsters.filter(m => m.alive); }
function monsterPos(m) {
  const inFightView = mode !== 'run' && mode !== 'menu';
  const base = inFightView ? run.fightFront : run.z - (run.encounterDist - run.dist);
  const rx = inFightView ? (run.fightRoadX ?? roadX(run.encounterDist)) : roadX(run.encounterDist);
  return [m.ox + rx, base - 4.3 + m.oz];
}

function showEvents(events) {
  const sp = run ? run.speed : 1;
  for (const e of events) {
    if (e.type === 'hit') {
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
      const hy = e.target.kind === 'boss' ? 2.4 : e.target.kind === 'troll' ? 1.6 : 1.05;
      const big = e.dmg >= 14 || e.target.kind === 'boss' || !e.target.alive;
      fx.spawnSparks(x, hy, z, !e.target.alive ? '#ffec70' : '#ffd24a', big ? 8 : 4);
      fx.spawnBonk(x, hy, z, big);
      AudioFX.bonk(big);
      if (big) { fx.triggerHitStop(0.042); fx.addShake(e.target.kind === 'boss' ? 0.24 : 0.14); }
      if (!e.target.alive) {
        AudioFX.death();
        if (e.target.kind === 'boss') {
          fx.triggerBossSlowMo();
          fx.spawnSparks(x, hy + 0.5, z, '#fff5a8', 18);
          AudioFX.horn();
        }
      }
      floatText('-' + Math.max(1, Math.round(e.dmg)), x, e.target.kind === 'boss' ? 4.2 : e.target.kind === 'troll' ? 2.8 : 1.9, z, 'dmg-enemy');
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
        const big = e.dmg >= 12 || (e.src && e.src.kind === 'boss');
        fx.spawnSparks(c.x, 1.1, c.z, '#ff8b6b', big ? 7 : 4);
        fx.spawnBonk(c.x, 1.1, c.z, big);
        if (big) fx.addShake(0.18);
        floatText('-' + Math.max(1, Math.round(e.dmg)), c.x, 2.1, c.z, 'dmg-crew');
      }
      if (e.died) { AudioFX.death(); floatText('✖', c.x, 2.6, c.z, 'dmg-crew'); }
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
    } else if (e.type === 'enrage') {
      const boss = run.monsters.find(m => m.kind === 'boss');
      const mr = boss ? monsterRigs.get(boss)?.rig : null;
      if (mr) mr.enraged = true;
      banner('😡 The Warlord is ENRAGED!', 1.5);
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
  if (res.events.some(e => e.type === 'hit')) AudioFX.swing();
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
  run.fightsWon++;
  run.lastFightSecs = (performance.now() - run.fightStart) / 1000;
  const boss = isBossFight(run.fightNo);
  if (boss) {
    run.bosses++;
    if (run.fightNo === 10) save.ach.boss1 = true;
    if (run.fightNo === 20) save.ach.boss2 = true;
  }
  if (run.fightNo >= 8 && !save.ach.fight8) { save.ach.fight8 = true; banner('🙏 Achievement: Monk class can be unlocked!', 1.8); }
  persist();
  run.shield = 0;
  AudioFX.win();
  const kills = run.monsters.length;
  const ev = D.grantXp(run.team, 6 + kills * 1.5 + (boss ? 12 : 0), run.bonus);
  const ups = [...new Set(ev.filter(e => e.type === 'level').map(e => e.id))];
  if (ups.length) setTimeout(() => { if (run) for (const id of ups) { const m = memberById(id); if (m) floatText('Lv ' + m.level + '!', m.x, 2.4, m.z, 'buff'); } }, 120);
  for (const m of run.team) {
    if (m.pendingAdvance) { const to = D.advance(m, run.bonus); if (to) { banner(D.CLASSES[to].ico + ' A hero rises: ' + D.CLASSES[to].name + '!', 1.8); } }
    if (m.alive && m.skills.includes('secondwind')) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2);
  }
  showCards(boss);
}

function loseRun() {
  mode = 'end';
  AudioFX.setMusicMode('travel');
  AudioFX.lose();
  finishRun();
}

// ---------------- Cards ----------------
function showCards(boss) {
  mode = 'cards';
  run.cards = D.makeCards(run, boss, rng);
  run.picksLeft = boss ? 2 : 1;
  run.picked = [];
  $('cardsTitle').textContent = boss ? '👑 Boss defeated!' : 'Victory!';
  $('cardsSub').textContent = boss ? 'Pick 2 of 3 · bonus Crowns earned' : 'Pick 1 of 3';
  const list = $('cardsList');
  list.innerHTML = '';
  run.cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'card ' + c.cls;
    b.dataset.i = i;
    b.innerHTML = `<div class="ico">${c.ico}</div><div class="amt">${c.title}</div><div class="sub2">${c.sub}</div>`;
    b.addEventListener('click', () => pickCard(i, b));
    list.appendChild(b);
  });
  hideAllScreens();
  show('screen-cards');
}

function pickCard(i, el) {
  if (mode !== 'cards' || run.picked.includes(i) || run.picksLeft <= 0) return;
  const c = run.cards[i];
  if (c.kind === 'recruit') {
    if (run.team.length >= D.MAX_TEAM) return;
    const m = D.applyCard(run, c);
    if (m) decorate(m);
    run.picked.push(i); run.picksLeft--;
    el.classList.add('picked'); el.disabled = true;
    AudioFX.card();
    layoutCrew(); updateHud();
    if (m && m.pendingClass) run.queue.push(m.id);
    if (run.picksLeft <= 0) setTimeout(afterCards, 140);
    return;
  }
  run.pendingCard = c; run.pendingIdx = i;
  showPickMember(c);
}

function gearText(m) {
  const g = [];
  for (const k of ['sword', 'shield', 'helmet']) if (m.gear[k]) g.push(D.GEAR[k].ico + D.QUALITY[m.gear[k].q].name[0]);
  return g.join(' ');
}

function memberRow(m, extra) {
  const c = D.CLASSES[m.cls];
  const b = document.createElement('button');
  b.className = 'pick' + (m.alive ? '' : ' down');
  b.dataset.id = m.id;
  const skills = m.skills.map(s => D.SKILLS[s].ico).join('');
  b.innerHTML = `<div class="pi">${c.ico}</div><div class="pg"><div class="pn">${c.name} · Lv ${m.level} ${m.slot < 3 ? '(front)' : '(back)'}${m.alive ? '' : ' · fallen'}</div><div class="pd">HP ${Math.ceil(m.hp)}/${m.maxHp} · ATK ${m.atk.toFixed(1)} · DEF ${Math.round(m.def * 100)}% ${gearText(m)} ${skills}</div><div class="pbar"><i style="width:${Math.max(0, m.hp / m.maxHp * 100)}%"></i></div>${extra || ''}</div>`;
  return b;
}

function showPickMember(c) {
  mode = 'pick';
  hideAllScreens();
  $('pickTitle').textContent = c.kind === 'gear' ? 'Equip ' + c.title : c.title;
  let sub = c.sub;
  if (c.kind === 'gear') sub += '. Replaces that member\'s current ' + D.GEAR[c.gear].name.toLowerCase() + '.';
  $('pickSub').textContent = 'Choose a member. ' + sub;
  const list = $('pickList');
  list.innerHTML = '';
  for (const m of run.team) {
    let extra = '';
    if (c.kind === 'gear' && m.gear[c.gear]) extra = `<div class="pd">Has ${D.QUALITY[m.gear[c.gear].q].name} ${D.GEAR[c.gear].name}</div>`;
    if (c.kind === 'skill' && m.skills.includes(c.skill)) extra = '<div class="pd">Already knows this</div>';
    const b = memberRow(m, extra);
    if (c.kind === 'skill' && m.skills.includes(c.skill)) b.disabled = true;
    b.addEventListener('click', () => applyPending(m));
    list.appendChild(b);
  }
  show('screen-pick');
}

function applyPending(m) {
  if (mode !== 'pick' || !run.pendingCard) return;
  const c = run.pendingCard;
  D.applyCard(run, c, m);
  const i = run.pendingIdx;
  run.picked.push(i); run.picksLeft--;
  run.pendingCard = null;
  AudioFX.card();
  hide('screen-pick');
  if (run.picksLeft <= 0) { afterCards(); return; }
  mode = 'cards';
  show('screen-cards');
  const el = $('cardsList').children[i];
  if (el) { el.classList.add('picked'); el.disabled = true; }
  updateHud();
}

function afterCards() {
  hideAllScreens();
  for (const m of run.team) if (m.pendingClass && !run.queue.includes(m.id)) run.queue.push(m.id);
  processQueue();
}

function processQueue() {
  while (run.queue.length) {
    const id = run.queue.shift();
    const m = memberById(id);
    if (m && m.pendingClass) { showClassChoice(m); return; }
  }
  continueMarch();
}

function showClassChoice(m) {
  mode = 'class';
  hideAllScreens();
  const avail = D.availableClasses(run.bonus);
  $('classTitle').textContent = 'Level ' + m.level + '! Choose a class';
  $('classSub').textContent = 'Your Peasant is ready to specialise.';
  const list = $('classList');
  list.innerHTML = '';
  for (const cls of D.BASE_CLASSES) {
    const c = D.CLASSES[cls];
    const ok = avail.includes(cls);
    const b = document.createElement('button');
    b.className = 'class-opt';
    b.dataset.cls = cls;
    b.disabled = !ok;
    b.innerHTML = `<div class="ci">${c.ico}</div><div class="cn">${c.name}</div><div class="cd">${ok ? D.CLASS_DESC[cls] : 'Unlock in the Skill Tree'}</div>`;
    b.addEventListener('click', () => chooseClass(m, cls));
    list.appendChild(b);
  }
  show('screen-class');
}

function chooseClass(m, cls) {
  if (mode !== 'class' || !D.availableClasses(run.bonus).includes(cls)) return;
  D.promote(m, cls, run.bonus);
  if (m.pendingAdvance) { const to = D.advance(m, run.bonus); if (to) banner(D.CLASSES[to].ico + ' ' + D.CLASSES[to].name + '!', 1.5); }
  AudioFX.win();
  banner(D.CLASSES[cls].ico + ' ' + D.CLASSES[cls].name + '!', 1.3);
  hide('screen-class');
  if (classStartMode) { classStartMode = false; processQueueStart(); return; }
  processQueue();
}

function continueMarch() {
  hideAllScreens();
  const boss = isBossFight(run.fightNo);
  run.fightNo++;
  run.monsters = [];
  clearMonsterRigs();
  // ~halved road length between fights (was 78 + min(24, fightNo) in v0.2)
  run.nextFightDist = run.dist + 40 + Math.min(12, Math.floor(run.fightNo * 0.5));
  run.nextStallDist = run.dist + 10;
  mode = 'run';
  if (boss) {
    const idx = actOf(run.fightNo);
    applyBiome(idx);
    banner('🌲 Entering: ' + biomeFor(idx).name, 1.8);
  }
  spawnAhead();
  prepareEncounter();
  layoutCrew();
  updateHud();
}

// ---------------- Formation ----------------
let formSel = -1;
function openFormation(from = 'run') {
  if (!run) return;
  run.formReturn = from;
  mode = 'form';
  formSel = -1;
  hideAllScreens();
  renderFormation();
  show('screen-form');
}

function renderFormation() {
  const g = $('formGrid');
  g.innerHTML = '';
  const mkRow = (label, slots) => {
    const row = document.createElement('div'); row.className = 'form-row';
    row.innerHTML = `<div class="rl">${label}</div>`;
    for (const s of slots) {
      const m = run.team.find(x => x.slot === s);
      const b = document.createElement('button');
      b.className = 'slot' + (m ? ' filled' : '') + (formSel === s ? ' sel' : '') + (m && !m.alive ? ' down' : '');
      b.dataset.slot = s;
      b.innerHTML = m
        ? `<div class="si">${D.CLASSES[m.cls].ico}</div><div class="sn">${D.CLASSES[m.cls].name}</div><div class="sl">Lv ${m.level} · ${Math.ceil(m.hp)}/${m.maxHp}</div>`
        : '<div class="sl">Empty</div>';
      b.addEventListener('click', () => tapSlot(s));
      row.appendChild(b);
    }
    g.appendChild(row);
  };
  mkRow('Front', D.FRONT_SLOTS);
  mkRow('Back', D.BACK_SLOTS);
}

function tapSlot(s) {
  if (formSel < 0) {
    if (run.team.some(x => x.slot === s)) { formSel = s; renderFormation(); }
    return;
  }
  if (formSel === s) { formSel = -1; renderFormation(); return; }
  D.swapSlots(run.team, formSel, s);
  formSel = -1;
  layoutCrew();
  renderFormation();
}

function closeFormation() {
  hide('screen-form');
  mode = run.formReturn || 'run';
  updateHud();
}

// ---------------- Stalls ----------------
function applyStall(s) {
  s.taken = true; run.stats.stalls++;
  const mult = run.bonus.stall;
  const cx = roadX(run.dist) + run.x;
  if (s.kind === 'smith') {
    const inc = +(0.1 * mult).toFixed(2);
    run.atkBuff = +(run.atkBuff + inc).toFixed(2);
    floatText('⚒ +' + Math.round(inc * 100) + '% ATK', cx, 2.5, run.z, 'buff');
  } else if (s.kind === 'healer') {
    for (const c of run.team) {
      if (c.alive) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.45 * mult);
      else {
        c.alive = true; c.hp = Math.round(c.maxHp * 0.4);
        // Revive rig cleanly
        const entry = crewRigs.get(c.id);
        if (entry) { scene.remove(entry.rig.root); entry.rig.dispose(); crewRigs.delete(c.id); }
      }
    }
    floatText('✚ Warband healed!', cx, 2.5, run.z, 'buff');
  } else {
    const amt = Math.round(28 * mult);
    run.shield += amt;
    floatText('✨ +' + amt + ' Shield', cx, 2.5, run.z, 'buff');
  }
  AudioFX.stall();
  updateHud();
}

// ---------------- End of run ----------------
function finishRun() {
  const res = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses }, run.bonus.crowns);
  save.crowns += res.total;
  save.runs++;
  const newBest = Math.floor(run.dist) > (save.best || 0);
  save.best = Math.max(save.best || 0, Math.floor(run.dist));
  save.bestFight = Math.max(save.bestFight || 0, run.fightsWon);
  persist();
  const rows = [
    ['Reached fight ' + run.fightNo + ' · ' + Math.floor(run.dist) + ' m', res.distance],
    ['Monsters slain ' + run.kills, res.kills],
    ['Fights won ' + run.fightsWon, res.fights],
    ['Bosses beaten ' + run.bosses, res.bosses],
  ];
  if (run.bonus.crowns > 1) rows.push(['Crown bonus +' + Math.round((run.bonus.crowns - 1) * 100) + '%', res.bonus]);
  const tally = $('tally');
  tally.innerHTML = rows.map((l, i) => `<div class="line" data-i="${i}"><span>${l[0]}</span><b>+${l[1]} 👑</b></div>`).join('') +
    `<div class="line total" data-i="t"><span>Total</span><b id="tallyTotal">0 👑</b></div>` +
    `<div class="line best" data-i="b">${newBest ? '🏆 New best distance!' : 'Best ' + save.best + ' m'} · Purse: ${save.crowns} 👑</div>`;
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
    totalEl.textContent = Math.round(res.total * t) + ' 👑';
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ---------------- HUD & screens ----------------
function show(id) { $(id).classList.remove('hidden'); }
function hide(id) { $(id).classList.add('hidden'); }
const SCREENS = ['screen-menu', 'screen-cards', 'screen-pick', 'screen-class', 'screen-form', 'screen-end', 'screen-tree', 'screen-pause', 'screen-how', 'screen-credits'];
function hideAllScreens() { SCREENS.forEach(hide); }

function updateHud() {
  if (!run) return;
  $('hudCrew').textContent = '👥 ' + crewAlive() + '/' + run.team.length;
  $('hudFight').textContent = (isBossFight(run.fightNo) ? '👑 ' : '') + 'Fight ' + run.fightNo;
  const est = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses }, run.bonus.crowns).total;
  $('hudCrowns').textContent = '👑 ' + est;
  $('btnSpeed').textContent = run.speed + 'x';
  $('btnForm').style.display = mode === 'run' ? '' : 'none';
  const b = [];
  if (run.atkBuff > 1) b.push('<span>⚒️ +' + Math.round((run.atkBuff - 1) * 100) + '%</span>');
  if (run.shield > 0) b.push('<span>✨ ' + Math.round(run.shield) + '</span>');
  $('hudBuffs').innerHTML = b.join('');
}

function refreshMenu() {
  $('menuCrowns').textContent = '👑 ' + save.crowns;
  $('menuBest').textContent = 'Best fight ' + (save.bestFight || 0);
  const vol = typeof save.volume === 'number' ? save.volume : 0.7;
  const mt = save.muted ? '🔇 Sound off' : vol >= 0.9 ? '🔊 Sound 100%' : vol >= 0.5 ? '🔉 Sound 65%' : '🔈 Sound 30%';
  $('btnMute').textContent = mt; $('btnPauseMute').textContent = mt;
}

function goMenu() {
  mode = 'menu'; paused = false; run = null;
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
  newRun();
  mode = 'run'; paused = false;
  show('hud');
  updateHud();
  if (run.queue.length) processQueueStart();
}

let classStartMode = false;
function processQueueStart() {
  while (run.queue.length) {
    const id = run.queue.shift();
    const m = memberById(id);
    if (m && m.pendingClass) { classStartMode = true; showClassChoice(m); return; }
  }
  mode = 'run';
}

// ---------------- Skill Tree + Touch-Friendly Tooltip ----------------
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

  // Current -> Next effect
  let eff = '';
  if (st.state === 'maxed') {
    eff = 'Maxed: ' + D.nodeEffectText(n, st.lvl);
  } else if (st.lvl > 0) {
    eff = 'Current: ' + D.nodeEffectText(n, st.lvl) + '  →  Next: ' + D.nodeEffectText(n, st.lvl + 1);
  } else {
    eff = 'Next: ' + D.nodeEffectText(n, 1);
  }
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
  if (r.ok) {
    persist();
    AudioFX.buy();
    renderTree();
    updateTreeTooltip(selectedNodeId);
    return true;
  }
  return false;
}

function renderTree() {
  $('treeCrowns').textContent = '👑 ' + save.crowns;
  const tree = $('tree');
  const rows = Math.max(...TREE.map(n => n.row)) + 1;
  const rowH = 104;
  tree.style.height = rows * rowH + 10 + 'px';
  const pos = (n) => ({ x: 18 + n.col * 32, y: n.row * rowH + 10 });
  let svg = '<svg viewBox="0 0 100 ' + (rows * rowH + 10) + '" preserveAspectRatio="none">';
  for (const n of TREE) {
    for (const r of n.req) {
      const p = TREE.find(q => q.id === r);
      const a = pos(p), b = pos(n);
      const on = levelOf(save, r) > 0;
      svg += `<line x1="${a.x}" y1="${a.y + 40}" x2="${b.x}" y2="${b.y + 40}" stroke="${on ? '#e8c36a' : '#7a6a55'}" stroke-width="1.2" vector-effect="non-scaling-stroke" />`;
    }
  }
  svg += '</svg>';
  let html = svg;
  for (const n of TREE) {
    const st = nodeState(save, n);
    const p = pos(n);
    let cls = 'node';
    if (n.unit) cls += ' unit';
    if (st.state === 'maxed') cls += ' maxed';
    else if (st.state === 'locked' || st.state === 'achievement') cls += ' locked';
    else if (st.state === 'buyable') cls += ' avail';
    if (n.id === selectedNodeId) cls += ' selected';
    let label;
    if (st.state === 'maxed') label = n.max > 1 ? 'MAX' : 'Owned';
    else if (st.state === 'locked') label = '🔒 Locked';
    else if (st.state === 'achievement') label = '🔒 ' + D.ACH_TEXT[n.achievement];
    else label = '👑 ' + st.cost;
    const lvl = n.max > 1 ? `<div class="nl">Lv ${st.lvl}/${n.max}</div>` : '';
    html += `<button class="${cls}" data-id="${n.id}" style="left:${p.x}%;top:${p.y}px"><div class="ni">${n.icon}</div><div class="nn">${n.name}</div>${lvl}<div class="nc">${label}</div></button>`;
  }
  tree.innerHTML = html;
  tree.querySelectorAll('.node').forEach(btn => {
    const id = btn.dataset.id;
    let holdTimer = null;
    let held = false;
    btn.addEventListener('pointerdown', () => {
      held = false;
      holdTimer = setTimeout(() => {
        held = true;
        selectTreeNode(id);
      }, 320);
    });
    const cancelHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
    btn.addEventListener('click', () => {
      cancelHold();
      if (held) { held = false; return; }
      if (selectedNodeId === id) {
        // Second tap on an already-selected buyable node upgrades it; otherwise refreshes tooltip
        if (!buySelectedNode()) selectTreeNode(id);
      } else {
        selectTreeNode(id);
      }
    });
  });
}

function selectTreeNode(id) {
  selectedNodeId = id;
  renderTree();
  updateTreeTooltip(id);
}

function openTree(from) {
  treeReturn = from;
  hideAllScreens();
  selectedNodeId = selectedNodeId || 'root';
  renderTree();
  updateTreeTooltip(selectedNodeId);
  show('screen-tree');
}

// buttons
$('btnPlay').addEventListener('click', () => { AudioFX.unlock(); startRun(); });
$('btnTree').addEventListener('click', () => openTree('menu'));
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
$('btnSpeed').addEventListener('click', () => { if (!run) return; run.speed = run.speed === 1 ? 2 : run.speed === 2 ? 4 : 1; save.speed = run.speed; persist(); updateHud(); });
$('btnForm').addEventListener('click', () => { if (mode === 'run') openFormation('run'); });
$('btnFormDone').addEventListener('click', () => closeFormation());
$('btnFormAuto').addEventListener('click', () => { D.autoFormation(run.team); layoutCrew(); formSel = -1; renderFormation(); });
$('btnPickBack').addEventListener('click', () => { if (mode !== 'pick') return; run.pendingCard = null; mode = 'cards'; hide('screen-pick'); show('screen-cards'); });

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

// ---------------- Update ----------------
function updateRun(dt) {
  run.time += dt;
  const k = 1 - Math.exp(-dt * 14);
  run.x += (run.targetX - run.x) * k;
  const dz = CREW_SPEED * dt;
  const prevDist = run.dist;
  run.z -= dz; run.dist += dz;
  for (const s of run.stalls) {
    if (!s.taken && s.dist >= prevDist - 0.6 && s.dist <= run.dist + 0.6 && Math.abs(run.x - s.x) < 1.85) applyStall(s);
  }
  if (run.dist > run.nextStallDist - 150) spawnAhead();
  if (!run.monsters.length) prepareEncounter();
  // Battle horn when monster camp comes into close view
  if (!run.hornPlayed && run.encounterDist - run.dist < 18) {
    run.hornPlayed = true;
    AudioFX.horn();
  }
  // Rhythmic footsteps, armour clank, and footstep dust puffs
  stepTimer -= dt;
  if (stepTimer <= 0) {
    stepTimer = 0.33;
    const hasArmour = run.team.some(m => m.alive && (m.cls === 'knight' || m.cls === 'paladin' || m.cls === 'warlord' || m.cls === 'halberdier'));
    AudioFX.footstep(hasArmour);
    for (const c of run.team) if (c.alive) fx.spawnDust(c.x, c.z);
  }
  if (run.dist >= run.nextFightDist) startFight();
  updateHud();
}

function updateFight(dt) {
  const sp = run.speed;
  const fdt = dt * sp;
  run.fightTime += dt;
  run.phaseT += fdt;
  if (run.phase === 'intro') {
    if (run.phaseT >= INTRO_TIME) { run.phase = 'crew'; run.phaseT = 0; }
    return;
  }
  if (run.phaseT >= TURN_TIME) {
    run.phaseT = 0;
    if (run.phase === 'crew') { crewTurn(); if (mode === 'fight') run.phase = 'monster'; }
    else { monsterTurn(); if (mode === 'fight') { run.phase = 'crew'; run.round++; } }
  }
}

// ---------------- Draw ----------------
function drawUnits(t, dt) {
  shadows.begin();
  for (const k in stallPools) stallPools[k].begin();

  if (run) {
    const moving = mode === 'run';
    const sp = mode === 'fight' ? run.speed : 1;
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
      const tx = roadCenter + run.x + c.ox;
      const tz = run.z + c.oz;
      const kk = 1 - Math.exp(-dt * 12);
      c.x += (tx - c.x) * kk;
      c.z += (tz - c.z) * kk;
      c.lunge = Math.max(0, c.lunge - dt * 4.5 * sp);
      const lz = -Math.sin(c.lunge * Math.PI) * 0.65;

      rig.setState(moving ? 'walk' : 'idle');
      rig.syncGear(c.gear);
      rig.update(dt, sp, t);
      rig.root.position.set(c.x, 0, c.z + lz);
      // KayKit models face +Z locally; rotate PI to march toward -Z
      rig.root.rotation.y = Math.PI;
      shadows.push(c.x, 0.02, c.z + lz, 0, 1.1, 1, 1.1);
    }

    for (const s of run.stalls) {
      const z = run.z - (s.dist - run.dist);
      if (z > run.z + 20 || z < run.z - 150) continue;
      const sc = s.taken ? 0.85 : 1;
      const sx = roadX(s.dist) + s.x + Math.sign(s.x) * 0.6;
      stallPools[s.kind].push(sx, 0, z, 0, sc, sc, sc, s.taken ? [0.6, 0.6, 0.6] : null);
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
      const mx = m.ox + campRoadX;
      const mz = base - 4.3 + m.oz + lz;
      rig.root.position.set(mx, 0, mz);
      // Monsters face +Z toward the approaching crew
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

  for (const k in stallPools) stallPools[k].end();
  shadows.end();
}

// HP / level / XP bars above every unit and monster
const barPool = [];
function getBar(i) {
  while (barPool.length <= i) {
    const d = document.createElement('div');
    d.className = 'ubar';
    d.innerHTML = '<div class="lbl"></div><div class="hp"><i></i></div><div class="xp"><i></i></div>';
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
      d.querySelector('.lbl').textContent = D.CLASSES[c.cls].name.slice(0, 5) + ' ' + c.level;
      d.querySelector('.hp i').style.width = Math.max(0, c.hp / c.maxHp * 100) + '%';
      d.querySelector('.hp i').style.background = c.hp / c.maxHp < 0.3 ? '#f0a04a' : '#4fd15a';
      d.querySelector('.xp').style.display = '';
      d.querySelector('.xp i').style.width = Math.min(100, c.xp / D.xpNeeded(c.level) * 100) + '%';
    }
    const inFightView = mode !== 'run';
    const base = inFightView ? run.fightFront : run.z - (run.encounterDist - run.dist);
    const campRoadX = inFightView ? (run.fightRoadX ?? roadX(run.encounterDist)) : roadX(run.encounterDist);
    for (const m of run.monsters) {
      if (!m.alive) continue;
      const h = m.kind === 'boss' ? 4.2 : m.kind === 'troll' ? 2.6 : 1.9;
      const [x, y, pz] = project(m.ox + campRoadX, h, base - 4.3 + m.oz);
      if (pz > 1) continue;
      const d = getBar(i++);
      d.style.display = '';
      d.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      d.className = 'ubar foe' + (m.kind === 'boss' ? ' boss' : '');
      d.querySelector('.lbl').textContent = m.kind === 'boss' ? 'Ogre Warlord' + (m.enraged ? ' 😡' : '') : '';
      d.querySelector('.hp i').style.width = Math.max(0, m.hp / m.maxHp * 100) + '%';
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
  const sig = run.team.map(c => [c.id, c.cls, c.level, Math.ceil(c.hp), c.maxHp, Math.round(c.xp), c.slot, c.alive, gearText(c)].join(',')).join('|');
  if (sig === rosterSig) return;
  rosterSig = sig;
  const order = run.team.slice().sort((a, b) => a.slot - b.slot);
  el.innerHTML = order.map(c => {
    const cl = D.CLASSES[c.cls];
    return `<div class="rc${c.slot >= 3 ? ' back' : ''}${c.alive ? '' : ' down'}"><div class="rn">${cl.ico} ${cl.name}</div><div class="rr">Lv ${c.level} · ${c.slot < 3 ? 'front' : 'back'} ${gearText(c)}</div><div class="hp"><i style="width:${c.alive ? Math.max(0, c.hp / c.maxHp * 100) : 0}%"></i></div><div class="rh">${c.alive ? Math.ceil(c.hp) + '/' + c.maxHp : 'fallen'}</div><div class="xp"><i style="width:${Math.min(100, c.xp / D.xpNeeded(c.level) * 100)}%"></i></div></div>`;
  }).join('');
}

function updateCamera(dt) {
  const cz = run ? run.z : 0;
  const cd = run ? run.dist : 0;
  const stepDt = Math.min(0.05, dt || 0.016);
  const k = 1 - Math.exp(-stepDt * 5.2);
  const inTravel = run && mode === 'run';
  const inMenu = !run;

  let tX = roadX(cd + 3);
  let tY = 9.6;
  let tZOff = 11.8;
  let tLookY = 0.9;
  let tLookZOff = -6.0;
  let tRoll = 0;

  if (inTravel) {
    const distToCamp = Math.max(0, run.encounterDist - run.dist);
    const approach = Math.max(0, Math.min(1, 1 - distToCamp / 18));
    // Hero-height-ish camera behind crew (Ulala vibe), slow push-in toward camp
    tX = roadX(cd + 1.5) + run.x * 0.42;
    tY = 5.15 - approach * 0.35;
    tZOff = 8.5 - approach * 0.85;
    tLookY = 1.85 - approach * 0.25;
    tLookZOff = -15.5;
    const roadCurve = roadX(cd + 8) - roadX(cd);
    tRoll = Math.max(-0.04, Math.min(0.04, -(run.targetX - run.x) * 0.016 - roadCurve * 0.008));
  } else if (inMenu) {
    tX = roadX(0);
    tY = 5.2;
    tZOff = 8.0;
    tLookY = 1.6;
    tLookZOff = -12;
  } else if (run) {
    // Tactical fight framing (stay cleanly underneath canopy tunnel in forest biomes)
    tX = run.fightRoadX ?? roadX(run.encounterDist);
    if (biomeIdx % 2 === 1) { tY = 7.6; tZOff = 10.6; tLookY = 1.2; }
  }

  camX += (tX - camX) * k;
  camY += (tY - camY) * k;
  camZOff += (tZOff - camZOff) * k;
  camLookY += (tLookY - camLookY) * k;
  camLookZOff += (tLookZOff - camLookZOff) * k;
  camRoll += (tRoll - camRoll) * k;

  const swayY = inTravel ? Math.sin(elapsed * 7.2) * 0.055 : 0;
  const swayX = inTravel ? Math.cos(elapsed * 3.6) * 0.045 : 0;
  const [shX, shY] = fx.getShakeOffset(elapsed);

  const lookX = inTravel
    ? camX + (roadX(cd + 16) - camX) * 0.45
    : camX;

  camera.position.set(camX + swayX + shX, camY + swayY + shY, cz + camZOff);
  camera.lookAt(lookX, camLookY, cz + camLookZOff);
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
  if (!paused && run) {
    if (mode === 'run') updateRun(dt);
    else if (mode === 'fight') updateFight(dt);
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

// ---------------- Service worker & updates ----------------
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
  camera: () => camera.position.toArray(),
  startRun, goMenu,
  crewAlive,
  aliveMonsters: () => (run ? livingMonsters().length : 0),
  killCrew: () => { if (run) { for (const c of run.team) { c.alive = false; } loseRun(); } },
  winFightNow: () => { if (run && mode === 'fight') { for (const m of run.monsters) m.alive = false; winFight(); } },
  pickCard: (i) => { const el = $('cardsList').children[i]; if (el) pickCard(i, el); },
  pickMember: (id) => { const m = id == null ? run.team[0] : memberById(id); if (m) applyPending(m); },
  chooseClass: (cls) => { const b = document.querySelector(`.class-opt[data-cls=${cls}]`); if (b && !b.disabled) b.click(); },
  openFormation: () => openFormation('run'),
  tapSlot,
  closeFormation,
  selectTreeNode,
  buySelectedNode,
  setSimScale: (n) => { simScale = n; },
  jumpToFight: (n) => { if (!run) return; run.fightNo = n; run.nextFightDist = run.dist + 6; run.monsters = []; prepareEncounter(); },
  setTargetX: (x) => { if (run) run.targetX = x; },
  addXp: (n) => { if (run) { D.grantXp(run.team, n, run.bonus); } },
  D,
  renderer,
  scene,
  crewRigs,
  monsterRigs,
};

persist();
goMenu();
requestAnimationFrame(frame);
