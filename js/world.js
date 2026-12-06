'use strict';
/* =========================================================
   world.js — renderer, camera, sky, track, scenery & particles.
   The player stays at z = 0 and the WORLD moves towards the camera
   (+z). Things that pass behind the camera are removed.
   ========================================================= */

const VIEW_DIST = 200;   // how far ahead we build scenery

/* ---------- tiny particle system (sparkles, dust, smoke, flames) ---------- */
class Particles {
  constructor(scene, n = 150) {
    this.pool = [];
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEX, transparent: true, depthWrite: false }));
      s.visible = false; scene.add(s);
      this.pool.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, size: 1, grow: 0, world: true });
    }
    this.i = 0;
  }
  emit(o) {
    const p = this.pool[this.i]; this.i = (this.i + 1) % this.pool.length;
    p.s.visible = true; p.s.position.set(o.x, o.y, o.z);
    p.s.material.color.set(o.color || '#ffffff');
    p.s.material.opacity = o.opacity || 1;
    p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.g = o.g || 0;
    p.life = p.max = o.life || 0.6; p.size = o.size || 0.4; p.grow = o.grow || 0;
    p.op = o.opacity || 1; p.world = o.world !== false;
    p.s.scale.set(p.size, p.size, 1);
  }
  burst(x, y, z, color, n = 10, spd = 4, size = 0.35, life = 0.5) {
    for (let i = 0; i < n; i++) this.emit({ x, y, z, color, vx: U.rand(-spd, spd), vy: U.rand(0, spd * 1.2), vz: U.rand(-spd, spd), g: -12, size, life: life * U.rand(0.6, 1.2) });
  }
  update(dt, dz) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; continue; }
      p.vy += p.g * dt;
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt;
      p.s.position.z += p.vz * dt + (p.world ? dz : 0);
      const k = p.life / p.max;
      p.s.material.opacity = p.op * k;
      const sz = p.size + p.grow * (1 - k);
      p.s.scale.set(sz, sz, 1);
    }
  }
  clear() { for (const p of this.pool) { p.life = 0; p.s.visible = false; } }
}

class World {
  constructor(container) {
    const low = Save.d.quality === 'low';
    this.renderer = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2));
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.1, 450);
    this.camera.position.set(0, 4, 7);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x555555, 1);
    this.sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    this.sunLight.position.set(-30, 50, 20);
    this.scene.add(this.hemi, this.sunLight);

    this.particles = new Particles(this.scene);
    this.scenery = [];      // moving objects beside the track
    this.smokers = [];      // scenery that emits smoke (chimneys)
    this.static = new THREE.Group(); this.scene.add(this.static);
    this.clouds = [];

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 78 : 62;     // wider view in portrait (phones)
    this.camera.updateProjectionMatrix();
  }

  /* ---------- build everything for a city ---------- */
  setCity(city) {
    this.city = city;
    // clear old
    for (const o of this.scenery) this.scene.remove(o);
    this.scenery = []; this.smokers = [];
    while (this.static.children.length) this.static.remove(this.static.children[0]);
    for (const c of this.clouds) this.scene.remove(c);
    this.clouds = [];
    this.particles.clear();

    // sky gradient + fog
    this.scene.background = canvasTex(4, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, city.sky[0]); gr.addColorStop(0.75, city.sky[1]); gr.addColorStop(1, city.fog);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    this.scene.fog = new THREE.Fog(city.fog, city.fogNear, city.fogFar);
    this.hemi.color.set(city.hemi[0]); this.hemi.groundColor.set(city.hemi[1]); this.hemi.intensity = city.hemi[2];
    this.sunLight.color.set(city.sunLight[0]); this.sunLight.intensity = city.sunLight[1];

    // sun + clouds (not affected by fog)
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEX, color: city.sun, fog: false, depthWrite: false, transparent: true }));
    sun.scale.set(90, 90, 1); sun.position.set(-60, 70, -380);
    this.static.add(sun);
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEX, color: 0xffffff, fog: false, opacity: 0.75, transparent: true, depthWrite: false }));
      c.scale.set(U.rand(40, 80), U.rand(12, 20), 1);
      c.position.set(U.rand(-200, 200), U.rand(50, 90), -360);
      c.userData.v = U.rand(0.5, 2);
      this.scene.add(c); this.clouds.push(c);
    }

    // ground (scrolling texture)
    this.groundTex = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = city.ground; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) { g.fillStyle = shade(city.ground, U.randi(-25, 25)); g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    });
    this.groundTex.wrapS = this.groundTex.wrapT = THREE.RepeatWrapping;
    this.groundTex.repeat.set(30, 50);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 500), new THREE.MeshLambertMaterial({ map: this.groundTex }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.03, -200);
    this.static.add(ground);

    // track bed: ballast + sleepers drawn on a canvas, scrolled every frame
    const TILE = 2.4;
    this.trackTile = TILE;
    this.trackTex = canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = city.ballast; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { g.fillStyle = shade(city.ballast, U.randi(-30, 30)); g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      const px = x => (x + 4.4) / 8.8 * w;
      for (const lx of LANES) {
        for (let k = 0; k < 3; k++) {
          g.fillStyle = '#5b4636'; g.fillRect(px(lx - 1.05), k * h / 3 + 10, px(lx + 1.05) - px(lx - 1.05), 18);
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px(lx - 1.05), k * h / 3 + 26, px(lx + 1.05) - px(lx - 1.05), 4);
        }
      }
    });
    this.trackTex.wrapS = this.trackTex.wrapT = THREE.RepeatWrapping;
    this.trackTex.repeat.set(1, 500 / TILE);
    const track = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 500), new THREE.MeshLambertMaterial({ map: this.trackTex }));
    track.rotation.x = -Math.PI / 2; track.position.set(0, 0, -200);
    this.static.add(track);
    // steel rails + overhead electric wires
    const railM = mat('#b8c0c8', '#3a3f45');
    for (const lx of LANES) {
      for (const o of [-0.72, 0.72]) this.static.add(part(GEO.box, 0.1, 0.16, 500, null, lx + o, 0, -200, railM));
      this.static.add(part(GEO.box, 0.025, 0.025, 500, '#3f3f46', lx, 6.1, -200));
    }

    // scenery
    this.templates = city.templates();
    this.cursor = { '-1': 30, '1': 30 };
    this.nearCursor = 20;
    this.mastCursor = 20;
    this.metroCursor = 20;
    this.hoardTex = city.hoardings.map(h => new THREE.MeshLambertMaterial({ map: signTexture(h.t, h.s, h.bg, h.fg, 512, 256, '#ffffff'), side: THREE.DoubleSide }));
    this.stationTex = new THREE.MeshLambertMaterial({ map: signTexture(city.hindi, city.name.toUpperCase(), '#facc15', '#111111', 512, 256, '#111111'), side: THREE.DoubleSide });
    this.fillScenery();
  }

  addMover(obj, z) {
    obj.position.z = z;
    this.scene.add(obj);
    this.scenery.push(obj);
    if (obj.userData.smoke) this.smokers.push(obj);
  }

  fillScenery() {
    const c = this.city;
    // buildings on both sides
    for (const side of [-1, 1]) {
      while (this.cursor[side] > -VIEW_DIST) {
        const tpl = U.pick(this.templates);
        const o = tpl.clone();
        const w = tpl.userData.w, d = tpl.userData.d;
        const off = side < 0 ? c.sideOffset.left : c.sideOffset.right;
        const z = this.cursor[side] - U.rand(1, 5) - d / 2;
        o.position.x = side * (off + w / 2 + U.rand(0, 5));
        o.rotation.y = U.chance(0.5) ? 0 : Math.PI;
        o.userData.d = d;
        this.addMover(o, z);
        this.cursor[side] = z - d / 2;
        // second row further back for a denser skyline
        if (U.chance(0.55)) {
          const t2 = U.pick(this.templates), o2 = t2.clone();
          o2.position.x = side * (off + 22 + U.rand(0, 20));
          o2.userData.d = t2.userData.d;
          this.addMover(o2, z + U.rand(-4, 4));
        }
      }
    }
    // electric masts every 18 m
    while (this.mastCursor > -VIEW_DIST) {
      this.mastCursor -= 18;
      const g = new THREE.Group();
      for (const side of [-1, 1]) {
        g.add(box(0.3, 6.8, 0.3, '#6b7280', side * 4.9, 0, 0));
        g.add(box(4.2, 0.15, 0.15, '#6b7280', side * 2.9, 6.5, 0));
      }
      g.userData.d = 1;
      this.addMover(g, this.mastCursor);
    }
    // Ghaziabad metro viaduct
    if (c.metro) {
      while (this.metroCursor > -VIEW_DIST) {
        this.metroCursor -= 20;
        const g = new THREE.Group();
        g.add(box(1.4, 8, 1.4, '#cbd5e1', -13, 0, 0));
        g.add(box(4, 0.8, 2, '#cbd5e1', -13, 8, 0));
        g.add(box(4.4, 1.3, 20.2, '#e2e8f0', -13, 8.8, -10));
        g.add(box(4.4, 0.25, 20.2, '#e11d48', -13, 9.4, -10));
        g.userData.d = 20;
        this.addMover(g, this.metroCursor);
      }
    }
    // near items: hoardings, station platforms, foot-over-bridges, city gates
    while (this.nearCursor > -VIEW_DIST) {
      const r = Math.random();
      let item;
      if (r < 0.14) item = this.makePlatform();
      else if (r < 0.24) item = this.makeFOB();
      else if (r < 0.34 && c.gate) item = this.makeGate();
      else item = this.makeHoarding();
      const z = this.nearCursor - U.rand(15, 40);
      this.addMover(item, z);
      this.nearCursor = z - item.userData.d;
    }
  }

  makeHoarding() {
    const g = new THREE.Group();
    const side = U.chance(0.5) ? -1 : 1;
    const x = side * 8;
    g.add(box(0.25, 5, 0.25, '#4b5563', x - 1.4, 0, 0));
    g.add(box(0.25, 5, 0.25, '#4b5563', x + 1.4, 0, 0));
    const b = new THREE.Mesh(GEO.plane, U.pick(this.hoardTex));
    b.scale.set(4.6, 2.3, 1); b.position.set(x, 5.6, 0);
    b.rotation.y = side < 0 ? Math.PI / 4 : -Math.PI / 4;
    g.add(b);
    g.userData.d = 3;
    return g;
  }

  makePlatform() {
    const g = new THREE.Group();
    const L = 50;
    for (const side of [-1, 1]) {
      g.add(box(3.6, 0.9, L, '#9ca3af', side * 7.25, 0, -L / 2));
      g.add(box(0.35, 0.92, L, '#facc15', side * 5.5, 0, -L / 2));
      for (let z = -4; z > -L; z -= 10) g.add(part(GEO.cyl, 0.3, 4, 0.3, '#475569', side * 8.2, 0.9, z));
      g.add(box(4.2, 0.25, L, U.pick(['#7c2d12', '#1e3a8a', '#065f46']), side * 7.5, 4.9, -L / 2));
      for (let z = -9; z > -L; z -= 14) { g.add(box(0.6, 0.5, 2, '#b45309', side * 8.3, 0.9, z)); }
      for (const z of [-12, -38]) {
        g.add(box(0.15, 2.6, 0.15, '#111827', side * 7.6 - 1, 0.9, z));
        g.add(box(0.15, 2.6, 0.15, '#111827', side * 7.6 + 1, 0.9, z));
        const s = new THREE.Mesh(GEO.plane, this.stationTex);
        s.scale.set(2.8, 1.4, 1); s.position.set(side * 7.6, 3.6, z);
        s.rotation.y = side < 0 ? Math.PI / 5 : -Math.PI / 5;
        g.add(s);
      }
    }
    g.userData.d = L;
    return g;
  }

  makeFOB() { // foot over bridge — very common at Indian stations
    const g = new THREE.Group();
    const col = U.pick(['#64748b', '#1d4ed8', '#7c3aed']);
    for (const side of [-1, 1]) {
      g.add(box(0.5, 8, 0.5, col, side * 6, 0, -0.8));
      g.add(box(0.5, 8, 0.5, col, side * 6, 0, 0.8));
      const stair = box(1.6, 0.3, 9, '#9ca3af', side * 7.3, 4, -5.5);
      stair.rotation.x = -0.75; g.add(stair);
    }
    g.add(box(14, 0.5, 2.4, '#9ca3af', 0, 8, 0));
    g.add(box(14, 1.1, 0.15, col, 0, 8.5, 1.15));
    g.add(box(14, 1.1, 0.15, col, 0, 8.5, -1.15));
    g.add(box(14.4, 0.2, 2.8, '#334155', 0, 10.4, 0));
    for (const side of [-1, 1]) g.add(box(0.2, 1.9, 0.2, col, side * 6.9, 8.5, 0));
    g.userData.d = 12;
    return g;
  }

  makeGate() { // Nawabi style gateway over the track (Lucknow)
    const g = new THREE.Group();
    const stone = '#e2b47c', dark = '#b7804a';
    const tex = archTexture(stone, '#6b4423', 6, 1);
    const front = new THREE.MeshLambertMaterial({ map: tex });
    for (const side of [-1, 1]) {
      g.add(box(3, 11, 4, stone, side * 7.4, 0, 0));
      g.add(part(GEO.cyl, 2.4, 3, 2.4, dark, side * 7.4, 11, 0));
      g.add(part(GEO.dome, 3, 3, 3, '#fff3dc', side * 7.4, 14, 0));
      g.add(part(GEO.cone, 0.4, 1.6, 0.4, '#d4a017', side * 7.4, 15.4, 0));
    }
    const beam = new THREE.Mesh(GEO.box, [mat(stone), mat(stone), mat(dark), mat(dark), front, front]);
    beam.scale.set(12, 3.2, 3.6); beam.position.y = 9.5; g.add(beam);
    g.add(box(12.4, 0.5, 4, dark, 0, 12.7, 0));
    g.add(part(GEO.dome, 3.6, 3.4, 3.6, '#fff3dc', 0, 13.2, 0));
    g.add(part(GEO.cone, 0.5, 2, 0.5, '#d4a017', 0, 14.8, 0));
    g.userData.d = 8;
    return g;
  }

  /* ---------- per-frame update: move scenery towards camera ---------- */
  update(dt, dz) {
    for (let i = this.scenery.length - 1; i >= 0; i--) {
      const o = this.scenery[i];
      o.position.z += dz;
      if (o.position.z - (o.userData.d || 0) > 25) {
        this.scene.remove(o);
        this.scenery.splice(i, 1);
        if (o.userData.smoke) this.smokers.splice(this.smokers.indexOf(o), 1);
      }
    }
    this.cursor[-1] += dz; this.cursor[1] += dz;
    this.nearCursor += dz; this.mastCursor += dz; this.metroCursor += dz;
    this.fillScenery();

    // scroll textures so the ground feels fast
    if (this.trackTex) this.trackTex.offset.y += dz / this.trackTile;
    if (this.groundTex) this.groundTex.offset.y += dz / 10;

    // chimney smoke
    for (const o of this.smokers) {
      if (o.position.z < -150 || Math.random() > dt * 6) continue;
      for (const sp of o.userData.smoke) {
        const v = new THREE.Vector3(sp.x, sp.y, sp.z); o.localToWorld(v);
        this.particles.emit({ x: v.x, y: v.y, z: v.z, vx: U.rand(0.5, 1.5), vy: U.rand(1.5, 3), color: '#9ca3af', size: 2, grow: 5, life: 3, opacity: 0.55 });
      }
    }
    for (const c of this.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 220) c.position.x = -220; }
    this.particles.update(dt, dz);
  }

  render() { this.renderer.render(this.scene, this.camera); }
}
