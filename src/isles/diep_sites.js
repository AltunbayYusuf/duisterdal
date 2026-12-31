// Bouwwerken van het Verdronken Rijk. Wat beweegt, staat in world/deepwork.js en komt hier in `moving`. Alles kijkt naar +z.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { rand } from '../core/util.js';
import { bar, oct } from './zout_sites.js';

const { abs, cos, sin, PI } = Math, free = { c: 0 }, glow = (g, o) => ({ glow: g, c: 0, ...o });
const GOLD = '#e8b84a', BRASS = '#c88a4a', PATINA = '#4a9a86', CREAM = '#f4ead4', DARK = '#3a3444', LAMP = '#ffd98a', STONE = '#9ab0bc', WOOD = '#a87a4a', RED = '#e8404a', BLUE = '#3a7ac8', WHITE = '#f4f8fa';
const CORAL = ['#ff6a8a', '#ff9a4a', '#b46af0', '#ffd04a', '#4ad0c0', '#ff8ad0'], CO = [1, 0, -1, 0], SI = [0, 1, 0, -1];
/** Een lijst blokken, over q kwarten gedraaid en op (x, z) gezet. */
export function turned(s, q, x, z, list) {
  for (const [w, h, d, a, y, b, c, t, o] of list) s.box(q % 2 ? d : w, h, q % 2 ? w : d, x + a * CO[q] + b * SI[q], y, z - a * SI[q] + b * CO[q], c, t, o);
  return s;
}
const win = (w, h, x, y, z, c = LAMP) => [[w, h, 0.12, x, y, z, c, T.WINDOW, glow(0.9, { fit: true })], [w + 0.3, 0.14, 0.3, x, y - h / 2 - 0.05, z + 0.04, CREAM, T.BLOCK, free]];
/** Een stadshuis met een trapgevel. De lampen branden nog, en niemand weet hoe dat kan. */
export function huis(s, q, x, z, w, d, h, { wall = '#b0563c', roof = '#7a4a3a', door = '#2f6a8a' } = {}) {
  const F = d / 2, n = Math.floor(w / 1.1), p = [[w, h, d, 0, h / 2, 0, wall, T.BRICK], [w + 0.2, 0.5, d + 0.2, 0, 0.2, 0, STONE, T.BLOCK, free], [1.1, 2, 0.14, 0, 1, F + 0.03, door, T.PLANK, free], [1.5, 0.2, 0.2, 0, 2.1, F + 0.05, CREAM, T.BLOCK, free], [0.12, 0.12, 0.12, 0.36, 1, F + 0.13, GOLD, T.METAL, free]];
  for (let i = 0; i < n; i++) p.push([w + 0.5 - i * 1.1, 0.64, d - 0.3, 0, h + 0.28 + i * 0.62, -0.25, i % 2 ? roof : shade(roof, 0.9), T.ROOF, i ? free : undefined], [w - i * 1.1, 0.62, 0.5, 0, h + 0.3 + i * 0.62, F - 0.2, wall, T.BRICK, free], [w - i * 1.1 + 0.24, 0.14, 0.66, 0, h + 0.66 + i * 0.62, F - 0.2, CREAM, T.BLOCK, free]);
  for (let y = 3.4; y < h - 0.6; y += 2) for (const k of w > 3 ? [-1, 1] : [0]) p.push(...win(0.8, 1.1, k * w * 0.26, y, F + 0.03));
  if (w > 3.4) for (const k of [-1, 1]) p.push(...win(0.7, 1, k * w * 0.36, 1.4, F + 0.03));
  p.push([0.6, 0.6, 0.12, 0, h + 0.9, F + 0.08, LAMP, T.PLAIN, glow(0.8, { r: [0, 0, PI / 4] })]);
  // Zeepokken en een plukje koraal: het huis staat hier al even
  for (let i = 0; i < 5; i++) { const c = CORAL[Math.floor(s.rng() * 6)], a = rand(-w / 2, w / 2, s.rng), k = rand(0.2, 0.45, s.rng); p.push([k, k, k, a, rand(0.3, h, s.rng), F + 0.02, c, T.GILL, { r: [0.4, 0.5, 0.2], c: 0 }]); }
  return turned(s, q, x, z, p);
}
/** Dingen in een kring. */
const ring = (s, type, n, R, a0 = 0, k = 1) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 2 * PI + rand(-0.16, 0.16, s.rng); s.put(type, sin(a) * R, cos(a) * R, { s: k * rand(0.85, 1.2, s.rng) }); } return s; };
/** Een grote koraalboom om onderdoor te lopen. */
function reef(s, x, z, k, c, c2 = CORAL[(CORAL.indexOf(c) + 2) % 6]) {
  s.box(1.3 * k, 2.4 * k, 1.3 * k, x, 1.1 * k, z, shade(c, 0.76), T.ROCK, { r: [0, x, 0] });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + x, d = 1.6 * k, y = 3.1 * k + (i % 2) * 0.8 * k;
    bar(s, [x + sin(a) * 0.3, 1.8 * k, z + cos(a) * 0.3], [x + sin(a) * d, y, z + cos(a) * d], 0.5 * k, c, T.ROCK); bar(s, [x + sin(a) * d, y - 0.2, z + cos(a) * d], [x + sin(a + 0.4) * d * 1.5, y + 1.3 * k, z + cos(a + 0.4) * d * 1.5], 0.3 * k, shade(c, 1.12), T.ROCK); bar(s, [x + sin(a) * d, y - 0.2, z + cos(a) * d], [x + sin(a - 0.3) * d * 1.2, y + 1.6 * k, z + cos(a - 0.3) * d * 1.2], 0.26 * k, shade(c, 1.12), T.ROCK);
    s.box(0.44 * k, 0.3 * k, 0.44 * k, x + sin(a + 0.4) * d * 1.5, y + 1.4 * k, z + cos(a + 0.4) * d * 1.5, c2, T.PLAIN, glow(0.5)).box(0.38 * k, 0.28 * k, 0.38 * k, x + sin(a - 0.3) * d * 1.2, y + 1.7 * k, z + cos(a - 0.3) * d * 1.2, '#fff0e0', T.PLAIN, glow(0.5));
  }
  return s;
}
const plate = (s, x, z, y, r = 0) => s.box(0.14, y, 0.14, x, y / 2, z, '#8a94a8', T.METAL, free).box(1, 1, 0.1, x, y, z + 0.04, '#ffd400', T.PLAIN, { r: [0, r, 0], c: 0, glow: 0.35 }).box(0.72, 0.5, 0.05, x, y + 0.06, z + 0.11, WHITE, T.PLAIN, glow(0.4)).box(0.1, 0.34, 0.03, x - 0.18, y + 0.06, z + 0.15, '#1c1826', T.PLAIN, free).box(0.24, 0.07, 0.03, x + 0.12, y + 0.2, z + 0.15, '#1c1826', T.PLAIN, free).box(0.24, 0.07, 0.03, x + 0.12, y - 0.08, z + 0.15, '#1c1826', T.PLAIN, free).box(0.07, 0.3, 0.03, x + 0.12, y + 0.06, z + 0.15, '#1c1826', T.PLAIN, { r: [0, 0, -0.6], c: 0 });
/** Een parasol met banen. */
const shadow = (s, x, z, c, y = 2.3) => { s.box(0.1, y, 0.1, x, y / 2, z, '#c8d0d8', T.METAL); for (let i = 0; i < 3; i++) for (let q = 0; q < 2; q++) s.box(2.5 - i * 0.8, 0.14, 2.5 - i * 0.8, x, y + i * 0.17, z, (i + q) % 2 ? WHITE : c, T.CLOTH, { r: [0, (q * PI) / 4 + 0.2, 0], c: 0 }); return s; };
/** Een houten kruk, een tafeltje of een krat. */
const table = (s, x, z, c = WOOD) => s.box(1.3, 0.1, 1.3, x, 0.86, z, c, T.PLANK).box(0.16, 0.8, 0.16, x, 0.42, z, DARK, T.BARK, free).box(0.5, 0.46, 0.5, x + 1.2, 0.23, z, c, T.PLANK).box(0.5, 0.46, 0.5, x - 1.2, 0.23, z + 0.1, c, T.PLANK);

export const SITES = {
  /** Halte Dijk: een steiger met een bushokje, midden in zee. */
  halte(s) {
    for (let i = 0; i < 20; i++) s.box(5, 0.24, 0.94, 0, 0.42, -9 + i, i % 2 ? WOOD : '#987042', T.PLANK, free);
    s.box(5, 0.24, 20, 0, 0.4, 0.5, WOOD, T.PLANK);
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) s.box(0.34, 15, 0.34, k * 2.4, -6.6, -8.8 + i * 4.4, '#6a4a30', T.BARK, free).box(0.5, 0.2, 0.5, k * 2.4, 0.95, -8.8 + i * 4.4, '#e8e4d8', T.PLANK, free);
    for (let i = 0; i < 4; i++) s.box(0.16, 0.9, 0.16, 2.3, 0.9, -7 + i * 4.4, '#6a4a30', T.BARK).box(0.1, 0.12, 4.4, 2.3, 1.2, -4.8 + i * 4.4 - 0.1, '#e8e4d8', T.PLANK, free);
    // Het hokje: glas aan drie kanten, een bank, en iemand heeft er zijn koffer laten staan
    s.box(0.12, 2.3, 4.4, 2.1, 1.7, -4, '#bfeaf4', T.CLEAR, { leaf: true, c: 1 }); for (const k of [-1, 1]) s.box(1.7, 2.3, 0.12, 1.3, 1.7, -4 + k * 2.2, '#bfeaf4', T.CLEAR, { leaf: true, c: 1 }).box(0.14, 2.4, 0.14, 0.5, 1.7, -4 + k * 2.2, '#5a6478', T.METAL);
    s.box(2.2, 0.16, 5, 1.2, 2.96, -4, '#ffd400', T.METAL, free).box(0.6, 0.1, 3.4, 1.6, 1, -4, WOOD, T.PLANK).box(0.5, 0.5, 0.1, 1.6, 0.74, -5.2, DARK, T.METAL, free).box(0.5, 0.5, 0.1, 1.6, 0.74, -2.8, DARK, T.METAL, free);
    s.box(0.5, 0.6, 0.9, 1.6, 1.36, -4.9, '#8a4a2a', T.CLOTH, free).box(0.1, 0.1, 0.4, 1.6, 1.7, -4.9, '#4a2a1a', T.CLOTH, free);
    plate(s, -1.9, -4.4, 3.1); s.moving.push({ kind: 'haltebord', x: -1.9, y: 0.5, z: -4.4, stop: 0 });
    return s.lamp(1.9, 5.4).put('ton', 1.8, 3.4, { y: 0.54 }).put('krat', 1.7, 2.4, { y: 0.54 });
  },
  /** De Markt: trapgevels rond een fontein die lucht spuit in plaats van water. */
  markt(s) {
    oct(s, 6.4, 0.18, 0, STONE, T.SLAB, free); oct(s, 2.9, 0.7, 0, '#8aa0b0', T.BLOCK); oct(s, 2.4, 0.1, 0.66, '#c8f4ff', T.WATER, glow(0.5)); oct(s, 1, 1.9, 0, STONE, T.BLOCK);
    // Keizer Octaaf in steen, met een kroon en acht armen
    s.box(1.5, 1.4, 1.4, 0, 3.2, 0, '#b8c8d0', T.BLOCK).box(1.1, 0.5, 1, 0, 4.1, 0, '#b8c8d0', T.BLOCK, free).box(1.2, 0.3, 1.1, 0, 4.4, 0, GOLD, T.METAL, free); for (const k of [-1, 0, 1]) s.box(0.24, 0.4, 0.24, k * 0.42, 4.7, 0.3, GOLD, T.METAL, free); for (const k of [-1, 1]) s.box(0.3, 0.4, 0.1, k * 0.36, 3.4, 0.72, DARK, T.PLAIN, free);
    for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + 0.39; bar(s, [sin(a) * 0.6, 2.6, cos(a) * 0.6], [sin(a) * 1.8, 2.2 + (i % 2) * 0.7, cos(a) * 1.8], 0.42, '#a8bac4', T.BLOCK); bar(s, [sin(a) * 1.8, 2.1 + (i % 2) * 0.7, cos(a) * 1.8], [sin(a) * 2.1, 3 + (i % 2) * 0.7, cos(a) * 2.1], 0.28, '#a8bac4', T.BLOCK); }
    s.moving.push({ kind: 'bellen', x: 0, y: 4.6, z: 0, r: 0.5, h: 6 });
    const H = ['#b0563c', '#d8a04a', '#8ab8c8', '#6aa08a', '#e0d8c8', '#c87a5a'], R = ['#7a4a3a', '#4a5a6a', '#6a4a5a'];
    for (const k of [-1, 1]) [[-10.6, 4.6, 5.6], [-5.8, 4.4, 7.2], [-1.3, 4, 5.2], [10.6, 5, 6.4]].forEach(([z, w, h], i) => huis(s, k < 0 ? 1 : 3, k * 11.6, z, w, 4.2, h, { wall: H[(i + (k > 0 ? 3 : 0)) % 6], roof: R[i % 3], door: ['#2f6a8a', '#8a3a3a', '#3a7a4a'][(i + k + 3) % 3] }));
    // Drie kramen. De middelste verkoopt verse lucht, per potje.
    [[-5.4, -8, RED], [5.4, -8.4, BLUE], [-5.6, 10, '#3a9a6a']].forEach(([x, z, c], j) => {
      s.box(3, 0.9, 1.3, x, 0.45, z, WOOD, T.PLANK); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.12, 2.6, 0.12, x + a * 1.5, 1.3, z + b * 0.9, DARK, T.BARK, free); for (let i = 0; i < 6; i++) s.box(0.56, 0.12, 2.4, x - 1.4 + i * 0.56, 2.64, z, i % 2 ? WHITE : c, T.CLOTH, { r: [0.14, 0, 0], c: 0 });
      for (let i = 0; i < 5; i++) if (j === 1) s.box(0.3, 0.4, 0.3, x - 1.1 + i * 0.55, 1.1, z, '#dff8ff', T.GLASS, glow(0.5)).box(0.2, 0.1, 0.2, x - 1.1 + i * 0.55, 1.34, z, BRASS, T.CLOTH, free); else s.box(0.34, 0.24, 0.5, x - 1.1 + i * 0.55, 1, z + (i % 2) * 0.2 - 0.1, j ? CORAL[i] : ['#c8dcec', '#ff9a7a'][i % 2], T.SCALE, { r: [0, i * 0.3, 0], c: 0 });
    });
    for (const [x, z] of [[-3.4, -3.6], [3.4, 3.6]]) s.lamp(x * 1.6, z * 1.3, x < 0 ? 0 : 2);
    return s.chest(5.8, 10.4, PI).put('koraal', 7.4, 6.6).put('anemoon', -7.6, 7.8).put('kelp', 8.4, 13.4).put('kelp', -8.2, 13.8).put('ton', 7, -10).put('krat', -7.4, -9.6).light(0, 4, 3, '#ffe0a8', 20, 18);
  },
  /** De Verdronken Kerk. De toren is zo hoog dat de spits boven het water uitsteekt. In de toren hangen klokken. */
  kerk(s) {
    const W = '#c8c0ae', Z = 5, P = (y, h, w, k) => { for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(w, h, w, a * k, y + h / 2, Z + b * k, W, T.BLOCK); };
    oct(s, 10.4, 0.2, 0, STONE, T.SLAB, free, 0, -1);
    // De toren, van onder naar boven: een poort, twee open klokkenkamers, een omloop en de spits
    P(0, 5, 1.5, 2.2); for (const b of [-1, 1]) s.box(3, 1.4, 1, 0, 4.5, Z + b * 2.4, W, T.BLOCK); for (const a of [-1, 1]) s.box(1, 5, 3, a * 2.4, 2.5, Z, W, T.BLOCK).box(0.3, 2.4, 1.3, a * 2.92, 2.6, Z, '#5ac8e0', T.WINDOW, glow(0.9, { fit: true }));
    for (const a of [-1, 1]) s.box(1.8, 0.4, 6.2, a * 2.2, 5.2, Z, '#a8a090', T.BLOCK).box(2.6, 0.4, 1.8, 0, 5.2, Z + a * 2.2, '#a8a090', T.BLOCK).box(1.8, 0.4, 6, a * 2.1, 9.2, Z, '#a8a090', T.BLOCK).box(2.4, 0.4, 1.8, 0, 9.2, Z + a * 2.1, '#a8a090', T.BLOCK);
    P(5.4, 3.6, 1.2, 2.2); P(9.4, 3.4, 1.1, 2.1); for (const y of [8.7, 12.4]) for (const b of [-1, 1]) s.box(3.2, 0.6, 0.8, 0, y, Z + b * 2.2, W, T.BLOCK, free).box(0.8, 0.6, 3.2, b * 2.2, y, Z, W, T.BLOCK, free);
    for (const [x, z, r] of [[0, 2.96, 0], [2.96, 0, 1], [-2.96, 0, 1], [0, -2.96, 0]]) { const d = (o) => (r ? [0.2, 1.9, 1.9] : [1.9, 1.9, 0.2]).map((v) => (v > 1 ? v * o : v)); s.box(...d(1), x, 9.5, Z + z, CREAM, T.PLAIN, glow(0.35)).box(...d(1.16), x * 0.99, 9.5, Z + z * 0.99, GOLD, T.METAL, free); const f = 1.05; s.box(r ? 0.1 : 0.12, 0.62, r ? 0.12 : 0.1, x * f, 9.26, Z + z * f, DARK, T.PLAIN, free).box(r ? 0.1 : 0.42, 0.12, r ? 0.42 : 0.1, x * f - (r ? 0 : 0.2), 9.4, Z + z * f + (r ? 0.2 : 0), DARK, T.PLAIN, free); }
    s.box(7.4, 0.5, 7.4, 0, 12.9, Z, '#b8b0a0', T.BLOCK); for (const k of [-1, 1]) for (let i = -3; i <= 3; i++) if (abs(i) !== 1 || k > 0) s.box(0.3, 0.8, 0.3, k * 3.5, 13.5, Z + i * 1.16, W, T.BLOCK, free).box(0.3, 0.8, 0.3, i * 1.16, 13.5, Z + k * 3.5, W, T.BLOCK, free);
    for (let i = 0; i < 11; i++) s.box(4.7 - i * 0.42, 0.82, 4.7 - i * 0.42, 0, 13.5 + i * 0.8, Z, i % 2 ? PATINA : shade(PATINA, 0.88), T.ROOF, i > 2 ? free : undefined); s.box(0.12, 1.8, 0.12, 0, 22.8, Z, DARK, T.METAL, free).box(1.3, 0.4, 0.1, 0.1, 23.2, Z, GOLD, T.METAL, free).box(0.5, 0.7, 0.08, -0.7, 23.2, Z, GOLD, T.METAL, free); // een vis als windwijzer
    s.moving.push({ kind: 'klokken', x: 0, y: 0, z: Z, list: [[5.6, 0, 3.2, 1.25, 1], [0, 8.6, 0, 1, 0], [0, 12.4, 0, 0.8, 0]] });
    // Het schip van de kerk, zonder dak maar met alle ramen
    for (const a of [-1, 1]) { s.box(0.8, 5.4, 10.4, a * 4.6, 2.7, -3.2, W, T.BLOCK); for (let i = 0; i < 4; i++) s.box(0.9, 2.8, 1.2, a * 4.6, 2.9, 0.6 - i * 2.6, ['#ff7ab0', '#5ac8e0', '#ffd04a', '#8ae07a'][(i + (a > 0 ? 2 : 0)) % 4], T.WINDOW, glow(1, { fit: true })).box(0.9, 5.8, 0.6, a * 5, 2.9, -0.7 - i * 2.6, shade(W, 0.9), T.BLOCK, free); }
    s.box(10, 6.4, 0.8, 0, 3.2, -8.6, W, T.BLOCK); for (let i = 0; i < 3; i++) s.box(7.6 - i * 2.4, 1, 0.8, 0, 6.9 + i, -8.6, W, T.BLOCK, free); oct(s, 0, 0, 0, W, T.BLOCK, free); for (let q = 0; q < 4; q++) s.box(2.6, 1.08, 0.9, 0, 5.4, -8.55, ['#ff7ab0', '#5ac8e0', '#ffd04a', '#b88af0'][q], T.WINDOW, glow(1.1, { r: [0, 0, (q * PI) / 4], fit: true }));
    for (let i = 0; i < 4; i++) { bar(s, [-4.6, 5.4, -0.8 - i * 2.4], [i === 1 ? -1.6 : 0, i === 1 ? 7.4 : 8.4, -0.8 - i * 2.4], 0.34, '#6a5040', T.BARK); if (i !== 2) bar(s, [4.6, 5.4, -0.8 - i * 2.4], [0, 8.4, -0.8 - i * 2.4], 0.34, '#6a5040', T.BARK); }
    for (let i = 0; i < 3; i++) for (const a of [-1, 1]) s.box(2.2, 0.5, 0.5, a * 2.2, 0.35, -0.6 - i * 1.7, WOOD, T.PLANK).box(2.2, 0.7, 0.14, a * 2.2, 0.8, -0.4 - i * 1.7, WOOD, T.PLANK, free);
    // Het orgel is van koraal. Het speelt nog.
    for (let i = -4; i <= 4; i++) s.box(0.5, 3.6 - abs(i) * 0.36, 0.5, i * 0.62, 1.8 - abs(i) * 0.18, -7.9, CORAL[(i + 4) % 6], T.GILL, i % 2 ? free : undefined);
    return ring(s, 'koraal', 5, 10.6, 0.5).chest(-3, Z + 1.2, PI / 2, 13.15).put('kelp', 7.6, -7).put('kelp', -7.4, 3).put('kelp', -7.8, -8).light(0, 3, -5, '#ffc8e8', 18, 13).light(0, 11, Z, '#ffe0a0', 12, 10);
  },
  /** Het Schooltje: hier zit een school vissen op school. */
  school(s) {
    const W = '#e8dcc0', Z = -4, roof = '#c8583a';
    s.box(11, 0.24, 7.4, 0, 0.1, Z, '#c8a878', T.PLANK); s.box(11, 3.8, 0.5, 0, 1.9, Z - 3.6, W, T.BRICK); for (const a of [-1, 1]) s.box(0.5, 3.8, 7, a * 5.4, 1.9, Z, W, T.BRICK).box(0.6, 1.4, 1.6, a * 5.4, 2.1, Z + 1.4, LAMP, T.WINDOW, glow(0.8, { fit: true })).box(0.6, 1.4, 1.6, a * 5.4, 2.1, Z - 1.4, LAMP, T.WINDOW, glow(0.8, { fit: true })).box(2.6, 3.8, 0.5, a * 4.2, 1.9, Z + 3.5, W, T.BRICK).box(1.2, 1.3, 0.12, a * 4.2, 2, Z + 3.8, LAMP, T.WINDOW, glow(0.8, { fit: true }));
    s.box(5.8, 0.8, 0.5, 0, 3.5, Z + 3.5, W, T.BRICK, free); for (let i = 0; i < 6; i++) s.box(12 - i * 0.4, 0.5, 8.2 - i * 1.3, 0, 4 + i * 0.46, Z, i % 2 ? roof : shade(roof, 0.9), T.ROOF, i ? free : undefined);
    s.box(1.6, 1.4, 1.6, 0, 7, Z, W, T.PLANK, free).box(0.6, 0.6, 0.6, 0, 7.1, Z + 0.7, GOLD, T.METAL, free); for (let i = 0; i < 3; i++) s.box(2 - i * 0.6, 0.4, 2 - i * 0.6, 0, 7.9 + i * 0.36, Z, roof, T.ROOF, free);
    // Het bord: acht keer acht. En een klok die halfnegen zegt.
    s.box(4.6, 1.8, 0.1, 0, 2, Z - 3.28, '#2a5a48', T.PLAIN, free).box(4.9, 0.12, 0.2, 0, 1.06, Z - 3.24, WOOD, T.PLANK, free); const digit = (x, y) => { for (const [a, b, w, h] of [[0, 0.3, 0.3, 0.07], [0, 0, 0.3, 0.07], [0, -0.3, 0.3, 0.07], [0.16, 0, 0.07, 0.62], [-0.16, 0, 0.07, 0.62]]) s.box(w, h, 0.03, x + a, y + b, Z - 3.21, WHITE, T.PLAIN, glow(0.4)); };
    digit(-1.5, 2.1); digit(-0.1, 2.1); for (const k of [-1, 1]) s.box(0.07, 0.4, 0.03, -0.8, 2.1, Z - 3.21, WHITE, T.PLAIN, glow(0.4, { r: [0, 0, k * 0.78] })); for (const k of [-1, 1]) s.box(0.36, 0.06, 0.03, 0.7, 2.1 + k * 0.1, Z - 3.21, WHITE, T.PLAIN, glow(0.4)); s.box(0.24, 0.07, 0.03, 1.5, 2.4, Z - 3.21, WHITE, T.PLAIN, glow(0.4)).box(0.07, 0.2, 0.03, 1.62, 2.26, Z - 3.21, WHITE, T.PLAIN, glow(0.4)).box(0.07, 0.2, 0.03, 1.5, 2.08, Z - 3.21, WHITE, T.PLAIN, glow(0.4)).box(0.07, 0.07, 0.03, 1.5, 1.82, Z - 3.21, WHITE, T.PLAIN, glow(0.4)); // 8 x 8 = ?
    for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 2.6, z = Z - 0.7 + Math.floor(i / 3) * 1.9; s.box(1.2, 0.1, 0.7, x, 0.82, z, WOOD, T.PLANK).box(0.9, 0.6, 0.1, x, 0.5, z, DARK, T.BARK, free).box(0.3, 0.05, 0.24, x + 0.2, 0.9, z, CORAL[i], T.PAPER, { r: [0, i, 0], c: 0 }); }
    s.box(2, 1, 0.8, -3.2, 0.7, Z - 2.3, WOOD, T.PLANK).box(0.24, 0.24, 0.24, -3.6, 1.32, Z - 2.3, RED, T.PLAIN, free); // een appel voor de meester
    // De speelplaats
    for (let i = 0; i < 7; i++) s.box(0.9, 0.05, 0.9, -5 + (i === 2 || i === 5 ? 0.5 : 0), 0.06, 1.2 + i, i % 2 ? '#ffe04a' : WHITE, T.PLAIN, free).box(0.9, 0.05, 0.9, i === 2 || i === 5 ? -5.5 : 99, 0.06, 1.2 + i, WHITE, T.PLAIN, free);
    s.box(1.1, 0.14, 4.4, 5.6, 1.2, 4, RED, T.METAL, { r: [0.5, 0, 0], c: 0 }).box(1.3, 0.14, 1.3, 5.6, 2.3, 1.7, BLUE, T.METAL); for (const k of [-1, 1]) s.box(0.12, 2.3, 0.12, 5.6 + k * 0.6, 1.15, 1.1, BLUE, T.METAL, free).box(0.1, 0.4, 4.4, 5.6 + k * 0.55, 1.4, 4, '#ff7a80', T.METAL, { r: [0.5, 0, 0], c: 0 }); for (let i = 0; i < 5; i++) s.box(1.1, 0.1, 0.14, 5.6, 0.4 + i * 0.44, 1.05, WHITE, T.METAL, free);
    s.box(4, 0.14, 0.5, 0.6, 0.7, 7.6, '#ffd04a', T.PLANK, { r: [0, 0.3, 0.2], c: 0 }).box(0.5, 0.7, 0.5, 0.6, 0.34, 7.6, BLUE, T.METAL);
    return s.fence(-8, 9, -2.4, 9).fence(2.4, 9, 8, 9).chest(3.6, Z - 2.4, 0, 0.22).lamp(-2.6, 0.6).put('koraal', 8, 3).put('anemoon', -8, 4).put('kelp', -8.4, -6).put('kelp', 8, -7).light(0, 2.8, Z, '#ffe4b0', 18, 11);
  },
  /** De Stolp: een glazen stolp met een tuin erin. De enige plek waar de was droogt. */
  stolp(s) {
    oct(s, 9.2, 0.2, 0, '#7ac85a', T.GRASS, free); s.moving.push({ kind: 'stolp', x: 0, y: 0, z: 0, R: 9.6 });
    // De werkplaats van Loes
    s.box(4.6, 3, 3.6, -3.4, 1.5, -4.4, '#e8c890', T.PLANK).box(1.1, 2, 0.14, -4.2, 1, -2.56, BLUE, T.PLANK, free); for (let i = 0; i < 4; i++) s.box(5.6 - i * 1.3, 0.5, 4.6, -3.4, 3.2 + i * 0.46, -4.4, i % 2 ? '#3a8a9a' : '#2f7a8a', T.ROOF, i ? free : undefined); s.all(win(1, 0.9, -2.4, 1.6, -2.56)); s.box(0.5, 1.4, 0.5, -5, 4.6, -5, '#8a5a4a', T.BRICK, free);
    // Haar gereedschap: buizen, een emmer onder een lek, en een tang aan de muur
    for (let i = 0; i < 5; i++) s.box(0.3, 0.3, 3, -0.4 + (i % 3) * 0.34, 0.2 + Math.floor(i / 3) * 0.3, -5, [BRASS, '#b86a3a'][i % 2], T.METAL, i ? free : undefined);
    s.box(0.3, 2.6, 0.3, 3.6, 1.3, -4.6, BRASS, T.METAL).box(0.3, 0.3, 1.2, 3.6, 2.5, -4.1, BRASS, T.METAL, free).box(0.8, 0.8, 0.8, 3.6, 0.42, -3.6, '#8a94a8', T.METAL).box(0.6, 0.1, 0.6, 3.6, 0.8, -3.6, '#6ad0f0', T.WATER, glow(0.3));
    // De was
    for (const x of [-6.6, -1.4]) s.box(0.14, 2.4, 0.14, x, 1.2, 4, WOOD, T.BARK); s.box(5.2, 0.05, 0.05, -4, 2.3, 4, '#e8e4d8', T.CLOTH, free); [[RED, 0.8, 1.1], ['#ffffff', 1.3, 1], [BLUE, 0.5, 1.2], ['#ffd04a', 0.7, 0.7]].forEach(([c, w, h], i) => s.box(w, h, 0.05, -5.8 + i * 1.2, 2.3 - h / 2, 4, c, T.CLOTH, { sway: 0.3, c: 0 }));
    table(s, 3.4, 0.4); s.box(0.3, 0.34, 0.3, 3.4, 1.1, 0.4, '#5a9ae0', T.TILE, free).box(0.2, 0.16, 0.2, 3.8, 1, 0.6, WHITE, T.TILE, free);
    return s.chest(5.8, -2.8, -1).put('eik', 5, 4.6, { s: 0.7 }).put('struik', -6.6, 1).put('struik', 1.2, 6.6).put('bloembak', -2.4, -2).lamp(1.2, -2.2).light(0, 5.5, 0, '#fff0c8', 30, 17);
  },
  /** De Koraaltuin: iemand geeft hier nog altijd elke dag water. */
  koraal(s) {
    [[-7.6, -4, 1.3, 0], [7.4, -5, 1.45, 2], [-6.6, 6, 1.05, 3], [8, 5, 1.1, 4], [0, -9.6, 1.5, 1], [-10, 1, 0.9, 5]].forEach(([x, z, k, c]) => reef(s, x, z, k, CORAL[c]));
    for (const k of [-1, 1]) { bar(s, [k * 3.4, 0, 9.4], [k * 2.7, 3, 9.4], 0.9, CORAL[0], T.ROCK, {}); bar(s, [k * 2.7, 2.9, 9.4], [0, 4.6, 9.4], 0.7, CORAL[5], T.ROCK); s.box(0.5, 0.4, 0.5, k * 1.5, 4.2, 9.4, '#fff0e0', T.PLAIN, glow(0.8)); }
    // Een doopvontschelp met een parel zo groot als een hoofdkussen
    for (const [y, r, k] of [[0.5, 0.12, 1], [2, -0.75, 1]]) for (let i = -3; i <= 3; i++) s.box(0.72, 0.44, 2.6 - abs(i) * 0.24, i * 0.66, y - abs(i) * 0.05, -4.6 + (y > 1 ? -0.9 : 0), i % 2 ? '#c8a8d8' : '#e4d0ec', T.GILL, { r: [r, i * 0.1, 0], c: y > 1 ? 0 : undefined });
    s.box(0.9, 0.9, 0.9, 0, 1.2, -4.2, WHITE, T.PLAIN, glow(0.9)).box(0.9, 0.9, 0.9, 0, 1.2, -4.2, '#ffe8f4', T.PLAIN, glow(0.9, { r: [0.78, 0.78, 0] })).light(0, 2, -3.6, '#ffe0f0', 18, 11);
    // Een kruiwagen en een gieter
    s.box(1.1, 0.5, 1.5, 4.4, 0.7, 1.6, '#4a9a5a', T.METAL).box(0.2, 0.6, 0.6, 4.4, 0.3, 2.6, DARK, T.METAL, free).box(0.8, 0.3, 1.1, 4.4, 1, 1.6, '#8a6a4a', T.DIRT, free).box(0.6, 0.6, 0.5, -3.6, 0.4, 2.4, BLUE, T.METAL).box(0.14, 0.14, 0.9, -3.6, 0.6, 3, BLUE, T.METAL, { r: [-0.6, 0, 0], c: 0 }).box(0.36, 0.1, 0.3, -3.6, 0.92, 3.4, BLUE, T.METAL, free);
    return ring(ring(s, 'koraal', 9, 9.6, 0.3), 'anemoon', 9, 6, 0.8).chest(3.4, -7.2, -0.5).put('zeester', 2, 3).put('zeester', -2, -1.6).light(-6, 5, 0, '#ff9ad0', 14, 13).light(6, 5, 0, '#8af0e0', 14, 13);
  },
  /** Het Zwembad: een zwembad, onder water. Met een bordje dat je er niet in mag rennen. */
  zwembad(s) {
    const c = '#e8f4f6';
    oct(s, 10.4, 0.16, 0, '#cfe4e8', T.TILE, free);
    for (const k of [-1, 1]) s.box(12.8, 0.6, 0.8, 0, 0.3, -2 + k * 3.8, c, T.TILE).box(0.8, 0.6, 6.8, k * 6, 0.3, -2, c, T.TILE); s.box(11.2, 0.12, 6.8, 0, 0.4, -2, '#38c8f0', T.WATER, glow(0.8)); for (const k of [-1, 0, 1]) for (let i = 0; i < 10; i++) s.box(0.7, 0.16, 0.16, -5 + i * 1.1, 0.5, -2 + k * 1.7, i % 2 ? RED : WHITE, T.PLAIN, free);
    // De duiktoren
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.3, 5, 0.3, -7.8 + a * 0.8, 2.5, -2 + b * 0.8, BLUE, T.METAL); s.box(2.2, 0.2, 2.2, -7.8, 5, -2, WHITE, T.PLANK).box(4, 0.14, 0.9, -5.4, 5.14, -2, '#ffd04a', T.PLANK, free).box(2, 0.14, 0.9, -6.6, 2.7, -2, '#ffd04a', T.PLANK, free); for (let i = 0; i < 9; i++) s.box(0.12, 0.12, 1.4, -8.9, 0.5 + i * 0.52, -2, WHITE, T.METAL, free);
    // De stoel van de badmeester, en het bord: verboden te duiken
    for (const k of [-1, 1]) s.box(0.16, 2.6, 0.16, 7.8, 1.3, -2 + k * 0.6, WHITE, T.METAL); s.box(1, 0.14, 1.4, 7.8, 2.5, -2, RED, T.PLANK).box(0.14, 1.2, 1.4, 8.3, 3.1, -2, RED, T.PLANK, free); s.box(0.14, 2.2, 0.14, 3.4, 1.1, 3.6, '#8a94a8', T.METAL).box(1.4, 1.4, 0.1, 3.4, 2.4, 3.66, WHITE, T.PLAIN, free).box(0.26, 0.26, 0.05, 3.1, 2.7, 3.74, DARK, T.PLAIN, free).box(0.7, 0.2, 0.05, 3.5, 2.4, 3.74, DARK, T.PLAIN, { r: [0, 0, -0.7], c: 0 }).box(1.7, 0.16, 0.06, 3.4, 2.4, 3.78, RED, T.PLAIN, glow(0.5, { r: [0, 0, 0.78] }));
    // Ligbedden en parasols, tegen de zon
    for (const [x, z, k] of [[-5, 5.4, RED], [-1.6, 6.2, '#3aa0d8'], [6.6, 4.8, '#ffb02e']]) { shadow(s, x, z, k); s.box(0.9, 0.12, 2, x + 1.3, 0.5, z, WHITE, T.CLOTH).box(0.9, 0.9, 0.12, x + 1.3, 0.86, z - 1, WHITE, T.CLOTH, { r: [-0.5, 0, 0], c: 0 }).box(0.7, 0.04, 1.2, x + 1.3, 0.58, z + 0.2, k, T.CLOTH, free); }
    for (let i = 0; i < 4; i++) { const x = -4.6 + i * 2.1, k = [RED, BLUE, '#ffb02e', '#3a9a6a'][i]; for (let j = 0; j < 4; j++) s.box(0.5, 2.7, 1.5, x - 0.75 + j * 0.5, 1.35, -8.4, j % 2 ? WHITE : k, T.PLANK, j === 1 ? { c: 1 } : free); s.box(2, 2.7, 1.4, x, 1.34, -8.5, WHITE, T.PLANK).box(2.2, 0.3, 1.9, x, 2.8, -8.4, k, T.ROOF, free).box(0.3, 0.4, 0.06, x, 1.9, -7.6, DARK, T.PLAIN, free); }
    return s.chest(5, -8, 0.2).lamp(-9, 3).put('koraal', 8.8, 1.6).put('anemoon', -9, -6).put('kelp', 9.4, -7).light(0, 2, -2, '#6ae0ff', 20, 13);
  },
  /** De Bank. De kluis is weg. Hij is zelf weggelopen. */
  bank(s) {
    const W = '#d4dce0';
    for (let i = 0; i < 3; i++) s.box(14 - i * 0.9, 0.34, 12 - i * 0.9, 0, 0.17 + i * 0.32, -2.4, i % 2 ? STONE : W, T.MARBLE);
    for (let i = 0; i < 6; i++) { const x = -5.5 + i * 2.2; oct(s, 0.55, 5.2, 0.96, W, T.MARBLE, undefined, x, 2.4); s.box(1.4, 0.4, 1.4, x, 1.1, 2.4, STONE, T.BLOCK, free).box(1.4, 0.4, 1.4, x, 6.1, 2.4, STONE, T.BLOCK, free); }
    s.box(13.4, 1, 1.8, 0, 6.8, 2.4, W, T.BLOCK, free); for (let i = 0; i < 6; i++) s.box(13.6 - i * 2.2, 0.52, 2, 0, 7.5 + i * 0.5, 2.4, i % 2 ? W : STONE, T.BLOCK, free); for (let q = 0; q < 4; q++) s.box(1.9, 0.78, 0.3, 0, 8.4, 3.5, GOLD, T.METAL, glow(0.4, { r: [0, 0, (q * PI) / 4] })); s.box(0.3, 1.2, 0.1, 0, 8.4, 3.7, '#a87a2a', T.METAL, free);
    for (const a of [-1, 1]) s.box(0.7, 5.6, 8.6, a * 6, 3.6, -3, W, T.BLOCK).box(0.8, 2.2, 1.4, a * 6, 3.6, -2, LAMP, T.WINDOW, glow(0.8, { fit: true })); for (const a of [-1, 1]) s.box(3.4, 5.6, 0.7, a * 4.5, 3.6, -7.2, W, T.BLOCK); s.box(5.8, 1.4, 0.7, 0, 5.8, -7.2, W, T.BLOCK, free); // het gat waar de kluis doorheen is gegaan
    for (const [x, y, z] of [[-2.4, 0.5, -8.6], [2.2, 0.4, -9], [0.6, 0.3, -10], [-1, 0.3, -9.6], [2.9, 1.5, -7.4]]) s.box(1, 0.8, 0.9, x, y, z, W, T.BLOCK, { r: [0.3, x, 0.2], c: 0 });
    // De balie, met tralies en een belletje
    s.box(7.4, 1.2, 0.8, 0, 1.56, -1.6, '#7a5236', T.PLANK).box(7.8, 0.14, 1.1, 0, 2.2, -1.6, '#5a3a26', T.PLANK, free); for (let i = -9; i <= 9; i++) if (abs(i) > 1) s.box(0.08, 1.3, 0.08, i * 0.4, 2.9, -1.6, GOLD, T.METAL, free); s.box(7.6, 0.14, 0.2, 0, 3.6, -1.6, GOLD, T.METAL, free).box(0.24, 0.16, 0.24, 0.1, 2.34, -1.4, GOLD, T.METAL, free);
    for (let i = 0; i < 34; i++) { const a = s.rng() * 6.3, d = s.rng() * 3.6; s.box(0.22, 0.07, 0.22, sin(a) * d, i < 20 ? 1 : 0.08, i < 20 ? -4.6 + cos(a) * d * 0.5 : -9 - s.rng() * 3, GOLD, T.METAL, { r: [0, a, 0], c: 0, glow: 0.3 }); }
    for (const [x, z, k] of [[-4.6, -5.8, 1], [-3.9, -5.2, 0.8], [4.8, -3, 0.9]]) s.box(0.9 * k, 0.9 * k, 0.8 * k, x, 0.96 + 0.45 * k, z, '#c8b48a', T.CLOTH, { r: [0, x, 0] }).box(0.4 * k, 0.26, 0.4 * k, x, 0.96 + 1 * k, z, '#a8946a', T.CLOTH, free);
    return s.chest(3.4, -5.6, 0, 0.96).chest(-1.8, -4.6, 0.3, 0.96).put('koraal', 8, 5).put('kelp', -8.6, 4).put('kelp', 8.4, -8).lamp(-7.6, 6.4).lamp(7.6, 6.4, 2).light(0, 4.4, -3.4, '#ffe0a0', 20, 12);
  },
  /** Het Wierwoud: hier is het altijd een beetje groen en een beetje nacht. In het midden liggen de ribben van iets groots. */
  wier(s) {
    for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 8 + (i % 3) * 1.8; if (abs(sin(a) * d) > 2.4 || cos(a) < 0) s.put('kelp', sin(a) * d, cos(a) * d, { s: 1.15 + (i % 4) * 0.12 }); }
    for (let i = 0; i < 6; i++) { const z = 4 - i * 1.7, k = 1 - abs(i - 2.5) * 0.12; for (const a of [-1, 1]) { bar(s, [a * 2.9 * k, 0, z], [a * 2.8 * k, 2.6 * k, z], 0.4, '#e8e0cc', T.BONE, {}); bar(s, [a * 2.8 * k, 2.5 * k, z], [0, 4.2 * k, z], 0.34, '#e8e0cc', T.BONE); } }
    s.box(0.5, 0.5, 10.6, 0, 4.1, -0.3, '#d8d0bc', T.BONE, free).box(2.6, 1.7, 3, 0, 0.8, -8.4, '#e8e0cc', T.BONE).box(2, 0.6, 2, 0, 0.4, -10.4, '#d8d0bc', T.BONE); for (const k of [-1, 1]) s.box(0.7, 0.7, 0.2, k * 0.7, 1.1, -6.86, '#2a2434', T.PLAIN, free);
    // Lampen van kwallen, aan een touwtje
    for (const [x, z, c] of [[-4.6, 3, '#ff9ad8'], [4.8, -1, '#8af0ff'], [-3.8, -6, '#c8a0ff'], [3.6, 5.4, '#ffe08a']]) s.box(0.05, 2.6, 0.05, x, 1.3, z, '#c8b48a', T.CLOTH, free).box(0.8, 0.4, 0.8, x, 2.9, z, c, T.PLAIN, glow(0.9)).box(0.5, 0.26, 0.5, x, 3.2, z, c, T.PLAIN, glow(0.9)).box(0.1, 0.6, 0.1, x + 0.2, 2.4, z, c, T.PLAIN, glow(0.6, { sway: 0.5 })).box(0.1, 0.6, 0.1, x - 0.2, 2.4, z + 0.1, c, T.PLAIN, glow(0.6, { sway: 0.5 })).light(x, 3, z, c, 9, 10);
    return ring(s, 'wiertje', 10, 6.4).chest(1, -5, 0.2).chest(-6.4, -3.4, 1).put('mossteen', 6.6, 5).put('mossteen', -7, 5.6);
  },
  /** De Duikboot. Hij is geel. Op de deur staat dat we er allemaal in wonen. */
  duikboot(s) {
    const Y = '#ffcc2e', hull = (x, y, z, L, R, r, c = Y) => { for (let q = 0; q < 4; q++) s.box(L, R * 2, R * 0.83, x, y, z, q % 2 ? c : shade(c, 0.96), T.RIVET, { r: [(q * PI) / 4, 0, r], c: 0 }); return s.box(L * 0.96, R * 1.7, R * 1.5, x, y, z, c, T.RIVET); };
    hull(-4.2, 1.7, 0, 7.4, 2.3, 0.06); hull(-8.6, 1.5, 0, 1.6, 1.7, 0.06); hull(-9.7, 1.4, 0, 0.8, 1, 0.06, '#e8e4d8');
    hull(6, 1.4, -1.4, 5.4, 2.1, -0.1); hull(9.4, 1.7, -1.4, 1.6, 1.4, -0.1); // de achterkant is eraf gebroken
    s.box(0.3, 3.4, 3.2, -0.5, 1.7, 0, '#3a3444', T.GRATE, free).box(0.3, 3, 3, 3.2, 1.5, -1.4, '#3a3444', T.GRATE, free);
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { s.box(1.1, 1.1, 0.2, -6.4 + i * 2, 2.2, k * 2.22, BRASS, T.METAL, { r: [k * 0.24, 0, 0], c: 0 }); s.box(0.8, 0.8, 0.3, -6.4 + i * 2, 2.2, k * 2.24, LAMP, T.PLAIN, glow(1.2, { r: [k * 0.24, 0, 0] })); }
    // De toren met het luik en de periscoop
    s.box(2.8, 1.8, 1.7, -3.6, 4.6, 0, Y, T.RIVET).box(3.1, 0.2, 2, -3.6, 5.5, 0, RED, T.METAL, free).box(1.1, 0.2, 1.1, -4.2, 5.7, 0, '#8a94a8', T.METAL, free); s.moving.push({ kind: 'periscoop', x: -2.8, y: 5.5, z: 0 });
    for (let q = 0; q < 2; q++) s.box(0.3, 3, 0.6, 10.5, 1.8, -1.4, BRASS, T.METAL, { r: [(q * PI) / 2 + 0.4, 0, 0], c: 0 }); s.box(1.4, 2.6, 0.2, 9.4, 3.2, -1.4, RED, T.METAL, free).box(1.4, 0.2, 3.6, 9.4, 1.6, -1.4, RED, T.METAL, free);
    // Kabels die nog vonken, een kistje en een stapelbed
    for (const [y, z] of [[2.2, -0.6], [1.4, 0.4], [2.6, 0.5]]) bar(s, [-0.4, y, z], [0.7, y - 0.8, z + 0.3], 0.1, '#2a2434', T.CLOTH).box(0.16, 0.16, 0.16, 0.74, y - 0.86, z + 0.3, '#8af0ff', T.PLAIN, glow(2));
    s.box(1.4, 0.2, 0.8, 1.4, 0.7, -3.2, WOOD, T.PLANK).box(1.4, 0.2, 0.8, 1.4, 1.9, -3.2, WOOD, T.PLANK, free).box(1.3, 0.16, 0.7, 1.4, 0.86, -3.2, RED, T.CLOTH, free).box(1.3, 0.16, 0.7, 1.4, 2.06, -3.2, BLUE, T.CLOTH, free); for (const k of [-1, 1]) s.box(0.1, 2.3, 0.1, 1.4 + k * 0.7, 1.15, -3.2, '#8a94a8', T.METAL, free);
    return s.chest(1.4, 0.4, 0).put('koraal', 3.4, 3.6).put('anemoon', -6, 4).put('koraal', -8, -4).put('kelp', 6, 5).put('kelp', -2, -6.4).light(-4, 3, 3.6, '#ffe08a', 16, 12).light(1.6, 1.6, 0, '#8af0ff', 9, 7);
  },
  /** Het zesde vuur. Het staat onder water en het verwarmde ooit het bad van de keizer. */
  vuur(s) {
    const H = 2.6, B = '#5a86a0';
    for (let i = 0; i < 4; i++) oct(s, 5.6 - i * 1.1, 0.5, i * 0.45, i % 2 ? B : shade(B, 1.14), T.TILE); oct(s, 1.5, H - 1.4, 1.8, '#b86a3a', T.METAL); oct(s, 2.3, 0.7, H, BRASS, T.METAL); oct(s, 1.8, 0.1, H + 0.7, '#2a2434', T.ASH, free);
    s.moving.push({ kind: 'baken', x: 0, y: H + 0.5, z: 0 }, { kind: 'vuur', x: -2.8, y: 0.9, z: 3.4 });
    // Koperen buizen naar het paleis, met een meter die op koud staat
    for (const k of [-1, 1]) { s.box(0.7, 0.7, 8, 5.4, 0.6 + (k > 0 ? 0.9 : 0), -3, '#b86a3a', T.METAL, k > 0 ? free : undefined); for (let i = 0; i < 3; i++) s.box(1, 1, 0.3, 5.4, 0.6 + (k > 0 ? 0.9 : 0), -6 + i * 3, BRASS, T.METAL, free); }
    bar(s, [1.6, 2.4, 0], [5.4, 1.5, 0.6], 0.6, '#b86a3a', T.METAL); s.box(0.2, 1.6, 0.2, 4.4, 2, 3.4, DARK, T.METAL).box(1.3, 1.3, 0.2, 4.4, 3, 3.4, CREAM, T.PLAIN, glow(0.4)).box(1.5, 1.5, 0.14, 4.4, 3, 3.36, BRASS, T.METAL, free).box(0.1, 0.6, 0.06, 4.24, 2.86, 3.53, RED, T.PLAIN, glow(0.8, { r: [0, 0, -0.9] }));
    return ring(s, 'anemoon', 6, 7.4).chest(-4.8, -4.6, 0.8).lamp(2.4, 5.2).put('koraal', -7.6, 1);
  },
  /** De Stop: de badstop van de zee. Er staat een bordje bij: niet aan trekken. */
  stop(s) {
    oct(s, 6.4, 0.24, 0, '#cfe0e4', T.TILE, free); oct(s, 4.6, 0.5, 0, GOLD, T.METAL); oct(s, 3.5, 1.3, 0.3, '#3a3a44', T.PLAIN); oct(s, 2.8, 0.4, 1.6, '#2e2e38', T.PLAIN, free); s.moving.push({ kind: 'stop', x: 0, y: 2, z: 0 });
    s.box(0.16, 2, 0.16, 4.8, 1, 4.2, WOOD, T.BARK).box(1.7, 1.1, 0.12, 4.8, 2.1, 4.26, CREAM, T.PLANK, free).box(0.5, 0.5, 0.06, 4.4, 2.1, 4.36, DARK, T.PLAIN, free).box(0.1, 0.7, 0.06, 4.4, 2.3, 4.36, DARK, T.PLAIN, free).box(1.3, 0.14, 0.07, 4.8, 2.1, 4.4, RED, T.PLAIN, glow(0.5, { r: [0, 0, 0.6] })).box(1.3, 0.14, 0.07, 4.8, 2.1, 4.4, RED, T.PLAIN, glow(0.5, { r: [0, 0, -0.6] }));
    return ring(s, 'schelp', 6, 7).lamp(-5.4, 3.4).put('koraal', -7, -4).put('anemoon', 6.6, -4.4);
  },
  /** Het Drijvend Frietkot van Frieda. Het dobbert, het ruikt, en het is altijd open. */
  friet(s) {
    for (let i = 0; i < 11; i++) s.box(0.94, 0.3, 11, -5 + i, 0.26, 0, i % 2 ? WOOD : '#987042', T.PLANK, free); s.box(11, 0.3, 11, 0, 0.24, 0, WOOD, T.PLANK);
    for (const x of [-4.6, 0, 4.6]) for (const z of [-4.6, 0, 4.6]) s.box(1.3, 0.9, 1.8, x, -0.3, z, BLUE, T.METAL, free);
    // Het kot: rood met wit, een luifel, en een puntzak op het dak zo groot als een kind
    for (let i = 0; i < 9; i++) s.box(0.67, 2.7, 3, -2.68 + i * 0.67, 1.7, -3, i % 2 ? WHITE : RED, T.PLANK, free); s.box(6, 2.7, 2.9, 0, 1.7, -3, WHITE, T.PLANK).box(4.4, 1.2, 0.14, 0, 2.1, -1.5, LAMP, T.PLAIN, glow(0.9)).box(5, 0.14, 0.9, 0, 1.44, -1.2, '#c8d0d8', T.METAL); for (let i = 0; i < 9; i++) s.box(0.66, 0.1, 1.7, -2.64 + i * 0.66, 3.1, -0.9, i % 2 ? RED : WHITE, T.CLOTH, { r: [0.24, 0, 0], c: 0 });
    s.box(6.6, 0.24, 3.6, 0, 3.2, -3, '#c8d0d8', T.METAL); for (let i = 0; i < 5; i++) s.box(0.9 + i * 0.26, 0.42, 0.9 + i * 0.26, 1.4, 3.5 + i * 0.4, -3, i % 2 ? RED : WHITE, T.PAPER, free); for (let i = 0; i < 12; i++) { const a = i * 2.4, d = 0.2 + (i % 4) * 0.18; s.box(0.2, 1.6 + (i % 3) * 0.3, 0.2, 1.4 + sin(a) * d, 5.9, -3 + cos(a) * d, i % 2 ? '#ffd45a' : '#ffc43a', T.PLAIN, { r: [cos(a) * 0.2, 0, -sin(a) * 0.2], c: 0, glow: 0.15 }); }
    s.box(0.14, 1.6, 0.9, -3.8, 1.2, -0.6, '#2a3a34', T.PLAIN, { r: [0, 0.4, 0] }); for (let i = 0; i < 4; i++) s.box(0.04, 0.07, 0.5, -3.72, 1.7 - i * 0.26, -0.56, WHITE, T.PLAIN, { r: [0, 0.4, 0], c: 0 });
    for (const [x, z, c] of [[-3.2, 3.2, RED], [3, 2.6, '#3a9a6a']]) { table(s, x, z); shadow(s, x, z, c); s.box(0.3, 0.4, 0.3, x + 0.3, 1.3, z + 0.3, WHITE, T.PAPER, free); for (let i = 0; i < 4; i++) s.box(0.06, 0.3, 0.06, x + 0.22 + i * 0.06, 1.56, z + 0.3 + (i % 2) * 0.06, '#ffd45a', T.PLAIN, free); }
    for (const k of [-1, 1]) s.box(0.14, 3.6, 0.14, k * 5.2, 2, 5.2, DARK, T.BARK, free).box(0.14, 3.6, 0.14, k * 5.2, 2, -5.2, DARK, T.BARK, free); for (let i = 0; i < 11; i++) { const y = 3.5 - (1 - ((i - 5) / 5) ** 2) * 0.7; s.box(0.2, 0.26, 0.2, -5 + i, y, 5.2, CORAL[i % 6], T.PLAIN, glow(1.4)).box(0.2, 0.26, 0.2, 5.2, y, -5 + i, CORAL[(i + 2) % 6], T.PLAIN, glow(1.4)); }
    s.box(0.2, 14, 0.2, -5, -6.6, -5, '#5a5a66', T.METAL, free).box(1.8, 0.4, 0.4, -5, -12.8, -5, '#4a4a56', T.METAL, free); s.cooks.push({ x: 0, z: -0.8 }); s.smoke.push([-1.6, 3.6, -3.4]);
    return s.light(0, 2.6, 0.4, '#ffcf8a', 20, 13);
  },
  /** Het Onbewoonde Eilandje. Er hangt was. */
  eilandje(s) {
    s.put('palm', -1.6, -1).put('palm', 2.6, -2.6).put('helmgras', 3, 2).put('helmgras', -3.4, 2.6).put('helmgras', 0.6, -4).put('schelp', 2, 4).put('kei', 4, 0.4);
    for (let i = -2; i <= 2; i++) s.box(0.74, 0.08, 1.1, 0.5 + i * 0.7, 1 + i * i * 0.18, -1.8, i % 2 ? RED : CREAM, T.CLOTH, { r: [0, 0.36, i * 0.24], c: 0 });
    // De tang van Loes: anderhalve meter, en rood
    s.box(0.3, 2.4, 0.3, -3.4, 1, 0.8, RED, T.METAL, { r: [0.1, 0, 0.24] }).box(0.9, 0.4, 0.34, -3.7, 2.3, 0.94, '#a8b4c0', T.METAL, { r: [0, 0, 0.24], c: 0 }).box(0.3, 0.7, 0.34, -4.1, 2.6, 0.96, '#a8b4c0', T.METAL, { r: [0, 0, 0.24], c: 0 });
    s.box(0.14, 1.6, 0.14, 1.4, 0.7, 3.6, WOOD, T.BARK).box(1.8, 0.6, 0.12, 1.4, 1.4, 3.66, CREAM, T.PLANK, free).box(1.3, 0.1, 0.04, 1.4, 1.5, 3.74, DARK, T.PLAIN, free).box(0.9, 0.1, 0.04, 1.2, 1.3, 3.74, DARK, T.PLAIN, free); s.box(0.3, 0.3, 0.7, 4.2, 0.1, 2.6, '#6ac88a', T.GLASS, { r: [0, 0.7, 0], c: 0, glow: 0.2 });
    return s.chest(0.4, 1, 0, null).light(0, 2.4, 0, '#ffe0a0', 10, 12);
  },
};

/** Het Badpaleis, met de gouden kraan die al driehonderd jaar openstaat en boven de zee uitsteekt. */
export function gate(s) {
  const W = '#eef6f8', B = '#3f9fb4', H = 8.4, stripe = (i) => (i % 2 ? W : '#cfe8ee');
  for (let i = 0; i < 3; i++) oct(s, 9 - i * 0.5, 0.2, i * 0.16, i % 2 ? '#a8d0d8' : W, T.TILE, free);
  // De gevel: een badkamer zo groot als een kerk
  for (const k of [-1, 1]) {
    s.box(5.6, H, 0.9, k * 4.4, H / 2, -0.9, W, T.TILE).box(5.8, 0.5, 1.1, k * 4.4, 2.6, -0.85, B, T.TILE, free).box(5.8, 0.24, 1.1, k * 4.4, 3.2, -0.85, GOLD, T.METAL, free);
    for (let i = 0; i < 6; i++) oct(s, 0.62 + (i % 2) * 0.06, 1.3, 0.3 + i * 1.3, i % 2 ? W : B, T.TILE, i ? free : { c: 1 }, k * 2.5, 0.5); oct(s, 0.95, 0.5, 8.1, GOLD, T.METAL, free, k * 2.5, 0.5);
    s.box(1.7, 2.6, 0.2, k * 5, 5.6, -0.4, '#8af0f0', T.WINDOW, glow(1, { fit: true })).box(2.1, 0.24, 0.5, k * 5, 4.2, -0.3, GOLD, T.METAL, free);
    // Torens met een badmuts op
    oct(s, 2.7, H + 3, 0, W, T.TILE, undefined, k * 9, -2.6); for (const y of [2.6, 7, 11]) oct(s, 2.86, 0.4, y, y === 7 ? GOLD : B, y === 7 ? T.METAL : T.TILE, free, k * 9, -2.6); const c = k < 0 ? '#ff7ab8' : '#ffd04a';
    [[2.9, 1], [2.7, 0.9], [2.2, 0.8], [1.4, 0.6]].forEach(([R, h], i) => oct(s, R, h, H + 3.1 + [0, 0.9, 1.7, 2.4][i], i % 2 ? shade(c, 0.93) : c, T.PLAIN, free, k * 9, -2.6)); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; s.box(0.6, 0.6, 0.6, k * 9 + sin(a) * 2.6, H + 4.4, -2.6 + cos(a) * 2.6, W, T.CAP, free); }
    // Gouden badeenden bewaken de deur
    oct(s, 1.2, 1, 0.3, B, T.TILE, undefined, k * 5.4, 4.6); s.box(1.5, 1, 1.9, k * 5.4, 1.8, 4.5, '#ffd84a', T.PLAIN).box(1, 0.9, 1, k * 5.4, 2.7, 5, '#ffd84a', T.PLAIN, free).box(0.6, 0.2, 0.5, k * 5.4, 2.6, 5.7, '#ff8a2a', T.PLAIN, free).box(0.5, 0.5, 0.6, k * 5.4, 2.2, 3.5, '#ffd84a', T.PLAIN, { r: [-0.5, 0, 0], c: 0 }); for (const a of [-1, 1]) s.box(0.12, 0.18, 0.12, k * 5.4 + a * 0.46, 2.86, 5.3, '#1c1826', T.PLAIN, free);
  }
  s.box(5.4, H - 3.7, 0.9, 0, 3.7 + (H - 3.7) / 2, -0.9, W, T.TILE).box(14.8, 0.9, 1.6, 0, H + 0.3, -0.8, B, T.TILE, free).box(15.2, 0.3, 1.8, 0, H + 0.8, -0.8, GOLD, T.METAL, free); for (let i = 0; i < 5; i++) s.box(11 - i * 2.2, 0.7, 1.4, 0, H + 1.3 + i * 0.68, -0.8, stripe(i), T.TILE, free);
  // Een handdoek als gordijn boven de deur
  for (let i = 0; i < 7; i++) s.box(0.6, 1.3, 0.14, -1.8 + i * 0.6, 3.9, 0.1, i % 2 ? WHITE : RED, T.CLOTH, { sway: 0.15, c: 0 }); s.box(4.8, 0.2, 0.3, 0, 4.6, 0.1, GOLD, T.METAL, free);
  for (let q = 0; q < 4; q++) s.box(1.8, 0.74, 0.3, 0, H + 2.4, 0.1, GOLD, T.METAL, { r: [0, 0, (q * PI) / 4], c: 0, glow: 0.2 }); s.box(0.9, 0.5, 0.2, 0, H + 2.3, 0.3, '#ffd84a', T.PLAIN, glow(0.4)).box(0.46, 0.46, 0.2, 0.24, H + 2.7, 0.3, '#ffd84a', T.PLAIN, glow(0.4)).box(0.24, 0.12, 0.2, 0.56, H + 2.66, 0.32, '#ff8a2a', T.PLAIN, glow(0.4));
  // Achter de gevel: de badzaal, met een koepel
  s.box(15, H, 13, 0, H / 2, -8, '#d8ecf0', T.TILE); [[7, 1.2], [6.2, 1.1], [4.8, 1], [3, 0.8]].forEach(([R, h], i) => oct(s, R, h, H + [0, 1.1, 2.1, 3][i], i % 2 ? B : PATINA, T.TILE, free, 0, -8));
  // De kraan. Van goud, zo hoog als een vuurtoren, en hij staat open.
  s.moving.push({ kind: 'kraan', x: 0, y: 0, z: -17 });
  // Acht pantoffels op een rij
  for (let i = 0; i < 8; i++) s.box(0.34, 0.2, 0.8, -3.2 + i * 0.44 + (i > 3 ? 3.2 : 0), 0.6, 2.6, ['#ff7ab8', '#ffd04a'][i % 2], T.CLOTH, { r: [0, (i % 3) * 0.1 - 0.1, 0], c: 0 }).box(0.36, 0.2, 0.36, -3.2 + i * 0.44 + (i > 3 ? 3.2 : 0), 0.74, 2.8, ['#e85a9a', '#e8b03a'][i % 2], T.CLOTH, free);
  return s.lamp(-7.4, 5.6).lamp(7.4, 5.6, 2).put('koraal', -9, 4).put('koraal', 9, 3.6).put('kelp', -12.6, -1).put('kelp', 12.4, 0).light(0, 3, 4, '#ffe6b0', 22, 15).light(0, 9, 4, '#8af0f0', 14, 14);
}
