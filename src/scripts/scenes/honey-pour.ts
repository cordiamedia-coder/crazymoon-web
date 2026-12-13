import { COLORS, TAU, clamp, mulberry32, type SceneFactory } from './utils';

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 12;
  let w = 1;
  let h = 1;
  let drips: { x: number; y: number; r: number; s: number }[] = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rand = mulberry32(33);
    drips = Array.from({ length: 18 }, () => ({
      x: rand() * w,
      y: rand() * h,
      r: rand() * 4 + 1,
      s: rand() * 0.5 + 0.4,
    }));
  }

  function draw(t: number) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1a1008');
    bg.addColorStop(0.55, '#2a170b');
    bg.addColorStop(1, COLORS.ink);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const moonR = Math.min(w, h) * 0.19;
    const moonY = h * 0.3;
    ctx.strokeStyle = 'rgba(201,162,39,.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, moonY, moonR, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(t / duration, 0, 1));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(201,162,39,.14)';
    ctx.beginPath();
    ctx.arc(cx, moonY, moonR, 0, TAU);
    ctx.stroke();

    const jarY = h * 0.48;
    const jarW = Math.min(w * 0.34, h * 0.3);
    const jarH = jarW * 0.85;
    ctx.fillStyle = 'rgba(243,232,215,.08)';
    ctx.strokeStyle = 'rgba(243,232,215,.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - jarW / 2, jarY - jarH / 2, jarW, jarH, jarW * 0.12);
    ctx.fill();
    ctx.stroke();

    const fillH = jarH * 0.68 * clamp(t / (duration * 0.45), 0, 1);
    ctx.fillStyle = 'rgba(201,162,39,.55)';
    ctx.beginPath();
    ctx.roundRect(cx - jarW / 2 + 4, jarY + jarH / 2 - fillH - 4, jarW - 8, fillH, jarW * 0.08);
    ctx.fill();

    const streamTop = moonY + moonR * 0.2;
    const streamBottom = jarY - jarH / 2;
    const streamG = ctx.createLinearGradient(0, streamTop, 0, streamBottom);
    streamG.addColorStop(0, 'rgba(243,232,215,.75)');
    streamG.addColorStop(1, 'rgba(201,162,39,.95)');
    ctx.strokeStyle = streamG;
    ctx.lineWidth = Math.max(8, w * 0.016);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, streamTop);
    for (let y = streamTop; y <= streamBottom; y += 6) {
      const p = (y - streamTop) / Math.max(1, streamBottom - streamTop);
      ctx.lineTo(cx + Math.sin(p * 6 + t * 1.8) * (3 + p * 4), y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(201,162,39,.5)';
    for (const drip of drips) {
      const y = (drip.y + t * 12 * drip.s) % h;
      ctx.globalAlpha = 0.25 + 0.35 * drip.s;
      ctx.beginPath();
      ctx.ellipse(drip.x, y, drip.r * 0.5, drip.r * 1.6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const glow = ctx.createRadialGradient(cx, moonY, 0, cx, moonY, moonR * 2.2);
    glow.addColorStop(0, 'rgba(201,162,39,.22)');
    glow.addColorStop(1, 'rgba(201,162,39,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  resize();

  return {
    duration,
    seek(time) {
      draw(Math.max(0, Math.min(duration, time)));
    },
    resize,
    destroy() {},
  };
};

export default createScene;
