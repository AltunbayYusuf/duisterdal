// Wat er in Het Luchtkasteel staat, hangt en rondtolt. Zelfde vorm als world/furniture.js: gezien vanaf de muur, met x naar
// rechts, y omhoog en z de kamer in. De muur zit op z = -0.75. Onderin ligt het weer in potten, in het midden is de keuken
// van een reus, en bovenin slaapt niemand.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { BLUE, CREAM, RED, SHEEP, STRIPES, YELLOW, puff } from '../gfx/skykit.js';
import { pick, rand } from '../core/util.js';

const W = -0.75, WOOD = '#b8824a', DARK = '#7a5230', IRON = '#6a7698', PALE = '#eef4ff', SKY = '#a8d0ff', LAMP = '#ffd890', { abs, cos, floor, max, min, sin, PI } = Math, free = { c: 0 };
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat();
const both = (f) => [-1, 1].flatMap(f);
/** Een ronde trommel van blokken, met het midden op (x, z) en de onderkant op y. */
const drum = (R, h, x, y, z, c, t = T.PLAIN, o) => [0, PI / 4, PI / 2, -PI / 4].map((a) => [R * 2, h, R * 0.83, x, y + h / 2, z, c, t, { r: [0, a, 0], ...o }]);
/** Een pot met een stukje weer erin. */
const WEATHER = [['#ffffff', 0.2], ['#8fd4ff', 0.5], ['#ffe24a', 1.6], ['#c8b8ff', 0.6], ['#ffd8a0', 1.1], ['#dff4ff', 0.4]];
const jar = (x, y, z, k, s = 1) => { const [c, glow] = WEATHER[k % 6]; return [[0.24 * s, 0.32 * s, 0.24 * s, x, y + 0.16 * s, z, '#dcecff', T.ICE], [0.16 * s, 0.18 * s, 0.25 * s, x, y + 0.13 * s, z, c, T.PLAIN, { glow }], [0.19 * s, 0.07 * s, 0.19 * s, x, y + 0.36 * s, z, k % 2 ? '#c8a060' : IRON, T.METAL]]; };
const zap = (x, y, z, k = 1, o = {}) => [[0.13 * k, 0.5 * k, 0.09 * k, x + 0.08 * k, y + 0.2 * k, z, '#ffe24a', T.PLAIN, { r: [0, 0, -0.45], glow: 1.5, ...o }], [0.13 * k, 0.5 * k, 0.09 * k, x - 0.08 * k, y - 0.2 * k, z, '#ffe24a', T.PLAIN, { r: [0, 0, -0.45], glow: 1.5, ...o }], [0.26 * k, 0.09 * k, 0.09 * k, x, y, z, '#ffe24a', T.PLAIN, { glow: 1.5, ...o }]];
const star = (x, y, z, s, glow = 1.2, c = YELLOW) => [[s, s, 0.08, x, y, z, c, T.PLAIN, { glow }], [s, s, 0.07, x, y, z, c, T.PLAIN, { r: [0, 0, PI / 4], glow }]];
/** Een nachtlampje in de vorm van een paddenstoel. */
const shroom = (x, y, z, s = 1) => [[0.16 * s, 0.24 * s, 0.16 * s, x, y + 0.12 * s, z, CREAM, T.PLAIN, { glow: 0.5 }], [0.46 * s, 0.14 * s, 0.46 * s, x, y + 0.29 * s, z, RED, T.PLAIN, { glow: 0.9 }], [0.3 * s, 0.1 * s, 0.3 * s, x, y + 0.4 * s, z, RED, T.PLAIN, { glow: 0.9 }], [0.09 * s, 0.07 * s, 0.03 * s, x + 0.1 * s, y + 0.3 * s, z + 0.23 * s, '#ffffff', T.PLAIN, { glow: 1.4 }]];
const SPOKES = [[0.1, 1.1, 0.08, 0, 0, 0, IRON, T.METAL], [1.1, 0.1, 0.08, 0, 0, 0, IRON, T.METAL], ...ring(8, (a) => [[0.44, 0.1, 0.12, sin(a) * 0.52, cos(a) * 0.52, 0, '#d8604a', T.METAL, { r: [0, 0, -a] }]])];
const MOBILE = [[1.7, 0.05, 0.05, 0, 0, 0, WOOD, T.PLANK], [0.05, 0.05, 1.7, 0, 0, 0, WOOD, T.PLANK], ...[[0.82, 0], [-0.82, 0], [0, 0.82], [0, -0.82]].flatMap(([x, z], i) => [[0.02, 0.5 + i * 0.12, 0.02, x, -0.26 - i * 0.06, z, CREAM], ...star(x, -0.6 - i * 0.12, z, 0.24, 1.1, ['#ffe27a', '#a8d0ff', '#ffc0d8', '#c8f0b8'][i])]), ...puff(0, -0.5, 0, 0.16)];

export const PIECES = {
  // ---------- De Weerkelder ----------
  /** Een kast vol potten met weer, netjes op soort. */
  weerkast: (c) => {
    const p = [[1.44, 2.3, 0.1, 0, 1.15, W + 0.07, DARK, T.PLANK], ...both((k) => [[0.09, 2.3, 0.4, k * 0.7, 1.15, W + 0.24, WOOD, T.PLANK]])];
    for (let j = 0; j < 4; j++) { p.push([1.44, 0.07, 0.42, 0, 0.12 + j * 0.62, W + 0.24, WOOD, T.PLANK]); if (j < 4) for (let i = 0; i < 4; i++) if (c.rng() < 0.84) p.push(...jar(-0.51 + i * 0.34, 0.16 + j * 0.62, W + 0.24, floor(c.rng() * 6))); }
    return { parts: p, solid: [[0, W + 0.24, 0.74, 0.24, 2.3]], lights: [[0, 1.4, 0.3, '#cfe4ff', 4, 5]] };
  },
  /** Hier wordt een wolk gekookt. Hij is bijna gaar. */
  wolkenketel: () => ({
    parts: [...ring(5, (a) => [[0.3, 0.24, 0.3, sin(a) * 0.52, 0.12, cos(a) * 0.52, '#5a6078', T.STONE, { r: [0, a, 0] }]]), [0.6, 0.24, 0.6, 0, 0.16, 0, '#ff9a3a', T.LAVA, { glow: 1.5 }], ...drum(0.62, 0.8, 0, 0.34, 0, '#4a5474', T.METAL), ...drum(0.7, 0.12, 0, 1.08, 0, IRON, T.METAL), ...puff(0, 1.42, 0, 0.5), ...puff(0.3, 2, -0.1, 0.34, '#eef4ff'), ...puff(-0.1, 2.5, 0.1, 0.22, '#e2ecfb')],
    solid: [[0, 0, 0.72, 1.5]], lights: [[0, 0.9, 0.7, '#ffb060', 9, 7]],
  }),
  /** Een rek met bliksems, van klein naar groot. */
  bliksemrek: () => ({ parts: [[1.5, 0.12, 0.3, 0, 0.5, W + 0.2, DARK, T.PLANK], [1.5, 0.12, 0.3, 0, 1.7, W + 0.2, DARK, T.PLANK], ...both((k) => [[0.12, 2, 0.24, k * 0.74, 1, W + 0.18, WOOD, T.PLANK]]), ...[0, 1, 2, 3].flatMap((i) => zap(-0.52 + i * 0.35, 1.08, W + 0.3, 0.7 + i * 0.16))], solid: [[0, W + 0.2, 0.78, 0.2, 2]], lights: [[0, 1.2, 0, '#ffe87a', 8, 7]] }),
  /** Vaten motregen, plensregen en miezer. */
  regenvaten: (c) => {
    const p = [], one = (x, y, z, k) => p.push(...drum(0.36, 0.86, x, y, z, k, T.PLANK), ...drum(0.385, 0.08, x, y + 0.14, z, IRON, T.METAL), ...drum(0.385, 0.08, x, y + 0.64, z, IRON, T.METAL), [0.3, 0.2, 0.03, x, y + 0.44, z + 0.36, CREAM, T.PLAIN], [0.09, 0.12, 0.04, x, y + 0.43, z + 0.375, BLUE, T.PLAIN]);
    one(-0.42, 0, -0.2, WOOD); one(0.42, 0, -0.22, '#a8743e'); one(0, 0.87, -0.2, '#c08c54');
    p.push([0.12, 0.12, 0.2, -0.42, 0.3, 0.2, '#c8a060', T.METAL], [0.5, 0.02, 0.4, -0.42, 0.02, 0.5, '#6ab8f0', T.WATER, { glow: 0.2, c: 0 }]);
    return { parts: p, solid: [[0, -0.2, 0.82, 0.4, 1.7]] };
  },
  /** Een thermometer die tot het plafond loopt. */
  weerglas: (c) => {
    const y = (c.y || 0), h = min(3, c.h - y - 0.9), f = rand(0.3, 0.85, c.rng);
    return { parts: [[0.6, h + 0.5, 0.08, 0, y + h / 2 + 0.5, W + 0.06, CREAM, T.PLANK], [0.2, h - 0.1, 0.07, 0, y + h / 2 + 0.6, W + 0.12, '#dcecff', T.ICE], [0.12, h * f, 0.09, 0, y + 0.6 + (h * f) / 2, W + 0.13, RED, T.PLAIN, { glow: 0.8 }], [0.34, 0.34, 0.14, 0, y + 0.52, W + 0.13, RED, T.PLAIN, { glow: 0.8 }], ...Array.from({ length: 7 }, (_, i) => [i % 2 ? 0.1 : 0.17, 0.03, 0.05, 0.21, y + 0.8 + (i * (h - 0.4)) / 7, W + 0.12, '#3a3450'])] };
  },
  /** Een rad dat stoom of koude lucht doorlaat. Niemand weet meer welke kant op. */
  afsluiter: (c) => { const y = (c.y || 0) + 1.7; return { parts: [[0.3, c.h - 0.2, 0.3, 0.5, c.h / 2, W + 0.2, IRON, T.METAL], [0.42, 0.14, 0.42, 0.5, y + 0.8, W + 0.2, '#8a96b8', T.METAL], [0.42, 0.14, 0.42, 0.5, y - 0.8, W + 0.2, '#8a96b8', T.METAL], [0.9, 0.24, 0.24, 0.1, y, W + 0.2, IRON, T.METAL], [0.4, 0.4, 0.3, -0.3, y, W + 0.2, '#8a96b8', T.METAL]], spin: [{ parts: SPOKES, x: -0.3, y, z: W + 0.44, s: 0.72, speed: 0.7, swing: 1.4, axis: 'z' }] }; },
  /** Een sneeuwbol met een heel dorpje erin. Het sneeuwt er altijd. */
  sneeuwbol: () => ({ parts: [...drum(0.5, 0.34, 0, 0, 0, '#5a3a6a', T.PLANK), ...drum(0.4, 0.1, 0, 0.34, 0, YELLOW, T.METAL), ...drum(0.42, 0.7, 0, 0.44, 0, '#e8f4ff', T.ICE), ...drum(0.3, 0.16, 0, 1.12, 0, '#e8f4ff', T.ICE), ...drum(0.38, 0.12, 0, 0.42, 0, '#ffffff', T.SNOW, { glow: 0.3 }), [0.24, 0.2, 0.2, -0.08, 0.62, 0.32, '#d8604a', T.PLAIN, { glow: 0.5 }], [0.3, 0.1, 0.26, -0.08, 0.76, 0.32, '#ffffff', T.SNOW], [0.1, 0.36, 0.1, 0.2, 0.7, 0.32, '#3a8a5a', T.PLAIN, { glow: 0.3 }]], solid: [[0, 0, 0.5, 1.3]], lights: [[0, 1, 0.7, '#cfe8ff', 4, 5]] }),
  /** Een wolk die nog moet drogen. */
  hangwolk: (c) => { const y = max(2.9, c.h - rand(1.2, 1.9, c.rng)), k = rand(0.6, 0.85, c.rng), g = c.rng() < 0.4 ? '#8a94b8' : '#ffffff'; return { parts: [...puff(0, y, 0, k, g), ...both((s) => [[0.03, c.h - y, 0.03, s * 0.6 * k, (c.h + y) / 2, 0, '#e8dcc0']]), ...(g === '#ffffff' ? [] : zap(0.1, y - 0.7 * k, 0, 0.7))], lights: g === '#ffffff' ? [] : [[0, y - 0.8, 0, '#ffe87a', 5, 6]] }; },
  buizen: (c) => ({ parts: both((k) => [[0.26, 0.26, 1.6, k * 0.4, c.h - 0.4 - (k > 0 ? 0.2 : 0), 0, k > 0 ? IRON : '#a86a5a', T.METAL], [0.36, 0.36, 0.14, k * 0.4, c.h - 0.4 - (k > 0 ? 0.2 : 0), 0.4, '#8a96b8', T.METAL]]) }),

  // ---------- De Reuzenkeuken ----------
  /** Een vork en een lepel, zo lang als een huis hoog is. */
  reuzenvork: (c) => {
    const h = min(3.6, c.h - 0.6), S = '#d4dcec', p = [];
    p.push([0.22, h * 0.66, 0.12, -0.4, h * 0.33, W + 0.3, S, T.METAL, { r: [-0.08, 0, 0.06] }], [0.8, 0.3, 0.14, -0.5, h * 0.68, W + 0.2, S, T.METAL, { r: [-0.08, 0, 0.06] }], ...[-0.3, -0.1, 0.1, 0.3].map((x) => [0.1, h * 0.27, 0.1, -0.53 + x, h * 0.83, W + 0.17, S, T.METAL, { r: [-0.08, 0, 0.06] }]));
    p.push([0.2, h * 0.66, 0.12, 0.44, h * 0.33, W + 0.3, shade(S, 0.95), T.METAL, { r: [-0.08, 0, -0.05] }], [0.7, h * 0.24, 0.16, 0.52, h * 0.78, W + 0.18, shade(S, 0.95), T.METAL, { r: [-0.08, 0, -0.05] }], [0.5, h * 0.32, 0.14, 0.52, h * 0.78, W + 0.2, S, T.METAL, { r: [-0.08, 0, -0.05] }]);
    return { parts: p, solid: [[0, W + 0.26, 0.74, 0.2, 2.4]] };
  },
  /** Een kaas met gaten waar je in kunt wonen. Er woont iemand. */
  kaas: () => ({ parts: [[1.3, 1.1, 1.2, 0, 0.55, 0, '#ffcf5a', T.PLAIN], [1.34, 0.9, 0.9, 0, 0.56, 0, '#f0b83a', T.PLAIN], ...[[0.3, 0.7, 0.3], [-0.34, 0.4, 0.26], [0.1, 0.24, 0.18], [-0.1, 0.86, 0.16], [0.44, 0.34, 0.14]].map(([x, y, s]) => [s, s, 0.05, x, y, 0.6, '#b8862a', T.PLAIN]), [0.22, 0.2, 0.06, -0.34, 0.38, 0.62, '#3a2a1a'], [0.05, 0.05, 0.03, -0.39, 0.42, 0.66, '#ffffff', T.PLAIN, { glow: 1.2 }], [0.05, 0.05, 0.03, -0.29, 0.42, 0.66, '#ffffff', T.PLAIN, { glow: 1.2 }]], solid: [[0, 0, 0.66, 0.6, 1.1]] }),
  /** Een kop thee. Je kunt erin zwemmen, maar hij is heet. */
  theekop: (c) => { const k = pick([BLUE, RED, '#5ac08a'], c.rng); return { parts: [...drum(0.86, 0.1, 0, 0.02, 0, PALE, T.MARBLE), ...drum(0.5, 0.16, 0, 0.12, 0, PALE, T.MARBLE), ...drum(0.62, 0.7, 0, 0.26, 0, PALE, T.MARBLE), ...drum(0.64, 0.16, 0, 0.56, 0, k, T.PLAIN), ...drum(0.54, 0.03, 0, 0.95, 0, '#b8602a', T.PLAIN, { glow: 0.25 }), [0.3, 0.12, 0.14, 0.8, 0.82, 0, PALE, T.MARBLE], [0.12, 0.44, 0.14, 0.92, 0.6, 0, PALE, T.MARBLE], [0.3, 0.12, 0.14, 0.78, 0.38, 0, PALE, T.MARBLE], ...puff(0, 1.7, 0, 0.2), ...puff(0.12, 2.2, 0, 0.14, '#eef4ff')], solid: [[0, 0, 0.7, 1.05]], lights: [[0, 1.4, 0.3, '#ffc890', 4, 5]] }; },
  /** Drie borden, wankel gestapeld, met een halve boterham erop. */
  bordentoren: (c) => {
    const p = [], n = 4 + floor(c.rng() * 3);
    for (let i = 0; i < n; i++) p.push(...drum(0.66 - (i % 2) * 0.05, 0.13, sin(i * 2) * 0.06, i * 0.2, cos(i * 2) * 0.06, i % 2 ? '#dce8fa' : PALE, T.MARBLE), ...drum(0.7 - (i % 2) * 0.05, 0.05, sin(i * 2) * 0.06, i * 0.2 + 0.12, cos(i * 2) * 0.06, i % 3 ? BLUE : PALE, T.PLAIN));
    p.push([0.8, 0.2, 0.7, 0, n * 0.2 + 0.1, 0, '#c8904a', T.THATCH, { r: [0, 0.4, 0] }], [0.74, 0.06, 0.64, 0, n * 0.2 + 0.23, 0, '#ffe08a', T.PLAIN, { r: [0, 0.4, 0] }]);
    return { parts: p, solid: [[0, 0, 0.66, n * 0.2 + 0.2]] };
  },
  /** Een zachtgekookt ei. De lepel ligt al klaar. */
  eierdop: (c) => { const k = pick(STRIPES, c.rng); return { parts: [...drum(0.44, 0.12, 0, 0, 0, k[0], T.PLAIN), ...drum(0.2, 0.3, 0, 0.12, 0, k[1], T.PLAIN), ...drum(0.5, 0.4, 0, 0.4, 0, k[0], T.PLAIN), ...drum(0.46, 0.5, 0, 0.7, 0, '#ffe8d4', T.MARBLE), ...drum(0.36, 0.24, 0, 1.2, 0, '#ffe8d4', T.MARBLE), ...drum(0.2, 0.12, 0, 1.44, 0, '#ffe8d4', T.MARBLE)], solid: [[0, 0, 0.5, 1.5]] }; },
  /** Lucifers. Eentje brandt er nog. */
  lucifers: () => ({ parts: [[1.3, 0.44, 0.8, 0, 0.22, 0, '#e8b84a', T.PLAIN], [1.32, 0.3, 0.6, 0, 0.22, 0, RED, T.PLAIN], [0.6, 0.2, 0.82, 0, 0.24, 0, CREAM, T.PLAIN], ...[0, 1, 2].flatMap((i) => [[1.2, 0.1, 0.1, 0.1, 0.5, -0.24 + i * 0.22, '#e8d0a0', T.PLANK, { r: [0, i * 0.12 - 0.1, 0] }], [0.18, 0.16, 0.16, 0.72, 0.5, -0.3 + i * 0.16, i === 1 ? '#ffb040' : '#c8342a', T.PLAIN, { glow: i === 1 ? 1.8 : 0.1 }]]), [0.16, 0.34, 0.16, 0.74, 0.74, -0.14, '#ffe08a', T.PLAIN, { glow: 2.2 }]], solid: [[0, 0, 0.68, 0.42, 0.55]], lights: [[0.7, 1.1, 0, '#ffb060', 10, 8, 0.8]] }),
  /** Een aanrecht met laden waar je in kunt verdwalen, en een kraan die drupt. */
  aanrecht: (c) => ({ parts: [[1.5, 1.9, 0.7, 0, 0.95, W + 0.36, '#e8dcc4', T.PLANK], [1.56, 0.18, 0.8, 0, 1.98, W + 0.4, '#8a96b8', T.MARBLE], ...[0, 1, 2].flatMap((i) => [[1.2, 0.44, 0.06, 0, 0.38 + i * 0.56, W + 0.72, i % 2 ? '#a8d0e8' : '#b8dcf0', T.PLANK], [0.3, 0.09, 0.09, 0, 0.42 + i * 0.56, W + 0.78, YELLOW, T.METAL]]), ...(c.rng() < 0.5 ? [[0.14, 0.7, 0.14, 0.4, 2.4, W + 0.2, '#d4dcec', T.METAL], [0.14, 0.14, 0.5, 0.4, 2.72, W + 0.4, '#d4dcec', T.METAL], [0.06, 0.8, 0.06, 0.4, 2.3, W + 0.6, SKY, T.WATER, { glow: 0.4, c: 0 }]] : [...drum(0.3, 0.5, -0.3, 2.07, W + 0.4, '#d8604a', T.PLAIN), ...drum(0.34, 0.1, -0.3, 2.56, W + 0.4, CREAM, T.PLAIN)])], solid: [[0, W + 0.38, 0.78, 0.4, 2.1]] }),
  /** Een deurtje in de plint. Hier woont de muis, en die betaalt huur. */
  muizengat: () => ({ parts: [[0.66, 0.1, 0.08, 0, 0.86, W + 0.05, WOOD, T.PLANK], ...both((k) => [[0.1, 0.84, 0.08, k * 0.32, 0.42, W + 0.05, WOOD, T.PLANK]]), [0.56, 0.8, 0.04, 0, 0.4, W + 0.03, '#241a14'], [0.4, 0.05, 0.3, 0, 0.03, W + 0.24, RED, T.CLOTH], [0.2, 0.14, 0.05, 0.6, 0.5, W + 0.05, CREAM, T.PLAIN], ...both((k) => [[0.05, 0.05, 0.03, k * 0.07, 0.3, W + 0.07, '#ffffff', T.PLAIN, { glow: 1.6 }]])], lights: [[0, 0.5, 0, '#ffd890', 3, 4]] }),
  /** Een ruitjesgordijn met een raam erachter dat uitkijkt op de lucht. */
  keukenraam: (c) => {
    const y = (c.y || 0) + 2.1, p = [[1.24, 1.3, 0.06, 0, y, W + 0.05, '#9ad0ff', T.PLAIN, { glow: 0.7 }], [0.09, 1.4, 0.12, 0, y, W + 0.08, CREAM, T.PLANK], [1.3, 0.09, 0.12, 0, y, W + 0.08, CREAM, T.PLANK], [1.5, 0.14, 0.26, 0, y - 0.72, W + 0.14, CREAM, T.PLANK], [1.6, 0.1, 0.14, 0, y + 0.8, W + 0.14, WOOD, T.PLANK], [0.5, 0.18, 0.05, 0.3, y + 0.2, W + 0.09, '#ffffff', T.PLAIN, { glow: 0.9 }], [0.3, 0.14, 0.05, -0.3, y - 0.24, W + 0.09, '#ffffff', T.PLAIN, { glow: 0.9 }]];
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) p.push([0.14, 1.4, 0.1, k * (0.76 - i * 0.13), y + 0.04, W + 0.16 + (i % 2) * 0.04, i % 2 ? CREAM : RED, T.CHECK]);
    return { parts: p, lights: [[0, y, 0.4, '#bfe0ff', 8, 8]] };
  },
  /** Een ketting van worsten. */
  worsten: (c) => { const p = [], n = 5, y = c.h - 0.4; for (let i = 0; i < n; i++) { const a = i - 2, s = (4 - a * a) * 0.16; p.push([0.4, 0.17, 0.17, a * 0.4, y - s, 0, i % 2 ? '#c8604a' : '#b84e3e', T.SKIN, { r: [0, 0, a * 0.32] }], [0.06, 0.08, 0.06, a * 0.4 + 0.21, y - s - 0.02, 0, '#e8d0a0']); } return { parts: [...p, ...both((k) => [[0.05, 0.6, 0.05, k * 0.96, y + 0.3, 0, IRON, T.METAL]])] }; },
  /** Een pan aan een haak. Je zou er een paard in kunnen koken. */
  hangpan: (c) => { const y = max(2.8, c.h - 1.9), k = pick(['#c87a4a', '#5a6480', '#d8604a'], c.rng); return { parts: [[0.06, c.h - y - 0.5, 0.06, 0, (c.h + y) / 2 + 0.3, 0, IRON, T.METAL], [0.16, 1.1, 0.1, 0, y + 0.3, 0, DARK, T.PLANK], [1.1, 1.1, 0.22, 0, y - 0.7, 0, k, T.METAL], [1.1, 1.1, 0.2, 0, y - 0.7, 0, k, T.METAL, { r: [0, 0, PI / 4] }], [0.9, 0.9, 0.06, 0, y - 0.7, 0.12, shade(k, 0.7), T.METAL]] }; },

  // ---------- De Slaapzaal ----------
  /** Een ledikant voor een kindermeisje, strak opgemaakt. */
  ledikant: (c) => { const k = pick(STRIPES, c.rng); return { parts: [[1, 0.3, 1.5, 0, 0.36, -0.04, WOOD, T.PLANK], [0.92, 0.24, 1.4, 0, 0.6, -0.04, '#f4f0ff', T.CLOTH], [0.96, 0.12, 0.96, 0, 0.72, 0.2, k[0], T.CLOTH], [0.98, 0.06, 0.2, 0, 0.77, -0.24, k[1], T.CLOTH], [0.6, 0.18, 0.34, 0, 0.78, -0.52, '#ffffff', T.CLOTH], [1.04, 1.2, 0.1, 0, 0.7, W + 0.08, WOOD, T.PLANK], ...both((s) => [[0.14, 1.4, 0.14, s * 0.5, 0.7, W + 0.08, DARK, T.PLANK], [0.12, 0.8, 0.12, s * 0.48, 0.4, 0.68, DARK, T.PLANK]]), ...star(0, 1.05, W + 0.15, 0.24, 0.6)], solid: [[0, 0, 0.54, 0.74, 0.9]] }; },
  /** Een kastje met een nachtlampje. */
  nachtlamp: () => ({ parts: [[0.7, 0.8, 0.56, 0, 0.4, W + 0.34, WOOD, T.PLANK], [0.78, 0.07, 0.64, 0, 0.83, W + 0.36, DARK, T.PLANK], [0.5, 0.24, 0.05, 0, 0.56, W + 0.63, '#d8a868', T.PLANK], [0.08, 0.08, 0.06, 0, 0.56, W + 0.67, YELLOW, T.METAL], ...shroom(0, 0.86, W + 0.36, 1.3)], solid: [[0, W + 0.34, 0.4, 0.32, 1.4]], lights: [[0, 1.6, 0.1, LAMP, 12, 9]] }),
  /** Een knuffelbeer die alles gezien heeft. */
  knuffel: (c) => { const k = pick(['#b8804a', '#8a9ac8', '#c88aa8'], c.rng), l = blend(k, '#ffffff', 0.45); return { parts: [[0.8, 0.8, 0.6, 0, 0.44, 0, k, T.FUR], [0.5, 0.52, 0.1, 0, 0.42, 0.3, l, T.FUR], [0.72, 0.62, 0.6, 0, 1.12, 0.02, k, T.FUR], [0.32, 0.24, 0.2, 0, 1, 0.36, l, T.FUR], [0.12, 0.08, 0.06, 0, 1.08, 0.47, '#2a2030'], ...both((s) => [[0.24, 0.24, 0.16, s * 0.32, 1.48, 0, k, T.FUR], [0.09, 0.1, 0.05, s * 0.17, 1.24, 0.34, '#2a2030', T.PLAIN, { glow: 0.2 }], [0.3, 0.28, 0.66, s * 0.32, 0.16, 0.4, k, T.FUR, { r: [0, s * 0.24, 0] }], [0.24, 0.5, 0.26, s * 0.48, 0.56, 0.12, k, T.FUR, { r: [-0.5, 0, s * 0.3] }]]), [0.16, 0.16, 0.04, 0.2, 0.7, 0.31, RED, T.CLOTH]], solid: [[0, 0.06, 0.56, 1.5]] }; },
  /** Blokken met letters. Er staat bijna een woord. */
  blokken: (c) => { const K = [RED, BLUE, '#5ac08a', YELLOW, '#c86ad0'], one = (x, y, z, k, a, s = 0.5) => [[s, s, s, x, y + s / 2, z, K[k % 5], T.PLANK, { r: [0, a, 0] }], [s * 0.6, s * 0.6, s + 0.03, x, y + s / 2, z, CREAM, T.PLAIN, { r: [0, a, 0] }]]; return { parts: [...one(-0.32, 0, 0, 0, 0.1), ...one(0.28, 0, 0.06, 1, -0.2), ...one(-0.02, 0.5, 0.02, 3, 0.3), ...one(0.5, 0, 0.6, 2, 0.6, 0.36), ...(c.rng() < 0.5 ? one(0.02, 1, 0, 4, -0.1, 0.42) : [])], solid: [[0, 0.02, 0.6, 0.32, 1.1]] }; },
  /** Een hobbelpaard. Het hobbelt vanzelf, en dat hoort niet. */
  hobbelpaard: (c) => ({ parts: [], solid: [[0, 0, 0.5, 1.3]], spin: [{ parts: [...both((k) => [[0.1, 0.12, 1.5, k * 0.3, -0.5, 0, RED, T.PLANK], [0.1, 0.12, 0.3, k * 0.3, -0.42, 0.8, RED, T.PLANK, { r: [-0.5, 0, 0] }], [0.1, 0.12, 0.3, k * 0.3, -0.42, -0.8, RED, T.PLANK, { r: [0.5, 0, 0] }], ...both((e) => [[0.12, 0.6, 0.12, k * 0.26, -0.2, e * 0.36, WOOD, T.PLANK, { r: [e * -0.2, 0, 0] }]])]), [0.4, 0.4, 0.96, 0, 0.24, 0, '#f0e4d0', T.PLANK], [0.44, 0.1, 0.44, 0, 0.46, -0.04, BLUE, T.CLOTH], [0.24, 0.7, 0.3, 0, 0.6, 0.5, '#f0e4d0', T.PLANK, { r: [0.4, 0, 0] }], [0.24, 0.28, 0.5, 0, 0.94, 0.72, '#f0e4d0', T.PLANK], [0.1, 0.7, 0.16, 0, 0.72, 0.32, '#e8a04a', T.FUR, { r: [0.4, 0, 0] }], [0.1, 0.5, 0.14, 0, 0.24, -0.56, '#e8a04a', T.FUR, { r: [-0.4, 0, 0] }], ...both((k) => [[0.04, 0.07, 0.07, k * 0.13, 1, 0.76, '#2a2030']])], x: 0, y: 0.58, z: 0, s: 0.9, speed: rand(1.2, 1.9, c.rng), swing: 0.16, axis: 'x' }] }),
  /** Een speeldoos met een schaapje dat rondjes draait. */
  speeldoos: () => ({ parts: [[0.9, 0.5, 0.9, 0, 0.25, 0, '#c86ad0', T.PLANK], [0.96, 0.08, 0.96, 0, 0.52, 0, YELLOW, T.METAL], ...star(0, 0.26, 0.47, 0.2, 0.8), [0.3, 0.08, 0.08, 0.6, 0.3, 0, YELLOW, T.METAL], [0.08, 0.2, 0.08, 0.74, 0.36, 0, YELLOW, T.METAL], [0.9, 0.9, 0.06, 0, 1, -0.44, '#8a4a9a', T.CLOTH, { r: [-0.14, 0, 0] }]], solid: [[0, 0, 0.56, 0.6]], lights: [[0, 1.2, 0.4, '#ffd0f0', 5, 6]], spin: [{ parts: SHEEP, x: 0, y: 0.56, z: 0, s: 0.42, speed: 1.1, axis: 'y' }] }),
  /** Een kast vol slaapliedjes en verhaaltjes. Allemaal al uitgelezen. */
  verhaaltjes: (c) => {
    const p = [[1.44, 2.4, 0.12, 0, 1.2, W + 0.08, '#3a4478', T.PLANK], ...both((k) => [[0.1, 2.4, 0.46, k * 0.7, 1.2, W + 0.26, '#5a68a8', T.PLANK]]), [1.6, 0.14, 0.54, 0, 2.44, W + 0.28, '#5a68a8', T.PLANK]];
    for (let j = 0; j < 4; j++) { p.push([1.4, 0.08, 0.42, 0, 0.12 + j * 0.6, W + 0.26, '#5a68a8', T.PLANK]); for (let i = 0; i < 9; i++) if (c.rng() < 0.86) { const h = rand(0.3, 0.44, c.rng); p.push([0.11, h, 0.28, -0.58 + i * 0.145, 0.16 + j * 0.6 + h / 2, W + 0.26, pick(['#d8604a', '#e8b84a', '#5ac08a', '#8ab8e8', '#c88ad0', '#f0e4d0'], c.rng), T.CLOTH, { r: [0, 0, c.rng() < 0.15 ? 0.2 : 0] }]); } }
    return { parts: p, solid: [[0, W + 0.26, 0.76, 0.26, 2.5]] };
  },
  /** Een rond raam met de maan erin. */
  maanraam: (c) => {
    const y = (c.y || 0) + 2.3, F = '#c8d4f0';
    return { parts: [...ring(10, (a) => [[0.5, 0.16, 0.16, sin(a) * 0.72, y + cos(a) * 0.72, W + 0.1, F, T.BLOCK, { r: [0, 0, -a] }]]), ...[0, PI / 4, PI / 2, -PI / 4].map((a) => [1.36, 0.56, 0.05, 0, y, W + 0.05, '#1e2a5e', T.PLAIN, { r: [0, 0, a], glow: 0.3 }]), [0.5, 0.5, 0.06, 0.12, y + 0.1, W + 0.07, '#fff2c0', T.PLAIN, { glow: 1.3 }], [0.42, 0.42, 0.065, 0.12, y + 0.1, W + 0.07, '#fff2c0', T.PLAIN, { r: [0, 0, PI / 4], glow: 1.3 }], ...[[-0.4, 0.3], [-0.3, -0.36], [0.44, -0.4], [-0.5, -0.04]].map(([x, v]) => [0.05, 0.05, 0.05, x, y + v, W + 0.08, '#ffffff', T.PLAIN, { glow: 2.4 }])], lights: [[0.1, y, 0.5, '#c8d8ff', 11, 9]] };
  },
  /** Tekeningen aan de muur. Op elke tekening staat dezelfde reus, en hij kijkt moe. */
  tekening: (c) => { const y = (c.y || 0) + rand(1.6, 2.4, c.rng), k = pick([SKY, '#ffd8a0', '#ffc8d8'], c.rng), a = rand(-0.1, 0.1, c.rng); return { parts: [[0.96, 0.8, 0.03, 0, y, W + 0.04, '#fffaf0', T.PLAIN, { r: [0, 0, a] }], [0.3, 0.44, 0.04, 0, y - 0.1, W + 0.05, k, T.PLAIN, { r: [0, 0, a], glow: 0.2 }], [0.24, 0.24, 0.045, 0, y + 0.2, W + 0.05, '#f0c4a0', T.PLAIN, { r: [0, 0, a], glow: 0.2 }], ...both((s) => [[0.1, 0.03, 0.05, s * 0.06, y + 0.22, W + 0.055, '#4a3a5a'], [0.24, 0.05, 0.04, s * 0.24, y - 0.04, W + 0.05, k, T.PLAIN, { r: [0, 0, s * 0.4] }]]), [0.1, 0.1, 0.05, 0.36, y + 0.26, W + 0.05, YELLOW, T.PLAIN, { glow: 0.5 }], [0.1, 0.05, 0.05, 0, y + 0.42, W + 0.06, RED]] }; },
  /** Sterren aan touwtjes, die langzaam rondgaan. */
  sterrenmobiel: (c) => { const y = max(3, c.h - 0.9); return { parts: [[0.04, c.h - y, 0.04, 0, (c.h + y) / 2, 0, CREAM]], lights: [[0, y - 0.5, 0, '#ffe8b0', 9, 9]], spin: [{ parts: MOBILE, x: 0, y, z: 0, s: 0.95, speed: 0.35, axis: 'y' }] }; },
  /** Een slinger met vlaggetjes. */
  vlaggetjes: (c) => { const p = [], y = c.h - 0.5; for (let i = -3; i <= 3; i++) { const v = y - (9 - i * i) * 0.045; p.push([0.24, 0.04, 0.03, i * 0.24, v, 0, CREAM], [0.2, 0.2, 0.03, i * 0.24, v - 0.11, 0, [RED, YELLOW, BLUE, '#5ac08a'][(i + 3) % 4], T.CLOTH], [0.1, 0.12, 0.03, i * 0.24, v - 0.25, 0, [RED, YELLOW, BLUE, '#5ac08a'][(i + 3) % 4], T.CLOTH]); } return { parts: p }; },
  /** De vlag in de kamer van Bulder: zijn muts, zijn beer en zijn maan. */
  slaapvlag: (c) => { const y = (c.y || 0) + 1.2; return { parts: [[1.5, 0.12, 0.14, 0, y + 1.3, W + 0.14, YELLOW, T.METAL], [1.2, 2.2, 0.06, 0, y + 0.2, W + 0.12, BLUE, T.CLOTH], ...both((k) => [[0.5, 0.4, 0.06, k * 0.34, y - 1.06, W + 0.12, BLUE, T.CLOTH, { r: [0, 0, k * 0.5] }], [0.1, 2.2, 0.07, k * 0.52, y + 0.2, W + 0.13, CREAM, T.CLOTH]]), [0.6, 0.6, 0.05, 0, y + 0.4, W + 0.16, '#fff2c0', T.PLAIN, { glow: 0.9 }], [0.44, 0.44, 0.06, 0.18, y + 0.5, W + 0.17, BLUE, T.CLOTH], ...star(0.3, y + 0.75, W + 0.17, 0.12), ...star(-0.3, y - 0.2, W + 0.17, 0.1), ...star(0.24, y - 0.46, W + 0.17, 0.14)], lights: [[0, y + 0.4, 0.5, '#fff0c0', 4, 6]] }; },
};

/** Welke stukken bij welke verdieping horen. */
export const SETS = {
  weerkelder: { muur: { weerkast: [2, 3], bliksemrek: [1, 1], regenvaten: [1, 2] }, vrij: { wolkenketel: [1, 1] }, los: { sneeuwbol: [0, 1], regenvaten: [0, 1] }, hangt: { weerglas: [1, 2], afsluiter: [1, 2] }, plafond: { hangwolk: [2, 3], buizen: [1, 2] } },
  keuken: { muur: { aanrecht: [2, 3], reuzenvork: [1, 2] }, vrij: { theekop: [1, 1], kaas: [0, 1] }, los: { eierdop: [0, 1], bordentoren: [1, 1], lucifers: [1, 1] }, hangt: { keukenraam: [1, 2], muizengat: [1, 1] }, plafond: { hangpan: [1, 2], worsten: [1, 2] } },
  slaapzaal: { loper: true, muur: { ledikant: [2, 3], nachtlamp: [2, 2], verhaaltjes: [0, 1] }, vrij: { knuffel: [1, 1], hobbelpaard: [0, 1] }, los: { blokken: [1, 1], speeldoos: [0, 1] }, hangt: { maanraam: [1, 2], tekening: [1, 3] }, plafond: { sterrenmobiel: [1, 2], vlaggetjes: [1, 2] } },
};
export const HALL = { wolk: [['slaapvlag', 3], ['sterrenmobiel', 'sterrenmobiel', 'sterrenmobiel', 'hangwolk']] };
export const ABOVE = { weerkelder: 'buizen', keuken: 'worsten', slaapzaal: 'vlaggetjes' };
/** Wat er in een nis in de muur staat. w = een toevalsgetal van 0 tot 1. */
export const NICHES = { wolk: (w, candles) => (w < 0.3 ? candles : w < 0.65 ? jar(0, 0, 0, floor(w * 30), 1.5) : shroom(0, 0, 0, 1.1)) };

export const RELIEFS = {
  /** Boven het bed: een raam vol nacht, met de maan, sterren en een slapende wolk. */
  wolk: () => {
    const p = [], y = 7.6, F = '#c8d4f0';
    p.push([6.6, 2.7, 0.08, 0, y, W + 0.05, '#1a2456', T.PLAIN, { glow: 0.25 }], ...both((k) => [[0.4, 3.1, 0.4, k * 3.4, y, W + 0.2, F, T.BLOCK], [0.16, 2.7, 0.2, k * 1.14, y, W + 0.12, F, T.BLOCK]]), [7.2, 0.36, 0.44, 0, y + 1.5, W + 0.22, YELLOW, T.METAL], [7.2, 0.36, 0.5, 0, y - 1.5, W + 0.24, YELLOW, T.METAL]);
    p.push([1.5, 1.5, 0.06, 0, y + 0.14, W + 0.12, '#fff2c0', T.PLAIN, { glow: 1.2 }], [1.5, 1.5, 0.055, 0, y + 0.14, W + 0.12, '#fff2c0', T.PLAIN, { r: [0, 0, PI / 4], glow: 1.2 }], ...both((k) => [[0.3, 0.06, 0.06, k * 0.32, y + 0.24, W + 0.17, '#b8963a'], [0.16, 0.08, 0.05, k * 0.44, y + 0.04, W + 0.165, '#ffc890', T.PLAIN, { glow: 0.8 }]]), [0.3, 0.07, 0.06, 0, y - 0.2, W + 0.17, '#b8963a']);
    for (let i = 0; i < 14; i++) p.push(...star((i % 2 ? 1 : -1) * (1.6 + ((i * 7) % 10) * 0.16), y - 1 + ((i * 5) % 9) * 0.25, W + 0.12, 0.09 + (i % 3) * 0.05, 1.8, i % 3 ? '#ffffff' : '#ffe27a'));
    p.push(...puff(-2.1, y - 0.8, W + 0.3, 0.4, '#dfe8fa'), ...puff(2.2, y - 0.66, W + 0.3, 0.46, '#dfe8fa'));
    return { parts: p };
  },
};
