// Bouwwerken van de Stormkust: het basaltorgel, de arm van de Kraak, het harpijennest, de blinde vuurtoren en het wrak
// waar de kerker begint. Alles kijkt naar +z.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { rand } from '../core/util.js';

const { sin, cos, PI } = Math;
const BASALT = '#59606f', GHOST = '#7affd8';

/** Een arm die uit de grond komt en omkrult. lean = kant waar hij heen valt, k = grootte. */
function arm(s, x0, z0, lean, k) {
  const c = '#8a3f5e', n = 17;
  let x = x0, y = 0, z = z0, a = 0.1;
  for (let i = 0; i < n; i++) {
    const w = (1.9 - (i / n) * 1.45) * k, l = 0.78 * k;
    s.box(w, l * 1.3, w, x, y + l / 2, z, i % 2 ? c : shade(c, 0.9), T.SKIN, { r: [a * cos(lean), 0, -a * sin(lean)], c: y < 3 ? 1 : 0 });
    if (i > 1 && i % 2 === 0) for (const q of [-1, 1]) s.box(w * 0.3, w * 0.3, w * 0.3, x + sin(lean) * w * 0.5 + cos(lean) * q * w * 0.24, y + l / 2, z + cos(lean) * w * 0.5 - sin(lean) * q * w * 0.24, '#f0b8c4', T.PLAIN, { c: 0 });
    x += sin(lean) * sin(a) * l; z += cos(lean) * sin(a) * l; y += cos(a) * l;
    a += i < 6 ? 0.06 : 0.34;
  }
}

export const SITES = {
  /** Zwarte zuilen naast elkaar, als de pijpen van een orgel. De wind speelt erop. */
  orgel(s) {
    for (let r = 0; r < 3; r++) for (let i = -6; i <= 6; i++) {
      const h = 2.2 + 6.4 * cos((i / 6.6) * (PI / 2)) + r * 1.1 + rand(-0.7, 0.7, s.rng), x = i * 1.04 + (r % 2) * 0.5;
      s.box(1.02, h, 1.02, x, h / 2, -3.4 - r * 1.02, blend(BASALT, r ? '#3c4250' : '#7a8294', s.rng() * 0.4), T.STONE).box(0.9, 0.08, 0.9, x, h + 0.03, -3.4 - r * 1.02, '#8f97a6', T.STONE, { c: 0 });
    }
    for (const [x, z, h] of [[-5.6, -1.6, 1.4], [-4.6, -2, 2.2], [5.4, -1.8, 1.8], [6.2, -0.8, 0.9], [-6.4, 0.2, 0.5], [4.6, -2.2, 0.6], [2.6, 3.8, 0.5], [-3, 4.4, 0.4]]) s.box(1.02, h, 1.02, x, h / 2, z, blend(BASALT, '#7a8294', s.rng() * 0.6), T.STONE);
    return s.chest(0, -1.6).light(0, 2.4, 0.6, '#8fd8ff', 14, 12);
  },
  kraak(s) {
    arm(s, 1.4, -4.6, 0.1, 1.25);
    arm(s, -5.4, -1.4, 1.1, 0.8);
    arm(s, 5.8, 1.6, -1.9, 0.62);
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 2.6 + (i % 3) * 0.5; s.box(1.2, 0.5, 1, 1.4 + sin(a) * r, 0.14, -4.6 + cos(a) * r, i % 2 ? '#4a505e' : '#3c4250', T.STONE, { r: [0, a, 0.12], c: 0 }); }
    s.box(3.6, 0.5, 1.6, -1.6, 0.2, 3.6, '#6b4a30', T.PLANK, { r: [0.1, 0.5, 0.05] }).box(0.3, 0.4, 3, 3, 0.16, 4.6, '#5a3a22', T.BARK, { r: [0, 0.9, 0], c: 0 });
    return s.chest(-0.8, 0.4, 0.3).put('ton', 2.8, 2.6).put('krat', -4.4, 4.2).light(0, 2, 1.4, '#ff8ab0', 12, 11);
  },
  /** Een nest zo groot als een kamer, vol gestolen glimmende spullen. */
  horst(s) {
    s.box(9, 0.5, 9, 0, 0.1, 0, BASALT, T.STONE).box(7, 0.6, 7, 0, 0.5, 0, shade(BASALT, 0.9), T.STONE);
    for (let i = 0; i < 30; i++) { const a = (i / 30) * PI * 2, y = 1 + (i % 3) * 0.3; if (a > PI * 0.86 && a < PI * 1.14) continue; s.box(2, 0.24, 0.26, -sin(a) * 3.1, y, -cos(a) * 3.1, i % 2 ? '#6b5438' : '#8a7048', T.BARK, { r: [rand(-0.2, 0.2, s.rng), a + rand(-0.3, 0.3, s.rng), rand(-0.25, 0.25, s.rng)], c: i % 3 ? 0 : 1 }); }
    for (const [x, z] of [[1.4, 0.8], [1.9, -0.3], [0.9, -0.2]]) s.box(0.5, 0.7, 0.5, x, 1.1, z, '#c8dcea', T.BONE, { r: [0.2, x, 0.1] });
    for (let i = 0; i < 9; i++) s.box(0.2, 0.12, 0.2, rand(-2, 0.4, s.rng), 0.86, rand(-0.4, 2, s.rng), i % 3 ? '#ffcf3e' : '#8fe8ff', T.METAL, { glow: 0.35, c: 0, r: [0, i, 0.2] });
    for (const [x, z] of [[-3.6, -3.4], [3.6, -3]]) s.box(0.22, 4.4, 0.22, x, 2.4, z, '#6b5438', T.BARK, { r: [0.1, 0, x * 0.03] }).box(0.5, 0.46, 0.46, x, 4.6, z, '#e8dcc0', T.BONE, { c: 0 });
    return s.chest(-1, -1.4, 0, 0.8).light(0, 2.4, 0.6, '#ffe08a', 12, 11);
  },
  /** De vuurtoren zonder licht. Het vuur bovenin brandt pas als iemand het aansteekt. */
  vuurtoren(s) {
    for (let i = 0; i < 9; i++) s.box(5.4 - i * 0.3, 2, 5.4 - i * 0.3, 0, 1 + i * 2, 0, i % 2 ? '#3f4654' : '#d8dcdc', T.PLAIN, { c: i ? 0 : undefined });
    s.box(4.8, 0.3, 4.8, 0, 18.1, 0, '#3a3e48', T.METAL, { c: 0 }).box(3, 0.5, 3, 0, 20.6, 0, '#3a4a5e', T.ROOF, { c: 0 }).box(1.6, 0.5, 1.6, 0, 21.1, 0, '#3a4a5e', T.ROOF, { c: 0 });
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) s.box(0.16, 2.2, 0.16, x, 19.3, z, '#3a3e48', T.METAL, { c: 0 });
    s.box(1.3, 2.2, 0.12, 0, 1.1, 2.74, '#5a3a22', T.PLANK, { c: 0 }).box(1.9, 0.2, 0.9, 0, 2.5, 3, '#3a4a5e', T.ROOF, { c: 0 });
    // Een lage muur tegen de wind, en Berends stoel
    for (let i = 0; i < 9; i++) s.box(1, 0.9 + s.rng() * 0.4, 0.6, -6.6 + i * 0.9, 0.4, -6 + Math.abs(i - 4) * 0.12, BASALT, T.STONE);
    s.box(0.7, 0.12, 0.7, -3, 0.5, 4.4, '#8a5a30', T.PLANK, { c: 0 }).box(0.7, 0.9, 0.1, -3, 0.9, 4.06, '#8a5a30', T.PLANK, { c: 0 }).box(0.1, 0.5, 0.1, -3.28, 0.25, 4.68, '#5a3a22', T.BARK, { c: 0 }).box(0.1, 0.5, 0.1, -2.72, 0.25, 4.68, '#5a3a22', T.BARK, { c: 0 });
    s.moving.push({ kind: 'baken', x: 0, y: 19.2, z: 0 }, { kind: 'vuur', x: 1.9, y: 0, z: 3.4 });
    s.box(0.5, 1.1, 0.5, 1.9, 0.55, 3.4, '#5a5f68', T.METAL);
    return s.chest(-4.4, 0.6, 1.57).put('ton', 4, 1.4).put('ton', 4.4, 0.4).put('krat', 4.2, -1).lamp(-1.6, 3.4);
  },
};

/** De spiegel van een schip dat met zijn neus in de grond zit. Door de deur van de kapitein kom je binnen. */
export function gate(s, frame) {
  const w = '#5f4b38', d = '#43342a', gold = '#a8884a';
  for (let i = 0; i < 10; i++) {
    const b = 4.7 * Math.sqrt(1 - (i / 10.4) ** 2), h = 6.6 - i * 0.42, z = -1.4 - i * 1.2;
    for (const k of [-1, 1]) if (i !== 6 || k < 0) s.box(0.5, h, 1.24, k * b, h / 2 - 0.3, z, i % 2 ? w : shade(w, 0.9), T.PLANK);
    if (i !== 5) s.box(b * 2, 0.3, 1.24, 0, h - 1, z, shade(w, 0.8), T.PLANK, { c: 0 });
  }
  for (const k of [-1, 1]) {
    s.box(3.3, 4.2, 0.8, k * 3.3, 2.1, -0.6, w, T.PLANK).box(0.3, 7.6, 0.5, k * 4.9, 3.8, -0.2, d, T.BARK, { r: [0, 0, k * -0.06], c: 0 }).box(0.7, 1.3, 0.9, k * 3.3, 2.2, -0.1, d, T.PLANK, { c: 0 }).box(0.5, 0.5, 0.12, k * 3.3, 2.3, 0.36, '#12160f', T.PLAIN, { c: 0 });
    s.box(0.5, 0.7, 0.5, k * 4.9, 8, 0, GHOST, T.WINDOW, { glow: 1.1, fit: true, c: 0 }).box(0.7, 0.14, 0.7, k * 4.9, 8.4, 0, d, T.METAL, { c: 0 }).light(k * 4.6, 6.6, 1.6, GHOST, 20, 14);
  }
  s.box(9.9, 0.9, 1, 0, 4.7, -0.5, d, T.PLANK, { c: 0 }).box(9.3, 2, 0.7, 0, 6.1, -0.7, w, T.PLANK, { c: 0 }).box(9.9, 0.4, 1.2, 0, 7.3, -0.5, d, T.PLANK, { c: 0 }).box(9.6, 0.14, 0.3, 0, 5.2, 0.1, gold, T.METAL, { c: 0 }).box(9.6, 0.14, 0.3, 0, 7.06, 0.1, gold, T.METAL, { c: 0 });
  for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) s.box(1.1, 1.3, 0.1, x, 6.1, -0.3, GHOST, T.WINDOW, { glow: 0.55, fit: true, c: 0 });
  // Een mast die nog half overeind staat, met een gescheurd zeil
  s.box(0.5, 12, 0.5, -1.6, 9.4, -6, d, T.BARK, { r: [0.16, 0, 0.24], c: 0 }).box(5.6, 0.24, 0.24, -2.6, 12, -5.2, d, T.BARK, { r: [0, 0.3, 0.24], c: 0 });
  for (const [x, h] of [[-4.4, 3.2], [-3.2, 4], [-2, 2.6], [-0.8, 3.6]]) s.box(1.1, h, 0.07, x, 12 - h / 2 + (x + 2.6) * 0.22, -5.1, '#2c303a', T.CLOTH, { r: [0.1, 0.3, 0.1], c: 0 });
  s.box(1.5, 0.8, 0.5, 0, 4.7, 0.1, '#e8dcc0', T.BONE, { c: 0 }).box(0.32, 0.26, 0.1, -0.36, 4.78, 0.36, '#12160f', T.PLAIN, { c: 0 }).box(0.32, 0.26, 0.1, 0.36, 4.78, 0.36, '#12160f', T.PLAIN, { c: 0 });
  return frame(s, d, T.PLANK).put('ton', -3.6, 2.6).put('krat', 4, 2.2).put('ton', 4.8, 3.2).put('botten', -5.4, 3.4);
}
