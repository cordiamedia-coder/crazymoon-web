import { copyFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';

const direct = new URL('../dist/404.html', import.meta.url);
const nested = new URL('../dist/404/index.html', import.meta.url);
const dest = direct;

try {
  await access(direct, constants.R_OK);
  console.log('postbuild: dist/404.html already emitted');
} catch {
  try {
    await access(nested, constants.R_OK);
    await copyFile(nested, dest);
    console.log('postbuild: copied dist/404/index.html to dist/404.html');
  } catch {
    console.warn('postbuild: no 404 output found');
  }
}
