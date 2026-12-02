// VERDANT VALE — mouse + keyboard input. Hit-testing uses the renderer's
// layout rects so clicks land exactly on the buttons the player sees.
import { CROPS, CROP_BY_ID, TOOLS, PLACEABLES, COLS, ROWS } from './config.js';
import { applyTool, placePlaceable, buySeed, sellCrop, fillOrder, endDay, startGame, restart } from './state.js';
import { bedRect, toolRect, seedRect, orderRect, harvestRowRect, endDayRect, GX, GY, CELL_W, CELL_H, GAP, PX, PW } from './render.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, s, onRedraw) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (1280 / rect.width),
      y: (e.clientY - rect.top) * (720 / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    s.mouse = p;
    let hover = -1;
    for (let i = 0; i < COLS * ROWS; i++) {
      if (inside(bedRect(i), p.x, p.y)) { hover = i; break; }
    }
    s.hoverBed = hover;
  });

  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    if (s.screen === 'title') { startGame(s); return; }
    if (s.screen === 'won' || s.screen === 'lost') return;
    if (s.paused) return;

    // End Day button.
    if (inside(endDayRect(), p.x, p.y)) { endDay(s); return; }

    // Tools (row 1: 6 tools, row 2: 4 placeables).
    const all = [...TOOLS, ...PLACEABLES];
    for (let i = 0; i < all.length; i++) {
      if (inside(toolRect(i), p.x, p.y)) {
        const t = all[i];
        if (t.level !== undefined) {
          // Placeable: select it for placement (needs a tilled empty bed).
          if (s.level < t.level) { s.toast = `${t.name} unlocks at Level ${t.level}!`; s.toastUntil = s.elapsed + 2.2; return; }
          s.selectedPlaceable = t.id;
          s.selectedTool = 'place';
        } else {
          s.selectedTool = t.id;
          s.selectedPlaceable = null;
        }
        return;
      }
    }

    // Market orders: FILL button area (right 64px of the order card).
    for (let i = 0; i < s.orders.length; i++) {
      const r = orderRect(i);
      const fill = { x: r.x + r.w - 74, y: r.y + 8, w: 64, h: 26 };
      if (inside(fill, p.x, p.y)) { fillOrder(s, i); return; }
    }

    // Seed shop: first click selects, second click (already selected) buys one.
    for (let i = 0; i < CROPS.length; i++) {
      if (inside(seedRect(i), p.x, p.y)) {
        const id = CROPS[i].id;
        if (s.selectedSeed === id && s.selectedTool === 'seed') {
          if (buySeed(s, id)) s.log.unshift(`Bought 1× ${CROP_BY_ID[id].name} seed.`);
        } else {
          s.selectedSeed = id;
          s.selectedTool = 'seed';
        }
        return;
      }
    }

    // Harvest basket: SELL buttons.
    const entries = Object.entries(s.harvest);
    for (let k = 0; k < Math.min(4, entries.length); k++) {
      const r = harvestRowRect(k);
      const sell = { x: r.x + r.w - 96, y: r.y, w: 92, h: 17 };
      if (inside(sell, p.x, p.y)) { sellCrop(s, entries[k][0]); return; }
    }

    // Garden beds.
    for (let i = 0; i < COLS * ROWS; i++) {
      if (inside(bedRect(i), p.x, p.y)) {
        if (s.selectedTool === 'place' && s.selectedPlaceable) {
          placePlaceable(s, i, s.selectedPlaceable);
          s.selectedTool = 'hoe';
          s.selectedPlaceable = null;
        } else {
          applyTool(s, i);
        }
        return;
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && s.screen === 'title') { startGame(s); return; }
    if (e.key === 'r' || e.key === 'R') {
      if (s.screen === 'won' || s.screen === 'lost' || s.screen === 'play') restart(s);
      return;
    }
    if (s.screen !== 'play') return;
    if (e.key === ' ') { e.preventDefault(); endDay(s); return; }
    if (e.key === 'p' || e.key === 'P') { s.paused = !s.paused; return; }
    const all = [...TOOLS, ...PLACEABLES];
    const t = all.find((x) => x.key === e.key);
    if (t) {
      if (t.level !== undefined) {
        if (s.level < t.level) { s.toast = `${t.name} unlocks at Level ${t.level}!`; s.toastUntil = s.elapsed + 2.2; }
        else { s.selectedPlaceable = t.id; s.selectedTool = 'place'; }
      } else {
        s.selectedTool = t.id;
        s.selectedPlaceable = null;
      }
    }
  });
}
