export type Localized = { es: string; en: string };

export type Beer = {
  slug: string;
  name: string;
  style: string;
  abv: number | null;
  ibu: number | null;
  format: Localized;
  description: Localized;
  ingredients: Localized;
  pairing?: Localized;
  image: string;
  storeUrl: string;
  accent: string;
};

export type MenuItem = {
  name: Localized;
  description: Localized;
  price: number;
};

export type MenuSection = {
  id: string;
  name: Localized;
  note?: Localized;
  items: MenuItem[];
};

export type PageCopy = {
  title: Localized;
  description: Localized;
  h1: Localized;
  lede: Localized;
  eyebrow?: Localized;
};
