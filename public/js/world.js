// Crown Crew v0.4: Ulala-inspired living world — walking THROUGH scenery.
// Lush meadow trail with tight bushes, wildflowers, leafy plants & CC0 KayKit nature props;
// Dark Forest canopy tunnel with overhanging trees, giant ferns, hanging vines & god-ray light shafts.
// Nature props: KayKit Medieval Hexagon Pack (1.0) by Kay Lousberg (www.kaylousberg.com), CC0 1.0.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import * as M from './models.js';
import { createVillagerRig, isModelsReady } from './characters.js';

export const ROAD_HALF = 5;

export function roadX(d) {
  return Math.sin(d * 0.017) * 3.6 + Math.sin(d * 0.0065 + 1.1) * 2.1;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _e = new THREE.Euler();

class ScenPool {
  constructor(scene, geo, cap, mat) {
    this.scene = scene;
    this.cap = cap; this.count = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  swap(geo, mat) {
    const next = new THREE.InstancedMesh(geo, mat, this.cap);
    next.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    next.frustumCulled = false;
    next.count = 0;
    this.scene.add(next);
    this.scene.remove(this.mesh);
    this.mesh = next;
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

// Helper to merge simple vertex-coloured BufferGeometries into one instanced geometry
function mergeVC(parts) {
  let totalVerts = 0;
  const expanded = parts.map(({ geo, hex, pos, rot, scl }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const mat4 = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0])));
    mat4.compose(new THREE.Vector3(...(pos || [0, 0, 0])), q, new THREE.Vector3(...(scl || [1, 1, 1])));
    g.applyMatrix4(mat4);
    g.computeVertexNormals();
    const cnt = g.attributes.position.count;
    totalVerts += cnt;
    return { g, col: new THREE.Color(hex), cnt };
  });
  const P = new Float32Array(totalVerts * 3);
  const N = new Float32Array(totalVerts * 3);
  const C = new Float32Array(totalVerts * 3);
  let off = 0;
  for (const { g, col, cnt } of expanded) {
    P.set(g.attributes.position.array, off * 3);
    N.set(g.attributes.normal.array, off * 3);
    for (let i = 0; i < cnt; i++) {
      const idx = (off + i) * 3;
      C[idx] = col.r; C[idx + 1] = col.g; C[idx + 2] = col.b;
    }
    off += cnt;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return out;
}

// ---------- Lush Ulala-style Nature Geometries ----------
function makeBushGeo() {
  return mergeVC([
    { geo: new THREE.DodecahedronGeometry(0.82, 0), hex: '#2e8c36', pos: [0, 0.55, 0], scl: [1.15, 0.85, 1.05] },
    { geo: new THREE.DodecahedronGeometry(0.62, 0), hex: '#43ab43', pos: [-0.55, 0.45, 0.2], scl: [1, 0.8, 1] },
    { geo: new THREE.DodecahedronGeometry(0.58, 0), hex: '#58c44d', pos: [0.5, 0.5, -0.15], scl: [1, 0.85, 1] },
    { geo: new THREE.DodecahedronGeometry(0.45, 0), hex: '#6bd658', pos: [0.05, 0.92, 0.1], scl: [1, 0.75, 1] },
  ]);
}

function makeLeafyPlantGeo() {
  // Big broad-leaf tropical/meadow plant cluster
  const parts = [];
  const cols = ['#2f9438', '#42b046', '#56c752', '#359e3c', '#63d45b'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push({
      geo: new THREE.ConeGeometry(0.36, 1.25, 4),
      hex: cols[i % cols.length],
      pos: [Math.cos(a) * 0.48, 0.48, Math.sin(a) * 0.48],
      rot: [Math.sin(a) * 0.95, -a, -Math.cos(a) * 0.95],
      scl: [1.0, 1.0, 0.28],
    });
  }
  return mergeVC(parts);
}

function makeFlowerGeo() {
  // Colourful meadow flower cluster (pink, gold, white, sky-blue blooms on green stems)
  return mergeVC([
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.45, 4), hex: '#38963c', pos: [-0.22, 0.22, 0.12] },
    { geo: new THREE.DodecahedronGeometry(0.16, 0), hex: '#ff6ea8', pos: [-0.22, 0.48, 0.12], scl: [1, 0.55, 1] },
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.52, 4), hex: '#38963c', pos: [0.18, 0.26, -0.1] },
    { geo: new THREE.DodecahedronGeometry(0.17, 0), hex: '#ffe04a', pos: [0.18, 0.55, -0.1], scl: [1, 0.55, 1] },
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), hex: '#38963c', pos: [0.02, 0.2, 0.22] },
    { geo: new THREE.DodecahedronGeometry(0.14, 0), hex: '#ffffff', pos: [0.02, 0.42, 0.22], scl: [1, 0.55, 1] },
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.44, 4), hex: '#38963c', pos: [-0.15, 0.22, -0.22] },
    { geo: new THREE.DodecahedronGeometry(0.14, 0), hex: '#70c8ff', pos: [-0.15, 0.46, -0.22], scl: [1, 0.55, 1] },
  ]);
}

function makeFernGeo() {
  // Sprawling giant Dark Forest fern
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    parts.push({
      geo: new THREE.ConeGeometry(0.32, 1.55, 4),
      hex: i % 2 === 0 ? '#1e6e3e' : '#2d8f4e',
      pos: [Math.cos(a) * 0.65, 0.36, Math.sin(a) * 0.65],
      rot: [Math.sin(a) * 1.18, -a, -Math.cos(a) * 1.18],
      scl: [1.0, 1.0, 0.2],
    });
  }
  return mergeVC(parts);
}

function makeCanopyArchGeo() {
  // Massive overhanging Dark Forest tree whose curved bough & lush foliage arch OVER the trail!
  // Base stands at x = 0, leans toward -X (so placing at +5.8 with ry=0 leans over road; at -5.8 with ry=PI leans over road!)
  return mergeVC([
    // Gnarled trunk base + roots
    { geo: new THREE.CylinderGeometry(0.58, 0.95, 3.6, 7), hex: '#4a3222', pos: [0, 1.8, 0], rot: [0, 0, 0.14] },
    { geo: new THREE.CylinderGeometry(0.42, 0.58, 3.6, 7), hex: '#543927', pos: [-0.75, 4.9, 0], rot: [0, 0, 0.42] },
    // Overhanging upper bough arching across the trail
    { geo: new THREE.CylinderGeometry(0.26, 0.42, 4.4, 6), hex: '#4a3222', pos: [-3.0, 7.1, 0], rot: [0, 0, 1.08] },
    // Thick lush canopy foliage forming the tunnel roof
    { geo: new THREE.DodecahedronGeometry(2.6, 0), hex: '#1c5c34', pos: [-1.4, 7.5, 0], scl: [1.25, 0.72, 1.25] },
    { geo: new THREE.DodecahedronGeometry(2.5, 0), hex: '#267843', pos: [-4.0, 8.1, 0.3], scl: [1.35, 0.68, 1.3] },
    { geo: new THREE.DodecahedronGeometry(2.1, 0), hex: '#339451', pos: [-5.6, 8.3, -0.4], scl: [1.2, 0.62, 1.2] },
    { geo: new THREE.DodecahedronGeometry(1.9, 0), hex: '#184d2c', pos: [0.4, 6.4, -0.6], scl: [1.1, 0.75, 1.1] },
  ]);
}

function makeVineGeo() {
  // Hanging leafy vine dangling from canopy overhead
  return mergeVC([
    { geo: new THREE.CylinderGeometry(0.04, 0.03, 3.4, 4), hex: '#2a753d', pos: [0, -1.7, 0] },
    { geo: new THREE.DodecahedronGeometry(0.18, 0), hex: '#3ba352', pos: [0.1, -0.9, 0.05], scl: [1.2, 0.6, 0.8] },
    { geo: new THREE.DodecahedronGeometry(0.16, 0), hex: '#4bbf60', pos: [-0.1, -1.8, -0.05], scl: [1.1, 0.6, 0.8] },
    { geo: new THREE.DodecahedronGeometry(0.15, 0), hex: '#3ba352', pos: [0.08, -2.7, 0.04], scl: [1.0, 0.6, 0.8] },
  ]);
}

function makeGodRayGeo() {
  // Soft diagonal volumetric sunbeam cone slicing through the forest canopy
  const g = new THREE.CylinderGeometry(0.75, 2.3, 10.5, 8, 1, true);
  g.translate(0, 5.0, 0);
  return g;
}

function makeGrassGeo() {
  // v1.1 thick lush multi-blade Knighthood meadow grass tuft
  const pos = [], norm = [];
  const addBlade = (ox, oz, ang, h, lean = 0.14) => {
    const c = Math.cos(ang), s = Math.sin(ang), w = 0.11;
    pos.push(ox - c * w, 0, oz - s * w, ox + c * w, 0, oz + s * w, ox + s * lean, h, oz + c * lean);
    norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  };
  addBlade(-0.24, 0.10, 0.2, 0.85, 0.18);
  addBlade(0.22, -0.08, 1.3, 0.96, 0.20);
  addBlade(0.0, 0.20, 2.3, 0.78, 0.16);
  addBlade(-0.12, -0.18, 0.85, 0.92, 0.22);
  addBlade(0.16, 0.16, 1.9, 0.74, 0.15);
  addBlade(-0.04, 0.0, 2.8, 1.05, 0.12);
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
    0, 0, -0.25, -0.08, 0, 0.15, 0.08, 0, 0.15,
    -0.06, 0, -0.08, -0.55, 0.14, 0.05, -0.06, 0, 0.1,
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
    if (pos.getY(i) < 10) {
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
  mound.position.y = 4; g.add(mound);
  const keep = new THREE.Mesh(new THREE.BoxGeometry(14, 15, 10), stone);
  keep.position.set(0, 15, 0); g.add(keep);
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 8, 4), roof);
  keepRoof.rotation.y = Math.PI / 4; keepRoof.position.set(0, 26.5, 0); g.add(keepRoof);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 8), darkStone);
  wall.position.set(0, 12, 3); g.add(wall);

  const flags = [];
  for (const [tx, tz, h] of [[-12, 5, 14], [12, 5, 14], [-8, -5, 19], [8, -5, 19]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, h, 7), stone);
    t.position.set(tx, 7 + h / 2, tz); g.add(t);
    const r = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.5, 7), roof);
    r.position.set(tx, 7 + h + 2.75, tz); g.add(r);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.5, 4), darkStone);
    pole.position.set(tx, 7 + h + 6.5, tz); g.add(pole);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 0.15), flag);
    fl.position.set(tx + 1.4, 7 + h + 7.5, tz); g.add(fl);
    flags.push(fl);
  }
  g.userData.flags = flags;
  g.userData.hillMat = hill;
  return g;
}

function buildSkyDome() {
  const uniforms = {
    topColor: { value: new THREE.Color('#3498f5') },
    midColor: { value: new THREE.Color('#8cd8ff') },
    horColor: { value: new THREE.Color('#fff5d6') },
    sunDir: { value: new THREE.Vector3(0.25, 0.34, -0.9).normalize() },
    sunColor: { value: new THREE.Color('#fff9dc') },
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
        col += sunColor * pow(sd, 40.0) * 0.6;
        col += sunColor * smoothstep(0.993, 0.998, sd) * 0.95;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), mat), uniforms };
}

function buildRoadRibbon(scene) {
  const SEGS = 64;
  const makeStrip = (y, color) => {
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
    return { mesh, pos, y, mat };
  };
  const road = makeStrip(0.0, '#cfa96e');
  const edgeL = makeStrip(0.01, '#8c7448');
  const edgeR = makeStrip(0.01, '#8c7448');
  const update = (runZ, runDist) => {
    const dStart = runDist - 18;
    const step = 2.6;
    for (let i = 0; i <= SEGS; i++) {
      const d = dStart + i * step;
      const z = runZ - (d - runDist);
      const cx = roadX(d);
      const base = i * 6;
      road.pos[base] = cx - ROAD_HALF; road.pos[base + 1] = 0; road.pos[base + 2] = z;
      road.pos[base + 3] = cx + ROAD_HALF; road.pos[base + 4] = 0; road.pos[base + 5] = z;
      edgeL.pos[base] = cx - ROAD_HALF - 0.55; edgeL.pos[base + 1] = 0.01; edgeL.pos[base + 2] = z;
      edgeL.pos[base + 3] = cx - ROAD_HALF + 0.35; edgeL.pos[base + 4] = 0.01; edgeL.pos[base + 5] = z;
      edgeR.pos[base] = cx + ROAD_HALF - 0.35; edgeR.pos[base + 1] = 0.01; edgeR.pos[base + 2] = z;
      edgeR.pos[base + 3] = cx + ROAD_HALF + 0.55; edgeR.pos[base + 4] = 0.01; edgeR.pos[base + 5] = z;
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

  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 5), logMat);
    log.rotation.z = Math.PI / 2; log.rotation.y = (i * Math.PI) / 4;
    log.position.y = 0.1; g.add(log);
  }
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), fireMat);
  flame.scale.set(0.9, 1.5, 0.9); flame.position.y = 0.55; g.add(flame);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), innerFire);
  core.position.y = 0.45; g.add(core);

  for (const s of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 5), poleMat);
    pole.position.set(s * 3.8, 1.5, 0.5); g.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.08), banMat);
    flag.position.set(s * 3.35, 2.35, 0.5); g.add(flag);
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

  const stripeGeo = new THREE.PlaneGeometry(0.22, 1.6); stripeGeo.rotateX(-Math.PI / 2);
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#efe0b8', transparent: true, opacity: 0.42 });
  const stripes = new ScenPool(scene, stripeGeo, 60, stripeMat);

  const grassMat = new THREE.MeshLambertMaterial({ color: '#4ca136', side: THREE.DoubleSide });
  const torchMat = new THREE.MeshLambertMaterial({ color: '#593b21' });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ff9624' });
  const birdMat = new THREE.MeshBasicMaterial({ color: '#2b3240', side: THREE.DoubleSide });
  const rayMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#d8ff99') } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        gl_FragColor = vec4(uColor, fade * 0.13);
      }
    `,
  });

  const scen = {
    house: new ScenPool(scene, M.houseGeo('#f4dbb0', '#b8422e'), 48, flatMat),
    house2: new ScenPool(scene, M.houseGeo('#ead0c6', '#6b4a8a'), 36, flatMat),
    tree: new ScenPool(scene, M.treeGeo('#3c9938', '#52b84c'), 110, flatMat),
    pine: new ScenPool(scene, M.pineGeo('#1f523a'), 120, flatMat),
    rock: new ScenPool(scene, M.rockGeo(), 90, flatMat),
    fence: new ScenPool(scene, M.fenceGeo(), 70, flatMat),
    hay: new ScenPool(scene, M.hayGeo(), 40, flatMat),
    mush: new ScenPool(scene, M.mushroomGeo(), 70, flatMat),
    // v0.4 Ulala lush corridor & Dark Forest canopy tunnel pools
    bush: new ScenPool(scene, makeBushGeo(), 150, flatMat),
    leafy: new ScenPool(scene, makeLeafyPlantGeo(), 130, flatMat),
    flower: new ScenPool(scene, makeFlowerGeo(), 140, flatMat),
    fern: new ScenPool(scene, makeFernGeo(), 150, flatMat),
    arch: new ScenPool(scene, makeCanopyArchGeo(), 64, flatMat),
    vine: new ScenPool(scene, makeVineGeo(), 90, flatMat),
    ray: new ScenPool(scene, makeGodRayGeo(), 24, rayMat),
    cloud: new ScenPool(scene, new THREE.DodecahedronGeometry(2.6, 0), 18, new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })),
    grass: new ScenPool(scene, makeGrassGeo(), 540, grassMat),
    torchPost: new ScenPool(scene, makeTorchPostGeo(), 48, torchMat),
    torchFlame: new ScenPool(scene, makeFlameGeo(), 48, flameMat),
  };

  // Load CC0 KayKit Medieval Hexagon nature GLBs and hot-swap into the tree, pine, rock, and cloud instanced pools!
  let kkTreeScale = 1;
  let kkRockScale = 1;
  let kkCloudScale = 1;
  const loader = new GLTFLoader();
  const loadNature = (file, cb) => {
    loader.load('assets/models/nature/' + file, (gltf) => {
      let found = null;
      gltf.scene.traverse((o) => { if (o.isMesh && !found) found = o; });
      if (found) {
        const mat = found.material.clone();
        if ('roughness' in mat) mat.roughness = 0.85;
        if ('metalness' in mat) mat.metalness = 0.05;
        cb(found.geometry, mat);
      }
    }, undefined, () => {});
  };
  loadNature('tree_single_A.glb', (geo, mat) => { scen.tree.swap(geo, mat); kkTreeScale = 2.6; });
  loadNature('tree_single_B.glb', (geo, mat) => { scen.pine.swap(geo, mat); });
  loadNature('rock_single_A.glb', (geo, mat) => { scen.rock.swap(geo, mat); kkRockScale = 1.85; });
  loadNature('cloud_big.glb', (geo, mat) => { scen.cloud.swap(geo, mat); kkCloudScale = 3.2; });

  // Parallax mountains
  const mtnMat1 = new THREE.MeshLambertMaterial({ color: '#6f9ac2', fog: true });
  const mtnMat2 = new THREE.MeshLambertMaterial({ color: '#557ea6', fog: true });
  const mtnNear = new ScenPool(scene, makeMountainGeo(1), 24, mtnMat1);
  const mtnFar = new ScenPool(scene, makeMountainGeo(7), 24, mtnMat2);

  const castle = buildHorizonCastle();
  scene.add(castle);

  const birds = new ScenPool(scene, makeBirdGeo(), 10, birdMat);
  const birdData = Array.from({ length: 8 }, (_, i) => ({
    ox: (i - 3.5) * 7 + (hash(i * 11) - 0.5) * 5,
    y: 11 + hash(i * 7) * 7,
    oz: -22 - hash(i * 13) * 45,
    spd: 2.8 + hash(i * 5) * 2.2,
    ph: hash(i * 19) * 6.28,
  }));

  const cloudData = Array.from({ length: 16 }, (_, i) => ({
    ox: (i - 7.5) * 11 + (hash(i * 31) - 0.5) * 7,
    y: 15 + hash(i * 17) * 7,
    oz: -22 - hash(i * 23) * 78,
    spd: 0.6 + hash(i * 11) * 0.55,
    sc: 1.0 + hash(i * 7) * 0.85,
  }));

  const camp = buildMonsterCamp();
  scene.add(camp);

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
    rayMat.uniforms.uColor.value.set(b.rayColor || '#d8ff99');
    sun.color.set(b.sun); sun.intensity = b.sunInt;
    hemi.color.set(b.hemiSky); hemi.groundColor.set(b.hemiGnd); hemi.intensity = b.hemiInt;
  }

  function update(t, dt, run, biomeIdx) {
    ensureVillagers();
    const runZ = run ? run.z : 0;
    const runDist = run ? run.dist : 0;
    const isForest = biomeIdx % 2 === 1; // 1 = Dark Forest canopy tunnel, 3 = Haunted Woods tunnel
    const b = curBiome;

    sky.mesh.position.set(roadX(runDist), 0, runZ);
    ground.position.set(roadX(runDist), -0.02, runZ - 140);
    ribbon.update(runZ, runDist);

    // Subtle trail stones following roadX
    stripes.begin();
    const s0 = Math.floor((runDist - 12) / 5) * 5;
    for (let d = s0; d < s0 + 135; d += 5) {
      const z = runZ - (d - runDist);
      const cx = roadX(d);
      const dx = roadX(d + 1) - roadX(d - 1);
      stripes.push(cx, 0.015, z, -Math.atan2(dx, 2), 1, 1, 1);
    }
    stripes.end();

    for (const k in scen) scen[k].begin();
    const start = Math.floor(runDist / 5) - 3;
    let villUsed = 0;

    for (let i = start; i < start + 28; i++) {
      const d = i * 5;
      const z = runZ - (d - runDist);
      const cx = roadX(d);
      const sway = Math.sin(t * 2.4 + i * 0.7) * 0.14;

      if (isForest) {
        // ---------- DARK FOREST CANOPY TUNNEL (Ulala right panel) ----------
        for (const side of [-1, 1]) {
          const h1 = hash(i * 3 + (side > 0 ? 1 : 0));
          const h2 = hash(i * 7 + (side > 0 ? 4 : 2));
          const h3 = hash(i * 11 + (side > 0 ? 6 : 9));

          // Overhanging canopy-arch trees lining BOTH sides every slot, curving over the trail!
          const archX = cx + side * (5.5 + h1 * 1.1);
          const archRy = side > 0 ? (h2 - 0.5) * 0.35 : Math.PI + (h2 - 0.5) * 0.35;
          const archS = 1.0 + h3 * 0.32;
          scen.arch.push(archX, 0, z + (h2 - 0.5) * 1.5, archRy, archS, archS * (1.18 + h1 * 0.18), archS);

          // Dense giant ferns & leafy plants hugging the trail edge tightly (crew walks THROUGH them!)
          scen.fern.push(cx + side * (4.9 + h2 * 1.4), 0, z + (h1 - 0.5) * 2.2, h3 * 6.28, 0.9 + h1 * 0.6, 0.9 + h2 * 0.5, 0.9 + h1 * 0.6, 0, sway * 0.5);
          if (h2 > 0.3) {
            scen.leafy.push(cx + side * (5.6 + h3 * 2.4), 0, z + (h2 - 0.5) * 2.5, h1 * 6.28, 0.95 + h3 * 0.5, 0.95 + h1 * 0.5, 0.95 + h3 * 0.5);
          }

          // Hanging vines dangling from the overhead canopy tunnel!
          if (h1 > 0.25) {
            const vx = cx + side * (1.2 + h2 * 3.8);
            const vy = 8.4 + h3 * 1.1;
            const vSway = Math.sin(t * 2.1 + i * 0.9 + side) * 0.12;
            scen.vine.push(vx, vy, z + (h3 - 0.5) * 2.5, h1 * 6.28, 1, 0.8 + h2 * 0.6, 1, 0, vSway);
          }

          const fWave = Math.sin(t * 2.2 + d * 0.3 + side) * 0.16;
          scen.grass.push(cx + side * (4.6 + h3 * 1.6), 0, z + (h1 - 0.5) * 2.4, h2 * 6, 1.2, 0.95 + h1 * 0.5, 1.2, 0, fWave);
          // Glowing mushrooms, mossy rocks, and background pines
          if (h3 < 0.45) scen.mush.push(cx + side * (5.1 + h1 * 1.2), 0, z + 1.1, h2 * 6, 1.1 + h3 * 0.8, 1.1 + h3 * 0.8, 1.1 + h3 * 0.8);
          else if (h3 < 0.72) scen.rock.push(cx + side * (5.4 + h2 * 1.5), 0, z - 0.8, h1 * 6, kkRockScale * 0.9, kkRockScale * 0.8, kkRockScale * 0.9);

          // Dense deeper forest pines outside the tunnel walls
          scen.pine.push(cx + side * (10.5 + h2 * 8), 0, z, h3 * 6, 1.3 + h1 * 0.8, 1.4 + h2 * 0.8, 1.3 + h1 * 0.8);

          // Flickering warm roadside torches every 3rd segment
          if (i % 3 === 0) {
            const tx = cx + side * 5.25;
            scen.torchPost.push(tx, 0, z, 0, 1, 1, 1);
            const fl = 0.85 + Math.sin(t * 14 + i * 3 + side) * 0.22;
            scen.torchFlame.push(tx, 2.15, z, t * 2, fl, fl * 1.15, fl);
          }
        }

        // Diagonal volumetric light shafts / god rays slicing down through the canopy!
        if (i % 6 === 0) {
          const rx = cx + (hash(i * 19) - 0.5) * 4.0;
          const shimmer = 0.85 + Math.sin(t * 1.5 + i) * 0.15;
          scen.ray.push(rx, 0, z, 0, shimmer, 1, shimmer, 0.1, -0.34);
        }
      } else {
        // ---------- LUSH MEADOW TRAIL (Ulala left panel) ----------
        for (const side of [-1, 1]) {
          const h1 = hash(i * 2 + (side > 0 ? 1 : 0));
          const h2 = hash(i * 7 + (side > 0 ? 3 : 5));
          const h3 = hash(i * 13 + (side > 0 ? 9 : 4));

          // Tight lush meadow trail edge: bushes, big leafy plants, colourful wildflowers, mossy rocks!
          scen.bush.push(cx + side * (5.3 + h2 * 1.3), 0, z + (h1 - 0.5) * 2.2, h3 * 6.28, 0.85 + h1 * 0.55, 0.8 + h2 * 0.45, 0.85 + h1 * 0.55);
          if (h1 > 0.22) {
            scen.flower.push(cx + side * (4.9 + h3 * 1.8), 0, z + (h2 - 0.5) * 3.0, h1 * 6.28, 1.0 + h2 * 0.5, 1.0 + h3 * 0.4, 1.0 + h2 * 0.5);
          }
          if (h2 > 0.35) {
            scen.leafy.push(cx + side * (5.7 + h1 * 2.0), 0, z + (h3 - 0.5) * 2.5, h2 * 6.28, 0.85 + h3 * 0.5, 0.85 + h1 * 0.5, 0.85 + h3 * 0.5);
          }
          // v1.1 Thick lush waving grass carpet along both verges & outer meadow
          const gWave = Math.sin(t * 2.8 + d * 0.35 + side) * 0.21;
          scen.grass.push(cx + side * (4.4 + h3 * 1.1), 0, z + (h1 - 0.5) * 2.4, h2 * 6, 1.25, 1.05 + h1 * 0.55, 1.25, gWave * 0.4, gWave);
          scen.grass.push(cx + side * (5.4 + h1 * 1.8), 0, z + (h2 - 0.5) * 3.0, h3 * 6, 1.35, 1.1 + h2 * 0.6, 1.35, 0, gWave * 1.15);
          scen.grass.push(cx + side * (7.2 + h2 * 3.2), 0, z + (h3 - 0.5) * 3.6, h1 * 6, 1.4, 1.0 + h3 * 0.65, 1.4, gWave * 0.3, gWave);
          if (h3 > 0.35) {
            scen.grass.push(cx + side * (4.7 + h2 * 2.4), 0, z + 1.8 + (h1 - 0.5) * 1.8, h1 * 5, 1.15, 0.95 + h2 * 0.5, 1.15, 0, gWave);
          }

          // Chunky KayKit trees, mossy boulders, and cozy cottages framing the corridor
          const x = cx + side * (7.6 + h2 * 8.5);
          const s = 0.85 + h3 * 0.5;
          if (h1 < 0.22) {
            scen[h3 < 0.5 ? 'house' : 'house2'].push(x + side * 2.8, 0, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, s, s, s);
            if (b && b.hasVillagers && villUsed < villagers.length && d > runDist - 6 && d < runDist + 65 && i % 2 === 0) {
              const v = villagers[villUsed++];
              v.root.visible = true;
              v.root.position.set(cx + side * 5.9, 0, z + 1.2);
              v.root.rotation.y = side > 0 ? -Math.PI * 0.65 : Math.PI * 0.65;
              v.setState('cheer');
              v.update(dt, 1);
            }
          } else if (h1 < 0.68) {
            // Lush KayKit trees close enough to frame the meadow trail!
            const ts = kkTreeScale * (0.85 + h3 * 0.55);
            scen.tree.push(cx + side * (6.8 + h2 * 5.5), 0, z, h2 * 6, ts, ts, ts);
          } else if (h1 < 0.84) {
            const rs = kkRockScale * (0.85 + h3 * 0.55);
            scen.rock.push(cx + side * (5.5 + h2 * 2.2), 0, z, h3 * 6, rs, rs * 0.85, rs);
          } else {
            scen.fence.push(cx + side * 6.0, 0, z, 0, 1, 1, 1);
          }

          if (b && b.torches && i % 4 === 0) {
            const tx = cx + side * 5.45;
            scen.torchPost.push(tx, 0, z, 0, 1, 1, 1);
            const fl = 0.85 + Math.sin(t * 14 + i * 3 + side) * 0.22;
            scen.torchFlame.push(tx, 2.15, z, t * 2, fl, fl * 1.15, fl);
          }
        }
      }
    }

    // Puffy KayKit clouds drifting across open sky biomes
    if (!isForest) {
      for (const cd of cloudData) {
        const bx = roadX(runDist) + (((cd.ox + t * cd.spd) % 140) + 210) % 140 - 70;
        const cs = cd.sc * kkCloudScale;
        scen.cloud.push(bx, cd.y, runZ + cd.oz, 0, cs, cs * 0.75, cs);
      }
    }

    for (let k = villUsed; k < villagers.length; k++) villagers[k].root.visible = false;
    for (const k in scen) scen[k].end();

    // Parallax mountains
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

    // Horizon castle (hidden inside dense Dark Forest canopy tunnel, visible on open roads!)
    castle.visible = !isForest;
    if (castle.visible) {
      const actProgress = run ? ((run.fightNo - 1) % 10) / 9 : 0.2;
      const castleZ = runZ - (118 - actProgress * 16);
      castle.position.set(roadX(runDist + 90) * 0.45 + 6, -2.5, castleZ);
      castle.scale.setScalar(0.52 + actProgress * 0.18);
      for (let fi = 0; fi < castle.userData.flags.length; fi++) {
        castle.userData.flags[fi].rotation.y = Math.sin(t * 4.5 + fi) * 0.32;
      }
    }

    // Birds gliding across open skies
    birds.begin();
    if (!isForest) {
      for (const bd of birdData) {
        const bx = roadX(runDist) + (((bd.ox + t * bd.spd) % 90) + 135) % 90 - 45;
        const by = bd.y + Math.sin(t * 2.2 + bd.ph) * 0.8;
        const bz = runZ + bd.oz;
        const flap = 0.6 + Math.abs(Math.sin(t * 7.5 + bd.ph)) * 0.8;
        birds.push(bx, by, bz, Math.PI * 0.5, 1.1, flap, 1.1);
      }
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
