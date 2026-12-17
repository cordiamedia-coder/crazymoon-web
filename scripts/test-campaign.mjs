import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPAIGN,
  validateCampaign,
  spotDeliverables,
  posterDeliverables,
  selectSpots,
  selectPosters,
  posterFileName,
  buildDeliverableIndex,
} from './lib/campaign.mjs';

test('manifest is valid and covers the core and growth pieces', () => {
  assert.deepEqual(validateCampaign(CAMPAIGN), []);
  const spots = spotDeliverables(CAMPAIGN);
  const posters = posterDeliverables(CAMPAIGN);
  assert.equal(spots.length, 18);
  assert.equal(posters.length, 14);
  assert.ok(spots.some((item) => item.id === 'hidromiel' && item.format === 'feed' && item.lang === 'es'));
  assert.ok(spots.some((item) => item.id === 'socios' && item.format === 'horizontal' && item.lang === 'en'));
  assert.ok(posters.some((item) => item.id === 'hidromiel-temporada' && item.lang === 'en' && item.format === 'vertical'));
  assert.ok(posters.some((item) => item.id === 'socios-b2b' && item.qr === true));
});

test('product posters keep legacy filenames; campaign posters include lang and format', () => {
  const product = CAMPAIGN.posters.find((poster) => poster.id === 'hidromiel');
  assert.equal(posterFileName(product, 'es', 'feed'), 'hidromiel.jpg');
  const campaign = CAMPAIGN.posters.find((poster) => poster.id === 'socios-b2b');
  assert.equal(posterFileName(campaign, 'es', 'feed'), 'socios-b2b-es-feed.jpg');
  assert.equal(posterFileName(campaign, 'en', 'vertical'), 'socios-b2b-en-vertical.jpg');
});

test('filters accept ids, langs and format slug or ratio', () => {
  const bySlug = selectSpots(CAMPAIGN, { SPOTS: 'hidromiel', LANGS: 'en', FORMAT: 'feed' });
  assert.equal(bySlug.length, 1);
  assert.equal(bySlug[0].output, 'public/media/spots/hidromiel-en-feed.mp4');
  const byRatio = selectSpots(CAMPAIGN, { SPOTS: 'socios', LANGS: 'es', FORMAT: '16:9' });
  assert.equal(byRatio.length, 1);
  assert.equal(byRatio[0].format, 'horizontal');
  const posters = selectPosters(CAMPAIGN, { POSTERS: 'socios-b2b', FORMAT: 'vertical', LANGS: 'en' });
  assert.equal(posters.length, 1);
  assert.equal(posters[0].output, 'public/media/posters/socios-b2b-en-vertical.jpg');
});

test('index lists deliverables with dimensions, language, use and cta', () => {
  const index = buildDeliverableIndex(CAMPAIGN);
  assert.equal(index.campaign, '2026');
  assert.equal(index.spots.length, 18);
  assert.equal(index.posters.length, 14);
  const spot = index.spots.find((item) => item.file === 'media/spots/hidromiel-es-horizontal.mp4');
  assert.deepEqual(
    { width: spot.width, height: spot.height, duration: spot.duration, lang: spot.lang, format: spot.format },
    { width: 1920, height: 1080, duration: 15, lang: 'es', format: 'horizontal' },
  );
  assert.match(spot.cta, /HIDROMIEL/);
  const poster = index.posters.find((item) => item.file === 'media/posters/socios-b2b-es-feed.jpg');
  assert.equal(poster.qr, true);
  assert.match(poster.ctaUrl, /utm_source=poster/);
  assert.equal(spot.sourceUrl, undefined);
  assert.equal(poster.sourceUrl, undefined);
});

test('validation rejects broken manifests', () => {
  const broken = structuredClone(CAMPAIGN);
  broken.spots[0].scene = 'missing-scene';
  broken.spots[1].formats.push('square');
  broken.posters[0].beer = 'nope';
  broken.posters[6].copy.es.ctaUrl = 'http://crazymoon.test/hidromiel/';
  const errors = validateCampaign(broken);
  assert.ok(errors.some((error) => error.includes('unknown scene')));
  assert.ok(errors.some((error) => error.includes('unknown format')));
  assert.ok(errors.some((error) => error.includes('unknown beer')));
  assert.ok(errors.some((error) => error.includes('ctaUrl')));
});

test('validation rejects duplicate ids and incomplete copy', () => {
  const broken = structuredClone(CAMPAIGN);
  broken.posters.push(structuredClone(broken.posters[0]));
  delete broken.spots[0].copy.en.cta;
  broken.spots[0].copy.es.beats.pop();
  const errors = validateCampaign(broken);
  assert.ok(errors.some((error) => error.includes('duplicate id')));
  assert.ok(errors.some((error) => error.includes('missing copy.en.cta')));
  assert.ok(errors.some((error) => error.includes('must have 3 beats')));
});
