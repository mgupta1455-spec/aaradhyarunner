'use strict';
/* =========================================================
   util.js — small helpers shared by every other file
   ========================================================= */

const U = {
  rand: (a, b) => a + Math.random() * (b - a),
  randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  chance: p => Math.random() < p,
  isTouch: ('ontouchstart' in window) || navigator.maxTouchPoints > 0,
};

// x position of the three lanes (left, middle, right)
const LANES = [-2.6, 0, 2.6];
// height of a train roof (you can run on top of trains!)
const TRAIN_TOP = 3.6;

/* ---------- material cache: re-use materials = faster game ---------- */
const _matCache = new Map();
function mat(color, emissive) {
  const key = color + '|' + (emissive || '');
  let m = _matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    if (emissive) m.emissive = new THREE.Color(emissive);
    _matCache.set(key, m);
  }
  return m;
}

/* ---------- shared geometries (all have their bottom at y = 0) ---------- */
const GEO = (() => {
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  const boxC = new THREE.BoxGeometry(1, 1, 1);                       // centred box
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14); cyl.translate(0, 0.5, 0);
  const taper = new THREE.CylinderGeometry(0.36, 0.5, 1, 14); taper.translate(0, 0.5, 0);
  const cone = new THREE.ConeGeometry(0.5, 1, 12); cone.translate(0, 0.5, 0);
  const cone4 = new THREE.ConeGeometry(0.5 * Math.SQRT2, 1, 4); cone4.rotateY(Math.PI / 4); cone4.translate(0, 0.5, 0);
  const dome = new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const sphere = new THREE.SphereGeometry(0.5, 12, 8);
  const plane = new THREE.PlaneGeometry(1, 1);
  return { box, boxC, cyl, taper, cone, cone4, dome, sphere, plane };
})();

// Make a mesh from a shared geometry, scaled to w,h,d and placed at x,y,z
function part(geo, w, h, d, color, x = 0, y = 0, z = 0, material) {
  const m = new THREE.Mesh(geo, material || mat(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  return m;
}
function box(w, h, d, color, x = 0, y = 0, z = 0, material) {
  return part(GEO.box, w, h, d, color, x, y, z, material);
}

/* ---------- canvas textures (we draw all graphics in code, no image files) ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// building facade with a grid of windows
function windowTexture(base, glass, lit, cols, rows, litChance = 0.2) {
  cols = Math.max(2, cols); rows = Math.max(2, rows);
  return canvasTex(cols * 16, rows * 20, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      g.fillStyle = Math.random() < litChance ? lit : glass;
      g.fillRect(c * 16 + 3, r * 20 + 4, 10, 12);
    }
  });
}

// facade with Mughal / Awadhi style arches (Lucknow)
function archTexture(base, dark, cols, rows) {
  return canvasTex(cols * 32, rows * 40, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * 32 + 6, y = r * 40 + 8, aw = 20, ah = 28;
      g.fillStyle = dark;
      g.beginPath();
      g.moveTo(x, y + ah); g.lineTo(x, y + 10);
      g.quadraticCurveTo(x, y, x + aw / 2, y - 4);
      g.quadraticCurveTo(x + aw, y, x + aw, y + 10);
      g.lineTo(x + aw, y + ah); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.15)';
    for (let r = 0; r <= rows; r++) g.fillRect(0, r * 40, w, 3);
  });
}

// red brick wall (Kanpur mills)
function brickTexture(base, mortar) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) {
      const off = (r % 2) * 16;
      const v = Math.floor(Math.random() * 30) - 15;
      g.fillStyle = shade(base, v);
      g.fillRect(c * 32 + off + 1, r * 8 + 1, 30, 6);
    }
  });
}

// lighten (+) / darken (-) a hex colour
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = U.clamp((n >> 16) + amt, 0, 255), g = U.clamp(((n >> 8) & 255) + amt, 0, 255), b = U.clamp((n & 255) + amt, 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// text sign / hoarding texture
function signTexture(top, bottom, bg, fg, w = 512, h = 256, border) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = '"Baloo 2", "Noto Sans Devanagari", "Arial Black", sans-serif';
    let size = bottom ? 92 : 120;
    g.font = `800 ${size}px ${font}`;
    while (g.measureText(top).width > w - 40 && size > 20) { size -= 4; g.font = `800 ${size}px ${font}`; }
    g.fillText(top, w / 2, bottom ? h * 0.38 : h / 2);
    if (bottom) {
      let s2 = 64; g.font = `700 ${s2}px ${font}`;
      while (g.measureText(bottom).width > w - 40 && s2 > 16) { s2 -= 4; g.font = `700 ${s2}px ${font}`; }
      g.fillText(bottom, w / 2, h * 0.76);
    }
  });
}

// soft round dot used for particles, glow and the sun
const DOT_TEX = canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});

// small deterministic random generator (used for music so each city's tune is always the same)
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
