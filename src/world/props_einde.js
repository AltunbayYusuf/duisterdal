// Wat er op Het Einde staat en ligt: potloden als bomen, bomen zoals een kind ze tekent, krullen van een puntenslijper, en
// letters die uit een zin gevallen zijn.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { letters } from '../gfx/letters.js';
import { pick, rand } from '../core/util.js';

const { cos, sin, PI } = Math, free = { c: 0 };
export const CRAYON = ['#e8404a', '#ff8a2a', '#ffc81e', '#5ab848', '#2fa8a0', '#2f6ae8', '#8a4ad0', '#ff7ab0'];
const INK = '#1c1a2c', WOOD = '#e8c490';
/** Een zeskantige staaf rechtop: drie blokken die om elkaar heen gedraaid zijn. */
export const hex = (R, h, y, c, t = T.PLAIN, o = {}, x = 0, z = 0) => [0, 1, 2].map((i) => [R * 1.155, h, R * 2, x, y + h / 2, z, i ? shade(c, 1 - i * 0.05) : c, t, { ...o, r: [0, (i * PI) / 3, 0] }]);
/** Een potlood met de punt naar boven. */
export const pencil = (R, h, c, x = 0, z = 0, y = 0) => [
  ...hex(R, h, y, c, T.PLAIN, {}, x, z), ...[[0.94, 0.5], [0.72, 0.45], [0.5, 0.4]].flatMap(([k, q], i) => hex(R * k, R * q * 1.7, y + h + R * [0, 0.85, 1.6][i], i ? WOOD : shade(WOOD, 0.94), T.PLANK, free, x, z)), [R * 0.44, R * 0.9, R * 0.44, x, y + h + R * 2.7, z, c, T.PLAIN, { c: 0, r: [0, 0.5, 0] }],
];
export const PAPERPLANTS = {
  potlood: (r) => pencil(rand(0.28, 0.42, r), rand(3, 6.4, r), pick(CRAYON, r)),
  /** Een boom zoals een kind hem tekent: een streep met een wolk erop, van karton. */
  schetsboom: (r) => {
    const c = pick(['#6abf4a', '#8ad05a', '#4aa85a'], r), h = rand(1.6, 2.4, r), p = [[0.26, h, 0.2, 0, h / 2, 0, '#8a5a34', T.PLANK]];
    for (const a of [0, PI / 2]) p.push([2.2, 1.1, 0.12, 0, h + 0.5, 0, c, T.PAPER, { r: [0, a, 0], c: 0, sway: 0.3 }], [1.5, 1.8, 0.1, 0, h + 0.6, 0, shade(c, 1.06), T.PAPER, { r: [0, a, 0], c: 0, sway: 0.3 }], [0.9, 2.2, 0.08, 0, h + 0.62, 0, c, T.PAPER, { r: [0, a, 0], c: 0, sway: 0.3 }]);
    for (let i = 0; i < 3; i++) p.push([0.2, 0.2, 0.18, rand(-0.8, 0.8, r), h + rand(0.2, 1.1, r), 0.02, '#e8303a', T.PLAIN, { c: 0, sway: 0.3 }]);
    return p;
  },
  /** Een krul uit de puntenslijper. */
  krul: (r) => { const c = pick(CRAYON, r), a0 = r() * 6, p = []; for (let i = 0; i < 9; i++) { const a = a0 + i * 0.62, R = 0.42 - i * 0.025, y = 0.12 + i * 0.05; p.push([0.3, 0.3, 0.05, sin(a) * R, y, cos(a) * R, WOOD, T.PLANK, { r: [0.35, a, 0], c: 0 }], [0.3, 0.07, 0.06, sin(a) * (R + 0.05), y + 0.15, cos(a) * (R + 0.05), c, T.PLAIN, { r: [0.35, a, 0], c: 0 }]); } return p; },
  /** Een idee dat het niet gehaald heeft. */
  prop: (r) => { const s = rand(0.36, 0.7, r), p = []; for (let i = 0; i < 4; i++) p.push([s * rand(0.8, 1.1, r), s * rand(0.7, 1, r), s * rand(0.8, 1.1, r), 0, s * 0.45, 0, i % 2 ? '#f4eedf' : '#fffaf0', T.PAPER, { r: [r() * 1.4, r() * 3, r() * 1.4], c: 0 }]); return p; },
  punaisje: (r) => { const c = pick(CRAYON, r), t = r() * 6; return [[0.4, 0.08, 0.4, 0, 0.14, 0, c, T.PLAIN, { r: [0.5, t, 0], c: 0 }], [0.2, 0.24, 0.2, 0, 0.26, 0.08, c, T.PLAIN, { r: [0.5, t, 0], c: 0 }], [0.32, 0.07, 0.32, 0, 0.38, 0.14, shade(c, 1.1), T.PLAIN, { r: [0.5, t, 0], c: 0 }], [0.04, 0.3, 0.04, 0, 0.02, -0.08, '#c8d0dc', T.METAL, { r: [0.5, t, 0], c: 0 }]]; },
  clip: (r) => { const a = r() * 6, c = pick(['#b8c4d4', '#e8404a', '#2f6ae8', '#5ab848'], r), q = (w, d, x, z) => [w, 0.06, d, x * cos(a) + z * sin(a), 0.05, z * cos(a) - x * sin(a), c, T.METAL, { r: [0, a, 0], c: 0 }]; return [q(0.06, 0.9, -0.2, 0), q(0.06, 0.74, 0.2, -0.08), q(0.46, 0.06, 0, 0.45), q(0.46, 0.06, 0, -0.45), q(0.06, 0.56, -0.08, 0.02), q(0.06, 0.4, 0.08, 0.06), q(0.22, 0.06, 0, 0.3), q(0.3, 0.06, 0.05, -0.26)]; },
  kruimel: (r) => { const p = []; for (let i = 0; i < 6; i++) { const a = r() * 6, d = rand(0, 0.5, r); p.push([rand(0.08, 0.2, r), 0.08, 0.08, sin(a) * d, 0.05, cos(a) * d, i % 2 ? '#ff9ab8' : '#e87a9a', T.PLAIN, { r: [0, a, 0], c: 0 }]); } return p; },
  /** Gras van vijf streepjes inkt. */
  streepjes: (r) => { const p = []; for (let i = 0; i < 6; i++) { const a = i * 1.1 + r(), d = rand(0.03, 0.3, r), h = rand(0.3, 0.7, r); p.push([0.045, h, 0.02, cos(a) * d, h / 2, sin(a) * d, i % 2 ? INK : '#5ab848', T.PLAIN, { r: [sin(a) * 0.3, a, -cos(a) * 0.3], sway: 0.5, leaf: true, c: 0 }]); } return p; },
  bloempje: (r) => { const c = pick(['#e8404a', '#2f6ae8', '#ff7ab0', '#8a4ad0'], r), h = rand(0.5, 0.9, r), p = [[0.05, h, 0.05, 0, h / 2, 0, '#4a9a3a', T.PLAIN, { sway: 0.3, c: 0 }], [0.18, 0.18, 0.1, 0, h, 0, '#ffc81e', T.PLAIN, { sway: 0.5, c: 0 }], [0.24, 0.06, 0.12, 0.12, h * 0.4, 0, '#5ab848', T.PLAIN, { r: [0, 0, 0.5], sway: 0.3, c: 0 }]]; for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; p.push([0.17, 0.17, 0.06, sin(a) * 0.17, h + cos(a) * 0.17, 0, c, T.PLAIN, { r: [0, 0, -a], sway: 0.5, c: 0 }]); } return p; },
  /** Een letter die uit een zin gevallen is. Sommige liggen op hun rug. */
  letter: (r) => { const ch = pick([...'ABDEGHKMNORSTVWZ'], r), s = rand(1.2, 1.9, r), c = pick([INK, '#3a3850', '#e8404a', '#2f6ae8'], r), lie = r() < 0.4; return letters(ch, { size: s, depth: 0.4, color: c, y: lie ? 0.22 : 0, lying: lie, o: {} }); },
  /** Voor in het Dikke Boek: stapeltjes boeken, een potje inkt en een beker met pennen. */
  boekje: (r) => { const p = []; let y = 0; for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { const c = pick(CRAYON, r), h = rand(0.14, 0.26, r), w = rand(0.6, 0.86, r), a = r() * 0.8; p.push([w, h, w * 0.74, 0, y + h / 2, 0, shade(c, 0.8), T.PLAIN, { r: [0, a, 0] }], [w * 0.94, h * 0.7, w * 0.76, 0.02, y + h / 2, 0.02, '#f6f0de', T.PAPER, { r: [0, a, 0], c: 0 }]); y += h; } return p; },
  inktpotje: (r) => { const c = pick(['#2a3470', INK, '#8a2a3a'], r), a = r() * 3; return [[0.5, 0.42, 0.5, 0, 0.21, 0, blend(c, '#a8c4e8', 0.3), T.PLAIN, { r: [0, a, 0] }], [0.4, 0.3, 0.52, 0, 0.18, 0, c, T.PLAIN, { r: [0, a, 0], c: 0 }], [0.28, 0.12, 0.28, 0, 0.46, 0, c, T.PLAIN, { r: [0, a, 0], c: 0 }], [0.36, 0.05, 0.36, 0, 0.52, 0, '#c8a04a', T.METAL, { r: [0, a, 0], c: 0 }], [0.03, 0.8, 0.12, 0.08, 0.86, 0, '#f4f0e6', T.FEATHER, { r: [0.1, a, -0.3], c: 0 }]]; },
  pennen: (r) => [...hex(0.26, 0.56, 0, '#5a6a8a', T.GRATE), ...[0, 1, 2, 3].flatMap((i) => { const a = i * 1.6 + r(), c = pick(CRAYON, r), h = rand(0.5, 0.8, r); return [[0.08, h, 0.08, sin(a) * 0.12, 0.5 + h / 2, cos(a) * 0.12, c, T.PLAIN, { r: [cos(a) * 0.2, 0, -sin(a) * 0.2], c: 0 }], [0.06, 0.1, 0.06, sin(a) * (0.13 + h * 0.2), 0.54 + h, cos(a) * (0.13 + h * 0.2), WOOD, T.PLAIN, { r: [cos(a) * 0.2, 0, -sin(a) * 0.2], c: 0 }]]; })],
};
export const PAPERPLANTS_SOLID = { potlood: [0.4, 6], schetsboom: [0.24, 3], letter: [0.62, 1.2] };
