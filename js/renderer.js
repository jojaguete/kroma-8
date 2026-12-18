import { GRID_SIZE } from './config.js';
import { State } from './state.js';

export class Renderer {
  constructor(boardCanvas, sceneCanvas, dashBgCanvas) {
    this.boardCanvas = boardCanvas;
    this.ctx = boardCanvas.getContext('2d');
    this.sceneCanvas = sceneCanvas;
    this.sctx = sceneCanvas.getContext('2d');
    this.dashBgCanvas = dashBgCanvas;
    this.dctx = dashBgCanvas.getContext('2d');
    this.particles = [];
    this.cellSize = 40;
    this.hover = null;
    this.stars = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.6,
      p: Math.random() * Math.PI * 2,
    }));
    this.resize();
  }

  resize() {
    const parent = this.boardCanvas.parentElement;
    if (parent && parent.clientWidth > 0) {
      const size = Math.max(220, Math.min(parent.clientWidth - 16, parent.clientHeight - 16, 360));
      this.boardCanvas.width = size;
      this.boardCanvas.height = size;
      this.cellSize = size / GRID_SIZE;
    }
    this.sceneCanvas.width = 48;
    this.sceneCanvas.height = 48;
    this.dashBgCanvas.width = window.innerWidth;
    this.dashBgCanvas.height = window.innerHeight;
  }

  spawnParticles(r, c, color) {
    const x = (c + 0.5) * this.cellSize;
    const y = (r + 0.5) * this.cellSize;
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 2.6;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color });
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

  drawFrostCell(x, y, s) {
    const ctx = this.ctx;
    const pad = 2;
    const w = s - pad * 2;
    const rx = x + pad;
    const ry = y + pad;
    ctx.save();
    const grad = ctx.createLinearGradient(rx, ry, rx + w, ry + w);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.48)');
    grad.addColorStop(0.5, 'rgba(125, 211, 252, 0.26)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.42)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(rx, ry, w, w, 7);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(rx + 4, ry + 2);
    ctx.lineTo(rx + w * 0.65, ry + 2);
    ctx.lineTo(rx + 2, ry + w * 0.65);
    ctx.lineTo(rx + 2, ry + 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    const cx = rx + w / 2;
    const cy = ry + w / 2;
    const r = w * 0.17;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
    ctx.moveTo(cx - r * 0.65, cy - r * 0.65); ctx.lineTo(cx + r * 0.65, cy + r * 0.65);
    ctx.moveTo(cx + r * 0.65, cy - r * 0.65); ctx.lineTo(cx - r * 0.65, cy + r * 0.65);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(rx, ry, w, w, 7);
    ctx.stroke();
    ctx.restore();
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
          this.drawFrostCell(c * s, r * s, s);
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

  drawDashboardBg(phase, t) {
    const ctx = this.dctx;
    const w = this.dashBgCanvas.width;
    const h = this.dashBgCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Estrellas sutiles
    this.stars.forEach((st) => {
      const alpha = 0.2 + 0.5 * Math.sin(t * 0.002 + st.p);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    });

    const cx = w / 2;
    const cy = h * 0.42;
    ctx.save();
    ctx.strokeStyle = phase.color;
    ctx.fillStyle = phase.color;

    if (phase.relic === 'lantern') {
      // Faro cósmico con haz de luz girando
      const sweep = Math.sin(t * 0.0008) * 0.45;
      ctx.save();
      ctx.translate(cx, h - 180);
      ctx.rotate(sweep);
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-90, -h);
      ctx.lineTo(90, -h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.moveTo(cx - 26, h);
      ctx.lineTo(cx - 12, h - 180);
      ctx.lineTo(cx + 12, h - 180);
      ctx.lineTo(cx + 26, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, h - 182, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (phase.relic === 'lotus') {
      ctx.translate(cx, cy + 40);
      ctx.globalAlpha = 0.16;
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4 + t * 0.0002);
        ctx.beginPath();
        ctx.ellipse(0, -68, 22, 68, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (phase.relic === 'star') {
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.00025);
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 110 : 42;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (phase.relic === 'eclipse') {
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(cx, cy, 88, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#060814';
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 8, 82, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 0.0004) * 0.18);
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -100);
      ctx.lineTo(95, 75);
      ctx.lineTo(-95, 75);
      ctx.closePath();
      ctx.stroke();
    }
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
    if (relicType === 'lantern') {
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.beginPath(); ctx.roundRect(cx - 12, cy - 15, 24, 30, 8); ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.45; ctx.fill();
    } else if (relicType === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 18 : 8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.3 + progress * 0.7; ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.45; ctx.fill();
    } else if (relicType === 'eclipse') {
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.5;
      ctx.beginPath(); ctx.arc(cx - 5, cy - 2, 13, 0, Math.PI * 2); ctx.fill();
    } else if (relicType === 'prism') {
      ctx.globalAlpha = 0.3 + progress * 0.7;
      ctx.beginPath(); ctx.moveTo(cx, cy - 17); ctx.lineTo(cx + 16, cy + 14); ctx.lineTo(cx - 16, cy + 14); ctx.closePath(); ctx.stroke();
      ctx.globalAlpha = 0.1 + progress * 0.45; ctx.fill();
    } else {
      for (let i = 0; i < 5; i++) {
        ctx.save(); ctx.translate(cx, h - 4); ctx.rotate((i - 2) * 0.28);
        ctx.beginPath(); ctx.ellipse(0, -18, 7, 18, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.3 + progress * 0.7; ctx.stroke();
        ctx.globalAlpha = 0.1 + progress * 0.35; ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
