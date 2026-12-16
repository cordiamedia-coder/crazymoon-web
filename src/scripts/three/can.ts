import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';

type Lang = 'es' | 'en';

const TAU = Math.PI * 2;

type SpacedCanvasContext = CanvasRenderingContext2D & { letterSpacing?: string };

// Canvas letterSpacing is widely supported but not in every TypeScript DOM lib version.
function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  const spaced: SpacedCanvasContext = ctx;
  spaced.letterSpacing = value;
}

function drawLabel(ctx: CanvasRenderingContext2D, lang: Lang) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#17101f');
  bg.addColorStop(0.55, '#08060d');
  bg.addColorStop(1, '#1b120c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Edge shading so the cylinder wrap reads as a curved can.
  const edge = ctx.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, 'rgba(7, 6, 11, 0.7)');
  edge.addColorStop(0.14, 'rgba(7, 6, 11, 0)');
  edge.addColorStop(0.86, 'rgba(7, 6, 11, 0)');
  edge.addColorStop(1, 'rgba(7, 6, 11, 0.7)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);

  // Deterministic star field.
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 110; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = rand() * 1.4 + 0.3;
    ctx.globalAlpha = 0.15 + rand() * 0.45;
    ctx.fillStyle = i % 7 === 0 ? '#bfe3f2' : '#f3e8d7';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Side honeycomb hints near the seams.
  const hex = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i + Math.PI / 6;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.32)';
  ctx.lineWidth = 2;
  for (const [cx, cy] of [
    [120, 372],
    [168, 400],
    [72, 400],
    [904, 372],
    [856, 400],
    [952, 400],
  ]) {
    hex(cx, cy, 26);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Moon emblem.
  const moon = ctx.createRadialGradient(512, 92, 5, 512, 92, 38);
  moon.addColorStop(0, '#fdf3dc');
  moon.addColorStop(0.72, '#efcf88');
  moon.addColorStop(1, '#c9a227');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(512, 92, 36, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 15, 25, 0.78)';
  ctx.beginPath();
  ctx.arc(526, 82, 31, 0, TAU);
  ctx.fill();

  ctx.fillStyle = '#c9a227';
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
  setLetterSpacing(ctx, '6px');
  ctx.fillText('CRAZY MOON', 512, 160);

  ctx.fillStyle = '#f3e8d7';
  ctx.font = '600 54px "Fraunces Variable", Georgia, "Times New Roman", serif';
  ctx.fillText(lang === 'es' ? 'HIDROMIEL' : 'MEAD', 512, 232);

  ctx.strokeStyle = 'rgba(201, 162, 39, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(374, 272);
  ctx.lineTo(478, 272);
  ctx.moveTo(546, 272);
  ctx.lineTo(650, 272);
  ctx.stroke();

  ctx.fillStyle = '#bfe3f2';
  ctx.font = '500 19px "JetBrains Mono", ui-monospace, monospace';
  setLetterSpacing(ctx, '2px');
  ctx.fillText(lang === 'es' ? 'DULCE · 11.5% ABV' : 'SWEET · 11.5% ABV', 512, 306);

  ctx.fillStyle = 'rgba(243, 232, 215, 0.72)';
  ctx.font = '400 14px "JetBrains Mono", ui-monospace, monospace';
  setLetterSpacing(ctx, '1.5px');
  ctx.fillText(lang === 'es' ? 'HECHO EN CHOLULA, PUEBLA' : 'MADE IN CHOLULA, PUEBLA', 512, 376);

  ctx.fillStyle = 'rgba(201, 162, 39, 0.85)';
  ctx.font = '400 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('EST. 2017', 512, 416);

  setLetterSpacing(ctx, '0px');
}

function makeLabelTexture(lang: Lang, anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  drawLabel(ctx, lang);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const fonts = document.fonts;
  if (fonts?.load) {
    Promise.all([
      fonts.load('600 54px "Fraunces Variable"'),
      fonts.load('500 19px "JetBrains Mono"'),
    ])
      .then(() => {
        drawLabel(ctx, lang);
        texture.needsUpdate = true;
      })
      .catch(() => {});
  }
  return texture;
}

function trackEvent(name: string, params: Record<string, string>) {
  window.gtag?.('event', name, params);
}

export function mountCan(root: HTMLElement, options: { lang?: Lang } = {}) {
  const host = root.querySelector<HTMLElement>('[data-can-canvas]');
  if (!host) return;

  const lang: Lang = options.lang === 'en' ? 'en' : 'es';
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.set(0, 0.34, 4.9);
  camera.lookAt(0, 0.02, 0);

  scene.add(new AmbientLight(0xf3e8d7, 1.05));
  const key = new DirectionalLight(0xffe4b8, 3.4);
  key.position.set(2.8, 3.6, 4.2);
  scene.add(key);
  const fill = new DirectionalLight(0xbfe3f2, 1.7);
  fill.position.set(-3.2, 1.2, 2.4);
  scene.add(fill);
  const rim = new PointLight(0xc9a227, 14, 9);
  rim.position.set(0.4, -1.4, -2.2);
  scene.add(rim);

  const group = new Group();
  scene.add(group);

  const labelTexture = makeLabelTexture(lang, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const labelMaterial = new MeshStandardMaterial({ map: labelTexture, roughness: 0.42, metalness: 0.1 });
  const metal = new MeshStandardMaterial({ color: 0xd8d2c4, metalness: 0.88, roughness: 0.26 });

  const body = new Mesh(new CylinderGeometry(0.62, 0.62, 1.84, 96, 1, true), labelMaterial);
  group.add(body);

  const lidGeo = new CylinderGeometry(0.6, 0.6, 0.055, 64);
  const topLid = new Mesh(lidGeo, metal);
  topLid.position.y = 0.94;
  group.add(topLid);
  const bottomLid = new Mesh(lidGeo, metal);
  bottomLid.position.y = -0.94;
  group.add(bottomLid);

  const rimGeo = new TorusGeometry(0.605, 0.028, 14, 72);
  const topRim = new Mesh(rimGeo, metal);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.915;
  group.add(topRim);
  const bottomRim = new Mesh(rimGeo, metal);
  bottomRim.rotation.x = Math.PI / 2;
  bottomRim.position.y = -0.915;
  group.add(bottomRim);

  const tab = new Mesh(new TorusGeometry(0.1, 0.017, 10, 32), metal);
  tab.rotation.x = Math.PI / 2;
  tab.position.set(0.04, 0.976, 0.03);
  group.add(tab);

  const resize = () => {
    const rect = host.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  let pointerX = 0;
  let pointerY = 0;
  let interacted = false;
  let currentY = 0;
  let currentX = 0;
  let visible = false;
  let running = false;
  let raf = 0;
  let startedAt = 0;

  const scrollProgress = () => {
    const rect = root.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    return MathUtils.clamp((vh - rect.top) / (vh + rect.height), 0, 1);
  };

  const render = (elapsed: number) => {
    const targetY = (scrollProgress() - 0.5) * 1.8 + pointerX * 0.55;
    const targetX = pointerY * 0.16;
    currentY += (targetY - currentY) * 0.085;
    currentX += (targetX - currentX) * 0.085;
    // The cylinder UV seam starts at +Z; offset by PI so the label center faces the camera.
    group.rotation.y = Math.PI + currentY;
    group.rotation.x = currentX;
    group.rotation.z = Math.sin(elapsed * 0.5) * 0.015;
    group.position.y = Math.sin(elapsed * 0.85) * 0.055;
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    if (!visible || document.hidden) {
      running = false;
      return;
    }
    running = true;
    render((now - startedAt) / 1000);
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || !visible || document.hidden) return;
    running = true;
    startedAt = performance.now();
    raf = requestAnimationFrame(loop);
  };

  const onPointerMove = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    pointerX = MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointerY = MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    if (!interacted) {
      interacted = true;
      trackEvent('can_3d_interact', { source: 'home-hidromiel' });
    }
  };
  const onPointerLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };

  root.addEventListener('pointermove', onPointerMove, { passive: true });
  root.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
      else {
        running = false;
        cancelAnimationFrame(raf);
      }
    },
    { threshold: 0.05 },
  );
  intersection.observe(root);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else {
      start();
    }
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    root.classList.remove('is-3d');
  });

  resize();
  render(0);
  requestAnimationFrame(() => root.classList.add('is-3d'));
}
