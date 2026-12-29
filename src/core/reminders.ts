import { cleanText, isDate, isTime, MAX_REMINDER } from './data.ts';
import type { Data, Reminder } from './types.ts';

/** Local timestamp for a date and "HH:MM". */
function at(day: Date, time: string): number {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(),
    Number(time.slice(0, 2)), Number(time.slice(3, 5))).getTime();
}

/** The newest moment at or before now when this reminder should have shown, or null. */
export function lastDue(r: Reminder, now: number): number | null {
  if (r.repeat === 'once') {
    const [y, m, d] = r.date!.split('-').map(Number);
    const t = at(new Date(y!, m! - 1, d!), r.time);
    return t <= now ? t : null;
  }
  const today = new Date(now), t = at(today, r.time);
  if (t <= now) return t;
  return at(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1), r.time);
}

/** Missed days collapse into one: a reminder is either due or not. */
export function isDue(r: Reminder, now: number): boolean {
  const due = lastDue(r, now);
  if (due === null) return false;
  if (r.repeat === 'once') return r.lastShownAt === undefined;
  return due > (r.lastShownAt ?? r.createdAt);
}

export const dueReminders = (d: Data, now: number): Reminder[] =>
  d.reminders.filter((r) => isDue(r, now)).sort((a, b) => lastDue(a, now)! - lastDue(b, now)!);

export interface ReminderInput { text: unknown; time: unknown; repeat: unknown; date?: unknown }

export function addReminder(d: Data, input: ReminderInput, id: string, now: number): Reminder | null {
  const text = cleanText(input.text, MAX_REMINDER);
  if (!text || !isTime(input.time)) return null;
  const r: Reminder = { id, text, time: input.time, repeat: input.repeat === 'daily' ? 'daily' : 'once', createdAt: now };
  if (r.repeat === 'once') {
    if (input.date !== undefined && input.date !== '') {
      if (!isDate(input.date)) return null;
      r.date = input.date;
    } else {
      // No date given: today, or tomorrow if that time has passed.
      const n = new Date(now), day = at(n, r.time) > now ? 0 : 1;
      const t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + day);
      r.date = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    }
  }
  d.reminders.push(r);
  return r;
}

export function deleteReminder(d: Data, id: string): void {
  d.reminders = d.reminders.filter((r) => r.id !== id);
}

/** Called when the user has seen it. One-time reminders leave the list. */
export function markShown(d: Data, id: string, now: number): void {
  const r = d.reminders.find((x) => x.id === id);
  if (!r) return;
  if (r.repeat === 'once') deleteReminder(d, id);
  else r.lastShownAt = now;
}
