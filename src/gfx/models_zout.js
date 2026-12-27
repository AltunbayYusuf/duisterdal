// De bewoners van de Spiegelvlakte die op niets anders lijken: krabben van zout, vlinders van glas, een zwevend prisma,
// Niemand (die zie je alleen in de spiegel), een walvis op het droge, en koningin Hannah.
import { T } from './textures.js';
import { blend, shade } from './build.js';
import { GHOST, PLAIN, layer } from './mirror.js';
import { ghostly, glowing } from './material.js';
import { clamp, lerp } from '../core/util.js';

const { abs, cos, max, min, sin, PI } = Math, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Uithalen en toeslaan: van 0 naar -1 (achteruit) naar 1 (vooruit) en weer terug. */
const lunge = (k) => (k > 0 ? (k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.14)) * (1 - ease((k - 0.8) / 0.2))) : 0);
const GOLD = '#e8bf6a', WHITE = '#fbf6fa';
/** Een strik. s = grootte. */
export const bow = (s, x, y, z, c = '#f07aa8') => [...[-1, 1].flatMap((k) => [[0.2 * s, 0.16 * s, 0.08 * s, x + k * 0.13 * s, y, z, c, T.CLOTH, { r: [0, 0, k * -0.35] }], [0.08 * s, 0.2 * s, 0.06 * s, x + k * 0.07 * s, y - 0.14 * s, z, shade(c, 0.86), T.CLOTH, { r: [0, 0, k * 0.3] }]]), [0.09 * s, 0.1 * s, 0.1 * s, x, y, z, shade(c, 0.8), T.CLOTH]];

/** Een krab van zoutkristal. Met een strik is het Pip. */
export function krab(r, m) {
  const c = m.skin, d = shade(c, 0.84), g = m.cloth;
  r.joint('trunk', 0, 0.36, 0, [
    [0.86, 0.26, 0.62, 0, 0.06, 0, c, T.SALT], [0.66, 0.16, 0.74, 0, 0.06, 0, d, T.SALT], [0.64, 0.16, 0.46, 0, 0.24, -0.03, c, T.SALT], [0.7, 0.1, 0.5, 0, -0.1, 0, shade(c, 0.7), T.SALT],
    [0.2, 0.32, 0.2, -0.2, 0.36, -0.1, g, T.FACET, { r: [0.2, 0.3, 0.3], glow: 0.5 }], [0.26, 0.4, 0.24, 0.08, 0.4, -0.12, blend(g, '#ffffff', 0.3), T.FACET, { r: [-0.1, 0.6, -0.12], glow: 0.5 }], [0.16, 0.24, 0.16, 0.28, 0.32, 0.02, g, T.FACET, { r: [0, 0.2, -0.5], glow: 0.5 }],
    ...[-1, 1].flatMap((k) => [[0.05, 0.2, 0.05, k * 0.15, 0.24, 0.28, d, T.SALT], [0.12, 0.12, 0.12, k * 0.15, 0.36, 0.29, '#1c1826', T.PLAIN], [0.04, 0.04, 0.02, k * 0.15 + 0.02, 0.39, 0.355, '#ffffff', T.PLAIN, { glow: 0.6 }]]), [0.2, 0.04, 0.03, 0, 0.04, 0.32, shade(c, 0.5)],
    ...(m.bow ? bow(1.3, 0, 0.62, 0.02) : []),
  ]);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R', big = k > 0 ? 1.25 : 1;
    r.joint(`arm${n}`, k * 0.42, 0.1, 0.24, [[0.14, 0.14, 0.34, k * 0.06, 0, 0.12, d, T.SALT, { r: [0, k * 0.5, 0] }]], r.j.trunk);
    r.joint(`claw${n}`, k * 0.16, 0.02, 0.3, [[0.26 * big, 0.22 * big, 0.26 * big, 0, 0, 0.06, c, T.SALT], [0.11 * big, 0.18 * big, 0.3 * big, -0.09 * big, 0, 0.28 * big, c, T.SALT], [0.05, 0.08, 0.12, -0.09 * big, 0, 0.46 * big, g, T.FACET, { glow: 0.5 }]], r.j[`arm${n}`]);
    r.joint(`tip${n}`, 0.09 * big, 0, 0.12, [[0.09 * big, 0.16 * big, 0.3 * big, 0, 0, 0.16 * big, d, T.SALT], [0.05, 0.08, 0.1, 0, 0, 0.33 * big, g, T.FACET, { glow: 0.5 }]], r.j[`claw${n}`]);
    for (let i = 0; i < 3; i++) r.joint(`leg${n}${i}`, k * 0.38, 0, 0.1 - i * 0.2, [[0.36, 0.09, 0.09, k * 0.14, 0.05, 0, d, T.SALT, { r: [0, 0, k * 0.45] }], [0.08, 0.42, 0.08, k * 0.32, -0.12, 0, c, T.SALT, { r: [0, 0, k * 0.24] }]], r.j.trunk);
  }
  r.height = 0.95 * r.scale;
  r.radius = 0.52 * r.scale;
  r.eye = 0.7 * r.scale;
  r.headBox = { y0: 0.55 * r.scale, r: 0.3 * r.scale };
  r.animate = (a) => {
    const { j } = r, at = lunge(a.atk), f = a.walk * 5.4, mv = clamp(a.move, 0, 1);
    j.trunk.position.y = 0.36 + abs(sin(f)) * 0.04 * mv;
    j.trunk.rotation.set(-max(0, -at) * 0.3 + max(0, at) * 0.16, 0, sin(f) * 0.06 * mv);
    for (const n of ['L', 'R']) {
      const k = n === 'L' ? -1 : 1, idle = sin(a.t * 1.7 + k + r.phase);
      j[`arm${n}`].rotation.set(-0.3 + idle * 0.08 - max(0, -at) * 1.3 + max(0, at) * 0.5, k * (0.1 - max(0, at) * 0.5), 0);
      j[`tip${n}`].rotation.y = 0.12 + max(0, sin(a.t * 3 + k * 2)) * 0.2 + max(0, -at) * 0.7 - max(0, at) * 0.1;
      for (let i = 0; i < 3; i++) { const p = f + i * 2.1 + (k > 0 ? PI : 0); j[`leg${n}${i}`].rotation.set(0, sin(p) * 0.4 * mv, k * max(0, cos(p)) * 0.35 * mv); }
    }
    r.body.position.y = -(a.buried || 0) * 1.1 * r.scale + (a.hover || 0);
  };
}

/** Een vlinder van dun glas. Elke vleugel is een raampje. */
export function vlinder(r, m) {
  const c = m.skin, l = m.cloth, pane = ghostly(0.7);
  r.joint('trunk', 0, 0, 0, [[0.13, 0.13, 0.56, 0, 0, 0, '#5a4a72', T.FACET], [0.17, 0.17, 0.18, 0, 0.02, 0.32, '#6a5a86', T.FACET], ...[-1, 1].flatMap((k) => [[0.06, 0.07, 0.05, k * 0.07, 0.05, 0.41, '#ffffff', T.PLAIN, { glow: 1.4 }], [0.02, 0.3, 0.02, k * 0.08, 0.2, 0.42, GOLD, T.METAL, { r: [0.5, 0, k * -0.3] }], [0.06, 0.06, 0.06, k * 0.13, 0.33, 0.5, l, T.FACET, { glow: 1.4 }]])]);
  for (const k of [-1, 1]) {
    const w = r.joint(k < 0 ? 'wL' : 'wR', k * 0.06, 0.05, 0);
    r.mesh([[0.78, 0.03, 0.56, k * 0.42, 0, 0.18, c, T.FACET, { glow: 0.2 }], [0.3, 0.032, 0.36, k * 0.88, 0, 0.3, l, T.FACET, { glow: 0.4 }], [0.56, 0.03, 0.44, k * 0.34, -0.01, -0.3, l, T.FACET, { glow: 0.3 }], [0.22, 0.032, 0.26, k * 0.6, -0.01, -0.44, c, T.FACET, { glow: 0.3 }]], w, pane);
    r.mesh([[1.02, 0.045, 0.045, k * 0.52, 0, 0.47, GOLD, T.METAL, { r: [0, k * -0.12, 0] }], [0.045, 0.045, 0.7, k * 0.05, 0, 0.02, GOLD, T.METAL], [0.84, 0.04, 0.04, k * 0.42, 0, -0.08, GOLD, T.METAL, { r: [0, k * 0.1, 0] }], [0.6, 0.04, 0.04, k * 0.34, 0, -0.53, GOLD, T.METAL, { r: [0, k * 0.16, 0] }], [0.12, 0.05, 0.12, k * 0.6, 0.01, 0.2, '#ffffff', T.FACET, { r: [0, 0.78, 0], glow: 1 }]], w);
  }
  r.height = 0.7 * r.scale;
  r.radius = 0.45 * r.scale;
  r.eye = 0.2 * r.scale;
  r.low = 0.4;
  r.light = l;
  r.animate = (a) => {
    const f = sin(a.t * (a.dive ? 4 : 9) + r.phase), at = max(0, lunge(a.atk)), q = 0.15 + f * 0.85;
    r.j.wL.rotation.z = -q; r.j.wR.rotation.z = q;
    r.j.trunk.rotation.x = a.move * 0.2 + at * 0.7 + (a.dive ? 0.6 : 0);
    r.body.position.y = r.low * r.scale + f * -0.07 + sin(a.t * 1.9 + r.phase) * 0.12 + (a.hover || 0);
  };
}

/** Een zwevend prisma: wit licht erin, alle kleuren eruit. */
export function prisma(r, m) {
  const c = m.skin, RAY = ['#ff5a6a', '#ffd84a', '#5affa0', '#5ab8ff'];
  const lump = [];
  for (let i = -3; i <= 3; i++) { const w = 0.62 * (1 - abs(i) * 0.22); for (const q of [0, PI / 4]) lump.push([w, 0.22, w, 0, i * 0.2, 0, i % 2 ? c : blend(c, '#ffffff', 0.5), T.FACET, { r: [0, q, 0], glow: 0.25 }]); }
  r.joint('trunk', 0, 1, 0, []);
  r.mesh(lump, r.j.trunk);
  r.mesh([[0.24, 0.7, 0.24, 0, 0, 0, '#ffffff']], r.j.trunk, glowing('#ffffff', 2));
  r.joint('ring', 0, 1, 0, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI; return [0.34, 0.07, 0.07, sin(a) * 0.62, 0, cos(a) * 0.62, GOLD, T.METAL, { r: [0, a, 0] }]; }));
  RAY.forEach((k, i) => r.joint(`o${i}`, 0, 1, 0, [[0.12, 0.3, 0.12, 0, 0, 0, k, T.FACET, { glow: 1.5 }]]));
  r.height = 1.9 * r.scale;
  r.radius = 0.5 * r.scale;
  r.eye = 1 * r.scale;
  r.mouth = { y: 1 * r.scale };
  r.light = c;
  r.animate = (a) => {
    const at = a.atk > 0 ? sin(min(1, a.atk) * PI) : 0, { j } = r;
    j.trunk.rotation.y = a.t * (0.8 + at * 6);
    j.ring.rotation.set(sin(a.t * 0.9) * 0.4, a.t * -0.7, cos(a.t * 0.7) * 0.4);
    for (let i = 0; i < 4; i++) { const q = a.t * (1.2 + at * 5) + (i * PI) / 2, R = 0.95 - at * 0.45; j[`o${i}`].position.set(cos(q) * R, 1 + sin(a.t * 1.6 + i) * 0.25, sin(q) * R); j[`o${i}`].rotation.y = -q; }
    r.body.position.y = sin(a.t * 1.7 + r.phase) * 0.1 + (a.hover || 0);
  };
}

/** Niemand: een pak met een hoed erboven, en niets ertussen. Hij staat alleen in de spiegel. */
export function niemand(r, m) {
  const c = m.cloth, d = shade(c, 0.7);
  r.joint('torso', 0, 0.94, 0, [[0.54, 0.76, 0.3, 0, 0.38, 0, c, T.CLOTH], [0.6, 0.5, 0.36, 0, -0.16, 0, c, T.CLOTH], [0.2, 0.42, 0.04, 0, 0.5, 0.155, '#f4f0f4', T.CLOTH], ...bow(0.8, 0, 0.7, 0.19, '#a83a4a'), ...[-1, 1].map((k) => [0.1, 0.46, 0.05, k * 0.13, 0.48, 0.17, d, T.CLOTH, { r: [0, 0, k * -0.2] }]), [0.34, 0.12, 0.34, 0, 0.8, 0, '#f4f0f4', T.CLOTH], [0.24, 0.05, 0.24, 0, 0.84, 0, '#0a0810'], ...[0.1, 0.26].map((y) => [0.05, 0.05, 0.03, 0, y, 0.165, GOLD, T.METAL])]);
  r.joint('hat', 0, 1.28, 0, [[0.66, 0.05, 0.66, 0, 0, 0, '#17131f', T.CLOTH], [0.42, 0.42, 0.42, 0, 0.22, 0, '#1f1a29', T.CLOTH], [0.45, 0.09, 0.45, 0, 0.07, 0, '#a83a4a', T.CLOTH], [0.3, 0.02, 0.3, 0, -0.03, 0, '#0a0810']], r.j.torso);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R';
    r.joint(`arm${n}`, k * 0.36, 0.7, 0, [[0.17, 0.6, 0.2, 0, -0.24, 0, c, T.CLOTH], [0.18, 0.06, 0.21, 0, -0.52, 0, '#f4f0f4', T.CLOTH], [0.16, 0.18, 0.18, 0, -0.66, 0.02, '#ffffff', T.CLOTH]], r.j.torso);
    r.joint(`leg${n}`, k * 0.14, 0.84, 0, [[0.19, 0.76, 0.21, 0, -0.38, 0, d, T.CLOTH], [0.2, 0.12, 0.36, 0, -0.78, 0.06, '#17131f', T.METAL]]);
  }
  r.joint('stick', 0, -0.66, 0.04, [[0.05, 1.1, 0.05, 0, -0.46, 0, '#2a2028', T.BARK], [0.09, 0.09, 0.09, 0, 0.12, 0, GOLD, T.METAL, { glow: 0.3 }]], r.j.armR).rotation.x = -1.2;
  r.height = 2.1 * r.scale;
  r.radius = 0.4 * r.scale;
  r.eye = 1.9 * r.scale;
  r.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  layer(r.group, GHOST);
  r.animate = (a) => {
    const { j } = r, sw = sin(a.walk * 6) * a.move, at = lunge(a.atk);
    j.legL.rotation.x = sw * 0.6; j.legR.rotation.x = -sw * 0.6;
    j.armL.rotation.set(-sw * 0.5 - max(0, at) * 0.5, 0, -0.08);
    j.armR.rotation.set(sw * 0.5 - max(0, -at) * 2.7 - max(0, at) * 0.7, 0, 0.08);
    j.torso.rotation.set(a.move * 0.08 + max(0, at) * 0.3, at * 0.4, 0);
    j.hat.position.y = 1.28 + sin(a.t * 2.2 + r.phase) * 0.04 + abs(sw) * 0.05;
    j.hat.rotation.set(-(a.look || 0), sin(a.t * 0.6 + r.phase) * 0.4 * (1 - min(1, a.move)), sin(a.t * 1.3) * 0.06);
    r.body.position.y = abs(cos(a.walk * 6)) * a.move * 0.05 * r.scale + (a.hover || 0);
  };
}

/** De Droge Walvis. Hij zwemt gewoon door, onder het zout. */
export function walvis(r, m) {
  const c = m.skin, b = m.cloth, d = shade(c, 0.82), g = m.eyes || '#8fe0ff', rnd = (i) => abs(sin(i * 12.9898) * 43758.5453) % 1;
  const crust = Array.from({ length: 16 }, (_, i) => { const z = rnd(i) * 2 - 1, x = (rnd(i + 30) - 0.5) * 1.1; return [0.2 + rnd(i + 60) * 0.24, 0.16 + rnd(i + 90) * 0.34, 0.2 + rnd(i + 7) * 0.2, x, 0.6 - abs(x) * 0.16, z, i % 3 ? WHITE : m.trim || '#f6d8e6', i % 3 ? T.SALT : T.FACET, { r: [z * 0.2, i, x * -0.4], glow: i % 3 ? 0 : 0.35 }]; });
  r.joint('trunk', 0, 0.95, 0, [
    [1.5, 1.1, 2.1, 0, 0, 0, c, T.SCALE], [1.2, 1.3, 1.9, 0, 0, 0, d, T.SCALE], [1.24, 0.2, 1.9, 0, -0.62, 0.1, b, T.GILL], ...crust, [0.3, 0.12, 0.3, 0, 0.7, 0.5, shade(c, 0.6), T.PLAIN],
  ]);
  r.joint('head', 0, 0, 1, [[1.44, 0.86, 1.1, 0, 0.14, 0.45, c, T.SCALE], [1.2, 0.98, 0.9, 0, 0.12, 0.44, d, T.SCALE], [1.1, 0.6, 0.3, 0, 0.12, 1.06, c, T.SCALE], [1.22, 0.1, 1.06, 0, -0.3, 0.5, WHITE, T.GILL],
    ...[-1, 1].flatMap((k) => [[0.06, 0.16, 0.18, k * 0.73, 0.02, 0.5, '#1c1826'], [0.07, 0.09, 0.09, k * 0.735, 0.03, 0.52, g, T.PLAIN, { glow: 2 }], [0.08, 0.05, 0.28, k * 0.735, 0.15, 0.5, shade(c, 0.6), T.SCALE, { r: [0.2, 0, 0] }]]), [0.3, 0.3, 0.3, 0.3, 0.6, 0.5, m.trim || '#f6d8e6', T.FACET, { r: [0.3, 0.5, 0.2], glow: 0.35 }]], r.j.trunk);
  r.joint('jaw', 0, -0.34, 0, [[1.3, 0.28, 1.1, 0, -0.12, 0.44, b, T.GILL], [1.36, 0.1, 1.14, 0, 0.04, 0.45, c, T.SCALE], [1, 0.24, 0.3, 0, -0.1, 1.04, b, T.GILL]], r.j.head);
  let p = r.j.trunk, z = -1, w = 1.24;
  for (let i = 0; i < 3; i++) { p = r.joint(`t${i}`, 0, i ? 0.02 : 0, z, [[w, w * 0.78, 0.66, 0, 0, -0.26, i % 2 ? d : c, T.SCALE], [w * 0.8, 0.14, 0.6, 0, -w * 0.4, -0.26, b, T.GILL]], p); z = -0.56; w *= 0.7; }
  r.joint('fluke', 0, 0, -0.5, [[0.4, 0.14, 0.4, 0, 0, -0.1, c, T.SCALE], ...[-1, 1].flatMap((k) => [[0.86, 0.13, 0.46, k * 0.5, 0, -0.32, c, T.SCALE, { r: [0, k * 0.4, 0] }], [0.4, 0.11, 0.3, k * 0.94, 0, -0.58, d, T.SCALE, { r: [0, k * 0.6, 0] }]])], p);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'fL' : 'fR', k * 0.66, -0.34, 0.5, [[0.8, 0.14, 0.44, k * 0.38, 0, 0, d, T.SCALE, { r: [0, k * 0.3, 0] }], [0.46, 0.12, 0.32, k * 0.86, 0, -0.18, c, T.SCALE, { r: [0, k * 0.5, 0] }]], r.j.trunk);
  r.joint('fin', 0, 0.62, -0.7, [[0.12, 0.42, 0.42, 0, 0.12, 0, d, T.SCALE, { r: [-0.5, 0, 0] }]], r.j.trunk);
  r.height = 1.9 * r.scale;
  r.radius = 1.05 * r.scale;
  r.eye = 1.1 * r.scale;
  r.headBox = { y0: 0.7 * r.scale, r: 0.8 * r.scale };
  r.animate = (a) => {
    const { j } = r, mv = clamp(a.move, 0, 1), f = a.walk * 1.7 + a.t * 0.8, at = lunge(a.atk);
    for (let i = 0; i < 3; i++) j[`t${i}`].rotation.x = sin(f * 1.6 - i * 0.8) * (0.1 + mv * 0.14) + max(0, -at) * 0.16;
    j.fluke.rotation.x = sin(f * 1.6 - 2.4) * (0.2 + mv * 0.3);
    j.fL.rotation.set(0, 0, 0.25 + sin(f) * 0.3); j.fR.rotation.set(0, 0, -0.25 - sin(f) * 0.3);
    j.trunk.position.y = 0.95 + sin(f * 1.6) * 0.05;
    j.trunk.rotation.set(-max(0, -at) * 0.34 + max(0, at) * 0.22 + (a.kneel || 0) * 0.1, 0, sin(f * 0.8) * 0.05);
    j.head.rotation.x = -(a.look || 0) * 0.3 + sin(f * 1.6 + 1) * 0.04;
    j.jaw.rotation.x = 0.06 + max(0, -at) * 0.7 - max(0, at) * 0.04;
    r.body.position.y = -(a.buried || 0) * 2.7 * r.scale + (a.hover || 0);
  };
}

/** Het meisje van negen dat je in de spiegel ziet waar de koningin hoort te staan. */
function girl(r) {
  const root = r.joint('kind', 0, 0, 0), skin = '#f4d4bc', dress = '#f7f0ff', part = (n, x, y, z, parts, parent) => r.joint(n, x, y, z, parts, parent);
  const t = part('kTorso', 0, 0.62, 0, [[0.36, 0.42, 0.24, 0, 0.2, 0, dress, T.CLOTH], [0.48, 0.2, 0.36, 0, -0.06, 0, dress, T.CLOTH], [0.6, 0.2, 0.46, 0, -0.22, 0, shade(dress, 0.94), T.CLOTH], [0.62, 0.05, 0.48, 0, -0.31, 0, '#f07aa8', T.CLOTH], [0.38, 0.06, 0.26, 0, 0.06, 0, '#f07aa8', T.CLOTH]], root);
  part('kHead', 0, 0.42, 0, [[0.42, 0.42, 0.42, 0, 0.21, 0, skin, T.SKIN], [0.46, 0.12, 0.46, 0, 0.42, 0, '#c8884a', T.FUR], [0.46, 0.4, 0.1, 0, 0.24, -0.2, '#c8884a', T.FUR], ...[-1, 1].flatMap((k) => [[0.06, 0.3, 0.3, k * 0.22, 0.3, -0.06, '#c8884a', T.FUR], [0.12, 0.34, 0.12, k * 0.26, 0.02, -0.08, '#c8884a', T.FUR], [0.06, 0.08, 0.02, k * 0.1, 0.22, 0.212, '#2a1c14'], [0.09, 0.05, 0.02, k * 0.14, 0.13, 0.212, '#f0a0a0']]), [0.1, 0.03, 0.02, 0, 0.09, 0.212, '#b06a6a'], ...bow(1.5, 0.08, 0.52, 0.04)], t);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R';
    part(`kArm${n}`, k * 0.24, 0.36, 0, [[0.13, 0.18, 0.15, 0, -0.04, 0, dress, T.CLOTH], [0.11, 0.3, 0.12, 0, -0.24, 0, skin, T.SKIN]], t);
    part(`kLeg${n}`, k * 0.1, 0.36, 0, [[0.12, 0.26, 0.13, 0, -0.12, 0, '#ffffff', T.CLOTH], [0.14, 0.1, 0.24, 0, -0.31, 0.04, '#a83a4a', T.BARK]], root);
  }
  // Een pollepel, net zo groot als haar arm
  part('kSpoon', 0, -0.38, 0.03, [[0.05, 0.6, 0.05, 0, -0.2, 0, '#c8a070', T.PLANK], [0.17, 0.16, 0.12, 0, -0.52, 0.02, '#c8a070', T.PLANK]], r.j.kArmR).rotation.x = -1.3;
  root.scale.setScalar(1.15 / (r.scale || 1));
  return root;
}

/** Koningin Hannah: een rok van spiegelscherven, een kraag van glas, en een gouden soeplepel als scepter. */
export function hannah(r, m) {
  const s = m.skin, c = m.cloth, l = blend(c, '#ffffff', 0.5), GL = '#e6f2fc';
  const kid = girl(r);
  const shards = (n, R, y, h, w, tilt, k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + k; return [w, h, 0.05, sin(a) * R, y, cos(a) * R, i % 3 ? (i % 2 ? GL : c) : l, i % 3 ? T.MIRROR : T.FACET, { r: [-tilt * cos(a), a, tilt * sin(a) * 0.4], glow: i % 3 ? 0.04 : 0.35, fit: true }]; });
  r.joint('skirt2', 0, 0, 0, [...shards(14, 0.94, 0.42, 0.9, 0.44, 0.34, 0), [1.7, 0.08, 1.7, 0, 0.05, 0, shade(c, 0.6), T.CLOTH]]);
  r.joint('skirt1', 0, 0, 0, [...shards(11, 0.66, 0.98, 0.74, 0.42, 0.36, 0.2), [1.1, 0.9, 1.1, 0, 0.6, 0, shade(c, 0.7), T.CLOTH]]);
  r.joint('skirt0', 0, 0, 0, [...shards(8, 0.42, 1.44, 0.52, 0.36, 0.34, 0.4), [0.7, 0.6, 0.7, 0, 1.3, 0, shade(c, 0.8), T.CLOTH]]);
  const t = r.joint('torso', 0, 1.62, 0, [
    [0.46, 0.62, 0.3, 0, 0.3, 0, c, T.CLOTH], [0.5, 0.1, 0.34, 0, 0.04, 0, GOLD, T.METAL], [0.3, 0.4, 0.06, 0, 0.32, 0.15, GL, T.MIRROR, { fit: true }], [0.6, 0.12, 0.34, 0, 0.6, 0, GOLD, T.METAL], [0.14, 0.14, 0.08, 0, 0.6, 0.19, '#f07aa8', T.FACET, { glow: 0.9, r: [0, 0, 0.78] }],
    // Een kraag van scherven die als een waaier achter haar hoofd staat
    ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.7, h = 0.86 - abs(i - 4) * 0.05; return [0.2, h, 0.05, sin(a) * 0.52, 0.62 + cos(a) * 0.52, -0.2 - cos(a) * 0.06, i % 2 ? '#f6c8dc' : GL, i % 2 ? T.FACET : T.MIRROR, { r: [0, 0, -a], glow: i % 2 ? 0.4 : 0.06, fit: true }]; }),
  ]);
  const h = 0.42, hair = '#f4f0f6';
  r.joint('head', 0, 0.7, 0.02, [
    [h, h + 0.06, h, 0, 0.24, 0, s, T.SKIN], [h + 0.05, 0.16, h + 0.05, 0, 0.46, 0, hair, T.FUR], [h + 0.05, 0.42, 0.12, 0, 0.3, -h / 2, hair, T.FUR], ...[-1, 1].flatMap((k) => [[0.08, 0.36, 0.3, k * (h / 2 + 0.01), 0.3, -0.05, hair, T.FUR], [0.24, 0.24, 0.24, k * 0.28, 0.5, -0.06, hair, T.FUR], [0.09, 0.05, 0.02, k * 0.1, 0.27, h / 2 + 0.005, '#ffffff'], [0.05, 0.055, 0.03, k * 0.1, 0.27, h / 2 + 0.006, m.eyes, T.PLAIN, { glow: 1.6 }], [0.12, 0.03, 0.02, k * 0.1, 0.345, h / 2 + 0.006, '#cfc4d4', T.FUR, { r: [0, 0, k * 0.16] }], [0.09, 0.05, 0.02, k * 0.13, 0.17, h / 2 + 0.004, '#f0b0b8']]), [0.12, 0.03, 0.02, 0, 0.12, h / 2 + 0.004, '#c86a80'],
    // Haar kroon, en de strik die ze al zestig jaar draagt
    [h + 0.08, 0.08, h + 0.08, 0, 0.56, 0, GOLD, T.METAL], ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * 2.4; return [0.09, 0.4 - abs(i - 3) * 0.07, 0.07, sin(a) * 0.24, 0.76 - abs(i - 3) * 0.035, cos(a) * 0.24 - 0.02, i % 2 ? '#f6b8d4' : '#cfe8ff', T.FACET, { r: [0.1, 0, -sin(a) * 0.3], glow: 0.7 }]; }), ...bow(1.5, 0, 0.5, -0.32),
  ], t);
  r.joint('braid', 0, 0.44, -0.28, [...[0, 1, 2, 3].map((i) => [0.2 - i * 0.02, 0.24, 0.18 - i * 0.02, (i % 2 ? 1 : -1) * 0.02, -0.12 - i * 0.22, -0.02, i % 2 ? hair : shade(hair, 0.92), T.FUR, { r: [0, 0, (i % 2 ? 1 : -1) * 0.12] }]), ...bow(0.9, 0, -0.98, -0.02)], r.j.head);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R';
    r.joint(`arm${n}`, k * 0.34, 0.54, 0, [[0.2, 0.2, 0.24, 0, 0, 0, GL, T.MIRROR, { r: [0, 0, 0.5] }], [0.14, 0.42, 0.16, 0, -0.2, 0, c, T.CLOTH]], t);
    r.joint(`fore${n}`, 0, -0.4, 0, [[0.13, 0.36, 0.15, 0, -0.16, 0, c, T.CLOTH], [0.3, 0.12, 0.3, 0, -0.3, 0, l, T.FACET, { glow: 0.2 }], [0.12, 0.16, 0.13, 0, -0.42, 0, s, T.SKIN]], r.j[`arm${n}`]);
  }
  r.joint('spoon', 0, -0.42, 0.04, [[0.07, 1.7, 0.07, 0, -0.1, 0, GOLD, T.METAL], [0.1, 0.1, 0.1, 0, 0.76, 0, '#f07aa8', T.FACET, { glow: 1 }], [0.42, 0.3, 0.34, 0, -1.06, 0.08, GOLD, T.METAL], [0.3, 0.06, 0.24, 0, -0.9, 0.08, '#fff0c0', T.FACET, { glow: 1.2 }]], r.j.foreR).rotation.x = -1.5;
  r.joint('glass', 0, -0.44, 0.06, [[0.06, 0.3, 0.06, 0, -0.06, 0, GOLD, T.METAL], [0.36, 0.44, 0.06, 0, 0.3, 0, GOLD, T.METAL], [0.28, 0.36, 0.08, 0, 0.3, 0.004, '#dff0ff', T.MIRROR, { fit: true, glow: 0.3 }], [0.1, 0.1, 0.08, 0, 0.56, 0, '#f07aa8', T.FACET, { glow: 0.8 }]], r.j.foreL).rotation.x = 1.2;
  r.height = 2.95 * r.scale;
  r.radius = 0.62 * r.scale;
  r.eye = 2.55 * r.scale;
  r.headBox = { y0: 2.3 * r.scale, r: 0.36 * r.scale };
  r.mouth = { y: 2 * r.scale };
  r.light = m.eyes;
  layer(r.group, PLAIN);
  if (m.fake) kid.visible = false; else layer(kid, GHOST);
  kid.traverse((o) => { if (o.isMesh) { o.castShadow = false; r.meshes.splice(r.meshes.indexOf(o), 1); } });
  r.animate = (a) => {
    const { j } = r, mv = clamp(a.move, 0, 1), at = lunge(a.atk), up = max(0, -at), down = max(0, at), q = a.kneel || 0, b = a.breath || 0, w = sin(a.t * 1.7 + r.phase);
    r.body.position.y = (sin(a.t * 1.3 + r.phase) * 0.03 + 0.05 - q * 0.5) * r.scale + (a.hover || 0);
    j.skirt2.rotation.set(mv * 0.1, a.t * 0.16, sin(a.walk * 2.4) * 0.04 * mv);
    j.skirt1.rotation.set(mv * 0.06, -a.t * 0.22, 0);
    j.skirt0.rotation.y = a.t * 0.3;
    j.torso.rotation.set(mv * 0.08 + down * 0.3 - up * 0.14 + q * 0.4, down * 0.5 - up * 0.5, w * 0.02);
    j.head.rotation.set(q * 0.5 - (a.look || 0) + (mv || a.atk ? 0 : 0.16), a.atk || q ? 0 : -0.3 * (1 - mv) + w * 0.05, 0.04);
    j.braid.rotation.x = 0.1 + mv * 0.4 + w * 0.05;
    j.armR.rotation.set(-0.4 - up * 2.2 - down * 0.6 - b * 1.9 - q * 0.3, 0, 0.16 + b * 0.5);
    j.foreR.rotation.x = -0.5 + down * 0.3 + up * 0.2 + b * 0.3;
    j.spoon.rotation.x = -1.5 + up * 0.6 - down * 0.2 + b * 1.4;
    // Ze houdt haar handspiegel altijd voor haar gezicht, behalve als ze vecht
    j.armL.rotation.set(lerp(-1.1, -0.6, mv) - b * 1.4 + q * 0.4, 0, -0.1 - b * 0.4);
    j.foreL.rotation.x = -1.3 + b * 1 + q * 0.6;
    if (m.fake) return;
    // Het meisje doet precies na wat de koningin doet
    const st = sin(a.walk * 5) * mv;
    kid.position.y = -r.body.position.y / r.scale + 0.02 + abs(cos(a.walk * 5)) * mv * 0.05;
    j.kLegL.rotation.x = st * 0.8 + q * 1.4; j.kLegR.rotation.x = -st * 0.8 + q * 1.4;
    kid.position.y -= q * 0.24;
    j.kTorso.rotation.set(down * 0.3 - up * 0.1 + q * 0.3, down * 0.4 - up * 0.4, 0);
    j.kHead.rotation.set(q * 0.5 + (mv || a.atk ? 0 : 0.2), w * 0.12, w * 0.05);
    j.kArmR.rotation.set(-0.3 - st * 0.4 - up * 2.4 - down * 0.5 - b * 2, 0, 0.1);
    j.kArmL.rotation.set(-0.3 + st * 0.4 - b * 2.2, 0, -0.1);
  };
}

/** Hoofddeksels van de Spiegelvlakte. s = de maat van het hoofd. */
export const HATS_ZOUT = {
  strik: (s, c = '#f07aa8') => bow(1.5, 0.06, s + 0.1, 0.04, c),
  hoofddoek: (s, c = '#6a9ad0') => [[s + 0.08, 0.16, s + 0.08, 0, s + 0.01, -0.01, c, T.CLOTH], [s + 0.06, s * 0.8, 0.1, 0, s * 0.56, -s / 2 - 0.02, c, T.CLOTH], ...[-1, 1].map((k) => [0.07, s * 0.86, s * 0.7, k * (s / 2 + 0.02), s * 0.5, -0.05, c, T.CLOTH]), [0.2, 0.1, 0.1, 0, -0.01, s / 2 + 0.01, shade(c, 0.85), T.CLOTH], [0.16, 0.16, 0.06, 0, s * 0.3, -s / 2 - 0.09, shade(c, 0.85), T.CLOTH, { r: [0, 0, 0.78] }]],
  /** Een glazen bol als helm, met een vuurtje erin. */
  stolp: (s, c = '#ffb070') => [[s + 0.12, 0.08, s + 0.12, 0, 0.02, 0, GOLD, T.METAL], [0.14, 0.2, 0.14, 0, s + 0.16, 0, c, T.LAVA, { glow: 1.4 }], [s + 0.1, 0.06, s + 0.1, 0, s + 0.05, 0, GOLD, T.METAL]],
};
