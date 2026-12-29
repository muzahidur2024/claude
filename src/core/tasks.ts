import { cleanText, MAX_TASK } from './data.ts';
import type { Data, Task } from './types.ts';

/** The first task in the list is the current one. The rest wait behind "Later (n)". */
export const currentTask = (d: Data): Task | null => d.tasks[0] ?? null;
export const laterCount = (d: Data): number => Math.max(0, d.tasks.length - 1);

export function addTask(d: Data, text: unknown, id: string, now: number): Task | null {
  const clean = cleanText(text, MAX_TASK);
  if (!clean) return null;
  const task = { id, text: clean, createdAt: now };
  d.tasks.push(task);
  return task;
}

export function editTask(d: Data, id: string, text: unknown): boolean {
  const t = d.tasks.find((x) => x.id === id), clean = cleanText(text, MAX_TASK);
  if (!t || !clean) return false;
  t.text = clean;
  return true;
}

/** Move a task to a position (0 = make it current). */
export function moveTask(d: Data, id: string, to: number): boolean {
  const from = d.tasks.findIndex((x) => x.id === id);
  if (from < 0 || !Number.isInteger(to)) return false;
  const [t] = d.tasks.splice(from, 1);
  d.tasks.splice(Math.max(0, Math.min(to, d.tasks.length)), 0, t!);
  return true;
}

export function deleteTask(d: Data, id: string): boolean {
  const i = d.tasks.findIndex((x) => x.id === id);
  if (i < 0) return false;
  d.tasks.splice(i, 1);
  return true;
}

/** Finishing a task removes it and puts one fish in the jar. */
export function finishTask(d: Data, id: string): boolean {
  if (!deleteTask(d, id)) return false;
  d.fish += 1;
  return true;
}
