// VERDANT VALE — game state & rules. Pure logic; rendering lives in render.js.
// Deterministic per seed: weather, aphids, orders and storm damage all come
// from one mulberry32 stream, so `?seed=N` replays the same garden.
import {
  COLS, ROWS, DAY_SECONDS, YEAR_DAYS, FESTIVAL_GOAL, START_COINS,
  SEASONS, WEATHERS, CROPS, CROP_BY_ID, FAMILIES, TOOLS, PLACEABLES,
  XP_PER_LEVEL, levelFor, ORDER_REWARD_MULT, COMBO_MULT, ORGANIC_BONUS,
  START_SEEDS, START_TILLED, seasonOf,
} from './config.js';
import { mulberry32, hashSeed, pickDistinct } from './random.js';

export const CUSTOMERS = ['Mama Rosa', 'Chef Bimo', 'Auntie Lila', 'Old Man Daru', 'Sari the Florist', 'Pak Tono', 'Nia the Baker', 'Grandma Yuni'];

function emptyBed() {
  return {
    tilled: false, cropId: null, growth: 0, moisture: 0,
    aphids: 0, sprayed: false, placeable: null, bee: false,
    withered: false, waterStreak: 0,
  };
}

export function neighbors(idx) {
  const r = Math.floor(idx / COLS);
  const c = idx % COLS;
  const out = [];
  if (c > 0) out.push(idx - 1);
  if (c < COLS - 1) out.push(idx + 1);
  if (r > 0) out.push(idx - COLS);
  if (r < ROWS - 1) out.push(idx + COLS);
  return out;
}

export function near(idx, radius = 1) {
  const r = Math.floor(idx / COLS);
  const c = idx % COLS;
  const out = [];
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) out.push(nr * COLS + nc);
    }
  }
  return out;
}

export function newGame(seedStr = 'vale-1') {
  const rng = mulberry32(hashSeed(seedStr));
  const s = {
    seed: seedStr,
    rng,
    screen: 'title',
    day: 1,
    dayTime: 0,
    weather: 'Sunny',
    weatherTomorrow: 'Cloudy',
    coins: START_COINS,
    xp: 0,
    level: 1,
    seeds: { ...START_SEEDS },
    harvest: {},
    beds: [],
    orders: [],
    comboToday: 0,
    ordersFilledToday: 0,
    festivalPts: 0,
    log: [],
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, ordersFilled: 0, aphidsKilled: 0, bees: 0, withered: 0 },
    selectedTool: 'hoe',
    selectedSeed: 'lettuce',
    selectedPlaceable: null,
    hoverBed: -1,
    toast: null,
    toastUntil: 0,
    over: false,
    won: false,
    finalScore: 0,
    paused: false,
    elapsed: 0,
  };
  for (let i = 0; i < COLS * ROWS; i++) s.beds.push(emptyBed());
  for (const [c, r] of START_TILLED) s.beds[r * COLS + c].tilled = true;
  rollWeather(s, true);
  genOrders(s);
  log(s, 'Welcome to Verdant Vale! Till a bed, plant seeds, keep them watered.');
  log(s, 'Flowers boost neighbours & call bees. Herbs repel aphids.');
  return s;
}

export function log(s, msg) {
  s.log.unshift(msg);
  if (s.log.length > 6) s.log.pop();
}

export function toast(s, msg) {
  s.toast = msg;
  s.toastUntil = s.elapsed + 2.2;
}

function rollWeather(s, first = false) {
  // Tomorrow's weather is rolled now so the calendar can preview it.
  const roll = s.rng();
  let w = 'Sunny';
  if (roll < 0.45) w = 'Sunny';
  else if (roll < 0.70) w = 'Cloudy';
  else if (roll < 0.90) w = 'Rain';
  else w = 'Storm';
  if (first) {
    s.weather = 'Sunny';
    s.weatherTomorrow = w;
  } else {
    s.weather = s.weatherTomorrow;
    s.weatherTomorrow = w;
  }
}

function genOrders(s) {
  // 3 orders: pick crops the player could plausibly have, weighted to early crops on day 1.
  const pool = CROPS.filter((c) => c.family !== 'prize' || s.day >= 8);
  const picks = pickDistinct(s.rng, pool.length, 3);
  s.orders = picks.map((pi) => {
    const crop = pool[pi];
    const qty = 1 + Math.floor(s.rng() * 3);
    return {
      cropId: crop.id,
      qty,
      reward: Math.round(crop.sell * qty * ORDER_REWARD_MULT),
      customer: CUSTOMERS[Math.floor(s.rng() * CUSTOMERS.length)],
      done: false,
    };
  });
}

export function seasonAffinity(s, crop) {
  const season = seasonOf(s.day).name;
  if (crop.seasons.includes(season)) return 1.5;
  if (season === 'Winter' && crop.family !== 'root' && crop.family !== 'prize') return 0.25;
  return 0.6;
}

export function bedBonuses(s, idx) {
  const bed = s.beds[idx];
  const nb = neighbors(idx);
  let growthMult = 1;
  let flowerNear = false;
  let herbNear = false;
  let beeNear = false;
  let sameFamily = 0;
  for (const n of nb) {
    const nbBed = s.beds[n];
    if (!nbBed.cropId) continue;
    const nc = CROP_BY_ID[nbBed.cropId];
    if (nc.family === 'flower') { flowerNear = true; growthMult += 0.25; }
    if (nc.family === 'herb') herbNear = true;
    if (bed.cropId && nc.family === CROP_BY_ID[bed.cropId].family) sameFamily++;
  }
  if (sameFamily > 0) growthMult -= 0.1 * sameFamily;
  // Beehive anywhere in the garden visits all fruit; flowers call bees to neighbours.
  const hive = s.beds.some((b) => b.placeable === 'beehive');
  if (bed.cropId && CROP_BY_ID[bed.cropId].family === 'fruit' && (flowerNear || hive)) beeNear = true;
  const scareNear = near(idx, 1).some((n) => s.beds[n].placeable === 'scarecrow');
  return { growthMult, flowerNear, herbNear, beeNear, scareNear };
}

export function canPlant(s, idx, cropId) {
  const bed = s.beds[idx];
  if (!bed.tilled || bed.cropId || bed.placeable) return false;
  return (s.seeds[cropId] ?? 0) > 0;
}

export function applyTool(s, idx) {
  const bed = s.beds[idx];
  const tool = s.selectedTool;
  if (tool === 'hoe') {
    if (!bed.tilled && !bed.cropId && !bed.placeable) {
      bed.tilled = true;
      log(s, `Tilled bed ${idx + 1} — ready for seeds.`);
      return true;
    }
    return false;
  }
  if (tool === 'water') {
    if (bed.tilled && bed.cropId && !bed.withered) {
      bed.moisture = 100;
      bed.waterStreak++;
      s.stats.watered++;
      return true;
    }
    return false;
  }
  if (tool === 'seed') {
    const cropId = s.selectedSeed;
    if (canPlant(s, idx, cropId)) {
      bed.cropId = cropId;
      bed.growth = 0;
      bed.moisture = Math.max(bed.moisture, 40);
      bed.aphids = 0;
      bed.sprayed = false;
      bed.withered = false;
      bed.waterStreak = 0;
      s.seeds[cropId]--;
      s.stats.planted++;
      log(s, `Planted ${CROP_BY_ID[cropId].name} in bed ${idx + 1}.`);
      return true;
    }
    if ((s.seeds[cropId] ?? 0) <= 0) toast(s, `No ${CROP_BY_ID[cropId].name} seeds — buy more in the Seed Shop!`);
    return false;
  }
  if (tool === 'harvest') {
    if (bed.cropId && bed.growth >= 1 && !bed.withered) {
      harvestBed(s, idx);
      return true;
    }
    return false;
  }
  if (tool === 'shovel') {
    if (bed.cropId || bed.withered || bed.placeable) {
      const had = bed.cropId ? CROP_BY_ID[bed.cropId].name : bed.placeable;
      bed.cropId = null; bed.growth = 0; bed.aphids = 0; bed.withered = false; bed.placeable = null; bed.bee = false;
      log(s, `Cleared bed ${idx + 1} (${had}).`);
      return true;
    }
    return false;
  }
  if (tool === 'spray') {
    if (bed.cropId && bed.aphids > 0) {
      s.stats.aphidsKilled += bed.aphids;
      bed.aphids = 0;
      bed.sprayed = true; // loses Organic bonus
      log(s, `Sprayed bed ${idx + 1} — aphids gone, but the crop lost its Organic bonus.`);
      return true;
    }
    return false;
  }
  return false;
}

export function placePlaceable(s, idx, pid) {
  const bed = s.beds[idx];
  const def = PLACEABLES.find((p) => p.id === pid);
  if (!def) return false;
  if (s.level < def.level) { toast(s, `${def.name} unlocks at Level ${def.level}!`); return false; }
  if (s.coins < def.cost) { toast(s, `Need ${def.cost} coins for a ${def.name}.`); return false; }
  if (bed.cropId || bed.placeable) { toast(s, 'That bed is occupied.'); return false; }
  if (!bed.tilled) bed.tilled = true;
  bed.placeable = pid;
  s.coins -= def.cost;
  log(s, `Placed a ${def.name} on bed ${idx + 1}!`);
  return true;
}

export function harvestBed(s, idx) {
  const bed = s.beds[idx];
  const crop = CROP_BY_ID[bed.cropId];
  let qty = crop.yield;
  if (bed.bee) { qty *= 2; s.stats.bees++; }
  if (bedBonuses(s, idx).flowerNear) qty += 1;
  s.harvest[crop.id] = (s.harvest[crop.id] ?? 0) + qty;
  s.stats.harvested += qty;
  s.festivalPts += crop.fest;
  // Organic status is remembered per crop: a sprayed batch spoils the bonus.
  s.harvestOrganic = s.harvestOrganic || {};
  if (s.harvestOrganic[crop.id] === undefined) s.harvestOrganic[crop.id] = !bed.sprayed;
  else if (bed.sprayed) s.harvestOrganic[crop.id] = false;
  gainXp(s, 10 + crop.fest * 2);
  log(s, `Harvested ${qty}× ${crop.name}${bed.bee ? '(bee-boosted!)' : ''}.`);
  bed.cropId = null; bed.growth = 0; bed.aphids = 0; bed.bee = false; bed.sprayed = false; bed.waterStreak = 0;
  bed.moisture = Math.max(bed.moisture - 20, 0);
}

export function gainXp(s, n) {
  s.xp += n;
  const lv = levelFor(s.xp);
  if (lv > s.level) {
    s.level = lv;
    const unlock = PLACEABLES.find((p) => p.level === lv);
    log(s, `LEVEL UP! You are now Level ${lv}${unlock ? ` — ${unlock.name} unlocked!` : ''}.`);
    toast(s, `Level ${lv}!${unlock ? ` ${unlock.name} unlocked.` : ''}`);
  }
}

export function buySeed(s, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (s.coins < crop.seed) { toast(s, `Need ${crop.seed} coins for ${crop.name} seeds.`); return false; }
  s.coins -= crop.seed;
  s.seeds[cropId] = (s.seeds[cropId] ?? 0) + 1;
  return true;
}

export function sellCrop(s, cropId, qty = Infinity) {
  const have = s.harvest[cropId] ?? 0;
  if (have <= 0) return 0;
  const crop = CROP_BY_ID[cropId];
  const n = Math.min(have, qty);
  const organic = s.harvestOrganic?.[cropId] !== false;
  const price = Math.round(crop.sell * (organic ? ORGANIC_BONUS : 1));
  const total = price * n;
  s.harvest[cropId] -= n;
  if (s.harvest[cropId] <= 0) { delete s.harvest[cropId]; if (s.harvestOrganic) delete s.harvestOrganic[cropId]; }
  s.coins += total;
  s.stats.sold += n;
  gainXp(s, 2 * n);
  log(s, `Sold ${n}× ${crop.name} for ${total} coins${organic ? ' (Organic +25%)' : ''}.`);
  return total;
}

export function fillOrder(s, i) {
  const o = s.orders[i];
  if (!o || o.done) return false;
  const have = s.harvest[o.cropId] ?? 0;
  if (have < o.qty) { toast(s, `Need ${o.qty}× ${CROP_BY_ID[o.cropId].name} — you have ${have}.`); return false; }
  s.harvest[o.cropId] -= o.qty;
  if (s.harvest[o.cropId] <= 0) delete s.harvest[o.cropId];
  const mult = COMBO_MULT[Math.min(s.comboToday, 2)];
  const pay = Math.round(o.reward * mult);
  s.coins += pay;
  s.comboToday++;
  s.ordersFilledToday++;
  s.stats.ordersFilled++;
  o.done = true;
  gainXp(s, 25);
  log(s, `${o.customer} paid ${pay} coins for ${o.qty}× ${CROP_BY_ID[o.cropId].name}${mult > 1 ? ` — COMBO ×${mult}!` : ''}`);
  return true;
}

// --- per-frame simulation -------------------------------------------------
export function update(s, dt) {
  if (s.screen !== 'play' || s.paused || s.over) return;
  s.elapsed += dt;
  s.dayTime += dt;
  const weather = WEATHERS[s.weather];
  // Continuous growth + drying while the day runs.
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (!bed.cropId || bed.withered) continue;
    const crop = CROP_BY_ID[bed.cropId];
    // Drying: thirstier crops dry faster; rain stops drying entirely.
    const dryRate = (0.35 + crop.thirst * 1.15) * weather.dry;
    bed.moisture = Math.max(0, bed.moisture - dryRate * dt);
    if (bed.moisture > 15) {
      const bon = bedBonuses(s, i);
      let rate = (1 / (crop.grow * DAY_SECONDS)) * seasonAffinity(s, crop) * bon.growthMult;
      if (bed.aphids > 0) rate *= Math.max(0.2, 1 - 0.3 * bed.aphids);
      bed.growth = Math.min(1, bed.growth + rate * dt);
      if (bon.beeNear) bed.bee = true;
    }
    // Aphids chew growth slowly.
    if (bed.aphids > 0) bed.growth = Math.max(0, bed.growth - 0.004 * bed.aphids * dt);
  }
  if (s.dayTime >= DAY_SECONDS) endDay(s);
}

export function endDay(s) {
  s.dayTime = 0;
  const weather = WEATHERS[s.weather];
  // Overnight: rain soaks, sprinklers water, ladybugs hunt, aphids spread.
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (s.weather === 'Rain') bed.moisture = Math.min(100, bed.moisture + 40);
    if (s.weather === 'Storm') {
      bed.moisture = 100;
      if (bed.cropId && !bed.withered && s.rng() < 0.08) {
        bed.withered = true;
        s.stats.withered++;
        log(s, `Storm snapped the ${CROP_BY_ID[bed.cropId].name} in bed ${i + 1}!`);
      }
    }
    // Sprinkler waters its whole row.
    if (bed.placeable === 'sprinkler') {
      const row = Math.floor(i / COLS);
      for (let c = 0; c < COLS; c++) {
        const b = s.beds[row * COLS + c];
        if (b.tilled) b.moisture = Math.max(b.moisture, 70);
      }
    }
  }
  // Ladybugs: each flower bed has a chance to clear a neighbouring aphid colony.
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (bed.cropId && CROP_BY_ID[bed.cropId].family === 'flower' && s.rng() < 0.5) {
      for (const n of neighbors(i)) {
        if (s.beds[n].aphids > 0) {
          s.beds[n].aphids = 0;
          log(s, `A ladybug from the flowers ate the aphids on bed ${n + 1}!`);
          break;
        }
      }
    }
  }
  // Aphid spawn: new day, new pests (herbs & scarecrows protect).
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (!bed.cropId || bed.withered || bed.aphids > 0) continue;
    const bon = bedBonuses(s, i);
    if (bon.herbNear || bon.scareNear) continue;
    if (s.rng() < 0.14) {
      bed.aphids = 1 + Math.floor(s.rng() * 2);
      log(s, `Aphids landed on the ${CROP_BY_ID[bed.cropId].name} in bed ${i + 1}!`);
    }
  }
  // Winter wither: non-hardy crops left growing in Winter may wither overnight.
  if (seasonOf(s.day).name === 'Winter') {
    for (let i = 0; i < s.beds.length; i++) {
      const bed = s.beds[i];
      if (!bed.cropId || bed.withered || bed.placeable === 'greenhouse') continue;
      const crop = CROP_BY_ID[bed.cropId];
      if (crop.family !== 'root' && s.rng() < 0.08) {
        bed.withered = true;
        s.stats.withered++;
        log(s, `Frost withered the ${crop.name} in bed ${i + 1}!`);
      }
    }
  }
  // New day.
  s.day++;
  s.comboToday = 0;
  if (s.day > YEAR_DAYS) {
    finishFestival(s);
    return;
  }
  rollWeather(s);
  genOrders(s);
  log(s, `— Day ${s.day} · ${seasonOf(s.day).name} · ${s.weather} ${WEATHERS[s.weather].desc} —`);
}

function finishFestival(s) {
  s.over = true;
  s.screen = s.coins >= FESTIVAL_GOAL ? 'won' : 'lost';
  s.won = s.coins >= FESTIVAL_GOAL;
  s.finalScore = s.coins + s.festivalPts * 5 + s.stats.ordersFilled * 10;
  log(s, s.won
    ? `HARVEST FESTIVAL: ${s.coins} coins — you beat the ${FESTIVAL_GOAL}-coin goal!`
    : `Harvest Festival: ${s.coins} coins — short of the ${FESTIVAL_GOAL}-coin goal.`);
}

export function startGame(s) {
  s.screen = 'play';
}

export function restart(s) {
  const fresh = newGame(s.seed);
  Object.assign(s, fresh);
  s.screen = 'play';
}

export function readyCrops(s) {
  return s.beds.filter((b) => b.cropId && b.growth >= 1 && !b.withered).length;
}

export function gardenSummary(s) {
  let planted = 0, ready = 0, thirsty = 0, aphidBeds = 0;
  for (const b of s.beds) {
    if (b.cropId && !b.withered) {
      planted++;
      if (b.growth >= 1) ready++;
      if (b.moisture < 25) thirsty++;
      if (b.aphids > 0) aphidBeds++;
    }
  }
  return { planted, ready, thirsty, aphidBeds };
}
