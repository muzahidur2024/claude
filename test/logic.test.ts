import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { LINES, LinePicker } from '../src/core/lines.ts';
import { freshData, mergeSettings, parseData, defaultSettings } from '../src/core/data.ts';
import { inQuietHours, silenceReason } from '../src/core/silence.ts';
import { addReminder, dueReminders, isDue, markShown } from '../src/core/reminders.ts';
import { applyCheck, checkLicence, DAY, moodFor, needsRecheck, outfitFor, planFor } from '../src/core/licence.ts';
import { addTask, currentTask, deleteTask, editTask, finishTask, laterCount, moveTask } from '../src/core/tasks.ts';
import { Store } from '../src/core/store.ts';
import { T0, HOUR } from './helpers.ts';

const all = Object.values(LINES).flatMap((p) => Object.values(p).flat());
describe('lines', () => {
  it('has 80+ unique lines, all at most 60 characters', () => {
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(80);
    expect(all.filter((l) => l.length > 60)).toEqual([]);
  });
  it('has something to say for every moment and mood', () => {
    for (const m of Object.keys(LINES) as (keyof typeof LINES)[])
      for (const mood of ['gentle', 'buddy', 'pushy'] as const) expect(new LinePicker().pick(m, mood)).toBeTruthy();
  });
  it('says every pep talk once before repeating any', () => {
    for (const mood of ['gentle', 'buddy', 'pushy'] as const) {
      const p = new LinePicker(), n = LINES.pep[mood]!.length;
      for (let round = 0; round < 3; round++) expect(new Set(Array.from({ length: n }, () => p.pick('pep', mood))).size).toBe(n);
    }
  });
  it('does not repeat itself back to back', () => {
    const p = new LinePicker(() => 0);
    expect(p.pick('checkin', 'buddy')).not.toBe(p.pick('checkin', 'buddy'));
  });
  it('makes no shaming or health claims', () => {
    expect(all.filter((l) => /\b(lazy|adhd|stupid|fail|failure|shame|useless|disappoint\w*|health\w*|again\?)\b/i.test(l))).toEqual([]);
  });
});

describe('tasks', () => {
  const d = () => { const x = freshData(T0); ['a', 'b', 'c'].forEach((t) => addTask(x, t, t, T0)); return x; };
  it('adds, trims and refuses empty text', () => {
    const x = d(); expect(addTask(x, '   ', 'z', T0)).toBeNull();
    expect(addTask(x, '  two   words ', 'z', T0)!.text).toBe('two words');
  });
  it('edits, moves, deletes', () => {
    const x = d(); editTask(x, 'a', 'A!'); expect(currentTask(x)!.text).toBe('A!');
    moveTask(x, 'c', 0); expect(x.tasks.map((t) => t.id)).toEqual(['c', 'a', 'b']);
    moveTask(x, 'c', 99); expect(x.tasks.map((t) => t.id)).toEqual(['a', 'b', 'c']);
    deleteTask(x, 'b'); expect(laterCount(x)).toBe(1); expect(x.fish).toBe(0);
  });
  it('one fish per finished task', () => {
    const x = d(); finishTask(x, 'a'); finishTask(x, 'a'); expect(x.fish).toBe(1);
  });
});

describe('silence', () => {
  const around = { notificationState: 5, locked: false, idleSeconds: 0, hidden: false };
  const s = defaultSettings();
  it.each([[1, true], [2, true], [3, true], [4, true], [5, false], [6, false], [7, false], [null, false]])(
    'notification state %s', (n, silent) => {
      expect(silenceReason({ ...around, notificationState: n }, s, T0) !== null).toBe(silent);
    });
  it('knows locked, idle and hidden', () => {
    expect(silenceReason({ ...around, locked: true }, s, T0)).toBe('locked');
    expect(silenceReason({ ...around, idleSeconds: 299 }, s, T0)).toBeNull();
    expect(silenceReason({ ...around, idleSeconds: 300 }, s, T0)).toBe('idle');
    expect(silenceReason({ ...around, hidden: true }, s, T0)).toBe('hidden');
  });
  it('quiet hours wrap past midnight', () => {
    const q = { on: true, from: '22:00', to: '08:00' };
    const h = (n: number) => new Date(2026, 0, 14, n).getTime();
    expect([21, 22, 23, 0, 7, 8, 12].map((n) => inQuietHours(q, h(n)))).toEqual([false, true, true, true, true, false, false]);
    expect(inQuietHours({ ...q, on: false }, h(23))).toBe(false);
    expect(inQuietHours({ on: true, from: '12:00', to: '13:00' }, h(12))).toBe(true);
  });
});

describe('reminders', () => {
  it('once: today, or tomorrow if the time has passed', () => {
    const d = freshData(T0);
    expect(addReminder(d, { text: 'x', time: '10:30', repeat: 'once' }, '1', T0)!.date).toBe('2026-01-14');
    expect(addReminder(d, { text: 'x', time: '09:30', repeat: 'once' }, '2', T0)!.date).toBe('2026-01-15');
    expect(addReminder(d, { text: 'x', time: '25:30', repeat: 'once' }, '3', T0)).toBeNull();
  });
  it('daily: many missed days show once, then again next day', () => {
    const d = freshData(T0);
    const r = addReminder(d, { text: 'x', time: '09:30', repeat: 'daily' }, '1', T0)!;
    expect(isDue(r, T0 + HOUR)).toBe(false);
    const later = T0 + 5 * DAY;
    expect(dueReminders(d, later)).toHaveLength(1);
    markShown(d, '1', later);
    expect(isDue(r, later + 12 * HOUR)).toBe(false);
    expect(isDue(r, later + DAY)).toBe(true);
  });
});

describe('plan and licence', () => {
  const post = (status: number, json: unknown) => vi.fn(async (_u: string, _b: URLSearchParams) => ({ status, json }));
  it('trial lasts 7 days and ignores a clock turned back', () => {
    const d = freshData(T0);
    expect(planFor(d, T0)).toEqual({ kind: 'trial', daysLeft: 7 });
    expect(planFor(d, T0 + 7 * DAY - 1).kind).toBe('trial');
    expect(planFor(d, T0 + 7 * DAY).kind).toBe('free');
    d.lastSeen = T0 + 8 * DAY; expect(planFor(d, T0).kind).toBe('free');
    const f = planFor(d, T0);
    d.settings.outfit = 'crown';
    expect([moodFor(d.settings, f), outfitFor(d.settings, f)]).toEqual(['gentle', 'none']);
  });
  it('sends what Gumroad needs', async () => {
    const p = post(200, { success: true, purchase: {} });
    expect(await checkLicence(p, 'PID', 'KEY', false)).toBe('valid');
    expect(p.mock.calls[0]![0]).toBe('https://api.gumroad.com/v2/licenses/verify');
    expect(p.mock.calls[0]![1].toString()).toBe('product_id=PID&license_key=KEY');
    await checkLicence(p, 'PID', 'KEY', true);
    expect(p.mock.calls[1]![1].get('increment_uses_count')).toBe('false');
  });
  it('rejects refunded, chargebacked and unknown keys; treats server trouble as offline', async () => {
    const c = (s: number, j: unknown) => checkLicence(post(s, j), 'P', 'K', true);
    expect(await c(200, { success: true, purchase: { refunded: true } })).toBe('refunded');
    expect(await c(200, { success: true, purchase: { chargebacked: true } })).toBe('refunded');
    expect(await c(404, { success: false, message: 'nope' })).toBe('invalid');
    expect(await c(503, null)).toBe('offline');
    expect(await c(200, '<html>hotel wifi</html>')).toBe('offline');
    expect(await checkLicence(async () => { throw new Error('no net'); }, 'P', 'K', true)).toBe('offline');
  });
  it('rechecks after 14 days, 30 days of grace offline, then free; back online restores it', () => {
    const d = freshData(T0); applyCheck(d, 'K', 'valid', T0);
    expect(needsRecheck(d.licence!, T0 + 14 * DAY - 1)).toBe(false);
    const t = T0 + 14 * DAY; expect(needsRecheck(d.licence!, t)).toBe(true);
    applyCheck(d, 'K', 'offline', t); applyCheck(d, 'K', 'offline', t + 10 * DAY);
    expect(planFor(d, t + 30 * DAY - 1).kind).toBe('paid');
    expect(planFor(d, t + 30 * DAY).kind).toBe('free');
    applyCheck(d, 'K', 'valid', t + 31 * DAY); expect(planFor(d, t + 31 * DAY).kind).toBe('paid');
    applyCheck(d, 'K', 'refunded', t + 60 * DAY); expect(d.licence).toBeUndefined();
  });
});

describe('store', () => {
  let dir: string;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokka-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('saves, loads and keeps a backup', () => {
    const s = new Store(dir), d = s.load(T0); expect(s.loadedFrom).toBe('fresh');
    addTask(d, 'one', '1', T0); s.save(d); addTask(d, 'two', '2', T0); s.save(d);
    expect(new Store(dir).load(T0)).toEqual(d);
    fs.writeFileSync(s.file, '{"version":1,"tas');
    const b = new Store(dir), old = b.load(T0);
    expect(b.loadedFrom).toBe('backup'); expect(old.tasks.map((t) => t.text)).toEqual(['one']);
    expect(fs.existsSync(`${s.file}.broken`)).toBe(true);
    s.erase(); expect(fs.readdirSync(dir)).toEqual([]);
  });
  it('drops nonsense but keeps the rest', () => {
    const d = parseData({ tasks: [{ id: '1', text: 'ok' }, { text: 5 }, null], fish: -3, settings: { mood: 'evil', size: 'L' }, reminders: [{ id: 'r', text: 'x', time: '99:99' }] }, T0);
    expect(d.tasks).toHaveLength(1); expect(d.fish).toBe(0); expect(d.reminders).toEqual([]);
    expect(d.settings.mood).toBe('buddy'); expect(d.settings.size).toBe('L');
    expect(() => parseData([], T0)).toThrow();
    expect(mergeSettings(defaultSettings(), { interval: 7, quiet: { on: true, from: 'x' } })).toEqual({ ...defaultSettings(), quiet: { on: true, from: '22:00', to: '08:00' } });
  });
});
