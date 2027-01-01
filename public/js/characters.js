// Crown Crew v0.3: Rigged KayKit CC0 characters (AnimationMixer + crossfades)
// and articulated low-poly monsters (Goblin, Troll, Ogre Warlord).
// KayKit packs by Kay Lousberg (www.kaylousberg.com), CC0 1.0 Public Domain.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js';
import { CLASSES, classRoot } from './data.js';

const MODEL_PATHS = {
  knight: 'assets/models/knight.glb',
  barbarian: 'assets/models/barbarian.glb',
  mage: 'assets/models/mage.glb',
  rogue: 'assets/models/rogue.glb',
  skeleton: 'assets/models/skeleton_archer.glb',
};

const loaded = {};
let loadPromise = null;
let ready = false;

export function isModelsReady() { return ready; }

export function loadCharacterModels() {
  if (loadPromise) return loadPromise;
  const loader = new GLTFLoader();
  const entries = Object.entries(MODEL_PATHS);
  loadPromise = Promise.all(entries.map(([key, url]) =>
    new Promise((resolve) => {
      loader.load(url, (gltf) => {
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = false;
            o.receiveShadow = false;
            o.frustumCulled = false;
            // Brighten PBR materials slightly so cartoon colours pop under hemisphere + sun lighting
            if (o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              for (const m of mats) {
                if ('roughness' in m) m.roughness = Math.max(0.75, m.roughness || 0.8);
                if ('metalness' in m) m.metalness = Math.min(0.15, m.metalness || 0);
              }
            }
          }
        });
        const clips = {};
        for (const c of gltf.animations || []) clips[c.name] = c;
        loaded[key] = { scene: gltf.scene, clips };
        resolve();
      }, undefined, (err) => {
        console.warn('Model load failed:', key, err);
        resolve();
      });
    })
  )).then(() => { ready = true; });
  return loadPromise;
}

// ---------- Hand-held medieval props for Peasant, Spearman, Halberdier, Skeleton Archer ----------
const propMatCache = {};
function pMat(hex) {
  if (!propMatCache[hex]) propMatCache[hex] = new THREE.MeshLambertMaterial({ color: hex });
  return propMatCache[hex];
}

function makePitchfork() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.55, 6), pMat('#7a512d'));
  shaft.position.set(0, 0.35, 0);
  g.add(shaft);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), pMat('#8b939e'));
  bar.position.set(0, 1.12, 0);
  g.add(bar);
  for (const x of [-0.13, 0, 0.13]) {
    const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.36, 5), pMat('#c7d0dc'));
    tine.position.set(x, 1.3, 0);
    g.add(tine);
  }
  g.rotation.x = Math.PI / 2;
  g.position.set(0, 0.05, 0.15);
  return g;
}

function makeSpear(halberd = false) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, halberd ? 2.15 : 1.95, 6), pMat(halberd ? '#5a3a1e' : '#7a512d'));
  shaft.position.set(0, 0.55, 0);
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 5), pMat(halberd ? '#f2d16b' : '#dfe6ef'));
  tip.position.set(0, halberd ? 1.72 : 1.62, 0);
  g.add(tip);
  if (halberd) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.04), pMat('#e6ecf5'));
    blade.position.set(0.16, 1.42, 0);
    g.add(blade);
    const back = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), pMat('#f2d16b'));
    back.rotation.z = Math.PI / 2;
    back.position.set(-0.14, 1.44, 0);
    g.add(back);
  }
  g.rotation.x = Math.PI / 2;
  g.position.set(0, 0.05, 0.15);
  return g;
}

function makeCrossbow() {
  const g = new THREE.Group();
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.7), pMat('#6b4423'));
  stock.position.set(0, 0, 0.22);
  g.add(stock);
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.08), pMat('#4a311a'));
  bow.position.set(0, 0.03, 0.48);
  g.add(bow);
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 5), pMat('#dfe6ef'));
  bolt.rotation.x = Math.PI / 2;
  bolt.position.set(0, 0.08, 0.35);
  g.add(bolt);
  return g;
}


function makeBow() {
  const g = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 5, 10, Math.PI), pMat('#6b4423'));
  arc.rotation.z = -Math.PI / 2;
  arc.position.set(0, 0.1, 0.25);
  g.add(arc);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.88, 4), pMat('#e8e2d0'));
  str.position.set(0, 0.1, 0.25);
  g.add(str);
  return g;
}


function makeRapier() {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 1.05, 5), pMat('#e8f0f8'));
  blade.rotation.x = Math.PI / 2; blade.position.set(0, 0.06, 0.56);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 5, 8), pMat('#f2c94c'));
  guard.position.set(0, 0.06, 0.08);
  g.add(blade, guard);
  return g;
}

function makeLute() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), pMat('#c67c38'));
  body.scale.set(0.85, 1.05, 0.55); body.position.set(0, 0.14, 0.18);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.05), pMat('#6e3f1a'));
  neck.position.set(0, 0.54, 0.18);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.07, 8), pMat('#2a1506'));
  hole.position.set(0, 0.14, 0.32);
  g.add(body, neck, hole);
  return g;
}

function makeCrown() {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.22, 8), pMat('#f2c94c'));
  band.position.y = 0.34;
  g.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.20, 4), pMat('#ffe680'));
    sp.position.set(Math.cos(a) * 0.26, 0.52, Math.sin(a) * 0.26);
    g.add(sp);
  }
  return g;
}

function makeGearBadge(kind, q, rarity = 'common') {
  const tierCols = ['#a67c52', '#c0cbd6', '#7ea8cc', '#f2c94c', '#6ef5ff'];
  const rarCols = { rare: '#5ab4ff', epic: '#c678ff', legendary: '#ffd24a' };
  const col = rarCols[rarity] || tierCols[q] || tierCols[0];
  if (kind === 'shield') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 8), pMat(col));
    m.rotation.x = Math.PI / 2;
    return m;
  }
  if (kind === 'helmet') {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), pMat(col));
    dome.position.y = 0.15;
    g.add(dome);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.34), pMat('#e03e3e'));
    crest.position.y = 0.45;
    g.add(crest);
    return g;
  }
  // sword glow ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 5, 10), new THREE.MeshBasicMaterial({ color: col }));
  ring.rotation.x = Math.PI / 2;
  return ring;
}

// ---------- Class visual recipes ----------
const CLASS_CFG = {
  peasant: {
    pack: 'rogue', scale: 0.68, tint: '#cde0ff', ring: '#2f6fe0',
    show: [],
    hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
    propR: 'pitchfork',
    walk: 'Walking_B', attack: '1H_Melee_Attack_Chop',
  },
  knight: {
    pack: 'knight', scale: 0.78, tint: '#eef4ff', ring: '#d9dee8',
    show: ['1H_Sword', 'Badge_Shield', 'Knight_Helmet'],
    hide: ['2H_Sword', '1H_Sword_Offhand', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', 'Knight_Cape'],
    walk: 'Walking_A', attack: '1H_Melee_Attack_Chop',
  },
  paladin: {
    pack: 'knight', scale: 0.86, tint: '#fff1b8', ring: '#f2d16b',
    show: ['2H_Sword', 'Knight_Helmet', 'Knight_Cape'],
    hide: ['1H_Sword', '1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield'],
    walk: 'Running_A', attack: '2H_Melee_Attack_Chop',
  },
  spearman: {
    pack: 'rogue', scale: 0.75, tint: '#c5f2cc', ring: '#3f9f4f',
    show: [],
    hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
    propR: 'spear',
    walk: 'Walking_A', attack: '1H_Melee_Attack_Stab',
  },
  halberdier: {
    pack: 'rogue', scale: 0.83, tint: '#b5efe4', ring: '#1f7a6a',
    show: ['Rogue_Cape'],
    hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable'],
    propR: 'halberd',
    walk: 'Running_A', attack: '2H_Melee_Attack_Slice',
  },
  monk: {
    pack: 'mage', scale: 0.75, tint: '#ffe1b5', ring: '#f08a24',
    show: ['2H_Staff'],
    hide: ['1H_Wand', 'Spellbook', 'Spellbook_open', 'Mage_Hat', 'Mage_Cape'],
    walk: 'Walking_A', attack: 'Spellcast_Shoot',
  },
  abbot: {
    pack: 'mage', scale: 0.83, tint: '#e7c9ff', ring: '#8e44ad',
    show: ['2H_Staff', 'Spellbook_open', 'Mage_Cape'],
    hide: ['1H_Wand', 'Spellbook', 'Mage_Hat'],
    walk: 'Walking_A', attack: 'Spellcast_Shoot',
  },
  berserker: {
    pack: 'barbarian', scale: 0.80, tint: '#ffd6d0', ring: '#c0392b',
    show: ['1H_Axe', '1H_Axe_Offhand', 'Barbarian_Hat'],
    hide: ['2H_Axe', 'Barbarian_Round_Shield', 'Mug', 'Barbarian_Cape'],
    walk: 'Running_A', attack: 'Dualwield_Melee_Attack_Chop',
  },
  warlord: {
    pack: 'barbarian', scale: 0.90, tint: '#ffb8be', ring: '#7b1f2b',
    show: ['2H_Axe', 'Barbarian_Hat', 'Barbarian_Cape'],
    hide: ['1H_Axe', '1H_Axe_Offhand', 'Barbarian_Round_Shield', 'Mug'],
    walk: 'Running_A', attack: '2H_Melee_Attack_Chop',
  },
};

const ringGeo = new THREE.RingGeometry(0.42, 0.56, 18);
ringGeo.rotateX(-Math.PI / 2);

// ---------- Rigged KayKit Unit Wrapper ----------
export class KayKitRig {
  constructor(packKey, opts = {}) {
    this.root = new THREE.Group();
    this.packKey = packKey;
    this.cls = opts.cls || packKey;
    this.isSkel = packKey === 'skeleton';
    this.phaseOffset = Math.random() * 2.0;
    this.rateJitter = 0.93 + Math.random() * 0.14;
    this.state = 'idle';
    this.oneShot = null;
    this.oneShotT = 0;
    this.hitFlash = 0;
    this.dead = false;
    this.deathTimer = 0;
    this.mats = [];
    this.gearSig = '';
    this.gearNodes = [];

    const src = loaded[packKey];
    if (!src) {
      // Lightweight fallback box if still loading
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 0.5), pMat(opts.ring || '#3f7ee0'));
      m.position.y = 0.65;
      this.root.add(m);
      this.mixer = null;
      this.actions = {};
      return;
    }

    this.model = SkeletonUtils.clone(src.scene);
    const sc = opts.scale || 0.76;
    this.model.scale.setScalar(sc);
    this.root.add(this.model);

    const hideSet = new Set(opts.hide || []);
    const showSet = new Set(opts.show || []);
    const tintColor = opts.tint ? new THREE.Color(opts.tint) : null;

    this.handR = null;
    this.handL = null;
    this.headNode = null;

    this.model.traverse((o) => {
      if (hideSet.has(o.name)) o.visible = false;
      if (showSet.has(o.name)) o.visible = true;
      if (o.name === 'handslot.r') this.handR = o;
      if (o.name === 'handslot.l') this.handL = o;
      if (o.name === 'head') this.headNode = o;
      if (o.isMesh && o.material) {
        const cloneOne = (m) => {
          const cm = m.clone();
          if (tintColor && cm.color) cm.color.multiply(tintColor);
          cm.userData.baseEmissive = cm.emissive ? cm.emissive.clone() : new THREE.Color(0x000000);
          this.mats.push(cm);
          return cm;
        };
        o.material = Array.isArray(o.material) ? o.material.map(cloneOne) : cloneOne(o.material);
      }
    });

    if (opts.propR && this.handR) {
      let prop = null;
      if (opts.propR === 'pitchfork') prop = makePitchfork();
      else if (opts.propR === 'spear') prop = makeSpear(false);
      else if (opts.propR === 'halberd') prop = makeSpear(true);
      else if (opts.propR === 'crossbow') prop = makeCrossbow();
      else if (opts.propR === 'bow') prop = makeBow();
      else if (opts.propR === 'rapier') prop = makeRapier();
      else if (opts.propR === 'lute') prop = makeLute();
      if (prop) this.handR.add(prop);
    }
    if (opts.crown && this.headNode) {
      this.headNode.add(makeCrown());
    }

    if (opts.ring) {
      const ringMat = new THREE.MeshBasicMaterial({ color: opts.ring, transparent: true, opacity: 0.72, depthWrite: false });
      this.ring = new THREE.Mesh(ringGeo, ringMat);
      this.ring.position.y = 0.03;
      this.root.add(this.ring);
    }

    this.walkClip = opts.walk || 'Walking_A';
    this.attackClip = opts.attack || (this.isSkel ? '1H_Ranged_Shoot' : '1H_Melee_Attack_Chop');
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const [name, clip] of Object.entries(src.clips)) {
      this.actions[name] = this.mixer.clipAction(clip);
    }
    this.curAction = null;
    this.playLoop(opts.initialAnim || 'Idle', 0);
  }

  syncGear(gear) {
    if (!gear || !this.model) return;
    const sig = (gear.sword ? 'S' + gear.sword.q + (gear.sword.rarity || '') : '') + (gear.shield ? 'D' + gear.shield.q + (gear.shield.rarity || '') : '') + (gear.helmet ? 'H' + gear.helmet.q + (gear.helmet.rarity || '') : '');
    if (sig === this.gearSig) return;
    this.gearSig = sig;
    for (const n of this.gearNodes) if (n.parent) n.parent.remove(n);
    this.gearNodes = [];
    if (gear.sword && this.handR) {
      const b = makeGearBadge('sword', gear.sword.q, gear.sword.rarity);
      this.handR.add(b); this.gearNodes.push(b);
    }
    if (gear.shield && this.handL && this.cls !== 'knight' && this.cls !== 'paladin') {
      const b = makeGearBadge('shield', gear.shield.q, gear.shield.rarity);
      this.handL.add(b); this.gearNodes.push(b);
    }
    if (gear.helmet && this.headNode && this.cls !== 'knight' && this.cls !== 'paladin') {
      const b = makeGearBadge('helmet', gear.helmet.q, gear.helmet.rarity);
      this.headNode.add(b); this.gearNodes.push(b);
    }
  }

  playLoop(name, fade = 0.14) {
    if (!this.mixer) return;
    const next = this.actions[name] || this.actions['Idle'];
    if (!next || next === this.curAction) return;
    next.reset();
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = false;
    next.timeScale = this.rateJitter;
    if (fade > 0 && this.curAction) {
      next.play();
      this.curAction.crossFadeTo(next, fade, false);
    } else {
      next.time = this.phaseOffset % (next.getClip().duration || 1);
      next.play();
    }
    this.curAction = next;
  }

  setState(state) {
    if (this.dead) return;
    if (this.oneShot) { this.state = state; return; }
    if (this.state === state && this.curAction) return;
    this.state = state;
    if (state === 'walk') this.playLoop(this.walkClip, 0.14);
    else if (state === 'cheer') this.playLoop('Cheer', 0.15);
    else this.playLoop('Idle', 0.14);
  }

  triggerAttack(speedMul = 1) {
    if (this.dead || !this.mixer) return;
    const act = this.actions[this.attackClip] || this.actions['1H_Melee_Attack_Chop'] || this.actions['Idle'];
    if (!act) return;
    act.reset();
    act.setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    const ts = 1.85 * speedMul;
    act.timeScale = ts;
    if (this.curAction && this.curAction !== act) {
      act.play();
      this.curAction.crossFadeTo(act, 0.06, false);
    } else {
      act.play();
    }
    this.curAction = act;
    this.oneShot = 'attack';
    this.oneShotT = Math.max(0.16, (act.getClip().duration || 0.7) / ts);
  }

  triggerHit(speedMul = 1) {
    if (this.dead) return;
    this.hitFlash = 1;
    if (!this.mixer || this.oneShot === 'attack') return;
    const act = this.actions['Hit_A'];
    if (!act) return;
    act.reset();
    act.setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    const ts = 2.0 * speedMul;
    act.timeScale = ts;
    if (this.curAction && this.curAction !== act) {
      act.play();
      this.curAction.crossFadeTo(act, 0.05, false);
    } else {
      act.play();
    }
    this.curAction = act;
    this.oneShot = 'hit';
    this.oneShotT = Math.max(0.14, (act.getClip().duration || 0.45) / ts);
  }

  triggerDeath() {
    if (this.dead) return;
    this.dead = true;
    this.deathTimer = 0;
    this.oneShot = null;
    if (this.ring) this.ring.visible = false;
    if (!this.mixer) return;
    const act = this.actions['Death_A'];
    if (!act) return;
    act.reset();
    act.setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = true;
    act.timeScale = 1.45;
    if (this.curAction && this.curAction !== act) {
      act.play();
      this.curAction.crossFadeTo(act, 0.08, false);
    } else {
      act.play();
    }
    this.curAction = act;
  }

  update(dt, speedMul = 1) {
    if (this.dead) this.deathTimer += dt;
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 5.5);
      for (const m of this.mats) {
        if (m.emissive) m.emissive.setRGB(this.hitFlash * 0.75, this.hitFlash * 0.12, this.hitFlash * 0.12);
      }
    }
    if (this.oneShot) {
      this.oneShotT -= dt;
      if (this.oneShotT <= 0 && !this.dead) {
        this.oneShot = null;
        const target = this.state === 'walk' ? this.walkClip : this.state === 'cheer' ? 'Cheer' : 'Idle';
        this.playLoop(target, 0.1);
      }
    }
    if (this.mixer) {
      const mdt = this.oneShot ? dt : dt * (this.state === 'walk' ? 1.15 : 1);
      this.mixer.update(mdt);
    }
  }

  dispose() {
    for (const m of this.mats) m.dispose();
    if (this.ring) this.ring.material.dispose();
  }
}

export function createCrewRig(cls) {
  const info = CLASSES[cls] || CLASSES.peasant;
  const root = classRoot(cls);
  const tier = info.tier || 0;
  const scale = (tier === 0 ? 0.68 : tier === 1 ? 0.76 : tier === 2 ? 0.83 : 0.89);
  const tint = new THREE.Color('#ffffff').lerp(new THREE.Color(info.colour || '#ffffff'), 0.34).getStyle();

  if (root === 'peasant') {
    return new KayKitRig('rogue', {
      cls, scale, tint, ring: info.colour,
      show: [], hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
      propR: 'pitchfork', walk: 'Walking_B', attack: '1H_Melee_Attack_Chop',
    });
  }
  if (root === 'knight') {
    const heavy2H = cls === 'paladin' || cls === 'crusader' || cls === 'templar';
    const bigShield = cls === 'guardian' || cls === 'bulwark' || cls === 'warden';
    return new KayKitRig('knight', {
      cls, scale, tint, ring: info.colour,
      show: heavy2H
        ? ['2H_Sword', 'Knight_Helmet', 'Knight_Cape']
        : ['1H_Sword', bigShield ? 'Rectangle_Shield' : 'Badge_Shield', 'Knight_Helmet', ...(tier >= 2 ? ['Knight_Cape'] : [])],
      hide: ['1H_Sword', '2H_Sword', '1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', 'Knight_Cape'],
      walk: tier >= 2 ? 'Running_A' : 'Walking_A',
      attack: heavy2H ? '2H_Melee_Attack_Chop' : '1H_Melee_Attack_Chop',
    });
  }
  if (root === 'spearman') {
    return new KayKitRig('rogue', {
      cls, scale, tint, ring: info.colour,
      show: tier >= 2 ? ['Rogue_Cape'] : [],
      hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
      propR: tier >= 2 ? 'halberd' : 'spear',
      walk: tier >= 2 ? 'Running_A' : 'Walking_A',
      attack: tier >= 2 ? '2H_Melee_Attack_Slice' : '1H_Melee_Attack_Stab',
    });
  }
  if (root === 'monk') {
    const battle = cls === 'battlepriest' || cls === 'zealot' || cls === 'hermit';
    return new KayKitRig('mage', {
      cls, scale, tint, ring: info.colour,
      show: ['2H_Staff', ...(tier >= 2 ? ['Mage_Cape'] : []), ...(cls === 'abbot' || cls === 'saint' || cls === 'inquisitor' ? ['Spellbook_open'] : [])],
      hide: ['1H_Wand', 'Spellbook', 'Spellbook_open', 'Mage_Hat', 'Mage_Cape'],
      walk: 'Walking_A',
      attack: battle ? '1H_Melee_Attack_Chop' : 'Spellcast_Shoot',
    });
  }
  if (root === 'berserker') {
    const twoH = cls === 'warlord' || cls === 'warchief' || cls === 'reaver' || cls === 'ravager';
    return new KayKitRig('barbarian', {
      cls, scale: scale + 0.03, tint, ring: info.colour,
      show: [...(twoH ? ['2H_Axe'] : ['1H_Axe', '1H_Axe_Offhand']), 'Barbarian_Hat', ...(tier >= 2 ? ['Barbarian_Cape'] : [])],
      hide: ['1H_Axe', '2H_Axe', '1H_Axe_Offhand', 'Barbarian_Round_Shield', 'Mug', 'Barbarian_Cape'],
      walk: 'Running_A',
      attack: twoH ? '2H_Melee_Attack_Chop' : 'Dualwield_Melee_Attack_Chop',
    });
  }
  if (root === 'ranger') {
    const xbow = cls === 'arbalest' || cls === 'sniper';
    return new KayKitRig('rogue', {
      cls, scale, tint, ring: info.colour,
      show: [...(xbow ? ['2H_Crossbow'] : []), ...(tier >= 2 ? ['Rogue_Cape'] : [])],
      hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
      propR: xbow ? null : 'bow',
      walk: tier >= 2 ? 'Running_A' : 'Walking_A',
      attack: '1H_Melee_Attack_Stab',
    });
  }

  if (root === 'squire') {
    return new KayKitRig('knight', {
      cls, scale: scale - 0.03, tint, ring: info.colour,
      show: ['1H_Sword', 'Rectangle_Shield', ...(tier >= 2 ? ['Knight_Helmet', 'Knight_Cape'] : [])],
      hide: ['1H_Sword', '2H_Sword', '1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', 'Knight_Helmet', 'Knight_Cape'],
      walk: 'Walking_A', attack: '1H_Melee_Attack_Chop',
    });
  }
  if (root === 'axeman') {
    return new KayKitRig('barbarian', {
      cls, scale: scale + 0.02, tint, ring: info.colour,
      show: ['2H_Axe', ...(tier >= 2 ? ['Barbarian_Cape'] : []), ...(tier >= 3 ? ['Barbarian_Hat'] : [])],
      hide: ['1H_Axe', '2H_Axe', '1H_Axe_Offhand', 'Barbarian_Round_Shield', 'Mug', 'Barbarian_Hat', 'Barbarian_Cape'],
      walk: 'Running_A', attack: '2H_Melee_Attack_Chop',
    });
  }
  if (root === 'duelist') {
    return new KayKitRig('rogue', {
      cls, scale, tint, ring: info.colour,
      show: tier >= 2 ? ['Rogue_Cape'] : [],
      hide: ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
      propR: 'rapier', walk: 'Running_A', attack: '1H_Melee_Attack_Stab',
    });
  }
  if (root === 'bard') {
    return new KayKitRig('mage', {
      cls, scale, tint, ring: info.colour,
      show: tier >= 2 ? ['Mage_Cape'] : [],
      hide: ['2H_Staff', '1H_Wand', 'Spellbook', 'Spellbook_open', 'Mage_Hat', 'Mage_Cape'],
      propR: 'lute', walk: 'Walking_A', attack: '1H_Melee_Attack_Chop',
    });
  }

  // Mage tree (Pyromancer, Frost Mage, Inferno Lord, Ember Witch, Glacier Warden, Storm Caller)
  return new KayKitRig('mage', {
    cls, scale, tint, ring: info.colour,
    show: ['2H_Staff', 'Mage_Hat', ...(tier >= 2 ? ['Mage_Cape'] : []), ...(tier >= 3 ? ['Spellbook_open'] : [])],
    hide: ['1H_Wand', 'Spellbook', 'Spellbook_open', 'Mage_Cape'],
    walk: 'Walking_A',
    attack: 'Spellcast_Shoot',
  });
}

export function createSkeletonRig(armoured = false) {
  return new KayKitRig('skeleton', {
    cls: 'skeleton',
    scale: armoured ? 0.80 : 0.74,
    tint: armoured ? '#d8e4ff' : '#ffffff',
    propR: 'crossbow',
    walk: 'Walking_A',
    attack: '1H_Ranged_Shoot',
  });
}

export function createVillagerRig(variant = 0) {
  const isMage = variant % 2 === 1;
  return new KayKitRig(isMage ? 'mage' : 'rogue', {
    cls: 'villager',
    scale: 0.68,
    tint: ['#ffe5b4', '#ffd0d8', '#c8f0d4', '#d4e4ff'][variant % 4],
    hide: isMage
      ? ['2H_Staff', '1H_Wand', 'Spellbook', 'Spellbook_open', 'Mage_Hat', 'Mage_Cape']
      : ['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'],
    initialAnim: 'Cheer',
  });
}

// ---------- Articulated Cartoon Monsters (Goblin, Troll, Ogre Warlord Boss) ----------
export class MonsterRig {
  constructor(kind, armoured = false) {
    this.kind = kind;
    this.armoured = armoured;
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.phase = Math.random() * 6.28;
    this.state = 'idle';
    this.atkT = 0;
    this.hitFlash = 0;
    this.dead = false;
    this.deathTimer = 0;
    this.enraged = false;
    this.mats = [];

    const mk = (geo, hex) => {
      const mat = new THREE.MeshLambertMaterial({ color: hex });
      this.mats.push(mat);
      return new THREE.Mesh(geo, mat);
    };

    if (kind === 'goblin') {
      const skin = armoured ? '#4e8a38' : '#63b545';
      const tunic = armoured ? '#5a6270' : '#7a4f2b';
      this.legL = mk(new THREE.BoxGeometry(0.16, 0.3, 0.18), skin);
      this.legL.position.set(-0.13, 0.15, 0);
      this.legR = mk(new THREE.BoxGeometry(0.16, 0.3, 0.18), skin);
      this.legR.position.set(0.13, 0.15, 0);
      this.body.add(this.legL, this.legR);

      this.torso = mk(new THREE.BoxGeometry(0.46, 0.44, 0.32), tunic);
      this.torso.position.y = 0.5;
      this.body.add(this.torso);

      this.head = new THREE.Group();
      this.head.position.y = 0.9;
      const skull = mk(new THREE.SphereGeometry(0.24, 8, 6), skin);
      this.head.add(skull);
      for (const s of [-1, 1]) {
        const ear = mk(new THREE.ConeGeometry(0.08, 0.28, 4), skin);
        ear.position.set(s * 0.26, 0.04, 0); ear.rotation.z = -s * 1.25;
        this.head.add(ear);
        const eye = mk(new THREE.BoxGeometry(0.06, 0.05, 0.04), '#ffe14a');
        eye.position.set(s * 0.09, 0.04, 0.21);
        this.head.add(eye);
      }
      if (armoured) {
        const helm = mk(new THREE.SphereGeometry(0.26, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), '#95a0b0');
        helm.position.y = 0.05;
        this.head.add(helm);
      }
      this.body.add(this.head);

      this.armL = new THREE.Group(); this.armL.position.set(-0.3, 0.64, 0);
      const aL = mk(new THREE.BoxGeometry(0.13, 0.36, 0.13), skin); aL.position.y = -0.14;
      this.armL.add(aL);
      this.armR = new THREE.Group(); this.armR.position.set(0.3, 0.64, 0);
      const aR = mk(new THREE.BoxGeometry(0.13, 0.36, 0.13), skin); aR.position.y = -0.14;
      const club = mk(new THREE.CylinderGeometry(0.07, 0.035, 0.55, 6), armoured ? '#95a0b0' : '#7b4f2c');
      club.rotation.x = Math.PI / 2; club.position.set(0, -0.26, 0.26);
      this.armR.add(aR, club);
      this.body.add(this.armL, this.armR);
    } else if (kind === 'troll') {
      const skin = armoured ? '#687a6a' : '#7e9980';
      const loin = armoured ? '#4a5260' : '#6e4a2b';
      this.legL = mk(new THREE.BoxGeometry(0.34, 0.58, 0.36), skin);
      this.legL.position.set(-0.28, 0.29, 0);
      this.legR = mk(new THREE.BoxGeometry(0.34, 0.58, 0.36), skin);
      this.legR.position.set(0.28, 0.29, 0);
      this.body.add(this.legL, this.legR);

      this.torso = mk(new THREE.BoxGeometry(1.06, 0.96, 0.72), skin);
      this.torso.position.y = 1.02;
      this.body.add(this.torso);
      const belt = mk(new THREE.BoxGeometry(1.1, 0.24, 0.76), loin);
      belt.position.y = 0.68;
      this.body.add(belt);
      if (armoured) {
        for (const s of [-1, 1]) {
          const pad = mk(new THREE.SphereGeometry(0.28, 7, 5), '#8c96a6');
          pad.position.set(s * 0.62, 1.38, 0);
          this.body.add(pad);
        }
      }

      this.head = new THREE.Group();
      this.head.position.set(0, 1.7, 0.08);
      const skull = mk(new THREE.SphereGeometry(0.36, 8, 6), skin);
      this.head.add(skull);
      for (const s of [-1, 1]) {
        const tusk = mk(new THREE.ConeGeometry(0.05, 0.22, 4), '#f3ebd0');
        tusk.position.set(s * 0.14, -0.08, 0.33); tusk.rotation.x = -0.3;
        this.head.add(tusk);
        const eye = mk(new THREE.BoxGeometry(0.07, 0.05, 0.04), '#ff6b4a');
        eye.position.set(s * 0.12, 0.06, 0.32);
        this.head.add(eye);
      }
      this.body.add(this.head);

      this.armL = new THREE.Group(); this.armL.position.set(-0.68, 1.32, 0);
      const aL = mk(new THREE.BoxGeometry(0.28, 0.85, 0.28), skin); aL.position.y = -0.36;
      this.armL.add(aL);
      this.armR = new THREE.Group(); this.armR.position.set(0.68, 1.32, 0);
      const aR = mk(new THREE.BoxGeometry(0.28, 0.85, 0.28), skin); aR.position.y = -0.36;
      const club = mk(new THREE.CylinderGeometry(0.18, 0.08, 1.35, 7), '#5c3c1e');
      club.rotation.x = Math.PI / 2; club.position.set(0, -0.68, 0.56);
      this.armR.add(aR, club);
      this.body.add(this.armL, this.armR);

    } else if (kind === 'wolf') {
      const fur = armoured ? '#4a525e' : '#6c7580';
      const belly = '#a8b0ba';
      this.torso = mk(new THREE.BoxGeometry(0.46, 0.36, 0.88), fur);
      this.torso.position.set(0, 0.44, 0);
      this.body.add(this.torso);
      const chest = mk(new THREE.BoxGeometry(0.42, 0.28, 0.40), belly);
      chest.position.set(0, 0.38, 0.22);
      this.body.add(chest);
      this.legL = mk(new THREE.BoxGeometry(0.11, 0.34, 0.11), fur); this.legL.position.set(-0.16, 0.17, 0.28);
      this.legR = mk(new THREE.BoxGeometry(0.11, 0.34, 0.11), fur); this.legR.position.set(0.16, 0.17, 0.28);
      const bL = mk(new THREE.BoxGeometry(0.11, 0.34, 0.11), fur); bL.position.set(-0.16, 0.17, -0.28);
      const bR = mk(new THREE.BoxGeometry(0.11, 0.34, 0.11), fur); bR.position.set(0.16, 0.17, -0.28);
      const tail = mk(new THREE.ConeGeometry(0.08, 0.42, 5), fur); tail.rotation.x = -0.85; tail.position.set(0, 0.56, -0.52);
      this.body.add(this.legL, this.legR, bL, bR, tail);
      this.head = new THREE.Group(); this.head.position.set(0, 0.62, 0.48);
      const skull = mk(new THREE.BoxGeometry(0.32, 0.28, 0.36), fur);
      const snout = mk(new THREE.BoxGeometry(0.18, 0.14, 0.26), belly); snout.position.set(0, -0.04, 0.24);
      this.head.add(skull, snout);
      for (const s of [-1, 1]) {
        const ear = mk(new THREE.ConeGeometry(0.07, 0.20, 4), fur); ear.position.set(s * 0.11, 0.20, -0.02);
        const eye = mk(new THREE.BoxGeometry(0.05, 0.05, 0.04), '#ffb833'); eye.position.set(s * 0.09, 0.04, 0.18);
        this.head.add(ear, eye);
      }
      this.body.add(this.head);
      this.armL = new THREE.Group(); this.armR = new THREE.Group();
    } else if (kind === 'wraith') {
      const cloak = new THREE.MeshLambertMaterial({ color: '#394f78', transparent: true, opacity: 0.78 });
      this.mats.push(cloak);
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.35, 7), cloak);
      robe.position.y = 0.92;
      this.body.add(robe);
      this.torso = robe;
      this.head = new THREE.Group(); this.head.position.y = 1.56;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), cloak);
      this.head.add(hood);
      for (const s of [-1, 1]) {
        const eye = mk(new THREE.BoxGeometry(0.07, 0.05, 0.05), '#66f7ff');
        eye.position.set(s * 0.09, 0.02, 0.24);
        this.head.add(eye);
      }
      this.body.add(this.head);
      this.legL = new THREE.Group(); this.legR = new THREE.Group();
      this.armL = new THREE.Group(); this.armR = new THREE.Group();
      this.armR.position.set(0.36, 1.12, 0);
      const shaft = mk(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 5), '#252936');
      shaft.rotation.x = Math.PI / 2; shaft.position.set(0, -0.1, 0.4);
      const blade = mk(new THREE.BoxGeometry(0.06, 0.48, 0.24), '#80f5ff');
      blade.position.set(0, 0.12, 0.95);
      this.armR.add(shaft, blade);
      this.body.add(this.armL, this.armR);

    } else {
      // Ogre Warlord Boss
      const skin = '#b84238';
      this.legL = mk(new THREE.BoxGeometry(0.56, 0.85, 0.56), skin);
      this.legL.position.set(-0.46, 0.42, 0);
      this.legR = mk(new THREE.BoxGeometry(0.56, 0.85, 0.56), skin);
      this.legR.position.set(0.46, 0.42, 0);
      this.body.add(this.legL, this.legR);

      this.torso = mk(new THREE.BoxGeometry(1.75, 1.5, 1.15), skin);
      this.torso.position.y = 1.55;
      this.body.add(this.torso);
      const plate = mk(new THREE.BoxGeometry(1.85, 0.44, 1.22), '#3c3e4a');
      plate.position.y = 1.05;
      this.body.add(plate);
      for (const s of [-1, 1]) {
        const pad = mk(new THREE.SphereGeometry(0.46, 8, 6), '#4a4d5c');
        pad.position.set(s * 1.02, 2.15, 0);
        this.body.add(pad);
        const spk = mk(new THREE.ConeGeometry(0.1, 0.45, 5), '#e2e6ef');
        spk.position.set(s * 1.08, 2.65, 0); spk.rotation.z = -s * 0.35;
        this.body.add(spk);
      }

      this.head = new THREE.Group();
      this.head.position.set(0, 2.65, 0.1);
      const skull = mk(new THREE.SphereGeometry(0.54, 9, 7), skin);
      this.head.add(skull);
      const crown = mk(new THREE.CylinderGeometry(0.46, 0.42, 0.34, 7), '#f2c94c');
      crown.position.y = 0.48;
      this.head.add(crown);
      for (const s of [-1, 1]) {
        const horn = mk(new THREE.ConeGeometry(0.1, 0.55, 5), '#f5ebd2');
        horn.position.set(s * 0.48, 0.35, 0); horn.rotation.z = -s * 0.85;
        this.head.add(horn);
        const eye = mk(new THREE.BoxGeometry(0.12, 0.08, 0.06), '#fff04a');
        eye.position.set(s * 0.18, 0.08, 0.48);
        this.head.add(eye);
      }
      this.body.add(this.head);

      this.armL = new THREE.Group(); this.armL.position.set(-1.12, 2.0, 0);
      const aL = mk(new THREE.BoxGeometry(0.46, 1.25, 0.46), skin); aL.position.y = -0.52;
      this.armL.add(aL);
      this.armR = new THREE.Group(); this.armR.position.set(1.12, 2.0, 0);
      const aR = mk(new THREE.BoxGeometry(0.46, 1.25, 0.46), skin); aR.position.y = -0.52;
      const axeShaft = mk(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 6), '#52341c');
      axeShaft.rotation.x = Math.PI / 2; axeShaft.position.set(0, -1.0, 0.85);
      const axeHead = mk(new THREE.BoxGeometry(0.14, 0.95, 0.65), '#dde4ee');
      axeHead.position.set(0, -1.0, 1.78);
      this.armR.add(aR, axeShaft, axeHead);
      this.body.add(this.armL, this.armR);
    }
  }

  setState(state) { if (!this.dead) this.state = state; }
  triggerAttack() { if (!this.dead) this.atkT = 1; }
  triggerHit() { if (!this.dead) this.hitFlash = 1; }
  triggerDeath() { if (!this.dead) { this.dead = true; this.deathTimer = 0; } }

  update(dt, speedMul = 1, t = 0) {
    if (this.dead) {
      this.deathTimer += dt;
      const p = Math.min(1, this.deathTimer / 0.35);
      this.body.rotation.x = -p * (Math.PI / 2);
      this.body.position.y = -p * 0.15;
      return;
    }
    this.atkT = Math.max(0, this.atkT - dt * 3.8 * speedMul);
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 5.5);
    }
    for (const m of this.mats) {
      if (this.hitFlash > 0) m.emissive.setRGB(this.hitFlash * 0.8, this.hitFlash * 0.15, this.hitFlash * 0.15);
      else if (this.enraged) m.emissive.setRGB(0.35 + Math.sin(t * 9) * 0.12, 0.04, 0.02);
      else m.emissive.setRGB(0, 0, 0);
    }

    const rate = this.state === 'walk' ? 9 : 4.2;
    const w = Math.sin(t * rate + this.phase);
    this.body.position.y = Math.abs(w) * (this.state === 'walk' ? 0.12 : 0.05);
    this.legL.rotation.x = w * (this.state === 'walk' ? 0.65 : 0.08);
    this.legR.rotation.x = -w * (this.state === 'walk' ? 0.65 : 0.08);
    this.head.rotation.z = Math.sin(t * 2.5 + this.phase) * 0.08;

    if (this.atkT > 0) {
      // Dramatic overhead smash!
      const swing = Math.sin(this.atkT * Math.PI);
      this.armR.rotation.x = -2.2 * swing;
      this.armL.rotation.x = 0.6 * swing;
      this.body.rotation.x = 0.25 * swing;
    } else {
      this.armR.rotation.x = -w * 0.35;
      this.armL.rotation.x = w * 0.35;
      this.body.rotation.x = 0;
    }
  }

  dispose() {
    for (const m of this.mats) m.dispose();
  }
}

export function createMonsterRig(kind, armoured = false, eliteColor = null) {
  const rig = _createMonsterRigInner(kind, armoured);
  // v1.1 Knighthood scale: monsters loom larger in the low over-the-shoulder fight view
  const isBoss = kind.startsWith('boss_') || kind === 'ogre';
  const loomScale = isBoss ? 1.36 : kind === 'troll' ? 1.28 : 1.22;
  rig.root.scale.setScalar(loomScale);
  if (eliteColor) {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.88, 18),
      new THREE.MeshBasicMaterial({ color: eliteColor, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.05;
    rig.root.add(aura);
    rig.eliteAura = aura;
  }
  return rig;
}
function _createMonsterRigInner(kind, armoured = false) {
  if (kind === 'skeleton') return createSkeletonRig(armoured);
  if (kind === 'bandit') {
    return new KayKitRig('rogue', {
      cls: 'bandit', scale: 0.74, tint: '#7a4545', ring: '#d94040',
      show: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
      hide: ['1H_Crossbow', '2H_Crossbow', 'Throwable'],
      walk: 'Running_A', attack: 'Dualwield_Melee_Attack_Chop',
    });
  }
  if (kind === 'cultist') {
    return new KayKitRig('mage', {
      cls: 'cultist', scale: 0.76, tint: '#6e4599', ring: '#a64dff',
      show: ['2H_Staff', 'Mage_Hat', 'Mage_Cape'],
      hide: ['1H_Wand', 'Spellbook', 'Spellbook_open'],
      walk: 'Walking_A', attack: 'Spellcast_Shoot',
    });
  }
  if (kind === 'boss_witch') {
    return new KayKitRig('mage', {
      cls: 'boss_witch', scale: 1.65, tint: '#68e39e', ring: '#42f59b',
      show: ['2H_Staff', 'Mage_Hat', 'Mage_Cape', 'Spellbook_open'],
      hide: ['1H_Wand', 'Spellbook'],
      walk: 'Walking_A', attack: 'Spellcast_Shoot',
    });
  }
  if (kind === 'boss_boneking') {
    return new KayKitRig('skeleton', {
      cls: 'boss_boneking', scale: 1.75, tint: '#f7e6c4', ring: '#ffd24a',
      crown: true, propR: 'halberd',
      walk: 'Walking_A', attack: '2H_Melee_Attack_Chop',
    });
  }
  return new MonsterRig(kind, armoured);
}
