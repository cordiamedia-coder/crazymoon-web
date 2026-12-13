import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BASE = (process.env.PUBLIC_BASE ?? '/crazymoon-web').replace(/\/$/, '');
export const CHROME =
  process.env.CHROME_PATH ??
  '/home/jhona/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const LIB_DIR =
  process.env.CM_LD_LIBRARY_PATH ??
  '/home/jhona/.cache/cm-chromium-libs/usr/lib/x86_64-linux-gnu';

export const launchOptions = {
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--force-device-scale-factor=1'],
  env: { ...process.env, LD_LIBRARY_PATH: LIB_DIR },
};

export async function startPreview(port) {
  const astro = join(ROOT, 'node_modules/astro/astro.js');
  const child = spawn(process.execPath, [astro, 'preview', '--port', String(port)], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (chunk) => (log += chunk.toString()));
  child.stderr.on('data', (chunk) => (log += chunk.toString()));

  const origin = `http://localhost:${port}`;
  const target = `${origin}${BASE}/`;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(target);
      if (res.ok) return { child, origin, log: () => log };
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  child.kill('SIGTERM');
  throw new Error(`preview did not start on ${target}\n${log}`);
}

export async function stopPreview(server) {
  if (!server?.child) return;
  server.child.kill('SIGTERM');
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (!server.child.killed) server.child.kill('SIGKILL');
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
