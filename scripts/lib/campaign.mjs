import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import campaign from '../../src/data/campaign.json' with { type: 'json' };
import beers from '../../src/data/beers.json' with { type: 'json' };

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const CAMPAIGN = campaign;

export const KNOWN_SCENES = [
  'honey-pour',
  'taproom-steam',
  'export-globe',
  'moon-marquee',
  'pour',
  'hops',
  'club-phases',
];
export const KNOWN_LANGS = ['es', 'en'];
export const KNOWN_KINDS = ['product', 'campaign'];
export const KNOWN_THEMES = ['hidromiel', 'socios'];

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

export function validateCampaign(manifest, beerList = beers) {
  const errors = [];
  const push = (message) => errors.push(`campaign: ${message}`);

  if (!manifest || typeof manifest !== 'object') {
    return ['campaign: manifest must be an object'];
  }
  if (!isNonEmptyString(manifest.campaign)) push('missing campaign id');
  if (!isNonEmptyString(manifest.baseUrl) || !/^https:\/\//.test(manifest.baseUrl)) {
    push('baseUrl must be https');
  }

  const formats = manifest.formats;
  if (!formats || typeof formats !== 'object' || Object.keys(formats).length === 0) {
    push('missing formats');
  } else {
    for (const [slug, format] of Object.entries(formats)) {
      if (!isNonEmptyString(format?.ratio)) push(`format ${slug}: missing ratio`);
      if (!Number.isInteger(format?.width) || format.width <= 0) push(`format ${slug}: invalid width`);
      if (!Number.isInteger(format?.height) || format.height <= 0) push(`format ${slug}: invalid height`);
    }
  }

  const beerSlugs = new Set(beerList.map((beer) => beer.slug));
  const ids = new Set();

  const checkFormatsLangs = (piece, label) => {
    if (!Array.isArray(piece.formats) || piece.formats.length === 0) {
      push(`${label}: missing formats`);
    } else {
      for (const format of piece.formats) {
        if (!formats?.[format]) push(`${label}: unknown format ${format}`);
      }
    }
    if (!Array.isArray(piece.langs) || piece.langs.length === 0) {
      push(`${label}: missing langs`);
    } else {
      for (const lang of piece.langs) {
        if (!KNOWN_LANGS.includes(lang)) push(`${label}: unknown lang ${lang}`);
      }
    }
    if (!isNonEmptyString(piece.use)) push(`${label}: missing use`);
    if (!isNonEmptyString(piece.priority)) push(`${label}: missing priority`);
  };

  if (!Array.isArray(manifest.spots) || manifest.spots.length === 0) {
    push('missing spots');
  } else {
    for (const spot of manifest.spots) {
      const label = `spot ${spot.id ?? '?'}`;
      if (!isNonEmptyString(spot.id)) push('spot missing id');
      if (ids.has(`spot:${spot.id}`)) push(`${label}: duplicate id`);
      ids.add(`spot:${spot.id}`);
      if (!KNOWN_SCENES.includes(spot.scene)) push(`${label}: unknown scene ${spot.scene}`);
      if (!Number.isFinite(spot.duration) || spot.duration < 5 || spot.duration > 60) {
        push(`${label}: duration must be 5–60s`);
      }
      checkFormatsLangs(spot, label);
      for (const lang of KNOWN_LANGS) {
        const copy = spot.copy?.[lang];
        if (!copy) {
          push(`${label}: missing copy.${lang}`);
          continue;
        }
        if (!isNonEmptyString(copy.cta)) push(`${label}: missing copy.${lang}.cta`);
        const beats = copy.beats;
        if (!Array.isArray(beats) || beats.length !== 3) {
          push(`${label}: copy.${lang}.beats must have 3 beats`);
        } else if (beats.some((beat) => !Array.isArray(beat) || beat.length !== 3 || beat.some((text) => !isNonEmptyString(text)))) {
          push(`${label}: copy.${lang}.beats must be 3 lines per beat`);
        }
      }
    }
  }

  if (!Array.isArray(manifest.posters) || manifest.posters.length === 0) {
    push('missing posters');
  } else {
    for (const poster of manifest.posters) {
      const label = `poster ${poster.id ?? '?'}`;
      if (!isNonEmptyString(poster.id)) push('poster missing id');
      if (ids.has(`poster:${poster.id}`)) push(`${label}: duplicate id`);
      ids.add(`poster:${poster.id}`);
      if (!KNOWN_KINDS.includes(poster.kind)) push(`${label}: unknown kind ${poster.kind}`);
      checkFormatsLangs(poster, label);
      if (poster.kind === 'product') {
        if (!beerSlugs.has(poster.beer)) push(`${label}: unknown beer ${poster.beer}`);
        if (poster.qr) push(`${label}: product poster cannot use QR`);
      } else if (poster.kind === 'campaign') {
        if (!KNOWN_THEMES.includes(poster.theme)) push(`${label}: unknown theme ${poster.theme}`);
        for (const lang of KNOWN_LANGS) {
          const copy = poster.copy?.[lang];
          if (!copy) {
            push(`${label}: missing copy.${lang}`);
            continue;
          }
          for (const field of ['eyebrow', 'headline', 'subline', 'note', 'cta']) {
            if (!isNonEmptyString(copy[field])) push(`${label}: missing copy.${lang}.${field}`);
          }
          if (!isNonEmptyString(copy.ctaUrl) || !/^https:\/\//.test(copy.ctaUrl)) {
            push(`${label}: copy.${lang}.ctaUrl must be https`);
          } else if (!/[?&]utm_source=/.test(copy.ctaUrl)) {
            push(`${label}: copy.${lang}.ctaUrl must carry utm_source`);
          }
        }
      }
    }
  }

  return errors;
}

export function assertValidCampaign(manifest = CAMPAIGN) {
  const errors = validateCampaign(manifest);
  if (errors.length) {
    console.error(`campaign: ${errors.length} error(s)`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  return manifest;
}

function parseList(value) {
  if (!value) return null;
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatSlugsForFilter(manifest, value) {
  const requested = parseList(value);
  if (!requested) return null;
  return requested.map((item) => {
    const bySlug = Object.keys(manifest.formats).find((slug) => slug === item);
    if (bySlug) return bySlug;
    const byRatio = Object.keys(manifest.formats).find((slug) => manifest.formats[slug].ratio === item);
    return byRatio ?? item;
  });
}

function matchFilters(piece, filters) {
  if (filters.ids && !filters.ids.includes(piece.id)) return false;
  if (filters.langs && !filters.langs.includes(piece.lang)) return false;
  if (filters.formats && !filters.formats.includes(piece.format)) return false;
  return true;
}

export function posterFileName(piece, lang, format) {
  const singleDefault =
    piece.kind === 'product' &&
    piece.langs.length === 1 &&
    piece.langs[0] === 'es' &&
    piece.formats.length === 1 &&
    piece.formats[0] === 'feed' &&
    lang === 'es' &&
    format === 'feed';
  return singleDefault ? `${piece.id}.jpg` : `${piece.id}-${lang}-${format}.jpg`;
}

export function spotDeliverables(manifest = CAMPAIGN) {
  const list = [];
  for (const spot of manifest.spots) {
    for (const format of spot.formats) {
      const cfg = manifest.formats[format];
      for (const lang of spot.langs) {
        list.push({
          type: 'spot',
          id: spot.id,
          lang,
          format,
          ratio: cfg.ratio,
          width: cfg.width,
          height: cfg.height,
          duration: spot.duration,
          use: spot.use,
          priority: spot.priority,
          scene: spot.scene,
          cta: spot.copy[lang].cta,
          sourceUrl: `/render/${spot.id}/${lang}/${format}/`,
          output: `public/media/spots/${spot.id}-${lang}-${format}.mp4`,
          file: `media/spots/${spot.id}-${lang}-${format}.mp4`,
        });
      }
    }
  }
  return list;
}

export function posterDeliverables(manifest = CAMPAIGN) {
  const list = [];
  for (const poster of manifest.posters) {
    for (const format of poster.formats) {
      const cfg = manifest.formats[format];
      for (const lang of poster.langs) {
        list.push({
          type: 'poster',
          id: poster.id,
          kind: poster.kind,
          theme: poster.theme ?? null,
          beer: poster.beer ?? null,
          lang,
          format,
          ratio: cfg.ratio,
          width: cfg.width,
          height: cfg.height,
          duration: null,
          use: poster.use,
          priority: poster.priority,
          qr: Boolean(poster.qr),
          cta: poster.kind === 'campaign' ? poster.copy[lang].cta : 'crazymoon.com.mx',
          ctaUrl: poster.kind === 'campaign' ? poster.copy[lang].ctaUrl : null,
          sourceUrl: `/render/poster/${poster.id}/${lang}/${format}/`,
          output: `public/media/posters/${posterFileName(poster, lang, format)}`,
          file: `media/posters/${posterFileName(poster, lang, format)}`,
        });
      }
    }
  }
  return list;
}

export function selectSpots(manifest = CAMPAIGN, env = process.env) {
  const filters = {
    ids: parseList(env.SPOTS),
    langs: parseList(env.LANGS),
    formats: formatSlugsForFilter(manifest, env.FORMAT),
  };
  return spotDeliverables(manifest).filter((item) => matchFilters(item, filters));
}

export function selectPosters(manifest = CAMPAIGN, env = process.env) {
  const filters = {
    ids: parseList(env.POSTERS),
    langs: parseList(env.LANGS),
    formats: formatSlugsForFilter(manifest, env.FORMAT),
  };
  return posterDeliverables(manifest).filter((item) => matchFilters(item, filters));
}

export function buildDeliverableIndex(manifest = CAMPAIGN) {
  const spots = spotDeliverables(manifest).map(({ sourceUrl, ...rest }) => rest);
  const posters = posterDeliverables(manifest).map(({ sourceUrl, ...rest }) => rest);
  return {
    campaign: manifest.campaign,
    manifest: 'src/data/campaign.json',
    formats: manifest.formats,
    spots,
    posters,
  };
}

export function readCampaignManifest(path = join(ROOT, 'src/data/campaign.json')) {
  return JSON.parse(readFileSync(path, 'utf8'));
}
