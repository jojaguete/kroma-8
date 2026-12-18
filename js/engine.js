import { GRID_SIZE, SHAPES, COLORS, MECHANICS } from './config.js';
import { State } from './state.js';

export const Engine = {
  randomPiece() {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const isCore = Math.random() < MECHANICS.CORE_PIECE_CHANCE;
    return { shape, color, isCore };
  },

  refillTray() {
    State.tray = [this.randomPiece(), this.randomPiece(), this.randomPiece()];
  },

  seedFrost(count) {
    State.frost = State.emptyGrid(false);
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < 60) {
      tries++;
      const r = Math.floor(Math.random() * GRID_SIZE);
      const c = Math.floor(Math.random() * GRID_SIZE);
      if (!State.frost[r][c]) {
        State.frost[r][c] = true;
        placed++;
      }
    }
  },

  canPlace(piece, row, col) {
    if (!piece) return false;
    const { shape } = piece;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nr = row + r;
        const nc = col + c;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return false;
        if (State.grid[nr][nc]) return false;
      }
    }
    return true;
  },

  canPlaceAnywhere(piece) {
    if (!piece) return false;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.canPlace(piece, r, c)) return true;
      }
    }
    return false;
  },

  hasAnyValidMove() {
    return State.tray.some((piece) => piece && this.canPlaceAnywhere(piece));
  },

  placePiece(piece, row, col) {
    let count = 0;
    piece.shape.forEach((line, r) => {
      line.forEach((cell, c) => {
        if (cell) {
          State.grid[row + r][col + c] = piece.isCore ? '#fbbf24' : piece.color;
          count++;
        }
      });
    });
    return count;
  },

  clearFullLines() {
    const fullRows = [];
    const fullCols = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      if (State.grid[r].every(Boolean)) fullRows.push(r);
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      if (State.grid.every((row) => Boolean(row[c]))) fullCols.push(c);
    }

    const clearedCoords = [];
    let frostBroken = 0;

    const clearCell = (r, c) => {
      if (State.grid[r][c]) {
        clearedCoords.push({ r, c, color: State.grid[r][c] });
        State.grid[r][c] = null;
      }
      if (State.frost[r][c]) {
        State.frost[r][c] = false;
        frostBroken++;
      }
    };

    fullRows.forEach((r) => { for (let c = 0; c < GRID_SIZE; c++) clearCell(r, c); });
    fullCols.forEach((c) => { for (let r = 0; r < GRID_SIZE; r++) clearCell(r, c); });

    return { count: fullRows.length + fullCols.length, clearedCoords, frostBroken };
  },

  detonateBomb(centerR, centerC) {
    const cleared = [];
    for (let r = centerR - 1; r <= centerR + 1; r++) {
      for (let c = centerC - 1; c <= centerC + 1; c++) {
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
          if (State.grid[r][c]) {
            cleared.push({ r, c, color: State.grid[r][c] });
            State.grid[r][c] = null;
          }
          if (State.frost[r][c]) {
            State.frost[r][c] = false;
          }
        }
      }
    }
    return cleared;
  },

  triggerFeverWave() {
    const r = Math.floor(Math.random() * GRID_SIZE);
    const c = Math.floor(Math.random() * GRID_SIZE);
    const cleared = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      if (State.grid[r][i]) {
        cleared.push({ r, c: i, color: '#fbbf24' });
        State.grid[r][i] = null;
      }
      if (State.frost[r][i]) State.frost[r][i] = false;
      if (State.grid[i][c]) {
        cleared.push({ r: i, c, color: '#fbbf24' });
        State.grid[i][c] = null;
      }
      if (State.frost[i][c]) State.frost[i][c] = false;
    }
    return cleared;
  },
};
