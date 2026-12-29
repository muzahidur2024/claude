// Draws every animation and outfit onto docs/pose-sheet.png, using the real cat code.
import { build } from 'vite';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '..');
export async function catBundle() {
  const res = await build({
    configFile: false, root, logLevel: 'warn', publicDir: false,
    build: { write: false, minify: false, lib: { entry: resolve(root, 'src/cat/index.ts'), formats: ['iife'], name: 'Tokka', fileName: 'cat' } },
  });
  return (Array.isArray(res) ? res[0] : res).output[0].code;
}
export async function fontCss() {
  const req = createRequire(import.meta.url);
  const file = req.resolve('@fontsource-variable/grandstander/files/grandstander-latin-wght-normal.woff2');
  return `@font-face{font-family:Grandstander;font-weight:100 900;src:url(data:font/woff2;base64,${(await readFile(file)).toString('base64')})}`;
}
export const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });

if (process.argv[1] === import.meta.filename) {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 });
  await page.setContent(`<style>${await fontCss()}
    body{margin:0;background:#dfe8ee;font:600 17px Grandstander;color:#1d2747;display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:14px}
    figure{margin:0;text-align:center} svg{width:200px;height:200px;overflow:visible}
    .tokka-text{height:100%;display:flex;align-items:center;justify-content:center;text-align:center;font:700 22px/1.05 Grandstander;color:#1d2747}
    .wide{grid-column:span 2} .wide svg{margin-left:120px}</style>`);
  await page.addScriptTag({ content: await catBundle() });
  await page.evaluate(() => {
    const { Cat, pose, confetti } = window.Tokka;
    const add = (label, anim, t, o = {}) => {
      const fig = document.createElement('figure'), cat = new Cat();
      if (o.outfit) cat.setOutfit(o.outfit);
      if (o.sign) { cat.setProp('sign', o.sign); fig.className = 'wide'; }
      if (o.ball) { cat.setProp('ball', o.ball); fig.className = 'wide'; }
      cat.draw(pose(anim, t, o.dir ?? -1), t);
      if (o.party) for (const c of confetti(t)) {
        const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        for (const [k, v] of Object.entries({ x: -c.w / 2, y: -c.h / 2, width: c.w, height: c.h, fill: c.c, opacity: c.o, transform: `translate(${c.x} ${c.y}) rotate(${c.r})` })) r.setAttribute(k, v);
        cat.el.prepend(r);
      }
      const cap = document.createElement('figcaption'); cap.textContent = label;
      fig.append(cat.el, cap); document.body.append(fig);
    };
    add('idle', 'idle', 0.5); add('blink', 'idle', 2.98); add('walk left', 'walk', 0.12); add('walk right', 'walk', 0.45, { dir: 1 }); add('sit', 'sit', 0.6); add('nap', 'nap', 1.4); add('tap', 'tap', 0.5);
    add('wait', 'wait', 0.5); add('nod', 'nod', 0.3); add('listen', 'listen', 0.5); add('sulk', 'sulk', 1.5); add('sulk: peek', 'sulk', 3.8); add('celebrate', 'celebrate', 0.65, { party: 1 }); add('celebrate end', 'celebrate', 3.9);
    add('poked', 'poked', 0.05); add('dragged', 'dragged', 0.3); add('chase', 'chase', 0.1); add('hold sign', 'sign', 0.5, { sign: 'Water the office plant' }); add('ball', 'ball', 0.5, { ball: 'Write the report' });
    for (const o of ['tie', 'crown', 'raincoat', 'scarf', 'headphones', 'robot']) add(o, 'idle', 0.5, { outfit: o });
  });
  await page.evaluate(() => document.fonts.ready);
  await mkdir(resolve(root, 'docs'), { recursive: true });
  await page.screenshot({ path: resolve(root, 'docs/pose-sheet.png'), fullPage: true });
  await browser.close();
}
