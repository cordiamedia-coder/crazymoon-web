import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  Shape,
  TorusGeometry,
  Vector2,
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

  // Subtle darkening where the sleeve meets the shoulder and base.
  const seam = ctx.createLinearGradient(0, 0, 0, h);
  seam.addColorStop(0, 'rgba(7, 6, 11, 0.55)');
  seam.addColorStop(0.07, 'rgba(7, 6, 11, 0)');
  seam.addColorStop(0.92, 'rgba(7, 6, 11, 0)');
  seam.addColorStop(1, 'rgba(7, 6, 11, 0.6)');
  ctx.fillStyle = seam;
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

// Studio-style equirectangular light probe so the aluminium reads as metal.
function makeEnvironment(renderer: WebGLRenderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#1b1722');
  sky.addColorStop(0.24, '#4a4136');
  sky.addColorStop(0.4, '#d8cdb8');
  sky.addColorStop(0.48, '#b9ad95');
  sky.addColorStop(0.54, '#2a231b');
  sky.addColorStop(0.78, '#120d16');
  sky.addColorStop(1, '#07060b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  const softbox = (x: number, y: number, rx: number, ry: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  softbox(112, 84, 74, 74, 'rgba(255, 246, 226, 0.98)');
  softbox(398, 78, 54, 54, 'rgba(191, 227, 242, 0.72)');
  softbox(256, 112, 96, 96, 'rgba(224, 165, 58, 0.22)');

  const texture = new CanvasTexture(canvas);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = SRGBColorSpace;

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(texture);
  texture.dispose();
  pmrem.dispose();
  return target.texture;
}

const R = 0.5;
const BODY_BOTTOM = -0.84;
const BODY_TOP = 0.66;
const SHOULDER_TOP = 0.825;
const NECK_TOP = 0.858;
const NECK_R = 0.405;
const BASE_BOTTOM = -0.936;
const BASE_R = 0.445;

function buildCan(labelTexture: CanvasTexture) {
  const can = new Group();

  const labelMaterial = new MeshPhysicalMaterial({
    map: labelTexture,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.6,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.9,
  });
  const metal = new MeshStandardMaterial({
    color: 0xe4e4e2,
    metalness: 1,
    roughness: 0.24,
    envMapIntensity: 1.05,
  });
  const metalShell = new MeshStandardMaterial({
    color: 0xdedcd5,
    metalness: 1,
    roughness: 0.3,
    envMapIntensity: 1,
    side: DoubleSide,
  });
  const metalInner = new MeshStandardMaterial({
    color: 0xa8a296,
    metalness: 1,
    roughness: 0.52,
    envMapIntensity: 0.72,
  });

  // Printed aluminium sleeve.
  const bodyHeight = BODY_TOP - BODY_BOTTOM;
  const body = new Mesh(new CylinderGeometry(R, R, bodyHeight, 160, 1, true), labelMaterial);
  body.position.y = (BODY_TOP + BODY_BOTTOM) / 2;
  can.add(body);

  // Tapered shoulder into the neck, smooth like a real drawn aluminium can.
  const shoulderPts: Vector2[] = [];
  const shoulderSteps = 20;
  for (let i = 0; i <= shoulderSteps; i++) {
    const t = i / shoulderSteps;
    const y = MathUtils.lerp(BODY_TOP, SHOULDER_TOP, t);
    const r = R - (R - NECK_R) * Math.pow(t, 1.85);
    shoulderPts.push(new Vector2(r, y));
  }
  shoulderPts.push(new Vector2(NECK_R, NECK_TOP));
  can.add(new Mesh(new LatheGeometry(shoulderPts, 128), metalShell));

  // Top double seam (rolled lip).
  const topRim = new Mesh(new TorusGeometry(NECK_R + 0.006, 0.02, 18, 128), metal);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = NECK_TOP + 0.004;
  can.add(topRim);

  // Recessed lid panel with countersink.
  const lid = new Mesh(new CylinderGeometry(0.386, 0.386, 0.012, 96), metalInner);
  lid.position.y = 0.842;
  can.add(lid);
  const countersink = new Mesh(new TorusGeometry(0.35, 0.009, 10, 96), metalInner);
  countersink.rotation.x = Math.PI / 2;
  countersink.position.y = 0.849;
  can.add(countersink);

  // Pull tab: stamped stadium plate with finger hole and rivet.
  const tab = new Group();
  const tabShape = new Shape();
  const tw = 0.078;
  const th = 0.185;
  const ty = 0.085;
  tabShape.moveTo(-tw, ty - th + tw);
  tabShape.lineTo(-tw, ty + th - tw);
  tabShape.absarc(0, ty + th - tw, tw, Math.PI, 0, true);
  tabShape.lineTo(tw, ty - th + tw);
  tabShape.absarc(0, ty - th + tw, tw, 0, Math.PI, true);
  const hole = new Shape();
  hole.absellipse(0, ty + 0.085, 0.046, 0.064, 0, TAU, false);
  tabShape.holes.push(hole);
  const tabGeo = new ExtrudeGeometry(tabShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 28,
  });
  const tabPlate = new Mesh(tabGeo, metal);
  tabPlate.rotation.x = -Math.PI / 2;
  tabPlate.position.y = 0.851;
  tab.add(tabPlate);
  const rivet = new Mesh(new CylinderGeometry(0.022, 0.027, 0.024, 24), metal);
  rivet.position.set(0, 0.856, 0.078);
  tab.add(rivet);
  can.add(tab);

  // Tapered base and rolled bottom seam.
  const basePts: Vector2[] = [];
  const baseSteps = 16;
  for (let i = 0; i <= baseSteps; i++) {
    const t = i / baseSteps;
    const y = MathUtils.lerp(BASE_BOTTOM, BODY_BOTTOM, t);
    const r = BASE_R + (R - BASE_R) * Math.pow(t, 1.7);
    basePts.push(new Vector2(r, y));
  }
  can.add(new Mesh(new LatheGeometry(basePts, 128), metalShell));
  const bottomRim = new Mesh(new TorusGeometry(BASE_R + 0.002, 0.016, 14, 128), metal);
  bottomRim.rotation.x = Math.PI / 2;
  bottomRim.position.y = BASE_BOTTOM;
  can.add(bottomRim);

  // Concave bottom dome.
  const domePts = [
    new Vector2(0.428, BASE_BOTTOM),
    new Vector2(0.4, -0.922),
    new Vector2(0.34, -0.896),
    new Vector2(0.24, -0.874),
    new Vector2(0.11, -0.862),
    new Vector2(0.004, -0.86),
  ];
  can.add(new Mesh(new LatheGeometry(domePts, 96), metalInner));

  // Centre the can around its own origin for tilt and float.
  can.position.y = 0.04;
  return can;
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
  renderer.toneMappingExposure = 1.08;

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new Scene();
  const envTexture = makeEnvironment(renderer);
  if (envTexture) scene.environment = envTexture;

  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.set(0, 1.95, 4.55);
  camera.lookAt(0, -0.02, 0);

  scene.add(new AmbientLight(0xf3e8d7, 0.32));
  const key = new DirectionalLight(0xffe8c4, 2.5);
  key.position.set(2.6, 3.8, 4.4);
  scene.add(key);
  const fill = new DirectionalLight(0xbfe3f2, 1.05);
  fill.position.set(-3.4, 1.0, 2.6);
  scene.add(fill);
  const rim = new PointLight(0xc9a227, 9, 9);
  rim.position.set(0.4, -1.6, -2.2);
  scene.add(rim);

  const group = new Group();
  scene.add(group);

  const labelTexture = makeLabelTexture(lang, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  group.add(buildCan(labelTexture));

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
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let interacted = false;
  let currentY = 0;
  let currentX = 0;
  let visible = false;
  let running = false;
  let raf = 0;
  let elapsed = 0;
  let lastNow = 0;

  const scrollProgress = () => {
    const rect = root.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    return MathUtils.clamp((vh - rect.top) / (vh + rect.height), 0, 1);
  };

  // Start aligned with the page position so the first rendered frame never jumps.
  let scrollSmooth = scrollProgress();

  const render = (dtSeconds: number) => {
    const dt = Math.min(0.05, Math.max(0.001, dtSeconds));
    const targetScroll = scrollProgress();
    scrollSmooth += (targetScroll - scrollSmooth) * (1 - Math.exp(-dt * 2.6));
    smoothPointerX += (pointerX - smoothPointerX) * (1 - Math.exp(-dt * 2.0));
    smoothPointerY += (pointerY - smoothPointerY) * (1 - Math.exp(-dt * 2.0));
    const targetY = (scrollSmooth - 0.5) * 1.25 + smoothPointerX * 0.42;
    const targetX = smoothPointerY * 0.1;
    const damp = 1 - Math.exp(-dt * 2.2);
    currentY += (targetY - currentY) * damp;
    currentX += (targetX - currentX) * damp;
    // The cylinder UV seam starts at +Z; offset by PI so the label center faces the camera.
    group.rotation.y = Math.PI + currentY;
    group.rotation.x = currentX;
    group.rotation.z = Math.sin(elapsed * 0.26) * 0.01;
    group.position.y = Math.sin(elapsed * 0.38) * 0.03;
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    if (!visible || document.hidden) {
      running = false;
      lastNow = 0;
      return;
    }
    running = true;
    const dt = lastNow ? (now - lastNow) / 1000 : 1 / 60;
    lastNow = now;
    elapsed += Math.min(0.05, Math.max(0.001, dt));
    render(dt);
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || !visible || document.hidden) return;
    running = true;
    lastNow = 0;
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
  render(1 / 60);
  requestAnimationFrame(() => root.classList.add('is-3d'));
}
