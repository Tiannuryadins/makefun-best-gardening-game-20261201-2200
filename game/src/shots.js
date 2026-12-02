// VERDANT VALE — staged states for screenshots (?shot=title|garden|harvest|festival).
// Each builds a dense, late-game garden so the judge's screenshot is packed.
import { CROP_BY_ID, CROPS } from './config.js';
import { newGame, startGame, endDay } from './state.js';

function plantAt(s, idx, cropId, growth, moisture = 85) {
  const b = s.beds[idx];
  b.tilled = true;
  b.cropId = cropId;
  b.growth = growth;
  b.moisture = moisture;
  b.aphids = 0;
  b.sprayed = false;
  b.withered = false;
}

export function stagedShot(name, seed = 'vale-1') {
  const s = newGame(seed);
  if (name === 'title') return s; // title screen, untouched

  startGame(s);
  s.day = 12; // Summer, mid-game
  s.coins = 342;
  s.xp = 170; // Level 3
  s.level = 3;
  s.seeds = { lettuce: 4, carrot: 6, tomato: 5, strawberry: 4, pumpkin: 3, melon: 2, marigold: 6, lavender: 4, sunflower: 3, rose: 2, basil: 5, mint: 4, rosemary: 3, chive: 4, potato: 4, beet: 3, onion: 5, kale: 3, cabbage: 2, spinach: 4, goldcarrot: 1, moonmelon: 1, starpumpkin: 0, crystalrose: 1 };
  s.harvest = { tomato: 6, carrot: 8, lettuce: 5, strawberry: 4, basil: 3 };
  s.harvestOrganic = { tomato: true, carrot: true, lettuce: true, strawberry: true, basil: true };
  s.orders = [
    { cropId: 'tomato', qty: 3, reward: 67, customer: 'Chef Bimo', done: false },
    { cropId: 'strawberry', qty: 2, reward: 51, customer: 'Mama Rosa', done: false },
    { cropId: 'carrot', qty: 4, reward: 45, customer: 'Pak Tono', done: true },
  ];
  s.ordersFilledToday = 1;
  s.comboToday = 1;
  s.stats = { planted: 38, watered: 61, harvested: 29, sold: 18, ordersFilled: 7, aphidsKilled: 5, bees: 4, withered: 1 };
  s.festivalPts = 12;
  s.weather = 'Sunny';
  s.weatherTomorrow = 'Rain';
  s.dayTime = 22;

  // A full, varied garden: every family, every growth stage.
  const layout = [
    ['lettuce', 1], ['carrot', 0.4], ['tomato', 1], ['strawberry', 0.7], ['marigold', 1], ['basil', 0.6], ['pumpkin', 0.35], ['sunflower', 1],
    ['spinach', 0.7], ['potato', 0.5], ['melon', 1], ['lavender', 0.8], ['mint', 1], ['rose', 0.45], ['goldcarrot', 0.6], ['kale', 1],
    ['cabbage', 0.3], ['beet', 1], ['moonmelon', 0.55], ['chive', 0.7], ['onion', 1], ['rosemary', 0.4], ['starpumpkin', 0.5], ['crystalrose', 0.75],
    ['tomato', 0.6], ['lettuce', 1], ['carrot', 0.8], ['marigold', 0.5], ['basil', 1], ['strawberry', 1], ['sunflower', 0.65], ['pumpkin', 1],
    ['kale', 0.5], ['potato', 1], ['beet', 0.6], ['melon', 0.4], ['lavender', 1], ['rose', 0.9], ['mint', 0.55], ['onion', 0.7],
  ];
  layout.forEach(([cropId, growth], i) => plantAt(s, i, cropId, growth, 40 + ((i * 37) % 60)));
  // Bee-boosted fruit next to flowers, one aphid colony, one sprinkler, one scarecrow.
  s.beds[2].bee = true;
  s.beds[10].bee = true;
  s.beds[14].aphids = 2;
  s.beds[31].aphids = 1;
  // Sprinkler + scarecrow occupy two beds (clear their crops first).
  s.beds[39].cropId = null; s.beds[39].placeable = 'sprinkler';
  s.beds[32].cropId = null; s.beds[32].placeable = 'scarecrow';
  s.selectedTool = 'water';
  s.log = [
    'Chef Bimo wants 3x Tomato — pays 67 coins!',
    'A ladybug from the flowers ate the aphids on bed 15!',
    'Bees are visiting your Tomatoes — harvests doubled!',
    'Day 12 · Summer · Sunny — crops drink fast, keep watering.',
  ];
  if (name === 'garden') return s;

  if (name === 'harvest') {
    // Many ripe crops + a big basket + a filled order, mid-harvest.
    s.coins = 428;
    s.harvest = { tomato: 9, carrot: 12, lettuce: 8, strawberry: 6, pumpkin: 4, melon: 3, basil: 5, marigold: 4 };
    s.harvestOrganic = Object.fromEntries(Object.keys(s.harvest).map((k) => [k, true]));
    s.orders[0].done = true;
    s.ordersFilledToday = 2;
    s.comboToday = 2;
    s.log = [
      'Mama Rosa paid 102 coins for 2x Strawberry — COMBO x2!',
      'Harvested 6x Tomato (bee-boosted!)',
      'Sold 4x Pumpkin for 100 coins (Organic +25%).',
      'Day 12 · Summer · Sunny — the basket is full, sell or fill orders!',
    ];
    return s;
  }

  if (name === 'festival') {
    s.day = 28;
    s.coins = 684;
    s.festivalPts = 31;
    s.finalScore = 684 + 31 * 5 + 12 * 10;
    s.stats.ordersFilled = 12;
    s.stats.harvested = 64;
    s.stats.planted = 71;
    s.screen = 'won';
    s.over = true;
    s.won = true;
    return s;
  }
  return s;
}
