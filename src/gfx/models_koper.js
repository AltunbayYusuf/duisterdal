// De bewoners van Koperstad die op niets anders lijken: De Klokkenmaker, een ketel op benen, en een trein die is gaan lopen.
import { T } from './textures.js';
import { blend, shade } from './build.js';
import { BRASS, COPPER, IRON, IVORY, gear } from './gears.js';
import { clamp, lerp } from '../core/util.js';

const { abs, cos, floor, max, min, sin, PI } = Math, ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Uithalen en toeslaan: van 0 naar -1 (achteruit) naar 1 (vooruit) en weer terug. */
const lunge = (k) => (k > 0 ? (k < 0.6 ? -ease(k / 0.6) : lerp(-1, 1, ease((k - 0.6) / 0.14)) * (1 - ease((k - 0.8) / 0.2))) : 0);
/** Lopen in schokjes, zoals een secondewijzer: even stil, en dan een tik verder. */
const ticks = (v) => floor(v) + ease((v - floor(v)) * 2.6);
/** Een ronde ketel die langs as `z` of `y` ligt, van blokken. */
const drum = (axis, R, len, x, y, z, c, tex = T.RIVET) => [0, PI / 4].flatMap((q, i) => (axis === 'z'
  ? [[R * 2, R * 0.84, len, x, y, z, i ? shade(c, 0.94) : c, tex, { r: [0, 0, q] }], [R * 0.84, R * 2, len, x, y, z, i ? shade(c, 0.94) : c, tex, { r: [0, 0, q] }]]
  : [[R * 2, len, R * 0.84, x, y, z, i ? shade(c, 0.94) : c, tex, { r: [0, q, 0] }], [R * 0.84, len, R * 2, x, y, z, i ? shade(c, 0.94) : c, tex, { r: [0, q, 0] }]]));

/** De sleutel in iemands rug: een steel met twee vleugels. s = grootte. */
export const keyParts = (s, c = BRASS) => [[0.12 * s, 0.12 * s, 0.4 * s, 0, 0, -0.2 * s, IRON, T.METAL], ...[-1, 1].flatMap((k) => [[0.34 * s, 0.4 * s, 0.09 * s, k * 0.24 * s, 0, -0.42 * s, c, T.METAL], [0.26 * s, 0.52 * s, 0.09 * s, k * 0.26 * s, 0, -0.42 * s, c, T.METAL], [0.14 * s, 0.16 * s, 0.1 * s, k * 0.27 * s, 0, -0.42 * s, shade(c, 0.45), T.METAL]]), [0.18 * s, 0.18 * s, 0.14 * s, 0, 0, -0.42 * s, shade(c, 1.15), T.METAL]];
/** Een zwarte wijzer als zwaard. */
const hand = (len) => [[0.07, len, 0.07, 0, -len / 2, 0, '#221c24', T.METAL], [0.2, 0.2, 0.08, 0, -len * 0.72, 0, '#2e2630', T.METAL, { r: [0, 0, PI / 4] }], [0.1, len * 0.24, 0.05, 0, -len * 0.94, 0, '#4a3f4e', T.METAL], [0.16, 0.16, 0.12, 0, -0.02, 0, BRASS, T.METAL, { r: [0, 0, PI / 4] }]];

export function klokkenmaker(r, m) {
  const coat = m.cloth, wood = '#5e3626', dark = shade(coat, 0.7), g = m.eyes, skin = m.skin;
  for (const k of [-1, 1]) {
    const L = r.joint(k < 0 ? 'legL' : 'legR', k * 0.17, 0.96, 0, [[0.15, 0.56, 0.17, 0, -0.26, 0, '#2a2632', T.CLOTH], [0.2, 0.16, 0.2, 0, -0.52, 0, BRASS, T.METAL]]);
    r.joint(k < 0 ? 'footL' : 'footR', 0, -0.52, 0, [[0.11, 0.4, 0.11, 0, -0.18, 0, COPPER, T.METAL], [0.17, 0.12, 0.34, 0, -0.38, 0.07, '#1e1a22', T.METAL], [0.19, 0.08, 0.2, 0, -0.3, 0.02, IVORY, T.CLOTH]], L);
  }
  // Zijn borst is een staande klok
  const body = [
    [0.7, 1.12, 0.42, 0, 0.56, 0, wood, T.PLANK], [0.78, 0.1, 0.5, 0, 0.04, 0, shade(wood, 0.8), T.PLANK], [0.78, 0.1, 0.5, 0, 1.1, 0, shade(wood, 1.15), T.PLANK], [0.42, 0.62, 0.03, 0, 0.42, 0.205, '#1a1014'], [0.5, 0.05, 0.05, 0, 0.75, 0.22, BRASS, T.METAL], [0.5, 0.05, 0.05, 0, 0.1, 0.22, BRASS, T.METAL], ...[-1, 1].map((k) => [0.05, 0.66, 0.05, k * 0.23, 0.42, 0.22, BRASS, T.METAL]),
    [0.4, 0.4, 0.06, 0, 0.93, 0.215, IVORY, T.DIAL, { fit: true, glow: 0.7 }], [0.03, 0.15, 0.03, -0.025, 0.99, 0.255, '#1a1014', T.PLAIN, { r: [0, 0, 0.5] }], [0.04, 0.1, 0.03, 0, 0.97, 0.255, '#1a1014'],
    // Een rokjas die openhangt
    ...[-1, 1].flatMap((k) => [[0.13, 1.2, 0.5, k * 0.39, 0.52, -0.02, coat, T.CLOTH], [0.1, 0.5, 0.1, k * 0.33, 0.86, 0.24, dark, T.CLOTH, { r: [0, 0, k * 0.22] }], [0.34, 0.14, 0.44, k * 0.42, 1.1, 0, dark, T.CLOTH], ...gear(0.17, 0.09, BRASS, { axis: 'y', x: k * 0.46, y: 1.2, n: 10 }), [0.05, 0.05, 0.03, k * 0.34, 0.5, 0.245, BRASS, T.METAL], [0.05, 0.05, 0.03, k * 0.34, 0.3, 0.245, BRASS, T.METAL]]),
    [0.84, 1.16, 0.12, 0, 0.54, -0.22, coat, T.CLOTH], [0.3, 0.2, 0.3, 0, 1.2, 0, IVORY, T.CLOTH], [0.2, 0.16, 0.12, 0, 1.2, 0.17, '#a83a4a', T.CLOTH],
  ];
  const t = r.joint('torso', 0, 0.98, 0, body);
  r.joint('swing', 0, 0.7, 0.225, [[0.03, 0.44, 0.02, 0, -0.22, 0, BRASS, T.METAL], [0.2, 0.2, 0.03, 0, -0.46, 0, '#ffd86a', T.METAL, { glow: 0.9 }], [0.15, 0.15, 0.035, 0, -0.46, 0, '#ffe9a0', T.METAL, { glow: 0.9, r: [0, 0, PI / 4] }]], t);
  for (const k of [-1, 1]) r.joint(k < 0 ? 'tailL' : 'tailR', k * 0.24, 0.02, -0.24, [[0.4, 0.86, 0.06, 0, -0.42, 0, dark, T.CLOTH], [0.34, 0.06, 0.07, 0, -0.82, 0, BRASS, T.CLOTH]], t);
  r.joint('key', 0, 0.62, -0.28, keyParts(1.5), t);
  // Een streng gezicht met een monocle, een snor als twee wijzers en een heel hoge hoed
  const s = 0.48, head = [
    [s, s + 0.06, s, 0, s / 2, 0, skin, T.SKIN], [0.1, 0.18, 0.14, 0, 0.22, s / 2 + 0.05, shade(skin, 0.92), T.SKIN], ...[-1, 1].flatMap((k) => [[0.09, 0.3, 0.3, k * (s / 2 + 0.01), 0.24, -0.03, '#e8e4dc', T.FUR], [0.17, 0.06, 0.06, k * 0.12, 0.4, s / 2 + 0.03, '#e8e4dc', T.FUR, { r: [0, 0, k * -0.24] }], [0.24, 0.07, 0.07, k * 0.13, 0.1, s / 2 + 0.05, '#f0ece4', T.FUR, { r: [0, 0, k * 0.3] }], [0.06, 0.16, 0.06, k * 0.27, 0.19, s / 2 + 0.05, '#f0ece4', T.FUR, { r: [0, 0, k * -0.2] }]]),
    [0.09, 0.07, 0.03, -0.12, 0.31, s / 2 + 0.01, '#f4f0e8'], [0.05, 0.06, 0.035, -0.12, 0.31, s / 2 + 0.012, '#1a1420'], [0.2, 0.2, 0.05, 0.12, 0.31, s / 2 + 0.03, BRASS, T.METAL], [0.14, 0.14, 0.06, 0.12, 0.31, s / 2 + 0.032, g, T.PLAIN, { glow: 2.2 }], [0.02, 0.44, 0.02, 0.24, 0.12, s / 2 + 0.03, BRASS, T.METAL, { r: [0, 0, 0.1] }],
  ];
  r.joint('head', 0, 1.26, 0.02, head, t);
  r.joint('hat', 0, s + 0.02, 0, [[0.8, 0.05, 0.8, 0, 0, 0, '#241e2c', T.CLOTH], [0.5, 0.72, 0.5, 0, 0.36, 0, '#2a2434', T.CLOTH], [0.56, 0.06, 0.56, 0, 0.73, 0, '#332c3e', T.CLOTH], [0.53, 0.12, 0.53, 0, 0.1, 0, '#a83a4a', T.CLOTH], ...gear(0.14, 0.06, BRASS, { x: 0.12, y: 0.2, z: 0.28, n: 10 }), ...gear(0.09, 0.05, COPPER, { x: -0.06, y: 0.3, z: 0.27, n: 8 })], r.j.head);
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R';
    r.joint(`arm${n}`, k * 0.5, 1.02, 0, [[0.19, 0.6, 0.22, 0, -0.24, 0, coat, T.CLOTH], [0.16, 0.16, 0.16, 0, -0.54, 0, BRASS, T.METAL]], t);
    r.joint(`fore${n}`, 0, -0.54, 0, [[0.16, 0.5, 0.18, 0, -0.24, 0, coat, T.CLOTH], [0.2, 0.08, 0.22, 0, -0.44, 0, IVORY, T.CLOTH], [0.17, 0.18, 0.18, 0, -0.56, 0, '#f4f0e8', T.CLOTH]], r.j[`arm${n}`]);
    r.joint(`hand${n}`, 0, -0.56, 0.04, hand(k < 0 ? 0.95 : 1.6), r.j[`fore${n}`]).rotation.x = -1.2;
  }
  r.height = 2.95 * r.scale;
  r.radius = 0.52 * r.scale;
  r.eye = 2.5 * r.scale;
  r.headBox = { y0: 2.2 * r.scale, r: 0.36 * r.scale };
  r.light = g;
  r.animate = (a) => {
    const { j } = r, w = ticks(a.walk * 1.5) * PI, mv = clamp(a.move, 0, 1), st = sin(w + 0.001) * 0, step = cos(w) * mv, at = lunge(a.atk), up = max(0, -at), down = max(0, at), q = a.kneel || 0, z = (r.nod = lerp(r.nod || 0, a.slump ? 1 : 0, 0.25)), b = a.breath || 0;
    if (!a.slump && !q) r.wound = a.t;
    j.key.rotation.z = (r.wound || 0) * 1.6;
    j.legL.rotation.x = step * 0.62 + st + q * 1.35;
    j.legR.rotation.x = -step * 0.62 + q * 1.35;
    j.footL.rotation.x = max(0, -step) * 0.6 - q * 0.1;
    j.footR.rotation.x = max(0, step) * 0.6 - q * 0.1;
    r.body.position.y = (abs(step) * -0.04 - q * 0.78) * r.scale + (a.hover || 0);
    j.torso.rotation.set(z * 0.42 + q * 0.3 + down * 0.24 - up * 0.12, down * 0.5 - up * 0.4, z * 0.06);
    j.swing.rotation.z = a.slump || q ? 0 : sin(a.t * 3.14) * 0.34;
    const tick = ticks(a.t * 0.8 + r.phase);
    j.head.rotation.set(z * 0.6 + q * 0.5 - (a.look || 0), a.slump || q ? 0 : sin(tick * 2.2) * 0.22 * (1 - mv), a.slump ? 0.1 : sin(tick * 1.7) * 0.05);
    j.hat.rotation.set(z * 0.18 + q * 0.3, 0, q * 0.25);
    for (const k of [-1, 1]) j[k < 0 ? 'tailL' : 'tailR'].rotation.set(0.1 + mv * 0.4 + sin(a.t * 2 + k) * 0.05 + q * 0.9, 0, k * 0.05);
    j.armR.rotation.set(lerp(-0.35 - step * 0.25, 0.1, z) - up * 2.4 - down * 0.7 - b * 2.2 - q * 0.3, 0, 0.12 + b * 0.35 + q * 0.4);
    j.foreR.rotation.set(-0.5 + up * 0.2 + down * 0.35 + b * 0.35 + z * 0.45 - q * 0.5, 0, 0);
    j.armL.rotation.set(lerp(-0.45 + step * 0.25, 0.1, z) - up * 1.3 - down * 1 - b * 2.2 - q * 0.3, 0, -0.12 - b * 0.35 - q * 0.4);
    j.foreL.rotation.set(-0.6 + down * 0.4 + b * 0.35 + z * 0.55 - q * 0.5, 0, 0);
    j.handR.rotation.x = -1.2 + up * 0.5 - down * 0.3 + z * 1.1 + b * 1.2;
    j.handL.rotation.x = -1.2 + up * 0.4 + z * 1.1 + b * 1.2;
  };
}

/** Een stoomketel die heeft leren lopen: een kacheldeurtje als buik, een meter als gezicht en een schoorsteen op zijn schouder. */
export function ketel(r, m) {
  const c = m.skin, d = shade(c, 0.78), g = m.glow || '#ff8a2e';
  r.joint('torso', 0, 0.74, 0, [
    ...drum('y', 0.56, 1.06, 0, 0.5, 0, c), ...drum('y', 0.6, 0.1, 0, 0.06, 0, IRON, T.METAL), ...drum('y', 0.6, 0.1, 0, 0.98, 0, IRON, T.METAL), ...drum('y', 0.4, 0.16, 0, 1.08, 0, d), [0.5, 0.42, 0.1, 0, 0.36, 0.56, IRON, T.METAL], [0.36, 0.28, 0.12, 0, 0.36, 0.57, g, T.MAGMA, { glow: 1.6 }], ...[-0.1, 0, 0.1].map((x) => [0.03, 0.3, 0.14, x, 0.36, 0.575, IRON, T.METAL]),
    [0.2, 0.9, 0.2, 0.4, 1.4, -0.26, IRON, T.METAL], [0.28, 0.1, 0.28, 0.4, 1.86, -0.26, COPPER, T.METAL], [0.08, 0.5, 0.08, -0.5, 0.6, 0.36, COPPER, T.METAL], [0.3, 0.08, 0.08, -0.4, 0.84, 0.36, COPPER, T.METAL], [0.22, 0.22, 0.06, -0.42, 0.62, 0.46, '#c8483a', T.METAL, { r: [0, 0, 0.5] }],
  ]);
  r.joint('head', 0, 1.12, 0.12, [[0.58, 0.46, 0.4, 0, 0.2, 0, d, T.RIVET], [0.46, 0.46, 0.06, 0, 0.22, 0.21, IVORY, T.DIAL, { fit: true, glow: 0.6 }], [0.04, 0.2, 0.03, 0.05, 0.28, 0.25, '#c8281e', T.PLAIN, { r: [0, 0, -0.5], glow: 0.6 }], [0.07, 0.07, 0.04, 0, 0.22, 0.25, IRON, T.METAL], [0.66, 0.08, 0.48, 0, 0.44, 0, COPPER, T.METAL]], r.j.torso);
  for (const k of [-1, 1]) {
    r.joint(k < 0 ? 'armL' : 'armR', k * 0.72, 0.86, 0, [[0.34, 0.34, 0.36, 0, 0, 0, COPPER, T.METAL], [0.16, 0.6, 0.16, k * 0.04, -0.36, 0, IRON, T.METAL], [0.34, 0.44, 0.36, k * 0.06, -0.8, 0.02, c, T.RIVET], [0.12, 0.3, 0.16, k * 0.06 - 0.13, -1.1, 0.04, IRON, T.METAL], [0.12, 0.3, 0.16, k * 0.06 + 0.13, -1.1, 0.04, IRON, T.METAL]], r.j.torso);
    r.joint(k < 0 ? 'legL' : 'legR', k * 0.28, 0.72, 0, [[0.18, 0.42, 0.18, 0, -0.18, 0, IRON, T.METAL], [0.26, 0.14, 0.26, 0, -0.34, 0, COPPER, T.METAL], [0.42, 0.28, 0.56, 0, -0.57, 0.05, d, T.RIVET]]);
  }
  r.height = 2.15 * r.scale;
  r.radius = 0.68 * r.scale;
  r.eye = 2 * r.scale;
  r.light = g;
  r.animate = (a) => {
    const { j } = r, s = sin(a.walk * 3.4) * a.move, k = a.atk;
    j.legL.rotation.x = s * 0.55; j.legR.rotation.x = -s * 0.55;
    j.torso.rotation.set(0.03, 0, s * 0.08);
    j.head.rotation.set(-(a.look || 0), sin(a.t * 0.8 + r.phase) * 0.3 * (1 - min(1, a.move)), sin(a.t * 21 + r.phase) * 0.012);
    r.body.position.y = abs(cos(a.walk * 3.4)) * 0.06 * a.move * r.scale + (a.hover || 0) + sin(a.t * 17) * 0.004;
    j.armL.rotation.set(-s * 0.5, 0, -0.1); j.armR.rotation.set(s * 0.5, 0, 0.1);
    if (k > 0) {
      const x = k < 0.6 ? lerp(0, -2.7, ease(k / 0.6)) : lerp(-2.7, -0.2, ease((k - 0.6) / 0.16));
      j.armL.rotation.x = j.armR.rotation.x = x;
      j.torso.rotation.x = k < 0.6 ? -0.2 * ease(k / 0.6) : lerp(-0.2, 0.42, ease((k - 0.6) / 0.16));
    }
  };
}

/** De trein van 12:05. Ze heeft zo lang op het juiste moment gewacht dat ze maar is gaan lopen. */
export function trein(r, m) {
  const c = m.skin, d = m.cloth, g = m.eyes || '#ffd86a';
  const trunk = [
    ...drum('z', 0.6, 2.1, 0, 0.42, 0.5, c), ...[-0.3, 0.4, 1.1].flatMap((z) => drum('z', 0.63, 0.08, 0, 0.42, z, BRASS, T.METAL)), ...drum('z', 0.64, 0.24, 0, 0.42, 1.56, IRON, T.METAL),
    // De cabine
    [1.36, 1.2, 0.9, 0, 0.56, -0.94, d, T.RIVET], [1.56, 0.14, 1.16, 0, 1.24, -0.94, IRON, T.METAL], [1.3, 0.12, 0.96, 0, 1.36, -0.94, shade(IRON, 1.2), T.METAL], ...[-1, 1].flatMap((k) => [[0.04, 0.42, 0.5, k * 0.69, 0.74, -0.94, '#ffd88a', T.WINDOW, { fit: true, glow: 1.1 }], [0.05, 0.26, 0.74, k * 0.7, 0.26, -0.94, IVORY, T.PLAIN], ...[-0.24, -0.1, 0.1, 0.24].map((z) => [0.06, 0.15, 0.07, k * 0.71, 0.26, -0.94 + z, '#2a1c1a'])]),
    [1.5, 0.16, 3.1, 0, -0.14, 0.14, IRON, T.METAL], [0.3, 0.56, 0.3, 0, 1.12, 1.24, IRON, T.METAL], [0.44, 0.12, 0.44, 0, 1.42, 1.24, BRASS, T.METAL], [0.4, 0.3, 0.4, 0, 1.06, 0.42, BRASS, T.METAL], [0.26, 0.16, 0.26, 0, 1.26, 0.42, BRASS, T.METAL], [0.12, 0.3, 0.12, 0.2, 1.1, -0.2, BRASS, T.METAL],
    // Haar gezicht: twee lampen, een ketelneus en een sneeuwschuiver vol tanden
    ...[-1, 1].flatMap((k) => [[0.3, 0.3, 0.12, k * 0.3, 0.66, 1.72, BRASS, T.METAL], [0.22, 0.22, 0.1, k * 0.3, 0.66, 1.76, g, T.PLAIN, { glow: 2.4 }], [0.34, 0.08, 0.1, k * 0.3, 0.9, 1.74, IRON, T.METAL, { r: [0, 0, k * -0.3] }]]), [0.24, 0.24, 0.16, 0, 0.38, 1.76, COPPER, T.METAL], [1.3, 0.12, 0.16, 0, 0.04, 1.76, '#c8483a', T.METAL], ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => [0.11, 0.44, 0.1, x * 1.1, -0.2, 1.86 - abs(x) * 0.4, IVORY, T.METAL, { r: [-0.5, 0, x * 0.4] }]),
  ];
  const t = r.joint('trunk', 0, 1.12, 0, trunk);
  for (const k of [-1, 1]) [1.1, 0.34, -0.42].forEach((z, i) => {
    r.joint(`w${k}${i}`, k * 0.74, -0.16, z, gear(0.36, 0.12, i ? '#a83a34' : BRASS, { axis: 'x', n: 12 }), t);
    const L = r.joint(`l${k}${i}`, k * 0.62, -0.2, z, [[0.16, 0.6, 0.16, k * 0.14, -0.24, 0, BRASS, T.METAL, { r: [0, 0, k * 0.4] }], [0.2, 0.2, 0.2, k * 0.26, -0.5, 0, IRON, T.METAL], [0.13, 0.5, 0.13, k * 0.28, -0.7, 0, COPPER, T.METAL], [0.3, 0.12, 0.4, k * 0.28, -0.94, 0.05, IRON, T.METAL]], t);
    L.userData.k = k;
  });
  r.height = 2.6 * r.scale;
  r.radius = 1.05 * r.scale;
  r.eye = 1.8 * r.scale;
  r.back = 1.6 * r.scale;
  r.light = g;
  r.animate = (a) => {
    const { j } = r, f = a.walk * 2.6, mv = clamp(a.move, 0, 1), at = lunge(a.atk), run = max(0, a.move - 1);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const p = f + i * 2.1 + (k > 0 ? PI : 0); j[`w${k}${i}`].rotation.x = a.walk * 2.4; j[`l${k}${i}`].rotation.set(sin(p) * (0.45 + run * 0.3) * mv, 0, max(0, cos(p)) * 0.2 * mv * k); }
    j.trunk.position.y = 1.12 + abs(sin(f * 1.5)) * 0.06 * mv + sin(a.t * 19) * 0.006;
    j.trunk.position.z = at * 0.3;
    j.trunk.rotation.set(-max(0, -at) * 0.34 + max(0, at) * 0.2 - (a.lean || 0) + (a.kneel || 0) * 0.2, 0, sin(f) * 0.04 * mv);
    r.body.position.y = a.hover || 0;
  };
}
/** Hoofddeksels van Koperstad. s = de maat van het hoofd. */
export const HATS_KOPER = {
  hoog: (s, c = '#2a2434') => [[s + 0.32, 0.05, s + 0.32, 0, s + 0.01, 0, c, T.CLOTH], [s + 0.02, 0.44, s + 0.02, 0, s + 0.24, 0, shade(c, 1.1), T.CLOTH], [s + 0.07, 0.05, s + 0.07, 0, s + 0.46, 0, c, T.CLOTH], [s + 0.05, 0.1, s + 0.05, 0, s + 0.08, 0, '#b8863a', T.CLOTH], ...gear(0.11, 0.05, BRASS, { x: 0.12, y: s + 0.16, z: s / 2 + 0.05, n: 8 })],
  bolhoed: (s, c = '#4a3a34') => [[s + 0.26, 0.05, s + 0.26, 0, s, 0, c, T.CLOTH], [s + 0.02, 0.2, s + 0.02, 0, s + 0.12, 0, shade(c, 1.12), T.CLOTH], [s - 0.08, 0.1, s - 0.08, 0, s + 0.26, 0, shade(c, 1.12), T.CLOTH], [s + 0.05, 0.07, s + 0.05, 0, s + 0.05, 0, '#b8863a', T.CLOTH]],
  /** De hoge muts van een tinnen soldaat, met een pluim. */
  sjako: (s, c = '#24304a') => [[s + 0.06, 0.46, s + 0.06, 0, s + 0.2, 0, c, T.CLOTH], [s + 0.12, 0.06, s + 0.12, 0, s + 0.44, 0, shade(c, 1.4), T.CLOTH], [s + 0.02, 0.05, 0.18, 0, s, s / 2 + 0.1, '#1a1a22', T.METAL, { r: [0.25, 0, 0] }], [0.2, 0.2, 0.04, 0, s + 0.22, s / 2 + 0.05, BRASS, T.METAL, { glow: 0.2 }], [0.1, 0.3, 0.1, 0, s + 0.6, s / 2 - 0.06, '#e8e4dc', T.FEATHER], [0.12, 0.1, 0.12, 0, s + 0.78, s / 2 - 0.06, '#c8483a', T.FEATHER], [s + 0.1, 0.05, s + 0.1, 0, s + 0.05, 0, BRASS, T.METAL]],
  /** Geen hoofd maar een lantaarn. */
  lantaarn: (s, c = '#ffd88a') => [[s + 0.24, 0.1, s + 0.24, 0, 0.02, 0, IRON, T.METAL], [s + 0.12, s + 0.14, s + 0.12, 0, s / 2 + 0.08, 0, c, T.WINDOW, { fit: true, glow: 1.5 }], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [0.07, s + 0.2, 0.07, x * (s / 2 + 0.08), s / 2 + 0.08, z * (s / 2 + 0.08), IRON, T.METAL])), [s + 0.3, 0.1, s + 0.3, 0, s + 0.18, 0, IRON, T.METAL], [s + 0.06, 0.12, s + 0.06, 0, s + 0.28, 0, shade(IRON, 1.2), T.METAL], [0.16, 0.16, 0.16, 0, s + 0.4, 0, BRASS, T.METAL], [0.24, 0.05, 0.06, 0, s + 0.52, 0, BRASS, T.METAL]],
};
/** Een zakhorloge als achterlijf, voor de vonkspin. */
export const watch = (c) => [...drum('y', 0.44, 0.22, 0, 0.16, -0.42, c, T.METAL), [0.74, 0.05, 0.74, 0, 0.29, -0.42, IVORY, T.DIAL, { fit: true, glow: 0.5 }], [0.05, 0.03, 0.26, 0.05, 0.325, -0.32, '#241c1a', T.PLAIN, { r: [0, 0.4, 0] }], [0.06, 0.03, 0.18, 0, 0.325, -0.36, '#241c1a'], [0.14, 0.14, 0.16, 0, 0.16, -0.92, shade(c, 1.15), T.METAL], [0.24, 0.07, 0.24, 0, 0.16, -1.04, c, T.METAL], [0.2, 0.1, 0.2, 0, 0.02, -0.42, blend(c, '#000000', 0.3), T.METAL]];
