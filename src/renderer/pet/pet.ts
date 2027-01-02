import { Cat, confetti, lerpPose, LENGTH, pose, type Anim, type Pose } from '../../cat/index.ts';
import { CAT_PX, PET_WIDTH } from '../../core/place.ts';
import type { PetView } from '../../core/types.ts';
import type { PetApi } from '../../preload/pet.ts';
import { ICONS } from '../shared/icons.ts';
import { play } from './sound.ts';

const api = (window as unknown as { tokka: PetApi }).tokka;
const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const box = $('cat'), bubble = $('bubble'), card = $('card'), yarn = $('yarn'), timer = $('timer'), step = $<HTMLFormElement>('step'), stepText = $<HTMLInputElement>('stepText');
const paper = document.getElementById('confetti') as unknown as SVGSVGElement;
const cat = new Cat();
box.append(cat.el);
yarn.innerHTML = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#f0654a" stroke="#1d2747" stroke-width="5"/><path d="M9 17Q24 6 38 17M7 28Q22 17 41 29M20 6Q12 24 23 42M33 9Q26 25 36 38" fill="none" stroke="#a93a26" stroke-width="2.5" stroke-linecap="round"/></svg>';

let view: PetView | null = null;
let homeX = PET_WIDTH - 110;

// ---- the actor: where the cat is and what it is doing ------------------------------------

let x = homeX, anim: Anim = 'sit', since = 0, dir: -1 | 1 = -1;
let from: Pose | null = null, last: Pose = pose('sit', 0);
let trip: { to: number; speed: number; then: () => void } | null = null;
/** Runs the steps of the current scene; a new scene cancels the old one. */
let script = 0;
const clock = (): number => performance.now() / 1000;
const still = (): boolean => !!view?.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

function act(next: Anim, restart = true): void {
  if (next === anim && !restart) return;
  from = last; anim = next; since = clock();
  wake();
}
function walkTo(to: number, then: () => void, speed = 175, how: 'walk' | 'chase' = 'walk'): void {
  const goal = Math.min(PET_WIDTH - 70, Math.max(70, to));
  if (still() || Math.abs(goal - x) < 4) { x = goal; trip = null; then(); wake(); return; }
  dir = goal < x ? -1 : 1;
  act(how, anim !== how);
  trip = { to: goal, speed, then };
}
function after(seconds: number, fn: () => void): void {
  const mine = script;
  setTimeout(() => { if (mine === script) fn(); }, seconds * 1000);
}

const inward = (by: number): number => (homeX > PET_WIDTH / 2 ? homeX - by : homeX + by);
/** Signs and balls hang to the left of the cat, so it needs room there. */
const roomLeft = (): number => Math.max(homeX > PET_WIDTH / 2 ? inward(40) : inward(120), view!.size === 'L' ? 245 : 215);

let cause: 'poked' | 'drop' | null = null;

function playScene(v: PetView): void {
  script++;
  trip = null;
  cat.setProp('sign', v.scene === 'sign' ? v.sign ?? '' : null);
  cat.setProp('ball', v.scene === 'ball' ? v.task ?? '' : null);
  if (v.scene !== 'say' && v.scene !== 'rest') endYarn();
  switch (v.scene) {
    case 'rest': goHome(); break;
    case 'say':
      if (held) break;
      if (v.cheer) {
        if (!card.hidden || ball) return;
        act('nod'); after(LENGTH.nod!, () => act('idle'));
        break;
      }
      if (cause === 'poked') { act('poked'); after(LENGTH.poked!, () => act('idle')); }
      else if (!ball && !trip) act('idle', false);
      cause = null;
      break;
    case 'ask':
      hush();
      walkTo(inward(135), function knock() {
        show(v); act('tap');
        if (v.sound) play('tap');
        after(6.6, () => { act('wait'); after(13, knock); });
      });
      return;
    case 'nod': act('nod'); after(LENGTH.nod!, () => goHome()); break;
    case 'drift': act('listen'); break;
    case 'tiny': act('sit'); break;
    case 'tinyDone': act('nod'); after(LENGTH.nod!, () => act('idle')); break;
    case 'sulk': act('sulk'); after(7, hush); break;
    case 'party': act('celebrate'); if (v.sound) play('party'); break;
    case 'offer': act('listen'); break;
    case 'sign': hush(); walkTo(roomLeft(), () => { show(v); act('sign'); if (v.sound) play('sign'); }); return;
    case 'ball': hush(); walkTo(roomLeft(), () => { show(v); act('ball'); }); return;
  }
  show(v);
}

function goHome(): void {
  if (ball || held) return;
  walkTo(homeX, () => {
    act(anim === 'nap' ? 'nap' : 'sit', false);
    // The mouse may already be resting on it.
    if (hovering) { clearTimeout(cardTimer); cardTimer = window.setTimeout(showCard, 220); }
    // On duty it naps quickly, so nothing moves in the corner of your eye.
    after(view?.session === 'on' ? 6 : 45, () => { if (!hovering && !ball) act('nap', false); });
  });
}

// ---- bubble, hover card, timer -------------------------------------------------------------

function put(el: HTMLElement, lift = 0): void {
  const w = el.offsetWidth, left = Math.min(PET_WIDTH - w - 6, Math.max(6, x - w / 2));
  el.style.left = `${left}px`;
  el.style.setProperty('--tip', `${Math.min(w - 26, Math.max(20, x - left))}px`);
  el.style.marginBottom = `${lift}px`;
}
let bubbleLift = 0;
let typing = false;
function setTyping(on: boolean): void { if (on !== typing) { typing = on; api.typing(on); } }

function hush(): void { bubble.hidden = true; setTyping(false); recheckMouse(); }

function show(v: PetView): void {
  if (!v.line) { hush(); return; }
  hideCard();
  $('line').textContent = v.line;
  const chip = $('chip'), withTask = ['ask', 'offer', 'tinyDone', 'tiny'].includes(v.scene) && v.task;
  chip.hidden = !withTask; chip.textContent = withTask ? v.task : '';
  step.hidden = v.scene !== 'drift';
  if (v.scene === 'drift') { stepText.value = ''; stepText.placeholder = `Like: ${v.input}`; }
  $('buttons').replaceChildren(...v.buttons.map((b) => {
    const el = document.createElement('button');
    el.className = b.main ? 'btn main' : 'btn'; el.textContent = b.label; el.dataset.id = b.id;
    el.onclick = () => api.press(b.id, b.id === 'tiny-start' ? stepText.value : undefined);
    return el;
  }));
  bubble.hidden = false;
  bubble.style.animation = 'none';
  // Balanced lines are often shorter than the box; shrink it to fit.
  const line = $('line'), range = document.createRange();
  line.style.width = '';
  range.selectNodeContents(line);
  line.style.width = `${Math.ceil(range.getBoundingClientRect().width) + 1}px`;
  void bubble.offsetWidth; bubble.style.animation = '';
  const tall = { sign: 0.15, party: 0.3 }[v.scene as string] ?? (held ? 0.12 : v.outfit === 'crown' || v.outfit === 'robot' ? 0.1 : 0);
  bubbleLift = CAT_PX[v.size] * tall;
  put(bubble, bubbleLift);
  setTyping(v.scene === 'drift');
  if (v.scene === 'drift') stepText.focus();
  recheckMouse();
}
step.onsubmit = (e) => { e.preventDefault(); api.press('tiny-start', stepText.value); };

let hovering = false, cardTimer = 0;
function tool(icon: string, label: string, fn: () => void, text = '', main = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = main ? 'tool main' : 'tool'; b.title = label; b.setAttribute('aria-label', label);
  b.innerHTML = icon; if (text) b.append(text);
  b.onclick = fn;
  return b;
}
function fillCard(v: PetView): void {
  $('now').textContent = v.task ?? 'No task yet. The boss is bored.';
  const later = $('later');
  later.hidden = !v.later; later.textContent = `Later (${v.later})`;
  later.onclick = () => api.open('tasks', false);
  const start = v.session === 'on' ? tool(ICONS.pause, 'Pause', api.toggle, 'Pause') : tool(ICONS.play, v.session === 'paused' ? 'Resume' : 'Start', api.toggle, v.session === 'paused' ? 'Resume' : 'Start', true);
  $('tools').replaceChildren(
    ...(v.task ? [start] : []),
    tool(ICONS.plus, 'Add a task', () => api.open('tasks', true), v.task ? '' : 'Add task', !v.task),
    tool(ICONS.list, 'All tasks and settings', () => api.open('tasks', false)),
    tool(ICONS.yarn, 'Throw yarn', () => throwYarn()),
    tool(ICONS.fish, `Treat jar: ${v.fish} fish`, () => api.play('treat'), String(v.fish)),
  );
}
function showCard(): void {
  if (!view || !card.hidden || !bubble.hidden || held || ball || trip || view.scene !== 'rest') return;
  fillCard(view);
  card.hidden = false;
  put(card);
  if (anim === 'nap') act('sit');
}
function hideCard(): void { card.hidden = true; }

function countdown(): void {
  const end = view?.tinyEndsAt;
  timer.hidden = !end || !bubble.hidden;
  if (!end || timer.hidden) return;
  const left = Math.max(0, Math.ceil((end - Date.now() - skew) / 1000));
  timer.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}${view?.task ? ` · ${view.task}` : ''}`;
  timer.title = view?.task ?? '';
  timer.style.left = `${x}px`;
}
/** The main process owns the clock; tests move it. */
let skew = 0, ticker = 0;

// ---- mouse: solid on the cat and its buttons, see-through everywhere else -----------------------

let solid = false, mouse = { x: -1, y: -1 };
function recheckMouse(): void { requestAnimationFrame(() => test(mouse.x, mouse.y)); }
function test(mx: number, my: number): void {
  const el = mx < 0 ? null : document.elementFromPoint(mx, my);
  const onCat = !!el && box.contains(el) && el !== box && el !== cat.el;
  const hit = !!held || !!grab || onCat || !!el?.closest('[data-hit]');
  if (hit !== solid) { solid = hit; api.solid(hit); }
  if (hit !== hovering) {
    hovering = hit;
    clearTimeout(cardTimer);
    cardTimer = window.setTimeout(hit ? showCard : () => { hideCard(); if (view?.scene === 'rest' && !trip) goHome(); }, hit ? 220 : 450);
  }
}
api.onMouse((m) => { mouse = m; test(m.x, m.y); });
addEventListener('mousemove', (e) => { mouse = { x: e.clientX, y: e.clientY }; test(mouse.x, mouse.y); });
document.documentElement.addEventListener('mouseleave', () => { mouse = { x: -1, y: -1 }; test(-1, -1); });

// Poke and drag.
let held: { sx: number; sy: number; moved: boolean } | null = null;
box.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  held = { sx: e.screenX, sy: e.screenY, moved: false };
  box.setPointerCapture(e.pointerId);
});
box.addEventListener('pointermove', (e) => {
  if (!held) return;
  if (!held.moved) {
    if (Math.hypot(e.screenX - held.sx, e.screenY - held.sy) < 6) return;
    held.moved = true;
    box.classList.add('held');
    script++; trip = null; hideCard(); endYarn();
    api.drag('start', held.sx, held.sy);
    act('dragged'); api.play('drag');
  }
  api.drag('move', e.screenX, e.screenY);
});
const letGo = (e: PointerEvent): void => {
  if (!held) return;
  const moved = held.moved;
  held = null;
  box.classList.remove('held');
  if (moved) {
    api.drag('end', e.screenX, e.screenY);
    act('poked'); after(LENGTH.poked!, () => { if (view) playScene(view); });
    api.play('drop');
  } else { cause = 'poked'; if (view?.sound) play('poke'); hideCard(); api.play('poke'); if (view?.scene === 'rest') act('poked'); }
  recheckMouse();
};
box.addEventListener('pointerup', letGo);
box.addEventListener('pointercancel', letGo);
box.addEventListener('lostpointercapture', letGo);

// ---- yarn: a small ball with real bounces -------------------------------------------------------

let ball: { x: number; y: number; vx: number; vy: number; turn: number; caught: number; until: number } | null = null;
let grab: { x: number; y: number; t: number; vx: number; vy: number } | null = null;

function throwYarn(vx = (homeX > PET_WIDTH / 2 ? -1 : 1) * (260 + Math.random() * 160), vy = 330 + Math.random() * 130): void {
  hideCard();
  script++; trip = null;
  ball ??= { x: x + (homeX > PET_WIDTH / 2 ? -60 : 60), y: 30, vx: 0, vy: 0, turn: 0, caught: 0, until: 0 };
  Object.assign(ball, { vx, vy, caught: 0, until: clock() + 14 });
  yarn.hidden = false;
  act('chase');
  api.play('yarn');
}
function endYarn(): void { if (!ball) return; ball = null; grab = null; yarn.hidden = true; }

yarn.addEventListener('pointerdown', (e) => { if (!ball) return; yarn.setPointerCapture(e.pointerId); grab = { x: e.clientX, y: e.clientY, t: clock(), vx: 0, vy: 0 }; act('wait'); });
yarn.addEventListener('pointermove', (e) => {
  if (!grab || !ball) return;
  const t = clock(), dt = Math.max(0.008, t - grab.t);
  grab = { x: e.clientX, y: e.clientY, t, vx: grab.vx * 0.5 + ((e.clientX - grab.x) / dt) * 0.5, vy: grab.vy * 0.5 - ((e.clientY - grab.y) / dt) * 0.5 };
  ball.x = e.clientX; ball.y = Math.max(0, innerHeight - e.clientY - 21); ball.until = t + 14;
  wake();
});
yarn.addEventListener('pointerup', () => {
  if (!grab) return;
  const g = grab; grab = null;
  if (Math.hypot(g.vx, g.vy) < 60) throwYarn((Math.random() - 0.5) * 700, 300 + Math.random() * 200);
  else throwYarn(Math.max(-900, Math.min(900, g.vx)), Math.max(-300, Math.min(800, g.vy)));
});

function moveYarn(dt: number, t: number): void {
  if (!ball) return;
  if (!grab) {
    ball.vy -= 1500 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.y < 0) { ball.y = 0; ball.vy = Math.abs(ball.vy) > 70 ? -ball.vy * 0.55 : 0; }
    if (ball.y > innerHeight - 42) { ball.y = innerHeight - 42; ball.vy = -Math.abs(ball.vy) * 0.5; }
    if (ball.x < 21 || ball.x > PET_WIDTH - 21) { ball.x = Math.min(PET_WIDTH - 21, Math.max(21, ball.x)); ball.vx *= -0.65; }
    if (ball.y === 0) ball.vx *= Math.exp(-1.7 * dt);
    ball.turn += (ball.vx * dt) / 21;
    // The hunt.
    const reach = view?.size === 'S' ? 48 : view?.size === 'L' ? 84 : 64, gap = ball.x - x;
    if (Math.abs(gap) > reach && !ball.caught) {
      if (anim !== 'chase') act('chase');
      dir = gap < 0 ? -1 : 1;
      x += dir * Math.min(Math.abs(gap) - reach + 1, 300 * dt);
    } else if (!ball.caught && ball.y < 40 && Math.abs(ball.vx) < 160) {
      ball.caught = t; act('poked'); ball.vx = dir * 40; ball.vy = 170;
    } else if (ball.caught && t - ball.caught > 0.8 && anim === 'poked') act('sit');
  }
  yarn.style.transform = `translate(${ball.x.toFixed(1)}px, ${(-ball.y).toFixed(1)}px) rotate(${ball.turn.toFixed(2)}rad)`;
  if (t > ball.until && !grab) { endYarn(); goHome(); }
}

// ---- drawing: full speed when moving, slow when resting, nothing when hidden ------------------------

const rects = Array.from({ length: 64 }, () => { const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('opacity', '0'); return r; });
paper.setAttribute('viewBox', '0 0 300 300');
paper.append(...rects);
let partyOn = false;

let drawnX = -1;
let raf = 0, nap = 0, before = clock(), frames = 0;
const CALM: Anim[] = ['sit', 'nap'];
function wake(): void { if (!raf && !document.hidden) { clearTimeout(nap); nap = 0; raf = requestAnimationFrame(frame); } }

function frame(): void {
  raf = 0;
  frames++;
  const t = clock(), dt = Math.min(0.05, t - before);
  before = t;
  if (trip) {
    const gap = trip.to - x, go = trip.speed * dt;
    if (Math.abs(gap) <= go) { x = trip.to; const done = trip.then; trip = null; done(); } else x += Math.sign(gap) * go;
  }
  const was = drawnX;
  moveYarn(dt, t);
  drawnX = x;
  if (was !== x && !bubble.hidden) put(bubble, bubbleLift);
  const quiet = still(), at = t - since;
  let p = pose(anim, quiet ? (anim === 'celebrate' ? 3.7 : anim === 'sulk' ? 1.6 : 0.5) : at, dir);
  if (from) { const k = at / 0.22; if (k >= 1 || quiet) from = null; else p = lerpPose(from, p, k * k * (3 - 2 * k)); }
  last = p;
  cat.draw(p, quiet ? 0 : CALM.includes(anim) ? Math.floor(t * 5) / 5 * 1 : t);
  box.style.transform = `translateX(${x.toFixed(1)}px)`;

  const party = anim === 'celebrate' && !quiet;
  if (party || partyOn) {
    paper.style.transform = `translateX(${x.toFixed(1)}px)`;
    confetti(party ? at : 99).forEach((c, i) => {
      const r = rects[i]!;
      r.setAttribute('opacity', c.o.toFixed(2));
      if (c.o <= 0) return;
      r.setAttribute('x', (-c.w / 2).toFixed(1)); r.setAttribute('y', (-c.h / 2).toFixed(1)); r.setAttribute('width', c.w.toFixed(1)); r.setAttribute('height', c.h.toFixed(1));
      r.setAttribute('fill', c.c); r.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.r.toFixed(0)})`);
    });
    partyOn = party;
  }
  if (document.hidden) return;
  const moving = trip || ball || from || !CALM.includes(anim);
  if (quiet && !trip && !ball && !from) return;
  if (moving) raf = requestAnimationFrame(frame);
  else nap = window.setTimeout(wake, anim === 'nap' ? 160 : 100);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(raf); clearTimeout(nap); raf = nap = 0; } else { before = clock(); wake(); }
});

// ---- news from the main process --------------------------------------------------------------------

api.onHome((h) => {
  // After a drop the window may shift under the cat; keep the cat where it landed.
  homeX = h; x = h; wake();
});
api.onView((v) => {
  const old = view;
  view = v;
  document.body.style.setProperty('--cat', `${CAT_PX[v.size]}px`);
  document.body.style.setProperty('--lift', `${Math.round(CAT_PX[v.size] * 0.665)}px`);
  cat.setOutfit(v.outfit);
  if (!old || old.seq !== v.seq) playScene(v);
  else if (!card.hidden) { fillCard(v); put(card); }
  if (v.scene !== 'rest' && !v.cheer) hideCard();
  if (v.scene === 'tiny') {
    if (old?.scene !== 'tiny') { skew = v.tinyEndsAt! - Date.now() - 120_000; after(4, hush); }
    if (!ticker) ticker = window.setInterval(countdown, 250);
  } else if (ticker) { clearInterval(ticker); ticker = 0; timer.hidden = true; }
  wake();
});
Object.assign(window, { tokkaDebug: () => ({ x, anim, frames, homeX, hidden: document.hidden, ball: ball && { x: ball.x, y: ball.y } }) });
api.ready();
