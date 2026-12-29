// Tiny synthesised sounds. Off unless the user turns them on.
let ctx: AudioContext | null = null;

function blip(freq: number, to: number, at: number, len: number, type: OscillatorType, vol: number): void {
  const c = ctx!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02);
}

export function play(kind: 'tap' | 'party' | 'poke' | 'sign'): void {
  try { ctx ??= new AudioContext(); } catch { return; }
  void ctx.resume();
  if (kind === 'tap') [0.5, 1.05, 1.6].forEach((t) => blip(210, 120, t, 0.09, 'sine', 0.16));
  else if (kind === 'poke') blip(420, 760, 0, 0.12, 'triangle', 0.09);
  else if (kind === 'sign') { blip(520, 520, 0, 0.14, 'triangle', 0.08); blip(690, 690, 0.15, 0.2, 'triangle', 0.08); }
  else [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.3 + i * 0.09, 0.22, 'triangle', 0.1));
  setTimeout(() => { if (ctx?.state === 'running') void ctx.suspend(); }, 3000);
}
