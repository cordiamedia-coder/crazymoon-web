const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBase(path: string): string {
  return `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function absolute(path: string): string {
  const site = import.meta.env.SITE ?? 'https://cordiamedia-coder.github.io';
  return new URL(withBase(path), site).href;
}
