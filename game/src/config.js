// VERDANT VALE — static data: 24 crops in 6 families, seasons, tools, economy.
// Every family changes decisions, not just colours:
//   Leafy  — fast, thirsty, cheap: the early-game engine.
//   Root   — slow, hardy (grows in Winter), sips water: the safe backbone.
//   Fruit  — high value, thirsty, bees double their yield: the money crop.
//   Flower — sells as bouquets AND boosts neighbours + calls bees & ladybugs.
//   Herb   — repels aphids from neighbours, medium value.
//   Prize  — rare, long, huge value + Festival points: the win condition.

export const W = 1280;
export const H = 720;
export const COLS = 8;
export const ROWS = 5;
export const DAY_SECONDS = 75; // real seconds per garden day
export const YEAR_DAYS = 28;
export const FESTIVAL_GOAL = 600; // coins needed by Day 28 to win the festival
export const START_COINS = 40;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', days: [1, 2, 3, 4, 5, 6, 7] },
  { name: 'Summer', color: '#f2b705', days: [8, 9, 10, 11, 12, 13, 14] },
  { name: 'Autumn', color: '#e07b39', days: [15, 16, 17, 18, 19, 20, 21] },
  { name: 'Winter', color: '#8ecae6', days: [22, 23, 24, 25, 26, 27, 28] },
];

export function seasonOf(day) {
  if (day <= 7) return SEASONS[0];
  if (day <= 14) return SEASONS[1];
  if (day <= 21) return SEASONS[2];
  return SEASONS[3];
}

export const WEATHERS = {
  Sunny: { label: 'Sunny', glyph: '☀', dry: 1.0, desc: 'Crops drink fast' },
  Cloudy: { label: 'Cloudy', glyph: '☁', dry: 0.6, desc: 'Slow drying' },
  Rain: { label: 'Rain', glyph: '🌧', dry: 0.0, desc: 'Free watering!' },
  Storm: { label: 'Storm', glyph: '⛈', dry: 0.0, desc: 'Soaks beds, may snap stems' },
};

// family: id, name, colour, effect (gameplay, shown in dossier + seed cards)
export const FAMILIES = {
  leafy: { name: 'Leafy', color: '#4caf50', effect: 'Fast & thirsty — grows in 2–3 days, drinks the most water.' },
  root: { name: 'Root', color: '#ff8f3d', effect: 'Hardy — grows even in Winter, sips water, slow but safe.' },
  fruit: { name: 'Fruit', color: '#e63946', effect: 'Bees double the yield — plant flowers nearby for 2× harvest.' },
  flower: { name: 'Flower', color: '#e75480', effect: 'Companion — boosts neighbours, calls bees & ladybugs.' },
  herb: { name: 'Herb', color: '#2a9d8f', effect: 'Repellent — aphids never touch a bed next to a herb.' },
  prize: { name: 'Prize', color: '#f4c542', effect: 'Festival stars — long grow, huge coins, +Festival points.' },
};

// crop: id, name, family, seasons it loves, growDays, water (0..1 thirst), seedPrice, sellPrice, yield, festivalPts, glyph, colours
export const CROPS = [
  // Leafy
  { id: 'lettuce', name: 'Lettuce', family: 'leafy', seasons: ['Spring', 'Autumn'], grow: 2, thirst: 0.9, seed: 2, sell: 5, yield: 2, fest: 0, glyph: '🥬', leaf: '#7ed957', stem: '#3d8b40' },
  { id: 'spinach', name: 'Spinach', family: 'leafy', seasons: ['Spring', 'Autumn'], grow: 2, thirst: 0.8, seed: 2, sell: 6, yield: 2, fest: 0, glyph: '🥗', leaf: '#2f9e44', stem: '#1f7a2e' },
  { id: 'kale', name: 'Kale', family: 'leafy', seasons: ['Autumn', 'Winter'], grow: 3, thirst: 0.7, seed: 3, sell: 8, yield: 2, fest: 0, glyph: '🥬', leaf: '#1b7a3d', stem: '#14532a' },
  { id: 'cabbage', name: 'Cabbage', family: 'leafy', seasons: ['Spring', 'Winter'], grow: 3, thirst: 0.8, seed: 3, sell: 9, yield: 1, fest: 0, glyph: '🥬', leaf: '#8bc34a', stem: '#558b2f' },
  // Root
  { id: 'carrot', name: 'Carrot', family: 'root', seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], grow: 3, thirst: 0.4, seed: 2, sell: 7, yield: 2, fest: 0, glyph: '🥕', leaf: '#ff7f2a', stem: '#3d8b40' },
  { id: 'potato', name: 'Potato', family: 'root', seasons: ['Spring', 'Summer', 'Autumn'], grow: 4, thirst: 0.4, seed: 3, sell: 9, yield: 3, fest: 0, glyph: '🥔', leaf: '#c9a227', stem: '#6d4c41' },
  { id: 'beet', name: 'Beet', family: 'root', seasons: ['Spring', 'Autumn', 'Winter'], grow: 3, thirst: 0.5, seed: 3, sell: 10, yield: 2, fest: 0, glyph: '🫜', leaf: '#9b2226', stem: '#5a189a' },
  { id: 'onion', name: 'Onion', family: 'root', seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], grow: 4, thirst: 0.3, seed: 2, sell: 8, yield: 2, fest: 0, glyph: '🧅', leaf: '#e9c46a', stem: '#8d6e63' },
  // Fruit
  { id: 'tomato', name: 'Tomato', family: 'fruit', seasons: ['Summer'], grow: 4, thirst: 0.9, seed: 4, sell: 14, yield: 3, fest: 1, glyph: '🍅', leaf: '#e63946', stem: '#2d6a4f' },
  { id: 'strawberry', name: 'Strawberry', family: 'fruit', seasons: ['Spring', 'Summer'], grow: 3, thirst: 0.8, seed: 5, sell: 16, yield: 2, fest: 1, glyph: '🍓', leaf: '#ef476f', stem: '#2d6a4f' },
  { id: 'pumpkin', name: 'Pumpkin', family: 'fruit', seasons: ['Autumn'], grow: 5, thirst: 0.7, seed: 5, sell: 20, yield: 2, fest: 2, glyph: '🎃', leaf: '#f4842b', stem: '#2d6a4f' },
  { id: 'melon', name: 'Melon', family: 'fruit', seasons: ['Summer'], grow: 5, thirst: 1.0, seed: 6, sell: 22, yield: 2, fest: 2, glyph: '🍈', leaf: '#90be6d', stem: '#2d6a4f' },
  // Flower
  { id: 'marigold', name: 'Marigold', family: 'flower', seasons: ['Spring', 'Summer', 'Autumn'], grow: 2, thirst: 0.5, seed: 3, sell: 12, yield: 1, fest: 1, glyph: '🌼', leaf: '#ffb703', stem: '#2d6a4f' },
  { id: 'lavender', name: 'Lavender', family: 'flower', seasons: ['Summer', 'Autumn'], grow: 3, thirst: 0.4, seed: 4, sell: 15, yield: 1, fest: 1, glyph: '🪻', leaf: '#9b5de5', stem: '#2d6a4f' },
  { id: 'sunflower', name: 'Sunflower', family: 'flower', seasons: ['Summer'], grow: 4, thirst: 0.6, seed: 4, sell: 18, yield: 1, fest: 2, glyph: '🌻', leaf: '#ffd60a', stem: '#2d6a4f' },
  { id: 'rose', name: 'Rose', family: 'flower', seasons: ['Spring', 'Summer'], grow: 4, thirst: 0.6, seed: 5, sell: 20, yield: 1, fest: 2, glyph: '🌹', leaf: '#e53888', stem: '#2d6a4f' },
  // Herb
  { id: 'basil', name: 'Basil', family: 'herb', seasons: ['Spring', 'Summer'], grow: 2, thirst: 0.6, seed: 3, sell: 11, yield: 2, fest: 0, glyph: '🌿', leaf: '#2a9d8f', stem: '#1f7a5c' },
  { id: 'mint', name: 'Mint', family: 'herb', seasons: ['Spring', 'Summer', 'Autumn'], grow: 2, thirst: 0.7, seed: 3, sell: 10, yield: 2, fest: 0, glyph: '🌱', leaf: '#43aa8b', stem: '#1f7a5c' },
  { id: 'rosemary', name: 'Rosemary', family: 'herb', seasons: ['Summer', 'Autumn', 'Winter'], grow: 3, thirst: 0.3, seed: 4, sell: 13, yield: 2, fest: 0, glyph: '🌿', leaf: '#577590', stem: '#1f7a5c' },
  { id: 'chive', name: 'Chive', family: 'herb', seasons: ['Spring', 'Autumn'], grow: 2, thirst: 0.5, seed: 3, sell: 9, yield: 2, fest: 0, glyph: '🌱', leaf: '#80b918', stem: '#1f7a5c' },
  // Prize
  { id: 'goldcarrot', name: 'Golden Carrot', family: 'prize', seasons: ['Spring', 'Autumn'], grow: 6, thirst: 0.6, seed: 12, sell: 55, yield: 1, fest: 8, glyph: '🥕', leaf: '#ffd60a', stem: '#b08900' },
  { id: 'moonmelon', name: 'Moon Melon', family: 'prize', seasons: ['Summer'], grow: 7, thirst: 0.9, seed: 15, sell: 70, yield: 1, fest: 10, glyph: '🌙', leaf: '#c8b6ff', stem: '#5a189a' },
  { id: 'starpumpkin', name: 'Star Pumpkin', family: 'prize', seasons: ['Autumn'], grow: 7, thirst: 0.7, seed: 15, sell: 75, yield: 1, fest: 10, glyph: '⭐', leaf: '#ff9e00', stem: '#7f4f00' },
  { id: 'crystalrose', name: 'Crystal Rose', family: 'prize', seasons: ['Spring', 'Winter'], grow: 6, thirst: 0.5, seed: 14, sell: 65, yield: 1, fest: 9, glyph: '💎', leaf: '#90e0ef', stem: '#0077b6' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Tools: id, key, name, glyph, desc, cost (0 = free hand tool)
export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', glyph: '⛏', desc: 'Till a grass bed into soil' },
  { id: 'water', key: '2', name: 'Watering Can', glyph: '🚿', desc: 'Water a bed to full moisture' },
  { id: 'seed', key: '3', name: 'Plant Seeds', glyph: '🌱', desc: 'Plant the selected seed' },
  { id: 'harvest', key: '4', name: 'Harvest', glyph: '🧺', desc: 'Pick a ripe crop into your basket' },
  { id: 'shovel', key: '5', name: 'Shovel', glyph: '🪓', desc: 'Clear a bed (withered or unwanted)' },
  { id: 'spray', key: '6', name: 'Spray', glyph: '🧴', desc: 'Kill aphids — but the crop loses its Organic bonus' },
];

// Unlockable placeables (level-gated, bought with coins, placed on a bed)
export const PLACEABLES = [
  { id: 'sprinkler', key: '7', name: 'Sprinkler', glyph: '💦', level: 2, cost: 25, desc: 'Auto-waters its whole row every morning' },
  { id: 'scarecrow', key: '8', name: 'Scarecrow', glyph: '🎃', level: 3, cost: 30, desc: 'Aphids never land within 1 bed of it' },
  { id: 'greenhouse', key: '9', name: 'Greenhouse', glyph: '🏠', level: 4, cost: 40, desc: 'This bed ignores season & Winter wither' },
  { id: 'beehive', key: '0', name: 'Beehive', glyph: '🐝', level: 5, cost: 45, desc: 'Bees visit every fruit crop in the garden' },
];

export const XP_PER_LEVEL = [0, 60, 150, 280, 450]; // xp needed to reach levels 1..5
export function levelFor(xp) {
  let lv = 1;
  for (let i = 1; i < XP_PER_LEVEL.length; i++) if (xp >= XP_PER_LEVEL[i]) lv = i + 1;
  return lv;
}

export const ORDER_REWARD_MULT = 1.6;
export const COMBO_MULT = [1, 1.5, 2]; // 1st, 2nd, 3rd order filled the same day
export const ORGANIC_BONUS = 1.25;

export const START_SEEDS = { lettuce: 5, carrot: 5, tomato: 3, marigold: 3, basil: 3 };

// Starting layout helper: which beds start tilled (a friendly 3x2 patch)
export const START_TILLED = [[3, 2], [4, 2], [3, 3], [4, 3], [3, 4], [4, 4]];
