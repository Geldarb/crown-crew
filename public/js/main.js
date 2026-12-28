// Crown Crew v0.1 - main game
import * as THREE from '../vendor/three.module.js';
import * as M from './models.js';
import {
  VERSION, UNITS, MONSTERS, BIOMES, TREE, loadSave, writeSave, nodeState, buyNode, nodeCost,
  bonuses, actOf, isBossFight, enemyScale, encounterFor, crownsFor, levelOf,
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
  peasant: new Pool(M.peasantGeo(), 256),
  knight: new Pool(M.knightGeo(), 128),
  spearman: new Pool(M.spearmanGeo(), 64),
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
const SPACING = 0.78;
const ROW_GAP = 0.85;
const MAX_COLS = 11;

// ---------------- Run state ----------------
let mode = 'menu'; // menu | run | fight | cards | end
let paused = false;
let simScale = 1;
let run = null;
let biomeIdx = 0;

function newRun() {
  const b = bonuses(save);
  run = {
    z: 0, x: 0, targetX: 0, dist: 0,
    crew: [], dead: [],
    bonus: b,
    atkBuff: 1, shield: 0,
    fightNo: 1, fightsWon: 0, kills: 0, bosses: 0,
    nextFightDist: 50,
    stalls: [], nextStallDist: 20,
    monsters: [], encounterDist: 0,
    speed: save.speed || 1,
    time: 0, fightTime: 0,
    crownsRun: 0,
    phase: 'crew', phaseT: 0, round: 0, intro: 0,
    cards: null, picksLeft: 0, picked: [],
    bossEnraged: false,
    stats: { stalls: 0 },
  };
  for (let i = 0; i < b.start; i++) addCrew('peasant');
  for (let i = 0; i < b.knights; i++) addCrew('knight');
  layoutCrew();
  biomeIdx = 0;
  applyBiome(0, true);
  spawnAhead();
}

function addCrew(type) {
  const u = UNITS[type];
  const maxHp = u.hp * run.bonus.hp;
  run.crew.push({ type, hp: maxHp, maxHp, x: run.x, z: run.z, ox: 0, oz: 0, anim: Math.random() * 6.28, lunge: 0, hit: 0, alive: true, bob: Math.random() * 6.28 });
}

function layoutCrew() {
  // peasants at the front, knights behind, spearmen at the very back
  const order = { peasant: 0, knight: 1, spearman: 2 };
  const alive = run.crew.filter(c => c.alive);
  alive.sort((a, b) => order[a.type] - order[b.type]);
  const n = alive.length;
  const cols = Math.max(1, Math.min(MAX_COLS, Math.ceil(Math.sqrt(n * 1.6))));
  alive.forEach((c, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const col = i - row * cols;
    c.ox = (col - (inRow - 1) / 2) * SPACING;
    c.oz = row * ROW_GAP;
    c.row = row;
  });
  run.rows = Math.ceil(n / cols);
}

function crewAlive() { let n = 0; for (const c of run.crew) if (c.alive) n++; return n; }

// ---------------- Spawning ----------------
function spawnAhead() {
  // stalls between fights
  while (run.nextStallDist < run.dist + 220) {
    // keep stalls clear of the monster line and of the crew's starting spot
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

let pendingEncounter = null;
function prepareEncounter() {
  const kinds = encounterFor(run.fightNo, rng);
  const act = actOf(run.fightNo);
  const sc = enemyScale(run.fightNo);
  const armoured = act >= 1;
  const mons = [];
  const boss = kinds.includes('boss');
  const others = kinds.filter(k => k !== 'boss');
  // layout monsters in rows ahead, facing crew (+z)
  const cols = Math.max(1, Math.min(9, Math.ceil(Math.sqrt(others.length * 1.5))));
  others.forEach((k, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, others.length - row * cols), col = i - row * cols;
    const spacing = k === 'troll' ? 1.6 : 1.0;
    mons.push(makeMonster(k, (col - (inRow - 1) / 2) * (others.includes('troll') ? 1.45 : 1.0), -row * 1.3, sc, armoured));
  });
  if (boss) {
    const depth = Math.ceil(others.length / cols) * 1.3;
    mons.push(makeMonster('boss', 0, -depth - 1.5, sc, false));
  }
  run.monsters = mons;
  run.encounterDist = run.nextFightDist;
}
function makeMonster(kind, ox, oz, sc, armoured) {
  const m = MONSTERS[kind];
  const bossMul = kind === 'boss' ? 1 : 1;
  const hp = m.hp * sc.hp * (armoured && kind !== 'boss' ? 1.35 : 1) * bossMul;
  return { kind, ox, oz, hp, maxHp: hp, atk: m.atk * sc.atk * (armoured && kind !== 'boss' ? 1.2 : 1), alive: true, armoured: armoured && kind !== 'boss', anim: rng() * 6.28, lunge: 0, hit: 0, enraged: false };
}

// ---------------- Biomes ----------------
const biomeLerp = { t: 1, from: null, to: null };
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
    if (floatPool.length >= 14) return;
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
function updateFloats(dt) {
  for (const el of floatPool) {
    if (!el.busy) continue;
    el.t += dt;
    const life = 1.1;
    if (el.t > life) { el.busy = false; el.d.style.opacity = '0'; continue; }
    _v.set(el.wx, el.wy + el.t * 1.6, el.wz).project(camera);
    const x = (_v.x * 0.5 + 0.5) * window.innerWidth, y = (-_v.y * 0.5 + 0.5) * window.innerHeight;
    el.d.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.d.style.opacity = String(1 - Math.max(0, el.t - 0.6) / 0.5);
  }
}

let bannerTimer = 0;
function banner(text, dur = 1.6) { const b = $('banner'); b.textContent = text; b.classList.add('show'); bannerTimer = dur; }

// ---------------- Input: drag steering ----------------
let dragging = false, dragStartX = 0, dragStartTarget = 0;
const ROAD_LIMIT = ROAD_HALF - 0.9;
function worldPerPixel() {
  // approximate: width of road in pixels at crew depth
  return 0.022 * (window.innerWidth < 500 ? 1 : 0.8) * (390 / Math.max(300, window.innerWidth)) * (window.innerWidth / 390) * 1.0 * 1.35;
}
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
const TURN_TIME = 0.62; // seconds per side at 1x

function startFight() {
  mode = 'fight';
  run.phase = 'intro'; run.phaseT = 0; run.round = 0;
  run.fightTime = 0;
  layoutCrew();
  // place monsters relative to crew front
  const front = run.z;
  run.fightFront = front;
  run.fightX = run.x; // monsters line up opposite the crew wherever it stopped
  if (isBossFight(run.fightNo)) { banner('⚔️ BOSS: Ogre Warlord!', 2.2); AudioFX.boss(); }
  else banner('Fight ' + run.fightNo, 1.0);
  updateHud();
}

function livingMonsters() { return run.monsters.filter(m => m.alive); }

function pickCrewTarget(c, mons) {
  // knights prefer goblins (swarm), others nearest-ish random among front rows
  if (c.type === 'knight') {
    const g = mons.filter(m => m.alive && MONSTERS[m.kind].swarm);
    if (g.length) return g[Math.floor(rng() * g.length)];
  }
  const alive = mons.filter(m => m.alive);
  if (!alive.length) return null;
  // bias toward front (largest oz -> closest to crew)
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < 4 && i < alive.length; i++) {
    const m = alive[Math.floor(rng() * alive.length)];
    const score = m.oz + rng() * 1.5 - (m.kind === 'boss' ? 0 : 0);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

function crewTurn() {
  const mons = run.monsters;
  let total = 0, kills = 0;
  const strMul = run.bonus.str * run.atkBuff;
  for (const c of run.crew) {
    if (!c.alive) continue;
    const t = pickCrewTarget(c, mons);
    if (!t) break;
    let dmg = UNITS[c.type].atk * strMul * (0.9 + rng() * 0.2);
    if (c.type === 'knight' && MONSTERS[t.kind].swarm) dmg *= 1.6;
    if (c.type === 'spearman' && MONSTERS[t.kind].big && t.kind !== 'boss') dmg *= 1.6;
    t.hp -= dmg; t.hit = 1; total += dmg;
    c.lunge = 1;
    if (t.hp <= 0 && t.alive) { t.alive = false; kills++; if (t.kind === 'boss') run.bossKilled = true; }
  }
  run.kills += kills;
  if (total > 0) {
    const mz = monsterCenterZ();
    floatText('-' + Math.round(total), run.x, 3.2, mz, 'dmg-enemy');
    AudioFX.swing();
  }
  // boss phase change
  const boss = run.monsters.find(m => m.kind === 'boss');
  if (boss && boss.alive && !boss.enraged && boss.hp <= boss.maxHp * 0.5) {
    boss.enraged = true; run.bossEnraged = true;
    banner('😡 The Warlord is ENRAGED!', 1.8);
    AudioFX.boss();
  }
  checkFightEnd();
}

function monsterCenterZ() {
  const alive = livingMonsters();
  if (!alive.length) return run.z - 6;
  let s = 0; for (const m of alive) s += m.oz;
  return run.z - 5.5 + s / alive.length;
}

function pickMonsterTarget(m) {
  const alive = run.crew.filter(c => c.alive);
  if (!alive.length) return null;
  if (MONSTERS[m.kind].ranged) {
    // skeleton archers hit back rows
    const maxRow = Math.max(...alive.map(c => c.row || 0));
    const back = alive.filter(c => (c.row || 0) >= Math.max(0, maxRow - 1));
    return back[Math.floor(rng() * back.length)];
  }
  // prefer front rows and peasants
  let best = null, bs = Infinity;
  for (let i = 0; i < 5; i++) {
    const c = alive[Math.floor(rng() * alive.length)];
    const score = (c.row || 0) * 1.0 + (c.type === 'peasant' ? -0.6 : 0.4) + rng() * 0.8;
    if (score < bs) { bs = score; best = c; }
  }
  return best;
}

function damageCrew(c, dmg) {
  if (run.shield > 0) {
    const absorbed = Math.min(run.shield, dmg);
    run.shield -= absorbed; dmg -= absorbed;
  }
  c.hp -= dmg; c.hit = 1;
  if (c.hp <= 0 && c.alive) { c.alive = false; run.dead.push(c); return true; }
  return false;
}

function monsterTurn() {
  let total = 0;
  for (const m of run.monsters) {
    if (!m.alive) continue;
    m.lunge = 1;
    if (m.kind === 'boss') {
      // slam: hits several crew, more when enraged
      const alive = run.crew.filter(c => c.alive);
      const n = Math.min(alive.length, m.enraged ? 10 : 6);
      const front = alive.slice().sort((a, b) => (a.row || 0) - (b.row || 0)).slice(0, Math.max(n * 2, n));
      for (let i = 0; i < n && front.length; i++) {
        const c = front.splice(Math.floor(rng() * front.length), 1)[0];
        const dmg = m.atk * (m.enraged ? 1.6 : 1) * (0.9 + rng() * 0.2);
        total += dmg; damageCrew(c, dmg);
      }
      if (m.enraged) {
        // enraged: ground pound also shakes back rows a little
        const back = run.crew.filter(c => c.alive && (c.row || 0) >= 2);
        for (let i = 0; i < Math.min(4, back.length); i++) { const c = back[Math.floor(rng() * back.length)]; const d = m.atk * 0.6; total += d; damageCrew(c, d); }
      }
      continue;
    }
    let dmg = m.atk * (0.9 + rng() * 0.2);
    total += dmg;
    // heavy late-game blows cleave through: leftover damage carries on to the next target
    for (let hits = 0; hits < 12 && dmg > 0.01; hits++) {
      const t = pickMonsterTarget(m);
      if (!t) break;
      const pool = t.hp + (run.shield > 0 ? run.shield : 0);
      damageCrew(t, dmg);
      dmg -= pool;
      if (dmg > 0.01) layoutCrew();
    }
  }
  if (total > 0) {
    floatText('-' + Math.round(total), run.x, 2.6, run.z + 0.5, 'dmg-crew');
    AudioFX.hit();
  }
  layoutCrew();
  updateHud();
  checkFightEnd();
}

function checkFightEnd() {
  if (mode !== 'fight') return;
  if (!livingMonsters().length) return winFight();
  if (!crewAlive()) return loseRun();
}

function winFight() {
  mode = 'cards';
  run.fightsWon++;
  const boss = isBossFight(run.fightNo);
  if (boss) {
    run.bosses++;
    if (run.fightNo === 10) save.ach.boss1 = true;
    if (run.fightNo === 20) save.ach.boss2 = true;
    persist();
  }
  run.shield = 0;
  AudioFX.win();
  showCards(boss);
}

function loseRun() {
  mode = 'end';
  AudioFX.lose();
  finishRun();
}

// ---------------- Cards ----------------
function cardOptions(boss) {
  const f = run.fightNo;
  const p = 6 + Math.floor(f * 1.1);
  const k = 2 + Math.floor(f * 0.45);
  const opts = [
    { type: 'peasant', n: p, label: 'Peasants', ico: '🧑‍🌾' },
    { type: 'knight', n: k, label: 'Knights', ico: '🛡️' },
    { type: 'peasant', n: Math.round(p * 0.6), label: 'Peasants', ico: '🧑‍🌾', extra: { type: 'knight', n: Math.max(1, Math.round(k * 0.5)) } },
  ];
  // shuffle
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return opts;
}

function showCards(boss) {
  run.cards = cardOptions(boss);
  run.picksLeft = boss ? 2 : 1;
  run.picked = [];
  $('cardsTitle').textContent = boss ? '👑 Boss defeated!' : 'Victory! Recruits join you';
  $('cardsSub').textContent = boss ? 'Pick 2 of 3 · bonus Crowns earned' : 'Pick 1 of 3';
  const list = $('cardsList');
  list.innerHTML = '';
  run.cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'card ' + c.type;
    b.dataset.i = i;
    const extra = c.extra ? `<div class="amt">+${c.extra.n}</div><div class="nm">Knights</div>` : '';
    b.innerHTML = `<div class="ico">${c.ico}</div><div class="amt">+${c.n}</div><div class="nm">${c.label}</div>${extra}`;
    b.addEventListener('click', () => pickCard(i, b));
    list.appendChild(b);
  });
  show('screen-cards');
}

function pickCard(i, el) {
  if (mode !== 'cards' || run.picked.includes(i) || run.picksLeft <= 0) return;
  const c = run.cards[i];
  for (let k = 0; k < c.n; k++) addCrew(c.type);
  if (c.extra) for (let k = 0; k < c.extra.n; k++) addCrew(c.extra.type);
  run.picked.push(i); run.picksLeft--;
  el.classList.add('picked'); el.disabled = true;
  AudioFX.card();
  layoutCrew(); updateHud();
  if (run.picksLeft <= 0) setTimeout(afterCards, 350);
}

function afterCards() {
  if (mode !== 'cards') return;
  hide('screen-cards');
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
  updateHud();
}

// ---------------- Stalls ----------------
function applyStall(s) {
  s.taken = true;
  run.stats.stalls++;
  const p = run.bonus.stall;
  if (s.kind === 'smith') {
    run.atkBuff += 0.15 * p;
    floatText('⚒️ Attack +' + Math.round(15 * p) + '%', s.x, 3.2, run.z - (s.dist - run.dist), 'buff');
  } else if (s.kind === 'healer') {
    let healed = 0;
    for (const c of run.crew) if (c.alive && c.hp < c.maxHp) { const add = c.maxHp * 0.5 * p; healed += Math.min(add, c.maxHp - c.hp); c.hp = Math.min(c.maxHp, c.hp + add); }
    const revive = Math.min(run.dead.length, Math.max(1, Math.round(2 * p)));
    for (let i = 0; i < revive; i++) { const c = run.dead.pop(); c.alive = true; c.hp = c.maxHp * 0.6; run.crew.includes(c) || run.crew.push(c); }
    layoutCrew();
    floatText('✚ Healed' + (revive ? ' +' + revive + ' revived' : ''), s.x, 3.2, run.z - (s.dist - run.dist), 'buff');
  } else {
    const avg = UNITS.peasant.hp * run.bonus.hp;
    run.shield += Math.round(crewAlive() * avg * 0.35 * p);
    floatText('✨ Shield ' + Math.round(run.shield), s.x, 3.2, run.z - (s.dist - run.dist), 'buff');
  }
  AudioFX.stall();
  updateHud();
}

// ---------------- End of run ----------------
let endTally = null;
function finishRun() {
  const res = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses }, run.bonus.crowns);
  save.crowns += res.total;
  save.runs++;
  const newBest = Math.floor(run.dist) > save.best;
  save.best = Math.max(save.best, Math.floor(run.dist));
  save.bestFight = Math.max(save.bestFight, run.fightsWon);
  persist();
  const lines = [
    ['Distance ' + Math.floor(run.dist) + ' m', res.distance],
    ['Monsters slain ' + run.kills, res.kills],
    ['Fights won ' + run.fightsWon, res.fights],
    ['Bosses beaten ' + run.bosses, res.bosses],
  ];
  if (run.bonus.crowns > 1) lines.push(['Crown bonus +' + Math.round((run.bonus.crowns - 1) * 100) + '%', res.bonus]);
  const tally = $('tally');
  tally.innerHTML = lines.map((l, i) => `<div class="line" data-i="${i}"><span>${l[0]}</span><b>+${l[1]} 👑</b></div>`).join('') +
    `<div class="line total" data-i="t"><span>Total</span><b id="tallyTotal">0 👑</b></div>` +
    `<div class="line best" data-i="b">${newBest ? '🏆 New best distance!' : 'Best ' + save.best + ' m'} · Purse: ${save.crowns} 👑</div>`;
  endTally = { res, done: false };
  show('screen-end');
  hide('hud');
  const els = [...tally.querySelectorAll('.line')];
  els.forEach((el, i) => setTimeout(() => { el.classList.add('show'); AudioFX.coin(); if (i === els.length - 1) endTally.done = true; }, 350 * (i + 1)));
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
const SCREENS = ['screen-menu', 'screen-cards', 'screen-end', 'screen-tree', 'screen-pause', 'screen-how', 'screen-credits'];
function hideAllScreens() { SCREENS.forEach(hide); }

function updateHud() {
  if (!run) return;
  $('hudCrew').textContent = '👥 ' + crewAlive();
  $('hudFight').textContent = (isBossFight(run.fightNo) ? '👑 ' : '') + 'Fight ' + run.fightNo;
  const est = crownsFor({ distance: run.dist, kills: run.kills, fightsWon: run.fightsWon, bosses: run.bosses }, run.bonus.crowns).total;
  $('hudCrowns').textContent = '👑 ' + est;
  $('btnSpeed').textContent = run.speed + 'x';
  const b = [];
  if (run.atkBuff > 1) b.push('<span>⚒️ +' + Math.round((run.atkBuff - 1) * 100) + '%</span>');
  if (run.shield > 0) b.push('<span>✨ ' + Math.round(run.shield) + '</span>');
  $('hudBuffs').innerHTML = b.join('');
}

function refreshMenu() {
  $('menuCrowns').textContent = '👑 ' + save.crowns;
  $('menuBest').textContent = 'Best ' + save.best + ' m';
  const mt = save.muted ? '🔇 Sound off' : '🔊 Sound on';
  $('btnMute').textContent = mt; $('btnPauseMute').textContent = mt;
}

function goMenu() {
  mode = 'menu'; paused = false; run = null;
  hideAllScreens(); hide('hud'); show('screen-menu');
  refreshMenu();
}

function startRun() {
  hideAllScreens();
  newRun();
  mode = 'run'; paused = false;
  show('hud');
  banner('Drag to steer!', 1.8);
  updateHud();
}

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
    else if (st.state === 'locked' || st.state === 'achievement' || st.state === 'soon') cls += ' locked';
    else if (st.state === 'buyable') cls += ' avail';
    let label;
    if (st.state === 'soon') label = 'Coming soon';
    else if (st.state === 'maxed') label = n.max > 1 ? 'MAX' : 'Owned';
    else if (st.state === 'locked') label = '🔒 Locked';
    else if (st.state === 'achievement') label = '🔒 ' + (n.achievement === 'boss1' ? 'Beat 1st boss' : 'Beat 2nd boss');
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
  else if (st.state === 'achievement') msg = n.name + ': ' + (n.achievement === 'boss1' ? 'beat the first boss' : 'beat the second boss') + ' to unlock.';
  else if (st.state === 'soon') msg = n.name + ': coming soon!';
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

// landscape hint on short wide screens
function checkRotate() {
  const land = window.innerWidth > window.innerHeight && window.innerHeight < 500;
  $('rotate').classList.toggle('hidden', !land);
}
window.addEventListener('resize', checkRotate);
checkRotate();

// ---------------- Update ----------------
function updateRun(dt) {
  run.time += dt;
  // steering: smooth critically damped approach, frame-rate independent
  const k = 1 - Math.exp(-dt * 14);
  run.x += (run.targetX - run.x) * k;
  const dz = CREW_SPEED * dt;
  const prevDist = run.dist;
  run.z -= dz; run.dist += dz;
  // stalls (swept check so a long frame can't skip one)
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
function drawUnits(t, dt) {
  for (const k in pools) pools[k].begin();
  shadows.begin();
  if (run) {
    const moving = mode === 'run';
    for (const c of run.crew) {
      if (!c.alive) continue;
      // follow formation slot
      const tx = run.x + c.ox, tz = run.z + c.oz;
      const kk = 1 - Math.exp(-dt * 10);
      c.x += (tx - c.x) * kk; c.z += (tz - c.z) * kk;
      c.lunge = Math.max(0, c.lunge - dt * 3 * (mode === 'fight' ? run.speed : 1));
      c.hit = Math.max(0, c.hit - dt * 4);
      const bob = Math.sin(t * (moving ? 11 : 4) + c.bob) * (moving ? 0.07 : 0.025);
      const lz = -Math.sin(c.lunge * Math.PI) * 0.9;
      const pool = pools[c.type];
      pool.push(c.x, bob, c.z + lz, 0, 1, 1, 1, c.hit > 0.3 ? TINT_HIT : null);
      shadows.push(c.x, 0.015, c.z + lz, 0, 1, 1, 1);
    }
    // stalls
    for (const k in stallPools) stallPools[k].begin();
    for (const s of run.stalls) {
      const z = run.z - (s.dist - run.dist);
      if (z > run.z + 20 || z < run.z - 170) continue;
      const sc = s.taken ? 0.85 : 1;
      stallPools[s.kind].push(s.x + Math.sign(s.x) * 0.6, 0, z, 0, sc, sc, sc, s.taken ? [0.6, 0.6, 0.6] : null);
    }
    for (const k in stallPools) stallPools[k].end();
    // monsters
    const base = mode === 'fight' || mode === 'cards' ? run.fightFront : run.z - (run.encounterDist - run.dist);
    for (const m of run.monsters) {
      if (!m.alive) continue;
      m.lunge = Math.max(0, m.lunge - dt * 3 * run.speed);
      m.hit = Math.max(0, m.hit - dt * 4);
      const bob = Math.sin(t * 5 + m.anim) * 0.04;
      const lz = Math.sin(m.lunge * Math.PI) * 0.9;
      const key = m.kind === 'boss' ? 'boss' : m.kind + (m.armoured ? 'A' : '');
      const mx = mode === 'run' ? run.x : (run.fightX || 0);
      const sc = m.kind === 'boss' ? 1 : 1;
      let tint = null;
      if (m.hit > 0.3) tint = TINT_HIT;
      else if (m.enraged) tint = [1.5, 0.7, 0.6];
      pools[key].push(m.ox + mx, bob, base - 5.5 + m.oz + lz, Math.PI, sc, sc, sc, tint);
      const sr = MONSTERS[m.kind].r * 2.2;
      shadows.push(m.ox + mx, 0.015, base - 5.5 + m.oz + lz, 0, sr, 1, sr);
    }
  } else {
    // menu backdrop: a small idle crew
    for (let i = 0; i < 12; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const x = (col - 1.5) * 0.9, z = -2 + row * 0.9;
      pools[i % 5 === 0 ? 'knight' : 'peasant'].push(x, Math.sin(t * 3 + i) * 0.04, z, 0, 1, 1, 1);
      shadows.push(x, 0.015, z, 0, 1, 1, 1);
    }
    for (const k in stallPools) { stallPools[k].begin(); stallPools[k].end(); }
  }
  for (const k in pools) pools[k].end();
  shadows.end();
}

function updateCamera() {
  const cz = run ? run.z : 0;
  // fixed behind and above; stays centred on the road so steering is visible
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
  killCrew: () => { if (run) { for (const c of run.crew) { c.alive = false; } loseRun(); } },
  winFightNow: () => { if (run && mode === 'fight') { for (const m of run.monsters) m.alive = false; winFight(); } },
  pickCard: (i) => { const el = $('cardsList').children[i]; if (el) pickCard(i, el); },
  setSimScale: (n) => { simScale = n; },
  addCrewUnits: (type, n) => { for (let i = 0; i < n; i++) addCrew(type); layoutCrew(); },
  jumpToFight: (n) => { if (!run) return; run.fightNo = n; run.nextFightDist = run.dist + 6; run.monsters = []; },
  setTargetX: (x) => { if (run) run.targetX = x; },
  renderer,
  scene,
};

goMenu();
requestAnimationFrame(frame);
