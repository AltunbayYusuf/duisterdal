// Wat er groeit op de bodem van het Verdronken Rijk: wier zo hoog als een huis, koraal in alle kleuren van een snoepwinkel,
// en boven op de dijk gewoon helmgras.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { pick, rand } from '../core/util.js';

const { cos, sin, PI } = Math;
export const CORAL = ['#ff6a8a', '#ff9a4a', '#b46af0', '#ffd04a', '#4ad0c0', '#ff8ad0'];
export const SEAPLANTS = {
  /** Wier dat naar het licht groeit. Je loopt er gewoon tussendoor. */
  kelp: (r) => {
    const n = 5 + Math.floor(r() * 5), c = pick(['#3f9a4e', '#5aa03e', '#2f8a5a', '#8a9a3a'], r), p = [];
    for (let i = 0; i < n; i++) {
      const y = i * 1.02, a = i * 1.7 + r(), dx = sin(i * 0.8) * 0.2, k = 1 - (i / n) * 0.4;
      p.push([0.16, 1.1, 0.16, dx, y + 0.5, 0, shade(c, 0.8), T.PLAIN, { sway: 0.2 + i * 0.16, leaf: true, c: 0 }]);
      for (const q of [0, PI]) p.push([1.15 * k, 0.4, 0.06, dx + cos(a + q) * 0.55 * k, y + 0.72, sin(a + q) * 0.55 * k, i % 2 ? c : shade(c, 1.14), T.PLAIN, { r: [0, -(a + q), 0.5], sway: 0.35 + i * 0.18, leaf: true, c: 0 }]);
      if (i % 2) p.push([0.2, 0.2, 0.2, dx + cos(a) * 0.24, y + 0.5, sin(a) * 0.24, '#d8c84a', T.PLAIN, { sway: 0.3 + i * 0.17, leaf: true, c: 0, glow: 0.12 }]);
    }
    return p;
  },
  /** Koraal met takken. */
  koraalboom: (r) => {
    const c = pick(CORAL, r), h = rand(0.8, 1.3, r), p = [[0.5, h, 0.5, 0, h / 2, 0, shade(c, 0.8), T.ROCK], [0.9, 0.3, 0.9, 0, 0.1, 0, '#b8a890', T.ROCK]], n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + r() * 0.6, l = rand(1, 1.6, r), t = rand(0.5, 0.95, r), x = cos(a) * sin(t) * l * 0.5, z = sin(a) * sin(t) * l * 0.5, y = h + cos(t) * l * 0.4;
      p.push([0.3, l, 0.3, x, y, z, c, T.ROCK, { r: [sin(a) * t, 0, -cos(a) * t], c: 0 }]);
      for (const k of [-0.5, 0.5]) p.push([0.18, 0.8, 0.18, x * 2 + sin(a) * k * 0.6, y + l * 0.44, z * 2 - cos(a) * k * 0.6, shade(c, 1.12), T.ROCK, { r: [k * cos(a) - sin(a) * 0.2, 0, k * sin(a)], c: 0 }], [0.24, 0.2, 0.24, x * 2 + sin(a) * k * 1.05, y + l * 0.44 + 0.4, z * 2 - cos(a) * k * 1.05, '#fff0e8', T.PLAIN, { c: 0, glow: 0.35 }]);
    }
    return p;
  },
  /** Klein koraal: een hersenbol, een rij orgelpijpen of een waaier. */
  koraal: (r) => {
    const c = pick(CORAL, r), kind = Math.floor(r() * 3), p = [];
    if (!kind) return [[0.9, 0.5, 0.9, 0, 0.22, 0, c, T.GILL], [0.66, 0.3, 0.66, 0, 0.56, 0, shade(c, 1.1), T.GILL], [1.06, 0.2, 1.06, 0, 0.08, 0, shade(c, 0.8), T.GILL]];
    if (kind === 1) { for (let i = 0; i < 7; i++) { const a = i * 0.9, h = rand(0.4, 1.1, r), d = i ? 0.3 : 0; p.push([0.22, h, 0.22, cos(a) * d, h / 2, sin(a) * d, i % 2 ? c : shade(c, 0.86), T.PLAIN], [0.12, 0.03, 0.12, cos(a) * d, h + 0.01, sin(a) * d, '#3a2440', T.PLAIN]); } return p; }
    p.push([0.12, 0.5, 0.12, 0, 0.2, 0, shade(c, 0.7), T.PLAIN]);
    for (let i = -3; i <= 3; i++) p.push([0.1, 1 - Math.abs(i) * 0.1, 0.05, i * 0.17, 0.68 - Math.abs(i) * 0.06, 0, i % 2 ? c : shade(c, 1.12), T.PLAIN, { r: [0, 0, -i * 0.24], sway: 0.2 }]);
    return [...p, [1, 0.06, 0.04, 0, 0.62, 0, c, T.PLAIN, { sway: 0.2 }], [0.8, 0.06, 0.04, 0, 0.88, 0, c, T.PLAIN, { sway: 0.2 }]];
  },
  /** Een anemoon. De puntjes geven een beetje licht. */
  anemoon: (r) => {
    const c = pick(['#ff9ad0', '#8af0c8', '#c8a0ff', '#ffc87a'], r), p = [[0.5, 0.36, 0.5, 0, 0.16, 0, shade(c, 0.6), T.PLAIN]];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, t = i < 3 ? 0.15 : 0.55, d = i < 3 ? 0.1 : 0.24, h = rand(0.4, 0.66, r); p.push([0.1, h, 0.1, cos(a) * d * 1.5, 0.32 + h / 2, sin(a) * d * 1.5, c, T.PLAIN, { r: [sin(a) * t, 0, -cos(a) * t], sway: 0.7 }], [0.13, 0.1, 0.13, cos(a) * d * 2.4, 0.36 + h * 0.94, sin(a) * d * 2.4, '#ffffff', T.PLAIN, { sway: 0.9, glow: 0.7 }]); }
    return p;
  },
  /** Zeegras. */
  wiertje: (r) => { const p = [], c = pick(['#4fae5a', '#3f9a6a', '#7aae3e'], r); for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), d = rand(0.05, 0.4, r), h = rand(0.5, 1.3, r); p.push([0.12, h, 0.03, cos(a) * d, h / 2, sin(a) * d, i % 2 ? c : shade(c, 0.84), T.PLAIN, { r: [0, a, rand(-0.16, 0.16, r)], sway: 0.8, leaf: true, c: 0 }]); } return p; },
  zeester: (r) => { const c = pick(['#ff8a4a', '#e8484a', '#ffd04a', '#b46af0'], r), a0 = r() * 3, p = [[0.24, 0.12, 0.24, 0, 0.06, 0, c, T.CAP]]; for (let i = 0; i < 5; i++) { const a = a0 + i * 1.257; p.push([0.36, 0.1, 0.15, cos(a) * 0.24, 0.05, sin(a) * 0.24, c, T.CAP, { r: [0, -a, 0] }], [0.05, 0.03, 0.05, cos(a) * 0.24, 0.11, sin(a) * 0.24, '#fff0d0', T.PLAIN]); } return p; },
  schelp: (r) => { const c = pick(['#fff0e4', '#ffd0c8', '#f0e0ff'], r), p = [], a = r() * 3; for (let i = -2; i <= 2; i++) p.push([0.12, 0.08, 0.42 - Math.abs(i) * 0.05, i * 0.1, 0.08 - Math.abs(i) * 0.02, 0, i % 2 ? shade(c, 0.88) : c, T.PLAIN, { r: [-0.3, i * 0.24, 0] }]); return a > 2 ? [...p, [0.1, 0.1, 0.1, 0, 0.06, 0.24, '#ffffff', T.PLAIN, { glow: 0.5 }]] : p; },
  helmgras: (r) => { const p = [], c = pick(['#a8c06a', '#8fb060', '#c0c87a'], r); for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), d = rand(0.04, 0.34, r), h = rand(0.5, 1, r), t = rand(0.1, 0.4, r); p.push([0.06, h, 0.03, cos(a) * d * 1.4, h * 0.46, sin(a) * d * 1.4, i % 2 ? c : shade(c, 0.86), T.PLAIN, { r: [sin(a) * t, 0, -cos(a) * t], sway: 1, leaf: true, c: 0 }]); } return p; },
  /** Voor het Badpaleis: een emmer met een zwabber, een stuk zeep en een eendje dat iemand vergeten is. */
  emmer: (r) => { const c = pick(['#e8584a', '#4a90c8', '#5ab88a'], r), a = r() * 3; return [[0.5, 0.5, 0.42, 0, 0.27, 0, c, T.PLAIN, { r: [0, a, 0] }], [0.42, 0.5, 0.5, 0, 0.27, 0, shade(c, 0.94), T.PLAIN, { r: [0, a, 0] }], [0.58, 0.07, 0.5, 0, 0.52, 0, '#d8dee8', T.METAL, { r: [0, a, 0] }], [0.4, 0.03, 0.4, 0, 0.5, 0, '#a8e0ee', T.WATER, { glow: 0.2, c: 0, r: [0, a, 0] }], ...(r() < 0.6 ? [[0.06, 1.5, 0.06, 0.1, 0.95, 0, '#b8824a', T.PLANK, { r: [0.2, 0, -0.24], c: 0 }], [0.3, 0.24, 0.2, -0.05, 0.42, -0.1, '#f4f0e4', T.FUR, { c: 0 }]] : [])]; },
  zeepje: (r) => { const c = pick(['#ffb0d8', '#a8e0c8', '#fff0a8', '#c8c0ff'], r), a = r() * 3; return [[0.7, 0.26, 0.44, 0, 0.13, 0, c, T.PLAIN, { r: [0, a, 0] }], [0.6, 0.3, 0.36, 0, 0.15, 0, shade(c, 1.06), T.PLAIN, { r: [0, a, 0] }], ...[0, 1, 2].map((i) => [0.12 + i * 0.04, 0.12 + i * 0.04, 0.12 + i * 0.04, cos(i * 2 + a) * 0.3, 0.3 + i * 0.05, sin(i * 2 + a) * 0.2, '#ffffff', T.PLAIN, { c: 0, glow: 0.2 }])]; },
  eendje: (r) => { const a = r() * 6; return [[0.4, 0.26, 0.54, 0, 0.16, 0, '#ffd84a', T.PLAIN, { r: [0, a, 0] }], [0.26, 0.26, 0.26, sin(a) * 0.14, 0.4, cos(a) * 0.14, '#ffd84a', T.PLAIN, { r: [0, a, 0] }], [0.16, 0.06, 0.14, sin(a) * 0.32, 0.38, cos(a) * 0.32, '#ff8a2a', T.PLAIN, { r: [0, a, 0] }], [0.28, 0.05, 0.03, sin(a) * 0.27, 0.46, cos(a) * 0.27, '#1a1210', T.PLAIN, { r: [0, a, 0], c: 0 }]]; },
};
export const SEAPLANTS_SOLID = { koraalboom: [0.5, 1.9] };
