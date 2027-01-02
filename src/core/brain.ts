import * as T from './tasks.ts';
import * as R from './reminders.ts';
import { cleanText, mergeSettings, MAX_TASK } from './data.ts';
import { LinePicker, type Moment } from './lines.ts';
import { moodFor, outfitFor, planFor } from './licence.ts';
import type { Data, PetButton, PetView, Reminder, Scene } from './types.ts';

const SEC = 1000, MIN = 60 * SEC;
export const TIMES = {
  answer: 60 * SEC, sulk: 3 * MIN, five: 5 * MIN, tiny: 2 * MIN,
  /** Peace after coming back to the desk before a late check-in. */
  settle: 60 * SEC,
  nod: 2600, party: 4000, say: 4500, typing: 2 * MIN,
  /** How long a pep talk stays up, and the shortest stretch of work that gets one. */
  pep: 8 * SEC, pepRoom: 9 * MIN,
  playLimit: 3 * MIN, playGap: 30 * SEC,
};

type Phase =
  | { is: 'off' }
  | { is: 'working'; nextAt: number; snoozed?: boolean }
  | { is: 'ask'; until: number; attempt: 1 | 2 }
  | { is: 'sulk'; until: number }
  | { is: 'nod'; until: number; nextAt: number; snoozed?: boolean }
  | { is: 'drift'; until: number }
  | { is: 'tiny'; endsAt: number; text: string }
  | { is: 'tinyDone'; until: number }
  | { is: 'party'; until: number; then: Phase }
  | { is: 'offer'; until: number }
  | { is: 'paused'; left: number };

type Overlay =
  | { is: 'sign'; reminder: Reminder; since: number }
  | { is: 'ball'; until: number }
  | { is: 'say'; until: number; cheer?: boolean };

export type PlayKind = 'poke' | 'drag' | 'drop' | 'yarn' | 'treat';

/**
 * Tokka's whole head: tasks, session, check-ins, play and reminders.
 * It knows nothing about windows or real time. Call tick(now) about once a second.
 */
export class Brain {
  private phase: Phase = { is: 'off' };
  private overlay: Overlay | null = null;
  private line: string | null = null;
  private seq = 0;
  private silent = false;
  private playStart = 0;
  private lastPlay = -Infinity;
  private ids = 0;
  /** When the next pep talk is due, and the check-in it was planned for. */
  private pep = { at: Infinity, before: 0 };

  constructor(
    public data: Data,
    private now: () => number,
    private onChange: (what: 'view' | 'data') => void = () => {},
    private lines = new LinePicker(),
    private random: () => number = Math.random,
  ) {}

  // ---- helpers -------------------------------------------------------------

  private get interval(): number { return this.data.settings.interval * MIN; }
  private get mood() { return moodFor(this.data.settings, planFor(this.data, this.now())); }
  private newId(): string { return `${this.now().toString(36)}-${(this.ids++).toString(36)}${Math.random().toString(36).slice(2, 6)}`; }

  private speak(moment: Moment | null): void {
    this.line = moment ? this.lines.pick(moment, this.mood) : null;
    this.seq++;
    this.onChange('view');
  }
  private go(phase: Phase, moment: Moment | null): void {
    this.phase = phase;
    this.overlay = null;
    this.speak(moment);
  }
  private say(moment: Moment): void {
    this.overlay = { is: 'say', until: this.now() + TIMES.say };
    this.speak(moment);
  }
  private work(delay = this.interval): Phase { return { is: 'working', nextAt: this.now() + delay }; }
  private get calm(): boolean { return this.phase.is === 'off' || this.phase.is === 'working' || this.phase.is === 'paused'; }

  get session(): 'off' | 'on' | 'paused' {
    const p = this.phase;
    if (p.is === 'paused') return 'paused';
    const s = p.is === 'party' ? p.then : p;
    return s.is === 'off' || s.is === 'offer' ? 'off' : s.is === 'paused' ? 'paused' : 'on';
  }
  get nextCheckIn(): number | null { return this.phase.is === 'working' ? this.phase.nextAt : null; }

  // ---- time ----------------------------------------------------------------

  tick(silent: boolean): void {
    const now = this.now(), wasSilent = this.silent;
    this.silent = silent;
    const p = this.phase;

    if (silent) {
      // Withdraw anything Tokka started by itself. It comes back later.
      if (p.is === 'ask' || p.is === 'sulk') this.go({ is: 'working', nextAt: now }, null);
      else if (p.is === 'tinyDone') this.go(this.work(), null);
      if (this.overlay?.is === 'sign') { this.overlay = null; this.speak(null); }
    } else if (wasSilent && p.is === 'working' && p.nextAt <= now) {
      p.nextAt = now + TIMES.settle;
    }

    this.stepOverlay(now);
    this.stepPhase(now);

    if (!this.silent && !this.overlay && this.wantsReminder()) this.showNextReminder(now);
    if (!this.silent && !this.overlay && this.calm && this.data.firstRunDone && !this.data.trialEndTold
      && planFor(this.data, now).kind === 'free') {
      this.data.trialEndTold = true;
      this.onChange('data');
      this.say('trialEnd');
    }
  }

  private stepOverlay(now: number): void {
    const o = this.overlay;
    if (o && o.is !== 'sign' && now >= o.until) { this.overlay = null; this.speak(null); }
  }

  private stepPhase(now: number): void {
    const p = this.phase;
    switch (p.is) {
      case 'working': {
        const busy = this.overlay && !(this.overlay.is === 'sign' && now - this.overlay.since >= TIMES.answer);
        if (now >= p.nextAt && !this.silent && !busy) {
          this.go({ is: 'ask', until: now + TIMES.answer, attempt: 1 }, 'checkin');
        } else this.maybePep(now, p);
        break;
      }
      case 'ask':
        if (now >= p.until) {
          if (p.attempt === 1) this.go({ is: 'sulk', until: now + TIMES.sulk }, 'sulk');
          else this.go(this.work(), null);
        }
        break;
      case 'sulk':
        if (now >= p.until) this.go({ is: 'ask', until: now + TIMES.answer, attempt: 2 }, 'retry');
        break;
      case 'nod':
        if (now >= p.until) this.go({ is: 'working', nextAt: p.nextAt, ...(p.snoozed ? { snoozed: true } : {}) }, null);
        break;
      case 'drift':
      case 'tinyDone':
        if (now >= p.until) this.go(this.work(), null);
        break;
      case 'tiny':
        if (now >= p.endsAt && !this.silent) this.go({ is: 'tinyDone', until: now + TIMES.answer }, 'tinyDone');
        break;
      case 'party':
        if (now >= p.until) {
          if (p.then.is === 'offer') this.go({ is: 'offer', until: now + TIMES.answer }, 'offer');
          else {
            this.phase = p.then;
            if (p.then.is === 'off' && !this.data.tasks.length) this.say('allDone');
            else this.go(p.then, null);
          }
        }
        break;
      case 'offer':
        if (now >= p.until) this.go({ is: 'off' }, null);
        break;
    }
  }

  /** About every second stretch of work gets one encouraging line, halfway. A missed one is dropped, never saved up. */
  private maybePep(now: number, p: { nextAt: number; snoozed?: boolean }): void {
    if (this.pep.before !== p.nextAt) {
      const left = p.nextAt - now;
      const wanted = !p.snoozed && left >= TIMES.pepRoom && this.random() < 0.5;
      this.pep = { at: wanted ? now + left / 2 : Infinity, before: p.nextAt };
    }
    if (now < this.pep.at) return;
    this.pep.at = Infinity;
    if (this.data.settings.pep && !this.silent && !this.overlay && !this.wantsSign(now)) {
      this.overlay = { is: 'say', until: now + TIMES.pep, cheer: true };
      this.speak('pep');
    }
  }

  private wantsSign(now: number): boolean { return R.dueReminders(this.data, now).length > 0; }
  private wantsReminder(): boolean {
    const p = this.phase;
    return p.is === 'off' || (p.is === 'working' && !p.snoozed && this.now() < p.nextAt);
  }
  private showNextReminder(now: number): void {
    const [r] = R.dueReminders(this.data, now);
    if (!r) return;
    this.overlay = { is: 'sign', reminder: r, since: now };
    this.speak('reminder');
  }

  // ---- session -------------------------------------------------------------

  /** Returns false when there is no task to work on. */
  start(): boolean {
    if (!T.currentTask(this.data)) return false;
    if (this.phase.is === 'paused') {
      this.phase = { is: 'working', nextAt: this.now() + this.phase.left };
      this.say('resume');
    } else if (this.session === 'off') {
      this.phase = this.work();
      this.say('start');
    }
    return true;
  }

  pause(): void {
    if (this.session !== 'on') return;
    const left = this.phase.is === 'working' ? Math.max(TIMES.settle, this.phase.nextAt - this.now()) : this.interval;
    this.phase = { is: 'paused', left };
    this.say('pause');
  }

  toggle(): boolean {
    if (this.session === 'on') { this.pause(); return true; }
    return this.start();
  }

  press(button: PetButton, text?: unknown): void {
    const p = this.phase, now = this.now();
    const task = T.currentTask(this.data);
    if (this.overlay?.is === 'sign') {
      if (button === 'got-it') {
        R.markShown(this.data, this.overlay.reminder.id, now);
        this.overlay = null;
        this.onChange('data');
        this.speak(null);
      }
      return;
    }
    if (this.overlay?.is === 'ball') {
      if (button === 'back') { this.overlay = null; this.go({ is: 'nod', until: now + TIMES.nod, nextAt: now + this.interval }, 'onit'); }
      else if (button === 'done' && task) this.finish(task.id);
      return;
    }
    if (button === 'done' && (p.is === 'ask' || p.is === 'tinyDone') && task) { this.finish(task.id); return; }
    if (p.is === 'ask') {
      if (button === 'on-it') this.go({ is: 'nod', until: now + TIMES.nod, nextAt: now + this.interval }, 'onit');
      else if (button === 'five') this.go({ is: 'nod', until: now + TIMES.nod, nextAt: now + TIMES.five, snoozed: true }, 'snooze');
      else if (button === 'drifted') this.go({ is: 'drift', until: now + TIMES.typing }, 'drifted');
    } else if (p.is === 'drift') {
      if (button === 'tiny-start') {
        this.go({ is: 'tiny', endsAt: now + TIMES.tiny, text: cleanText(text, MAX_TASK) }, 'tinyStart');
      } else if (button === 'tiny-skip') this.go(this.work(), null);
    } else if (p.is === 'tinyDone' && button === 'keep-going') {
      this.go({ is: 'nod', until: now + TIMES.nod, nextAt: now + this.interval }, 'onit');
    } else if (p.is === 'offer') {
      if (button === 'next') { this.phase = { is: 'off' }; this.start(); }
      else if (button === 'stop') { this.phase = { is: 'off' }; this.say('stop'); }
    }
  }

  // ---- play ----------------------------------------------------------------

  play(kind: PlayKind): void {
    const now = this.now(), p = this.phase;
    if (kind === 'poke' && p.is === 'sulk') {
      // Poking the back of a sulking boss brings the question back.
      this.go({ is: 'ask', until: now + TIMES.answer, attempt: 2 }, 'retry');
      return;
    }
    if (kind !== 'treat') {
      if (now - this.lastPlay > TIMES.playGap) this.playStart = now;
      this.lastPlay = now;
    }
    if (!this.calm || this.overlay?.is === 'sign' || this.overlay?.is === 'ball') return;
    if (p.is === 'working' && kind !== 'treat' && now - this.playStart >= TIMES.playLimit) {
      this.playStart = now;
      this.overlay = { is: 'ball', until: now + TIMES.answer };
      this.speak('ball');
      return;
    }
    const moment = { poke: 'poked', drag: 'dragged', drop: 'dropped', yarn: 'yarn', treat: 'treat' } as const;
    this.say(moment[kind]);
  }

  /** The window can appear late; a greeting never pushes away a sign or a ball. */
  hello(): void { if (this.calm && !this.overlay) this.say('hello'); }

  // ---- tasks, reminders, settings -------------------------------------------

  addTask(text: unknown): boolean {
    const ok = !!T.addTask(this.data, text, this.newId(), this.now());
    if (ok) this.changed();
    return ok;
  }
  editTask(id: string, text: unknown): boolean {
    const ok = T.editTask(this.data, id, text);
    if (ok) this.changed();
    return ok;
  }
  moveTask(id: string, to: number): boolean {
    const ok = T.moveTask(this.data, id, to);
    if (ok) this.changed();
    return ok;
  }
  deleteTask(id: string): boolean {
    const ok = T.deleteTask(this.data, id);
    if (!ok) return false;
    if (!this.data.tasks.length && this.phase.is !== 'party') this.go({ is: 'off' }, null);
    this.changed();
    return true;
  }
  /** Finish any task: one fish, one party. Finishing the current one ends its session and offers the next. */
  finish(id: string): boolean {
    const wasCurrent = T.currentTask(this.data)?.id === id;
    if (!T.finishTask(this.data, id)) return false;
    let then: Phase = this.phase.is === 'party' ? this.phase.then : this.phase;
    if (wasCurrent) then = this.data.tasks.length ? { is: 'offer', until: 0 } : { is: 'off' };
    this.go({ is: 'party', until: this.now() + TIMES.party, then }, 'done');
    this.changed();
    return true;
  }

  addReminder(input: R.ReminderInput): boolean {
    const ok = !!R.addReminder(this.data, input, this.newId(), this.now());
    if (ok) this.changed();
    return ok;
  }
  deleteReminder(id: string): void {
    R.deleteReminder(this.data, id);
    if (this.overlay?.is === 'sign' && this.overlay.reminder.id === id) { this.overlay = null; this.speak(null); }
    this.changed();
  }

  setSettings(patch: unknown): void {
    const before = this.data.settings.interval;
    this.data.settings = mergeSettings(this.data.settings, patch);
    if (this.data.settings.interval !== before && this.phase.is === 'working' && !this.phase.snoozed) {
      this.phase.nextAt = this.now() + this.interval;
    }
    this.changed();
  }

  changed(): void { this.onChange('data'); this.onChange('view'); }

  // ---- view ----------------------------------------------------------------

  view(): PetView {
    const d = this.data, p = this.phase, o = this.overlay;
    const plan = planFor(d, this.now());
    let scene: Scene = 'rest';
    let buttons: PetView['buttons'] = [];
    const extra: Partial<PetView> = {};

    if (o?.is === 'sign') {
      scene = 'sign'; extra.sign = o.reminder.text;
      buttons = [{ id: 'got-it', label: 'Got it', main: true }];
    } else if (o?.is === 'ball') {
      scene = 'ball';
      buttons = [{ id: 'back', label: 'Back to it', main: true }, { id: 'done', label: 'Done!' }];
    } else if (o?.is === 'say') { scene = 'say'; if (o.cheer) extra.cheer = true; }
    else if (p.is !== 'off' && p.is !== 'working' && p.is !== 'paused') scene = p.is;

    if (scene === 'ask') {
      buttons = [
        { id: 'on-it', label: "I'm on it", main: true }, { id: 'done', label: 'Done!' },
        { id: 'five', label: 'Five more minutes' }, { id: 'drifted', label: 'I drifted' },
      ];
    } else if (scene === 'drift') {
      extra.input = 'Open the file';
      buttons = [{ id: 'tiny-start', label: 'Start 2 minutes', main: true }, { id: 'tiny-skip', label: 'Not now' }];
    } else if (scene === 'tinyDone') {
      buttons = [{ id: 'keep-going', label: 'Keep going', main: true }, { id: 'done', label: 'Done!' }];
    } else if (scene === 'offer') {
      buttons = [{ id: 'next', label: 'Start next', main: true }, { id: 'stop', label: "That's enough" }];
    }
    if (p.is === 'tiny') extra.tinyEndsAt = p.endsAt;

    return {
      seq: this.seq, scene, line: this.line, buttons, ...extra,
      task: p.is === 'tiny' && p.text ? p.text : T.currentTask(d)?.text ?? null,
      later: T.laterCount(d), session: this.session, fish: d.fish,
      outfit: outfitFor(d.settings, plan), size: d.settings.size,
      sound: d.settings.sound, reducedMotion: d.settings.reducedMotion,
    };
  }
}
