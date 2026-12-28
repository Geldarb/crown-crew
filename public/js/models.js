// Original low-poly models for Crown Crew, built from Three.js primitives and merged with vertex colours.
import * as THREE from '../vendor/three.module.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

// part: geometry already non-indexed, colour, position, rotation, scale
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

export function place(g, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  _e.set(rot[0], rot[1], rot[2]);
  _q.setFromEuler(_e);
  _p.set(pos[0], pos[1], pos[2]);
  _s.set(scale[0], scale[1], scale[2]);
  _m.compose(_p, _q, _s);
  g.applyMatrix4(_m);
  return g;
}

export function merge(geos) {
  let total = 0;
  for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const sph = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);
const cyl = (rt, rb, h, s = 7) => new THREE.CylinderGeometry(rt, rb, h, s);
const cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s);

const SKIN = '#f1c39a', WOOD = '#8a5a2e', STEEL = '#d9dee8', DARKSTEEL = '#8d99ab';

function P(geo, color, pos, rot, scale) { return place(paint(geo, color), pos, rot, scale); }

// ---------- Crew ----------
export function peasantGeo() {
  const blue = '#2f6fe0', blueD = '#2456b0';
  return merge([
    P(box(0.16, 0.3, 0.18), '#4a3322', [-0.11, 0.15, 0]),
    P(box(0.16, 0.3, 0.18), '#4a3322', [0.11, 0.15, 0]),
    P(cyl(0.24, 0.3, 0.5, 7), blue, [0, 0.52, 0]),
    P(sph(0.2), SKIN, [0, 0.95, 0]),
    P(cyl(0.22, 0.24, 0.1, 7), '#d8b25a', [0, 1.1, 0]), // straw hat brim
    P(cone(0.16, 0.16, 7), '#e6c46a', [0, 1.2, 0]),
    P(box(0.12, 0.12, 0.34), blueD, [-0.28, 0.62, -0.12]),
    P(box(0.12, 0.12, 0.34), blueD, [0.28, 0.62, -0.12]),
    // pitchfork held forward
    P(cyl(0.025, 0.025, 1.1, 5), WOOD, [0.3, 0.66, -0.42], [Math.PI / 2, 0, 0]),
    P(box(0.2, 0.04, 0.04), STEEL, [0.3, 0.66, -0.95]),
    P(box(0.03, 0.03, 0.22), STEEL, [0.21, 0.66, -1.06]),
    P(box(0.03, 0.03, 0.22), STEEL, [0.3, 0.66, -1.06]),
    P(box(0.03, 0.03, 0.22), STEEL, [0.39, 0.66, -1.06]),
  ]);
}

export function knightGeo() {
  return merge([
    P(box(0.2, 0.32, 0.22), DARKSTEEL, [-0.13, 0.16, 0]),
    P(box(0.2, 0.32, 0.22), DARKSTEEL, [0.13, 0.16, 0]),
    P(box(0.52, 0.58, 0.36), STEEL, [0, 0.6, 0]),
    P(box(0.54, 0.12, 0.38), '#c0392b', [0, 0.4, 0]), // red belt
    P(box(0.2, 0.16, 0.4), '#eef1f6', [-0.34, 0.84, 0]),
    P(box(0.2, 0.16, 0.4), '#eef1f6', [0.34, 0.84, 0]),
    P(box(0.4, 0.4, 0.4), '#e6eaf1', [0, 1.08, 0]), // helmet
    P(box(0.42, 0.07, 0.05), '#2b2f38', [0, 1.1, -0.2]), // visor slit
    P(box(0.08, 0.26, 0.3), '#c0392b', [0, 1.38, 0.02]), // plume
    // sword
    P(box(0.07, 0.07, 0.8), '#f4f7fb', [0.4, 0.66, -0.45]),
    P(box(0.26, 0.06, 0.06), '#d4a437', [0.4, 0.66, -0.08]),
    // shield
    P(box(0.36, 0.46, 0.07), '#b8232f', [-0.42, 0.62, -0.2]),
    P(box(0.12, 0.12, 0.09), '#e8c36a', [-0.42, 0.62, -0.21]),
  ]);
}

export function spearmanGeo() {
  const green = '#3f9f4f';
  return merge([
    P(box(0.16, 0.3, 0.18), '#4a3322', [-0.11, 0.15, 0]),
    P(box(0.16, 0.3, 0.18), '#4a3322', [0.11, 0.15, 0]),
    P(cyl(0.24, 0.29, 0.52, 7), green, [0, 0.54, 0]),
    P(sph(0.19), SKIN, [0, 0.97, 0]),
    P(cone(0.22, 0.3, 7), '#7a5230', [0, 1.18, 0]),
    P(cyl(0.025, 0.025, 1.9, 5), WOOD, [0.3, 0.8, -0.6], [Math.PI / 2, 0, 0]),
    P(cone(0.06, 0.26, 5), STEEL, [0.3, 0.8, -1.65], [-Math.PI / 2, 0, 0]),
  ]);
}

// ---------- Monsters ----------
export function goblinGeo(armoured = false) {
  const skin = armoured ? '#4f7a3a' : '#6cc04a', skinD = armoured ? '#3c5e2c' : '#4f9a34';
  const parts = [
    P(box(0.12, 0.22, 0.14), skinD, [-0.09, 0.11, 0]),
    P(box(0.12, 0.22, 0.14), skinD, [0.09, 0.11, 0]),
    P(sph(0.24, 7, 5), skin, [0, 0.42, 0], [0, 0, 0], [1, 0.95, 0.9]),
    P(sph(0.22, 7, 5), skin, [0, 0.78, 0]),
    P(cone(0.08, 0.26, 5), skin, [-0.27, 0.86, 0], [0, 0, Math.PI / 2 + 0.3]),
    P(cone(0.08, 0.26, 5), skin, [0.27, 0.86, 0], [0, 0, -Math.PI / 2 - 0.3]),
    P(sph(0.045, 5, 4), '#ffe14d', [-0.08, 0.8, 0.19]),
    P(sph(0.045, 5, 4), '#ffe14d', [0.08, 0.8, 0.19]),
    P(box(0.05, 0.05, 0.42), '#9aa0a8', [0.26, 0.46, 0.2], [0.3, 0, 0]),
  ];
  if (armoured) {
    parts.push(P(box(0.46, 0.3, 0.4), '#6d727c', [0, 0.46, 0]));
    parts.push(P(sph(0.24, 7, 4), '#7d838e', [0, 0.86, 0], [0, 0, 0], [1, 0.6, 1]));
  } else {
    parts.push(P(box(0.4, 0.14, 0.36), '#7a4a26', [0, 0.26, 0]));
  }
  return merge(parts);
}

export function trollGeo(armoured = false) {
  const skin = armoured ? '#6f7f86' : '#8a8f6a', skinD = armoured ? '#56646b' : '#6d7252';
  const parts = [
    P(box(0.34, 0.5, 0.36), skinD, [-0.26, 0.25, 0]),
    P(box(0.34, 0.5, 0.36), skinD, [0.26, 0.25, 0]),
    P(sph(0.62, 8, 6), skin, [0, 0.95, 0], [0, 0, 0], [1.05, 1, 0.9]),
    P(sph(0.36, 7, 5), skin, [0, 1.7, 0.08]),
    P(cone(0.08, 0.22, 5), '#efe6c8', [-0.14, 1.62, 0.38], [Math.PI, 0, 0]),
    P(cone(0.08, 0.22, 5), '#efe6c8', [0.14, 1.62, 0.38], [Math.PI, 0, 0]),
    P(sph(0.06, 5, 4), '#ffdd55', [-0.13, 1.78, 0.38]),
    P(sph(0.06, 5, 4), '#ffdd55', [0.13, 1.78, 0.38]),
    P(sph(0.24, 6, 5), skin, [-0.72, 1.1, 0]),
    P(sph(0.24, 6, 5), skin, [0.72, 1.1, 0]),
    P(cyl(0.2, 0.16, 0.6, 6), skin, [-0.74, 0.75, 0.05]),
    P(cyl(0.2, 0.16, 0.6, 6), skin, [0.74, 0.75, 0.05]),
    P(cyl(0.1, 0.2, 1.2, 6), '#6b4526', [0.8, 0.7, 0.45], [0.6, 0, 0]), // club
  ];
  if (armoured) parts.push(P(box(1.1, 0.5, 0.9), '#5b616b', [0, 1.15, 0]));
  return merge(parts);
}

export function skeletonGeo(armoured = false) {
  const bone = '#ece6d2', boneD = '#c9c1a8';
  const parts = [
    P(box(0.1, 0.42, 0.1), boneD, [-0.1, 0.21, 0]),
    P(box(0.1, 0.42, 0.1), boneD, [0.1, 0.21, 0]),
    P(box(0.34, 0.08, 0.18), bone, [0, 0.46, 0]),
    P(box(0.08, 0.4, 0.08), boneD, [0, 0.68, 0]),
    P(box(0.4, 0.06, 0.16), bone, [0, 0.62, 0]),
    P(box(0.36, 0.06, 0.16), bone, [0, 0.74, 0]),
    P(box(0.32, 0.06, 0.16), bone, [0, 0.84, 0]),
    P(sph(0.2, 7, 5), bone, [0, 1.06, 0]),
    P(box(0.07, 0.07, 0.03), '#1c1c22', [-0.07, 1.07, 0.18]),
    P(box(0.07, 0.07, 0.03), '#1c1c22', [0.07, 1.07, 0.18]),
    // bow
    P(cyl(0.025, 0.025, 0.9, 5), '#6b4526', [-0.3, 0.75, 0.28]),
    P(box(0.02, 0.9, 0.02), '#eeeeee', [-0.24, 0.75, 0.28]),
  ];
  if (armoured) parts.push(P(sph(0.22, 7, 4), '#7d838e', [0, 1.14, 0], [0, 0, 0], [1, 0.6, 1]));
  return merge(parts);
}

// Original boss: the Ogre Warlord
export function bossGeo() {
  const skin = '#b5654a', skinD = '#8e4a35';
  return merge([
    P(box(0.6, 0.8, 0.6), skinD, [-0.45, 0.4, 0]),
    P(box(0.6, 0.8, 0.6), skinD, [0.45, 0.4, 0]),
    P(box(1.1, 0.3, 0.8), '#4a3322', [0, 0.9, 0]),
    P(sph(1.0, 8, 6), skin, [0, 1.7, 0], [0, 0, 0], [1.1, 1, 0.95]),
    P(box(1.6, 0.7, 0.12), '#7a1f1f', [0, 2.0, -0.9]), // chest strap
    P(sph(0.55, 7, 5), skin, [0, 2.85, 0.1]),
    P(cone(0.14, 0.5, 5), '#efe6c8', [-0.55, 3.2, 0.05], [0, 0, 0.5]), // horns
    P(cone(0.14, 0.5, 5), '#efe6c8', [0.55, 3.2, 0.05], [0, 0, -0.5]),
    P(cone(0.1, 0.3, 5), '#fff4d6', [-0.2, 2.7, 0.6], [Math.PI, 0, 0]),
    P(cone(0.1, 0.3, 5), '#fff4d6', [0.2, 2.7, 0.6], [Math.PI, 0, 0]),
    P(sph(0.1, 5, 4), '#ffdd33', [-0.2, 2.95, 0.58]),
    P(sph(0.1, 5, 4), '#ffdd33', [0.2, 2.95, 0.58]),
    P(sph(0.38, 6, 5), skin, [-1.2, 2.1, 0]),
    P(sph(0.38, 6, 5), skin, [1.2, 2.1, 0]),
    P(cyl(0.3, 0.26, 1.0, 6), skin, [-1.25, 1.5, 0.1]),
    P(cyl(0.3, 0.26, 1.0, 6), skin, [1.25, 1.5, 0.1]),
    P(cyl(0.16, 0.34, 2.0, 6), '#5a3a22', [1.35, 1.3, 0.8], [0.5, 0, 0]), // great club
    P(sph(0.42, 6, 5), '#4a3322', [1.35, 2.2, 1.3]),
    P(cone(0.1, 0.3, 4), '#cfd4dc', [1.6, 2.4, 1.45], [0, 0, -1]),
    P(cone(0.1, 0.3, 4), '#cfd4dc', [1.1, 2.4, 1.2], [0, 0, 1]),
  ]);
}

// ---------- Stalls ----------
function stallBase(roofA, roofB, extra) {
  const parts = [
    P(box(2.2, 0.12, 1.4), '#8a5a2e', [0, 0.9, 0]),
    P(box(0.12, 0.9, 0.12), WOOD, [-1.0, 0.45, 0.55]),
    P(box(0.12, 0.9, 0.12), WOOD, [1.0, 0.45, 0.55]),
    P(box(0.12, 2.4, 0.12), WOOD, [-1.0, 1.2, -0.55]),
    P(box(0.12, 2.4, 0.12), WOOD, [1.0, 1.2, -0.55]),
  ];
  for (let i = 0; i < 6; i++) {
    parts.push(P(box(0.4, 0.1, 1.8), i % 2 ? roofA : roofB, [-1.0 + i * 0.4, 2.45, 0], [0.25, 0, 0]));
  }
  return merge(parts.concat(extra));
}
export function blacksmithGeo() {
  return stallBase('#d9532f', '#f4e3c1', [
    P(box(0.6, 0.3, 0.3), '#3a3f48', [0.4, 1.1, 0]),
    P(box(0.3, 0.25, 0.25), '#3a3f48', [0.4, 0.82, 0]),
    P(cyl(0.04, 0.04, 0.4, 5), WOOD, [-0.4, 1.1, 0.1], [0, 0, 1.2]),
    P(box(0.22, 0.12, 0.12), '#555b66', [-0.58, 1.18, 0.1]),
  ]);
}
export function healerGeo() {
  const parts = [];
  // tent
  parts.push(P(cone(1.5, 2.2, 4), '#f4efe2', [0, 1.1, 0], [0, Math.PI / 4, 0]));
  parts.push(P(box(0.5, 0.14, 0.05), '#d6332f', [0, 1.3, 1.02]));
  parts.push(P(box(0.14, 0.5, 0.05), '#d6332f', [0, 1.3, 1.02]));
  parts.push(P(cone(0.2, 0.5, 4), '#d6332f', [0, 2.4, 0]));
  return merge(parts);
}
export function shrineGeo() {
  return merge([
    P(box(1.6, 0.3, 1.2), '#9a9fa8', [0, 0.15, 0]),
    P(box(1.2, 0.3, 0.9), '#b0b5be', [0, 0.45, 0]),
    P(cyl(0.35, 0.45, 1.4, 6), '#c8ccd4', [0, 1.3, 0]),
    P(sph(0.42, 8, 6), '#7fe3ff', [0, 2.25, 0]),
    P(cone(0.3, 0.5, 6), '#e8c36a', [0, 2.8, 0]),
  ]);
}

// ---------- Scenery ----------
export function houseGeo(wall, roof) {
  return merge([
    P(box(2.4, 1.8, 2.2), wall, [0, 0.9, 0]),
    P(cone(2.0, 1.4, 4), roof, [0, 2.5, 0], [0, Math.PI / 4, 0]),
    P(box(0.5, 0.9, 0.06), '#5a3a22', [0, 0.45, 1.12]),
    P(box(0.45, 0.45, 0.06), '#ffe08a', [-0.7, 1.1, 1.12]),
    P(box(0.45, 0.45, 0.06), '#ffe08a', [0.7, 1.1, 1.12]),
    P(box(0.3, 0.8, 0.3), '#8d8378', [0.7, 2.8, -0.4]),
  ]);
}
export function treeGeo(leaf, leaf2) {
  return merge([
    P(cyl(0.18, 0.26, 1.2, 6), '#6b4526', [0, 0.6, 0]),
    P(cone(1.2, 1.8, 7), leaf, [0, 1.9, 0]),
    P(cone(0.9, 1.5, 7), leaf2, [0, 2.9, 0]),
  ]);
}
export function pineGeo(leaf) {
  return merge([
    P(cyl(0.16, 0.24, 1.0, 6), '#3e2a1c', [0, 0.5, 0]),
    P(cone(1.3, 1.8, 7), leaf, [0, 1.7, 0]),
    P(cone(1.0, 1.6, 7), leaf, [0, 2.7, 0]),
    P(cone(0.7, 1.3, 7), leaf, [0, 3.6, 0]),
  ]);
}
export function fenceGeo() {
  return merge([
    P(box(0.12, 0.8, 0.12), '#a0764a', [-0.9, 0.4, 0]),
    P(box(0.12, 0.8, 0.12), '#a0764a', [0.9, 0.4, 0]),
    P(box(2.0, 0.1, 0.06), '#b98a58', [0, 0.55, 0]),
    P(box(2.0, 0.1, 0.06), '#b98a58', [0, 0.28, 0]),
  ]);
}
export function rockGeo(c = '#8a8f99') {
  return merge([P(new THREE.DodecahedronGeometry(0.6, 0), c, [0, 0.35, 0], [0.3, 0.5, 0.1])]);
}
export function hayGeo() {
  return merge([P(cyl(0.6, 0.6, 0.9, 8), '#e0b84a', [0, 0.6, 0], [Math.PI / 2, 0, 0])]);
}
export function mushroomGeo() {
  return merge([
    P(cyl(0.1, 0.14, 0.5, 6), '#e8e0cc', [0, 0.25, 0]),
    P(sph(0.35, 7, 4), '#b04ad0', [0, 0.55, 0], [0, 0, 0], [1, 0.6, 1]),
  ]);
}

// ---------- v0.2 classes ----------
export function monkGeo() {
  const robe = '#f08a24', robeD = '#c46a14';
  return merge([
    P(box(0.16, 0.22, 0.2), '#4a3322', [-0.1, 0.11, 0]),
    P(box(0.16, 0.22, 0.2), '#4a3322', [0.1, 0.11, 0]),
    P(cyl(0.2, 0.36, 0.72, 8), robe, [0, 0.5, 0]),
    P(cyl(0.37, 0.38, 0.07, 8), '#f4e3b2', [0, 0.42, 0]), // rope belt
    P(sph(0.19), SKIN, [0, 1.0, 0]),
    P(cyl(0.2, 0.21, 0.06, 8), '#6b4526', [0, 1.12, 0]), // tonsure hair ring
    P(box(0.12, 0.12, 0.3), robeD, [-0.27, 0.66, -0.1]),
    P(box(0.12, 0.12, 0.3), robeD, [0.27, 0.66, -0.1]),
    // staff with a glowing orb
    P(cyl(0.03, 0.03, 1.5, 5), WOOD, [0.34, 0.75, -0.25]),
    P(sph(0.1, 6, 5), '#7dffb0', [0.34, 1.55, -0.25]),
  ]);
}

export function berserkerGeo() {
  const skin = '#e8b48c';
  return merge([
    P(box(0.18, 0.32, 0.2), '#5a3a22', [-0.12, 0.16, 0]),
    P(box(0.18, 0.32, 0.2), '#5a3a22', [0.12, 0.16, 0]),
    P(box(0.56, 0.5, 0.36), skin, [0, 0.58, 0]), // bare chest
    P(box(0.58, 0.22, 0.38), '#c0392b', [0, 0.36, 0]), // red kilt
    P(box(0.58, 0.1, 0.4), '#6b4526', [0, 0.76, 0]), // fur across shoulders
    P(sph(0.2), skin, [0, 1.02, 0]),
    P(sph(0.22, 7, 4), '#d9622b', [0, 1.12, 0.02], [0, 0, 0], [1, 0.7, 1]), // wild orange hair
    P(cone(0.07, 0.3, 5), '#efe6c8', [-0.2, 1.22, 0], [0, 0, 0.6]),
    P(cone(0.07, 0.3, 5), '#efe6c8', [0.2, 1.22, 0], [0, 0, -0.6]),
    // two axes
    P(cyl(0.03, 0.03, 0.8, 5), WOOD, [0.4, 0.66, -0.3], [Math.PI / 2, 0, 0]),
    P(box(0.05, 0.26, 0.22), STEEL, [0.4, 0.74, -0.66]),
    P(cyl(0.03, 0.03, 0.8, 5), WOOD, [-0.4, 0.66, -0.3], [Math.PI / 2, 0, 0]),
    P(box(0.05, 0.26, 0.22), STEEL, [-0.4, 0.74, -0.66]),
  ]);
}

export function paladinGeo() {
  const gold = '#f2d16b', white = '#f7f4ea';
  return merge([
    P(box(0.2, 0.32, 0.22), '#c9b26a', [-0.13, 0.16, 0]),
    P(box(0.2, 0.32, 0.22), '#c9b26a', [0.13, 0.16, 0]),
    P(box(0.54, 0.58, 0.38), white, [0, 0.6, 0]),
    P(box(0.56, 0.12, 0.4), gold, [0, 0.4, 0]),
    P(box(0.22, 0.18, 0.42), gold, [-0.36, 0.86, 0]),
    P(box(0.22, 0.18, 0.42), gold, [0.36, 0.86, 0]),
    P(box(0.4, 0.4, 0.4), gold, [0, 1.08, 0]),
    P(box(0.42, 0.07, 0.05), '#2b2f38', [0, 1.1, -0.2]),
    P(box(0.1, 0.34, 0.36), '#fff4c2', [0, 1.44, 0.02]), // tall white-gold crest
    P(box(0.08, 0.95, 0.08), '#f4f7fb', [0.42, 0.7, -0.5]),
    P(box(0.3, 0.07, 0.07), gold, [0.42, 0.66, -0.08]),
    P(box(0.4, 0.5, 0.07), white, [-0.44, 0.62, -0.2]),
    P(box(0.1, 0.3, 0.09), gold, [-0.44, 0.62, -0.21]),
    P(box(0.26, 0.1, 0.09), gold, [-0.44, 0.66, -0.21]),
  ]);
}

export function halberdierGeo() {
  const teal = '#1f7a6a';
  return merge([
    P(box(0.16, 0.3, 0.18), '#3a2a1c', [-0.11, 0.15, 0]),
    P(box(0.16, 0.3, 0.18), '#3a2a1c', [0.11, 0.15, 0]),
    P(cyl(0.25, 0.3, 0.54, 7), teal, [0, 0.54, 0]),
    P(box(0.5, 0.14, 0.34), '#cfd6e0', [0, 0.76, 0]),
    P(sph(0.19), SKIN, [0, 0.98, 0]),
    P(cyl(0.21, 0.23, 0.2, 7), '#b8c0cc', [0, 1.14, 0]), // kettle helm
    P(cyl(0.32, 0.32, 0.04, 8), '#b8c0cc', [0, 1.05, 0]),
    P(cyl(0.028, 0.028, 2.3, 5), WOOD, [0.3, 0.9, -0.7], [Math.PI / 2, 0, 0]),
    P(cone(0.06, 0.34, 5), STEEL, [0.3, 0.9, -1.98], [-Math.PI / 2, 0, 0]),
    P(box(0.04, 0.3, 0.26), STEEL, [0.3, 0.9, -1.66]), // axe blade
  ]);
}

export function abbotGeo() {
  const pur = '#8e44ad', purD = '#6c3483';
  return merge([
    P(box(0.16, 0.22, 0.2), '#4a3322', [-0.1, 0.11, 0]),
    P(box(0.16, 0.22, 0.2), '#4a3322', [0.1, 0.11, 0]),
    P(cyl(0.22, 0.4, 0.76, 8), pur, [0, 0.5, 0]),
    P(cyl(0.4, 0.41, 0.07, 8), '#f2d16b', [0, 0.42, 0]),
    P(sph(0.19), SKIN, [0, 1.02, 0]),
    P(cyl(0.2, 0.12, 0.34, 7), '#f7f4ea', [0, 1.32, 0]), // mitre
    P(sph(0.05, 5, 4), '#f2d16b', [0, 1.52, 0]),
    P(box(0.12, 0.12, 0.3), purD, [-0.28, 0.66, -0.1]),
    P(box(0.12, 0.12, 0.3), purD, [0.28, 0.66, -0.1]),
    P(cyl(0.03, 0.03, 1.6, 5), '#d4a437', [0.36, 0.8, -0.25]),
    P(box(0.2, 0.05, 0.05), '#d4a437', [0.36, 1.5, -0.25]),
    P(box(0.05, 0.22, 0.05), '#d4a437', [0.36, 1.5, -0.25]),
  ]);
}

export function warlordGeo() {
  const dark = '#7b1f2b', skin = '#e0a880';
  return merge([
    P(box(0.2, 0.34, 0.22), '#2e2a2a', [-0.13, 0.17, 0]),
    P(box(0.2, 0.34, 0.22), '#2e2a2a', [0.13, 0.17, 0]),
    P(box(0.62, 0.56, 0.4), dark, [0, 0.62, 0]),
    P(box(0.64, 0.12, 0.42), '#2e2a2a', [0, 0.42, 0]),
    P(box(0.26, 0.2, 0.44), '#4a4444', [-0.4, 0.88, 0]),
    P(box(0.26, 0.2, 0.44), '#4a4444', [0.4, 0.88, 0]),
    P(cone(0.06, 0.2, 4), STEEL, [-0.4, 1.06, 0]),
    P(cone(0.06, 0.2, 4), STEEL, [0.4, 1.06, 0]),
    P(sph(0.2), skin, [0, 1.06, 0]),
    P(box(0.42, 0.22, 0.42), '#3a3a40', [0, 1.2, 0]),
    P(cone(0.08, 0.36, 5), '#efe6c8', [-0.26, 1.3, 0], [0, 0, 0.9]),
    P(cone(0.08, 0.36, 5), '#efe6c8', [0.26, 1.3, 0], [0, 0, -0.9]),
    // great sword
    P(box(0.1, 0.08, 1.25), '#e6eaf1', [0.46, 0.72, -0.6]),
    P(box(0.34, 0.07, 0.07), '#d4a437', [0.46, 0.72, 0.0]),
  ]);
}

// ---------- v0.2 gear (drawn on top of members) ----------
export function gearSwordGeo() {
  return merge([
    P(box(0.06, 0.06, 0.85), '#ffffff', [0, 0, -0.3]),
    P(box(0.24, 0.05, 0.05), '#ffffff', [0, 0, 0.12]),
    P(box(0.05, 0.05, 0.16), '#6b4526', [0, 0, 0.22]),
  ]);
}
export function gearShieldGeo() {
  return merge([
    P(cyl(0.26, 0.26, 0.06, 8), '#ffffff', [0, 0, 0], [Math.PI / 2, 0, 0]),
    P(sph(0.08, 6, 4), '#ffffff', [0, 0, -0.04]),
  ]);
}
export function gearHelmetGeo() {
  return merge([
    P(sph(0.24, 7, 4), '#ffffff', [0, 0, 0], [0, 0, 0], [1, 0.75, 1]),
    P(box(0.05, 0.2, 0.05), '#ffffff', [0, -0.12, -0.2]),
  ]);
}
