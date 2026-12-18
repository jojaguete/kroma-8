import { GRID_SIZE } from './config.js';
import { State } from './state.js';

export class Renderer {
  constructor(boardCanvas, sceneCanvas) {
    this.boardCanvas = boardCanvas;
    this.ctx = boardCanvas.getContext('2d');
    this.sceneCanvas = sceneCanvas;
    this.sctx = sceneCanvas.getContext('2d');
    this.particles = [];
    this.cellSize = 40;
    this.hover = null;
    this.resize();
  }

  resize() {
    const parent = this.boardCanvas.parentElement;
    const size = Math.max(200, Math.min(parent.clientWidth - 16, parent.clientHeight - 16, 350));
    this.boardCanvas.width = size;
    this.boardCanvas.height = size;
    this.cellSize = size / GRID_SIZE;

    this.sceneCanvas.width = this.sceneCanvas.clientWidth || 380;
    this.sceneCanvas.height = this.sceneCanvas.clientHeight || 52;
  }

  spawnParticles(r, c, color) {
    const x = (c + 0.5) * this.cellSize;
    const y = (r + 0.5) * this.cellSize;
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.8;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color,
      });
    }
  }

  drawBlock(x, y, s, color, alpha = 1) {
    const ctx = this.ctx;
    const pad = 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, s - pad * 2, s - pad * 2, 6);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(x + pad + 2, y + pad + 2, s - pad * 2 - 4, (s - pad * 2) * 0.35, 4);
    ctx.fill();
    ctx.restore();
  }

  drawBoard() {
    const ctx = this.ctx;
    const s = this.cellSize;
    ctx.clearRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        ctx.beginPath();
        ctx.roundRect(c * s + 2, r * s + 2, s - 4, s - 4, 6);
        ctx.fill();

        if (State.grid[r][c]) {
          this.drawBlock(c * s, r * s, s, State.grid[r][c]);
        }

        if (State.frost[r][c]) {
          ctx.save();
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.roundRect(c * s + 3, r * s + 3, s - 6, s - 6, 6);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (this.hover && this.hover.piece && this.hover.valid) {
      const { piece, row, col } = this.hover;
      const previewColor = piece.isCore ? '#fbbf24' : piece.color;
      piece.shape.forEach((line, r) => {
        line.forEach((cell, c) => {
          if (cell) this.drawBlock((col + c) * s, (row + r) * s, s, previewColor, 0.45);
        });
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.particles = this.particles.filter((p) => p.life > 0);
    this.particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawScene(progress, color, relicType = 'lantern') {
    const ctx = this.sctx;
    const w = this.sceneCanvas.width;
    const h = this.sceneCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = progress * 16;

    if (relicType === 'lantern') {
      ctx.globalAlpha = 0.25 + progress * 0.75;
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 18, 28, 34, 10);
      ctx.stroke();
      ctx.globalAlpha = 0.08 + progress * 0.45;
      ctx.fill();
    } else if (relicType === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 20 : 9;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.25 + progress * 0.75;
      ctx.stroke();
      ctx.globalAlpha = 0.08 + progress * 0.45;
      ctx.fill();
    } else if (relicType === 'eclipse') {
      ctx.globalAlpha = 0.25 + progress * 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.08 + progress * 0.5;
      ctx.beginPath();
      ctx.arc(cx - 6, cy - 2, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (relicType === 'prism') {
      ctx.globalAlpha = 0.25 + progress * 0.75;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 20);
      ctx.lineTo(cx + 18, cy + 16);
      ctx.lineTo(cx - 18, cy + 16);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.08 + progress * 0.45;
      ctx.fill();
    } else {
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(cx, h - 4);
        ctx.rotate((i - 2) * 0.28);
        ctx.beginPath();
        ctx.ellipse(0, -22, 8, 22, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.25 + progress * 0.75;
        ctx.stroke();
        ctx.globalAlpha = 0.08 + progress * 0.35;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
