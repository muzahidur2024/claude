import { Cat, pose, type Anim } from '../../cat/index.ts';
import type { PanelState } from '../../core/panel.ts';
import type { Mood, Outfit, Task } from '../../core/types.ts';
import type { PanelApi } from '../../preload/panel.ts';
import { ICONS } from '../shared/icons.ts';

const api = (window as unknown as { tokka: PanelApi }).tokka;
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const input = (id: string): HTMLInputElement => $<HTMLInputElement>(id);
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const iconBtn = (icon: string, label: string, fn: () => void, off = false): HTMLButtonElement => {
  const b = el('button', 'icon');
  b.innerHTML = icon; b.title = label; b.setAttribute('aria-label', label); b.disabled = off; b.onclick = fn;
  return b;
};

/** Same 12 or 24 hour style as the time fields. */
const clockText = (hhmm: string): string => new Date(`2000-01-01T${hhmm}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

let state: PanelState;
const drawn = new Map<string, string>();
/** Run a drawing step only when what it shows has changed, so typing is never interrupted. */
function once(name: string, value: unknown, fn: () => void): void {
  const key = JSON.stringify(value);
  if (drawn.get(name) === key) return;
  drawn.set(name, key);
  fn();
}

// ---- welcome cards -----------------------------------------------------------------------

const guide = new Cat();
let guideAnim: Anim = 'idle', guideSince = performance.now(), guideOn = false;
function guideFrame(): void {
  if (!guideOn) return;
  const t = (performance.now() - guideSince) / 1000;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  guide.draw(pose(guideAnim, calm ? 0.5 : t), t);
  if (!calm) requestAnimationFrame(guideFrame);
}
function step(n: number): void {
  document.querySelectorAll<HTMLElement>('.cardlet').forEach((c) => { c.hidden = c.dataset.step !== String(n); });
  document.querySelectorAll('#dots li').forEach((d, i) => d.classList.toggle('on', i === n));
  guideAnim = (['idle', 'listen', 'tap'] as const)[n]!; guideSince = performance.now(); guideFrame();
  if (n === 1) input('firstTask').focus();
  if (n === 2) $('firstStart').focus();
}
document.querySelector<HTMLElement>('[data-next]')!.onclick = () => step(1);
$('firstForm').onsubmit = async (e) => {
  e.preventDefault();
  const text = input('firstTask').value;
  if (!text.trim()) { input('firstTask').focus(); return; }
  await api.act('addTask', text);
  $('firstChip').textContent = text.trim();
  step(2);
};
$('firstStart').onclick = () => api.act('firstRunDone');

// ---- tasks --------------------------------------------------------------------------------

let editing: string | null = null;
$('addForm').onsubmit = async (e) => {
  e.preventDefault();
  if (await api.act('addTask', input('addText').value)) input('addText').value = '';
  input('addText').focus();
};
function editor(t: Task): HTMLElement {
  const f = el('form', 'edit row'), i = el('input');
  i.type = 'text'; i.maxLength = 120; i.value = t.text; i.setAttribute('aria-label', 'Edit task');
  const stop = (): void => { if (editing !== t.id) return; editing = null; drawn.delete('tasks'); draw(); };
  const save = async (): Promise<void> => { if (editing === t.id && i.value.trim()) await api.act('editTask', t.id, i.value); stop(); };
  f.onsubmit = (e) => { e.preventDefault(); void save(); };
  i.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); stop(); } };
  i.onblur = () => { void save(); };
  f.append(i);
  setTimeout(() => { i.focus(); i.select(); });
  return f;
}
const edit = (id: string): void => { editing = id; drawn.delete('tasks'); draw(); };

function drawTasks(): void {
  const [now, ...rest] = state.tasks, on = state.session === 'on';
  const box = $('current');
  box.replaceChildren();
  if (!now) {
    box.append(el('p', 'what', 'An empty desk. Suspicious.'), el('p', 'when', 'Add a task above and press Start.'));
  } else {
    box.append(editing === now.id ? editor(now) : el('p', 'what', now.text));
    const when = el('p', 'when'); when.id = 'when';
    const acts = el('div', 'acts'), go = el('button', 'btn main', on ? 'Pause' : state.session === 'paused' ? 'Resume' : 'Start');
    go.onclick = () => api.act('toggle'); go.id = 'go';
    if (state.asking) {
      const ask = el('div', 'asking');
      ask.setAttribute('role', 'group'); ask.setAttribute('aria-label', 'Tokka asks');
      ask.append(el('p', '', state.asking.line), ...state.asking.buttons.map((b) => { const x = el('button', b.main ? 'btn main' : 'btn', b.label); x.onclick = () => api.act('press', b.id); return x; }));
      box.append(when, ask);
      return drawLater(rest);
    }
    const done = el('button', 'btn', 'Done!'); done.onclick = () => api.act('finishTask', now.id);
    const icons = el('div', 'icons');
    icons.append(iconBtn(ICONS.edit, 'Edit', () => edit(now.id)), iconBtn(ICONS.bin, 'Delete', () => api.act('deleteTask', now.id)));
    acts.append(go, done, icons);
    box.append(when, acts);
  }
  drawLater(rest);
}
function drawLater(rest: Task[]): void {
  $('laterBox').hidden = !rest.length;
  $('laterSum').textContent = `Later (${rest.length})`;
  $('laterList').replaceChildren(...rest.map((t, i) => {
    const li = el('li'), icons = el('div', 'icons');
    icons.append(
      iconBtn(ICONS.up, i === 0 ? 'Make this the current task' : 'Move up', () => api.act('moveTask', t.id, i)),
      iconBtn(ICONS.down, 'Move down', () => api.act('moveTask', t.id, i + 2), i === rest.length - 1),
      iconBtn(ICONS.check, 'Done', () => api.act('finishTask', t.id)),
      iconBtn(ICONS.edit, 'Edit', () => edit(t.id)), iconBtn(ICONS.bin, 'Delete', () => api.act('deleteTask', t.id)),
    );
    li.append(editing === t.id ? editor(t) : el('span', 'text', t.text), icons);
    return li;
  }));
}
function drawWhen(): void {
  const w = document.getElementById('when');
  if (!w) return;
  const why = { 'quiet-hours': `Quiet hours until ${clockText(state.settings.quiet.to)}. Tokka stays silent.`, hidden: 'Tokka is hidden, so it stays silent.' } as Record<string, string>;
  const mins = state.nextCheckIn === null ? 0 : Math.max(1, Math.ceil((state.nextCheckIn - state.now) / 60_000));
  w.textContent = state.asking && state.session === 'off' ? 'Tokka is asking:' : state.session === 'off' ? `Tokka will check in every ${state.settings.interval} minutes.`
    : state.session === 'paused' ? 'Paused. No check-ins until you resume.'
      : (state.silence && why[state.silence]) || (state.nextCheckIn === null ? (state.asking ? 'Tokka is asking:' : 'Tokka is on it.') : `Next check-in in ${mins} ${mins === 1 ? 'minute' : 'minutes'}.`);
}
function drawJar(): void {
  $('jarCount').textContent = `${state.fish} fish in the treat jar`;
  const colours = ['#8fd0c9', '#f0654a', '#e3a21a'];
  const shown = Math.min(state.fish, 15);
  const fish = Array.from({ length: shown }, (_, i) => {
    const row = Math.floor(i / 3), px = 24 + (i % 3) * 23 + (row % 2) * 5, y = 96 - row * 14;
    return `<g transform="translate(${px} ${y}) rotate(${((i * 53) % 40) - 20}) scale(${i % 2 ? -1 : 1} 1)"><path d="M-10 0Q-2-9 7-2L12-6V6L7 2Q-2 9-10 0Z" fill="${colours[i % 3]}" stroke="#1d2747" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  }).join('');
  $('jarArt').innerHTML = `<svg viewBox="0 0 98 112" role="img" aria-label="Treat jar"><path d="M16 24Q8 30 8 42V92Q8 107 24 107H74Q90 107 90 92V42Q90 30 82 24Z" fill="#fffaf0"/>${fish}
    <path d="M16 24Q8 30 8 42V92Q8 107 24 107H74Q90 107 90 92V42Q90 30 82 24Z" fill="none" stroke="#1d2747" stroke-width="5" stroke-linejoin="round"/><rect x="11" y="7" width="76" height="17" rx="6" fill="#e3a21a" stroke="#1d2747" stroke-width="5"/><path d="M20 44V76" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`;
}

// ---- reminders ----------------------------------------------------------------------------

$('remForm').onsubmit = async (e) => {
  e.preventDefault();
  const text = input('remText'), ok = await api.act('addReminder', { text: text.value, time: input('remTime').value, repeat: $<HTMLSelectElement>('remRepeat').value });
  if (ok) text.value = '';
  text.focus();
};
function drawReminders(): void {
  const list = [...state.reminders].sort((a, b) => a.time.localeCompare(b.time));
  if (!list.length) { $('remList').replaceChildren(el('p', 'note', 'No signs to hold yet. The paw rests.')); return; }
  const today = new Date(state.now).toLocaleDateString('sv');
  $('remList').replaceChildren(...list.map((r) => {
    const li = el('li'), t = el('span', 'text', r.text);
    const day = r.repeat === 'daily' ? 'every day' : r.date === today ? 'today' : r.date! < today ? 'waiting for you' : new Date(`${r.date}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    t.append(el('small', '', `${clockText(r.time)}, ${day}`));
    li.append(t, iconBtn(ICONS.bin, `Delete reminder: ${r.text}`, () => api.act('deleteReminder', r.id)));
    return li;
  }));
}

// ---- settings -------------------------------------------------------------------------------

const set = (patch: object): Promise<unknown> => api.act('settings', patch);
function picks<T extends string | number>(id: string, all: { v: T; label: string; note?: string; art?: Element; locked?: boolean }[], now: T, choose: (v: T) => void): void {
  const box = $(id), hadFocus = box.contains(document.activeElement);
  box.replaceChildren(...all.map((o) => {
    const b = el('button', 'pick');
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(o.v === now)); b.dataset.v = String(o.v);
    b.tabIndex = o.v === now ? 0 : -1;
    b.disabled = !!o.locked;
    if (o.art) b.append(o.art);
    b.append(o.label);
    if (o.note) b.append(el('small', '', o.note));
    b.onclick = () => choose(o.v);
    return b;
  }));
  box.onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const open = all.filter((o) => !o.locked), i = open.findIndex((o) => o.v === now);
    choose(open[(i + step + open.length) % open.length]!.v);
  };
  if (hadFocus) box.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
}
const OUTFIT_NAMES: Record<Outfit, string> = { none: 'Just Tokka', tie: 'Tie', crown: 'Crown', raincoat: 'Raincoat', scarf: 'Scarf', headphones: 'Headphones', robot: 'Robot suit' };
function portrait(o: Outfit): Element {
  const c = new Cat();
  c.setOutfit(o); c.draw(pose('idle', 0.5));
  c.el.setAttribute('viewBox', o === 'robot' ? '20 62 240 220' : '20 70 240 212');
  return c.el;
}
function drawSettings(): void {
  const s = state.settings, free = state.plan.kind === 'free';
  const mood = (v: Mood, label: string, note: string) => ({ v, label, note, locked: free && v !== 'gentle' });
  picks('moods', [mood('gentle', 'Gentle', 'Knocks softly'), mood('buddy', 'Buddy', 'Cheers you on'), mood('pushy', 'Pushy', 'Called a meeting')], state.moodNow, (v) => set({ mood: v }));
  picks('outfits', (Object.keys(OUTFIT_NAMES) as Outfit[]).map((v) => ({ v, label: OUTFIT_NAMES[v], art: portrait(v), locked: free && v !== 'none' })), free ? 'none' : s.outfit, (v) => set({ outfit: v }));
  picks('intervals', ([10, 20, 30] as const).map((v) => ({ v, label: `${v} min` })), s.interval, (v) => set({ interval: v }));
  picks('sizes', [{ v: 'S' as const, label: 'Small' }, { v: 'M' as const, label: 'Medium' }, { v: 'L' as const, label: 'Large' }], s.size, (v) => set({ size: v }));
  for (const k of ['sound', 'autostart', 'reducedMotion', 'pep'] as const) input(k).checked = s[k];
  $('autoRow').hidden = state.storeBuild;
  input('quietOn').checked = s.quiet.on; input('quietFrom').value = s.quiet.from; input('quietTo').value = s.quiet.to;
  $('quietTimes').hidden = !s.quiet.on;
}
for (const k of ['sound', 'autostart', 'reducedMotion', 'pep'] as const) input(k).onchange = () => set({ [k]: input(k).checked });
input('quietOn').onchange = () => set({ quiet: { on: input('quietOn').checked } });
input('quietFrom').onchange = () => set({ quiet: { from: input('quietFrom').value } });
input('quietTo').onchange = () => set({ quiet: { to: input('quietTo').value } });

function drawLicence(): void {
  const { plan, shop, licenceTail } = state, box = $('licence');
  const text = plan.kind === 'paid' ? `Paid. Thank you. Key ending in ${licenceTail}.`
    : plan.kind === 'trial' ? `Everything is unlocked for ${plan.daysLeft} more ${plan.daysLeft === 1 ? 'day' : 'days'}. After that, Tokka stays free in the Gentle mood with its plain look. Tasks and reminders never lock.`
      : 'You have the free Tokka: Gentle mood, plain look, all tasks and reminders.';
  box.replaceChildren(el('p', '', text));
  if (plan.kind === 'paid') return;
  if (!shop.open) { box.append(el('p', 'chip', `Shop opens soon. All moods and outfits will be ${shop.price}, once.`)); return; }
  const buy = el('button', 'btn main', `Get everything for ${shop.price}, once`);
  buy.onclick = () => api.act('buy');
  const form = el('form', 'row'), key = el('input'), note = el('p', 'note');
  key.type = 'text'; key.placeholder = 'Licence key'; key.setAttribute('aria-label', 'Licence key'); note.setAttribute('role', 'status');
  form.append(key, el('button', 'btn', 'Unlock'));
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!key.value.trim()) { key.focus(); return; }
    note.textContent = 'Checking…';
    const r = await api.act('licence', key.value) as string;
    note.textContent = { invalid: "That key doesn't match. Check it for typos.", refunded: 'That purchase was refunded, so the key no longer works.', offline: "Couldn't reach the shop. Check your connection and try again." }[r] ?? '';
  };
  box.append(buy, form, note);
}

$('export').onclick = async () => { $('dataNote').textContent = (await api.act('exportData')) ? 'Exported.' : ''; };
$('erase').onclick = () => { $('eraseAsk').hidden = false; $('eraseNo').focus(); };
$('eraseNo').onclick = () => { $('eraseAsk').hidden = true; };
$('eraseYes').onclick = async () => { $('eraseAsk').hidden = true; await api.act('deleteData'); input('firstTask').value = ''; step(0); };

// ---- all together ------------------------------------------------------------------------------

document.querySelectorAll<HTMLElement>('nav button').forEach((b) => { b.onclick = () => api.act('page', b.dataset.page); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && state?.firstRunDone) void api.act('close'); });

function draw(): void {
  const s = state, welcome = s.page === 'welcome' && !s.firstRunDone;
  once('mode', welcome, () => {
    $('welcome').hidden = !welcome; $('app').hidden = welcome;
    if (welcome && !guideOn) { guideOn = true; $('stageCat').append(guide.el); step(0); }
    if (!welcome) guideOn = false;
  });
  $('firstMins').textContent = String(s.settings.interval);
  if (welcome) return;
  const page = s.page === 'welcome' ? 'tasks' : s.page;
  once('page', page, () => {
    document.querySelectorAll<HTMLElement>('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== page; });
    document.querySelectorAll<HTMLElement>('nav button').forEach((b) => { if (b.dataset.page === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    scrollTo(0, 0);
  });
  once('tasks', [s.tasks, s.session, s.asking, editing], drawTasks);
  drawWhen();
  once('jar', s.fish, drawJar);
  once('reminders', [s.reminders, new Date(s.now).getDate()], drawReminders);
  once('settings', [s.settings, s.plan.kind, s.moodNow, s.storeBuild], drawSettings);
  once('licence', [s.plan, s.shop, s.licenceTail], drawLicence);
  $('about').textContent = `Tokka ${s.version}. ${s.shortcutOk ? 'Ctrl+Alt+T adds a task from anywhere.' : 'Ctrl+Alt+T is taken by another app, so add tasks from here or the tray.'}`;
}
api.onState((s) => { state = s; draw(); });
api.onFocusAdd(() => { setTimeout(() => input('addText').focus()); });
api.ready();
