import type { Mood, PetView, Reminder, Settings, Task } from './types.ts';
import type { SilenceReason } from './silence.ts';

export type Page = 'welcome' | 'tasks' | 'reminders' | 'settings';
/** Everything the panel window needs to draw. */
export interface PanelState {
  page: Page;
  firstRunDone: boolean;
  tasks: Task[];
  reminders: Reminder[];
  settings: Settings;
  fish: number;
  session: 'off' | 'on' | 'paused';
  nextCheckIn: number | null;
  silence: SilenceReason;
  plan: { kind: 'trial' | 'free' | 'paid'; daysLeft: number };
  moodNow: Mood;
  licenceTail: string | null;
  shop: { open: boolean; price: string };
  /** What Tokka is asking right now, so it can be answered with the keyboard too. */
  asking: { line: string; buttons: PetView['buttons'] } | null;
  shortcutOk: boolean;
  storeBuild: boolean;
  version: string;
  now: number;
}
