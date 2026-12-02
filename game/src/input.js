// Sprout Hollow — mouse and keyboard input.
// One clear job: turn clicks and keys into game actions (plant, water,
// harvest, buy, end day) and keep the hover/tool state the renderer reads.
import { CROPS } from './crops.js';
import {
  TOOL_CARDS, END_DAY_BTN, plotAt, seedRowRect, buyButtonRect, hit,
} from './layout.js';
import {
  plantSeed, waterPlot, harvestPlot, buySeed, endDay, restart,
} from './garden.js';
import { sfx, setMuted, isMuted } from './audio.js';

function toolCardAt(state, px, py) {
  for (let t = 0; t < 3; t++) {
    const card = {
      x: TOOL_CARDS.x + t * (TOOL_CARDS.w + TOOL_CARDS.gap),
      y: TOOL_CARDS.y, w: TOOL_CARDS.w, h: TOOL_CARDS.h,
    };
    if (hit(card, px, py)) return ['can', 'seed', 'basket'][t];
  }
  return null;
}

export function selectTool(state, tool) {
  state.tool = tool;
  if (tool === 'can') state.message = 'Watering can in hand — click a plot to water it.';
  else if (tool === 'basket') state.message = 'Basket in hand — click a golden READY plot.';
  else state.message = `Seeds in hand — ${state.selectedCropName || 'pick a seed'} selected. Click an empty plot to plant.`;
}

export function selectSeed(state, cropId) {
  state.selectedCrop = cropId;
  state.selectedCropName = CROPS.find((c) => c.id === cropId)?.name || '';
  selectTool(state, 'seed');
}

// Use the active tool on a plot.
export function useToolOnPlot(state, i) {
  if (state.over) return;
  if (state.tool === 'can') {
    if (waterPlot(state, i)) sfx.water();
    else sfx.error();
  } else if (state.tool === 'basket') {
    if (harvestPlot(state, i) > 0) sfx.harvest();
    else sfx.error();
  } else {
    if (plantSeed(state, i, state.selectedCrop)) sfx.plant();
    else sfx.error();
  }
}

export function handleClick(state, px, py) {
  if (state.showHelp) { state.showHelp = false; return; }
  if (state.over) return;
  // End Day button.
  if (hit(END_DAY_BTN, px, py)) {
    if (endDay(state)) {
      sfx.day();
      if (state.over) sfx.win();
    }
    return;
  }
  // Tool cards.
  const tool = toolCardAt(state, px, py);
  if (tool) { selectTool(state, tool); return; }
  // Seed rows: buy button, or the row itself to select.
  for (let i = 0; i < CROPS.length; i++) {
    if (hit(buyButtonRect(i), px, py)) {
      if (buySeed(state, CROPS[i].id)) sfx.plant();
      else sfx.error();
      return;
    }
    if (hit(seedRowRect(i), px, py)) { selectSeed(state, CROPS[i].id); return; }
  }
  // Garden plots.
  const plot = plotAt(px, py);
  if (plot >= 0) useToolOnPlot(state, plot);
}

export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (k === 'h') { state.showHelp = !state.showHelp; return; }
  if (state.showHelp) return;
  if (k === 'm') { setMuted(!isMuted()); state.message = isMuted() ? 'Sound off.' : 'Sound on.'; return; }
  if (k === 'r') { restart(state); return; }
  if (state.over) return;
  if (k === ' ') { if (endDay(state)) { sfx.day(); if (state.over) sfx.win(); } return; }
  if (k === 'w') { selectTool(state, 'can'); return; }
  if (k === 'b') { selectTool(state, 'basket'); return; }
  const crop = CROPS.find((c) => c.key === k);
  if (crop) selectSeed(state, crop.id);
}

export function attachInput(canvas, state) {
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (e) => {
    const p = toCanvas(e);
    state.mouse = { x: p.x, y: p.y, down: state.mouse ? state.mouse.down : false };
    state.hoverPlot = plotAt(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e);
    state.mouse = { x: p.x, y: p.y, down: true };
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = toCanvas(e);
    state.mouse = { x: p.x, y: p.y, down: false };
    handleClick(state, p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    state.mouse = null;
    state.hoverPlot = -1;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') e.preventDefault();
    handleKey(state, e.key);
  });
}
