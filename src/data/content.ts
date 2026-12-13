import type { ImageMetadata } from 'astro';
import beersRaw from './beers.json';
import menuRaw from './menu.json';
import pagesRaw from './pages.json';
import uiRaw from './ui.json';
import type { Beer, MenuSection, PageCopy } from './types';

export const beers = beersRaw as Beer[];
export const menu = menuRaw as MenuSection[];
export const pages = pagesRaw as Record<string, PageCopy>;
export const ui = uiRaw;

export const beerBySlug = (slug: string): Beer | undefined =>
  beers.find((beer) => beer.slug === slug);

const beerImages = import.meta.glob<ImageMetadata>('../assets/beers/*.png', {
  eager: true,
  import: 'default',
});

export function beerImage(image: string): ImageMetadata {
  const key = `../assets/${image}`;
  const found = beerImages[key];
  if (!found) throw new Error(`Missing beer image: ${key}`);
  return found;
}
