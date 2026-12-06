'use strict';
/* =========================================================
   audio.js — all sound effects and music are SYNTHESISED with the
   Web Audio API, so the game needs no audio files at all.
   Every city gets its own procedurally generated tune (dhol-style
   drums, tanpura-like drone, sitar-ish plucked lead).
   ========================================================= */

const Sound = (() => {
  let ctx = null, master, sfxBus, musicBus, leadBus, noiseBuf;
  let seqTimer = null, song = null, step = 0, nextTime = 0, currentCity = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.3; musicBus.connect(master);
      // lead instrument goes through a little echo for space
      leadBus = ctx.createGain(); leadBus.connect(musicBus);
      const delay = ctx.createDelay(1); delay.delayTime.value = 0.3;
      const fb = ctx.createGain(); fb.gain.value = 0.28;
      const wet = ctx.createGain(); wet.gain.value = 0.35;
      leadBus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(musicBus);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  /* ---------- building blocks ---------- */
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(type, f0, f1, dur, vol, t, bus) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.005, vol, dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, t, bus, type = 'lowpass', f0 = 1000, f1 = null, q = 1) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, 0.005, vol, dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function pluck(freq, t, dur, vol, bus) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square';
    o1.frequency.value = freq; o2.frequency.value = freq * 1.005;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(500, t + dur);
    const g = ctx.createGain(); env(g, t, 0.004, vol, dur);
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(bus);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- sound effects ---------- */
  const SFX = {
    coin(t) { osc('square', 1318, null, 0.07, 0.08, t); osc('square', 1975, null, 0.14, 0.08, t + 0.055); },
    jump(t) { osc('square', 280, 760, 0.18, 0.12, t); noise(0.12, 0.08, t, null, 'highpass', 3000); },
    roll(t) { noise(0.3, 0.3, t, null, 'bandpass', 2500, 300, 2); },
    lane(t) { noise(0.09, 0.1, t, null, 'bandpass', 1800, 4000, 3); },
    land(t) { noise(0.12, 0.25, t, null, 'lowpass', 500); osc('sine', 120, 60, 0.12, 0.25, t); },
    crash(t) { noise(0.7, 0.8, t, null, 'lowpass', 2500, 80); osc('sawtooth', 160, 35, 0.6, 0.35, t); osc('square', 90, 40, 0.4, 0.2, t + 0.05); },
    stumble(t) { osc('sawtooth', 260, 120, 0.18, 0.18, t); noise(0.15, 0.3, t, null, 'lowpass', 900); },
    power(t) { [523, 659, 784, 1046, 1318].forEach((f, i) => osc('triangle', f, null, 0.16, 0.18, t + i * 0.05)); },
    level(t) { [392, 523, 659, 784, 1046].forEach((f, i) => osc('square', f, null, 0.22, 0.1, t + i * 0.08)); osc('triangle', 1046, null, 0.6, 0.15, t + 0.4); },
    click(t) { osc('square', 900, 700, 0.05, 0.08, t); },
    buy(t) { [880, 1175, 1568].forEach((f, i) => osc('square', f, null, 0.1, 0.09, t + i * 0.06)); },
    error(t) { osc('square', 220, 160, 0.22, 0.12, t); },
    board(t) { osc('sawtooth', 200, 900, 0.35, 0.12, t); noise(0.35, 0.15, t, null, 'bandpass', 600, 3000, 4); },
    boardBreak(t) { noise(0.4, 0.5, t, null, 'highpass', 4000, 800); osc('square', 600, 100, 0.3, 0.12, t); },
    jet(t) { noise(0.8, 0.35, t, null, 'lowpass', 300, 2500); osc('sawtooth', 80, 300, 0.8, 0.12, t); },
    horn(t) { osc('sawtooth', 311, null, 0.7, 0.07, t); osc('sawtooth', 392, null, 0.7, 0.07, t); osc('sawtooth', 311, null, 0.5, 0.06, t + 0.8); osc('sawtooth', 392, null, 0.5, 0.06, t + 0.8); },
    beep(t) { osc('square', 660, null, 0.12, 0.1, t); },
    go(t) { osc('square', 1320, null, 0.3, 0.1, t); },
  };

  /* ---------- procedural music ---------- */
  function buildSong(cfg) {
    const rnd = mulberry32(cfg.seed);
    const steps = 64; // 4 bars of 16 sixteenth notes
    const mel = new Array(steps).fill(null);
    const sc = cfg.scale;
    let idx = sc.length; // start in the middle of 2 octaves
    for (let s = 0; s < steps; s++) {
      const strong = s % 4 === 0;
      if (s === 0 || rnd() < (strong ? 0.75 : cfg.density)) {
        idx = U.clamp(idx + Math.floor(rnd() * 5) - 2, 0, sc.length * 2 - 1);
        const oct = Math.floor(idx / sc.length);
        mel[s] = cfg.root + 12 + oct * 12 + sc[idx % sc.length];
      }
    }
    // repeat bar 1 in bar 3 so the tune is catchy
    for (let s = 0; s < 16; s++) mel[32 + s] = mel[s];
    const bassPat = rnd() < 0.5 ? [0, 6, 8, 14] : [0, 3, 8, 11];
    const dhol = [];
    for (let s = 0; s < 16; s++) dhol.push(rnd() < 0.3);
    return { bpm: cfg.bpm, root: cfg.root, prog: cfg.prog, mel, bassPat, dhol, style: cfg.style };
  }

  function scheduleStep(s, t) {
    const sp = song, beat = 60 / sp.bpm, st = beat / 4;
    const bar = Math.floor(s / 16), b = s % 16;
    const rootNote = sp.root + sp.prog[bar % sp.prog.length];
    // drone (tanpura-like) every bar
    if (b === 0) {
      osc('triangle', mtof(rootNote - 12), null, beat * 4, 0.05, t, musicBus);
      osc('triangle', mtof(rootNote - 5), null, beat * 4, 0.03, t, musicBus);
    }
    // drums
    if (b === 0 || b === 8 || (sp.style === 'electro' && (b === 4 || b === 12)) || (sp.style !== 'electro' && b === 10))
      osc('sine', 150, 42, 0.28, 0.9, t, musicBus);                                   // kick / dhol bass
    if (b === 4 || b === 12) noise(0.14, 0.35, t, musicBus, 'bandpass', 1700, null, 1.2); // clap
    if (b % 2 === 0) noise(0.04, sp.style === 'electro' ? 0.13 : 0.07, t, musicBus, 'highpass', 7000);
    if (sp.dhol[b]) { osc('sine', 440, 300, 0.12, 0.28, t, musicBus); }                 // tabla "ta"
    // bass
    if (sp.bassPat.includes(b)) osc('triangle', mtof(rootNote - 12 + (b > 7 ? 7 : 0)), null, st * 2.5, 0.35, t, musicBus);
    // lead
    const n = sp.mel[s];
    if (n !== null) pluck(mtof(n + sp.prog[bar % sp.prog.length] * 0), t, st * 2.2, 0.09, leadBus);
  }

  function scheduler() {
    if (!ctx || !song) return;
    const st = 60 / song.bpm / 4;
    while (nextTime < ctx.currentTime + 0.12) {
      scheduleStep(step, nextTime);
      nextTime += st;
      step = (step + 1) % 64;
    }
  }

  return {
    unlock() { ensure(); },
    play(name) {
      if (!Save.d.sfx || !ensure()) return;
      try { SFX[name] && SFX[name](ctx.currentTime); } catch (e) { }
    },
    startMusic(city) {
      this.stopMusic();
      currentCity = city;
      if (!Save.d.music || !ensure() || !city) return;
      song = buildSong(city.music);
      step = 0; nextTime = ctx.currentTime + 0.08;
      seqTimer = setInterval(scheduler, 25);
    },
    stopMusic() {
      if (seqTimer) clearInterval(seqTimer);
      seqTimer = null; song = null;
    },
    refreshMusic() { // after toggling music in settings
      if (Save.d.music) this.startMusic(currentCity); else this.stopMusic();
    },
  };
})();
