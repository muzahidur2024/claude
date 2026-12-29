// The 20 second story as a pure function of time: window.render(t). Uses the real cat code (window.Tokka).
(() => {
  const { Cat, pose, lerpPose, confetti, INK, CREAM, MUSTARD, CORAL, TEAL, PAPER } = window.Tokka;
  const W = innerWidth, H = innerHeight, tall = H > W;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
  const back = (t) => { const c = clamp(t) - 1; return 1 + 2.7 * c ** 3 + 1.7 * c * c; };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const bar = tall ? 96 : 76, CAT = tall ? 780 : 600, floor = bar - CAT * 0.05;

  // The story, in seconds.
  const T = { drift: 2.0, walk: 4.6, tap: 5.9, ignored: 8.6, sulk: 10.1, close: 12.7, done: 14.3, end: 18.1 };

  document.body.innerHTML = `
  <style>
    * { box-sizing: border-box } body { margin: 0; overflow: hidden; background: #7fb0b4; font-family: Grandstander; color: ${INK} }
    .abs { position: absolute } #cam { inset: 0; transform-origin: 62% 78% }
    .win { border: 7px solid ${INK}; border-radius: 26px; background: ${PAPER}; overflow: hidden }
    .head { height: 66px; background: ${CREAM}; border-bottom: 6px solid ${INK}; display: flex; align-items: center; padding: 6px 22px 0; font: 700 30px Grandstander; justify-content: space-between }
    .x { width: 34px; height: 34px; margin-top: -6px; border-radius: 50%; background: ${CORAL}; border: 5px solid ${INK} }
    .ln { height: 17px; border-radius: 9px; background: #cfd4e0; margin: 0 0 21px }
    #task { display: flex; gap: 20px; align-items: center; font: 700 40px Grandstander; margin-bottom: 34px }
    #boxy { width: 48px; height: 48px; border: 6px solid ${INK}; border-radius: 13px; display: grid; place-items: center }
    .spoon { height: 250px; border-bottom: 5px solid #ead9ad; display: flex; align-items: center; gap: 34px; padding: 0 34px; font: 700 38px/1.1 Grandstander }
    .spoon b { font: 800 74px Grandstander; color: ${MUSTARD}; width: 110px }
    #bar { left: 0; right: 0; bottom: 0; height: ${bar}px; background: ${INK}; color: ${CREAM}; display: flex; align-items: center; justify-content: space-between; padding: 6px 32px 0; font: 700 32px Grandstander }
    #bar i { display: inline-block; width: 40px; height: 40px; border-radius: 12px; margin: -6px 16px 0 0; vertical-align: middle }
    #cat { width: ${CAT}px; height: ${CAT}px; bottom: ${floor}px; left: 0; margin-left: ${-CAT / 2}px } #cat svg { width: 100%; height: 100%; overflow: visible; display: block }
    #say { padding: 26px 36px 20px; background: ${PAPER}; border: 8px solid ${INK}; border-radius: 42px 36px 46px 34px; font: 700 ${tall ? 56 : 48}px/1.12 Grandstander; max-width: ${tall ? 760 : 640}px; text-align: center; text-wrap: balance; width: max-content; transform-origin: 60% 100% }
    #say::after { content: ""; position: absolute; left: 58%; bottom: -25px; width: 34px; height: 34px; rotate: 45deg; background: ${PAPER}; border: solid ${INK}; border-width: 0 8px 8px 0; border-bottom-right-radius: 9px }
    #cap { left: 0; right: 0; top: ${tall ? 150 : 34}px; text-align: center; font: 800 ${tall ? 78 : 58}px/1.05 Grandstander; color: ${PAPER}; -webkit-text-stroke: 16px ${INK}; paint-order: stroke fill; text-wrap: balance; padding: 0 60px }
    #end { inset: 0; background: #a9d6cf; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 60px }
    #end h1 { font: 800 ${tall ? 190 : 170}px/1 Grandstander; margin: 26px 0 0 } #end p { font: 600 ${tall ? 54 : 46}px/1.2 Grandstander; margin: 14px 0 0; text-wrap: balance } #end p + p { font-size: ${tall ? 38 : 33}px; margin-top: 26px }
  </style>
  <div id="cam" class="abs">
    <svg class="abs" width="${W}" height="${H}" style="left:0;top:0"><circle cx="${W * 0.8}" cy="${H * 0.2}" r="${W * 0.11}" fill="#f6d27a"/><path d="M0 ${H * 0.72}Q${W * 0.3} ${H * 0.56} ${W * 0.55} ${H * 0.7}T${W} ${H * 0.62}V${H}H0Z" fill="#5f9a93"/><path d="M0 ${H * 0.84}Q${W * 0.4} ${H * 0.72} ${W} ${H * 0.84}V${H}H0Z" fill="#4a857f"/></svg>
    <div id="disco" class="abs" style="inset:0"></div>
    <div id="doc" class="abs win" style="left:${W * 0.07}px;top:${tall ? 400 : 150}px;width:${W * 0.7}px;height:${tall ? 700 : 560}px"><div class="head"><span>Report</span><span class="x"></span></div>
      <div style="padding:34px 38px"><div id="task"><span id="boxy"><svg id="tick" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="${TEAL}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l6 6L20 5" pathLength="1" stroke-dasharray="1"/></svg></span>Write the report</div><div id="lines"></div></div></div>
    <div id="spoons" class="abs win" style="left:${W * 0.13}px;top:${tall ? 330 : 105}px;width:${W * 0.76}px;height:${tall ? 860 : 660}px"><div class="head"><span>Top 100 spoons, ranked</span><span class="x"></span></div><div style="overflow:hidden;height:100%"><div id="feed"></div></div></div>
    <div id="bar" class="abs"><span><i style="background:${CORAL}"></i><i style="background:${MUSTARD}"></i><i style="background:${TEAL}"></i></span><span id="clock"></span></div>
    <div id="cat" class="abs"></div>
    <svg id="conf" class="abs" width="${W}" height="${H}" style="left:0;top:0"></svg>
    <svg id="cursor" class="abs" width="64" height="76" viewBox="0 0 32 38" style="left:0;top:0"><path d="M3 2L27 20L16 21.500L22 34L16 36.500L10.500 24L3 31Z" fill="#fff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/></svg>
    <div id="say" class="abs"></div>
  </div>
  <div id="cap" class="abs"></div>
  <div id="end" class="abs"><svg id="logo" width="${tall ? 380 : 330}" height="${tall ? 380 : 330}"></svg><h1>Tokka</h1><p>A tiny boss for your taskbar.</p><p>For Windows. 7 days of everything, then free or $7 once.</p></div>`.replace(/(\d)\.500/g, '$1.5');

  const $ = (id) => document.getElementById(id);
  const cat = new Cat(); $('cat').append(cat.el);
  const widths = [96, 88, 100, 72, 94, 82, 60];
  $('lines').innerHTML = widths.map((w) => `<div class="ln" data-w="${w}"></div>`).join('');
  const spoon = (c, k) => `<svg width="230" height="70" viewBox="0 0 230 70"><g transform="rotate(${k} 115 35)"><path d="M84 35H214" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M84 35H214" stroke="${c}" stroke-width="10" stroke-linecap="round"/><ellipse cx="50" cy="35" rx="42" ry="27" fill="${c}" stroke="${INK}" stroke-width="7"/><path d="M28 28Q42 18 62 22" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/></g></svg>`;
  const names = ['Soup spoon', 'The other one', 'Big spoon', 'Tiny spoon', 'Wooden legend', 'Spork (banned)', 'Grandma’s', 'Desert spoon', 'Moon spoon', 'Just a ladle'];
  $('feed').innerHTML = Array.from({ length: 26 }, (_, i) => `<div class="spoon"><b>${i + 1}</b>${spoon([MUSTARD, '#b9c6d8', TEAL, CORAL][i % 4], (i * 37) % 24 - 12)}<span>${names[i % names.length]}</span></div>`).join('');
  $('conf').innerHTML = Array.from({ length: 190 }, () => '<rect/>').join('');
  const rects = [...$('conf').children];
  $('logo').outerHTML = `<div id="logo" style="width:${tall ? 380 : 330}px">${window.LOGO_DONE}</div>`;

  /** Which animation runs when; the blend is 0.22 s, as in the app. */
  const acts = [[0, 'walk', -1], [T.tap, 'tap'], [T.ignored, 'wait'], [T.sulk, 'sulk'], [T.done, 'celebrate']];
  const poseAt = (t) => {
    let i = acts.length - 1; while (i > 0 && t < acts[i][0]) i--;
    // The party loops its jumps instead of settling down.
    const at = (k, u) => pose(acts[k][1], acts[k][1] === 'celebrate' ? (u < 2.5 ? u : 1.15 + ((u - 2.5) % 1.4)) : u, -1);
    const u = t - acts[i][0], p = at(i, u);
    return i && u < 0.22 ? lerpPose(at(i - 1, t - acts[i - 1][0]), p, ease(u / 0.22)) : p;
  };
  const says = [[T.tap + 0.25, T.ignored + 1.2, 'Hey buddy, did you complete it?'], [T.sulk + 0.7, T.close, "Fine. I'll file this under betrayal."], [T.done + 0.35, T.end + 0.4, 'WE did it. Mostly me.']];
  const caps = [[0.15, T.drift, 'You, working.'], [T.drift + 0.2, T.walk + 0.3, 'You, four minutes later.']];

  window.render = (t) => {
    // Typing, then drifting off to spoons, then back.
    const typed = seg(t, 0, T.drift) * 0.42 + seg(t, T.close + 0.35, T.done - 0.3) * 0.58;
    [...$('lines').children].forEach((l, i) => { l.style.width = `${clamp(typed * widths.length - i) * +l.dataset.w}%`; });
    const open = back(seg(t, T.drift - 0.05, T.drift + 0.3)), shut = ease(seg(t, T.close + 0.05, T.close + 0.3));
    $('spoons').style.transform = `scale(${open * (1 - shut)}) rotate(-1deg)`;
    $('spoons').style.opacity = t < T.drift - 0.05 || shut >= 1 ? 0 : 1;
    const flicks = [2.5, 3.1, 3.6, 4.2, 5.0, 7.0, 7.7, 8.9, 9.5, 10.4, 11.2];
    $('feed').style.transform = `translateY(${-flicks.reduce((s, f) => s + ease((t - f) / 0.45) * 455, 0)}px)`;
    const tick = seg(t, T.done - 0.25, T.done);
    $('tick').style.opacity = tick ? 1 : 0; $('tick').firstChild.setAttribute('stroke-dashoffset', 1 - ease(tick));
    const mins = [[0, '10:02'], [T.drift + 0.2, '10:06'], [T.walk, '10:20'], [T.sulk, '10:21'], [T.close, '10:24'], [T.done, '10:41']];
    $('clock').textContent = mins.filter((m) => t >= m[0]).pop()[1];

    // Cursor.
    const cx = W * 0.62, cy = tall ? 760 : 470, xx = W * 0.13 + W * 0.76 - 52, xy = (tall ? 330 : 105) + 40, tx = W * 0.07 + 70, ty = (tall ? 400 : 150) + 135;
    const a = ease(seg(t, T.close - 0.7, T.close - 0.1)), b = ease(seg(t, T.done - 1.1, T.done - 0.35));
    const mx = cx + (xx - cx) * a + (tx - xx) * b + Math.sin(t * 2.1) * 10, my = cy + (xy - cy) * a + (ty - xy) * b + Math.cos(t * 1.7) * 8;
    const click = Math.max(...[T.drift - 0.1, T.close, T.done - 0.3].map((c) => 1 - clamp(Math.abs(t - c) / 0.12)));
    $('cursor').style.transform = `translate(${mx}px, ${my}px) scale(${1 - click * 0.22})`;
    $('cursor').style.opacity = t > T.done + 0.3 ? 0 : 1;

    // Tokka.
    const spot = W * (tall ? 0.6 : 0.66), x = W + CAT * 0.6 + (spot - W - CAT * 0.6) * seg(t, T.walk, T.tap);
    $('cat').style.transform = `translateX(${x}px)`; $('cat').style.opacity = t < T.walk ? 0 : 1;
    cat.draw(poseAt(t < T.tap ? t - T.walk : t), t);

    const s = says.find(([p, q]) => t >= p && t < q), say = $('say');
    say.style.opacity = s ? 1 : 0;
    if (s) {
      say.textContent = s[2];
      const party = s[0] > T.done, w = say.offsetWidth;
      say.style.left = `${Math.min(W - w - 24, Math.max(24, x - w * 0.6))}px`;
      say.style.bottom = `${floor + CAT * (party ? 0.98 : 0.79)}px`;
      say.style.transform = `scale(${back(seg(t, s[0], s[0] + 0.25)) * (1 - ease(seg(t, s[1] - 0.12, s[1])))})`;
    }
    const c = caps.find(([p, q]) => t >= p && t < q);
    $('cap').textContent = c ? c[2] : ''; $('cap').style.opacity = c ? ease((t - c[0]) / 0.2) * (1 - ease((t - c[1] + 0.2) / 0.2)) : 0;

    // Wild party.
    const u = t - T.done, party = u > 0.3 ? 1 : 0, beat = Math.floor(u / 0.8);
    $('disco').style.background = party ? `repeating-conic-gradient(from ${u * 40}deg at 60% 70%, ${[CORAL, MUSTARD, TEAL][((beat % 3) + 3) % 3]} 0 15deg, ${[MUSTARD, '#f6c945', CORAL][((beat % 3) + 3) % 3]} 15deg 30deg)` : 'none';
    const wob = party * Math.sin(u * 9) * 3.5;
    $('doc').style.transform = `rotate(${wob}deg) translateY(${party * -Math.abs(Math.sin(u * 9)) * 26}px)`;
    const knock = t < T.tap || t > T.ignored ? 0 : [0.5, 1.05, 1.6].reduce((m, k) => Math.max(m, 1 - clamp(Math.abs(((t - T.tap) % 3.4) - k) / 0.1)), 0);
    const zoom = 1 + 0.1 * ease(seg(t, T.tap - 0.2, T.tap + 0.4)) * (1 - ease(seg(t, T.close - 0.2, T.close + 0.3))) + party * 0.05 * Math.abs(Math.sin(u * 9));
    $('cam').style.transform = `translate(${knock * -9}px, ${knock * 7}px) scale(${zoom})`;
    const bits = u > 0 ? [0, 0.9, 1.9].flatMap((d, k) => confetti(Math.max(0, u - d), k ? 60 : 70).map((q) => ({ ...q, x: q.x + (k - 1) * 90 }))) : [];
    rects.forEach((r, i) => {
      const q = bits[i];
      if (!q || q.o <= 0) { r.setAttribute('opacity', 0); return; }
      const g = CAT / 300, px = x - CAT / 2 + 150 * g + (q.x - 150) * g * 1.25, py = H - floor - CAT + 150 * g + (q.y - 150) * g * 1.25;
      for (const [k, v] of Object.entries({ x: -q.w * g / 2, y: -q.h * g / 2, width: q.w * g, height: q.h * g, fill: q.c, opacity: q.o, transform: `translate(${px} ${py}) rotate(${q.r})` })) r.setAttribute(k, v);
    });

    // End card.
    const e = ease(seg(t, T.end, T.end + 0.35));
    $('end').style.clipPath = `circle(${e * 80}% at 60% 72%)`;
    $('logo').style.transform = `scale(${back(seg(t, T.end + 0.25, T.end + 0.65))}) rotate(${Math.sin(t * 5) * 2.5}deg)`;
  };
})();
