// Sprout Hollow — canvas renderer.
// One clear job: draw the whole game on one canvas — top bar with the
// season calendar, the seed and harvest panel, the four beds, the tool
// belt, and every crop at every growth stage. No game rules live here.
import { CROPS, SEASONS, STAGE_NAMES, cropById, seasonOfDay, seasonDayNumber, harvestValue } from './crops.js';
import {
  CANVAS_W, CANVAS_H, TOP_BAR, CALENDAR, CAL_CELL_W, CAL_CELL_H, PANEL,
  SEED_ROWS, BUY_BTN, HARVEST_ROWS, GARDEN, BED_NAMES, BOTTOM_BAR,
  TOOL_CARDS, END_DAY_BTN, plotRect, bedRect, seedRowRect, buyButtonRect, hit,
} from './layout.js';
import { plotStage, plotMature, totalHarvested, currentSeason } from './garden.js';

const INK = '#3a2e1f';
const CREAM = '#fdf6e3';
const PANEL_BG = '#f7ead0';
const GOLD = '#f2b705';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// ---- plants: one recognisable silhouette per crop and stage ----

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSprout(ctx, x, y, s, leaf) {
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 22 * s);
  ctx.stroke();
  drawLeaf(ctx, x, y - 20 * s, 20 * s, -0.6, leaf);
  drawLeaf(ctx, x, y - 20 * s, 20 * s, Math.PI + 0.6, leaf);
}

function drawBush(ctx, x, y, s, leaf, spread) {
  ctx.fillStyle = leaf;
  for (const [dx, dy, rx, ry] of [[-16, -12, 16, 10], [14, -14, 15, 11], [0, -24, 16, 12], [-6, -6, 15, 9], [10, -4, 14, 9]]) {
    ellipse(ctx, x + dx * s * spread, y + dy * s, rx * s, ry * s);
  }
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 10 * s);
  ctx.stroke();
}

function drawFlower(ctx, x, y, r, petal, heart) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.42);
  }
  ctx.fillStyle = heart;
  ellipse(ctx, x, y, r * 0.45, r * 0.45);
}

function drawSparkle(ctx, x, y, r, time, phase) {
  const tw = 0.55 + 0.45 * Math.sin(time / 350 + phase);
  ctx.save();
  ctx.globalAlpha = tw;
  ctx.fillStyle = '#fff7ae';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

// The mature fruit of each crop, drawn at the plant's centre.
function drawFruit(ctx, crop, x, y, s, time) {
  if (crop.id === 'sunpetal') {
    drawFlower(ctx, x, y - 26 * s, 15 * s, crop.petal, crop.heart);
    drawFlower(ctx, x - 20 * s, y - 12 * s, 9 * s, crop.petal, crop.heart);
    drawFlower(ctx, x + 20 * s, y - 12 * s, 9 * s, crop.petal, crop.heart);
  } else if (crop.id === 'cloudbean') {
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy] of [[-14, -18], [10, -22], [0, -8], [16, -6]]) {
      ctx.save();
      ctx.translate(x + dx * s, y + dy * s);
      ctx.rotate(dx > 0 ? 0.4 : -0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.id === 'pepper') {
    ctx.fillStyle = crop.petal;
    for (const [dx, dy, rot] of [[-14, -14, -0.5], [12, -18, 0.4], [2, -6, 0.1]]) {
      ctx.save();
      ctx.translate(x + dx * s, y + dy * s);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 6 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#7ed957';
    ellipse(ctx, x - 14 * s, y - 28 * s, 4 * s, 3 * s);
    ellipse(ctx, x + 12 * s, y - 32 * s, 4 * s, 3 * s);
  } else if (crop.id === 'moonmelon') {
    ctx.fillStyle = '#cde8a8';
    ellipse(ctx, x, y - 16 * s, 20 * s, 17 * s);
    ctx.strokeStyle = '#8fbf6f';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(x, y - 16 * s, 13 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(x - 4 * s, y - 20 * s, 6 * s, Math.PI * 0.9, Math.PI * 1.9);
    ctx.fill();
  } else if (crop.id === 'frostberry') {
    for (const [dx, dy] of [[-16, -18], [14, -20], [-4, -28], [4, -10], [-12, -6], [16, -8]]) {
      ctx.fillStyle = crop.petal;
      ellipse(ctx, x + dx * s, y + dy * s, 7 * s, 7 * s);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, x + dx * s - 2 * s, y + dy * s - 2 * s, 2.5 * s, 2.5 * s);
    }
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.petal;
    ellipse(ctx, x, y - 14 * s, 21 * s, 17 * s);
    ctx.strokeStyle = '#d96a00';
    ctx.lineWidth = 2 * s;
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(x + off * s, y - 14 * s, 7 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = crop.heart;
    ellipse(ctx, x - 6 * s, y - 20 * s, 4 * s, 3 * s);
    drawSparkle(ctx, x + 24 * s, y - 34 * s, 6 * s, time, 1);
  }
}

function drawPlant(ctx, crop, stage, x, y, s, time) {
  const groundY = y;
  if (stage === 0) {
    // Freshly sown: a mound with seed dots.
    ctx.fillStyle = '#5d3a1e';
    ellipse(ctx, x, groundY - 4 * s, 16 * s, 6 * s);
    ctx.fillStyle = '#f7ead0';
    for (const dx of [-7, 0, 7]) ellipse(ctx, x + dx * s, groundY - 6 * s, 2.5 * s, 2.5 * s);
    return;
  }
  if (stage === 1) {
    drawSprout(ctx, x, groundY, s, crop.leaf);
    return;
  }
  if (stage === 2) {
    drawBush(ctx, x, groundY, s, crop.leaf, 1);
    return;
  }
  if (stage === 3) {
    drawBush(ctx, x, groundY, s, crop.leaf, 1.15);
    drawFlower(ctx, x - 12 * s, groundY - 30 * s, 6 * s, crop.petal, crop.heart);
    drawFlower(ctx, x + 13 * s, groundY - 34 * s, 6 * s, crop.petal, crop.heart);
    drawFlower(ctx, x, groundY - 42 * s, 7 * s, crop.petal, crop.heart);
    return;
  }
  // Stage 4: mature — full bush plus the crop's fruit, with sparkles.
  drawBush(ctx, x, groundY, s, crop.leaf, 1.25);
  drawFruit(ctx, crop, x, groundY, s, time);
  drawSparkle(ctx, x - 26 * s, groundY - 44 * s, 5 * s, time, 0);
  drawSparkle(ctx, x + 28 * s, groundY - 30 * s, 4 * s, time, 2);
}

// ---- pieces of the screen ----

function drawTopBar(ctx, state, time) {
  ctx.fillStyle = '#3f6b2f';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  ctx.fillStyle = '#2c4a20';
  ctx.fillRect(0, TOP_BAR.h - 4, TOP_BAR.w, 4);
  // Title with a little sprout mark.
  drawSprout(ctx, 34, 44, 1.1, '#8fe388');
  text(ctx, 'SPROUT HOLLOW', 52, 40, '700 27px sans-serif', '#fdf6e3');
  text(ctx, 'a four-season garden game', 54, 56, '400 12px sans-serif', '#cfe6b8');
  // Coins.
  ctx.fillStyle = GOLD;
  ellipse(ctx, 330, 30, 13, 13);
  ctx.fillStyle = '#b8860b';
  text(ctx, '¢', 330, 35, '700 15px sans-serif', '#7a5c00', 'center');
  text(ctx, String(state.coins), 350, 38, '700 24px sans-serif', '#fdf6e3');
  text(ctx, 'coins', 350, 56, '400 12px sans-serif', '#cfe6b8');
  // Goal progress.
  const goalW = 150;
  const frac = Math.min(1, state.coins / 150);
  ctx.fillStyle = '#2c4a20';
  roundRect(ctx, 440, 20, goalW, 16, 8);
  ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, 440, 20, Math.max(16, goalW * frac), 16, 8);
  ctx.fill();
  text(ctx, `GOAL 150c  ${Math.round(frac * 100)}%`, 440, 52, '700 12px sans-serif', '#fdf6e3');
  // Weather.
  const wx = 612;
  if (state.weather === 'rainy') {
    ctx.fillStyle = '#b9d6f2';
    ellipse(ctx, wx, 26, 14, 9);
    ellipse(ctx, wx + 10, 28, 11, 8);
    ctx.fillStyle = '#5aa9e6';
    for (const dx of [-6, 2, 10]) ellipse(ctx, wx + dx, 44, 2, 5);
    text(ctx, 'RAIN', wx - 14, 58, '700 11px sans-serif', '#d4eafb');
  } else if (state.weather === 'cloudy') {
    ctx.fillStyle = '#e8e8e8';
    ellipse(ctx, wx, 26, 14, 9);
    ellipse(ctx, wx + 10, 28, 11, 8);
    text(ctx, 'CLOUD', wx - 14, 58, '700 11px sans-serif', '#e8e8e8');
  } else {
    ctx.fillStyle = '#ffd23f';
    ellipse(ctx, wx, 28, 12, 12);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * 16, 28 + Math.sin(a) * 16);
      ctx.lineTo(wx + Math.cos(a) * 21, 28 + Math.sin(a) * 21);
      ctx.stroke();
    }
    text(ctx, 'SUNNY', wx - 14, 58, '700 11px sans-serif', '#ffe98a');
  }
  drawCalendar(ctx, state);
}

function drawCalendar(ctx, state) {
  const { x, y } = CALENDAR;
  // Season bands behind the day cells.
  for (let s = 0; s < 4; s++) {
    const bx = x + s * 7 * (CAL_CELL_W + 2);
    ctx.fillStyle = SEASONS[s].color;
    ctx.globalAlpha = 0.9;
    roundRect(ctx, bx - 2, y + 14, 7 * (CAL_CELL_W + 2) + 2, CAL_CELL_H + 4, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, SEASONS[s].name.slice(0, 3), bx + 8, y + 13, '700 9px sans-serif', '#fdf6e3');
  }
  for (let d = 1; d <= 28; d++) {
    const cx = x + (d - 1) * (CAL_CELL_W + 2);
    const cy = y + 16;
    if (d === state.day) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, cx - 1, cy - 1, CAL_CELL_W + 2, CAL_CELL_H + 2, 4);
      ctx.fill();
      ctx.fillStyle = '#b8860b';
      roundRect(ctx, cx, cy, CAL_CELL_W, CAL_CELL_H, 3);
      ctx.fill();
      text(ctx, String(d), cx + 10, cy + 15, '700 12px sans-serif', '#ffffff', 'center');
    } else if (d < state.day) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, cx, cy, CAL_CELL_W, CAL_CELL_H, 3);
      ctx.fill();
      text(ctx, '✓', cx + 10, cy + 15, '700 12px sans-serif', '#ffffff', 'center');
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(ctx, cx, cy, CAL_CELL_W, CAL_CELL_H, 3);
      ctx.fill();
      text(ctx, String(d), cx + 10, cy + 14, '400 10px sans-serif', '#e8f4d8', 'center');
    }
  }
  const season = currentSeason(state);
  text(
    ctx,
    `${season.name} · Day ${seasonDayNumber(state.day)} of 7 · Day ${state.day} / 28`,
    x, y + 44, '700 12px sans-serif', '#fdf6e3',
  );
}

function drawPanel(ctx, state) {
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 0);
  ctx.fill();
  ctx.fillStyle = '#d9c39a';
  ctx.fillRect(PANEL.x + PANEL.w - 3, PANEL.y, 3, PANEL.h);
  text(ctx, 'SEEDS — click to pick', 14, 88, '700 14px sans-serif', INK);
  text(ctx, 'keys 1–6 · BUY costs coins', 14, 104, '400 11px sans-serif', '#7a6a4f');
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const row = seedRowRect(i);
    const selected = state.tool === 'seed' && state.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fffaf0';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : '#d9c39a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.stroke();
    // Crop colour dot with a mini flower.
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, row.x + 18, row.y + 27, 12, 12);
    drawFlower(ctx, row.x + 18, row.y + 27, 7, crop.petal, crop.heart);
    text(ctx, crop.name, row.x + 38, row.y + 24, '700 15px sans-serif', INK);
    const fav = seasonOfDay(state.day).id === crop.season;
    text(
      ctx,
      `${crop.growDays}d · ${crop.coins}c${fav ? ' · ★x2 now!' : ''}`,
      row.x + 38, row.y + 42, '400 12px sans-serif', fav ? '#b8860b' : '#7a6a4f',
    );
    text(ctx, `x${state.seeds[crop.id]}`, row.x + 158, row.y + 24, '700 16px sans-serif', INK);
    const buy = buyButtonRect(i);
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#3f9e4d' : '#b9b09a';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `+BUY ${crop.seedPrice}c`, buy.x + 26, buy.y + 18, '700 11px sans-serif', '#ffffff', 'center');
  }
  // Harvest shelf.
  text(ctx, 'HARVEST — what you picked', 14, 484, '700 14px sans-serif', INK);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const y = HARVEST_ROWS.y + i * (HARVEST_ROWS.h + HARVEST_ROWS.gap);
    ctx.fillStyle = crop.petal;
    ellipse(ctx, 22, y + 9, 6, 6);
    text(ctx, crop.name, 34, y + 13, '400 13px sans-serif', INK);
    text(ctx, `x ${state.harvest[crop.id]}`, 180, y + 13, '700 13px sans-serif', INK);
    text(ctx, `${crop.coins}c each`, 210, y + 13, '400 11px sans-serif', '#7a6a4f');
  }
  text(ctx, `Total picked: ${totalHarvested(state)}`, 14, 648, '700 13px sans-serif', INK);
}

function drawPlot(ctx, state, i, time) {
  const r = plotRect(i);
  const p = state.plots[i];
  const crop = cropById(p.crop);
  const stage = plotStage(state, i);
  const mature = plotMature(state, i);
  const hovered = state.hoverPlot === i;
  // Soil.
  ctx.fillStyle = p.watered ? '#4a2f18' : '#6b4423';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = p.watered ? '#3a2412' : '#5d3a1e';
  roundRect(ctx, r.x + 6, r.y + 34, r.w - 12, r.h - 42, 9);
  ctx.fill();
  // Soil speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let k = 0; k < 8; k++) {
    const sx = r.x + 16 + ((k * 37 + i * 13) % (r.w - 32));
    const sy = r.y + 52 + ((k * 23 + i * 7) % (r.h - 70));
    ellipse(ctx, sx, sy, 3, 2);
  }
  if (mature) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    roundRect(ctx, r.x + r.w / 2 - 34, r.y - 12, 68, 22, 10);
    ctx.fill();
    text(ctx, 'READY!', r.x + r.w / 2, r.y + 4, '700 13px sans-serif', '#5c3d00', 'center');
  }
  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 13);
    ctx.stroke();
  }
  if (crop) {
    drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 34, 1.05, time);
    // Watered drops falling on a freshly watered plot.
    if (p.watered) {
      ctx.fillStyle = '#5aa9e6';
      const fall = (time / 900 + i * 0.13) % 1;
      for (const dx of [-18, 6, 24]) {
        ellipse(ctx, r.x + r.w / 2 + dx, r.y + 30 + fall * 60, 3, 5);
      }
      // A droplet badge: this plot was watered today.
      ctx.fillStyle = '#5aa9e6';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 16, r.y + 22, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r.x + r.w - 16, r.y + 8);
      ctx.lineTo(r.x + r.w - 10, r.y + 20);
      ctx.lineTo(r.x + r.w - 22, r.y + 20);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, crop.name, r.x + r.w / 2, r.y + r.h - 8, '700 13px sans-serif', '#fdf6e3', 'center');
    text(
      ctx,
      mature ? `worth ${harvestValue(crop, state.day)}c` : `${STAGE_NAMES[stage]} · ${crop.growDays - p.wateredDays}d left`,
      r.x + r.w / 2, r.y + 22, '400 11px sans-serif', '#e8dcc0', 'center',
    );
  } else {
    // Empty plot: inviting dotted outline.
    ctx.strokeStyle = 'rgba(253,246,227,0.55)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    roundRect(ctx, r.x + 14, r.y + 44, r.w - 28, r.h - 66, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '+ plant here', r.x + r.w / 2, r.y + r.h / 2 + 8, '700 14px sans-serif', 'rgba(253,246,227,0.8)', 'center');
  }
}

function drawGarden(ctx, state, time) {
  // Lawn.
  ctx.fillStyle = '#b7d977';
  ctx.fillRect(GARDEN.x - 12, GARDEN.y - 8, GARDEN.w + 24, GARDEN.h + 16);
  ctx.fillStyle = '#a5cc66';
  for (let k = 0; k < 40; k++) {
    const gx = GARDEN.x + ((k * 97) % GARDEN.w);
    const gy = GARDEN.y + ((k * 53) % GARDEN.h);
    ellipse(ctx, gx, gy, 5, 2);
  }
  for (let b = 0; b < 4; b++) {
    const br = bedRect(b);
    ctx.fillStyle = '#8a5a2b';
    roundRect(ctx, br.x, br.y, br.w, br.h, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    text(ctx, BED_NAMES[b], br.x + 14, br.y + 26, '700 15px sans-serif', '#fdf6e3');
    text(ctx, '3 plots', br.x + br.w - 14, br.y + 26, '400 12px sans-serif', '#e8dcc0', 'right');
  }
  for (let i = 0; i < 12; i++) drawPlot(ctx, state, i, time);
  // Winter snow.
  if (currentSeason(state).id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let k = 0; k < 26; k++) {
      const sx = GARDEN.x + ((k * 173 + Math.floor(time / 40) * (k % 3 + 1)) % GARDEN.w);
      const sy = GARDEN.y + ((k * 89 + Math.floor(time / 90)) % GARDEN.h);
      ellipse(ctx, sx, sy, 2.5, 2.5);
    }
  }
}

function drawWateringCan(ctx, x, y, s) {
  // A chunky watering can, held by the cursor.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#5aa9e6';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(16, -8);
  ctx.lineTo(12, 14);
  ctx.lineTo(-10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f6da3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(34, -14);
  ctx.lineTo(38, -10);
  ctx.lineTo(18, 2);
  ctx.stroke();
  ctx.fillStyle = '#2f6da3';
  ellipse(ctx, 40, -12, 5, 4);
  ctx.strokeStyle = '#2f6da3';
  ctx.beginPath();
  ctx.arc(-16, 2, 10, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7cc0f0';
  ellipse(ctx, 1, -8, 15, 3);
  ctx.restore();
}

function drawBottomBar(ctx, state, time) {
  ctx.fillStyle = '#3f6b2f';
  ctx.fillRect(BOTTOM_BAR.x, BOTTOM_BAR.y, BOTTOM_BAR.w, BOTTOM_BAR.h);
  const colors = { info: '#fdf6e3', good: '#b8f0a8', warn: '#ffd23f' };
  text(ctx, state.message, 16, BOTTOM_BAR.y + 26, '700 15px sans-serif', colors[state.messageKind] || '#fdf6e3');
  text(ctx, 'Click a plot to use the tool · 1–6 seeds · W can · B basket · Space end day · H help', 16, BOTTOM_BAR.y + 48, '400 12px sans-serif', '#cfe6b8');
  // Tool cards.
  const tools = [
    { id: 'can', label: 'WATERING CAN', key: 'W' },
    { id: 'seed', label: state.selectedCrop ? cropById(state.selectedCrop).name.toUpperCase() : 'SEEDS', key: '1–6' },
    { id: 'basket', label: 'HARVEST BASKET', key: 'B' },
  ];
  for (let t = 0; t < 3; t++) {
    const card = {
      x: TOOL_CARDS.x + t * (TOOL_CARDS.w + TOOL_CARDS.gap),
      y: TOOL_CARDS.y, w: TOOL_CARDS.w, h: TOOL_CARDS.h,
    };
    const selected = state.tool === tools[t].id;
    ctx.fillStyle = selected ? GOLD : '#fdf6e3';
    roundRect(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#b8860b' : '#d9c39a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.stroke();
    const ink = selected ? '#5c3d00' : INK;
    if (tools[t].id === 'can') drawWateringCan(ctx, card.x + 20, card.y + 28, 0.55);
    else if (tools[t].id === 'seed') drawFlower(ctx, card.x + 20, card.y + 26, 9, '#ff8c1a', '#ffd23f');
    else {
      ctx.fillStyle = '#8a5a2b';
      roundRect(ctx, card.x + 10, card.y + 18, 22, 14, 4);
      ctx.fill();
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(card.x + 21, card.y + 18, 9, Math.PI, 0);
      ctx.stroke();
    }
    text(ctx, tools[t].label, card.x + 48, card.y + 24, '700 10px sans-serif', ink);
    text(ctx, `[${tools[t].key}]${selected ? '  ✓ in hand' : ''}`, card.x + 48, card.y + 40, '400 10px sans-serif', ink);
  }
  // End Day button.
  const btn = END_DAY_BTN;
  ctx.fillStyle = state.over ? '#8a8a8a' : '#e07830';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#fdf6e3';
  ctx.lineWidth = 2;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.stroke();
  text(ctx, state.over ? 'SEASON DONE' : 'END DAY  ▶', btn.x + btn.w / 2, btn.y + 31, '700 17px sans-serif', '#ffffff', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(30,30,20,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = CREAM;
  roundRect(ctx, 340, 110, 600, 480, 16);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  roundRect(ctx, 340, 110, 600, 480, 16);
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 160, '700 28px sans-serif', INK, 'center');
  const lines = [
    'Pick a seed (keys 1–6) and click an empty plot to plant it.',
    'Pick the watering can (W) and click a plot to water it.',
    'Watered crops grow overnight. Dry crops wait — they never die.',
    'Pick the basket (B) and click a golden READY plot to harvest.',
    'A crop pays double in its favourite season (★x2 in the seed list).',
    'Seeds cost coins: use +BUY in the seed list, or save one per harvest.',
    'Rain waters everything for free. A new season brings +3 star seeds.',
    'End the day (Space) 28 times. Reach 150 coins for three stars!',
    '',
    'Mouse: click plots, seeds, tools and buttons.',
    'Keys: 1–6 seeds · W can · B basket · Space end day · R restart · M sound.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 380, 200 + i * 30, line ? '400 15px sans-serif' : '400 15px sans-serif', INK);
  });
  text(ctx, 'Press H to close', 640, 560, '700 15px sans-serif', '#7a6a4f', 'center');
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30,30,20,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = CREAM;
  roundRect(ctx, 390, 150, 500, 380, 16);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  roundRect(ctx, 390, 150, 500, 380, 16);
  ctx.stroke();
  text(ctx, 'SEASON COMPLETE!', 640, 210, '700 30px sans-serif', INK, 'center');
  text(ctx, '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars), 640, 260, '700 40px sans-serif', GOLD, 'center');
  text(ctx, `${state.coins} coins earned  (goal 150)`, 640, 310, '700 20px sans-serif', INK, 'center');
  text(ctx, `${totalHarvested(state)} crops harvested`, 640, 345, '400 18px sans-serif', INK, 'center');
  const best = CROPS.reduce((a, c) => (state.harvest[c.id] > state.harvest[a.id] ? c : a), CROPS[0]);
  text(ctx, `Favourite crop: ${best.name} x${state.harvest[best.id]}`, 640, 380, '400 18px sans-serif', INK, 'center');
  text(ctx, 'Press R to plant a new garden', 640, 470, '700 16px sans-serif', '#7a6a4f', 'center');
}

export function drawGame(ctx, state, time) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#e9f2d5';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawGarden(ctx, state, time);
  drawPanel(ctx, state);
  drawTopBar(ctx, state, time);
  drawBottomBar(ctx, state, time);
  // Hovered plot label.
  if (state.hoverPlot >= 0 && state.hoverPlot < 12) {
    const p = state.plots[state.hoverPlot];
    const r = plotRect(state.hoverPlot);
    const label = p.crop
      ? `${cropById(p.crop).name} · ${STAGE_NAMES[plotStage(state, state.hoverPlot)]}${p.watered ? ' · watered' : ' · dry — press W'}`
      : 'Empty plot — pick a seed and click to plant';
    ctx.fillStyle = 'rgba(30,30,20,0.85)';
    const w = ctx.measureText(label).width + 20;
    roundRect(ctx, r.x + r.w / 2 - w / 2, r.y - 30, w, 24, 6);
    ctx.fill();
    ctx.font = '700 12px sans-serif';
    ctx.fillStyle = '#fdf6e3';
    ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y - 13);
    ctx.textAlign = 'left';
  }
  // Watering can follows the cursor while it is the active tool.
  if (state.tool === 'can' && state.mouse) {
    drawWateringCan(ctx, state.mouse.x + 8, state.mouse.y - 6, 0.9);
    if (state.mouse.down) {
      ctx.fillStyle = '#5aa9e6';
      for (const [dx, dy] of [[34, 8], [42, 16], [50, 10]]) {
        ellipse(ctx, state.mouse.x + dx, state.mouse.y + dy, 3, 5);
      }
    }
  }
  if (state.showHelp) drawHelp(ctx);
  if (state.over) drawGameOver(ctx, state);
}

export { hit };
