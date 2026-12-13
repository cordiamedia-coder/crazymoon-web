import type { SceneFactory } from './utils';

export const sceneLoaders = {
  'moon-marquee': () => import('./moon-marquee'),
  pour: () => import('./pour'),
  'honey-pour': () => import('./honey-pour'),
  'taproom-steam': () => import('./taproom-steam'),
  'club-phases': () => import('./club-phases'),
  'export-globe': () => import('./export-globe'),
  hops: () => import('./hops'),
} satisfies Record<string, () => Promise<{ default: SceneFactory }>>;

export type SceneName = keyof typeof sceneLoaders;
