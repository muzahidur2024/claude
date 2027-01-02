import {
  app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, net, powerMonitor, screen, shell, Tray,
  type IpcMainEvent, type IpcMainInvokeEvent,
} from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import config from '../config.json' with { type: 'json' };
import { Brain, type PlayKind } from '../core/brain.ts';
import { cleanText, freshData } from '../core/data.ts';
import { applyCheck, checkLicence, moodFor, needsRecheck, planFor, type CheckResult, type Post } from '../core/licence.ts';
import type { Page, PanelState } from '../core/panel.ts';
import { layout, type Screen } from '../core/place.ts';
import { silenceReason, type SilenceReason, type Surroundings } from '../core/silence.ts';
import { Store } from '../core/store.ts';
import type { PetButton } from '../core/types.ts';
import { fullscreenProblem, notificationState } from './fullscreen.ts';
import { lockDown, ORIGIN, registerScheme } from './security.ts';

// ---- start-up ------------------------------------------------------------------

const TEST = process.argv.includes('--tokka-test');
const FAKE_MOUSE = TEST && !process.argv.includes('--tokka-real-mouse');
const dataArg = process.argv.find((a) => a.startsWith('--tokka-data='));
if (TEST && dataArg) app.setPath('userData', path.resolve(dataArg.slice('--tokka-data='.length)));
// Load Node's lazy web classes now. Loading them later, with a debugger attached, could fail half-way and leave blank pages.
performance.now();
void new Response('');

app.setAppUserModelId('com.tokka.app');
registerScheme();
if (!app.requestSingleInstanceLock()) app.exit(0);

const DIST = path.join(__dirname, '..');
const ASSETS = path.join(DIST, '..', 'assets');

/** Tests can move the clock and fake the surroundings. In normal use nothing here changes. */
const test = { offset: 0, around: {} as Partial<Surroundings>, post: null as Post | null, pep: false };
const now = (): number => Date.now() + test.offset;
const shop = { ...config };

const store = new Store(app.getPath('userData'));
let brain: Brain;
let pet: BrowserWindow | null = null;
let panel: BrowserWindow | null = null;
let tray: Tray | null = null;
let page: Page = 'tasks';
let focusAdd = false;
let hidden = false;
let locked = false;
let quitting = false;
let shortcutOk = false;
let silence: SilenceReason = null;
let quns: number | null = null;
let dirty = false;

// ---- data ------------------------------------------------------------------------

function save(): void {
  dirty = false;
  brain.data.lastSeen = Math.max(brain.data.lastSeen, now());
  try { store.save(brain.data); } catch (e) { console.warn('Could not save data:', e); dirty = true; }
}
const newBrain = (data = store.load(now())): Brain => new Brain(data, now, (what) => {
  if (what === 'data') dirty = true;
  queueRefresh();
}, undefined, () => (TEST ? (test.pep ? 0 : 1) : Math.random()));

let refreshQueued = false;
function queueRefresh(): void {
  if (refreshQueued) return;
  refreshQueued = true;
  setImmediate(() => {
    refreshQueued = false;
    if (dirty) save();
    sendPet(); sendPanel(); buildTray();
  });
}

// ---- pet window --------------------------------------------------------------------

const webPreferences = (preload: string) => ({
  preload: path.join(DIST, 'preload', preload), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false,
});
const screens = (): Screen[] => screen.getAllDisplays().map((d) => ({ id: d.id, workArea: d.workArea }));
const whereToSit = () => layout(brain.data.place, screens(), screen.getPrimaryDisplay().id, brain.data.settings.size);
let homeX = 0;

function sitDown(): void {
  if (!pet || drag) return;
  const l = whereToSit();
  pet.setBounds(l.bounds);
  homeX = l.homeX;
  pet.webContents.send('pet:home', homeX);
}

function createPet(): void {
  const l = whereToSit();
  homeX = l.homeX;
  pet = new BrowserWindow({
    ...l.bounds, title: 'Tokka', show: false, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false,
    fullscreenable: false, skipTaskbar: true, focusable: false, hasShadow: false, alwaysOnTop: true, backgroundColor: '#00000000',
    webPreferences: webPreferences('pet.cjs'),
  });
  pet.setAlwaysOnTop(true, 'screen-saver');
  pet.setIgnoreMouseEvents(true, { forward: true });
  pet.webContents.on('render-process-gone', () => { if (!quitting) pet?.webContents.reload(); });
  pet.on('close', (e) => { if (!quitting) e.preventDefault(); });
  pet.loadURL(`${ORIGIN}/pet/index.html`).catch(() => { /* security.ts tries again */ });
}

let lastView = '';
function sendPet(force = false): void {
  if (!pet) return;
  const view = brain.view(), key = JSON.stringify(view);
  if (key === lastView && !force) return;
  lastView = key;
  pet.webContents.send('pet:view', view);
}

/** Tokka is on screen unless hidden, before the first run is done, or while something is full screen. */
function showOrHidePet(): void {
  if (!pet) return;
  const want = !hidden && brain.data.firstRunDone && silence !== 'full-screen' && silence !== 'locked';
  if (want && !pet.isVisible()) {
    pet.showInactive();
    pet.setAlwaysOnTop(true, 'screen-saver');
  } else if (!want && pet.isVisible()) pet.hide();
}

/** Windows does not always tell a see-through window that the mouse is above it, so look for ourselves. */
let seen = '';
function followMouse(): void {
  if (!pet?.isVisible()) return;
  const m = screen.getCursorScreenPoint(), b = pet.getBounds(), x = m.x - b.x, y = m.y - b.y;
  const inside = x >= 0 && y >= 0 && x < b.width && y < b.height, key = inside ? `${x},${y}` : '';
  if (key === seen) return;
  seen = key;
  pet.webContents.send('pet:mouse', inside ? { x, y } : { x: -1, y: -1 });
}

let drag: { dx: number; dy: number } | null = null;
function onDrag(step: string, x: number, y: number): void {
  if (!pet) return;
  const p = FAKE_MOUSE ? { x, y } : screen.getCursorScreenPoint();
  const b = pet.getBounds();
  if (step === 'start') { drag = { dx: p.x - b.x, dy: p.y - b.y }; return; }
  if (!drag) return;
  // Fixed size on purpose: plain setPosition grows windows on scaled Windows screens.
  const next = { x: Math.round(p.x - drag.dx), y: Math.round(p.y - drag.dy), width: b.width, height: b.height };
  pet.setBounds(next);
  if (step === 'end') {
    drag = null;
    const place = { x: next.x + homeX, y: next.y + next.height };
    brain.data.place = { ...place, displayId: screen.getDisplayNearestPoint({ x: place.x, y: place.y - 40 }).id };
    sitDown();
    dirty = true;
    queueRefresh();
  }
}

// ---- panel window --------------------------------------------------------------------

/** The panel, unless it is gone or half gone. */
function livePanel(): BrowserWindow | null {
  if (panel && (panel.isDestroyed() || !panel.webContents || panel.webContents.isDestroyed())) panel = null;
  return panel;
}
function openPanel(to: Page, add = false): void {
  page = brain.data.firstRunDone ? to : 'welcome';
  focusAdd = add && page === 'tasks';
  if (livePanel() && panel) {
    if (panel.isMinimized()) panel.restore();
    panel.show(); panel.focus();
    sendPanel();
    if (focusAdd) { focusAdd = false; panel.webContents.send('panel:focus-add'); }
    return;
  }
  panel = new BrowserWindow({
    width: 440, height: 680, minWidth: 380, minHeight: 480, title: 'Tokka', show: false, backgroundColor: '#fff6e0',
    icon: path.join(ASSETS, 'icon.png'), autoHideMenuBar: true, maximizable: false, fullscreenable: false,
    webPreferences: webPreferences('panel.cjs'),
  });
  panel.removeMenu();
  panel.once('ready-to-show', () => { mine.show(); mine.focus(); });
  const mine = panel;
  mine.webContents.once('destroyed', () => { if (!mine.isDestroyed()) mine.destroy(); });
  panel.on('closed', () => {
    if (panel === mine) panel = null;
    // Closing the welcome cards early is fine: Tokka just appears.
    if (!quitting && !brain.data.firstRunDone) { finishFirstRun(); }
  });
  panel.loadURL(`${ORIGIN}/panel/index.html`).catch(() => { /* security.ts tries again */ });
}

function panelState(): PanelState {
  const d = brain.data, plan = planFor(d, now()), view = brain.view();
  const asking = ['ask', 'tinyDone', 'offer', 'ball'].includes(view.scene) ? { line: view.line ?? '', buttons: view.buttons } : null;
  return {
    page, firstRunDone: d.firstRunDone, tasks: d.tasks, reminders: d.reminders, settings: d.settings, fish: d.fish,
    session: brain.session, nextCheckIn: brain.nextCheckIn, silence, plan, moodNow: moodFor(d.settings, plan),
    licenceTail: d.licence ? d.licence.key.slice(-4) : null,
    shop: { open: !!(shop.gumroadProductId && shop.buyUrl), price: shop.price },
    asking, shortcutOk, storeBuild: !!process.windowsStore, version: app.getVersion(), now: now(),
  };
}
function sendPanel(): void { livePanel()?.webContents.send('panel:state', panelState()); }

function finishFirstRun(): void {
  if (brain.data.firstRunDone) return;
  brain.data.firstRunDone = true;
  brain.changed();
  showOrHidePet();
}

const acts: Record<string, (...a: unknown[]) => unknown> = {
  page: (p) => { if (['tasks', 'reminders', 'settings'].includes(p as string)) { page = p as Page; sendPanel(); } },
  addTask: (t) => brain.addTask(t),
  editTask: (id, t) => brain.editTask(String(id), t),
  moveTask: (id, to) => brain.moveTask(String(id), Number(to)),
  deleteTask: (id) => brain.deleteTask(String(id)),
  finishTask: (id) => brain.finish(String(id)),
  toggle: () => toggle(),
  press: (id) => brain.press(id as PetButton),
  addReminder: (r) => brain.addReminder((r ?? {}) as { text: unknown; time: unknown; repeat: unknown }),
  deleteReminder: (id) => brain.deleteReminder(String(id)),
  settings: (patch) => {
    const before = brain.data.settings;
    brain.setSettings(patch);
    const s = brain.data.settings;
    if (s.size !== before.size) sitDown();
    if (s.autostart !== before.autostart) setAutostart(s.autostart);
  },
  firstRunDone: () => { finishFirstRun(); brain.start(); panel?.close(); },
  close: () => panel?.close(),
  buy: () => { if (/^https:\/\//.test(shop.buyUrl)) void shell.openExternal(shop.buyUrl); },
  licence: (key) => activate(cleanText(key, 200)),
  exportData: () => exportData(),
  deleteData: () => deleteData(),
};

// ---- licence: the only network call in the app -------------------------------------------

const post: Post = async (url, body) => {
  if (test.post) return test.post(url, body);
  const res = await net.fetch(url, {
    method: 'POST', body: body.toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(15_000),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
};

async function activate(key: string): Promise<CheckResult | 'closed'> {
  if (!shop.gumroadProductId || !key) return 'closed';
  const result = await checkLicence(post, shop.gumroadProductId, key, brain.data.licence?.key === key);
  // A typo must not wipe a licence that already works.
  if (result === 'valid' || (result !== 'offline' && brain.data.licence?.key === key)) { applyCheck(brain.data, key, result, now()); brain.changed(); }
  return result;
}
let checking = false;
async function recheck(): Promise<void> {
  const l = brain.data.licence;
  if (!l || !shop.gumroadProductId || checking || !needsRecheck(l, now())) return;
  checking = true;
  try {
    const result = await checkLicence(post, shop.gumroadProductId, l.key, true);
    if (brain.data.licence === l) { applyCheck(brain.data, l.key, result, now()); brain.changed(); }
  } finally { checking = false; }
}

// ---- my data ----------------------------------------------------------------------------

async function exportData(): Promise<boolean> {
  const { licence, ...rest } = brain.data;
  const out = { app: 'Tokka', exportedAt: new Date(now()).toISOString(), ...rest, licence: licence ? { ...licence, key: `…${licence.key.slice(-4)}` } : null };
  let file: string | undefined;
  if (TEST) file = path.join(app.getPath('userData'), 'export.json');
  else {
    const opts = { defaultPath: path.join(app.getPath('documents'), 'tokka-data.json'), filters: [{ name: 'JSON', extensions: ['json'] }] };
    const r = livePanel() ? await dialog.showSaveDialog(panel!, opts) : await dialog.showSaveDialog(opts);
    file = r.canceled ? undefined : r.filePath;
  }
  if (!file) return false;
  await fs.promises.writeFile(file, JSON.stringify(out, null, 2));
  return true;
}

function deleteData(): void {
  setAutostart(false);
  store.erase();
  brain = newBrain(freshData(now()));
  dirty = true;
  page = 'welcome';
  sitDown(); showOrHidePet(); queueRefresh();
}

function setAutostart(on: boolean): void {
  if (process.platform !== 'win32' || process.windowsStore) return;
  app.setLoginItemSettings({ openAtLogin: on, name: 'Tokka', path: process.execPath, args: [] });
}

// ---- tray and shortcut --------------------------------------------------------------------

function toggle(): void {
  if (!brain.toggle()) openPanel('tasks', true);
}

let trayKey = '';
let trayMenu: Menu | null = null;
function buildTray(): void {
  if (!tray) return;
  const label = brain.session === 'on' ? 'Pause' : brain.session === 'paused' ? 'Resume' : 'Start';
  const key = `${label}${hidden}`;
  if (key === trayKey) return;
  trayKey = key;
  trayMenu = Menu.buildFromTemplate([
    { id: 'toggle', label, click: toggle },
    { id: 'add', label: 'Add task\tCtrl+Alt+T', click: () => openPanel('tasks', true) },
    { id: 'hide', label: hidden ? 'Show Tokka' : 'Hide', click: () => { hidden = !hidden; tick(); buildTray(); } },
    { id: 'settings', label: 'Settings', click: () => openPanel('settings') },
    { type: 'separator' },
    { id: 'quit', label: 'Quit', click: () => app.quit() },
  ]);
  tray.setContextMenu(trayMenu);
  tray.setToolTip(brain.session === 'on' ? 'Tokka is on duty' : 'Tokka');
}

// ---- the heartbeat: once a second ------------------------------------------------------------

let beats = 0;
function tick(): void {
  if (beats++ % 3 === 0 || TEST) quns = notificationState();
  const real: Surroundings = { notificationState: quns, locked, idleSeconds: powerMonitor.getSystemIdleTime(), hidden };
  silence = silenceReason({ ...real, ...test.around }, brain.data.settings, now());
  brain.tick(silence !== null || !brain.data.firstRunDone);
  showOrHidePet();
  sendPet();
  if (livePanel()?.isVisible()) sendPanel();
  if (beats % 600 === 0) save();
  if (beats % 3600 === 5) void recheck();
}

// ---- messages from our own windows only ---------------------------------------------------------

const fromPet = (e: IpcMainEvent): boolean => !!pet && e.sender === pet.webContents;
const fromPanel = (e: IpcMainEvent | IpcMainInvokeEvent): boolean => e.sender === livePanel()?.webContents;
const onPet = (channel: string, fn: (...a: never[]) => void): void => {
  ipcMain.on(channel, (e, ...a) => { if (fromPet(e)) fn(...(a as never[])); });
};
onPet('pet:ready', () => { pet!.webContents.send('pet:home', homeX); sendPet(true); });
onPet('pet:press', (id: PetButton, text?: string) => brain.press(id, text));
onPet('pet:play', (kind: PlayKind) => { if (['poke', 'drag', 'drop', 'yarn', 'treat'].includes(kind)) brain.play(kind); });
onPet('pet:solid', (yes: boolean) => { if (yes) pet!.setIgnoreMouseEvents(false); else pet!.setIgnoreMouseEvents(true, { forward: true }); });
onPet('pet:typing', (yes: boolean) => {
  pet!.setFocusable(yes);
  pet!.setSkipTaskbar(true);
  if (yes) pet!.focus(); else pet!.blur();
  pet!.setAlwaysOnTop(true, 'screen-saver');
});
onPet('pet:drag', (step: string, x: number, y: number) => onDrag(step, Number(x), Number(y)));
onPet('pet:toggle', () => toggle());
onPet('pet:open', (to: Page, add: boolean) => openPanel(to, add));
ipcMain.on('panel:ready', (e) => {
  if (!fromPanel(e)) return;
  sendPanel();
  if (focusAdd) { focusAdd = false; panel!.webContents.send('panel:focus-add'); }
});
ipcMain.handle('panel:act', (e, name: string, ...a) => {
  if (!fromPanel(e) || !Object.hasOwn(acts, name)) return undefined;
  return acts[name]!(...a);
});

// ---- go --------------------------------------------------------------------------------------------

app.on('second-instance', () => { hidden = false; tick(); buildTray(); openPanel('tasks'); });
app.on('window-all-closed', () => { /* lives in the tray */ });
// Quit must always quit. Everything is on disk after save(), so end the process ourselves if Chromium's own goodbye gets stuck.
const end = (): void => { tray?.destroy(); process.kill(process.pid, 'SIGKILL'); };
app.on('before-quit', () => { quitting = true; if (brain) save(); setTimeout(end, 3000); });
app.on('quit', end);

void app.whenReady().then(() => {
  lockDown(path.join(DIST, 'renderer'));
  brain = newBrain();
  if (store.loadedFrom === 'fresh') save();
  tray = new Tray(nativeImage.createFromPath(path.join(ASSETS, 'tray.png')));
  tray.on('click', () => openPanel('tasks'));
  shortcutOk = globalShortcut.register('Control+Alt+T', () => openPanel('tasks', true));
  buildTray();
  createPet();
  powerMonitor.on('lock-screen', () => { locked = true; tick(); });
  powerMonitor.on('unlock-screen', () => { locked = false; tick(); });
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed'] as const) screen.on(ev as 'display-added', () => sitDown());
  if (fullscreenProblem()) console.warn('Full-screen detection is off:', fullscreenProblem());
  pet!.once('ready-to-show', () => { tick(); if (brain.data.firstRunDone) brain.hello(); });
  if (!brain.data.firstRunDone) openPanel('welcome');
  setInterval(tick, 1000);
  if (!FAKE_MOUSE) setInterval(followMouse, 80);
  setTimeout(() => void recheck(), 5000);
  if (TEST && process.argv.includes('--tokka-quit')) setTimeout(() => app.quit(), 1500);
  if (TEST) {
    (globalThis as Record<string, unknown>).__tokka = {
      test, shop, openPanel, tick, recheck, quns: () => quns, file: store.file,
      brain: () => brain, windows: () => ({ pet, panel }), silence: () => silence,
menu: (id: string) => trayMenu!.getMenuItemById(id)!.click(), labels: () => trayMenu!.items.map((i) => i.label),
      /** Move the fake clock on, one second at a time, like the real heartbeat. */
      advance: (ms: number) => { for (let t = 0; t < ms; t += 1000) { test.offset += 1000; tick(); } },
    };
  }
});
