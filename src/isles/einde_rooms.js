// Wat er in Het Dikke Boek staat, hangt en ritselt. Zelfde vorm als world/furniture.js: gezien vanaf de muur, met x naar
// rechts, y omhoog en z de kamer in. De muur zit op z = -0.75. Eerst de kaft, waar alles met leer en goud gebonden wordt, dan
// de kantlijn vol krabbels en rode strepen, en onderin de laatste bladzijde, waar nog bijna niets op staat.
import { letters } from '../gfx/letters.js';
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { pick, rand } from '../core/util.js';

const W = -0.75, GOLD = '#e8b84a', INK = '#1c1a2c', PAPER = '#fbf6ea', CREAM = '#efe6d0', WOOD = '#8a5a34', DARK = '#5a3a24', STEEL = '#c8d4e0', RED = '#e8303a', YEL = '#ffc81e', BLUE = '#2f6ae8', WARM = '#ffd08a', { cos, floor, min, sin, PI } = Math;
const LEER = ['#8a3040', '#3a5a4a', '#3a4a7a', '#7a4a24', '#5a3a6a'], KLEUR = [RED, YEL, BLUE, '#5ab848', '#ff9ac8', '#ff8a2e'];
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat(), both = (f) => [-1, 1].flatMap(f);
const drum = (R, h, x, y, z, c, t = T.PLAIN, o) => [0, PI / 4, PI / 2, -PI / 4].map((a) => [R * 2, h, R * 0.83, x, y + h / 2, z, c, t, { r: [0, a, 0], ...o }]);
/** Een boek dat plat ligt, of rechtop staat (up). */
const boek = (x, y, z, c, { w = 0.7, h = 0.16, d = 0.5, r = 0 } = {}) => [[w, h, d, x, y + h / 2, z, c, T.CLOTH, { r: [0, r, 0] }], [w * 0.96, h * 0.7, d + 0.02, x + 0.03 * cos(r), y + h / 2, z - 0.03 * sin(r), CREAM, T.PAPER, { r: [0, r, 0] }], [w * 0.1, h + 0.01, d + 0.01, x - w * 0.3 * cos(r), y + h / 2, z + w * 0.3 * sin(r), GOLD, T.METAL, { r: [0, r, 0] }]];
/** Een potlood zo groot als een lantaarnpaal. */
const potlood = (x, y, z, c, L, rx = 0, rz = 0) => { const up = [-sin(rz) * cos(rx), cos(rz) * cos(rx), sin(rx)], at = (d) => [x + up[0] * d, y + up[1] * d, z + up[2] * d], o = { r: [rx, 0, rz] }; return [[0.22, L, 0.22, ...at(L / 2), c, T.PLAIN, o], [0.15, 0.2, 0.15, ...at(L + 0.1), '#e8c490', T.PLANK, o], [0.07, 0.14, 0.07, ...at(L + 0.26), INK, T.PLAIN, o], [0.24, 0.14, 0.24, ...at(0.05), '#ff9ab8', T.PLAIN, o]]; };
const regels = (n, w, x, y, z, c = '#3a3850', dy = 0.13) => Array.from({ length: n }, (_, i) => [w - ((i * 5) % 4) * w * 0.12, 0.045, 0.02, x - ((i * 5) % 4) * w * 0.06, y - i * dy, z, c, T.PLAIN]);
const WHEEL = [[0.12, 1.3, 0.1, 0, 0, 0, DARK, T.PLANK], [1.3, 0.12, 0.1, 0, 0, 0, DARK, T.PLANK], ...ring(8, (a) => [[0.54, 0.1, 0.14, sin(a) * 0.62, cos(a) * 0.62, 0, WOOD, T.PLANK, { r: [0, 0, -a] }]])];

export const PIECES = {
  // ---------- De Kaft ----------
  /** Rollen leer, in elke kleur die een boek kan hebben. */
  leerrollen: (c) => {
    const p = [[1.5, 0.08, 0.6, 0, 0.3, W + 0.34, WOOD, T.PLANK], [1.5, 0.08, 0.6, 0, 1.2, W + 0.34, WOOD, T.PLANK], [1.5, 0.08, 0.6, 0, 2.1, W + 0.34, WOOD, T.PLANK], ...both((k) => [[0.1, 2.3, 0.6, k * 0.74, 1.15, W + 0.34, DARK, T.PLANK]])];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const k = pick(LEER, c.rng), x = -0.54 + i * 0.27, y = 0.48 + j * 0.9; p.push([0.24, 0.24, 0.66, x, y, W + 0.36, k, T.CLOTH], [0.1, 0.1, 0.68, x, y, W + 0.36, shade(k, 0.6), T.PLAIN]); if (i % 2) p.push([0.24, 0.24, 0.62, x - 0.13, y + 0.24, W + 0.35, pick(LEER, c.rng), T.CLOTH]); }
    return { parts: p, solid: [[0, W + 0.34, 0.78, 0.34, 2.4]] };
  },
  /** Een boekenpers. Het boek dat erin zit, is al driehonderd jaar bijna plat. */
  boekenpers: (c) => {
    const k = pick(LEER, c.rng);
    return { parts: [[1.4, 0.3, 0.9, 0, 0.15, 0, DARK, T.PLANK], ...both((q) => [[0.2, 2.2, 0.3, q * 0.62, 1.3, 0, WOOD, T.PLANK]]), [1.5, 0.3, 0.4, 0, 2.4, 0, WOOD, T.PLANK], [0.2, 1.3, 0.2, 0, 1.9, 0, STEEL, T.METAL], [1, 0.16, 0.74, 0, 1.2, 0, DARK, T.PLANK], ...boek(0, 0.32, 0, k, { w: 0.9, h: 0.3, d: 0.66 }), ...boek(0.02, 0.63, 0, pick(LEER, c.rng), { w: 0.84, h: 0.24, d: 0.6 }), ...boek(-0.02, 0.88, 0, pick(LEER, c.rng), { w: 0.8, h: 0.22, d: 0.58 })], spin: [{ parts: [[1.2, 0.1, 0.1, 0, 0, 0, STEEL, T.METAL], ...both((q) => [[0.2, 0.2, 0.2, q * 0.6, 0, 0, GOLD, T.METAL]])], x: 0, y: 2.66, z: 0, axis: 'y', speed: 0.25 }], solid: [[0, 0, 0.76, 0.48, 2.6]] };
  },
  /** De naaibank, met een naald zo lang als je arm. */
  naaibank: () => ({
    parts: [[1.5, 0.12, 0.7, 0, 0.8, W + 0.38, WOOD, T.PLANK], ...both((k) => both((q) => [[0.12, 0.8, 0.12, k * 0.64, 0.4, W + 0.38 + q * 0.26, DARK, T.PLANK]])), ...both((k) => [[0.08, 1.1, 0.08, k * 0.5, 1.4, W + 0.5, WOOD, T.PLANK]]), [1.1, 0.08, 0.08, 0, 1.94, W + 0.5, WOOD, T.PLANK], ...[-0.3, -0.1, 0.1, 0.3].map((x) => [0.025, 1.1, 0.025, x, 1.4, W + 0.5, RED, T.PLAIN]), ...[0, 1, 2, 3, 4].map((i) => [0.76, 0.07, 0.44, 0, 0.92 + i * 0.09, W + 0.34, i % 2 ? CREAM : PAPER, T.PAPER, { r: [0, (i % 3) * 0.05 - 0.05, 0] }]), [0.04, 0.9, 0.04, 0.56, 1.22, W + 0.62, STEEL, T.METAL, { r: [0.2, 0, -0.5] }], ...drum(0.13, 0.24, -0.6, 0.87, W + 0.6, RED, T.CLOTH)],
    solid: [[0, W + 0.38, 0.78, 0.4, 1.2]],
  }),
  /** Stempels van goud, voor op de rug. */
  goudstempels: (c) => { const y = (c.y || 0) + 1.8, p = [[1.4, 1.2, 0.06, 0, y, W + 0.04, '#6a2434', T.CLOTH], ...both((k) => [[0.06, 1.24, 0.1, k * 0.7, y, W + 0.06, GOLD, T.METAL], [1.44, 0.06, 0.1, 0, y + k * 0.6, W + 0.06, GOLD, T.METAL]])]; for (let i = 0; i < 6; i++) { const x = -0.44 + (i % 3) * 0.44, q = y + 0.26 - floor(i / 3) * 0.52, k = floor(c.rng() * 3); p.push(...(k === 0 ? [[0.24, 0.24, 0.05, x, q, W + 0.09, GOLD, T.METAL, { r: [0, 0, PI / 4], glow: 0.15 }]] : k === 1 ? [[0.3, 0.1, 0.05, x, q, W + 0.09, GOLD, T.METAL, { glow: 0.15 }], [0.1, 0.3, 0.05, x, q, W + 0.09, GOLD, T.METAL, { glow: 0.15 }]] : letters(pick([...'ABDEKMS'], c.rng), { size: 0.32, depth: 0.05, color: GOLD, tex: T.METAL, x, y: q - 0.16, z: W + 0.09, o: { glow: 0.15 } }))); } return { parts: p }; },
  /** Een pot lijm, met de kwast er nog in. Die krijg je er niet meer uit. */
  lijmpot: () => ({ parts: [...drum(0.5, 0.7, 0, 0, 0, '#4a5a6a', T.METAL), ...drum(0.56, 0.1, 0, 0.66, 0, GOLD, T.METAL), ...drum(0.42, 0.05, 0, 0.72, 0, '#f4ecd0', T.PLAIN, { glow: 0.25 }), [0.12, 1.4, 0.12, 0.18, 1.2, 0.1, WOOD, T.PLANK, { r: [0.1, 0, -0.35] }], [0.24, 0.24, 0.1, -0.06, 0.66, 0.05, DARK, T.CLOTH], [0.14, 0.5, 0.08, -0.4, 0.44, 0.3, '#f4ecd0', T.PLAIN]], solid: [[0, 0, 0.56, 1]] }),
  /** Leeslinten, voor als je even weg moet. */
  leeslinten: (c) => ({ parts: Array.from({ length: 5 }, (_, i) => { const L = min(c.h - 2.5, rand(0.9, 1.9, c.rng)), k = KLEUR[(i + floor(c.rng() * 6)) % 6], x = -0.6 + i * 0.3, z = rand(-0.5, 0.5, c.rng); return [[0.16, L, 0.03, x, c.h - L / 2, z, k, T.CLOTH, { sway: 0.3, c: 0 }], [0.16, 0.12, 0.03, x, c.h - L - 0.05, z, k, T.CLOTH, { r: [0, 0, 0.6], sway: 0.3, c: 0 }]]; }).flat() }),

  // ---------- De Kantlijn ----------
  /** Een kast met boeken die ooit bijna af waren. */
  bijnakast: (c) => {
    const p = [[1.5, 2.6, 0.08, 0, 1.3, W + 0.05, DARK, T.PLANK], ...both((k) => [[0.1, 2.6, 0.5, k * 0.74, 1.3, W + 0.28, WOOD, T.PLANK]])];
    for (let j = 0; j < 4; j++) { p.push([1.5, 0.08, 0.5, 0, 0.1 + j * 0.64, W + 0.28, WOOD, T.PLANK]); for (let x = -0.64; x < 0.58; ) { const w = rand(0.09, 0.19, c.rng), h = rand(0.34, 0.52, c.rng), k = pick([...LEER, ...KLEUR], c.rng); if (c.rng() < 0.86) p.push([w, h, 0.34, x + w / 2, 0.14 + j * 0.64 + h / 2, W + 0.28, k, T.CLOTH], [w + 0.004, 0.05, 0.345, x + w / 2, 0.14 + j * 0.64 + h * 0.76, W + 0.28, GOLD, T.METAL]); x += w + 0.015; } }
    p.push([1.6, 0.12, 0.6, 0, 2.62, W + 0.3, WOOD, T.PLANK]);
    return { parts: p, solid: [[0, W + 0.28, 0.78, 0.28, 2.7]] };
  },
  /** De tafel van de meester. Alles is rood onderstreept, ook wat goed was. */
  correctietafel: () => ({
    parts: [[1.4, 0.12, 0.8, 0, 0.92, W + 0.42, WOOD, T.PLANK], ...both((k) => [[0.44, 0.9, 0.7, k * 0.46, 0.45, W + 0.42, DARK, T.PLANK], [0.12, 0.06, 0.06, k * 0.46, 0.6, W + 0.79, GOLD, T.METAL], [0.12, 0.06, 0.06, k * 0.46, 0.3, W + 0.79, GOLD, T.METAL]]), [0.6, 0.02, 0.5, -0.1, 0.99, W + 0.46, PAPER, T.PAPER, { r: [0, 0.14, 0] }], ...[0, 1, 2, 3].map((i) => [0.44, 0.02, 0.035, -0.1, 1.0, W + 0.32 + i * 0.09, i % 2 ? RED : '#3a3850', T.PLAIN, { r: [0, 0.14, 0] }]), ...potlood(0.3, 1.02, W + 0.66, RED, 0.5, 0, 1.5).map(([w, h, d, x, y, z, k, t, o]) => [w * 0.4, h, d * 0.4, x, y, z, k, t, o]), [0.08, 0.5, 0.08, 0.52, 1.22, W + 0.2, GOLD, T.METAL], [0.4, 0.2, 0.3, 0.42, 1.5, W + 0.3, '#3a7a4a', T.PLAIN, { glow: 0.3 }]],
    solid: [[0, W + 0.42, 0.72, 0.42, 1]], lights: [[0.4, 1.3, 0.1, WARM, 7, 6]],
  }),
  /** Een prikbord vol plannen, met touwtjes ertussen. */
  prikbord: (c) => { const y = (c.y || 0) + 1.9, p = [[1.5, 1.2, 0.06, 0, y, W + 0.04, '#c89a62', T.MUD], ...both((k) => [[0.08, 1.28, 0.1, k * 0.76, y, W + 0.06, WOOD, T.PLANK], [1.58, 0.08, 0.1, 0, y + k * 0.62, W + 0.06, WOOD, T.PLANK]])], pins = []; for (let i = 0; i < 6; i++) { const x = -0.5 + (i % 3) * 0.5 + rand(-0.06, 0.06, c.rng), q = y + 0.28 - floor(i / 3) * 0.54, k = pick(['#ffe45a', '#ff9ac8', '#a8e07a', PAPER], c.rng); pins.push([x, q + 0.14]); p.push([0.36, 0.36, 0.03, x, q, W + 0.09, k, T.PLAIN, { r: [0, 0, rand(-0.12, 0.12, c.rng)] }], ...regels(2, 0.24, x, q + 0.04, W + 0.115, INK, 0.1), [0.06, 0.06, 0.06, x, q + 0.14, W + 0.13, RED, T.PLAIN]); } for (const [i, j] of [[0, 4], [4, 2], [1, 3], [3, 5]]) { const [ax, ay] = pins[i], [bx, by] = pins[j], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy); p.push([0.02, l, 0.02, (ax + bx) / 2, (ay + by) / 2, W + 0.15, RED, T.PLAIN, { r: [0, 0, -Math.atan2(dx, dy)] }]); } return { parts: p }; },
  /** Een liniaal van drie meter. Hij is zelf een beetje krom. */
  liniaal: (c) => { const y = (c.y || 0) + 1.8; return { parts: [[0.5, 2.7, 0.08, 0, y, W + 0.08, '#e8c25a', T.PLANK, { r: [0, 0, 0.14] }], ...Array.from({ length: 14 }, (_, i) => { const d = -1.2 + i * 0.185, w = i % 5 ? 0.13 : 0.24; return [w, 0.03, 0.02, -d * sin(0.14) - (0.22 - w / 2) * cos(0.14), y + d * cos(0.14) - (0.22 - w / 2) * sin(0.14), W + 0.13, INK, T.PLAIN, { r: [0, 0, 0.14] }]; })] }; },
  /** Een bak vol potloden. Er zit er altijd één tussen zonder punt. */
  potloodbak: (c) => ({ parts: [...drum(0.56, 1, 0, 0, 0, '#3a4a6a', T.METAL), ...drum(0.6, 0.12, 0, 0.94, 0, STEEL, T.METAL), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return potlood(sin(a) * 0.26, 0.3, cos(a) * 0.26, KLEUR[i], 1.3 + ((i * 7) % 4) * 0.2, cos(a) * 0.16, -sin(a) * 0.16); }).flat()], solid: [[0, 0, 0.6, 2.2]] }),
  /** Een stapel boeken, netjes scheef. */
  boekenstapel: (c) => { const p = [], n = 4 + floor(c.rng() * 4); for (let i = 0, y = 0; i < n; i++) { const h = rand(0.14, 0.26, c.rng); p.push(...boek(sin(i * 2.1) * 0.06, y, cos(i * 1.3) * 0.05, pick([...LEER, ...KLEUR], c.rng), { w: 0.86 - i * 0.04, h, d: 0.62 - i * 0.02, r: rand(-0.4, 0.4, c.rng) })); y += h; } return { parts: p, solid: [[0, 0, 0.52, 1.3]] }; },
  /** Een telraam. Het klopt, maar niemand weet waarvoor. */
  telraam: (c) => { const p = [...both((k) => [[0.12, 1.7, 0.16, k * 0.64, 0.95, 0, WOOD, T.PLANK], [0.2, 0.1, 0.7, k * 0.64, 0.05, 0, DARK, T.PLANK]]), [1.4, 0.12, 0.16, 0, 1.78, 0, WOOD, T.PLANK]]; for (let j = 0; j < 5; j++) { p.push([1.2, 0.04, 0.04, 0, 0.4 + j * 0.3, 0, STEEL, T.METAL]); const s = floor(c.rng() * 6); for (let i = 0; i < 5; i++) p.push([0.14, 0.2, 0.2, -0.5 + (i < s ? i : i + 2) * 0.155, 0.4 + j * 0.3, 0, KLEUR[j], T.PLAIN]); } return { parts: p, solid: [[0, 0, 0.74, 0.3, 1.8]] }; },
  /** Een slinger van papieren mannetjes, hand in hand. */
  papierslinger: (c) => { const y = min(3.4, c.h - 0.6), p = []; for (let i = 0; i < 5; i++) { const z = -0.76 + i * 0.38, q = y - 0.14 * sin((i / 4) * PI), k = i % 2 ? KLEUR[floor(c.rng() * 6)] : PAPER, o = { sway: 0.2, c: 0 }; p.push([0.03, 0.14, 0.14, 0, q + 0.2, z, k, T.PAPER, o], [0.03, 0.22, 0.12, 0, q + 0.02, z, k, T.PAPER, o], [0.03, 0.06, 0.38, 0, q + 0.08, z, k, T.PAPER, o], [0.03, 0.2, 0.06, 0, q - 0.16, z - 0.05, k, T.PAPER, o], [0.03, 0.2, 0.06, 0, q - 0.16, z + 0.05, k, T.PAPER, o]); } return { parts: p }; },

  // ---------- De Laatste Bladzijde ----------
  /** Een letterkast. Van de E zijn er te weinig, zoals altijd. */
  letterkast: (c) => { const p = [[1.5, 0.9, 0.7, 0, 0.45, W + 0.38, DARK, T.PLANK], [1.56, 0.08, 0.76, 0, 0.94, W + 0.4, WOOD, T.PLANK], [1.44, 1.1, 0.1, 0, 1.56, W + 0.2, WOOD, T.PLANK, { r: [-0.24, 0, 0] }]]; for (let i = 0; i < 12; i++) { const x = -0.54 + (i % 4) * 0.36, r = floor(i / 4), y = 1.2 + r * 0.34, z = W + 0.32 - r * 0.08; p.push([0.3, 0.27, 0.05, x, y + 0.12, z, '#3a2a1e', T.PLAIN, { r: [-0.24, 0, 0] }]); if (c.rng() < 0.86) p.push(...letters('AERTNSIKLOMD'[i], { size: 0.2, depth: 0.05, color: '#c8c8d8', tex: T.METAL, x, y, z: z + 0.05 })); } for (const k of [-1, 1]) for (const y of [0.25, 0.65]) p.push([0.62, 0.32, 0.04, k * 0.36, y, W + 0.74, WOOD, T.PLANK], [0.14, 0.05, 0.05, k * 0.36, y, W + 0.78, GOLD, T.METAL]); return { parts: p, solid: [[0, W + 0.4, 0.78, 0.4, 1.8]] }; },
  /** De drukpers. Hij heeft één zin klaarstaan, en die is nog niet af. */
  drukpers: () => ({
    parts: [[1.3, 0.3, 1, 0, 0.15, 0, DARK, T.PLANK], ...both((k) => [[0.24, 2.4, 0.4, k * 0.56, 1.4, -0.1, '#3a3e4a', T.METAL]]), [1.5, 0.36, 0.5, 0, 2.6, -0.1, '#3a3e4a', T.METAL], [0.9, 0.12, 1.2, 0, 0.9, 0.1, STEEL, T.METAL], [0.74, 0.02, 0.9, 0, 0.98, 0.14, PAPER, T.PAPER], ...letters('EN TOEN', { size: 0.2, depth: 0.03, color: INK, y: 0.99, z: 0.2, lying: true }), [0.8, 0.2, 0.7, 0, 1.66, -0.1, '#5a5e6a', T.METAL], [0.2, 0.8, 0.2, 0, 2.1, -0.1, GOLD, T.METAL], [0.5, 0.2, 0.06, 0, 2.6, 0.18, GOLD, T.METAL]],
    spin: [{ parts: WHEEL.map(([w, h, d, x, y, z, c, t, o]) => [d, h, w, z, y, x, c, t, o && { r: [o.r[2], 0, 0] }]), x: 0.78, y: 1.5, z: -0.1, axis: 'x', speed: 0.5 }], solid: [[0, 0, 0.72, 0.58, 2.7]],
  }),
  /** Een leesstoel. Iemand is halverwege een zin opgestaan. */
  leesstoel: (c) => { const k = pick(LEER, c.rng); return { parts: [[0.86, 0.34, 0.8, 0, 0.34, 0, k, T.CLOTH], [0.86, 1.1, 0.24, 0, 0.9, -0.34, k, T.CLOTH, { r: [-0.12, 0, 0] }], ...both((q) => [[0.2, 0.36, 0.8, q * 0.5, 0.62, 0, shade(k, 0.84), T.CLOTH], [0.1, 0.2, 0.1, q * 0.36, 0.1, 0.3, DARK, T.PLANK], [0.1, 0.2, 0.1, q * 0.36, 0.1, -0.3, DARK, T.PLANK], [0.3, 0.03, 0.4, q * 0.15, 0.55, 0.06, PAPER, T.PAPER, { r: [0, 0, q * 0.16] }]]), [0.3, 0.08, 0.3, 0.84, 0.04, -0.3, GOLD, T.METAL], [0.06, 1.8, 0.06, 0.84, 0.94, -0.3, GOLD, T.METAL], ...drum(0.3, 0.34, 0.84, 1.76, -0.3, '#ffe8b0', T.CLOTH, { glow: 0.5 })], solid: [[0, 0, 0.62, 0.46, 1.4]], lights: [[0.84, 1.7, -0.2, WARM, 9, 7]] }; },
  /** Een zuil van losse letters. Zo begint elk verhaal. */
  letterzuil: (c) => { const word = pick(['ER WAS', 'EENS', 'EN TOEN'], c.rng).replace(' ', ''), p = [[1, 0.2, 0.7, 0, 0.1, W + 0.4, CREAM, T.PAPER]]; [...word].reverse().forEach((ch, i) => { p.push(...letters(ch, { size: 0.5, depth: 0.42, color: i % 2 ? RED : INK, x: sin(i * 2.4) * 0.07, y: 0.22 + i * 0.52, z: W + 0.4 })); }); return { parts: p, solid: [[0, W + 0.4, 0.5, 0.34, 2.6]] }; },
  /** Een vat inkt met een kraantje. Het lekt. Natuurlijk lekt het. */
  inktvat: () => ({ parts: [...drum(0.5, 1.1, 0, 0.1, 0, '#3a4a8a', T.PLANK), ...[0.24, 0.66, 1.06].flatMap((y) => drum(0.53, 0.08, 0, y, 0, STEEL, T.METAL)), [0.12, 0.12, 0.3, 0, 0.4, 0.58, GOLD, T.METAL], [0.08, 0.2, 0.08, 0, 0.52, 0.6, GOLD, T.METAL], [0.05, 0.2, 0.05, 0, 0.24, 0.7, INK, T.PLAIN], [0.7, 0.02, 0.44, 0.04, 0.015, 0.76, INK, T.PLAIN, { c: 0 }], [0.4, 0.022, 0.7, 0, 0.015, 0.8, INK, T.PLAIN, { c: 0 }]], solid: [[0, 0, 0.56, 1.2]] }),
  /** Wat iemand op de muur schreef. */
  zinnen: (c) => { const y = (c.y || 0) + 1.9, [a, b] = pick([['EN', 'TOEN'], ['NOG', 'EVEN'], ['BIJNA', 'AF'], ['HIER', 'WAS IK']], c.rng), S = 0.34; return { parts: [[1.5, 1.3, 0.04, 0, y, W + 0.03, PAPER, T.PAPER], ...both((k) => [[1.5, 0.04, 0.05, 0, y + k * 0.64, W + 0.04, INK, T.PLAIN]]), ...letters(a, { size: S, depth: 0.05, color: INK, y: y + 0.16, z: W + 0.07 }), ...letters(b, { size: S, depth: 0.05, color: RED, y: y - 0.32, z: W + 0.07 }), [0.9, 0.04, 0.04, 0, y - 0.46, W + 0.07, INK, T.PLAIN]] }; },
  /** Letters aan draadjes. Ze zoeken nog een woord. */
  letterregen: (c) => ({ parts: Array.from({ length: 5 }, (_, i) => { const L = min(c.h - 2.6, rand(0.5, 1.5, c.rng)), x = rand(-0.6, 0.6, c.rng), z = -0.6 + i * 0.3, o = { sway: 0.25, c: 0 }; return [[0.02, L, 0.02, x, c.h - L / 2, z, STEEL, T.PLAIN, o], ...letters(pick([...'ABCDEFGHKLMNOPRSTUVWXYZ'], c.rng), { size: 0.36, depth: 0.1, color: pick([INK, INK, ...KLEUR], c.rng), x, y: c.h - L - 0.34, z, o })]; }).flat() }),
  leesvaan: (c) => { const y = min(3.6, c.h - 0.7), k = pick(LEER, c.rng); return { parts: [[0.9, 0.08, 0.08, 0, y, W + 0.14, GOLD, T.METAL], [0.8, 1.7, 0.05, 0, y - 0.9, W + 0.12, k, T.CLOTH], ...both((q) => [[0.05, 1.66, 0.06, q * 0.34, y - 0.9, W + 0.13, GOLD, T.METAL]]), ...letters(pick([...',,?!'], c.rng), { size: 0.8, depth: 0.06, color: GOLD, tex: T.METAL, y: y - 1.3, z: W + 0.17, o: { glow: 0.2 } }), [0.4, 0.3, 0.05, 0, y - 1.8, W + 0.12, k, T.CLOTH, { r: [0, 0, PI / 4] }]] }; },
};

export const SETS = {
  kaft: { muur: { leerrollen: [2, 3], naaibank: [1, 2], letterkast: [0, 1] }, vrij: { boekenpers: [1, 1], boekenstapel: [0, 1] }, los: { lijmpot: [1, 1], boekenstapel: [0, 1] }, hangt: { goudstempels: [2, 3] }, plafond: { leeslinten: [2, 3] } },
  kantlijn: { muur: { bijnakast: [2, 3], correctietafel: [1, 2] }, vrij: { potloodbak: [1, 1], telraam: [0, 1] }, los: { boekenstapel: [1, 1], lijmpot: [0, 1] }, hangt: { prikbord: [1, 2], liniaal: [1, 1] }, plafond: { papierslinger: [2, 3] } },
  bladzijde: { loper: true, muur: { letterkast: [1, 2], letterzuil: [1, 1], bijnakast: [0, 1] }, vrij: { drukpers: [1, 1], leesstoel: [0, 1] }, los: { inktvat: [1, 1], boekenstapel: [0, 1] }, hangt: { zinnen: [1, 2], goudstempels: [0, 1] }, plafond: { letterregen: [2, 3] } },
};
export const HALL = { einde: [['leesvaan', 3], ['papierslinger', 'leeslinten', 'letterregen', 'papierslinger']] };
export const ABOVE = { kaft: 'leeslinten', kantlijn: 'papierslinger', bladzijde: 'letterregen' };
/** Wat er in een nis in de muur staat. w = een toevalsgetal van 0 tot 1. */
export const NICHES = { einde: (w, candles) => (w < 0.3 ? candles : w < 0.62 ? [...boek(0, 0, 0, LEER[floor(w * 50) % 5], { w: 0.5, h: 0.14, d: 0.36 }), ...boek(0.02, 0.14, 0, LEER[floor(w * 90) % 5], { w: 0.46, h: 0.12, d: 0.34, r: 0.3 })] : [...drum(0.17, 0.24, 0, 0, 0, '#2a3470'), ...drum(0.1, 0.08, 0, 0.24, 0, INK), [0.04, 0.6, 0.14, 0.07, 0.6, 0, PAPER, T.FEATHER, { r: [0, 0, -0.25] }]]) };

export const RELIEFS = {
  /** Een pen zo groot als een kerkraam, die net een punt wil zetten. */
  einde: () => {
    const y = 8.4, p = [[7.6, 5, 0.08, 0, y, W + 0.04, PAPER, T.PAPER], ...both((k) => [[0.24, 5.2, 0.2, k * 3.8, y, W + 0.1, GOLD, T.METAL], [7.8, 0.24, 0.2, 0, y + k * 2.5, W + 0.1, GOLD, T.METAL]]), ...regels(7, 3, -1.9, y + 1.7, W + 0.1, '#3a3850', 0.5)];
    const N = [[0.5, 1.3, 1.9], [0.72, 0.5, 1.1], [0.6, 0.34, 0.72], [0.42, 0.3, 0.42], [0.22, 0.3, 0.14], [0.1, 0.3, -0.12]]; // van dik naar spits
    for (const [w, h, q] of N) p.push([w * 1.5, h, 0.3, 1.9, y - 0.4 + q, W + 0.26, q > 1.5 ? '#7a2030' : GOLD, T.METAL, { glow: q > 1.5 ? 0 : 0.2 }]);
    p.push([0.06, 1, 0.1, 1.9, y + 0.1, W + 0.44, INK, T.PLAIN], [0.2, 0.2, 0.1, 1.9, y + 0.62, W + 0.44, INK, T.PLAIN], ...drum(0.34, 0.12, 0, 0, 0, INK).map(([w, h, d, , , , c, t, o]) => [w, d, h, 1.9, y - 1.15, W + 0.16, c, t, { r: [0, 0, o.r[1]] }]));
    return { parts: p };
  },
};

