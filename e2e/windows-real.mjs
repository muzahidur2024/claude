// Windows only: drives the installed app with the real mouse, to check what synthetic events cannot:
// click-through, clicking the cat, dragging, start-up entry, idle CPU, and the desktop as the user sees it.
import { _electron } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import koffi from 'koffi';

const user32 = koffi.load('user32.dll');
const mouse_event = user32.func('void __stdcall mouse_event(uint32 f, uint32 x, uint32 y, uint32 d, uintptr_t e)');
const shots = process.env.TOKKA_SHOTS ?? 'ci-out/shots';
mkdirSync(shots, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = {}, failed = [];
const check = (name, ok, detail = '') => { results[name] = `${ok ? 'ok' : 'FAILED'}${detail === '' ? '' : ` (${detail})`}`; if (!ok) failed.push(name); };
const powershell = (code) => execFileSync('powershell', ['-NoProfile', '-Command', code], { encoding: 'utf8' }).trim();
const desktop = (name) => powershell(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.resolve(shots, `${name}.png`)}')`);
// mouse_event sends real input, as hardware does; SetCursorPos only teleports the pointer.
const user = (n) => user32.func(`int __stdcall GetSystemMetrics(int n)`)(n);
const W = user(0), H = user(1);
const moveTo = (x, y) => mouse_event(0x8001, Math.round(((x + 0.5) * 65536) / W), Math.round(((y + 0.5) * 65536) / H), 0, 0);
async function glide(x0, y0, x1, y1, n = 12) { for (let i = 1; i <= n; i++) { moveTo(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)); await wait(25); } }
const down = () => mouse_event(2, 0, 0, 0, 0), up = () => mouse_event(4, 0, 0, 0, 0);

const dir = mkdtempSync(path.join(tmpdir(), 'tokka-real-'));
const now = Date.now();
writeFileSync(path.join(dir, 'tokka.json'), JSON.stringify({ version: 1, firstRunDone: true, trialStart: now, lastSeen: now, fish: 3, tasks: [{ id: 'a', text: 'Write the report', createdAt: now }, { id: 'b', text: 'Call the bank', createdAt: now }] }));
const app = await _electron.launch({ executablePath: process.env.TOKKA_EXE, args: ['--tokka-test', '--tokka-real-mouse', `--tokka-data=${dir}`] });
try {
  await wait(3000);
  const hook = (code) => app.evaluate((_e, c) => new Function('k', `return (${c})`)(globalThis.__tokka), code);
  results.notificationState = await hook('k.quns()');
  check('full-screen detection answers', results.notificationState !== null, results.notificationState);
  await hook('void (k.test.around = { notificationState: 5, locked: false, idleSeconds: 0 }, k.tick())');
  await hook('k.advance(8000)');
  const pet = app.windows().find((w) => w.url().includes('/pet/'));
  const dbg = () => pet.evaluate(() => window.tokkaDebug());
  const scale = await app.evaluate(({ screen }) => screen.getPrimaryDisplay().scaleFactor);
  const spot = async () => { const b = await hook('k.windows().pet.getBounds()'), d = await dbg(); return { b, x: Math.round((b.x + d.x + 4) * scale), y: Math.round((b.y + b.height - 45) * scale) }; };
  results.display = await app.evaluate(({ screen }) => JSON.stringify([screen.getPrimaryDisplay().bounds, screen.getPrimaryDisplay().workArea]));
  results.version = await app.evaluate(({ app: a }) => a.getVersion());
  desktop('30-desktop');

  // Empty part of the window: a click must reach whatever is underneath.
  let s = await spot();
  await hook('void (globalThis.under = new (process.getBuiltinModule("module").createRequire(process.resourcesPath + "/app.asar/package.json")("electron").BrowserWindow)({ x: k.windows().pet.getBounds().x - 40, y: k.windows().pet.getBounds().y - 40, width: 600, height: 440, frame: false }), globalThis.under.loadURL("data:text/html,<title>0</title><body style=background:lightblue onmousedown=document.title++>"))');
  await wait(1500);
  const ex = Math.round((s.b.x + 30) * scale), ey = Math.round((s.b.y + 60) * scale);
  await glide(ex + 40, ey + 40, ex, ey); await wait(200); down(); up(); await wait(400);
  check('clicks pass through empty parts', (await hook('globalThis.under.getTitle()')) === '1', await hook('globalThis.under.getTitle()'));

  // On the cat: hover card, then a poke. The window underneath must not get it.
  await glide(ex, ey, s.x, s.y); await wait(900);
  check('hover shows the card', await pet.locator('#card').isVisible());
  desktop('31-desktop-hover');
  down(); up(); await wait(500);
  check('a real click pokes the cat', (await hook('k.brain().view().scene')) === 'say', await hook('k.brain().view().line'));
  check('the cat catches the click', (await hook('globalThis.under.getTitle()')) === '1');

  // Drag with the real mouse.
  down(); await glide(s.x, s.y, s.x - 160, s.y - 110, 20); await wait(200); desktop('32-desktop-drag'); up(); await wait(900);
  const t = await spot();
  check('dragging moves Tokka', Math.abs(t.x - (s.x - 160)) < 14 && Math.abs(t.y - (s.y - 110)) < 14, `${s.x},${s.y} -> ${t.x},${t.y}`);
  check('dragging keeps the window size', t.b.width === s.b.width && t.b.height === s.b.height, `${t.b.width}x${t.b.height}`);
  await hook('void globalThis.under.destroy()');

  // Real click on a check-in button.
  await glide(t.x, t.y, 4, 4, 5);
  await hook('void (k.brain().start(), k.advance(1200000))');
  const btn = pet.getByRole('button', { name: "I'm on it" });
  await btn.waitFor(); await wait(500); desktop('33-desktop-check-in');
  const r = await btn.boundingBox(), b = await hook('k.windows().pet.getBounds()');
  const bx = Math.round((b.x + r.x + r.width / 2) * scale), by = Math.round((b.y + r.y + r.height / 2) * scale);
  await glide(bx - 90, by - 20, bx, by); await wait(250); down(); up(); await wait(400);
  check('a real click answers the check-in', (await hook('k.brain().view().scene')) === 'nod');
  await glide(bx, by, 4, 4, 5);

  // Start with Windows.
  await hook('k.openPanel("settings")'); await wait(1500);
  const panel = app.windows().find((w) => w.url().includes('/panel/'));
  await panel.getByLabel('Start with Windows').check(); await wait(700);
  const runKey = () => powershell("(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run').PSObject.Properties | Where-Object { $_.Value -like '*Tokka.exe*' } | ForEach-Object { $_.Value }");
  check('start with Windows is written', /Tokka\.exe/i.test(runKey()));
  desktop('34-desktop-settings');
  await panel.getByLabel('Start with Windows').uncheck(); await wait(700);
  check('and removed again', runKey() === '');
  await hook('void k.windows().panel.close()'); await hook('void k.advance(5000)');

  // Idle CPU over 20 s while napping, summed over all of Tokka's processes, as a share of the whole machine.
  await wait(9000);
  results.restingAnimation = (await dbg()).anim;
  const cpu = () => Number(powershell("(Get-Process Tokka | Measure-Object -Property CPU -Sum).Sum.ToString([cultureinfo]::InvariantCulture)"));
  const c0 = cpu(), t0 = Date.now(); await wait(20000); const c1 = cpu(), secs = (Date.now() - t0) / 1000;
  const cores = Number(process.env.NUMBER_OF_PROCESSORS ?? 4), pct = ((c1 - c0) / secs / cores) * 100;
  check('idle CPU under 2%', pct < 2, `${pct.toFixed(2)}% of ${cores} cores`);
} catch (e) { failed.push('crash'); results.crash = String(e?.stack ?? e); } finally {
  writeFileSync('ci-out/real.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
  await Promise.race([app.close(), wait(8000)]);
}
process.exit(failed.length ? 1 : 0);
