var Tokka = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// src/cat/cat.ts
	var INK = "#1d2747", CREAM = "#fff1cf", MUSTARD = "#e3a21a", MUSTARD_DARK = "#bd7c0c", CORAL = "#f0654a", TEAL = "#2f9c95", PAPER = "#fffaf0";
	var NS = "http://www.w3.org/2000/svg";
	var f = (n) => (Math.round(n * 100) / 100).toString();
	/** Smooth closed curve through points (Catmull-Rom as beziers). */
	function closed(p) {
		const n = p.length;
		let d = `M${f(p[0][0])} ${f(p[0][1])}`;
		for (let i = 0; i < n; i++) {
			const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
			d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
		}
		return `${d}Z`;
	}
	/** Push each point outwards. Uneven amounts give the wobbly thick outline. */
	function grow(p, by) {
		const n = p.length;
		return p.map((q, i) => {
			const a = p[(i - 1 + n) % n], c = p[(i + 1) % n];
			const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1;
			return [q[0] + dy / l * by(i), q[1] - dx / l * by(i)];
		});
	}
	var BEAN = [
		[-6, -164],
		[18, -161],
		[38, -148],
		[51, -126],
		[59, -98],
		[67, -69],
		[70, -41],
		[61, -17],
		[34, -9],
		[2, -10],
		[-28, -9],
		[-53, -15],
		[-60, -35],
		[-52, -57],
		[-44, -80],
		[-47, -106],
		[-46, -130],
		[-31, -153]
	];
	var HOOK = [
		[-30, -88],
		[-28, -108],
		[-10, -122],
		[13, -119],
		[28, -103],
		[26, -84],
		[10, -69],
		[1, -56],
		[0, -42],
		[0, -30]
	];
	var BAR = HOOK.map((_, i) => [0, -134 + 104 * i / (HOOK.length - 1)]);
	/** Tail stroke with round-ish ends; exclamation mark is fat on top. */
	function tailShape(bang, extra) {
		const mid = HOOK.map((h, i) => [h[0] + (BAR[i][0] - h[0]) * bang, h[1] + (BAR[i][1] - h[1]) * bang]);
		const n = mid.length, left = [], right = [];
		const b = Math.min(1, Math.max(0, bang));
		mid.forEach((q, i) => {
			const a = mid[Math.max(0, i - 1)], c = mid[Math.min(n - 1, i + 1)];
			const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1;
			const u = i / (n - 1), w = 9.5 + b * (6.5 - u * 9.5) + extra + Math.sin(i * 2.3) * .6 * (1 - b);
			left.push([q[0] + dy / l * w, q[1] - dx / l * w]);
			right.push([q[0] - dy / l * w, q[1] + dx / l * w]);
		});
		const cap = (q, r, k) => {
			const dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1;
			return [q[0] + dx / l * k, q[1] + dy / l * k];
		};
		return [
			cap(mid[0], mid[1], 8 + b * 5 + extra),
			...left,
			cap(mid[n - 1], mid[n - 2], 6 + extra),
			...right.reverse()
		];
	}
	/** The signature tail as path data, for the logo and icon. The dot sits at 0,0 with radius 10.5 (17.5 with ink). */
	var tailPath = (bang, inkWidth = 0) => closed(tailShape(bang, inkWidth));
	var ink = (w = 6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
	/** behind = behind ears and body, skin = clipped to the body under the face, front = follows the face, top = above all. */
	var OUTFITS = {
		none: {},
		tie: {
			skin: `<path d="M-70-72Q0-54 70-72V-63Q0-45-70-63Z" fill="${PAPER}" ${ink(5)}/>`,
			front: `<path d="M-6-52L-15-20L1-5L16-21L8-52Z" fill="${CORAL}" ${ink(5)}/><path d="M-11-36L10-44M-13-22L13-32" stroke="${PAPER}" stroke-width="4"/>
      <path d="M-11-65Q0-60 12-66L8-49Q0-46-7-49Z" fill="${CORAL}" ${ink(5)}/>`
		},
		crown: { top: `<g transform="translate(-3 -146) rotate(-7)"><path d="M-33 2L-39-31L-19-16L0-42L18-17L38-33L33 2Q0 10-33 2Z" fill="#f6c945" ${ink(6)}/>
      <circle cx="0" cy="-9" r="5.5" fill="${CORAL}"/><circle cx="-20" cy="-6" r="4" fill="${TEAL}"/><circle cx="20" cy="-7" r="4" fill="${TEAL}"/>
      <circle cx="-39" cy="-33" r="5" fill="${CORAL}" ${ink(4)}/><circle cx="0" cy="-44" r="5" fill="${CORAL}" ${ink(4)}/><circle cx="38" cy="-35" r="5" fill="${CORAL}" ${ink(4)}/></g>` },
		raincoat: {
			skin: `<path fill-rule="evenodd" d="M-90-190H90V10H-90ZM0-138C27-138 41-124 41-106C41-86 24-77 0-77C-24-77-41-86-41-106C-41-124-27-138 0-138Z" fill="${TEAL}"/>
      <path d="M0-138C27-138 41-124 41-106C41-86 24-77 0-77C-24-77-41-86-41-106C-41-124-27-138 0-138Z" fill="none" ${ink(5)}/>
      <path d="M-80-17Q0-7 80-17" fill="none" stroke="#bfe8e2" stroke-width="5"/>`,
			front: `<path d="M1-76L0-6" fill="none" ${ink(4)}/><circle cx="11" cy="-58" r="4.5" fill="#f6c945" ${ink(3)}/><circle cx="12" cy="-38" r="4.5" fill="#f6c945" ${ink(3)}/>`
		},
		scarf: {
			front: `<path d="M20-66L36-22L56-28L44-70Z" fill="${CORAL}" ${ink(5)}/><path d="M30-46L50-52M34-34L54-40" stroke="${PAPER}" stroke-width="4"/>`,
			top: `<path d="M-60-82Q0-62 60-82Q68-68 59-58Q0-38-60-58Q-68-68-60-82Z" fill="${CORAL}" ${ink(6)}/>
      <path d="M-38-73L-42-54M-14-68L-15-49M12-68L13-49M37-73L42-54" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/>`
		},
		headphones: { top: `<path d="M-55-108C-60-172 62-174 58-108" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M-55-108C-60-172 62-174 58-108" fill="none" stroke="${TEAL}" stroke-width="7" stroke-linecap="round"/>
      <rect x="-73" y="-127" width="25" height="42" rx="12" fill="${CORAL}" ${ink(6)}/><rect x="49" y="-127" width="25" height="42" rx="12" fill="${CORAL}" ${ink(6)}/>` },
		robot: {
			behind: `<path d="M4-150L8-184" ${ink(7)}/><circle cx="8" cy="-189" r="9" fill="${CORAL}" ${ink(6)}/>`,
			skin: `<path fill-rule="evenodd" d="M-90-190H90V10H-90ZM-30-134H32Q43-134 43-122V-90Q43-79 32-79H-30Q-41-79-41-90V-122Q-41-134-30-134Z" fill="#b9c6d8"/>
      <rect x="-41" y="-134" width="84" height="55" rx="12" fill="none" ${ink(5)}/><path d="M-80-72H80" ${ink(4)}/>
      <circle cx="-49" cy="-62" r="3" fill="${INK}"/><circle cx="47" cy="-62" r="3" fill="${INK}"/><circle cx="-54" cy="-18" r="3" fill="${INK}"/><circle cx="52" cy="-18" r="3" fill="${INK}"/>`,
			front: `<rect x="-27" y="-58" width="54" height="36" rx="6" fill="${PAPER}" ${ink(4)}/><path d="M-19-31A13 13 0 0 1 7-31Z" fill="#f6c945" ${ink(3)}/><path d="M-6-32L1-41" ${ink(3)}/>
      <circle cx="17" cy="-48" r="4" fill="${CORAL}"/><circle cx="17" cy="-34" r="4" fill="${TEAL}"/>`
		}
	};
	var uid = 0;
	var Cat = class {
		el;
		q = {};
		outfit = "none";
		html = {
			sign: null,
			ball: null
		};
		/** The drawing uses a 300x300 box: feet at (150, 270). */
		constructor(doc = document) {
			const clip = `tokka-body-${uid++}`;
			this.el = doc.createElementNS(NS, "svg");
			this.el.setAttribute("viewBox", "0 0 300 300");
			this.el.setAttribute("class", "tokka");
			this.el.setAttribute("aria-hidden", "true");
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
			this.el.querySelectorAll("[data-k]").forEach((e) => {
				this.q[e.dataset.k] = e;
			});
			const tail = doc.createElementNS(NS, "g");
			tail.innerHTML = `<path data-t="o" fill="${INK}"/><circle r="17.5" fill="${INK}"/><path data-t="i" fill="${MUSTARD}"/><circle r="10.5" fill="${MUSTARD}"/>`;
			this.q.tail = tail;
			this.q.tailO = tail.children[0];
			this.q.tailI = tail.children[2];
			this.q.tailBack.append(tail);
			this.html.sign = this.q.signT;
			this.html.ball = this.q.ballT;
		}
		setOutfit(o) {
			if (o === this.outfit) return;
			this.outfit = o;
			for (const layer of [
				"behind",
				"skin",
				"front",
				"top"
			]) this.q[layer].innerHTML = OUTFITS[o][layer] ?? "";
			const suit = o === "robot" ? "#b9c6d8" : o === "raincoat" ? TEAL : CREAM;
			for (const k of ["hand", "arm"]) this.q[k].setAttribute("stroke", suit);
			for (const k of ["fL", "fR"]) this.q[k].setAttribute("fill", o === "robot" ? suit : o === "raincoat" ? "#f6c945" : CREAM);
		}
		/** Text on the sign or the ball; null hides it. */
		setProp(which, text) {
			const g = this.q[`${which}G`], el = this.html[which];
			if (text === null) {
				g.setAttribute("display", "none");
				return;
			}
			g.removeAttribute("display");
			el.textContent = text;
			el.dataset.len = text.length > 48 ? "long" : text.length > 22 ? "mid" : "short";
		}
		/** t only drives the little z's and the hand-drawn line boil. */
		draw(p, t = 0) {
			const q = this.q, set = (k, a, v) => q[k].setAttribute(a, typeof v === "number" ? f(v) : v);
			const boil = Math.floor(t * 5) % 3;
			const skew = p.lean / 150;
			const at = (x, y) => [x * p.sx - y * skew, y * p.sy];
			set("root", "transform", `translate(${f(150 + p.x)} ${f(270 + p.y)}) rotate(${f(p.rot)})`);
			set("shadow", "transform", `translate(${f((150 + p.x) * (1 - (1 + p.y / 160)))} 0) scale(${f(1 + p.y / 160)} 1)`);
			const body = BEAN.map(([x, y]) => at(x, y));
			const inner = closed(body);
			set("outer", "d", closed(grow(body, (i) => 7.2 + Math.sin(i * 2.4 + 1) * 1.3 + Math.sin(i * 5 + boil * 2.1) * .45)));
			set("inner", "d", inner);
			set("clip", "d", inner);
			set("shade", "d", closed([
				at(75, -150),
				at(80, 10),
				at(-60, 10),
				at(-20, -12),
				at(34, -22),
				at(47, -60),
				at(44, -100)
			]));
			const m = `matrix(${f(p.sx)} 0 ${f(-skew)} ${f(p.sy)} 0 0)`;
			const headShift = at(0, -146), head = `translate(${f(headShift[0])} ${f(headShift[1] + 146)}) rotate(${f(p.ear * .15)} 0 -140)`;
			for (const k of ["ears1", "ears2"]) set(k, "transform", head);
			set("flap", "transform", `${head} rotate(${f(p.ear)} 42 -172)`);
			const headGear = this.outfit === "crown" || this.outfit === "headphones";
			set("behind", "transform", head);
			set("skin", "transform", m);
			set("top", "transform", headGear ? head : m);
			const fx = p.look * 21, squash = 1 - Math.min(.35, Math.abs(p.look) * .13), fc = at(0, -104);
			set("face", "transform", `translate(${f(fc[0] + fx)} ${f(fc[1] + 104 + p.lookY)}) scale(${f(squash)} 1)`);
			set("front", "transform", `${m} translate(${f(p.look * 24)} 0)`);
			const shut = p.open < .12, happy = p.happy > .5;
			set("dots", "opacity", shut || happy ? 0 : 1);
			for (const k of ["eL", "eR"]) {
				set(k, "ry", Math.max(.8, 6.8 * p.eye * p.open));
				set(k, "rx", 6.2 * (.5 + p.eye / 2));
			}
			set("arcs", "d", happy ? "M-26-100Q-18-113-10-100M12-100Q20-113 28-100" : shut ? "M-26-104Q-18-97-10-104M12-104Q20-97 28-104" : "");
			set("chL", "opacity", p.blush * .6);
			set("chR", "opacity", p.blush * .6);
			const s = p.smile * 5, o = p.mouthOpen;
			if (o > .12) {
				set("mouthO", "d", `M-9-91Q1 ${f(-93 + s * .4)} 11-91Q${f(10 + o * 2)} ${f(-86 + o * 11)} 1 ${f(-85 + o * 12)}Q${f(-8 - o * 2)} ${f(-86 + o * 11)}-9-91Z`);
				set("mouth", "d", "");
			} else {
				set("mouthO", "d", "");
				set("mouth", "d", p.smile < -.02 ? `M-7 ${f(-87)}Q1 ${f(-91 + s)} 9-87` : `M-10 ${f(-91 - s * .3)}Q-5 ${f(-88 + s)} 1-91Q7 ${f(-88 + s)} 12 ${f(-91 - s * .3)}`);
			}
			const brow = (k, x, up, a, hide) => {
				set(k, "transform", `translate(${f(fc[0] + fx + x * squash)} ${f(fc[1] - 23 + p.lookY * .6 - up)}) rotate(${f(a)})`);
				set(k, "opacity", hide ? 0 : 1);
			};
			brow("bL", -19, p.browL, p.browLA, p.look > 1.6 || p.look < -1.05);
			brow("bR", 21, p.browR, p.browRA, p.look > 1.05 || p.look < -2.4);
			for (const [k, x, y] of [[
				"fL",
				-27 + p.footLX,
				-5 + p.footLY
			], [
				"fR",
				31 + p.footRX,
				-5 + p.footRY
			]]) for (const s2 of ["", "i"]) {
				set(k + s2, "cx", x);
				set(k + s2, "cy", y);
			}
			const sh = at(42, -62), hand = `M${f(sh[0])} ${f(sh[1])}L${f(p.handX)} ${f(p.handY)}`;
			set("hand", "d", hand);
			set("handInkP", "d", hand);
			const sr = at(-40, -64), px = p.pawX + skew * 40, py = p.pawY;
			const bend = `M${f(sr[0])} ${f(sr[1])}Q${f((sr[0] + px) / 2 - 8)} ${f((sr[1] + py) / 2 + 12)} ${f(px)} ${f(py)}`;
			set("arm", "d", bend);
			set("armInk", "d", bend);
			set("paw", "transform", `translate(${f(px)} ${f(py)}) rotate(${f(p.pawR)}) scale(${f(p.pawS * .92)})`);
			set("pads", "opacity", p.palm);
			set("toes", "opacity", 1 - p.palm * .35);
			set("ring", "cx", px);
			set("ring", "cy", py - 6);
			set("ring", "r", 40 + p.ripple * 46);
			set("ring", "stroke-width", 9 * (1 - p.ripple));
			set("ring", "opacity", p.ripple > 0 ? 1 - p.ripple : 0);
			const layer = q[p.tailX < -30 ? "tailFront" : "tailBack"];
			if (q.tail.parentNode !== layer) layer.append(q.tail);
			set("tailO", "d", closed(tailShape(p.bang, 7)));
			set("tailI", "d", closed(tailShape(p.bang, 0)));
			const root = at(86, -20);
			set("tail", "transform", `translate(${f(root[0] + p.tailX + 10 * p.bang)} ${f(root[1] + p.tailY)}) rotate(${f(9 * (1 - Math.min(1, p.bang)) + p.wag)})`);
			set("zzz", "opacity", p.zzz);
			if (p.zzz > 0) for (let i = 0; i < 3; i++) {
				const u = (t / 3.6 + i / 3) % 1;
				set(`z${i}`, "transform", `translate(${f(-40 - u * 34 + Math.sin(u * 7) * 5)} ${f(-118 - u * 72)}) scale(${f(.45 + u * .75)}) rotate(-8)`);
				set(`z${i}`, "opacity", Math.sin(u * Math.PI));
			}
		}
	};
	/** Confetti as a pure function of time, so the clip renderer gets the same party. */
	function confetti(t, count = 64) {
		const colours = [
			MUSTARD,
			CORAL,
			TEAL,
			INK,
			"#f6c945"
		];
		return Array.from({ length: count }, (_, i) => {
			const rnd = (k) => {
				const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
				return v - Math.floor(v);
			};
			const a = t - (.32 + rnd(1) * .25 + (i % 3 === 0 ? 1.4 : 0));
			if (a < 0) return {
				x: 0,
				y: 0,
				r: 0,
				w: 0,
				h: 0,
				c: INK,
				o: 0
			};
			const vx = (rnd(2) - .5) * 420, vy = -330 - rnd(3) * 260, drag = 1 - Math.exp(-a * 1.6);
			return {
				x: 150 + vx * drag / 1.6,
				y: 150 + vy * drag / 1.6 + 95 * a * a * .62 + 40 * a,
				r: rnd(4) * 360 + a * (rnd(5) - .5) * 900,
				w: 7 + rnd(6) * 7,
				h: 5 + rnd(7) * 5,
				c: colours[i % colours.length],
				o: Math.min(1, Math.max(0, (4 - t) / .6))
			};
		});
	}
	// src/cat/pose.ts
	var ANIMS = [
		"idle",
		"walk",
		"sit",
		"nap",
		"tap",
		"wait",
		"nod",
		"listen",
		"sulk",
		"celebrate",
		"poked",
		"dragged",
		"chase",
		"sign",
		"ball"
	];
	var BASE = {
		x: 0,
		y: 0,
		rot: 0,
		sx: 1,
		sy: 1,
		lean: 0,
		/** Face direction: 0 front, -1/1 to the sides, beyond ±1.6 the face is out of sight (we see its back). */
		look: 0,
		lookY: 0,
		open: 1,
		happy: 0,
		eye: 1,
		browL: 0,
		browR: 0,
		browLA: 0,
		browRA: 0,
		mouthOpen: 0,
		smile: .4,
		pawX: -80,
		pawY: -38,
		pawS: 1,
		pawR: -140,
		palm: 0,
		handX: 60,
		handY: -42,
		footLX: 0,
		footLY: 0,
		footRX: 0,
		footRY: 0,
		/** 0 = question mark, 1 = exclamation mark. */
		bang: 0,
		wag: 0,
		tailX: 0,
		tailY: 0,
		ear: 0,
		zzz: 0,
		ripple: 0,
		blush: .55
	};
	var P = (o) => ({
		...BASE,
		...o
	});
	var { sin, cos, PI, max, min, abs, floor } = Math;
	var TAU = PI * 2;
	var clamp = (v, a = 0, b = 1) => min(b, max(a, v));
	var ease = (t) => {
		const c = clamp(t);
		return c * c * (3 - 2 * c);
	};
	var easeOutBack = (t) => {
		const c = clamp(t) - 1;
		return 1 + 3.6 * c ** 3 + 2.6 * c * c;
	};
	/** 0 -> 1 -> 0 hump between a and b. */
	var hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI);
	/** Rises over [a, a+r], falls over [b-r, b]. */
	var hold = (t, a, b, r = .2) => ease((t - a) / r) * (1 - ease((t - b + r) / r));
	function lerpPose(a, b, k) {
		const out = { ...a };
		for (const key of Object.keys(out)) out[key] = a[key] + (b[key] - a[key]) * k;
		return out;
	}
	/** 1 = eyes open. A quick double-speed blink every few seconds. */
	function blink(t) {
		const c = t % 4.3;
		return 1 - hump(c, 2.9, 3.06) - (floor(t / 4.3) % 3 === 1 ? hump(c, 3.2, 3.34) : 0);
	}
	/** Seconds a one-shot animation lasts; loops are missing here. */
	var LENGTH = {
		nod: 1.5,
		celebrate: 4,
		poked: .75
	};
	function pose(anim, t, dir = -1) {
		const breath = sin(t * TAU / 3.4);
		switch (anim) {
			case "idle": {
				const g = t % 9;
				const look = hold(g, 2, 3.6, .35) * -.55 + hold(g, 5, 6.8, .35) * .6;
				return P({
					sy: 1 + breath * .012,
					sx: 1 - breath * .008,
					open: blink(t),
					look,
					lookY: abs(look) * -2,
					wag: sin(t * 1.5) * 5,
					browR: hold(g, 5, 6.8) * 6,
					pawY: -38 + breath,
					ear: hump(t % 5.1, 1, 1.25) * 10
				});
			}
			case "sit": return P({
				sy: .94 + breath * .012,
				sx: 1.04 - breath * .008,
				open: blink(t),
				footLX: -7,
				footRX: 7,
				footLY: 2,
				footRY: 2,
				wag: sin(t * 1.1) * 4,
				pawX: -74,
				pawY: -36,
				handX: 54,
				handY: -34,
				ear: hump(t % 6.3, 2, 2.25) * 10,
				look: hold(t % 11, 6, 8, .4) * -.4
			});
			case "nap": return P({
				sy: .66 + breath * .022,
				sx: 1.17 - breath * .012,
				open: 0,
				lookY: 8,
				look: -.12,
				rot: -2,
				browL: -3,
				browR: -3,
				browLA: -10,
				browRA: 10,
				pawX: -64,
				pawY: -30,
				pawR: -100,
				handX: 62,
				handY: -20,
				footLX: -10,
				footRX: 10,
				wag: 14 + breath * 3,
				tailX: -8,
				zzz: 1,
				smile: .7,
				ear: 4 + breath * 2
			});
			case "walk":
			case "chase": {
				const fast = anim === "chase", w = t * TAU * (fast ? 2.6 : 1.55), s = sin(w), c = cos(w);
				const step = fast ? 17 : 12;
				return P({
					y: -abs(s) * (fast ? 11 : 6),
					rot: s * (fast ? 5 : 4) + dir * (fast ? 7 : 2),
					lean: dir * (fast ? 12 : 5),
					sy: 1 + abs(s) * .03,
					look: dir * .75,
					footLX: s * step,
					footLY: -max(0, c) * 12,
					footRX: -s * step,
					footRY: -max(0, -c) * 12,
					pawX: fast ? dir * 88 + (dir > 0 ? 6 : 0) : -76 + s * 10,
					pawY: fast ? -64 + c * 8 : -34 - abs(c) * 8,
					pawR: fast ? dir * 80 : -140 + s * 14,
					handX: 60 - s * 8,
					handY: -44 - abs(s) * 4,
					wag: -dir * 10 + c * 7,
					open: blink(t),
					eye: fast ? 1.25 : 1,
					browL: fast ? 6 : 2,
					browR: fast ? 6 : 2,
					browLA: fast ? 8 : 14,
					browRA: fast ? -8 : -14,
					mouthOpen: fast ? .5 : 0,
					smile: .5
				});
			}
			case "tap": {
				const c = t % 3.4;
				const up = hold(c, 0, 2.3, .28);
				const hit = [
					.5,
					1.05,
					1.6
				].reduce((m, a) => max(m, hump(c, a - .16, a + .2)), 0);
				const ring = [
					.5,
					1.05,
					1.6
				].reduce((m, a) => c >= a && c < a + .45 ? (c - a) / .45 : m, 0);
				return P({
					pawX: -80 - up * 8,
					pawY: -38 - up * 28 + hit * 2,
					pawS: 1 + up * .2 + hit * .42,
					pawR: -140 + up * 140,
					palm: clamp(up * 2 - .6),
					lean: up * 4 - hit * 6,
					sy: 1 - hit * .035 + breath * .008,
					ripple: ring,
					look: -.18 * up,
					open: blink(t + 1),
					browL: 5 * up,
					browR: 2 + hold(c, 2.2, 3.3) * 9,
					browLA: 12,
					browRA: -12,
					wag: sin(t * 3) * 6,
					smile: .1,
					eye: 1.05
				});
			}
			case "wait": return P({
				footRY: -(max(0, sin(t * TAU * 1.6)) * (t % 4 < 2.6 ? 1 : 0)) * 7,
				pawX: -88,
				pawY: -84 + breath * 2,
				pawR: -6 + sin(t * 1.7) * 4,
				palm: 1,
				pawS: 1.12,
				look: hold(t % 7, 3.6, 5.2, .3) * .7,
				browR: 8 + sin(t * 2) * 2,
				browRA: -10,
				browLA: 8,
				open: blink(t),
				smile: -.05,
				wag: sin(t * 4.2) * 9,
				handX: 57,
				handY: -52,
				sy: 1 + breath * .01
			});
			case "nod": {
				const n = hump(t, .1, .5) + hump(t, .55, .95);
				return P({
					lookY: n * 13,
					sy: 1 - n * .055,
					sx: 1 + n * .03,
					happy: ease(t / .2),
					smile: 1,
					pawX: -84,
					pawY: -58,
					pawR: -8,
					palm: 1,
					wag: sin(t * 7) * 6,
					browL: 3,
					browR: 3
				});
			}
			case "listen": return P({
				rot: 5,
				look: -.25,
				open: blink(t),
				eye: 1.1,
				browL: 5,
				browR: 5,
				browLA: -14,
				browRA: 14,
				smile: .7,
				wag: sin(t * 1.3) * 5,
				sy: .97 + breath * .01,
				pawX: -66,
				pawY: -40,
				pawR: -60,
				blush: .8
			});
			case "sulk": {
				const turn = ease(t / .55), c = max(0, t - 2.2) % 5.5;
				const peek = t > 2.2 ? hold(c, .6, 2.2, .3) : 0;
				return P({
					look: t < 1.5 ? turn * 4.2 : -4.2 + peek * 2.45,
					sy: .95 + sin(t * 1.4) * .014,
					sx: 1.03,
					lean: peek * -7,
					lookY: 3,
					browL: -5,
					browR: -5 + peek * 4,
					browLA: 16,
					browRA: -16,
					smile: -.7,
					eye: 1,
					pawX: -76,
					pawY: -42,
					pawR: -160,
					handX: 58,
					handY: -36,
					tailX: -turn * 74,
					tailY: 0,
					wag: sin(t * 5) * (t % 4 < 1.2 ? 11 : 3),
					footLX: -4,
					footRX: 4,
					open: blink(t),
					ear: -5,
					blush: .3
				});
			}
			case "celebrate": {
				const jump = max(hump(t, .35, .95), hump(t, 1.15, 1.75) * .8, hump(t, 1.95, 2.55), hump(t, 2.7, 3.2) * .55);
				const crouch = hump(t, 0, .36) + .6 * (hump(t, .93, 1.17) + hump(t, 1.73, 1.97) + hump(t, 2.53, 2.72) + hump(t, 3.18, 3.5));
				const end = ease((t - 3.45) / .4);
				const s = sin(t * TAU * 1.25);
				return P({
					y: -jump * 52,
					sy: 1 + jump * .1 - crouch * .16,
					sx: 1 - jump * .06 + crouch * .11,
					rot: s * 7 * (1 - end),
					happy: ease((t - .2) / .15),
					mouthOpen: 1 - end * .6,
					smile: 1,
					blush: 1,
					pawX: -76 - jump * 6,
					pawY: -38 - ease(t / .4) * (98 + jump * 14) + end * 40,
					pawR: -140 + ease(t / .4) * 140 + s * 14,
					pawS: 1.1,
					palm: ease(t / .3),
					handX: 66,
					handY: -42 - ease(t / .4) * 62 + end * 34,
					footLX: -jump * 9,
					footRX: jump * 9,
					footLY: jump * 4,
					footRY: jump * 4,
					bang: easeOutBack((t - .3) / .3),
					wag: s * -5,
					tailY: -jump * 6,
					browL: 9,
					browR: 9
				});
			}
			case "poked": {
				const k = Math.exp(-t * 5), j = sin(t * 34) * k;
				return P({
					sx: 1 + j * .13,
					sy: 1 - j * .12,
					rot: sin(t * 22) * k * 6,
					eye: 1 + k * .55,
					browL: 5 + k * 20,
					browR: 5 + k * 20,
					mouthOpen: k,
					smile: .2,
					pawY: -38 - k * 24,
					pawX: -86,
					handY: -42 - k * 26,
					wag: j * 26,
					ear: j * 22
				});
			}
			case "dragged": {
				const s = sin(t * 5.2);
				return P({
					sy: 1.13,
					sx: .9,
					rot: s * 5,
					y: -8,
					footLX: 10 + s * 7,
					footRX: -10 + s * 7,
					footLY: 12 + s * 3,
					footRY: 12 - s * 3,
					pawX: -88,
					pawY: -78 + sin(t * 11) * 9,
					pawR: -40 + sin(t * 11) * 16,
					palm: 1,
					handX: 72,
					handY: -76 - sin(t * 11) * 8,
					eye: 1.4,
					browL: 13,
					browR: 13,
					browLA: -12,
					browRA: 12,
					mouthOpen: .7,
					smile: -.2,
					wag: -s * 18,
					ear: s * 8
				});
			}
			case "sign": return P({
				pawX: -106,
				pawY: -58 + breath * 1.5,
				pawR: 0,
				sy: 1 + breath * .012,
				open: blink(t),
				look: hold(t % 6, 2.5, 4.5, .3) * -.6,
				browL: 6,
				browR: 6,
				browLA: 6,
				browRA: -6,
				smile: .8,
				wag: sin(t * 1.6) * 6
			});
			case "ball": return P({
				pawX: -104,
				pawY: -124 + breath * 2,
				pawR: -20,
				look: -.6,
				lookY: 3,
				open: blink(t),
				browL: 9,
				browR: 4,
				browLA: -8,
				smile: .2,
				wag: sin(t * 1.6) * 6,
				sy: .98 + breath * .01,
				lean: -3
			});
		}
	}
	exports.ANIMS = ANIMS;
	exports.CORAL = CORAL;
	exports.CREAM = CREAM;
	exports.Cat = Cat;
	exports.INK = INK;
	exports.LENGTH = LENGTH;
	exports.MUSTARD = MUSTARD;
	exports.PAPER = PAPER;
	exports.TEAL = TEAL;
	exports.confetti = confetti;
	exports.lerpPose = lerpPose;
	exports.pose = pose;
	exports.tailPath = tailPath;
	return exports;
})({});
