export type Lang = 'es' | 'en';

export type PageKey =
  | 'home'
  | 'beers'
  | 'taproom'
  | 'menu'
  | 'club'
  | 'partners'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'hidromiel';

export const routes: Record<PageKey, Record<Lang, string>> = {
  home: { es: '/', en: '/en/' },
  beers: { es: '/cervezas/', en: '/en/beers/' },
  taproom: { es: '/taproom/', en: '/en/taproom/' },
  menu: { es: '/menu/', en: '/en/menu/' },
  club: { es: '/club-lunatico/', en: '/en/club/' },
  partners: { es: '/socios/', en: '/en/partners/' },
  about: { es: '/nosotros/', en: '/en/about/' },
  contact: { es: '/contacto/', en: '/en/contact/' },
  privacy: { es: '/aviso-de-privacidad/', en: '/en/privacy/' },
  hidromiel: { es: '/hidromiel/', en: '/en/mead/' },
};

export const beerPath = (slug: string, lang: Lang): string =>
  lang === 'es' ? `/cervezas/${slug}/` : `/en/beers/${slug}/`;

export const otherLang = (lang: Lang): Lang => (lang === 'es' ? 'en' : 'es');
