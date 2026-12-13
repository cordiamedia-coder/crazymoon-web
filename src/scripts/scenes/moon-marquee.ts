import { COLORS, TAU, mulberry32, type SceneFactory } from './utils';

type Star = { x: number; y: number; r: number; a: number };

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 12;
  let w = 1;
  let h = 1;
  let stars: Star[] = [];

  function build() {
    const rand = mulberry32(7);
    stars = Array.from({ length: 220 }, () => ({
      x: rand() * w,
      y: rand() * h,
      r: rand() * 1.5 + 0.35,
      a: rand() * 0.7 + 0.15,
    }));
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function moon(cx: number, cy: number, r: number) {
    const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.2);
    glow.addColorStop(0, 'rgba(201,162,39,.22)');
    glow.addColorStop(1, 'rgba(201,162,39,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.2, 0, TAU);
    ctx.fill();

    const body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
    body.addColorStop(0, '#f7efdf');
    body.addColorStop(0.55, '#e7d3ae');
    body.addColorStop(1, '#b8945a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
    const craters: [number, number, number][] = [
      [-0.32, -0.18, 0.14],
      [0.12, -0.4, 0.08],
      [0.38, 0.05, 0.11],
      [-0.12, 0.36, 0.09],
      [0.2, 0.42, 0.06],
      [-0.46, 0.2, 0.05],
      [0.42, -0.34, 0.05],
      [-0.02, -0.05, 0.04],
    ];
    for (const [dx, dy, rr] of craters) {
      ctx.fillStyle = 'rgba(90,68,40,.16)';
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,248,230,.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + dx * r - 1, cy + dy * r - 1, rr * r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function can(x: number, y: number, scale: number, angle: number, accent: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    const g = ctx.createLinearGradient(-14, 0, 14, 0);
    g.addColorStop(0, '#2c2418');
    g.addColorStop(0.45, accent);
    g.addColorStop(1, '#5a4416');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-14, -30, 28, 60, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(243,232,215,.5)';
    ctx.fillRect(-14, -26, 28, 2);
    ctx.fillRect(-14, 24, 28, 2);
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = COLORS.bone;
    ctx.beginPath();
    ctx.arc(2, -2, 5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function draw(t: number) {
    const sky = ctx.createRadialGradient(w * 0.62, h * 0.36, 0, w * 0.55, h * 0.5, Math.max(w, h) * 0.95);
    sky.addColorStop(0, '#171320');
    sky.addColorStop(0.55, '#0d0a14');
    sky.addColorStop(1, COLORS.ink);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    for (const star of stars) {
      const twinkle = 0.6 + 0.4 * Math.sin(t * 1.3 + star.x * 0.03);
      ctx.globalAlpha = star.a * twinkle;
      ctx.fillStyle = COLORS.bone;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const r = Math.min(w, h) * 0.22;
    const cx = w * 0.68;
    const cy = h * 0.36;
    moon(cx, cy, r);

    for (let i = 0; i < 36; i += 1) {
      const angle = (i / 36) * TAU - Math.PI / 2;
      const radius = r * 1.16;
      const bx = cx + Math.cos(angle) * radius;
      const by = cy + Math.sin(angle) * radius;
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * TAU * 0.5 + i * 0.7));
      ctx.globalAlpha = pulse;
      ctx.fillStyle = COLORS.brass;
      ctx.shadowColor = COLORS.brass;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.6, r * 0.018), 0, TAU);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    const orbit = t * 0.06;
    can(cx + Math.cos(orbit) * r * 1.42, cy + Math.sin(orbit) * r * 0.72 + r * 0.55, r / 150, Math.sin(orbit) * 0.12, '#c9a227');
    can(cx + Math.cos(orbit + 2.1) * r * 1.28, cy + Math.sin(orbit + 2.1) * r * 0.6 - r * 0.38, r / 190, Math.cos(orbit) * 0.16, '#b4552d');
    can(cx + Math.cos(orbit + 4.2) * r * 1.5, cy + Math.sin(orbit + 4.2) * r * 0.8 + r * 0.1, r / 230, Math.sin(orbit + 1) * 0.2, '#bfe3f2');

    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    vignette.addColorStop(0, 'rgba(7,6,11,0)');
    vignette.addColorStop(1, 'rgba(7,6,11,.72)');
    ctx.fillStyle = vignette;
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
