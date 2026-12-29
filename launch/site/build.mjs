// Refreshes the shared files of the website: cat code, font, icon, logo, clip and poster.   node launch/site/build.mjs
import { copyFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { catBundle } from '../../scripts/pose-sheet.mjs';
const here = import.meta.dirname, root = resolve(here, '../..');
await writeFile(resolve(here, 'cat.js'), await catBundle());
for (const [a, b] of [['src/renderer/shared/grandstander.woff2', 'grandstander.woff2'], ['assets/icon.png', 'icon.png'], ['assets/logo.svg', 'logo.svg'], ['launch/clip/tokka-1080x1080.mp4', 'tokka-1080x1080.mp4']])
  await copyFile(resolve(root, a), resolve(here, b));
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '6.4', '-i', resolve(here, 'tokka-1080x1080.mp4'), '-frames:v', '1', '-q:v', '4', resolve(here, 'poster.jpg')], { stdio: 'inherit' });
