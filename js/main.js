import { ECONOMY, GRID_SIZE, MECHANICS } from './config.js';
import { PHASES, getPhase } from './phases.js';
import { State } from './state.js';
import { Engine } from './engine.js';
import { AudioEngine } from './audio.js';
import { Renderer } from './renderer.js';
import { AdsManager } from './ads_manager.js';
import { BackendAdapter } from './backend_adapter.js';

const views = {
  dashboard: document.getElementById('view-dashboard'),
  zones: document.getElementById('view-zones'),
  shop: document.getElementById('view-shop'),
  game: document.getElementById('view-game'),
};

const boardCanvas = document.getElementById('board-canvas');
const sceneCanvas = document.getElementById('scene-canvas');
const trayEl = document.getElementById('tray');
const toastEl = document.getElementById('fx-toast');
const dragGhost = document.getElementById('drag-ghost');

State.init();
Engine.refillTray();
const renderer = new Renderer(boardCanvas, sceneCanvas);

let draggingIndex = null;
let dragSlotEl = null;
const DRAG_OFFSET_Y = -64;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 1400);
}

function setupFullscreenButtons() {
  const canFS = Boolean(document.documentElement.requestFullscreen && document.fullscreenEnabled);
  const btns = [
    document.getElementById('dash-fullscreen-btn'),
    document.getElementById('game-fullscreen-btn'),
  ];
  btns.forEach((btn) => {
    if (!btn) return;
    if (!canFS) {
      btn.classList.add('hidden');
      return;
    }
    btn.classList.remove('hidden');
    btn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  });
}

function showView(name) {
  Object.entries(views).forEach(([k, el]) => {
    el.classList.toggle('active', k === name);
  });
  updateAllUI();
  if (name === 'game') {
    renderer.resize();
    AudioEngine.startMusic(() => State.muted);
    updateGameUI();
  }
}

function getReviveCost() {
  return ECONOMY.REVIVE_BASE_COST * Math.pow(2, State.revivesUsed);
}

function updateAllUI() {
  const adsLeft = AdsManager.getAdsRemaining();
  const phase = getPhase(State.unlockedZones - 1);

  document.getElementById('dash-coins').textContent = State.coins;
  document.getElementById('zones-coins').textContent = State.coins;
  document.getElementById('shop-coins').textContent = State.coins;
  document.getElementById('coins').textContent = State.coins;

  document.getElementById('dash-zone-tag').textContent = `ZONA ${State.unlockedZones}`;
  document.getElementById('dash-zone-name').textContent = phase.name;
  document.getElementById('dash-record-label').textContent = `🏆 ${State.best} pts`;
  document.getElementById('dash-unlocked-count').textContent = `${State.unlockedZones} abierta${State.unlockedZones > 1 ? 's' : ''}`;
  document.getElementById('dash-ads-left').textContent = `${adsLeft} anuncios hoy`;

  document.getElementById('relics-count').textContent = `${State.completedRelics.length} / ${PHASES.length}`;
  const strip = document.getElementById('relics-strip');
  strip.innerHTML = '';
  PHASES.forEach((p) => {
    const lit = State.completedRelics.includes(p.relic);
    const chip = document.createElement('div');
    chip.className = `relic-chip ${lit ? 'lit' : ''}`;
    chip.innerHTML = `<span class="relic-icon">${lit ? p.icon : '◇'}</span>${p.name.split(' ')[0]}`;
    strip.appendChild(chip);
  });

  document.getElementById('shop-rerolls').textContent = State.rerolls;
  document.getElementById('shop-bombs').textContent = State.bombs;
  document.getElementById('shop-ads-left').textContent = `${adsLeft}/${ECONOMY.MAX_ADS_PER_DAY}`;
  document.getElementById('btn-shop-ad').disabled = adsLeft <= 0;
  document.getElementById('buy-reroll').disabled = State.coins < ECONOMY.SHOP_REROLL_COST;
  document.getElementById('buy-bomb').disabled = State.coins < ECONOMY.SHOP_BOMB_COST;

  const evPct = Math.min(100, Math.round((State.weeklyZonesCompleted / ECONOMY.WEEKLY_EVENT_GOAL) * 100));
  document.getElementById('event-status').textContent = `${State.weeklyZonesCompleted} / ${ECONOMY.WEEKLY_EVENT_GOAL}`;
  document.getElementById('event-progress-fill').style.width = `${evPct}%`;
  const claimBtn = document.getElementById('btn-claim-event');
  claimBtn.classList.toggle('hidden', !(State.weeklyZonesCompleted >= ECONOMY.WEEKLY_EVENT_GOAL && !State.weeklyEventClaimed));

  renderZonesList();
}

function renderZonesList() {
  const list = document.getElementById('zones-list');
  list.innerHTML = '';
  PHASES.forEach((p, idx) => {
    const unlocked = idx < State.unlockedZones;
    const row = document.createElement('div');
    row.className = `zone-row card-glass ${unlocked ? '' : 'locked'}`;

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `${p.icon} Zona ${idx + 1} · ${p.name}`;
    const desc = document.createElement('p');
    desc.className = 'muted small';
    desc.textContent = `Meta: ${p.linesGoal} líneas · Escarcha: ${p.frostCount} · +${p.rewardCoins} ✦`;
    info.append(title, desc);

    const btn = document.createElement('button');
    btn.className = unlocked ? 'primary-btn small-btn' : 'secondary-btn small-btn';
    btn.textContent = unlocked ? 'Jugar' : 'Bloqueada';
    btn.disabled = !unlocked;
    btn.addEventListener('click', () => startZone(idx));

    row.append(info, btn);
    list.appendChild(row);
  });
}

function startZone(idx) {
  State.resetRun(idx);
  Engine.seedFrost(getPhase(idx).frostCount);
  Engine.refillTray();
  showView('game');
}

function updateGameUI() {
  const phase = getPhase(State.zoneIndex);
  const progress = Math.min(1, State.zoneLines / phase.linesGoal);

  document.getElementById('score').textContent = State.score;
  document.getElementById('best').textContent = State.best;
  document.getElementById('coins').textContent = State.coins;
  document.getElementById('zone-number').textContent = `ZONA ${State.zoneIndex + 1}`;
  document.getElementById('zone-name').textContent = phase.name;
  document.getElementById('zone-lines').textContent = `${State.zoneLines}/${phase.linesGoal}`;
  document.getElementById('zone-frost').textContent = `❄️ ${State.getFrostRemaining()}`;
  document.getElementById('progress-fill').style.width = `${progress * 100}%`;

  const feverPct = Math.min(100, Math.round(State.fever));
  document.getElementById('fever-label').textContent = State.feverReady ? '⚡ LISTA' : `⚡ ${feverPct}%`;
  document.getElementById('fever-fill').style.width = `${feverPct}%`;
  boardCanvas.parentElement.classList.toggle('fever-active', State.feverReady);

  const rerollBtn = document.getElementById('btn-reroll');
  const bombBtn = document.getElementById('btn-bomb');
  document.getElementById('count-reroll').textContent = State.rerolls;
  document.getElementById('count-bomb').textContent = State.bombs;
  rerollBtn.disabled = State.rerolls <= 0;
  bombBtn.disabled = State.bombs <= 0;
  bombBtn.classList.toggle('active', State.bombMode);

  AudioEngine.setTension(State.getOccupancyRatio() >= 0.72 || !Engine.hasAnyValidMove());
  renderer.drawScene(progress, phase.color, phase.relic);
  renderTray();
}

function drawGhostPiece(piece) {
  const cell = Math.floor(renderer.cellSize);
  dragGhost.width = piece.shape[0].length * cell + 4;
  dragGhost.height = piece.shape.length * cell + 4;
  const gctx = dragGhost.getContext('2d');
  gctx.clearRect(0, 0, dragGhost.width, dragGhost.height);
  const colColor = piece.isCore ? '#fbbf24' : piece.color;
  piece.shape.forEach((line, r) => {
    line.forEach((v, c) => {
      if (!v) return;
      gctx.fillStyle = colColor;
      gctx.beginPath();
      gctx.roundRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4, 7);
      gctx.fill();
    });
  });
}

function renderTray() {
  trayEl.innerHTML = '';
  State.tray.forEach((piece, idx) => {
    const slot = document.createElement('div');
    slot.className = 'tray-slot';
    if (piece) {
      if (piece.isCore) slot.classList.add('core-piece');
      if (!Engine.canPlaceAnywhere(piece)) slot.classList.add('unplaceable');

      const mini = document.createElement('canvas');
      const cell = 13;
      mini.width = piece.shape[0].length * cell + 4;
      mini.height = piece.shape.length * cell + 4;
      const mctx = mini.getContext('2d');
      const colColor = piece.isCore ? '#fbbf24' : piece.color;
      piece.shape.forEach((line, r) => {
        line.forEach((v, c) => {
          if (!v) return;
          mctx.fillStyle = colColor;
          mctx.beginPath();
          mctx.roundRect(c * cell + 2, r * cell + 2, cell - 2, cell - 2, 3);
          mctx.fill();
        });
      });
      slot.appendChild(mini);

      slot.addEventListener('pointerdown', (e) => {
        if (State.bombMode) return;
        e.preventDefault();
        draggingIndex = idx;
        dragSlotEl = slot;
        slot.classList.add('dragging');
        drawGhostPiece(piece);
        dragGhost.style.left = `${e.clientX}px`;
        dragGhost.style.top = `${e.clientY + DRAG_OFFSET_Y}px`;
        dragGhost.classList.remove('hidden');
      });
    }
    trayEl.appendChild(slot);
  });
}

function clearDrag() {
  if (dragSlotEl) dragSlotEl.classList.remove('dragging');
  dragSlotEl = null;
  draggingIndex = null;
  renderer.hover = null;
  dragGhost.classList.add('hidden');
}

function getGridPos(clientX, clientY, piece = null) {
  const rect = boardCanvas.getBoundingClientRect();
  const cellW = rect.width / GRID_SIZE;
  const cellH = rect.height / GRID_SIZE;
  let col = Math.floor((clientX - rect.left) / cellW);
  let row = Math.floor((clientY + DRAG_OFFSET_Y - rect.top) / cellH);
  if (piece) {
    col -= Math.floor(piece.shape[0].length / 2);
    row -= Math.floor(piece.shape.length / 2);
  }
  return { row, col };
}

function openGameOverModal() {
  const canRevive = State.revivesUsed < ECONOMY.MAX_REVIVES;
  const cost = getReviveCost();
  const btnCoins = document.getElementById('btn-revive-coins');
  const btnAd = document.getElementById('btn-revive-ad');

  document.getElementById('gameover-summary').textContent = `Puntuación: ${State.score}`;
  document.getElementById('revive-info').textContent = `Segundas oportunidades restantes: ${ECONOMY.MAX_REVIVES - State.revivesUsed}/${ECONOMY.MAX_REVIVES}`;

  btnCoins.classList.toggle('hidden', !canRevive);
  btnAd.classList.toggle('hidden', !canRevive);
  btnCoins.textContent = `Limpiar 3×3 central (${cost} ✦)`;
  btnCoins.disabled = State.coins < cost;
  btnAd.disabled = AdsManager.getAdsRemaining() <= 0;

  document.getElementById('modal-gameover').classList.remove('hidden');
}

function evaluateBoardState() {
  if (Engine.hasAnyValidMove()) return;
  if (State.rerolls > 0 || State.bombs > 0) {
    document.getElementById('modal-stuck').classList.remove('hidden');
  } else {
    openGameOverModal();
  }
}

function applyRevive() {
  State.revivesUsed++;
  Engine.detonateBomb(3, 3);
  Engine.detonateBomb(4, 4);
  State.save();
  document.getElementById('modal-gameover').classList.add('hidden');
  updateAllUI();
  updateGameUI();
}

/* EVENTOS DE ARRASTRE SEGUROS (iOS + Android + PC) */
window.addEventListener('pointermove', (e) => {
  if (draggingIndex === null) return;
  dragGhost.style.left = `${e.clientX}px`;
  dragGhost.style.top = `${e.clientY + DRAG_OFFSET_Y}px`;
  const piece = State.tray[draggingIndex];
  const { row, col } = getGridPos(e.clientX, e.clientY, piece);
  renderer.hover = { piece, row, col, valid: Engine.canPlace(piece, row, col) };
}, { passive: true });

window.addEventListener('pointercancel', clearDrag);

window.addEventListener('pointerup', (e) => {
  if (draggingIndex === null) return;
  const piece = State.tray[draggingIndex];
  const { row, col } = getGridPos(e.clientX, e.clientY, piece);

  if (Engine.canPlace(piece, row, col)) {
    const placed = Engine.placePiece(piece, row, col);
    State.tray[draggingIndex] = null;
    State.score += placed * 10;
    AudioEngine.place(State.muted);

    const { count, clearedCoords, frostBroken } = Engine.clearFullLines();
    if (count > 0) {
      State.combo++;
      const mult = piece.isCore ? 2 : 1;
      const lineGain = count * mult;
      State.score += lineGain * 100 * State.combo;
      State.zoneLines += lineGain;
      clearedCoords.forEach((p) => renderer.spawnParticles(p.r, p.c, p.color));
      AudioEngine.clear(State.combo, State.muted);

      if (piece.isCore) showToast('✦ ¡NÚCLEO x2!');
      else if (frostBroken > 0) showToast(`❄️ Escarcha rota (${frostBroken})`);

      if (State.feverReady) {
        const wave = Engine.triggerFeverWave();
        wave.forEach((p) => renderer.spawnParticles(p.r, p.c, p.color));
        State.fever = 0;
        State.feverReady = false;
        AudioEngine.fever(State.muted);
        showToast('⚡ ¡SOBRECARGA!');
      } else {
        State.fever = Math.min(100, State.fever + count * MECHANICS.FEVER_PER_LINE + (State.combo > 1 ? MECHANICS.FEVER_COMBO_BONUS : 0));
        if (State.fever >= 100) {
          State.feverReady = true;
          showToast('⚡ ¡Fiebre lista!');
        }
      }

      const phase = getPhase(State.zoneIndex);
      if (State.zoneLines >= phase.linesGoal) {
        State.coins += phase.rewardCoins;
        State.weeklyZonesCompleted++;
        if (!State.completedRelics.includes(phase.relic)) {
          State.completedRelics.push(phase.relic);
        }
        if (State.zoneIndex + 2 > State.unlockedZones) {
          State.unlockedZones = Math.min(PHASES.length, State.zoneIndex + 2);
        }
        AudioEngine.zoneUp(State.muted);
        document.getElementById('modal-zone-title').textContent = `${phase.icon} ¡${phase.name} encendida!`;
        document.getElementById('modal-zone-reward').textContent = `+${phase.rewardCoins} ✦ monedas`;
        document.getElementById('modal-zone').classList.remove('hidden');
      }
    } else {
      State.combo = 0;
    }

    if (State.tray.every((p) => !p)) Engine.refillTray();
    State.save();
    updateAllUI();
    updateGameUI();
    setTimeout(evaluateBoardState, 160);
  }

  clearDrag();
});

boardCanvas.addEventListener('pointerdown', (e) => {
  if (!State.bombMode) return;
  const rect = boardCanvas.getBoundingClientRect();
  const col = Math.floor((e.clientX - rect.left) / (rect.width / GRID_SIZE));
  const row = Math.floor((e.clientY - rect.top) / (rect.height / GRID_SIZE));
  const cleared = Engine.detonateBomb(row, col);
  cleared.forEach((p) => renderer.spawnParticles(p.r, p.c, p.color));
  State.bombs--;
  State.bombMode = false;
  AudioEngine.bomb(State.muted);
  updateAllUI();
  updateGameUI();
});

/* NAVEGACIÓN Y BOTONES */
document.getElementById('btn-play').addEventListener('click', () => startZone(Math.max(0, State.unlockedZones - 1)));
document.getElementById('btn-open-zones').addEventListener('click', () => showView('zones'));
document.getElementById('btn-open-shop').addEventListener('click', () => showView('shop'));
document.getElementById('btn-home').addEventListener('click', () => showView('dashboard'));

document.querySelectorAll('[data-back]').forEach((btn) => {
  btn.addEventListener('click', () => showView(btn.dataset.back));
});

document.getElementById('buy-reroll').addEventListener('click', () => {
  if (State.coins < ECONOMY.SHOP_REROLL_COST) return;
  State.coins -= ECONOMY.SHOP_REROLL_COST;
  State.rerolls++;
  State.save();
  updateAllUI();
});

document.getElementById('buy-bomb').addEventListener('click', () => {
  if (State.coins < ECONOMY.SHOP_BOMB_COST) return;
  State.coins -= ECONOMY.SHOP_BOMB_COST;
  State.bombs++;
  State.save();
  updateAllUI();
});

document.getElementById('btn-shop-ad').addEventListener('click', (e) => {
  AdsManager.showRewardedAd({
    buttonEl: e.currentTarget,
    onReward: () => {
      State.coins += ECONOMY.AD_REWARD_COINS;
      State.save();
      updateAllUI();
    },
  });
});

document.getElementById('btn-claim-event').addEventListener('click', async () => {
  const res = await BackendAdapter.claimWeeklyEventReward(State.weeklyZonesCompleted);
  if (res.ok && !State.weeklyEventClaimed) {
    State.coins += ECONOMY.WEEKLY_EVENT_REWARD;
    State.weeklyEventClaimed = true;
    State.save();
    updateAllUI();
  }
});

document.getElementById('btn-reroll').addEventListener('click', () => {
  if (State.rerolls <= 0) return;
  State.rerolls--;
  Engine.refillTray();
  updateAllUI();
  updateGameUI();
  setTimeout(evaluateBoardState, 150);
});

document.getElementById('btn-bomb').addEventListener('click', () => {
  if (State.bombs <= 0) return;
  State.bombMode = !State.bombMode;
  updateGameUI();
});

document.getElementById('btn-next-zone').addEventListener('click', () => {
  State.zoneIndex++;
  State.zoneLines = 0;
  Engine.seedFrost(getPhase(State.zoneIndex).frostCount);
  document.getElementById('modal-zone').classList.add('hidden');
  updateGameUI();
});

document.getElementById('btn-stuck-use').addEventListener('click', () => {
  document.getElementById('modal-stuck').classList.add('hidden');
});

document.getElementById('btn-stuck-end').addEventListener('click', () => {
  document.getElementById('modal-stuck').classList.add('hidden');
  openGameOverModal();
});

document.getElementById('btn-revive-coins').addEventListener('click', () => {
  const cost = getReviveCost();
  if (State.coins < cost) return;
  State.coins -= cost;
  applyRevive();
});

document.getElementById('btn-revive-ad').addEventListener('click', (e) => {
  AdsManager.showRewardedAd({
    buttonEl: e.currentTarget,
    onReward: applyRevive,
  });
});

document.getElementById('btn-restart').addEventListener('click', () => {
  startZone(0);
  document.getElementById('modal-gameover').classList.add('hidden');
});

function toggleMute() {
  State.muted = !State.muted;
  const icon = State.muted ? '🔇' : '🔊';
  document.getElementById('mute-btn').textContent = icon;
  document.getElementById('dash-mute-btn').textContent = icon;
}
document.getElementById('mute-btn').addEventListener('click', toggleMute);
document.getElementById('dash-mute-btn').addEventListener('click', toggleMute);

window.addEventListener('resize', () => {
  if (views.game.classList.contains('active')) {
    renderer.resize();
    updateGameUI();
  }
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

function loop() {
  if (views.game.classList.contains('active')) {
    renderer.drawBoard();
  }
  requestAnimationFrame(loop);
}

setupFullscreenButtons();
updateAllUI();
loop();