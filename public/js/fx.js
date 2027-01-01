// Crown Crew v0.4: Impact juice (sparks, cartoon bonk rings, hit-stop, screen shake, boss slow-mo)
// and pooled weather/atmosphere particles (dust puffs, drifting leaves, fireflies, rain/snow).
import * as THREE from '../vendor/three.module.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _e = new THREE.Euler();

export function createFX(scene) {
  // ---------- Impact sparks (instanced shards) ----------
  const MAX_SPARKS = 64;
  const sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparkMesh.frustumCulled = false;
  sparkMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SPARKS * 3).fill(1), 3);
  sparkMesh.count = 0;
  scene.add(sparkMesh);
  const sparks = [];

  // ---------- Cartoon "bonk" impact rings ----------
  const MAX_BONKS = 18;
  const bonkGeo = new THREE.RingGeometry(0.28, 0.52, 12);
  const bonkMat = new THREE.MeshBasicMaterial({ color: '#fff4a3', side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false });
  const bonkMesh = new THREE.InstancedMesh(bonkGeo, bonkMat, MAX_BONKS);
  bonkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bonkMesh.frustumCulled = false;
  bonkMesh.count = 0;
  scene.add(bonkMesh);
  const bonks = [];

  // ---------- v1.1 White sword swoosh trails (instanced crescent arcs) ----------
  const MAX_SLASH = 24;
  const slashGeo = new THREE.RingGeometry(0.42, 0.96, 14, 1, -0.3, Math.PI * 1.18);
  const slashMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false });
  const slashMesh = new THREE.InstancedMesh(slashGeo, slashMat, MAX_SLASH);
  slashMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  slashMesh.frustumCulled = false;
  slashMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SLASH * 3).fill(1), 3);
  slashMesh.count = 0;
  scene.add(slashMesh);
  const slashes = [];

  // ---------- Footstep dust puffs ----------
  const MAX_DUST = 48;
  const dustGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const dustMat = new THREE.MeshLambertMaterial({ color: '#e8d8ba', transparent: true, opacity: 0.65, depthWrite: false });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, MAX_DUST);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dustMesh.frustumCulled = false;
  dustMesh.count = 0;
  scene.add(dustMesh);
  const dusts = [];

  // ---------- Weather particles: leaves, fireflies, rain/snow ----------
  const MAX_LEAVES = 48;
  const leafGeo = new THREE.PlaneGeometry(0.26, 0.16);
  const leafMat = new THREE.MeshBasicMaterial({ color: '#78cf48', side: THREE.DoubleSide });
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, MAX_LEAVES);
  leafMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leafMesh.frustumCulled = false;
  leafMesh.count = 0;
  scene.add(leafMesh);
  const leaves = Array.from({ length: MAX_LEAVES }, () => ({
    ox: (Math.random() - 0.5) * 18,
    y: 1 + Math.random() * 8,
    oz: -Math.random() * 32 + 4,
    ph: Math.random() * 6.28,
    spd: 0.6 + Math.random() * 0.9,
  }));

  const MAX_FLIES = 42;
  const flyGeo = new THREE.OctahedronGeometry(0.11, 0);
  const flyMat = new THREE.MeshBasicMaterial({ color: '#e8ff6b' });
  const flyMesh = new THREE.InstancedMesh(flyGeo, flyMat, MAX_FLIES);
  flyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flyMesh.frustumCulled = false;
  flyMesh.count = 0;
  scene.add(flyMesh);
  const flies = Array.from({ length: MAX_FLIES }, () => ({
    ox: (Math.random() - 0.5) * 13,
    y: 0.6 + Math.random() * 4.5,
    oz: -Math.random() * 30 + 2,
    ph: Math.random() * 6.28,
    spd: 0.8 + Math.random() * 1.1,
  }));

  const MAX_RAIN = 64;
  const rainGeo = new THREE.BoxGeometry(0.035, 0.65, 0.035);
  const rainMat = new THREE.MeshBasicMaterial({ color: '#cce6ff', transparent: true, opacity: 0.55, depthWrite: false });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
  rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rainMesh.frustumCulled = false;
  rainMesh.count = 0;
  scene.add(rainMesh);
  const drops = Array.from({ length: MAX_RAIN }, () => ({
    ox: (Math.random() - 0.5) * 18,
    y: Math.random() * 11,
    oz: -Math.random() * 28 + 4,
    spd: 9 + Math.random() * 5,
  }));


  // ---------- Ranged projectiles (arrows, fireballs, ice shards, arcane bolts) ----------
  const MAX_PROJS = 36;
  const projGeo = new THREE.ConeGeometry(0.14, 0.72, 5);
  projGeo.rotateX(-Math.PI / 2);
  const projMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const projMesh = new THREE.InstancedMesh(projGeo, projMat, MAX_PROJS);
  projMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  projMesh.frustumCulled = false;
  projMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PROJS * 3).fill(1), 3);
  projMesh.count = 0;
  scene.add(projMesh);
  const projs = [];
  const PROJ_COLS = { arrow: '#f5e6c8', fire: '#ff6b2b', ice: '#70e4ff', bolt: '#c580ff' };

  function spawnProjectile(fx, fy, fz, tx, ty, tz, kind = 'arrow') {
    if (projs.length >= MAX_PROJS) projs.shift();
    const col = new THREE.Color(PROJ_COLS[kind] || '#ffffff');
    projs.push({ fx, fy, fz, tx, ty, tz, t: 0, dur: 0.22, kind, r: col.r, g: col.g, b: col.b });
  }

  // Screen shake, hit-stop, boss slow-mo
  let shake = 0;
  let hitStop = 0;
  let slowMo = 0;

  function addShake(amt) { shake = Math.min(0.45, Math.max(shake, amt)); }
  function triggerHitStop(sec) { hitStop = Math.max(hitStop, Math.min(0.075, sec)); }
  function triggerBossSlowMo() { slowMo = 0.72; addShake(0.38); }

  function spawnSparks(x, y, z, hex = '#ffe066', count = 6) {
    const col = new THREE.Color(hex);
    for (let i = 0; i < count; i++) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      const ang = Math.random() * 6.28;
      const spd = 2.5 + Math.random() * 4.2;
      sparks.push({
        x, y, z,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 3.8,
        vz: Math.sin(ang) * spd,
        t: 0, dur: 0.26 + Math.random() * 0.16,
        r: col.r, g: col.g, b: col.b,
      });
    }
  }

  function spawnSlash(x, y, z, hex = '#ffffff', scale = 1.15) {
    if (slashes.length >= MAX_SLASH) slashes.shift();
    const col = new THREE.Color(hex);
    slashes.push({
      x, y, z, scale,
      tilt: (Math.random() - 0.5) * 0.9,
      spin: (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.6),
      a0: (Math.random() - 0.5) * 0.8,
      t: 0, dur: 0.22,
      r: col.r, g: col.g, b: col.b,
    });
  }

  function spawnSkillBurst(x, y, z, colorHex = '#ffd84d') {
    // Bold Knighthood-style golden spark eruption + class colour accent
    spawnSparks(x, y + 0.25, z, '#ffd84d', 16);
    spawnSparks(x, y + 0.4, z, '#fff8c4', 10);
    spawnSparks(x, y + 0.1, z, colorHex, 8);
    spawnBonk(x, y + 0.2, z, true);
    spawnSlash(x, y + 0.25, z, '#ffe678', 1.45);
  }

  function spawnBonk(x, y, z, big = false) {
    if (bonks.length >= MAX_BONKS) bonks.shift();
    bonks.push({ x, y, z, t: 0, dur: big ? 0.26 : 0.18, maxS: big ? 2.4 : 1.5 });
  }

  function spawnDust(x, z) {
    if (dusts.length >= MAX_DUST) dusts.shift();
    dusts.push({
      x: x + (Math.random() - 0.5) * 0.35,
      y: 0.12,
      z: z + 0.15,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 0.7 + Math.random() * 0.5,
      vz: 0.8 + Math.random() * 0.7,
      t: 0, dur: 0.38 + Math.random() * 0.16,
    });
  }

  function stepTimers(rawDt) {
    if (shake > 0) shake = Math.max(0, shake - rawDt * 2.6);
    if (hitStop > 0) {
      hitStop = Math.max(0, hitStop - rawDt);
      return 0; // brief freeze frame
    }
    if (slowMo > 0) {
      slowMo = Math.max(0, slowMo - rawDt);
      return rawDt * 0.32;
    }
    return rawDt;
  }

  function getShakeOffset(t) {
    if (shake <= 0.001) return [0, 0];
    const amp = shake * shake * 1.1;
    return [Math.sin(t * 65) * amp, Math.cos(t * 78) * amp * 0.7];
  }

  function update(dt, t, centerX, centerZ, biomeIdx, camera) {

    // Projectiles
    let pc = 0;
    for (let i = projs.length - 1; i >= 0; i--) {
      const pr = projs[i];
      pr.t += dt;
      if (pr.t >= pr.dur) { projs.splice(i, 1); continue; }
      const u = pr.t / pr.dur;
      const px = pr.fx + (pr.tx - pr.fx) * u;
      const py = pr.fy + (pr.ty - pr.fy) * u + Math.sin(u * Math.PI) * 0.85;
      const pz = pr.fz + (pr.tz - pr.fz) * u;
      const ang = Math.atan2(pr.tx - pr.fx, pr.tz - pr.fz);
      _p.set(px, py, pz);
      _e.set(0, ang, 0);
      _q.setFromEuler(_e);
      const sc = pr.kind === 'arrow' ? [0.6, 0.6, 1.3] : [1.35, 1.35, 1.35];
      _s.set(sc[0], sc[1], sc[2]);
      _m.compose(_p, _q, _s);
      projMesh.setMatrixAt(pc, _m);
      projMesh.instanceColor.setXYZ(pc, pr.r, pr.g, pr.b);
      pc++;
    }
    projMesh.count = pc;
    projMesh.instanceMatrix.needsUpdate = true;
    projMesh.instanceColor.needsUpdate = true;

    // Sparks
    let sc = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.t += dt;
      if (p.t >= p.dur) { sparks.splice(i, 1); continue; }
      p.vy -= 14 * dt;
      p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt;
      const s = 1 - p.t / p.dur;
      _p.set(p.x, p.y, p.z);
      _e.set(p.t * 10, p.t * 14, 0);
      _q.setFromEuler(_e);
      _s.setScalar(s);
      _m.compose(_p, _q, _s);
      sparkMesh.setMatrixAt(sc, _m);
      sparkMesh.instanceColor.setXYZ(sc, p.r, p.g, p.b);
      sc++;
    }
    sparkMesh.count = sc;
    sparkMesh.instanceMatrix.needsUpdate = true;
    sparkMesh.instanceColor.needsUpdate = true;

    // Bonk rings (billboard toward camera)
    let bc = 0;
    for (let i = bonks.length - 1; i >= 0; i--) {
      const b = bonks[i];
      b.t += dt;
      if (b.t >= b.dur) { bonks.splice(i, 1); continue; }
      const prog = b.t / b.dur;
      const s = 0.4 + prog * b.maxS;
      _p.set(b.x, b.y, b.z);
      _q.copy(camera.quaternion);
      _s.setScalar(s * (1 - prog * 0.35));
      _m.compose(_p, _q, _s);
      bonkMesh.setMatrixAt(bc++, _m);
    }
    bonkMesh.count = bc;
    bonkMesh.instanceMatrix.needsUpdate = true;

    // White sword swoosh trails
    let slc = 0;
    for (let i = slashes.length - 1; i >= 0; i--) {
      const sl = slashes[i];
      sl.t += dt;
      if (sl.t >= sl.dur) { slashes.splice(i, 1); continue; }
      const prog = sl.t / sl.dur;
      const sc = sl.scale * (0.65 + prog * 0.75) * (1 - prog * 0.45);
      _p.set(sl.x, sl.y, sl.z);
      _e.set(0.35 + sl.tilt * 0.4, sl.a0 + prog * sl.spin * 1.4, sl.tilt + prog * sl.spin * 2.2);
      _q.setFromEuler(_e);
      _s.set(sc, sc, sc);
      _m.compose(_p, _q, _s);
      slashMesh.setMatrixAt(slc, _m);
      slashMesh.instanceColor.setXYZ(slc, sl.r, sl.g, sl.b);
      slc++;
    }
    slashMesh.count = slc;
    slashMesh.instanceMatrix.needsUpdate = true;
    slashMesh.instanceColor.needsUpdate = true;

    // Dust puffs
    let dc = 0;
    for (let i = dusts.length - 1; i >= 0; i--) {
      const d = dusts[i];
      d.t += dt;
      if (d.t >= d.dur) { dusts.splice(i, 1); continue; }
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const prog = d.t / d.dur;
      const s = (0.5 + prog * 1.1) * (1 - prog);
      _p.set(d.x, d.y, d.z);
      _q.identity();
      _s.setScalar(Math.max(0.01, s));
      _m.compose(_p, _q, _s);
      dustMesh.setMatrixAt(dc++, _m);
    }
    dustMesh.count = dc;
    dustMesh.instanceMatrix.needsUpdate = true;

    // Biome weather
    const b = biomeIdx % 5;
    // Leaves in Meadow (0) and Dusk (2)
    if (b === 0 || b === 2) {
      leafMat.color.set(b === 0 ? '#78cf48' : '#e89b3c');
      let lc = 0;
      for (const l of leaves) {
        l.y -= l.spd * dt;
        if (l.y < 0.2) { l.y = 7 + Math.random() * 3; l.ox = (Math.random() - 0.5) * 18; }
        const lx = centerX + l.ox + Math.sin(t * 1.8 + l.ph) * 1.1;
        const lz = centerZ + l.oz;
        _p.set(lx, l.y, lz);
        _e.set(t * 2 + l.ph, t * 2.5, Math.sin(t * 3 + l.ph));
        _q.setFromEuler(_e);
        _s.setScalar(1);
        _m.compose(_p, _q, _s);
        leafMesh.setMatrixAt(lc++, _m);
      }
      leafMesh.count = lc;
      leafMesh.instanceMatrix.needsUpdate = true;
    } else {
      leafMesh.count = 0;
    }

    // Fireflies in Dark Forest (1) and Haunted Woods (3)
    if (b === 1 || b === 3) {
      flyMat.color.set(b === 1 ? '#e8ff6b' : '#c78cff');
      let fc = 0;
      for (const f of flies) {
        const fx = centerX + f.ox + Math.sin(t * f.spd + f.ph) * 1.3;
        const fy = f.y + Math.cos(t * 1.4 + f.ph) * 0.45;
        const fz = centerZ + f.oz;
        const pulse = 0.55 + Math.max(0, Math.sin(t * 4.5 + f.ph)) * 0.9;
        _p.set(fx, fy, fz);
        _q.identity();
        _s.setScalar(pulse);
        _m.compose(_p, _q, _s);
        flyMesh.setMatrixAt(fc++, _m);
      }
      flyMesh.count = fc;
      flyMesh.instanceMatrix.needsUpdate = true;
    } else {
      flyMesh.count = 0;
    }

    // Light rain in Haunted Woods (3) and snow flurries in Frozen Highlands (4)
    if (b === 3 || b === 4) {
      const snow = b === 4;
      rainMat.color.set(snow ? '#ffffff' : '#b8d8ff');
      let rc = 0;
      for (const r of drops) {
        r.y -= (snow ? r.spd * 0.28 : r.spd) * dt;
        if (r.y < 0.1) { r.y = 9 + Math.random() * 4; r.ox = (Math.random() - 0.5) * 18; }
        const rx = centerX + r.ox + (snow ? Math.sin(t * 2 + r.oz) * 0.8 : 0);
        _p.set(rx, r.y, centerZ + r.oz);
        _e.set(0, 0, snow ? 0 : 0.12);
        _q.setFromEuler(_e);
        _s.set(snow ? 3.2 : 1, snow ? 0.22 : 1, snow ? 3.2 : 1);
        _m.compose(_p, _q, _s);
        rainMesh.setMatrixAt(rc++, _m);
      }
      rainMesh.count = rc;
      rainMesh.instanceMatrix.needsUpdate = true;
    } else {
      rainMesh.count = 0;
    }
  }

  return { spawnSparks, spawnBonk, spawnSlash, spawnSkillBurst, spawnDust, spawnProjectile, addShake, triggerHitStop, triggerBossSlowMo, stepTimers, getShakeOffset, update };
}
