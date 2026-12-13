import { COLORS, TAU, mulberry32, type SceneFactory } from './utils';

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 8;
  let w = 1;
  let h = 1;
  let steam: { x: number; y: number; r: number; s: number; o: number }[] = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rand = mulberry32(44);
    steam = Array.from({ length: 60 }, () => ({
      x: rand(),
      y: rand(),
      r: rand() * 42 + 12,
      s: rand() * 0.5 + 0.4,
      o: rand() * 0.5 + 0.12,
    }));
  }

  function draw(t: number) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1b120b');
    bg.addColorStop(0.6, '#120d09');
    bg.addColorStop(1, COLORS.ink);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const arch = ctx.createRadialGradient(w * 0.5, h * 0.18, 0, w * 0.5, h * 0.18, h * 0.7);
    arch.addColorStop(0, 'rgba(201,162,39,.28)');
    arch.addColorStop(0.5, 'rgba(180,85,45,.08)');
    arch.addColorStop(1, 'rgba(7,6,11,0)');
    ctx.fillStyle = arch;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(7,6,11,.55)';
    ctx.beginPath();
    ctx.roundRect(w * 0.12, h * 0.08, w * 0.76, h * 0.14, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.brass;
    for (let i = 0; i < 22; i += 1) {
      const x = w * 0.15 + (i / 21) * w * 0.7;
      const blink = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.5));
      ctx.globalAlpha = blink;
      ctx.beginPath();
      ctx.arc(x, h * 0.2, 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const puff of steam) {
      const y = ((puff.y - (t * 0.02 * puff.s)) % 1 + 1) % 1;
      const x = puff.x + Math.sin(t * 0.6 + puff.y * 8) * 0.01;
      const px = x * w;
      const py = y * h;
      const g = ctx.createRadialGradient(px, py, 0, px, py, puff.r);
      g.addColorStop(0, `rgba(243,232,215,${puff.o * 0.18})`);
      g.addColorStop(1, 'rgba(243,232,215,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, puff.r, 0, TAU);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(7,6,11,.7)';
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
    ctx.strokeStyle = 'rgba(201,162,39,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.82);
    ctx.lineTo(w, h * 0.82);
    ctx.stroke();

    const warm = ctx.createRadialGradient(w * 0.5, h * 0.9, 0, w * 0.5, h * 0.75, h * 0.6);
    warm.addColorStop(0, 'rgba(180,85,45,.22)');
    warm.addColorStop(1, 'rgba(180,85,45,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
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
