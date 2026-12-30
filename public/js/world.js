// Crown Crew v0.3: Living medieval world — winding road, sky dome gradient,
// parallax mountains, horizon castle, swaying grass, birds, torches, waving villagers, and monster camp.
import * as THREE from '../vendor/three.module.js';
import * as M from './models.js';
import { createVillagerRig, isModelsReady } from './characters.js';

export const ROAD_HALF = 5;

// Smooth, gentle winding centerline as a function of march distance (d >= 0)
export function roadX(d) {
  return Math.sin(d * 0.017) * 3.6 + Math.sin(d * 0.0065 + 1.1) * 2.1;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _e = new THREE.Euler();

class ScenPool {
  constructor(scene, geo, cap, mat) {
    this.cap = cap; this.count = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  begin() { this.count = 0; }
  push(px, py, pz, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    if (this.count >= this.cap) return;
    _p.set(px, py, pz);
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    this.mesh.setMatrixAt(this.count++, _m);
  }
  end() {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function hash(n) { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function makeGrassGeo() {
  // 3 crossed blades merged into one tiny tuft
  const pos = [], norm = [];
  const addBlade = (ox, oz, ang, h) => {
    const c = Math.cos(ang), s = Math.sin(ang), w = 0.08;
    const x0 = ox - c * w, z0 = oz - s * w;
    const x1 = ox + c * w, z1 = oz + s * w;
    const xt = ox + s * 0.08, zt = oz + c * 0.08;
    pos.push(x0, 0, z0, x1, 0, z1, xt, h, zt);
    norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  };
  addBlade(-0.12, 0.05, 0.2, 0.48);
  addBlade(0.11, -0.04, 1.3, 0.56);
  addBlade(0.0, 0.1, 2.3, 0.42);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return g;
}

function makeTorchPostGeo() {
  const g = new THREE.CylinderGeometry(0.08, 0.11, 2.0, 6);
  g.translate(0, 1.0, 0);
  return g;
}

function makeFlameGeo() {
  const g = new THREE.OctahedronGeometry(0.22, 0);
  g.scale(0.85, 1.5, 0.85);
  return g;
}

function makeBirdGeo() {
  const pos = [
    // body
    0, 0, -0.25, -0.08, 0, 0.15, 0.08, 0, 0.15,
    // left wing
    -0.06, 0, -0.08, -0.55, 0.14, 0.05, -0.06, 0, 0.1,
    // right wing
    0.06, 0, -0.08, 0.06, 0, 0.1, 0.55, 0.14, 0.05,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function makeMountainGeo(seed) {
  const g = new THREE.ConeGeometry(18, 26, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < 10) {
      const a = hash(i * 17 + seed) * 3.5;
      pos.setX(i, pos.getX(i) + (hash(i + seed) - 0.5) * 4);
      pos.setZ(i, pos.getZ(i) + (hash(i * 3 + seed) - 0.5) * 4);
    }
  }
  g.computeVertexNormals();
  g.translate(0, 12, 0);
  return g;
}

function buildHorizonCastle() {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: '#c8c3b8', fog: true });
  const darkStone = new THREE.MeshLambertMaterial({ color: '#9c968b', fog: true });
  const roof = new THREE.MeshLambertMaterial({ color: '#9b352c', fog: true });
  const flag = new THREE.MeshBasicMaterial({ color: '#e63946', fog: true });
  const hill = new THREE.MeshLambertMaterial({ color: '#4d7a46', fog: true });

  const mound = new THREE.Mesh(new THREE.CylinderGeometry(18, 30, 10, 9), hill);
  mound.position.y = 4;
  g.add(mound);

  // Main keep
  const keep = new THREE.Mesh(new THREE.BoxGeometry(14, 15, 10), stone);
  keep.position.set(0, 15, 0);
  g.add(keep);
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 8, 4), roof);
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.position.set(0, 26.5, 0);
  g.add(keepRoof);

  // Curtain wall
  const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 8), darkStone);
  wall.position.set(0, 12, 3);
  g.add(wall);

  // 4 corner towers + banners
  const flags = [];
  for (const [tx, tz, h] of [[-12, 5, 14], [12, 5, 14], [-8, -5, 19], [8, -5, 19]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, h, 7), stone);
    t.position.set(tx, 7 + h / 2, tz);
    g.add(t);
    const r = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.5, 7), roof);
    r.position.set(tx, 7 + h + 2.75, tz);
    g.add(r);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.5, 4), darkStone);
    pole.position.set(tx, 7 + h + 6.5, tz);
    g.add(pole);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 0.15), flag);
    fl.position.set(tx + 1.4, 7 + h + 7.5, tz);
    g.add(fl);
    flags.push(fl);
  }
  g.userData.flags = flags;
  g.userData.hillMat = hill;
  return g;
}

function buildSkyDome() {
  const uniforms = {
    topColor: { value: new THREE.Color('#3e8de8') },
    midColor: { value: new THREE.Color('#8fd0ff') },
    horColor: { value: new THREE.Color('#fff0c8') },
    sunDir: { value: new THREE.Vector3(0.35, 0.36, -0.86).normalize() },
    sunColor: { value: new THREE.Color('#fff7d6') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = h < 0.25
          ? mix(horColor, midColor, smoothstep(0.0, 0.25, h))
          : mix(midColor, topColor, smoothstep(0.25, 0.85, h));
        float sd = max(dot(normalize(vDir), sunDir), 0.0);
        col += sunColor * pow(sd, 48.0) * 0.55;
        col += sunColor * smoothstep(0.994, 0.998, sd) * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), mat);
  return { mesh, uniforms };
}

function buildRoadRibbon(scene) {
  const SEGS = 64;
  const makeStrip = (width, y, color) => {
    const pos = new Float32Array((SEGS + 1) * 2 * 3);
    const idx = [];
    for (let i = 0; i < SEGS; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const norm = new Float32Array((SEGS + 1) * 2 * 3);
    for (let i = 0; i < (SEGS + 1) * 2; i++) norm[i * 3 + 1] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, pos, width, y, mat };
  };
  const road = makeStrip(ROAD_HALF * 2, 0.0, '#cfa96e');
  const edgeL = makeStrip(0.55, 0.01, '#9b7444');
  const edgeR = makeStrip(0.55, 0.01, '#9b7444');
  const update = (runZ, runDist) => {
    const dStart = runDist - 18;
    const step = 2.6;
    for (let i = 0; i <= SEGS; i++) {
      const d = dStart + i * step;
      const z = runZ - (d - runDist);
      const cx = roadX(d);
      const base = i * 6;
      // main road
      road.pos[base] = cx - ROAD_HALF; road.pos[base + 1] = 0; road.pos[base + 2] = z;
      road.pos[base + 3] = cx + ROAD_HALF; road.pos[base + 4] = 0; road.pos[base + 5] = z;
      // left curb
      edgeL.pos[base] = cx - ROAD_HALF - 0.35; edgeL.pos[base + 1] = 0.01; edgeL.pos[base + 2] = z;
      edgeL.pos[base + 3] = cx - ROAD_HALF + 0.2; edgeL.pos[base + 4] = 0.01; edgeL.pos[base + 5] = z;
      // right curb
      edgeR.pos[base] = cx + ROAD_HALF - 0.2; edgeR.pos[base + 1] = 0.01; edgeR.pos[base + 2] = z;
      edgeR.pos[base + 3] = cx + ROAD_HALF + 0.35; edgeR.pos[base + 4] = 0.01; edgeR.pos[base + 5] = z;
    }
    road.mesh.geometry.attributes.position.needsUpdate = true;
    edgeL.mesh.geometry.attributes.position.needsUpdate = true;
    edgeR.mesh.geometry.attributes.position.needsUpdate = true;
  };
  return { road, edgeL, edgeR, update };
}

function buildMonsterCamp() {
  const g = new THREE.Group();
  const logMat = new THREE.MeshLambertMaterial({ color: '#5c3a1e' });
  const fireMat = new THREE.MeshBasicMaterial({ color: '#ff7b1a' });
  const innerFire = new THREE.MeshBasicMaterial({ color: '#ffe45e' });
  const poleMat = new THREE.MeshLambertMaterial({ color: '#4d321c' });
  const banMat = new THREE.MeshLambertMaterial({ color: '#b52828' });

  // Campfire
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 5), logMat);
    log.rotation.z = Math.PI / 2; log.rotation.y = (i * Math.PI) / 4;
    log.position.y = 0.1;
    g.add(log);
  }
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), fireMat);
  flame.scale.set(0.9, 1.5, 0.9);
  flame.position.y = 0.55;
  g.add(flame);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), innerFire);
  core.position.y = 0.45;
  g.add(core);

  // Two war banners flanking the road edge
  for (const s of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 5), poleMat);
    pole.position.set(s * 3.8, 1.5, 0.5);
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.08), banMat);
    flag.position.set(s * 3.35, 2.35, 0.5);
    g.add(flag);
  }
  g.userData.flame = flame;
  g.userData.core = core;
  g.visible = false;
  return g;
}

export function createWorld(scene, hemi, sun) {
  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const sky = buildSkyDome();
  scene.add(sky.mesh);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 600), new THREE.MeshLambertMaterial({ color: '#63b444' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02;
  scene.add(ground);

  const ribbon = buildRoadRibbon(scene);

  const stripeGeo = new THREE.PlaneGeometry(0.26, 2.0); stripeGeo.rotateX(-Math.PI / 2);
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#efe0b8', transparent: true, opacity: 0.7 });
  const stripes = new ScenPool(scene, stripeGeo, 60, stripeMat);

  const grassMat = new THREE.MeshLambertMaterial({ color: '#4ca136', side: THREE.DoubleSide });
  const torchMat = new THREE.MeshLambertMaterial({ color: '#593b21' });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ff9624' });
  const birdMat = new THREE.MeshBasicMaterial({ color: '#2b3240', side: THREE.DoubleSide });

  const scen = {
    house: new ScenPool(scene, M.houseGeo('#f4dbb0', '#b8422e'), 64, flatMat),
    house2: new ScenPool(scene, M.houseGeo('#ead0c6', '#6b4a8a'), 48, flatMat),
    tree: new ScenPool(scene, M.treeGeo('#3c9938', '#52b84c'), 110, flatMat),
    pine: new ScenPool(scene, M.pineGeo('#1f523a'), 140, flatMat),
    pine2: new ScenPool(scene, M.pineGeo('#2c3e5e'), 90, flatMat),
    fence: new ScenPool(scene, M.fenceGeo(), 100, flatMat),
    rock: new ScenPool(scene, M.rockGeo(), 70, flatMat),
    hay: new ScenPool(scene, M.hayGeo(), 50, flatMat),
    mush: new ScenPool(scene, M.mushroomGeo(), 70, flatMat),
    grass: new ScenPool(scene, makeGrassGeo(), 220, grassMat),
    torchPost: new ScenPool(scene, makeTorchPostGeo(), 48, torchMat),
    torchFlame: new ScenPool(scene, makeFlameGeo(), 48, flameMat),
  };

  // Parallax mountain layers
  const mtnMat1 = new THREE.MeshLambertMaterial({ color: '#6f9ac2', fog: true });
  const mtnMat2 = new THREE.MeshLambertMaterial({ color: '#557ea6', fog: true });
  const mtnNear = new ScenPool(scene, makeMountainGeo(1), 24, mtnMat1);
  const mtnFar = new ScenPool(scene, makeMountainGeo(7), 24, mtnMat2);

  // Horizon castle
  const castle = buildHorizonCastle();
  scene.add(castle);

  // Flying birds
  const birds = new ScenPool(scene, makeBirdGeo(), 10, birdMat);
  const birdData = Array.from({ length: 8 }, (_, i) => ({
    ox: (i - 3.5) * 7 + (hash(i * 11) - 0.5) * 5,
    y: 11 + hash(i * 7) * 8,
    oz: -22 - hash(i * 13) * 45,
    spd: 2.8 + hash(i * 5) * 2.2,
    ph: hash(i * 19) * 6.28,
  }));

  // Monster camp ahead
  const camp = buildMonsterCamp();
  scene.add(camp);

  // Waving villagers (3 reusable KayKit Cheer characters)
  let villagers = [];
  let villagersBuilt = false;
  function ensureVillagers() {
    if (villagersBuilt || !isModelsReady()) return;
    villagersBuilt = true;
    for (let i = 0; i < 3; i++) {
      const rig = createVillagerRig(i);
      rig.root.visible = false;
      scene.add(rig.root);
      villagers.push(rig);
    }
  }

  let curBiome = null;
  function applyBiome(b) {
    curBiome = b;
    sky.uniforms.topColor.value.set(b.skyTop);
    sky.uniforms.midColor.value.set(b.skyMid);
    sky.uniforms.horColor.value.set(b.skyHor);
    sky.uniforms.sunColor.value.set(b.sun);
    scene.background = new THREE.Color(b.fog);
    scene.fog.color.set(b.fog);
    scene.fog.near = b.fogNear;
    scene.fog.far = b.fogFar;
    ground.material.color.set(b.ground);
    ribbon.road.mat.color.set(b.road);
    ribbon.edgeL.mat.color.set(b.roadEdge);
    ribbon.edgeR.mat.color.set(b.roadEdge);
    grassMat.color.set(b.grass);
    mtnMat1.color.set(b.mtn1);
    mtnMat2.color.set(b.mtn2);
    castle.userData.hillMat.color.set(b.mtn1);
    sun.color.set(b.sun); sun.intensity = b.sunInt;
    hemi.color.set(b.hemiSky); hemi.groundColor.set(b.hemiGnd); hemi.intensity = b.hemiInt;
  }

  function update(t, dt, run, biomeIdx) {
    ensureVillagers();
    const runZ = run ? run.z : 0;
    const runDist = run ? run.dist : 0;
    const kind = biomeIdx % 2; // 0 village/meadow, 1 forest
    const b = curBiome;

    sky.mesh.position.set(roadX(runDist), 0, runZ);
    ground.position.set(roadX(runDist), -0.02, runZ - 140);
    ribbon.update(runZ, runDist);

    // Center road stones following roadX
    stripes.begin();
    const s0 = Math.floor((runDist - 12) / 5) * 5;
    for (let d = s0; d < s0 + 145; d += 5) {
      const z = runZ - (d - runDist);
      const cx = roadX(d);
      const dx = roadX(d + 1) - roadX(d - 1);
      const ang = -Math.atan2(dx, 2);
      stripes.push(cx, 0.015, z, ang, 1, 1, 1);
    }
    stripes.end();

    // Scenery, swaying grass, torches, villagers
    for (const k in scen) scen[k].begin();
    const start = Math.floor(runDist / 6) - 3;
    let villUsed = 0;
    for (let i = start; i < start + 26; i++) {
      const d = i * 6;
      const z = runZ - (d - runDist);
      const cx = roadX(d);
      const sway = Math.sin(t * 2.4 + i * 0.7) * 0.14;
      for (const side of [-1, 1]) {
        const h1 = hash(i * 2 + (side > 0 ? 1 : 0));
        const h2 = hash(i * 7 + (side > 0 ? 3 : 5));
        const h3 = hash(i * 13 + (side > 0 ? 9 : 4));
        const x = cx + side * (7.2 + h2 * 10);
        const s = 0.85 + h3 * 0.55;

        // Swaying grass tufts along the road verge
        scen.grass.push(cx + side * (5.6 + h3 * 2.2), 0, z + (h1 - 0.5) * 3, h2 * 6, 1, 0.8 + h1 * 0.6, 1, 0, sway);
        if (h2 > 0.35) scen.grass.push(cx + side * (8.5 + h1 * 5), 0, z + (h3 - 0.5) * 4, h1 * 6, 1.1, 0.9 + h2 * 0.5, 1.1, 0, -sway * 0.8);

        // Roadside torches in darker biomes (and occasional lanterns in village)
        if ((b && b.torches && i % 3 === 0) || (!b?.torches && i % 6 === 0 && side === 1)) {
          const tx = cx + side * 5.65;
          scen.torchPost.push(tx, 0, z, 0, 1, 1, 1);
          const fl = 0.85 + Math.sin(t * 14 + i * 3 + side) * 0.22;
          scen.torchFlame.push(tx, 2.15, z, t * 2, fl, fl * 1.15, fl);
        }

        if (kind === 0) {
          if (h1 < 0.26) {
            scen[h3 < 0.5 ? 'house' : 'house2'].push(x + side * 1.8, 0, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, s, s, s);
            // Place a waving villager near visible cottages ahead of the player
            if (b && b.hasVillagers && villUsed < villagers.length && d > runDist - 6 && d < runDist + 65 && i % 2 === 0) {
              const v = villagers[villUsed++];
              v.root.visible = true;
              v.root.position.set(cx + side * 6.0, 0, z + 1.4);
              v.root.rotation.y = side > 0 ? -Math.PI * 0.65 : Math.PI * 0.65;
              v.setState('cheer');
              v.update(dt, 1);
            }
          } else if (h1 < 0.62) scen.tree.push(x, 0, z, h2 * 6, s, s, s);
          else if (h1 < 0.78) scen.fence.push(cx + side * 6.0, 0, z, 0, 1, 1, 1);
          else if (h1 < 0.9) scen.hay.push(x, 0, z, h2 * 3, 1, 1, 1);
          else scen.rock.push(x, 0, z, h2 * 6, 1, 1, 1);
        } else {
          if (h1 < 0.62) scen[h3 < 0.6 ? 'pine' : 'pine2'].push(x, 0, z, h2 * 6, s, s * (0.9 + h1 * 0.4), s);
          else if (h1 < 0.8) scen.mush.push(cx + side * (5.9 + h2 * 2), 0, z, 0, 1 + h3, 1 + h3, 1 + h3);
          else if (h1 < 0.92) scen.rock.push(x, 0, z, h2 * 6, 1.2, 1.2, 1.2);
          else scen.tree.push(x, 0, z, h2 * 6, s, s, s);
        }
      }
    }
    for (let k = villUsed; k < villagers.length; k++) villagers[k].root.visible = false;
    for (const k in scen) scen[k].end();

    // Parallax mountains sliding past slowly in the distance
    mtnNear.begin();
    const pNear = runDist * 0.25;
    const mn0 = Math.floor(pNear / 32) - 2;
    for (let i = mn0; i < mn0 + 9; i++) {
      const z = runZ - (i * 32 - pNear) - 25;
      for (const side of [-1, 1]) {
        const h = hash(i * 19 + (side > 0 ? 5 : 2));
        mtnNear.push(roadX(runDist) + side * (52 + h * 20), -4, z, h * 6, 1.1 + h * 0.6, 0.9 + h * 0.7, 1.1 + h * 0.5);
      }
    }
    mtnNear.end();

    mtnFar.begin();
    const pFar = runDist * 0.11;
    const mf0 = Math.floor(pFar / 42) - 1;
    for (let i = mf0; i < mf0 + 7; i++) {
      const z = runZ - (i * 42 - pFar) - 55;
      for (const side of [-1, 1]) {
        const h = hash(i * 23 + (side > 0 ? 9 : 1));
        mtnFar.push(roadX(runDist) + side * (80 + h * 26), -5, z, h * 6, 1.6 + h * 0.8, 1.4 + h * 1.1, 1.5 + h * 0.7);
      }
    }
    mtnFar.end();

    // Castle on the horizon (looms gently closer toward fight 10, 20, ...)
    const actProgress = run ? ((run.fightNo - 1) % 10) / 9 : 0.2;
    const castleZ = runZ - (118 - actProgress * 16);
    castle.position.set(roadX(runDist + 90) * 0.45 + 6, -2.5, castleZ);
    const cScale = 0.52 + actProgress * 0.18;
    castle.scale.setScalar(cScale);
    for (let fi = 0; fi < castle.userData.flags.length; fi++) {
      castle.userData.flags[fi].rotation.y = Math.sin(t * 4.5 + fi) * 0.32;
    }

    // Birds gliding across the sky
    birds.begin();
    for (const bd of birdData) {
      const bx = roadX(runDist) + (((bd.ox + t * bd.spd) % 90) + 135) % 90 - 45;
      const by = bd.y + Math.sin(t * 2.2 + bd.ph) * 0.8;
      const bz = runZ + bd.oz;
      const flap = 0.6 + Math.abs(Math.sin(t * 7.5 + bd.ph)) * 0.8;
      birds.push(bx, by, bz, Math.PI * 0.5, 1.1, flap, 1.1);
    }
    birds.end();

    // Monster camp waiting up the road
    if (run && run.monsters.length > 0 && run.monsters.some(m => m.alive)) {
      const campZ = run.z - (run.encounterDist - run.dist) - 5.2;
      camp.visible = campZ < run.z + 10 && campZ > run.z - 130;
      if (camp.visible) {
        camp.position.set(roadX(run.encounterDist), 0, campZ);
        const f = 0.85 + Math.sin(t * 16) * 0.22;
        camp.userData.flame.scale.set(0.9 * f, 1.5 * f, 0.9 * f);
        camp.userData.flame.rotation.y = t * 3;
        camp.userData.core.scale.setScalar(0.8 + Math.cos(t * 18) * 0.2);
      }
    } else {
      camp.visible = false;
    }
  }

  return { applyBiome, update };
}
