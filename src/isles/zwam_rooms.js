// Wat er onder Zwamwoud in de kerker staat, hangt en ligt. Zelfde vorm als world/furniture.js: gezien vanaf de muur, met x
// naar rechts, y omhoog en z de kamer in. De muur zit op z = -0.75.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { HOODS, hood } from '../gfx/hood.js';
import { pick, rand } from '../core/util.js';

const W = -0.75, WOOD = '#7a5a44', ROOT = '#7a6050', STEM = '#f0e6d8', GLOWS = ['#8ff0e0', '#ff9ad8', '#ffb86a', '#c8ff8a'], { abs, cos, hypot, max, min, sin, PI } = Math;
/** Een klein zwammetje dat licht geeft. */
const cap = (x, y, z, h, w, c, g = 0.9) => [[w * 0.3, h, w * 0.3, x, y + h / 2, z, STEM, T.SKIN], [w, w * 0.36, w, x, y + h, z, c, T.CAP, { glow: g }], [w * 0.6, w * 0.24, w * 0.6, x, y + h + w * 0.26, z, blend(c, '#ffffff', 0.25), T.CAP, { glow: g }]];
/** Een wortel door een rij punten [x, y, z], van dik naar dun. */
const root = (pts, w0, w1, c = ROOT) => pts.slice(1).map(([x, y, z], i) => {
  const [a, b, d] = pts[i], dx = x - a, dy = y - b, dz = z - d, l = hypot(dx, dy, dz), w = w0 + ((w1 - w0) * (i + 0.5)) / (pts.length - 1);
  return [w, l + w * 0.5, w, (a + x) / 2, (b + y) / 2, (d + z) / 2, i % 2 ? c : shade(c, 0.88), T.BARK, { r: [Math.atan2(dz, dy), 0, -Math.asin(dx / l)], c: 0 }];
});

export const PIECES = {
  /** Een groepje lichtzwammen, in elke zaal een andere kleur. */
  zwamgroep: (c) => {
    const k = pick(GLOWS, c.rng), p = [[0.9, 0.1, 0.8, 0, 0.04, 0, shade(c.stone, 0.8), T.MUD]];
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + c.rng(), d = i ? rand(0.18, 0.5, c.rng) : 0; p.push(...cap(cos(a) * d, 0.06, sin(a) * d, rand(0.2, 0.75, c.rng) * (i ? 0.8 : 1.3), rand(0.2, 0.44, c.rng), i % 3 ? k : blend(k, '#ffffff', 0.2))); }
    return { parts: p, lights: [[0, 1, 0, k, 8, 8]] };
  },
  /** Plankzwammen aan de muur, met licht onder elke plank. */
  zwamtrap: (c) => {
    const y = c.y || 0, k = pick(['#e08a3a', '#c8486a', '#8a5ac8', '#4a9a94'], c.rng), p = [], x0 = rand(-0.3, 0.3, c.rng);
    for (let i = 0; i < 5; i++) { const w = rand(0.5, 1.05, c.rng), x = x0 + (i % 2 ? 1 : -1) * rand(0.1, 0.35, c.rng), v = y + 0.9 + i * 0.55, d = w * 0.52; p.push([w, 0.13, d, x, v, W + d / 2, i % 2 ? k : shade(k, 1.15), T.CAP, { glow: 0.12, c: 0 }], [w * 0.7, 0.11, d + 0.12, x, v + 0.01, W + d / 2 + 0.05, k, T.CAP, { glow: 0.12, c: 0 }], [w * 0.86, 0.05, d * 0.9, x, v - 0.09, W + d / 2, '#ffe8c0', T.GILL, { glow: 0.8, c: 0 }]); }
    return { parts: p, lights: [[x0, y + 2, 0.1, '#ffd8a0', 5, 6]] };
  },
  /** Lange wortels die langs de muur naar beneden hangen. */
  wortelgordijn: (c) => {
    const y = c.y || 0, top = min(c.h + 0.1, y + 5.2), p = [];
    for (let i = 0; i < 6; i++) { const x = -0.62 + i * 0.25, low = y + rand(0.5, 2.4, c.rng), n = 4; p.push(...root(Array.from({ length: n + 1 }, (_, j) => [x + sin(j * 1.9 + i) * 0.1, top + ((low - top) * j) / n, W + 0.16 + abs(sin(j * 1.3 + i * 2)) * 0.12]), rand(0.13, 0.24, c.rng), 0.05, i % 2 ? ROOT : '#665044')); if (i % 2) p.push([0.09, 0.11, 0.09, x + sin(n * 1.9 + i) * 0.1, low - 0.04, W + 0.24, pick(GLOWS, c.rng), T.PLAIN, { glow: 1.6 }]); }
    return { parts: p };
  },
  /** Een knol in een nest van wortels. Hij klopt zachtjes, zegt men. */
  knol: (c) => {
    const k = pick(['#c8ff8a', '#ffb0dc', '#8ff0e0'], c.rng), p = [[0.8, 0.96, 0.6, 0, 0.86, W + 0.34, k, T.CAP, { glow: 0.55 }], [0.6, 1.14, 0.5, 0, 0.86, W + 0.34, blend(k, '#ffffff', 0.2), T.CAP, { glow: 0.55 }], [0.6, 0.7, 0.76, 0, 0.86, W + 0.36, k, T.CAP, { glow: 0.55 }]];
    for (let i = 0; i < 7; i++) { const a = -0.3 + i * 0.62, x = cos(a), y = sin(a); p.push(...root([[x * 0.95, max(0, 0.75 + y * 1.05), W + 0.08], [x * 0.62, 0.8 + y * 0.6, W + 0.4], [x * 0.2, 0.84 + y * 0.16, W + 0.76]], 0.2, 0.08)); }
    return { parts: p, solid: [[0, W + 0.3, 0.6, 0.4, 1.4]], lights: [[0, 1.2, 0.3, k, 9, 9]] };
  },
  /** Een vat zwammenwijn met een kraantje. */
  vat: (c) => ({
    parts: [[1.06, 0.76, 1.3, 0, 0.86, W + 0.7, WOOD, T.PLANK], [0.76, 1.06, 1.3, 0, 0.86, W + 0.7, WOOD, T.PLANK], [0.94, 0.94, 1.32, 0, 0.86, W + 0.7, shade(WOOD, 0.94), T.PLANK], ...[-0.42, 0.42].flatMap((z) => [[1.1, 0.8, 0.09, 0, 0.86, W + 0.7 + z, '#4a4e58', T.METAL], [0.8, 1.1, 0.09, 0, 0.86, W + 0.7 + z, '#4a4e58', T.METAL], [0.98, 0.98, 0.09, 0, 0.86, W + 0.7 + z, '#4a4e58', T.METAL]]), [1.3, 0.34, 0.2, 0, 0.17, W + 0.35, shade(WOOD, 0.7), T.BARK], [1.3, 0.34, 0.2, 0, 0.17, W + 1.05, shade(WOOD, 0.7), T.BARK],
      [0.1, 0.1, 0.24, 0, 0.62, W + 1.46, '#c9a24a', T.METAL], [0.07, 0.16, 0.07, 0, 0.7, W + 1.5, '#c9a24a', T.METAL], [0.07, 0.09, 0.07, 0, 0.44, W + 1.56, '#c8486a', T.CRYSTAL, { glow: 0.6 }], [0.5, 0.02, 0.44, 0, 0.02, W + 1.6, '#a83a5a', T.CRYSTAL, { glow: 0.25 }], ...cap(-0.3, 1.36, W + 0.5, 0.16, 0.26, pick(GLOWS, c.rng))],
    solid: [[0, W + 0.7, 0.55, 0.66, 1.4]],
  }),
  /** Een zwammerik die niets gehoord heeft. */
  slaper: (c) => {
    const k = pick(['#d0466c', '#de8a3c', '#4a8ad8'], c.rng);
    return { parts: [[0.94, 0.2, 1.7, 0, 0.12, 0.1, WOOD, T.PLANK], [0.84, 0.12, 1.56, 0, 0.26, 0.1, '#5a8a5a', T.GRASS], [0.6, 0.12, 0.34, 0, 0.36, W + 0.32, '#efe6d2', T.CLOTH], [0.5, 0.24, 0.86, 0, 0.42, 0.36, pick(['#7a4a9a', '#4a6a5a', '#8a4a3a'], c.rng), T.CLOTH], [0.6, 0.08, 0.2, 0, 0.55, 0.02, '#efe6d2', T.CLOTH], [0.32, 0.3, 0.32, 0, 0.52, W + 0.44, '#f0dcc4', T.SKIN], [0.1, 0.03, 0.03, -0.08, 0.68, W + 0.52, '#3a2a1c'], [0.1, 0.03, 0.03, 0.08, 0.68, W + 0.52, '#3a2a1c'], [0.08, 0.1, 0.08, 0, 0.68, W + 0.44, '#e8c8a8', T.SKIN], [0.8, 0.62, 0.16, 0, 0.56, W + 0.22, k, T.CAP], [0.62, 0.8, 0.16, 0, 0.56, W + 0.22, k, T.CAP], [0.5, 0.5, 0.14, 0, 0.56, W + 0.1, blend(k, '#ffffff', 0.1), T.CAP]], solid: [[0, 0.1, 0.48, 0.84, 0.5]] };
  },
  /** Een wortel die als een boog door de zaal loopt. */
  wortelboog: (c) => {
    const p = [], R = 1.5, h = min(2.7, c.h - 1.2), pts = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return [cos(a) * R, sin(a) * h - 0.1, sin(i * 1.4) * 0.12]; });
    p.push(...root(pts, 0.5, 0.36), ...root([[-R, 0, 0], [-R - 0.4, -0.1, 0.6]], 0.3, 0.14), ...root([[-R, 0, 0], [-R - 0.1, -0.1, -0.7]], 0.3, 0.14), ...root([[R, 0, 0], [R + 0.4, -0.1, -0.5]], 0.3, 0.14), ...root([[R, 0.1, 0], [R + 0.1, -0.1, 0.7]], 0.3, 0.14));
    for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.52, k = GLOWS[i % 4]; p.push(...cap(cos(a) * R, sin(a) * h + 0.06, sin(i * 2) * 0.1, 0.16, rand(0.2, 0.36, c.rng), k)); }
    for (const x of [-0.7, 0.1, 0.8]) { const l = rand(0.3, 0.7, c.rng), y = sin(Math.acos(x / R)) * h - 0.3; p.push([0.03, l, 0.03, x, y - l / 2, 0, '#a8b88a', T.CLOTH], [0.09, 0.1, 0.09, x, y - l, 0, '#c8ff8a', T.PLAIN, { glow: 1.7 }]); }
    return { parts: p, solid: [[-R, 0, 0.34, 2], [R, 0, 0.34, 2]], lights: [[0, 1.6, 0, '#c8ff8a', 6, 7]] };
  },
  /** Een reuzenzwam die net onder het plafond past. */
  reuzenstam: (c) => {
    const h = max(2.5, min(c.h - 1.5, rand(3, 4.4, c.rng))), w = rand(2.2, 2.9, c.rng), k = pick(HOODS, c.rng), g = pick(['#ffd8a8', '#a8f4e0', '#ffc0e4'], c.rng);
    return { parts: [[0.5, h, 0.5, 0, h / 2, 0, '#e4d8c2', T.BARK], [0.72, h * 0.3, 0.72, 0, h * 0.14, 0, shade('#e4d8c2', 0.9), T.BARK], [0.96, 0.24, 0.96, 0, 0.1, 0, shade('#e4d8c2', 0.76), T.BARK], [0.86, 0.06, 0.86, 0, h * 0.68, 0, '#f4e8d4', T.CLOTH], ...hood(0, h, 0, w, k, g, c.rng, { c: 0 }), ...cap(0.5, 0, 0.36, 0.34, 0.34, g), ...cap(-0.46, 0, 0.3, 0.2, 0.26, g)], solid: [[0, 0, 0.42, h]], lights: [[0, h - 0.8, 0, g, 11, 9]] };
  },
  /** Een moestuin, maar dan met zwammen. */
  bedden: (c) => {
    const p = [[2.1, 0.34, 0.1, 0, 0.16, 0.6, WOOD, T.PLANK], [2.1, 0.34, 0.1, 0, 0.16, -0.6, WOOD, T.PLANK], [0.1, 0.34, 1.2, 1.02, 0.16, 0, WOOD, T.PLANK], [0.1, 0.34, 1.2, -1.02, 0.16, 0, WOOD, T.PLANK], [1.96, 0.26, 1.12, 0, 0.14, 0, '#4a382e', T.MUD]];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if (c.rng() < 0.86) p.push(...cap(-0.8 + i * 0.4 + rand(-0.05, 0.05, c.rng), 0.26, -0.36 + j * 0.36, rand(0.1, 0.34, c.rng), rand(0.18, 0.3, c.rng), GLOWS[j], 0.7));
    p.push([0.05, 0.6, 0.05, 1.02, 0.5, 0.6, WOOD, T.BARK], [0.4, 0.24, 0.04, 1.02, 0.86, 0.6, '#e8d8b0', T.PLANK, { r: [0, 0.3, 0.08] }]);
    return { parts: p, solid: [[0, 0, 1.06, 0.62, 0.4]], lights: [[0, 1.1, 0, '#8ff0e0', 6, 7]] };
  },
  /** Een gieter, een emmer en een schepje. */
  gieter: () => ({ parts: [[0.44, 0.44, 0.36, -0.24, 0.24, 0, '#5a8a9a', T.METAL], [0.08, 0.5, 0.08, 0.1, 0.36, 0, '#5a8a9a', T.METAL, { r: [0, 0, -0.8] }], [0.2, 0.12, 0.2, 0.3, 0.52, 0, '#7aaaba', T.METAL, { r: [0, 0, -0.8] }], [0.08, 0.34, 0.06, -0.24, 0.6, 0, '#5a8a9a', T.METAL], [0.36, 0.06, 0.06, -0.3, 0.76, 0, '#5a8a9a', T.METAL], [0.38, 0.36, 0.38, 0.5, 0.18, W + 0.4, WOOD, T.PLANK], [0.3, 0.05, 0.3, 0.5, 0.36, W + 0.4, '#a8c8a0', T.CRYSTAL, { glow: 0.3 }], [0.07, 1.1, 0.07, -0.5, 0.56, W + 0.16, WOOD, T.BARK, { r: [-0.16, 0, 0] }], [0.26, 0.34, 0.05, -0.5, 0.12, W + 0.26, '#8a9098', T.METAL, { r: [-0.16, 0, 0] }]] }),
  /** Een vogelverschrikker. Niemand heeft ooit gezegd welke vogels hier komen. */
  verschrikker: (c) => {
    const k = pick(['#d0466c', '#8a4ac8', '#de8a3c'], c.rng);
    return { parts: [[0.1, 2, 0.1, 0, 0.9, 0, WOOD, T.BARK], [1.5, 0.09, 0.09, 0, 1.3, 0, WOOD, T.BARK], [0.5, 0.7, 0.3, 0, 1.1, 0, '#6a7a4a', T.CLOTH], [0.36, 0.22, 0.24, -0.44, 1.28, 0, '#6a7a4a', T.CLOTH], [0.36, 0.22, 0.24, 0.44, 1.28, 0, '#6a7a4a', T.CLOTH], [0.2, 0.16, 0.05, 0.1, 1, 0.16, '#c8a04a', T.CLOTH], ...[-0.72, 0.72].map((x) => [0.18, 0.12, 0.18, x, 1.28, 0, '#d8b868', T.THATCH]), [0.36, 0.34, 0.34, 0, 1.66, 0, '#d8b888', T.CLOTH], [0.07, 0.07, 0.02, -0.08, 1.7, 0.175, '#2a1a10'], [0.07, 0.07, 0.02, 0.08, 1.7, 0.175, '#2a1a10'], [0.2, 0.03, 0.02, 0, 1.57, 0.175, '#2a1a10'], [0.86, 0.14, 0.62, 0, 1.88, 0, k, T.CAP], [0.62, 0.14, 0.86, 0, 1.88, 0, k, T.CAP], [0.46, 0.16, 0.46, 0, 2.02, 0, blend(k, '#ffffff', 0.12), T.CAP]], solid: [[0, 0, 0.26, 1.9]] };
  },
  /** Een zak vol sporen aan een draad. */
  sporenzak: (c) => {
    const y = max(2.55, c.h - rand(1.6, 2.8, c.rng)), k = pick(['#c8ff6a', '#ffb0dc', '#a8f4e0'], c.rng);
    return { parts: [[0.06, c.h - y, 0.06, 0, (c.h + y) / 2 + 0.3, 0, '#a8988a', T.CLOTH], [0.44, 0.76, 0.56, 0, y, 0, k, T.CAP, { glow: 0.75 }], [0.56, 0.76, 0.44, 0, y, 0, k, T.CAP, { glow: 0.75 }], [0.4, 0.98, 0.4, 0, y, 0, blend(k, '#ffffff', 0.3), T.CAP, { glow: 0.8 }], [0.5, 0.1, 0.5, 0, y + 0.42, 0, '#8a7464', T.BARK], ...[[0.2, 0.1], [-0.16, 0.18], [0, -0.2]].map(([x, z], i) => [0.03, 0.34 + i * 0.1, 0.03, x, y - 0.6 - i * 0.05, z, k, T.PLAIN, { glow: 0.8 }])], lights: [[0, y - 0.3, 0, k, 9, 9]] };
  },
  /** Dunne witte draden met druppels licht. */
  draden: (c) => {
    const p = [], k = pick(['#e8f4ff', '#c8ff8a', '#ffc0e4'], c.rng);
    for (let i = 0; i < 9; i++) { const x = rand(-0.72, 0.72, c.rng), z = rand(-0.72, 0.72, c.rng), l = rand(0.6, max(0.8, c.h - 2.3), c.rng); p.push([0.025, l, 0.025, x, c.h - l / 2 + 0.2, z, '#efeaf4', T.CLOTH, { glow: 0.12 }], [0.07, 0.1, 0.07, x, c.h - l + 0.18, z, k, T.PLAIN, { glow: 1.8 }]); if (i % 3 === 0) p.push([0.05, 0.05, 0.05, x, c.h - l * 0.5, z, k, T.PLAIN, { glow: 1.2 }]); }
    return { parts: p };
  },
  /** Een zuil van zwamdraden, van de vloer tot het plafond. */
  zuilweb: (c) => {
    const p = [], n = 9;
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, a2 = a + 1.1; p.push(...root([[cos(a) * 0.85, 0, sin(a) * 0.85], [cos(a + 0.5) * 0.3, c.h * 0.36, sin(a + 0.5) * 0.3], [cos(a + 0.8) * 0.26, c.h * 0.62, sin(a + 0.8) * 0.26], [cos(a2) * 0.95, c.h + 0.1, sin(a2) * 0.95]], 0.12, 0.1, i % 3 ? '#e8e2ec' : '#cfc6d8')); }
    p.push([0.56, 0.5, 0.56, 0, c.h * 0.5, 0, '#e8c8ff', T.CAP, { glow: 0.7 }], [0.44, 0.7, 0.44, 0, c.h * 0.5, 0, '#f4e0ff', T.CAP, { glow: 0.8 }]);
    return { parts: p, solid: [[0, 0, 0.55, c.h]], lights: [[0, c.h * 0.5, 0.6, '#d8b0ff', 9, 9]] };
  },
  /** Het hart van het web: van hier lopen de draden alle kanten op. */
  hart: (c) => {
    const p = [[1.5, 0.24, 1.5, 0, 0.1, 0, '#8a7c92', T.MYCEL]], y = 1.25;
    p.push([0.96, 0.8, 0.7, 0, y, 0, '#ff7ab0', T.CAP, { glow: 0.6 }], [0.7, 1.1, 0.7, 0, y, 0, '#ff9ac8', T.CAP, { glow: 0.7 }], [0.7, 0.8, 0.96, 0, y, 0, '#ff7ab0', T.CAP, { glow: 0.6 }], [0.3, 0.4, 0.3, 0.12, y + 0.7, 0, '#c8486a', T.BARK, { r: [0.2, 0, -0.3] }]);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; p.push(...root([[cos(a) * 0.95, 0, sin(a) * 0.95], [cos(a) * 0.55, 0.62, sin(a) * 0.55], [cos(a) * 0.2, 0.95, sin(a) * 0.2]], 0.14, 0.08, '#d8cfe0')); if (i % 2) p.push(...root([[cos(a) * 0.24, y + 0.4, sin(a) * 0.24], [cos(a) * 0.5, (y + c.h) / 2, sin(a) * 0.5], [cos(a) * 1.3, c.h + 0.1, sin(a) * 1.3]], 0.09, 0.07, '#d8cfe0')); }
    return { parts: p, solid: [[0, 0, 0.72, 2]], lights: [[0, 1.6, 0, '#ff8ac0', 15, 11]] };
  },
  /** Een muur vol zwamdraden. */
  draadweb: (c) => {
    const y = c.y || 0, p = [];
    for (let i = 0; i < 7; i++) { const a = 0.3 + i * 0.42, l = rand(1.1, 2, c.rng); p.push(...root([[0, y + 0.7, W + 0.1], [cos(a) * l * 0.4 + 0.1, y + 0.7 + sin(a) * l * 0.7, W + 0.08], [max(-0.74, min(0.74, cos(a) * l * 0.62)), y + 0.7 + sin(a) * l * 1.3, W + 0.06]], 0.09, 0.04, '#e4dcea')); }
    p.push([0.4, 0.4, 0.22, 0, y + 0.7, W + 0.14, '#ffc0e4', T.CAP, { glow: 0.9 }], [0.24, 0.24, 0.3, 0, y + 0.7, W + 0.18, '#ffffff', T.CAP, { glow: 1.2 }]);
    return { parts: p, lights: [[0, y + 0.9, 0.2, '#ffb0dc', 5, 6]] };
  },
};

/** Welke stukken bij welke verdieping horen. */
export const SETS = {
  stronk: { muur: { vat: [1, 2], knol: [1, 1], slaper: [0, 1] }, vrij: { wortelboog: [1, 2] }, los: { zwamgroep: [1, 2] }, hangt: { wortelgordijn: [1, 3], zwamtrap: [1, 2] }, plafond: { wortel: [2, 4], sporenzak: [0, 1] } },
  tuin: { muur: { slaper: [1, 1], gieter: [1, 1], zwamgroep: [1, 1] }, vrij: { reuzenstam: [1, 2], bedden: [1, 2] }, los: { verschrikker: [0, 1] }, hangt: { zwamtrap: [2, 3] }, plafond: { sporenzak: [1, 2], wortel: [1, 2] } },
  draden: { muur: { knol: [1, 2], prooi: [0, 1] }, vrij: { hart: [1, 1], zuilweb: [1, 2] }, los: { zwamgroep: [1, 1] }, hangt: { draadweb: [2, 4] }, plafond: { draden: [3, 5], sporenzak: [1, 1] } },
};
export const HALL = { zwam: [['wortelgordijn', 1.4], ['sporenzak', 'draden', 'wortel']] };
export const ABOVE = { stronk: 'wortel', tuin: 'wortel', draden: 'draden' };

export const RELIEFS = {
  /** Een hoed zo breed als de muur, met een gezicht dat slaapt. */
  zwam: () => {
    const k = '#7a3a98', p = [[7.4, 0.9, 1, 0, 6.9, W + 0.42, k, T.CAP], [6.2, 0.9, 1.1, 0, 7.6, W + 0.44, blend(k, '#ffffff', 0.06), T.CAP], [4.4, 0.8, 1, 0, 8.3, W + 0.4, blend(k, '#ffffff', 0.12), T.CAP], [7, 0.14, 0.9, 0, 6.42, W + 0.42, '#d8ffa0', T.GILL, { glow: 1 }], [2.5, 3.4, 0.6, 0, 4.7, W + 0.24, '#d8c8ae', T.BARK], [2.9, 0.3, 0.8, 0, 4.2, W + 0.3, '#e8dcc4', T.CLOTH]];
    for (const s of [-1, 1]) {
      p.push([0.62, 0.12, 0.1, s * 0.56, 5.5, W + 0.58, '#3a2a30'], [0.7, 0.2, 0.16, s * 0.56, 5.68, W + 0.58, '#c4b298', T.SKIN, { r: [0, 0, s * -0.22] }]);
      p.push(...root([[s * 1.1, 3.4, W + 0.2], [s * 2.2, 2.7, W + 0.3], [s * 3.4, 3, W + 0.2], [s * 4.8, 2.2, W + 0.1]], 0.5, 0.24), ...root([[s * 1.2, 4.6, W + 0.2], [s * 2.6, 4.7, W + 0.35], [s * 3.7, 5.5, W + 0.25], [s * 5.2, 5.3, W + 0.1]], 0.44, 0.2), ...root([[s * 0.9, 3.2, W + 0.2], [s * 1.5, 1.7, W + 0.3], [s * 1.3, 0.1, W + 0.3]], 0.46, 0.3));
      for (const [x, y, w] of [[2.5, 3, 0.5], [3.9, 2.9, 0.4], [3, 5.1, 0.46], [4.5, 5.6, 0.36]]) p.push(...cap(s * x, y, W + 0.45, 0.24, w, GLOWS[(x * 2 + (s > 0 ? 1 : 0)) & 3]));
    }
    p.push([0.5, 0.1, 0.1, 0, 4.86, W + 0.58, '#3a2a30'], ...[-3, -2.1, -1.2, -0.3, 0.6, 1.5, 2.4, 3.2].map((x, i) => [0.05, 0.4 + (i % 3) * 0.24, 0.05, x, 6.16 - (i % 3) * 0.12, W + 0.7, '#e8ffc0', T.PLAIN, { glow: 1.2 }]), ...[[-2.6, 7, 0.4], [-1, 7.7, 0.5], [0.8, 7.05, 0.36], [2.4, 7.6, 0.44], [0.2, 8.4, 0.4]].map(([x, y, s]) => [s, s, 0.1, x, y, W + 0.96, '#fff0dc', T.PLAIN, { glow: 0.5 }]));
    return { parts: p, lights: [[0, 5.6, 1.4, '#d8ffa0', 20, 14]] };
  },
};
