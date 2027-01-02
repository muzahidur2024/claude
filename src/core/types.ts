export type Mood = 'gentle' | 'buddy' | 'pushy';
export type Outfit = 'none' | 'tie' | 'crown' | 'raincoat' | 'scarf' | 'headphones' | 'robot';
export type Size = 'S' | 'M' | 'L';
export type Interval = 10 | 20 | 30;

export const MOODS: Mood[] = ['gentle', 'buddy', 'pushy'];
export const OUTFITS: Outfit[] = ['none', 'tie', 'crown', 'raincoat', 'scarf', 'headphones', 'robot'];
export const SIZES: Size[] = ['S', 'M', 'L'];
export const INTERVALS: Interval[] = [10, 20, 30];

export interface Task { id: string; text: string; createdAt: number }
export interface Reminder {
  id: string; text: string; repeat: 'once' | 'daily';
  /** Local "HH:MM". */
  time: string;
  /** Local "YYYY-MM-DD"; only for repeat "once". */
  date?: string;
  createdAt: number;
  lastShownAt?: number;
}
export interface Settings {
  mood: Mood; outfit: Outfit; interval: Interval; size: Size;
  sound: boolean; autostart: boolean; reducedMotion: boolean;
  /** Now and then an encouraging line during a session. */
  pep: boolean;
  quiet: { on: boolean; from: string; to: string };
}
export interface Licence {
  key: string;
  /** Last time Gumroad said yes. */
  checkedAt: number;
  /** First failed try to reach Gumroad since then. */
  offlineSince?: number;
}
export interface Place { x: number; y: number; displayId: number }
export interface Data {
  version: 1;
  firstRunDone: boolean;
  trialStart: number;
  /** Highest clock value seen, so turning the clock back does not add trial days. */
  lastSeen: number;
  trialEndTold: boolean;
  tasks: Task[];
  fish: number;
  reminders: Reminder[];
  settings: Settings;
  licence?: Licence;
  place?: Place;
}

export type PetButton =
  | 'on-it' | 'five' | 'done' | 'drifted' | 'tiny-start' | 'tiny-skip'
  | 'keep-going' | 'next' | 'stop' | 'got-it' | 'back';

export type Scene =
  | 'rest' | 'ask' | 'nod' | 'drift' | 'tiny' | 'tinyDone' | 'sulk'
  | 'party' | 'offer' | 'sign' | 'ball' | 'say';

/** Everything the pet window needs to draw. No logic lives in the window. */
export interface PetView {
  /** Grows on each new scene or line, so the window knows when to replay. */
  seq: number;
  scene: Scene;
  line: string | null;
  buttons: { id: PetButton; label: string; main?: boolean }[];
  input?: string;
  sign?: string;
  task: string | null;
  later: number;
  session: 'off' | 'on' | 'paused';
  fish: number;
  outfit: Outfit;
  size: Size;
  sound: boolean;
  reducedMotion: boolean;
  tinyEndsAt?: number;
  /** A pep talk: said with a nod, and never over something the user is doing. */
  cheer?: boolean;
}
