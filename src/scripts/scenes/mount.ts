import { sceneLoaders, type SceneName } from './registry';
import type { Scene } from './utils';

export function mountScenes(root: ParentNode = document): void {
  const canvases = Array.from(root.querySelectorAll<HTMLCanvasElement>('canvas[data-scene]'));
  if (canvases.length === 0) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const canvas of canvases) {
    const name = canvas.dataset.scene as SceneName;
    const loader = sceneLoaders[name];
    if (!loader) continue;

    let scene: Scene | null = null;
    let raf = 0;
    let visible = false;
    let elapsed = 0;
    let last = 0;

    const tick = (now: number) => {
      if (!scene) return;
      if (!last) last = now;
      elapsed += (now - last) / 1000;
      last = now;
      scene.seek(elapsed % scene.duration);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!scene || raf || reduce) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    loader().then((mod) => {
      scene = mod.default(canvas, { reducedMotion: reduce });
      scene.resize();
      if (reduce) {
        scene.seek(0);
        return;
      }
      elapsed = scene.duration * 0.32;
      if (visible) start();
    });

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (visible) start();
          else stop();
        }
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(canvas);

    const ro = new ResizeObserver(() => scene?.resize());
    ro.observe(canvas);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (visible) start();
    });
  }
}
