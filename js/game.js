'use strict';
/* =========================================================
   game.js — the game itself: player physics, obstacles,
   coins, power-ups, levels, scoring and controls.
   ========================================================= */

const BASE_SPEED = 15;      // metres per second at level 1
const MAX_SPEED = 34;
const LEVEL_DIST = 500;     // metres per level
const GRAVITY = 38;
const SPAWN_AHEAD = 175;

const POWERS = {
  magnet:     { name: 'Coin Magnet',  icon: '🧲', color: '#ef4444', base: 8, per: 2,   desc: 'Pulls nearby coins to you.' },
  multiplier: { name: '2× Score',     icon: '2×', color: '#a855f7', base: 8, per: 2,   desc: 'Doubles every point you earn.' },
  sneakers:   { name: 'Super Jump',   icon: '👟', color: '#22c55e', base: 8, per: 2,   desc: 'Jump high enough to land on trains.' },
  jetpack:    { name: 'Rocket Pack',  icon: '🚀', color: '#f97316', base: 6, per: 1.5, desc: 'Fly above the trains collecting coins.' },
};
const powerDuration = t => POWERS[t].base + Save.d.upgrades[t] * POWERS[t].per;

class Game {
  constructor() {
    this.world = new World(document.getElementById('game'));
    this.scene = this.world.scene;
    this.runner = new Runner(getRunner(Save.d.runner), getOutfit(Save.d.runner));
    this.view = 'menu';      // 'menu' or 'wardrobe' (close-up of the runner)
    this.wrTurn = 0;
    this.scene.add(this.runner.root);

    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);

    this.objects = [];
    this.state = 'menu';
    this.time = 0;
    this.shake = 0;
    this.camLook = new THREE.Vector3(0, 1, -10);
    this.buildShared();
    this.resetRun();
    this.setCity(Save.d.city);
    this.bindInput();

    this.last = performance.now();
    requestAnimationFrame(t => this.loop(t));
  }

  /* ---------------------------------------------------------------- shared assets */
  buildShared() {
    this.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18);
    this.coinGeo.rotateX(Math.PI / 2);
    const face = canvasTex(64, 64, g => {
      g.fillStyle = '#fbbf24'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(32, 32, 25, 0, 7); g.fill();
      g.fillStyle = '#fff7cc'; g.font = 'bold 36px "Segoe UI", "Noto Sans", Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₹', 32, 34);
    });
    const faceM = new THREE.MeshLambertMaterial({ map: face, emissive: '#6b4a00' });
    this.coinMats = [mat('#f59e0b', '#6b4a00'), faceM, faceM];

    const stripes = (a, b) => canvasTex(128, 32, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
      for (let x = -32; x < w + 32; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.fill(); }
    });
    this.lowMat = new THREE.MeshLambertMaterial({ map: stripes('#ffffff', '#dc2626') });
    this.highMat = new THREE.MeshLambertMaterial({ map: stripes('#facc15', '#111827') });
    this.rampMat = new THREE.MeshLambertMaterial({ map: stripes('#facc15', '#334155') });

    this.coachGeo = new THREE.BoxGeometry(2.5, 3.0, 10);
    this.coachGeo.translate(0, 1.7, -5);
    this.roofGeo = new THREE.CylinderGeometry(1.25, 1.25, 10, 14, 1, false, -Math.PI / 2, Math.PI);
    this.roofGeo.rotateX(-Math.PI / 2); this.roofGeo.scale(1, 0.33, 1); this.roofGeo.translate(0, 3.2, -5);

    this.powerTex = {};
    for (const [k, p] of Object.entries(POWERS)) {
      this.powerTex[k] = canvasTex(128, 128, g => {
        const gr = g.createRadialGradient(64, 50, 10, 64, 64, 60);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, p.color); gr.addColorStop(1, shade(p.color, -60));
        g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
        g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
        g.fillStyle = '#fff'; g.font = 'bold 56px "Segoe UI Emoji","Apple Color Emoji",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(p.icon, 64, 68);
      });
    }
  }

  makeCoachMats(c) {
    const side = canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = c.body; g.fillRect(0, 0, w, h);
      g.fillStyle = c.stripe; g.fillRect(0, 104, w, 12); g.fillRect(0, 20, w, 5);
      for (let i = 0; i < 9; i++) {
        const x = 52 + i * 46;
        g.fillStyle = shade(c.body, -35); g.fillRect(x - 3, 36, 36, 50);
        g.fillStyle = c.window; g.fillRect(x, 39, 30, 44);
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x + 3, 42, 8, 38);
      }
      g.fillStyle = shade(c.body, -45); g.fillRect(8, 30, 32, 110); g.fillRect(w - 40, 30, 32, 110);
      g.fillStyle = '#111111'; g.fillRect(0, h - 12, w, 12);
    });
    const end = canvasTex(128, 160, (g, w, h) => {
      g.fillStyle = c.body; g.fillRect(0, 0, w, h);
      g.fillStyle = shade(c.body, -50); g.fillRect(36, 26, 56, 124);
      g.fillStyle = c.stripe; g.fillRect(0, 104, 36, 12); g.fillRect(92, 104, 36, 12);
      g.fillStyle = '#111111'; g.fillRect(0, h - 10, w, 10);
    });
    const eng = canvasTex(128, 160, (g, w, h) => {
      g.fillStyle = c.body; g.fillRect(0, 0, w, h);
      g.fillStyle = c.window; g.fillRect(10, 18, 108, 50);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(16, 22, 20, 42);
      g.fillStyle = c.stripe; g.fillRect(0, 80, w, 12);
      g.fillStyle = '#fff7c2';
      for (const [x, y, r] of [[28, 118, 11], [100, 118, 11], [64, 100, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillStyle = '#111111'; g.fillRect(0, h - 10, w, 10);
    });
    const sideM = new THREE.MeshLambertMaterial({ map: side });
    const endM = new THREE.MeshLambertMaterial({ map: end });
    const engM = new THREE.MeshLambertMaterial({ map: eng, emissive: '#2a2a2a' });
    const roofM = mat(c.roof);
    return { coach: [sideM, sideM, roofM, roofM, endM, endM], front: [sideM, sideM, roofM, roofM, engM, endM], roof: roofM };
  }

  /* ---------------------------------------------------------------- city / runner */
  setCity(id) {
    this.city = CITIES[id] || CITIES.ghaziabad;
    this.world.setCity(this.city);
    this.trainSets = this.city.coaches.map(c => this.makeCoachMats(c));
    this.clearObjects();
    Sound.startMusic(this.city);
  }
  setRunner(id, outfit) { this.runner.build(getRunner(id), outfit || getOutfit(id)); }

  /* ---------------------------------------------------------------- run state */
  resetRun() {
    this.p = {
      lane: 1, prevLane: 1, x: 0, y: 0, vy: 0, grounded: true, ground: 0,
      rollT: 0, jumpBuf: 0, rollBuf: 0, coyote: 0, invuln: 0, boardT: 0, lean: 0,
      lastStumble: -99, deadT: 0,
      power: { magnet: 0, multiplier: 0, sneakers: 0, jetpack: 0 },
    };
    this.speed = BASE_SPEED;
    this.distance = 0; this.score = 0; this.runCoins = 0; this.committed = 0;
    this.level = 1; this.revives = 0;
    this.spawnCursor = -35;
    this.laneFar = [0, 0, 0];
    this.nextPowerAt = 220;
    this.goShown = false;
    this.hs = null; this.hsId = null;
  }

  clearObjects() {
    for (const o of this.objects) this.scene.remove(o.mesh);
    this.objects = [];
  }

  start() {
    Sound.unlock();
    this.clearObjects();
    this.resetRun();
    this.runner.root.position.set(0, 0, 0);
    this.state = 'playing';
    Sound.startMusic(this.city);
    Sound.play('go');
    UI.showHUD();
    UI.toast('GO!', 'Swipe to dodge, up to jump, down to roll');
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    Sound.stopMusic();
    UI.showPause();
  }
  resume() {
    this.state = 'countdown';
    this.countdown = 3; this.cdShown = 0;
    UI.showHUD();
    Sound.startMusic(this.city);
  }
  goHome() {
    this.finalizeCoins();
    this.clearObjects();
    this.resetRun();
    this.state = 'menu';
    this.world.particles.clear();
    Sound.startMusic(this.city);
    UI.showMenu();
  }

  /* ---------------------------------------------------------------- spawning */
  addObj(o) {
    o.prevZ = o.z;
    o.mesh.position.set(o.x, o.y || 0, o.z);
    this.scene.add(o.mesh);
    this.objects.push(o);
    if (o.lane !== undefined) this.laneFar[o.lane] = Math.min(this.laneFar[o.lane], o.z - (o.len || 0));
    return o;
  }

  makeTrain(n, moving) {
    const set = U.pick(this.trainSets);
    const g = new THREE.Group();
    const useEngine = moving || U.chance(0.3);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.coachGeo, i === 0 && useEngine ? set.front : set.coach);
      m.position.z = -i * 10.3; g.add(m);
      const r = new THREE.Mesh(this.roofGeo, set.roof); r.position.z = -i * 10.3; g.add(r);
      g.add(box(2.1, 0.42, 9.2, '#1f2937', 0, 0, -5 - i * 10.3));
    }
    if (moving) {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEX, color: 0xfff3b0, transparent: true, depthWrite: false }));
      glow.scale.set(4, 4, 1); glow.position.set(0, 1.4, 0.4); g.add(glow);
    }
    return { mesh: g, len: n * 10.3 - 0.3 };
  }

  addTrain(lane, z, n, moving, extra = 0) {
    const t = this.makeTrain(n, moving);
    return this.addObj({ kind: 'obs', type: 'train', mesh: t.mesh, lane, x: LANES[lane], z, len: t.len, halfW: 1.25, top: TRAIN_TOP, vz: moving ? extra : 0, honked: false });
  }
  addRamp(lane, z) {
    const L = 7, g = new THREE.Group();
    const plank = part(GEO.boxC, 2.3, 0.18, Math.hypot(L, TRAIN_TOP), null, 0, TRAIN_TOP / 2, -L / 2, this.rampMat);
    plank.rotation.x = Math.atan2(TRAIN_TOP, L);
    g.add(plank);
    g.add(box(2.3, TRAIN_TOP - 0.1, 0.3, '#374151', 0, 0, -L + 0.3));
    g.add(box(0.15, TRAIN_TOP / 2, 0.15, '#374151', -1, 0, -L / 2));
    g.add(box(0.15, TRAIN_TOP / 2, 0.15, '#374151', 1, 0, -L / 2));
    return this.addObj({ kind: 'obs', type: 'ramp', mesh: g, lane, x: LANES[lane], z, len: L, halfW: 1.15, top: TRAIN_TOP });
  }
  addLow(lane, z) {
    const g = new THREE.Group();
    g.add(part(GEO.box, 2.3, 0.55, 0.22, null, 0, 0.45, 0, this.lowMat));
    g.add(box(0.14, 0.45, 0.6, '#374151', -0.95, 0, 0));
    g.add(box(0.14, 0.45, 0.6, '#374151', 0.95, 0, 0));
    return this.addObj({ kind: 'obs', type: 'low', mesh: g, lane, x: LANES[lane], z, len: 0.3, halfW: 1.15, top: 1.0 });
  }
  addHigh(lane, z) {
    const g = new THREE.Group();
    g.add(box(0.18, 2.5, 0.18, '#374151', -1.15, 0, 0));
    g.add(box(0.18, 2.5, 0.18, '#374151', 1.15, 0, 0));
    g.add(part(GEO.box, 2.5, 0.95, 0.2, null, 0, 1.45, 0, this.highMat));
    return this.addObj({ kind: 'obs', type: 'high', mesh: g, lane, x: LANES[lane], z, len: 0.3, halfW: 1.25, top: 2.4 });
  }
  addCoin(lane, z, y = 1) {
    const m = new THREE.Mesh(this.coinGeo, this.coinMats);
    return this.addObj({ kind: 'coin', mesh: m, lane, x: LANES[lane], y, z, len: 0 });
  }
  addPower(lane, z, type) {
    const g = new THREE.Group();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEX, color: POWERS[type].color, transparent: true, depthWrite: false }));
    glow.scale.set(2.6, 2.6, 1); g.add(glow);
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.powerTex[type], transparent: true }));
    icon.scale.set(1.3, 1.3, 1); g.add(icon);
    return this.addObj({ kind: 'power', ptype: type, mesh: g, lane, x: LANES[lane], y: 1.3, z, len: 0 });
  }
  coinLine(lane, z, n, y = 1, gap = 2.2) {
    for (let i = 0; i < n; i++) this.addCoin(lane, z - i * gap, y);
  }

  movingExtra() { return 8 + Math.min(8, this.level * 0.7); }
  laneOk(l, z, extra) {
    const d0 = -z, d1 = -this.laneFar[l];
    return d1 < d0 * this.speed / (this.speed + extra) * 0.85 - 6;
  }

  genSegment(z) {
    const lvl = this.level;
    if (this.distance - z > this.nextPowerAt) {
      this.nextPowerAt = this.distance - z + U.rand(280, 450);
      const lane = U.randi(0, 2);
      const types = Object.keys(POWERS);
      this.addPower(lane, z, U.pick(types));
      this.coinLine(lane, z - 4, 5);
      return 16;
    }
    const r = Math.random();
    const pMoving = lvl >= 2 ? Math.min(0.24, 0.06 + lvl * 0.025) : 0;
    const pTrains = Math.min(0.5, 0.3 + lvl * 0.025);
    if (r < pMoving) { const len = this.patMoving(z); if (len) return len; }
    if (r < pMoving + pTrains) return this.patTrains(z);
    if (r < pMoving + pTrains + 0.3) return this.patBarriers(z);
    return this.patCoins(z);
  }

  patCoins(z) {
    let lane = U.randi(0, 2);
    const n = U.randi(8, 14);
    for (let i = 0; i < n; i++) {
      if (i % 5 === 4 && U.chance(0.6)) lane = U.clamp(lane + U.pick([-1, 1]), 0, 2);
      this.addCoin(lane, z - i * 2.2, 1);
    }
    return n * 2.2;
  }

  patBarriers(z) {
    const types = [0, 1, 2].map(() => U.pick(['none', 'low', 'high', 'low', 'high']));
    if (types.every(t => t === 'none')) types[U.randi(0, 2)] = 'low';
    const bz = z - 6;
    types.forEach((t, l) => {
      if (t === 'low') {
        this.addLow(l, bz);
        for (let k = -2; k <= 2; k++) this.addCoin(l, bz - k * 1.6, 1.2 + (4 - k * k) * 0.35);
      } else if (t === 'high') {
        this.addHigh(l, bz);
        for (let k = -2; k <= 2; k++) this.addCoin(l, bz - k * 1.8, 0.7);
      } else if (U.chance(0.6)) this.coinLine(l, z, 6);
    });
    return 12;
  }

  patTrains(z) {
    const lvl = this.level;
    const k = lvl >= 3 && U.chance(0.55) ? 2 : 1;
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const blocked = lanes.slice(0, k), free = lanes.slice(k);
    let maxLen = 0;
    for (const l of blocked) {
      let zz = z - U.rand(0, 6);
      const n = U.randi(1, Math.min(4, 2 + Math.floor(lvl / 3)));
      const ramp = U.chance(0.45);
      if (ramp) { this.addRamp(l, zz); zz -= 7; }
      const t = this.addTrain(l, zz, n, false);
      if (ramp || U.chance(0.25)) this.coinLine(l, zz - 2, Math.max(2, Math.floor(t.len / 2.2) - 1), TRAIN_TOP + 1);
      maxLen = Math.max(maxLen, (z - zz) + t.len);
    }
    for (const l of free) {
      if (U.chance(0.55)) this.coinLine(l, z, Math.max(4, Math.floor(maxLen / 3)));
      else if (U.chance(0.6)) (U.chance(0.5) ? this.addLow(l, z - maxLen * 0.5) : this.addHigh(l, z - maxLen * 0.5));
    }
    return maxLen;
  }

  patMoving(z) {
    const extra = this.movingExtra();
    const ok = [0, 1, 2].filter(l => this.laneOk(l, z, extra));
    if (!ok.length) return 0;
    const l = U.pick(ok);
    const t = this.addTrain(l, z, U.randi(2, 3), true, extra);
    for (let o = 0; o < 3; o++) if (o !== l && U.chance(0.4)) this.coinLine(o, z - 3, 6);
    return t.len;
  }

  spawn() {
    while (this.spawnCursor > -SPAWN_AHEAD) {
      const len = this.genSegment(this.spawnCursor);
      const gap = Math.max(7, this.speed * 0.6) + U.rand(2, 10) - Math.min(4, this.level * 0.4);
      this.spawnCursor -= len + gap;
    }
  }

  /* ---------------------------------------------------------------- controls */
  moveLane(dir) {
    if (this.state !== 'playing') return;
    const p = this.p;
    const nl = U.clamp(p.lane + dir, 0, 2);
    if (nl === p.lane) { Sound.play('stumble'); this.shake = 0.15; return; }
    p.prevLane = p.lane; p.lane = nl;
    Sound.play('lane');
  }
  jump() {
    if (this.state !== 'playing') return;
    this.p.jumpBuf = 0.15;
  }
  roll() {
    if (this.state !== 'playing') return;
    this.p.rollBuf = 0.15;
  }
  useBoard() {
    if (this.state !== 'playing') return;
    const p = this.p;
    if (p.boardT > 0) return;
    if (Save.d.boards <= 0) { Sound.play('error'); UI.toast('No hoverboards', 'Buy more in the Shop'); return; }
    Save.d.boards--; Save.save();
    p.boardT = 30;
    Sound.play('board');
    this.world.particles.burst(p.x, p.y + 0.3, 0, '#22d3ee', 18, 5, 0.4, 0.6);
  }

  bindInput() {
    window.addEventListener('keydown', e => {
      Sound.unlock();
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (this.state === 'playing') {
        if (k === 'arrowleft' || k === 'a') this.moveLane(-1);
        else if (k === 'arrowright' || k === 'd') this.moveLane(1);
        else if (k === 'arrowup' || k === 'w' || k === ' ') this.jump();
        else if (k === 'arrowdown' || k === 's') this.roll();
        else if (k === 'b' || k === 'shift') this.useBoard();
        else if (k === 'escape' || k === 'p') this.pause();
        else return;
        e.preventDefault();
      } else if (this.state === 'paused' && (k === 'escape' || k === 'p')) this.resume();
      else if (this.state === 'menu' && k === 'enter') UI.playPressed();
    });

    let sx = 0, sy = 0, st = 0, swiped = false, active = false, lastTap = 0;
    window.addEventListener('pointerdown', e => {
      Sound.unlock();
      if (e.target.closest && e.target.closest('button, .panel, .screen, .hud-btn')) return;
      active = true; swiped = false; sx = e.clientX; sy = e.clientY; st = performance.now();
    });
    window.addEventListener('pointermove', e => {
      if (!active || swiped) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      const th = Math.min(40, window.innerWidth * 0.06);
      if (Math.abs(dx) < th && Math.abs(dy) < th) return;
      swiped = true;
      if (Math.abs(dx) > Math.abs(dy)) this.moveLane(dx > 0 ? 1 : -1);
      else if (dy < 0) this.jump(); else this.roll();
    });
    window.addEventListener('pointerup', () => {
      if (!active) return;
      active = false;
      if (!swiped && performance.now() - st < 250) {
        const now = performance.now();
        if (now - lastTap < 320) { this.useBoard(); lastTap = 0; } else lastTap = now;
      }
    });
    window.addEventListener('pointercancel', () => { active = false; });

    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
  }

  /* ---------------------------------------------------------------- main loop */
  loop(now) {
    requestAnimationFrame(t => this.loop(t));
    let dt = (now - this.last) / 1000; this.last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt <= 0) dt = 0.001;
    this.time += dt;
    try {
      if (this.state === 'playing') this.update(dt);
      else if (this.state === 'menu') this.updateMenu(dt);
      else if (this.state === 'dead') this.updateDead(dt);
      else if (this.state === 'countdown') this.updateCountdown(dt);
      this.updateCamera(dt);
    } catch (err) { console.error(err); }
    this.world.render();
  }

  updateMenu(dt) {
    const wr = this.view === 'wardrobe';
    const dz = wr ? 0 : 7 * dt;
    this.world.update(dt, dz);
    this.runner.root.position.set(0, 0, 0);
    if (wr) this.runner.update(dt, { mode: 'idle', speed: 0, lean: 0, turn: this.wrTurn });
    else this.runner.update(dt, { mode: 'run', speed: 7, lean: 0 });
    this.shadow.position.set(0, 0.02, 0); this.shadow.scale.set(1, 1, 1);
  }

  updateCountdown(dt) {
    const before = Math.ceil(this.countdown);
    this.countdown -= dt;
    const after = Math.ceil(this.countdown);
    if (after !== before || !this.cdShown) {
      this.cdShown = 1;
      if (after > 0) { UI.toast(String(after)); Sound.play('beep'); }
    }
    if (this.countdown <= 0) { this.state = 'playing'; UI.toast('GO!'); Sound.play('go'); }
    this.runner.update(0, { mode: 'idle', speed: 0, lean: 0, board: this.p.boardT > 0 });
  }

  updateDead(dt) {
    const p = this.p;
    p.deadT += dt;
    this.world.update(dt, 0);
    this.runner.update(dt, { mode: 'dead', speed: 0, deadT: p.deadT, lean: 0 });
    if (p.deadT > 1.1 && !this.overShown) {
      this.overShown = true;
      UI.showGameOver({
        score: Math.floor(this.score), coins: this.runCoins, dist: Math.floor(this.distance),
        level: this.level, best: Save.d.best[this.city.id] || 0, newBest: this.newBest,
        reviveCost: this.reviveCost(), canRevive: Save.d.coins >= this.reviveCost() && this.revives < 3,
        hs: this.hs,
      });
    }
  }

  update(dt) {
    const p = this.p, W = this.world;
    // speed & level
    const target = Math.min(MAX_SPEED, BASE_SPEED + (this.level - 1) * 1.7);
    this.speed += (target - this.speed) * Math.min(1, dt * 0.8);
    const dz = this.speed * dt;
    this.distance += dz;
    const mult = this.level * (p.power.multiplier > 0 ? 2 : 1);
    this.score += dz * mult;
    const lvl = 1 + Math.floor(this.distance / LEVEL_DIST);
    if (lvl > this.level) this.levelUp(lvl);

    // move world + objects
    W.update(dt, dz);
    this.spawnCursor += dz;
    for (let i = 0; i < 3; i++) this.laneFar[i] += dz;
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      o.prevZ = o.z;
      o.z += dz + (o.vz || 0) * dt;
      o.mesh.position.z = o.z;
      if (o.kind === 'coin') o.mesh.rotation.y += dt * 4;
      else if (o.kind === 'power') o.mesh.position.y = 1.3 + Math.sin(this.time * 4) * 0.2;
      if (o.vz && !o.honked && o.z > -75) { o.honked = true; Sound.play('horn'); }
      if (o.z - (o.len || 0) > 12) { this.scene.remove(o.mesh); this.objects.splice(i, 1); }
    }
    this.spawn();

    // timers
    for (const k in p.power) {
      if (p.power[k] > 0) {
        p.power[k] -= dt;
        if (p.power[k] <= 0) { p.power[k] = 0; if (k === 'jetpack') { p.invuln = Math.max(p.invuln, 1.6); p.vy = 0; } }
      }
    }
    if (p.boardT > 0) p.boardT = Math.max(0, p.boardT - dt);
    if (p.invuln > 0) p.invuln -= dt;
    if (p.stumbleT > 0) p.stumbleT -= dt;
    p.jumpBuf -= dt; p.rollBuf -= dt;

    // horizontal movement
    const tx = LANES[p.lane];
    p.x += (tx - p.x) * Math.min(1, dt * 15);
    p.lean = U.clamp((tx - p.x) / 2.6, -1, 1);

    // collisions + ground height
    const flying = p.power.jetpack > 0;
    let ground = 0, hit = null;
    for (const o of this.objects) {
      if (o.kind !== 'obs') continue;
      if (!(o.z > -0.45 && o.prevZ - o.len < 0.45)) continue;
      const dx = Math.abs(o.x - p.x);
      if (dx > o.halfW + 0.3) continue;
      if (o.type === 'ramp') { if (dx < 1.0) ground = Math.max(ground, o.top * U.clamp(o.z / o.len, 0, 1)); continue; }
      if (o.type === 'train') {
        if (p.y >= o.top - 0.75) { if (dx < 1.3) ground = Math.max(ground, o.top); continue; }
        if (flying) continue;
        if (p.invuln > 0) { p.y = o.top; p.vy = 0; ground = Math.max(ground, o.top); continue; }
        const head = o.prevZ <= -0.45 || p.prevLane === p.lane;
        if (!head && p.stumbleT > 0) continue;
        hit = hit || { o, head };
        continue;
      }
      if (flying || p.invuln > 0) continue;
      if (o.type === 'low' && p.y < o.top - 0.12) hit = hit || { o, head: true };
      if (o.type === 'high' && p.rollT <= 0 && p.y < o.top) hit = hit || { o, head: true };
    }
    if (hit) {
      if (hit.head) this.crash(hit.o);
      else this.stumble();
      if (this.state !== 'playing') return;
    }

    // vertical physics
    if (p.coyote > 0) p.coyote -= dt;
    if (flying) {
      p.y += (8 - p.y) * Math.min(1, dt * 3); p.vy = 0; p.grounded = false; p.rollT = 0;
      if (Math.random() < 0.8) W.particles.emit({ x: p.x + U.rand(-0.15, 0.15), y: p.y + 0.9, z: 0.45, vy: -6, vz: 2, color: U.pick(['#f97316', '#facc15', '#ef4444']), size: 0.45, life: 0.3, world: false });
    } else {
      if (p.jumpBuf > 0 && (p.grounded || p.coyote > 0)) {
        p.vy = p.power.sneakers > 0 ? 17 : 12.6;
        p.grounded = false; p.coyote = 0; p.jumpBuf = 0; p.rollT = 0;
        Sound.play('jump');
      }
      if (p.rollBuf > 0) {
        p.rollBuf = 0; p.rollT = 0.7;
        if (!p.grounded) p.vy = -28;
        Sound.play('roll');
      }
      p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y <= ground) {
        if (!p.grounded && p.vy < -10) {
          Sound.play('land');
          for (let i = 0; i < 6; i++) W.particles.emit({ x: p.x + U.rand(-0.4, 0.4), y: ground + 0.1, z: U.rand(-0.3, 0.3), vx: U.rand(-2, 2), vy: U.rand(0.5, 2), color: '#d6c3a5', size: 0.4, grow: 0.6, life: 0.4 });
        }
        p.y = ground; p.vy = 0; p.grounded = true;
      } else if (p.grounded) { p.grounded = false; p.coyote = 0.1; }
    }
    p.ground = ground;
    if (p.rollT > 0) p.rollT -= dt;

    // coins & power-ups
    const magnet = p.power.magnet > 0;
    const pcY = p.y + (p.rollT > 0 ? 0.5 : 0.9);
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      if (o.kind === 'obs') continue;
      if (magnet && o.kind === 'coin' && o.z > -25 && o.z < 1.5) {
        const k = Math.min(1, dt * 10);
        o.x += (p.x - o.x) * k; o.y += (pcY - o.y) * k; o.z += (0 - o.z) * k;
        o.mesh.position.set(o.x, o.y, o.z);
        o.prevZ = Math.min(o.prevZ, o.z);
      }
      if (!(o.z > -0.9 && o.prevZ < 0.9)) continue;
      if (Math.abs(o.x - p.x) > 0.95 || Math.abs(o.y - pcY) > 1.3) continue;
      this.scene.remove(o.mesh); this.objects.splice(i, 1);
      if (o.kind === 'coin') {
        this.runCoins++; this.score += 10 * mult;
        Sound.play('coin');
        W.particles.burst(o.x, o.y, o.z, '#fde047', 4, 3, 0.3, 0.35);
      } else {
        p.power[o.ptype] = powerDuration(o.ptype);
        Sound.play(o.ptype === 'jetpack' ? 'jet' : 'power');
        W.particles.burst(o.x, o.y, o.z, POWERS[o.ptype].color, 16, 5, 0.45, 0.6);
        UI.toast(POWERS[o.ptype].name + '!');
        if (o.ptype === 'jetpack') this.jetCoins(powerDuration('jetpack'));
      }
    }

    // board sparkles
    if (p.boardT > 0 && Math.random() < 0.5) W.particles.emit({ x: p.x + U.rand(-0.3, 0.3), y: p.y + 0.05, z: 0.8, vz: 3, color: '#67e8f9', size: 0.25, life: 0.3, world: false });

    // runner animation
    this.runner.root.position.set(p.x, p.y, 0);
    let mode = 'run';
    if (flying) mode = 'fly'; else if (p.rollT > 0) mode = 'roll'; else if (!p.grounded) mode = 'jump';
    this.runner.update(dt, { mode, speed: this.speed, lean: p.lean, rollP: 1 - Math.max(0, p.rollT) / 0.7, board: p.boardT > 0 });
    // blink while invulnerable
    this.runner.root.visible = !(p.invuln > 0 && Math.floor(this.time * 12) % 2 === 0);
    this.shadow.position.set(p.x, ground + 0.02, 0);
    const sh = U.clamp(1 - (p.y - ground) * 0.12, 0.35, 1);
    this.shadow.scale.set(sh, sh, sh);

    UI.hud(this);
  }

  jetCoins(dur) {
    let lane = this.p.lane, z = -14;
    const end = -Math.min(160, dur * this.speed * 0.95);
    let i = 0;
    while (z > end) {
      if (i % 10 === 9) lane = U.clamp(lane + U.pick([-1, 1]), 0, 2);
      this.addCoin(lane, z, 8.6);
      z -= 2.6; i++;
    }
  }

  levelUp(lvl) {
    this.level = lvl;
    const bonus = 20 * lvl;
    this.runCoins += bonus;
    Sound.play('level');
    UI.toast('LEVEL ' + lvl, `Speed up! +${bonus} coins`);
    this.world.particles.burst(this.p.x, this.p.y + 1.5, -1, '#facc15', 24, 6, 0.4, 0.8);
  }

  stumble() {
    const p = this.p;
    Sound.play('stumble');
    this.shake = 0.35;
    if (this.time - p.lastStumble < 4) { this.crash(null); return; }
    p.lastStumble = this.time;
    p.stumbleT = 0.5;
    const back = p.prevLane; p.prevLane = p.lane; p.lane = back;
    UI.toast('Careful!');
  }

  crash() {
    const p = this.p;
    if (p.boardT > 0) {
      p.boardT = 0; p.invuln = 1.6;
      Sound.play('boardBreak');
      this.shake = 0.4;
      this.world.particles.burst(p.x, p.y + 0.4, 0, '#22d3ee', 24, 7, 0.45, 0.7);
      UI.toast('Hoverboard saved you!');
      return;
    }
    this.state = 'dead';
    p.deadT = 0; this.overShown = false;
    this.shake = 0.6;
    Sound.play('crash'); Sound.stopMusic();
    if (Save.d.vibrate && navigator.vibrate) navigator.vibrate(220);
    this.world.particles.burst(p.x, p.y + 1, 0, '#ffffff', 20, 6, 0.6, 0.6);
    this.finalizeCoins();
    const best = Save.d.best[this.city.id] || 0;
    this.newBest = this.score > best;
    if (this.newBest) Save.d.best[this.city.id] = Math.floor(this.score);
    Save.d.bestLevel[this.city.id] = Math.max(Save.d.bestLevel[this.city.id] || 1, this.level);
    Save.d.totalRuns++;
    // a revived run that crashes again replaces its earlier entry instead of adding a second one
    if (this.hsId) Save.d.highScores = Save.d.highScores.filter(e => e.id !== this.hsId);
    this.hs = Save.addHighScore({
      name: Save.d.playerName || 'Player', score: Math.floor(this.score), city: this.city.id,
      dist: Math.floor(this.distance), level: this.level, date: new Date().toISOString().slice(0, 10),
    });
    this.hsId = this.hs.id;
    Save.save();
    UI.hideHUD();
  }

  finalizeCoins() {
    const add = this.runCoins - this.committed;
    if (add > 0) { Save.d.coins += add; Save.d.totalCoins += add; this.committed = this.runCoins; Save.save(); }
  }

  reviveCost() { return 300 * Math.pow(2, this.revives); }
  revive() {
    const cost = this.reviveCost();
    if (!Save.spend(cost)) { Sound.play('error'); return false; }
    this.revives++;
    // clear the obstacles right in front of the player
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      if (o.kind === 'obs' && o.z > -45) { this.scene.remove(o.mesh); this.objects.splice(i, 1); }
    }
    const p = this.p;
    p.invuln = 3; p.y = Math.max(0, p.y); p.vy = 0; p.rollT = 0; p.lastStumble = -99;
    this.runner.root.visible = true;
    this.state = 'countdown'; this.countdown = 3; this.cdShown = 0;
    Sound.play('power');
    Sound.startMusic(this.city);
    UI.showHUD();
    return true;
  }

  /* ---------------------------------------------------------------- camera */
  updateCamera(dt) {
    const cam = this.world.camera, p = this.p;
    let pos, look;
    if (this.state === 'menu' && this.view === 'wardrobe') {
      // close-up: runner in the top half on phones, left half on wide screens
      const wide = window.innerWidth > window.innerHeight;
      pos = new THREE.Vector3(wide ? -0.7 : 0, 1.3, -3.0);
      look = new THREE.Vector3(wide ? -1.1 : 0, wide ? 0.95 : -0.35, 0);
    } else if (this.state === 'menu') {
      const a = Math.sin(this.time * 0.25) * 0.7;
      pos = new THREE.Vector3(Math.sin(a) * 6.2, 2.9, -Math.cos(a) * 6.2);
      look = new THREE.Vector3(0, 1.9, 0);
    } else {
      pos = new THREE.Vector3(p.x * 0.6, 3.9 + p.y * 0.75, 7.4);
      look = new THREE.Vector3(p.x * 0.35, 1.2 + p.y * 0.75, -10);
    }
    const k = 1 - Math.exp(-dt * (this.state === 'menu' ? 2 : 6));
    cam.position.lerp(pos, k);
    this.camLook.lerp(look, k);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      cam.position.x += U.rand(-1, 1) * this.shake * 0.5;
      cam.position.y += U.rand(-1, 1) * this.shake * 0.5;
    }
    cam.lookAt(this.camLook);
  }
}
