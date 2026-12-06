# 🚆 Rail Rush India

An endless-runner game in 3D that runs in the browser on phones and laptops. You run along the railway tracks of four Indian cities, dodge trains and barriers, collect coins, grab power-ups, level up and spend your coins in the shop.

| City | State | What you'll see |
|---|---|---|
| **Ghaziabad** (free) | Uttar Pradesh | Glass towers, apartment blocks, an elevated metro line |
| **Lucknow** | Uttar Pradesh | Havelis with arches, domes, minarets, a clock tower, Nawabi gateways over the tracks |
| **Kanpur** | Uttar Pradesh | Red-brick mills, smoking chimneys, godowns, dense old-city houses |
| **Shrirampur** | Maharashtra | Sugarcane fields, tiled-roof village houses, temples, a sugar factory |

No build step, no install and no image or audio files are needed. All graphics are drawn in code, and all music and sound effects are made with the Web Audio API.

---

## ▶️ Run it on your computer

**Option A: just double-click** `index.html`. It opens in Chrome, Edge or Firefox and the game works.

**Option B: run a local server** (closer to how it will run on Vercel):

```bash
# with Node.js installed
npx serve .
# or with Python
python -m http.server 8000
```
Then open the address it prints (for example http://localhost:3000 or http://localhost:8000).

To test on your phone, connect it to the same Wi-Fi network and open `http://<your-computer-ip>:8000`.

---

## 🐙 Push to GitHub

1. Create a new **empty** repository on https://github.com/new, for example `rail-rush-india`.
2. In a terminal, inside this folder:

```bash
git init
git add .
git commit -m "Rail Rush India - first version"
git branch -M main
git remote add origin https://github.com/<your-username>/rail-rush-india.git
git push -u origin main
```

## ▲ Deploy on Vercel

1. Go to https://vercel.com and sign in with GitHub.
2. Click **Add New… → Project**, then **Import** your `rail-rush-india` repo.
3. Settings: **Framework Preset = Other**. Leave the Build Command and Output Directory **empty**.
4. Click **Deploy**. In about 30 seconds you get a link like `https://rail-rush-india.vercel.app`. 🎉

Each time you `git push`, Vercel redeploys the game automatically.

> On a phone, open the link and choose **Add to Home Screen**. The game then opens full-screen like an app (see `manifest.json`).

---

## 🎮 Controls

| Action | Phone | Laptop |
|---|---|---|
| Move left / right | Swipe ← → | ← → or A / D |
| Jump | Swipe ↑ | ↑, W or Space |
| Roll | Swipe ↓ | ↓ or S |
| Hoverboard | Double-tap or 🛹 button | B |
| Pause | ⏸ button | Esc or P |

## ✨ Features

- **Levels**: every 500 m you reach a new level. The speed goes up, the score multiplier goes up, you get bonus coins and harder obstacles appear (more trains, trains coming towards you).
- **Obstacles**: parked trains (use the ramps to run on their roofs), oncoming trains with headlights and a horn, low barriers (jump), high barriers (roll).
- **Power-ups**: 🧲 Coin Magnet, 2× Score, 👟 Super Jump (high enough to land on trains), 🚀 Rocket Pack (fly over everything along a trail of coins).
- **Hoverboard**: survives one crash and lasts 30 seconds.
- **Realistic runners**: human proportions, a detailed face (eyes, brows, nose, lips, ears), hairstyles, knee and elbow joints, and skin and cloth materials. Running, jumping, rolling and flying are animated joint by joint.
- **Wardrobe 👕**: buy and mix outfits for each runner. There are 5 slots (Tops, Bottoms, Shoes, Headwear and Extras) and 45 items, such as kurtas, hoodies, cricket jerseys, denim and biker jackets, jeans, cargos, kurta pyjama, Kolhapuri chappals, gold kicks, a beanie, a gamchha bandana, shades, headphones, a muffler and a jhola bag. Tap an item to try it on, then buy it. You can also drag to turn the runner, pick a random look, or reset to the default.
- **Shop** (in-game coins only):
  - 5 runners: Raju, Priya, Arjun, Meera, Golu
  - Outfits (also sold in the Wardrobe)
  - 3 cities to unlock
  - 5 upgrade levels for each power-up (each level makes it last longer)
  - Hoverboards (single or a 5-pack) and a Lucky Box
- **Top 10 high scores** 🏆: the best 10 runs for each city, plus an "All Cities" board. When a run makes the Top 10 you can type your name, and your new entry is highlighted. Open the board from the 🏆 button on the menu or from the game-over screen. Scores are stored on the device (see "Online leaderboard" below).
- **Revive** after a crash by paying coins (the price doubles each time, up to 3 times per run).
- **Daily reward** 🎁, a best score and best level for each city, and settings for music, sound effects, vibration and graphics quality.
- **Animation**: run, jump, roll, fly, surf and fall poses; particles for coin sparkles, landing dust, chimney smoke, rocket flames and crash bursts; camera shake; animated menus and pop-up messages.
- **Sound**: a different procedurally generated tune for each city (dhol-style drums, tanpura-like drone, sitar-like plucked lead), plus sound effects for coins, jumps, rolls, landings, crashes, power-ups, level-ups, train horns and purchases.
- Progress is saved in the browser with `localStorage`.

---

## 📁 Project structure

```
rail-rush-india/
├── index.html          ← page layout: menu, HUD, shop, pop-ups
├── css/style.css       ← all styling and animations
├── js/
│   ├── util.js         ← helpers: shapes, colours, canvas textures
│   ├── save.js         ← saves coins and unlocks in localStorage
│   ├── audio.js        ← synthesised sound effects and music
│   ├── cities.js       ← the 4 cities (colours, buildings, music) ← easiest file to edit
│   ├── character.js    ← the runners and their animations
│   ├── world.js        ← sky, track, scenery, particles, camera setup
│   ├── game.js         ← gameplay: physics, obstacles, coins, levels, power-ups
│   └── ui.js           ← menus, shop, HUD; starts the game
├── vendor/three.min.js ← Three.js r149 (3D engine, MIT licence)
├── assets/icon.svg     ← app icon
├── manifest.json       ← "Add to Home Screen" support
└── vercel.json         ← Vercel settings (caching headers)
```

## 🛠️ Easy things to change (good first exercises)

- **Starting coins**: in `js/save.js`, change `coins: 500`.
- **Game speed**: in `js/game.js`, change `BASE_SPEED`, `MAX_SPEED` and `LEVEL_DIST`.
- **Shop prices**: `price:` in `js/cities.js` and `js/character.js`, and `UPGRADE_COST` in `js/ui.js`.
- **Add a new city**: in `js/cities.js`, copy one city block, give it a new `id`, then add that id to `CITY_ORDER`.
- **Add a new runner**: in `js/character.js`, add an entry to `RUNNERS`. Set the skin and hair colours, `hairStyle` (`short`, `bun`, `pony` or `spiky`), `build` (`m` or `f`) and a default `outfit`.
- **Add a new outfit**: in `js/character.js`, add a line to `OUTFITS`. Choose a `slot`, a `style` (for example `tee`, `hoodie`, `kurta`, `jeans`, `sneaker`, `cap` or `shades`), colours `c1` and `c2`, and a `price`.
- **Truly photo-real characters** would need rigged 3D model files (`.glb`) loaded with Three.js's GLTFLoader. That is a bigger next step.
- **Give yourself coins while testing**: open the browser console (F12) and type `Save.d.coins = 99999; Save.save(); location.reload()`

## 🌍 Online leaderboard (next step)

Right now each phone or laptop keeps its own Top 10 in `localStorage`. For one shared leaderboard across all players you need a small database. On Vercel, the easiest route is:

1. Add **Upstash Redis** from the Vercel Marketplace (it has a free tier).
2. Create `api/scores.js` with a Vercel serverless function. A `POST` saves a score (`ZADD scores <score> <name>`) and a `GET` returns the top 10 (`ZRANGE scores 0 9 REV WITHSCORES`).
3. In `js/save.js`, also send each score to `/api/scores`, and in `js/ui.js`, load the board from it.

Add basic checks too (a maximum score per second of play, rate limiting), because players can fake scores sent from a browser game.

## 💳 About real-money purchases

The shop uses **in-game coins only**. Selling coins for real money (₹) needs a payment gateway such as Razorpay or Stripe, plus a small backend to verify payments, because a browser-only game can't securely confirm a payment on its own. To sell it as a mobile app, you would wrap the game with Capacitor and use Google Play Billing. Treat this as a later step.

## 📜 Credits

- 3D engine: [Three.js](https://threejs.org) (MIT licence, see `vendor/THREE-LICENSE`)
- Font: Baloo 2 (Google Fonts, SIL Open Font Licence)
- All characters, buildings, music and sound effects are original and made in code for this project.
