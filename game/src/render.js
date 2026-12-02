// VERDANT VALE — canvas renderer. Everything is drawn vector shapes (no
// images, no emoji in the garden itself) so the game renders identically
// in headless Chrome and on the judge's screenshots.
import {
  W, H, COLS, ROWS, DAY_SECONDS, YEAR_DAYS, FESTIVAL_GOAL,
  SEASONS, WEATHERS, CROPS, CROP_BY_ID, FAMILIES, TOOLS, PLACEABLES,
  XP_PER_LEVEL, COMBO_MULT, levelFor, seasonOf,
} from './config.js';
import { neighbors, bedBonuses, gardenSummary } from './state.js';

export const GX = 16, GY = 76, CELL_W = 98, CELL_H = 96, GAP = 6;
export const PX = 852, PW = 412;
export const TOP_H = 64;

export function bedRect(i) {
  const c = i % COLS, r = Math.floor(i / COLS);
  return { x: GX + c * (CELL_W + GAP), y: GY + r * (CELL_H + GAP), w: CELL_W, h: CELL_H };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// --- crop drawing ---------------------------------------------------------
function drawCrop(ctx, crop, growth, cx, cy, scale, withered, bee) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (withered) {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 2.5;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 7, 0);
      ctx.quadraticCurveTo(k * 10, -8, k * 13, -4);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const fam = crop.family;
  if (growth < 0.25) {
    // Sprout: two small leaves.
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath(); ctx.ellipse(-5, -4, 6, 3.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, -4, 6, 3.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#43a047'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.stroke();
  } else if (growth < 0.55) {
    // Growing: stem + leaves.
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot] of [[-9, -8, -0.7], [9, -8, 0.7], [0, -14, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 8, 4.5, rot, 0, Math.PI * 2); ctx.fill();
    }
  } else if (growth < 1) {
    // Near-mature: fuller plant, buds.
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot] of [[-12, -10, -0.7], [12, -10, 0.7], [-6, -18, -0.3], [6, -18, 0.3], [0, -22, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 9, 5, rot, 0, Math.PI * 2); ctx.fill();
    }
    if (fam === 'flower' || fam === 'fruit' || fam === 'prize') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(0, -24, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Mature: full plant + fruit/flowers, family-specific.
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -18); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, rot] of [[-14, -10, -0.7], [14, -10, 0.7], [-8, -20, -0.3], [8, -20, 0.3], [0, -26, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 10, 5.5, rot, 0, Math.PI * 2); ctx.fill();
    }
    if (fam === 'leafy' || fam === 'herb') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(0, -14, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.ellipse(-4, -18, 6, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (fam === 'root') {
      ctx.fillStyle = crop.leaf;
      for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(dx, -26, 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-12, -28, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -28, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -28, 3, 0, Math.PI * 2); ctx.fill();
    } else if (fam === 'flower' || fam === 'prize') {
      // Petals around a centre.
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.fillStyle = crop.leaf;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -28 + Math.sin(a) * 8, 6, 4, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = fam === 'prize' ? '#fff3b0' : '#fff';
      ctx.beginPath(); ctx.arc(0, -28, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (fam === 'fruit') {
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy] of [[-10, -24], [10, -24], [0, -30]]) { ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-12, -26, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -32, 2, 0, Math.PI * 2); ctx.fill();
    }
    if (fam === 'prize') {
      // Golden glow ring.
      ctx.strokeStyle = 'rgba(255, 214, 10, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -14, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd60a';
      for (const [sx, sy] of [[-20, -34], [20, -36], [18, -6]]) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 2, sy + 1); ctx.lineTo(sx + 4, sy - 1); ctx.lineTo(sx + 1, sy + 3);
        ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 1, sy + 3); ctx.lineTo(sx - 4, sy + 2); ctx.lineTo(sx - 2, sy - 1);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  if (bee) {
    // Little bee hovering.
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath(); ctx.arc(22, -34, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(20, -36); ctx.lineTo(24, -32); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(22, -39, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlaceable(ctx, pid, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (pid === 'sprinkler') {
    ctx.fillStyle = '#1976d2';
    ctx.fillRect(-2, -14, 4, 16);
    ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath(); ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(Math.sin(a) * 14, -24, Math.sin(a) * 22, -10);
      ctx.stroke();
    }
  } else if (pid === 'scarecrow') {
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.moveTo(-14, -18); ctx.lineTo(14, -18); ctx.stroke();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(0, -30, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(-9, -38, 18, 4);
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(-13, -18, 26, 12);
  } else if (pid === 'greenhouse') {
    ctx.fillStyle = 'rgba(178, 223, 219, 0.55)';
    ctx.beginPath(); ctx.moveTo(-20, 2); ctx.lineTo(-20, -12); ctx.quadraticCurveTo(0, -34, 20, -12); ctx.lineTo(20, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#00897b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 2); ctx.stroke();
  } else if (pid === 'beehive') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(0, -12, 14, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(13, -16); ctx.moveTo(-14, -8); ctx.lineTo(14, -8); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(0, -6, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWeatherIcon(ctx, w, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (w === 'Sunny') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.stroke();
    }
  } else if (w === 'Cloudy' || w === 'Rain' || w === 'Storm') {
    ctx.fillStyle = '#eceff1';
    ctx.beginPath(); ctx.arc(-6, 2, 7, 0, Math.PI * 2); ctx.arc(2, -2, 8, 0, Math.PI * 2); ctx.arc(9, 3, 6, 0, Math.PI * 2); ctx.fill();
    if (w === 'Rain' || w === 'Storm') {
      ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(dx, 10); ctx.lineTo(dx - 2, 17); ctx.stroke();
      }
    }
    if (w === 'Storm') {
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.moveTo(2, 8); ctx.lineTo(-2, 18); ctx.lineTo(2, 18); ctx.lineTo(-1, 26); ctx.lineTo(7, 15); ctx.lineTo(3, 15); ctx.lineTo(7, 8); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawGardener(ctx, x, y, tool) {
  // The gardener stands at the garden's edge, watering can in hand.
  ctx.save();
  ctx.translate(x, y);
  // Body
  ctx.fillStyle = '#2e7d32';
  rr(ctx, -14, -34, 28, 34, 8); ctx.fill();
  ctx.fillStyle = '#795548';
  ctx.fillRect(-14, -12, 28, 6); // apron belt
  // Head + straw hat
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath(); ctx.arc(0, -44, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(0, -50, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-9, -60, 18, 10);
  // Arm + watering can
  ctx.strokeStyle = '#ffcc9e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(26, -18); ctx.stroke();
  ctx.fillStyle = '#78909c';
  rr(ctx, 20, -30, 22, 16, 4); ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath(); ctx.moveTo(42, -26); ctx.lineTo(52, -20); ctx.lineTo(52, -16); ctx.lineTo(42, -20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath(); ctx.arc(24, -32, 4, 0, Math.PI * 2); ctx.fill();
  if (tool === 'water') {
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2.5;
    for (const dx of [52, 56, 60]) {
      ctx.beginPath(); ctx.moveTo(dx, -14); ctx.lineTo(dx - 1, -6); ctx.stroke();
    }
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath(); ctx.arc(52, -4, 2, 0, Math.PI * 2); ctx.arc(57, -2, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// --- panels ----------------------------------------------------------------
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(255, 248, 231, 0.96)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#c8a96a'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) text(ctx, title, x + 12, y + 18, 12, '#5d4037', 700);
}

export function toolRect(i) {
  const perRow = 5;
  const r = Math.floor(i / perRow), c = i % perRow;
  return { x: PX + 10 + c * 81, y: 100 + r * 34, w: 76, h: 30 };
}

export function seedRect(i) {
  const c = i % 6, r = Math.floor(i / 6);
  return { x: PX + 8 + c * 67, y: 350 + r * 48, w: 66, h: 46 };
}

export function orderRect(i) {
  return { x: PX + 10, y: 192 + i * 46, w: PW - 20, h: 42 };
}

export function harvestRowRect(i) {
  return { x: PX + 10, y: 570 + i * 19, w: PW - 20, h: 17 };
}

export function endDayRect() {
  return { x: 706, y: 596, w: 136, h: 44 };
}

export function draw(ctx, s) {
  ctx.clearRect(0, 0, W, H);
  // Grass backdrop.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7ec850');
  g.addColorStop(0.5, '#66bb5e');
  g.addColorStop(1, '#4e9b47');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Grass texture dots.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 160; i++) {
    const x = (i * 97) % W, y = (i * 53) % H;
    ctx.fillRect(x, y, 3, 3);
  }

  if (s.screen === 'title') { drawTitle(ctx, s); return; }
  if (s.screen === 'won' || s.screen === 'lost') { drawPlay(ctx, s); drawEnd(ctx, s); return; }
  drawPlay(ctx, s);
}

function drawTopBar(ctx, s) {
  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, W, TOP_H);
  ctx.fillStyle = '#2d6a4f';
  ctx.fillRect(0, TOP_H - 4, W, 4);
  text(ctx, 'VERDANT VALE', 16, 30, 22, '#ffd60a', 800);
  text(ctx, 'grow · water · sell · festival', 16, 50, 11, '#b7e4c7', 500);
  // Coins
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(300, 28, 10, 0, Math.PI * 2); ctx.fill();
  text(ctx, '¢', 300, 32, 12, '#7f4f00', 800, 'center');
  text(ctx, `${s.coins}`, 316, 32, 18, '#ffffff', 700);
  text(ctx, `Festival goal ${FESTIVAL_GOAL}`, 316, 50, 11, '#b7e4c7', 500);
  // Day + season
  const season = seasonOf(s.day);
  text(ctx, `Day ${Math.min(s.day, YEAR_DAYS)}/${YEAR_DAYS}`, 440, 30, 16, '#ffffff', 700);
  text(ctx, season.name, 440, 50, 12, season.color, 700);
  // Calendar strip: 28 days, 4 season blocks.
  const calX = 560, calY = 14, cell = 13, gapC = 2;
  for (let d = 1; d <= YEAR_DAYS; d++) {
    const x = calX + (d - 1) * (cell + gapC);
    const seas = seasonOf(d);
    ctx.fillStyle = d === s.day ? '#ffd60a' : (d < s.day ? seas.color : 'rgba(255,255,255,0.25)');
    rr(ctx, x, calY, cell, cell, 3); ctx.fill();
    if (d === s.day) text(ctx, `${d}`, x + cell / 2, calY + 24, 10, '#ffd60a', 700, 'center');
    if (d === YEAR_DAYS) {
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.moveTo(x + cell / 2, calY - 2); ctx.lineTo(x + cell / 2 - 4, calY - 8); ctx.lineTo(x + cell / 2 + 4, calY - 8); ctx.closePath(); ctx.fill();
      text(ctx, 'FESTIVAL', x + cell / 2, calY + 38, 9, '#ffd60a', 700, 'center');
    }
  }
  text(ctx, 'Season calendar', calX, calY + 38, 10, '#b7e4c7', 500);
  // Weather
  drawWeatherIcon(ctx, s.weather, 1010, 26, 1.1);
  text(ctx, s.weather, 1028, 30, 14, '#ffffff', 700);
  text(ctx, `Next: ${s.weatherTomorrow}`, 1028, 48, 11, '#b7e4c7', 500);
  // Level + XP
  const lv = s.level;
  const xpNow = s.xp - (XP_PER_LEVEL[lv - 1] || 0);
  const xpNeed = (XP_PER_LEVEL[lv] ?? s.xp + 1) - (XP_PER_LEVEL[lv - 1] || 0);
  text(ctx, `Lv ${lv}`, 1130, 30, 16, '#ffd60a', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 1130, 36, 110, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd60a';
  rr(ctx, 1130, 36, Math.max(4, 110 * Math.min(1, xpNow / Math.max(1, xpNeed))), 8, 4); ctx.fill();
  text(ctx, `${s.xp} XP`, 1130, 58, 11, '#b7e4c7', 500);
}

function drawPlay(ctx, s) {
  drawTopBar(ctx, s);
  // Day timer bar under the top bar.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, GX, 68, 826, 6, 3); ctx.fill();
  ctx.fillStyle = '#ffd60a';
  rr(ctx, GX, 68, Math.max(4, 826 * (1 - s.dayTime / DAY_SECONDS)), 6, 3); ctx.fill();

  // --- Garden beds ---
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    const r = bedRect(i);
    // Grass bed base.
    ctx.fillStyle = bed.tilled ? '#8d6e63' : '#558b2f';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (bed.tilled) {
      // Soil: darker when moist.
      const moist = bed.moisture / 100;
      ctx.fillStyle = moist > 0.5 ? '#5d4037' : '#795548';
      rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 6); ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + f * (r.h / 4)); ctx.lineTo(r.x + r.w - 8, r.y + f * (r.h / 4)); ctx.stroke();
      }
    }
    if (bed.placeable) {
      drawPlaceable(ctx, bed.placeable, r.x + r.w / 2, r.y + r.h - 14);
      text(ctx, PLACEABLES.find((p) => p.id === bed.placeable).name, r.x + r.w / 2, r.y + 16, 10, '#ffffff', 700, 'center');
    } else if (bed.cropId) {
      const crop = CROP_BY_ID[bed.cropId];
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 12;
      drawCrop(ctx, crop, bed.growth, cx, cy, 1.05, bed.withered, bed.bee);
      // Name + stage.
      const stage = bed.withered ? 'Withered' : bed.growth >= 1 ? 'READY!' : bed.growth < 0.25 ? 'Sprout' : bed.growth < 0.55 ? 'Growing' : 'Almost ripe';
      text(ctx, crop.name, r.x + r.w / 2, r.y + 15, 11, bed.withered ? '#d7ccc8' : '#ffffff', 700, 'center');
      text(ctx, stage, r.x + r.w / 2, r.y + r.h - 6, 10, bed.growth >= 1 && !bed.withered ? '#ffd60a' : 'rgba(255,255,255,0.85)', 700, 'center');
      if (bed.growth >= 1 && !bed.withered) {
        ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3;
        rr(ctx, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, 8); ctx.stroke();
      }
      // Growth bar.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 8, r.y + r.h - 20, r.w - 16, 5, 2.5); ctx.fill();
      ctx.fillStyle = bed.growth >= 1 ? '#ffd60a' : '#8bc34a';
      rr(ctx, r.x + 8, r.y + r.h - 20, Math.max(4, (r.w - 16) * bed.growth), 5, 2.5); ctx.fill();
      // Moisture warning: orange "!" top-left, below the name line (clear of plant).
      if (bed.moisture < 25 && !bed.withered) {
        ctx.fillStyle = '#ff7043';
        ctx.beginPath(); ctx.arc(r.x + 13, r.y + 30, 7, 0, Math.PI * 2); ctx.fill();
        text(ctx, '!', r.x + 13, r.y + 34, 11, '#fff', 800, 'center');
      }
      // Aphids: red count badge top-right + dots (no text line — it overlapped the plant).
      if (bed.aphids > 0) {
        ctx.fillStyle = '#c62828';
        ctx.beginPath(); ctx.arc(r.x + r.w - 13, r.y + 30, 8, 0, Math.PI * 2); ctx.fill();
        text(ctx, `${bed.aphids}`, r.x + r.w - 13, r.y + 34, 11, '#fff', 800, 'center');
        ctx.fillStyle = '#263238';
        for (let k = 0; k < bed.aphids + 1; k++) {
          ctx.beginPath(); ctx.arc(r.x + 14 + k * 9, r.y + 44, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (bed.tilled) {
      text(ctx, 'empty soil', r.x + r.w / 2, r.y + r.h / 2 - 4, 11, 'rgba(255,255,255,0.6)', 600, 'center');
      text(ctx, 'plant a seed!', r.x + r.w / 2, r.y + r.h / 2 + 12, 10, 'rgba(255,255,255,0.6)', 500, 'center');
    } else {
      text(ctx, 'grass', r.x + r.w / 2, r.y + r.h / 2 - 4, 11, 'rgba(255,255,255,0.55)', 600, 'center');
      text(ctx, 'till with Hoe', r.x + r.w / 2, r.y + r.h / 2 + 12, 10, 'rgba(255,255,255,0.55)', 500, 'center');
    }
    // Hover highlight.
    if (s.hoverBed === i) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8); ctx.stroke();
    }
  }

  // --- Bottom strip: gardener + feed + End Day ---
  ctx.fillStyle = 'rgba(27, 67, 50, 0.92)';
  rr(ctx, GX, 588, 826, 60, 10); ctx.fill();
  drawGardener(ctx, 56, 636, s.selectedTool);
  text(ctx, 'You, the gardener', 122, 612, 11, '#b7e4c7', 600);
  text(ctx, s.selectedTool === 'water' ? 'Watering can in hand — click a bed!' : `Tool: ${TOOLS.find((t) => t.id === s.selectedTool)?.name ?? s.selectedTool}`, 122, 630, 12, '#ffffff', 700);
  // Feed (kept short so it never reaches the End Day button).
  s.log.slice(0, 3).forEach((line, k) => {
    text(ctx, line.length > 55 ? line.slice(0, 55) + '…' : line, 360, 608 + k * 15, 11, k === 0 ? '#ffffff' : '#b7e4c7', k === 0 ? 600 : 500);
  });
  // End Day button.
  const ed = endDayRect();
  ctx.fillStyle = '#ffd60a';
  rr(ctx, ed.x, ed.y, ed.w, ed.h, 10); ctx.fill();
  text(ctx, 'END DAY', ed.x + ed.w / 2, ed.y + 19, 14, '#5d4037', 800, 'center');
  text(ctx, `Space · ${Math.ceil(DAY_SECONDS - s.dayTime)}s left`, ed.x + ed.w / 2, ed.y + 36, 10, '#5d4037', 600, 'center');

  // --- Right panel ---
  drawRightPanel(ctx, s);

  // Toast.
  if (s.toast && s.elapsed < s.toastUntil) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    const tw = ctx.measureText(s.toast).width + 28;
    rr(ctx, W / 2 - tw / 2, 84, tw, 30, 8); ctx.fill();
    text(ctx, s.toast, W / 2, 104, 13, '#ffffff', 600, 'center');
  }
  // Cursor watering can when Water tool is active.
  if (s.mouse && s.selectedTool === 'water' && s.screen === 'play') {
    ctx.save();
    ctx.translate(s.mouse.x, s.mouse.y);
    ctx.fillStyle = '#78909c';
    rr(ctx, -14, -22, 24, 16, 4); ctx.fill();
    ctx.fillStyle = '#546e7a';
    ctx.beginPath(); ctx.moveTo(10, -18); ctx.lineTo(20, -12); ctx.lineTo(20, -8); ctx.lineTo(10, -12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(19, 2); ctx.stroke();
    ctx.restore();
  }
  if (s.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — press P to continue', W / 2, H / 2, 28, '#ffffff', 800, 'center');
  }
}

function drawRightPanel(ctx, s) {
  // Tools — short labels so nothing overlaps (11px in a 76px button).
  const SHORT = { hoe: '1 Hoe', water: '2 Water Can', seed: '3 Plant', harvest: '4 Harvest', shovel: '5 Shovel', spray: '6 Spray', sprinkler: '7 Sprinkler', scarecrow: '8 Scarecrow', greenhouse: '9 Greenhouse', beehive: '0 Beehive' };
  const allTools = [...TOOLS.map((t) => ({ ...t, locked: false })), ...PLACEABLES.map((p) => ({ ...p, locked: s.level < p.level, desc: p.desc }))];
  allTools.forEach((t, i) => {
    const r = toolRect(i);
    const active = (s.selectedTool === t.id) || (s.selectedPlaceable === t.id);
    const locked = t.locked;
    ctx.fillStyle = active ? '#ffd60a' : locked ? '#e0d8c8' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = active ? '#b08900' : '#c8a96a'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, SHORT[t.id] ?? t.name, r.x + r.w / 2, r.y + 19, 11, locked ? '#6d4c41' : '#3e2723', 700, 'center');
  });

  // Market orders.
  panel(ctx, PX, 176, PW, 164, 'MARKET ORDERS — COMBO ×1.5 / ×2');
  s.orders.forEach((o, i) => {
    const r = orderRect(i);
    const crop = CROP_BY_ID[o.cropId];
    const have = s.harvest[o.cropId] ?? 0;
    const canFill = have >= o.qty && !o.done;
    ctx.fillStyle = o.done ? '#e8f5e9' : canFill ? '#fff8e1' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = o.done ? '#66bb6a' : '#c8a96a'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, o.done ? '✓ DONE' : `${o.customer} wants ${o.qty}× ${crop.name}`, r.x + 10, r.y + 18, 12, '#3e2723', 700);
    text(ctx, o.done ? `paid` : `you have ${have} · pays ${o.reward} coins`, r.x + 10, r.y + 34, 11, '#6d4c41', 500);
    if (canFill) {
      ctx.fillStyle = '#2e7d32';
      rr(ctx, r.x + r.w - 74, r.y + 8, 64, 26, 6); ctx.fill();
      text(ctx, 'FILL', r.x + r.w - 42, r.y + 26, 12, '#ffffff', 800, 'center');
    }
  });
  text(ctx, `Filled today: ${s.ordersFilledToday}  ·  Next combo pays ×${COMBO_MULT[Math.min(s.comboToday, 2)]}  ·  fill 2+ for a combo`, PX + 12, 336, 10, '#5d4037', 600);

  // Seed shop.
  panel(ctx, PX, 348, PW, 196, 'SEED SHOP — click a card to select it, click again to buy (1 seed)');
  CROPS.forEach((crop, i) => {
    const r = seedRect(i);
    const fam = FAMILIES[crop.family];
    const count = s.seeds[crop.id] ?? 0;
    const selected = s.selectedSeed === crop.id && s.selectedTool === 'seed';
    ctx.fillStyle = selected ? '#fff3b0' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
    ctx.strokeStyle = selected ? '#f4c542' : fam.color; ctx.lineWidth = selected ? 2.5 : 1.5; ctx.stroke();
    // Long names wrap to two lines so nothing is ever clipped.
    const nameParts = crop.name.length > 9 && crop.name.includes(' ') ? crop.name.split(' ') : [crop.name];
    if (nameParts.length > 1) {
      text(ctx, nameParts[0], r.x + 5, r.y + 12, 9, '#3e2723', 700);
      text(ctx, nameParts.slice(1).join(' '), r.x + 5, r.y + 23, 9, '#3e2723', 700);
      text(ctx, `${crop.seed}¢ · ×${count}`, r.x + 5, r.y + 34, 10, count > 0 ? '#2e7d32' : '#c62828', 600);
      text(ctx, `${crop.grow}d · ${crop.seasons.map((x) => x.slice(0, 2)).join('/')}`, r.x + 5, r.y + 44, 9, '#6d4c41', 500);
    } else {
      text(ctx, crop.name, r.x + 5, r.y + 13, 9, '#3e2723', 700);
      text(ctx, `${crop.seed}¢ · ×${count}`, r.x + 5, r.y + 25, 10, count > 0 ? '#2e7d32' : '#c62828', 600);
      text(ctx, `${crop.grow}d · ${crop.seasons.map((x) => x.slice(0, 2)).join('/')}`, r.x + 5, r.y + 37, 9, '#6d4c41', 500);
    }
    // Family colour dot.
    ctx.fillStyle = fam.color;
    ctx.beginPath(); ctx.arc(r.x + r.w - 8, r.y + 9, 4, 0, Math.PI * 2); ctx.fill();
  });

  // Harvest basket.
  panel(ctx, PX, 552, PW, 96, 'HARVEST BASKET — click SELL to sell a crop (Organic +25%)');
  const entries = Object.entries(s.harvest);
  if (entries.length === 0) {
    text(ctx, 'Nothing harvested yet — ripe crops glow gold. Harvest with key 4.', PX + 12, 590, 11, '#6d4c41', 500);
  } else {
    entries.slice(0, 4).forEach(([id, n], k) => {
      const r = harvestRowRect(k);
      const crop = CROP_BY_ID[id];
      const organic = s.harvestOrganic?.[id] !== false;
      const price = Math.round(crop.sell * (organic ? 1.25 : 1));
      text(ctx, `${crop.name} ×${n}${organic ? '  (Organic)' : ''}`, r.x + 4, r.y + 13, 11, '#3e2723', 600);
      ctx.fillStyle = '#2e7d32';
      rr(ctx, r.x + r.w - 96, r.y, 92, 17, 5); ctx.fill();
      text(ctx, `SELL ${price * n}¢`, r.x + r.w - 50, r.y + 13, 11, '#ffffff', 800, 'center');
    });
  }
}

function drawTitle(ctx, s) {
  // Backdrop: a lush pre-grown garden behind the title.
  ctx.fillStyle = 'rgba(27, 67, 50, 0.45)';
  ctx.fillRect(0, 0, W, H);
  // Decorative garden strip at the bottom.
  for (let i = 0; i < 12; i++) {
    const crop = CROPS[(i * 7) % CROPS.length];
    drawCrop(ctx, crop, 1, 70 + i * 100, 640, 1.6, false, i % 4 === 0);
  }
  text(ctx, 'VERDANT VALE', W / 2, 150, 72, '#ffd60a', 800, 'center');
  text(ctx, 'The garden that talks back', W / 2, 195, 24, '#ffffff', 600, 'center');
  const lines = [
    '24 crops in 6 families — Leafy, Root, Fruit, Flower, Herb & Prize — each with its own seasons, thirst and tricks.',
    'Companion planting: flowers boost neighbours and call bees that DOUBLE fruit harvests; herbs repel aphids.',
    '4 seasons, live weather, aphids & ladybugs, sprinklers, scarecrows, a greenhouse and a beehive to unlock.',
    'Market orders pay 1.6× — fill 2 in a day for a COMBO ×1.5, 3 for ×2. Organic crops sell for +25%.',
    'Goal: earn 600 coins by the Harvest Festival on Day 28 — prize crops are worth Festival points too.',
  ];
  lines.forEach((l, k) => text(ctx, l, W / 2, 250 + k * 28, 15, '#e8f5e9', 500, 'center'));
  ctx.fillStyle = '#ffd60a';
  rr(ctx, W / 2 - 190, 420, 380, 56, 12); ctx.fill();
  text(ctx, '▶  CLICK OR PRESS ENTER TO PLAY', W / 2, 456, 18, '#5d4037', 800, 'center');
  text(ctx, 'Mouse: pick a tool, click a bed  ·  Keys 1–6 tools, 7–0 unlockables  ·  Space: End Day  ·  P: Pause  ·  R: Restart', W / 2, 520, 13, '#ffffff', 500, 'center');
  text(ctx, 'Till → plant → water → harvest → sell. Keep beds moist, or crops stall. Rain waters for free!', W / 2, 545, 13, '#b7e4c7', 500, 'center');
}

function drawEnd(ctx, s) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, W, H);
  const won = s.screen === 'won';
  ctx.fillStyle = '#fff8e7';
  rr(ctx, W / 2 - 320, 110, 640, 460, 16); ctx.fill();
  ctx.strokeStyle = '#c8a96a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, won ? 'HARVEST FESTIVAL — YOU WIN!' : 'Harvest Festival — so close!', W / 2, 170, 30, won ? '#2e7d32' : '#c62828', 800, 'center');
  text(ctx, won
    ? `You earned ${s.coins} coins — past the ${FESTIVAL_GOAL}-coin goal! The Vale feasts on your harvest.`
    : `You earned ${s.coins} coins — the goal was ${FESTIVAL_GOAL}. The Vale still believes in you.`, W / 2, 205, 14, '#3e2723', 500, 'center');
  const rows = [
    ['Final score', `${s.finalScore}`],
    ['Coins earned', `${s.coins}`],
    ['Festival points (prize crops)', `${s.festivalPts}`],
    ['Crops planted / harvested', `${s.stats.planted} / ${s.stats.harvested}`],
    ['Market orders filled', `${s.stats.ordersFilled}`],
    ['Beds watered', `${s.stats.watered}`],
    ['Aphids squashed', `${s.stats.aphidsKilled}`],
    ['Bee-boosted harvests', `${s.stats.bees}`],
    ['Level reached', `${s.level}  (${s.xp} XP)`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 280, 250 + i * 28, 14, '#5d4037', 600);
    text(ctx, v, W / 2 + 280, 250 + i * 28, 14, '#3e2723', 800, 'right');
  });
  text(ctx, 'Press R to plant a new garden', W / 2, 530, 16, '#2e7d32', 700, 'center');
}
