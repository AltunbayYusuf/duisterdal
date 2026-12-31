// Al het geluid wordt ter plekke gemaakt met WebAudio: geen bestanden, wel klappen en gebrul.
import { Music } from './music.js';
import { clamp, pick, rand } from './util.js';
import { looks } from '../isles/index.js';

const seq = (s, notes, step, dur, o) => notes.forEach((f, i) => s.tone(f, f, dur, { ...o, at: (o?.at || 0) + i * step }));
/** Een klok van brons: een grondtoon en een paar scheve boventonen. */
const chime = (s, f) => { for (const [k, v, d] of [[1, 0.26, 3], [2, 0.16, 2.2], [2.4, 0.13, 1.8], [3, 0.08, 1.3], [4.1, 0.05, 0.8]]) s.tone(f * k, f * k * 0.998, d, { type: 'sine', v }); s.noise(0.05, { type: 'bandpass', f: 1800, v: 0.3 }); };
const SHARP = { type: 'highpass' };
/** Tonen die altijd bij elkaar passen, voor alles van glas. */
const NOTES = [523.3, 587.3, 740, 784, 880, 1046.5, 1174.7, 1480];
/** Een helder kristal. Altijd precies op toon, anders klopt het lied niet. */
const bell = (f) => (s) => { s.k = 1; s.tone(f, f, 0.9, { type: 'triangle', v: 0.2 }); s.tone(f * 2, f * 2, 0.6, { type: 'sine', v: 0.1 }); s.tone(f * 3.01, f * 3, 0.25, { type: 'sine', v: 0.05 }); };

/** Elk geluid is een klein recept van tonen en ruis. */
const SOUNDS = {
  // Gevecht
  swing: (s) => s.noise(0.15, { type: 'bandpass', f: 800, to: 2600, q: 1.2, v: 0.3 }),
  heavy: (s) => s.noise(0.28, { type: 'bandpass', f: 260, to: 1100, q: 1, v: 0.45 }),
  hit: (s) => { s.noise(0.08, { f: 2200, to: 320, v: 0.5 }); s.tone(180, 62, 0.11, { type: 'square', v: 0.13 }); },
  crit: (s) => { s.noise(0.12, { f: 4200, to: 400, v: 0.6 }); s.tone(210, 50, 0.16, { type: 'square', v: 0.18 }); s.tone(980, 1960, 0.1, { type: 'triangle', v: 0.16 }); },
  hurt: (s) => { s.tone(170, 58, 0.22, { type: 'sawtooth', v: 0.2, lp: 1200 }); s.noise(0.12, { f: 900, to: 200, v: 0.45 }); },
  block: (s) => { s.noise(0.05, { type: 'bandpass', f: 2600, q: 2, v: 0.6 }); s.tone(430, 390, 0.2, { v: 0.08 }); s.tone(662, 610, 0.16, { v: 0.06 }); },
  parry: (s) => { s.noise(0.05, { ...SHARP, f: 5000, v: 0.5 }); for (const f of [1318, 1976, 2794]) s.tone(f, f * 0.99, 0.5, { type: 'triangle', v: 0.13 }); },
  raise: (s) => { s.noise(0.08, { f: 1000, to: 1800, v: 0.22 }); s.tone(230, 300, 0.06, { type: 'triangle', v: 0.1 }); },
  bow: (s) => { s.tone(420, 130, 0.12, { type: 'triangle', v: 0.26 }); s.noise(0.09, { type: 'bandpass', f: 2200, to: 900, v: 0.3 }); },
  draw: (s) => s.noise(0.2, { type: 'bandpass', f: 420, to: 700, q: 9, v: 0.35, a: 0.05 }),
  crossbow: (s) => { s.tone(320, 80, 0.08, { v: 0.2 }); s.noise(0.06, { ...SHARP, f: 1800, v: 0.35 }); },
  cast: (s) => { s.tone(420, 940, 0.16, { type: 'triangle', v: 0.16 }); s.noise(0.16, { type: 'bandpass', f: 1500, to: 3600, q: 2, v: 0.16 }); },
  throw: (s) => { s.noise(0.12, { type: 'bandpass', f: 1000, to: 2200, v: 0.25 }); s.tone(520, 260, 0.08, { type: 'triangle', v: 0.1 }); },
  thunk: (s) => { s.tone(240, 90, 0.08, { type: 'triangle', v: 0.26 }); s.noise(0.04, { f: 1400, v: 0.3 }); },
  thud: (s) => { s.tone(92, 34, 0.24, { type: 'sine', v: 0.6 }); s.noise(0.14, { f: 420, to: 90, v: 0.5 }); },
  boom: (s) => { s.noise(0.75, { f: 1300, to: 60, v: 0.85 }); s.tone(105, 26, 0.6, { type: 'sine', v: 0.7 }); },
  pijl: (s) => { s.noise(0.95, { type: 'bandpass', f: 1100, to: 3600, q: 7, v: 0.3, a: 0.12 }); s.tone(900, 2300, 0.9, { type: 'sine', v: 0.03 }); },
  knalvuur: (s) => { s.noise(0.6, { f: 950, to: 70, v: 0.75 }); s.tone(120, 34, 0.45, { type: 'sine', v: 0.5 }); for (let i = 0; i < 9; i++) s.noise(0.025, { ...SHARP, f: rand(3000, 7000), v: rand(0.08, 0.2), at: 0.3 + rand(0, 0.8) }); },
  whoosh: (s) => s.noise(0.36, { type: 'bandpass', f: 320, to: 1700, q: 1, v: 0.42, a: 0.08 }),
  zap: (s) => { s.tone(2000, 180, 0.16, { type: 'sawtooth', v: 0.1 }); for (let i = 0; i < 4; i++) s.noise(0.03, { ...SHARP, f: rand(2400, 5200), v: 0.35, at: i * 0.035 }); },
  ice: (s) => { for (const f of [2093, 2637, 3520]) s.tone(f, f * 0.6, 0.26, { type: 'triangle', v: 0.08, at: rand(0, 0.06) }); s.noise(0.2, { ...SHARP, f: 4200, v: 0.25 }); },
  glas: (s) => { s.noise(0.09, { ...SHARP, f: 5200, v: 0.4 }); for (let i = 0; i < 9; i++) s.tone(rand(2200, 5200), rand(1800, 4600), rand(0.08, 0.3), { type: 'triangle', v: rand(0.03, 0.09), at: i * rand(0.015, 0.05) }); },
  klank: (s) => { const f = NOTES[(Math.random() * NOTES.length) | 0]; s.tone(f, f, 1.3, { type: 'sine', v: 0.16 }); s.tone(f * 2.76, f * 2.75, 0.5, { type: 'triangle', v: 0.03 }); },
  orgel: (s) => { const f = NOTES[(Math.random() * NOTES.length) | 0] / 2; for (const [k, v] of [[1, 0.13], [2, 0.07], [3, 0.03]]) s.tone(f * k, f * k, 2.6, { type: 'sine', v, a: 0.5, vib: 4 }); s.noise(2, { type: 'bandpass', f: f * 4, q: 9, v: 0.1, a: 0.6 }); },
  schitter: (s) => { for (let i = 0; i < 6; i++) s.tone(rand(3000, 6000), rand(3000, 6000), 0.12, { type: 'sine', v: 0.05, at: i * 0.05 }); },
  flame: (s) => s.noise(0.45, { f: 1500, to: 380, v: 0.45, a: 0.06 }),
  sizzle: (s) => s.noise(0.4, { ...SHARP, f: 3600, v: 0.22 }),
  smoke: (s) => s.noise(0.7, { f: 1500, to: 180, v: 0.45, a: 0.04 }),
  thunder: (s) => { s.noise(0.16, { f: 4000, to: 600, v: 0.5 }); s.noise(2.8, { f: 520, to: 45, v: 0.9, at: 0.06 }); s.noise(1.4, { f: 260, to: 60, v: 0.6, at: 0.7, a: 0.2 }); },
  fuse: (s) => s.noise(0.55, { ...SHARP, f: 5200, v: 0.18 }),
  spikes: (s) => { s.noise(0.09, { ...SHARP, f: 4200, v: 0.35 }); s.tone(820, 1650, 0.08, { type: 'sawtooth', v: 0.07 }); },
  charge: (s) => { s.tone(98, 392, 2, { type: 'sawtooth', v: 0.09, lp: 700, a: 0.5 }); s.tone(147, 588, 2, { type: 'triangle', v: 0.1, a: 0.5 }); },
  blink: (s) => { s.tone(1300, 190, 0.18, { type: 'sine', v: 0.2 }); s.tone(260, 1600, 0.16, { type: 'triangle', v: 0.09, at: 0.05 }); },
  summon: (s) => { s.tone(98, 196, 0.7, { type: 'sawtooth', v: 0.14, lp: 700, a: 0.12 }); s.tone(147, 294, 0.7, { type: 'sawtooth', v: 0.1, lp: 700, a: 0.12 }); },
  die: (s) => { s.noise(0.28, { f: 1200, to: 120, v: 0.4 }); s.tone(230, 46, 0.26, { type: 'triangle', v: 0.2 }); },
  bossdie: (s) => { s.noise(1.9, { f: 900, to: 40, v: 0.8 }); s.tone(140, 24, 1.7, { type: 'sawtooth', v: 0.3, lp: 500 }); },
  streak: (s) => seq(s, [659, 880, 1175], 0.05, 0.12, { type: 'triangle', v: 0.13 }),
  // Wapenvaardigheden
  sikkel: (s) => { s.noise(0.42, { type: 'bandpass', f: 700, to: 4200, q: 1.6, v: 0.34, a: 0.02 }); s.tone(660, 1980, 0.3, { type: 'triangle', v: 0.12 }); s.tone(990, 1480, 0.5, { type: 'sine', v: 0.09, at: 0.05 }); },
  wiek: (s) => s.noise(0.12, { type: 'bandpass', f: 380, to: 980, q: 1.4, v: 0.3, a: 0.03 }),
  vang: (s) => { s.noise(0.05, { type: 'bandpass', f: 1900, q: 1.4, v: 0.45 }); s.tone(520, 610, 0.12, { type: 'triangle', v: 0.14 }); s.tone(150, 90, 0.09, { type: 'sine', v: 0.3 }); },
  donder: (s) => { s.noise(0.1, { f: 5200, to: 900, v: 0.7 }); s.noise(1.1, { f: 900, to: 50, v: 0.85, at: 0.03 }); s.tone(88, 28, 0.7, { type: 'sine', v: 0.6 }); for (let i = 0; i < 6; i++) s.noise(0.03, { ...SHARP, f: rand(2600, 5600), v: 0.3, at: 0.05 + i * 0.05 }); },
  ketting: (s) => { s.tone(240, 90, 0.08, { type: 'triangle', v: 0.26 }); for (let i = 0; i < 9; i++) { s.tone(rand(1700, 2600), 1500, 0.035, { v: 0.07, at: 0.03 + i * 0.045 }); s.noise(0.02, { type: 'bandpass', f: 3200, q: 3, v: 0.3, at: 0.03 + i * 0.045 }); } },
  span: (s) => { s.noise(0.75, { type: 'bandpass', f: 240, to: 760, q: 9, v: 0.6, a: 0.2 }); s.tone(110, 440, 0.8, { type: 'sawtooth', v: 0.08, lp: 1100, a: 0.3 }); s.tone(220, 880, 0.8, { type: 'triangle', v: 0.1, a: 0.4 }); },
  reuzenpijl: (s) => { s.tone(880, 90, 0.3, { type: 'triangle', v: 0.3 }); s.noise(0.5, { type: 'bandpass', f: 3200, to: 500, q: 0.8, v: 0.5 }); s.noise(0.6, { f: 1100, to: 60, v: 0.6 }); s.tone(120, 34, 0.4, { type: 'sine', v: 0.5 }); },
  opzet: (s) => { for (const at of [0, 0.09]) { s.tone(190, 80, 0.09, { type: 'triangle', v: 0.3, at }); s.noise(0.05, { f: 900, v: 0.4, at }); } for (let i = 0; i < 5; i++) s.noise(0.02, { type: 'bandpass', f: 2400, q: 4, v: 0.35, at: 0.2 + i * 0.05 }); },
  straal: (s) => { for (const [f, v] of [[98, 0.16], [147, 0.1], [294, 0.06]]) s.tone(f, f * 1.25, 2, { type: 'sawtooth', v, lp: 1300, vib: 17, a: 0.1 }); s.tone(1175, 1320, 1.9, { type: 'sine', v: 0.05, vib: 9, a: 0.15 }); s.noise(1.9, { type: 'bandpass', f: 2600, to: 3400, q: 1.6, v: 0.12, a: 0.1 }); },
  // Lopen
  step: (s) => s.step(),
  wade: (s) => s.noise(0.2, { type: 'bandpass', f: rand(500, 800), to: 1300, v: 0.26, a: 0.03 }),
  plas: (s) => { s.noise(0.1, { type: 'bandpass', f: rand(900, 1300), to: 2300, q: 1.2, v: 0.2, a: 0.012 }); s.tone(rand(700, 1000), 1500, 0.05, { type: 'sine', v: 0.05, at: 0.03 }); },
  splash: (s) => { s.noise(0.5, { type: 'bandpass', f: 1300, to: 320, q: 0.7, v: 0.65 }); s.tone(300, 90, 0.16, { type: 'sine', v: 0.2 }); },
  hoof: (s) => { s.tone(160, 62, 0.06, { type: 'triangle', v: 0.34 }); s.noise(0.03, { f: 1500, v: 0.2 }); s.tone(150, 60, 0.06, { type: 'triangle', v: 0.25, at: 0.11 }); },
  jump: (s) => { s.tone(170, 290, 0.1, { type: 'sine', v: 0.14 }); s.noise(0.07, { f: 700, v: 0.14 }); },
  land: (s) => { s.noise(0.1, { f: 480, to: 120, v: 0.45 }); s.tone(95, 44, 0.12, { type: 'sine', v: 0.35 }); },
  glide: (s) => { s.noise(0.16, { type: 'bandpass', f: 300, to: 1100, q: 1, v: 0.6 }); s.noise(0.5, { type: 'bandpass', f: 500, to: 900, q: 0.8, v: 0.3, at: 0.1, a: 0.12 }); s.tone(140, 90, 0.1, { type: 'triangle', v: 0.2 }); },
  ring: (s) => seq(s, [880, 1319, 1760], 0.055, 0.32, { type: 'triangle', v: 0.13 }),
  dash: (s) => s.noise(0.22, { type: 'bandpass', f: 500, to: 2500, q: 0.8, v: 0.42 }),
  // Spullen
  coin: (s) => { s.tone(988, 988, 0.06, { v: 0.05 }); s.tone(1319, 1319, 0.18, { v: 0.05, at: 0.06 }); },
  bag: (s) => { s.noise(0.07, { type: 'bandpass', f: 1100, to: 1900, v: 0.3 }); s.tone(330, 494, 0.09, { type: 'triangle', v: 0.12 }); },
  eat: (s) => { for (let i = 0; i < 3; i++) s.noise(0.06, { type: 'bandpass', f: rand(700, 1300), q: 2, v: 0.4, at: i * 0.12 }); },
  drink: (s) => { for (let i = 0; i < 3; i++) s.tone(230 + i * 30, 430 + i * 40, 0.09, { type: 'sine', v: 0.24, at: i * 0.13 }); },
  essence: (s) => seq(s, [1175, 1568, 2093], 0.05, 0.3, { type: 'sine', v: 0.09 }),
  equip: (s) => { s.noise(0.08, { type: 'bandpass', f: 2400, q: 2, v: 0.35 }); s.tone(620, 930, 0.08, { type: 'triangle', v: 0.13 }); },
  legend: (s) => { seq(s, [523, 659, 784, 1047, 1319, 1568], 0.08, 0.7, { type: 'triangle', v: 0.13 }); for (const f of [262, 392, 523]) s.tone(f, f, 1.4, { type: 'sawtooth', v: 0.05, lp: 1100, a: 0.2 }); s.noise(1, { ...SHARP, f: 6500, v: 0.05, a: 0.3 }); },
  key: (s) => seq(s, [1568, 2093, 1760, 2349], 0.07, 0.2, { type: 'triangle', v: 0.1 }),
  chest: (s) => { s.noise(0.3, { type: 'bandpass', f: 300, to: 560, q: 10, v: 0.5, a: 0.1 }); seq(s, [392, 523, 659, 784], 0.09, 0.32, { type: 'triangle', v: 0.14, at: 0.22 }); },
  pot: (s) => { s.noise(0.1, { ...SHARP, f: 2400, v: 0.45 }); for (let i = 0; i < 3; i++) s.tone(rand(1500, 2600), 1200, 0.05, { type: 'triangle', v: 0.1, at: i * 0.03 }); },
  crate: (s) => { s.noise(0.14, { type: 'bandpass', f: 520, to: 260, q: 1.6, v: 0.8 }); s.tone(170, 70, 0.1, { v: 0.12 }); },
  buy: (s) => { SOUNDS.coin(s); s.tone(1760, 1760, 0.2, { v: 0.04, at: 0.13 }); },
  anvil: (s) => { for (const d of [0, 0.22, 0.44]) { s.tone(1865, 1850, 0.42, { type: 'triangle', v: 0.17, at: d }); s.tone(2794, 2780, 0.3, { type: 'sine', v: 0.09, at: d }); s.noise(0.03, { ...SHARP, f: 3000, v: 0.4, at: d }); } },
  salvage: (s) => { s.noise(0.2, { type: 'bandpass', f: 1800, to: 500, q: 1.4, v: 0.5 }); for (let i = 0; i < 4; i++) s.tone(rand(900, 2200), 700, 0.07, { v: 0.05, at: i * 0.05 }); },
  enchant: (s) => { seq(s, [784, 988, 1175, 1568, 1976, 2349], 0.06, 0.45, { type: 'sine', v: 0.1 }); s.noise(0.7, { ...SHARP, f: 6000, v: 0.06, a: 0.3 }); },
  // Gebeurtenissen
  level: (s) => { seq(s, [523, 659, 784, 1047], 0.09, 0.3, { v: 0.07 }); seq(s, [262, 330, 392, 523], 0.09, 0.4, { type: 'triangle', v: 0.14 }); for (const f of [1047, 1319, 1568]) s.tone(f, f, 0.9, { type: 'triangle', v: 0.08, at: 0.38 }); },
  reward: (s) => seq(s, [523, 659, 784, 1047, 1319], 0.07, 0.35, { type: 'triangle', v: 0.13 }),
  quest: (s) => seq(s, [523, 784], 0.12, 0.3, { type: 'triangle', v: 0.16 }),
  questdone: (s) => { seq(s, [659, 784, 988, 1319], 0.1, 0.4, { type: 'triangle', v: 0.15 }); seq(s, [330, 392, 494, 659], 0.1, 0.4, { v: 0.04 }); },
  victory: (s) => { const n = [[523, 0], [523, 0.13], [523, 0.26], [698, 0.4], [880, 0.66], [784, 0.9], [1047, 1.1]]; for (const [f, at] of n) { s.tone(f, f, 0.42, { v: 0.07, at }); s.tone(f / 2, f / 2, 0.42, { type: 'triangle', v: 0.14, at }); } for (const f of [1047, 1319, 1568]) s.tone(f, f, 1.3, { type: 'triangle', v: 0.07, at: 1.15 }); },
  death: (s) => { seq(s, [330, 262, 208, 131], 0.2, 0.5, { type: 'sawtooth', v: 0.12, lp: 900 }); s.tone(65, 40, 1.6, { type: 'sine', v: 0.4 }); },
  bite: (s) => { s.noise(0.22, { type: 'bandpass', f: 1500, to: 500, q: 0.8, v: 0.5 }); seq(s, [880, 1320], 0.08, 0.14, { type: 'triangle', v: 0.2 }); },
  reel: (s) => { for (let i = 0; i < 6; i++) s.noise(0.02, { type: 'bandpass', f: 2600, q: 3, v: 0.3, at: i * 0.045 }); },
  tick: (s) => s.noise(0.018, { type: 'bandpass', f: rand(2300, 2800), q: 4, v: 0.22 }),
  snap: (s) => { s.noise(0.05, { ...SHARP, f: 3000, v: 0.6 }); s.tone(900, 180, 0.16, { type: 'triangle', v: 0.2 }); },
  pluck: (s) => { s.noise(0.09, { type: 'bandpass', f: 1800, to: 3200, v: 0.3 }); s.tone(700, 1050, 0.09, { type: 'triangle', v: 0.1, at: 0.05 }); },
  cook: (s) => { s.noise(0.9, { type: 'bandpass', f: 3800, to: 2600, q: 0.9, v: 0.3, a: 0.05 }); seq(s, [523, 659, 784], 0.1, 0.3, { type: 'triangle', v: 0.1, at: 0.35 }); },
  rune: (s) => { for (const f of [440, 660, 990]) s.tone(f, f * 1.5, 0.45, { type: 'sine', v: 0.12, a: 0.05 }); },
  shrine: (s) => { for (const f of [392, 494, 587, 784, 988]) s.tone(f, f, 1.5, { type: 'triangle', v: 0.08, a: 0.25 }); },
  heal: (s) => seq(s, [523, 659, 784], 0.07, 0.4, { type: 'sine', v: 0.14 }),
  portal: (s) => { s.noise(1, { type: 'bandpass', f: 300, to: 2400, q: 4, v: 0.5, a: 0.3 }); s.tone(196, 784, 0.9, { type: 'triangle', v: 0.15, a: 0.1, vib: 9 }); },
  gate: (s) => { s.noise(1.1, { f: 260, to: 150, v: 0.9, a: 0.1 }); s.tone(58, 42, 1.1, { type: 'sawtooth', v: 0.16, lp: 260 }); s.tone(80, 34, 0.25, { type: 'sine', v: 0.6, at: 1.05 }); },
  locked: (s) => { for (const at of [0, 0.12]) { s.tone(190, 150, 0.07, { v: 0.12, at }); s.noise(0.05, { type: 'bandpass', f: 1600, q: 3, v: 0.35, at }); } },
  nope: (s) => { s.tone(175, 165, 0.09, { v: 0.07 }); s.tone(139, 131, 0.14, { v: 0.07, at: 0.1 }); },
  talk: (s) => { const b = pick([170, 210, 260]); for (let i = 0; i < 4; i++) s.tone(b * rand(0.9, 1.3), b * rand(0.85, 1.2), 0.07, { type: 'triangle', v: 0.17, at: i * 0.085, lp: 1500 }); },
  achievement: (s) => { seq(s, [784, 988, 1175, 1568], 0.08, 0.5, { type: 'triangle', v: 0.13 }); seq(s, [392, 494, 587, 784], 0.08, 0.5, { v: 0.035 }); },
  click: (s) => s.tone(520, 780, 0.045, { type: 'triangle', v: 0.12 }),
  open: (s) => { s.noise(0.1, { type: 'bandpass', f: 900, to: 1800, v: 0.2 }); s.tone(392, 523, 0.08, { type: 'triangle', v: 0.09 }); },
  close: (s) => { s.noise(0.09, { type: 'bandpass', f: 1600, to: 800, v: 0.18 }); s.tone(440, 330, 0.07, { type: 'triangle', v: 0.08 }); },
  dig: (s) => { for (const at of [0, 0.14, 0.27]) s.noise(0.16, { f: 480, to: 140, v: 0.65, at }); },
  // Op zee
  bel: (s) => { for (const at of [0, 0.42]) { for (const [f, v] of [[1175, 0.2], [2350, 0.1], [3160, 0.06]]) s.tone(f, f * 0.998, 1.4, { type: 'triangle', v, at }); s.noise(0.03, { ...SHARP, f: 3600, v: 0.2, at }); } s.noise(3.2, { type: 'bandpass', f: 320, to: 620, q: 0.7, v: 0.5, a: 1.1, at: 0.3 }); s.noise(0.7, { type: 'bandpass', f: 240, to: 400, q: 14, v: 0.7, a: 0.2, at: 1.2 }); },
  meeuwen: (s) => { for (const [at, f] of [[0, 1500], [0.3, 1420], [0.62, 1560], [1.3, 1240], [1.55, 1190]]) s.tone(f, f * 0.7, 0.24, { type: 'triangle', v: 0.09, at, vib: 12 }); s.noise(1.6, { type: 'bandpass', f: 500, to: 260, q: 0.7, v: 0.4, a: 0.5 }); },
  kanon: (s) => { s.noise(0.08, { f: 5200, to: 1200, v: 0.8 }); s.noise(1.2, { f: 1000, to: 45, v: 0.95, at: 0.02 }); s.tone(96, 24, 0.8, { type: 'sine', v: 0.8 }); s.noise(1.6, { f: 300, to: 60, v: 0.35, at: 0.35, a: 0.2 }); },
  zang: (s) => { for (const [f, at, d] of [[587, 0, 0.9], [698, 0.55, 0.9], [880, 1.1, 1.3], [784, 1.8, 0.9]]) { s.tone(f * 0.94, f, d, { type: 'sine', v: 0.15, vib: 6, a: 0.2, at }); s.tone(f * 1.49, f * 1.5, d, { type: 'sine', v: 0.06, vib: 5, a: 0.3, at: at + 0.05 }); } },
  /** Een springzwam, een stuifzwam, en de zucht van iets heel ouds onder de grond. */
  boing: (s) => { s.tone(150, 620, 0.2, { type: 'sine', v: 0.34 }); s.tone(300, 1180, 0.16, { type: 'triangle', v: 0.1, at: 0.02 }); s.tone(620, 420, 0.3, { type: 'sine', v: 0.12, at: 0.18, vib: 18 }); s.noise(0.1, { f: 500, to: 160, v: 0.4 }); },
  poef: (s) => { s.noise(0.06, { f: 900, to: 300, v: 0.7 }); s.noise(0.9, { type: 'bandpass', f: 900, to: 260, q: 0.8, v: 0.5, a: 0.02 }); s.tone(210, 70, 0.22, { type: 'sine', v: 0.4 }); },
  zucht: (s) => { s.noise(2.2, { type: 'bandpass', f: 260, to: 120, q: 2, v: 0.8, a: 0.7 }); for (const f of [55, 82, 110]) s.tone(f, f * 0.88, 2.2, { type: 'sawtooth', v: 0.09, lp: 420, vib: 4, a: 0.5 }); },
  /** Koperstad: een tik, een gong, een straal stoom, een wekker, en een veer die opwindt of afloopt. */
  tik: (s) => { s.noise(0.02, { type: 'bandpass', f: 2600, q: 5, v: 0.6 }); s.tone(1900, 1500, 0.03, { type: 'triangle', v: 0.16 }); s.noise(0.02, { type: 'bandpass', f: 1500, q: 5, v: 0.4, at: 0.24 }); },
  gong: (s) => { for (const [f, v] of [[98, 0.42], [147, 0.2], [196, 0.18], [247, 0.13], [311, 0.09], [415, 0.05]]) s.tone(f, f * 0.992, 3.4, { type: 'sine', v }); s.noise(0.07, { f: 900, to: 200, v: 0.5 }); },
  stoom: (s) => { s.noise(0.9, { ...SHARP, f: 2600, v: 0.3, a: 0.04 }); s.noise(0.5, { type: 'bandpass', f: 700, to: 1500, q: 0.8, v: 0.4, a: 0.02 }); s.tone(120, 300, 0.2, { type: 'triangle', v: 0.16 }); },
  wekker: (s) => { for (let i = 0; i < 16; i++) { s.tone(i % 2 ? 2350 : 2090, 2200, 0.045, { type: 'triangle', v: 0.13, at: i * 0.05 }); s.noise(0.012, { ...SHARP, f: 4200, v: 0.16, at: i * 0.05 }); } },
  opwind: (s) => { for (let i = 0; i < 7; i++) { s.noise(0.02, { type: 'bandpass', f: 1500 + i * 130, q: 4, v: 0.5, at: i * 0.055 }); s.tone(300 + i * 60, 340 + i * 60, 0.03, { v: 0.05, at: i * 0.055 }); } },
  afloop: (s) => { for (let i = 0, t = 0; i < 7; i++, t += 0.05 + i * 0.022) { s.noise(0.02, { type: 'bandpass', f: 2200 - i * 190, q: 4, v: 0.45, at: t }); } s.tone(420, 140, 0.7, { type: 'triangle', v: 0.1 }); },
  fluit: (s) => { for (const f of [622, 740, 932]) { s.tone(f * 0.96, f, 0.4, { type: 'triangle', v: 0.1, a: 0.03 }); s.tone(f, f * 0.9, 1.1, { type: 'triangle', v: 0.1, a: 0.05, at: 0.55 }); } s.noise(1.6, { type: 'bandpass', f: 2400, q: 1, v: 0.16, a: 0.05 }); },
  golf: (s) => { s.noise(4.4, { f: 380, to: 1100, v: 0.8, a: 1.6 }); s.noise(3.4, { type: 'bandpass', f: 1400, to: 3000, q: 0.6, v: 0.35, a: 1.4, at: 0.9 }); s.tone(55, 41, 3.6, { type: 'sine', v: 0.4, a: 1 }); },
  // Het dorp
  klok: (s) => { for (const [f, v] of [[262, 0.3], [524, 0.16], [629, 0.12], [786, 0.08], [1048, 0.05]]) s.tone(f, f * 0.997, 2.6, { type: 'sine', v }); s.noise(0.04, { ...SHARP, f: 2200, v: 0.12 }); },
  vuurpijl: (s) => { s.noise(0.5, { type: 'bandpass', f: 900, to: 2600, q: 3, v: 0.16, a: 0.2 }); s.noise(0.5, { f: 900, to: 90, v: 0.5, at: 0.5 }); s.tone(90, 34, 0.35, { type: 'sine', v: 0.4, at: 0.5 }); for (let i = 0; i < 9; i++) s.noise(0.03, { ...SHARP, f: rand(3000, 6000), v: 0.14, at: 0.62 + i * rand(0.04, 0.08) }); },
  toon0: bell(523.3), toon1: bell(659.3), toon2: bell(784), toon3: bell(1046.5),
  gruis: (s) => { for (let i = 0; i < 7; i++) s.noise(0.03, { type: 'bandpass', f: rand(900, 2600), q: 2, v: rand(0.15, 0.4), at: i * rand(0.05, 0.09) }); },
  instort: (s) => { s.noise(1.1, { f: 900, to: 70, v: 0.9 }); s.tone(90, 28, 0.6, { type: 'sine', v: 0.6 }); for (let i = 0; i < 9; i++) s.noise(0.06, { type: 'bandpass', f: rand(300, 1400), q: 1.6, v: 0.5, at: 0.15 + i * 0.09 }); },
  draai: (s) => { s.noise(0.28, { f: 520, to: 300, v: 0.6, a: 0.04 }); s.tone(70, 60, 0.24, { type: 'sawtooth', v: 0.12, lp: 240 }); s.tone(1320, 1320, 0.3, { type: 'triangle', v: 0.06, at: 0.24 }); },
  plaat: (s) => { s.noise(0.05, { f: 700, to: 200, v: 0.5 }); s.tone(392, 588, 0.14, { type: 'triangle', v: 0.13, at: 0.02 }); },
  blad: (s) => { s.noise(0.16, { ...SHARP, f: 3200, v: 0.3, a: 0.04 }); s.noise(0.12, { ...SHARP, f: 4400, v: 0.22, at: 0.2, a: 0.03 }); },
  // Stemmen
  blub: (s) => { s.tone(150, 330, 0.09, { type: 'sine', v: 0.26 }); s.tone(120, 260, 0.1, { type: 'sine', v: 0.2, at: 0.11 }); },
  growl: (s) => s.tone(120, 74, 0.45, { type: 'sawtooth', v: 0.2, lp: 620, vib: 28, a: 0.05 }),
  gob: (s) => { s.tone(430, 300, 0.1, { v: 0.09, lp: 1500 }); s.tone(360, 540, 0.12, { v: 0.09, lp: 1500, at: 0.12 }); },
  grunt: (s) => s.tone(150, 82, 0.2, { type: 'sawtooth', v: 0.24, lp: 640 }),
  buzz: (s) => s.tone(205, 176, 0.45, { type: 'sawtooth', v: 0.09, lp: 1500, vib: 24, a: 0.06 }),
  hiss: (s) => s.noise(0.45, { ...SHARP, f: 4600, v: 0.2, a: 0.06 }),
  rattle: (s) => { for (let i = 0; i < 6; i++) s.tone(rand(900, 1500), 700, 0.022, { v: 0.12, at: i * 0.045 }); },
  creak: (s) => s.noise(0.5, { type: 'bandpass', f: 240, to: 420, q: 14, v: 0.9, a: 0.12 }),
  roar: (s) => { s.tone(120, 52, 0.95, { type: 'sawtooth', v: 0.34, lp: 760, vib: 22, a: 0.06 }); s.noise(0.85, { f: 800, to: 200, v: 0.35, a: 0.08 }); },
  ghost: (s) => s.tone(560, 370, 0.8, { type: 'sine', v: 0.14, vib: 7, a: 0.2 }),
  chant: (s) => { for (const f of [147, 220]) s.tone(f, f * 0.94, 0.5, { type: 'sawtooth', v: 0.1, lp: 620, a: 0.08 }); },
  frog: (s) => { for (const at of [0, 0.16]) s.tone(190, 128, 0.12, { v: 0.14, lp: 700, vib: 40, at }); },
  moan: (s) => s.tone(172, 104, 0.8, { type: 'sawtooth', v: 0.18, lp: 460, vib: 5, a: 0.18 }),
  cackle: (s) => { for (let i = 0; i < 5; i++) s.tone(640 - i * 45, 480 - i * 40, 0.07, { v: 0.08, lp: 2000, at: i * 0.085 }); },
  screech: (s) => s.tone(1250, 760, 0.4, { type: 'sawtooth', v: 0.12, lp: 3000, vib: 34 }),
  stone: (s) => { s.noise(0.35, { f: 330, to: 110, v: 0.8 }); s.tone(70, 44, 0.3, { type: 'sine', v: 0.4 }); },
  metal: (s) => { s.tone(740, 700, 0.18, { v: 0.07 }); s.tone(1110, 1040, 0.14, { v: 0.05 }); s.noise(0.05, { type: 'bandpass', f: 3000, v: 0.3 }); },
  neigh: (s) => { s.tone(900, 1250, 0.18, { type: 'sawtooth', v: 0.09, lp: 2400, vib: 26 }); s.tone(1200, 480, 0.6, { type: 'sawtooth', v: 0.1, lp: 2200, vib: 20, at: 0.17 }); },
  /** Het Einde: krassen, typen, knippen, nieten, en een kat zo groot als een huis. */
  potlood: (s) => { for (let i = 0; i < 5; i++) s.noise(0.2, { type: 'bandpass', f: 1500 + (i % 2) * 700, to: 1900 + (i % 2) * 500, q: 1.4, v: 0.5, a: 0.03, at: i * 0.2 }); },
  krabbel: (s) => { for (let i = 0; i < 3; i++) s.noise(0.09, { type: 'bandpass', f: rand(1700, 2600), q: 1.6, v: 0.36, a: 0.01, at: i * 0.1 }); },
  typ: (s) => { s.noise(0.03, { type: 'bandpass', f: 2300, q: 2, v: 0.9 }); s.tone(210, 120, 0.05, { type: 'square', v: 0.12, lp: 1500 }); s.noise(0.03, { type: 'bandpass', f: 1300, q: 2, v: 0.4, at: 0.06 }); },
  ping: (s) => { for (const [f, v] of [[2093, 0.2], [4186, 0.07]]) s.tone(f, f, 0.9, { type: 'sine', v }); s.noise(0.3, { type: 'bandpass', f: 900, to: 1500, q: 1, v: 0.2, at: 0.12 }); },
  scheur: (s) => { s.noise(0.5, { type: 'bandpass', f: 1100, to: 3600, q: 0.7, v: 0.7, a: 0.03 }); for (let i = 0; i < 7; i++) s.noise(0.02, { type: 'bandpass', f: rand(2000, 4000), q: 3, v: 0.4, at: i * 0.06 }); },
  knip: (s) => { for (const at of [0, 0.2]) { s.noise(0.09, { type: 'bandpass', f: 3400, to: 5200, q: 3, v: 0.5, at }); s.tone(1500, 2300, 0.05, { type: 'triangle', v: 0.12, at: at + 0.07 }); } },
  niet: (s) => { s.noise(0.04, { type: 'bandpass', f: 1700, q: 2, v: 0.9 }); s.tone(150, 80, 0.07, { type: 'square', v: 0.16, lp: 900 }); s.tone(2600, 2200, 0.05, { v: 0.07, at: 0.04 }); },
  prop: (s) => { for (let i = 0; i < 6; i++) s.noise(0.04, { type: 'bandpass', f: rand(900, 2600), q: 1.5, v: 0.4, at: i * 0.035 }); },
  slurp: (s) => { s.noise(0.5, { type: 'bandpass', f: 500, to: 1700, q: 4, v: 0.5, a: 0.12 }); s.tone(300, 90, 0.16, { type: 'sine', v: 0.24, at: 0.62 }); },
  miauw: (s) => { s.tone(300, 620, 0.3, { type: 'sawtooth', v: 0.16, lp: 1500, vib: 5, a: 0.08 }); s.tone(620, 230, 0.7, { type: 'sawtooth', v: 0.18, lp: 1300, vib: 6, a: 0.02, at: 0.28 }); },
  spin: (s) => { for (let i = 0; i < 18; i++) s.noise(0.05, { type: 'bandpass', f: 90 + (i % 9) * 5, q: 3, v: 0.8, at: i * 0.075 }); },
  /** Wolkenrijk: een wolk die niest, een schaap, een haan, een vinger tegen de lippen, een gaap, en iemand die eindelijk slaapt. */
  nies: (s) => { for (const [f, at] of [[300, 0], [360, 0.24]]) { s.noise(0.2, { type: 'bandpass', f: f * 3, to: f * 5, q: 1, v: 0.2, a: 0.14, at }); s.tone(f, f * 1.3, 0.18, { type: 'triangle', v: 0.1, a: 0.1, at }); } s.noise(0.5, { f: 3400, to: 260, v: 0.9, at: 0.52 }); s.tone(420, 90, 0.34, { type: 'sawtooth', v: 0.2, lp: 1500, at: 0.52 }); },
  beh: (s) => s.tone(rand(330, 420), 290, 0.55, { type: 'sawtooth', v: 0.12, lp: 1500, vib: 24, a: 0.05 }),
  haan: (s) => { for (const [f, to, at, d] of [[520, 620, 0, 0.12], [640, 700, 0.15, 0.12], [700, 980, 0.3, 0.34], [960, 560, 0.62, 0.4]]) { s.tone(f, to, d, { type: 'sawtooth', v: 0.1, lp: 3000, vib: 14, at }); s.tone(f * 2, to * 2, d, { type: 'triangle', v: 0.05, at }); } },
  sst: (s) => { s.noise(0.7, { ...SHARP, f: 3800, to: 5200, v: 0.42, a: 0.06 }); s.noise(0.5, { type: 'bandpass', f: 6200, q: 2, v: 0.2, a: 0.1 }); },
  geeuw: (s) => { s.tone(150, 260, 0.7, { type: 'sawtooth', v: 0.16, lp: 760, vib: 4, a: 0.3 }); s.tone(260, 92, 1.3, { type: 'sawtooth', v: 0.18, lp: 620, vib: 4, a: 0.1, at: 0.68 }); s.noise(1.8, { type: 'bandpass', f: 420, to: 260, q: 1.2, v: 0.4, a: 0.5 }); },
  snurk: (s) => { s.noise(1.3, { type: 'bandpass', f: 130, to: 210, q: 5, v: 0.9, a: 0.4 }); s.tone(58, 72, 1.2, { type: 'sawtooth', v: 0.14, lp: 260, vib: 20, a: 0.4 }); s.noise(1.2, { type: 'bandpass', f: 900, to: 480, q: 2, v: 0.16, a: 0.3, at: 1.6 }); },
  slaaplied: (s) => { for (const [f, at, d] of [[659, 0, 0.5], [659, 0.5, 0.25], [784, 0.75, 0.9], [659, 1.7, 0.5], [659, 2.2, 0.25], [784, 2.45, 0.9]]) { s.tone(f, f, d + 0.5, { type: 'sine', v: 0.18, a: 0.02, at }); s.tone(f * 3, f * 3, d * 0.6, { type: 'sine', v: 0.04, at }); } },
  /** Verdronken Rijk: drie klokken onder water, een discokwal, een ballon die opgeblazen wordt en leegloopt, een badeend, een
   *  scheidsrechtersfluitje, een stempel, een bus die stopt, een kurk die losschiet en een walvis die zingt. */
  beier0: (s) => chime(s, 131), beier1: (s) => chime(s, 196), beier2: (s) => chime(s, 262),
  disco: (s) => { for (let i = 0; i < 6; i++) { s.tone([523, 659, 784, 1047][i % 4], [523, 659, 784, 1047][i % 4], 0.12, { type: 'square', v: 0.045, lp: 2600, at: i * 0.18 }); s.noise(0.05, { f: 160, v: 0.7, at: i * 0.18 }); } },
  blaas: (s) => { s.noise(0.9, { type: 'bandpass', f: 500, to: 1500, q: 1.2, v: 0.34, a: 0.3 }); s.tone(180, 420, 0.9, { type: 'triangle', v: 0.1, a: 0.3 }); },
  ballon: (s) => { s.tone(620, 180, 1.1, { type: 'sawtooth', v: 0.1, lp: 1500, vib: 38 }); s.noise(1.1, { type: 'bandpass', f: 1600, to: 500, q: 1.4, v: 0.34 }); },
  kwaak: (s) => { s.tone(880, 1320, 0.09, { type: 'square', v: 0.06, lp: 3000 }); s.tone(1240, 760, 0.16, { type: 'square', v: 0.07, lp: 2600, at: 0.1 }); },
  fluitje: (s) => { s.tone(2350, 2420, 0.16, { type: 'square', v: 0.05, lp: 5200, vib: 46 }); s.tone(2350, 2480, 0.5, { type: 'square', v: 0.06, lp: 5200, vib: 46, at: 0.22 }); },
  stempel: (s) => { s.noise(0.09, { f: 300, v: 1.1 }); s.tone(150, 62, 0.16, { type: 'triangle', v: 0.4 }); s.noise(0.05, { ...SHARP, f: 2600, v: 0.24, at: 0.02 }); },
  halte: (s) => { s.tone(988, 988, 0.5, { type: 'sine', v: 0.16 }); s.tone(740, 740, 0.8, { type: 'sine', v: 0.16, at: 0.34 }); },
  smak: (s) => { s.noise(0.2, { f: 420, to: 120, v: 1.2 }); s.tone(120, 48, 0.24, { type: 'triangle', v: 0.5 }); s.noise(0.28, { type: 'bandpass', f: 1500, to: 600, q: 0.8, v: 0.4, at: 0.03 }); },
  kraan: (s) => { for (let i = 0; i < 5; i++) s.tone(rand(700, 900), rand(560, 640), 0.12, { type: 'square', v: 0.03, lp: 2400, at: i * 0.1 }); s.noise(3.2, { type: 'bandpass', f: 420, to: 900, q: 0.6, v: 0.9, a: 0.6, at: 0.4 }); s.noise(3, { f: 2600, v: 0.24, a: 0.5, at: 0.5 }); },
  kurk: (s) => { s.tone(140, 620, 0.12, { type: 'sine', v: 0.4 }); s.noise(0.5, { f: 900, to: 200, v: 0.7, at: 0.08 }); for (let i = 0; i < 6; i++) s.tone(rand(180, 300), rand(380, 620), 0.08, { type: 'sine', v: 0.12, at: 0.14 + i * 0.07 }); },
  walvis: (s) => { s.tone(150, 330, 1.2, { type: 'sine', v: 0.16, a: 0.3, vib: 4 }); s.tone(330, 210, 1.3, { type: 'sine', v: 0.16, a: 0.1, at: 1.1, vib: 5 }); s.tone(75, 165, 1.6, { type: 'triangle', v: 0.08, a: 0.4 }); },
  // Omgeving
  bird: (s) => { const f = rand(2300, 3600); for (let i = 0, n = 2 + ((Math.random() * 4) | 0); i < n; i++) s.tone(f * rand(0.9, 1.15), f * rand(0.8, 1.25), 0.07, { type: 'sine', v: 0.1, at: i * 0.11 }); },
  cricket: (s) => { for (let i = 0; i < 6; i++) s.tone(4200, 4100, 0.025, { type: 'sine', v: 0.06, at: i * 0.05 }); },
  owl: (s) => { s.tone(392, 370, 0.28, { type: 'sine', v: 0.13, a: 0.05 }); s.tone(392, 349, 0.5, { type: 'sine', v: 0.13, a: 0.06, at: 0.42 }); },
  howl: (s) => { s.tone(330, 494, 0.5, { type: 'triangle', v: 0.1, a: 0.15 }); s.tone(494, 392, 1.3, { type: 'triangle', v: 0.1, a: 0.05, at: 0.45, vib: 5 }); },
  drip: (s) => { const f = rand(900, 1700); s.tone(f, f * 1.7, 0.05, { type: 'sine', v: 0.14 }); },
  rumble: (s) => s.noise(1.8, { f: 120, to: 60, v: 0.9, a: 0.5 }),
  whisper: (s) => { for (let i = 0; i < 3; i++) s.noise(0.25, { type: 'bandpass', f: rand(1800, 3400), q: 5, v: 0.18, a: 0.08, at: i * 0.22 }); },
  gull: (s) => { for (let i = 0; i < 3; i++) s.tone(1500, 1050, 0.22, { type: 'triangle', v: 0.06, at: i * 0.27, vib: 12 }); },
};
/** Verhouding tussen de geluiden, bijgesteld nadat ze allemaal gemeten waren. */
const BOOST = {
  plas: 1.5, glas: 1.6, klank: 1.4, orgel: 1.2,
  swing: 2.8, hit: 3, heavy: 2.6, crit: 2.3, hurt: 2.8, block: 2.8, parry: 1.6, raise: 1.6, bow: 2.6, draw: 2, crossbow: 2.3, cast: 2.6, throw: 2.4, thunk: 2.4, die: 1.8, grunt: 2.3, gob: 1.5, whoosh: 1.6, ice: 1.6, blink: 1.7, spikes: 2.2, zap: 1.4,
  step: 2.2, jump: 1.7, land: 1.5, dash: 2.8, wade: 2, splash: 1.3, coin: 2, buy: 1.8, bag: 2.4, eat: 2.2, equip: 2.8, crate: 2.6, pot: 1.6, salvage: 2.2, key: 1.3, screech: 2.3, metal: 2.4, rattle: 1.6, creak: 1.6, buzz: 1.4, click: 2.2, open: 2.4, close: 2.4, nope: 1.6,
  sikkel: 1.6, wiek: 3, vang: 2, ketting: 1.5, straal: 0.75,
  klok: 1.5, vuurpijl: 1.6, gruis: 2.2, plaat: 2.4, draai: 1.6, toon0: 1.4, toon1: 1.4, toon2: 1.4, toon3: 1.4,
  drip: 2, whisper: 1.4, cricket: 1.4, gate: 0.55, death: 0.8, roar: 0.9, ghost: 0.6, moan: 0.75, owl: 0.6, shrine: 0.8, anvil: 0.7, howl: 0.7, frog: 0.7, hiss: 0.8, charge: 0.8,
};
/** Wat je af en toe hoort per gebied: [overdag], [’s nachts]. */
const AMBIENT = {
  weide: [['bird', 'bird', 'bird', 'gull'], ['cricket', 'cricket', 'owl']], bos: [['bird', 'bird', 'creak'], ['owl', 'cricket', 'howl']], moeras: [['frog', 'blub', 'frog'], ['frog', 'ghost', 'cricket']],
  woestijn: [['gull'], ['cricket', 'howl']], sneeuw: [['howl'], ['howl', 'owl']], vulkaan: [['rumble', 'sizzle'], ['rumble']], schaduw: [['whisper', 'ghost'], ['whisper', 'ghost', 'howl']], kerker: [['drip', 'drip', 'drip', 'whisper'], ['drip', 'drip', 'drip', 'whisper']],
  ...looks('ambient'),
};
const WIND = { weide: 0.06, bos: 0.1, moeras: 0.07, woestijn: 0.16, sneeuw: 0.26, vulkaan: 0.14, schaduw: 0.2, ...looks('wind') };
/** Klank van je voetstappen. */
const FLOOR = { weide: [620, 0.17], bos: [520, 0.19], moeras: [380, 0.24], woestijn: [900, 0.13], sneeuw: [2400, 0.12], vulkaan: [1300, 0.17], schaduw: [760, 0.16], steen: [1700, 0.16], hout: [420, 0.32], ...looks('floor') };

export class Sound {
  constructor({ volume = 0.7, music = 0.45 } = {}) {
    this.volume = volume;
    this.musicVolume = music;
    this.last = {};
    this.voices = [];
    this.place = { zone: 'weide', night: 0 };
    this.next = 4;
  }

  /** Browsers staan geluid pas toe na een klik of toets. */
  unlock() {
    if (!this.ctx) {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctx) return;
      try { this.build(new Ctx()); } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  build(ctx) {
    this.ctx = ctx;
    const out = ctx.createDynamicsCompressor();
    out.threshold.value = -16;
    out.ratio.value = 5;
    const master = ctx.createGain();
    master.gain.value = 1.9;
    // Zachte begrenzer: veel klappen tegelijk mogen nooit kraken.
    const soft = ctx.createWaveShaper(), curve = new Float32Array(1025);
    for (let i = 0; i <= 1024; i++) { const x = (i / 512 - 1) * 1.6; curve[i] = Math.tanh(x) * 0.98; }
    soft.curve = curve;
    const pre = ctx.createGain();
    pre.gain.value = 1 / 1.6;
    this.muff = ctx.createBiquadFilter(); // onder water klinkt alles dof
    this.muff.type = 'lowpass';
    this.muff.frequency.value = 20000;
    out.connect(this.muff).connect(master).connect(pre).connect(soft).connect(ctx.destination);
    const bus = (v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(out); return g; };
    this.sfx = bus(this.volume);
    this.musicBus = bus(this.musicVolume);
    // Ruis en galm
    const n = ctx.sampleRate * 2, buf = (this.white = ctx.createBuffer(1, n, ctx.sampleRate)), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2; }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.08;
    this.reverb.connect(this.wet).connect(this.sfx);
    // Doorlopende wind, regen en zee
    const loop = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.sfx); s.start(0, Math.random() * 2); return { b, g }; };
    this.wind = loop('bandpass', 420, 1.4);
    this.rain = loop('highpass', 2600, 0.3);
    this.sea = loop('lowpass', 420, 0.4);
    this.music = new Music(ctx, this.musicBus, buf);
  }

  muffle(on) { this.muff?.frequency.setTargetAtTime(on ? 1000 : 20000, this.ctx.currentTime, on ? 0.05 : 0.12); }
  setVolume(v) { this.volume = v; this.sfx?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  setMusic(v) { this.musicVolume = v; this.musicBus?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  /** Zachter als het spel op pauze staat of het tabblad niet zichtbaar is. */
  hush(on) { if (!this.ctx) return; if (on) this.ctx.suspend(); else this.ctx.resume(); }

  play(name, at) {
    const { ctx } = this, make = SOUNDS[name];
    if (!ctx || !make || this.volume <= 0 || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (this.last[name] ?? -1) < 0.045) return;
    let v = 1, pan = 0;
    if (at) {
      const d = Math.hypot(at.x, at.z);
      v = 1 / (1 + (d / 9) ** 2);
      if (v < 0.03) return;
      pan = d > 0.6 ? clamp(((at.x * Math.cos(at.yaw) - at.z * Math.sin(at.yaw)) / d) * 0.75, -1, 1) : 0;
    }
    this.voices = this.voices.filter((t) => t > now);
    if (this.voices.length > 34) return;
    this.last[name] = now;
    const g = ctx.createGain();
    g.gain.value = v * (BOOST[name] || 1);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.sfx); p.connect(this.reverb); } else { g.connect(this.sfx); g.connect(this.reverb); }
    this.out = g;
    this.k = rand(0.95, 1.06);
    make(this);
  }

  /** Eén toon die van f naar `to` glijdt. */
  tone(f, to, dur, { type = 'square', v = 0.1, at = 0, a = 0.004, lp = 0, vib = 0 } = {}) {
    const { ctx } = this, t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f * this.k, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to * this.k), t + dur);
    if (vib) { const l = ctx.createOscillator(), m = ctx.createGain(); l.frequency.value = vib; m.gain.value = f * 0.06; l.connect(m).connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let end = o;
    if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; o.connect(b); end = b; }
    end.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
    this.voices.push(t + dur);
  }

  /** Een ruisje door een filter. */
  noise(dur, { type = 'lowpass', f = 1000, to = f, q = 0.7, v = 0.3, at = 0, a = 0.003 } = {}) {
    const { ctx } = this, t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.white;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f * this.k, t);
    if (to !== f) b.frequency.exponentialRampToValueAtTime(Math.max(30, to * this.k), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b).connect(g).connect(this.out);
    s.start(t, Math.random() * 1.2);
    s.stop(t + dur + 0.02);
    this.voices.push(t + dur);
  }

  step() {
    const [f, v] = FLOOR[this.place.floor || this.place.zone] || FLOOR.weide;
    this.noise(0.07, { f: f * rand(0.8, 1.2), to: f * 0.4, v });
    this.tone(110, 60, 0.05, { type: 'sine', v: 0.09 });
  }

  /** Muziek en omgeving. place: { song, key, zone, dungeon, night, weather, sea, tension, floor } */
  update(dt, place) {
    this.place = place;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime, set = (p, v, k = 0.8) => p.setTargetAtTime(v, t, k), w = place.weather;
    const fly = place.fly || 0;
    if ((this.slow = (this.slow || 0) - dt) <= 0 || Math.abs(fly - (this.flyWas || 0)) > 0.08) {
      this.slow = 0.4;
      this.flyWas = fly;
      const indoor = !!place.dungeon || place.floor === 'hout', storm = w === 'zandstorm' || w === 'sneeuwstorm' || w === 'asregen';
      set(this.wet.gain, place.dungeon ? 0.42 : 0.07);
      set(this.wind.g.gain, indoor ? 0.03 : (WIND[place.zone] || 0.1) * (storm ? 2.6 : 1) * (0.6 + 0.5 * Math.sin(t * 0.37) + 0.3 * Math.sin(t * 0.83)) + fly * 0.5, fly ? 0.15 : 0.6);
      set(this.wind.b.frequency, (indoor ? 190 : storm ? 620 : 400) * (1 + 0.35 * Math.sin(t * 0.29)) + fly * 700, fly ? 0.15 : 0.6);
      set(this.rain.g.gain, indoor ? 0 : w === 'onweer' ? 0.13 : w === 'regen' ? 0.09 : 0, 1.5);
      set(this.sea.g.gain, indoor ? 0 : (place.sea || 0) * 0.4 * (0.65 + 0.35 * Math.sin(t * 0.9)));
    }
    if ((this.next -= dt) <= 0) {
      this.next = rand(2.5, 8);
      const list = AMBIENT[place.dungeon ? 'kerker' : place.zone][place.night > 0.5 ? 1 : 0], a = rand(0, 6.28), d = rand(6, 16);
      if (!(w === 'regen' || w === 'onweer') || place.dungeon) this.play(pick(list), { x: Math.cos(a) * d, z: Math.sin(a) * d, yaw: 0 });
    }
    if (this.musicVolume > 0) this.music.update(dt, place);
  }
}
