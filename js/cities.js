'use strict';
/* =========================================================
   cities.js — the four Indian cities.
   Each city defines: sky colours, ground, train livery, music,
   and "templates" = functions that build the buildings beside the track.
   To add a new city, copy one block and change the values!
   ========================================================= */

/* ---------- shared building helpers ---------- */
function texturedBlock(w, h, d, tex, roofColor) {
  const side = new THREE.MeshLambertMaterial({ map: tex });
  const roof = mat(roofColor);
  const m = new THREE.Mesh(GEO.box, [side, side, roof, roof, side, side]);
  m.scale.set(w, h, d);
  return m;
}
function finish(g, w, d) { g.userData.w = w; g.userData.d = d; return g; }

function makeTree(trunk, leaves) {
  const g = new THREE.Group();
  const h = U.rand(2.5, 4);
  g.add(part(GEO.cyl, 0.6, h, 0.6, trunk));
  const n = U.randi(2, 4);
  for (let i = 0; i < n; i++) {
    const s = U.rand(2.4, 4);
    g.add(part(GEO.sphere, s, s * 0.8, s, U.pick(leaves), U.rand(-1, 1), h + U.rand(-0.5, 1.2), U.rand(-1, 1)));
  }
  return finish(g, 4, 4);
}

function makeChimney(color, band) {
  const g = new THREE.Group();
  const h = U.rand(20, 28);
  g.add(box(3.2, 3, 3.2, shade(color, -20)));
  g.add(part(GEO.taper, 2.2, h, 2.2, color, 0, 3, 0));
  g.add(part(GEO.cyl, 1.7, 1, 1.7, band, 0, 3 + h - 3, 0));
  g.add(part(GEO.cyl, 1.75, 0.8, 1.75, band, 0, 3 + h - 6, 0));
  g.userData.smoke = [new THREE.Vector3(0, 3 + h + 0.5, 0)];
  return finish(g, 4, 4);
}

function makeWaterTank(color) {
  const g = new THREE.Group();
  for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) g.add(box(0.4, 9, 0.4, '#9ca3af', x, 0, z));
  g.add(part(GEO.cyl, 5, 3, 5, color, 0, 9, 0));
  g.add(part(GEO.cone, 5.2, 1.2, 5.2, shade(color, -30), 0, 12, 0));
  return finish(g, 5.5, 5.5);
}

/* =========================================================
   CITY DATA
   ========================================================= */
const CITIES = {

  /* ------------------------------------------------ GHAZIABAD (UP, NCR) */
  ghaziabad: {
    id: 'ghaziabad', name: 'Ghaziabad', hindi: 'गाज़ियाबाद', state: 'Uttar Pradesh',
    tagline: 'Gateway of UP — metro lines, glass towers and NCR rush.',
    price: 0,
    sky: ['#ff8a5b', '#ffd59e'], sun: '#fff1c1', fog: '#f7c9a1', fogNear: 45, fogFar: 210,
    ground: '#8b7d6b', ballast: '#6f6559', hemi: ['#ffe2c6', '#5c4a3a', 0.95], sunLight: ['#ffe7c4', 0.85],
    cardBg: 'linear-gradient(135deg,#ff6b6b,#ffb347)',
    coaches: [
      { body: '#d1d5db', stripe: '#e11d48', roof: '#9ca3af', window: '#1e293b' },   // metro style
      { body: '#1d4ed8', stripe: '#f5f5dc', roof: '#6b7280', window: '#0f172a' },
      { body: '#b91c1c', stripe: '#d1d5db', roof: '#7f1d1d', window: '#111827' },
    ],
    sideOffset: { left: 17, right: 10 },
    metro: true,     // elevated metro viaduct on the left side
    hoardings: [
      { t: 'GARAM CHAI', s: 'Sirf ₹10', bg: '#ffd23f', fg: '#b91c1c' },
      { t: 'WELCOME', s: 'Ghaziabad', bg: '#0ea5e9', fg: '#ffffff' },
      { t: 'NCR RUN', s: 'Daudo India!', bg: '#16a34a', fg: '#fef08a' },
      { t: 'CHOLE KULCHE', s: 'Hot & Fresh', bg: '#f97316', fg: '#fff' },
    ],
    music: { bpm: 128, root: 50, scale: [0, 3, 5, 7, 10], prog: [0, 0, -2, 3], density: 0.35, seed: 11, style: 'electro' },
    templates() {
      const arr = [];
      for (let i = 0; i < 6; i++) { // glass towers
        const w = U.rand(7, 11), h = U.rand(22, 44), d = U.rand(7, 10);
        const g = new THREE.Group();
        g.add(texturedBlock(w, h, d, windowTexture(U.pick(['#55657d', '#4b5d73', '#6b7a8f']), '#8fb8de', '#fff1b8', Math.round(w / 1.6), Math.round(h / 2.4), 0.25), '#3d4757'));
        g.add(box(2.2, 1.8, 2.2, '#e5e7eb', U.rand(-w / 4, w / 4), h, 0));
        g.add(box(0.15, 4, 0.15, '#9ca3af', -w / 3, h, -d / 3));
        arr.push(finish(g, w, d));
      }
      for (let i = 0; i < 5; i++) { // apartment blocks with balconies
        const w = U.rand(9, 13), h = U.rand(12, 21), d = U.rand(8, 11);
        const c = U.pick(['#e8d5b5', '#f2c6a0', '#d9e3e8', '#f0e0c0', '#e6b8a2']);
        const g = new THREE.Group();
        g.add(texturedBlock(w, h, d, windowTexture(c, '#5b6b7c', '#ffe9a8', Math.round(d / 1.8), Math.round(h / 3), 0.2), shade(c, -40)));
        for (let y = 3; y < h - 1; y += 3) for (const sx of [-1, 1]) g.add(box(0.9, 0.25, d * 0.85, '#ffffff', sx * (w / 2 + 0.4), y, 0));
        arr.push(finish(g, w + 1.8, d));
      }
      for (let i = 0; i < 4; i++) { // shop rows
        const w = 6, h = U.rand(5, 8), d = U.rand(10, 14);
        const c = U.pick(['#fde68a', '#fecaca', '#bfdbfe', '#bbf7d0']);
        const g = new THREE.Group();
        g.add(box(w, h, d, c));
        const n = Math.floor(d / 3.2);
        for (let k = 0; k < n; k++) for (const sx of [-1, 1]) {
          const z = -d / 2 + 1.6 + k * 3.2;
          g.add(box(0.1, 2.4, 2.6, U.pick(['#64748b', '#0f766e', '#7c3aed', '#b45309']), sx * (w / 2 + 0.05), 0, z));
          g.add(box(0.2, 0.8, 2.8, U.pick(['#ef4444', '#2563eb', '#16a34a', '#f59e0b']), sx * (w / 2 + 0.12), 2.6, z));
        }
        arr.push(finish(g, w, d));
      }
      arr.push(makeTree('#5b3a1e', ['#2f7d32', '#3f9142']));
      arr.push(makeTree('#5b3a1e', ['#2f7d32', '#3f9142']));
      return arr;
    },
  },

  /* ------------------------------------------------ LUCKNOW (UP) */
  lucknow: {
    id: 'lucknow', name: 'Lucknow', hindi: 'लखनऊ', state: 'Uttar Pradesh',
    tagline: 'City of Nawabs — domes, arches and "Pehle Aap!"',
    price: 1000,
    sky: ['#f59e0b', '#fde7b0'], sun: '#fff7d6', fog: '#f3d9a4', fogNear: 45, fogFar: 210,
    ground: '#a68a64', ballast: '#7d6a52', hemi: ['#fff0cf', '#6b5435', 1.0], sunLight: ['#fff1d0', 0.85],
    cardBg: 'linear-gradient(135deg,#f59e0b,#d97706)',
    coaches: [
      { body: '#7f1d1d', stripe: '#facc15', roof: '#57534e', window: '#1c1917' },
      { body: '#1e3a8a', stripe: '#f5f5dc', roof: '#57534e', window: '#0f172a' },
      { body: '#065f46', stripe: '#fde68a', roof: '#44403c', window: '#111827' },
    ],
    sideOffset: { left: 10, right: 10 },
    gate: true,      // Nawabi gateway arching over the tracks
    hoardings: [
      { t: 'PEHLE AAP!', s: 'Lucknow Welcomes You', bg: '#7c2d12', fg: '#fde68a' },
      { t: 'KABAB CORNER', s: 'Melt in mouth', bg: '#fde047', fg: '#7f1d1d' },
      { t: 'CHIKANKARI', s: 'Handmade in Lucknow', bg: '#fdf2f8', fg: '#9d174d' },
      { t: 'NAWABI CHAI', s: 'Since forever', bg: '#14532d', fg: '#fef3c7' },
    ],
    music: { bpm: 104, root: 52, scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 5, 0, 7], density: 0.3, seed: 23, style: 'dhol' },
    templates() {
      const arr = [];
      const stones = ['#e7c9a0', '#d9a77a', '#f1d6ab', '#e8b98a', '#f3e1c3'];
      for (let i = 0; i < 6; i++) { // havelis with arches + chhatris
        const w = U.rand(8, 12), h = U.rand(7, 12), d = U.rand(10, 14);
        const c = U.pick(stones);
        const g = new THREE.Group();
        g.add(texturedBlock(w, h, d, archTexture(c, '#5b3a1e', Math.round(d / 2.2), Math.round(h / 3.5)), shade(c, -25)));
        g.add(box(w + 0.5, 0.7, d + 0.5, shade(c, -30), 0, h, 0));
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.add(part(GEO.cyl, 1.3, 1.4, 1.3, c, x * (w / 2 - 0.6), h + 0.7, z * (d / 2 - 0.6)));
          g.add(part(GEO.dome, 1.7, 1.6, 1.7, '#fff7e6', x * (w / 2 - 0.6), h + 2.1, z * (d / 2 - 0.6)));
        }
        arr.push(finish(g, w, d));
      }
      for (let i = 0; i < 3; i++) { // domed pavilion with minarets
        const w = 12, h = U.rand(7, 9), d = 12;
        const c = U.pick(stones);
        const g = new THREE.Group();
        g.add(texturedBlock(w, h, d, archTexture(c, '#4a2f17', 5, 2), shade(c, -20)));
        g.add(part(GEO.cyl, 6, 1.5, 6, '#f8ecd4', 0, h, 0));
        g.add(part(GEO.dome, 8, 10, 8, '#fbf3e4', 0, h + 1.5, 0));
        g.add(part(GEO.cone, 0.6, 2.5, 0.6, '#d4a017', 0, h + 6.3, 0));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const mh = h + U.rand(8, 11);
          g.add(part(GEO.cyl, 1.1, mh, 1.1, '#f3e1c3', sx * 5.4, 0, sz * 5.4));
          g.add(part(GEO.cyl, 1.6, 0.4, 1.6, shade(c, -30), sx * 5.4, mh - 3, sz * 5.4));
          g.add(part(GEO.dome, 1.6, 1.8, 1.6, '#fff7e6', sx * 5.4, mh, sz * 5.4));
        }
        arr.push(finish(g, w, d));
      }
      { // clock tower
        const g = new THREE.Group();
        g.add(box(3.4, 20, 3.4, '#c08457'));
        g.add(box(4, 1, 4, '#8b5a2b', 0, 15, 0));
        const face = canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 10); c.moveTo(32, 32); c.lineTo(46, 38); c.stroke(); });
        const fm = new THREE.MeshBasicMaterial({ map: face, transparent: true });
        for (const sx of [-1, 1]) { const p = new THREE.Mesh(GEO.plane, fm); p.scale.set(2.6, 2.6, 1); p.position.set(sx * 1.72, 17.5, 0); p.rotation.y = sx * Math.PI / 2; g.add(p); }
        g.add(part(GEO.cone4, 3.6, 4, 3.6, '#7c2d12', 0, 20, 0));
        arr.push(finish(g, 4, 4));
      }
      arr.push(makeTree('#4a3219', ['#2e6b2f', '#3b7f3a', '#4d8f3c']));
      arr.push(makeTree('#4a3219', ['#2e6b2f', '#3b7f3a', '#4d8f3c']));
      return arr;
    },
  },

  /* ------------------------------------------------ KANPUR (UP) */
  kanpur: {
    id: 'kanpur', name: 'Kanpur', hindi: 'कानपुर', state: 'Uttar Pradesh',
    tagline: 'Manchester of the East — red-brick mills and tall chimneys.',
    price: 2000,
    sky: ['#94a3b8', '#f1d3b3'], sun: '#ffe8c2', fog: '#c9b7a3', fogNear: 35, fogFar: 190,
    ground: '#7a6652', ballast: '#5f5248', hemi: ['#f1e2d0', '#4a3b2f', 0.9], sunLight: ['#ffe0bd', 0.8],
    cardBg: 'linear-gradient(135deg,#b45309,#7c2d12)',
    coaches: [
      { body: '#991b1b', stripe: '#fcd34d', roof: '#57534e', window: '#1c1917' },
      { body: '#1e40af', stripe: '#f5f5dc', roof: '#525252', window: '#0f172a' },
      { body: '#78350f', stripe: '#fed7aa', roof: '#44403c', window: '#1c1917' },
    ],
    sideOffset: { left: 10, right: 10 },
    hoardings: [
      { t: 'KANPUR MILLS', s: 'Est. 1876', bg: '#7f1d1d', fg: '#fde68a' },
      { t: 'GANGA GHAT', s: 'Next exit', bg: '#0369a1', fg: '#ffffff' },
      { t: 'THANDI LASSI', s: 'Ek glass, full mast', bg: '#fef9c3', fg: '#166534' },
      { t: 'CHAMDA & KAPDA', s: 'Kanpur Made', bg: '#f97316', fg: '#1c1917' },
    ],
    music: { bpm: 116, root: 48, scale: [0, 1, 4, 5, 7, 8, 11], prog: [0, 1, 0, -1], density: 0.3, seed: 37, style: 'dhol' },
    templates() {
      const arr = [];
      const brick = brickTexture('#a23b2a', '#d6c7b4');
      const brick2 = brickTexture('#8c3a24', '#c9b8a6');
      for (let i = 0; i < 5; i++) { // mill sheds with saw-tooth roofs + small chimney
        const w = U.rand(11, 15), h = U.rand(6, 8.5), d = U.rand(14, 20);
        const g = new THREE.Group();
        const m = texturedBlock(w, h, d, U.pick([brick, brick2]), '#57534e');
        m.material[0].map.wrapS = m.material[0].map.wrapT = THREE.RepeatWrapping;
        m.material[0].map.repeat.set(3, 2);
        g.add(m);
        const teeth = Math.floor(d / 3.5);
        for (let k = 0; k < teeth; k++) {
          const s = box(w, 0.2, 3.8, '#6b7280', 0, h + 1, -d / 2 + 1.9 + k * 3.5);
          s.rotation.x = 0.5; g.add(s);
          g.add(box(w, 1.8, 0.15, '#93c5d6', 0, h, -d / 2 + 0.2 + k * 3.5));
        }
        if (U.chance(0.6)) {
          g.add(part(GEO.taper, 1.4, 12, 1.4, '#9a3412', w / 4, h, d / 4));
          g.add(part(GEO.cyl, 1.1, 0.6, 1.1, '#f5f5f4', w / 4, h + 10.5, d / 4));
          g.userData.smoke = [new THREE.Vector3(w / 4, h + 12.4, d / 4)];
        }
        arr.push(finish(g, w, d));
      }
      for (let i = 0; i < 3; i++) arr.push(makeChimney(U.pick(['#9a3412', '#b45309', '#7c2d12']), '#f5f5f4'));
      for (let i = 0; i < 3; i++) { // godown with curved roof
        const w = U.rand(9, 11), h = 6, d = U.rand(14, 18);
        const g = new THREE.Group();
        g.add(box(w, h, d, U.pick(['#9ca3af', '#a8a29e', '#94a3b8'])));
        const roofGeo = new THREE.CylinderGeometry(w / 2, w / 2, d, 16, 1, false, -Math.PI / 2, Math.PI);
        roofGeo.rotateX(-Math.PI / 2); roofGeo.rotateY(Math.PI / 2); roofGeo.rotateZ(0);
        const roof = new THREE.Mesh(roofGeo, mat('#6b7280'));
        roof.scale.set(1, 0.5, 1); roof.position.y = h; roof.rotation.y = Math.PI / 2;
        g.add(roof);
        for (const sx of [-1, 1]) g.add(box(0.2, 3.5, 4, '#374151', sx * w / 2, 0, 0));
        arr.push(finish(g, w, d));
      }
      for (let i = 0; i < 4; i++) { // dense old city houses
        const g = new THREE.Group();
        let z = -6;
        while (z < 6) {
          const d = U.rand(2.5, 4), h = U.rand(5, 11), w = U.rand(6, 8);
          const c = U.pick(['#fca5a5', '#fde68a', '#a5f3fc', '#d9f99d', '#e9d5ff', '#fed7aa', '#e5e7eb']);
          g.add(texturedBlock(w, h, d, windowTexture(c, '#334155', '#fde68a', 2, Math.round(h / 3), 0.3), shade(c, -40)));
          g.children[g.children.length - 1].position.z = z + d / 2;
          z += d;
        }
        arr.push(finish(g, 8, 12));
      }
      arr.push(makeWaterTank('#9ca3af'));
      arr.push(makeTree('#4a3219', ['#3f6b2f', '#557a35']));
      return arr;
    },
  },

  /* ------------------------------------------------ SHRIRAMPUR (Maharashtra) */
  shrirampur: {
    id: 'shrirampur', name: 'Shrirampur', hindi: 'श्रीरामपूर', state: 'Maharashtra',
    tagline: 'Sugar-belt town — cane fields, temples and village lanes.',
    price: 3000,
    sky: ['#38bdf8', '#e0f7ff'], sun: '#fffbe6', fog: '#cdeafc', fogNear: 50, fogFar: 220,
    ground: '#7c8b3f', ballast: '#6d5f4c', hemi: ['#e8f7ff', '#4d5a2a', 1.0], sunLight: ['#fffbe8', 0.9],
    cardBg: 'linear-gradient(135deg,#22c55e,#0ea5e9)',
    coaches: [
      { body: '#1e3a8a', stripe: '#fde68a', roof: '#57534e', window: '#0f172a' },
      { body: '#991b1b', stripe: '#fef3c7', roof: '#57534e', window: '#1c1917' },
      { body: '#0f766e', stripe: '#fde68a', roof: '#44403c', window: '#111827' },
    ],
    sideOffset: { left: 10, right: 10 },
    hoardings: [
      { t: 'JAI MAHARASHTRA', s: 'Shrirampur', bg: '#f97316', fg: '#ffffff' },
      { t: 'USACHA RAS', s: 'Fresh sugarcane juice', bg: '#16a34a', fg: '#fef08a' },
      { t: 'VADA PAV', s: 'Garma garam!', bg: '#facc15', fg: '#7c2d12' },
      { t: 'SAKHAR KARKHANA', s: 'Sugar Factory', bg: '#1d4ed8', fg: '#fff' },
    ],
    music: { bpm: 110, root: 53, scale: [0, 2, 4, 7, 9], prog: [0, 5, 7, 5], density: 0.4, seed: 59, style: 'dhol' },
    templates() {
      const arr = [];
      const cane = canvasTex(256, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        for (let i = 0; i < 60; i++) {
          const x = Math.random() * w;
          g.strokeStyle = Math.random() < 0.5 ? '#3f7d20' : '#5a9e2c'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x, h); g.lineTo(x + U.rand(-6, 6), U.rand(10, 40)); g.stroke();
          g.strokeStyle = '#6fbf3a'; g.lineWidth = 2;
          const ty = U.rand(8, 40);
          g.beginPath(); g.moveTo(x, ty); g.quadraticCurveTo(x + 14, ty - 10, x + 24, ty + 8); g.stroke();
          g.beginPath(); g.moveTo(x, ty); g.quadraticCurveTo(x - 14, ty - 10, x - 22, ty + 10); g.stroke();
        }
      });
      const caneMat = new THREE.MeshLambertMaterial({ map: cane, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      for (let i = 0; i < 6; i++) { // sugarcane fields
        const w = U.rand(12, 16), d = U.rand(14, 20);
        const g = new THREE.Group();
        g.add(box(w, 0.3, d, '#5b4a2b'));
        for (let x = -w / 2 + 1; x < w / 2; x += 1.6) {
          const p = new THREE.Mesh(GEO.plane, caneMat);
          p.scale.set(d, 3.6, 1); p.position.set(x, 2.1, 0); p.rotation.y = Math.PI / 2;
          g.add(p);
        }
        arr.push(finish(g, w, d));
      }
      for (let i = 0; i < 6; i++) { // village houses with tiled roofs
        const w = U.rand(5, 7), h = U.rand(3.2, 4.2), d = U.rand(6, 8);
        const c = U.pick(['#f5f0e1', '#9fd3e6', '#f3d38a', '#e9b7c6', '#c7e9b0']);
        const g = new THREE.Group();
        g.add(box(w, h, d, c));
        g.add(part(GEO.cone4, w + 1.4, 2.4, d + 1.4, U.pick(['#c2410c', '#b45309', '#9a3412']), 0, h, 0));
        for (const sx of [-1, 1]) {
          g.add(box(0.1, 2.2, 1.2, '#6b3f1d', sx * (w / 2 + 0.05), 0, 0));
          g.add(box(0.1, 0.9, 0.9, '#1e3a8a', sx * (w / 2 + 0.05), 1.6, d / 4));
        }
        arr.push(finish(g, w + 1.4, d + 1.4));
      }
      for (let i = 0; i < 2; i++) { // temple with shikhara and saffron flag
        const g = new THREE.Group();
        g.add(box(8, 1, 8, '#d6d3d1'));
        g.add(box(5, 4, 5, '#fff7e6', 0, 1, 0));
        g.add(part(GEO.cone, 5.6, 8, 5.6, '#fb923c', 0, 5, 0));
        g.add(part(GEO.sphere, 0.9, 0.9, 0.9, '#eab308', 0, 13, 0));
        g.add(box(0.1, 3, 0.1, '#78350f', 0, 13, 0));
        const flag = box(0.05, 0.9, 1.4, '#f97316', 0, 15.1, 0.7); g.add(flag);
        arr.push(finish(g, 8, 8));
      }
      for (let i = 0; i < 4; i++) arr.push(makeTree('#5b3a1e', ['#2f6b1f', '#3a7d23', '#4a8f2a']));
      arr.push(makeWaterTank('#e5e7eb'));
      arr.push(makeChimney('#b45309', '#fef3c7'));
      return arr;
    },
  },
};

const CITY_ORDER = ['ghaziabad', 'lucknow', 'kanpur', 'shrirampur'];
