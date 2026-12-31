// De bewoners van het Verdronken Rijk: kwallen die denken dat het feest is, haaien met een petje, een duikerspak zonder duiker,
// en Keizer Octaaf, die nog altijd in bad zit.
import { T } from './textures.js';
import { blend, shade } from './build.js';
import { ghostly, glowing } from './material.js';
import { clamp, lerp } from '../core/util.js';

const { abs, cos, max, sin, PI } = Math, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Uithalen en toeslaan: van 0 naar -1 (achteruit) naar 1 (vooruit) en weer terug. */
const lunge = (k) => (k > 0 ? (k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.14)) * (1 - ease((k - 0.8) / 0.2))) : 0);
const W = '#ffffff', D = '#1c1826', GOLD = '#e8b84a', BRASS = '#c88a4a', DISCO = ['#ff5ac8', '#5ad8ff', '#ffe04a', '#7aff8a'];
const both = (f) => [-1, 1].flatMap(f);
const size = (r, h, w, eye, o = {}) => Object.assign(r, { height: h * r.scale, radius: w * r.scale, eye: eye * r.scale, headBox: { y0: eye * 0.8 * r.scale, r: w * 0.7 * r.scale }, ...o });
const eyes = (x, y, z, s = 1, c = D) => both((k) => [[0.16 * s, 0.18 * s, 0.05, k * x, y, z, W, T.PLAIN, { glow: 0.5 }], [0.08 * s, 0.1 * s, 0.05, k * x * 0.9, y, z + 0.02, c, T.PLAIN]]);

/** Een kwal met een discolamp erin. r.flash = hoe fel, van 0 tot 1. */
export function kwal(r, m) {
  const c = m.skin, g = ghostly(0.5), bell = r.joint('bell', 0, 1.1, 0), cores = DISCO.map((q, i) => { const j = r.joint(`core${i}`, 0, 0.1, 0, [], bell); r.mesh([[0.46, 0.34, 0.46, 0, 0, 0, W, T.PLAIN]], j, glowing(q, 1.5)); return j; });
  r.mesh([[1.1, 0.34, 1.1, 0, 0, 0, c, T.PLAIN], [0.94, 0.3, 0.94, 0, 0.3, 0, c, T.PLAIN], [0.6, 0.2, 0.6, 0, 0.52, 0, blend(c, W, 0.4), T.PLAIN], [1.22, 0.12, 1.22, 0, -0.2, 0, blend(c, W, 0.5), T.PLAIN]], bell, g);
  r.mesh(eyes(0.2, 0.06, 0.56), bell);
  const arms = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 2 * PI, R = i % 2 ? 0.4 : 0.26, k = i % 2 ? 0.07 : 0.13, col = i % 2 ? blend(c, W, 0.6) : c, u = r.joint(`u${i}`, sin(a) * R, -0.22, cos(a) * R, [[k, 0.4, k, 0, -0.2, 0, col, T.PLAIN, { glow: 0.2 }]], bell), v = r.joint(`v${i}`, 0, -0.4, 0, [[k * 0.8, 0.4, k * 0.8, 0, -0.2, 0, col, T.PLAIN, { glow: 0.3 }]], u); return [u, v, a]; });
  size(r, 1.9, 0.62, 1.2, { light: c });
  r.flash = 0;
  r.animate = (a) => {
    const s = sin(a.t * 3 + r.phase), f = r.flash, at = max(0, lunge(a.atk)), n = Math.floor(a.t * (f > 0 ? 14 : 2.4) + r.phase) % 4;
    cores.forEach((q, i) => { q.visible = i === n; q.scale.setScalar(1 + f * 0.9 + s * 0.1); q.rotation.y = a.t * 2; });
    bell.position.set(0, 1.1 + s * 0.09, at * 0.4);
    bell.scale.set(1 + s * 0.07 + f * 0.2, 1 - s * 0.12 + f * 0.1, 1 + s * 0.07 + f * 0.2);
    bell.rotation.set(a.move * 0.26 + at * 0.4, 0, sin(a.t * 0.9 + r.phase) * 0.1);
    for (const [u, v, q] of arms) { const w = sin(a.t * 3 + r.phase - 0.9 + q) * 0.22 - a.move * 0.4; u.rotation.set(cos(q) * -0.16 + w - at * 0.8, 0, sin(q) * 0.16); v.rotation.x = w * 1.6; }
    r.body.position.y = a.hover || 0;
  };
}

/** Een straathaai: petje achterstevoren, halsband met noppen en een gouden tand. */
export function haai(r, m) {
  const c = m.skin, q = m.cloth, u = '#e4ecf2', t = r.joint('trunk', 0, 0.8, 0, [[0.74, 0.62, 1.2, 0, 0, 0, c, T.PLAIN], [0.64, 0.24, 1.16, 0, -0.26, 0, u, T.PLAIN], [0.1, 0.5, 0.5, 0, 0.5, -0.1, shade(c, 0.86), T.PLAIN, { r: [-0.5, 0, 0] }], [0.8, 0.14, 0.22, 0, 0.02, 0.5, q, T.CLOTH], ...[-2, -1, 0, 1, 2].map((i) => [0.08, 0.1, 0.08, i * 0.16, 0.36 - abs(i) * 0.02, 0.5, GOLD, T.METAL])]);
  r.joint('head', 0, 0, 0.6, [[0.7, 0.4, 0.6, 0, 0.12, 0.24, c, T.PLAIN], [0.5, 0.26, 0.36, 0, 0.16, 0.64, c, T.PLAIN], [0.72, 0.2, 0.56, 0, 0.36, 0.1, q, T.CLOTH], [0.5, 0.06, 0.34, 0, 0.3, -0.3, shade(q, 0.8), T.CLOTH], ...both((k) => [[0.05, 0.12, 0.12, k * 0.36, 0.14, 0.4, W, T.PLAIN, { glow: 0.6 }], [0.06, 0.07, 0.07, k * 0.37, 0.13, 0.43, D], [0.06, 0.05, 0.22, k * 0.36, 0.24, 0.4, shade(c, 0.7), T.PLAIN, { r: [0.3, 0, 0] }]]), ...[-2, -1, 0, 1, 2].map((i) => [0.07, 0.12, 0.05, i * 0.1, -0.08, 0.74 - abs(i) * 0.05, i === 1 ? GOLD : W, i === 1 ? T.METAL : T.PLAIN])], t);
  r.joint('jaw', 0, -0.1, 0.14, [[0.56, 0.16, 0.6, 0, -0.08, 0.24, u, T.PLAIN], ...[-1.5, -0.5, 0.5, 1.5].map((i) => [0.07, 0.11, 0.05, i * 0.11, 0.04, 0.5, W, T.PLAIN])], r.j.head);
  const mid = r.joint('mid', 0, 0, -0.6, [[0.54, 0.48, 0.6, 0, 0, -0.26, c, T.PLAIN], [0.46, 0.18, 0.56, 0, -0.2, -0.26, u, T.PLAIN]], t);
  r.joint('tail', 0, 0, -0.54, [[0.26, 0.26, 0.4, 0, 0, -0.14, c, T.PLAIN], [0.09, 0.7, 0.3, 0, 0.26, -0.44, shade(c, 0.86), T.PLAIN, { r: [-0.6, 0, 0] }], [0.09, 0.46, 0.24, 0, -0.18, -0.4, shade(c, 0.86), T.PLAIN, { r: [0.7, 0, 0] }]], mid);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'finL' : 'finR', k * 0.36, -0.12, 0.2, [[0.6, 0.08, 0.32, k * 0.28, 0, -0.06, shade(c, 0.86), T.PLAIN, { r: [0, k * 0.4, 0] }]], t);
  size(r, 1.4, 0.66, 0.95);
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), ch = a.charge ? 1 : 0, w = sin(a.t * (4 + a.move * 6 + ch * 8) + r.phase), k = 0.14 + a.move * 0.14;
    t.rotation.set(-max(0, -at) * 0.3 + max(0, at) * 0.2, -w * k * 0.4, w * 0.06);
    t.position.set(0, 0.8 + sin(a.t * 1.7 + r.phase) * 0.06, max(0, at) * 0.4);
    j.head.rotation.set(-max(0, -at) * 0.4 - (a.look || 0) * 0.6, -w * k * 0.4, 0);
    j.jaw.rotation.x = 0.12 + max(0, -at) * 0.7 + ch * 0.6 + abs(sin(a.t * 0.7)) * 0.08;
    mid.rotation.y = w * k; j.tail.rotation.y = sin(a.t * (4 + a.move * 6 + ch * 8) + r.phase - 0.8) * k * 2.2;
    j.finL.rotation.z = 0.2 + w * 0.12; j.finR.rotation.z = -0.2 + w * 0.12;
    r.body.position.y = a.hover || 0;
  };
}

/** Een kogelvis. r.puff = hoe bol hij staat. */
export function kogelvis(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 0.7, 0), ball = r.joint('ball', 0, 0, 0, [[0.72, 0.56, 0.8, 0, 0.04, 0, c, T.PLAIN], [0.56, 0.72, 0.62, 0, 0, 0, c, T.PLAIN], [0.8, 0.4, 0.6, 0, 0.02, 0, c, T.PLAIN], [0.6, 0.3, 0.66, 0, -0.26, 0.02, q, T.PLAIN], ...[[-0.2, 0.36, 0.1], [0.16, 0.38, -0.12], [0.3, 0.24, 0.16], [-0.3, 0.22, -0.18]].map(([x, y, z]) => [0.13, 0.05, 0.13, x, y, z, shade(c, 0.66), T.PLAIN])], t), sp = r.joint('spikes', 0, 0, 0, [], ball);
  r.mesh(Array.from({ length: 30 }, (_, i) => { const y = 1 - ((i + 0.5) / 30) * 2, s = Math.sqrt(1 - y * y), a = i * 2.4, R = 0.46; return [0.05, 0.05, 0.3, cos(a) * s * R, y * R, sin(a) * s * R, i % 2 ? q : shade(c, 0.6), T.PLAIN, { r: [-Math.asin(y), Math.atan2(cos(a) * s, sin(a) * s), 0] }]; }), sp);
  r.joint('face', 0, 0.04, 0.4, [...eyes(0.22, 0.12, 0.03, 1.4), [0.2, 0.14, 0.12, 0, -0.1, 0.04, shade(c, 0.8), T.PLAIN], [0.12, 0.06, 0.06, 0, -0.1, 0.09, '#7a2a3a']], t);
  r.joint('tail', 0, 0.02, -0.42, [[0.16, 0.2, 0.2, 0, 0, -0.06, c, T.PLAIN], [0.05, 0.42, 0.26, 0, 0, -0.26, shade(c, 0.8), T.PLAIN]], t);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'finL' : 'finR', k * 0.38, -0.02, 0.08, [[0.26, 0.22, 0.05, k * 0.12, 0, -0.04, shade(c, 0.8), T.PLAIN]], t);
  size(r, 1.2, 0.55, 0.8);
  r.puff = 0;
  r.animate = (a) => {
    const { j } = r, p = r.puff, at = lunge(a.atk), k = 1 + p * 1.05 + (p > 0.9 ? sin(a.t * 20) * 0.02 : 0);
    ball.scale.set(k, k, k * (1 - p * 0.1)); sp.scale.setScalar(0.6 + p * 0.42);
    t.position.set(0, 0.7 + sin(a.t * 2.4 + r.phase) * 0.07 + p * 0.3, max(0, at) * 0.4);
    t.rotation.set(at * 0.3, sin(a.t * 6) * 0.05, r.spin || 0);
    j.face.position.z = 0.4 + p * 0.42; j.tail.position.z = -0.42 - p * 0.36; j.face.scale.setScalar(1 + p * 0.4);
    j.tail.rotation.y = sin(a.t * (9 + p * 12) + r.phase) * 0.5; j.finL.position.x = -0.38 - p * 0.42; j.finR.position.x = 0.38 + p * 0.42; j.finL.rotation.y = sin(a.t * 14) * 0.6; j.finR.rotation.y = -sin(a.t * 14) * 0.6;
    r.body.position.y = a.hover || 0;
  };
}

/** Een duikerspak met niemand erin. In de helm woont een goudvis. */
export function duiker(r, m) {
  const c = m.skin, q = m.cloth, hip = r.joint('hip', 0, 0.94, 0, [[0.62, 0.3, 0.44, 0, 0, 0, q, T.CLOTH], [0.68, 0.12, 0.5, 0, 0.08, 0, '#5a4028', T.CLOTH], [0.18, 0.16, 0.06, 0, 0.08, 0.26, c, T.METAL]]);
  const t = r.joint('torso', 0, 0.2, 0, [[0.74, 0.62, 0.5, 0, 0.28, 0, q, T.CLOTH], [0.92, 0.2, 0.62, 0, 0.62, 0, c, T.METAL], [0.3, 0.34, 0.16, 0, 0.3, 0.3, '#7a7a86', T.METAL], ...both((k) => [[0.1, 0.1, 0.06, k * 0.34, 0.64, 0.32, GOLD, T.METAL]])], hip);
  r.joint('head', 0, 0.72, 0, [[0.66, 0.56, 0.62, 0, 0.32, 0, c, T.METAL], [0.52, 0.72, 0.5, 0, 0.32, 0, c, T.METAL], [0.4, 0.4, 0.08, 0, 0.32, 0.32, shade(c, 0.8), T.METAL], [0.3, 0.3, 0.05, 0, 0.32, 0.36, '#123a4a', T.PLAIN, { glow: 0.3 }], ...both((k) => [[0.08, 0.26, 0.26, k * 0.34, 0.34, 0.02, shade(c, 0.8), T.METAL], [0.05, 0.18, 0.18, k * 0.37, 0.34, 0.02, '#123a4a', T.PLAIN]]), [0.2, 0.1, 0.2, 0, 0.7, 0, GOLD, T.METAL], [0.14, 0.14, 0.4, 0, 0.44, -0.44, '#3a3a44', T.CLOTH]], t);
  r.joint('vis', 0, 0.32, 0.385, [[0.12, 0.08, 0.03, 0, 0, 0, '#ff9a3a', T.PLAIN, { glow: 0.8 }], [0.05, 0.1, 0.03, -0.08, 0, 0, '#ffd08a', T.PLAIN, { glow: 0.8 }], [0.02, 0.02, 0.035, 0.03, 0.015, 0, D]], r.j.head);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R', a = r.joint(`arm${n}`, k * 0.46, 0.5, 0, [[0.28, 0.46, 0.3, 0, -0.18, 0, q, T.CLOTH]], t); r.joint(`fore${n}`, 0, -0.42, 0, [[0.26, 0.36, 0.28, 0, -0.14, 0, shade(q, 1.08), T.CLOTH], [0.3, 0.1, 0.32, 0, -0.3, 0, c, T.METAL], [0.26, 0.2, 0.28, 0, -0.44, 0, '#4a3a30', T.CLOTH]], a);
    const l = r.joint(`leg${n}`, k * 0.19, -0.1, 0, [[0.3, 0.42, 0.34, 0, -0.18, 0, q, T.CLOTH]], hip); r.joint(`shin${n}`, 0, -0.4, 0, [[0.28, 0.3, 0.32, 0, -0.1, 0, shade(q, 0.92), T.CLOTH], [0.36, 0.2, 0.56, 0, -0.34, 0.08, '#6a6a76', T.METAL]], l);
  }
  // Het anker, met een kort stuk ketting
  r.joint('anker', 0, -0.5, 0.06, [[0.1, 1.1, 0.1, 0, -0.5, 0, '#5a6070', T.METAL], [0.5, 0.1, 0.1, 0, -0.1, 0, '#5a6070', T.METAL], [0.7, 0.12, 0.12, 0, -1, 0, '#5a6070', T.METAL], ...both((k) => [[0.12, 0.34, 0.12, k * 0.38, -0.88, 0, '#5a6070', T.METAL, { r: [0, 0, k * 0.4] }]]), [0.2, 0.2, 0.06, 0, 0.12, 0, '#8a94a8', T.METAL]], r.j.foreR);
  size(r, 2.3, 0.5, 1.9);
  r.animate = (a) => {
    const { j } = r, f = a.walk * 2.6, mv = clamp(a.move, 0, 1), at = lunge(a.atk), up = max(0, -at), dn = max(0, at), w = sin(a.t * 1.1 + r.phase);
    hip.position.y = 0.94 + abs(sin(f)) * 0.07 * mv; hip.rotation.z = sin(f) * 0.09 * mv;
    t.rotation.set(mv * 0.1 + dn * 0.4 - up * 0.2, dn * 0.3 - up * 0.4, w * 0.03); j.head.rotation.set(-(a.look || 0), w * 0.12, 0);
    j.vis.position.set(sin(a.t * 0.9 + r.phase) * 0.07, 0.32 + sin(a.t * 1.7) * 0.05, 0.385); j.vis.rotation.y = cos(a.t * 0.9 + r.phase) > 0 ? 0 : PI;
    j.armR.rotation.set(-0.3 - up * 2.2 - dn * 0.6 - (r.swing || 0) * 2, 0, 0.14); j.foreR.rotation.x = -0.4 + dn * 0.3; j.armL.rotation.set(-0.2 + sin(f) * 0.4 * mv, 0, -0.16); j.foreL.rotation.x = -0.4;
    j.anker.visible = !r.empty; j.anker.rotation.z = (r.swing || 0) * a.t * 9;
    for (const [n, k] of [['L', 1], ['R', -1]]) { j[`leg${n}`].rotation.x = sin(f) * 0.55 * mv * k; j[`shin${n}`].rotation.x = max(0, -sin(f) * k) * 0.7 * mv; }
    r.body.position.y = a.hover || 0;
  };
}

/** Een murene in een kruik. Tot je dichtbij komt, zie je alleen de kruik. r.out = hoe ver hij eruit is. */
export function murene(r, m) {
  const c = m.skin, q = m.cloth, jar = r.joint('jar', 0, 0, 0, [[0.5, 0.14, 0.5, 0, 0.07, 0, shade(q, 0.8), T.CLOTH], [0.86, 0.5, 0.86, 0, 0.42, 0, q, T.CLOTH], [0.7, 0.26, 0.7, 0, 0.76, 0, q, T.CLOTH], [0.88, 0.1, 0.88, 0, 0.46, 0, '#f4e0b8', T.CLOTH], [0.44, 0.18, 0.44, 0, 0.96, 0, shade(q, 0.9), T.CLOTH], [0.58, 0.1, 0.58, 0, 1.08, 0, q, T.CLOTH], ...both((k) => [[0.1, 0.34, 0.12, k * 0.38, 0.9, 0, shade(q, 0.8), T.CLOTH, { r: [0, 0, k * 0.4] }]])]);
  const seg = []; let p = r.joint('n0', 0, 0.9, 0, [[0.34, 0.44, 0.34, 0, 0.16, 0, c, T.SCALE]], jar); seg.push(p);
  for (let i = 1; i < 5; i++) { p = r.joint(`n${i}`, 0, 0.36, 0, [[0.34 - i * 0.012, 0.42, 0.34 - i * 0.012, 0, 0.17, 0, i % 2 ? shade(c, 1.14) : c, T.SCALE], [0.08, 0.36, 0.2, 0, 0.17, -0.2, '#c8e08a', T.PLAIN], ...both((k) => [[0.06, 0.08, 0.06, k * 0.15, 0.1 + (i % 2) * 0.14, 0.1, '#e8f08a', T.PLAIN]])], p); seg.push(p); }
  r.joint('head', 0, 0.36, 0, [[0.4, 0.34, 0.56, 0, 0.08, 0.14, c, T.SCALE], [0.32, 0.16, 0.3, 0, 0.06, 0.52, shade(c, 1.1), T.SCALE], ...both((k) => [[0.05, 0.11, 0.12, k * 0.2, 0.14, 0.24, '#ffe04a', T.PLAIN, { glow: 1.2 }], [0.06, 0.1, 0.04, k * 0.21, 0.14, 0.26, D], [0.05, 0.14, 0.05, k * 0.1, -0.06, 0.6, W, T.PLAIN], [0.05, 0.1, 0.05, k * 0.14, -0.05, 0.44, W, T.PLAIN]])], p);
  r.joint('jaw', 0, -0.06, 0.06, [[0.32, 0.1, 0.56, 0, -0.03, 0.28, shade(c, 0.9), T.SCALE], ...both((k) => [[0.05, 0.11, 0.05, k * 0.11, 0.06, 0.46, W, T.PLAIN]])], r.j.head);
  size(r, 2.3, 0.55, 2);
  r.out = 1;
  r.animate = (a) => {
    const { j } = r, o = ease(r.out), at = lunge(a.atk), up = max(0, -at), dn = max(0, at), w = a.t * 2.4 + r.phase, h = abs(sin(a.walk * 3)) * a.move;
    seg.forEach((s, i) => { s.visible = o > 0.05; s.scale.setScalar(i ? 1 : max(0.01, o)); s.rotation.set((i ? 0.18 : -0.2) * o + sin(w - i * 0.8) * 0.1 - up * 0.22 + dn * (i ? 0.42 : 0.3), sin(w * 0.7 - i * 0.7) * 0.12, sin(w * 0.8 - i) * 0.1); });
    seg[0].position.y = 0.9 - (1 - o) * 0.5;
    j.head.rotation.set(-0.5 + up * 0.5 - dn * 1.1 + (1 - o) * 0.4, sin(w * 0.5) * 0.2, 0); j.jaw.rotation.x = 0.24 + up * 0.7 + sin(w) * 0.1 - dn * 0.2;
    jar.position.y = h * 0.3; jar.rotation.set(-a.move * 0.12 + dn * 0.2, 0, sin(a.walk * 3) * 0.14 * a.move + (r.shake || 0) * sin(a.t * 40) * 0.08);
    r.body.position.y = a.hover || 0;
  };
}

/** Een inktvis met een bril en een bonnenboekje. */
export function inktklerk(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 1.05, 0, [[0.56, 0.5, 0.5, 0, 0, 0, c, T.PLAIN], [0.5, 0.4, 0.46, 0, 0.4, -0.04, c, T.PLAIN], [0.38, 0.4, 0.36, 0, 0.74, -0.08, shade(c, 1.08), T.PLAIN], [0.2, 0.26, 0.2, 0, 1.02, -0.1, shade(c, 1.12), T.PLAIN], ...both((k) => [[0.34, 0.4, 0.06, k * 0.34, 0.76, -0.1, shade(c, 0.86), T.PLAIN, { r: [0, 0, k * -0.5] }], [0.2, 0.22, 0.05, k * 0.15, 0.06, 0.26, W, T.PLAIN, { glow: 0.5 }], [0.08, 0.1, 0.05, k * 0.13, 0.04, 0.28, D], [0.26, 0.04, 0.05, k * 0.15, 0.2, 0.29, D, T.METAL], [0.26, 0.04, 0.05, k * 0.15, -0.08, 0.29, D, T.METAL], [0.03, 0.26, 0.05, k * 0.28, 0.06, 0.29, D, T.METAL]]), [0.1, 0.04, 0.05, 0, 0.1, 0.29, D, T.METAL], [0.5, 0.1, 0.44, 0, -0.26, 0, W, T.CLOTH], [0.14, 0.34, 0.05, 0, -0.4, 0.24, '#e8404a', T.CLOTH]]);
  const arms = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * PI + 0.5, u = r.joint(`a${i}`, sin(a) * 0.18, -0.3, cos(a) * 0.16, [[0.13, 0.38, 0.13, 0, -0.17, 0, i % 2 ? c : shade(c, 0.88), T.PLAIN]], t); return [u, r.joint(`b${i}`, 0, -0.34, 0, [[0.1, 0.36, 0.1, 0, -0.16, 0, i % 2 ? c : shade(c, 0.88), T.PLAIN]], u), a]; });
  const pen = r.joint('armR', 0.3, -0.18, 0.1, [[0.12, 0.44, 0.12, 0, -0.18, 0, c, T.PLAIN]], t), book = r.joint('armL', -0.3, -0.18, 0.1, [[0.12, 0.44, 0.12, 0, -0.18, 0, c, T.PLAIN]], t);
  r.joint('pen', 0, -0.4, 0.04, [[0.05, 0.5, 0.05, 0, 0.12, 0, D, T.PLAIN], [0.14, 0.4, 0.03, 0.03, 0.3, 0, W, T.FEATHER, { r: [0, 0, -0.2] }], [0.03, 0.1, 0.03, 0, -0.16, 0, GOLD, T.METAL]], pen);
  r.joint('book', 0, -0.4, 0.1, [[0.4, 0.04, 0.5, 0, 0, 0, q, T.CLOTH], [0.36, 0.05, 0.46, 0, 0.02, 0, '#fff4d8', T.PAPER], ...[0, 1, 2].map((i) => [0.26, 0.02, 0.03, 0, 0.05, -0.12 + i * 0.12, D])], book);
  size(r, 2.1, 0.5, 1.2);
  r.animate = (a) => {
    const at = lunge(a.atk), up = max(0, -at), dn = max(0, at), w = a.t * 2.6 + r.phase, wr = r.write ? 1 : 0;
    t.position.y = 1.05 + sin(w * 0.7) * 0.07; t.rotation.set(a.move * 0.14 - up * 0.2 + dn * 0.2, 0, sin(w * 0.4) * 0.05);
    for (const [u, v, q2] of arms) { const s = sin(w + q2 * 2) * 0.2; u.rotation.set(cos(q2) * -0.3 - a.move * 0.3 + s, 0, sin(q2) * 0.3); v.rotation.set(s * 1.4, 0, 0); }
    pen.rotation.set(-1 - up * 1.4 + dn * 0.6 + wr * sin(a.t * 26) * 0.16, 0, -0.3 - wr * 0.5 + wr * sin(a.t * 19) * 0.14); book.rotation.set(-1.1, 0, 0.3 + wr * 0.2); r.j.book.rotation.x = 1.1;
    r.body.position.y = a.hover || 0;
  };
}

/** Een garnaal op een zeepaard, met een lans. r.off = het zeepaard is ervandoor. */
export function garnaal(r, m) {
  const c = m.cloth, s = m.skin, horse = r.joint('horse', 0, 1, 0, [[0.5, 0.62, 0.56, 0, 0, 0, c, T.SCALE], [0.42, 0.5, 0.46, 0, 0.48, 0.14, c, T.SCALE, { r: [0.3, 0, 0] }], [0.4, 0.4, 0.44, 0, -0.44, -0.06, shade(c, 0.94), T.SCALE], [0.3, 0.34, 0.34, 0, -0.74, 0.04, shade(c, 0.9), T.SCALE, { r: [-0.4, 0, 0] }], [0.22, 0.3, 0.22, 0, -0.92, 0.24, shade(c, 0.86), T.SCALE, { r: [-1, 0, 0] }], [0.16, 0.2, 0.16, 0, -0.82, 0.42, shade(c, 0.8), T.SCALE], [0.05, 0.6, 0.34, 0, 0.1, -0.42, '#ffe08a', T.PLAIN, { sway: 0.2 }], [0.56, 0.12, 0.5, 0, 0.24, -0.1, '#a8643a', T.CLOTH]]);
  r.joint('nek', 0, 0.74, 0.24, [[0.34, 0.36, 0.42, 0, 0.12, 0.04, c, T.SCALE], [0.18, 0.18, 0.46, 0, 0.06, 0.42, shade(c, 1.08), T.SCALE], [0.24, 0.2, 0.08, 0, 0.06, 0.66, shade(c, 0.9), T.SCALE], ...both((k) => [[0.05, 0.13, 0.13, k * 0.18, 0.18, 0.12, W, T.PLAIN, { glow: 0.5 }], [0.06, 0.07, 0.07, k * 0.19, 0.18, 0.14, D]]), ...[0, 1, 2].map((i) => [0.07, 0.2, 0.1, 0, 0.36 - i * 0.12, -0.06 - i * 0.12, '#ffe08a', T.PLAIN, { r: [-0.4 - i * 0.4, 0, 0] }])], horse);
  const ride = r.joint('rider', 0, 1.36, -0.12, [[0.34, 0.34, 0.36, 0, 0.1, 0, s, T.GILL], [0.32, 0.3, 0.34, 0, 0.36, 0.06, shade(s, 1.08), T.GILL], [0.3, 0.26, 0.3, 0, -0.06, -0.18, shade(s, 0.94), T.GILL], [0.24, 0.2, 0.24, 0, -0.2, -0.36, shade(s, 0.9), T.GILL], [0.4, 0.06, 0.24, 0, -0.26, -0.54, s, T.PLAIN], ...both((k) => [[0.08, 0.3, 0.08, k * 0.2, -0.14, 0.12, s, T.PLAIN], [0.08, 0.26, 0.08, k * 0.16, -0.1, -0.06, s, T.PLAIN]])]);
  r.joint('head', 0, 0.56, 0.08, [[0.34, 0.28, 0.4, 0, 0.1, 0.02, s, T.GILL], [0.12, 0.1, 0.3, 0, 0.16, 0.3, shade(s, 0.9), T.PLAIN], ...both((k) => [[0.1, 0.12, 0.1, k * 0.18, 0.2, 0.16, D, T.PLAIN, { glow: 0.2 }], [0.02, 0.02, 0.9, k * 0.1, 0.36, 0.5, shade(s, 0.8), T.PLAIN, { r: [-0.5, k * 0.3, 0] }]]), [0.38, 0.18, 0.4, 0, 0.3, -0.02, '#a8b4c0', T.METAL], [0.08, 0.3, 0.34, 0, 0.46, -0.06, '#e8404a', T.FEATHER]], ride);
  r.joint('armR', 0.22, 0.4, 0.06, [[0.1, 0.3, 0.1, 0, -0.1, 0, s, T.PLAIN]], ride); r.joint('lans', 0.02, -0.24, 0.04, [[0.09, 0.09, 2.5, 0, 0, 0.7, '#e8e4d8', T.PLANK], [0.26, 0.26, 0.1, 0, 0, 0.16, GOLD, T.METAL], [0.13, 0.13, 0.4, 0, 0, 2, '#c8d4e0', T.METAL]], r.j.armR); r.joint('armL', -0.22, 0.4, 0.06, [[0.1, 0.3, 0.1, 0, -0.1, 0.06, s, T.PLAIN, { r: [-0.5, 0, 0] }]], ride);
  size(r, 2.4, 0.6, 1.8);
  r.animate = (a) => {
    const { j } = r, w = a.t * 2.2 + r.phase, at = lunge(a.atk), up = max(0, -at), dn = max(0, at), ch = a.charge ? 1 : 0, g = sin(a.walk * 3), off = r.off ? 1 : 0;
    horse.visible = !off; horse.position.y = 1 + sin(w) * 0.05 + abs(g) * 0.14 * a.move; horse.rotation.set(-0.06 + a.move * 0.16 + ch * 0.2, 0, 0); j.nek.rotation.x = 0.2 - up * 0.3 + sin(w) * 0.06;
    ride.position.set(0, off ? 0.52 : 1.36 + sin(w) * 0.05 + abs(g) * 0.16 * a.move, off ? 0 : -0.12); ride.rotation.x = a.move * 0.1 + dn * 0.2 + ch * 0.24 - (off ? 0.2 : 0); j.head.rotation.x = -(a.look || 0) - ch * 0.2;
    j.armR.rotation.set(-0.2 - up * 0.3, 0, 0); j.lans.position.z = 0.04 - up * 0.5 + dn * 0.8; j.lans.rotation.x = (1 - ch) * -0.34 + dn * 0.34 + 0.2; j.lans.visible = true;
    r.body.position.y = a.hover || 0;
  };
}

/** Een zeester die zichzelf gooit. r.spin = hoe hard hij draait. */
export function werpster(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 0.92, 0), star = r.joint('star', 0, 0, 0, [[0.5, 0.5, 0.3, 0, 0, 0, c, T.CAP], [0.36, 0.62, 0.28, 0, 0, 0, c, T.CAP]], t);
  const arms = Array.from({ length: 5 }, (_, i) => { const a = (i * 2 * PI) / 5, u = r.joint(`a${i}`, sin(a) * 0.24, cos(a) * 0.24, 0, [[0.34, 0.5, 0.26, 0, 0.2, 0, c, T.CAP], [0.1, 0.1, 0.05, 0, 0.16, 0.13, q, T.PLAIN], [0.08, 0.08, 0.05, 0, 0.34, 0.13, q, T.PLAIN], [0.22, 0.3, 0.2, 0, 0.54, 0, shade(c, 1.08), T.CAP]], star); u.rotation.z = -a; return u; });
  r.joint('face', 0, 0.02, 0.17, [...eyes(0.11, 0.06, 0, 0.9), [0.56, 0.1, 0.04, 0, 0.22, -0.01, '#e8404a', T.CLOTH], [0.16, 0.05, 0.04, 0, -0.1, 0, '#7a2a1a']], t);
  size(r, 1.7, 0.5, 1);
  r.animate = (a) => {
    const at = lunge(a.atk), up = max(0, -at), dn = max(0, at), f = a.walk * 2.8, s = r.spin || 0;
    t.position.set(0, 0.92 + abs(sin(f)) * 0.1 * a.move, 0); t.rotation.set(s ? PI / 2 : dn * 0.3 - up * 0.2, 0, s ? a.t * 24 : sin(f) * 0.16 * a.move);
    star.rotation.z = up * -0.8 + dn * 2.2; r.j.face.visible = true;
    [2, 3].forEach((i, n) => { arms[i].rotation.x = s ? 0 : sin(f + n * PI) * 0.7 * a.move; }); [1, 4].forEach((i, n) => { arms[i].rotation.z = -((i * 2 * PI) / 5) + sin(a.t * 3 + r.phase + n) * 0.14; });
    r.body.position.y = a.hover || 0;
  };
}

/** Een kraanvogel. Het is allebei. */
export function kraanvogel(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 1.2, 0, [[0.52, 0.48, 0.86, 0, 0, 0, c, T.FEATHER], [0.4, 0.3, 0.4, 0, 0.06, -0.54, c, T.FEATHER], ...[-1, 0, 1].map((i) => [0.14, 0.06, 0.6, i * 0.14, 0, -0.86, i ? '#3a4460' : D, T.FEATHER, { r: [0.3, -i * 0.2, 0] }])]);
  r.joint('neck', 0, 0.2, 0.4, [[0.2, 0.5, 0.2, 0, 0.2, 0.06, q, T.METAL, { r: [0.2, 0, 0] }], [0.26, 0.1, 0.26, 0, -0.02, 0, shade(q, 0.8), T.METAL], [0.2, 0.5, 0.2, 0, 0.6, 0.12, q, T.METAL], [0.28, 0.12, 0.28, 0, 0.82, 0.12, shade(q, 0.8), T.METAL]], t);
  r.joint('head', 0, 0.96, 0.12, [[0.3, 0.3, 0.36, 0, 0, 0.02, q, T.METAL], [0.2, 0.2, 0.44, 0, 0.02, 0.36, q, T.METAL], [0.22, 0.28, 0.22, 0, -0.1, 0.56, q, T.METAL], [0.26, 0.08, 0.26, 0, -0.24, 0.56, shade(q, 0.8), T.METAL], [0.1, 0.18, 0.1, 0, 0.22, 0, shade(q, 0.8), T.METAL], ...both((k) => [[0.05, 0.1, 0.1, k * 0.16, 0.05, 0.08, W, T.PLAIN, { glow: 0.6 }], [0.06, 0.05, 0.06, k * 0.17, 0.05, 0.1, D]])], r.j.neck);
  r.joint('knop', 0, 0.32, 0, [[0.5, 0.09, 0.12, 0, 0, 0, '#e8404a', T.PLAIN], [0.12, 0.09, 0.5, 0, 0, 0, '#3a8ae0', T.PLAIN]], r.j.head); r.joint('drup', 0, -0.4, 0.56, [], r.j.head); r.mesh([[0.08, 0.12, 0.08, 0, 0, 0, W, T.PLAIN]], r.j.drup, glowing('#a8ecff', 1.2));
  for (const k of [-1, 1]) { const n = k < 0 ? 'L' : 'R', w = r.joint(`wing${n}`, k * 0.26, 0.12, 0.1, [[0.7, 0.08, 0.6, k * 0.32, 0, -0.06, c, T.FEATHER]], t); r.joint(`tip${n}`, k * 0.64, 0, 0, [[0.6, 0.06, 0.5, k * 0.28, 0, -0.1, '#e0e8ec', T.FEATHER], [0.3, 0.05, 0.4, k * 0.62, 0, -0.14, '#3a4460', T.FEATHER]], w); r.joint(`leg${n}`, k * 0.13, -0.22, -0.1, [[0.07, 0.7, 0.07, 0, -0.32, 0, q, T.METAL], [0.24, 0.05, 0.3, 0, -0.68, 0.06, q, T.METAL]], t); }
  size(r, 2.5, 0.55, 2.2);
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), up = max(0, -at), dn = max(0, at), w = a.t * 6.4 + r.phase, f = sin(w), st = r.steam || 0;
    t.position.y = 1.2 + f * -0.09; t.rotation.set(0.1 + a.move * 0.2 + dn * 0.3, 0, 0);
    for (const [n, k] of [['L', -1], ['R', 1]]) { j[`wing${n}`].rotation.z = k * (f * 0.5 + 0.12); j[`tip${n}`].rotation.z = k * (sin(w - 0.9) * 0.5); j[`leg${n}`].rotation.x = 0.7 + a.move * 0.4 + sin(a.t * 2 + k) * 0.08; }
    j.neck.rotation.x = -0.2 - up * 0.5 + dn * 0.9 - (a.look || 0) * 0.5; j.head.rotation.x = 0.2 + up * 0.3 - dn * 0.5 + st * 0.2; j.knop.rotation.y = a.t * (0.4 + st * 9);
    const d = (a.t * 0.9 + r.phase) % 1; j.drup.position.y = -0.36 - d * d * 1.8; j.drup.visible = d < 0.8;
    r.body.position.y = a.hover || 0;
  };
}

/** Een zeeschildpad die nergens heen hoeft. */
export function schildpad(r, m) {
  const c = m.skin, q = m.cloth, t = r.joint('trunk', 0, 0.5, 0, [[1, 0.24, 1.2, 0, 0, 0, shade(c, 0.9), T.PLAIN], [1.06, 0.2, 1.1, 0, 0.16, 0, q, T.SCALE], [0.8, 0.2, 0.86, 0, 0.32, 0, shade(q, 1.12), T.SCALE], [0.46, 0.12, 0.5, 0, 0.44, 0, q, T.SCALE], [0.14, 0.1, 0.2, 0, -0.02, -0.66, c, T.PLAIN]]);
  r.joint('head', 0, 0.04, 0.6, [[0.34, 0.3, 0.42, 0, 0.04, 0.16, c, T.SCALE], [0.2, 0.12, 0.12, 0, 0, 0.4, shade(c, 0.8), T.PLAIN], ...both((k) => [[0.04, 0.09, 0.09, k * 0.17, 0.1, 0.24, D]])], t);
  for (const [n, k, z, l] of [['a', -1, 0.36, 0.9], ['b', 1, 0.36, 0.9], ['c', -1, -0.44, 0.46], ['d', 1, -0.44, 0.46]]) r.joint(`f${n}`, k * 0.46, -0.04, z, [[l, 0.08, 0.34, k * l * 0.46, 0, -0.06, c, T.SCALE, { r: [0, k * 0.4, 0] }]], t);
  size(r, 1.1, 0.6, 0.7);
  r.animate = (a) => { const { j } = r, w = sin(a.t * 1.5 + r.phase); t.position.y = 0.5 + 0.7 + w * 0.12; t.rotation.x = -w * 0.08; j.head.rotation.x = w * 0.1 + (a.graze || 0) * 0.4; for (const [n, k] of [['a', -1], ['b', 1]]) j[`f${n}`].rotation.set(0, 0, k * (w * 0.5 + 0.1)); for (const [n, k] of [['c', -1], ['d', 1]]) j[`f${n}`].rotation.z = -k * w * 0.3; r.body.position.y = a.hover || 0; };
}

/** Een badeendje. Het kwaakt niet, het piept. r.fuse = hoe rood hij gloeit. */
export function badeend(r, m) {
  const c = m.skin, t = r.joint('trunk', 0, 0.42, 0, [[0.9, 0.5, 1.1, 0, 0, 0, c, T.PLAIN], [0.74, 0.7, 0.86, 0, 0, 0, c, T.PLAIN], [0.4, 0.4, 0.34, 0, 0.22, -0.58, c, T.PLAIN, { r: [-0.6, 0, 0] }], ...both((k) => [[0.12, 0.34, 0.6, k * 0.48, 0.06, -0.04, shade(c, 0.9), T.PLAIN]])]);
  r.joint('head', 0, 0.62, 0.26, [[0.62, 0.58, 0.6, 0, 0, 0, c, T.PLAIN], [0.36, 0.12, 0.3, 0, -0.06, 0.4, '#ff8a2a', T.PLAIN], [0.32, 0.06, 0.24, 0, -0.14, 0.38, '#e86a1a', T.PLAIN], ...both((k) => [[0.1, 0.14, 0.05, k * 0.2, 0.08, 0.3, D], [0.04, 0.04, 0.05, k * 0.19, 0.12, 0.32, W, T.PLAIN, { glow: 1 }]])], t);
  const hot = r.joint('hot', 0, 0.5, 0); r.mesh([[1, 0.8, 1.2, 0, -0.04, 0, W, T.PLAIN], [0.7, 0.66, 0.7, 0, 0.56, 0.26, W, T.PLAIN]], hot, glowing('#ff4a2a', 1.6, 0.5));
  size(r, 1.4, 0.55, 1.1);
  r.animate = (a) => { const w = sin(a.t * 5 + r.phase), f = r.fuse || 0; t.rotation.set(0, 0, w * 0.1); t.position.y = 0.42 + abs(sin(a.walk * 3)) * 0.3 * a.move; r.j.head.rotation.set(0, sin(a.t * 1.3) * 0.3, 0); hot.visible = f > 0 && sin(a.t * (12 + f * 30)) > 0; t.scale.setScalar(1 + f * 0.2); r.body.position.y = a.hover || 0; };
}

/** De Kluizenaar: een heremietkreeft in een bankkluis. r.shut = hoe ver hij binnen zit. */
export function kluizenaar(r, m) {
  const c = m.skin, q = m.cloth, v = r.joint('vault', 0, 1.2, -0.5, [[1.9, 1.7, 1.7, 0, 0.2, 0, q, T.METAL], [2, 0.16, 1.8, 0, 1.06, 0, shade(q, 0.8), T.RIVET], [2, 0.16, 1.8, 0, -0.62, 0, shade(q, 0.8), T.RIVET], ...both((k) => [[0.16, 1.7, 1.8, k * 0.96, 0.2, 0, shade(q, 0.86), T.RIVET], [0.4, 0.4, 0.06, k * 0.4, 0.5, -0.88, shade(q, 0.8), T.METAL]]), [1.2, 1.2, 0.06, 0, 0.2, 0.86, '#14101c', T.PLAIN], [0.5, 0.24, 0.04, 0.5, 1.02, 0.92, '#fff4d8', T.PAPER], ...[[0.6, 1.2, 0.2], [-0.4, 1.18, -0.3], [0, 1.2, 0.5]].map(([x, y, z]) => [0.3, 0.12, 0.3, x, y, z, GOLD, T.METAL])]);
  const door = r.joint('door', -0.62, 0.2, 0.92, [[1.24, 1.24, 0.2, 0.62, 0, 0, shade(q, 1.12), T.METAL], [0.9, 0.9, 0.08, 0.62, 0, 0.12, q, T.METAL, { r: [0, 0, 0.78] }], [0.1, 0.8, 0.1, 0.62, 0, 0.22, GOLD, T.METAL], [0.8, 0.1, 0.1, 0.62, 0, 0.22, GOLD, T.METAL], [0.24, 0.24, 0.14, 0.62, 0, 0.22, GOLD, T.METAL]], v);
  const t = r.joint('trunk', 0, 0.95, 0.5, [[0.9, 0.56, 0.7, 0, 0, 0, c, T.SCALE], [0.7, 0.4, 0.4, 0, 0.1, 0.4, shade(c, 1.08), T.SCALE], [0.3, 0.1, 0.1, 0, -0.08, 0.62, '#3a1a14']]);
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'eyeL' : 'eyeR', k * 0.2, 0.28, 0.5, [[0.08, 0.4, 0.08, 0, 0.16, 0, c, T.PLAIN], [0.2, 0.22, 0.2, 0, 0.44, 0, W, T.PLAIN, { glow: 0.5 }], [0.09, 0.11, 0.05, 0, 0.44, 0.1, D]], t);
    const big = k > 0 ? 1.3 : 0.9, a = r.joint(k < 0 ? 'armL' : 'armR', k * 0.5, 0, 0.3, [[0.26 * big, 0.26 * big, 0.6 * big, k * 0.08, 0, 0.24 * big, c, T.SCALE]], t); r.joint(k < 0 ? 'clawL' : 'clawR', k * 0.08, 0, 0.56 * big, [[0.5 * big, 0.44 * big, 0.6 * big, 0, 0, 0.24 * big, shade(c, 1.08), T.SCALE], [0.2 * big, 0.16 * big, 0.5 * big, -0.13 * big, -0.1 * big, 0.66 * big, shade(c, 1.1), T.PLAIN]], a); r.joint(k < 0 ? 'nipL' : 'nipR', 0, 0.12 * big, 0.46 * big, [[0.24 * big, 0.16 * big, 0.56 * big, 0.08 * big, 0.02, 0.24 * big, shade(c, 0.9), T.PLAIN]], r.j[k < 0 ? 'clawL' : 'clawR']);
    for (let i = 0; i < 3; i++) r.joint(`l${k}${i}`, k * 0.46, -0.1, 0.14 - i * 0.34, [[0.7, 0.14, 0.16, k * 0.3, 0.08, 0, c, T.SCALE, { r: [0, 0, k * 0.4] }], [0.14, 0.86, 0.14, k * 0.68, -0.22, 0, shade(c, 0.9), T.SCALE, { r: [0, 0, k * -0.2] }]], t);
  }
  size(r, 2.4, 1.15, 1.6);
  r.shut = 0;
  r.animate = (a) => {
    const { j } = r, s = ease(r.shut || 0), at = lunge(a.atk), up = max(0, -at), dn = max(0, at), f = a.walk * 2, w = sin(a.t * 1.4 + r.phase), dz = r.dizzy ? 1 : 0;
    v.position.y = 1.2 - s * 0.36 + abs(sin(f)) * 0.06 * a.move; v.rotation.set((a.kneel || 0) * 0.2, 0, sin(f) * 0.05 * a.move + (r.rattle || 0) * sin(a.t * 44) * 0.05); door.rotation.y = -(1 - s) * 1.9;
    t.position.set(0, 0.95 - s * 0.1 + abs(cos(f)) * 0.05 * a.move, lerp(0.5, -0.5, s)); t.scale.setScalar(lerp(1, 0.6, s)); t.visible = s < 0.95; t.rotation.set(up * -0.2 + dn * 0.2 + (a.kneel || 0) * 0.3, 0, dz * w * 0.2);
    j.eyeL.rotation.set(w * 0.1, 0, 0.2 + dz * sin(a.t * 5) * 0.5); j.eyeR.rotation.set(-w * 0.1, 0, -0.2 + dz * cos(a.t * 5) * 0.5);
    j.armR.rotation.set(-up * 1.5 + dn * 0.4, up * 0.3 - dn * 0.4, 0); j.armL.rotation.set(-0.1 + w * 0.06 - (a.breath || 0) * 0.8, 0.2, 0); j.nipR.rotation.x = -0.5 * (0.5 + 0.5 * sin(a.t * 2)) - up * 0.4 + dn * 0.3; j.nipL.rotation.x = -0.4 * (0.5 + 0.5 * sin(a.t * 3));
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) j[`l${k}${i}`].rotation.set(0, sin(f + i * 2 + (k > 0 ? PI : 0)) * 0.4 * a.move, 0);
    r.body.position.y = a.hover || 0;
  };
}

/** Keizer Octaaf de Achtste, in bad. De badkuip loopt op vier leeuwenpoten. */
export function octaaf(r, m) {
  const c = m.skin, q = m.cloth, lit = shade(c, 1.16), tub = r.joint('tub', 0, 0.62, 0, [[2.5, 0.9, 1.7, 0, 0.36, 0, q, T.PLAIN], [2.1, 0.9, 2, 0, 0.36, 0, q, T.PLAIN], [2.2, 0.3, 1.5, 0, -0.16, 0, shade(q, 0.88), T.PLAIN], [2.76, 0.16, 1.9, 0, 0.84, 0, GOLD, T.METAL], [2.3, 0.16, 2.2, 0, 0.84, 0, GOLD, T.METAL], [2.2, 0.06, 1.76, 0, 0.9, 0, '#8ae8f4', T.WATER, { glow: 0.5 }], [0.7, 0.4, 0.08, 0, 0.36, 1.02, GOLD, T.METAL], ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7, R = 0.94; return [0.34 + (i % 3) * 0.1, 0.24, 0.3 + (i % 2) * 0.12, sin(a) * R, 0.98 + (i % 2) * 0.05, cos(a) * R * 0.8, W, T.CLOTH, { glow: 0.15 }]; })]);
  for (const [n, x, z] of [['a', -0.9, 0.62], ['b', 0.9, 0.62], ['c', -0.9, -0.62], ['d', 0.9, -0.62]]) r.joint(`paw${n}`, x, 0.5, z, [[0.24, 0.4, 0.24, 0, -0.12, 0, GOLD, T.METAL], [0.36, 0.18, 0.46, 0, -0.4, 0.08, GOLD, T.METAL], ...[-1, 0, 1].map((i) => [0.09, 0.1, 0.12, i * 0.11, -0.43, 0.32, '#fff4d0', T.PLAIN])]);
  const t = r.joint('torso', 0, 1.6, 0, [[1.1, 0.5, 1, 0, 0, 0, c, T.PLAIN]]);
  r.joint('head', 0, 0.24, 0, [[1.24, 1, 1.12, 0, 0.5, 0, c, T.PLAIN], [1.1, 0.5, 1.2, 0, 0.5, 0, c, T.PLAIN], [1.02, 0.5, 0.96, 0, 1.1, -0.06, c, T.PLAIN], ...both((k) => [[0.32, 0.36, 0.08, k * 0.28, 0.5, 0.6, W, T.PLAIN, { glow: 0.4 }], [0.15, 0.22, 0.06, k * 0.25, 0.48, 0.65, D], [0.42, 0.12, 0.12, k * 0.29, 0.74, 0.6, shade(c, 0.76), T.PLAIN, { r: [0, 0, k * 0.2] }], [0.5, 0.14, 0.1, k * 0.22, 0.16, 0.64, '#5a4a8a', T.FUR, { r: [0, 0, k * -0.3] }], [0.2, 0.16, 0.1, k * 0.5, 0.22, 0.6, '#5a4a8a', T.FUR, { r: [0, 0, k * 0.6] }]]), [0.3, 0.1, 0.06, 0, 0.04, 0.62, '#4a1a3a'], ...[[0.4, 1.2, 0.36], [-0.44, 0.96, 0.4], [0.5, 0.86, 0.1]].map(([x, y, z]) => [0.16, 0.16, 0.16, x, y, z, lit, T.PLAIN]),
    // Een badmuts met stippen, en daarbovenop toch zijn kroon
    [1.12, 0.36, 1.06, 0, 1.34, -0.06, '#ff8ab8', T.PLAIN], [0.9, 0.24, 0.86, 0, 1.6, -0.06, '#ff8ab8', T.PLAIN], [1.2, 0.12, 1.14, 0, 1.18, -0.06, W, T.CLOTH], ...[0, 1, 2, 3, 4, 5].map((i) => [0.16, 0.16, 0.05, sin(i) * 0.5, 1.4, cos(i) * 0.5 - 0.06, W, T.PLAIN, { r: [0, i, 0] }])], t);
  r.joint('crown', 0, 1.74, -0.06, [[0.8, 0.2, 0.8, 0, 0.08, 0, GOLD, T.METAL], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * PI) / 3; return [0.17, 0.3, 0.1, sin(a) * 0.36, 0.28, cos(a) * 0.36, GOLD, T.METAL, { r: [0, a, 0] }]; }), [0.14, 0.14, 0.08, 0, 0.08, 0.42, '#5ad8ff', T.CRYSTAL]], r.j.head);
  // Acht armen van vier stukken, met zuignappen aan de onderkant
  const arms = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 2 * PI + PI / 8, seg = []; let p = r.joint(`s${i}`, sin(a) * 0.8, 1.56, cos(a) * 0.66); p.rotation.y = a;
    for (let n = 0; n < 5; n++) { const w = 0.4 - n * 0.058, l = 0.52; p = r.joint(`s${i}${n}`, 0, 0, n ? l - 0.06 : 0.04, [[w, w, l, 0, 0, l / 2 - 0.03, n % 2 ? shade(c, 0.94) : c, T.PLAIN], ...[0.14, 0.38].map((z) => [w * 0.5, 0.05, 0.12, 0, -w / 2 - 0.02, z, blend(c, W, 0.6), T.PLAIN])], p); seg.push(p); }
    return { seg, a };
  });
  // In de ene hand een rugborstel, in de andere een stuk zeep aan een touw
  r.mesh([[0.1, 0.1, 1.2, 0, 0.1, 0.5, '#c89a5e', T.PLANK], [0.36, 0.14, 0.5, 0, 0.12, 1.2, '#c89a5e', T.PLANK], [0.32, 0.16, 0.46, 0, 0, 1.2, W, T.FUR]], arms[0].seg[4]); r.mesh([[0.05, 0.5, 0.05, 0, -0.3, 0.3, W, T.CLOTH], [0.4, 0.26, 0.24, 0, -0.62, 0.3, '#ffb0d8', T.PLAIN]], arms[7].seg[4]);
  size(r, 3.7, 1.3, 2.4, { headBox: { y0: 1.9 * r.scale, r: 0.6 * r.scale }, light: '#a8f0ff' });
  r.mouth = { y: 1.9 * r.scale };
  r.animate = (a) => {
    const { j } = r, f = a.walk * 2.2, mv = clamp(a.move, 0, 1), at = lunge(a.atk), up = max(0, -at), dn = max(0, at), kn = a.kneel || 0, b = a.breath || 0, w = a.t * 1.6 + r.phase, wild = r.wild || 0, knot = r.knot || 0, slip = r.slip || 0;
    tub.position.y = 0.62 + abs(sin(f)) * 0.08 * mv; tub.rotation.set(slip * 0.3, 0, sin(f) * 0.05 * mv + slip * 0.5);
    for (const [n, p] of [['a', 0], ['b', PI], ['c', PI], ['d', 0]]) { j[`paw${n}`].rotation.x = sin(f + p) * 0.6 * mv; j[`paw${n}`].position.y = 0.5 + max(0, sin(f + p)) * 0.12 * mv; }
    t.position.y = 1.6 + sin(w) * 0.05 - kn * 0.4 + abs(sin(f)) * 0.08 * mv; t.rotation.set(dn * 0.3 - up * 0.24 - b * 0.2 + slip * 0.3, 0, sin(w * 0.6) * 0.04 + slip * 0.5);
    j.head.rotation.set(-(a.look || 0) + kn * 0.36 - b * 0.2, sin(w * 0.4) * 0.12, knot * sin(a.t * 6) * 0.14); j.head.scale.set(1 + b * 0.14, 1 - sin(w) * 0.02 + b * 0.05, 1 + b * 0.14); j.crown.rotation.z = -0.12 + sin(w * 0.8) * 0.03 + slip * 0.6;
    arms.forEach(({ seg, a: q }, i) => {
      const front = cos(q) > 0 ? 1 : 0, s = w * (1 + wild) + i * 1.1;
      seg.forEach((o, n) => { o.rotation.x = (n === 0 ? -0.5 - up * 0.9 * front + dn * 0.9 * front - wild * 0.3 : 0.36 - up * 0.5 * front + dn * 0.1 * front) + sin(s - n * 0.7) * (0.12 + wild * 0.2) - kn * 0.1 + b * -0.2; o.rotation.y = sin(s * 0.7 - n * 0.8) * (0.14 + wild * 0.24) + knot * (n % 2 ? 1.1 : -0.8); });
      seg[0].visible = !(r.gone === i);
    });
    r.body.position.y = a.hover || 0; r.body.rotation.y = (r.twirl || 0);
  };
}
