import { INTERVALS, MOODS, OUTFITS, SIZES } from './types.ts';
import type { Data, Reminder, Settings, Task } from './types.ts';

export const MAX_TASK = 120;
export const MAX_REMINDER = 80;

export const defaultSettings = (): Settings => ({
  mood: 'buddy', outfit: 'none', interval: 20, size: 'M',
  sound: false, autostart: false, reducedMotion: false, pep: true,
  quiet: { on: false, from: '22:00', to: '08:00' },
});

export const freshData = (now: number): Data => ({
  version: 1, firstRunDone: false, trialStart: now, lastSeen: now, trialEndTold: false,
  tasks: [], fish: 0, reminders: [], settings: defaultSettings(),
});

export const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const cleanText = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {});
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);
const pick = <T>(v: unknown, all: readonly T[], d: T): T => (all.includes(v as T) ? (v as T) : d);

/** Merge a settings patch, dropping anything invalid. */
export function mergeSettings(base: Settings, patch: unknown): Settings {
  const p = obj(patch), q = obj(p.quiet);
  return {
    mood: pick(p.mood, MOODS, base.mood),
    outfit: pick(p.outfit, OUTFITS, base.outfit),
    interval: pick(p.interval, INTERVALS, base.interval),
    size: pick(p.size, SIZES, base.size),
    sound: bool(p.sound, base.sound),
    autostart: bool(p.autostart, base.autostart),
    reducedMotion: bool(p.reducedMotion, base.reducedMotion),
    pep: bool(p.pep, base.pep),
    quiet: {
      on: bool(q.on, base.quiet.on),
      from: isTime(q.from) ? q.from : base.quiet.from,
      to: isTime(q.to) ? q.to : base.quiet.to,
    },
  };
}

/** Turn whatever is in the file into valid data. Throws only if it is not an object. */
export function parseData(raw: unknown, now: number): Data {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a data file');
  const r = raw as Loose;
  const list = (v: unknown): Loose[] => (Array.isArray(v) ? v.map(obj) : []);
  const tasks: Task[] = list(r.tasks).flatMap((t) => {
    const text = cleanText(t.text, MAX_TASK);
    return text && typeof t.id === 'string' ? [{ id: t.id, text, createdAt: num(t.createdAt, now) }] : [];
  });
  const reminders: Reminder[] = list(r.reminders).flatMap((m) => {
    const text = cleanText(m.text, MAX_REMINDER);
    const repeat = m.repeat === 'daily' ? 'daily' : 'once';
    if (!text || typeof m.id !== 'string' || !isTime(m.time)) return [];
    if (repeat === 'once' && !isDate(m.date)) return [];
    return [{
      id: m.id, text, repeat, time: m.time, createdAt: num(m.createdAt, now),
      ...(repeat === 'once' ? { date: m.date as string } : {}),
      ...(typeof m.lastShownAt === 'number' ? { lastShownAt: m.lastShownAt } : {}),
    }];
  });
  const l = obj(r.licence), p = obj(r.place);
  const data: Data = {
    version: 1,
    firstRunDone: bool(r.firstRunDone, false),
    trialStart: Math.min(num(r.trialStart, now), Math.max(now, num(r.lastSeen, now))),
    lastSeen: num(r.lastSeen, now),
    trialEndTold: bool(r.trialEndTold, false),
    tasks, reminders,
    fish: Math.max(0, Math.floor(num(r.fish, 0))),
    settings: mergeSettings(defaultSettings(), r.settings),
  };
  if (typeof l.key === 'string' && l.key) {
    data.licence = { key: l.key, checkedAt: num(l.checkedAt, 0) };
    if (typeof l.offlineSince === 'number') data.licence.offlineSince = l.offlineSince;
  }
  if ([p.x, p.y, p.displayId].every((n) => typeof n === 'number' && Number.isFinite(n))) {
    data.place = { x: p.x as number, y: p.y as number, displayId: p.displayId as number };
  }
  return data;
}
