import { COLORS, TAU, type SceneFactory } from './utils';

const CITIES = [
  { name: 'Cholula', lat: 19.06, lon: -98.3, origin: true },
  { name: 'CDMX', lat: 19.43, lon: -99.13 },
  { name: 'Guadalajara', lat: 20.67, lon: -103.35 },
  { name: 'Monterrey', lat: 25.68, lon: -100.31 },
  { name: 'Los Ángeles', lat: 34.05, lon: -118.24 },
  { name: 'Madrid', lat: 40.42, lon: -3.7 },
  { name: 'Tokio', lat: 35.68, lon: 139.69 },
];

const createScene: SceneFactory = (canvas) => {
  const ctx = canvas.getContext('2d')!;
  const duration = 10;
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

  function project(lat: number, lon: number, cx: number, cy: number, r: number) {
    const phi = (lat * Math.PI) / 180;
    const lambda = ((lon + 60) * Math.PI) / 180;
    const x = Math.cos(phi) * Math.sin(lambda);
    const y = Math.sin(phi);
    return { x: cx + x * r, y: cy - y * r, visible: Math.cos(lambda) > 0 };
  }

  function draw(t: number) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    bg.addColorStop(0, '#17131f');
    bg.addColorStop(1, COLORS.ink);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const r = Math.min(w * 0.3, h * 0.4);

    const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.5);
    halo.addColorStop(0, 'rgba(201,162,39,.16)');
    halo.addColorStop(1, 'rgba(201,162,39,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.5, 0, TAU);
    ctx.fill();

    const globe = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    globe.addColorStop(0, '#2a2115');
    globe.addColorStop(1, '#0b0910');
    ctx.fillStyle = globe;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = 'rgba(201,162,39,.22)';
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      const phi = (lat * Math.PI) / 180;
      ctx.beginPath();
      ctx.ellipse(cx, cy - Math.sin(phi) * r, Math.cos(phi) * r, Math.cos(phi) * r * 0.18, 0, 0, TAU);
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      const lambda = ((lon + 60) * Math.PI) / 180;
      const rx = Math.abs(Math.cos(lambda)) * r;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, r, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(201,162,39,.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();

    const origin = project(19.06, -98.3, cx, cy, r);
    for (const city of CITIES) {
      if (city.origin) continue;
      const target = project(city.lat, city.lon, cx, cy, r);
      const mx = (origin.x + target.x) / 2;
      const my = (origin.y + target.y) / 2 - r * 0.32;
      ctx.strokeStyle = target.visible ? 'rgba(191,227,242,.6)' : 'rgba(201,162,39,.32)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 9]);
      ctx.lineDashOffset = -t * 26;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo(mx, my, target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const pulse = 0.5 + 0.5 * Math.sin(t * 2 + city.lat);
      ctx.fillStyle = target.visible ? COLORS.moon : 'rgba(201,162,39,.5)';
      ctx.globalAlpha = 0.4 + 0.6 * pulse;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 3.2 + pulse * 1.6, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = COLORS.brass;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 10 + Math.sin(t * 3) * 3, 0, TAU);
    ctx.stroke();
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
