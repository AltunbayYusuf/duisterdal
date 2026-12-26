// Vissen van blokjes. De kop wijst naar +x, zodat ze plat aan de muur en in het visboek passen.
import { T } from './textures.js';
import { shade } from './build.js';

export function fishParts({ l, h, body, fin, belly, stripe, glow = 0, whisker, horn, eel, sword, lamp, eye = '#14161c' }, bend = 0) {
  const o = (r) => ({ glow, ...(r ? { r } : {}) }), w = Math.min(0.26, h * 0.62), out = [], n = eel ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n - 0.5, s = eel ? 1 : [0.72, 1, 0.8][i], y = eel ? Math.sin(i * 1.5) * 0.07 : 0;
    out.push([l / n + 0.02, h * s, w * s, -k * l, y, Math.sin(k * 3) * bend, body, T.SCALE, o()], [l / n, h * 0.34 * s, w * s * 1.04, -k * l, y - h * s * 0.36, Math.sin(k * 3) * bend, belly, T.SKIN, o()]);
    if (stripe && i < n) out.push([0.06, h * s * 0.86, w * s * 1.08, -k * l + 0.03, y + h * 0.06, Math.sin(k * 3) * bend, stripe, T.PLAIN, o()]);
  }
  // Kop, ogen en bek
  out.push([0.2, h * 0.62, w * 0.9, l / 2 + 0.07, -h * 0.02, 0, shade(body, 1.06), T.SKIN, o()], [0.1, h * 0.12, w * 0.7, l / 2 + 0.16, -h * 0.2, 0, belly, T.SKIN, o()]);
  const e = eye === '#14161c' ? 0.075 : 0.17;
  for (const z of [1, -1]) out.push([e, e, 0.03, l / 2 + 0.06, h * 0.12, z * w * 0.47, '#ffffff', T.PLAIN, o()], [e * 0.6, e * 0.6, 0.035, l / 2 + 0.07, h * 0.12, z * w * 0.48, eye, T.PLAIN, o()]);
  // Staart en vinnen
  const tail = eel ? 0.14 : 0.24;
  out.push([0.2, h * 0.5, 0.05, -l / 2 - 0.08, 0, 0, fin, T.PLAIN, o()], [tail, h * 0.62, 0.045, -l / 2 - 0.2, h * 0.3, 0, fin, T.PLAIN, o([0, 0, 0.7])], [tail, h * 0.62, 0.045, -l / 2 - 0.2, -h * 0.3, 0, fin, T.PLAIN, o([0, 0, -0.7])]);
  out.push([l * 0.42, h * 0.32, 0.045, -0.02, h * 0.58, 0, fin, T.PLAIN, o([0, 0, 0.12])], [l * 0.2, h * 0.26, 0.045, -l * 0.18, -h * 0.56, 0, fin, T.PLAIN, o([0, 0, -0.2])]);
  for (const z of [1, -1]) out.push([0.18, h * 0.22, 0.03, l * 0.2, -h * 0.14, z * w * 0.6, fin, T.PLAIN, o([z * 0.5, 0, 0.5])]);
  if (whisker) for (const z of [1, -1]) out.push([0.3, 0.025, 0.025, l / 2 + 0.24, -h * 0.16, z * w * 0.5, shade(body, 0.7), T.PLAIN, o([0, z * 0.5, -0.35])], [0.2, 0.02, 0.02, l / 2 + 0.16, -h * 0.28, z * w * 0.3, shade(body, 0.7), T.PLAIN, o([0, z * 0.3, -0.8])]);
  if (horn) for (const x of [0, 0.1, 0.2]) out.push([0.05, 0.13 - x * 0.2, 0.05, l / 2 - x, h * 0.4, 0, '#ffcf3e', T.METAL, { glow: 0.5 }]);
  if (lamp) out.push([0.03, 0.34, 0.03, l / 2 + 0.02, h * 0.62, 0, fin, T.PLAIN, o([0, 0, -0.5])], [0.14, 0.14, 0.14, l / 2 + 0.16, h * 0.86, 0, '#ffe95a', T.PLAIN, { glow: 2 }]);
  if (sword) out.push([0.8, 0.05, 0.05, l / 2 + 0.52, h * 0.02, 0, '#c8d4e8', T.METAL], [0.3, 0.035, 0.035, l / 2 + 1, h * 0.02, 0, '#e8f0ff', T.METAL]);
  return out;
}

/** Hengel voor in de hand: loopt naar -z, met een molentje. */
export const rodParts = (c) => [
  [0.05, 0.05, 0.34, 0, 0, 0.06, '#5a3a22', T.BARK], [0.035, 0.035, 0.7, 0, 0.012, -0.42, c, T.BARK, { r: [0.03, 0, 0] }], [0.024, 0.024, 0.7, 0, 0.05, -1.08, c, T.BARK, { r: [0.07, 0, 0] }], [0.014, 0.014, 0.6, 0, 0.115, -1.7, '#e8dcc0', T.PLAIN, { r: [0.12, 0, 0] }],
  [0.1, 0.1, 0.05, 0.05, -0.06, -0.08, '#8a8f9a', T.METAL], [0.06, 0.02, 0.02, 0.12, -0.06, -0.08, '#c8d0d8', T.METAL], [0.04, 0.04, 0.03, 0.15, -0.045, -0.08, '#2a2018', T.PLAIN],
];
export const FLOAT = [[0.2, 0.18, 0.2, 0, 0.08, 0, '#e8402e', T.PLAIN, { glow: 0.35 }], [0.21, 0.12, 0.21, 0, -0.05, 0, '#ffffff', T.PLAIN, { glow: 0.2 }], [0.05, 0.22, 0.05, 0, 0.28, 0, '#ffcf3e', T.PLAIN, { glow: 0.8 }]];
