// Sprout Hollow — garden state and rules.
// One clear job: the whole game model. Planting, watering, harvesting,
// days, seasons, weather and scoring live here; nothing here draws.
import {
  CROPS, TOTAL_DAYS, GOAL_COINS, cropById, seasonOfDay,
  stageOf, isMature, harvestValue,
} from './crops.js';
import { mulberry32, pickFrom } from './rng.js';

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];

export function emptyPlot() {
  return { crop: null, wateredDays: 0, watered: false, justWatered: 0 };
}

export function newGame(seed) {
  const rand = mulberry32(seed || 20261201);
  const state = {
    day: 1,
    coins: 10,
    seeds: { sunpetal: 3, cloudbean: 3, pepper: 2, moonmelon: 1, frostberry: 1, pumpkin: 1 },
    harvest: { sunpetal: 0, cloudbean: 0, pepper: 0, moonmelon: 0, frostberry: 0, pumpkin: 0 },
    plots: Array.from({ length: 12 }, () => emptyPlot()),
    weather: 'sunny',
    over: false,
    stars: 0,
    message: 'Welcome to Sprout Hollow! Pick a seed (1-6), click a plot to plant.',
    messageKind: 'info',
    rand,
    rainStreak: 0,
  };
  return state;
}

export function currentSeason(state) {
  return seasonOfDay(state.day);
}

export function plotStage(state, i) {
  const p = state.plots[i];
  return stageOf(cropById(p.crop), p.wateredDays);
}

export function plotMature(state, i) {
  const p = state.plots[i];
  return isMature(cropById(p.crop), p.wateredDays);
}

function say(state, text, kind) {
  state.message = text;
  state.messageKind = kind || 'info';
}

// Plant the selected seed in an empty plot. Returns true when planted.
export function plantSeed(state, i, cropId) {
  const p = state.plots[i];
  const crop = cropById(cropId);
  if (!crop || state.over) return false;
  if (p.crop) { say(state, 'That plot is already planted.', 'warn'); return false; }
  if ((state.seeds[cropId] || 0) <= 0) {
    say(state, `No ${crop.name} seeds left — buy more in the seed list.`, 'warn');
    return false;
  }
  state.seeds[cropId] -= 1;
  p.crop = cropId;
  p.wateredDays = 0;
  p.watered = false;
  say(state, `Planted ${crop.name}. Water it (W) so it grows!`, 'good');
  return true;
}

// Water a planted plot. Returns true when watered.
export function waterPlot(state, i) {
  const p = state.plots[i];
  if (!p.crop || state.over) {
    if (!p.crop) say(state, 'Nothing to water here — plant a seed first.', 'warn');
    return false;
  }
  if (p.watered) { say(state, 'This plot is already watered today.', 'warn'); return false; }
  p.watered = true;
  p.justWatered = 1;
  say(state, 'Watered! It will grow overnight.', 'good');
  return true;
}

// Harvest a mature plot. Returns the coins earned, or 0.
export function harvestPlot(state, i) {
  const p = state.plots[i];
  const crop = cropById(p.crop);
  if (!crop || state.over) return 0;
  if (!plotMature(state, i)) {
    say(state, `${crop.name} is not ripe yet — keep watering it.`, 'warn');
    return 0;
  }
  const value = harvestValue(crop, state.day);
  const bonus = value > crop.coins;
  state.coins += value;
  state.harvest[crop.id] += 1;
  state.seeds[crop.id] += 1; // one seed saved back from every harvest
  state.plots[i] = emptyPlot();
  say(
    state,
    `Harvested ${crop.name} for ${value} coins${bonus ? ' — season bonus x2!' : ''} (+1 seed saved).`,
    'good',
  );
  return value;
}

// Buy one seed of a crop for its seed price. Returns true when bought.
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop || state.over) return false;
  if (state.coins < crop.seedPrice) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`, 'warn');
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`, 'good');
  return true;
}

export function totalHarvested(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}

// End the day: watered crops grow, rain may water everything, the season
// may turn, and fresh seeds arrive with a new season.
export function endDay(state) {
  if (state.over) return false;
  let grew = 0;
  let ready = 0;
  for (const p of state.plots) {
    if (p.crop && p.watered) {
      p.wateredDays += 1;
      p.watered = false;
      grew += 1;
      if (isMature(cropById(p.crop), p.wateredDays)) ready += 1;
    } else if (p.crop) {
      p.watered = false;
    }
    p.justWatered = 0;
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.stars = state.coins >= GOAL_COINS ? 3 : state.coins >= 100 ? 2 : state.coins >= 60 ? 1 : 0;
    say(
      state,
      `Season complete! ${state.coins} coins, ${totalHarvested(state)} harvests — ${'★'.repeat(state.stars)}${'☆'.repeat(3 - state.stars)} (goal ${GOAL_COINS}c). Press R to play again.`,
      'good',
    );
    return true;
  }
  // Weather for the new day: rain waters every planted plot for free.
  const roll = state.rand();
  state.weather = roll < 0.22 ? 'rainy' : roll < 0.5 ? 'cloudy' : 'sunny';
  if (state.weather === 'rainy') {
    for (const p of state.plots) if (p.crop) p.watered = true;
    state.rainStreak += 1;
  } else {
    state.rainStreak = 0;
  }
  // A new season brings fresh seeds of that season's star crop.
  if ((state.day - 1) % 7 === 0) {
    const season = seasonOfDay(state.day);
    const star = CROPS.find((c) => c.season === season.id) || CROPS[0];
    state.seeds[star.id] += 3;
    say(
      state,
      `${season.name} begins! +3 ${star.name} seeds. ${grew} crop${grew === 1 ? '' : 's'} grew overnight${ready ? `, ${ready} ready to pick` : ''}${state.weather === 'rainy' ? ' — rain watered everything!' : ''}.`,
      'good',
    );
  } else {
    say(
      state,
      `Day ${state.day}: ${grew} crop${grew === 1 ? '' : 's'} grew overnight${ready ? `, ${ready} ready to pick` : ''}${state.weather === 'rainy' ? ' — rain watered everything!' : ''}.`,
      'good',
    );
  }
  return true;
}

export function restart(state) {
  const fresh = newGame((Math.random() * 1e9) | 0);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  say(state, 'A fresh garden! Pick a seed (1-6), click a plot to plant.', 'info');
}

// ---- Screenshot scenes (deterministic states for the maker's own shots) ----
// Each scene lists plots as [cropId, wateredDays, watered] or null.
const SCENES = {
  cover: {
    day: 10, coins: 86, weather: 'sunny',
    seeds: { sunpetal: 2, cloudbean: 4, pepper: 2, moonmelon: 1, frostberry: 2, pumpkin: 1 },
    harvest: { sunpetal: 3, cloudbean: 2, pepper: 1, moonmelon: 0, frostberry: 0, pumpkin: 0 },
    plots: [
      ['sunpetal', 2, true], ['cloudbean', 1, true], ['pepper', 1, false],
      ['moonmelon', 2, true], ['sunpetal', 0, false], ['pepper', 3, true],
      ['frostberry', 2, true], ['pumpkin', 2, false], ['cloudbean', 2, true],
      ['moonmelon', 4, false], null, ['sunpetal', 1, true],
    ],
  },
  spring: {
    day: 2, coins: 12, weather: 'sunny',
    seeds: { sunpetal: 2, cloudbean: 2, pepper: 2, moonmelon: 1, frostberry: 1, pumpkin: 1 },
    harvest: { sunpetal: 0, cloudbean: 0, pepper: 0, moonmelon: 0, frostberry: 0, pumpkin: 0 },
    plots: [
      ['sunpetal', 0, true], ['cloudbean', 1, true], null,
      ['pepper', 0, false], ['sunpetal', 1, true], null,
      null, ['cloudbean', 0, true], null,
      ['moonmelon', 1, false], null, null,
    ],
  },
  harvest: {
    day: 18, coins: 132, weather: 'cloudy',
    seeds: { sunpetal: 1, cloudbean: 2, pepper: 1, moonmelon: 2, frostberry: 2, pumpkin: 1 },
    harvest: { sunpetal: 6, cloudbean: 5, pepper: 3, moonmelon: 2, frostberry: 1, pumpkin: 0 },
    plots: [
      ['moonmelon', 4, false], ['pepper', 3, true], ['sunpetal', 2, true],
      ['pumpkin', 5, false], ['frostberry', 3, false], ['cloudbean', 2, true],
      ['moonmelon', 4, false], ['pepper', 2, true], null,
      ['sunpetal', 2, false], ['frostberry', 4, false], ['pumpkin', 3, true],
    ],
  },
  winter: {
    day: 24, coins: 148, weather: 'cloudy',
    seeds: { sunpetal: 1, cloudbean: 1, pepper: 1, moonmelon: 1, frostberry: 3, pumpkin: 1 },
    harvest: { sunpetal: 8, cloudbean: 7, pepper: 4, moonmelon: 3, frostberry: 2, pumpkin: 1 },
    plots: [
      ['frostberry', 4, false], ['frostberry', 3, true], ['sunpetal', 2, true],
      ['pumpkin', 4, false], ['frostberry', 2, false], ['cloudbean', 2, true],
      ['moonmelon', 3, true], null, ['pepper', 3, false],
      ['frostberry', 4, false], ['sunpetal', 1, true], null,
    ],
  },
};

export function applyScene(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  state.day = scene.day;
  state.coins = scene.coins;
  state.weather = scene.weather;
  state.seeds = { ...scene.seeds };
  state.harvest = { ...scene.harvest };
  state.plots = scene.plots.map((spec) => {
    if (!spec) return emptyPlot();
    return { crop: spec[0], wateredDays: spec[1], watered: spec[2], justWatered: spec[2] ? 1 : 0 };
  });
  state.over = false;
  const season = seasonOfDay(state.day);
  say(state, `${season.name} — Day ${state.day} of ${TOTAL_DAYS}. Water, plant, harvest!`, 'info');
  return true;
}

export { pickFrom };
