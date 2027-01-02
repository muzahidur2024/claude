import { Brain } from '../src/core/brain.ts';
import { freshData } from '../src/core/data.ts';
import type { Data } from '../src/core/types.ts';

export const SEC = 1000, MIN = 60_000, HOUR = 60 * MIN;
export const T0 = new Date(2026, 0, 14, 10, 0, 0).getTime();

/** A brain on a fake clock. run() ticks once per fake second, like the app does. */
export function rig(tweak: (d: Data) => void = () => {}) {
  /** luck under 0.5 means a pep talk; off unless a test asks for it. */
  const clock = { now: T0, silent: false, luck: 0.9 };
  const data = freshData(T0);
  data.firstRunDone = true;
  tweak(data);
  const brain = new Brain(data, () => clock.now, undefined, undefined, () => clock.luck);
  const run = (ms: number) => { for (let t = 0; t < ms; t += SEC) { clock.now += SEC; brain.tick(clock.silent); } };
  const scene = () => brain.view().scene;
  return { brain, data, clock, run, scene };
}
