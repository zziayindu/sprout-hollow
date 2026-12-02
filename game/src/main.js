// Sprout Hollow — boot and game loop.
// One clear job: start the game, run the frame loop, apply the maker's
// screenshot scene (?scene=cover|spring|harvest|winter) and raise the
// ready flag the screenshot driver waits for.
import { CANVAS_W, CANVAS_H } from './layout.js';
import { newGame, applyScene } from './garden.js';
import { drawGame } from './render.js';
import { attachInput, selectSeed } from './input.js';

const canvas = document.getElementById('garden');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const state = newGame(Number.isFinite(seedParam) ? seedParam : 20261201);
state.tool = 'seed';
state.selectedCrop = 'sunpetal';
state.selectedCropName = 'Sunpetal';
state.hoverPlot = -1;
state.mouse = null;
state.showHelp = false;

// The maker's screenshot scenes: deterministic garden states.
const scene = params.get('scene');
if (scene) {
  const ok = applyScene(state, scene);
  if (ok) {
    if (scene === 'cover' || scene === 'winter') {
      state.tool = 'can';
      state.message = 'Watering can in hand — click a planted plot to water it.';
    } else if (scene === 'harvest') {
      state.tool = 'basket';
      state.message = 'Basket in hand — click a golden READY plot to harvest it.';
    } else {
      selectSeed(state, 'sunpetal');
    }
  }
}

attachInput(canvas, state);

// Read-only inspection hooks for the maker's own playtest driver.
window.__garden = { state, version: 'sprout-hollow-1.0' };
window.__shotReady = false;

let frames = 0;
function frame(time) {
  drawGame(ctx, state, time || 0);
  frames += 1;
  if (frames === 3) {
    // Let the first frames settle, then tell the screenshot driver.
    window.setTimeout(() => { window.__shotReady = true; }, 400);
  }
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);
