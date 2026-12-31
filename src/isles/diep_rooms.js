// Wat er in Het Badpaleis staat, hangt en drupt. Zelfde vorm als world/furniture.js: gezien vanaf de muur, met x naar rechts,
// y omhoog en z de kamer in. De muur zit op z = -0.75. Eerst de kleedhokjes, dan het ketelhuis dat al driehonderd jaar één bad
// warm houdt, en onderin het grote bad zelf.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { pick, rand } from '../core/util.js';

const W = -0.75, GOLD = '#ffc94a', BRASS = '#d8a04a', COPPER = '#c8744a', IRON = '#5a6070', WHITE = '#ffffff', PALE = '#eef8fa', TEAL = '#3aa8b8', PINK = '#ff8ab8', DUCK = '#ffd84a', WOOD = '#b8824a', WARM = '#ffb060', { cos, floor, max, min, sin, PI } = Math, free = { c: 0 };
const PALET = [PINK, '#8ae0a0', DUCK, '#8ab8ff', '#e0a0ff', '#ff9a5a'];
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat();
const both = (f) => [-1, 1].flatMap(f);
/** Een ronde trommel van blokken, met het midden op (x, z) en de onderkant op y. */
const drum = (R, h, x, y, z, c, t = T.PLAIN, o) => [0, PI / 4, PI / 2, -PI / 4].map((a) => [R * 2, h, R * 0.83, x, y + h / 2, z, c, t, { r: [0, a, 0], ...o }]);
/** Een schijf plat tegen de muur. */
const disc = (R, x, y, z, c, t = T.PLAIN, o) => [[R * 2, R * 1.3, 0.06, x, y, z, c, t, o], [R * 1.3, R * 2, 0.06, x, y, z, c, t, o], [R * 1.7, R * 1.7, 0.055, x, y, z, c, t, o]];
/** Een badeendje, van opzij gezien of recht vooruit. */
const duck = (x, y, z, s = 1, q = 0, c = DUCK) => { const S = sin(q), C = cos(q), p = (w, h, d, u, v, n, k, o = {}) => [w * s, h * s, d * s, x + (u * C + n * S) * s, y + v * s, z + (n * C - u * S) * s, k, T.PLAIN, { r: [0, q, 0], ...o }]; return [p(0.3, 0.2, 0.42, 0, 0.12, 0, c), p(0.2, 0.2, 0.2, 0, 0.3, 0.1, c), p(0.12, 0.05, 0.12, 0, 0.28, 0.24, '#ff8a2a'), p(0.1, 0.12, 0.12, 0, 0.22, -0.2, c), p(0.22, 0.04, 0.03, 0, 0.34, 0.19, '#1a1210')]; };
const bottle = (x, y, z, k, h = 0.4) => [[0.18, h, 0.16, x, y + h / 2, z, PALET[k % 6], T.PLAIN], [0.1, 0.09, 0.1, x, y + h + 0.045, z, WHITE, T.PLAIN], [0.13, h * 0.4, 0.02, x, y + h * 0.48, z + 0.085, WHITE, T.PLAIN]];
const towel = (x, y, z, c, s = 1) => [[0.44 * s, 0.1 * s, 0.32 * s, x, y + 0.05 * s, z, c, T.CLOTH], [0.45 * s, 0.03 * s, 0.33 * s, x, y + 0.05 * s, z, WHITE, T.CLOTH]];
/** Een plas die niemand opdweilt. */
const puddle = (x, z, s = 1) => [[1.1 * s, 0.02, 0.7 * s, x, 0.015, z, '#a8e0ee', T.WATER, { ...free, glow: 0.15 }], [0.6 * s, 0.022, 1 * s, x + 0.1, 0.015, z, '#a8e0ee', T.WATER, { ...free, glow: 0.15 }]];
const WHEEL = [[0.09, 0.9, 0.09, 0, 0, 0, '#e8404a', T.METAL], [0.9, 0.09, 0.09, 0, 0, 0, '#e8404a', T.METAL], ...ring(8, (a) => [[0.38, 0.09, 0.11, sin(a) * 0.44, cos(a) * 0.44, 0, '#e8404a', T.METAL, { r: [0, 0, -a] }]])];
const FAN = [[0.24, 0.24, 0.16, 0, 0, 0, BRASS, T.METAL], ...ring(5, (a) => [[0.3, 0.72, 0.05, sin(a) * 0.42, cos(a) * 0.42, 0, COPPER, T.METAL, { r: [0.3, 0, -a] }]])];

export const PIECES = {
  // ---------- De Kleedhokjes ----------
  /** Een rij hokjes. Eentje zit al sinds 1712 op slot. */
  hokjes: (c) => {
    const p = [[1.5, 0.1, 1, 0, 2.36, W + 0.5, PALE, T.PLANK], [1.5, 2.2, 0.06, 0, 1.2, W + 0.05, TEAL, T.TILE], ...[-0.74, 0, 0.74].map((x) => [0.08, 2.3, 1, x, 1.2, W + 0.5, PALE, T.PLANK])];
    for (const k of [-1, 1]) {
      const x = k * 0.37, col = pick(PALET, c.rng), shut = c.rng() < 0.6;
      if (shut) p.push([0.62, 1.7, 0.07, x, 1.3, W + 0.98, col, T.PLANK], ...[0, 1, 2, 3].map((i) => [0.5, 0.05, 0.03, x, 0.8 + i * 0.34, W + 1.025, shade(col, 0.82), T.PLANK]), [0.1, 0.1, 0.06, x + k * 0.2, 1.24, W + 1.04, '#e8404a', T.PLAIN, { glow: 0.5 }], [0.14, 0.1, 0.24, x - 0.12, 0.06, W + 0.8, '#6a4a30', T.PLAIN], [0.14, 0.1, 0.24, x + 0.12, 0.06, W + 0.76, '#6a4a30', T.PLAIN]);
      else p.push([0.07, 1.7, 0.6, x + k * 0.32, 1.3, W + 1.26, col, T.PLANK], [0.56, 0.1, 0.4, x, 0.6, W + 0.26, WOOD, T.PLANK], [0.36, 0.7, 0.08, x, 1.5, W + 0.12, pick(PALET, c.rng), T.CLOTH], ...towel(x, 0.65, W + 0.26, WHITE, 0.9));
    }
    return { parts: p, solid: [[0, W + 0.5, 0.78, 0.52, 2.4]] };
  },
  /** Een bankje met wat iedereen altijd laat liggen. */
  kleedbank: (c) => {
    const p = [[1.5, 0.1, 0.5, 0, 0.5, W + 0.3, WOOD, T.PLANK], ...both((k) => [[0.1, 0.46, 0.44, k * 0.62, 0.23, W + 0.3, '#d8dee8', T.METAL]]), [1.5, 0.12, 0.08, 0, 1.6, W + 0.06, WOOD, T.PLANK]];
    for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36, k = c.rng(); p.push([0.05, 0.05, 0.16, x, 1.58, W + 0.16, GOLD, T.METAL]); if (k < 0.35) p.push([0.3, 0.62, 0.12, x, 1.28, W + 0.17, pick(PALET, c.rng), T.CLOTH]); else if (k < 0.55) p.push(...disc(0.17, x, 1.34, W + 0.16, '#ff5a5a'), ...disc(0.08, x, 1.34, W + 0.18, PALE)); }
    p.push(...towel(-0.4, 0.55, W + 0.3, pick(PALET, c.rng)), ...(c.rng() < 0.5 ? duck(0.34, 0.55, W + 0.32, 0.8, 0.4) : [[0.4, 0.3, 0.26, 0.34, 0.7, W + 0.3, '#3a6ab8', T.CLOTH], [0.24, 0.05, 0.05, 0.34, 0.88, W + 0.3, '#2a4a8a', T.CLOTH]]));
    return { parts: p, solid: [[0, W + 0.3, 0.76, 0.28, 0.6]] };
  },
  /** Lockers. Het muntje krijg je terug, staat er. Je krijgt het niet terug. */
  kluisjes: (c) => {
    const p = [[1.5, 2.1, 0.5, 0, 1.05, W + 0.26, '#8aa8b8', T.METAL], [1.56, 0.1, 0.56, 0, 2.12, W + 0.28, shade('#8aa8b8', 0.8), T.METAL]];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36, y = 0.3 + j * 0.5, col = pick(['#5ab8c8', '#ffb8d0', '#ffe08a', '#b8e0c0'], c.rng); if (c.rng() < 0.12) p.push([0.32, 0.45, 0.04, x, y, W + 0.5, '#1a222a'], [0.05, 0.44, 0.3, x - 0.16, y, W + 0.66, col, T.METAL]); else p.push([0.32, 0.45, 0.05, x, y, W + 0.52, col, T.METAL], [0.12, 0.08, 0.03, x - 0.05, y + 0.13, W + 0.55, WHITE, T.PLAIN], [0.05, 0.07, 0.05, x + 0.1, y, W + 0.55, GOLD, T.METAL]); }
    return { parts: p, solid: [[0, W + 0.28, 0.78, 0.3, 2.2]] };
  },
  /** Een föhn aan een slang. Hij blaast nog lauw. */
  haardroger: (c) => { const y = (c.y || 0) + 1.7; return { parts: [[0.5, 0.7, 0.16, 0, y, W + 0.08, PALE, T.PLAIN], ...disc(0.13, 0, y + 0.12, W + 0.17, '#e8404a', T.PLAIN, { glow: 0.6 }), ...drum(0.3, 0.3, 0.5, y + 0.2, W + 0.46, PINK, T.PLAIN), ...drum(0.22, 0.14, 0.5, y + 0.48, W + 0.46, PINK, T.PLAIN), [0.07, 0.07, 0.4, 0.24, y + 0.46, W + 0.24, IRON, T.METAL], [0.34, 0.07, 0.07, 0.34, y + 0.5, W + 0.42, IRON, T.METAL]] }; },
  /** Huisregels. Er staan er veertig op, en de laatste is: wees stil. */
  huisregels: (c) => { const y = (c.y || 0) + 1.9; return { parts: [[1.2, 1.5, 0.05, 0, y, W + 0.04, TEAL, T.PLAIN], [1.08, 1.38, 0.05, 0, y, W + 0.06, PALE, T.PLAIN], [0.8, 0.12, 0.03, 0, y + 0.52, W + 0.09, '#e8404a', T.PLAIN], ...Array.from({ length: 7 }, (_, i) => [0.62 - (i % 3) * 0.12, 0.05, 0.03, 0.08 - (i % 3) * 0.06, y + 0.32 - i * 0.13, W + 0.09, '#4a5a6a', T.PLAIN]), ...Array.from({ length: 7 }, (_, i) => [0.07, 0.07, 0.03, -0.4, y + 0.32 - i * 0.13, W + 0.09, '#e8404a', T.PLAIN])] }; },
  /** Een waslijn vol badpakken. Eén ervan heeft acht mouwen. */
  waslijn: (c) => {
    const y = min(3.3, c.h - 0.5), p = [[0.03, 0.03, 1.9, 0, y, 0, WHITE, T.CLOTH]], n = 3;
    for (let i = 0; i < n; i++) { const z = -0.6 + i * 0.6, k = pick(PALET, c.rng); if (i === 1 && c.rng() < 0.4) p.push([0.06, 0.6, 0.3, 0, y - 0.36, z, '#a05ac8', T.CLOTH], ...[0, 1, 2, 3].flatMap((q) => both((s) => [[0.05, 0.3, 0.07, 0, y - 0.2 - q * 0.14, z + s * 0.2, '#a05ac8', T.CLOTH, { r: [s * 0.9, 0, 0] }]]))); else p.push([0.06, 0.5, 0.36, 0, y - 0.3, z, k, T.CLOTH], [0.065, 0.1, 0.37, 0, y - 0.3, z, WHITE, T.CLOTH], ...both((s) => [[0.05, 0.14, 0.05, 0, y - 0.05, z + s * 0.12, GOLD, T.PLANK]])); }
    return { parts: p };
  },
  /** Een zwemband met een eendenkop. Hij is leeg aan het lopen, al jaren. */
  zwemband: (c) => { const k = pick([DUCK, PINK, '#8ae0a0'], c.rng); return { parts: [...ring(8, (a, i) => [[0.4, 0.3, 0.32, sin(a) * 0.52, 0.16, cos(a) * 0.52, i % 2 ? WHITE : k, T.PLAIN, { r: [0, a, 0] }]]), [0.26, 0.5, 0.26, 0, 0.5, 0.56, k, T.PLAIN], [0.34, 0.3, 0.36, 0, 0.82, 0.62, k, T.PLAIN], [0.2, 0.08, 0.2, 0, 0.78, 0.86, '#ff8a2a', T.PLAIN], [0.36, 0.05, 0.05, 0, 0.88, 0.74, '#1a1210']], solid: [[0, 0.05, 0.7, 0.36]] }; },
  /** De weegschaal. Iedereen loopt eromheen. */
  weegschaal: () => ({ parts: [[0.9, 0.16, 0.9, 0, 0.08, 0, IRON, T.METAL], [0.78, 0.06, 0.78, 0, 0.19, 0, '#d8dee8', T.GRATE], [0.18, 1.5, 0.18, 0, 0.9, -0.42, PALE, T.PLAIN], ...disc(0.4, 0, 1.8, -0.36, PALE), ...disc(0.33, 0, 1.8, -0.33, WHITE, T.DIAL), [0.05, 0.3, 0.03, 0.05, 1.88, -0.28, '#e8404a', T.PLAIN, { r: [0, 0, -0.4] }], ...disc(0.44, 0, 1.8, -0.42, BRASS, T.METAL)], solid: [[0, -0.3, 0.44, 0.3, 2.2]] }),

  // ---------- Het Ketelhuis ----------
  /** De ketel. Hij heeft een gezicht gekregen, en daar heeft niemand om gevraagd. */
  stoomketel: () => ({
    parts: [...drum(0.86, 2.3, 0, 0.3, -0.05, COPPER, T.RIVET), ...drum(0.6, 0.4, 0, 2.6, -0.05, COPPER, T.RIVET), ...drum(0.9, 0.14, 0, 0.9, -0.05, BRASS, T.METAL), ...drum(0.9, 0.14, 0, 2, -0.05, BRASS, T.METAL), ...drum(0.7, 0.3, 0, 0, -0.05, IRON, T.METAL), [0.8, 0.44, 0.1, 0, 0.62, 0.82, IRON, T.METAL], [0.64, 0.3, 0.1, 0, 0.62, 0.86, '#ff8a3a', T.LAVA, { glow: 1.6 }], ...[-0.2, 0, 0.2].map((x) => [0.05, 0.34, 0.05, x, 0.62, 0.92, IRON, T.METAL]),
      ...both((k) => [...disc(0.2, k * 0.3, 1.56, 0.84, PALE), ...disc(0.15, k * 0.3, 1.56, 0.87, WHITE, T.DIAL), [0.04, 0.14, 0.03, k * 0.3 + k * 0.03, 1.6, 0.91, '#e8404a', T.PLAIN, { r: [0, 0, k * 0.5] }]]), [0.2, 0.2, 0.16, 0, 1.28, 0.86, BRASS, T.METAL], [0.3, 2, 0.3, 0.3, 3.4, -0.2, IRON, T.METAL]],
    solid: [[0, -0.05, 0.9, 3]], lights: [[0, 0.8, 1.3, '#ff9a4a', 12, 8]],
  }),
  /** Een muur vol leidingen. De warme is de rode. Of de blauwe. */
  leidingen: (c) => {
    const p = [], H = min(3.8, c.h - 0.2);
    for (let i = 0; i < 4; i++) { const x = -0.57 + i * 0.38, k = ['#e8604a', COPPER, '#4a90c8', BRASS][i], y = 0.8 + (i * 7 % 4) * 0.5; p.push([0.2, H, 0.2, x, H / 2, W + 0.16, k, T.METAL], [0.3, 0.12, 0.3, x, y, W + 0.16, shade(k, 0.8), T.METAL], [0.3, 0.12, 0.3, x, y + 1.1, W + 0.16, shade(k, 0.8), T.METAL]); }
    p.push([0.96, 0.2, 0.2, -0.1, 1.05, W + 0.36, COPPER, T.METAL], ...disc(0.2, 0.36, 1.05, W + 0.48, PALE), ...disc(0.15, 0.36, 1.05, W + 0.51, WHITE, T.DIAL), [0.03, 0.13, 0.03, 0.39, 1.09, W + 0.55, '#e8404a', T.PLAIN, { r: [0, 0, -0.6] }]);
    return { parts: p, solid: [[0, W + 0.24, 0.72, 0.26, H]] };
  },
  /** Een draaiwiel dat vanzelf draait. Blijf ervan af, staat er. */
  draaiwiel: (c) => { const y = (c.y || 0) + 1.6; return { parts: [[0.5, 0.5, 0.16, 0, y, W + 0.08, IRON, T.RIVET], [0.16, 0.16, 0.3, 0, y, W + 0.24, BRASS, T.METAL], [0.9, 0.16, 0.05, 0, y - 0.8, W + 0.05, DUCK, T.PLAIN], ...[-0.3, 0, 0.3].map((x) => [0.14, 0.17, 0.052, x, y - 0.8, W + 0.052, '#1a1a22', T.PLAIN, { r: [0, 0, 0.5] }])], spin: [{ parts: WHEEL, x: 0, y, z: W + 0.42, axis: 'z', speed: rand(-0.7, 0.7, c.rng) || 0.4 }] }; },
  /** Een stapel kolen, met de schep van iemand die even koffie ging halen. */
  kolen: (c) => { const p = []; for (let i = 0; i < 16; i++) { const a = c.rng() * 6.28, r = c.rng() * 0.6, h = max(0, 0.6 - r) * 0.9; p.push([0.34, 0.28, 0.32, sin(a) * r, 0.1 + h * c.rng(), cos(a) * r, i % 4 ? '#22242c' : '#30333e', T.ROCK, { r: [c.rng() * 0.6, a, 0.2] }]); } p.push([0.06, 1.3, 0.06, 0.5, 0.75, 0.1, WOOD, T.PLANK, { r: [0.1, 0, -0.35] }], [0.34, 0.4, 0.06, 0.22, 0.24, 0.14, '#a8b0c0', T.METAL, { r: [0.1, 0, -0.35] }]); return { parts: p, solid: [[0, 0, 0.62, 0.6]] }; },
  /** Hier wordt zeep gekookt. Het ruikt naar viooltjes en een beetje naar vis. */
  zeepketel: () => ({
    parts: [...ring(6, (a) => [[0.26, 0.2, 0.26, sin(a) * 0.5, 0.1, cos(a) * 0.5, '#5a5058', T.STONE, { r: [0, a, 0] }]]), [0.54, 0.2, 0.54, 0, 0.14, 0, '#ff9a3a', T.LAVA, { glow: 1.4 }], ...drum(0.6, 0.8, 0, 0.32, 0, IRON, T.METAL), ...drum(0.68, 0.12, 0, 1.06, 0, BRASS, T.METAL), ...drum(0.54, 0.05, 0, 1.1, 0, '#ffb8d8', T.PLAIN, { glow: 0.35 }), ...[[0.2, 0.1, 0.3], [-0.24, -0.1, 0.24], [0.02, -0.28, 0.2], [-0.1, 0.24, 0.26]].map(([x, z, s]) => [s, s, s, x, 1.2 + s * 0.3, z, WHITE, T.PLAIN, { r: [0.3, 0.5, 0], glow: 0.35 }]), [0.08, 1.4, 0.08, 0.3, 1.6, 0.1, WOOD, T.PLANK, { r: [0, 0, -0.3] }]],
    solid: [[0, 0, 0.7, 1.3]], lights: [[0, 1.3, 0.6, WARM, 7, 6]],
  }),
  ventilator: (c) => { const y = (c.y || 0) + 2.2; return { parts: [...disc(0.82, 0, y, W + 0.04, '#1a1c24'), ...ring(8, (a) => [[0.66, 0.14, 0.24, sin(a) * 0.82, y + cos(a) * 0.82, W + 0.12, COPPER, T.METAL, { r: [0, 0, -a] }]])], spin: [{ parts: FAN, x: 0, y, z: W + 0.16, axis: 'z', speed: 2.6 }] }; },
  stoompijp: (c) => ({ parts: both((k) => [[0.3, 0.3, 1.6, k * 0.42, c.h - 0.42 - (k > 0 ? 0.16 : 0), 0, k > 0 ? COPPER : '#4a90c8', T.METAL], [0.4, 0.4, 0.14, k * 0.42, c.h - 0.42 - (k > 0 ? 0.16 : 0), 0.4, BRASS, T.METAL], [0.05, c.h > 3 ? 0.3 : 0.1, 0.05, k * 0.42, c.h - 0.16, -0.4, IRON, T.METAL]]) }),

  // ---------- Het Grote Bad ----------
  /** Een badkuip op pootjes, tot de rand vol schuim. */
  badkuip: (c) => {
    const p = [[1.5, 0.6, 0.86, 0, 0.6, 0, PALE, T.PLAIN], [1.3, 0.6, 1, 0, 0.6, 0, PALE, T.PLAIN], [1.62, 0.1, 0.94, 0, 0.92, 0, GOLD, T.METAL], [1.36, 0.1, 1.1, 0, 0.92, 0, GOLD, T.METAL], ...both((k) => both((q) => [[0.14, 0.32, 0.14, k * 0.56, 0.16, q * 0.36, GOLD, T.METAL], [0.2, 0.08, 0.24, k * 0.56, 0.04, q * 0.4, GOLD, T.METAL]])), [0.12, 0.6, 0.12, 0.72, 1.2, 0, GOLD, T.METAL], [0.4, 0.12, 0.12, 0.56, 1.5, 0, GOLD, T.METAL]];
    for (let i = 0; i < 11; i++) { const s = rand(0.18, 0.4, c.rng); p.push([s, s, s, rand(-0.6, 0.5, c.rng), 0.96 + s * 0.24, rand(-0.34, 0.34, c.rng), i % 3 ? WHITE : '#e4f6ff', T.PLAIN, { r: [c.rng(), c.rng(), 0], glow: 0.12 }]); }
    p.push(...duck(-0.3, 1.16, 0.1, 0.8, 0.8));
    return { parts: p, solid: [[0, 0, 0.8, 0.54, 1]] };
  },
  /** Een kamerscherm met golven erop, waar je vooral níét achter kijkt. */
  kamerscherm: (c) => { const k = pick([TEAL, PINK, '#e0a0ff'], c.rng), p = []; for (let i = 0; i < 3; i++) { const x = -0.5 + i * 0.5, q = i % 2 ? 0.34 : -0.34; p.push([0.52, 1.9, 0.05, x, 1.06, W + 0.42, PALE, T.PAPER, { r: [0, q, 0] }], [0.56, 0.08, 0.08, x, 2.04, W + 0.42, GOLD, T.METAL, { r: [0, q, 0] }], [0.56, 0.08, 0.08, x, 0.12, W + 0.42, GOLD, T.METAL, { r: [0, q, 0] }], ...[0, 1, 2].map((j) => [0.34, 0.12, 0.07, x, 0.6 + j * 0.44, W + 0.42, k, T.PLAIN, { r: [0, q, j % 2 ? 0.3 : -0.3] }])); } return { parts: p, solid: [[0, W + 0.42, 0.76, 0.2, 2]] }; },
  /** Een wastafel met een spiegel, een tandenborstel en acht bekertjes. */
  wastafel: (c) => {
    const p = [[1.2, 0.2, 0.6, 0, 0.92, W + 0.32, PALE, T.MARBLE], [0.4, 0.84, 0.36, 0, 0.42, W + 0.26, PALE, T.MARBLE], [0.7, 0.04, 0.36, 0, 1.01, W + 0.34, '#8fdcf0', T.WATER, { glow: 0.3 }], [0.1, 0.3, 0.1, 0, 1.16, W + 0.1, GOLD, T.METAL], [0.1, 0.1, 0.26, 0, 1.3, W + 0.2, GOLD, T.METAL], [1.1, 1.2, 0.06, 0, 2.1, W + 0.05, GOLD, T.METAL], [0.96, 1.06, 0.06, 0, 2.1, W + 0.07, '#cfeef8', T.MIRROR, { glow: 0.2 }]];
    for (let i = 0; i < 8; i++) p.push([0.08, 0.13, 0.08, (i < 4 ? -0.54 : 0.3) + (i % 4) * 0.085, 1.09, W + (i % 2 ? 0.44 : 0.26), PALET[i % 6], T.PLAIN]);
    return { parts: p, solid: [[0, W + 0.32, 0.62, 0.32, 1.1]], lights: [[0, 2.7, 0.4, '#fff0d0', 5, 5]] };
  },
  /** Een kast vol handdoeken, netjes op kleur. Iemand is hier trots op. */
  handdoekkast: (c) => {
    const p = [[1.44, 2.2, 0.08, 0, 1.1, W + 0.05, shade(WOOD, 0.8), T.PLANK], ...both((k) => [[0.08, 2.2, 0.5, k * 0.7, 1.1, W + 0.28, WOOD, T.PLANK]])];
    for (let j = 0; j < 5; j++) { p.push([1.44, 0.06, 0.5, 0, 0.1 + j * 0.5, W + 0.28, WOOD, T.PLANK]); if (j < 4) for (let i = 0; i < 3; i++) for (let n = 0; n < 1 + floor(c.rng() * 3); n++) p.push(...towel(-0.45 + i * 0.45, 0.13 + j * 0.5 + n * 0.11, W + 0.3, PALET[(j + i) % 6], 0.92)); }
    return { parts: p, solid: [[0, W + 0.28, 0.74, 0.28, 2.3]] };
  },
  /** Een toren van zeep. De onderste is van voor de oorlog. Welke oorlog, weet niemand. */
  zeeptoren: (c) => { const p = [], n = 4 + floor(c.rng() * 3); for (let i = 0; i < n; i++) p.push([0.86 - i * 0.06, 0.24, 0.56 - i * 0.03, sin(i * 2.3) * 0.07, 0.12 + i * 0.24, 0, PALET[(i + floor(c.rng() * 2)) % 6], T.PLAIN, { r: [0, sin(i * 1.7) * 0.4, 0] }], [0.4, 0.02, 0.2, sin(i * 2.3) * 0.07, 0.245 + i * 0.24, 0, WHITE, T.PLAIN, { r: [0, sin(i * 1.7) * 0.4, 0] }]); return { parts: [...p, ...puddle(0.5, 0.5, 0.7)], solid: [[0, 0, 0.5, n * 0.24]] }; },
  /** Een reuzenspons. Hij veert een beetje mee. */
  spons: (c) => { const k = pick([DUCK, '#ffb06a', '#a8e08a'], c.rng); return { parts: [[1.2, 0.7, 0.86, 0, 0.35, 0, k, T.PLAIN], [1.1, 0.8, 0.76, 0, 0.4, 0, shade(k, 1.06), T.PLAIN], ...Array.from({ length: 9 }, (_, i) => [0.12 + (i % 3) * 0.05, 0.12 + (i % 2) * 0.05, 0.03, -0.44 + (i % 5) * 0.22, 0.18 + ((i * 3) % 4) * 0.15, 0.435, shade(k, 0.66)])], solid: [[0, 0, 0.6, 0.42, 0.8]] }; },
  /** Een plank vol badeendjes. Ze kijken allemaal naar jou. */
  eendenplank: (c) => { const y = (c.y || 0) + 1.7, p = [[1.5, 0.08, 0.36, 0, y, W + 0.2, PALE, T.MARBLE], ...both((k) => [[0.08, 0.24, 0.24, k * 0.6, y - 0.14, W + 0.16, GOLD, T.METAL]])]; for (let i = 0; i < 4; i++) p.push(...duck(-0.54 + i * 0.36, y + 0.04, W + 0.22, 0.76, 0, i === 2 && c.rng() < 0.4 ? '#a05ac8' : DUCK)); return { parts: p }; },
  /** Een stortdouche die nooit meer dicht is gegaan. */
  regendouche: (c) => ({ parts: [[0.14, 0.7, 0.14, 0, c.h - 0.35, 0, GOLD, T.METAL], ...drum(0.42, 0.12, 0, c.h - 0.8, 0, GOLD, T.METAL), ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9, r = i ? 0.26 : 0; return [0.03, min(2.4, c.h - 1.2), 0.03, sin(a) * r, c.h - 0.8 - min(2.4, c.h - 1.2) / 2, cos(a) * r, '#c8f0fa', T.CLEAR, { leaf: true, glow: 0.06, c: 0 }]; })] }),
  /** Zeepbellen die nergens naartoe hoeven. */
  zeepbellen: (c) => ({ parts: Array.from({ length: 7 }, (_, i) => { const s = rand(0.1, 0.3, c.rng); return [s, s, s, rand(-0.7, 0.7, c.rng), min(c.h - 0.4, rand(2.3, 3.6, c.rng)), rand(-0.6, 0.6, c.rng), ['#c8ecff', '#ffc8e4', '#d4c8ff'][i % 3], T.CLEAR, { leaf: true, glow: 0.1, c: 0, r: [0.5, 0.7, 0] }]; }) }),
  badvlag: (c) => { const y = min(3.6, c.h - 0.7), k = pick([[TEAL, PALE], [PINK, PALE], ['#a05ac8', DUCK]], c.rng); return { parts: [[0.9, 0.08, 0.08, 0, y, W + 0.14, GOLD, T.METAL], ...[0, 1, 2, 3].map((i) => [0.8, 0.42, 0.05, 0, y - 0.26 - i * 0.42, W + 0.12, k[i % 2], T.CLOTH]), ...duck(0, y - 1.2, W + 0.16, 0.9)] }; },
};

export const SETS = {
  kleedhokjes: { muur: { hokjes: [2, 3], kluisjes: [1, 2], kleedbank: [1, 2] }, vrij: { weegschaal: [0, 1], zwemband: [1, 1] }, los: { zwemband: [0, 1], spons: [0, 1] }, hangt: { haardroger: [1, 2], huisregels: [1, 1] }, plafond: { waslijn: [2, 3] } },
  ketelhuis: { muur: { leidingen: [2, 4] }, vrij: { stoomketel: [1, 1], zeepketel: [0, 1] }, los: { kolen: [1, 2], zeepketel: [0, 1] }, hangt: { draaiwiel: [1, 2], ventilator: [1, 2] }, plafond: { stoompijp: [2, 3] } },
  grootbad: { loper: true, muur: { wastafel: [1, 2], handdoekkast: [1, 1], kamerscherm: [1, 1] }, vrij: { badkuip: [1, 1], spons: [0, 1] }, los: { zeeptoren: [1, 1], zwemband: [0, 1] }, hangt: { eendenplank: [1, 2], haardroger: [0, 1] }, plafond: { regendouche: [1, 2], zeepbellen: [1, 2] } },
};
export const HALL = { diep: [['badvlag', 3], ['waslijn', 'zeepbellen', 'stoompijp', 'zeepbellen']] };
export const ABOVE = { kleedhokjes: 'waslijn', ketelhuis: 'stoompijp', grootbad: 'zeepbellen' };
/** Wat er in een nis in de muur staat. w = een toevalsgetal van 0 tot 1. */
export const NICHES = { diep: (w, candles) => (w < 0.25 ? candles : w < 0.6 ? duck(0, 0, 0, 1.3) : [...bottle(-0.14, 0, 0, floor(w * 30), 0.5), ...bottle(0.12, 0, 0.04, floor(w * 50), 0.38)]) };

export const RELIEFS = {
  /** Achter het bad: een patrijspoort zo groot als een kerkraam, met de zee erachter en de keizer zelf in mozaïek. */
  diep: () => {
    const p = [], y = 8.1, R = 2.2;
    p.push(...disc(R, 0, y, W + 0.04, '#1a5a7a', T.PLAIN, { glow: 0.35 }), ...disc(R * 0.7, 0.3, y + 0.5, W + 0.07, '#2f86a8', T.PLAIN, { glow: 0.5 }));
    p.push(...ring(16, (a, i) => [[0.94, 0.42, 0.44, sin(a) * (R + 0.12), y + cos(a) * (R + 0.12), W + 0.2, i % 2 ? GOLD : BRASS, T.METAL, { r: [0, 0, -a] }]]), ...ring(8, (a) => [[0.2, 0.2, 0.14, sin(a + 0.2) * (R + 0.12), y + cos(a + 0.2) * (R + 0.12), W + 0.46, WHITE, T.METAL]]));
    for (let i = 0; i < 7; i++) p.push([0.34, 0.16, 0.06, -1.3 + ((i * 5) % 7) * 0.42, y - 0.9 + ((i * 3) % 6) * 0.36, W + 0.13, i % 2 ? '#ffb84a' : '#8fe4f4', T.PLAIN, { glow: 0.9 }], [0.14, 0.2, 0.05, -1.52 + ((i * 5) % 7) * 0.42, y - 0.9 + ((i * 3) % 6) * 0.36, W + 0.13, i % 2 ? '#ffb84a' : '#8fe4f4', T.PLAIN, { r: [0, 0, 0.78], glow: 0.9 }]);
    // Links en rechts: twee armen van gouden steentjes
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.push([0.5 - i * 0.03, 0.42 - i * 0.02, 0.12, s * (3 + i * 0.36), y - 1.6 + sin(i * 0.8) * 0.8 + i * 0.16, W + 0.08, i % 2 ? '#a05ac8' : '#c88ae0', T.TILE, { r: [0, 0, s * cos(i * 0.8) * 0.8] }], [0.16, 0.16, 0.05, s * (3 + i * 0.36), y - 1.72 + sin(i * 0.8) * 0.8 + i * 0.16, W + 0.16, GOLD, T.METAL]);
    return { parts: p };
  },
};
