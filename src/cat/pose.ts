// Pure maths: animation name + time in seconds -> a pose. No DOM here.

export const ANIMS = ['idle', 'walk', 'sit', 'nap', 'tap', 'wait', 'nod', 'listen', 'sulk', 'celebrate', 'poked', 'dragged', 'chase', 'sign', 'ball'] as const;
export type Anim = (typeof ANIMS)[number];

const BASE = {
  x: 0, y: 0, rot: 0, sx: 1, sy: 1, lean: 0,
  /** Face direction: 0 front, -1/1 to the sides, beyond ±1.6 the face is out of sight (we see its back). */
  look: 0, lookY: 0,
  open: 1, happy: 0, eye: 1,
  browL: 0, browR: 0, browLA: 0, browRA: 0,
  mouthOpen: 0, smile: 0.4,
  pawX: -80, pawY: -38, pawS: 1, pawR: -140, palm: 0,
  handX: 60, handY: -42,
  footLX: 0, footLY: 0, footRX: 0, footRY: 0,
  /** 0 = question mark, 1 = exclamation mark. */
  bang: 0, wag: 0, tailX: 0, tailY: 0,
  ear: 0, zzz: 0, ripple: 0, blush: 0.55,
};
export type Pose = typeof BASE;
const P = (o: Partial<Pose>): Pose => ({ ...BASE, ...o });

const { sin, cos, PI, max, min, abs, floor } = Math;
const TAU = PI * 2;
export const clamp = (v: number, a = 0, b = 1): number => min(b, max(a, v));
export const ease = (t: number): number => { const c = clamp(t); return c * c * (3 - 2 * c); };
export const easeOutBack = (t: number): number => { const c = clamp(t) - 1; return 1 + 3.6 * c ** 3 + 2.6 * c * c; };
/** 0 -> 1 -> 0 hump between a and b. */
const hump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : sin(((t - a) / (b - a)) * PI));
/** Rises over [a, a+r], falls over [b-r, b]. */
const hold = (t: number, a: number, b: number, r = 0.2): number => ease((t - a) / r) * (1 - ease((t - b + r) / r));

export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(out) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
}

/** 1 = eyes open. A quick double-speed blink every few seconds. */
export function blink(t: number): number {
  const c = t % 4.3;
  return 1 - hump(c, 2.9, 3.06) - (floor(t / 4.3) % 3 === 1 ? hump(c, 3.2, 3.34) : 0);
}

/** Seconds a one-shot animation lasts; loops are missing here. */
export const LENGTH: Partial<Record<Anim, number>> = { nod: 1.5, celebrate: 4, poked: 0.75 };

export function pose(anim: Anim, t: number, dir: -1 | 1 = -1): Pose {
  const breath = sin(t * TAU / 3.4);
  switch (anim) {
    case 'idle': {
      const g = t % 9;
      const look = hold(g, 2, 3.6, 0.35) * -0.55 + hold(g, 5, 6.8, 0.35) * 0.6;
      return P({
        sy: 1 + breath * 0.012, sx: 1 - breath * 0.008, open: blink(t), look, lookY: abs(look) * -2,
        wag: sin(t * 1.5) * 5, browR: hold(g, 5, 6.8) * 6, pawY: -38 + breath, ear: hump(t % 5.1, 1, 1.25) * 10,
      });
    }
    case 'sit':
      return P({
        sy: 0.94 + breath * 0.012, sx: 1.04 - breath * 0.008, open: blink(t), footLX: -7, footRX: 7, footLY: 2, footRY: 2,
        wag: sin(t * 1.1) * 4, pawX: -74, pawY: -36, handX: 54, handY: -34, ear: hump(t % 6.3, 2, 2.25) * 10,
        look: hold(t % 11, 6, 8, 0.4) * -0.4,
      });
    case 'nap':
      return P({
        sy: 0.66 + breath * 0.022, sx: 1.17 - breath * 0.012, open: 0, lookY: 8, look: -0.12, rot: -2,
        browL: -3, browR: -3, browLA: -10, browRA: 10, pawX: -64, pawY: -30, pawR: -100, handX: 62, handY: -20,
        footLX: -10, footRX: 10, wag: 14 + breath * 3, tailX: -8, zzz: 1, smile: 0.7, ear: 4 + breath * 2,
      });
    case 'walk':
    case 'chase': {
      const fast = anim === 'chase', w = t * TAU * (fast ? 2.6 : 1.55), s = sin(w), c = cos(w);
      const step = fast ? 17 : 12;
      return P({
        y: -abs(s) * (fast ? 11 : 6), rot: s * (fast ? 5 : 4) + dir * (fast ? 7 : 2), lean: dir * (fast ? 12 : 5),
        sy: 1 + abs(s) * 0.03, look: dir * 0.75, footLX: s * step, footLY: -max(0, c) * 12, footRX: -s * step, footRY: -max(0, -c) * 12,
        pawX: fast ? dir * 88 + (dir > 0 ? 6 : 0) : -76 + s * 10, pawY: fast ? -64 + c * 8 : -34 - abs(c) * 8, pawR: fast ? dir * 80 : -140 + s * 14,
        handX: 60 - s * 8, handY: -44 - abs(s) * 4, wag: -dir * 10 + c * 7, open: blink(t), eye: fast ? 1.25 : 1,
        browL: fast ? 6 : 2, browR: fast ? 6 : 2, browLA: fast ? 8 : 14, browRA: fast ? -8 : -14, mouthOpen: fast ? 0.5 : 0, smile: 0.5,
      });
    }
    case 'tap': {
      // Three firm knocks on the inside of the screen, then a look for effect.
      const c = t % 3.4;
      const up = hold(c, 0, 2.3, 0.28);
      const hit = [0.5, 1.05, 1.6].reduce((m, a) => max(m, hump(c, a - 0.16, a + 0.2)), 0);
      const ring = [0.5, 1.05, 1.6].reduce((m, a) => (c >= a && c < a + 0.45 ? (c - a) / 0.45 : m), 0);
      return P({
        pawX: -80 - up * 8, pawY: -38 - up * 28 + hit * 2, pawS: 1 + up * 0.2 + hit * 0.42, pawR: -140 + up * 140, palm: clamp(up * 2 - 0.6),
        lean: up * 4 - hit * 6, sy: 1 - hit * 0.035 + breath * 0.008, ripple: ring, look: -0.18 * up, open: blink(t + 1),
        browL: 5 * up, browR: 2 + hold(c, 2.2, 3.3) * 9, browLA: 12, browRA: -12, wag: sin(t * 3) * 6, smile: 0.1, eye: 1.05,
      });
    }
    case 'wait': {
      const foot = max(0, sin(t * TAU * 1.6)) * (t % 4 < 2.6 ? 1 : 0);
      return P({
        footRY: -foot * 7, pawX: -88, pawY: -84 + breath * 2, pawR: -6 + sin(t * 1.7) * 4, palm: 1, pawS: 1.12,
        look: hold(t % 7, 3.6, 5.2, 0.3) * 0.7, browR: 8 + sin(t * 2) * 2, browRA: -10, browLA: 8, open: blink(t), smile: -0.05,
        wag: sin(t * 4.2) * 9, handX: 57, handY: -52, sy: 1 + breath * 0.01,
      });
    }
    case 'nod': {
      const n = hump(t, 0.1, 0.5) + hump(t, 0.55, 0.95);
      return P({ lookY: n * 13, sy: 1 - n * 0.055, sx: 1 + n * 0.03, happy: ease(t / 0.2), smile: 1, pawX: -84, pawY: -58, pawR: -8, palm: 1, wag: sin(t * 7) * 6, browL: 3, browR: 3 });
    }
    case 'listen':
      return P({ rot: 5, look: -0.25, open: blink(t), eye: 1.1, browL: 5, browR: 5, browLA: -14, browRA: 14, smile: 0.7, wag: sin(t * 1.3) * 5, sy: 0.97 + breath * 0.01, pawX: -66, pawY: -40, pawR: -60, blush: 0.8 });
    case 'sulk': {
      // Turns its back, and cannot help peeking.
      const turn = ease(t / 0.55), c = max(0, t - 2.2) % 5.5;
      const peek = t > 2.2 ? hold(c, 0.6, 2.2, 0.3) : 0;
      return P({
        look: t < 1.5 ? turn * 4.2 : -4.2 + peek * 2.45, sy: 0.95 + sin(t * 1.4) * 0.014, sx: 1.03, lean: peek * -7, lookY: 3,
        browL: -5, browR: -5 + peek * 4, browLA: 16, browRA: -16, smile: -0.7, eye: 1, pawX: -76, pawY: -42, pawR: -160,
        handX: 58, handY: -36, tailX: -turn * 74, tailY: 0, wag: sin(t * 5) * (t % 4 < 1.2 ? 11 : 3), footLX: -4, footRX: 4, open: blink(t), ear: -5, blush: 0.3,
      });
    }
    case 'celebrate': {
      const jump = max(hump(t, 0.35, 0.95), hump(t, 1.15, 1.75) * 0.8, hump(t, 1.95, 2.55), hump(t, 2.7, 3.2) * 0.55);
      const crouch = hump(t, 0, 0.36) + 0.6 * (hump(t, 0.93, 1.17) + hump(t, 1.73, 1.97) + hump(t, 2.53, 2.72) + hump(t, 3.18, 3.5));
      const end = ease((t - 3.45) / 0.4);
      const s = sin(t * TAU * 1.25);
      return P({
        y: -jump * 52, sy: 1 + jump * 0.1 - crouch * 0.16, sx: 1 - jump * 0.06 + crouch * 0.11, rot: s * 7 * (1 - end),
        happy: ease((t - 0.2) / 0.15), mouthOpen: 1 - end * 0.6, smile: 1, blush: 1,
        pawX: -76 - jump * 6, pawY: -38 - ease(t / 0.4) * (98 + jump * 14) + end * 40, pawR: -140 + ease(t / 0.4) * 140 + s * 14, pawS: 1.1, palm: ease(t / 0.3),
        handX: 66, handY: -42 - ease(t / 0.4) * 62 + end * 34, footLX: -jump * 9, footRX: jump * 9, footLY: jump * 4, footRY: jump * 4,
        bang: easeOutBack((t - 0.3) / 0.3), wag: s * -5, tailY: -jump * 6, browL: 9, browR: 9,
      });
    }
    case 'poked': {
      const k = Math.exp(-t * 5), j = sin(t * 34) * k;
      return P({ sx: 1 + j * 0.13, sy: 1 - j * 0.12, rot: sin(t * 22) * k * 6, eye: 1 + k * 0.55, browL: 5 + k * 20, browR: 5 + k * 20, mouthOpen: k, smile: 0.2, pawY: -38 - k * 24, pawX: -86, handY: -42 - k * 26, wag: j * 26, ear: j * 22 });
    }
    case 'dragged': {
      const s = sin(t * 5.2);
      return P({
        sy: 1.13, sx: 0.9, rot: s * 5, y: -8, footLX: 10 + s * 7, footRX: -10 + s * 7, footLY: 12 + s * 3, footRY: 12 - s * 3,
        pawX: -88, pawY: -78 + sin(t * 11) * 9, pawR: -40 + sin(t * 11) * 16, palm: 1, handX: 72, handY: -76 - sin(t * 11) * 8, eye: 1.4, browL: 13, browR: 13,
        browLA: -12, browRA: 12, mouthOpen: 0.7, smile: -0.2, wag: -s * 18, ear: s * 8,
      });
    }
    case 'sign':
      return P({ pawX: -106, pawY: -58 + breath * 1.5, pawR: 0, sy: 1 + breath * 0.012, open: blink(t), look: hold(t % 6, 2.5, 4.5, 0.3) * -0.6, browL: 6, browR: 6, browLA: 6, browRA: -6, smile: 0.8, wag: sin(t * 1.6) * 6 });
    case 'ball':
      return P({ pawX: -104, pawY: -124 + breath * 2, pawR: -20, look: -0.6, lookY: 3, open: blink(t), browL: 9, browR: 4, browLA: -8, smile: 0.2, wag: sin(t * 1.6) * 6, sy: 0.98 + breath * 0.01, lean: -3 });
  }
}
