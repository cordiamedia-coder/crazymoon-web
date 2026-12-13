import { COLORS, TAU, easeOutCubic, mulberry32, type SceneFactory } from './utils';

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 10;
  let w = 1;
  let h = 1;
  let bubbles: { x: number; y: number; r: number; s: number }[] = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rand = mulberry32(21);
    bubbles = Array.from({ length: 40 }, () => ({
      x: rand(),
      y: rand(),
      r: rand() * 2.4 + 0.8,
      s: rand() * 0.6 + 0.4,
    }));
  }

  function draw(t: number) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    bg.addColorStop(0, '#191521');
    bg.addColorStop(1, COLORS.ink);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glassW = Math.min(w * 0.3, h * 0.42);
    const glassH = Math.min(h * 0.62, w * 0.72);
    const cx = w * 0.5;
    const top = h * 0.5 - glassH * 0.5;
    const bottom = top + glassH;
    const topHalf = glassW * 0.5;
    const bottomHalf = glassW * 0.4;

    const fill = easeOutCubic(t / duration);
    const level = bottom - glassH * 0.82 * fill;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, top);
    ctx.lineTo(cx + topHalf, top);
    ctx.lineTo(cx + bottomHalf, bottom);
    ctx.lineTo(cx - bottomHalf, bottom);
    ctx.closePath();
    ctx.clip();

    const liquid = ctx.createLinearGradient(cx, level, cx, bottom);
    liquid.addColorStop(0, '#e6b04a');
    liquid.addColorStop(0.55, '#c9821f');
    liquid.addColorStop(1, '#7a4610');
    ctx.fillStyle = liquid;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, level);
    for (let x = -topHalf; x <= topHalf; x += 4) {
      const wave = Math.sin((x / topHalf) * Math.PI * 2 + t * 2.2) * 3;
      ctx.lineTo(cx + x, level + wave);
    }
    ctx.lineTo(cx + bottomHalf, bottom);
    ctx.lineTo(cx - bottomHalf, bottom);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(247,239,223,.85)';
    for (const bubble of bubbles) {
      const y = bottom - ((bubble.y * glassH + t * 18 * bubble.s) % (glassH * 0.9));
      if (y < level) continue;
      ctx.globalAlpha = 0.35 + 0.4 * bubble.s;
      ctx.beginPath();
      ctx.arc(cx + (bubble.x - 0.5) * glassW * 0.6, y, bubble.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(247,239,223,.92)';
    ctx.beginPath();
    ctx.ellipse(cx, level, topHalf * 0.92, 9 + Math.sin(t * 2) * 1.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(243,232,215,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, top);
    ctx.lineTo(cx - bottomHalf, bottom);
    ctx.moveTo(cx + topHalf, top);
    ctx.lineTo(cx + bottomHalf, bottom);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(243,232,215,.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, bottom, bottomHalf, 8, 0, 0, TAU);
    ctx.stroke();

    const halo = ctx.createRadialGradient(cx, bottom - glassH * 0.3, 0, cx, bottom - glassH * 0.3, glassW * 1.3);
    halo.addColorStop(0, 'rgba(201,162,39,.18)');
    halo.addColorStop(1, 'rgba(201,162,39,0)');
    ctx.fillStyle = halo;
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
