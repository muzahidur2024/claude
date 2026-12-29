// Draws the app icon, tray icon, store tiles and logo from the cat's own tail.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import pngToIco from 'png-to-ico';
import { catBundle, launch } from './pose-sheet.mjs';

const root = resolve(import.meta.dirname, '..');
const browser = await launch();
const page = await browser.newPage();
await page.addScriptTag({ content: await catBundle() });

/** The back of a bean-shaped head with one bent ear, and the question-mark tail in front of it. */
const icon = (small, bang = 0) => page.evaluate(([small, bang]) => {
  const T = window.Tokka, w = small ? 20 : 13, k = small ? 1.5 : 1.27, i = small ? 7.5 : 7;
  const head = 'M34 238Q18 238 18 214Q20 150 28 104Q38 58 128 56Q218 58 228 104Q236 150 238 214Q238 238 222 238Z';
  const earL = 'M32 128Q22 60 40 22Q46 12 58 20Q90 40 108 68Z', earR = 'M150 66Q166 40 188 20Q196 14 206 22L226 44L226 120Z';
  const flap = 'M184 24Q214 10 236 34Q250 54 244 78Q240 88 230 80Q210 62 186 50Q174 38 184 24Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <g fill="${T.INK}" stroke="${T.INK}" stroke-width="${w * 2}" stroke-linejoin="round"><path d="${earL}"/><path d="${earR}"/><path d="${head}"/></g>
    <g fill="${T.CREAM}"><path d="${earL}"/><path d="${earR}"/><path d="${head}"/></g>
    <path d="${flap}" fill="${T.CREAM}" stroke="${T.INK}" stroke-width="${w}" stroke-linejoin="round"/>
    <g transform="translate(${bang ? 128 : 126} ${small ? 214 : 205}) scale(${k * 0.93})"><path d="${T.tailPath(bang, i)}" fill="${T.INK}"/><circle r="${11 + i}" fill="${T.INK}"/><path d="${T.tailPath(bang)}" fill="${T.MUSTARD}"/><circle r="11" fill="${T.MUSTARD}"/></g></svg>`;
}, [small, bang]);

async function png(svg, w, h = w, scale = 1, bg = 'transparent') {
  await page.setViewportSize({ width: w, height: h });
  const s = Math.round(Math.min(w, h) * scale);
  await page.setContent(`<style>html,body{margin:0;height:100%;background:${bg}}body{display:grid;place-items:center}svg{width:${s}px;height:${s}px;display:block}</style>${svg}`);
  return page.screenshot({ omitBackground: true });
}
const big = await icon(false), small = await icon(true);
for (const d of ['assets', 'build', 'build/appx']) await mkdir(resolve(root, d), { recursive: true });
const put = (p, b) => writeFile(resolve(root, p), b);

const sizes = [];
for (const n of [16, 20, 24, 32, 40, 48, 64, 128, 256]) sizes.push(await png(n <= 32 ? small : big, n));
await put('build/icon.ico', await pngToIco(sizes));
await put('build/icon.png', await png(big, 512));
await put('assets/icon.png', await png(big, 256));
await put('assets/tray.png', await png(small, 16));
await put('assets/tray@1.25x.png', await png(small, 20));
await put('assets/tray@1.5x.png', await png(small, 24));
await put('assets/tray@2x.png', await png(small, 32));
await put('assets/logo.svg', big);
await put('assets/logo-done.svg', await icon(false, 1));
await put('build/appx/StoreLogo.png', await png(big, 50));
await put('build/appx/Square44x44Logo.png', await png(big, 44));
await put('build/appx/Square150x150Logo.png', await png(big, 150, 150, 0.7));
await put('build/appx/Wide310x150Logo.png', await png(big, 310, 150, 0.8));
await browser.close();
