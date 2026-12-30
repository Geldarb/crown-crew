// Crown Crew v0.4: CC0 Music + Web Audio SFX & Biome Ambience
// Music: "Medieval: Minstrel Dance" by RandomMind (CC0, OpenGameArt)
//        "RPG Battle Theme II" by CleytonKauffman (CC0, OpenGameArt)

export function createAudio(getSave) {
  let ctx = null;
  let unlocked = false;
  let musicMode = 'travel'; // 'travel' | 'battle' | 'none'
  let ambTimer = 1.5;
  let crackleTimer = 0.4;

  const travelEl = new Audio('assets/audio/music_travel.mp3');
  travelEl.loop = true;
  travelEl.preload = 'auto';
  travelEl.volume = 0;

  const battleEl = new Audio('assets/audio/music_battle.mp3');
  battleEl.loop = true;
  battleEl.preload = 'auto';
  battleEl.volume = 0;

  let curTravelVol = 0;
  let curBattleVol = 0;

  function masterVol() {
    const s = getSave();
    if (s.muted) return 0;
    return typeof s.volume === 'number' ? Math.max(0, Math.min(1, s.volume)) : 0.7;
  }

  function ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function unlock() {
    if (!unlocked) unlocked = true;
    ensureCtx();
    const mv = masterVol();
    if (mv > 0) {
      if (musicMode === 'travel' && travelEl.paused) travelEl.play().catch(() => {});
      if (musicMode === 'battle' && battleEl.paused) battleEl.play().catch(() => {});
    }
  }

  function setMusicMode(next) {
    if (musicMode === next) return;
    musicMode = next;
    if (!unlocked) return;
    if (masterVol() > 0) {
      if (next === 'travel' && travelEl.paused) travelEl.play().catch(() => {});
      if (next === 'battle' && battleEl.paused) battleEl.play().catch(() => {});
    }
  }

  function syncMute() {
    const mv = masterVol();
    if (mv <= 0) {
      travelEl.volume = 0; battleEl.volume = 0;
      if (!travelEl.paused) travelEl.pause();
      if (!battleEl.paused) battleEl.pause();
    } else if (unlocked) {
      if (musicMode === 'travel' && travelEl.paused) travelEl.play().catch(() => {});
      if (musicMode === 'battle' && battleEl.paused) battleEl.play().catch(() => {});
    }
  }

  function update(dt, biomeIdx, hasTorches, active) {
    const mv = masterVol();
    const targetT = (unlocked && mv > 0 && musicMode === 'travel') ? mv * 0.28 : 0;
    const targetB = (unlocked && mv > 0 && musicMode === 'battle') ? mv * 0.30 : 0;
    const k = 1 - Math.exp(-Math.min(0.1, dt) * 4.5);
    curTravelVol += (targetT - curTravelVol) * k;
    curBattleVol += (targetB - curBattleVol) * k;
    travelEl.volume = Math.max(0, Math.min(1, curTravelVol));
    battleEl.volume = Math.max(0, Math.min(1, curBattleVol));
    if (curTravelVol < 0.005 && targetT === 0 && !travelEl.paused) travelEl.pause();
    if (curBattleVol < 0.005 && targetB === 0 && !battleEl.paused) battleEl.pause();

    if (!active || !unlocked || mv <= 0) return;

    // Biome ambience: birdsong in meadow/dusk, forest chirps/wind in dark/haunted, torch crackle
    ambTimer -= dt;
    if (ambTimer <= 0) {
      const b = biomeIdx % 5;
      if (b === 0 || b === 2) {
        birdsong();
        ambTimer = 2.4 + Math.random() * 3.4;
      } else if (b === 1 || b === 3) {
        forestCricket();
        ambTimer = 2.0 + Math.random() * 3.0;
      } else {
        windGust();
        ambTimer = 3.5 + Math.random() * 3.5;
      }
    }
    if (hasTorches) {
      crackleTimer -= dt;
      if (crackleTimer <= 0) {
        torchCrackle();
        crackleTimer = 0.35 + Math.random() * 0.65;
      }
    }
  }

  function tone(freq, dur, type = 'triangle', gainVal = 0.14, slide = 0, delay = 0) {
    const mv = masterVol();
    if (mv <= 0) return;
    const c = ensureCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal * mv, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch {}
  }

  function noise(dur, freq, q, gainVal, delay = 0) {
    const mv = masterVol();
    if (mv <= 0) return;
    const c = ensureCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const len = Math.max(128, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
      const src = c.createBufferSource(); src.buffer = buf;
      const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq, t0); flt.Q.setValueAtTime(q, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(gainVal * mv, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(c.destination);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch {}
  }

  function birdsong() {
    const base = 1800 + Math.random() * 900;
    tone(base, 0.08, 'sine', 0.045, 450, 0);
    tone(base + 380, 0.11, 'sine', 0.04, -320, 0.09);
    if (Math.random() < 0.5) tone(base + 180, 0.07, 'sine', 0.035, 300, 0.22);
  }

  function forestCricket() {
    const base = 3100 + Math.random() * 500;
    tone(base, 0.04, 'sine', 0.022, 0, 0);
    tone(base, 0.04, 'sine', 0.022, 0, 0.06);
    tone(base, 0.04, 'sine', 0.018, 0, 0.12);
  }

  function windGust() {
    noise(0.55, 420 + Math.random() * 200, 1.2, 0.04);
  }

  function torchCrackle() {
    noise(0.035, 2200 + Math.random() * 1400, 3.0, 0.035);
  }

  function footstep(hasArmour = false) {
    noise(0.055, 240 + Math.random() * 90, 1.4, 0.07);
    if (hasArmour) {
      tone(1150 + Math.random() * 350, 0.045, 'triangle', 0.028, -220, 0.01);
    }
  }

  function horn() {
    // Deep medieval war horn
    const mv = masterVol();
    if (mv <= 0) return;
    const c = ensureCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime;
      const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(520, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.16 * mv, t0 + 0.09);
      g.gain.setValueAtTime(0.14 * mv, t0 + 0.48);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
      flt.connect(g); g.connect(c.destination);
      for (const [f, det] of [[146.8, 0], [220.0, 4], [293.6, -3]]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * 0.92, t0);
        o.frequency.linearRampToValueAtTime(f, t0 + 0.08);
        o.detune.setValueAtTime(det, t0);
        o.connect(flt);
        o.start(t0); o.stop(t0 + 0.88);
      }
    } catch {}
  }

  return {
    unlock,
    skill: () => { tone(523.3, 0.08, 'triangle', 0.14, 160, 0); tone(784.0, 0.10, 'triangle', 0.15, 220, 0.06); tone(1046.5, 0.16, 'sine', 0.14, 0, 0.12); noise(0.10, 1800, 1.5, 0.06); },
    revive: () => { tone(440, 0.12, 'sine', 0.14, 0, 0); tone(554.4, 0.14, 'sine', 0.14, 0, 0.09); tone(659.3, 0.16, 'triangle', 0.15, 0, 0.18); tone(880, 0.24, 'sine', 0.16, 0, 0.28); },
    setMusicMode,
    syncMute,
    update,
    footstep,
    horn,
    click() { tone(620, 0.045, 'triangle', 0.07, 120); },
    swing() { noise(0.07, 900, 1.5, 0.09); tone(280 + Math.random() * 80, 0.07, 'triangle', 0.09, -110); },
    arrow() { noise(0.06, 1800, 2.2, 0.08); tone(520, 0.06, 'triangle', 0.07, -180); },
    spell(kind = 'fire') { tone(kind === 'ice' ? 880 : kind === 'bolt' ? 660 : 340, 0.12, kind === 'bolt' ? 'sawtooth' : 'sine', 0.09, kind === 'ice' ? 280 : -140); },
    bonk(big = false) {
      tone(big ? 160 : 230, big ? 0.14 : 0.09, 'sine', big ? 0.20 : 0.13, big ? -95 : -110);
      noise(0.06, big ? 550 : 950, 1.8, big ? 0.14 : 0.08);
    },
    hit(big = false) {
      tone(big ? 115 : 155, big ? 0.15 : 0.1, 'sawtooth', big ? 0.16 : 0.11, -70);
      if (big) noise(0.08, 380, 1.2, 0.14);
    },
    death() { tone(185, 0.18, 'triangle', 0.12, -130); noise(0.1, 300, 1.2, 0.09, 0.03); },
    card() { tone(540, 0.1, 'triangle', 0.13, 180); tone(760, 0.12, 'triangle', 0.1, 140, 0.06); },
    stall() { tone(440, 0.09, 'sine', 0.13, 220); tone(660, 0.12, 'sine', 0.11, 200, 0.06); },
    win() { tone(523, 0.11, 'triangle', 0.14, 0, 0); tone(659, 0.11, 'triangle', 0.14, 0, 0.07); tone(784, 0.2, 'triangle', 0.15, 0, 0.15); },
    lose() { tone(280, 0.18, 'sawtooth', 0.12, -120, 0); tone(180, 0.3, 'sawtooth', 0.12, -80, 0.15); },
    boss() { horn(); tone(92, 0.45, 'sawtooth', 0.15, -24, 0.05); },
    coin() { tone(920, 0.07, 'sine', 0.1, 320); },
    buy() { tone(600, 0.09, 'triangle', 0.13, 300); tone(900, 0.11, 'triangle', 0.11, 200, 0.06); },
    get status() { return { unlocked, musicMode, travelReady: travelEl.readyState, battleReady: battleEl.readyState }; },
  };
}
