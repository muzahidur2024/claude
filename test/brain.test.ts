import { LINES } from '../src/core/lines.ts';
import { describe, expect, it } from 'vitest';
import { HOUR, MIN, rig, SEC, T0 } from './helpers.ts';
import type { Interval, PetButton } from '../src/core/types.ts';

const working = (interval: Interval = 20) => {
  const r = rig((d) => { d.settings.interval = interval; });
  r.brain.addTask('Write the report'); r.brain.addTask('Call the bank');
  r.brain.start();
  return r;
};
const asking = () => { const r = working(); r.run(20 * MIN); expect(r.scene()).toBe('ask'); return r; };

describe('session', () => {
  it('does not start without a task', () => {
    const { brain } = rig();
    expect(brain.start()).toBe(false);
    expect(brain.session).toBe('off');
  });
  it('never checks in without a session', () => {
    const r = rig(); r.brain.addTask('x');
    for (let i = 0; i < 180; i++) { r.run(MIN); expect(r.scene()).toBe('rest'); }
  });
  it.each([10, 20, 30] as const)('checks in after %i minutes, not before', (n) => {
    const r = working(n);
    r.run(n * MIN - SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('ask');
    expect(r.brain.view().buttons.map((b) => b.label)).toEqual(["I'm on it", 'Done!', 'Five more minutes', 'I drifted']);
  });
  it('shows only the current task and counts the rest', () => {
    const v = working().brain.view();
    expect(v.task).toBe('Write the report'); expect(v.later).toBe(1);
  });
  it('pauses, keeps the time left and resumes', () => {
    const r = working();
    r.run(15 * MIN); r.brain.toggle(); expect(r.brain.session).toBe('paused');
    r.run(3 * HOUR); expect(r.scene()).toBe('rest');
    r.brain.toggle(); expect(r.brain.session).toBe('on');
    r.run(5 * MIN - SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('ask');
  });
  it('restarts the wait when the interval changes', () => {
    const r = working(30);
    r.run(15 * MIN); r.brain.setSettings({ interval: 10 });
    r.run(10 * MIN - SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('ask');
  });
  it('ends when the last task is deleted', () => {
    const r = rig(); r.brain.addTask('x'); r.brain.start();
    r.brain.deleteTask(r.data.tasks[0]!.id);
    expect(r.brain.session).toBe('off');
  });
});

describe('check-in answers', () => {
  it("I'm on it: nods, leaves, asks again after a full interval", () => {
    const r = asking(); r.brain.press('on-it');
    expect(r.scene()).toBe('nod');
    r.run(3 * SEC); expect(r.scene()).toBe('rest');
    r.run(20 * MIN - 4 * SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('ask');
  });
  it('Five more minutes: exactly five, and reminders wait too', () => {
    const r = asking();
    r.brain.addReminder({ text: 'Tea', time: '10:22', repeat: 'once' });
    r.brain.press('five');
    r.run(3 * SEC);
    for (let i = 3; i < 299; i++) { r.run(SEC); expect(r.scene()).toBe('rest'); }
    r.run(SEC); expect(r.scene()).toBe('ask');
  });
  it('Done!: parties for 4 s, adds one fish, offers the next task', () => {
    const r = asking(); r.brain.press('done');
    expect(r.scene()).toBe('party'); expect(r.data.fish).toBe(1);
    r.run(3 * SEC); expect(r.scene()).toBe('party');
    r.run(SEC); expect(r.scene()).toBe('offer');
    expect(r.brain.view().task).toBe('Call the bank');
    r.brain.press('next'); expect(r.brain.session).toBe('on');
    r.run(20 * MIN); expect(r.scene()).toBe('ask');
  });
  it('Done! twice counts one fish', () => {
    const r = asking(); r.brain.press('done'); r.brain.press('done');
    expect(r.data.fish).toBe(1); expect(r.data.tasks).toHaveLength(1);
  });
  it('says so when the list is empty', () => {
    const r = rig(); r.brain.addTask('x'); r.brain.start(); r.run(20 * MIN);
    r.brain.press('done'); r.run(4 * SEC);
    expect(r.scene()).toBe('say'); expect(r.brain.session).toBe('off');
  });
  it('lets the offer go after a minute', () => {
    const r = asking(); r.brain.press('done'); r.run(4 * SEC + 60 * SEC);
    expect(r.scene()).toBe('rest'); expect(r.brain.session).toBe('off');
  });
  it('I drifted: tiny step, two minutes, then cheers', () => {
    const r = asking(); r.brain.press('drifted');
    expect(r.scene()).toBe('drift'); expect(r.brain.view().input).toBeTruthy();
    r.brain.press('tiny-start', 'Open the file');
    expect(r.scene()).toBe('tiny'); expect(r.brain.view().task).toBe('Open the file');
    r.run(2 * MIN - SEC); expect(r.scene()).toBe('tiny');
    r.run(SEC); expect(r.scene()).toBe('tinyDone');
    r.brain.press('keep-going'); expect(r.scene()).toBe('nod');
  });
  it('no answer: sulks at 60 s, retries once after 3 min, then waits for the next check-in', () => {
    const r = asking();
    r.run(59 * SEC); expect(r.scene()).toBe('ask');
    r.run(SEC); expect(r.scene()).toBe('sulk'); expect(r.brain.view().buttons).toEqual([]);
    r.run(3 * MIN - SEC); expect(r.scene()).toBe('sulk');
    r.run(SEC); expect(r.scene()).toBe('ask');
    r.run(MIN); expect(r.scene()).toBe('rest');
    r.run(20 * MIN - SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('ask');
  });
  it('a poke ends the sulk', () => {
    const r = asking(); r.run(MIN); r.brain.play('poke');
    expect(r.scene()).toBe('ask');
  });
  it('ignores buttons that are not on screen', () => {
    const r = working(); const before = structuredClone(r.data);
    for (const b of ['on-it', 'five', 'done', 'drifted', 'tiny-start', 'next', 'got-it', 'back'] as PetButton[]) r.brain.press(b);
    expect(r.data).toEqual(before); expect(r.brain.session).toBe('on');
  });
});

describe('silence', () => {
  it('holds a check-in while silent, then asks a minute after', () => {
    const r = working(); r.clock.silent = true;
    r.run(45 * MIN); expect(r.scene()).not.toBe('ask');
    r.clock.silent = false;
    r.run(60 * SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('ask');
  });
  it('withdraws a question when a full-screen app opens', () => {
    const r = asking(); r.clock.silent = true; r.run(SEC);
    expect(r.scene()).toBe('rest'); expect(r.brain.view().line).toBeNull();
  });
  it('still parties when you finish a task during silence', () => {
    const r = working(); r.clock.silent = true; r.run(SEC);
    r.brain.finish(r.data.tasks[0]!.id); r.run(SEC);
    expect(r.scene()).toBe('party');
  });
});

describe('play', () => {
  const playFor = (r: ReturnType<typeof rig>, ms: number) => { for (let t = 0; t < ms; t += 10 * SEC) { r.brain.play('yarn'); r.run(10 * SEC); } };
  it('brings the ball back after 3 minutes of play in a session', () => {
    const r = working(30); playFor(r, 3 * MIN); expect(r.scene()).not.toBe('ball');
    r.brain.play('yarn'); expect(r.scene()).toBe('ball');
    expect(r.brain.view().task).toBe('Write the report');
    r.brain.press('back'); expect(r.scene()).toBe('nod');
  });
  it('lets you play forever without a session', () => {
    const r = rig(); r.brain.addTask('x'); playFor(r, 10 * MIN); r.brain.play('yarn');
    expect(r.scene()).toBe('say');
  });
  it('forgets play after a break', () => {
    const r = working(30); playFor(r, 2 * MIN); r.run(5 * MIN); playFor(r, 2 * MIN);
    expect(r.scene()).not.toBe('ball');
  });
});

describe('reminders on screen', () => {
  it('holds a sign until you say got it, then never again', () => {
    const r = rig(); r.brain.addReminder({ text: 'Tea', time: '10:05', repeat: 'once' });
    r.run(5 * MIN - SEC); expect(r.scene()).toBe('rest');
    r.run(SEC); expect(r.scene()).toBe('sign'); expect(r.brain.view().sign).toBe('Tea');
    r.brain.press('got-it'); r.run(HOUR);
    expect(r.scene()).toBe('rest'); expect(r.data.reminders).toEqual([]);
  });
  it('a missed one shows once on return', () => {
    const r = rig(); r.brain.addReminder({ text: 'Tea', time: '10:05', repeat: 'daily' });
    r.clock.silent = true; r.run(2 * HOUR); expect(r.scene()).toBe('rest');
    r.clock.silent = false; r.run(SEC); expect(r.scene()).toBe('sign');
    r.brain.press('got-it'); r.run(HOUR); expect(r.scene()).toBe('rest');
  });
  it('an unread sign does not block check-ins for good', () => {
    const r = working(); r.brain.addReminder({ text: 'Tea', time: '10:05', repeat: 'once' });
    r.run(20 * MIN); expect(r.scene()).toBe('ask');
    r.brain.press('on-it'); r.run(4 * SEC); expect(r.scene()).toBe('sign');
  });
  it('waits while paused', () => {
    const r = working(); r.brain.pause(); r.brain.addReminder({ text: 'Tea', time: '10:05', repeat: 'once' });
    r.run(HOUR); expect(r.scene()).toBe('rest');
    r.brain.start(); r.run(10 * SEC); expect(r.scene()).toBe('sign');
  });
});

describe('free and paid view', () => {
  it('falls back to Gentle and the plain look after 7 days, and says so once', () => {
    const r = rig((d) => { d.settings.outfit = 'crown'; d.settings.mood = 'pushy'; });
    expect(r.brain.view().outfit).toBe('crown');
    r.clock.now = T0 + 7 * 24 * HOUR; r.run(SEC);
    expect(r.brain.view().outfit).toBe('none'); expect(r.scene()).toBe('say');
    r.run(10 * SEC); expect(r.scene()).toBe('rest'); expect(r.data.settings.outfit).toBe('crown');
  });
});

describe('late greeting', () => {
  it('never pushes away the ball or a sign', () => {
    const r = rig((d) => { d.tasks = [{ id: 'a', text: 'Write', createdAt: 0 }]; });
    r.brain.start();
    for (let i = 0; i <= 18; i++) { r.brain.play('yarn'); if (i < 18) r.run(10 * SEC); }
    expect(r.scene()).toBe('ball');
    r.brain.hello(); expect(r.scene()).toBe('ball');
  });
});

describe('pep talks', () => {
  const session = (luck = 0) => { const r = rig((d) => { d.tasks = [{ id: 'a', text: 'Write', createdAt: 0 }]; }); r.clock.luck = luck; r.brain.start(); return r; };
  const heard = (r: ReturnType<typeof rig>, ms: number) => { let n = 0, was = 'rest'; for (let t = 0; t < ms; t += SEC) { r.run(SEC); const s = r.scene(); if (s === 'say' && was !== 'say') n++; was = s; } return n; };

  it('says one line halfway, goes away by itself and leaves the check-in alone', () => {
    const r = session(); r.run(9.9 * MIN); expect(r.scene()).toBe('rest');
    r.run(10 * SEC); expect(r.scene()).toBe('say'); expect(r.brain.view().buttons).toEqual([]);
    expect(Object.values(LINES.pep).flat()).toContain(r.brain.view().line);
    r.run(10 * SEC); expect(r.scene()).toBe('rest');
    expect(heard(r, 9.5 * MIN)).toBe(0);
    r.run(20 * SEC); expect(r.scene()).toBe('ask');
  });
  it('is only sometimes, and only during a session', () => {
    const r = session(0.9); r.run(10 * SEC); expect(heard(r, 19 * MIN)).toBe(0);
    const off = rig(); off.clock.luck = 0; expect(heard(off, HOUR)).toBe(0);
  });
  it('can be switched off', () => {
    const r = session(); r.brain.setSettings({ pep: false }); r.run(10 * SEC); expect(heard(r, 19 * MIN)).toBe(0);
  });
  it('keeps "Five more minutes" silent', () => {
    const r = session(); r.run(20 * MIN); expect(r.scene()).toBe('ask');
    r.brain.press('five'); r.run(5 * SEC); expect(heard(r, 4.8 * MIN)).toBe(0);
  });
  it('is dropped, not saved up, when Tokka must be silent', () => {
    const r = session(); r.run(9 * MIN); r.clock.silent = true; r.run(3 * MIN); r.clock.silent = false;
    expect(heard(r, 7 * MIN)).toBe(0);
  });
  it('gives way to a reminder', () => {
    const r = session(); r.brain.addReminder({ text: 'Tea', time: '10:10', repeat: 'once' });
    r.run(10 * MIN + SEC); expect(r.scene()).toBe('sign');
  });
});
