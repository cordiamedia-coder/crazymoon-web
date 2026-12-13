export const TAU = Math.PI * 2;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const COLORS = {
  ink: '#07060b',
  surface: '#0e0c15',
  bone: '#f3e8d7',
  muted: '#a79e8f',
  brass: '#c9a227',
  moon: '#bfe3f2',
  rust: '#b4552d',
};

export type Scene = {
  duration: number;
  seek(t: number): void;
  resize(): void;
  destroy(): void;
};

export type SceneOptions = {
  reducedMotion: boolean;
};

export type SceneFactory = (canvas: HTMLCanvasElement, opts: SceneOptions) => Scene;
