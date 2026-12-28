// Crown Crew v0.2 - main game (small warband)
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

// ---------------- Audio ----------------
const AudioFX = (() => {
  let ctx = null;
  function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } } if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
  function tone(freq, dur, type = 'square', vol = 0.08, slide = 0) {
    if (save.muted) return;
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  function noise(dur, vol = 0.12, freq = 1200) {
    if (save.muted) return;
    const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination); src.start();
  }
  return {
    unlock: () => ac(),
    swing: () => noise(0.08, 0.05, 2500),
    hit: () => { noise(0.1, 0.12, 700); tone(140, 0.08, 'square', 0.05, -60); },
    stall: () => { tone(660, 0.1, 'triangle', 0.08); setTimeout(() => tone(880, 0.14, 'triangle', 0.08), 90); },
    card: () => { tone(520, 0.08, 'triangle', 0.08); setTimeout(() => tone(780, 0.12, 'triangle', 0.08), 80); },
    win: () => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.08), i * 110)); },
    boss: () => { tone(110, 0.6, 'sawtooth', 0.09, -40); },
    coin: () => tone(1200, 0.06, 'square', 0.04, 300),
    buy: () => { tone(440, 0.08, 'square', 0.06); setTimeout(() => tone(660, 0.12, 'square', 0.06), 70); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.08), i * 180)); },
  };
})();

// ---------------- Renderer ----------------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 260);
const hemi = new THREE.HemisphereLight('#ffffff', '#6b7a55', 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4d6', 1.6);
sun.position.set(6, 14, 8);
scene.add(sun);
scene.fog = new THREE.Fog('#bfe3ff', 45, 150);
scene.background = new THREE.Color('#8fd0ff');

const unitMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep horizontal view usable in portrait
  camera.fov = camera.aspect < 0.8 ? 62 : 55;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------------- Instanced pools ----------------
class Pool {
  constructor(geo, cap, material = unitMat) {
    this.cap = cap; this.count = 0;
    this.mesh = new THREE.InstancedMesh(geo, material, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    const col = new Float32Array(cap * 3).fill(1);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(col, 3);
    scene.add(this.mesh);
  }
  grow() {
    const old = this.mesh;
    const cap = this.cap * 2;
    const m = new THREE.InstancedMesh(old.geometry, old.material, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    scene.add(m); scene.remove(old); old.dispose();
    this.mesh = m; this.cap = cap;
  }
  begin() { this.count = 0; }
  push(px, py, pz, ry, sx, sy, sz, tint) {
    if (this.count >= this.cap) this.grow();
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
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

const pools = {
  peasant: new Pool(M.peasantGeo(), 8),
  knight: new Pool(M.knightGeo(), 8),
  spearman: new Pool(M.spearmanGeo(), 8),
  monk: new Pool(M.monkGeo(), 8),
  berserker: new Pool(M.berserkerGeo(), 8),
  paladin: new Pool(M.paladinGeo(), 8),
  halberdier: new Pool(M.halberdierGeo(), 8),
  abbot: new Pool(M.abbotGeo(), 8),
  warlord: new Pool(M.warlordGeo(), 8),
  gSword: new Pool(M.gearSwordGeo(), 8),
  gShield: new Pool(M.gearShieldGeo(), 8),
  gHelmet: new Pool(M.gearHelmetGeo(), 8),
  goblin: new Pool(M.goblinGeo(false), 256),
  goblinA: new Pool(M.goblinGeo(true), 128),
  troll: new Pool(M.trollGeo(false), 64),
  trollA: new Pool(M.trollGeo(true), 64),
  skeleton: new Pool(M.skeletonGeo(false), 128),
  skeletonA: new Pool(M.skeletonGeo(true), 64),
  boss: new Pool(M.bossGeo(), 4),
};
// blob shadows
const shadowGeo = new THREE.CircleGeometry(0.42, 10); shadowGeo.rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false });
const shadows = new Pool(shadowGeo, 512, shadowMat);

// scenery pools
const scen = {
  house: new Pool(M.houseGeo('#f1d7a8', '#b5432f'), 80, flatMat),
  house2: new Pool(M.houseGeo('#e8c9c0', '#6b4a8a'), 60, flatMat),
  tree: new Pool(M.treeGeo('#3f9a3a', '#4fb04a'), 120, flatMat),
  pine: new Pool(M.pineGeo('#1f4f3a'), 160, flatMat),
  pine2: new Pool(M.pineGeo('#2d3d5a'), 100, flatMat),
  fence: new Pool(M.fenceGeo(), 120, flatMat),
  rock: new Pool(M.rockGeo(), 80, flatMat),
  hay: new Pool(M.hayGeo(), 60, flatMat),
  mush: new Pool(M.mushroomGeo(), 80, flatMat),
};
const stallPools = {
  smith: new Pool(M.blacksmithGeo(), 8, flatMat),
  healer: new Pool(M.healerGeo(), 8, flatMat),
  shrine: new Pool(M.shrineGeo(), 8, flatMat),
};

// ground & road
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 600), new THREE.MeshLambertMaterial({ color: '#6dbb4a' }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02;
scene.add(ground);
const ROAD_HALF = 5;
const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, 600), new THREE.MeshLambertMaterial({ color: '#c9a36a' }));
road.rotation.x = -Math.PI / 2; road.position.y = 0;
scene.add(road);
// road stripes (recycled)
const stripeGeo = new THREE.PlaneGeometry(0.25, 2.2); stripeGeo.rotateX(-Math.PI / 2);
const stripes = new Pool(stripeGeo, 80, new THREE.MeshBasicMaterial({ color: '#e8d3a0' }));
const edgeGeo = new THREE.PlaneGeometry(0.35, 600); edgeGeo.rotateX(-Math.PI / 2);
const edgeMat = new THREE.MeshLambertMaterial({ color: '#8d6b3e' });
for (const sx of [-ROAD_HALF, ROAD_HALF]) { const e = new THREE.Mesh(edgeGeo, edgeMat); e.position.set(sx, 0.005, 0); scene.add(e); }

// ---------------- World constants ----------------
const CREW_SPEED = 7.5; // units per second (1 unit = 1 m)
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

function decorate(m) {
  m.x = run ? run.x : 0; m.z = run ? run.z : 0;
  m.anim = Math.random() * 6.28; m.bob = Math.random() * 6.28;
  m.lunge = 0; m.hit = 0; m.acted = 0;
  return m;
}

function newRun() {
  const b = bonuses(save);
  run = {
    z: 0, x: 0, targetX: 0, dist: 0,
    team: [], crew: null,
    bonus: b,
    atkBuff: 1, shield: 0,
    fightNo: 1, fightsWon: 0, kills: 0, bosses: 0,
    nextFightDist: 50,
    stalls: [], nextStallDist: 20,
    monsters: [], encounterDist: 0,
    speed: save.speed || 1,
    time: 0, fightTime: 0,
    crownsRun: 0,
    phase: 'crew', phaseT: 0, round: 0,
    cards: null, picksLeft: 0, picked: [], pendingCard: null, pendingIdx: -1,
    lastRecruitOffer: null,
    bossEnraged: false,
    stats: { stalls: 0 },
    queue: [], // pending class choices / promotions to show
    formReturn: 'run',
  };
  run.crew = run.team; // alias used by some helpers
  run.team.push(decorate(D.makeMember(1, b.startLevel, b)));
  if (rng() < b.companion) run.team.push(decorate(D.makeMember(0, 1, b)));
  for (const m of run.team) if (m.pendingClass) run.queue.push(m.id);
  layoutCrew();
  biomeIdx = 0;
  applyBiome(0, true);
  spawnAhead();
}

function layoutCrew() {
  for (const c of run.team) {
    if (c.x == null || Number.isNaN(c.x)) decorate(c);
    const p = SLOT_POS[c.slot] || SLOT_POS[1];
    c.ox = p.ox; c.oz = p.oz; c.row = c.slot < 3 ? 0 : 1;
  }
}

function crewAlive() { let n = 0; for (const c of run.team) if (c.alive) n++; return n; }
function memberById(id) { return run.team.find(m => m.id === id); }

// ---------------- Spawning ----------------
function spawnAhead() {
  while (run.nextStallDist < run.dist + 220) {
    if (run.nextStallDist < run.nextFightDist - 9 && run.nextStallDist > run.nextFightDist - 80 && run.nextStallDist > run.dist + 5) {
      const kinds = ['smith', 'healer', 'shrine'];
      const kind = kinds[Math.floor(rng() * 3)];
      const side = rng() < 0.5 ? -1 : 1;
      run.stalls.push({ kind, x: side * 2.9, dist: run.nextStallDist, taken: false });
    }
    run.nextStallDist += 16 + rng() * 8;
  }
  run.stalls = run.stalls.filter(s => s.dist > run.dist - 15);
}

function prepareEncounter() {
  const mons = D.makeMonsters(run.fightNo, rng);
  const boss = mons.find(m => m.kind === 'boss');
  const others = mons.filter(m => m.kind !== 'boss');
  // archers stand at the back, trolls in the middle, goblins in front
  const rank = { goblin: 0, troll: 1, skeleton: 2 };
  others.sort((a, b) => rank[a.kind] - rank[b.kind]);
  const cols = Math.max(1, Math.min(5, others.length));
  others.forEach((m, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, others.length - row * cols), col = i - row * cols;
    const spacing = others.some(o => o.kind === 'troll') ? 1.5 : 1.15;
    m.ox = (col - (inRow - 1) / 2) * spacing;
    m.oz = -row * 1.35;
    m.anim = rng() * 6.28; m.lunge = 0; m.hit = 0;
  });
  if (boss) {
    const depth = Math.ceil(others.length / cols) * 1.35;
    boss.ox = 0; boss.oz = -depth - 1.2;
    boss.anim = 0; boss.lunge = 0; boss.hit = 0;
  }
  run.monsters = mons;
  run.encounterDist = run.nextFightDist;
}

// ---------------- Biomes ----------------
function biomeFor(idx) { return BIOMES[idx % BIOMES.length]; }
function applyBiome(idx, instant) {
  const b = biomeFor(idx);
  scene.background.set(b.sky);
  scene.fog.color.set(b.fog);
  ground.material.color.set(b.ground);
  road.material.color.set(b.road);
  biomeIdx = idx;
}
function biomeKind(idx) { return idx % 2; } // 0 village, 1 forest

// ---------------- Scenery placement (deterministic per slot) ----------------
function hash(n) { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function updateScenery() {
  for (const k in scen) scen[k].begin();
  const kind = biomeKind(biomeIdx);
  const start = Math.floor((run ? run.dist : 0) / 6) - 4;
  for (let i = start; i < start + 40; i++) {
    const d = i * 6;
    const z = run ? run.z - (d - run.dist) : -d;
    for (const side of [-1, 1]) {
      const h1 = hash(i * 2 + (side > 0 ? 1 : 0)), h2 = hash(i * 7 + (side > 0 ? 3 : 5)), h3 = hash(i * 13 + (side > 0 ? 9 : 4));
      const x = side * (7 + h2 * 9);
      const s = 0.8 + h3 * 0.6;
      if (kind === 0) {
        if (h1 < 0.28) scen[h3 < 0.5 ? 'house' : 'house2'].push(x + side * 2, 0, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, s, s, s);
        else if (h1 < 0.62) scen.tree.push(x, 0, z, h2 * 6, s, s, s);
        else if (h1 < 0.78) scen.fence.push(side * 6.2, 0, z, 0, 1, 1, 1);
        else if (h1 < 0.9) scen.hay.push(x, 0, z, h2 * 3, 1, 1, 1);
        else scen.rock.push(x, 0, z, h2 * 6, 1, 1, 1);
      } else {
        if (h1 < 0.62) scen[h3 < 0.6 ? 'pine' : 'pine2'].push(x, 0, z, h2 * 6, s, s * (0.9 + h1 * 0.4), s);
        else if (h1 < 0.8) scen.mush.push(side * (5.8 + h2 * 2), 0, z, 0, 1 + h3, 1 + h3, 1 + h3);
        else if (h1 < 0.92) scen.rock.push(x, 0, z, h2 * 6, 1.2, 1.2, 1.2);
        else scen.tree.push(x, 0, z, h2 * 6, s, s, s);
      }
    }
  }
  for (const k in scen) scen[k].end();
  stripes.begin();
  const s0 = Math.floor(((run ? run.dist : 0) - 20) / 5) * 5;
  for (let d = s0; d < s0 + 200; d += 5) {
    const z = run ? run.z - (d - run.dist) : -d;
    stripes.push(0, 0.01, z, 0, 1, 1, 1);
  }
  stripes.end();
  ground.position.z = road.position.z = run ? run.z - 150 : -150;
}

// ---------------- Floating texts (pooled DOM) ----------------
const floatPool = [];
function floatText(text, wx, wy, wz, cls = '') {
  let el = floatPool.find(e => !e.busy);
  if (!el) {
    if (floatPool.length >= 28) return;
    const d = document.createElement('div');
    d.className = 'float';
    $('app').appendChild(d);
    el = { d, busy: false, t: 0 };
    floatPool.push(el);
  }
  el.busy = true; el.t = 0; el.wx = wx; el.wy = wy; el.wz = wz;
  el.d.textContent = text; el.d.className = 'float ' + cls; el.d.style.opacity = '1';
}
const _v = new THREE.Vector3();
function project(wx, wy, wz) {
  _v.set(wx, wy, wz).project(camera);
  return [(_v.x * 0.5 + 0.5) * window.innerWidth, (-_v.y * 0.5 + 0.5) * window.innerHeight, _v.z];
}
function updateFloats(dt) {
  for (const el of floatPool) {
    if (!el.busy) continue;
    el.t += dt;
    const life = 1.1;
    if (el.t > life) { el.busy = false; el.d.style.opacity = '0'; continue; }
    const [x, y] = project(el.wx, el.wy + el.t * 1.4, el.wz);
    el.d.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.d.style.opacity = String(1 - Math.max(0, el.t - 0.6) / 0.5);
  }
}

let bannerTimer = 0;
function banner(text, dur = 1.6) { const b = $('banner'); b.textContent = text; b.classList.add('show'); bannerTimer = dur; }

// ---------------- Input: drag steering ----------------
let dragging = false, dragStartX = 0, dragStartTarget = 0;
const ROAD_LIMIT = ROAD_HALF - 0.9;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'run') return;
  dragging = true; dragStartX = e.clientX; dragStartTarget = run.targetX;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  AudioFX.unlock();
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging || !run) return;
  const dx = e.clientX - dragStartX;
  const scale = (ROAD_HALF * 2) / (window.innerWidth * 0.92);
  run.targetX = Math.max(-ROAD_LIMIT, Math.min(ROAD_LIMIT, dragStartTarget + dx * scale));
});
const endDrag = () => { dragging = false; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---------------- Combat ----------------
const TURN_TIME = 0.7; // seconds per side at 1x

function startFight() {
  mode = 'fight';
  run.phase = 'intro'; run.phaseT = 0; run.round = 0;
  run.fightTime = 0;
  run.fightStart = performance.now();
  layoutCrew();
  run.fightFront = run.z;
  run.fightX = run.x;
  if (isBossFight(run.fightNo)) { banner('⚔️ BOSS: Ogre Warlord!', 2.2); AudioFX.boss(); }
  else banner('Fight ' + run.fightNo, 1.0);
  updateHud();
}

function livingMonsters() { return run.monsters.filter(m => m.alive); }
function monsterPos(m) { const base = mode === 'fight' || mode === 'cards' || mode === 'pick' || mode === 'class' || mode === 'form' ? run.fightFront : run.z - (run.encounterDist - run.dist); return [m.ox + (run.fightX || 0), base - 4.3 + m.oz]; }

function showEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') {
      const src = memberById(e.src); if (src) src.lunge = 1;
      const [x, z] = monsterPos(e.target);
      floatText('-' + Math.max(1, Math.round(e.dmg)), x, e.target.kind === 'boss' ? 4.2 : e.target.kind === 'troll' ? 2.8 : 1.9, z, 'dmg-enemy');
    } else if (e.type === 'hurt') {
      if (e.src) e.src.lunge = 1;
      const c = e.target;
      if (e.dmg >= 0.5) floatText('-' + Math.max(1, Math.round(e.dmg)), c.x, 2.1, c.z, 'dmg-crew');
      if (e.died) floatText('✖', c.x, 2.6, c.z, 'dmg-crew');
    } else if (e.type === 'absorb') {
      const c = e.target;
      floatText('✨' + Math.round(e.amt), c.x + 0.3, 2.5, c.z, 'buff');
    } else if (e.type === 'heal') {
      const src = memberById(e.src); if (src) src.lunge = 1;
      const c = e.target;
      if (e.amt >= 0.5) floatText('+' + Math.max(1, Math.round(e.amt)), c.x, 2.2, c.z, 'heal');
    } else if (e.type === 'enrage') {
      banner('😡 The Warlord is ENRAGED!', 1.8);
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
  if (run.fightNo >= 8 && !save.ach.fight8) { save.ach.fight8 = true; banner('🙏 Achievement: Monk class can be unlocked!', 2.2); }
  persist();
  run.shield = 0;
  AudioFX.win();
  // shared XP
  const kills = run.monsters.length;
  const ev = D.grantXp(run.team, 6 + kills * 1.5 + (boss ? 12 : 0), run.bonus);
  const ups = [...new Set(ev.filter(e => e.type === 'level').map(e => e.id))];
  if (ups.length) setTimeout(() => { if (run) for (const id of ups) { const m = memberById(id); if (m) floatText('Lv ' + m.level + '!', m.x, 2.4, m.z, 'buff'); } }, 200);
  for (const m of run.team) {
    if (m.pendingAdvance) { const to = D.advance(m, run.bonus); if (to) { banner(D.CLASSES[to].ico + ' A hero rises: ' + D.CLASSES[to].name + '!', 2.2); } }
    if (m.alive && m.skills.includes('secondwind')) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2);
  }
  showCards(boss);
}

function loseRun() {
  mode = 'end';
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
    if (run.picksLeft <= 0) setTimeout(afterCards, 350);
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
  // level-up class choices first
  for (const m of run.team) if (m.pendingClass && !run.queue.includes(m.id)) run.queue.push(m.id);
  processQueue();
}

function processQueue() {
  while (run.queue.length) {
    const m = memberById(run.queue[0]);
    run.queue.shift();
    if (m && m.pendingClass) { showClassChoice(m); return; }
  }
  if (run.team.length > 1) { openFormation('after'); return; }
  continueMarch();
}

function showClassChoice(m) {
  mode = 'class';
  hideAllScreens();
  $('classTitle').textContent = 'Level ' + m.level + '! Choose a class';
  $('classSub').textContent = 'For your ' + D.CLASSES[m.cls].name + ' (Lv ' + m.level + ')';
  const list = $('classList');
  list.innerHTML = '';
  const avail = D.availableClasses(run.bonus);
  for (const cls of D.BASE_CLASSES) {
    const b = document.createElement('button');
    b.className = 'class-opt';
    b.dataset.cls = cls;
    const locked = !avail.includes(cls);
    b.disabled = locked;
    b.innerHTML = `<div class="ci">${locked ? '🔒' : D.CLASSES[cls].ico}</div><div class="cn">${D.CLASSES[cls].name}</div><div class="cd">${locked ? 'Unlock in the Skill Tree' : D.CLASS_DESC[cls]}</div>`;
    b.addEventListener('click', () => chooseClass(m, cls));
    list.appendChild(b);
  }
  show('screen-class');
}

function chooseClass(m, cls) {
  if (mode !== 'class' || !D.availableClasses(run.bonus).includes(cls)) return;
  D.promote(m, cls, run.bonus);
  if (m.pendingAdvance) { const to = D.advance(m, run.bonus); if (to) banner(D.CLASSES[to].ico + ' ' + D.CLASSES[to].name + '!', 1.8); }
  AudioFX.win();
  banner(D.CLASSES[cls].ico + ' ' + D.CLASSES[cls].name + '!', 1.6);
  hide('screen-class');
  processQueue();
}

function continueMarch() {
  hideAllScreens();
  const boss = isBossFight(run.fightNo);
  run.fightNo++;
  run.monsters = [];
  run.nextFightDist = run.dist + 78 + Math.min(24, run.fightNo);
  run.nextStallDist = run.dist + 14;
  mode = 'run';
  if (boss) {
    const idx = actOf(run.fightNo);
    applyBiome(idx);
    banner('🌲 Entering: ' + biomeFor(idx).name, 2.2);
  }
  spawnAhead();
  layoutCrew();
  updateHud();
}

// ---------------- Formation ----------------
let formSel = -1;
function openFormation(from) {
  if (!run || mode === 'end' || mode === 'fight' || mode === 'menu') return;
  run.formReturn = from;
  formSel = -1;
  mode = 'form';
  hideAllScreens();
  renderFormation();
  show('screen-form');
}
function renderFormation() {
  const g = $('formGrid');
  g.innerHTML = '';
  const rows = [['Front', [0, 1, 2]], ['Back', [3, 4]]];
  for (const [label, slots] of rows) {
    const row = document.createElement('div');
    row.className = 'form-row';
    row.innerHTML = `<div class="rl">${label}</div>`;
    for (const s of slots) {
      const m = run.team.find(x => x.slot === s);
      const b = document.createElement('button');
      b.className = 'slot' + (m ? ' filled' : '') + (formSel === s ? ' sel' : '') + (m && !m.alive ? ' down' : '');
      b.dataset.slot = s;
      b.innerHTML = m ? `<div class="si">${D.CLASSES[m.cls].ico}</div><div class="sn">${D.CLASSES[m.cls].name}</div><div class="sl">Lv ${m.level} · ${Math.ceil(m.hp)}hp</div>` : '<div class="sl">empty</div>';
      b.addEventListener('click', () => tapSlot(s));
      row.appendChild(b);
    }
    g.appendChild(row);
  }
}
function tapSlot(s) {
  if (formSel < 0) { formSel = s; renderFormation(); return; }
  if (formSel === s) { formSel = -1; renderFormation(); return; }
  const a = run.team.find(x => x.slot === formSel);
  const b = run.team.find(x => x.slot === s);
  if (a) a.slot = s;
  if (b) b.slot = formSel;
  formSel = -1;
  layoutCrew();
  AudioFX.card();
  renderFormation();
}
function closeFormation() {
  hide('screen-form');
  if (run.formReturn === 'after') continueMarch();
  else mode = 'run';
}

// ---------------- Stalls ----------------
function applyStall(s) {
  s.taken = true;
  run.stats.stalls++;
  const p = run.bonus.stall;
  const z = run.z - (s.dist - run.dist);
  if (s.kind === 'smith') {
    run.atkBuff += 0.08 * p;
    floatText('⚒️ Attack +' + Math.round(8 * p) + '%', s.x, 3.2, z, 'buff');
  } else if (s.kind === 'healer') {
    for (const c of run.team) if (c.alive) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.35 * p);
    const fallen = run.team.filter(c => !c.alive);
    let revived = 0;
    if (fallen.length) { const c = fallen[0]; c.alive = true; c.hp = c.maxHp * 0.5; revived = 1; }
    floatText('✚ Healed' + (revived ? ' +1 revived' : ''), s.x, 3.2, z, 'buff');
  } else {
    const sum = run.team.filter(c => c.alive).reduce((a, c) => a + c.maxHp, 0);
    run.shield += Math.round(sum * 0.15 * p);
    floatText('✨ Shield ' + Math.round(run.shield), s.x, 3.2, z, 'buff');
  }
  AudioFX.stall();
  updateHud();
}

// ---------------- End of run ----------------
function finishRun() {
  const res = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses }, run.bonus.crowns);
  save.crowns += res.total;
  save.runs++;
  const newBest = Math.floor(run.dist) > save.best;
  save.best = Math.max(save.best, Math.floor(run.dist));
  save.bestFight = Math.max(save.bestFight, run.fightsWon);
  persist();
  const lines = [
    ['Reached fight ' + run.fightNo + ' · ' + Math.floor(run.dist) + ' m', res.distance],
    ['Monsters slain ' + run.kills, res.kills],
    ['Fights won ' + run.fightsWon, res.fights],
    ['Bosses beaten ' + run.bosses, res.bosses],
  ];
  if (run.bonus.crowns > 1) lines.push(['Crown bonus +' + Math.round((run.bonus.crowns - 1) * 100) + '%', res.bonus]);
  const tally = $('tally');
  tally.innerHTML = lines.map((l, i) => `<div class="line" data-i="${i}"><span>${l[0]}</span><b>+${l[1]} 👑</b></div>`).join('') +
    `<div class="line total" data-i="t"><span>Total</span><b id="tallyTotal">0 👑</b></div>` +
    `<div class="line best" data-i="b">${newBest ? '🏆 New best distance!' : 'Best ' + save.best + ' m'} · Purse: ${save.crowns} 👑</div>`;
  hideAllScreens();
  show('screen-end');
  hide('hud');
  const els = [...tally.querySelectorAll('.line')];
  els.forEach((el, i) => setTimeout(() => { el.classList.add('show'); AudioFX.coin(); }, 350 * (i + 1)));
  const totalEl = $('tallyTotal');
  const start = performance.now() + 350 * (lines.length + 1);
  const dur = 700;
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
  const mt = save.muted ? '🔇 Sound off' : '🔊 Sound on';
  $('btnMute').textContent = mt; $('btnPauseMute').textContent = mt;
}

function goMenu() {
  mode = 'menu'; paused = false; run = null;
  hideAllScreens(); hide('hud'); $('roster').classList.add('hidden'); show('screen-menu');
  refreshMenu();
  if (save.refundNotice) {
    save.refundNotice = false; persist();
    banner('👑 Skill tree rebuilt: ' + save.refunded + ' Crowns refunded', 4);
  }
}

function startRun() {
  hideAllScreens();
  newRun();
  mode = 'run'; paused = false;
  show('hud');
  banner('Drag to steer!', 1.8);
  updateHud();
  // a starting peasant already at level 5 (from upgrades) picks a class straight away
  if (run.queue.length) { hide('hud'); processQueueStart(); }
}
function processQueueStart() {
  run.formReturn = 'start';
  while (run.queue.length) {
    const m = memberById(run.queue[0]);
    run.queue.shift();
    if (m && m.pendingClass) { showClassChoiceStart(m); return; }
  }
  show('hud');
  mode = 'run';
}
let classStartMode = false;
function showClassChoiceStart(m) { classStartMode = true; showClassChoice(m); }

// tree UI
let treeReturn = 'menu';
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
    let label;
    if (st.state === 'maxed') label = n.max > 1 ? 'MAX' : 'Owned';
    else if (st.state === 'locked') label = '🔒 Locked';
    else if (st.state === 'achievement') label = '🔒 ' + D.ACH_TEXT[n.achievement];
    else label = '👑 ' + st.cost;
    const lvl = n.max > 1 ? `<div class="nl">Lv ${st.lvl}/${n.max}</div>` : '';
    html += `<button class="${cls}" data-id="${n.id}" style="left:${p.x}%;top:${p.y}px"><div class="ni">${n.icon}</div><div class="nn">${n.name}</div>${lvl}<div class="nc">${label}</div></button>`;
  }
  tree.innerHTML = html;
  tree.querySelectorAll('.node').forEach(btn => btn.addEventListener('click', () => onNode(btn.dataset.id)));
}

function onNode(id) {
  const n = TREE.find(q => q.id === id);
  const st = nodeState(save, n);
  let msg = n.desc;
  if (st.state === 'buyable') {
    const r = buyNode(save, id);
    if (r.ok) { persist(); AudioFX.buy(); msg = n.name + ' upgraded! ' + n.desc; }
  } else if (st.state === 'poor') msg = n.name + ': needs ' + st.cost + ' 👑. ' + n.desc;
  else if (st.state === 'locked') msg = n.name + ' is locked: unlock the node before it first.';
  else if (st.state === 'achievement') msg = n.name + ': ' + D.ACH_TEXT[n.achievement] + ' to unlock, then buy it.';
  else if (st.state === 'maxed') msg = n.name + ' is fully upgraded. ' + n.desc;
  $('treeMsg').textContent = msg;
  renderTree();
}

function openTree(from) {
  treeReturn = from;
  hideAllScreens();
  renderTree();
  $('treeMsg').textContent = 'Tap a node to buy it.';
  show('screen-tree');
}

// buttons
$('btnPlay').addEventListener('click', () => { AudioFX.unlock(); startRun(); });
$('btnTree').addEventListener('click', () => openTree('menu'));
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
function toggleMute() { save.muted = !save.muted; persist(); refreshMenu(); }
$('btnMute').addEventListener('click', toggleMute);
$('btnPauseMute').addEventListener('click', toggleMute);
let howReturn = 'menu';
$('btnHow').addEventListener('click', () => { howReturn = 'menu'; hide('screen-menu'); show('screen-how'); });
$('btnHow2').addEventListener('click', () => { howReturn = 'pause'; hide('screen-pause'); show('screen-how'); });
$('btnHowBack').addEventListener('click', () => { hide('screen-how'); show(howReturn === 'pause' ? 'screen-pause' : 'screen-menu'); });
$('btnCredits').addEventListener('click', () => { hide('screen-menu'); show('screen-credits'); });
$('btnCreditsBack').addEventListener('click', () => { hide('screen-credits'); show('screen-menu'); });

// fullscreen
const fsBtns = [$('btnFs'), $('btnPauseFs')];
const fsSupported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
if (!fsSupported) fsBtns.forEach(b => b.classList.add('hidden'));
function toggleFs() {
  const d = document;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const el = d.documentElement; const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (p && p.catch) p.catch(() => {}); }
}
fsBtns.forEach(b => b.addEventListener('click', toggleFs));

function checkRotate() {
  const land = window.innerWidth > window.innerHeight && window.innerHeight < 500;
  $('rotate').classList.toggle('hidden', !land);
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
    if (!s.taken && s.dist >= prevDist - 0.6 && s.dist <= run.dist + 0.6 && Math.abs(run.x - s.x) < 1.8) applyStall(s);
  }
  if (run.dist > run.nextStallDist - 230) spawnAhead();
  if (!run.monsters.length && run.nextFightDist - run.dist < 120) prepareEncounter();
  if (run.dist >= run.nextFightDist) startFight();
  updateHud();
}

function updateFight(dt) {
  const sp = run.speed;
  const fdt = dt * sp;
  run.fightTime += dt;
  run.phaseT += fdt;
  if (run.phase === 'intro') {
    if (run.phaseT >= 0.7) { run.phase = 'crew'; run.phaseT = 0; }
    return;
  }
  if (run.phaseT >= TURN_TIME) {
    run.phaseT = 0;
    if (run.phase === 'crew') { crewTurn(); if (mode === 'fight') run.phase = 'monster'; }
    else { monsterTurn(); if (mode === 'fight') { run.phase = 'crew'; run.round++; } }
  }
}

// ---------------- Draw ----------------
const TINT_HIT = [1.8, 0.6, 0.6];
const GEAR_TINT = [[1.0, 0.8, 0.5], [1.0, 1.0, 1.0], [1.3, 1.05, 0.35]];
function drawUnits(t, dt) {
  for (const k in pools) pools[k].begin();
  shadows.begin();
  if (run) {
    const moving = mode === 'run';
    for (const c of run.team) {
      if (!c.alive) continue;
      const tx = run.x + c.ox, tz = run.z + c.oz;
      const kk = 1 - Math.exp(-dt * 10);
      c.x += (tx - c.x) * kk; c.z += (tz - c.z) * kk;
      c.lunge = Math.max(0, c.lunge - dt * 2.2 * (mode === 'fight' ? run.speed : 1));
      c.hit = Math.max(0, c.hit - dt * 4);
      const bob = Math.sin(t * (moving ? 11 : 4) + c.bob) * (moving ? 0.07 : 0.025);
      const lz = -Math.sin(c.lunge * Math.PI) * 0.9;
      const pool = pools[c.cls] || pools.peasant;
      pool.push(c.x, bob, c.z + lz, 0, 1, 1, 1, c.hit > 0.3 ? TINT_HIT : null);
      shadows.push(c.x, 0.015, c.z + lz, 0, 1.15, 1, 1.15);
      // visible gear
      const g = c.gear;
      if (g.sword && c.cls !== 'knight' && c.cls !== 'paladin' && c.cls !== 'warlord') pools.gSword.push(c.x + 0.42, bob + 0.66, c.z + lz - 0.2, 0, 1, 1, 1, GEAR_TINT[g.sword.q]);
      if (g.shield && c.cls !== 'knight' && c.cls !== 'paladin') pools.gShield.push(c.x - 0.4, bob + 0.6, c.z + lz - 0.2, 0, 1, 1, 1, GEAR_TINT[g.shield.q]);
      if (g.helmet && c.cls === 'peasant') pools.gHelmet.push(c.x, bob + 1.12, c.z + lz, 0, 1, 1, 1, GEAR_TINT[g.helmet.q]);
      else if (g.helmet) pools.gHelmet.push(c.x, bob + 1.2, c.z + lz, 0, 1.05, 1.05, 1.05, GEAR_TINT[g.helmet.q]);
    }
    for (const k in stallPools) stallPools[k].begin();
    for (const s of run.stalls) {
      const z = run.z - (s.dist - run.dist);
      if (z > run.z + 20 || z < run.z - 170) continue;
      const sc = s.taken ? 0.85 : 1;
      stallPools[s.kind].push(s.x + Math.sign(s.x) * 0.6, 0, z, 0, sc, sc, sc, s.taken ? [0.6, 0.6, 0.6] : null);
    }
    for (const k in stallPools) stallPools[k].end();
    const inFightView = mode !== 'run' && mode !== 'menu';
    const base = inFightView ? run.fightFront : run.z - (run.encounterDist - run.dist);
    for (const m of run.monsters) {
      if (!m.alive) continue;
      m.lunge = Math.max(0, (m.lunge || 0) - dt * 2.2 * run.speed);
      m.hit = Math.max(0, (m.hit || 0) - dt * 4);
      const bob = Math.sin(t * 5 + m.anim) * 0.04;
      const lz = Math.sin((m.lunge || 0) * Math.PI) * 0.9;
      const key = m.kind === 'boss' ? 'boss' : m.kind + (m.armoured ? 'A' : '');
      const mx = inFightView ? (run.fightX || 0) : run.x;
      let tint = null;
      if (m.hit > 0.3) tint = TINT_HIT;
      else if (m.enraged) tint = [1.5, 0.7, 0.6];
      pools[key].push(m.ox + mx, bob, base - 4.3 + m.oz + lz, Math.PI, 1, 1, 1, tint);
      const sr = MONSTERS[m.kind].r * 2.2;
      shadows.push(m.ox + mx, 0.015, base - 4.3 + m.oz + lz, 0, sr, 1, sr);
    }
  } else {
    // menu backdrop: a small idle warband
    const show = [['knight', -1.3, 0], ['peasant', 0, 0], ['berserker', 1.3, 0], ['spearman', -0.7, 1.4], ['monk', 0.7, 1.4]];
    for (const [cls, x, z] of show) {
      pools[cls].push(x, Math.sin(t * 3 + x) * 0.04, z - 2, 0, 1, 1, 1);
      shadows.push(x, 0.015, z - 2, 0, 1.15, 1, 1.15);
    }
    for (const k in stallPools) { stallPools[k].begin(); stallPools[k].end(); }
  }
  for (const k in pools) pools[k].end();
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
      const [x, y] = project(c.x, 1.75, c.z);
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
    for (const m of run.monsters) {
      if (!m.alive) continue;
      const mx = inFightView ? (run.fightX || 0) : run.x;
      const h = m.kind === 'boss' ? 3.9 : m.kind === 'troll' ? 2.5 : 1.6;
      const [x, y, pz] = project(m.ox + mx, h, base - 4.3 + m.oz);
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

// Bottom roster: level, HP and XP for every member, always readable even when bars overlap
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

function updateCamera() {
  const cz = run ? run.z : 0;
  camera.position.set(0, 11.5, cz + 13.5);
  camera.lookAt(0, 0.5, cz - 7);
}

// ---------------- Loop ----------------
let last = performance.now();
let elapsed = 0;
let hudTick = 0;
const perf = { frames: 0, time: 0, fps: 0, worst: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;
  dt *= simScale;
  elapsed += dt;
  perf.frames++; perf.time += dt; if (dt > perf.worst) perf.worst = dt;
  if (perf.time >= 1) { perf.fps = perf.frames / perf.time; perf.frames = 0; perf.time = 0; perf.worst = 0; }
  if (!paused && run) {
    if (mode === 'run') updateRun(dt);
    else if (mode === 'fight') updateFight(dt);
  }
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('banner').classList.remove('show'); }
  drawUnits(elapsed, dt);
  updateScenery();
  updateCamera();
  updateFloats(dt);
  updateBars();
  hudTick += dt;
  if (hudTick > 0.25 && run && mode !== 'end') { hudTick = 0; updateHud(); }
  renderer.render(scene, camera);
}

// ---------------- Service worker & updates ----------------
if ('serviceWorker' in navigator && !TEST) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const prompt = (worker) => {
        $('updateToast').classList.remove('hidden');
        $('btnUpdate').onclick = () => { worker.postMessage({ type: 'SKIP_WAITING' }); };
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
  setSimScale: (n) => { simScale = n; },
  jumpToFight: (n) => { if (!run) return; run.fightNo = n; run.nextFightDist = run.dist + 6; run.monsters = []; },
  setTargetX: (x) => { if (run) run.targetX = x; },
  addXp: (n) => { if (run) { D.grantXp(run.team, n, run.bonus); } },
  D,
  renderer,
  scene,
};

// persist migrated save right away
persist();
goMenu();
requestAnimationFrame(frame);
