export const GRID_SIZE = 8;

export const ECONOMY = {
  START_COINS: 100,
  START_REROLLS: 1,
  START_BOMBS: 1,
  SHOP_REROLL_COST: 40,
  SHOP_BOMB_COST: 60,
  REVIVE_BASE_COST: 50,
  MAX_REVIVES: 2,
  MAX_ADS_PER_DAY: 5,
  AD_REWARD_COINS: 30,
  WEEKLY_EVENT_GOAL: 10,
  WEEKLY_EVENT_REWARD: 500,
};

export const MECHANICS = {
  CORE_PIECE_CHANCE: 0.22,
  FEVER_PER_LINE: 28,
  FEVER_COMBO_BONUS: 12,
};

export const COLORS = [
  '#67e8f9',
  '#c084fc',
  '#5eead4',
  '#818cf8',
  '#f472b6',
  '#93c5fd',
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
