'use strict';
/* =========================================================
   save.js — player progress stored in the browser (localStorage)
   ========================================================= */

const Save = (() => {
  const KEY = 'railRushIndia_v1';
  const DEFAULTS = {
    coins: 500,                 // starting gift so new players can shop
    best: {},                   // best score per city
    bestLevel: {},              // highest level reached per city
    totalRuns: 0,
    totalCoins: 0,
    cities: ['ghaziabad'],      // unlocked cities
    city: 'ghaziabad',          // selected city
    runners: ['raju'],          // owned runners
    runner: 'raju',             // equipped runner
    boards: 3,                  // hoverboards owned
    upgrades: { magnet: 0, multiplier: 0, sneakers: 0, jetpack: 0 },
    music: true,
    sfx: true,
    vibrate: true,
    quality: U.isTouch ? 'low' : 'high',
    lastDaily: '',
    highScores: [],             // top 10 per city: {id, name, score, city, dist, level, date}
    playerName: '',
    items: [],                  // bought outfit items
    outfits: {},                // outfit chosen for each runner
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  let data;

  function load() {
    data = clone(DEFAULTS);
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      Object.assign(data, raw);
      data.upgrades = Object.assign(clone(DEFAULTS.upgrades), raw.upgrades || {});
      data.items = raw.items || []; data.outfits = raw.outfits || {};
    } catch (e) { /* private mode / corrupt save → defaults */ }
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { }
  }
  load();

  return {
    get d() { return data; },
    save: persist,
    reset() { data = clone(DEFAULTS); persist(); },
    addCoins(n) { data.coins += n; persist(); },
    /* ---- Top 10 high scores ----
       Keeps the best 10 runs for EACH city. Returns this run's rank
       in its city and overall (0 = did not make the top 10). */
    addHighScore(entry) {
      if (entry.score <= 0) return { id: null, cityRank: 0, allRank: 0 };
      entry.id = Date.now() + '-' + Math.floor(Math.random() * 1e6);
      const list = data.highScores.concat(entry).sort((a, b) => b.score - a.score);
      const perCity = {};
      data.highScores = list.filter(e => (perCity[e.city] = (perCity[e.city] || 0) + 1) <= 10);
      persist();
      const cityIdx = this.topScores(entry.city).findIndex(e => e.id === entry.id);
      const allIdx = this.topScores().findIndex(e => e.id === entry.id);
      return { id: entry.id, cityRank: cityIdx + 1, allRank: allIdx + 1 };
    },
    topScores(city) {
      return data.highScores.filter(e => !city || e.city === city).slice(0, 10);
    },
    renameScore(id, name) {
      const e = data.highScores.find(x => x.id === id);
      if (e) e.name = name;
      data.playerName = name;
      persist();
    },
    spend(n) {
      if (data.coins < n) return false;
      data.coins -= n; persist(); return true;
    },
  };
})();
