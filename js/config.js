export const GRID_SIZE = 8;

export const PROGRESSION = {
  LEVELS_PER_ZONE: 50,
  ZONES_PER_CYCLE: 5,
  RELIC_EVERY_LEVELS: 10,
};

export const ECONOMY = {
  START_COINS: 100,
  START_REROLLS: 1,
  START_BOMBS: 1,
  SHOP_REROLL_COST: 120,
  SHOP_BOMB_COST: 180,
  REVIVE_BASE_COST: 150,
  MAX_REVIVES: 2,
  MAX_ADS_PER_DAY: 5,
  AD_REWARD_COINS: 35,
};

export const MECHANICS = {
  CORE_PIECE_CHANCE: 0.22,
  FEVER_PER_LINE: 28,
  FEVER_COMBO_BONUS: 12,
};

export const COLORS = [
  '#5eead4',
  '#a78bfa',
  '#38bdf8',
  '#f472b6',
  '#818cf8',
  '#34d399',
];

export const SHAPES = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1], [1, 1]],
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
  [[1, 0], [1, 0], [1, 1]],
  [[0, 1], [0, 1], [1, 1]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
];
