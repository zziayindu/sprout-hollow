// Sprout Hollow — crop catalogue.
// One clear job: define every crop, its growth schedule, its favourite
// season and its value. Nothing here knows about the canvas or the input.
export const SEASONS = [
  { id: 'spring', name: 'SPRING', color: '#7ec850', light: '#e3f4d2' },
  { id: 'summer', name: 'SUMMER', color: '#f2b705', light: '#fdf0c0' },
  { id: 'autumn', name: 'AUTUMN', color: '#e07830', light: '#fbe3cd' },
  { id: 'winter', name: 'WINTER', color: '#5aa9e6', light: '#d4eafb' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 28
export const GOAL_COINS = 150;

// growDays: watered days from seed to mature. stageCount: visible stages.
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', key: '1', growDays: 2, coins: 6,
    season: 'summer', seedPrice: 3,
    petal: '#ffd23f', heart: '#e07830', leaf: '#3f9e4d', stem: '#2e7d32',
    blurb: 'Fast and sunny. Loves summer.',
  },
  {
    id: 'cloudbean', name: 'Cloudbean', key: '2', growDays: 2, coins: 5,
    season: 'spring', seedPrice: 3,
    petal: '#eaf6ff', heart: '#7ec850', leaf: '#4caf6d', stem: '#2e7d32',
    blurb: 'A hardy vine for any season.',
  },
  {
    id: 'pepper', name: 'Ember Pepper', key: '3', growDays: 3, coins: 12,
    season: 'summer', seedPrice: 4,
    petal: '#ff5a3c', heart: '#c62828', leaf: '#2f8f3a', stem: '#256b2e',
    blurb: 'Hot fruit, slow burn, big pay.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', key: '4', growDays: 4, coins: 18,
    season: 'autumn', seedPrice: 5,
    petal: '#b8e986', heart: '#f7f3d8', leaf: '#3a9e4d', stem: '#2e7d32',
    blurb: 'A pale giant that ripens late.',
  },
  {
    id: 'frostberry', name: 'Frostberry', key: '5', growDays: 4, coins: 16,
    season: 'winter', seedPrice: 5,
    petal: '#7b61c9', heart: '#b388ff', leaf: '#4a7d8f', stem: '#33606e',
    blurb: 'Sweetest after the first frost.',
  },
  {
    id: 'pumpkin', name: 'Glowpumpkin', key: '6', growDays: 5, coins: 26,
    season: 'autumn', seedPrice: 6,
    petal: '#ff8c1a', heart: '#ffd23f', leaf: '#3f9e4d', stem: '#2e7d32',
    blurb: 'The garden showpiece. Worth the wait.',
  },
];

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Budding', 'Ready!'];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonOfDay(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function seasonDayNumber(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Visible stage (0..4) from watered days so far.
export function stageOf(crop, wateredDays) {
  if (!crop) return 0;
  if (wateredDays >= crop.growDays) return 4;
  return Math.min(3, Math.floor((wateredDays / crop.growDays) * 4));
}

export function isMature(crop, wateredDays) {
  return !!crop && wateredDays >= crop.growDays;
}

// Coins for one harvest, doubled in the crop's favourite season.
export function harvestValue(crop, day) {
  if (!crop) return 0;
  return crop.coins * (seasonOfDay(day).id === crop.season ? 2 : 1);
}
