import { mkdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { BASE, ROOT, launchOptions, startPreview, stopPreview } from './lib/runtime.mjs';

const SPOTS = {
  hidromiel: { width: 1080, height: 1920, duration: 15 },
  taproom: { width: 1080, height: 1920, duration: 15 },
  socios: { width: 1080, height: 1920, duration: 15 },
  manifiesto: { width: 1920, height: 1080, duration: 30 },
};

const FPS = 30;
const ONLY = process.env.SPOTS?.split(',').filter(Boolean);
const LANGS = process.env.LANGS?.split(',').filter(Boolean) ?? ['es', 'en'];
const OUT = join(ROOT, 'public/media/spots');
const TMP = join(ROOT, 'tmp/spot-frames');

await mkdir(OUT, { recursive: true });
await rm(TMP, { recursive: true, force: true });
await mkdir(TMP, { recursive: true });

const server = await startPreview(4330);
const browser = await chromium.launch(launchOptions);

try {
  for (const [spot, cfg] of Object.entries(SPOTS)) {
    if (ONLY && !ONLY.includes(spot)) continue;
    for (const lang of LANGS) {
      const page = await browser.newPage({
        viewport: { width: cfg.width, height: cfg.height },
        deviceScaleFactor: 1,
      });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      const url = `${server.origin}${BASE}/render/${spot}/${lang}/`;
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
      await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 });
      const renderError = await page.evaluate(() => window.__error);
      if (renderError) throw new Error(`${spot}-${lang}: ${renderError}`);
      if (errors.length) throw new Error(`${spot}-${lang}: ${errors.join(' | ')}`);

      const frameDir = join(TMP, `${spot}-${lang}`);
      await mkdir(frameDir, { recursive: true });
      const total = Math.round(cfg.duration * FPS);

      for (let i = 0; i < total; i += 1) {
        const dataUrl = await page.evaluate((t) => {
          window.__seek?.(t);
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.92);
        }, i / FPS);
        const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        if (buffer.length < 20_000) throw new Error(`${spot}-${lang}: empty frame ${i}`);
        await writeFile(join(frameDir, `frame-${String(i + 1).padStart(4, '0')}.jpg`), buffer);
      }

      const out = join(OUT, `${spot}-${lang}.mp4`);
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
      if (Math.abs(duration - cfg.duration) > 0.2) throw new Error(`${out}: duration ${duration}`);
      if (stream.width !== cfg.width || stream.height !== cfg.height) {
        throw new Error(`${out}: ${stream.width}x${stream.height}`);
      }
      console.log(`${spot}-${lang}.mp4  ${cfg.width}x${cfg.height}  ${duration.toFixed(2)}s  ${total} frames`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  await stopPreview(server);
  await rm(TMP, { recursive: true, force: true });
}
