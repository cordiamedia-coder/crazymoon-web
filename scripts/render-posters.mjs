import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright-core';
import { BASE, ROOT, launchOptions, startPreview, stopPreview } from './lib/runtime.mjs';
import beers from '../src/data/beers.json' with { type: 'json' };

const OUT = join(ROOT, 'public/media/posters');
await mkdir(OUT, { recursive: true });

const server = await startPreview(4331);
const browser = await chromium.launch(launchOptions);

try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1350 },
    deviceScaleFactor: 2,
  });

  for (const beer of beers) {
    await page.goto(`${server.origin}${BASE}/render/poster/${beer.slug}/`, {
      waitUntil: 'networkidle',
      timeout: 60_000,
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images).map((image) =>
          image.complete ? Promise.resolve() : new Promise((resolve) => image.addEventListener('load', resolve, { once: true })),
        ),
      );
    });
    await page.waitForTimeout(200);
    const png = await page.screenshot({ type: 'png' });
    const output = join(OUT, `${beer.slug}.jpg`);
    await sharp(png).resize(1080, 1350).jpeg({ quality: 90 }).toFile(output);
    const meta = await sharp(output).metadata();
    if (meta.width !== 1080 || meta.height !== 1350) throw new Error(`${beer.slug}: ${meta.width}x${meta.height}`);
    console.log(`poster ${beer.slug}.jpg 1080x1350`);
  }
} finally {
  await browser.close();
  await stopPreview(server);
}
