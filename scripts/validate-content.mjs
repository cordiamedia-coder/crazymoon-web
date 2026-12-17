import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN, validateCampaign } from './lib/campaign.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => JSON.parse(readFileSync(join(ROOT, 'src/data', file), 'utf8'));
const errors = [];

const beers = read('beers.json');
const menu = read('menu.json');
const pages = read('pages.json');
const ui = read('ui.json');
const landings = read('landings.json');

const requiredSlugs = [
  'munich-helles',
  'honey-blonde',
  'dry-irish-stout',
  'apa-rye',
  'neipa',
  'hidromiel',
];

if (!Array.isArray(beers) || beers.length !== 6) errors.push('beers: expected 6 entries');
const seen = new Set();
for (const beer of beers) {
  for (const key of ['slug', 'name', 'style', 'image', 'storeUrl', 'accent']) {
    if (!beer[key]) errors.push(`beer ${beer.slug ?? '?'}: missing ${key}`);
  }
  if (seen.has(beer.slug)) errors.push(`beer ${beer.slug}: duplicate slug`);
  seen.add(beer.slug);
  for (const key of ['format', 'description', 'ingredients']) {
    if (!beer[key]?.es || !beer[key]?.en) errors.push(`beer ${beer.slug}: missing ${key}.es/en`);
  }
  if (!existsSync(join(ROOT, 'src/assets', beer.image))) errors.push(`beer ${beer.slug}: image ${beer.image} missing`);
  if (!/^https:\/\//.test(beer.storeUrl)) errors.push(`beer ${beer.slug}: storeUrl must be https`);
  if (beer.abv !== null && typeof beer.abv !== 'number') errors.push(`beer ${beer.slug}: abv must be number|null`);
  if (beer.ibu !== null && typeof beer.ibu !== 'number') errors.push(`beer ${beer.slug}: ibu must be number|null`);
}
for (const slug of requiredSlugs) if (!seen.has(slug)) errors.push(`beers: missing slug ${slug}`);
if (beers.find((b) => b.slug === 'neipa')?.abv !== null) errors.push('neipa: abv must be null');

if (!Array.isArray(menu) || menu.length !== 6) errors.push('menu: expected 6 sections');
const sectionIds = new Set();
for (const section of menu) {
  if (!section.id || sectionIds.has(section.id)) errors.push(`menu: bad/duplicate id ${section.id}`);
  sectionIds.add(section.id);
  if (!section.name?.es || !section.name?.en) errors.push(`menu ${section.id}: missing name`);
  if (!Array.isArray(section.items) || section.items.length === 0) errors.push(`menu ${section.id}: no items`);
  for (const item of section.items) {
    if (!item.name?.es || !item.name?.en) errors.push(`menu ${section.id}: item missing localized name`);
    if (!item.description?.es || !item.description?.en) errors.push(`menu ${section.id}: ${item.name?.es} missing description`);
    if (!Number.isInteger(item.price) || item.price <= 0) errors.push(`menu ${section.id}: ${item.name?.es} bad price`);
  }
}

const pageKeys = ['home', 'beers', 'taproom', 'menu', 'club', 'partners', 'about', 'contact', 'privacy', 'hidromiel'];
for (const key of pageKeys) {
  const page = pages[key];
  if (!page) {
    errors.push(`pages: missing ${key}`);
    continue;
  }
  for (const field of ['title', 'description', 'h1', 'lede']) {
    if (!page[field]?.es || !page[field]?.en) errors.push(`pages.${key}: missing ${field}.es/en`);
  }
  if (page.description?.es.length > 170 || page.description?.en.length > 170) {
    errors.push(`pages.${key}: description over 170 chars`);
  }
}

for (const key of ['beers', 'hidromiel', 'taproom', 'menu', 'club', 'partners', 'about']) {
  if (!ui.nav?.[key]?.es || !ui.nav?.[key]?.en) errors.push(`ui.nav: missing ${key}`);
}
for (const key of ['eyebrow', 'intro', 'b2b', 'detailLabel']) {
  if (!landings.hidromiel?.[key]) errors.push(`landings.hidromiel: missing ${key}`);
}
if (!Array.isArray(landings.hidromiel?.proof) || landings.hidromiel.proof.length !== 3) {
  errors.push('landings.hidromiel: expected 3 proof items');
}
if (!Array.isArray(landings.hidromiel?.occasions) || landings.hidromiel.occasions.length !== 4) {
  errors.push('landings.hidromiel: expected 4 occasions');
}
if (!Array.isArray(landings.hidromiel?.process) || landings.hidromiel.process.length !== 3) {
  errors.push('landings.hidromiel: expected 3 process steps');
}
errors.push(...validateCampaign(CAMPAIGN));
for (const section of ['footer', 'age', 'misc']) {
  if (!ui[section]) errors.push(`ui: missing ${section}`);
}

if (errors.length) {
  console.error(`content: ${errors.length} error(s)`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const itemCount = menu.reduce((sum, section) => sum + section.items.length, 0);
console.log(`content: OK — ${beers.length} beers, ${menu.length} menu sections, ${itemCount} items, ${pageKeys.length} pages`);
