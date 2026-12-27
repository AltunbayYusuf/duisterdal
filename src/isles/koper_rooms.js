// Wat er in Het Uurwerk staat, hangt en draait. Zelfde vorm als world/furniture.js: gezien vanaf de muur, met x naar rechts,
// y omhoog en z de kamer in. De muur zit op z = -0.75. Wat in `spin` staat, beweegt echt.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { BRASS, COPPER, IRON, IVORY, VERDI, gear } from '../gfx/gears.js';
import { pick, rand } from '../core/util.js';

const W = -0.75, WOOD = '#7a4e30', LAMP = '#ffd88a', HOT = '#ff9a3a', { asin, atan2, cos, floor, hypot, max, min, sin, PI } = Math;
/** Een buis door een rij punten. */
const tube = (pts, w, c) => pts.slice(1).flatMap(([x, y, z], i) => {
  const [a, b, d] = pts[i], dx = x - a, dy = y - b, dz = z - d, l = hypot(dx, dy, dz);
  return [[w, l + w * 0.4, w, (a + x) / 2, (b + y) / 2, (d + z) / 2, c, T.METAL, { r: [atan2(dz, dy), 0, -asin(dx / l)], c: 0 }], [w * 1.36, w * 1.36, w * 1.36, x, y, z, shade(c, 1.15), T.METAL, { c: 0 }]];
});
const watch = (x, y, z, b, glow = 0.6) => [[b * 1.16, b * 1.16, 0.1, x, y, z, BRASS, T.METAL], [b, b, 0.14, x, y, z, IVORY, T.DIAL, { fit: true, glow }], [b * 0.05, b * 0.36, 0.16, x - b * 0.07, y + b * 0.14, z, '#241c1a', T.PLAIN, { r: [0, 0, 0.5] }], [b * 0.07, b * 0.24, 0.165, x, y + b * 0.1, z, '#241c1a', T.PLAIN]];
/** Vier tandwielen van één meter, die op maat gemaakt worden met `s`. */
const WHEELS = [[BRASS, 18, false], [COPPER, 14, false], [VERDI, 22, false], ['#a8683e', 16, true]].map(([c, n, dicht]) => gear(1, 0.2, c, { n, dicht, c: 0 }));
const wheel = (i, x, y, z, s, speed, axis = 'z') => ({ parts: WHEELS[i % 4], x, y, z, s, speed, axis });
const flat = (p) => { p[8] = { ...p[8], c: 0 }; return p; };

export const PIECES = {
  /** Tandwielen aan de muur, die in elkaar grijpen. */
  muurwerk: (c) => {
    const y = (c.y || 0) + 1.7, i = floor(c.rng() * 4), v = rand(0.3, 0.5, c.rng) * (c.rng() < 0.5 ? 1 : -1);
    return { parts: [[1.4, 0.14, 0.12, 0, y + 0.9, W + 0.06, IRON, T.METAL], [0.14, 2.2, 0.12, -0.2, y + 0.5, W + 0.06, IRON, T.METAL], [0.24, 0.24, 0.4, -0.2, y, W + 0.2, IRON, T.METAL], [0.2, 0.2, 0.4, 0.42, y + 1.16, W + 0.2, IRON, T.METAL]], spin: [wheel(i, -0.2, y, W + 0.3, 0.78, v), wheel(i + 1, 0.42, y + 1.16, W + 0.32, 0.46, -v * 1.7)] };
  },
  /** Eén tandwiel zo groot als een deur, half in de vloer. */
  halfrad: (c) => ({ parts: [[2.3, 0.24, 0.8, 0, 0.1, W + 0.4, shade(c.stone, 0.7), T.RIVET], [0.3, 1.2, 0.3, 0, 0.6, W + 0.2, IRON, T.METAL]], solid: [[0, W + 0.35, 1, 0.34, 1.3]], spin: [wheel(floor(c.rng() * 3), 0, 0.5, W + 0.42, 1.2, rand(0.2, 0.36, c.rng))] }),
  /** Een ketel op volle druk. */
  stoomketel: () => ({
    parts: [[1.2, 1.7, 0.8, 0, 1.15, W + 0.62, COPPER, T.RIVET], [0.8, 1.7, 1.2, 0, 1.15, W + 0.62, COPPER, T.RIVET], [1, 1.74, 1, 0, 1.15, W + 0.62, shade(COPPER, 0.92), T.RIVET], ...[0.36, 1.94].flatMap((y) => [[1.28, 0.14, 0.86, 0, y, W + 0.62, IRON, T.METAL], [0.86, 0.14, 1.28, 0, y, W + 0.62, IRON, T.METAL], [1.08, 0.14, 1.08, 0, y, W + 0.62, IRON, T.METAL]]), [0.9, 0.3, 0.9, 0, 0.14, W + 0.62, IRON, T.RIVET], [0.8, 0.24, 0.8, 0, 2.1, W + 0.62, shade(COPPER, 0.8), T.RIVET],
      [0.56, 0.42, 0.1, 0, 0.72, W + 1.24, IRON, T.METAL], [0.42, 0.3, 0.12, 0, 0.72, W + 1.25, HOT, T.MAGMA, { glow: 1.7 }], [0.03, 0.3, 0.14, -0.1, 0.72, W + 1.25, IRON, T.METAL], [0.03, 0.3, 0.14, 0.1, 0.72, W + 1.25, IRON, T.METAL], ...watch(0, 1.46, W + 1.24, 0.44), ...tube([[0.4, 2, W + 0.5], [0.4, 2.7, W + 0.4], [0.75, 3, W + 0.24]], 0.18, BRASS), [0.24, 0.24, 0.06, -0.42, 1.5, W + 1.16, '#c8483a', T.METAL, { r: [0, 0, 0.6] }]],
    solid: [[0, W + 0.62, 0.62, 2.2]], lights: [[0, 0.9, 0.9, HOT, 11, 8, 0.6]],
  }),
  /** Buizen langs de muur, met kranen en meters. */
  leidingen: (c) => {
    const y = c.y || 0, p = [], cs = [COPPER, VERDI, BRASS, '#8a5a40'], top = min(c.h, y + 4.4);
    for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.38, b = y + 0.7 + ((i * 7) % 4) * 0.62, w = 0.15 + (i % 2) * 0.07, d = W + 0.14 + (i % 2) * 0.05; p.push(...tube([[x, y, d], [x, b, d], [x + 0.32, b + 0.3, d], [x + 0.32, top, d]], w, cs[i])); if (i % 2) p.push([0.24, 0.24, 0.06, x, b - 0.36, d + 0.16, '#c8483a', T.METAL, { r: [0, 0, i] }]); }
    p.push(...watch(0.1, y + 2.1, W + 0.36, 0.36));
    return { parts: p };
  },
  /** De werkbank van de Klokkenmaker: hier werd elke soldaat gemaakt. */
  werkbank: (c) => {
    const p = [[1.9, 0.14, 0.86, 0, 0.92, W + 0.46, WOOD, T.PLANK], [1.8, 0.06, 0.76, 0, 1, W + 0.46, '#5a7a5a', T.CLOTH], ...[-0.8, 0.8].flatMap((x) => [0.12, 0.8].map((z) => [0.14, 0.86, 0.14, x, 0.44, W + z, shade(WOOD, 0.8), T.PLANK])), [1.7, 0.9, 0.08, 0, 1.6, W + 0.06, shade(WOOD, 0.9), T.PLANK]];
    for (let i = 0; i < 5; i++) p.push([0.05, 0.3 + (i % 3) * 0.1, 0.05, -0.7 + i * 0.2, 1.7, W + 0.13, i % 2 ? IRON : BRASS, T.METAL], [0.12, 0.09, 0.07, -0.7 + i * 0.2, 1.9 + (i % 3) * 0.05, W + 0.13, i % 2 ? '#8a909c' : WOOD, T.METAL]);
    p.push(...watch(0.5, 1.68, W + 0.12, 0.44), ...gear(0.18, 0.06, COPPER, { axis: 'y', x: -0.5, y: 1.06, z: W + 0.6, n: 8 }), ...gear(0.12, 0.06, BRASS, { axis: 'y', x: -0.2, y: 1.06, z: W + 0.4, n: 8 }), ...gear(0.09, 0.05, VERDI, { axis: 'y', x: -0.12, y: 1.06, z: W + 0.68, n: 8 }));
    // Een half afgemaakt hoofd dat nog één ding wil zeggen
    p.push([0.3, 0.3, 0.3, 0.36, 1.18, W + 0.5, '#f0c8a8', T.METAL], [0.32, 0.2, 0.32, 0.36, 1.42, W + 0.5, pick(['#24304a', '#a8323e'], c.rng), T.CLOTH], [0.05, 0.05, 0.02, 0.29, 1.2, W + 0.655, '#241c1a'], [0.05, 0.05, 0.02, 0.43, 1.2, W + 0.655, '#241c1a'], [0.12, 0.05, 0.02, 0.36, 1.09, W + 0.655, '#241c1a'], [0.12, 0.44, 0.12, 0.8, 1.22, W + 0.36, BRASS, T.METAL], [0.16, 0.18, 0.16, 0.8, 1.48, W + 0.36, LAMP, T.PLAIN, { glow: 2 }]);
    return { parts: p, solid: [[0, W + 0.44, 0.96, 0.46, 1.1]], lights: [[0.7, 1.9, 0.1, LAMP, 8, 7]] };
  },
  /** Een staande klok. Hij loopt gelijk, want alle klokken lopen hier gelijk. */
  staandeklok: (c) => {
    const w = pick(['#6a3a28', '#7a4e30', '#4a3a34'], c.rng);
    return { parts: [[0.84, 0.4, 0.56, 0, 0.2, W + 0.3, shade(w, 0.8), T.PLANK], [0.66, 1.5, 0.44, 0, 1.1, W + 0.26, w, T.PLANK], [0.4, 1.16, 0.05, 0, 1.14, W + 0.49, '#1a1014'], [0.86, 0.8, 0.54, 0, 2.2, W + 0.3, w, T.PLANK], [0.96, 0.1, 0.62, 0, 2.64, W + 0.3, shade(w, 1.2), T.PLANK], [0.56, 0.2, 0.44, 0, 2.78, W + 0.3, w, T.PLANK], ...watch(0, 2.2, W + 0.58, 0.6), ...[-1, 1].map((k) => [0.06, 1.24, 0.06, k * 0.23, 1.14, W + 0.5, BRASS, T.METAL])], solid: [[0, W + 0.3, 0.42, 0.3, 2.8]], spin: [{ parts: SLINGER, x: 0, y: 1.66, z: W + 0.53, s: 1, speed: 3.1, swing: 0.26, axis: 'z' }] };
  },
  /** Een plank vol poppen. Ze zaten net nog anders. */
  poppenplank: (c) => {
    const y = (c.y || 0) + 1.1, p = [[1.5, 0.08, 0.44, 0, y, W + 0.24, WOOD, T.PLANK], [1.5, 0.08, 0.44, 0, y + 1, W + 0.24, WOOD, T.PLANK], [0.08, 2, 0.44, -0.72, y + 0.6, W + 0.24, shade(WOOD, 0.8), T.PLANK], [0.08, 2, 0.44, 0.72, y + 0.6, W + 0.24, shade(WOOD, 0.8), T.PLANK], [1.5, 0.08, 0.44, 0, y + 1.6, W + 0.24, WOOD, T.PLANK]];
    for (let i = 0; i < 6; i++) { const x = -0.45 + (i % 3) * 0.45, v = y + 0.04 + floor(i / 3), h = pick(['#4a2c20', '#d8a850', '#2a2024', '#a8482a'], c.rng), d = pick(['#5a8fb8', '#c8485a', '#6a9a5a', '#d8a24a', '#7a5a9a'], c.rng), look = rand(-0.3, 0.3, c.rng); p.push([0.3, 0.24, 0.24, x, v + 0.13, W + 0.26, d, T.CLOTH], [0.22, 0.2, 0.2, x, v + 0.34, W + 0.28, '#fff6f0', T.SKIN, { r: [0, look, 0] }], [0.25, 0.1, 0.23, x, v + 0.45, W + 0.27, h, T.FUR, { r: [0, look, 0] }], [0.035, 0.045, 0.02, x - 0.045 + look * 0.1, v + 0.36, W + 0.385, '#1c2440'], [0.035, 0.045, 0.02, x + 0.055 + look * 0.1, v + 0.36, W + 0.385, '#1c2440']); }
    return { parts: p.map(flat) };
  },
  /** Een rij soldaten die nog opgewonden moet worden. */
  soldaten: (c) => {
    const p = [[1.5, 0.2, 0.7, 0, 0.1, W + 0.4, shade(c.stone, 0.75), T.RIVET]];
    for (const x of [-0.44, 0.44]) { const q = c.rng() < 0.4 ? 0.3 : 0; p.push([0.2, 0.62, 0.22, x - 0.12, 0.5, W + 0.4, '#ece6da', T.METAL], [0.2, 0.62, 0.22, x + 0.12, 0.5, W + 0.4, '#ece6da', T.METAL], [0.5, 0.6, 0.32, x, 1.1, W + 0.4, '#a8323e', T.METAL], [0.14, 0.56, 0.16, x - 0.33, 1.08, W + 0.4, '#a8323e', T.METAL], [0.14, 0.56, 0.16, x + 0.33, 1.08, W + 0.4, '#a8323e', T.METAL], [0.06, 0.4, 0.03, x, 1.12, W + 0.57, BRASS, T.METAL], [0.38, 0.38, 0.38, x, 1.6, W + 0.42 + q * 0.2, '#f0c8a8', T.METAL, { r: [q, 0, 0] }], [0.42, 0.4, 0.42, x, 1.96, W + 0.42 + q * 0.5, '#24304a', T.CLOTH, { r: [q, 0, 0] }], [0.06, 0.07, 0.02, x - 0.08, 1.63, W + 0.62 + q * 0.2, '#241c1a'], [0.06, 0.07, 0.02, x + 0.08, 1.63, W + 0.62 + q * 0.2, '#241c1a'], [0.1, 0.24, 0.1, x, 2.26, W + 0.42 + q * 0.6, '#e8e4dc', T.FEATHER]); }
    return { parts: p, solid: [[0, W + 0.4, 0.78, 0.36, 2]] };
  },
  /** Een raam van een wijzerplaat, van achteren gezien. Aan de andere kant is het vijf voor twaalf. */
  plaatraam: (c) => {
    const y = (c.y || 0) + 2.3, p = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, R = 0.94; p.push([0.54, 0.16, 0.16, sin(a) * R, y + cos(a) * R, W + 0.1, BRASS, T.METAL, { r: [0, 0, -a], c: 0 }], [0.06, 0.2, 0.08, sin(a) * 0.72, y + cos(a) * 0.72, W + 0.11, '#4a3020', T.PLAIN, { r: [0, 0, -a], c: 0 }]); }
    for (const [w, h] of [[1.7, 1.1], [1.1, 1.7], [1.44, 1.44]]) p.push([w, h, 0.06, 0, y, W + 0.05, '#ffe6b0', T.WINDOW, { glow: 0.9, c: 0 }]);
    p.push([0.06, 0.66, 0.06, 0.15, y + 0.28, W + 0.14, '#241c1a', T.PLAIN, { r: [0, 0, -0.5], c: 0 }], [0.09, 0.44, 0.06, 0.01, y + 0.2, W + 0.15, '#241c1a', T.PLAIN, { c: 0 }]);
    return { parts: p, lights: [[0, y, 0.4, '#ffdc9a', 9, 8]] };
  },
  /** Een zuil van tandwielen die alles aandrijft. */
  drijfas: (c) => {
    const n = max(2, floor((c.h - 1) / 1.5)), v = rand(0.4, 0.6, c.rng);
    return { parts: [[0.3, c.h, 0.3, 0, c.h / 2, 0, BRASS, T.METAL], [1.3, 0.34, 1.3, 0, 0.16, 0, IRON, T.RIVET], [0.8, 0.4, 0.8, 0, 0.5, 0, COPPER, T.RIVET], [0.9, 0.3, 0.9, 0, c.h - 0.2, 0, IRON, T.RIVET]], solid: [[0, 0, 0.66, 0.4], [0, 0, 0.3, c.h]], spin: Array.from({ length: n }, (_, i) => ({ parts: LYING[i % 3], x: 0, y: 1 + i * 1.5, z: 0, s: [0.74, 1.05, 0.6, 1.2][i % 4], speed: i % 2 ? -v : v, axis: 'y' })) };
  },
  /** Een model van het zonnestelsel. Er ontbreekt een maan. */
  planetarium: () => ({ parts: [[1.1, 0.2, 1.1, 0, 0.1, 0, WOOD, T.PLANK], [0.24, 1.3, 0.24, 0, 0.8, 0, BRASS, T.METAL], [0.44, 0.44, 0.44, 0, 1.6, 0, '#ffd06a', T.PLAIN, { glow: 2 }], [0.3, 0.6, 0.3, 0, 1.6, 0, '#ffe09a', T.PLAIN, { glow: 2 }]], solid: [[0, 0, 0.6, 1.2]], lights: [[0, 1.7, 0, '#ffd88a', 12, 9]], spin: ORBITS.map(([parts, speed]) => ({ parts, x: 0, y: 1.5, z: 0, s: 1, speed, axis: 'y' })) }),
  /** Een werkkar met onderdelen. */
  onderdelen: (c) => {
    const p = [[1.3, 0.5, 0.9, 0, 0.5, 0, WOOD, T.PLANK], [1.4, 0.1, 1, 0, 0.76, 0, IRON, T.METAL], ...[-0.45, 0.45].flatMap((x) => gear(0.24, 0.1, IRON, { x, y: 0.26, z: 0.52, n: 8 }).map(flat))];
    for (let i = 0; i < 5; i++) p.push(...gear(rand(0.14, 0.3, c.rng), 0.07, pick([BRASS, COPPER, VERDI, '#a8583a'], c.rng), { axis: i % 2 ? 'y' : 'z', x: rand(-0.4, 0.4, c.rng), y: 0.92 + i * 0.05, z: rand(-0.25, 0.25, c.rng), n: 8, turn: c.rng() }).map(flat));
    return { parts: p, solid: [[0, 0, 0.7, 0.5, 0.8]] };
  },
  /** Een grote zandloper. Het zand valt niet. */
  zandloper: () => {
    const p = [[1.1, 0.2, 1.1, 0, 0.1, 0, WOOD, T.PLANK], [1.1, 0.2, 1.1, 0, 2.5, 0, WOOD, T.PLANK]];
    for (const [x, z] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]]) p.push([0.1, 2.2, 0.1, x, 1.3, z, BRASS, T.METAL]);
    for (let i = 0; i < 5; i++) { const w = 0.72 - i * 0.14; p.push([w, 0.22, w, 0, 0.3 + i * 0.22, 0, i < 3 ? '#e8b860' : '#cfe8f0', i < 3 ? T.SAND : T.GLASS, { glow: 0.25 }], [w, 0.22, w, 0, 2.3 - i * 0.22, 0, i > 1 ? '#e8b860' : '#cfe8f0', i > 1 ? T.SAND : T.GLASS, { glow: 0.25 }]); }
    return { parts: p, solid: [[0, 0, 0.56, 2.5]], lights: [[0, 1.4, 0.7, '#ffd890', 7, 7]] };
  },
  /** Een gewicht aan een ketting, zoals in een koekoeksklok. */
  gewicht: (c) => {
    const y = max(2.6, c.h - rand(1.4, 3, c.rng)), p = [];
    for (let v = y + 0.6; v < c.h; v += 0.24) p.push([0.12, 0.2, 0.05, 0, v, 0, IRON, T.METAL, { r: [0, (v * 4.17) % 3, 0] }]);
    p.push([0.4, 0.8, 0.4, 0, y + 0.1, 0, BRASS, T.METAL], [0.3, 0.2, 0.3, 0, y + 0.6, 0, shade(BRASS, 0.8), T.METAL], [0.24, 0.16, 0.24, 0, y - 0.36, 0, shade(BRASS, 0.8), T.METAL]);
    return { parts: p };
  },
  /** Een lamp in een kooitje. */
  kooilamp: (c) => {
    const y = max(2.7, c.h - rand(1, 1.8, c.rng));
    return { parts: [[0.08, c.h - y, 0.08, 0, (c.h + y) / 2, 0, COPPER, T.METAL], [0.34, 0.12, 0.34, 0, y, 0, IRON, T.METAL], [0.24, 0.34, 0.24, 0, y - 0.24, 0, LAMP, T.PLAIN, { glow: 2 }], ...[-1, 1].flatMap((k) => [[0.04, 0.44, 0.04, k * 0.17, y - 0.24, 0, IRON, T.METAL], [0.04, 0.44, 0.04, 0, y - 0.24, k * 0.17, IRON, T.METAL]]), [0.4, 0.05, 0.4, 0, y - 0.46, 0, IRON, T.METAL]], lights: [[0, y - 0.4, 0, LAMP, 11, 10]] };
  },
  /** Een tandwiel aan het plafond. */
  plafondrad: (c) => ({ parts: [[0.24, 0.9, 0.24, 0, c.h - 0.4, 0, IRON, T.METAL]], spin: [{ parts: LYING[floor(c.rng() * 3)], x: 0, y: c.h - 0.8, z: 0, s: rand(0.9, 1.4, c.rng), speed: rand(0.2, 0.5, c.rng) * (c.rng() < 0.5 ? 1 : -1), axis: 'y' }] }),
  /** Een slinger die door de hele zaal zwaait, hoog boven je hoofd. */
  zwaai: (c) => ({ parts: [[0.4, 0.3, 0.4, 0, c.h - 0.1, 0, IRON, T.RIVET]], spin: [{ parts: ZWAAI, x: 0, y: c.h - 0.2, z: 0, s: max(0.5, min(1.4, (c.h - 3) / 2)), speed: 1.7, swing: 0.5, axis: 'z' }] }),
};
const SLINGER = [[0.03, 0.8, 0.02, 0, -0.4, 0, BRASS, T.METAL], [0.24, 0.24, 0.03, 0, -0.84, 0, '#ffd86a', T.METAL, { glow: 0.7 }], [0.18, 0.18, 0.035, 0, -0.84, 0, '#ffe9a0', T.METAL, { r: [0, 0, PI / 4], glow: 0.7 }]];
const ZWAAI = [[0.08, 1.7, 0.08, 0, -0.85, 0, BRASS, T.METAL], ...gear(0.36, 0.14, '#ffc85a', { y: -1.8, dicht: true, n: 12, glow: 0.3 })];
const LYING = [BRASS, COPPER, VERDI].map((c, i) => gear(1, 0.18, c, { axis: 'y', n: 14 + i * 4 }));
const ORBITS = [['#5a9ac8', 0.7, 0.2, 0.7], ['#c8603a', 1, 0.16, 0.42], ['#d8b88a', 1.3, 0.26, 0.24]].map(([c, r, s, v], i) => [[[0.05, 0.05, r, 0, i * 0.1, r / 2, BRASS, T.METAL], [0.05, 0.2, 0.05, 0, 0.1 + i * 0.1, r, BRASS, T.METAL], [s, s * 1.3, s, 0, 0.3 + i * 0.1, r, c, T.PLAIN, { glow: 0.5 }], [s * 1.3, s, s, 0, 0.3 + i * 0.1, r, c, T.PLAIN, { glow: 0.5 }], [s, s, s * 1.3, 0, 0.3 + i * 0.1, r, c, T.PLAIN, { glow: 0.5 }]], v]);

/** Welke stukken bij welke verdieping horen. */
export const SETS = {
  machine: { muur: { stoomketel: [1, 2], onderdelen: [0, 1], soldaten: [1, 1] }, vrij: { drijfas: [1, 1] }, los: { onderdelen: [1, 1] }, hangt: { leidingen: [2, 3], muurwerk: [1, 1] }, plafond: { kooilamp: [1, 2], gewicht: [1, 2] } },
  raderwerk: { muur: { halfrad: [1, 2], werkbank: [1, 1], soldaten: [0, 1] }, vrij: { drijfas: [1, 2] }, los: { onderdelen: [0, 1] }, hangt: { muurwerk: [2, 4] }, plafond: { plafondrad: [1, 3], gewicht: [1, 2], kooilamp: [1, 1] } },
  plaat: { muur: { staandeklok: [2, 3], werkbank: [0, 1] }, vrij: { planetarium: [1, 1], zandloper: [0, 1] }, los: { zandloper: [0, 1] }, hangt: { plaatraam: [2, 3], poppenplank: [1, 1] }, plafond: { zwaai: [1, 2], kooilamp: [1, 1], gewicht: [0, 1] } },
};
export const HALL = { koper: [['muurwerk', 1.3], ['zwaai', 'plafondrad', 'gewicht']] };
export const ABOVE = { machine: 'kooilamp', raderwerk: 'gewicht', plaat: 'gewicht' };
/** Wat er in een nis in de muur staat. w = een toevalsgetal van 0 tot 1. */
export const NICHES = { koper: (w, candles) => (w < 0.35 ? candles : w < 0.7 ? [...watch(0, 0.4, 0, 0.5, 0.8), [0.4, 0.14, 0.24, 0, 0.07, 0, WOOD, T.PLANK]] : [[0.34, 0.24, 0.3, 0, 0.14, 0, '#a8323e', T.METAL], [0.28, 0.26, 0.28, 0, 0.4, 0, '#f0c8a8', T.METAL], [0.3, 0.26, 0.3, 0, 0.64, 0, '#24304a', T.CLOTH], [0.05, 0.05, 0.02, -0.06, 0.42, 0.145, '#241c1a'], [0.05, 0.05, 0.02, 0.06, 0.42, 0.145, '#241c1a']]) };

export const RELIEFS = {
  /** De achterkant van de grote klok. Hij staat op vijf voor twaalf, en het licht van buiten valt erdoorheen. */
  koper: () => {
    const y = 5.3, p = [], R = 3.5;
    for (const q of [0, PI / 8, PI / 4, (3 * PI) / 8]) p.push([R * 1.98, R * 0.8, 0.1, 0, y, W + 0.12, '#ffe2a8', T.WINDOW, { r: [0, 0, q], glow: 0.55 }], [R * 0.8, R * 1.98, 0.1, 0, y, W + 0.12, '#ffe2a8', T.WINDOW, { r: [0, 0, q], glow: 0.55 }]);
    p.push(...gear(R + 0.3, 0.5, BRASS, { y, z: W + 0.34, n: 48, spokes: 0 }).filter((q) => q[0] < 1.4));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, big = i % 3 === 0; p.push([big ? 0.26 : 0.14, big ? 0.9 : 0.6, 0.2, sin(a) * 2.8, y + cos(a) * 2.8, W + 0.3, '#3a2620', T.PLAIN, { r: [0, 0, -a] }]); }
    // Van achteren gezien staan de wijzers natuurlijk andersom
    p.push([0.24, 2.9, 0.16, 0.62, y + 1.08, W + 0.5, '#241c24', T.METAL, { r: [0, 0, -0.52] }], [0.34, 1.9, 0.16, 0.03, y + 0.8, W + 0.62, '#241c24', T.METAL, { r: [0, 0, -0.04] }], [0.8, 0.8, 0.3, 0, y, W + 0.6, BRASS, T.METAL], [0.8, 0.8, 0.28, 0, y, W + 0.6, BRASS, T.METAL, { r: [0, 0, PI / 4] }]);
    for (const k of [-1, 1]) {
      p.push([0.9, 8.6, 0.7, k * 5, 4.3, W + 0.35, '#8a5a40', T.RIVET], [1.2, 0.4, 0.9, k * 5, 8.4, W + 0.4, BRASS, T.METAL], [1.2, 0.4, 0.9, k * 5, 1, W + 0.4, BRASS, T.METAL]);
      p.push(...tube([[k * 6, 0, W + 0.3], [k * 6, 3, W + 0.3], [k * 6.8, 3.8, W + 0.3], [k * 6.8, 8.6, W + 0.3]], 0.4, COPPER));
    }
    return { parts: p.map(flat), lights: [[0, y, 2, '#ffd890', 26, 16], [-4.4, 3, 1, LAMP, 9, 9], [4.4, 3, 1, LAMP, 9, 9]], spin: [wheel(1, -3.5, 1.5, W + 0.5, 1.2, 0.4), wheel(2, 3.5, 1.5, W + 0.5, 1.2, -0.4), wheel(0, -6.3, 5.8, W + 0.6, 1.1, -0.34), wheel(3, 6.3, 5.8, W + 0.6, 1.1, 0.34), wheel(2, -4.4, 8.4, W + 0.6, 0.8, 0.5), wheel(1, 4.4, 8.4, W + 0.6, 0.8, -0.5)] };
  },
};
