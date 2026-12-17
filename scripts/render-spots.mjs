import { mkdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { BASE, ROOT, launchOptions, startPreview, stopPreview } from './lib/runtime.mjs';
import {
  CAMPAIGN,
  assertValidCampaign,
  selectSpots,
  buildDeliverableIndex,
} from './lib/campaign.mjs';

const FPS = 30;
const manifest = assertValidCampaign(CAMPAIGN);
const deliverables = selectSpots(manifest);
if (deliverables.length === 0) {
  console.error('render:spots: no deliverables matched the filters');
  process.exit(1);
}

const TMP = join(ROOT, 'tmp/spot-frames');
await rm(TMP, { recursive: true, force: true });
await mkdir(TMP, { recursive: true });

const server = await startPreview(4330);
const browser = await chromium.launch(launchOptions);

try {
  for (const item of deliverables) {
    const out = join(ROOT, item.output);
    await mkdir(dirname(out), { recursive: true });
    const page = await browser.newPage({
      viewport: { width: item.width, height: item.height },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    const url = `${server.origin}${BASE}${item.sourceUrl}`;
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 });
    const renderError = await page.evaluate(() => window.__error);
    if (renderError) throw new Error(`${item.id}-${item.lang}-${item.format}: ${renderError}`);
    if (errors.length) throw new Error(`${item.id}-${item.lang}-${item.format}: ${errors.join(' | ')}`);

    const frameDir = join(TMP, `${item.id}-${item.lang}-${item.format}`);
    await mkdir(frameDir, { recursive: true });
    const total = Math.round(item.duration * FPS);

    for (let i = 0; i < total; i += 1) {
      const dataUrl = await page.evaluate((t) => {
        window.__seek?.(t);
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.92);
      }, i / FPS);
      const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
      if (buffer.length < 20_000) throw new Error(`${item.id}-${item.lang}-${item.format}: empty frame ${i}`);
      await writeFile(join(frameDir, `frame-${String(i + 1).padStart(4, '0')}.jpg`), buffer);
    }

    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(FPS),
        '-i',
        join(frameDir, 'frame-%04d.jpg'),
        '-vf',
        'format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '18',
        '-movflags',
        '+faststart',
        '-an',
        out,
      ],
      { stdio: 'inherit' },
    );

    const probe = JSON.parse(
      execFileSync('ffprobe', [
        '-v',
        'error',
        '-show_entries',
        'format=duration:stream=width,height,r_frame_rate',
        '-of',
        'json',
        out,
      ]).toString(),
    );
    const duration = Number(probe.format.duration);
    const stream = probe.streams[0];
    if (Math.abs(duration - item.duration) > 0.2) throw new Error(`${out}: duration ${duration}`);
    if (stream.width !== item.width || stream.height !== item.height) {
      throw new Error(`${out}: ${stream.width}x${stream.height}`);
    }
    console.log(
      `${item.id}-${item.lang}-${item.format}.mp4  ${item.width}x${item.height}  ${duration.toFixed(2)}s  ${total} frames`,
    );
    await page.close();
  }

  await writeFile(
    join(ROOT, 'public/media/index.json'),
    `${JSON.stringify(buildDeliverableIndex(manifest), null, 2)}\n`,
  );
  console.log(`campaign index updated: ${deliverables.length} spot(s) rendered`);
} finally {
  await browser.close();
  await stopPreview(server);
  await rm(TMP, { recursive: true, force: true });
}
