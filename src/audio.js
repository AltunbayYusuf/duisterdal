// Korte retrogeluidjes, live gemaakt met WebAudio.
let ctx, muted = false;
export const unlock = () => { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); };
export const toggleMute = () => (muted = !muted);

function tone(freq, to, dur, type = 'square', vol = 0.05, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
}
const seq = (notes, step, dur, type, vol) => notes.forEach((n, i) => tone(n, n, dur, type, vol, i * step));

const SOUNDS = {
  swing: () => tone(320, 130, 0.09, 'triangle', 0.05),
  hit: () => tone(190, 70, 0.1, 'square', 0.05),
  crit: () => { tone(420, 90, 0.14, 'square', 0.07); tone(840, 300, 0.1, 'square', 0.03); },
  hurt: () => tone(130, 50, 0.2, 'sawtooth', 0.08),
  shoot: () => tone(700, 260, 0.12, 'triangle', 0.05),
  coin: () => seq([880, 1320], 0.05, 0.08, 'square', 0.025),
  loot: () => seq([520, 660, 880], 0.06, 0.12, 'triangle', 0.06),
  chest: () => seq([392, 523, 659, 784], 0.09, 0.18, 'triangle', 0.08),
  level: () => seq([523, 659, 784, 1047], 0.1, 0.25, 'square', 0.05),
  potion: () => tone(300, 900, 0.25, 'sine', 0.08),
  slam: () => tone(90, 28, 0.4, 'sawtooth', 0.12),
  forge: () => { tone(1400, 900, 0.12, 'square', 0.05); tone(1500, 950, 0.12, 'square', 0.05, 0.18); },
  dodge: () => tone(200, 420, 0.12, 'sine', 0.06),
  death: () => seq([330, 262, 208, 131], 0.16, 0.3, 'sawtooth', 0.06),
  win: () => seq([523, 523, 523, 698, 880, 1047], 0.13, 0.3, 'square', 0.05),
};
export const play = (name) => { if (ctx && !muted) SOUNDS[name](); };
