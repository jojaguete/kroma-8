import { ECONOMY, GRID_SIZE, MECHANICS, PROGRESSION } from './config.js';
import { PHASES, getLevelInfo } from './phases.js';
import { State } from './state.js';
import { Engine } from './engine.js';
import { AudioEngine } from './audio.js';
import { Renderer } from './renderer.js';
import { AdsManager } from './ads_manager.js';

const views = {
  dashboard: document.getElementById('view-dashboard'),
  zones: document.getElementById('view-zones'),
  shop: document.getElementById('view-shop'),
  game: document.getElementById('view-game'),
};

const boardCanvas = document.getElementById('board-canvas');
const sceneCanvas = document.getElementById('scene-canvas');
const dashBgCanvas = document.getElementById('dash-bg-canvas');
const trayEl = document.getElementById('tray');
const toastEl = document.getElementById('fx-toast');
const dragGhost = document.getElementById('drag-ghost');

State.init();
Engine.refillTray();
const renderer = new Renderer(boardCanvas, sceneCanvas, dashBgCanvas);

let draggingIndex = null;
let dragSlotEl = null;
let hatPrizes = [];
let hatsOpened = 0;
let pendingRelic = null;
let pendingCycle = null;
let cycleAnimId = null;

function applyTheme(phase) {
  document.body.style.setProperty('--bg-gradient', phase.bgGradient);
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 1400);
}

function setupFullscreenButtons() {
  const canFS = Boolean(document.documentElement.requestFullscreen && document.fullscreenEnabled);
  ['dash-fullscreen-btn', 'game-fullscreen-btn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    if (!canFS) { btn.classList.add('hidden'); return; }
    btn.classList.remove('hidden');
    btn.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    });
  });
}

function showView(name) {
  Object.entries(views).forEach(([k, el]) => el.classList.toggle('active', k === name));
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
  const info = getLevelInfo(State.currentLevel);
  applyTheme(info.phase);

  document.getElementById('dash-coins').textContent = State.coins;
  document.getElementById('zones-coins').textContent = State.coins;
  document.getElementById('shop-coins').textContent = State.coins;
  document.getElementById('coins').textContent = State.coins;

  document.getElementById('dash-cycle-subtitle').textContent = `Ciclo ${info.cycle} · ${info.phase.name}`;
  document.getElementById('dash-zone-tag').textContent = `ZONA ${info.zoneInCycle + 1} · NIVEL ${info.levelNum}`;
  document.getElementById('dash-zone-name').textContent = info.phase.name;
  document.getElementById('dash-level-goal').textContent = `Meta: ${info.linesGoal} líneas · ❄️ ${info.frostCount} escarcha`;
  document.getElementById('dash-record-label').textContent = `🏆 ${State.best} pts`;
  document.getElementById('btn-play').textContent = `▶ Jugar Nivel ${info.levelNum}`;
  document.getElementById('dash-unlocked-count').textContent = `Nivel ${info.levelNum}`;
  document.getElementById('dash-ads-left').textContent = `${adsLeft} anuncios hoy`;

  document.getElementById('dash-zone-progress').textContent = `${info.levelInZone - 1} / ${PROGRESSION.LEVELS_PER_ZONE}`;
  document.getElementById('dash-zone-fill').style.width = `${((info.levelInZone - 1) / PROGRESSION.LEVELS_PER_ZONE) * 100}%`;
  const nextRelicLevel = Math.ceil(info.levelNum / PROGRESSION.RELIC_EVERY_LEVELS) * PROGRESSION.RELIC_EVERY_LEVELS;
  document.getElementById('dash-next-relic').textContent = `Próxima reliquia en el nivel ${nextRelicLevel}`;

  document.getElementById('relics-count').textContent = `${State.completedRelics.length} / ${PHASES.length}`;
  const strip = document.getElementById('relics-strip');
  strip.innerHTML = '';
  PHASES.forEach((p) => {
    const lit = State.completedRelics.includes(p.relic);
    const chip = document.createElement('div');
    chip.className = `relic-chip ${lit ? 'lit' : ''}`;
    chip.title = p.perkText;
    chip.innerHTML = `<span class="relic-icon">${lit ? p.icon : '◇'}</span>${p.name.split(' ')[0]}`;
    strip.appendChild(chip);
  });

  document.getElementById('shop-rerolls').textContent = State.rerolls;
  document.getElementById('shop-bombs').textContent = State.bombs;
  document.getElementById('shop-ads-left').textContent = `${adsLeft}/${ECONOMY.MAX_ADS_PER_DAY}`;
  document.getElementById('btn-shop-ad').disabled = adsLeft <= 0;
  document.getElementById('buy-reroll').disabled = State.coins < ECONOMY.SHOP_REROLL_COST;
  document.getElementById('buy-bomb').disabled = State.coins < ECONOMY.SHOP_BOMB_COST;

  renderZonesList();
}

function renderZonesList() {
  const list = document.getElementById('zones-list');
  list.innerHTML = '';
  const cur = getLevelInfo(State.currentLevel);
  PHASES.forEach((p, idx) => {
    const startLvl = idx * PROGRESSION.LEVELS_PER_ZONE + 1;
    const endLvl = (idx + 1) * PROGRESSION.LEVELS_PER_ZONE;
    const unlocked = idx <= cur.zoneInCycle || cur.cycle > 1;
    const row = document.createElement('div');
    row.className = `zone-row card-glass ${unlocked ? '' : 'locked'}`;
    const info = document.createElement('div');
    info.innerHTML = `<strong>${p.icon} Zona ${idx + 1} · ${p.name}</strong><p class="muted small">Niveles ${startLvl}–${endLvl} · ${p.perkText}</p>`;
    row.appendChild(info);
    list.appendChild(row);
  });
}

function showTutorial(type) {
  if (State.tutorials[type]) return;
  State.tutorials[type] = true;
  State.save();

  const titleEl = document.getElementById('tut-title');
  const descEl = document.getElementById('tut-desc');
  const c = document.getElementById('tut-canvas');
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  if (type === 'frost') {
    titleEl.textContent = '❄️ Celdas de Escarcha';
    descEl.textContent = 'Las casillas de hielo se rompen al completar una fila o columna que pase por ellas (o con una Bomba 3×3).';
    for (let i = 0; i < 4; i++) {
      const x = 22 + i * 46;
      ctx.fillStyle = i === 2 ? 'rgba(186,230,253,0.5)' : '#5eead4';
      ctx.beginPath(); ctx.roundRect(x, 18, 38, 38, 7); ctx.fill();
      if (i === 2) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 19, 28); ctx.lineTo(x + 19, 46);
        ctx.moveTo(x + 10, 37); ctx.lineTo(x + 28, 37);
        ctx.stroke();
      }
    }
  } else if (type === 'core') {
    titleEl.textContent = '✦ Bloque Núcleo ×2';
    descEl.textContent = 'Las piezas doradas duplican los puntos y el progreso de nivel cuando cierran una línea.';
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.roundRect(91, 18, 38, 38, 8); ctx.fill();
    ctx.fillStyle = '#0f122b';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('×2', 110, 43);
  } else {
    titleEl.textContent = '⚡ Fiebre Lumínica';
    descEl.textContent = 'Al llegar al 100%, tu siguiente línea lanzará una cruz explosiva extra por el tablero.';
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(24, 30, 172, 12);
    ctx.strokeStyle = '#fef08a';
    ctx.strokeRect(24, 30, 172, 12);
  }
  document.getElementById('modal-tutorial').classList.remove('hidden');
}

function startLevel(levelNum) {
  const info = getLevelInfo(levelNum);
  State.resetRun(levelNum);
  Engine.seedFrost(info.frostCount);
  Engine.refillTray();
  showView('game');
  if (info.frostCount > 0 && !State.tutorials.frost) {
    setTimeout(() => showTutorial('frost'), 350);
  }
}

function updateGameUI() {
  const info = getLevelInfo(State.activeLevel);
  const progress = Math.min(1, State.zoneLines / info.linesGoal);
  applyTheme(info.phase);

  document.getElementById('score').textContent = State.score;
  document.getElementById('hud-level').textContent = info.levelNum;
  document.getElementById('coins').textContent = State.coins;
  document.getElementById('zone-number').textContent = `ZONA ${info.zoneInCycle + 1} · C${info.cycle}`;
  document.getElementById('zone-name').textContent = info.phase.name;
  document.getElementById('zone-lines').textContent = `${State.zoneLines}/${info.linesGoal}`;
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
  renderer.drawScene(progress, info.phase.color, info.phase.relic);
  renderTray();
}

function drawGhostPiece(piece) {
  const cell = Math.max(20, Math.floor(renderer.cellSize * 0.78));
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
      gctx.roundRect(c * cell + 2, r * cell + 2, cell - 3, cell - 3, 6);
      gctx.fill();
    });
  });
}

function renderTray() {
  trayEl.innerHTML = '';
  let sawCore = false;
  State.tray.forEach((piece, idx) => {
    const slot = document.createElement('div');
    slot.className = 'tray-slot';
    if (piece) {
      if (piece.isCore) { slot.classList.add('core-piece'); sawCore = true; }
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
        dragGhost.style.top = `${e.clientY}px`;
        dragGhost.classList.remove('hidden');
      });
    }
    trayEl.appendChild(slot);
  });
  if (sawCore && !State.tutorials.core && views.game.classList.contains('active')) {
    setTimeout(() => showTutorial('core'), 300);
  }
}

function clearDrag() {
  if (dragSlotEl) dragSlotEl.classList.remove('dragging');
  dragSlotEl = null;
  draggingIndex = null;
  renderer.hover = null;
  dragGhost.classList.add('hidden');
}

function getGridPos(clientX, clientY) {
  const rect = boardCanvas.getBoundingClientRect();
  const offsetY = -28;
  const col = Math.floor((clientX - rect.left) / (rect.width / GRID_SIZE));
  const row = Math.floor((clientY + offsetY - rect.top) / (rect.height / GRID_SIZE));
  return { row, col };
}

function openHatsModal(info) {
  hatsOpened = 0;
  const pool = [
    { label: `+${info.rewardCoins} ✦`, apply: () => { State.coins += info.rewardCoins; } },
    { label: `+${info.rewardCoins + 15} ✦`, apply: () => { State.coins += info.rewardCoins + 15; } },
    { label: Math.random() < 0.5 ? '+1 Bomba' : '+1 Cambiar', apply: () => {
        if (Math.random() < 0.5) State.bombs++; else State.rerolls++;
      }
    },
  ];
  hatPrizes = pool.sort(() => Math.random() - 0.5);

  document.getElementById('modal-hats-title').textContent = `¡Nivel ${info.levelNum} completado!`;
  document.getElementById('hats-result').classList.add('hidden');
  document.getElementById('btn-hats-ad').classList.add('hidden');
  document.getElementById('btn-hats-continue').classList.add('hidden');

  document.querySelectorAll('.hat-btn').forEach((btn) => {
    btn.disabled = false;
    btn.classList.remove('opened');
    btn.querySelector('.hat-prize').textContent = '?';
  });
  document.getElementById('modal-hats').classList.remove('hidden');
}

function openRelicModal(phase) {
  document.getElementById('modal-relic-icon').textContent = phase.icon;
  document.getElementById('modal-relic-name').textContent = phase.name;
  document.getElementById('modal-relic-perk').textContent = phase.perkText;
  document.getElementById('modal-relic').classList.remove('hidden');
}

function playCycleCinematic(newCycle) {
  document.getElementById('modal-cycle-title').textContent = `¡Ciclo ${newCycle} Desbloqueado!`;
  document.getElementById('modal-cycle').classList.remove('hidden');
  const c = document.getElementById('cycle-canvas');
  const ctx = c.getContext('2d');
  const stars = Array.from({ length: 60 }, () => ({
    x: (Math.random() - 0.5) * 200,
    y: (Math.random() - 0.5) * 140,
    z: Math.random() * 100 + 20,
  }));
  const draw = () => {
    ctx.fillStyle = 'rgba(6,8,20,0.35)';
    ctx.fillRect(0, 0, c.width, c.height);
    const cx = c.width / 2;
    const cy = c.height / 2;
    stars.forEach((s) => {
      s.z -= 2.2;
      if (s.z <= 2) { s.x = (Math.random() - 0.5) * 200; s.y = (Math.random() - 0.5) * 140; s.z = 120; }
      const px = cx + (s.x / s.z) * 70;
      const py = cy + (s.y / s.z) * 70;
      const r = Math.max(0.8, (1 - s.z / 120) * 3.2);
      ctx.fillStyle = s.z < 50 ? '#5eead4' : '#ffffff';
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    });
    cycleAnimId = requestAnimationFrame(draw);
  };
  if (cycleAnimId) cancelAnimationFrame(cycleAnimId);
  draw();
}

function finishLevelWin(info) {
  const bonusMult = State.hasRelic('lantern') ? 1.15 : 1;
  State.coins += Math.round(info.rewardCoins * bonusMult);
  AudioEngine.zoneUp(State.muted);

  const prevCycle = info.cycle;
  State.currentLevel = Math.max(State.currentLevel, info.levelNum + 1);
  const nextInfo = getLevelInfo(State.currentLevel);

  pendingRelic = null;
  if (info.levelNum % PROGRESSION.RELIC_EVERY_LEVELS === 0) {
    if (!State.completedRelics.includes(info.phase.relic)) {
      State.completedRelics.push(info.phase.relic);
    }
    pendingRelic = info.phase;
  }

  pendingCycle = nextInfo.cycle > prevCycle ? nextInfo.cycle : null;
  State.save();
  openHatsModal(info);
}

function openGameOverModal() {
  const canRevive = State.revivesUsed < ECONOMY.MAX_REVIVES;
  const cost = getReviveCost();
  const btnCoins = document.getElementById('btn-revive-coins');
  const btnAd = document.getElementById('btn-revive-ad');

  document.getElementById('gameover-summary').textContent = `Puntuación: ${State.score}`;
  document.getElementById('revive-info').textContent = `Segundas oportunidades: ${ECONOMY.MAX_REVIVES - State.revivesUsed}/${ECONOMY.MAX_REVIVES}`;
  btnCoins.classList.toggle('hidden', !canRevive);
  btnAd.classList.toggle('hidden', !canRevive);
  btnCoins.textContent = `Limpiar 3×3 central (${cost} ✦)`;
  btnCoins.disabled = State.coins < cost;
  btnAd.disabled = AdsManager.getAdsRemaining() <= 0;
  document.getElementById('modal-gameover').classList.remove('hidden');
}

function evaluateBoardState() {
  if (Engine.hasAnyValidMove()) return;
  if (State.hasRelic('prism') && !State.shieldUsed) {
    State.shieldUsed = true;
    for (let c = 0; c < GRID_SIZE; c++) State.grid[4][c] = null;
    showToast('💎 ¡Escudo Prisma activado!');
    updateGameUI();
    if (Engine.hasAnyValidMove()) return;
  }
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

/* EVENTOS DE ARRASTRE */
window.addEventListener('pointermove', (e) => {
  if (draggingIndex === null) return;
  dragGhost.style.left = `${e.clientX}px`;
  dragGhost.style.top = `${e.clientY}px`;
  const piece = State.tray[draggingIndex];
  const { row, col } = getGridPos(e.clientX, e.clientY);
  renderer.hover = { piece, row, col, valid: Engine.canPlace(piece, row, col) };
}, { passive: true });

window.addEventListener('pointercancel', clearDrag);

window.addEventListener('pointerup', (e) => {
  if (draggingIndex === null) return;
  const piece = State.tray[draggingIndex];
  const { row, col } = getGridPos(e.clientX, e.clientY);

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

      if (piece.isCore) showToast('✦ ¡NÚCLEO ×2!');
      else if (frostBroken > 0) showToast(`❄️ Escarcha rota (${frostBroken})`);

      if (State.feverReady) {
        const wave = Engine.triggerFeverWave();
        wave.forEach((p) => renderer.spawnParticles(p.r, p.c, p.color));
        State.fever = 0;
        State.feverReady = false;
        AudioEngine.fever(State.muted);
        showToast('⚡ ¡SOBRECARGA!');
      } else {
        const feverMult = State.hasRelic('lotus') ? 1.2 : 1;
        State.fever = Math.min(100, State.fever + (count * MECHANICS.FEVER_PER_LINE + (State.combo > 1 ? MECHANICS.FEVER_COMBO_BONUS : 0)) * feverMult);
        if (State.fever >= 100) {
          State.feverReady = true;
          showToast('⚡ ¡Fiebre lista!');
          if (!State.tutorials.fever) setTimeout(() => showTutorial('fever'), 350);
        }
      }

      const info = getLevelInfo(State.activeLevel);
      if (State.zoneLines >= info.linesGoal) {
        State.save();
        updateAllUI();
        updateGameUI();
        clearDrag();
        finishLevelWin(info);
        return;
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

/* SOMBREROS */
document.querySelectorAll('.hat-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.hat);
    if (btn.classList.contains('opened') || hatsOpened >= 2) return;
    const prize = hatPrizes[idx];
    prize.apply();
    State.save();
    btn.classList.add('opened');
    btn.disabled = true;
    btn.querySelector('.hat-prize').textContent = prize.label;
    hatsOpened++;

    const resEl = document.getElementById('hats-result');
    resEl.textContent = `¡Has conseguido ${prize.label}!`;
    resEl.classList.remove('hidden');

    if (hatsOpened === 1) {
      document.querySelectorAll('.hat-btn:not(.opened)').forEach((b) => (b.disabled = true));
      document.getElementById('btn-hats-continue').classList.remove('hidden');
      if (AdsManager.getAdsRemaining() > 0) {
        document.getElementById('btn-hats-ad').classList.remove('hidden');
      }
    } else {
      document.getElementById('btn-hats-ad').classList.add('hidden');
    }
    updateAllUI();
  });
});

document.getElementById('btn-hats-ad').addEventListener('click', (e) => {
  AdsManager.showRewardedAd({
    buttonEl: e.currentTarget,
    onReward: () => {
      document.getElementById('btn-hats-ad').classList.add('hidden');
      document.querySelectorAll('.hat-btn:not(.opened)').forEach((b) => (b.disabled = false));
    },
  });
});

document.getElementById('btn-hats-continue').addEventListener('click', () => {
  document.getElementById('modal-hats').classList.add('hidden');
  if (pendingRelic) {
    openRelicModal(pendingRelic);
    pendingRelic = null;
  } else if (pendingCycle) {
    playCycleCinematic(pendingCycle);
    pendingCycle = null;
  } else {
    showView('dashboard');
  }
});

document.getElementById('btn-relic-ok').addEventListener('click', () => {
  document.getElementById('modal-relic').classList.add('hidden');
  if (pendingCycle) {
    playCycleCinematic(pendingCycle);
    pendingCycle = null;
  } else {
    showView('dashboard');
  }
});

document.getElementById('btn-cycle-ok').addEventListener('click', () => {
  if (cycleAnimId) cancelAnimationFrame(cycleAnimId);
  document.getElementById('modal-cycle').classList.add('hidden');
  showView('dashboard');
});

document.getElementById('btn-tut-ok').addEventListener('click', () => {
  document.getElementById('modal-tutorial').classList.add('hidden');
});

/* NAVEGACIÓN Y BOTONES */
document.getElementById('btn-play').addEventListener('click', () => startLevel(State.currentLevel));
document.getElementById('btn-open-zones').addEventListener('click', () => showView('zones'));
document.getElementById('btn-open-shop').addEventListener('click', () => showView('shop'));
document.getElementById('btn-home').addEventListener('click', () => showView('dashboard'));
document.getElementById('btn-go-home').addEventListener('click', () => {
  document.getElementById('modal-gameover').classList.add('hidden');
  showView('dashboard');
});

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
  AdsManager.showRewardedAd({ buttonEl: e.currentTarget, onReward: applyRevive });
});

document.getElementById('btn-restart').addEventListener('click', () => {
  document.getElementById('modal-gameover').classList.add('hidden');
  startLevel(State.activeLevel);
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
  renderer.resize();
  if (views.game.classList.contains('active')) updateGameUI();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

function loop(t) {
  if (views.game.classList.contains('active')) {
    renderer.drawBoard();
  } else if (views.dashboard.classList.contains('active')) {
    renderer.drawDashboardBg(getLevelInfo(State.currentLevel).phase, t);
  }
  requestAnimationFrame(loop);
}

setupFullscreenButtons();
updateAllUI();
requestAnimationFrame(loop);
