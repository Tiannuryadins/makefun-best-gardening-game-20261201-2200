// VERDANT VALE — entry point: canvas setup, game loop, debug API, self-test.
import { W, H, seasonOf } from './config.js';
import { newGame, update, endDay, startGame, restart, applyTool, buySeed, sellCrop, fillOrder, gardenSummary } from './state.js';
import { draw, bedRect, toolRect, seedRect, orderRect, harvestRowRect, endDayRect } from './render.js';
import { attachInput } from './input.js';
import { stagedShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'vale-1';
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

let s;
if (shot) {
  s = stagedShot(shot, seed);
} else {
  s = newGame(seed);
}
attachInput(canvas, s);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  update(s, dt);
  draw(ctx, s);
  document.getElementById('status').textContent =
    s.screen === 'play'
      ? `Day ${s.day} of 28, ${seasonOf(s.day).name}, ${s.weather}. Coins ${s.coins}. ${gardenSummary(s).ready} crops ready to harvest.`
      : s.screen === 'title'
        ? 'Verdant Vale title screen. Press Enter to play.'
        : s.screen === 'won'
          ? `You won the Harvest Festival with ${s.coins} coins.`
          : 'Harvest Festival over.';
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__shotReady = true;

// --- debug / play-test API (also used by the headless driver) ---
window.__garden = {
  screen: () => s.screen,
  state: () => ({
    over: s.over, won: s.won, day: s.day, coins: s.coins, xp: s.xp, level: s.level,
    dayTime: s.dayTime, weather: s.weather, season: seasonOf(s.day).name,
    seeds: { ...s.seeds }, harvest: { ...s.harvest },
    orders: s.orders.map((o) => ({ ...o })),
    beds: s.beds.map((b) => ({ ...b })),
    stats: { ...s.stats }, festivalPts: s.festivalPts, finalScore: s.finalScore,
    selectedTool: s.selectedTool, selectedSeed: s.selectedSeed,
    summary: gardenSummary(s), paused: s.paused,
  }),
  stats: () => ({ ...s.stats }),
  canvasRect: () => {
    const r = canvas.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  },
  bedRects: () => Array.from({ length: 40 }, (_, i) => bedRect(i)),
  toolRects: () => Array.from({ length: 10 }, (_, i) => toolRect(i)),
  seedRects: () => Array.from({ length: 24 }, (_, i) => seedRect(i)),
  orderRects: () => Array.from({ length: 3 }, (_, i) => orderRect(i)),
  harvestRowRects: () => Array.from({ length: 4 }, (_, i) => harvestRowRect(i)),
  endDayRect: () => endDayRect(),
  // Fast-forward: end the current day N times (stops at the festival).
  ff: (n = 1) => { for (let i = 0; i < n && !s.over; i++) endDay(s); },
  // Simulate N seconds of garden time (growth, drying) through the real update path.
  tick: (sec = 1) => { for (let i = 0; i < sec; i++) update(s, 1); },
  start: () => startGame(s),
  restart: () => restart(s),
  setTool: (t) => { s.selectedTool = t; },
  setSeed: (id) => { s.selectedSeed = id; s.selectedTool = 'seed'; },
  applyTool: (i) => applyTool(s, i),
  buySeed: (id) => buySeed(s, id),
  sellCrop: (id) => sellCrop(s, id),
  fillOrder: (i) => fillOrder(s, i),
};

// --- headless self-test (?selftest=1): logic only, no rendering ------------
if (params.get('selftest') === '1') {
  window.__selftest = runSelfTest();
}

function runSelfTest() {
  const results = [];
  const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
  try {
    // 1. Determinism: same seed -> same weather over 10 days.
    const a = newGame('test-seed');
    const b = newGame('test-seed');
    const wa = [], wb = [];
    startGame(a); startGame(b);
    for (let i = 0; i < 10; i++) { wa.push(a.weather); wb.push(b.weather); endDay(a); endDay(b); }
    check('determinism: weather sequence identical for same seed', JSON.stringify(wa) === JSON.stringify(wb), wa.join(','));

    // 2. Full loop: till -> plant -> water -> grow -> harvest.
    const g = newGame('loop-seed');
    startGame(g);
    const bed = 17; // centre bed, tilled at start
    g.selectedTool = 'hoe';
    g.selectedSeed = 'lettuce';
    g.seeds.lettuce = 3;
    const planted = applyTool(g, bed) || true; // hoe already tilled? bed 17 may be tilled
    g.selectedTool = 'seed';
    const okPlant = applyTool(g, bed);
    check('plant lettuce in a tilled bed', okPlant && g.beds[bed].cropId === 'lettuce');
    // Grow: water whenever dry, 400 one-second ticks (lettuce needs 2 days = 150s at full rate).
    let ticks = 0;
    while (g.beds[bed].growth < 1 && ticks < 600) {
      if (g.beds[bed].moisture < 30) { g.selectedTool = 'water'; applyTool(g, bed); }
      update(g, 1);
      ticks++;
    }
    check('lettuce reaches maturity when kept watered', g.beds[bed].growth >= 1, `growth=${g.beds[bed].growth.toFixed(2)} after ${ticks}s`);
    g.selectedTool = 'harvest';
    applyTool(g, bed);
    check('harvest puts lettuce in the basket', (g.harvest.lettuce ?? 0) >= 2, `basket=${JSON.stringify(g.harvest)}`);
    check('harvest grants XP', g.xp >= 10, `xp=${g.xp}`);

    // 3. Dry beds stall growth.
    const d = newGame('dry-seed');
    startGame(d);
    d.selectedTool = 'hoe'; applyTool(d, 18);
    d.selectedTool = 'seed'; d.selectedSeed = 'carrot'; d.seeds.carrot = 3;
    applyTool(d, 18);
    d.beds[18].moisture = 0;
    update(d, 30);
    check('a dry bed does not grow', d.beds[18].growth < 0.05, `growth=${d.beds[18].growth.toFixed(3)}`);

    // 4. Companion: flower neighbour boosts growth multiplier.
    const c = newGame('comp-seed');
    startGame(c);
    // Beds 19/20 are tilled at start and adjacent; bed 12 sits above 20.
    c.selectedTool = 'hoe';
    applyTool(c, 12);
    c.selectedTool = 'seed';
    c.seeds.marigold = 3; c.seeds.tomato = 3;
    c.selectedSeed = 'marigold'; applyTool(c, 19);
    c.selectedSeed = 'tomato'; applyTool(c, 20);
    const bon = _bb(c, 20);
    check('flower neighbour boosts tomato growth', bon.growthMult > 1.2 && bon.beeNear, `mult=${bon.growthMult.toFixed(2)} bee=${bon.beeNear}`);
    // Herb neighbour repels aphids.
    c.seeds.basil = 3; c.selectedSeed = 'basil'; applyTool(c, 12);
    const bon2 = _bb(c, 20);
    check('herb neighbour flags aphid protection', bon2.herbNear === true);

    // 5. Aphids + spray.
    const p = newGame('pest-seed');
    startGame(p);
    p.selectedTool = 'seed'; p.selectedSeed = 'lettuce'; p.seeds.lettuce = 3;
    applyTool(p, 19); // tilled at start
    p.beds[19].aphids = 2;
    p.selectedTool = 'spray';
    applyTool(p, 19);
    check('spray kills aphids and marks crop non-organic', p.beds[19].aphids === 0 && p.beds[19].sprayed === true);

    // 6. Market: sell + fill order.
    const m = newGame('market-seed');
    startGame(m);
    m.harvest = { tomato: 5 };
    m.harvestOrganic = { tomato: true };
    const coins0 = m.coins;
    const earned = sellCrop(m, 'tomato', 2);
    check('selling pays organic price', earned === 2 * Math.round(14 * 1.25) && m.coins === coins0 + earned, `earned=${earned}`);
    m.harvest = { carrot: 4 };
    m.orders = [{ cropId: 'carrot', qty: 3, reward: 34, customer: 'Test', done: false }];
    const filled = fillOrder(m, 0);
    check('filling an order pays the reward', filled && m.orders[0].done && m.coins >= coins0 + earned + 34);

    // 7. Festival win / loss.
    const w = newGame('win-seed');
    startGame(w);
    w.day = 28; w.coins = 700;
    endDay(w);
    check('700 coins on day 28 wins the festival', w.screen === 'won' && w.over);
    const l = newGame('lose-seed');
    startGame(l);
    l.day = 28; l.coins = 100;
    endDay(l);
    check('100 coins on day 28 loses the festival', l.screen === 'lost' && l.over);

    // 8. Season gating: winter slows a summer fruit.
    const s8 = newGame('winter-seed');
    startGame(s8);
    s8.day = 24; // Winter
    s8.selectedTool = 'hoe'; applyTool(s8, 17);
    s8.selectedTool = 'seed'; s8.selectedSeed = 'melon'; s8.seeds.melon = 3;
    applyTool(s8, 17);
    s8.beds[17].moisture = 100;
    update(s8, 20);
    check('summer melon barely grows in Winter', s8.beds[17].growth < 0.1, `growth=${s8.beds[17].growth.toFixed(3)}`);
  } catch (e) {
    results.push({ name: 'selftest crashed', ok: false, detail: String(e && e.stack || e) });
  }
  const passed = results.filter((r) => r.ok).length;
  return { pass: passed === results.length, passed, total: results.length, results };
}

// bedBonuses is imported directly (ESM imports hoist, so this is safe).
import { bedBonuses as _bb } from './state.js';
