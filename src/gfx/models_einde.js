// De bewoners van Het Einde: propjes, een schaar op gympen, een nietmachine die bijt, een schets die zichzelf overtekent,
// een kat zo groot als een huis, en De Punt, die overal achter wil staan.
import { T } from './textures.js';
import { shade } from './build.js';
import { letters } from './letters.js';
import { clamp, lerp } from '../core/util.js';

const { abs, cos, floor, max, min, sin, PI } = Math, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Uithalen en toeslaan: van 0 naar -1 (achteruit) naar 1 (vooruit) en weer terug. */
const lunge = (k) => (k > 0 ? (k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.14)) * (1 - ease((k - 0.8) / 0.2))) : 0);
const W = '#ffffff', D = '#1c1a2c', INK = '#1c1a2c', PAPER = '#fffaf0', STEEL = '#c8d4e0', GOLD = '#ffc81e', PINK = '#ff9ab8', BLUE = '#8fb4e4';
/** Links en rechts hetzelfde. f mag één blokje geven of een lijst. */
const both = (f) => [-1, 1].flatMap((k) => { const q = f(k); return Array.isArray(q[0]) ? q : [q]; });
const size = (r, h, w, eye, o = {}) => Object.assign(r, { height: h * r.scale, radius: w * r.scale, eye: eye * r.scale, headBox: { y0: eye * 0.8 * r.scale, r: w * 0.7 * r.scale }, ...o });
const eyes = (x, y, z, s = 1, c = D) => both((k) => [[0.18 * s, 0.22 * s, 0.05, k * x, y, z, W, T.PLAIN, { glow: 0.4 }], [0.08 * s, 0.11 * s, 0.05, k * x * 0.86, y - 0.01, z + 0.02, c, T.PLAIN]]);
/** Een bol uit gedraaide plakken. */
export const ball = (R, c, x = 0, y = 0, z = 0, t = T.PLAIN, o = {}, n = 7) => Array.from({ length: n }, (_, i) => { const h = (2 * R) / n, q = -R + h * (i + 0.5), w = Math.sqrt(R * R - q * q) * 1.84; return [0, PI / 4].map((a) => [w * 0.95, h + 0.005, w * 0.95, x, y + q, z, c, t, { ...o, r: [0, a, 0] }]); }).flat();
/** Een lijn van a naar b. */
const line = ([x0, y0, z0], [x1, y1, z1], w, c = INK, t = T.PLAIN) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1e-3; return [w, l + w * 0.5, w, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c, t, { r: [Math.atan2(dz, dy), 0, -Math.asin(dx / l)] }]; };
/** Een getekende kring van n lijntjes. */
const loop = (rx, ry, x, y, z, w, n = 10, from = 0, to = 2 * PI) => Array.from({ length: n }, (_, i) => { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1.06)) / n; return line([x + sin(a) * rx, y + cos(a) * ry, z], [x + sin(b) * rx, y + cos(b) * ry, z], w); });

/** Een prop papier die rolt. r.flat = hoe ver hij uitgevouwen is, van 0 tot 1. */
export function propje(r, m) {
  const c = m.skin, q = m.cloth, b = r.joint('ball', 0, 0.62, 0, Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, u = 1 - ((i + 0.5) / 13) * 2, s = Math.sqrt(1 - u * u); return [0.56 + (i % 3) * 0.1, 0.5, 0.56 - (i % 2) * 0.1, cos(a) * s * 0.26, u * 0.27, sin(a) * s * 0.26, i % 3 ? c : q, T.PAPER, { r: [a, a * 1.7, u * 2] }]; }).concat([[0.3, 0.03, 0.03, 0.1, 0.47, 0.1, BLUE], [0.24, 0.03, 0.03, -0.1, -0.46, 0.12, BLUE], [0.03, 0.26, 0.03, 0.46, 0.08, 0.1, BLUE]]));
  r.joint('face', 0, 0.68, 0.42, [[0.62, 0.3, 0.1, 0, 0, 0, shade(q, 0.55), T.PLAIN], [0.7, 0.12, 0.2, 0, 0.18, 0.02, c, T.PAPER, { r: [0.4, 0, 0.06] }], [0.66, 0.1, 0.18, 0, -0.17, 0.02, c, T.PAPER, { r: [-0.3, 0, -0.05] }], ...eyes(0.15, 0, 0.05, 1.05)]);
  const s = r.joint('sheet', 0, 0.7, 0, [0, 1, 2, 3].flatMap((i) => [[0.46, 0.04, 1.7, (i - 1.5) * 0.44, 0, 0, i % 2 ? c : q, T.PAPER, { r: [0, 0, i % 2 ? 0.34 : -0.34] }], ...[0, 1, 2, 3].map((k) => [0.36, 0.05, 0.05, (i - 1.5) * 0.44, 0.02, -0.6 + k * 0.4, k === 1 && i > 1 ? '#e8303a' : INK, T.PLAIN, { r: [0, 0, i % 2 ? 0.34 : -0.34] }])]).concat(eyes(0.2, 0.08, 0.8, 1.2)));
  size(r, 1.25, 0.55, 0.7);
  r.flat = 0;
  r.animate = (a) => {
    const f = ease(r.flat), at = lunge(a.atk), ch = a.charge ? 1 : 0, { face } = r.j;
    b.visible = face.visible = f < 0.6; s.visible = f >= 0.3;
    b.scale.setScalar(1 - f * 0.6); face.scale.setScalar(1 - f * 0.6);
    s.scale.set(0.3 + f * 0.7, 1, 0.3 + f * 0.7);
    b.rotation.set(a.walk * 1.5 + ch * a.t * 14, 0, sin(a.t + r.phase) * 0.1);
    const h = 0.62 + abs(sin(a.walk * 0.9)) * a.move * 0.22 + max(0, -at) * 0.15, z = max(0, at) * 0.5;
    b.position.set(0, h, z); face.position.set(0, h + 0.05, z + 0.42);
    face.rotation.x = -(a.look || 0) * 0.5;
    s.position.set(sin(a.t * 2.2) * 0.3 * f, 0.7 + f * (0.5 + sin(a.t * 3.1) * 0.24), 0);
    s.rotation.set(sin(a.t * 2.7) * 0.3, sin(a.t * 0.8) * 0.4, cos(a.t * 2.2) * 0.4);
    r.body.position.y = a.hover || 0;
  };
}

/** Een schaar op gympen. Rennen met een schaar mag niet, rennen áls schaar blijkbaar wel. r.open = 0 tot 1. */
export function schaar(r, m) {
  const c = m.cloth, t = r.joint('trunk', 0, 1.02, 0), blade = (k) => [[0.14, 0.34, 0.9, k * 0.07, 0, 0.44, STEEL, T.METAL], [0.12, 0.26, 0.6, k * 0.07, k * 0.03, 1.1, shade(STEEL, 1.08), T.METAL], [0.1, 0.15, 0.36, k * 0.07, k * 0.08, 1.52, W, T.METAL], [0.16, 0.05, 1.3, k * 0.07, -k * 0.15, 0.8, W, T.PLAIN]];
  const grip = (k) => [[0.2, 0.24, 0.4, 0, 0, -0.3, c, T.PLAIN], ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI; return [0.24, 0.17, 0.32, 0, -k * 0.16 + sin(a) * 0.3, -0.82 + cos(a) * 0.36, i % 2 ? c : shade(c, 0.86), T.PLAIN, { r: [-a - PI / 2, 0, 0] }]; })];
  r.joint('up', 0, 0, 0, [...blade(1), ...grip(1), ...both((k) => [[0.12, 0.34, 0.34, k * 0.14, 0.3, 0.12, W, T.PLAIN, { glow: 0.4 }], [0.05, 0.16, 0.16, k * 0.2, 0.3, 0.2, D, T.PLAIN], [0.16, 0.08, 0.4, k * 0.14, 0.5, 0.14, shade(c, 0.7), T.PLAIN, { r: [0.35, 0, 0] }]])], t);
  r.joint('down', 0, 0, 0, [...blade(-1), ...grip(-1)], t);
  r.mesh([[0.36, 0.2, 0.2, 0, 0, 0, GOLD, T.METAL]], t);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'L' : 'R', k * 0.2, 0.9, -0.1, [[0.1, 0.68, 0.1, 0, -0.34, 0, INK, T.PLAIN], [0.26, 0.2, 0.46, 0, -0.78, 0.08, c, T.PLAIN], [0.28, 0.08, 0.5, 0, -0.86, 0.08, W, T.PLAIN], [0.12, 0.06, 0.2, 0, -0.68, 0.18, W, T.PLAIN]]);
  size(r, 1.7, 0.6, 1.25);
  r.open = 0;
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), w = a.walk, snap = (0.12 + abs(sin(w * 1.1)) * 0.3) * a.move + 0.1, open = max(snap, max(0, -at) * 0.75, r.open * 0.85) * (1 - max(0, at));
    j.up.rotation.x = -open; j.down.rotation.x = open;
    t.position.set(0, 1.02 + abs(sin(w)) * 0.1 * a.move, max(0, at) * 0.35);
    t.rotation.set(-0.05 - (a.look || 0) * 0.6 + max(0, at) * 0.18, sin(a.t * 1.3 + r.phase) * 0.1 * (1 - a.move), 0);
    j.L.rotation.x = sin(w) * 0.85 * a.move; j.R.rotation.x = -sin(w) * 0.85 * a.move;
    r.body.position.y = a.hover || 0;
  };
}

/** Een punaise die op zijn punt springt. r.stuck: hij zit vast in het papier. */
export function punaise(r, m) {
  const c = m.skin, d = shade(c, 0.8), t = r.joint('trunk', 0, 0.62, 0, [...[0, PI / 4].flatMap((a) => [[0.86, 0.16, 0.86, 0, 0.04, 0, c, T.PLAIN, { r: [0, a, 0] }], [0.5, 0.52, 0.5, 0, 0.36, 0, d, T.PLAIN, { r: [0, a, 0] }], [0.74, 0.16, 0.74, 0, 0.68, 0, c, T.PLAIN, { r: [0, a, 0] }], [0.58, 0.08, 0.58, 0, 0.79, 0, shade(c, 1.12), T.PLAIN, { r: [0, a, 0] }]]), [0.1, 0.42, 0.1, 0, -0.24, 0, STEEL, T.METAL], [0.05, 0.2, 0.05, 0, -0.52, 0, W, T.METAL], ...eyes(0.13, 0.4, 0.27, 0.95), [0.4, 0.06, 0.06, 0, 0.55, 0.28, shade(c, 0.5), T.PLAIN]]);
  size(r, 1.5, 0.5, 1);
  r.stuck = 0;
  r.animate = (a) => {
    const at = lunge(a.atk), h = abs(sin(a.walk * 0.8)) * a.move, s = r.stuck;
    t.position.set(0, 0.62 + h * 0.5 - s * 0.34, max(0, at) * 0.5);
    t.rotation.set(-max(0, -at) * 0.6 + max(0, at) * 1.2 - (a.look || 0) * 0.3 + (s ? sin(a.t * 17) * 0.16 : 0), 0, s ? cos(a.t * 13) * 0.2 : sin(a.t * 2 + r.phase) * 0.06);
    t.scale.set(1 - h * 0.06, 1 + h * 0.1, 1 - h * 0.06);
    r.body.position.y = a.hover || 0;
  };
}

/** Een nietmachine: één grote bek. r.open = hoe ver hij openstaat, van 0 tot 1. */
export function nietmachine(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 0.2, -0.2, [[0.5, 0.16, 1.9, 0, 0, 0.1, q, T.PLAIN], [0.34, 0.08, 0.34, 0, 0.12, 0.84, STEEL, T.METAL], [0.56, 0.5, 0.36, 0, 0.26, -0.74, q, T.PLAIN], ...both((k) => [[0.16, 0.16, 0.2, k * 0.2, -0.12, 0.8, '#5a5a6a'], [0.16, 0.16, 0.2, k * 0.2, -0.12, -0.6, '#5a5a6a']])]);
  r.joint('jaw', 0, 0.44, -0.74, [[0.44, 0.14, 1.7, 0, -0.1, 0.84, STEEL, T.METAL], [0.52, 0.32, 1.8, 0, 0.12, 0.86, c, T.PLAIN], [0.44, 0.14, 1.5, 0, 0.32, 0.8, shade(c, 1.12), T.PLAIN], [0.56, 0.12, 0.3, 0, 0.02, 1.62, shade(c, 0.7), T.PLAIN], ...both((k) => [[0.06, 0.24, 0.05, k * 0.13, -0.24, 1.66, W, T.METAL], [0.2, 0.26, 0.2, k * 0.17, 0.46, 1.2, W, T.PLAIN, { glow: 0.4 }], [0.1, 0.13, 0.05, k * 0.16, 0.46, 1.32, D], [0.24, 0.08, 0.26, k * 0.17, 0.62, 1.2, shade(c, 0.7), T.PLAIN, { r: [0.1, 0, -k * 0.35] }]])], t);
  size(r, 1.35, 0.72, 0.95);
  r.open = 0;
  r.animate = (a) => {
    const at = lunge(a.atk), w = abs(sin(a.walk * 0.9)), o = max(0.08 + w * 0.34 * a.move, max(0, -at) * 0.9, r.open * 0.85) * (1 - max(0, at));
    r.j.jaw.rotation.x = -o - 0.02 * sin(a.t * 2);
    t.position.set(0, 0.2 + w * 0.3 * a.move, -0.2 + max(0, at) * 0.4);
    t.rotation.set(-w * 0.2 * a.move - (a.look || 0) * 0.3, 0, 0);
    r.body.position.y = a.hover || 0;
  };
}

/** Een gum met een versleten hoekje. r.rub = hij staat te gummen. */
export function gummetje(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 0.34, 0, [[0.86, 0.66, 0.46, 0, 0.36, 0, c, T.PLAIN], [0.8, 0.12, 0.42, 0.04, 0, 0, shade(c, 0.92), T.PLAIN, { r: [0, 0, 0.1] }], [0.9, 0.16, 0.5, 0, 0.72, 0, W, T.PAPER], [0.86, 0.5, 0.46, 0, 1.02, 0, q, T.PLAIN], [0.74, 0.1, 0.4, 0, 1.3, 0, shade(q, 1.1), T.PLAIN], ...eyes(0.18, 0.5, 0.25, 1.15), [0.24, 0.05, 0.04, 0, 0.26, 0.24, shade(c, 0.55), T.PLAIN], ...both((k) => [0.12, 0.07, 0.03, k * 0.32, 0.34, 0.24, '#ff7a9a', T.PLAIN])]);
  for (const k of [-1, 1]) { r.joint(k < 0 ? 'aL' : 'aR', k * 0.46, 0.5, 0, [[0.13, 0.48, 0.13, k * 0.04, -0.2, 0, shade(c, 0.88), T.PLAIN], [0.24, 0.22, 0.24, k * 0.05, -0.46, 0, W, T.PLAIN]], t); r.joint(k < 0 ? 'L' : 'R', k * 0.22, 0.34, 0, [[0.13, 0.2, 0.13, 0, -0.14, 0, shade(c, 0.88), T.PLAIN], [0.24, 0.14, 0.34, 0, -0.27, 0.06, q, T.PLAIN]]); }
  size(r, 1.7, 0.52, 0.9);
  r.rub = 0;
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), w = sin(a.walk) * a.move, u = r.rub;
    t.position.set(u * sin(a.t * 16) * 0.24, 0.34 + abs(w) * 0.07, max(0, at) * 0.3 + u * 0.2);
    t.rotation.set(max(0, at) * 0.5 - max(0, -at) * 0.3 + u * 0.7 - (a.look || 0) * 0.3, 0, w * 0.1 + sin(a.t * 1.6 + r.phase) * 0.04);
    j.aL.rotation.x = w * 0.9 - max(0, -at) * 2 - max(0, at) * 1.2 - u * 1.2; j.aR.rotation.x = -w * 0.9 - max(0, -at) * 2 - max(0, at) * 1.2 - u * 1.2;
    j.L.rotation.x = -w * 0.8; j.R.rotation.x = w * 0.8;
    r.body.position.y = a.hover || 0;
  };
}

/** Een mislukte tekening. Hij wordt telkens overgetekend: lang en dun, breed en rond, of vol stekels. r.form = 0, 1 of 2. */
export function kladversie(r, m) {
  const c = m.skin, forms = [r.joint('dun', 0, 0, 0), r.joint('dik', 0, 0, 0), r.joint('stekel', 0, 0, 0)], [A, B, C] = forms, scr = (n, w, h, x, y, z) => Array.from({ length: n }, (_, i) => line([x - w / 2 + (i % 2) * w, y - h / 2 + (i / n) * h, z], [x + w / 2 - (i % 2) * w, y - h / 2 + ((i + 1) / n) * h, z], 0.035));
  r.mesh([[0.5, 0.56, 0.08, 0, 1.72, 0, c, T.PAPER], ...loop(0.3, 0.34, 0, 1.72, 0.04, 0.05), ...eyes(0.12, 1.76, 0.06, 0.8), ...loop(0.12, 0.05, 0, 1.56, 0.07, 0.03, 5, 1.6, 4.7), line([0, 1.38, 0], [0, 0.78, 0], 0.07), ...scr(7, 0.34, 0.5, 0, 1.06, 0.03)], A);
  for (const k of [-1, 1]) { r.joint(k < 0 ? 'aL' : 'aR', k * 0.06, 1.3, 0, [line([0, 0, 0], [k * 0.34, -0.42, 0], 0.06), line([k * 0.34, -0.42, 0], [k * 0.4, -1, 0.1], 0.06), ...[-1, 0, 1].map((i) => line([k * 0.4, -1, 0.1], [k * 0.4 + i * 0.1, -1.2, 0.16], 0.035))], A); r.joint(k < 0 ? 'L' : 'R', k * 0.04, 0.8, 0, [line([0, 0, 0], [k * 0.16, -0.76, 0], 0.07), line([k * 0.16, -0.76, 0], [k * 0.16, -0.76, 0.2], 0.07)], A); }
  r.mesh([[1.1, 0.9, 0.12, 0, 0.74, 0, c, T.PAPER], [0.8, 1.16, 0.11, 0, 0.74, 0, c, T.PAPER], ...loop(0.66, 0.64, 0, 0.74, 0.07, 0.07, 13), ...loop(0.7, 0.62, 0.02, 0.75, 0.08, 0.035, 13), ...eyes(0.22, 0.92, 0.09, 1.3), ...loop(0.26, 0.12, 0, 0.58, 0.1, 0.05, 7, 1.6, 4.7), ...scr(5, 0.5, 0.2, 0, 0.28, 0.08), ...both((k) => [line([k * 0.6, 0.8, 0], [k * 0.9, 0.5, 0.1], 0.08), line([k * 0.9, 0.5, 0.1], [k * 1, 0.7, 0.2], 0.08), line([k * 0.26, 0.16, 0], [k * 0.3, 0, 0.12], 0.09)])], B);
  r.mesh([[0.6, 0.6, 0.1, 0, 0.9, 0, c, T.PAPER, { r: [0, 0, 0.5] }], [0.6, 0.6, 0.1, 0, 0.9, 0, c, T.PAPER], ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI, b = ((i + 1) / 11) * 2 * PI, R = 0.42, S = 0.78; return [line([sin(a) * R, 0.9 + cos(a) * R, 0.04], [sin((a + b) / 2) * S, 0.9 + cos((a + b) / 2) * S, 0.04], 0.05), line([sin((a + b) / 2) * S, 0.9 + cos((a + b) / 2) * S, 0.04], [sin(b) * R, 0.9 + cos(b) * R, 0.04], 0.05)]; }).flat(), ...eyes(0.14, 0.96, 0.07, 1), ...both((k) => line([k * 0.24, 1.16, 0.08], [k * 0.05, 1.06, 0.08], 0.05)), ...loop(0.16, 0.1, 0, 0.74, 0.08, 0.05, 6, -1.4, 1.4)], C);
  size(r, 2, 0.5, 1.5);
  r.form = 0;
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), w = sin(a.walk) * a.move, boil = floor(a.t * 8 + r.phase), n = (k) => sin(boil * 12.9 + k * 7.7) * 0.5; // de lijntjes wiebelen, zoals in een tekenfilm
    forms.forEach((f, i) => { f.visible = i === r.form; f.rotation.set(max(0, at) * 0.4 - max(0, -at) * 0.25, n(i) * 0.06, n(i + 1) * 0.05 + w * 0.05); f.scale.set(1 + n(3) * 0.03, 1 + n(4) * 0.03, 1); f.position.set(n(5) * 0.02, abs(w) * 0.1, max(0, at) * 0.3); });
    j.aL.rotation.x = w * 0.8 - max(0, -at) * 2.4 - max(0, at) * 1.3; j.aR.rotation.x = -w * 0.8 - max(0, -at) * 2.4 - max(0, at) * 1.3;
    j.L.rotation.x = -w * 0.9; j.R.rotation.x = w * 0.9;
    if (r.form === 2) C.rotation.z = a.t * (0.6 + a.move * 3);
    r.body.position.y = a.hover || 0;
  };
}

/** Een papieren vliegtuigje met een boze blik. r.stuck: met zijn neus in de grond. */
export function vliegtuigje(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 0.8, 0, [[0.05, 0.34, 1.5, 0, -0.16, -0.05, shade(c, 0.86), T.PAPER], ...both((k) => [[0.14, 0.16, 0.05, k * 0.13, 0.08, 0.36, W, T.PLAIN, { glow: 0.4 }], [0.06, 0.09, 0.05, k * 0.11, 0.07, 0.39, D], [0.2, 0.05, 0.06, k * 0.13, 0.18, 0.37, q, T.PLAIN, { r: [0, 0, -k * 0.35] }]])]);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'wL' : 'wR', k * 0.03, 0, 0, [...Array.from({ length: 6 }, (_, i) => [0.16 + i * 0.15, 0.04, 0.27, k * (0.08 + i * 0.075), 0.01 * i, 0.74 - i * 0.25, i % 2 ? c : shade(c, 0.95), T.PAPER]), [0.05, 0.05, 1.7, k * 0.5, 0.05, 0.02, q, T.PLAIN, { r: [0, -k * 0.5, 0] }]], t);
  size(r, 1.2, 0.55, 0.8);
  r.stuck = 0;
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), f = sin(a.t * 5 + r.phase), s = r.stuck;
    t.rotation.set(s ? 1.2 + sin(a.t * 15) * 0.08 : a.move * 0.12 + max(0, at) * 0.5 - max(0, -at) * 0.5 - (a.look || 0) * 0.4, 0, s ? 0 : sin(a.t * 1.9 + r.phase) * 0.22);
    t.position.set(0, s ? 0.55 : 0.8 + f * 0.05, max(0, at) * 0.5);
    j.wL.rotation.z = -0.16 + f * 0.1; j.wR.rotation.z = 0.16 - f * 0.1;
    r.body.position.y = s ? 0 : a.hover || 0;
  };
}

/** Een passer: één been met een naald, één met een potlood. r.spin = hoe ver hij rondgedraaid is, r.wide = hoe wijd hij staat. */
export function passer(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 1.75, 0, [[0.34, 0.34, 0.3, 0, 0, 0, c, T.METAL], [0.12, 0.34, 0.12, 0, 0.32, 0, shade(c, 0.8), T.METAL], [0.2, 0.1, 0.2, 0, 0.5, 0, c, T.METAL], ...eyes(0.12, 0.02, 0.17, 1), [0.44, 0.1, 0.1, 0, 0, -0.12, GOLD, T.METAL]]);
  r.joint('L', -0.1, -0.1, 0, [[0.14, 1.1, 0.12, 0, -0.6, 0, c, T.METAL], [0.18, 0.12, 0.16, 0, -1.1, 0, shade(c, 0.8), T.METAL], [0.05, 0.5, 0.05, 0, -1.38, 0, W, T.METAL]], t);
  r.joint('R', 0.1, -0.1, 0, [[0.14, 0.9, 0.12, 0, -0.5, 0, c, T.METAL], [0.22, 0.2, 0.2, 0, -0.92, 0, shade(c, 0.8), T.METAL], [0.13, 0.5, 0.13, 0, -1.2, 0, q, T.PLAIN], [0.1, 0.14, 0.1, 0, -1.48, 0, '#e8c490', T.PLANK], [0.05, 0.1, 0.05, 0, -1.58, 0, INK]], t);
  size(r, 2.3, 0.5, 1.78);
  r.spin = 0; r.wide = 0;
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), w = sin(a.walk) * a.move, o = 0.2 + r.wide * 0.62 + abs(w) * 0.1;
    t.position.set(0, 1.75 * cos(o * 0.75) + abs(w) * 0.06, max(0, at) * 0.3);
    t.rotation.set(max(0, at) * 0.35 - max(0, -at) * 0.25 - (a.look || 0) * 0.2, r.spin, 0);
    j.L.rotation.set(-w * 0.6 - max(0, at) * 0.9, 0, -o); j.R.rotation.set(w * 0.6 + max(0, -at) * 0.5, 0, o);
    r.body.position.y = a.hover || 0;
  };
}

/** Een boekenwurm met een leesbril. Hij heeft alles gelezen, en niets onthouden. */
export function boekenwurm(r, m) {
  const c = m.skin, q = m.cloth, seg = Array.from({ length: 5 }, (_, i) => r.joint(`s${i}`, 0, 0.36, -0.5 - i * 0.46, [...ball(0.42 - i * 0.045, i % 2 ? shade(c, 0.88) : c, 0, 0, 0, T.PLAIN, {}, 5), [0.5 - i * 0.05, 0.1, 0.1, 0, 0.34 - i * 0.04, 0, q, T.PLAIN]]));
  const h = r.joint('head', 0, 0.95, 0.05, [...ball(0.46, c, 0, 0, 0, T.PLAIN, {}, 6), ...both((k) => [[0.3, 0.3, 0.05, k * 0.2, 0.08, 0.42, GOLD, T.METAL], [0.22, 0.22, 0.06, k * 0.2, 0.08, 0.43, W, T.PLAIN, { glow: 0.35 }], [0.09, 0.12, 0.06, k * 0.17, 0.06, 0.45, D], [0.05, 0.3, 0.05, k * 0.16, 0.6, 0.1, D, T.PLAIN, { r: [0, 0, -k * 0.3] }], [0.12, 0.12, 0.12, k * 0.21, 0.76, 0.1, q]]), [0.14, 0.05, 0.05, 0, 0.1, 0.44, GOLD, T.METAL], [0.3, 0.06, 0.06, 0, -0.2, 0.4, shade(c, 0.4)], [0.12, 0.12, 0.05, 0, -0.25, 0.42, W, T.PLAIN]]);
  size(r, 1.8, 0.62, 1.2);
  r.animate = (a) => {
    const at = lunge(a.atk), w = a.walk * 0.8;
    h.position.set(sin(a.t * 1.2 + r.phase) * 0.1, 0.95 + sin(a.t * 1.9 + r.phase) * 0.06 + max(0, -at) * 0.3, 0.05 + max(0, at) * 0.7 - max(0, -at) * 0.3);
    h.rotation.set(max(0, at) * 0.5 - (a.look || 0) * 0.5, 0, sin(a.t * 0.9) * 0.1);
    seg.forEach((s, i) => { const b = sin(w - i * 1.1); s.position.set(sin(a.t * 1.2 + r.phase - i * 0.5) * 0.08 * (1 + a.move), 0.36 - i * 0.03 + max(0, b) * 0.3 * a.move + (i ? 0 : 0.16), -0.42 - i * 0.44 + b * 0.06 * a.move); });
    r.body.position.y = a.hover || 0;
  };
}

const TYPOS = 'AXQZKRWEB';
/** Een zetduivel: die zorgt al vijfhonderd jaar voor drukfouten. */
export function zetduivel(r, m) {
  const c = m.skin, q = m.cloth, k0 = r.joint('trunk', 0, 0.62, 0, [[0.5, 0.52, 0.32, 0, 0.24, 0, c, T.PLAIN], [0.52, 0.42, 0.06, 0, 0.14, 0.17, q, T.CLOTH], [0.1, 0.1, 0.07, 0.1, 0.18, 0.19, '#4a7ae8'], [0.3, 0.06, 0.06, 0, 0.42, 0.17, q, T.CLOTH]]);
  const h = r.joint('head', 0, 0.66, 0.02, [[0.6, 0.5, 0.48, 0, 0.2, 0, c, T.PLAIN], ...eyes(0.15, 0.24, 0.25, 1.1, '#5a1010'), [0.34, 0.08, 0.04, 0, 0.04, 0.24, '#3a0c14'], [0.07, 0.06, 0.05, -0.08, 0.06, 0.25, W], [0.07, 0.06, 0.05, 0.09, 0.06, 0.25, W], ...both((k) => [[0.12, 0.22, 0.12, k * 0.2, 0.52, 0.04, '#f4e4c8', T.BONE, { r: [0, 0, -k * 0.3] }], [0.08, 0.16, 0.08, k * 0.27, 0.68, 0.04, '#f4e4c8', T.BONE, { r: [0, 0, -k * 0.7] }], [0.24, 0.14, 0.06, k * 0.4, 0.24, -0.02, shade(c, 0.86), T.PLAIN, { r: [0, 0, k * 0.4] }]])], k0);
  r.joint('tail', 0, 0.06, -0.16, [line([0, 0, 0], [0, -0.1, -0.4], 0.08, c), line([0, -0.1, -0.4], [0, 0.3, -0.66], 0.07, c), ...ball(0.12, INK, 0, 0.42, -0.7, T.PLAIN, {}, 4), [0.08, 0.16, 0.06, 0, 0.3, -0.76, INK]], k0);
  for (const k of [-1, 1]) { r.joint(k < 0 ? 'aL' : 'aR', k * 0.3, 0.42, 0, [[0.13, 0.44, 0.13, k * 0.02, -0.2, 0, c, T.PLAIN], [0.15, 0.13, 0.15, k * 0.02, -0.44, 0, shade(c, 0.8), T.PLAIN]], k0); r.joint(k < 0 ? 'L' : 'R', k * 0.13, 0.62, 0, [[0.14, 0.44, 0.14, 0, -0.24, 0, shade(c, 0.86), T.PLAIN], [0.17, 0.13, 0.27, 0, -0.55, 0.05, INK]]); }
  const n = r.joint('letter', 0.02, -0.56, 0.1, [[0.34, 0.34, 0.3, 0, 0, 0, '#9a9aae', T.METAL], ...letters(TYPOS[floor(r.phase * 7) % 9], { size: 0.26, depth: 0.05, color: W, z: 0.16, y: 0 })], r.j.aR);
  size(r, 1.9, 0.42, 1.5);
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), w = sin(a.walk) * a.move;
    k0.position.y = 0.62 + abs(w) * 0.08 + abs(sin(a.t * 3 + r.phase)) * 0.05;
    k0.rotation.set(max(0, at) * 0.3 - max(0, -at) * 0.25, 0, w * 0.1);
    h.rotation.set(-(a.look || 0) * 0.5, sin(a.t * 1.7 + r.phase) * 0.15, 0);
    j.tail.rotation.y = sin(a.t * 3.4 + r.phase) * 0.5;
    j.aR.rotation.x = w * 0.8 - 0.4 - max(0, -at) * 2.3 - max(0, at) * 0.9; j.aL.rotation.x = -w * 0.8;
    j.L.rotation.x = -w * 0.9; j.R.rotation.x = w * 0.9;
    n.visible = at <= 0.3;
    r.body.position.y = a.hover || 0;
  };
}

/** Een vlinder van twee velletjes. */
export function papiervlinder(r, m) {
  const c = m.skin, q = m.cloth;
  r.joint('trunk', 0, 1.3, 0, [[0.05, 0.05, 0.34, 0, 0, 0, INK]]);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'wL' : 'wR', 0, 0, 0, [[0.34, 0.02, 0.26, k * 0.18, 0, 0.08, c, T.PAPER, { glow: 0.1 }], [0.24, 0.02, 0.2, k * 0.13, 0, -0.14, q, T.PAPER, { glow: 0.1 }], [0.36, 0.025, 0.025, k * 0.18, 0, 0.21, INK]], r.j.trunk);
  size(r, 1.6, 0.3, 1.3);
  r.animate = (a) => { const f = sin(a.t * 11 + r.phase) * 0.9; r.j.wL.rotation.z = -f - 0.2; r.j.wR.rotation.z = f + 0.2; r.j.trunk.position.y = 1.3 + sin(a.t * 1.7 + r.phase) * 0.35; r.body.position.y = a.hover || 0; };
}
/** Een zilvervisje, dol op oude boeken. */
export function zilvervisje(r, m) {
  const c = m.skin, s = [0, 1, 2, 3].map((i) => r.joint(`s${i}`, 0, 0.1, 0.24 - i * 0.18, [[0.26 - i * 0.05, 0.12 - i * 0.015, 0.2, 0, 0, 0, shade(c, 1 - i * 0.08), T.METAL]]));
  r.mesh([...both((k) => [line([k * 0.06, 0, 0.08], [k * 0.16, 0.08, 0.36], 0.015), [0.03, 0.04, 0.03, k * 0.08, 0.06, 0.08, D]])], s[0]);
  r.mesh([-1, 0, 1].map((k) => line([0, 0, -0.06], [k * 0.12, 0.03, -0.34], 0.015)), s[3]);
  size(r, 0.3, 0.3, 0.1);
  r.animate = (a) => { s.forEach((q, i) => { q.position.x = sin(a.t * (3 + a.move * 9) - i * 0.9 + r.phase) * 0.035 * (0.4 + a.move * 1.6); }); r.body.position.y = a.hover || 0; };
}

/** Een komma. Hij heeft nog van alles te vertellen, */
export function kommaatje(r, m) {
  const c = m.skin, t = r.joint('trunk', 0, 0.62, 0, [...ball(0.5, c), ...eyes(0.18, 0.08, 0.46, 1.4), [0.2, 0.05, 0.04, 0.02, -0.14, 0.47, W], ...both((k) => [0.12, 0.06, 0.03, k * 0.32, -0.06, 0.42, PINK])]);
  r.joint('tail', 0.16, -0.3, -0.1, [[0.4, 0.3, 0.4, 0, -0.04, 0, c], [0.3, 0.28, 0.3, -0.05, -0.2, -0.03, c], [0.2, 0.24, 0.2, -0.16, -0.36, -0.05, c], [0.11, 0.18, 0.11, -0.28, -0.48, -0.06, c]], t);
  size(r, 1.2, 0.5, 0.7);
  r.animate = (a) => { const h = abs(sin(a.t * (2 + a.move * 5) + r.phase)); t.position.y = 0.72 + h * (0.06 + a.move * 0.3); t.scale.set(1 + (1 - h) * 0.06, 1 - (1 - h) * 0.08, 1 + (1 - h) * 0.06); r.j.tail.rotation.set(sin(a.t * 4 + r.phase) * 0.3, 0, cos(a.t * 3) * 0.2); t.rotation.z = sin(a.t * 1.4) * 0.08; r.body.position.y = a.hover || 0; };
}

/** De Kat van het bureau: rood, lui, en vier meter hoog. r.slaap = ze slaapt, r.klauw = ze haalt uit, r.rol = ze ligt op haar rug. */
export function kat(r, m) {
  const c = m.skin, q = m.cloth, s = shade(c, 0.72), ribs = (n, w, h, y, z0, dz) => Array.from({ length: n }, (_, i) => [w + 0.03, 0.12, 0.13, 0, y + h / 2, z0 - i * dz, s, T.FUR]).concat(Array.from({ length: n }, (_, i) => both((k) => [0.05, h * 0.5, 0.13, k * (w / 2 + 0.01), y + h * 0.24, z0 - i * dz, s, T.FUR])).flat());
  const t = r.joint('trunk', 0, 1.24, 0, [[0.92, 0.86, 1.9, 0, 0, -0.1, c, T.FUR], [0.98, 0.72, 1.2, 0, 0.02, -0.4, c, T.FUR], [0.7, 0.2, 1.6, 0, -0.42, -0.1, q, T.FUR], [0.76, 0.6, 0.3, 0, -0.04, 0.84, q, T.FUR], ...ribs(6, 0.98, 0.76, 0.02, 0.5, 0.28)]);
  const h = r.joint('head', 0, 0.5, 0.98, [[0.86, 0.72, 0.7, 0, 0.2, 0.1, c, T.FUR], [0.96, 0.44, 0.56, 0, 0.12, 0.08, c, T.FUR], [0.44, 0.26, 0.2, 0, 0, 0.5, q, T.FUR], [0.13, 0.1, 0.08, 0, 0.12, 0.6, '#ff8aa0'], [0.03, 0.1, 0.03, 0, 0.03, 0.61, '#8a4a4a'], ...[-1, 0, 1].map((i) => [0.09, 0.22, 0.05, i * 0.16, 0.5, 0.45, s, T.FUR]), ...both((k) => [[0.26, 0.2, 0.12, k * 0.26, 0.5, 0, c, T.FUR], [0.2, 0.2, 0.11, k * 0.27, 0.66, 0, c, T.FUR], [0.1, 0.12, 0.1, k * 0.27, 0.8, 0, s, T.FUR], [0.12, 0.2, 0.04, k * 0.26, 0.58, 0.07, '#ff9aa8'], ...[0, 1, 2].map((i) => [0.5, 0.018, 0.018, k * 0.44, 0.02 + i * 0.05, 0.52, W, T.PLAIN, { r: [0, k * 0.3, k * (0.2 - i * 0.18)] }])])], t);
  const open = r.joint('open', 0, 0, 0, both((k) => [[0.2, 0.22, 0.05, k * 0.22, 0.28, 0.45, '#9ae04a', T.PLAIN, { glow: 0.7 }], [0.06, 0.2, 0.05, k * 0.22, 0.28, 0.47, D]]), h), shut = r.joint('shut', 0, 0, 0, both((k) => [0.2, 0.045, 0.05, k * 0.22, 0.24, 0.46, D]), h);
  r.mesh([[0.8, 0.13, 0.7, 0, 0.36, 0.86, '#e8303a', T.CLOTH, { r: [0.5, 0, 0] }], [0.2, 0.2, 0.18, 0, 0.12, 1.3, GOLD, T.METAL, { glow: 0.3 }]], t);
  const tail = []; let p = t;
  for (let i = 0; i < 6; i++) { p = r.joint(`t${i}`, 0, i ? 0 : 0.26, i ? -0.36 : -1, [[0.24 - i * 0.012, 0.24 - i * 0.012, 0.44, 0, 0, -0.18, i % 2 ? s : c, T.FUR]], p); tail.push(p); }
  for (const [n, x, z] of [['fL', -0.3, 0.62], ['fR', 0.3, 0.62], ['bL', -0.3, -0.74], ['bR', 0.3, -0.74]]) r.joint(n, x, 1.1, z, [[0.3, 0.6, 0.36, 0, -0.3, 0, c, T.FUR], [0.25, 0.5, 0.27, 0, -0.74, 0, c, T.FUR], [0.31, 0.09, 0.33, 0, -0.62, 0, s, T.FUR], [0.32, 0.18, 0.42, 0, -1.0, 0.06, q, T.FUR]]);
  size(r, 2.4, 0.95, 1.9);
  r.slaap = 0; r.klauw = 0; r.rol = 0;
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), w = a.walk * 0.8, mv = a.move, sl = ease(r.slaap), k = max(lunge(r.klauw), at), b = min(lunge(r.klauw), at), down = max(sl, a.kneel || 0), blink = sin(a.t * 0.7 + r.phase) > 0.97;
    t.position.y = lerp(1.24 + abs(sin(w)) * 0.05 * mv, 0.5, down); t.rotation.set(-max(0, -b) * 0.16, sin(w) * 0.05 * mv, (r.rol || 0) * 3);
    t.scale.y = 1 + sin(a.t * (sl ? 1.3 : 2.2)) * 0.02 * (1 + sl * 2);
    h.position.set(sl * 0.3, lerp(0.5 + sin(a.t * 1.6) * 0.03, -0.12, down), 0.98 - max(0, -b) * 0.1); h.rotation.set(-(a.look || 0) * 0.5 + down * 0.35, sin(a.t * 0.8 + r.phase) * 0.2 * (1 - mv) * (1 - sl), sl * 0.3);
    open.visible = !(sl > 0.4 || blink); shut.visible = !open.visible;
    tail.forEach((q, i) => { q.rotation.set(i ? 0.3 - sl * 0.3 : 0.9 - sl * 1.1, sin(a.t * (1.6 + mv) - i * 0.6) * 0.16 + sl * 0.46, 0); });
    for (const [n, o, f] of [['fL', 0, 1], ['fR', PI, 1], ['bL', PI, 0], ['bR', 0, 0]]) { const g = sin(w + o) * 0.6 * mv; j[n].rotation.set(g - down * (f ? 1.4 : -1.3), 0, 0); j[n].position.y = lerp(1.1, 0.36, down); }
    j.fR.rotation.x += -max(0, -b) * 2.2 - max(0, k) * 1.1; j.fR.position.y += max(0, -b) * 0.5; j.fR.rotation.z = -max(0, k) * 0.7;
    r.body.position.y = a.hover || 0;
  };
}

/**
 * De Punt. r.form = 1 tot 5: . : ! ? … en elke vorm heeft de punt onderaan. r.roll = hoe ver hij rolt, r.squash = hoe plat,
 * r.show = het teken boven zijn hoofd groeit (0 tot 1), r.staart = hij heeft een staartje gekregen.
 */
export function punt(r, m) {
  const c = m.skin, w = m.cloth, body = r.joint('ball', 0, 1.02, 0, [...ball(0.92, c, 0, 0, 0, T.PLAIN, {}, 9), [0.3, 0.12, 0.2, -0.34, 0.66, 0.36, '#4a4660'], [0.14, 0.1, 0.14, -0.52, 0.5, 0.44, '#4a4660']]), face = r.joint('face', 0, 1.02, 0, [...both((k) => [[0.34, 0.46, 0.08, k * 0.27, 0.16, 0.86, W, T.PLAIN, { glow: 0.45 }], [0.15, 0.2, 0.07, k * 0.22, 0.13, 0.91, D], [0.05, 0.06, 0.05, k * 0.2 + 0.04, 0.19, 0.94, W, T.PLAIN, { glow: 0.6 }], [0.38, 0.1, 0.12, k * 0.28, 0.46, 0.84, c, T.PLAIN, { r: [0, 0, -k * 0.24] }]]), [0.34, 0.06, 0.06, 0, -0.3, 0.88, W, T.PLAIN, { glow: 0.3 }]]);
  const hat = r.joint('hat', 0, 1.86, 0, [...[0, PI / 4].flatMap((a) => [[1.06, 0.09, 1.06, 0, 0.04, 0, '#2a2638', T.PLAIN, { r: [0, a, 0] }], [0.64, 0.72, 0.64, 0, 0.42, 0, '#2a2638', T.PLAIN, { r: [0, a, 0] }], [0.68, 0.14, 0.68, 0, 0.16, 0, '#e8303a', T.CLOTH, { r: [0, a, 0] }]])]);
  const twin = r.joint('twin', 0, 2.95, 0, [...ball(0.72, c, 0, 0, 0, T.PLAIN, {}, 8), ...both((k) => [[0.26, 0.34, 0.08, k * 0.2, 0.08, 0.67, W, T.PLAIN, { glow: 0.45 }], [0.12, 0.15, 0.07, k * 0.16, 0.06, 0.71, D]])]);
  const stroke = r.joint('stroke', 0, 2.3, 0, Array.from({ length: 8 }, (_, i) => { const s = 0.34 + i * 0.062; return [0, PI / 4].map((a) => [s * 1.3, 0.33, s * 1.3, 0, i * 0.32, 0, c, T.PLAIN, { r: [0, a, 0] }]); }).flat());
  const hook = r.joint('hook', 0, 2.3, 0, [[0.46, 0.62, 0.46, 0, 0.14, 0, c], ...Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 - 0.35 + (i / 12) * 4.6, R = 0.78; return [0.46 + (i > 10 ? 0.12 : 0), 0.44, 0.46, -cos(a) * R * -1 * 0.96, 1.32 + sin(a) * R, 0, c, T.PLAIN, { r: [0, 0, a] }]; })]);
  const side = [-1, 1].map((k) => r.joint(k < 0 ? 'sL' : 'sR', k * 2.1, 0.86, 0, [...ball(0.74, c, 0, 0, 0, T.PLAIN, {}, 8), ...both((q) => [[0.26, 0.34, 0.08, q * 0.2, 0.1, 0.69, W, T.PLAIN, { glow: 0.45 }], [0.12, 0.15, 0.07, q * 0.16, 0.08, 0.73, D]])]));
  const tail = r.joint('tail', 0.3, 0.6, -0.2, [[0.7, 0.5, 0.7, 0, -0.06, 0, c], [0.52, 0.5, 0.52, -0.1, -0.34, -0.04, c], [0.36, 0.4, 0.36, -0.3, -0.62, -0.08, c], [0.2, 0.3, 0.2, -0.5, -0.82, -0.1, c]]);
  for (const k of [-1, 1]) { r.joint(k < 0 ? 'hL' : 'hR', k * 1.35, 0.9, 0.3, [[0.34, 0.36, 0.24, 0, 0, 0, w, T.PLAIN], ...[-1, 0, 1].map((i) => [0.1, 0.22, 0.13, i * 0.12, 0.26, 0.02, w, T.PLAIN]), [0.12, 0.2, 0.13, -k * 0.22, 0.06, 0.04, w, T.PLAIN, { r: [0, 0, k * 0.8] }], [0.38, 0.1, 0.28, 0, -0.2, 0, '#e8303a', T.CLOTH]]); r.joint(k < 0 ? 'L' : 'R', k * 0.36, 0.1, 0.06, [[0.34, 0.2, 0.56, 0, 0, 0.06, '#e8303a', T.PLAIN], [0.36, 0.07, 0.6, 0, -0.08, 0.06, w, T.PLAIN]]); }
  size(r, 3, 1.02, 1.3);
  Object.assign(r, { form: 1, roll: 0, squash: 0, show: 1, staart: 0 });
  const grow = [0, 0, 0, 0], extra = [[twin], [stroke], [hook], side];
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), sq = clamp(r.squash, -0.5, 0.8), mv = a.move, hop = abs(sin(a.walk * 0.7)) * mv * 0.22, kn = a.kneel || 0, y = 1.02 + hop - kn * 0.12, sx = 1 + sq * 0.5, sy = 1 - sq * 0.55 + sin(a.t * 2.4) * 0.015;
    extra.forEach((l, i) => { grow[i] = lerp(grow[i], r.form === i + 2 ? r.show : 0, 0.16); for (const o of l) { o.visible = grow[i] > 0.02; o.scale.setScalar(max(0.01, grow[i])); } });
    const top = 1.86 + max(grow[0] * 1.76, grow[1] * 2.94, grow[2] * 2.62), bob = sin(a.t * 2 + r.phase) * 0.06, z = max(0, at) * 0.5;
    body.position.set(0, y * sy, z); body.scale.set(sx, sy, sx); body.rotation.set(r.roll, 0, 0);
    face.position.set(0, y * sy, z); face.scale.set(sx, sy, sx); face.rotation.set(r.roll - (a.look || 0) * 0.35 + kn * 0.3 - max(0, -at) * 0.2, sin(a.t * 0.9 + r.phase) * 0.12, 0);
    twin.position.set(sin(a.t * 1.7) * 0.12, 2.92 + bob + hop, z * 1.2); twin.rotation.x = -(a.look || 0) * 0.4 + max(0, at) * 0.4;
    stroke.position.set(0, 2.2 + bob + hop, z); stroke.rotation.set(max(0, at) * 0.5 - max(0, -at) * 0.35, a.t * 0.4, sin(a.t * 1.3) * 0.05);
    hook.position.set(0, 2.2 + bob + hop, z); hook.rotation.set(max(0, at) * 0.4, sin(a.t * 0.8) * 0.4, sin(a.t * 1.3) * 0.06);
    side.forEach((o, i) => { const k = i ? 1 : -1; o.position.set(k * 2.1, 0.84 + abs(sin(a.t * 3 + i * 1.6)) * 0.4, sin(a.t * 1.3 + i * 2) * 0.3 + z); });
    hat.visible = !(r.roll && r.squash < 0.01); hat.position.set(0, (top - 1.02) * sy + y * 1 + bob * 0.6 - (1 - sy) * 0.4, z); hat.rotation.set(-max(0, -at) * 0.3 + kn * 0.35, 0, sin(a.t * 1.1) * 0.05);
    tail.visible = r.staart > 0.02; tail.scale.setScalar(max(0.01, r.staart)); tail.rotation.z = sin(a.t * 3) * 0.1;
    const wv = sin(a.t * 2.2 + r.phase);
    j.hL.position.set(-1.35 * sx, 0.95 + wv * 0.1 + hop - kn * 0.5, 0.35 + max(0, -at) * -0.4); j.hR.position.set(1.35 * sx - max(0, at) * 0.8, 0.95 - wv * 0.1 + hop + max(0, -at) * 1.4 - kn * 0.5, 0.35 + max(0, at) * 1.2);
    j.hL.rotation.set(-0.4, 0.3, 0.3); j.hR.rotation.set(-0.4 - max(0, -at) * 0.8 + max(0, at) * 0.9, -0.3, -0.3);
    const wk = sin(a.walk * 1.4) * mv; j.L.position.set(-0.36, 0.1 + max(0, wk) * 0.24, 0.06 + wk * 0.4); j.R.position.set(0.36, 0.1 + max(0, -wk) * 0.24, 0.06 - wk * 0.4);
    const roll = r.roll !== 0; j.L.visible = j.R.visible = !roll; j.hL.visible = j.hR.visible = !roll;
    r.body.position.y = a.hover || 0;
  };
}
