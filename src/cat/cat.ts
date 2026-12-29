// Draws Tokka as SVG from a pose. Everything is original line work built from points.
import type { Outfit } from '../core/types.ts';
import type { Pose } from './pose.ts';

export const INK = '#1d2747', CREAM = '#fff1cf', MUSTARD = '#e3a21a', MUSTARD_DARK = '#bd7c0c', CORAL = '#f0654a', TEAL = '#2f9c95', PAPER = '#fffaf0';

type Pt = readonly [number, number];
const NS = 'http://www.w3.org/2000/svg';
const f = (n: number): string => (Math.round(n * 100) / 100).toString();

// ---- geometry ---------------------------------------------------------------

/** Smooth closed curve through points (Catmull-Rom as beziers). */
function closed(p: Pt[]): string {
  const n = p.length;
  let d = `M${f(p[0]![0])} ${f(p[0]![1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n]!, b = p[i]!, c = p[(i + 1) % n]!, e = p[(i + 2) % n]!;
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}

/** Push each point outwards. Uneven amounts give the wobbly thick outline. */
function grow(p: Pt[], by: (i: number) => number): Pt[] {
  const n = p.length;
  return p.map((q, i) => {
    const a = p[(i - 1 + n) % n]!, c = p[(i + 1) % n]!;
    const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [q[0] + (dy / l) * by(i), q[1] - (dx / l) * by(i)] as const;
  });
}

const BEAN: Pt[] = [
  [-6, -164], [18, -161], [38, -148], [51, -126], [59, -98], [67, -69], [70, -41], [61, -17], [34, -9], [2, -10],
  [-28, -9], [-53, -15], [-60, -35], [-52, -57], [-44, -80], [-47, -106], [-46, -130], [-31, -153],
];
const HOOK: Pt[] = [[-30, -88], [-28, -108], [-10, -122], [13, -119], [28, -103], [26, -84], [10, -69], [1, -56], [0, -42], [0, -30]];
const BAR: Pt[] = HOOK.map((_, i) => [0, -134 + (104 * i) / (HOOK.length - 1)] as const);

/** Tail stroke with round-ish ends; exclamation mark is fat on top. */
function tailShape(bang: number, extra: number): Pt[] {
  const mid = HOOK.map((h, i) => [h[0] + (BAR[i]![0] - h[0]) * bang, h[1] + (BAR[i]![1] - h[1]) * bang] as const);
  const n = mid.length, left: Pt[] = [], right: Pt[] = [];
  const b = Math.min(1, Math.max(0, bang));
  mid.forEach((q, i) => {
    const a = mid[Math.max(0, i - 1)]!, c = mid[Math.min(n - 1, i + 1)]!;
    const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const u = i / (n - 1), w = 9.5 + b * (6.5 - u * 9.5) + extra + Math.sin(i * 2.3) * 0.6 * (1 - b);
    left.push([q[0] + (dy / l) * w, q[1] - (dx / l) * w]);
    right.push([q[0] - (dy / l) * w, q[1] + (dx / l) * w]);
  });
  const cap = (q: Pt, r: Pt, k: number): Pt => { const dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; return [q[0] + (dx / l) * k, q[1] + (dy / l) * k]; };
  return [cap(mid[0]!, mid[1]!, 8 + b * 5 + extra), ...left, cap(mid[n - 1]!, mid[n - 2]!, 6 + extra), ...right.reverse()];
}

/** The signature tail as path data, for the logo and icon. The dot sits at 0,0 with radius 10.5 (17.5 with ink). */
export const tailPath = (bang: number, inkWidth = 0): string => closed(tailShape(bang, inkWidth));

// ---- outfits (drawn in body space, base at 0,0) --------------------------------

const ink = (w = 6): string => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
/** behind = behind ears and body, skin = clipped to the body under the face, front = follows the face, top = above all. */
const OUTFITS: Record<Outfit, { behind?: string; skin?: string; front?: string; top?: string }> = {
  none: {},
  tie: {
    skin: `<path d="M-70-72Q0-54 70-72V-63Q0-45-70-63Z" fill="${PAPER}" ${ink(5)}/>`,
    front: `<path d="M-6-52L-15-20L1-5L16-21L8-52Z" fill="${CORAL}" ${ink(5)}/><path d="M-11-36L10-44M-13-22L13-32" stroke="${PAPER}" stroke-width="4"/>
      <path d="M-11-65Q0-60 12-66L8-49Q0-46-7-49Z" fill="${CORAL}" ${ink(5)}/>`,
  },
  crown: {
    top: `<g transform="translate(-3 -146) rotate(-7)"><path d="M-33 2L-39-31L-19-16L0-42L18-17L38-33L33 2Q0 10-33 2Z" fill="#f6c945" ${ink(6)}/>
      <circle cx="0" cy="-9" r="5.5" fill="${CORAL}"/><circle cx="-20" cy="-6" r="4" fill="${TEAL}"/><circle cx="20" cy="-7" r="4" fill="${TEAL}"/>
      <circle cx="-39" cy="-33" r="5" fill="${CORAL}" ${ink(4)}/><circle cx="0" cy="-44" r="5" fill="${CORAL}" ${ink(4)}/><circle cx="38" cy="-35" r="5" fill="${CORAL}" ${ink(4)}/></g>`,
  },
  raincoat: {
    skin: `<path fill-rule="evenodd" d="M-90-190H90V10H-90ZM0-138C27-138 41-124 41-106C41-86 24-77 0-77C-24-77-41-86-41-106C-41-124-27-138 0-138Z" fill="${TEAL}"/>
      <path d="M0-138C27-138 41-124 41-106C41-86 24-77 0-77C-24-77-41-86-41-106C-41-124-27-138 0-138Z" fill="none" ${ink(5)}/>
      <path d="M-80-17Q0-7 80-17" fill="none" stroke="#bfe8e2" stroke-width="5"/>`,
    front: `<path d="M1-76L0-6" fill="none" ${ink(4)}/><circle cx="11" cy="-58" r="4.5" fill="#f6c945" ${ink(3)}/><circle cx="12" cy="-38" r="4.5" fill="#f6c945" ${ink(3)}/>`,
  },
  scarf: {
    front: `<path d="M20-66L36-22L56-28L44-70Z" fill="${CORAL}" ${ink(5)}/><path d="M30-46L50-52M34-34L54-40" stroke="${PAPER}" stroke-width="4"/>`,
    top: `<path d="M-60-82Q0-62 60-82Q68-68 59-58Q0-38-60-58Q-68-68-60-82Z" fill="${CORAL}" ${ink(6)}/>
      <path d="M-38-73L-42-54M-14-68L-15-49M12-68L13-49M37-73L42-54" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/>`,
  },
  headphones: {
    top: `<path d="M-55-108C-60-172 62-174 58-108" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M-55-108C-60-172 62-174 58-108" fill="none" stroke="${TEAL}" stroke-width="7" stroke-linecap="round"/>
      <rect x="-73" y="-127" width="25" height="42" rx="12" fill="${CORAL}" ${ink(6)}/><rect x="49" y="-127" width="25" height="42" rx="12" fill="${CORAL}" ${ink(6)}/>`,
  },
  robot: {
    behind: `<path d="M4-150L8-184" ${ink(7)}/><circle cx="8" cy="-189" r="9" fill="${CORAL}" ${ink(6)}/>`,
    skin: `<path fill-rule="evenodd" d="M-90-190H90V10H-90ZM-30-134H32Q43-134 43-122V-90Q43-79 32-79H-30Q-41-79-41-90V-122Q-41-134-30-134Z" fill="#b9c6d8"/>
      <rect x="-41" y="-134" width="84" height="55" rx="12" fill="none" ${ink(5)}/><path d="M-80-72H80" ${ink(4)}/>
      <circle cx="-49" cy="-62" r="3" fill="${INK}"/><circle cx="47" cy="-62" r="3" fill="${INK}"/><circle cx="-54" cy="-18" r="3" fill="${INK}"/><circle cx="52" cy="-18" r="3" fill="${INK}"/>`,
    front: `<rect x="-27" y="-58" width="54" height="36" rx="6" fill="${PAPER}" ${ink(4)}/><path d="M-19-31A13 13 0 0 1 7-31Z" fill="#f6c945" ${ink(3)}/><path d="M-6-32L1-41" ${ink(3)}/>
      <circle cx="17" cy="-48" r="4" fill="${CORAL}"/><circle cx="17" cy="-34" r="4" fill="${TEAL}"/>`,
  },
};

// ---- the cat ----------------------------------------------------------------

let uid = 0;

export class Cat {
  readonly el: SVGSVGElement;
  private q: Record<string, SVGElement> = {};
  private outfit: Outfit = 'none';
  private html = { sign: null as HTMLElement | null, ball: null as HTMLElement | null };

  /** The drawing uses a 300x300 box: feet at (150, 270). */
  constructor(doc: Document = document) {
    const clip = `tokka-body-${uid++}`;
    this.el = doc.createElementNS(NS, 'svg');
    this.el.setAttribute('viewBox', '0 0 300 300');
    this.el.setAttribute('class', 'tokka');
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = `
    <defs><clipPath id="${clip}"><path data-k="clip"/></clipPath></defs>
    <ellipse data-k="shadow" cx="150" cy="272" rx="70" ry="7" fill="${INK}" opacity=".13"/>
    <g data-k="root">
      <g data-k="tailBack"></g>
      <g data-k="behind"></g>
      <g data-k="handInk"><path data-k="handInkP" fill="none" stroke="${INK}" stroke-width="33" stroke-linecap="round"/></g>
      <g data-k="ears1">
        <path d="M-48-108Q-62-146-59-180Q-56-190-47-184Q-30-171-20-154Z" fill="${INK}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/>
        <path d="M20-154Q28-170 40-182Q46-187 53-181L64-160L56-106Z" fill="${INK}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/>
      </g>
      <g data-k="feetInk"><ellipse data-k="fLi" rx="28" ry="18" fill="${INK}"/><ellipse data-k="fRi" rx="28" ry="18" fill="${INK}"/></g>
      <path data-k="outer" fill="${INK}"/>
      <g data-k="ears2">
        <path d="M-48-108Q-62-146-59-180Q-56-190-47-184Q-30-171-20-154Z" fill="${CREAM}"/><path d="M-49-140Q-54-158-51-173Q-40-165-32-152Z" fill="${CORAL}" opacity=".55"/>
        <path d="M20-154Q28-170 40-182Q46-187 53-181L64-160L56-106Z" fill="${CREAM}"/>
      </g>
      <path data-k="hand" fill="none" stroke="${CREAM}" stroke-width="20" stroke-linecap="round"/>
      <path data-k="inner" fill="${CREAM}"/>
      <g clip-path="url(#${clip})">
        <path data-k="shade" fill="#f3d9a4" opacity=".55"/>
        <g data-k="skin"></g>
        <g data-k="front"></g>
        <g data-k="face">
          <ellipse data-k="chL" cx="-33" cy="-91" rx="9" ry="5.5" fill="${CORAL}"/><ellipse data-k="chR" cx="35" cy="-91" rx="9" ry="5.5" fill="${CORAL}"/>
          <g data-k="dots"><ellipse data-k="eL" cx="-18" cy="-104" rx="6.2" ry="6.8" fill="${INK}"/><ellipse data-k="eR" cx="20" cy="-104" rx="6.2" ry="6.8" fill="${INK}"/></g>
          <path data-k="arcs" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          <path data-k="mouthO" fill="${INK}"/>
          <path data-k="mouth" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
      </g>
      <ellipse data-k="fL" rx="21" ry="11" fill="${CREAM}" stroke="${INK}" stroke-width="5"/><ellipse data-k="fR" rx="21" ry="11" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>
      <g data-k="flap"><path d="M38-181Q61-190 78-173Q91-158 86-138Q84-130 77-135Q61-149 43-159Q31-169 38-181Z" fill="${CREAM}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></g>
      <g data-k="top"></g>
      <g data-k="brows"><path data-k="bL" d="M-9 1Q0-4 9 0" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path data-k="bR" d="M-9 0Q0-4 9 1" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/></g>
      <g data-k="tailFront"></g>
      <g data-k="ballG" display="none"><circle cx="-128" cy="-60" r="61" fill="${CORAL}" ${ink(8)}/>
        <path d="M-180-84Q-130-118-84-94M-170-34Q-126-6-84-28M-150-106Q-128-60-154-14M-104-108Q-86-62-106-10" fill="none" stroke="#a93a26" stroke-width="4" stroke-linecap="round"/>
        <path d="M-96-6Q-70 8-44-2T10-1" fill="none" stroke="${CORAL}" stroke-width="5" stroke-linecap="round"/>
        <rect x="-192" y="-84" width="128" height="62" rx="9" fill="${PAPER}" ${ink(5)}/>
        <foreignObject x="-187" y="-80" width="118" height="54"><div xmlns="http://www.w3.org/1999/xhtml" class="tokka-text" data-k="ballT"></div></foreignObject></g>
      <g data-k="signG" display="none"><g transform="translate(-26 -4)"><path d="M-79-4L-81-120" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M-79-4L-81-120" stroke="#b98a5a" stroke-width="6" stroke-linecap="round"/>
        <path d="M-196-218L-24-223Q-17-222-17-216L-14-118Q-15-111-22-111L-194-106Q-201-107-201-113L-203-211Q-202-218-196-218Z" fill="${PAPER}" ${ink(8)}/>
        <foreignObject x="-194" y="-212" width="172" height="98"><div xmlns="http://www.w3.org/1999/xhtml" class="tokka-text" data-k="signT"></div></foreignObject></g></g>
      <path data-k="armInk" fill="none" stroke="${INK}" stroke-width="33" stroke-linecap="round"/>
      <path data-k="arm" fill="none" stroke="${CREAM}" stroke-width="20" stroke-linecap="round"/>
      <circle data-k="ring" fill="none" stroke="${MUSTARD}" opacity="0"/>
      <g data-k="paw">
        <g fill="${INK}"><circle cy="2" r="35"/><circle cx="-23" cy="-22" r="19.5"/><circle cy="-32" r="20.5"/><circle cx="23" cy="-22" r="19.5"/></g>
        <g fill="${MUSTARD}"><circle cy="2" r="28"/><circle cx="-22" cy="-22" r="13"/><circle cy="-31" r="14"/><circle cx="22" cy="-22" r="13"/></g>
        <path data-k="toes" d="M-11-34L-9-20M12-34L10-20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <g data-k="pads" fill="${MUSTARD_DARK}"><path d="M-15 8Q-13-9 0-9Q14-9 15 8Q14 18 0 15Q-14 18-15 8Z"/><circle cx="-23" cy="-22" r="5.5"/><circle cy="-32" r="6"/><circle cx="23" cy="-22" r="5.5"/></g>
      </g>
      <g data-k="zzz" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path data-k="z0" d="M-8-8H8L-8 8H8"/><path data-k="z1" d="M-8-8H8L-8 8H8"/><path data-k="z2" d="M-8-8H8L-8 8H8"/></g>
    </g>`;
    this.el.querySelectorAll<SVGElement>('[data-k]').forEach((e) => { this.q[e.dataset.k!] = e; });
    const tail = doc.createElementNS(NS, 'g');
    tail.innerHTML = `<path data-t="o" fill="${INK}"/><circle r="17.5" fill="${INK}"/><path data-t="i" fill="${MUSTARD}"/><circle r="10.5" fill="${MUSTARD}"/>`;
    this.q.tail = tail; this.q.tailO = tail.children[0] as SVGElement; this.q.tailI = tail.children[2] as SVGElement;
    this.q.tailBack!.append(tail);
    this.html.sign = this.q.signT as unknown as HTMLElement;
    this.html.ball = this.q.ballT as unknown as HTMLElement;
  }

  setOutfit(o: Outfit): void {
    if (o === this.outfit) return;
    this.outfit = o;
    for (const layer of ['behind', 'skin', 'front', 'top'] as const) this.q[layer]!.innerHTML = OUTFITS[o][layer] ?? '';
    const suit = o === 'robot' ? '#b9c6d8' : o === 'raincoat' ? TEAL : CREAM;
    for (const k of ['hand', 'arm']) this.q[k]!.setAttribute('stroke', suit);
    for (const k of ['fL', 'fR']) this.q[k]!.setAttribute('fill', o === 'robot' ? suit : o === 'raincoat' ? '#f6c945' : CREAM);
  }

  /** Text on the sign or the ball; null hides it. */
  setProp(which: 'sign' | 'ball', text: string | null): void {
    const g = this.q[`${which}G`]!, el = this.html[which]!;
    if (text === null) { g.setAttribute('display', 'none'); return; }
    g.removeAttribute('display');
    el.textContent = text;
    el.dataset.len = text.length > 48 ? 'long' : text.length > 22 ? 'mid' : 'short';
  }

  /** t only drives the little z's and the hand-drawn line boil. */
  draw(p: Pose, t = 0): void {
    const q = this.q, set = (k: string, a: string, v: string | number): void => q[k]!.setAttribute(a, typeof v === 'number' ? f(v) : v);
    const boil = Math.floor(t * 5) % 3;
    const skew = p.lean / 150;
    const at = (x: number, y: number): Pt => [x * p.sx - y * skew, y * p.sy];
    set('root', 'transform', `translate(${f(150 + p.x)} ${f(270 + p.y)}) rotate(${f(p.rot)})`);
    set('shadow', 'transform', `translate(${f((150 + p.x) * (1 - (1 + p.y / 160)))} 0) scale(${f(1 + p.y / 160)} 1)`);

    const body = BEAN.map(([x, y]) => at(x, y));
    const inner = closed(body);
    set('outer', 'd', closed(grow(body, (i) => 7.2 + Math.sin(i * 2.4 + 1) * 1.3 + Math.sin(i * 5 + boil * 2.1) * 0.45)));
    set('inner', 'd', inner); set('clip', 'd', inner);
    set('shade', 'd', closed([at(75, -150), at(80, 10), at(-60, 10), at(-20, -12), at(34, -22), at(47, -60), at(44, -100)]));

    const m = `matrix(${f(p.sx)} 0 ${f(-skew)} ${f(p.sy)} 0 0)`;
    // Ears and head gear keep their shape while the body squashes.
    const headShift = at(0, -146), head = `translate(${f(headShift[0])} ${f(headShift[1] + 146)}) rotate(${f(p.ear * 0.15)} 0 -140)`;
    for (const k of ['ears1', 'ears2']) set(k, 'transform', head);
    set('flap', 'transform', `${head} rotate(${f(p.ear)} 42 -172)`);
    const headGear = this.outfit === 'crown' || this.outfit === 'headphones';
    set('behind', 'transform', head); set('skin', 'transform', m);
    set('top', 'transform', headGear ? head : m);

    // The face slides around the bean; the clip hides it when Tokka turns away.
    const fx = p.look * 21, squash = 1 - Math.min(0.35, Math.abs(p.look) * 0.13), fc = at(0, -104);
    set('face', 'transform', `translate(${f(fc[0] + fx)} ${f(fc[1] + 104 + p.lookY)}) scale(${f(squash)} 1)`);
    set('front', 'transform', `${m} translate(${f(p.look * 24)} 0)`);
    const shut = p.open < 0.12, happy = p.happy > 0.5;
    set('dots', 'opacity', shut || happy ? 0 : 1);
    for (const k of ['eL', 'eR']) { set(k, 'ry', Math.max(0.8, 6.8 * p.eye * p.open)); set(k, 'rx', 6.2 * (0.5 + p.eye / 2)); }
    set('arcs', 'd', happy ? 'M-26-100Q-18-113-10-100M12-100Q20-113 28-100' : shut ? 'M-26-104Q-18-97-10-104M12-104Q20-97 28-104' : '');
    set('chL', 'opacity', p.blush * 0.6); set('chR', 'opacity', p.blush * 0.6);
    const s = p.smile * 5, o = p.mouthOpen;
    if (o > 0.12) {
      set('mouthO', 'd', `M-9-91Q1 ${f(-93 + s * 0.4)} 11-91Q${f(10 + o * 2)} ${f(-86 + o * 11)} 1 ${f(-85 + o * 12)}Q${f(-8 - o * 2)} ${f(-86 + o * 11)}-9-91Z`);
      set('mouth', 'd', '');
    } else {
      set('mouthO', 'd', '');
      set('mouth', 'd', p.smile < -0.02 ? `M-7 ${f(-87)}Q1 ${f(-91 + s)} 9-87` : `M-10 ${f(-91 - s * 0.3)}Q-5 ${f(-88 + s)} 1-91Q7 ${f(-88 + s)} 12 ${f(-91 - s * 0.3)}`);
    }
    // Eyebrows float free of the head when Tokka is shocked.
        const brow = (k: 'bL' | 'bR', x: number, up: number, a: number, hide: boolean): void => {
      set(k, 'transform', `translate(${f(fc[0] + fx + x * squash)} ${f(fc[1] - 23 + p.lookY * 0.6 - up)}) rotate(${f(a)})`);
      set(k, 'opacity', hide ? 0 : 1);
    };
    brow('bL', -19, p.browL, p.browLA, p.look > 1.6 || p.look < -1.05);
    brow('bR', 21, p.browR, p.browRA, p.look > 1.05 || p.look < -2.4);

    // Feet and the small hand.
    for (const [k, x, y] of [['fL', -27 + p.footLX, -5 + p.footLY], ['fR', 31 + p.footRX, -5 + p.footRY]] as const)
      for (const s2 of ['', 'i']) { set(k + s2, 'cx', x); set(k + s2, 'cy', y); }
    const sh = at(42, -62), hand = `M${f(sh[0])} ${f(sh[1])}L${f(p.handX)} ${f(p.handY)}`;
    set('hand', 'd', hand); set('handInkP', 'd', hand);

    // The huge right paw.
    const sr = at(-40, -64), px = p.pawX + skew * 40, py = p.pawY;
    const bend = `M${f(sr[0])} ${f(sr[1])}Q${f((sr[0] + px) / 2 - 8)} ${f((sr[1] + py) / 2 + 12)} ${f(px)} ${f(py)}`;
    set('arm', 'd', bend); set('armInk', 'd', bend);
    set('paw', 'transform', `translate(${f(px)} ${f(py)}) rotate(${f(p.pawR)}) scale(${f(p.pawS * 0.92)})`);
    set('pads', 'opacity', p.palm); set('toes', 'opacity', 1 - p.palm * 0.35);
    set('ring', 'cx', px); set('ring', 'cy', py - 6); set('ring', 'r', 40 + p.ripple * 46);
    set('ring', 'stroke-width', 9 * (1 - p.ripple)); set('ring', 'opacity', p.ripple > 0 ? 1 - p.ripple : 0);

    // The tail: a question mark that snaps into an exclamation mark.
    const layer = q[p.tailX < -30 ? 'tailFront' : 'tailBack']!;
    if (q.tail!.parentNode !== layer) layer.append(q.tail!);
    set('tailO', 'd', closed(tailShape(p.bang, 7))); set('tailI', 'd', closed(tailShape(p.bang, 0)));
    const root = at(86, -20);
    set('tail', 'transform', `translate(${f(root[0] + p.tailX + 10 * p.bang)} ${f(root[1] + p.tailY)}) rotate(${f(9 * (1 - Math.min(1, p.bang)) + p.wag)})`);

    set('zzz', 'opacity', p.zzz);
    if (p.zzz > 0) for (let i = 0; i < 3; i++) {
      const u = (t / 3.6 + i / 3) % 1;
      set(`z${i}`, 'transform', `translate(${f(-40 - u * 34 + Math.sin(u * 7) * 5)} ${f(-118 - u * 72)}) scale(${f(0.45 + u * 0.75)}) rotate(-8)`);
      set(`z${i}`, 'opacity', Math.sin(u * Math.PI));
    }
  }
}

/** Confetti as a pure function of time, so the clip renderer gets the same party. */
export function confetti(t: number, count = 64): { x: number; y: number; r: number; w: number; h: number; c: string; o: number }[] {
  const colours = [MUSTARD, CORAL, TEAL, INK, '#f6c945'];
  return Array.from({ length: count }, (_, i) => {
    const rnd = (k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const born = 0.32 + rnd(1) * 0.25 + (i % 3 === 0 ? 1.4 : 0), a = t - born;
    if (a < 0) return { x: 0, y: 0, r: 0, w: 0, h: 0, c: INK, o: 0 };
    const vx = (rnd(2) - 0.5) * 420, vy = -330 - rnd(3) * 260, drag = 1 - Math.exp(-a * 1.6);
    return {
      x: 150 + (vx * drag) / 1.6, y: 150 + (vy * drag) / 1.6 + 95 * a * a * 0.62 + 40 * a, r: rnd(4) * 360 + a * (rnd(5) - 0.5) * 900,
      w: 7 + rnd(6) * 7, h: 5 + rnd(7) * 5, c: colours[i % colours.length]!, o: Math.min(1, Math.max(0, (4 - t) / 0.6)),
    };
  });
}
