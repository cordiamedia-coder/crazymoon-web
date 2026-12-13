import { COLORS, TAU, type SceneFactory } from './utils';

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 8;
  let w = 1;
  let h = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function phaseDisc(cx: number, cy: number, r: number, phase: number) {
    ctx.fillStyle = 'rgba(243,232,215,.1)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
    ctx.fillStyle = '#e9dcc4';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0b0912';
    ctx.beginPath();
    ctx.arc(cx + r * 2 * phase, cy, r, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(201,162,39,.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
  }

  function draw(t: number) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    bg.addColorStop(0, '#14101d');
    bg.addColorStop(1, COLORS.ink);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rx = Math.min(w * 0.38, h * 0.62);
    const ry = rx * 0.46;
    const r = Math.min(w, h) * 0.055;

    for (let i = 0; i < 8; i += 1) {
      const angle = -Math.PI / 2 + (i / 8) * TAU + t * 0.04;
      const x = cx + Math.cos(angle) * rx;
      const y = cy + Math.sin(angle) * ry;
      ctx.globalAlpha = 0.55 + 0.45 * Math.cos(angle);
      phaseDisc(x, y, r, i / 8);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 0.5) * 0.04);
    ctx.fillStyle = 'rgba(14,12,21,.92)';
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-Math.min(w * 0.22, 250), -Math.min(h * 0.13, 96), Math.min(w * 0.44, 500), Math.min(h * 0.26, 192), 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.brass;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.letterSpacing = '3px';
    ctx.fillText('CLUB LUNÁTICO', 0, -34);
    ctx.fillStyle = COLORS.bone;
    ctx.font = 'italic 600 38px "Fraunces Variable", serif';
    ctx.fillText('Primera fila.', 0, 16);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '400 12px "Space Grotesk Variable", sans-serif';
    ctx.fillText('2026', 0, 46);
    ctx.restore();
  }

  resize();

  return {
    duration,
    seek(time) {
      draw(((time % duration) + duration) % duration);
    },
    resize,
    destroy() {},
  };
};

export default createScene;
