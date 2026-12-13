import { TAU, mulberry32, type SceneFactory } from './utils';

type Hop = { x: number; y: number; s: number; rot: number; speed: number; alpha: number };

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 9;
  let w = 1;
  let h = 1;
  let hops: Hop[] = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rand = mulberry32(55);
    hops = Array.from({ length: 50 }, () => ({
      x: rand(),
      y: rand(),
      s: rand() * 0.8 + 0.5,
      rot: rand() * TAU,
      speed: rand() * 0.5 + 0.4,
      alpha: rand() * 0.4 + 0.2,
    }));
  }

  function hop(x: number, y: number, scale: number, rot: number, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#7c8f3a';
    for (let i = 0; i < 5; i += 1) {
      const yy = -18 + i * 9;
      const ww = 14 - i * 1.6;
      ctx.beginPath();
      ctx.ellipse(0, yy, ww, 5.5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(201,162,39,.55)';
      ctx.beginPath();
      ctx.ellipse(-ww * 0.3, yy - 1, ww * 0.35, 2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#7c8f3a';
    }
    ctx.strokeStyle = 'rgba(243,232,215,.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 24);
    ctx.stroke();
    ctx.restore();
  }

  function draw(t: number) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#100d12');
    bg.addColorStop(0.55, '#151018');
    bg.addColorStop(1, '#090810');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const orb = ctx.createRadialGradient(w * 0.78, h * 0.22, 0, w * 0.78, h * 0.22, h * 0.5);
    orb.addColorStop(0, 'rgba(124,143,58,.16)');
    orb.addColorStop(1, 'rgba(124,143,58,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    for (const item of hops) {
      const y = ((item.y - t * 0.012 * item.speed) % 1 + 1) % 1;
      const x = (item.x + Math.sin(t * 0.5 + item.y * 9) * 0.012 + 1) % 1;
      const px = x * w;
      const py = y * h;
      if (px < 0 || px > w || py < 0 || py > h) continue;
      hop(px, py, Math.min(w, h) * 0.0028 * item.s, item.rot + Math.sin(t * 0.4 + item.x * 5) * 0.12, item.alpha);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(201,162,39,.5)';
    for (let i = 0; i < 70; i += 1) {
      const x = ((i * 0.618033 + t * 0.004) % 1) * w;
      const y = ((i * 0.414213 - t * 0.01) % 1 + 1) % 1 * h;
      ctx.globalAlpha = 0.15 + 0.25 * Math.sin(i + t);
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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
