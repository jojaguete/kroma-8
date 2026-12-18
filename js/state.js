import { GRID_SIZE, ECONOMY } from './config.js';
import { BackendAdapter } from './backend_adapter.js';

const DEFAULT_PROFILE = {
  best: 0,
  coins: ECONOMY.START_COINS,
  currentLevel: 1,
  completedRelics: [],
  tutorials: { frost: false, core: false, fever: false },
  adsDate: '',
  adsUsedToday: 0,
};

export const State = {
  grid: [],
  frost: [],
  tray: [null, null, null],
  score: 0,
  best: 0,
  coins: ECONOMY.START_COINS,
  currentLevel: 1,
  completedRelics: [],
  tutorials: { frost: false, core: false, fever: false },
  adsDate: '',
  adsUsedToday: 0,

  activeLevel: 1,
  zoneLines: 0,
  combo: 0,
  fever: 0,
  feverReady: false,
  shieldUsed: false,
  rerolls: ECONOMY.START_REROLLS,
  bombs: ECONOMY.START_BOMBS,
  revivesUsed: 0,
  bombMode: false,
  muted: false,

  init() {
    const profile = BackendAdapter.loadProfile(DEFAULT_PROFILE);
    Object.assign(this, profile);
    if (!this.tutorials) this.tutorials = { frost: false, core: false, fever: false };
    this.grid = this.emptyGrid(null);
    this.frost = this.emptyGrid(false);
  },

  emptyGrid(fillVal) {
    return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(fillVal));
  },

  hasRelic(relicId) {
    return this.completedRelics.includes(relicId);
  },

  save() {
    if (this.score > this.best) this.best = this.score;
    BackendAdapter.saveProfile({
      best: this.best,
      coins: this.coins,
      currentLevel: this.currentLevel,
      completedRelics: this.completedRelics,
      tutorials: this.tutorials,
      adsDate: this.adsDate,
      adsUsedToday: this.adsUsedToday,
    });
  },

  resetRun(levelNum) {
    this.grid = this.emptyGrid(null);
    this.frost = this.emptyGrid(false);
    this.score = 0;
    this.activeLevel = levelNum;
    this.zoneLines = 0;
    this.combo = 0;
    this.fever = 0;
    this.feverReady = false;
    this.shieldUsed = false;
    this.rerolls = ECONOMY.START_REROLLS + (this.hasRelic('eclipse') ? 1 : 0);
    this.bombs = ECONOMY.START_BOMBS;
    this.revivesUsed = 0;
    this.bombMode = false;
  },

  getFrostRemaining() {
    let n = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.frost[r][c]) n++;
      }
    }
    return n;
  },

  getOccupancyRatio() {
    let filled = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.grid[r][c]) filled++;
      }
    }
    return filled / (GRID_SIZE * GRID_SIZE);
  },
};
