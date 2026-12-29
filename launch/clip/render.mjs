// Renders the 20 s clip as 1080x1080 and 1080x1920 MP4.   node launch/clip/render.mjs [--still 7.2]
import { mkdir, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { catBundle, fontCss, launch } from '../../scripts/pose-sheet.mjs';

const here = import.meta.dirname, FPS = 30, SECONDS = 20, WORKERS = 4;
const still = process.argv.indexOf('--still');
const bundle = await catBundle(), font = await fontCss();
const logo = await readFile(resolve(here, '../../assets/logo-done.svg'), 'utf8');
const scene = await readFile(resolve(here, 'scene.js'), 'utf8');

async function open(w, h) {
  const browser = await launch(), page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
  await page.setContent('<!doctype html><html><head></head><body></body></html>');
  await page.addStyleTag({ content: font });
  await page.evaluate((l) => { window.LOGO_DONE = l; }, logo);
  await page.addScriptTag({ content: bundle });
  await page.addScriptTag({ content: scene });
  await page.evaluate(() => { window.render(0); return document.fonts.load('700 20px Grandstander').then(() => document.fonts.ready); });
  return { browser, page };
}

for (const [name, w, h] of [['square', 1080, 1080], ['tall', 1080, 1920]]) {
  if (still > 0) {
    const { browser, page } = await open(w, h);
    for (const t of process.argv.slice(still + 1).map(Number)) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: resolve(here, `../../ci-out/still-${name}-${t}.jpg`), type: 'jpeg', quality: 70 }); }
    await browser.close();
    continue;
  }
  const dir = resolve(here, 'frames', name);
  await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  let next = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const { browser, page } = await open(w, h);
    for (let i = next++; i < FPS * SECONDS; i = next++) {
      await page.evaluate((t) => window.render(t), i / FPS);
      await page.screenshot({ path: resolve(dir, `${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 });
    }
    await browser.close();
  }));
  const out = resolve(here, `tokka-${w}x${h}.mp4`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', resolve(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  await rm(dir, { recursive: true, force: true });
  console.log('wrote', out);
}
