import { mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = join(ROOT, 'src/assets');
const PUBLIC = join(ROOT, 'public');
const HOST = 'https://www.crazymoon.com.mx/uploads/1/4/4/0/144023694/';

const manifest = {
  'beers/munich-helles.png': 'published/copy-of-munich-helles.png',
  'beers/honey-blonde.png': 'published/honey-blonde.png',
  'beers/dry-irish-stout.png': 'published/dry-irish-stout.png',
  'beers/apa-rye.png': 'published/apa-rye.png',
  'beers/neipa.png': 'published/neipa.png',
  'beers/hidromiel.png': 'published/can-hidro-orig.png',
  'astro/astro-guitar.png': 'published/astro-guitar-silo_1.png',
  'astro/astro-keg.png': 'editor/astro-drinking-keg_1.png',
  'astro/astro-lounge.png': 'editor/astro-lounge_3.png',
  'astro/astro-trumpet.png': 'published/astro-trumpit-2_4.png',
  'photos/taproom-award.jpg': 'published/chalula-w-award_1.jpg',
  'photos/taproom-interior.jpg': 'published/2022-08-19-21-36-56-img-4832-copie-min-sm_1.jpg',
  'photos/taproom-detail.jpg': 'published/da4dbe62-1972-4a9f-a4e8-1d486e0472bd_1.jpg',
  'photos/taproom-1.jpg': 'published/screen-shot-2022-11-29-at-12-25-46-pm_1.png',
  'photos/taproom-2.jpg': 'published/screen-shot-2022-11-30-at-7-34-25-am_1.png',
  'photos/taproom-3.jpg': 'published/screen-shot-2022-11-30-at-7-34-38-am_3.png',
  'photos/food-wings.jpg': 'published/screen-shot-2022-11-30-at-7-39-01-am_1.png',
  'photos/team.jpg': 'published/screen-shot-2022-11-30-at-7-38-42-am_1.png',
  'photos/food-ribs.jpg': 'ribs_1.jpg',
  'photos/food-sandwich.jpg': 'sandwich_1.jpg',
  'photos/food-mac.jpg': 'mac-cheese_2.jpg',
  'photos/award-2022.jpg': 'published/restaurant-guru-award-2022_1.jpg',
  'photos/family-fernando.jpg': 'editor/fernando-fam-external-slaes-manager_1.jpg',
  'photos/family-raul.jpg': 'editor/raul-fam-runs-tasting-room-chalula_1.jpg',
  'logo.gif': 'published/sd-logo-small-crazymoon-2-01.gif',
};

const MIN_SIZE = 4 * 1024;

function signature(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 3).toString() === 'GIF') return 'gif';
  return null;
}

async function existsBig(path) {
  try {
    const s = await stat(path);
    return s.size > MIN_SIZE;
  } catch {
    return false;
  }
}

let downloaded = 0;
let skipped = 0;

for (const [dest, src] of Object.entries(manifest)) {
  const out = join(ASSETS, dest);
  await mkdir(dirname(out), { recursive: true });
  if (await existsBig(out)) {
    skipped += 1;
    continue;
  }
  const url = HOST + src;
  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36' },
  });
  if (!res.ok) throw new Error(`asset ${url} -> HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < MIN_SIZE) throw new Error(`asset ${url} -> ${buf.length} bytes`);
  const sig = signature(buf);
  if (!sig) throw new Error(`asset ${url} -> unknown signature`);
  await writeFile(out, buf);
  downloaded += 1;
  console.log(`asset ${dest} ${sig} ${(buf.length / 1024).toFixed(0)}KB`);
}

await mkdir(join(PUBLIC, 'media'), { recursive: true });
await sharp(join(ASSETS, 'logo.gif'))
  .resize({ width: 512, withoutEnlargement: true })
  .png()
  .toFile(join(PUBLIC, 'media/logo.png'));
console.log('asset logo.png');

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#07060B"/>
  <circle cx="930" cy="220" r="190" fill="#C9A227"/>
  <circle cx="870" cy="190" r="190" fill="#07060B"/>
  <text x="72" y="300" fill="#F3E8D7" font-family="Georgia, serif" font-size="92" font-weight="700">CRAZY MOON</text>
  <text x="76" y="380" fill="#C9A227" font-family="Georgia, serif" font-size="34" font-style="italic">La vida sabe mejor bajo la luna.</text>
  <text x="76" y="540" fill="#A79E8F" font-family="monospace" font-size="20" letter-spacing="6">CHOLULA · PUEBLA · DESDE 2017</text>
</svg>`;
await mkdir(join(PUBLIC, 'og'), { recursive: true });
await sharp(Buffer.from(ogSvg)).jpeg({ quality: 92 }).toFile(join(PUBLIC, 'og/crazymoon.jpg'));
console.log('asset og/crazymoon.jpg');

console.log(`assets: ${downloaded} downloaded, ${skipped} skipped`);
