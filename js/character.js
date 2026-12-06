'use strict';
/* =========================================================
   character.js — the runners.
   Each runner is built from rounded shapes (capsules, spheres)
   with real body proportions, a face, knees and elbows, and
   physically-based (MeshStandard) materials for skin and cloth.
   Clothes are OUTFIT ITEMS that can be bought and mixed in the
   Wardrobe. All runners and outfits are original to this game.
   ========================================================= */

/* ---------------------------------------------------------------- OUTFIT CATALOGUE
   slot: top | bottom | shoes | head | acc
   style decides the shape, c1/c2 are the colours, price 0 = free */
const OUTFIT_SLOTS = [
  { id: 'top', name: 'Tops', icon: '👕' },
  { id: 'bottom', name: 'Bottoms', icon: '👖' },
  { id: 'shoes', name: 'Shoes', icon: '👟' },
  { id: 'head', name: 'Headwear', icon: '🧢' },
  { id: 'acc', name: 'Extras', icon: '🎒' },
];

const OUTFITS = [
  // ---- tops
  { id: 'tee_orange', slot: 'top', name: 'Orange Tee', price: 0, style: 'tee', c1: '#ff7a00', c2: '#ffffff' },
  { id: 'tee_green', slot: 'top', name: 'Green Tee', price: 0, style: 'tee', c1: '#16a34a', c2: '#fef08a' },
  { id: 'kurti_pink', slot: 'top', name: 'Pink Kurti', price: 0, style: 'kurta', c1: '#ec4899', c2: '#fde68a' },
  { id: 'jersey_blue', slot: 'top', name: 'Blue Cricket Jersey', price: 0, style: 'jersey', c1: '#0ea5e9', c2: '#facc15' },
  { id: 'tank_purple', slot: 'top', name: 'Purple Vest', price: 0, style: 'tank', c1: '#8b5cf6', c2: '#ffffff' },
  { id: 'tee_white', slot: 'top', name: 'Classic White Tee', price: 300, style: 'tee', c1: '#f1f5f9', c2: '#0f172a' },
  { id: 'hoodie_grey', slot: 'top', name: 'Grey Hoodie', price: 800, style: 'hoodie', c1: '#6b7280', c2: '#d1d5db' },
  { id: 'hoodie_red', slot: 'top', name: 'Red Hoodie', price: 900, style: 'hoodie', c1: '#dc2626', c2: '#fecaca' },
  { id: 'kurta_white', slot: 'top', name: 'White Kurta', price: 700, style: 'kurta', c1: '#f8fafc', c2: '#d4a017' },
  { id: 'kurta_festive', slot: 'top', name: 'Festive Kurta', price: 1200, style: 'kurta', c1: '#f97316', c2: '#fde047' },
  { id: 'jersey_orange', slot: 'top', name: 'Champions Jersey', price: 1000, style: 'jersey', c1: '#f97316', c2: '#1e3a8a' },
  { id: 'jacket_denim', slot: 'top', name: 'Denim Jacket', price: 1500, style: 'jacket', c1: '#1e40af', c2: '#f5f5f5' },
  { id: 'jacket_biker', slot: 'top', name: 'Biker Jacket', price: 2000, style: 'jacket', c1: '#1f2937', c2: '#ef4444' },
  // ---- bottoms
  { id: 'shorts_navy', slot: 'bottom', name: 'Navy Shorts', price: 0, style: 'shorts', c1: '#1e3a8a' },
  { id: 'shorts_mustard', slot: 'bottom', name: 'Mustard Shorts', price: 0, style: 'shorts', c1: '#d97706' },
  { id: 'joggers_purple', slot: 'bottom', name: 'Purple Joggers', price: 0, style: 'joggers', c1: '#4c1d95', c2: '#f5f5f5' },
  { id: 'track_black', slot: 'bottom', name: 'Track Pants', price: 0, style: 'joggers', c1: '#111827', c2: '#f97316' },
  { id: 'cargo_teal', slot: 'bottom', name: 'Teal Cargos', price: 0, style: 'cargo', c1: '#0f766e' },
  { id: 'jeans_blue', slot: 'bottom', name: 'Blue Jeans', price: 600, style: 'jeans', c1: '#1d4ed8' },
  { id: 'jeans_black', slot: 'bottom', name: 'Black Jeans', price: 700, style: 'jeans', c1: '#1f2937' },
  { id: 'cargo_khaki', slot: 'bottom', name: 'Khaki Cargos', price: 800, style: 'cargo', c1: '#8a8a5c' },
  { id: 'pyjama_white', slot: 'bottom', name: 'Kurta Pyjama', price: 900, style: 'loose', c1: '#f5f5f4' },
  // ---- shoes
  { id: 'sneak_white', slot: 'shoes', name: 'White Sneakers', price: 0, style: 'sneaker', c1: '#ffffff', c2: '#e11d48' },
  { id: 'sneak_yellow', slot: 'shoes', name: 'Yellow Sneakers', price: 0, style: 'sneaker', c1: '#facc15', c2: '#111827' },
  { id: 'sneak_green', slot: 'shoes', name: 'Green Sneakers', price: 0, style: 'sneaker', c1: '#22c55e', c2: '#ffffff' },
  { id: 'sneak_pink', slot: 'shoes', name: 'Pink Sneakers', price: 0, style: 'sneaker', c1: '#f43f5e', c2: '#ffffff' },
  { id: 'sneak_blue', slot: 'shoes', name: 'Blue Sneakers', price: 0, style: 'sneaker', c1: '#1d4ed8', c2: '#ffffff' },
  { id: 'kolhapuri', slot: 'shoes', name: 'Kolhapuri Chappals', price: 700, style: 'sandal', c1: '#92400e', c2: '#d97706' },
  { id: 'boots', slot: 'shoes', name: 'High-top Boots', price: 1000, style: 'boot', c1: '#78350f', c2: '#1c1917' },
  { id: 'sneak_gold', slot: 'shoes', name: 'Gold Kicks', price: 1500, style: 'sneaker', c1: '#eab308', c2: '#fef9c3', shiny: true },
  // ---- headwear
  { id: 'head_none', slot: 'head', name: 'No Hat', price: 0, style: 'none' },
  { id: 'cap_red', slot: 'head', name: 'Red Cap', price: 0, style: 'cap', c1: '#e11d48' },
  { id: 'capback_yellow', slot: 'head', name: 'Backward Cap', price: 0, style: 'capback', c1: '#facc15' },
  { id: 'band_orange', slot: 'head', name: 'Sports Headband', price: 0, style: 'headband', c1: '#f97316' },
  { id: 'cap_black', slot: 'head', name: 'Black Snapback', price: 400, style: 'cap', c1: '#111827' },
  { id: 'beanie', slot: 'head', name: 'Winter Beanie', price: 500, style: 'beanie', c1: '#0891b2', c2: '#f5f5f5' },
  { id: 'bandana', slot: 'head', name: 'Gamchha Bandana', price: 600, style: 'bandana', c1: '#dc2626', c2: '#ffffff' },
  // ---- extras
  { id: 'acc_none', slot: 'acc', name: 'Nothing', price: 0, style: 'none' },
  { id: 'backpack', slot: 'acc', name: 'School Backpack', price: 0, style: 'backpack', c1: '#334155', c2: '#e11d48' },
  { id: 'jhola', slot: 'acc', name: 'Jhola Bag', price: 400, style: 'satchel', c1: '#a16207', c2: '#fde68a' },
  { id: 'shades', slot: 'acc', name: 'Cool Shades', price: 500, style: 'shades', c1: '#0f172a' },
  { id: 'muffler', slot: 'acc', name: 'Woollen Muffler', price: 600, style: 'scarf', c1: '#b91c1c', c2: '#fde68a' },
  { id: 'headphones', slot: 'acc', name: 'Headphones', price: 900, style: 'headphones', c1: '#111827', c2: '#ef4444' },
];
const getItem = id => OUTFITS.find(o => o.id === id);

/* ---------------------------------------------------------------- RUNNERS */
const RUNNERS = [
  { id: 'raju', name: 'Raju', price: 0, desc: 'Street-smart chai lover from the station.', skin: '#b97a4a', hair: '#1a1a1a', hairStyle: 'short', build: 'm',
    outfit: { top: 'tee_orange', bottom: 'shorts_navy', shoes: 'sneak_white', head: 'cap_red', acc: 'backpack' } },
  { id: 'priya', name: 'Priya', price: 1000, desc: 'Fastest feet in the Nawabi lanes.', skin: '#c98d62', hair: '#141414', hairStyle: 'bun', build: 'f',
    outfit: { top: 'kurti_pink', bottom: 'joggers_purple', shoes: 'sneak_yellow', head: 'head_none', acc: 'acc_none' } },
  { id: 'arjun', name: 'Arjun', price: 2000, desc: 'Gully-cricket all-rounder.', skin: '#9a6438', hair: '#202020', hairStyle: 'short', build: 'm',
    outfit: { top: 'jersey_blue', bottom: 'track_black', shoes: 'sneak_green', head: 'band_orange', acc: 'acc_none' } },
  { id: 'meera', name: 'Meera', price: 3500, desc: 'Parkour queen of the mill rooftops.', skin: '#d6a06c', hair: '#3b2314', hairStyle: 'pony', build: 'f',
    outfit: { top: 'tank_purple', bottom: 'cargo_teal', shoes: 'sneak_pink', head: 'head_none', acc: 'acc_none' } },
  { id: 'golu', name: 'Golu', price: 5000, desc: 'Sugarcane-powered sprinter.', skin: '#a8703f', hair: '#111111', hairStyle: 'spiky', build: 'm',
    outfit: { top: 'tee_green', bottom: 'shorts_mustard', shoes: 'sneak_blue', head: 'capback_yellow', acc: 'backpack' } },
];
const getRunner = id => RUNNERS.find(r => r.id === id) || RUNNERS[0];
// the outfit a runner is currently wearing (saved choices on top of the defaults)
const getOutfit = id => Object.assign({}, getRunner(id).outfit, (Save.d.outfits || {})[id] || {});
const ownsItem = id => { const it = getItem(id); return !!it && (it.price === 0 || (Save.d.items || []).includes(id)); };

/* ---------------------------------------------------------------- materials & geometry */
const _cmat = new Map();
function cmat(color, rough = 0.85, metal = 0, emissive) {
  const k = color + rough + metal + (emissive || '');
  if (!_cmat.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) m.emissive = new THREE.Color(emissive);
    _cmat.set(k, m);
  }
  return _cmat.get(k);
}
const _cgeo = new Map();
// capsule hanging DOWN from its pivot (top at y = 0)
function limbGeo(r, len) {
  const k = 'L' + r + '_' + len;
  if (!_cgeo.has(k)) { const g = new THREE.CapsuleGeometry(r, len, 6, 12); g.translate(0, -(len / 2 + r) + r, 0); _cgeo.set(k, g); }
  return _cgeo.get(k);
}
const SPH = new THREE.SphereGeometry(1, 24, 16);
const SPH_LO = new THREE.SphereGeometry(1, 12, 8);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const HAIRCAP = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
const HALFSPH = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const RBOX = (() => { const g = new THREE.CapsuleGeometry(0.5, 1, 4, 12); return g; })();

function M(geo, material, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  return m;
}
const L = (r, len, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(limbGeo(r, len), material); m.position.set(x, y, z); return m; };

const _jerseyTex = new Map();
function jerseyBackTex(num, c) {
  const k = num + c;
  if (!_jerseyTex.has(k)) _jerseyTex.set(k, canvasTex(64, 64, g => {
    g.clearRect(0, 0, 64, 64); g.fillStyle = c; g.font = 'bold 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 32, 34);
  }));
  return _jerseyTex.get(k);
}
const CHECK_TEX = canvasTex(32, 32, g => {
  g.fillStyle = '#dc2626'; g.fillRect(0, 0, 32, 32); g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 32; i += 8) { g.fillRect(i, 0, 3, 32); g.fillRect(0, i, 32, 3); }
});

/* ================================================================ RUNNER */
class Runner {
  constructor(base, outfit) {
    this.root = new THREE.Group();
    this.phase = 0;
    this.build(base, outfit || base.outfit);
  }

  build(base, outfit) {
    outfit = outfit || base.outfit;
    this.base = base; this.outfit = outfit;
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    const R = this.root, F = base.build === 'f';
    const top = getItem(outfit.top) || getItem('tee_orange');
    const bot = getItem(outfit.bottom) || getItem('shorts_navy');
    const shoe = getItem(outfit.shoes) || getItem('sneak_white');
    const head = getItem(outfit.head) || getItem('head_none');
    const acc = getItem(outfit.acc) || getItem('acc_none');

    const skin = cmat(base.skin, 0.55), skinDark = cmat(shade(base.skin, -25), 0.6);
    const hair = cmat(base.hair, 0.7);
    const cloth = cmat(top.c1, 0.9), trim = cmat(top.c2 || top.c1, 0.85);
    const pants = cmat(bot.c1, 0.9);
    const longSleeve = ['hoodie', 'kurta', 'jacket'].includes(top.style);
    const longPants = bot.style !== 'shorts';
    const sh = F ? 0.88 : 1;                     // shoulder width factor

    /* ---- hips (root of upper & lower body) */
    this.hips = new THREE.Group(); this.hips.position.y = 0.94; R.add(this.hips);
    this.hips.add(M(SPH, pants, 0.175 * (F ? 1.05 : 1), 0.12, 0.12, 0, 0.01, 0));
    if (bot.style === 'cargo' || bot.style === 'jeans') this.hips.add(M(CYL, cmat('#3f2a14', 0.6), 0.165, 0.025, 0.115, 0, 0.09, 0)); // belt

    /* ---- torso */
    this.torso = new THREE.Group(); this.hips.add(this.torso);
    const T = this.torso;
    T.add(M(CYL, cloth, 0.15, 0.24, 0.105, 0, 0.14, 0));                           // belly
    T.add(M(SPH, cloth, 0.2 * sh, 0.17, 0.125, 0, 0.33, 0));                         // chest
    T.add(M(SPH, cloth, 0.21 * sh, 0.075, 0.11, 0, 0.44, 0));                       // shoulders line
    if (F) for (const x of [-0.065, 0.065]) T.add(M(SPH, cloth, 0.06, 0.055, 0.05, x, 0.34, -0.1));
    if (top.style === 'tank') { for (const x of [-0.13, 0.13]) T.add(M(SPH, skin, 0.07, 0.06, 0.08, x * sh, 0.45, 0)); T.add(M(SPH, skin, 0.08, 0.05, 0.05, 0, 0.45, -0.08)); }
    // neck & head
    T.add(M(CYL, skin, 0.05, 0.1, 0.05, 0, 0.52, 0));
    if (top.style === 'jersey' || top.style === 'jacket' || top.style === 'kurta') T.add(M(CYL, trim, 0.065, 0.035, 0.06, 0, 0.485, 0)); // collar
    this.head = new THREE.Group(); this.head.position.y = 0.57; T.add(this.head);
    this.buildHead(base, head, acc, F);

    // top style extras
    if (top.style === 'kurta') {
      const skirtMat = cloth.clone(); skirtMat.side = THREE.DoubleSide;
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.215, 0.36, 20, 1, true), skirtMat);
      skirt.position.y = -0.17; this.hips.add(skirt);
      this.hips.add(M(CYL, trim, 0.218, 0.03, 0.218, 0, -0.35, 0));
      T.add(M(SPH, trim, 0.012, 0.13, 0.01, 0, 0.36, -0.125));                     // placket
    }
    if (top.style === 'hoodie') {
      T.add(M(SPH, cloth, 0.13, 0.11, 0.08, 0, 0.47, 0.11));                        // hood
      T.add(M(SPH, trim, 0.1, 0.06, 0.03, 0, 0.17, -0.1));                          // pocket
      for (const x of [-0.035, 0.035]) T.add(M(CYL, trim, 0.006, 0.12, 0.006, x, 0.37, -0.122));
    }
    if (top.style === 'jacket') {
      T.add(M(SPH, trim, 0.045, 0.15, 0.02, 0, 0.32, -0.112));                        // inner shirt
      for (const x of [-0.075, 0.075]) T.add(M(SPH, cloth, 0.05, 0.07, 0.03, x, 0.44, -0.1)); // lapels
      T.add(M(CYL, cloth, 0.155, 0.04, 0.11, 0, 0.03, 0));
    }
    if (top.style === 'jersey') {
      T.add(M(CYL, trim, 0.202 * sh, 0.035, 0.127, 0, 0.3, 0));                      // stripe
      const num = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: jerseyBackTex(base.id === 'arjun' ? '7' : '10', top.c2), transparent: true }));
      num.scale.set(0.18, 0.18, 1); num.position.set(0, 0.32, 0.127); T.add(num);
    }

    /* ---- arms (shoulder → elbow → hand) */
    this.arms = []; this.forearms = [];
    for (const sx of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(sx * 0.215 * sh, 0.43, 0); a.rotation.z = sx * 0.08;
      a.add(L(0.048, 0.2, longSleeve ? cloth : skin));
      if (!longSleeve && top.style !== 'tank') a.add(L(0.058, 0.08, cloth));          // short sleeve
      const fa = new THREE.Group(); fa.position.y = -0.255; a.add(fa);
      fa.add(L(0.042, 0.19, longSleeve ? cloth : skin));
      if (longSleeve) fa.add(L(0.046, 0.02, trim, 0, -0.2, 0));                       // cuff
      fa.add(M(SPH, skin, 0.042, 0.055, 0.03, 0, -0.29, -0.005));                     // hand
      fa.add(M(SPH, skin, 0.014, 0.03, 0.014, sx * -0.03, -0.27, -0.02));             // thumb
      T.add(a); this.arms.push(a); this.forearms.push(fa);
    }

    /* ---- legs (hip → knee → foot) */
    this.legs = []; this.shins = [];
    const wide = bot.style === 'loose' ? 1.25 : bot.style === 'cargo' ? 1.1 : 1;
    for (const sx of [-1, 1]) {
      const l = new THREE.Group(); l.position.set(sx * 0.095, 0, 0);
      l.add(L(0.07, 0.3, longPants ? pants : skin));
      if (!longPants) l.add(L(0.083, 0.13, pants));
      else if (wide > 1) l.add(L(0.07 * wide, 0.3, pants));
      if (bot.style === 'cargo') l.add(M(SPH, pants, 0.03, 0.06, 0.05, sx * 0.075, -0.24, 0));
      if (bot.style === 'joggers') l.add(M(CYL, cmat(bot.c2 || '#ffffff'), 0.008, 0.36, 0.012, sx * 0.07, -0.2, 0));
      const sn = new THREE.Group(); sn.position.y = -0.395; l.add(sn);
      sn.add(L(0.055, 0.32, longPants ? pants : skin));
      if (longPants && wide > 1) sn.add(L(0.055 * wide, 0.3, pants));
      if (bot.style === 'joggers') { sn.add(L(0.06, 0.02, pants, 0, -0.39, 0)); sn.add(M(CYL, cmat(bot.c2 || '#fff'), 0.008, 0.36, 0.012, sx * 0.058, -0.38, 0)); }
      if (bot.style === 'jeans') sn.add(L(0.06, 0.01, cmat(shade(bot.c1, 40)), 0, -0.4, 0));
      const foot = new THREE.Group(); foot.position.y = -0.43; sn.add(foot);
      this.buildShoe(foot, shoe, skin);
      this.hips.add(l); this.legs.push(l); this.shins.push(sn);
    }

    /* ---- extras that hang on the body */
    if (acc.style === 'backpack') {
      T.add(M(RBOX, cmat(acc.c1, 0.8), 0.26, 0.2, 0.13, 0, 0.29, 0.17));
      T.add(M(RBOX, cmat(acc.c2, 0.8), 0.2, 0.06, 0.06, 0, 0.2, 0.24));
      for (const x of [-0.1, 0.1]) T.add(M(CYL, cmat(acc.c1, 0.8), 0.025, 0.3, 0.012, x, 0.33, -0.12));
    } else if (acc.style === 'satchel') {
      const strap = M(CYL, cmat(acc.c2, 0.8), 0.018, 0.62, 0.01, 0, 0.28, -0.13); strap.rotation.z = 0.75; T.add(strap);
      const strapB = M(CYL, cmat(acc.c2, 0.8), 0.018, 0.62, 0.01, 0, 0.28, 0.13); strapB.rotation.z = 0.75; T.add(strapB);
      this.hips.add(M(RBOX, cmat(acc.c1, 0.9), 0.06, 0.12, 0.2, 0.2, 0.0, 0));
    } else if (acc.style === 'scarf') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.032, 10, 20), cmat(acc.c1, 0.95));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; T.add(ring);
      T.add(M(RBOX, cmat(acc.c1, 0.95), 0.06, 0.12, 0.03, 0.06, 0.38, -0.13));
      T.add(M(CYL, cmat(acc.c2), 0.062, 0.02, 0.032, 0.06, 0.25, -0.13));
    }

    /* ---- hoverboard (hidden until used) */
    this.board = new THREE.Group();
    const deck = M(RBOX, cmat('#06b6d4', 0.3, 0.3, '#0e7490'), 0.36, 0.45, 0.05); deck.rotation.x = Math.PI / 2;
    this.board.add(deck);
    this.board.add(M(CYL, cmat('#facc15', 0.4, 0.2, '#a16207'), 0.2, 0.012, 0.55, 0, 0.03, 0));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT_TEX, color: 0x22d3ee, transparent: true, opacity: 0.8, depthWrite: false }));
    glow.scale.set(1.8, 1.8, 1); glow.position.y = -0.2; this.board.add(glow);
    this.board.position.y = 0.05; this.board.visible = false; R.add(this.board);

    /* ---- rocket pack (hidden until used) */
    this.jet = new THREE.Group();
    for (const sx of [-1, 1]) {
      this.jet.add(M(CYL, cmat('#9ca3af', 0.3, 0.8), 0.07, 0.34, 0.07, sx * 0.08, 0.28, 0));
      this.jet.add(M(HALFSPH, cmat('#ef4444', 0.4), 0.07, 0.08, 0.07, sx * 0.08, 0.45, 0));
    }
    this.jet.position.set(0, 0, 0.2); this.jet.visible = false; T.add(this.jet);
  }

  buildHead(base, head, acc, F) {
    const H = this.head;
    const skin = cmat(base.skin, 0.55), hair = cmat(base.hair, 0.7);
    H.add(M(SPH, skin, 0.105, 0.125, 0.112, 0, 0.11, 0));                              // skull + face
    H.add(M(SPH, skin, 0.085, 0.07, 0.09, 0, 0.05, -0.02));                            // jaw
    for (const x of [-1, 1]) H.add(M(SPH_LO, skin, 0.018, 0.03, 0.014, x * 0.105, 0.1, 0.005)); // ears
    // eyes
    const white = cmat('#f8fafc', 0.3), iris = cmat('#2b1a10', 0.2), brow = cmat(shade(base.hair, 10), 0.8);
    for (const x of [-0.04, 0.04]) {
      H.add(M(SPH_LO, white, 0.02, 0.015, 0.01, x, 0.12, -0.1));
      H.add(M(SPH_LO, iris, 0.01, 0.011, 0.006, x, 0.12, -0.108));
      H.add(M(SPH_LO, cmat('#ffffff', 0.1), 0.003, 0.003, 0.002, x + 0.003, 0.124, -0.113));
      const b = M(SPH_LO, brow, 0.026, 0.006, 0.008, x, 0.148, -0.098); b.rotation.z = x > 0 ? -0.12 : 0.12; H.add(b);
    }
    H.add(M(SPH_LO, cmat(shade(base.skin, -15), 0.55), 0.016, 0.026, 0.02, 0, 0.09, -0.112));  // nose
    H.add(M(SPH_LO, cmat(F ? '#a23b4b' : '#7a3a2e', 0.5), 0.024, 0.006, 0.01, 0, 0.055, -0.1)); // lips
    if (F) for (const x of [-0.06, 0.06]) H.add(M(SPH_LO, cmat('#e58a8a', 0.6), 0.016, 0.01, 0.005, x, 0.085, -0.093)); // blush

    // hair
    const cap = M(HAIRCAP, hair, 0.112, 0.132, 0.12, 0, 0.115, 0.004); cap.rotation.x = 0.38; H.add(cap);
    if (base.hairStyle === 'bun') {
      H.add(M(SPH, hair, 0.06, 0.055, 0.06, 0, 0.2, 0.08));
      H.add(M(SPH, hair, 0.1, 0.11, 0.06, 0, 0.08, 0.06));
    } else if (base.hairStyle === 'pony') {
      const tail = L(0.035, 0.2, hair, 0, 0.17, 0.11); tail.rotation.x = 0.5; H.add(tail);
      H.add(M(SPH, hair, 0.1, 0.1, 0.06, 0, 0.09, 0.06));
      H.add(M(CYL, cmat('#fde047'), 0.03, 0.02, 0.03, 0, 0.165, 0.115));
    } else if (base.hairStyle === 'spiky') {
      for (let i = 0; i < 7; i++) {
        const c = M(GEO.cone, hair, 0.05, 0.08, 0.05, (i - 3) * 0.028, 0.2, -0.02 + (i % 2) * 0.03);
        c.rotation.z = (i - 3) * -0.15; H.add(c);
      }
    }

    // headwear
    const hc = head.c1 ? cmat(head.c1, 0.85) : null;
    if (head.style === 'cap' || head.style === 'capback') {
      H.add(M(HALFSPH, hc, 0.118, 0.085, 0.124, 0, 0.165, 0));
      const back = head.style === 'capback' ? -1 : 1;
      const visor = M(CYL, hc, 0.08, 0.012, 0.09, 0, 0.17, -0.12 * back); H.add(visor);
      H.add(M(SPH_LO, hc, 0.015, 0.008, 0.015, 0, 0.25, 0));
    } else if (head.style === 'headband') {
      H.add(M(CYL, hc, 0.113, 0.03, 0.12, 0, 0.155, 0.003));
      for (const r of [-0.4, 0.4]) { const t = M(RBOX, hc, 0.012, 0.08, 0.025, r * 0.05, 0.12, 0.13); t.rotation.z = r; H.add(t); }
    } else if (head.style === 'beanie') {
      const b = M(HALFSPH, hc, 0.12, 0.13, 0.126, 0, 0.15, 0.006); H.add(b);
      H.add(M(CYL, cmat(head.c2, 0.95), 0.123, 0.035, 0.129, 0, 0.15, 0.006));
      H.add(M(SPH, cmat(head.c2, 0.95), 0.03, 0.03, 0.03, 0, 0.29, 0.006));
    } else if (head.style === 'bandana') {
      const bm = new THREE.MeshStandardMaterial({ map: CHECK_TEX, roughness: 0.9 });
      H.add(M(HALFSPH, bm, 0.117, 0.09, 0.124, 0, 0.16, 0.003));
      H.add(M(SPH_LO, bm, 0.03, 0.025, 0.03, 0, 0.17, 0.13));
      const tail = M(RBOX, bm, 0.02, 0.08, 0.02, 0.01, 0.12, 0.14); tail.rotation.z = 0.3; H.add(tail);
    }

    // face / head accessories
    if (acc.style === 'shades') {
      const g = cmat(acc.c1, 0.15, 0.6);
      for (const x of [-0.042, 0.042]) H.add(M(SPH_LO, g, 0.032, 0.02, 0.008, x, 0.122, -0.114));
      const bridge = M(CYL, g, 0.006, 0.02, 0.006, 0, 0.128, -0.118); bridge.rotation.z = Math.PI / 2; H.add(bridge);
      for (const x of [-1, 1]) H.add(M(CYL, g, 0.004, 0.004, 0.1, x * 0.1, 0.128, -0.06));
    } else if (acc.style === 'headphones') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 24, Math.PI), cmat(acc.c1, 0.4));
      band.position.y = 0.11; H.add(band);
      for (const x of [-1, 1]) {
        const cup = M(CYL, cmat(acc.c2, 0.4), 0.042, 0.03, 0.042, x * 0.125, 0.1, 0);
        cup.rotation.z = Math.PI / 2; H.add(cup);
      }
    }
  }

  buildShoe(foot, s, skin) {
    const c1 = cmat(s.c1, s.shiny ? 0.25 : 0.6, s.shiny ? 0.7 : 0), c2 = cmat(s.c2 || '#ffffff', 0.7);
    if (s.style === 'sandal') {
      const sole = M(RBOX, skin, 0.075, 0.12, 0.045, 0, 0.02, -0.04); sole.rotation.x = Math.PI / 2; foot.add(sole);
      foot.add(M(CYL, c1, 0.055, 0.02, 0.13, 0, -0.035, -0.04));
      foot.add(M(CYL, c2, 0.05, 0.015, 0.03, 0, 0.03, -0.07));
      return;
    }
    const body = M(RBOX, c1, 0.1, 0.13, 0.075, 0, 0.015, -0.045); body.rotation.x = Math.PI / 2; foot.add(body);
    foot.add(M(CYL, c2, 0.06, 0.025, 0.15, 0, -0.04, -0.045));                          // sole
    foot.add(M(SPH_LO, c2, 0.03, 0.012, 0.03, 0, 0.055, -0.075));                       // laces
    if (s.style === 'boot') foot.add(M(CYL, c1, 0.065, 0.12, 0.065, 0, 0.03, 0.0));
  }

  /* state = { mode: 'idle'|'run'|'jump'|'roll'|'fly'|'dead', speed, lean, rollP, deadT, board, turn } */
  update(dt, st) {
    const { hips, torso, arms, legs, head, forearms, shins } = this;
    this.phase += dt * (st.mode === 'idle' ? 2 : 4 + st.speed * 0.42);
    const ph = this.phase;
    // reset pose
    this.root.rotation.set(0, 0, 0);
    hips.rotation.set(0, 0, 0); hips.position.set(0, 0.94, 0);
    torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * 0.08));
    legs.forEach(l => l.rotation.set(0, 0, 0));
    forearms.forEach(f => f.rotation.set(0, 0, 0));
    shins.forEach(s => s.rotation.set(0, 0, 0));
    this.root.scale.set(1, 1, 1);
    this.board.visible = !!st.board;
    this.jet.visible = st.mode === 'fly';

    const onBoard = st.board && st.mode === 'run';
    if (onBoard) {                                     // surfing stance
      hips.position.y = 0.88 + Math.sin(ph * 0.5) * 0.03;
      this.root.rotation.y = 0.55;
      torso.rotation.x = -0.15; torso.rotation.y = -0.3;
      legs[0].rotation.x = 0.35; legs[1].rotation.x = -0.35;
      shins[0].rotation.x = -0.5; shins[1].rotation.x = -0.4;
      arms[0].rotation.z = -1.0 + Math.sin(ph) * 0.1; arms[1].rotation.z = 1.0 - Math.sin(ph) * 0.1;
      forearms[0].rotation.x = 0.4; forearms[1].rotation.x = 0.4;
      this.board.position.y = 0.1 + Math.sin(ph * 0.5) * 0.03;
      this.board.rotation.y = -0.55;
    } else if (st.mode === 'idle') {
      hips.position.y = 0.94 + Math.sin(ph) * 0.006;
      torso.rotation.x = Math.sin(ph) * 0.015;
      arms[0].rotation.z = -0.1; arms[1].rotation.z = 0.1;
      arms[1].rotation.x = Math.sin(ph * 0.7) * 0.08;
      forearms[0].rotation.x = 0.15; forearms[1].rotation.x = 0.2;
      legs[0].rotation.z = -0.04; legs[1].rotation.z = 0.04;
      head.rotation.y = Math.sin(ph * 0.4) * 0.25; head.rotation.x = Math.sin(ph * 0.3) * 0.05;
    } else if (st.mode === 'run') {
      const s = Math.sin(ph), c = Math.cos(ph);
      legs[0].rotation.x = s * 0.85; legs[1].rotation.x = -s * 0.85;
      // knees bend most while the leg swings forward
      shins[0].rotation.x = -Math.max(0, c) * 1.5 - 0.15; shins[1].rotation.x = -Math.max(0, -c) * 1.5 - 0.15;
      arms[0].rotation.x = -s * 0.75; arms[1].rotation.x = s * 0.75;
      forearms[0].rotation.x = 1.25 + s * 0.2; forearms[1].rotation.x = 1.25 - s * 0.2;
      hips.position.y = 0.92 + Math.abs(c) * 0.06;
      hips.rotation.y = s * 0.12;
      torso.rotation.x = -0.2; torso.rotation.y = -s * 0.22;
      head.rotation.y = s * 0.1; head.rotation.x = 0.1;
    } else if (st.mode === 'jump') {
      legs[0].rotation.x = 0.9; shins[0].rotation.x = -1.3;
      legs[1].rotation.x = -0.3; shins[1].rotation.x = -0.9;
      arms[0].rotation.x = -2.5; arms[1].rotation.x = -2.2;
      arms[0].rotation.z = -0.35; arms[1].rotation.z = 0.35;
      forearms[0].rotation.x = 0.3; forearms[1].rotation.x = 0.3;
      torso.rotation.x = -0.25;
      if (st.board) { this.board.position.y = 0.05; this.board.rotation.y = 0; }
    } else if (st.mode === 'roll') {
      hips.position.y = 0.5;
      hips.rotation.x = -st.rollP * Math.PI * 2;
      legs[0].rotation.x = 1.9; legs[1].rotation.x = 1.9;
      shins[0].rotation.x = -2.3; shins[1].rotation.x = -2.3;
      arms[0].rotation.x = 1.3; arms[1].rotation.x = 1.3;
      forearms[0].rotation.x = 1.6; forearms[1].rotation.x = 1.6;
      torso.rotation.x = -0.7; head.rotation.x = 0.5;
    } else if (st.mode === 'fly') {
      torso.rotation.x = -0.45;
      legs[0].rotation.x = 0.3 + Math.sin(ph) * 0.12; legs[1].rotation.x = 0.3 - Math.sin(ph) * 0.12;
      shins[0].rotation.x = -0.4; shins[1].rotation.x = -0.6;
      arms[0].rotation.z = -0.9; arms[1].rotation.z = 0.9;
      forearms[0].rotation.x = 0.3; forearms[1].rotation.x = 0.3;
      head.rotation.x = 0.35;
    } else if (st.mode === 'dead') {
      const t = Math.min(1, st.deadT * 3);
      this.root.rotation.x = t * 1.45;
      hips.position.y = 0.94 - t * 0.6;
      arms[0].rotation.z = -t * 1.4; arms[1].rotation.z = t * 1.4;
      legs[0].rotation.x = t * 0.3; shins[0].rotation.x = -t * 0.6;
      head.rotation.x = -t * 0.4;
    }
    if (!onBoard) { this.board.rotation.y = 0; this.board.position.y = 0.05; }
    this.root.rotation.z += -st.lean * 0.25;
    this.root.rotation.y += -st.lean * 0.2 + (st.turn || 0);
  }
}
