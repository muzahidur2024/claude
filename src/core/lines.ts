import raw from '../lines.json' with { type: 'json' };
import type { Mood } from './types.ts';

export type Moment = keyof typeof raw;
type Pool = Partial<Record<Mood | 'any', string[]>>;
export const LINES = raw as Record<Moment, Pool>;

/** Picks lines at random. Nothing is repeated until every line for that moment and mood has been said. */
export class LinePicker {
  private last = new Map<Moment, string>();
  private said = new Map<Moment, Set<string>>();
  constructor(private random: () => number = Math.random) {}

  pick(moment: Moment, mood: Mood): string {
    const pool = LINES[moment];
    const all = [...(pool[mood] ?? []), ...(pool.any ?? [])];
    const said = this.said.get(moment) ?? new Set<string>();
    this.said.set(moment, said);
    if (all.every((l) => said.has(l))) all.forEach((l) => said.delete(l));
    const fresh = all.filter((l) => !said.has(l) && l !== this.last.get(moment));
    const from = fresh.length ? fresh : all;
    const line = from[Math.min(from.length - 1, Math.floor(this.random() * from.length))]!;
    this.last.set(moment, line);
    said.add(line);
    return line;
  }
}
