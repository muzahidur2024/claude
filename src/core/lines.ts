import raw from '../lines.json' with { type: 'json' };
import type { Mood } from './types.ts';

export type Moment = keyof typeof raw;
type Pool = Partial<Record<Mood | 'any', string[]>>;
export const LINES = raw as Record<Moment, Pool>;

/** Picks lines at random without saying the same one twice in a row. */
export class LinePicker {
  private last = new Map<Moment, string>();
  constructor(private random: () => number = Math.random) {}

  pick(moment: Moment, mood: Mood): string {
    const pool = LINES[moment];
    const all = [...(pool[mood] ?? []), ...(pool.any ?? [])];
    const fresh = all.filter((l) => l !== this.last.get(moment));
    const from = fresh.length ? fresh : all;
    const line = from[Math.min(from.length - 1, Math.floor(this.random() * from.length))]!;
    this.last.set(moment, line);
    return line;
  }
}
