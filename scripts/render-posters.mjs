import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright-core';
import { BASE, ROOT, launchOptions, startPreview, stopPreview } from './lib/runtime.mjs';
import {
  CAMPAIGN,
  assertValidCampaign,
  selectPosters,
  buildDeliverableIndex,
} from './lib/campaign.mjs';

const manifest = assertValidCampaign(CAMPAIGN);
const deliverables = selectPosters(manifest);
if (deliverables.length === 0) {
  console.error('render:posters: no deliverables matched the filters');
  process.exit(1);
}

const server = await startPreview(4331);
const browser = await chromium.launch(launchOptions);

try {
  for (const item of deliverables) {
    const page = await browser.newPage({
      viewport: { width: item.width, height: item.height },
      deviceScaleFactor: 2,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(`${server.origin}${BASE}${item.sourceUrl}`, {
      waitUntil: 'networkidle',
      timeout: 60_000,
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images).map((image) =>
          image.complete
            ? Promise.resolve()
            : new Promise((resolve) => image.addEventListener('load', resolve, { once: true })),
        ),
      );
    });
    await page.waitForTimeout(200);
    if (errors.length) throw new Error(`${item.id}-${item.lang}-${item.format}: ${errors.join(' | ')}`);

    const png = await page.screenshot({ type: 'png' });
    const output = join(ROOT, item.output);
    await mkdir(dirname(output), { recursive: true });
    await sharp(png).resize(item.width, item.height).jpeg({ quality: 90 }).toFile(output);
    const meta = await sharp(output).metadata();
    if (meta.width !== item.width || meta.height !== item.height) {
      throw new Error(`${output}: ${meta.width}x${meta.height}`);
    }
    console.log(`poster ${item.output.split('/').pop()} ${item.width}x${item.height}`);
    await page.close();
  }

  await writeFile(
    join(ROOT, 'public/media/index.json'),
    `${JSON.stringify(buildDeliverableIndex(manifest), null, 2)}\n`,
  );
  console.log(`campaign index updated: ${deliverables.length} poster(s) rendered`);
} finally {
  await browser.close();
  await stopPreview(server);
}
