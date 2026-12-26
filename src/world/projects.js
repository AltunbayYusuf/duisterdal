// Ontwerpen voor het groeiende dorp. Elk ontwerp vult een Site; voorkant is +z, het midden van de bouwplaats is (0, 0).
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { firstHero, flowerbox, house, roofOf, wallWith } from './buildings.js';
import { pick } from '../core/util.js';

const WOOD = '#8a5a30', DARK = '#5a3a22', LIGHT = '#a8783e', GOLD = '#e8bd4a', PALE = '#b8b4ac';
const N = { c: 0 };
const BOOKS = ['#a83a2e', '#2f5a8a', '#3f7a3a', '#c9943a', '#6a3a7a', '#8a8478', '#b86a2a', '#3a6a6a'];

// ---------- Dorpstuin ----------
const BEDS = [[-2.45, -2], [2.45, -2], [-2.45, 1.7], [2.45, 1.7]];
export const HERBS = [[1.55, 1.7], [2.45, 1.7], [3.35, 1.7]];
function garden(s) {
  s.box(8.2, 0.05, 1.3, 0, 0.02, -0.1, '#b8b0a4', T.COBBLE, N).box(1.3, 0.05, 7.4, 0, 0.024, 0, '#b8b0a4', T.COBBLE, N).box(2.6, 0.05, 2.6, 0, 0.028, -0.1, '#a8a094', T.COBBLE, N);
  BEDS.forEach(([x, z], i) => {
    s.box(3.2, 0.34, 2.3, x, 0.1, z, '#7a5230', T.PLANK, { c: 1 }).box(2.94, 0.36, 2.04, x, 0.11, z, '#6b4a30', T.DIRT, N);
    if (i < 3) for (let k = 0; k < 15; k++) s.crosses.push([0.8, 0.62 + s.rng() * 0.36, x - 1.2 + (k % 5) * 0.6 + s.rng() * 0.16, 0.27, z - 0.66 + Math.floor(k / 5) * 0.62 + s.rng() * 0.12, '#ffffff', [T.POPPY, T.DAISY, T.BELL][(k + i) % 3], 0.6]);
  });
  // Rond perk met een vogelbadje
  s.box(0.5, 0.7, 0.5, 0, 0.35, -0.1, PALE, T.STONE).box(1.1, 0.2, 1.1, 0, 0.78, -0.1, PALE, T.STONE, { c: 1 }).box(0.9, 0.06, 0.9, 0, 0.87, -0.1, '#4fa8d8', T.ICE, { c: 0, glow: 0.15 }).box(0.16, 0.12, 0.24, 0.3, 0.98, 0.1, '#c86a3a', T.PLAIN, N).box(0.1, 0.1, 0.1, 0.3, 1.08, 0.22, '#c86a3a', T.PLAIN, N);
  // Boog met rozen aan de kant van de straat
  for (const k of [-1, 1]) {
    s.box(0.2, 2.6, 0.2, k * 1, 1.3, 3.6, DARK, T.BARK).box(0.2, 2.6, 0.2, k * 1, 1.3, 3, DARK, T.BARK);
    s.box(0.42, 2.3, 0.9, k * 1.02, 1.3, 3.3, '#4f8a34', T.LEAVES, { leaf: true, sway: 0.2, c: 0 });
    for (let i = 0; i < 6; i++) s.box(0.17, 0.17, 0.17, k * (1.24 - (i % 2) * 0.44), 0.7 + i * 0.32, 3.3 + ((i * 7) % 5 - 2) * 0.17, pick(['#ff5a7a', '#ff9ad0', '#ffffff'], s.rng), T.PLAIN, N);
    // Bankjes
    s.box(1.6, 0.1, 0.5, k * 2.4, 0.5, -0.1, LIGHT, T.PLANK, { c: 1 }).box(0.12, 0.46, 0.44, k * 2.4 - 0.64, 0.24, -0.1, DARK, T.BARK, N).box(0.12, 0.46, 0.44, k * 2.4 + 0.64, 0.24, -0.1, DARK, T.BARK, N);
  }
  s.box(2.5, 0.16, 0.9, 0, 2.66, 3.3, DARK, T.BARK, N).box(2.7, 0.5, 1.1, 0, 2.86, 3.3, '#5f9a3c', T.LEAVES, { leaf: true, sway: 0.2, c: 0 });
  for (let i = 0; i < 9; i++) s.box(0.18, 0.18, 0.18, -1.1 + i * 0.28, 2.98 + (i % 3) * 0.1, 3.3 + ((i % 3) - 1) * 0.42, pick(['#ff5a7a', '#ff9ad0', '#ffffff'], s.rng), T.PLAIN, N);
  // Lage haag, met openingen waar de paden naar buiten gaan
  for (const [x, z, w, d] of [[-2.7, 3.45, 2.7, 0.5], [2.7, 3.45, 2.7, 0.5], [-2.5, -3.5, 3.1, 0.5], [2.5, -3.5, 3.1, 0.5]]) s.box(w * 0.92, 0.62, d * 0.8, x, 0.31, z, '#33601f', T.GRASS).box(w, 0.74, d, x, 0.37, z, '#5c9440', T.LEAVES, { leaf: true, sway: 0.1, c: 0 });
  // Bijenkast
  s.box(0.6, 0.12, 0.6, -3.75, 0.42, -0.1, DARK, T.BARK, N).box(0.62, 0.8, 0.56, -3.75, 0.86, -0.1, '#f0dca0', T.PLANK).box(0.76, 0.12, 0.7, -3.75, 1.32, -0.1, '#a8442e', T.ROOF, N).box(0.04, 0.08, 0.3, -3.42, 0.66, -0.1, '#2a1a10', T.PLAIN, N);
  s.box(0.06, 0.4, 0.06, -3.98, 0.2, -0.3, DARK, T.BARK, N).box(0.06, 0.4, 0.06, -3.52, 0.2, 0.1, DARK, T.BARK, N);
  return s.lamp(1.5, -3.2, 1);
}

// ---------- Marktplein ----------
const GOODS = {
  fruit: (s) => { [['#d8402e', -1.15], ['#ffb02e', -0.4], ['#7ab83c', 0.35], ['#8a4ab0', 1.1]].forEach(([c, x], k) => { s.box(0.7, 0.16, 0.56, x, 1.02, 0.86, LIGHT, T.PLANK, N); for (let i = 0; i < 6; i++) s.box(0.17, 0.17, 0.17, x - 0.2 + (i % 3) * 0.2, 1.15 + (i % 2) * 0.05, 0.74 + Math.floor(i / 3) * 0.22, i % 2 ? c : shade(c, 0.86), k === 1 ? T.LEAVES : T.PLAIN, N); }); s.box(0.6, 0.5, 0.6, 2.15, 0.26, 0.9, '#e87a2e', T.BARK, { c: 1 }).box(0.12, 0.16, 0.12, 2.15, 0.58, 0.9, '#5a7a2a', T.BARK, N); },
  stof: (s) => { ['#c23a5a', '#3f7ab0', '#e8bd4a', '#5a9a6a', '#8a5ab0', '#f0e8d8'].forEach((c, i) => s.box(0.36, 0.28, 0.62, -1.25 + i * 0.5, 1.06, 0.84, c, T.CLOTH, N).box(0.3, 0.2, 0.62, -1.25 + i * 0.5, 1.3, 0.84, shade(c, 1.1), T.CLOTH, N)); for (const [x, c] of [[-1.2, '#c23a5a'], [-0.4, '#3f7ab0'], [0.4, '#e8bd4a'], [1.2, '#5a9a6a']]) s.box(0.6, 0.9, 0.05, x, 1.9, -0.8, c, T.CARPET, N); },
  potten: (s) => { [['#c86a3a', -1.2, 0.34], ['#e8dcc0', -0.6, 0.26], ['#5f8ab8', 0, 0.38], ['#c86a3a', 0.6, 0.24], ['#7a9a5a', 1.15, 0.34]].forEach(([c, x, h]) => s.box(0.32, h, 0.32, x, 0.94 + h / 2, 0.84, c, T.PLAIN, N).box(0.22, 0.1, 0.22, x, 0.98 + h, 0.84, shade(c, 0.8), T.PLAIN, N)); s.box(0.7, 0.9, 0.7, -2.15, 0.45, 0.6, '#c86a3a', T.PLAIN).box(0.5, 0.16, 0.5, -2.15, 0.98, 0.6, '#a8542e', T.PLAIN, N); },
};
const stall = (goods, color) => (s) => {
  s.box(4, 0.08, 2.9, 0, 0.02, 0, '#a89a84', T.COBBLE, N);
  for (const [x, z, h] of [[-1.7, 0.95, 2.35], [1.7, 0.95, 2.35], [-1.7, -0.95, 2.9], [1.7, -0.95, 2.9]]) s.box(0.16, h, 0.16, x, h / 2, z, DARK, T.BARK);
  s.box(3.3, 0.8, 0.62, 0, 0.42, 0.84, WOOD, T.PLANK).box(3.5, 0.1, 0.8, 0, 0.87, 0.84, LIGHT, T.PLANK, N);
  for (let i = 0; i < 8; i++) s.box(0.5, 0.08, 2.5, -1.75 + i * 0.5, 2.72, 0, i % 2 ? '#f4ecd8' : color, T.CLOTH, { c: 0, r: [0.26, 0, 0] }).box(0.5, 0.26, 0.05, -1.75 + i * 0.5, 2.26, 1.21, i % 2 ? '#e8e0cc' : shade(color, 0.9), T.CLOTH, N);
  s.box(3.7, 0.1, 0.1, 0, 2.9, -1.1, DARK, T.BARK, N);
  GOODS[goods](s);
  s.put('krat', 1.4, -0.7).put('krat', -1.4, -0.75).box(0.2, 0.26, 0.2, 1.5, 2.1, 0.8, '#ffcf6a', T.WINDOW, { fit: true, glow: 0.8, c: 0 });
  return s.light(0.9, 2, 0.9, '#ffc87a', 9, 9);
};

// ---------- Nieuwe huizen ----------
const homes = [
  (s) => {
    house(s, { w: 5.2, d: 5.2, h: 2.9, wall: '#f0e4c8', roof: '#4f7a9a', door: 0.2 });
    flowerbox(s, -1.6, 2.9, 1.3);
    // Waslijn
    for (const x of [-0.6, 2.6]) s.box(0.12, 1.9, 0.12, x + 0.4, 0.95, 4.7, DARK, T.BARK);
    s.box(3.2, 0.03, 0.03, 1.4, 1.82, 4.7, '#e8e0d0', T.PLAIN, N);
    [['#c8402e', 0.5], ['#f4f0e4', 0.62], ['#3f7ab0', 0.44], ['#e8bd4a', 0.56]].forEach(([c, h], i) => s.box(0.5, h, 0.03, 0.4 + i * 0.68, 1.8 - h / 2, 4.7, c, T.CLOTH, { c: 0, sway: 0.25 }));
    return s;
  },
  (s) => { house(s, { w: 4.4, d: 4.4, h: 2.8, wall: '#e0d0b8', roof: '#a85a2e', door: -0.4 }); flowerbox(s, 1.3, 2.5, 1.1); return s; },
];

// ---------- Grote smeltoven ----------
function furnace(s) {
  const b = '#a06a54', d = '#7a4a3c';
  s.box(4.2, 0.36, 4.2, 0, 0.12, 0, '#8f8b84', T.COBBLE).box(3.2, 3.2, 2.8, 0, 1.9, -0.3, b, T.BRICK).box(3.5, 0.3, 3.1, 0, 3.6, -0.3, d, T.BRICK, N).box(2.4, 2.4, 2.2, 0, 4.9, -0.3, b, T.BRICK).box(2.7, 0.28, 2.5, 0, 6.2, -0.3, d, T.BRICK, N).box(1.4, 5.6, 1.4, 0, 9, -0.3, shade(b, 0.94), T.BRICK, N).box(1.7, 0.36, 1.7, 0, 11.9, -0.3, d, T.BRICK, N).box(1, 0.1, 1, 0, 12.1, -0.3, '#ff7a1f', T.LAVA, { glow: 1.4, c: 0 });
  for (const y of [1.2, 2.8]) s.box(3.28, 0.16, 2.88, 0, y, -0.3, '#4a4a54', T.METAL, N);
  for (const y of [7.4, 9, 10.6]) s.box(1.48, 0.12, 1.48, 0, y, -0.3, '#4a4a54', T.METAL, N);
  // De mond, met een gietgoot
  s.box(1.6, 1.7, 0.16, 0, 1.2, 1.12, d, T.BRICK, N).box(1.2, 1.2, 0.18, 0, 1.06, 1.14, '#ff8a1f', T.LAVA, { glow: 1.7, c: 0 }).box(0.7, 0.5, 0.2, 0, 0.8, 1.15, '#ffd24a', T.PLAIN, { glow: 2, c: 0 });
  s.box(0.6, 0.3, 1.1, 0, 0.44, 1.6, '#5a5a62', T.STONE).box(0.36, 0.06, 1.1, 0, 0.6, 1.62, '#ffb03e', T.LAVA, { glow: 1.8, c: 0 });
  // Blaasbalg, steenkool en staven
  s.box(0.9, 0.5, 1.2, -1.95, 0.75, 0.2, '#7a3a2a', T.CLOTH, { r: [0, 0, 0.12], c: 1 }).box(1, 0.1, 1.3, -1.95, 1.06, 0.2, WOOD, T.PLANK, { c: 0, r: [0, 0, 0.2] }).box(0.2, 0.7, 0.2, -1.95, 0.35, 0.2, DARK, T.BARK, N);
  for (const [x, z, k] of [[1.75, 1.5, 0.7], [1.35, 1.75, 0.5], [1.9, 1.05, 0.5]]) s.box(k, k * 0.8, k, x, 0.24 + k * 0.4, z, '#26242c', T.STONE, { r: [0, k * 3, 0], c: k > 0.6 ? 1 : 0 });
  for (let i = 0; i < 6; i++) s.box(0.16, 0.12, 0.8, -1.7 + (i % 3) * 0.2, 0.36 + Math.floor(i / 3) * 0.13, 1.6, i % 2 ? '#c8d0d8' : '#e8bd4a', T.METAL, N);
  s.smoke.push([0, 12.4, -0.3], [0.2, 12.6, -0.3]);
  return s.light(0, 1.6, 2, '#ff7a2e', 26, 14, true).light(0, 12.8, -0.3, '#ff7a2e', 12, 10);
}

// ---------- Kapel ----------
/** Binnenmaten van de gebouwen waar je in kunt. */
export const ROOM = { kapel: { w: 5.8, d: 8.6, f: 0.3, h: 3.5 }, school: { w: 6, d: 7.4, f: 0.8, h: 3.5 } };
const GLASS = ['#ff7a6a', '#ffd86a', '#7ac8ff', '#9be87a', '#d08aff'];
function glass(s, side, at, y, z, w, h) {
  // Raam van gekleurd glas, in de opening van de muur
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) s.box(0.08, h / 4 - 0.03, w / 2 - 0.03, side * at, y - h / 2 + (j + 0.5) * (h / 4), z + (i - 0.5) * (w / 2), GLASS[(i * 3 + j * 2 + Math.round(z)) % 5 < 0 ? 0 : Math.abs(i * 3 + j * 2 + Math.round(z)) % 5], T.CRYSTAL, { c: 0, glow: 0.55 });
}
function chapel(s) {
  const { w, d, f, h } = ROOM.kapel, wall = '#ece6da', beam = '#6b4a34', roof = '#4a6a9a', z = d / 2;
  s.box(w + 0.6, f + 0.6, d + 0.6, 0, f / 2 - 0.3, 0, '#9a968e', T.COBBLE).box(w - 0.2, 0.04, d - 0.2, 0, f - 0.015, 0, '#b8b0a0', T.TILE, N).box(1.3, 0.03, d - 1.6, 0, f + 0.012, 0.5, '#a83a3a', T.CARPET, N);
  wallWith(s, 'x', z - 0.15, w, f, h, wall, [[0, 1.7, 0, 2.6]], beam);
  wallWith(s, 'x', -z + 0.15, w, f, h, wall, [], beam);
  for (const k of [-1, 1]) {
    wallWith(s, 'z', k * (w / 2 - 0.15), d - 0.6, f, h, wall, [[-2.2, 0.9, 1.1, 2.7], [0.2, 0.9, 1.1, 2.7], [2.6, 0.9, 1.1, 2.7]], beam);
    for (const q of [-2.2, 0.2, 2.6]) glass(s, k, w / 2 - 0.15, f + 1.9, q, 0.9, 1.6);
    // Steunberen, en de deur die open tegen de muur staat
    for (const q of [-z + 0.3, -1, 1.4, z - 0.3]) s.box(0.5, h * 0.8, 0.5, k * (w / 2 + 0.2), h * 0.4, q, '#a8a49c', T.BRICK);
    s.box(0.8, 2.5, 0.12, k * 1.32, f + 1.26, z + 0.1, '#7a3a2a', T.PLANK, N).box(0.8, 0.12, 0.16, k * 1.32, f + 0.6, z + 0.1, '#4a4a54', T.METAL, N).box(0.8, 0.12, 0.16, k * 1.32, f + 2, z + 0.1, '#4a4a54', T.METAL, N);
    // Banken
    for (const q of [-0.6, 0.8, 2.2]) s.box(1.5, 0.1, 0.5, k * 1.6, f + 0.46, q, LIGHT, T.PLANK, { c: 1 }).box(1.5, 0.6, 0.08, k * 1.6, f + 0.76, q + 0.26, WOOD, T.PLANK, { c: 1 }).box(0.1, 0.46, 0.46, k * 0.92, f + 0.23, q, DARK, T.BARK, N).box(0.1, 0.46, 0.46, k * 2.28, f + 0.23, q, DARK, T.BARK, N);
    // Kaarsen naast het altaar
    s.box(0.16, 1.3, 0.16, k * 1.9, f + 0.65, -z + 0.9, GOLD, T.METAL).box(0.44, 0.08, 0.44, k * 1.9, f + 1.3, -z + 0.9, GOLD, T.METAL, N);
    for (const q of [-0.12, 0.12]) s.box(0.09, 0.26, 0.09, k * 1.9 + q, f + 1.46, -z + 0.9, '#f4ecd8', T.PLAIN, N).box(0.07, 0.12, 0.07, k * 1.9 + q, f + 1.65, -z + 0.9, '#ffcf5a', T.PLAIN, { glow: 2.4, c: 0 });
    s.light(k * 1.8, f + 1.9, -z + 1.2, '#ffcf8a', 7, 7);
  }
  // Altaar met de zon van Duisterdal
  s.box(w - 0.4, 0.14, 1.9, 0, f + 0.05, -z + 1.2, '#a09a90', T.STONE, { c: 1 }).box(1.9, 0.9, 0.7, 0, f + 0.57, -z + 0.85, '#d8d2c4', T.STONE).box(2.1, 0.1, 0.86, 0, f + 1.06, -z + 0.85, '#f4ecd8', T.CLOTH, N).box(0.6, 0.5, 0.05, 0, f + 0.7, -z + 1.22, '#a83a3a', T.CARPET, N).box(0.5, 0.08, 0.36, 0, f + 1.15, -z + 0.85, '#6a3a7a', T.PLAIN, N);
  sun(s, 0, f + 2.4, -z + 0.34, 0.62, 0.7);
  s.box(w, 0.2, d, 0, f + h + 0.1, 0, '#8a6844', T.PLANK, { c: 1 });
  for (const q of [-2.8, 0, 2.8]) s.box(w - 0.5, 0.24, 0.24, 0, f + h - 0.1, q, beam, T.BARK, N);
  const n = roofOf(s, w, d, f + h + 0.2, roof, wall, T.PLAIN, beam), top = f + h + 0.2;
  // Klokkentoren boven de ingang
  const tz = z - 1.1, y = top + n * 0.4 - 1;
  s.box(2, 2.6, 2, 0, y + 0.2, tz, wall, T.PLAIN, N).box(2.3, 0.2, 2.3, 0, y + 1.5, tz, beam, T.BARK, N);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.3, 1.6, 0.3, a * 0.85, y + 2.4, tz + b * 0.85, wall, T.PLAIN, N);
  s.box(0.8, 0.7, 0.8, 0, y + 2.5, tz, GOLD, T.METAL, { c: 0, glow: 0.12 }).box(1, 0.18, 1, 0, y + 2.1, tz, GOLD, T.METAL, { c: 0, glow: 0.12 }).box(0.16, 0.3, 0.16, 0, y + 1.94, tz, '#8a6a2a', T.METAL, N).box(2, 0.16, 0.16, 0, y + 2.96, tz, DARK, T.BARK, N).box(2.3, 0.2, 2.3, 0, y + 3.3, tz, beam, T.BARK, N);
  for (let i = 0; i < 5; i++) s.box(2.5 - i * 0.5, 0.42, 2.5 - i * 0.5, 0, y + 3.6 + i * 0.42, tz, i % 2 ? shade(roof, 0.9) : roof, T.ROOF, N);
  sun(s, 0, y + 6.1, tz, 0.4, 1);
  sun(s, 0, f + h + 1, z + 0.5, 0.55, 0.5);
  s.box(3, 0.16, 1, 0, 0.08, z + 0.7, '#a09a90', T.STONE, N);
  return s.light(0, f + 2.9, 1, '#ffe0b0', 13, 11).light(0, f + 2.2, z + 0.9, '#ffc87a', 10, 9);
}
/** Gouden zon met stralen, plat tegen een muur. */
function sun(s, x, y, z, r, glow = 0.4) {
  s.box(r, r, 0.1, x, y, z, GOLD, T.METAL, { c: 0, glow }).box(r, r, 0.09, x, y, z, GOLD, T.METAL, { c: 0, glow, r: [0, 0, 0.785] });
  for (let i = 0; i < 8; i++) { const a = i * 0.785; s.box(0.1, r * 0.5, 0.07, x + Math.sin(a) * r * 1.02, y + Math.cos(a) * r * 1.02, z, '#ffd86a', T.METAL, { c: 0, glow, r: [0, 0, -a] }); }
}

// ---------- Uitkijktoren ----------
/** Maten: halve kern, midden van de trap, stijging per trede en hoogte van het dek. */
export const TOWER = { core: 1.5, ring: 2.2, rise: 0.36, w: 1.4, top: 12.6 };
const LAND = 0.36 * 7;
/** De trap gaat langs de vier zijden omhoog; geeft voor elke trede en elk bordes [x, z, hoogte, langs welke as]. */
export function towerSteps() {
  const { ring: r, rise } = TOWER, C = [[r, r], [-r, r], [-r, -r], [r, -r]], out = [];
  for (let side = 0; side < 5; side++) {
    const [ax, az] = C[side % 4], [bx, bz] = C[(side + 1) % 4], base = side * LAND;
    for (let i = 1; i <= 6; i++) { const k = (r - 1.5 + (i - 0.5) * 0.5) / (2 * r); out.push([ax + (bx - ax) * k, az + (bz - az) * k, base + i * rise, side % 2]); }
    out.push([bx, bz, base + LAND, 2]);
  }
  return out;
}
function tower(s) {
  const { core, ring, w, top } = TOWER, st = '#a8a49a', br = '#8f8b84', out = core + w;
  s.box(core * 2 + 0.5, 1, core * 2 + 0.5, 0, 0.1, 0, br, T.COBBLE, N).box(core * 2, top, core * 2, 0, top / 2, 0, st, T.BRICK);
  for (let i = 1; i < 5; i++) s.box(core * 2 + 0.12, 0.2, core * 2 + 0.12, 0, i * LAND, 0, br, T.BRICK, N);
  for (const [x, z, h, along] of towerSteps()) {
    const land = along === 2;
    if (h > top - 0.01) break;
    s.box(land ? w : along ? w : 0.52, 0.28, land ? w : along ? 0.52 : w, x, h - 0.14, z, land ? '#a8783e' : '#96692f', T.PLANK, { c: 1 });
    // Leuning aan de buitenkant, met een balk eronder tegen de muur
    const sx = Math.sign(x), sz = Math.sign(z), o = out - 0.06;
    if (land) { s.box(0.12, 1, w, sx * o, h + 0.5, z, DARK, T.PLANK, { c: 1 }).box(w, 1, 0.12, x, h + 0.5, sz * o, DARK, T.PLANK, { c: 1 }).box(0.16, h, 0.16, sx * (o - 0.06), h / 2, sz * (o - 0.06), DARK, T.BARK); }
    else if (along) s.box(0.1, 1, 0.52, sx * o, h + 0.5, z, WOOD, T.PLANK, { c: 1 }); else s.box(0.52, 1, 0.1, x, h + 0.5, sz * o, WOOD, T.PLANK, { c: 1 });
  }
  // Dek: overal behalve boven de laatste trap
  const deck = '#a8783e', at = ring, y = top - 0.14;
  s.box(core * 2 + 0.02, 0.29, core * 2 + 0.02, 0, y, 0, deck, T.PLANK, { c: 1 });
  s.box(w, 0.28, core * 2, -at, y, 0, deck, T.PLANK, { c: 1 }).box(w, 0.28, core * 2, at, y, 0, deck, T.PLANK, { c: 1 }).box(core * 2, 0.28, w, 0, y, -at, deck, T.PLANK, { c: 1 });
  for (const [x, z] of [[-1, 1], [-1, -1], [1, -1], [1, 1]]) s.box(w, 0.28, w, x * at, y, z * at, deck, T.PLANK, { c: 1 });
  // Borstwering; aan de kant van het land is een plank om vanaf te springen
  const o = out - 0.1, wall = (x, z, a, b) => s.box(a, 1, b, x, top + 0.5, z, st, T.BRICK, { c: 1 }).box(a + 0.08, 0.14, b + 0.08, x, top + 1.05, z, br, T.STONE, N);
  wall(-o, 0, 0.2, out * 2); wall(o, 0, 0.2, out * 2); wall(-out / 2 - 0.3, -o, out - 0.6, 0.2); wall(out / 2 + 0.3, -o, out - 0.6, 0.2);
  wall(-ring, o, w, 0.2); wall(ring, o, w, 0.2);
  s.box(3, 1, 0.12, 0, top + 0.5, core + 0.02, DARK, T.PLANK, { c: 1 });
  s.box(1, 0.12, 2, 0, top - 0.02, -out - 0.8, '#c08a48', T.PLANK, { c: 1 }).box(0.16, 0.16, 1.4, 0, top - 0.4, -out - 0.3, DARK, T.BARK, { c: 0, r: [0.5, 0, 0] });
  // Dak op vier palen, met een vlag
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.24, 2.9, 0.24, a * 1.3, top + 1.45, b * 1.3, DARK, T.BARK);
  for (let i = 0; i < 7; i++) s.box(5.6 - i * 0.78, 0.42, 5.6 - i * 0.78, 0, top + 3 + i * 0.42, 0, i % 2 ? '#8a3a2a' : '#a8442e', T.ROOF, N);
  s.box(0.12, 2.2, 0.12, 0, top + 6.6, 0, DARK, T.BARK, N).box(1.3, 0.7, 0.05, 0.7, top + 7.2, 0, '#3f6fa8', T.CLOTH, { c: 0, sway: 0.4 }).box(0.36, 0.36, 0.06, 0.6, top + 7.2, 0, '#ffd86a', T.CLOTH, { c: 0, sway: 0.4 });
  s.box(0.5, 0.6, 0.5, 0, top + 2.4, 0, '#ffcf6a', T.WINDOW, { fit: true, glow: 1.2, c: 0 }).box(0.6, 0.1, 0.6, 0, top + 2.74, 0, '#4a4a54', T.METAL, N);
  // Verrekijker
  s.box(0.1, 1.1, 0.1, -2.1, top + 0.55, -1.9, DARK, T.METAL).box(0.2, 0.2, 0.9, -2.2, top + 1.3, -2, GOLD, T.METAL, { c: 0, r: [-0.12, 0.8, 0] }).box(0.28, 0.28, 0.2, -2.5, top + 1.34, -2.3, '#6a4a20', T.METAL, { c: 0, r: [-0.12, 0.8, 0] });
  s.box(1.5, 0.1, 0.9, ring, 0.05, ring + 1.1, '#a09a90', T.STONE, N);
  return s.light(0, top + 2, 0, '#ffcf7a', 24, 20).lamp(3.6, 3.4, 1);
}

// ---------- Bibliotheek ----------
function shelf(s, along, at, from, to, dir, f) {
  // Boekenkast tegen een muur: dir wijst de kamer in
  const L = to - from, m = (from + to) / 2, put = (len, h, dep, a, y, off, c, t, o) => (along === 'z' ? s.box(dep, h, len, at + dir * off, f + y, a, c, t, o) : s.box(len, h, dep, a, f + y, at + dir * off, c, t, o));
  put(L, 2.7, 0.42, m, 1.35, 0, '#6b4526', T.PLANK);
  put(L + 0.1, 0.1, 0.5, m, 2.74, 0.02, DARK, T.PLANK, N);
  for (let j = 0; j < 5; j++) {
    const y = 0.14 + j * 0.52;
    put(L - 0.12, 0.44, 0.06, m, y + 0.24, 0.2, '#2a1a12', T.PLAIN, N);
    put(L - 0.06, 0.05, 0.16, m, y, 0.24, DARK, T.PLANK, N);
    for (let a = from + 0.16; a < to - 0.12;) { const b = 0.07 + s.rng() * 0.07, h = 0.28 + s.rng() * 0.12; if (s.rng() < 0.92) put(b, h, 0.14, a + b / 2, y + 0.03 + h / 2, 0.24, pick(BOOKS, s.rng), T.PLAIN, N); a += b + 0.014; }
  }
}
function library(s) {
  const { w, d, f, h } = ROOM.school, wall = '#d8cce0', beam = '#4a3a5a', roof = '#6a4a9a', z = d / 2, sill = [1.1, 2.4];
  s.box(w + 0.5, f + 0.6, d + 0.5, 0, f / 2 - 0.3, 0, '#8f8b94', T.COBBLE).box(w - 0.2, 0.04, d - 0.2, 0, f - 0.015, 0, '#9a6c3c', T.PLANK, N).box(3, 0.03, 3.6, 0, f + 0.012, 0.8, '#3f4a8a', T.CARPET, N).box(2.7, 0.04, 3.3, 0, f + 0.012, 0.8, '#5a6ab0', T.CARPET, N);
  wallWith(s, 'x', z - 0.15, w, f, h, wall, [[-2, 1, ...sill], [0, 1.6, 0, 2.5], [2, 1, ...sill]], beam);
  wallWith(s, 'x', -z + 0.15, w, f, h, wall, [[0, 1.2, 1.7, 2.8]], beam);
  for (const k of [-1, 1]) {
    wallWith(s, 'z', k * (w / 2 - 0.15), d - 0.6, f, h, wall, [], beam);
    shelf(s, 'z', k * (w / 2 - 0.52), -z + 0.5, 2.4, -k, f);
    for (const q of [-z, z]) s.box(0.4, h, 0.4, k * (w / 2 - 0.05), f + h / 2, q * 0.99, beam, T.BARK, N);
    // Zuilen naast de deur
    s.box(0.4, f + 2.9, 0.4, k * 1.25, f / 2 + 1.45, z + 0.6, '#f0ece4', T.STONE).box(0.56, 0.5, 0.56, k * 1.25, 0.25, z + 0.6, '#d8d4cc', T.STONE, N).box(0.56, 0.2, 0.56, k * 1.25, f + 2.9, z + 0.6, '#d8d4cc', T.STONE, N);
  }
  shelf(s, 'x', -z + 0.52, -2.3, -0.75, 1, f);
  shelf(s, 'x', -z + 0.52, 0.75, 2.3, 1, f);
  // Bureau van Juf Roza, met een open boek en een kaars
  s.box(1.9, 0.1, 0.8, 0, f + 0.84, -1.3, LIGHT, T.PLANK, { c: 1 }).box(1.7, 0.78, 0.1, 0, f + 0.4, -1, WOOD, T.PLANK, { c: 1 }).box(0.12, 0.8, 0.7, -0.85, f + 0.4, -1.3, WOOD, T.PLANK, N).box(0.12, 0.8, 0.7, 0.85, f + 0.4, -1.3, WOOD, T.PLANK, N);
  for (const k of [-1, 1]) s.box(0.3, 0.05, 0.4, k * 0.15, f + 0.93, -1.3, '#f8f0dc', T.PLAIN, { c: 0, r: [0, 0, k * 0.12] });
  s.box(0.1, 0.24, 0.1, 0.66, f + 1.01, -1.4, '#f4ecd8', T.PLAIN, N).box(0.07, 0.1, 0.07, 0.66, f + 1.19, -1.4, '#ffcf5a', T.PLAIN, { glow: 2.4, c: 0 });
  for (const [i, c] of [[0, '#a83a2e'], [1, '#2f5a8a'], [2, '#c9943a']]) s.box(0.34, 0.08, 0.26, -0.62, f + 0.93 + i * 0.08, -1.3, c, T.PLAIN, { c: 0, r: [0, i * 0.3, 0] });
  // Leestafel, wereldbol en ladder
  s.box(0.5, 0.5, 0.5, -1.55, f + 0.25, 2.9, WOOD, T.PLANK).box(0.1, 0.4, 0.1, -1.55, f + 0.7, 2.9, GOLD, T.METAL, N).box(0.46, 0.46, 0.46, -1.55, f + 1.02, 2.9, '#4f9ad0', T.PLAIN, { c: 0, r: [0.3, 0.4, 0] }).box(0.48, 0.2, 0.3, -1.55, f + 1.06, 2.94, '#6ab04a', T.PLAIN, { c: 0, r: [0.3, 0.4, 0] });
  for (const k of [-0.2, 0.2]) s.box(0.06, 2.9, 0.06, 1.95, f + 1.4, 0.6 + k, LIGHT, T.PLANK, { c: 0, r: [0, 0, -0.16] });
  for (let i = 0; i < 6; i++) s.box(0.06, 0.05, 0.4, 1.78 + i * 0.068, f + 0.4 + i * 0.44, 0.6, LIGHT, T.PLANK, N);
  s.box(1.1, 0.1, 0.44, 1.35, f + 0.46, 2.95, LIGHT, T.PLANK, { c: 1 }).box(0.9, 0.44, 0.3, 1.35, f + 0.22, 2.95, DARK, T.BARK, N);
  s.box(w, 0.2, d, 0, f + h + 0.1, 0, '#8a6844', T.PLANK, { c: 1 });
  for (const q of [-2.2, 1]) s.box(w - 0.5, 0.24, 0.24, 0, f + h - 0.1, q, beam, T.BARK, N);
  const n = roofOf(s, w, d, f + h + 0.2, roof, wall, T.PLAIN, beam);
  s.box(3, 0.24, 1.3, 0, f + 3.1, z + 0.5, '#e8e4dc', T.STONE, N);
  for (let i = 0; i < 3; i++) s.box(2.6 - i * 0.8, 0.24, 1, 0, f + 3.3 + i * 0.24, z + 0.45, '#e0dcd4', T.STONE, N);
  // Het open boek op de gevel, en een uil op het dak
  for (const k of [-1, 1]) s.box(0.62, 0.8, 0.08, k * 0.32, f + h + 1.15, z + 0.54, '#f8f0dc', T.PLAIN, { c: 0, glow: 0.25, r: [0, k * -0.25, 0] }).box(0.44, 0.05, 0.1, k * 0.34, f + h + 1.35, z + 0.57, '#6a5a7a', T.PLAIN, { c: 0, r: [0, k * -0.25, 0] }).box(0.44, 0.05, 0.1, k * 0.34, f + h + 1.15, z + 0.57, '#6a5a7a', T.PLAIN, { c: 0, r: [0, k * -0.25, 0] });
  const y = f + h + 0.3 + n * 0.4;
  s.box(0.6, 0.8, 0.5, 0, y + 0.4, z - 0.2, '#8a6a4a', T.FUR, N).box(0.66, 0.44, 0.54, 0, y + 0.94, z - 0.2, '#a8825a', T.FUR, N);
  for (const k of [-1, 1]) s.box(0.2, 0.2, 0.06, k * 0.16, y + 0.96, z + 0.09, '#ffd23e', T.PLAIN, { c: 0, glow: 0.8 }).box(0.08, 0.08, 0.07, k * 0.16, y + 0.96, z + 0.1, '#1a1210', T.PLAIN, N).box(0.12, 0.2, 0.12, k * 0.26, y + 1.22, z - 0.2, '#8a6a4a', T.FUR, N);
  s.box(2.1, 0.4, 0.8, 0, 0.2, z + 0.62, '#a09a90', T.STONE, { c: 1 }).box(2.8, 0.12, 0.7, 0, 0.06, z + 1.3, '#a09a90', T.STONE, N);
  return s.light(0, f + 2.7, 0.8, '#ffd8a0', 14, 11).light(0.6, f + 1.6, -1.3, '#ffcf8a', 6, 6).light(0, f + 2.4, z + 1.1, '#ffc87a', 10, 9);
}

// ---------- Stadsmuur ----------
const WALL = 36, STEEN = '#aeb2b8', DONKER = '#8c9098';
/** Hoeken van de vier torens; geen ervan staat iets in de weg. */
export const KEEPS = [45, 126, 222, 298].map((d) => (d * Math.PI) / 180);
/** Een kwart van de muur, van poort tot poort. Hier zijn x en z gewoon de plaats in het dorp. */
const quarter = (n) => (s) => {
  const from = n * (Math.PI / 2) + 0.142, to = (n + 1) * (Math.PI / 2) - 0.142, steps = 20;
  const at = (a, len, h, dep, y, c, t, o = {}, r = WALL) => s.box(len, h, dep, Math.sin(a) * r, y, Math.cos(a) * r, c, t, { r: [0, a, 0], ...o });
  for (let i = 0; i < steps; i++) {
    const a = from + ((to - from) * (i + 0.5)) / steps, c = s.rng() < 0.3 ? shade(STEEN, 0.93) : STEEN;
    at(a, 2.42, 4.6, 1.3, 2.3, c, T.BRICK);
    at(a, 2.46, 0.8, 1.6, 0.4, DONKER, T.COBBLE, N);
    at(a, 2.46, 0.2, 1.6, 4.5, DONKER, T.STONE, N);
    for (const k of [-0.6, 0.6]) { const b = a + k / WALL; at(b, 0.7, 0.7, 0.4, 4.95, c, T.BRICK, N, WALL + 0.5); at(b, 0.7, 0.4, 0.4, 4.8, c, T.BRICK, N, WALL - 0.5); }
    if (i % 5 === 2) { at(a, 0.8, 1.7, 0.05, 3.3, ['#3f6fa8', '#a8442e'][(i / 5 + n) & 1], T.CLOTH, N, WALL - 0.7); at(a, 0.36, 0.5, 0.06, 3.4, '#ffd86a', T.CLOTH, N, WALL - 0.71); }
  }
  // Toren
  const a = KEEPS[n];
  at(a, 3.6, 7.6, 3.6, 3.8, STEEN, T.BRICK);
  at(a, 3.9, 0.9, 3.9, 0.45, DONKER, T.COBBLE, N);
  at(a, 4.1, 0.4, 4.1, 7.6, DONKER, T.STONE, N);
  for (let i = 0; i < 6; i++) at(a, 4.2 - i * 0.7, 0.5, 4.2 - i * 0.7, 8.6 + i * 0.5, i % 2 ? '#3a5a8a' : '#3f6fa8', T.ROOF, N);
  for (const [u, v] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) s.box(0.4, 0.9, 0.4, Math.sin(a) * (WALL + v) + Math.cos(a) * u, 8, Math.cos(a) * (WALL + v) - Math.sin(a) * u, STEEN, T.BRICK, { c: 0, r: [0, a, 0] });
  at(a, 0.7, 1.1, 0.1, 5.4, '#ffffff', T.WINDOW, { c: 0, fit: true, glow: 0.4 }, WALL - 1.82);
  s.box(0.1, 1.8, 0.1, Math.sin(a) * WALL, 12.2, Math.cos(a) * WALL, DARK, T.BARK, N).box(1, 0.55, 0.05, Math.sin(a) * WALL + 0.55, 12.7, Math.cos(a) * WALL, '#ffd23e', T.CLOTH, { c: 0, sway: 0.4 });
  s.light(Math.sin(a) * 33.4, 4, Math.cos(a) * 33.4, '#ffc87a', 10, 10);
  // De poort aan het begin van dit kwart: steen om de houten torens, en een boog
  const [gx, gz, f] = [[0, WALL, 0], [WALL, 0, 1], [0, -WALL, 0], [-WALL, 0, 1]][n];
  for (const k of [-4.2, 4.2]) { const x = gx + (f ? 0 : k), z = gz + (f ? k : 0); s.box(2.5, 6.8, 2.5, x, 3.4, z, STEEN, T.BRICK).box(2.7, 1.1, 2.7, x, 0.55, z, DONKER, T.COBBLE, N).box(2.76, 0.3, 2.76, x, 6.8, z, DONKER, T.STONE, N); }
  s.box(f ? 0.9 : 6, 1.1, f ? 6 : 0.9, gx, 5.45, gz, STEEN, T.BRICK, N).box(f ? 1 : 6, 0.2, f ? 6 : 1, gx, 6.05, gz, DONKER, T.STONE, N);
  return s;
};

// ---------- Versiering als het dorp een nieuwe naam krijgt ----------
const TINTS = ['#ff5a5a', '#ffd23e', '#5fb8ff', '#7ae86a', '#ff9ad0', '#ffffff'];
/** Slinger met vlaggetjes van a naar b, hangend in het midden. */
function bunting(s, x0, y0, z0, x1, y1, z1, sag = 0.7) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(4, Math.round(L / 0.62)), a = Math.atan2(x1 - x0, z1 - z0), at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * sag, z0 + (z1 - z0) * k];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n), c = TINTS[i % TINTS.length];
    s.box(0.03, 0.03, L / n + 0.03, x, y, z, '#e8e0d0', T.PLAIN, { c: 0, r: [0, a, 0] }).box(0.03, 0.2, 0.3, x, y - 0.12, z, c, T.CLOTH, { c: 0, sway: 0.3, r: [0, a, 0] }).box(0.03, 0.14, 0.14, x, y - 0.28, z, c, T.CLOTH, { c: 0, sway: 0.4, r: [0, a, 0] });
  }
}
/** Palen waar de slingers aan hangen, rond het plein. */
const MASTS = [[5.6, 5.6], [-5.9, 5.9], [-5.6, -5.6], [5.4, -6.6]];
const DECOR = [
  null,
  // Dorp: bloembakken en bankjes rond de fontein
  (s) => {
    for (const [x, z] of [[4.2, 3.1], [-3.6, 4], [-4.2, -3.1], [3.6, -4]]) { s.box(0.9, 0.5, 0.9, x, 0.25, z, '#8a5a30', T.PLANK).box(0.76, 0.06, 0.76, x, 0.5, z, '#5a3f28', T.DIRT, N); for (let i = 0; i < 4; i++) s.crosses.push([0.62, 0.6, x + ((i % 2) - 0.5) * 0.36, 0.5, z + (i > 1 ? 0.18 : -0.18), '#ffffff', [T.POPPY, T.DAISY, T.BELL][i % 3], 0.4]); }
    return s;
  },
  // Groot dorp: slingers over het plein
  (s) => {
    for (const [x, z] of MASTS) s.box(0.16, 4.6, 0.16, x, 2.3, z, DARK, T.BARK).box(0.3, 0.3, 0.3, x, 4.7, z, GOLD, T.METAL, { c: 0, glow: 0.2 });
    MASTS.forEach(([x, z], i) => { const [u, v] = MASTS[(i + 1) % 4]; bunting(s, x, 4.5, z, u, 4.5, v, 0.8); });
    return s;
  },
  // Stadje: vaandels langs de straten
  (s) => {
    for (const [x, z, c] of [[13, -3.4, 0], [23, -3.4, 1], [13.6, 3.5, 1], [23, 3.5, 0], [-12, -3.5, 1], [-24, -3.5, 0], [-12, 3.5, 0], [3.5, 13.4, 1], [3.5, 23.6, 0], [-3.5, 13.4, 0], [-3.5, 23.6, 1]]) s.box(0.16, 3.8, 0.16, x, 1.9, z, DARK, T.BARK).box(0.2, 0.2, 0.2, x, 3.86, z, GOLD, T.METAL, { c: 0, glow: 0.2 }).banner(x + 0.5, z, 3.7, ['#3f6fa8', '#a8442e'][c], 0.7, 1.7);
    return s;
  },
  // Stad: gouden randen op het plein
  (s) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; s.box(0.7, 0.05, 0.34, Math.sin(a) * 4.7, 0.03, Math.cos(a) * 4.7, GOLD, T.METAL, { c: 0, glow: 0.12, r: [0, a, 0] }); } return s; },
];

/**
 * Per bouwwerk de stukken waaruit het bestaat: [ontwerp, x, z, kwartslag, breedte, diepte, hoogte, van deel, tot deel].
 * Een stuk groeit tussen `van` en `tot`; breedte en diepte zijn ook de plek waar geen gras staat.
 */
export const PIECES = {
  tuin: [[garden, 10, 13.4, 3, 8.2, 7.6, 3.2, 0, 4]],
  markt: [[stall('fruit', '#c23a2e'), 8.4, -7.6, 0, 4, 2.9, 3, 0, 1.4], [stall('stof', '#3f7ab0'), -8.2, -7.4, 0, 4, 2.9, 3, 1, 2.6], [stall('potten', '#5a9a5a'), 8.6, 7.6, 2, 4, 2.9, 3, 2, 4]],
  huizen: [[homes[0], -29.5, -9.3, 0, 5.8, 5.8, 6, 0, 2], [homes[1], 8.7, 30.6, 3, 4.8, 4.8, 5.6, 2, 4]],
  oven: [[furnace, 16.4, -17.5, 0, 4.4, 4.4, 12, 0, 4]],
  kapel: [[chapel, -21.6, -19.7, 1, 6.6, 9.2, 10, 0, 4]],
  toren: [[tower, -14.6, 24.4, 2, 5.8, 5.8, 16, 0, 4]],
  school: [[library, 7.6, -28.7, 0, 6.6, 8, 7.5, 0, 4]],
  muur: [0, 1, 2, 3].map((n) => [quarter(n), 0, 0, 0, 0, 0, 13, n, n + 1]),
  beeld: [[firstHero, 0, 0, 0, 1.8, 1.8, 5.2, 0, 4]],
};
export { DECOR };
