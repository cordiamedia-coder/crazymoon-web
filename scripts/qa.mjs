import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { BASE, ROOT, launchOptions, startPreview, stopPreview } from './lib/runtime.mjs';
import { CAMPAIGN, spotDeliverables, posterDeliverables } from './lib/campaign.mjs';

const beers = JSON.parse(readFileSync(join(ROOT, 'src/data/beers.json'), 'utf8'));
const spotDeliverableList = spotDeliverables(CAMPAIGN);
const posterDeliverableList = posterDeliverables(CAMPAIGN);
const routes = [
  '/',
  '/cervezas/',
  '/taproom/',
  '/menu/',
  '/club-lunatico/',
  '/socios/',
  '/nosotros/',
  '/contacto/',
  '/en/',
  '/en/beers/',
  '/en/taproom/',
  '/en/menu/',
  '/en/club/',
  '/en/partners/',
  '/en/about/',
  '/en/contact/',
  '/aviso-de-privacidad/',
  '/en/privacy/',
  ...beers.map((beer) => `/cervezas/${beer.slug}/`),
  ...beers.map((beer) => `/en/beers/${beer.slug}/`),
];
const renderRoutes = spotDeliverableList.map((item) => item.sourceUrl);
const posterRoutes = posterDeliverableList.map((item) => item.sourceUrl);
const shotsDir = '/tmp/cm-shots';
mkdirSync(shotsDir, { recursive: true });

const failures = [];
const fail = (message) => {
  failures.push(message);
  console.error(`FAIL ${message}`);
};
const ok = (message) => console.log(`ok   ${message}`);

const server = await startPreview(4332);
const browser = await chromium.launch(launchOptions);
const origin = server.origin;

async function newContext(viewport = { width: 1440, height: 900 }, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  await context.addInitScript(() => localStorage.setItem('cmAge', '1'));
  return context;
}

try {
  const mediaFiles = [...spotDeliverableList, ...posterDeliverableList];
  for (const item of mediaFiles) {
    if (!existsSync(join(ROOT, 'dist', item.file))) fail(`campaign asset missing: ${item.file}`);
  }
  const indexFile = join(ROOT, 'dist/media/index.json');
  if (!existsSync(indexFile)) {
    fail('campaign index missing: dist/media/index.json');
  } else {
    const indexData = JSON.parse(readFileSync(indexFile, 'utf8'));
    if (indexData.spots?.length !== spotDeliverableList.length || indexData.posters?.length !== posterDeliverableList.length) {
      fail('campaign index counts do not match manifest');
    }
  }
  ok(`${mediaFiles.length} campaign assets and index present`);

  const context = await newContext();
  const consoleErrors = [];
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));

  for (const route of [...routes, ...renderRoutes, ...posterRoutes, '/404.html']) {
    consoleErrors.length = 0;
    const response = await page.goto(origin + BASE + route, { waitUntil: 'networkidle', timeout: 60_000 });
    const status = response?.status() ?? 0;
    if (status !== 200) fail(`${route}: HTTP ${status}`);
    if (consoleErrors.length) fail(`${route}: console ${consoleErrors.join(' | ')}`);

    if (!route.startsWith('/render/')) {
      const metrics = await page.evaluate(() => ({
        h1: document.querySelectorAll('h1').length,
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
        alternates: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
        missingAlt: [...document.images].filter((image) => !image.hasAttribute('alt')).length,
      }));
      if (metrics.h1 !== 1) fail(`${route}: ${metrics.h1} h1`);
      if (!route.endsWith('/404.html') && !metrics.canonical.includes(BASE)) fail(`${route}: canonical ${metrics.canonical}`);
      if (!route.endsWith('/404.html') && metrics.alternates !== 3) fail(`${route}: ${metrics.alternates} hreflang`);
      if (metrics.sw > metrics.iw + 1) fail(`${route}: horizontal overflow ${metrics.sw}/${metrics.iw}`);
      if (metrics.missingAlt) fail(`${route}: ${metrics.missingAlt} images without alt`);
    }
  }
  ok(`${routes.length} content routes, ${renderRoutes.length} render routes, ${posterRoutes.length} posters`);

  // Deterministic checks
  await page.goto(origin + BASE + '/cervezas/neipa/', { waitUntil: 'networkidle' });
  const neipaText = await page.locator('body').innerText();
  if (/ABV/.test(neipaText)) fail('NEIPA page contains ABV claim');
  await page.goto(origin + BASE + '/menu/', { waitUntil: 'networkidle' });
  if ((await page.locator('text=Costillas BBQ').count()) === 0) fail('menu: Costillas BBQ missing');
  if ((await page.locator('text=$275').count()) === 0) fail('menu: $275 missing');
  ok('NEIPA without ABV and menu prices');

  // Conversion: WhatsApp CTAs and B2B form
  await page.goto(origin + BASE + '/', { waitUntil: 'networkidle' });
  const homeWa = await page
    .locator('a[data-ga-event="cta_whatsapp_click"][data-ga-source="hidromiel-hero"]')
    .first()
    .getAttribute('href');
  if (!homeWa?.startsWith('https://wa.me/522222619290?text=')) fail(`home WhatsApp CTA href: ${homeWa}`);
  if (!homeWa?.includes('(desde%20hidromiel-hero)')) fail(`home WhatsApp CTA missing source: ${homeWa}`);
  await page.goto(origin + BASE + '/cervezas/hidromiel/', { waitUntil: 'networkidle' });
  const meadWa = await page
    .locator('a[data-ga-event="cta_whatsapp_click"][data-ga-audience="hidromiel"]')
    .first()
    .getAttribute('href');
  if (!meadWa?.startsWith('https://wa.me/522222619290?text=')) fail(`mead WhatsApp CTA href: ${meadWa}`);

  for (const route of ['/', '/en/']) {
    await page.goto(origin + BASE + route, { waitUntil: 'networkidle' });
    if ((await page.locator('a[data-ga-event="cta_whatsapp_click"][data-ga-audience="hidromiel"]').count()) === 0) {
      fail(`${route}: home mead WhatsApp CTA missing`);
    }
    if ((await page.locator('.fx-statement a.link-arrow').count()) !== 1) {
      fail(`${route}: product detail link missing`);
    }
  }

  // Legacy mead URLs redirect to home, preserving UTM
  for (const [from, to] of [
    ['/hidromiel/?utm_source=qa&utm_medium=test&utm_campaign=home-redirect', '/?utm_source=qa&utm_medium=test&utm_campaign=home-redirect'],
    ['/en/mead/', '/en/'],
  ]) {
    const redirectPage = await context.newPage();
    await redirectPage.goto(origin + BASE + from, { waitUntil: 'domcontentloaded' });
    await redirectPage.waitForURL((url) => url.pathname + url.search === new URL(origin + BASE + to).pathname + new URL(origin + BASE + to).search, { timeout: 5000 }).catch(() => {});
    const finalUrl = new URL(redirectPage.url());
    const expected = new URL(origin + BASE + to);
    if (finalUrl.pathname !== expected.pathname || finalUrl.search !== expected.search) {
      fail(`redirect ${from}: ended at ${redirectPage.url()}`);
    }
    await redirectPage.close();
  }
  ok('legacy mead redirects to home with UTM');

  for (const route of ['/socios/', '/en/partners/']) {
    await page.goto(origin + BASE + route, { waitUntil: 'networkidle' });
    if ((await page.locator('[data-b2b-form]').count()) !== 1) fail(`${route}: B2B form missing`);
    if ((await page.locator('a[data-ga-event="cta_whatsapp_click"][data-ga-audience="b2b"]').count()) === 0) {
      fail(`${route}: B2B WhatsApp CTA missing`);
    }
    if ((await page.locator('.kit-link').count()) < 4) fail(`${route}: distributor kit missing`);
  }

  await page.route('**/api/b2b-lead', (route) =>
    route.fulfill({ status: 502, contentType: 'application/json', body: '{"ok":false,"error":"SEND_FAILED"}' }),
  );
  await page.goto(origin + BASE + '/socios/?utm_source=qa&utm_medium=test&utm_campaign=socios-qa', {
    waitUntil: 'networkidle',
  });
  const form = page.locator('[data-b2b-form]');
  await form.locator('input[name="name"]').fill('Ana López');
  await form.locator('input[name="company"]').fill('Hotel Luna');
  await form.locator('select[name="businessType"]').selectOption('hotel');
  await form.locator('input[name="city"]').fill('Puebla');
  await form.locator('input[name="email"]').fill('ana@example.com');
  await form.locator('input[name="phone"]').fill('+52 222 123 4567');
  await form.locator('input[name="consent"]').check();
  await form.locator('button[type="submit"]').click();
  await page.waitForSelector('[data-form-status][data-state="error"]', { timeout: 5000 }).catch(() => {});
  if ((await form.locator('[data-form-status]').getAttribute('data-state')) !== 'error') {
    fail('B2B form: error state not shown');
  }
  await page.unroute('**/api/b2b-lead');
  let leadBodies = [];
  await page.route('**/api/b2b-lead', (route) => {
    leadBodies.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await form.locator('button[type="submit"]').click();
  await page.waitForSelector('[data-form-status][data-state="ok"]', { timeout: 5000 }).catch(() => {});
  if ((await form.locator('[data-form-status]').getAttribute('data-state')) !== 'ok') {
    fail('B2B form: success state not shown');
  }
  const formReset = await form.locator('input[name="name"]').inputValue();
  if (formReset !== '') fail('B2B form: not reset after success');
  if (leadBodies.length !== 1) {
    fail('B2B form: lead not sent');
  } else {
    const body = leadBodies[0];
    if (body.utmSource !== 'qa' || body.utmMedium !== 'test' || body.utmCampaign !== 'socios-qa') {
      fail(`B2B form: UTM not forwarded (${JSON.stringify(body)})`);
    }
  }
  await page.unroute('**/api/b2b-lead');
  ok('conversion CTAs, distributor kit and B2B form states with UTM');

  // 3D can + visual pieces on home experience
  await page.goto(origin + BASE + '/', { waitUntil: 'networkidle' });
  await page.locator('.fx-hero').scrollIntoViewIfNeeded();
  await page.waitForSelector('[data-can-3d].is-3d canvas', { timeout: 8000 }).catch(() => {});
  if ((await page.locator('[data-can-3d].is-3d canvas').count()) !== 1) fail('can3d: did not mount on desktop');
  if ((await page.locator('.fx-hero .split-text.is-in').count()) === 0) fail('split text: did not reveal');
  if ((await page.locator('.fx-hero__stamp svg').count()) === 0) fail('circle text missing');
  if ((await page.locator('[data-fx-pin]').count()) !== 1) fail('home: pinned section missing');
  if ((await page.locator('.fx-dot').count()) !== beers.length) fail('home: carousel dots mismatch');
  const firstSlide = await page.locator('.fx-slide.is-active h3').innerText();
  await page.locator('[data-carousel-next]').click();
  await page.waitForTimeout(500);
  const secondSlide = await page.locator('.fx-slide.is-active h3').innerText();
  if (firstSlide === secondSlide) fail('home: carousel next did not change slide');
  await page.locator('[data-carousel-prev]').click();
  await page.waitForTimeout(500);
  const backSlide = await page.locator('.fx-slide.is-active h3').innerText();
  if (backSlide !== firstSlide) fail('home: carousel prev did not return');
  ok('home experience: can3d, split text, circle text, pinned section and carousel');

  // Consent analytics (only when configured at build time)
  if (process.env.PUBLIC_GA4_MEASUREMENT_ID) {
    const consentContext = await newContext();
    const consentPage = await consentContext.newPage();
    const gtagRequests = [];
    consentPage.on('request', (request) => {
      if (/googletagmanager\.com\/gtag\/js/.test(request.url())) gtagRequests.push(request.url());
    });
    await consentPage.goto(origin + BASE + '/', { waitUntil: 'domcontentloaded' });
    if (!(await consentPage.locator('#consent-banner').isVisible())) fail('consent: banner not visible');
    await consentPage.waitForTimeout(300);
    if (gtagRequests.length) fail('consent: GA loaded before acceptance');
    await consentPage.locator('[data-consent-reject]').click();
    await consentPage.waitForTimeout(300);
    if (gtagRequests.length) fail('consent: GA loaded after rejection');
    await consentPage.locator('[data-consent-open]').click();
    if (!(await consentPage.locator('#consent-banner').isVisible())) fail('consent: banner did not reopen');
    await consentPage.locator('[data-consent-accept]').click();
    await consentPage.waitForTimeout(300);
    if (gtagRequests.length !== 1) fail(`consent: expected 1 GA request after accept, got ${gtagRequests.length}`);
    await consentPage.reload({ waitUntil: 'domcontentloaded' });
    await consentPage.waitForTimeout(300);
    if (gtagRequests.length < 2) fail('consent: accepted choice not persisted');
    await consentContext.close();
    ok('consent banner and GA gating');
  }

  // Internal links
  const links = new Set();
  for (const route of routes) {
    await page.goto(origin + BASE + route, { waitUntil: 'networkidle' });
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')].map((link) => link.getAttribute('href')),
    );
    for (const href of hrefs) {
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
      const url = new URL(href, page.url());
      if (url.origin !== origin) continue;
      if (!url.pathname.startsWith(`${BASE}/`)) continue;
      links.add(url.pathname);
    }
  }
  for (const path of links) {
    const response = await context.request.get(origin + path);
    if (response.status() >= 400) fail(`internal link ${path}: ${response.status()}`);
  }
  ok(`${links.size} internal links`);

  // Age gate
  const gateContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const gatePage = await gateContext.newPage();
  await gatePage.goto(origin + BASE + '/', { waitUntil: 'networkidle' });
  if (!(await gatePage.locator('#age-gate').isVisible())) fail('age gate not visible');
  await gatePage.locator('[data-age-yes]').click();
  await gatePage.reload({ waitUntil: 'networkidle' });
  if (await gatePage.locator('#age-gate').isVisible()) fail('age gate persists after accept');
  ok('age gate accept + persistence');
  await gateContext.close();

  // Mobile menu
  const mobile = await newContext({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(origin + BASE + '/', { waitUntil: 'networkidle' });
  await mobilePage.locator('.fx-hero').scrollIntoViewIfNeeded();
  await mobilePage.waitForTimeout(300);
  if ((await mobilePage.locator('[data-can-3d].is-3d').count()) !== 0) fail('can3d: mounted on mobile');
  if ((await mobilePage.locator('.can3d__fallback').evaluate((el) => getComputedStyle(el).opacity)) !== '1') {
    fail('can3d: fallback hidden on mobile');
  }
  await mobilePage.evaluate(() => window.scrollTo(0, 0));
  await mobilePage.locator('[data-menu-open]').click();
  const open = await mobilePage.evaluate(() => document.getElementById('site-menu')?.hasAttribute('open'));
  if (!open) fail('mobile menu does not open');
  await mobilePage.keyboard.press('Escape');
  const closed = await mobilePage.evaluate(() => !document.getElementById('site-menu')?.hasAttribute('open'));
  if (!closed) fail('mobile menu does not close with Escape');
  if ((await mobilePage.evaluate(() => document.documentElement.scrollWidth)) > 391) fail('mobile horizontal overflow');
  await mobilePage.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y <= document.body.scrollHeight; y += 420) window.scrollTo(0, y);
    window.scrollTo(0, 0);
  });
  await mobilePage.waitForTimeout(600);
  await mobilePage.screenshot({ path: join(shotsDir, 'qa-mobile.png'), fullPage: true });
  await mobilePage.goto(origin + BASE + '/en/', { waitUntil: 'networkidle' });
  await mobilePage.waitForTimeout(500);
  if ((await mobilePage.evaluate(() => document.documentElement.scrollWidth)) > 391) {
    fail('home EN mobile horizontal overflow');
  }
  if ((await mobilePage.locator('[data-can-3d].is-3d').count()) !== 0) fail('home EN: can3d mounted on mobile');
  if ((await mobilePage.locator('.fx-carousel').count()) !== 1) fail('home EN mobile: carousel missing');
  ok('mobile menu + layout + home experience');
  await mobile.close();

  // Reduced motion
  const reduce = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await reduce.addInitScript(() => localStorage.setItem('cmAge', '1'));
  const reducePage = await reduce.newPage();
  await reducePage.goto(origin + BASE + '/cervezas/', { waitUntil: 'networkidle' });
  if ((await reducePage.locator('canvas[data-scene]').count()) === 0) fail('reduced motion: missing canvas');
  await reducePage.goto(origin + BASE + '/', { waitUntil: 'networkidle' });
  await reducePage.locator('.fx-hero').scrollIntoViewIfNeeded();
  await reducePage.waitForTimeout(400);
  if ((await reducePage.locator('[data-can-3d].is-3d').count()) !== 0) fail('can3d: mounted with reduced motion');
  const reduceOpacity = await reducePage
    .locator('.can3d__fallback')
    .evaluate((el) => getComputedStyle(el).opacity);
  if (reduceOpacity !== '1') fail('can3d: fallback hidden with reduced motion');
  await reduce.close();
  ok('reduced motion');

  // Render pages
  for (const route of renderRoutes) {
    const renderPage = await context.newPage();
    const renderErrors = [];
    renderPage.on('pageerror', (error) => renderErrors.push(error.message));
    renderPage.on('console', (message) => {
      if (message.type() === 'error') renderErrors.push(message.text());
    });
    await renderPage.goto(origin + BASE + route, { waitUntil: 'networkidle' });
    await renderPage.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 });
    const hashes = await renderPage.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const hash = (t) => {
        window.__seek?.(t);
        return canvas.toDataURL('image/jpeg', 0.8);
      };
      return [hash(1), hash((window.__duration ?? 15) - 1)].map((data) =>
        Array.from(data).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 7),
      );
    });
    if (hashes[0] === hashes[1]) fail(`${route}: static render frame`);
    if (renderErrors.length) fail(`${route}: ${renderErrors.join(' | ')}`);
    await renderPage.close();
  }
  ok(`${renderRoutes.length} render routes animate`);

  // Screenshots
  for (const [route, name] of [
    ['/', 'qa-home'],
    ['/menu/', 'qa-menu'],
    ['/socios/', 'qa-partners'],
    ['/club-lunatico/', 'qa-club'],
  ]) {
    const shot = await (await newContext()).newPage();
    await shot.goto(origin + BASE + route, { waitUntil: 'networkidle' });
    await shot.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      for (let y = 0; y <= document.body.scrollHeight; y += 420) window.scrollTo(0, y);
      window.scrollTo(0, 0);
    });
    await shot.waitForTimeout(500);
    await shot.screenshot({ path: join(shotsDir, `${name}.png`), fullPage: true });
    await shot.close();
  }
  ok('screenshots');

  await context.close();
} finally {
  await browser.close();
  await stopPreview(server);
}

if (failures.length) {
  console.error(`\nQA FAILED: ${failures.length} issue(s)`);
  process.exit(1);
}
console.log(`\nQA PASS — ${routes.length} content routes, ${renderRoutes.length} render spots, ${posterRoutes.length} poster renders`);
