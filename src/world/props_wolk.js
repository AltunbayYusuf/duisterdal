// Wat er groeit in het Wolkenrijk: katoenbomen, scheef gewaaide dennen, paardenbloemen zo groot als jij, en sterren die
// 's nachts naar beneden vallen en blijven liggen.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { pick, rand } from '../core/util.js';

const { cos, sin } = Math;
export const SKYPLANTS = {
  /** Een katoenboom: de kruin is een wolk die is blijven hangen. */
  watboom: (r) => {
    const h = rand(2.4, 4, r), c = pick(['#ffffff', '#ffe4f0', '#f0f4ff', '#fff4dc'], r), p = [[0.42, h + 0.6, 0.42, 0, h / 2, 0, '#8a6446', T.BARK], [0.66, 0.4, 0.66, 0, 0.14, 0, '#7a563a', T.BARK]];
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), l = rand(0.8, 1.2, r); p.push([0.2, l, 0.2, cos(a) * 0.4, h * 0.8 + 0.2, sin(a) * 0.4, '#8a6446', T.BARK, { r: [sin(a) * 0.7, 0, -cos(a) * 0.7] }]); }
    p.push([2.4, 1.2, 2.2, 0, h + 0.5, 0, c, T.CLOTH, { c: 0 }], [1.6, 1, 1.5, 0.2, h + 1.4, 0.1, c, T.CLOTH, { c: 0 }]);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(), k = rand(0.9, 1.3, r); p.push([k, k * 0.8, k, cos(a) * 1.2, h + 0.4 + r() * 0.5, sin(a) * 1.2, i % 2 ? c : shade(c, 0.94), T.CLOTH, { r: [0, a, 0], c: 0 }]); }
    return p;
  },
  /** Een den die zijn hele leven in de wind heeft gestaan. */
  windboom: (r) => {
    const h = rand(3, 5, r), a = 0.7 + rand(-0.2, 0.2, r), c = pick(['#2f8f5a', '#3a9f5f', '#2a8068'], r), p = [];
    for (let i = 0; i < 5; i++) p.push([0.36 - i * 0.04, h / 5 + 0.14, 0.36 - i * 0.04, cos(a) * i * i * 0.07, (i + 0.5) * (h / 5), sin(a) * i * i * 0.07, '#7a5a3e', T.BARK, { r: [sin(a) * i * 0.1, 0, -cos(a) * i * 0.1] }]);
    for (let i = 0; i < 5; i++) { const w = 2.3 - i * 0.34, y = h * 0.5 + i * 0.62, d = 0.5 + i * 0.44; p.push([w * 1.5, 0.5, w * 0.8, cos(a) * d, y, sin(a) * d, i % 2 ? c : shade(c, 0.88), T.GRASS, { r: [0, -a, 0.08], leaf: true, c: 0, sway: 0.5 }], [w, 0.34, w * 0.6, cos(a) * d * 1.1, y + 0.1, sin(a) * d * 1.1, shade(c, 0.8), T.GRASS, { r: [0, -a, 0.08], c: 0 }]); }
    return p;
  },
  /** Een paardenbloem van twee meter. De pluizen wachten op wind. */
  pluizenbol: (r) => {
    const h = rand(1.3, 2.4, r), p = [[0.1, h, 0.1, 0, h / 2, 0, '#7ab85a', T.PLAIN, { sway: 0.4 }]], young = r() < 0.4;
    if (young) { for (let i = 0; i < 6; i++) p.push([0.7, 0.12, 0.16, 0, h, 0, i % 2 ? '#ffd83e' : '#ffc02e', T.PLAIN, { r: [0, i * 0.52, 0], glow: 0.2, sway: 0.5 }]); return p; }
    p.push([0.2, 0.2, 0.2, 0, h, 0, '#c8b88a', T.PLAIN, { sway: 0.5 }]);
    for (let i = 0; i < 16; i++) { const y = 1 - (i / 15) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4, R = 0.42; p.push([0.13, 0.13, 0.13, cos(a) * q * R, h + y * R, sin(a) * q * R, '#ffffff', T.PLAIN, { sway: 0.5, glow: 0.25 }]); }
    for (let i = 0; i < 3; i++) p.push([0.5, 0.05, 0.16, cos(i * 2.1) * 0.24, 0.1, sin(i * 2.1) * 0.24, '#5aa048', T.PLAIN, { r: [0, -i * 2.1, 0.3] }]);
    return p;
  },
  /** Klokjes. Ze luiden als het gaat waaien, maar heel zacht. */
  klokje: (r) => {
    const p = [], c = pick(['#5a8af0', '#8a6af0', '#f07ab8', '#4ab8e8'], r);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), d = rand(0.1, 0.42, r), h = rand(0.5, 1, r), x = cos(a) * d, z = sin(a) * d; p.push([0.05, h, 0.05, x, h / 2, z, '#5aa048', T.PLAIN, { leaf: true, c: 0, sway: 0.7 }], [0.22, 0.2, 0.22, x + 0.08, h, z, c, T.PLAIN, { leaf: true, c: 0, sway: 0.8, glow: 0.15 }], [0.28, 0.06, 0.28, x + 0.08, h - 0.11, z, blend(c, '#ffffff', 0.4), T.PLAIN, { leaf: true, c: 0, sway: 0.8 }]); }
    return p;
  },
  /** Een wolkje dat in het gras is gaan liggen. */
  wolkje: (r) => { const k = rand(0.6, 1.1, r), a = r() * 3; return [[1.5 * k, 0.6 * k, 1 * k, 0, 0.26 * k, 0, '#ffffff', T.CLOTH, { r: [0, a, 0] }], [0.9 * k, 0.6 * k, 0.8 * k, 0.1, 0.66 * k, 0, '#ffffff', T.CLOTH, { r: [0, a, 0] }], [0.7 * k, 0.4 * k, 0.7 * k, cos(a) * k, 0.18 * k, -sin(a) * k, '#e6effc', T.CLOTH]]; },
  kei: (r) => { const w = rand(0.8, 1.5, r), h = rand(0.6, 1.1, r), a = r() * 3; return [[w, h, w * 0.8, 0, h * 0.42, 0, '#a8b2d0', T.STONE, { r: [0, a, 0] }], [w * 0.6, h * 0.7, w * 0.6, w * 0.44, h * 0.26, 0.1, '#94a0c4', T.STONE, { r: [0, a + 0.6, 0] }], [w * 0.8, 0.1, w * 0.6, 0, h * 0.92, 0, '#5ab85a', T.GRASS, { r: [0, a, 0] }]]; },
  /** Een ster die gevallen is. Hij gloeit nog na. */
  ster: (r) => { const y = 0.34, c = pick(['#ffe27a', '#ffd04a', '#fff0b0'], r), a = r() * 3, k = rand(0.8, 1.2, r); return [...[0, 1].map((i) => [0.44 * k, 0.44 * k, 0.16 * k, 0, y, 0, c, T.PLAIN, { r: [0.3, a, 0.78 * i], glow: 1.1 }]), ...[0, 1, 2, 3, 4].map((i) => [0.14 * k, 0.4 * k, 0.12 * k, sin(i * 1.257) * 0.26 * cos(a) * k, y + cos(i * 1.257) * 0.26 * k, -sin(i * 1.257) * 0.26 * sin(a) * k, c, T.PLAIN, { r: [0, a, -i * 1.257], glow: 1.1 }]), [0.9 * k, 0.08, 0.8 * k, 0, 0.02, 0, '#5a5676', T.STONE]]; },
  bloembak: (r) => [[1.3, 0.34, 0.4, 0, 0.17, 0, '#8a5a34', T.PLANK], ...Array.from({ length: 6 }, (_, i) => [0.2, 0.22, 0.2, -0.5 + i * 0.2, 0.44 + (i % 2) * 0.08, (i % 3) * 0.08 - 0.08, ['#f0506a', '#ffd84a', '#ffffff'][i % 3], T.PLAIN, { c: 0 }])],
  /** Voor de kerker: een kussen, en een kruik die nog warm is. */
  kussen: (r) => { const c = pick(['#f4f0ff', '#cfe0ff', '#ffe0ea', '#fff2c8'], r), a = r() * 3; return [[0.9, 0.3, 0.7, 0, 0.16, 0, c, T.CLOTH, { r: [0, a, 0] }], [0.7, 0.4, 0.54, 0, 0.18, 0, shade(c, 0.96), T.CLOTH, { r: [0, a, 0] }], ...(r() < 0.5 ? [[0.8, 0.28, 0.66, 0.06, 0.46, 0, shade(c, 0.92), T.CLOTH, { r: [0, a + 0.5, 0.06] }]] : [])]; },
  kruik: (r) => { const c = pick(['#d8604a', '#5a8ac8', '#6ab87a'], r); return [[0.6, 0.62, 0.36, 0, 0.32, 0, c, T.CLOTH], [0.5, 0.74, 0.3, 0, 0.36, 0, shade(c, 0.92), T.CLOTH], [0.18, 0.2, 0.18, 0, 0.8, 0, '#3a3440', T.PLAIN], [0.3, 0.3, 0.05, 0, 0.34, 0.18, '#fff2dc', T.PLAIN, { c: 0 }]]; },
};
export const SKYPLANTS_SOLID = { watboom: [0.4, 3.4], windboom: [0.36, 3.6], pluizenbol: [0.14, 1.6], kei: [0.66, 0.8], ster: [0.3, 0.6], bloembak: [0.5, 0.5] };
