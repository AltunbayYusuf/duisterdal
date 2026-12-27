// De bewoners van Zwamwoud die op niets anders lijken: slakken (eentje met een heel huis op haar rug) en Moeder Myceel.
import { T } from './textures.js';
import { blend, shade } from './build.js';
import { clamp, lerp } from '../core/util.js';

const { sin, cos, PI, max } = Math, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Uithalen en toeslaan: van 0 naar -1 (achteruit) naar 1 (vooruit) en weer terug. */
const lunge = (k) => (k > 0 ? (k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.14)) * (1 - ease((k - 0.8) / 0.2))) : 0);

/** Een ronde schijf op zijn kant, van blokken. R = straal, w = breedte. */
const disc = (w, R, y, z, c, t, o) => [[w, R * 2, R * 1.24, 0, y, z, c, t, o], [w, R * 1.24, R * 2, 0, y, z, c, t, o], [w, R * 1.72, R * 1.72, 0, y, z, c, t, o]];
/** Een slakkenhuis: drie windingen die naar het midden toe verder uitsteken. */
const shell = (c) => [
  ...disc(0.5, 0.62, 0.86, -0.22, c, T.CAP), ...disc(0.64, 0.44, 0.9, -0.2, blend(c, '#ffe8d0', 0.35), T.CAP), ...disc(0.76, 0.27, 0.93, -0.18, shade(c, 0.8), T.CAP), ...disc(0.84, 0.12, 0.95, -0.17, blend(c, '#ffe8d0', 0.6), T.CAP),
  [0.42, 0.2, 0.7, 0, 0.36, 0.16, shade(c, 0.8), T.CAP], [0.1, 0.2, 0.1, 0.12, 1.5, -0.3, '#f0e6d8', T.SKIN], [0.3, 0.1, 0.3, 0.12, 1.62, -0.3, '#ff9ad8', T.CAP, { glow: 0.6 }], [0.07, 0.13, 0.07, -0.14, 1.46, -0.08, '#f0e6d8', T.SKIN], [0.2, 0.08, 0.2, -0.14, 1.55, -0.08, '#8ff0e0', T.CAP, { glow: 0.6 }],
];
/** Het huis van Hanne. De voordeur ontbreekt, want die staat nog op zijn plek. Voor het raam zit een kat. */
const HOUSE = [
  [0.98, 0.1, 1.14, 0, 0.34, -0.2, '#6a4a34', T.PLANK], [0.9, 0.66, 1.04, 0, 0.7, -0.2, '#f2e6cc', T.CLOTH], [0.94, 0.06, 1.08, 0, 1, -0.2, '#7a5238', T.PLANK], ...[-1, 1].flatMap((k) => [-0.72, 0.32].map((z) => [0.09, 0.66, 0.09, k * 0.44, 0.7, z, '#7a5238', T.PLANK])),
  [1.2, 0.13, 1.3, 0, 1.06, -0.2, '#c23a4a', T.ROOF], [0.98, 0.14, 1.26, 0, 1.18, -0.2, '#ca4252', T.ROOF], [0.74, 0.14, 1.22, 0, 1.31, -0.2, '#c23a4a', T.ROOF], [0.48, 0.14, 1.2, 0, 1.44, -0.2, '#ca4252', T.ROOF], [0.2, 0.12, 1.22, 0, 1.56, -0.2, '#a8303e', T.ROOF],
  [0.17, 0.5, 0.17, 0.26, 1.58, -0.52, '#8a7a74', T.BRICK], [0.23, 0.07, 0.23, 0.26, 1.85, -0.52, '#6a5a54', T.BRICK], [0.26, 0.48, 0.04, 0.14, 0.62, 0.325, '#1a120e'], [0.34, 0.05, 0.06, 0.14, 0.88, 0.33, '#7a5238', T.PLANK],
  ...[-1, 1].flatMap((k) => [-0.46, 0.04].flatMap((z) => [[0.03, 0.28, 0.26, k * 0.452, 0.72, z, '#ffd88a', T.WINDOW, { glow: 1.1 }], ...[-0.15, 0.15].map((d) => [0.04, 0.32, 0.07, k * 0.462, 0.72, z + d, '#4a8ad8', T.CLOTH]), [0.07, 0.04, 0.38, k * 0.47, 0.55, z, '#7a5238', T.PLANK]])),
  ...[-1, 1].flatMap((k) => [[0.05, 0.13, 0.11, k * 0.468, 0.64, 0.04, '#2a2026'], [0.05, 0.05, 0.03, k * 0.468, 0.72, 0.01, '#2a2026'], [0.05, 0.05, 0.03, k * 0.468, 0.72, 0.07, '#2a2026'], [0.054, 0.02, 0.02, k * 0.469, 0.67, 0.02, '#c8ff6a', T.PLAIN, { glow: 2 }], [0.054, 0.02, 0.02, k * 0.469, 0.67, 0.06, '#c8ff6a', T.PLAIN, { glow: 2 }]]),
];

export function slak(r, m) {
  const c = m.skin, d = shade(c, 0.82), l = blend(c, '#ffffff', 0.3);
  r.joint('foot', 0, 0, 0, [[0.46, 0.16, 1.5, 0, 0.1, -0.02, d, T.SKIN], [0.56, 0.09, 1.36, 0, 0.05, 0, l, T.SKIN], [0.3, 0.12, 0.46, 0, 0.1, -0.86, d, T.SKIN], [0.38, 0.26, 0.9, 0, 0.24, 0.02, c, T.SKIN]]);
  r.joint('shell', 0, 0, 0, m.house ? HOUSE : shell(m.cloth));
  r.joint('neck', 0, 0.2, 0.52, [[0.36, 0.34, 0.42, 0, 0.12, 0, c, T.SKIN], [0.32, 0.46, 0.32, 0, 0.32, 0.18, c, T.SKIN], [0.4, 0.32, 0.38, 0, 0.6, 0.28, c, T.SKIN], [0.34, 0.1, 0.1, 0, 0.5, 0.48, l, T.SKIN], [0.24, 0.05, 0.05, 0, 0.5, 0.52, '#4a2a2a'], ...[-1, 1].map((k) => [0.05, 0.05, 0.18, k * 0.13, 0.46, 0.54, l, T.SKIN, { r: [0.3, k * 0.4, 0] }])]);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'sL' : 'sR', k * 0.11, 0.74, 0.32, [[0.07, 0.36, 0.07, 0, 0.17, 0, c, T.SKIN], [0.16, 0.16, 0.16, 0, 0.4, 0, '#fff6e4'], [0.08, 0.09, 0.03, 0, 0.4, 0.08, '#1a1016']], r.j.neck);
  r.height = (m.house ? 1.75 : 1.5) * r.scale;
  r.radius = 0.62 * r.scale;
  r.eye = 1.02 * r.scale;
  r.back = 1.4 * r.scale;
  r.animate = (a) => {
    const { j } = r, w = a.walk * 5, mv = clamp(a.move, 0, 1), at = lunge(a.atk), hide = a.block ? 1 : 0;
    r.shy = lerp(r.shy || 0, hide, 0.35); // achter zijn schild kruipt hij in zijn huis
    j.foot.scale.z = 1 + sin(w) * 0.07 * mv;
    j.shell.rotation.set(sin(w + 0.6) * 0.03 * mv + at * 0.06, 0, sin(a.t * 0.9 + r.phase) * 0.025);
    j.shell.position.y = sin(w) * 0.02 * mv - r.shy * 0.1;
    j.neck.position.z = 0.52 + max(0, at) * 0.36 + Math.min(0, at) * 0.14 - r.shy * 0.42;
    j.neck.scale.setScalar(1 - r.shy * 0.45);
    j.neck.rotation.set(at * 0.35 + (a.graze || 0) * 0.5 + (a.kneel || 0) * 0.4 + sin(a.t * 1.1 + r.phase) * 0.04, sin(a.t * 0.5 + r.phase) * 0.18 * (1 - mv), 0);
    for (const [n, k] of [['sL', -1], ['sR', 1]]) j[n].rotation.set(0.18 + sin(a.t * 1.6 + r.phase + k) * 0.14 - at * 0.3, 0, k * -0.24 + sin(a.t * 1.2 + r.phase + k * 2) * 0.1);
    r.body.position.y = a.hover || 0;
  };
}

const ROOTS = 9;
/** Moeder Myceel: een oude zwam op een rok van wortels, met treurige ogen onder een hoed die licht geeft. */
export function myceel(r, m) {
  const pale = m.skin, wood = '#8a7060', cap = m.cloth, g = m.eyes, bead = blend(g, '#ffffff', 0.35);
  for (let i = 0; i < ROOTS; i++) r.joint(`r${i}`, sin(i * 0.698) * 0.3, 0.3, cos(i * 0.698) * 0.3, [[0.26, 0.24, 0.56, 0, -0.06, 0.2, wood, T.BARK, { r: [0.4, 0, 0] }], [0.18, 0.17, 0.56, 0, -0.2, 0.62, shade(wood, 0.88), T.BARK, { r: [0.12, 0, 0] }], [0.1, 0.1, 0.5, 0, -0.24, 1.06, shade(wood, 0.78), T.BARK], ...(i % 3 ? [] : [[0.05, 0.16, 0.05, 0.02, -0.06, 0.66, '#f0e6d8', T.SKIN], [0.18, 0.07, 0.18, 0.02, 0.04, 0.66, ['#ff9ad8', '#8ff0e0', '#ffb86a'][i / 3], T.CAP, { glow: 0.8 }]])]);
  const torso = [
    [0.92, 0.46, 0.86, 0, 0.2, 0, shade(pale, 0.66), T.BARK], [0.72, 1.34, 0.66, 0, 0.82, 0, pale, T.BARK], [0.64, 0.5, 0.74, 0, 1.24, 0, pale, T.SKIN],
    // Een rok met een kraag van kant
    [1.12, 0.07, 1.06, 0, 0.9, 0, blend(pale, '#ffffff', 0.3), T.GILL, { fit: true }], [0.98, 0.24, 0.92, 0, 0.78, 0, shade(pale, 0.92), T.CLOTH], [0.88, 0.2, 0.82, 0, 0.6, 0, shade(pale, 0.84), T.CLOTH],
    // Haar hart: een lichtje achter haar bast
    [0.22, 0.22, 0.05, 0, 0.34, 0.43, g, T.PLAIN, { glow: 1.3 }], [0.1, 0.3, 0.05, 0, 0.34, 0.425, g, T.PLAIN, { glow: 0.9 }], [0.3, 0.1, 0.05, 0, 0.34, 0.425, g, T.PLAIN, { glow: 0.9 }],
    [0.28, 0.05, 0.04, 0, 1.05, 0.375, '#3a2430'], ...[-1, 1].flatMap((k) => [[0.07, 0.07, 0.04, k * 0.16, 1.03, 0.374, '#3a2430'], [0.24, 0.26, 0.05, k * 0.19, 1.3, 0.36, shade(pale, 0.6), T.SKIN], [0.17, 0.18, 0.06, k * 0.19, 1.29, 0.37, g, T.PLAIN, { glow: 2.2 }], [0.06, 0.1, 0.065, k * 0.18, 1.27, 0.375, '#24301a'], [0.3, 0.09, 0.1, k * 0.2, 1.43, 0.37, shade(pale, 0.82), T.SKIN, { r: [0, 0, k * -0.3] }], [0.2, 0.05, 0.06, k * 0.2, 1.17, 0.37, shade(pale, 0.78), T.SKIN]]),
  ];
  r.joint('torso', 0, 0.22, 0, torso);
  const hat = [
    [2.36, 0.1, 2.36, 0, -0.15, 0, bead, T.GILL, { glow: 0.85, fit: true }], [2.76, 0.32, 2, 0, 0.03, 0, cap, T.CAP], [2, 0.32, 2.76, 0, 0.03, 0, cap, T.CAP], [2.42, 0.31, 2.42, 0, 0.03, 0, shade(cap, 0.94), T.CAP],
    [2.16, 0.34, 1.66, 0, 0.34, 0, blend(cap, '#ffffff', 0.06), T.CAP], [1.66, 0.34, 2.16, 0, 0.34, 0, blend(cap, '#ffffff', 0.06), T.CAP], [1.5, 0.3, 1.5, 0, 0.62, 0, blend(cap, '#ffffff', 0.12), T.CAP], [0.92, 0.2, 0.92, 0, 0.84, 0, blend(cap, '#ffffff', 0.18), T.CAP],
  ];
  for (let i = 0; i < 16; i++) {
    const q = i * 2.4, lay = i % 4, R = [1.12, 0.88, 0.6, 0.3][lay], s = 0.13 + ((i * 7) % 5) * 0.045;
    hat.push([s, 0.05, s, sin(q) * R, [0.2, 0.52, 0.78, 0.95][lay], cos(q) * R, '#fff0dc', T.PLAIN, { glow: 0.5 }]);
  }
  for (let i = 0; i < 18; i++) { const q = i * 0.349, l = 0.22 + ((i * 5) % 7) * 0.07; hat.push([0.03, l, 0.03, sin(q) * 1.16, -0.18 - l / 2, cos(q) * 1.16, bead, T.PLAIN, { glow: 0.6 }], [0.075, 0.09, 0.075, sin(q) * 1.16, -0.2 - l, cos(q) * 1.16, bead, T.PLAIN, { glow: 1.7 }]); }
  // Een krans van kleine zwammen, als een kroon
  for (let i = 0; i < 7; i++) { const q = i * 0.898, h = i % 2 ? 0.26 : 0.42, c = ['#ffb86a', '#ff9ad8', '#8ff0e0'][i % 3]; hat.push([0.08, h, 0.08, sin(q) * 0.44, 0.86 + h / 2, cos(q) * 0.44, '#f0e6d8', T.SKIN], [0.26, 0.1, 0.26, sin(q) * 0.44, 0.88 + h, cos(q) * 0.44, c, T.CAP, { glow: 0.7 }], [0.14, 0.08, 0.14, sin(q) * 0.44, 0.96 + h, cos(q) * 0.44, blend(c, '#ffffff', 0.3), T.CAP, { glow: 0.7 }]); }
  r.joint('cap', 0, 1.62, 0, hat, r.j.torso);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R';
    r.joint(`arm${n}`, k * 0.42, 1.02, 0.02, [[0.3, 0.26, 0.3, k * 0.02, 0, 0, wood, T.BARK], [0.21, 0.72, 0.21, k * 0.05, -0.32, 0, wood, T.BARK, { r: [0, 0, k * 0.08] }], [0.2, 0.07, 0.2, k * 0.1, 0.16, 0, '#ffb86a', T.CAP, { glow: 0.7 }]], r.j.torso);
    r.joint(`fore${n}`, k * 0.09, -0.64, 0, [[0.27, 0.62, 0.27, 0, -0.26, 0, shade(wood, 0.88), T.BARK], [0.31, 0.12, 0.31, 0, -0.44, 0, bead, T.PLAIN, { glow: 0.5 }], ...[[-0.1, 0.06, 0.12], [0.02, 0.14, 0], [0.12, 0.02, -0.12], [0, -0.12, 0]].map(([x, z, t]) => [0.08, 0.38, 0.08, x, -0.7, z, shade(wood, 0.76), T.BARK, { r: [z * -1.6, 0, t] }])], r.j[`arm${n}`]);
  }
  r.height = 2.85 * r.scale;
  r.radius = 0.82 * r.scale;
  r.eye = 1.55 * r.scale;
  r.headBox = { y0: 1.3 * r.scale, r: 0.75 * r.scale };
  r.light = g;
  r.animate = (a) => {
    const { j } = r, w = a.walk * 2.4, mv = clamp(a.move, 0, 1), q = a.kneel || 0, b = a.breath || 0, at = lunge(a.atk), up = max(0, -at), down = max(0, at), beat = sin(a.t * 1.5 + r.phase);
    for (let i = 0; i < ROOTS; i++) j[`r${i}`].rotation.set(sin(w * 2 + i * 2.1) * 0.2 * mv + sin(a.t * 1.1 + i * 1.7) * 0.035 - q * 0.1, i * 0.698 + sin(w * 2 + i * 2.5) * 0.16 * mv, 0);
    j.torso.position.y = 0.22 - q * 0.14 + sin(w * 2) * 0.03 * mv;
    j.torso.rotation.set(0.05 + down * 0.3 - up * 0.16 - b * 0.12, sin(w) * 0.07 * mv, sin(w) * 0.05 * mv);
    j.cap.position.y = 1.62 - q * 0.3 + b * 0.1 + beat * 0.012;
    j.cap.scale.set(1 + b * 0.1 + beat * 0.012, 1 - b * 0.08, 1 + b * 0.1 + beat * 0.012);
    j.cap.rotation.set(sin(a.t * 0.7 + r.phase) * 0.03 + q * 0.34 + down * 0.16 - up * 0.1 + b * sin(a.t * 40) * 0.03, 0, sin(a.t * 0.9 + r.phase) * 0.035 + b * cos(a.t * 34) * 0.03);
    for (const [n, k] of [['L', -1], ['R', 1]]) {
      const s = sin(w + (k > 0 ? PI : 0)) * 0.3 * mv, sway = sin(a.t * 1.2 + r.phase + k) * 0.06;
      j[`arm${n}`].rotation.set(-0.35 + s + sway - up * 2.3 - down * 1.1 - b * 1.2 + q * 0.2, 0, k * (0.26 + sway + up * 0.2 + b * 0.9 - q * 0.1));
      j[`fore${n}`].rotation.set(-0.5 - up * 0.2 + down * 0.3 + b * 0.3 - q * 0.6 + sway, 0, k * (-0.12 - q * 0.3));
    }
    r.body.position.y = a.hover || 0;
  };
}
