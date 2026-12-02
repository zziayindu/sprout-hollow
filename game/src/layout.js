// Sprout Hollow — screen layout.
// One clear job: every rectangle the game draws and clicks, in one place,
// so the renderer and the input handler can never disagree about a hitbox.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Top bar.
export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 62 };
// Calendar strip inside the top bar (28 day cells, 4 season bands).
export const CALENDAR = { x: 655, y: 8, w: 616, h: 46 };
export const CAL_CELL_W = 20;
export const CAL_CELL_H = 20;

// Left panel: seed shop + harvest shelf.
export const PANEL = { x: 0, y: 62, w: 252, h: 596 };
export const SEED_ROWS = { x: 12, y: 112, w: 228, h: 54, gap: 4 };
export const BUY_BTN = { w: 52, h: 26 };
export const HARVEST_ROWS = { x: 12, y: 492, w: 228, h: 22, gap: 2 };

// Garden: 2 x 2 beds, 3 plots per bed, 12 plots in all.
export const GARDEN = { x: 264, y: 70, w: 1004, h: 566 };
export const BED_GAP_X = 16;
export const BED_GAP_Y = 14;
export const BED_W = (GARDEN.w - BED_GAP_X) / 2;
export const BED_H = (GARDEN.h - BED_GAP_Y) / 2;
export const PLOT_W = 148;
export const PLOT_H = 196;
export const PLOT_GAP_X = 14;

// Bottom bar: hint text, tool cards, End Day button.
export const BOTTOM_BAR = { x: 0, y: 658, w: 1280, h: 62 };
export const TOOL_CARDS = { x: 440, y: 664, w: 150, h: 50, gap: 10 };
export const END_DAY_BTN = { x: 1090, y: 664, w: 176, h: 50 };

export const BED_NAMES = ['North Bed', 'East Bed', 'South Bed', 'West Bed'];

// Plot i (0..11) -> its rectangle on the canvas.
export function plotRect(i) {
  const bed = Math.floor(i / 3);
  const slot = i % 3;
  const bedX = GARDEN.x + (bed % 2) * (BED_W + BED_GAP_X);
  const bedY = GARDEN.y + Math.floor(bed / 2) * (BED_H + BED_GAP_Y);
  const innerW = BED_W - 24;
  const x = bedX + 12 + slot * (PLOT_W + PLOT_GAP_X) + (innerW - (3 * PLOT_W + 2 * PLOT_GAP_X)) / 2;
  const y = bedY + 44;
  return { x, y, w: PLOT_W, h: PLOT_H, bed, bedX, bedY };
}

export function bedRect(bed) {
  return {
    x: GARDEN.x + (bed % 2) * (BED_W + BED_GAP_X),
    y: GARDEN.y + Math.floor(bed / 2) * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

// Seed row i (0..5) -> its rectangle in the left panel.
export function seedRowRect(i) {
  return {
    x: SEED_ROWS.x,
    y: SEED_ROWS.y + i * (SEED_ROWS.h + SEED_ROWS.gap),
    w: SEED_ROWS.w,
    h: SEED_ROWS.h,
  };
}

export function buyButtonRect(i) {
  const row = seedRowRect(i);
  return {
    x: row.x + row.w - BUY_BTN.w - 6,
    y: row.y + row.h - BUY_BTN.h - 6,
    w: BUY_BTN.w,
    h: BUY_BTN.h,
  };
}

export function hit(rect, px, py) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

// Which plot (if any) sits under a canvas point.
export function plotAt(px, py) {
  for (let i = 0; i < 12; i++) {
    if (hit(plotRect(i), px, py)) return i;
  }
  return -1;
}
