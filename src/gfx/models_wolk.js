// De bewoners van het Wolkenrijk: schapen die onweren, windhozen, een haan van een kerktoren, buien met een humeur, kobolden
// aan een ballon, en Koning Bulder in zijn pyjama.
import { T } from './textures.js';
import { blend, shade } from './build.js';
import { balloon } from './balloon.js';
import { ghostly, glowing } from './material.js';
import { clamp, lerp } from '../core/util.js';

const { abs, cos, max, sin, PI } = Math, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Uithalen en toeslaan: van 0 naar -1 (achteruit) naar 1 (vooruit) en weer terug. */
const lunge = (k) => (k > 0 ? (k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.14)) * (1 - ease((k - 0.8) / 0.2))) : 0);
const W = '#ffffff', S = '#e2ecfb', D = '#4a4458', GOLD = '#e8b84a';
const both = (f) => [-1, 1].flatMap(f);
const size = (r, h, w, eye, o = {}) => Object.assign(r, { height: h * r.scale, radius: w * r.scale, eye: eye * r.scale, headBox: { y0: eye * 0.8 * r.scale, r: w * 0.7 * r.scale }, ...o });
/** Een bliksemschicht van twee streepjes. */
const zap = (x, y, z, k = 1, c = '#ffe24a') => [[0.1 * k, 0.3 * k, 0.05 * k, x + 0.05 * k, y + 0.12 * k, z, c, T.PLAIN, { r: [0, 0, -0.45], glow: 1.8 }], [0.1 * k, 0.3 * k, 0.05 * k, x - 0.05 * k, y - 0.12 * k, z, c, T.PLAIN, { r: [0, 0, -0.45], glow: 1.8 }]];

/** Een schaap van wolk. Sla je erop, dan betrekt het. r.dark = hoe donker, van 0 tot 1. */
export function donderschaap(r) {
  const fluff = (c, d) => [[1, 0.74, 1.24, 0, 0.1, 0, c, T.CLOTH], [0.78, 0.42, 0.94, 0, 0.52, -0.04, c, T.CLOTH], [1.14, 0.44, 0.84, 0, 0.12, 0.04, d, T.CLOTH], [0.7, 0.4, 0.4, 0, 0.16, -0.66, d, T.CLOTH], [0.5, 0.3, 0.4, 0.3, 0.42, 0.34, c, T.CLOTH], [0.5, 0.3, 0.4, -0.3, 0.38, -0.36, c, T.CLOTH]];
  const t = r.joint('trunk', 0, 0.74, 0, fluff(W, S)), dark = r.joint('dark', 0, 0, 0, [...fluff('#5a5676', '#47435f').map(([w, h, d, ...q]) => [w * 1.05, h * 1.05, d * 1.05, ...q]), ...zap(0.6, 0.1, 0.2, 1.1), ...zap(-0.6, 0.2, -0.2, 1.1)], t);
  r.joint('head', 0, 0.4, 0.66, [[0.44, 0.48, 0.5, 0, 0, 0.14, D, T.FUR], [0.5, 0.22, 0.34, 0, 0.28, 0.04, W, T.CLOTH], ...both((k) => [[0.22, 0.1, 0.13, k * 0.32, 0.08, 0.04, D, T.FUR, { r: [0, 0, k * -0.4] }], [0.1, 0.12, 0.05, k * 0.12, 0.06, 0.4, '#fff6c0', T.PLAIN, { glow: 1.3 }], [0.16, 0.05, 0.06, k * 0.12, 0.17, 0.4, D, T.PLAIN, { r: [0, 0, k * 0.35] }], [0.13, 0.13, 0.26, k * 0.34, 0.24, -0.08, '#c8b48a', T.BONE, { r: [0.4, 0, 0] }]])], t);
  for (const [n, x, z] of [['a', -0.28, 0.4], ['b', 0.28, 0.4], ['c', -0.28, -0.4], ['d', 0.28, -0.4]]) r.joint(`leg${n}`, x, 0.52, z, [[0.15, 0.5, 0.15, 0, -0.25, 0, D, T.FUR]]);
  size(r, 1.6, 0.62, 1.15);
  r.dark = 0;
  r.animate = (a) => {
    const { j } = r, f = a.walk * 4.6, mv = clamp(a.move, 0, 1), at = lunge(a.atk), k = clamp(r.dark, 0, 1);
    t.position.set(k * sin(a.t * 47) * 0.04, 0.74 + abs(sin(f)) * 0.07 * mv, max(0, at) * 0.3);
    t.rotation.set(max(0, at) * 0.3 - max(0, -at) * 0.25, 0, sin(f) * 0.05 * mv);
    t.scale.setScalar(1 + k * 0.14 + sin(a.t * 1.8 + r.phase) * 0.015);
    dark.visible = k > 0.05;
    j.head.rotation.set((a.graze || 0) * 0.9 + max(0, at) * 0.4, sin(a.t * 0.8 + r.phase) * 0.16 * (1 - mv), 0);
    for (const [n, p] of [['a', 0], ['b', PI], ['c', PI], ['d', 0]]) j[`leg${n}`].rotation.x = sin(f + p) * 0.7 * mv;
    r.body.position.y = a.hover || 0;
  };
}

/** Een windhoos, met alles erin wat hij onderweg heeft opgepikt. */
export function windhoos(r, m) {
  const c = m.skin, g = ghostly(0.62), rings = [], junk = r.joint('junk', 0, 0, 0);
  for (let i = 0; i < 8; i++) { const R = 0.16 + i * 0.13 + i * i * 0.008, q = r.joint(`q${i}`, 0, 0.16 + i * 0.31, 0); r.mesh(Array.from({ length: 7 }, (_, n) => { const a = (n / 7) * 2 * PI; return [R * 1.0, 0.24, 0.1, sin(a) * R, 0, cos(a) * R, i % 2 ? c : blend(c, W, 0.4), T.CLOTH, { r: [0, a, 0] }]; }), q, g); rings.push(q); }
  r.joint('face', 0, 1.7, 0.52, [...both((k) => [[0.15, 0.2, 0.06, k * 0.2, 0.1, 0.06, W, T.PLAIN, { glow: 1.5 }], [0.24, 0.06, 0.07, k * 0.21, 0.28, 0.07, '#3a4460', T.PLAIN, { r: [0, 0, k * 0.4] }]]), [0.24, 0.2, 0.05, 0, -0.22, 0.06, '#3a4460']]);
  // Een koe, een deur en een emmer
  r.joint('cow', 0, 1.3, 0, [[0.24, 0.22, 0.42, 0.95, 0, 0, W, T.FUR], [0.25, 0.14, 0.18, 0.95, 0.03, -0.06, '#2a2430', T.FUR], [0.16, 0.16, 0.18, 0.95, 0.08, 0.28, W, T.FUR], [0.17, 0.08, 0.06, 0.95, 0.04, 0.38, '#f0a8a8', T.SKIN], ...both((k) => [0.13, -0.13].map((z) => [0.06, 0.16, 0.06, 0.95 + k * 0.08, -0.17, z, W, T.FUR]))], junk);
  r.joint('door', 0, 2, 0, [[0.08, 0.7, 0.42, -1.12, 0, 0, '#a86a3e', T.PLANK], [0.1, 0.06, 0.06, -1.15, 0, 0.13, GOLD, T.METAL]], junk);
  r.joint('pail', 0, 0.8, 0, [[0.18, 0.2, 0.18, 0, 0, 0.72, '#8a94a8', T.METAL]], junk);
  size(r, 2.5, 0.6, 1.8);
  r.animate = (a) => {
    const { j } = r, at = max(0, lunge(a.atk)), w = 1 + at * 0.4;
    rings.forEach((q, i) => { q.rotation.y = -a.t * (9 - i * 0.7); q.position.x = sin(a.t * 2.2 + i * 0.7) * 0.02 * i * (1 + a.move); q.position.z = cos(a.t * 1.9 + i * 0.7) * 0.02 * i; q.scale.setScalar(w); });
    j.cow.rotation.set(0, -a.t * 3.1, 0.2); j.door.rotation.set(0.2, -a.t * 2.6 + 1, 0); j.pail.rotation.y = -a.t * 4;
    j.cow.position.y = 1.4 + sin(a.t * 1.7) * 0.24; j.door.position.y = 2 + sin(a.t * 1.3 + 2) * 0.2;
    j.face.position.y = 1.7 + sin(a.t * 2) * 0.05;
    r.body.rotation.x = clamp(a.move, 0, 1) * 0.12;
    r.body.position.y = a.hover || 0;
  };
}

/** Een valk vol bliksem. Als reus is het De Dondervogel. */
export function valk(r, m) {
  const c = m.skin, d = shade(c, 0.72), l = m.cloth, y = '#ffd84a', big = !!m.crest;
  const t = r.joint('trunk', 0, 0, 0, [[0.46, 0.42, 0.9, 0, 0, 0, c, T.FUR], [0.36, 0.3, 0.5, 0, -0.1, 0.2, l, T.FUR], [0.34, 0.1, 0.62, 0, 0, -0.7, d, T.FUR], [0.6, 0.08, 0.34, 0, 0, -0.98, y, T.FUR, { glow: 0.4 }], ...both((k) => zap(k * 0.24, 0, 0.1, 0.8).map(([w, h, q, x, yy, z, ...o]) => [q, h, w, x, yy, z, ...o]))]);
  r.joint('head', 0, 0.16, 0.5, [[0.34, 0.34, 0.36, 0, 0.06, 0.06, l, T.FUR], [0.36, 0.12, 0.38, 0, 0.24, 0.04, c, T.FUR], [0.15, 0.13, 0.22, 0, 0.02, 0.33, '#f0a03a', T.BONE], [0.11, 0.13, 0.09, 0, -0.06, 0.41, '#e0882a', T.BONE], ...both((k) => [[0.05, 0.1, 0.1, k * 0.17, 0.1, 0.14, '#fff6c0', T.PLAIN, { glow: 2 }], [0.06, 0.05, 0.2, k * 0.18, 0.19, 0.14, d, T.PLAIN, { r: [0.4, 0, 0] }]]), ...(big ? [0, 1, 2, 3].map((i) => [0.1, 0.5 - i * 0.06, 0.12, 0, 0.4 - i * 0.05, -0.02 - i * 0.12, y, T.FUR, { r: [-0.5 - i * 0.16, 0, 0], glow: 1 }]) : [])], t);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R', a = r.joint(`w${n}`, k * 0.2, 0.1, 0.12, [[0.8, 0.08, 0.6, k * 0.4, 0, -0.08, c, T.FUR], [0.8, 0.06, 0.34, k * 0.4, -0.01, -0.46, d, T.FUR]], t);
    r.joint(`t${n}`, k * 0.78, 0, 0, [[0.8, 0.07, 0.5, k * 0.38, 0, -0.1, l, T.FUR], ...[0, 1, 2, 3].map((i) => [0.17, 0.05, 0.72 - i * 0.06, k * (0.1 + i * 0.2), -0.01, -0.5 + i * 0.04, i % 2 ? d : y, T.FUR, { r: [0, k * (0.1 + i * 0.12), 0], glow: i % 2 ? 0 : 0.5 }])], a);
    r.joint(`foot${n}`, k * 0.12, -0.24, -0.1, [[0.07, 0.24, 0.07, 0, -0.08, 0, '#f0a03a', T.BONE], [0.2, 0.06, 0.22, 0, -0.2, 0.05, '#e0882a', T.BONE]], t);
  }
  size(r, big ? 1.5 : 0.9, big ? 0.85 : 0.55, 0.2, { low: big ? 1.1 : 0.4, light: '#ffe24a' });
  r.animate = (a) => {
    const { j } = r, at = max(0, lunge(a.atk)), f = sin(a.t * (a.dive ? 2 : big ? 3.4 : 7) + r.phase), q = a.dive ? -0.9 : f * 0.6 + 0.1;
    j.wL.rotation.set(0, a.dive ? -0.5 : 0, -q); j.wR.rotation.set(0, a.dive ? 0.5 : 0, q);
    j.tL.rotation.z = -q * 0.8 + 0.2; j.tR.rotation.z = q * 0.8 - 0.2;
    t.rotation.x = a.move * 0.16 + at * 0.6 + (a.dive ? 0.7 : 0) - (a.breath || 0) * 0.5;
    j.head.rotation.x = -t.rotation.x * 0.6 + at * 0.5;
    r.body.position.y = r.low * r.scale - f * 0.1 * r.scale + (a.hover || 0) - (a.kneel || 0) * 0.6 * r.scale;
  };
}

/** Een vonk. Ze zijn altijd met zijn tweeën. */
export function vonk(r, m) {
  const c = m.skin;
  r.mesh([[0.36, 0.36, 0.36, 0, 0, 0, W]], r.joint('core', 0, 0.9, 0), glowing(c, 2.6));
  r.joint('trunk', 0, 0.9, 0, [[0.56, 0.56, 0.56, 0, 0, 0, c, T.CRYSTAL, { r: [0.6, 0.78, 0], glow: 0.8 }], ...both((k) => [[0.09, 0.13, 0.04, k * 0.12, 0.05, 0.36, '#1c1826', T.PLAIN]])]);
  for (const k of [0, 1, 2]) r.mesh([[0.07, 1.3, 0.07, 0, 0, 0, W], [1, 0.06, 0.06, 0, 0, 0, W]], r.joint(`ray${k}`, 0, 0.9, 0), glowing(c, 1.8));
  size(r, 1.5, 0.42, 0.95, { light: c, low: 0.2 });
  r.animate = (a) => {
    const { j } = r, s = 1 + max(0, lunge(a.atk)) * 0.5 + sin(a.t * 23 + r.phase) * 0.08;
    for (const k of [0, 1, 2]) { j[`ray${k}`].rotation.set(a.t * 5 + k * 2, a.t * 3.4 + k, k * 1.1 + a.t * 2); j[`ray${k}`].scale.setScalar(0.5 + abs(sin(a.t * 9 + k * 2)) * 0.6); }
    j.trunk.scale.setScalar(s); j.core.rotation.set(a.t * 2, a.t * 3, 0);
    r.body.position.y = sin(a.t * 3 + r.phase) * 0.14 + (a.hover || 0);
  };
}

/** Een bui met een slecht humeur. */
export function bui(r, m) {
  const c = m.skin, d = shade(c, 0.84), t = r.joint('trunk', 0, 0, 0, [[1.5, 0.62, 0.9, 0, 0, 0, c, T.CLOTH], [0.9, 0.6, 0.8, -0.2, 0.42, -0.04, c, T.CLOTH], [0.66, 0.5, 0.66, 0.4, 0.34, 0, blend(c, W, 0.2), T.CLOTH], [0.6, 0.44, 0.7, -0.8, -0.04, 0, d, T.CLOTH], [0.6, 0.44, 0.7, 0.8, -0.04, 0, d, T.CLOTH], [1.2, 0.2, 0.7, 0, -0.36, 0, shade(c, 0.7), T.CLOTH],
    ...both((k) => [[0.2, 0.22, 0.06, k * 0.27, 0.12, 0.46, W, T.PLAIN, { glow: 0.8 }], [0.09, 0.12, 0.05, k * 0.23, 0.08, 0.5, '#1c1826'], [0.34, 0.08, 0.08, k * 0.28, 0.28, 0.48, '#3a4460', T.PLAIN, { r: [0, 0, k * 0.42] }]]), [0.36, 0.07, 0.06, 0, -0.14, 0.47, '#3a4460', T.PLAIN], ...both((k) => [[0.07, 0.12, 0.06, k * 0.18, -0.19, 0.47, '#3a4460', T.PLAIN]])]);
  for (let i = 0; i < 6; i++) r.joint(`h${i}`, -0.6 + i * 0.24, -0.5, (i % 2) * 0.3 - 0.15, [[0.11, 0.11, 0.11, 0, 0, 0, '#dff4ff', T.ICE, { r: [0.5, 0.5, 0], glow: 0.4 }]], t);
  size(r, 1.1, 0.75, 0.2, { low: 0.55 });
  r.animate = (a) => {
    const at = lunge(a.atk);
    t.scale.set(1 + max(0, -at) * 0.16, 1 - max(0, -at) * 0.16 + max(0, at) * 0.16, 1);
    t.rotation.set(max(0, at) * 0.3, 0, sin(a.t * 1.1 + r.phase) * 0.05);
    for (let i = 0; i < 6; i++) { const q = (a.t * 1.4 + i * 0.37) % 1; r.j[`h${i}`].position.y = -0.4 - q * 1.2; r.j[`h${i}`].scale.setScalar(1 - q * 0.6); }
    r.body.position.y = r.low * r.scale + sin(a.t * 1.4 + r.phase) * 0.12 + (a.hover || 0);
  };
}

/** De haan van een kerktoren. Hij staat altijd met zijn kop in de wind. */
export function weerhaan(r, m) {
  const c = m.skin, d = shade(c, 0.76);
  r.joint('pole', 0, 0, 0, [[0.5, 0.14, 0.5, 0, 0.07, 0, '#5a6478', T.METAL], [0.1, 0.9, 0.1, 0, 0.5, 0, '#5a6478', T.METAL], [1.5, 0.07, 0.07, 0, 0.62, 0, '#5a6478', T.METAL], [0.07, 0.07, 1.5, 0, 0.62, 0, '#5a6478', T.METAL], ...[0, 1, 2, 3].map((i) => [0.16, 0.2, 0.16, sin((i * PI) / 2) * 0.76, 0.62, cos((i * PI) / 2) * 0.76, i ? '#8a94a8' : '#e8584a', T.METAL])]);
  const t = r.joint('trunk', 0, 0.98, 0, [[0.2, 0.08, 1.9, 0, 0, 0.1, d, T.METAL], [0.3, 0.3, 0.2, 0, 0, 1.12, d, T.METAL, { r: [0, 0, PI / 4] }], [0.24, 0.52, 0.72, 0, 0.42, 0, c, T.METAL], [0.2, 0.5, 0.3, 0, 0.72, 0.36, c, T.METAL, { r: [0.3, 0, 0] }], ...[0, 1, 2, 3, 4].map((i) => [0.14, 0.72 - i * 0.05, 0.16, 0, 0.78 - i * 0.14, -0.46 - i * 0.05, i % 2 ? d : c, T.METAL, { r: [-0.5 - i * 0.24, 0, 0] }]), ...both((k) => [[0.08, 0.32, 0.5, k * 0.15, 0.44, -0.04, d, T.METAL, { r: [0.2, 0, 0] }]])]);
  r.joint('head', 0, 1, 0.5, [[0.22, 0.28, 0.28, 0, 0.06, 0, c, T.METAL], [0.1, 0.1, 0.24, 0, 0.04, 0.24, '#f0a03a', T.METAL], ...[0, 1, 2].map((i) => [0.07, 0.2 - i * 0.03, 0.12, 0, 0.27 - i * 0.03, 0.08 - i * 0.12, '#e8404a', T.PLAIN]), [0.08, 0.2, 0.1, 0, -0.16, 0.12, '#e8404a'], ...both((k) => [[0.04, 0.08, 0.08, k * 0.12, 0.1, 0.06, '#fff6c0', T.PLAIN, { glow: 1.4 }]])], t);
  size(r, 2.2, 0.55, 1.9);
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), hop = abs(sin(a.walk * 3.2)) * clamp(a.move, 0, 1);
    r.body.position.y = hop * 0.3 * r.scale + (a.hover || 0);
    j.pole.rotation.z = sin(a.walk * 3.2) * 0.16 * clamp(a.move, 0, 1);
    t.rotation.set(max(0, at) * 0.5 - max(0, -at) * 0.3, r.whirl ? a.t * 16 : 0, 0);
    j.head.rotation.x = max(0, at) * 0.6 - (r.crow ? 0.7 : 0) + sin(a.t * 3 + r.phase) * 0.05;
  };
}

/** Een kobold met hoogtevrees, aan een ballon. r.popped = de ballon is stuk. */
export function ballonkobold(r, m) {
  const c = m.skin, b = m.cloth, t = r.joint('trunk', 0, 0.62, 0, [[0.4, 0.44, 0.3, 0, 0.1, 0, '#7a5a9a', T.CLOTH], [0.46, 0.1, 0.34, 0, -0.08, 0, '#4a3420', T.CLOTH], [0.12, 0.12, 0.05, 0, -0.08, 0.17, GOLD, T.METAL]]);
  r.joint('head', 0, 0.36, 0, [[0.46, 0.4, 0.4, 0, 0.2, 0, c, T.SKIN], [0.12, 0.12, 0.2, 0, 0.16, 0.26, shade(c, 0.86), T.SKIN], [0.5, 0.2, 0.46, 0, 0.4, -0.02, '#8a5a34', T.CLOTH], [0.5, 0.12, 0.06, 0, 0.32, 0.22, '#c8b088', T.METAL], ...both((k) => [[0.34, 0.13, 0.08, k * 0.36, 0.24, -0.04, c, T.SKIN, { r: [0, 0, k * 0.3] }], [0.13, 0.13, 0.05, k * 0.12, 0.24, 0.21, '#fff6c0', T.PLAIN, { glow: 0.9 }], [0.05, 0.08, 0.05, k * 0.11, 0.23, 0.235, '#1c1826']]), [0.24, 0.08, 0.05, 0, 0.05, 0.2, '#3a1c24']], t);
  for (const k of [-1, 1]) { const n = k < 0 ? 'L' : 'R'; r.joint(`arm${n}`, k * 0.26, 0.24, 0, [[0.13, 0.42, 0.13, 0, -0.18, 0, c, T.SKIN]], t); r.joint(`leg${n}`, k * 0.12, -0.16, 0, [[0.15, 0.36, 0.16, 0, -0.18, 0, '#5a4430', T.CLOTH], [0.17, 0.12, 0.28, 0, -0.38, 0.05, '#3a2a1c', T.CLOTH]], t); }
  const up = r.joint('up', 0, 0.62, 0, [...balloon(0, 2.35, 0, 0.78, [b, '#fff2dc'], { rows: 7, n: 8 }), ...both((k) => [[0.03, 1.1, 0.03, k * 0.2, 0.9, 0, '#d8c49a', T.THATCH, { r: [0, 0, k * -0.02] }]])]);
  size(r, 1.3, 0.45, 0.95);
  r.animate = (a) => {
    const { j } = r, f = a.walk * 5, mv = clamp(a.move, 0, 1), at = lunge(a.atk), air = !r.popped;
    up.visible = air;
    up.rotation.set(0, 0, sin(a.t * 1.3 + r.phase) * 0.07);
    j.armL.rotation.x = air ? 2.9 : -0.3 - sin(f) * mv; j.armR.rotation.x = -max(0, -at) * 2.6 - max(0, at) * 0.8 + (air ? 0 : sin(f) * mv);
    j.legL.rotation.x = air ? 0.4 + sin(a.t * 5) * 0.4 : sin(f) * 0.9 * mv; j.legR.rotation.x = air ? 0.4 - sin(a.t * 5) * 0.4 : -sin(f) * 0.9 * mv;
    t.rotation.z = air ? sin(a.t * 1.3 + r.phase) * 0.12 : 0;
    r.body.position.y = (a.hover || 0) + (air ? 0 : abs(sin(f)) * 0.05 * mv);
  };
}

/** Een nachtmerrie: een zwart paard met vuur in haar manen. Ze komt alleen als je niet oplet. */
export function merrie(r, m) {
  const c = m.skin, f1 = m.cloth, f2 = blend(f1, W, 0.5), t = r.joint('trunk', 0, 1.22, 0, [[0.58, 0.62, 1.5, 0, 0, 0, c, T.FUR], [0.52, 0.5, 0.5, 0, 0.06, 0.62, shade(c, 1.2), T.FUR], [0.5, 0.34, 0.5, 0, -0.06, -0.54, shade(c, 0.86), T.FUR]]);
  const n = r.joint('neck', 0, 0.3, 0.72, [[0.34, 0.86, 0.42, 0, 0.3, 0.08, c, T.FUR, { r: [0.5, 0, 0] }], ...[0, 1, 2, 3, 4].map((i) => [0.12, 0.34, 0.3, 0, 0.14 + i * 0.18, -0.2 + i * 0.09, i % 2 ? f2 : f1, T.PLAIN, { r: [-0.5, 0, 0], glow: 1.6 }])], t);
  r.joint('head', 0, 0.72, 0.34, [[0.3, 0.34, 0.66, 0, 0, 0.2, c, T.FUR], [0.26, 0.22, 0.24, 0, -0.06, 0.52, shade(c, 1.3), T.FUR], [0.2, 0.04, 0.05, 0, -0.1, 0.65, f1, T.PLAIN, { glow: 1.4 }], ...both((k) => [[0.09, 0.22, 0.08, k * 0.1, 0.26, -0.02, c, T.FUR], [0.04, 0.09, 0.14, k * 0.155, 0.06, 0.2, f2, T.PLAIN, { glow: 2.4 }]])], n);
  r.joint('tail', 0, 0.14, -0.78, [0, 1, 2, 3].map((i) => [0.2 - i * 0.03, 0.34, 0.2, 0, -0.12 - i * 0.24, -0.08 - i * 0.06, i % 2 ? f2 : f1, T.PLAIN, { glow: 1.5 }]), t);
  for (const [q, x, z] of [['a', -0.2, 0.58], ['b', 0.2, 0.58], ['c', -0.2, -0.56], ['d', 0.2, -0.56]]) { const l = r.joint(`leg${q}`, x, 0.94, z, [[0.2, 0.52, 0.22, 0, -0.2, 0, c, T.FUR]]); r.joint(`shin${q}`, 0, -0.44, 0, [[0.14, 0.46, 0.15, 0, -0.2, 0, shade(c, 0.86), T.FUR], [0.22, 0.12, 0.24, 0, -0.42, 0.02, f1, T.PLAIN, { glow: 1.3 }]], l); }
  size(r, 2.2, 0.7, 1.9, { light: f1 });
  r.animate = (a) => {
    const { j } = r, run = clamp(a.charge ? 1.3 : a.move, 0, 1.4), f = a.walk * 2.7, at = lunge(a.atk), rear = max(0, -at);
    t.position.y = 1.22 + abs(sin(f)) * 0.1 * run; t.rotation.x = -rear * 0.7 + max(0, at) * 0.14;
    n.rotation.x = 0.1 + sin(f) * 0.08 * run + max(0, at) * 0.4 + (a.charge ? 0.4 : 0); j.head.rotation.x = 0.3 + sin(a.t * 1.6 + r.phase) * 0.05;
    j.tail.rotation.set(0.4 + run * 0.6, 0, sin(a.t * 4) * 0.16);
    for (const [q, p] of [['a', 0], ['b', 0.7], ['c', 3.4], ['d', 4.1]]) { j[`leg${q}`].rotation.x = sin(f + p) * 0.8 * run - (q < 'c' ? rear * 1.1 : 0); j[`shin${q}`].rotation.x = max(0, cos(f + p)) * 1.1 * run + (q < 'c' ? rear * 1.4 : 0); }
    r.body.position.y = a.hover || 0;
  };
}

/** Koning Bulder: vijf meter storm in een gestreepte pyjama, met een muts, een beer en wallen onder zijn ogen. */
export function bulder(r, m) {
  const sk = m.skin, p = m.cloth, q = '#f2f4fc', B = '#8a90b4', BL = '#a8aecc', bear = '#b8804a';
  const stripes = (w, h, d, x, y, z, n, o) => Array.from({ length: n }, (_, i) => [w / n + 0.004, h, d, x - w / 2 + ((i + 0.5) * w) / n, y, z, i % 2 ? p : q, T.CLOTH, o]);
  const hip = r.joint('hip', 0, 1, 0, stripes(1.3, 0.5, 0.96, 0, 0, 0, 7));
  const t = r.joint('torso', 0, 0.2, 0, [...stripes(1.5, 0.9, 1.1, 0, 0.44, 0.04, 9), ...stripes(1.24, 0.5, 0.9, 0, 1.06, 0, 7), [0.1, 1.2, 0.06, 0, 0.66, 0.6, q, T.CLOTH], ...[0.24, 0.62, 1].map((y) => [0.12, 0.12, 0.06, 0, y, 0.63, GOLD, T.METAL])], hip);
  r.joint('head', 0, 1.34, 0.08, [
    [0.72, 0.7, 0.66, 0, 0.32, 0, sk, T.SKIN], [0.24, 0.24, 0.26, 0, 0.32, 0.42, shade(sk, 0.9), T.SKIN], ...both((k) => [[0.14, 0.24, 0.2, k * 0.42, 0.34, 0, sk, T.SKIN], [0.16, 0.1, 0.05, k * 0.19, 0.44, 0.34, W, T.PLAIN, { glow: 0.4 }], [0.08, 0.09, 0.05, k * 0.17, 0.43, 0.36, '#2a3a6a', T.PLAIN], [0.2, 0.08, 0.05, k * 0.19, 0.35, 0.335, '#8a6a9a', T.SKIN], [0.3, 0.1, 0.12, k * 0.2, 0.57, 0.35, B, T.FUR, { r: [0, 0, k * 0.24] }]]),
    // Een baard als een onweerswolk
    [0.86, 0.34, 0.5, 0, 0.02, 0.18, B, T.FUR], [0.74, 0.4, 0.5, 0, -0.24, 0.24, BL, T.FUR], [0.5, 0.34, 0.4, 0, -0.52, 0.28, B, T.FUR], [0.56, 0.14, 0.2, 0, 0.16, 0.4, BL, T.FUR], ...zap(0.24, -0.2, 0.52, 0.8), ...zap(-0.2, -0.36, 0.5, 0.7),
    [0.8, 0.18, 0.74, 0, 0.7, 0, q, T.CLOTH],
  ], t);
  r.joint('cap', 0, 0.78, 0, [[0.7, 0.24, 0.64, 0, 0.08, 0, p, T.CLOTH], [0.54, 0.26, 0.5, 0.06, 0.3, -0.04, q, T.CLOTH]], r.j.head);
  r.joint('cap2', 0.1, 0.42, -0.06, [[0.4, 0.28, 0.38, 0.06, 0.1, 0, p, T.CLOTH, { r: [0, 0, -0.4] }], [0.28, 0.3, 0.28, 0.24, 0.2, 0, q, T.CLOTH, { r: [0, 0, -0.9] }], [0.2, 0.32, 0.2, 0.46, 0.12, 0, p, T.CLOTH, { r: [0, 0, -1.8] }], [0.28, 0.28, 0.28, 0.58, -0.1, 0, '#ffe08a', T.FUR, { glow: 0.3 }]], r.j.cap);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R', a = r.joint(`arm${n}`, k * 0.76, 1.1, 0, [[0.42, 0.3, 0.44, 0, 0, 0, q, T.CLOTH], [0.36, 0.7, 0.38, 0, -0.34, 0, p, T.CLOTH], [0.37, 0.16, 0.39, 0, -0.3, 0, q, T.CLOTH]], t);
    r.joint(`fore${n}`, 0, -0.66, 0, [[0.34, 0.6, 0.36, 0, -0.24, 0, q, T.CLOTH], [0.35, 0.14, 0.37, 0, -0.2, 0, p, T.CLOTH], [0.38, 0.12, 0.4, 0, -0.5, 0, p, T.CLOTH], [0.34, 0.32, 0.36, 0, -0.68, 0, sk, T.SKIN]], a);
    const l = r.joint(`leg${n}`, k * 0.34, -0.16, 0, stripes(0.46, 0.5, 0.5, 0, -0.2, 0, 3), hip);
    r.joint(`shin${n}`, 0, -0.42, 0, [...stripes(0.44, 0.3, 0.46, 0, -0.12, 0, 3), k > 0 ? [0.46, 0.2, 0.76, 0, -0.32, 0.12, '#e8584a', T.CLOTH] : [0.38, 0.18, 0.66, 0, -0.33, 0.1, sk, T.SKIN], ...(k > 0 ? [[0.3, 0.18, 0.3, 0, -0.2, 0.36, W, T.FUR]] : [0, 1, 2].map((i) => [0.1, 0.1, 0.1, -0.13 + i * 0.13, -0.36, 0.46, sk, T.SKIN]))], l);
  }
  // Rechts een kussen, links zijn beer
  r.joint('pillow', 0, -0.78, 0.1, [[1.1, 1.5, 0.44, 0, -0.62, 0.1, W, T.CLOTH], [0.9, 1.3, 0.56, 0, -0.62, 0.1, '#f2f6ff', T.CLOTH], ...both((k) => both((e) => [[0.16, 0.16, 0.2, k * 0.54, -0.62 + e * 0.74, 0.1, p, T.CLOTH]]))], r.j.foreR);
  r.joint('bear', 0, -0.84, 0.16, [[0.36, 0.4, 0.28, 0, -0.24, 0, bear, T.FUR], [0.34, 0.3, 0.3, 0, 0.1, 0, bear, T.FUR], [0.14, 0.12, 0.1, 0, 0.05, 0.17, '#e8c89a', T.FUR], [0.22, 0.24, 0.04, 0, -0.24, 0.14, '#e8c89a', T.FUR], ...both((k) => [[0.13, 0.13, 0.1, k * 0.15, 0.28, 0, bear, T.FUR], [0.12, 0.3, 0.13, k * 0.12, -0.54, 0.02, bear, T.FUR], [0.12, 0.28, 0.12, k * 0.24, -0.2, 0, bear, T.FUR, { r: [0, 0, k * 0.5] }], [0.05, 0.05, 0.03, k * 0.08, 0.13, 0.16, '#1c1826']])], r.j.foreL);
  r.height = 3.3 * r.scale; r.radius = 0.86 * r.scale; r.eye = 2.9 * r.scale; r.headBox = { y0: 2.5 * r.scale, r: 0.44 * r.scale }; r.mouth = { y: 2.5 * r.scale }; r.light = '#ffe24a';
  r.animate = (a) => {
    const { j } = r, f = a.walk * 1.5, mv = clamp(a.move, 0, 1), at = lunge(a.atk), up = max(0, -at), down = max(0, at), kn = a.kneel || 0, b = a.breath || 0, nap = r.nap || 0, w = sin(a.t * 1.2 + r.phase), roll = r.roll || 0;
    hip.position.y = 1 + abs(sin(f)) * 0.08 * mv - kn * 0.44 - nap * 0.5;
    hip.rotation.set(0, 0, sin(f) * 0.07 * mv);
    t.rotation.set(mv * 0.08 + down * 0.5 - up * 0.3 - b * 0.34 + kn * 0.3 + nap * 0.2, down * 0.4 - up * 0.5, w * 0.02);
    t.scale.set(1 + b * 0.08, 1 + w * 0.012 + b * 0.05, 1 + b * 0.12);
    j.head.rotation.set((nap ? 0.5 + w * 0.1 : 0.06) - b * 0.5 + kn * 0.4 - (a.look || 0), w * 0.06, nap * 0.3 + sin(a.t * 0.7) * 0.03);
    j.cap2.rotation.z = -w * 0.14 - mv * sin(f) * 0.2;
    j.armR.rotation.set(-0.2 - up * 2.5 - down * 0.7 - b * 0.4 - (r.clap ? 1.4 : 0), 0, 0.14 + b * 0.6 + (r.clap ? 0.5 - r.clap * 0.9 : 0)); j.foreR.rotation.x = -0.4 - up * 0.4 + down * 0.3;
    j.armL.rotation.set(-0.5 + sin(f) * 0.24 * mv - b * 0.4 - nap * 0.7 - (r.clap ? 0.9 : 0), 0, -0.14 - b * 0.6 - (r.clap ? 0.5 - r.clap * 0.9 : 0)); j.foreL.rotation.x = -1.1 - nap * 0.5;
    j.pillow.rotation.x = -0.6 + up * 0.7 - down * 0.4; j.pillow.visible = !r.empty;
    for (const [n, k] of [['L', 1], ['R', -1]]) { j[`leg${n}`].rotation.x = sin(f) * 0.6 * mv * k - kn * 1.3 - nap * 1.35; j[`shin${n}`].rotation.x = max(0, -sin(f) * k) * 0.7 * mv + kn * 1.7 + nap * 1.2; }
    r.body.rotation.set(0, 0, 0);
    r.body.position.y = a.hover || 0;
    if (roll) { r.body.rotation.z = roll; r.body.position.set(sin(roll) * 1.6 * r.scale, (1 - cos(roll)) * 0.5 * r.scale + abs(sin(roll)) * 0.6, 0); } else r.body.position.x = 0;
  };
}
