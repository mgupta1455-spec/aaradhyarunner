'use strict';
/* =========================================================
   ui.js — menus, HUD, shop, settings. Also starts the game.
   ========================================================= */

const $ = id => document.getElementById(id);
const COIN = '<span class="coin-ico"></span>';
const UPGRADE_COST = [400, 800, 1500, 2500, 4000];   // cost of upgrade level 1..5

const UI = {
  game: null,
  cityIdx: 0,
  tab: 'runners',
  returnTo: null,
  _hud: {},

  init(game) {
    this.game = game;
    this.cityIdx = Math.max(0, CITY_ORDER.indexOf(Save.d.city));

    $('cityPrev').onclick = () => this.changeCity(-1);
    $('cityNext').onclick = () => this.changeCity(1);
    $('btnPlay').onclick = () => this.playPressed();
    $('btnShop').onclick = () => this.openShop('menu');
    $('btnHelp').onclick = () => this.open('help');
    $('btnSettings').onclick = () => this.openSettings('menu');
    $('btnDaily').onclick = () => this.claimDaily();
    $('btnPause').onclick = () => game.pause();
    $('btnBoard').onclick = () => game.useBoard();
    $('btnResume').onclick = () => { this.click(); this.hide('pause'); game.resume(); };
    $('btnPauseSettings').onclick = () => { this.hide('pause'); this.openSettings('pause'); };
    $('btnQuit').onclick = () => { this.click(); this.hide('pause'); game.goHome(); };
    $('btnRetry').onclick = () => { this.saveHsName(); this.click(); this.hide('over'); game.start(); };
    $('btnHome').onclick = () => { this.saveHsName(); this.click(); this.hide('over'); game.goHome(); };
    $('btnOverShop').onclick = () => { this.hide('over'); this.openShop('over'); };
    $('btnRevive').onclick = () => { if (game.revive()) this.hide('over'); };
    $('btnScores').onclick = () => this.openScores('menu');
    $('btnWardrobe').onclick = () => this.openWardrobe();
    $('wrBack').onclick = () => this.closeWardrobe();
    $('wrRandom').onclick = () => this.wrRandom();
    $('wrReset').onclick = () => this.wrDefault();
    $('wrBuy').onclick = () => this.wrBuy();
    // drag to turn the runner in the wardrobe
    let dragX = null;
    const drag = $('wrDrag');
    drag.addEventListener('pointerdown', e => { dragX = e.clientX; drag.setPointerCapture(e.pointerId); });
    drag.addEventListener('pointermove', e => { if (dragX === null) return; game.wrTurn += (e.clientX - dragX) * 0.012; dragX = e.clientX; });
    drag.addEventListener('pointerup', () => { dragX = null; });
    drag.addEventListener('pointercancel', () => { dragX = null; });
    $('btnOverScores').onclick = () => { this.saveHsName(); this.hide('over'); this.openScores('over', game.hsId); };
    $('btnHsSave').onclick = () => { this.saveHsName(); Sound.play('buy'); this.toast('Saved!', 'Your name is on the Top 10'); };
    $('overHsName').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.target.blur(); $('btnHsSave').click(); } });

    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => this.closeOverlay(b.dataset.close));
    document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
      this.click();
      document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
      this.tab = t.dataset.tab; this.renderShop();
    });

    // settings toggles
    const bind = (id, key, after) => {
      const el = $(id); el.checked = key === 'quality' ? Save.d.quality === 'high' : !!Save.d[key];
      el.onchange = () => {
        if (key === 'quality') Save.d.quality = el.checked ? 'high' : 'low'; else Save.d[key] = el.checked;
        Save.save(); this.click(); after && after();
      };
    };
    bind('setMusic', 'music', () => Sound.refreshMusic());
    bind('setSfx', 'sfx');
    bind('setVibrate', 'vibrate');
    bind('setQuality', 'quality', () => { this.toast('Applying…'); setTimeout(() => location.reload(), 400); });
    $('btnReset').onclick = () => {
      if (confirm('Reset all coins, unlocks and best scores?')) { Save.reset(); location.reload(); }
    };

    // first ever visit → show how to play
    if (Save.d.totalRuns === 0) setTimeout(() => this.open('help'), 600);
    this.renderMenu();
  },

  click() { Sound.play('click'); },
  open(id) { this.click(); $(id).classList.remove('hidden'); },
  hide(id) { $(id).classList.add('hidden'); },
  closeOverlay(id) {
    this.click(); this.hide(id);
    if (this.returnTo === 'over') $('over').classList.remove('hidden');
    else if (this.returnTo === 'pause') $('pause').classList.remove('hidden');
    else this.renderMenu();
    this.returnTo = null;
  },

  /* ---------------------------------------------------------------- menu */
  renderMenu() {
    const id = CITY_ORDER[this.cityIdx], c = CITIES[id];
    const unlocked = Save.d.cities.includes(id);
    $('menuCoins').textContent = Save.d.coins.toLocaleString('en-IN');
    $('cityHindi').textContent = c.hindi;
    $('cityName').textContent = c.name;
    $('cityState').textContent = c.state;
    $('cityTag').textContent = c.tagline;
    const best = Save.d.best[id] || 0, lvl = Save.d.bestLevel[id] || 1;
    $('cityBest').textContent = unlocked ? `🏆 Best ${best.toLocaleString('en-IN')} · Lv ${lvl}` : `Unlock for ${c.price.toLocaleString('en-IN')} coins`;
    const card = $('cityCard');
    card.style.background = c.cardBg;
    card.classList.toggle('locked', !unlocked);
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    $('cityDots').innerHTML = CITY_ORDER.map((_, i) => `<i class="${i === this.cityIdx ? 'on' : ''}"></i>`).join('');
    const play = $('btnPlay');
    if (unlocked) { play.innerHTML = '▶ PLAY'; play.className = 'btn btn-play'; }
    else { play.innerHTML = `🔓 UNLOCK · ${c.price.toLocaleString('en-IN')} ${COIN}`; play.className = 'btn btn-gold'; }
    $('runnerName').textContent = getRunner(Save.d.runner).name;
    $('menuBoards').textContent = Save.d.boards;
    const today = new Date().toDateString();
    $('btnDaily').style.display = Save.d.lastDaily === today ? 'none' : '';
  },

  changeCity(dir) {
    this.click();
    this.cityIdx = (this.cityIdx + dir + CITY_ORDER.length) % CITY_ORDER.length;
    const id = CITY_ORDER[this.cityIdx];
    if (Save.d.cities.includes(id)) { Save.d.city = id; Save.save(); }
    this.game.setCity(id);          // preview the city in 3D behind the menu
    this.renderMenu();
  },

  playPressed() {
    const id = CITY_ORDER[this.cityIdx], c = CITIES[id];
    if (!Save.d.cities.includes(id)) {
      if (Save.spend(c.price)) {
        Save.d.cities.push(id); Save.d.city = id; Save.save();
        Sound.play('buy'); this.toast('UNLOCKED!', c.name);
      } else { Sound.play('error'); this.toast('Need more coins', `${(c.price - Save.d.coins).toLocaleString('en-IN')} more to unlock ${c.name}`); }
      this.renderMenu();
      return;
    }
    this.click();
    $('menu').classList.add('hidden');
    this.game.start();
  },

  claimDaily() {
    const today = new Date().toDateString();
    if (Save.d.lastDaily === today) return;
    const amount = 250 + Math.floor(Math.random() * 6) * 50;
    Save.d.lastDaily = today; Save.d.coins += amount; Save.save();
    Sound.play('buy');
    this.toast('Daily Reward', `+${amount} coins — come back tomorrow!`);
    this.renderMenu();
  },

  /* ---------------------------------------------------------------- screens */
  showMenu() {
    ['hud', 'over', 'pause'].forEach(id => this.hide(id));
    $('menu').classList.remove('hidden');
    this.renderMenu();
  },
  showHUD() {
    $('menu').classList.add('hidden');
    ['over', 'pause'].forEach(id => this.hide(id));
    $('hud').classList.remove('hidden');
    this._hud = {};
  },
  hideHUD() { this.hide('hud'); },
  showPause() { $('pause').classList.remove('hidden'); },

  showGameOver(s) {
    $('overScore').textContent = s.score.toLocaleString('en-IN');
    $('overCoins').textContent = s.coins.toLocaleString('en-IN');
    $('overDist').textContent = s.dist.toLocaleString('en-IN') + ' m';
    $('overLevel').textContent = s.level;
    $('overBest').textContent = Math.max(s.best, s.score).toLocaleString('en-IN');
    $('overNewBest').classList.toggle('hidden', !s.newBest);
    $('overTitle').textContent = U.pick(['Crashed!', 'Arre yaar!', 'Oops!', 'Bas itna?', 'Phir se!']);
    $('reviveCost').textContent = s.reviveCost;
    $('btnRevive').disabled = !s.canRevive;
    $('btnRevive').style.display = this.game.revives >= 3 ? 'none' : '';
    // Top 10 high score?
    const hs = s.hs || {}, rank = hs.allRank || hs.cityRank;
    $('overHs').classList.toggle('hidden', !rank);
    if (rank) {
      $('overHsRank').textContent = hs.allRank
        ? `🏆 #${hs.allRank} in the Top 10!`
        : `🏆 #${hs.cityRank} in the ${this.game.city.name} Top 10!`;
      $('overHsName').value = Save.d.playerName || '';
    }
    $('over').classList.remove('hidden');
    if (s.newBest || rank) Sound.play('level');
  },

  saveHsName() {
    const id = this.game.hsId, el = $('overHsName');
    if (!id || $('overHs').classList.contains('hidden')) return;
    const name = (el.value || '').trim().slice(0, 12) || 'Player';
    Save.renameScore(id, name);
  },

  /* ---------------------------------------------------------------- wardrobe */
  swatchBg(o) {
    if (!o.c1) return 'rgba(255,255,255,.15)';
    return `linear-gradient(135deg, ${o.c1} 0 60%, ${o.c2 || shade(o.c1, -40)} 60% 100%)`;
  },

  openWardrobe() {
    this.click();
    $('menu').classList.add('hidden');
    $('wardrobe').classList.remove('hidden');
    this.wr = { runner: Save.d.runner, slot: this.wr ? this.wr.slot : 'top' };
    this.wr.preview = getOutfit(this.wr.runner);
    this.game.view = 'wardrobe'; this.game.wrTurn = 0;
    this.game.setRunner(this.wr.runner, this.wr.preview);
    this.renderWardrobe();
  },

  closeWardrobe() {
    this.click();
    $('wardrobe').classList.add('hidden');
    this.game.view = 'menu';
    this.game.setRunner(Save.d.runner);        // drop any try-on preview
    this.showMenu();
  },

  saveOutfit() {   // store only the items the player owns
    const id = this.wr.runner, saved = getOutfit(id), out = {};
    for (const sl of OUTFIT_SLOTS) out[sl.id] = ownsItem(this.wr.preview[sl.id]) ? this.wr.preview[sl.id] : saved[sl.id];
    Save.d.outfits[id] = out; Save.save();
  },

  renderWardrobe() {
    const w = this.wr, saved = getOutfit(w.runner);
    $('wrCoins').textContent = Save.d.coins.toLocaleString('en-IN');
    $('wrRunners').innerHTML = RUNNERS.filter(r => Save.d.runners.includes(r.id))
      .map(r => `<button data-id="${r.id}" class="${r.id === w.runner ? 'on' : ''}">${r.name}</button>`).join('');
    $('wrRunners').querySelectorAll('button').forEach(b => b.onclick = () => {
      this.click();
      w.runner = b.dataset.id; Save.d.runner = w.runner; Save.save();
      w.preview = getOutfit(w.runner);
      this.game.setRunner(w.runner, w.preview);
      this.renderWardrobe();
    });
    $('wrSlots').innerHTML = OUTFIT_SLOTS.map(sl => `<button class="stab ${sl.id === w.slot ? 'active' : ''}" data-id="${sl.id}">${sl.icon} ${sl.name}</button>`).join('');
    $('wrSlots').querySelectorAll('.stab').forEach(b => b.onclick = () => { this.click(); w.slot = b.dataset.id; this.renderWardrobe(); });

    $('wrItems').innerHTML = OUTFITS.filter(o => o.slot === w.slot).map(o => {
      const own = ownsItem(o.id), on = saved[o.slot] === o.id, tryOn = w.preview[o.slot] === o.id && !own;
      const icon = o.style === 'none' ? '🚫' : OUTFIT_SLOTS.find(x => x.id === o.slot).icon;
      return `<div class="wr-item ${on ? 'on' : ''} ${tryOn ? 'try' : ''}" data-id="${o.id}">
        ${on ? '<span class="tick">✔</span>' : ''}
        <div class="sw" style="background:${this.swatchBg(o)}">${icon}</div>
        <b>${o.name}</b>${own ? `<small style="color:#a7f3d0">${on ? 'Wearing' : 'Owned'}</small>` : `<small>${o.price.toLocaleString('en-IN')} ${COIN}</small>`}</div>`;
    }).join('');
    $('wrItems').querySelectorAll('.wr-item').forEach(el => el.onclick = () => this.wrPick(el.dataset.id));

    // buy button for the item being tried on
    const tryIds = OUTFIT_SLOTS.map(sl => w.preview[sl.id]).filter(id => !ownsItem(id));
    const buy = $('wrBuy');
    if (tryIds.length) {
      const cost = tryIds.reduce((a, id) => a + getItem(id).price, 0);
      buy.innerHTML = `BUY · ${cost.toLocaleString('en-IN')} ${COIN}`;
      buy.classList.remove('hidden');
    } else buy.classList.add('hidden');
  },

  wrPick(id) {
    const o = getItem(id), w = this.wr;
    Sound.play('lane');
    w.preview[o.slot] = id;
    if (ownsItem(id)) this.saveOutfit();          // owned → wear it right away
    this.game.setRunner(w.runner, w.preview);
    this.renderWardrobe();
  },

  wrBuy() {
    const w = this.wr;
    const ids = OUTFIT_SLOTS.map(sl => w.preview[sl.id]).filter(id => !ownsItem(id));
    const cost = ids.reduce((a, id) => a + getItem(id).price, 0);
    if (!Save.spend(cost)) { Sound.play('error'); this.toast('Not enough coins', `You need ${(cost - Save.d.coins).toLocaleString('en-IN')} more`); return; }
    Save.d.items.push(...ids); Save.save();
    this.saveOutfit();
    Sound.play('buy'); this.toast('LOOKING GOOD!', ids.map(id => getItem(id).name).join(', '));
    this.game.world.particles.burst(0, 1.2, 0, '#facc15', 24, 3, 0.25, 0.8);
    this.renderWardrobe();
  },

  wrRandom() {
    const w = this.wr;
    for (const sl of OUTFIT_SLOTS) w.preview[sl.id] = U.pick(OUTFITS.filter(o => o.slot === sl.id && ownsItem(o.id))).id;
    Sound.play('power');
    this.saveOutfit();
    this.game.setRunner(w.runner, w.preview);
    this.renderWardrobe();
  },

  wrDefault() {
    const w = this.wr;
    delete Save.d.outfits[w.runner]; Save.save();
    w.preview = getOutfit(w.runner);
    this.click();
    this.game.setRunner(w.runner, w.preview);
    this.renderWardrobe();
  },

  /* ---------------------------------------------------------------- top 10 high scores */
  openScores(from, highlightId) {
    this.returnTo = from;
    this.hsHighlight = highlightId || null;
    this.scoreTab = from === 'over' ? this.game.city.id : 'all';
    this.open('scores');
    this.renderScores();
  },

  renderScores() {
    const tabs = [['all', 'All Cities']].concat(CITY_ORDER.map(id => [id, CITIES[id].name]));
    $('scoreTabs').innerHTML = tabs.map(([id, label]) =>
      `<button class="stab ${id === this.scoreTab ? 'active' : ''}" data-id="${id}">${label}</button>`).join('');
    $('scoreTabs').querySelectorAll('.stab').forEach(b => b.onclick = () => { this.click(); this.scoreTab = b.dataset.id; this.renderScores(); });

    const list = Save.topScores(this.scoreTab === 'all' ? null : this.scoreTab);
    const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    $('scoreList').innerHTML = list.length
      ? list.map((e, i) => `<li class="${e.id === this.hsHighlight ? 'me' : ''}">
          <span class="rk">${medal(i)}</span>
          <span class="who"><b>${esc(e.name)}</b><small>${this.scoreTab === 'all' ? (CITIES[e.city] || {}).name + ' · ' : ''}${e.dist.toLocaleString('en-IN')} m · Lv ${e.level} · ${e.date}</small></span>
          <span class="pts">${e.score.toLocaleString('en-IN')}</span></li>`).join('')
      : `<li class="empty">No runs yet — play to set a high score!</li>`;
  },

  toast(main, sub = '') {
    const t = $('toast');
    $('toastMain').textContent = main;
    $('toastSub').textContent = sub;
    t.classList.remove('hidden');
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.add('hidden'), 1500);
  },

  /* ---------------------------------------------------------------- HUD (only touch the DOM when a value changes) */
  hud(g) {
    const h = this._hud, p = g.p;
    const set = (id, v) => { if (h[id] !== v) { h[id] = v; $(id).textContent = v; } };
    set('hudScore', Math.floor(g.score).toLocaleString('en-IN'));
    set('hudDist', Math.floor(g.distance) + ' m');
    set('hudCoins', String(g.runCoins));
    set('hudLevel', String(g.level));
    set('hudMult', '×' + g.level * (p.power.multiplier > 0 ? 2 : 1));
    set('hudBoards', String(Save.d.boards));
    const prog = Math.floor(((g.distance % LEVEL_DIST) / LEVEL_DIST) * 100);
    if (h.prog !== prog) { h.prog = prog; $('hudLevelBar').style.width = prog + '%'; }
    const bb = $('btnBoard');
    const bstate = p.boardT > 0 ? 'active' : Save.d.boards > 0 ? '' : 'empty';
    if (h.bstate !== bstate) { h.bstate = bstate; bb.className = 'hud-btn board-btn ' + bstate; }
    // power-up timers
    let html = '';
    for (const k in p.power) {
      if (p.power[k] <= 0) continue;
      const f = Math.round(p.power[k] / powerDuration(k) * 50) * 2;
      html += `<div class="pbar"><div class="ic" style="background:${POWERS[k].color}">${POWERS[k].icon}</div><div class="bar"><div style="width:${f}%"></div></div></div>`;
    }
    if (p.boardT > 0) html += `<div class="pbar"><div class="ic" style="background:#0891b2">🛹</div><div class="bar"><div style="width:${Math.round(p.boardT / 30 * 50) * 2}%"></div></div></div>`;
    if (h.pw !== html) { h.pw = html; $('powerBars').innerHTML = html; }
  },

  /* ---------------------------------------------------------------- settings */
  openSettings(from) { this.returnTo = from; this.open('settings'); },

  /* ---------------------------------------------------------------- shop */
  openShop(from) {
    this.returnTo = from;
    this.open('shop');
    this.renderShop();
  },

  renderShop() {
    $('shopCoins').textContent = Save.d.coins.toLocaleString('en-IN');
    const list = $('shopList');
    const price = n => `${n.toLocaleString('en-IN')} ${COIN}`;
    let html = '';

    if (this.tab === 'runners') {
      for (const r of RUNNERS) {
        const owned = Save.d.runners.includes(r.id), eq = Save.d.runner === r.id;
        const of = getOutfit(r.id), t = getItem(of.top), b = getItem(of.bottom), hd = getItem(of.head);
        const btn = eq ? `<button class="btn btn-purple" disabled>EQUIPPED</button>`
          : owned ? `<button class="btn btn-blue" data-act="equip" data-id="${r.id}">EQUIP</button>`
          : `<button class="btn btn-gold" data-act="buyRunner" data-id="${r.id}">${price(r.price)}</button>`;
        html += `<div class="item"><div class="pic" style="background:${shade(t.c1, 80)}">
          <div class="avatar"><div class="h" style="background:${r.skin}"></div><div class="hair" style="background:${hd.c1 || r.hair}"></div>
          <div class="b" style="background:${t.c1}"></div><div class="l" style="background:${b.c1}"></div></div></div>
          <div class="info"><b>${r.name}</b><small>${r.desc}</small></div>${btn}</div>`;
      }
    } else if (this.tab === 'cities') {
      for (const id of CITY_ORDER) {
        const c = CITIES[id], owned = Save.d.cities.includes(id), sel = Save.d.city === id;
        const btn = sel ? `<button class="btn btn-purple" disabled>SELECTED</button>`
          : owned ? `<button class="btn btn-blue" data-act="selectCity" data-id="${id}">SELECT</button>`
          : `<button class="btn btn-gold" data-act="buyCity" data-id="${id}">${price(c.price)}</button>`;
        html += `<div class="item"><div class="pic" style="background:${c.cardBg};font-size:22px">${c.hindi.slice(0, 2)}</div>
          <div class="info"><b>${c.name}</b><small>${c.state} — ${c.tagline}</small></div>${btn}</div>`;
      }
    } else if (this.tab === 'upgrades') {
      for (const [k, p] of Object.entries(POWERS)) {
        const lvl = Save.d.upgrades[k];
        const pips = [0, 1, 2, 3, 4].map(i => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
        const btn = lvl >= 5 ? `<button class="btn btn-purple" disabled>MAX</button>`
          : `<button class="btn btn-gold" data-act="upgrade" data-id="${k}">${price(UPGRADE_COST[lvl])}</button>`;
        html += `<div class="item"><div class="pic" style="background:${p.color}">${p.icon}</div>
          <div class="info"><b>${p.name}</b><small>${p.desc} Lasts ${powerDuration(k)}s.</small><div class="lvl">${pips}</div></div>${btn}</div>`;
      }
    } else if (this.tab === 'outfits') {
      const owned = OUTFITS.filter(o => ownsItem(o.id)).length;
      html += `<div class="item"><div class="pic" style="background:#f97316">👕</div>
        <div class="info"><b>Wardrobe</b><small>Buy tops, bottoms, shoes, hats and extras, then mix and match them on any runner. You own ${owned} of ${OUTFITS.length} items.</small></div>
        <button class="btn btn-gold" data-act="wardrobe">OPEN</button></div>`;
      for (const o of OUTFITS.filter(o => o.price > 0)) {
        const own = ownsItem(o.id);
        html += `<div class="item"><div class="pic" style="background:${this.swatchBg(o)}">${OUTFIT_SLOTS.find(x => x.id === o.slot).icon}</div>
          <div class="info"><b>${o.name}</b><small>${OUTFIT_SLOTS.find(x => x.id === o.slot).name}</small></div>
          ${own ? '<button class="btn btn-purple" disabled>OWNED</button>' : `<button class="btn btn-gold" data-act="buyOutfit" data-id="${o.id}">${price(o.price)}</button>`}</div>`;
      }
    } else {
      const items = [
        { id: 'board1', icon: '🛹', name: 'Hoverboard', desc: `Survive one crash. Lasts 30s. You own ${Save.d.boards}.`, cost: 300, bg: '#0891b2' },
        { id: 'board5', icon: '🛹×5', name: '5 Hoverboards', desc: 'Value pack — save 300 coins.', cost: 1200, bg: '#0e7490' },
        { id: 'lucky', icon: '🎁', name: 'Lucky Box', desc: 'Random prize: up to 2,000 coins or hoverboards!', cost: 500, bg: '#db2777' },
      ];
      for (const it of items) {
        html += `<div class="item"><div class="pic" style="background:${it.bg};font-size:${it.icon.length > 2 ? 20 : 32}px">${it.icon}</div>
          <div class="info"><b>${it.name}</b><small>${it.desc}</small></div>
          <button class="btn btn-gold" data-act="item" data-id="${it.id}">${price(it.cost)}</button></div>`;
      }
    }
    list.innerHTML = html;
    list.querySelectorAll('button[data-act]').forEach(b => b.onclick = () => this.shopAction(b.dataset.act, b.dataset.id));
  },

  shopAction(act, id) {
    const fail = () => { Sound.play('error'); this.toast('Not enough coins', 'Play more runs to earn coins!'); };
    const ok = (msg, sub) => { Sound.play('buy'); this.toast(msg, sub); };
    if (act === 'wardrobe') { this.hide('shop'); this.returnTo = null; this.openWardrobe(); return; }
    if (act === 'buyOutfit') {
      const o = getItem(id);
      if (!Save.spend(o.price)) return fail();
      Save.d.items.push(id); Save.save(); ok('NEW OUTFIT!', o.name + ' — wear it in the Wardrobe');
      this.renderShop(); return;
    }
    if (act === 'equip') { Save.d.runner = id; Save.save(); this.game.setRunner(id); this.click(); }
    else if (act === 'buyRunner') {
      const r = getRunner(id);
      if (!Save.spend(r.price)) return fail();
      Save.d.runners.push(id); Save.d.runner = id; Save.save(); this.game.setRunner(id); ok('NEW RUNNER!', r.name);
    } else if (act === 'selectCity') {
      Save.d.city = id; Save.save(); this.cityIdx = CITY_ORDER.indexOf(id); this.game.setCity(id); this.click();
    } else if (act === 'buyCity') {
      const c = CITIES[id];
      if (!Save.spend(c.price)) return fail();
      Save.d.cities.push(id); Save.d.city = id; Save.save();
      this.cityIdx = CITY_ORDER.indexOf(id); this.game.setCity(id); ok('UNLOCKED!', c.name);
    } else if (act === 'upgrade') {
      const lvl = Save.d.upgrades[id];
      if (lvl >= 5 || !Save.spend(UPGRADE_COST[lvl])) return fail();
      Save.d.upgrades[id]++; Save.save(); ok('UPGRADED!', `${POWERS[id].name} → level ${lvl + 1}`);
    } else if (act === 'item') {
      if (id === 'board1') { if (!Save.spend(300)) return fail(); Save.d.boards += 1; Save.save(); ok('+1 Hoverboard'); }
      if (id === 'board5') { if (!Save.spend(1200)) return fail(); Save.d.boards += 5; Save.save(); ok('+5 Hoverboards'); }
      if (id === 'lucky') {
        if (!Save.spend(500)) return fail();
        const r = Math.random();
        if (r < 0.1) { Save.d.coins += 2000; ok('JACKPOT!', '+2,000 coins'); }
        else if (r < 0.4) { Save.d.boards += 2; ok('Lucky Box', '+2 Hoverboards'); }
        else { const n = U.pick([200, 300, 400, 600, 800]); Save.d.coins += n; ok('Lucky Box', `+${n} coins`); }
        Save.save();
      }
    }
    this.renderShop();
  },
};

/* ---------------------------------------------------------------- boot */
window.addEventListener('load', () => {
  try {
    const game = new Game();
    window.game = game;          // handy for debugging in the browser console
    UI.init(game);
  } catch (e) {
    console.error(e);
    document.body.insertAdjacentHTML('beforeend',
      '<div style="position:fixed;inset:0;display:grid;place-items:center;padding:24px;text-align:center;background:#1b1030;color:#fff;font:18px sans-serif">' +
      'Sorry! Your browser could not start the 3D game (WebGL is needed).<br>Try the latest Chrome, Edge, Safari or Firefox.</div>');
  }
});
