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
    const size = Math.max(220, Math.min(parent.clientWidth - 16, parent.clientHeight - 16, 360));
    this.boardCanvas.width = size;
    this.boardCanvas.height = size;
    this.cellSize = size / GRID_SIZE;

    this.sceneCanvas.width = 48;
    this.sceneCanvas.height = 48;
  }

  spawnParticles(r, c, color) {
    const x = (c + 0.5) * this.cellSize;
    const y = (r + 0.5) * this.cellSize;
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 2.6;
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
    const w = s - pad * 2;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x + pad, y + pad, w, w, 7);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.roundRect(x + pad + 2, y + pad + 2, w - 4, w * 0.34, 4);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.roundRect(x + pad + 2, y + pad + w * 0.72, w - 4, w * 0.22, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawBoard() {
    const ctx = this.ctx;
    const s = this.cellSize;
    ctx.clearRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        ctx.fillStyle = 'rgba(255,255,255,0.055)';
        ctx.beginPath();
        ctx.roundRect(c * s + 2, r * s + 2, s - 4, s - 4, 7);
        ctx.fill();

        if (State.grid[r][c]) {
          this.drawBlock(c * s, r * s, s, State.grid[r][c]);
        }

        if (State.frost[r][c]) {
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(c * s + 3, r * s + 3, s - 6, s - 6, 7);
          ctx.stroke();
        }
      }
    }

    if (this.hover && this.hover.piece && this.hover.valid) {
      const { piece, row, col } = this.hover;
      const previewColor = piece.isCore ? '#fbbf24' : piece.color;
      piece.shape.forEach((line, r) => {
        line.forEach((cell, c) => {
          if (cell) this.drawBlock((col + c) * s, (row + r) * s, s, previewColor, 0.42);
        });
      });
    }

    if (this.particles.length > 0) {
      this.particles = this.particles.filter((p) => p.life > 0);
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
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

    if (relicType === 'lantern') {
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.beginPath();
      ctx.roundRect(cx - 12, cy - 15, 24, 30, 8);
      ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.45;
      ctx.fill();
    } else if (relicType === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 18 : 8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.45;
      ctx.fill();
    } else if (relicType === 'eclipse') {
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.5;
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 2, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (relicType === 'prism') {
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 17);
      ctx.lineTo(cx + 16, cy + 14);
      ctx.lineTo(cx - 16, cy + 14);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.45;
      ctx.fill();
    } else {
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(cx, h - 4);
        ctx.rotate((i - 2) * 0.28);
        ctx.beginPath();
        ctx.ellipse(0, -18, 7, 18, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.3 + progress * 0.7;
        ctx.stroke();
        ctx.globalAlpha = 0.1 + progress * 0.35;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
