import { _electron, expect, type ElectronApplication, type Page } from '@playwright/test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export const EXE = process.env.TOKKA_EXE;
export const SHOTS = path.resolve(process.env.TOKKA_SHOTS ?? 'ci-out/shots');
export const SEC = 1000, MIN = 60_000, DAY = 86_400_000;

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface App {
  app: ElectronApplication; pet: Page; dir: string; problems: string[];
  panel: () => Promise<Page>;
  /** Run something against the app's test hook in the main process. */
  hook: <T, A = null>(fn: (k: any, arg: A) => T, arg?: A) => Promise<T>;
  advance: (ms: number) => Promise<void>;
  scene: () => Promise<string>;
  shot: (name: string, page?: Page) => Promise<void>;
  close: (keepData?: boolean) => Promise<void>;
}

export async function launch(opts: { data?: object; dir?: string } = {}): Promise<App> {
  const dir = opts.dir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'tokka-e2e-'));
  if (opts.data) fs.writeFileSync(path.join(dir, 'tokka.json'), JSON.stringify(opts.data));
  const flags = ['--tokka-test', `--tokka-data=${dir}`, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])];
  const app = await _electron.launch(EXE ? { executablePath: EXE, args: flags } : { args: ['.', ...flags] });
  const problems: string[] = [];
  const watch = (p: Page): void => {
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${p.url()}: ${m.text()}`); });
    p.on('pageerror', (e) => problems.push(`${p.url()}: ${e.stack}`));
  };
  app.windows().forEach(watch);
  app.on('window', watch);
  // Chromium itself grumbles about D-Bus and GPUs on servers; only our own process output counts.
  app.process().stderr?.on('data', (d: Buffer) => { for (const l of d.toString().split('\n')) if (!/^\[\d+:/.test(l) && /UnhandledPromise|Uncaught|TypeError|ReferenceError|Could not|detection is off(?!: not Windows)/.test(l)) problems.push(`main: ${l}`); });

  const hook: App['hook'] = (fn, arg) => app.evaluate((_e, [src, a]) => new Function('k', 'a', `return (${src})(k, a)`)((globalThis as any).__tokka, a), [fn.toString(), arg ?? null] as const) as any;
  await expect.poll(() => app.evaluate(() => !!(globalThis as any).__tokka)).toBe(true);
  await hook((k) => { k.test.around = { notificationState: 5, locked: false, idleSeconds: 0 }; k.tick(); });
  const find = async (part: string): Promise<Page> => {
    await expect.poll(() => app.windows().some((w) => w.url().includes(part)), { timeout: 15_000 }).toBe(true);
    const p = app.windows().find((w) => w.url().includes(part))!;
    await p.waitForLoadState();
    return p;
  };
  const pet = await find('/pet/');
  // The greeting comes with the first paint. Wait for it, so it can't land in the middle of a test.
  if (await hook((k) => k.brain().data.firstRunDone)) await expect.poll(() => hook((k) => k.brain().view().seq), { timeout: 15_000 }).toBeGreaterThan(0);
  return {
    app, pet, dir, problems, hook,
    panel: () => find('/panel/'),
    advance: (ms) => hook((k, a) => { k.advance(a); }, ms),
    scene: () => hook((k) => k.brain().view().scene),
    shot: async (name, page = pet) => {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(page === pet ? { omitBackground: false } : {}) });
    },
    close: async (keepData = false) => {
      // Very rarely Electron doesn't finish closing while a test tool is attached. End it and say so.
      const hung = await Promise.race([app.close().then(() => false), new Promise<boolean>((r) => { setTimeout(() => r(true), 12_000); })]);
      if (hung) { console.log('note: Electron did not exit by itself; ended it'); app.process().kill('SIGKILL'); }
      if (!opts.dir && !keepData) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); },
  };
}

export const saved = (tasks: string[] = ['Write the report', 'Call the bank', 'Tidy the desk'], extra: object = {}): object => ({
  version: 1, firstRunDone: true, trialStart: Date.now(), lastSeen: Date.now(), fish: 2, reminders: [], settings: {},
  tasks: tasks.map((text, i) => ({ id: `t${i}`, text, createdAt: Date.now() })), ...extra,
});
export const readFile = (a: App): any => JSON.parse(fs.readFileSync(path.join(a.dir, 'tokka.json'), 'utf8'));
export const debug = (a: App): Promise<any> => a.pet.evaluate(() => (window as any).tokkaDebug());
export const press = (a: App, label: string): Promise<void> => a.pet.getByRole('button', { name: label, exact: true }).click();
/** The middle of the cat in window coordinates. */
export async function catSpot(a: App): Promise<{ x: number; y: number }> {
  const d = await debug(a), h = await a.pet.evaluate(() => innerHeight);
  return { x: d.x + 4, y: h - 45 };
}
