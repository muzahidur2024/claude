// Puts all test screenshots on one sheet, over a desktop-like colour, for a quick look.
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch } from './pose-sheet.mjs';
const [dir = 'ci-out/shots', out = 'ci-out/contact.png', filter = ''] = process.argv.slice(2);
const files = (await readdir(dir)).filter((f) => f.endsWith('.png') && f.match(filter)).sort();
const b = await launch(), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const img = await Promise.all(files.map(async (f) => `<figure><img src="data:image/png;base64,${(await readFile(resolve(dir, f))).toString('base64')}"><figcaption>${f}</figcaption></figure>`));
await p.setContent(`<style>body{margin:8px;background:#7fa3b5;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:10px}figure{margin:0;border:1px dashed #567}</style>${img.join('')}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
