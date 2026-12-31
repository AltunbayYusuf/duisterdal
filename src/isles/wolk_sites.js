// Bouwwerken van het Wolkenrijk. Wat beweegt, staat in world/skywork.js en komt hier in `moving`. Alles kijkt naar +z.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { BLUE, CREAM, DARK, PEN, RED, SHADE, STRIPES, WHITE, WOOD, YELLOW, puff } from '../gfx/skykit.js';
import { bar, oct } from './zout_sites.js';
import { rand } from '../core/util.js';

const { abs, cos, sin, PI } = Math, free = { c: 0 }, LAMP = '#ffd98a', STONE = '#c4cfe6', ROCK = '#94a0c4';
const cloud = (s, x, y, z, k, c) => s.all(puff(x, y, z, k, c));
/** Een houten huisje met een puntdak en luiken. */
export function chalet(s, x, z, w, d, h, { wall = '#d8a868', roof = '#c8483a', shut = '#4a90dc' } = {}) {
  const F = d / 2, n = Math.ceil(w / 2 / 0.6);
  s.box(w, h, d, x, h / 2, z, wall, T.PLANK).box(w + 0.3, 0.4, d + 0.3, x, 0.2, z, STONE, T.BLOCK, free).box(1.1, 2, 0.12, x, 1, z + F + 0.04, shut, T.PLANK, free).box(0.1, 0.1, 0.1, x + 0.36, 1, z + F + 0.13, YELLOW, T.METAL, free);
  for (let i = 0; i < n; i++) s.box(w + 1 - i * 1.2, 0.46, d + 1.2, x, h + 0.2 + i * 0.44, z, i % 2 ? shade(roof, 0.92) : roof, T.ROOF, i ? free : undefined);
  for (const k of [-1, 1]) { s.box(0.26, h, 0.26, x + k * w / 2, h / 2, z + F, CREAM, T.PLANK, free); if (w > 4) s.box(0.9, 1, 0.1, x + k * (w / 2 - 1), 1.6, z + F + 0.03, LAMP, T.WINDOW, { fit: true, glow: 0.8, c: 0 }).box(0.3, 1.1, 0.12, x + k * (w / 2 - 1) - 0.62, 1.6, z + F + 0.06, shut, T.PLANK, free).box(0.3, 1.1, 0.12, x + k * (w / 2 - 1) + 0.62, 1.6, z + F + 0.06, shut, T.PLANK, free); }
  return s;
}
/** Bollen gras, bloemen of stenen in een kring, om iets heen. */
const ring = (s, type, n, R, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 2 * PI + rand(-0.15, 0.15, s.rng); s.put(type, sin(a) * R, cos(a) * R); } return s; };
/** Een plank met rode letters van blokjes: gewoon een bord. */
const sign = (s, x, z, c = CREAM) => s.box(0.16, 1.7, 0.16, x, 0.85, z, DARK, T.BARK).box(1.5, 0.8, 0.12, x, 1.7, z + 0.06, c, T.PLANK, free).box(1, 0.1, 0.05, x, 1.84, z + 0.14, RED, T.PLAIN, free).box(0.7, 0.1, 0.05, x - 0.1, 1.6, z + 0.14, RED, T.PLAIN, free);

export const SITES = {
  /** Het Weerhuis: een weerhuisje zoals bij oma aan de muur, maar dan zo groot als een kerk. */
  weer(s) {
    const W = 11.4, H = 7.2, D = 6, z = -4.6, wood = '#c89658';
    oct(s, 9.6, 0.34, 0, STONE, T.BLOCK);
    s.box(W, H, 0.5, 0, H / 2, z - D / 2, wood, T.PLANK); for (const k of [-1, 1]) s.box(0.5, H, D, k * W / 2, H / 2, z, wood, T.PLANK).box(1.9, H, 0.5, k * 4.8, H / 2, z + D / 2, wood, T.PLANK).box(0.7, H + 0.4, 0.7, k * W / 2, H / 2, z + D / 2, DARK, T.BARK);
    s.box(W, 1.4, 0.5, 0, H - 0.5, z + D / 2, wood, T.PLANK).box(W + 0.6, 0.4, 0.7, 0, 5.9, z + D / 2, DARK, T.PLANK, free).box(W - 1, 0.1, D - 0.6, 0, 0.4, z, '#8a5a34', T.PLANK, free);
    for (let i = 0; i < 10; i++) s.box(W + 2.4 - i * 1.3, 0.62, D + 2.4, 0, H + 0.2 + i * 0.58, z, i % 2 ? '#b83c30' : '#cc4a3c', T.ROOF, i ? free : undefined);
    s.box(0.7, 0.4, D + 2.8, 0, H + 6.1, z, CREAM, T.PLANK, free);
    // De thermometer op de gevel, een zon en een wolkje
    s.box(1.1, 4.6, 0.3, 0, 9.8, z + D / 2 + 1.2, CREAM, T.PLANK, free).box(0.34, 3, 0.2, 0, 9.9, z + D / 2 + 1.36, RED, T.PLAIN, { glow: 0.6, c: 0 }).box(0.8, 0.8, 0.3, 0, 8.1, z + D / 2 + 1.36, RED, T.PLAIN, { glow: 0.6, c: 0 });
    for (let i = 0; i < 6; i++) s.box(0.3, 0.06, 0.1, 0.36, 8.8 + i * 0.5, z + D / 2 + 1.38, '#2a2438', T.PLAIN, free);
    for (const k of [-1, 1]) { s.box(1.5, 1.5, 0.1, k * 4.4, 3.4, z + D / 2 + 0.28, LAMP, T.WINDOW, { fit: true, glow: 0.9, c: 0 }).box(1.9, 0.2, 0.5, k * 4.4, 2.5, z + D / 2 + 0.4, DARK, T.PLANK, free); s.put('bloembak', k * 4.4, z + D / 2 + 0.9); for (const q of [-1, 1]) s.box(0.2, 0.34, 0.1, k * 4.4 + q * 0.12, 5.1, z + D / 2 + 0.3, RED, T.PLAIN, { r: [0, 0, q * 0.5], c: 0 }); }
    s.moving.push({ kind: 'weerhuis', x: 0, y: 0.36, z: -1.8 });
    s.box(3.4, 0.5, 2, 0, 0.2, -7.4 - 2, STONE, T.BLOCK); s.chest(-6.8, 1.6, 0.6).put('kei', 8, -8).put('kei', -8.4, -7);
    return ring(s, 'klokje', 10, 11, 0.4).light(0, 5, 2, '#ffd8a0', 18, 16);
  },
  /** De Wolkenmolen: hij maalt wolken. Wat eruit komt, is motregen in zakken. */
  molen(s) {
    oct(s, 6.2, 0.4, 0, STONE, T.BLOCK);
    for (let i = 0; i < 6; i++) oct(s, 3.7 - i * 0.26, 1.62, 0.3 + i * 1.6, i % 2 ? '#e8dcc8' : '#f4ead8', T.BRICK, i ? free : undefined);
    oct(s, 5, 0.3, 4.9, WOOD, T.PLANK, free); for (let q = 0; q < 12; q++) { const a = (q * PI) / 6; s.box(0.14, 1, 0.14, sin(a) * 4.8, 5.6, cos(a) * 4.8, DARK, T.BARK, free).box(2.6, 0.12, 0.12, sin(a) * 4.8, 6.1, cos(a) * 4.8, DARK, T.BARK, { r: [0, a, 0], c: 0 }); if (q % 3 === 1) bar(s, [sin(a) * 4.6, 4.8, cos(a) * 4.6], [sin(a) * 3.3, 2.8, cos(a) * 3.3], 0.2, DARK, T.BARK); }
    for (let i = 0; i < 4; i++) oct(s, 2.7 - i * 0.6, 0.8, 9.9 + i * 0.7, i % 2 ? '#7a4a34' : '#8a563c', T.THATCH, free);
    s.box(1.2, 2.2, 0.3, 0, 1.4, 3.66, '#3f8a5a', T.PLANK, free).box(0.6, 0.6, 1.2, 0, 9.4, 2.7, DARK, T.BARK, free); for (const a of [-1, 1]) s.box(0.8, 0.9, 0.14, a * 1.5, 3.8, 3.2, LAMP, T.WINDOW, { fit: true, glow: 0.7, c: 0 });
    s.moving.push({ kind: 'blades', x: 0, y: 9.4, z: 3.5 });
    // De trechter waar de wolken in gaan, en de zakken wolkenmeel
    s.box(1.6, 1, 1.6, 4.6, 2.2, -2.4, WOOD, T.PLANK).box(2.4, 0.4, 2.4, 4.6, 2.9, -2.4, DARK, T.PLANK, free).box(0.6, 1.8, 0.6, 4.6, 0.9, -2.4, DARK, T.BARK); cloud(s, 4.6, 3.6, -2.4, 0.8); cloud(s, 7.4, 4.8, -3.6, 1);
    for (const [x, z, k] of [[5.4, 2.4, 1], [6.3, 2, 0.9], [5.9, 3.1, 0.85], [-5.6, 1.4, 1]]) s.box(0.9 * k, 1.1 * k, 0.8 * k, x, 0.5 * k, z, '#e8e0cc', T.CLOTH, { c: 1 }).box(0.4 * k, 0.3 * k, 0.4 * k, x, 1.15 * k, z, WHITE, T.CLOTH, free);
    return ring(s.chest(-5.6, 3.6, 0.7).put('kei', -6.4, -4), 'klokje', 6, 8.2).light(0, 3, 5, '#ffd8a0', 12, 12);
  },
  /** De Schaapskooi van Pluis. Er zitten geen schapen in. Dat is het probleem. */
  schaap(s) {
    const w = PEN.w, z = PEN.z;
    s.fence(-w, z - w, w, z - w).fence(-w, z - w, -w, z + w).fence(w, z - w, w, z + w).fence(-w, z + w, -PEN.open, z + w).fence(PEN.open, z + w, w, z + w);
    for (const k of [-1, 1]) s.box(0.34, 2.6, 0.34, k * PEN.open, 1.3, z + w, DARK, T.BARK);
    s.box(PEN.open * 2 + 0.8, 0.34, 0.3, 0, 2.6, z + w, WOOD, T.PLANK, free); cloud(s, 0, 3.1, z + w, 0.5);
    // Een afdakje met hooi en een bak met regenwater
    s.box(6, 0.24, 2.6, 0, 2.6, z - w + 1.2, '#c8a858', T.THATCH, { r: [0.14, 0, 0], c: 0 }); for (const k of [-1, 1]) s.box(0.24, 2.4, 0.24, k * 2.8, 1.2, z - w + 2.2, DARK, T.BARK);
    s.put('hooibaal', -2.2, z - w + 1).put('hooibaal', 1.8, z - w + 0.9).box(1.8, 0.5, 0.8, 2.8, 0.25, z + 1, '#7a5a38', T.PLANK).box(1.5, 0.06, 0.5, 2.8, 0.5, z + 1, '#6ab8f0', T.WATER, { c: 0, glow: 0.2 });
    chalet(s, -9, -4, 5, 4.4, 2.8, { roof: '#5a8ac8', shut: '#c8483a' });
    s.moving.push({ kind: 'kudde', x: 0, y: 0, z: 0 }); sign(s, 4.4, z + w + 1.6);
    return ring(s.chest(-6, -0.6, 0.6), 'klokje', 8, 14).lamp(-5.8, 1.6);
  },
  /** Het Ballonveld: hier stijgt alles op, behalve de kaartjesverkoper. */
  ballon(s) {
    s.moving.push({ kind: 'ballonnen', x: 0, y: 0, z: 0, list: [[0, -3, 2.9, 19, 0], [-8, 3, 2.4, 6, 1], [8.4, 1, 2.7, 8, 2], [-5, -9, 2.2, 10, 3], [7, -9, 2.4, 13, 4]] });
    for (const [x, z] of [[-8, 3], [8.4, 1], [-5, -9], [7, -9]]) s.box(1, 0.4, 1, x, 0.2, z, '#8a94a8', T.METAL, { r: [0, x, 0] }).box(0.3, 0.6, 0.3, x, 0.5, z, '#5a6478', T.METAL, free);
    s.box(2.6, 2.4, 2, -10, 1.2, -4, RED, T.PLANK).box(2.4, 0.9, 0.1, -10, 1.6, -2.96, CREAM, T.CLOTH, free); for (let i = 0; i < 5; i++) s.box(0.64, 0.16, 2.8, -11.28 + i * 0.64, 2.6, -3.6, i % 2 ? CREAM : RED, T.CLOTH, { r: [0.12, 0, 0], c: 0 });
    // Een ballon die nog opgeblazen moet worden
    for (let i = 0; i < 7; i++) s.box(1.1, 0.4 + sin(i * 0.5) * 0.5, 4 - abs(i - 3) * 0.5, 4 + i, 0.3, 8, i % 2 ? CREAM : '#5ac08a', T.CLOTH, { r: [0, 0.3, 0], c: 0 });
    s.box(2, 0.9, 2, 1.8, 0.45, 8.6, '#b98a4e', T.THATCH);
    return ring(s.chest(10, -5, -0.8), 'krat', 4, 11, 0.8);
  },
  /** De Windpost: brieven gaan hier niet mee met de post, ze worden afgeschoten. */
  post(s) {
    chalet(s, 0, -5, 8, 5.4, 3.6, { wall: '#d85a4a', roof: '#3f6aa8', shut: CREAM });
    s.box(4, 1, 0.16, 0, 4.1, -2.1, CREAM, T.PLANK, free).box(1.2, 0.7, 0.2, 0, 4.1, -2, WHITE, T.PLAIN, free).box(0.9, 0.08, 0.24, 0, 4.2, -2, RED, T.PLAIN, { r: [0, 0, 0.5], c: 0 });
    // Een mast met een windzak, en postzakken
    s.box(0.24, 8, 0.24, -6.4, 4, -1, '#e8e4dc', T.PLANK, { c: 1 }); for (let i = 0; i < 5; i++) s.box(0.7, 0.8 - i * 0.1, 0.8 - i * 0.1, -5.9 + i * 0.66, 7.6 - i * 0.1, -1, i % 2 ? CREAM : RED, T.CLOTH, free);
    for (const [x, z, k] of [[3.4, -1, 1], [4.4, -1.4, 0.9], [-3.6, -1.2, 1]]) s.box(1.1 * k, 1.1 * k, 0.9 * k, x, 0.5 * k, z, '#c8b48a', T.CLOTH, { c: 1 }).box(0.5, 0.34, 0.05, x, 0.6 * k, z + 0.47 * k, WHITE, T.PLAIN, free);
    s.moving.push({ kind: 'koker', x: -7, y: 0, z: 6.4, to: [-92, -36], naam: 'naar De Slapende Reus', k: 1 }, { kind: 'koker', x: 0, y: 0, z: 8.4, to: [0, -100], naam: 'naar Het Luchtkasteel', k: 0 }, { kind: 'koker', x: 7, y: 0, z: 6.4, to: [-108, 14], naam: 'naar De Omgekeerde Waterval', k: 3 });
    return ring(s.chest(6.4, -4.4, -0.6), 'klokje', 6, 10.6).lamp(-2.4, 0.6).lamp(2.4, 0.6);
  },
  /** De Omgekeerde Waterval. Het water wil hier graag naar huis, en dat is boven. */
  waterval(s) {
    oct(s, 5, 0.5, 0, ROCK, T.STONE); oct(s, 4.2, 0.12, 0.46, '#7accff', T.WATER, { c: 0, glow: 0.25 });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI; if (i % 5 === 0) continue; s.box(rand(1, 1.7, s.rng), rand(0.8, 1.7, s.rng), rand(0.9, 1.4, s.rng), sin(a) * 4.9, 0.6, cos(a) * 4.9, i % 2 ? STONE : ROCK, T.STONE, { r: [0, a, 0] }); }
    s.moving.push({ kind: 'waterval', x: 0, y: 0.5, z: 0 }); sign(s, 3.4, 6.4);
    return ring(s.chest(6, 4, -0.7), 'klokje', 7, 7.4, 0.3);
  },
  /** Het eilandje boven de waterval: hier begint het water. Of hier houdt het op. */
  topje(s) {
    oct(s, 2.4, 0.4, 0, ROCK, T.STONE); oct(s, 1.9, 0.1, 0.34, '#7accff', T.WATER, { c: 0, glow: 0.3 });
    s.moving.push({ kind: 'koker', x: 4.4, y: 0, z: -1.4, to: [-104, 14], naam: 'terug naar beneden', k: 3 });
    return ring(s.chest(-3.4, 2.4, 0.9), 'klokje', 5, 4.6, 0.5);
  },
  /** De Maan aan een Touwtje. */
  maan(s) {
    oct(s, 3, 0.3, 0, STONE, T.BLOCK); s.box(0.8, 1.1, 0.8, 0, 0.55, 0, '#5a6478', T.METAL).box(1.1, 0.3, 1.1, 0, 0.3, 0, '#8a94a8', T.METAL, free);
    s.moving.push({ kind: 'maan', x: 0, y: 1, z: 0 }, { kind: 'shrine', x: -5.4, y: 1.5, z: -3 });
    s.box(1.6, 0.5, 1.6, -5.4, 0.25, -3, STONE, T.BLOCK);
    // Een hangmat voor wie wil wachten tot het nacht is
    for (const k of [-1, 1]) s.box(0.3, 2.4, 0.3, 5 + k * 1.9, 1.2, -2, DARK, T.BARK); for (let i = -2; i <= 2; i++) s.box(0.7, 0.08, 1.1, 5 + i * 0.66, 0.8 + i * i * 0.16, -2, i % 2 ? RED : CREAM, T.CLOTH, { r: [0, 0, i * 0.2], c: 0 });
    return ring(s.chest(3.6, 4.4, -0.5), 'ster', 7, 7);
  },
  /** Het Vliegerbos: elke vlieger die ooit is losgeraakt, komt hier terecht. */
  vlieger(s) {
    const spots = [[-6, -3, 12, 0], [5, -6, 15, 1], [-2, 6, 10, 2], [8, 3, 13, 3], [-8, 5, 16, 4]];
    s.moving.push({ kind: 'vliegers', x: 0, y: 0, z: 0, list: spots });
    for (const [x, z, , k] of spots) { s.put('watboom', x, z, { s: 1.2 }); const [a, b] = STRIPES[(k + 2) % 5]; s.box(1.2, 1.2, 0.08, x + 0.8, 4.4, z + 1.3, a, T.CLOTH, { r: [0.3, 0.4, 0.7], c: 0 }).box(0.6, 0.6, 0.1, x + 0.8, 4.4, z + 1.32, b, T.CLOTH, { r: [0.3, 0.4, 0.7], c: 0 }); }
    for (let i = 0; i < 3; i++) s.box(0.2, 0.2, 2.4, -1 + i, 0.2, 0, WOOD, T.PLANK, { r: [0, i * 0.5, 0], c: 0 });
    return s.chest(1, -1.4, 0).put('krat', 2.6, -1.6);
  },
  /** De Dondersmidse: hier wordt de bliksem geslagen, en als hij te slap is gaat hij terug in het vuur. */
  smidse(s) {
    oct(s, 7.4, 0.36, 0, '#6a7090', T.COBBLE);
    s.box(4.4, 1, 2.6, 0, 1.6, -1.6, '#5a6480', T.METAL).box(1.6, 1, 1.6, 0, 0.8, -1.6, '#4a5268', T.METAL).box(3, 0.5, 2.2, 0, 0.5, -1.6, '#4a5268', T.METAL).box(1.6, 0.6, 1.2, 2.8, 1.8, -1.6, '#5a6480', T.METAL);
    s.moving.push({ kind: 'smidse', x: 0, y: 0, z: -1.6 });
    for (const [x, z, h] of [[-6, -5, 8], [6, -5, 9], [-7, 3, 7], [7, 3, 7.4]]) { s.box(0.5, h, 0.5, x, h / 2, z, '#8a94b8', T.METAL).box(1, 0.4, 1, x, 0.5, z, '#4a5268', T.METAL, free); for (let i = 0; i < 4; i++) s.box(1.3 - i * 0.2, 0.16, 1.3 - i * 0.2, x, h * 0.5 + i * 0.7, z, YELLOW, T.METAL, free); s.box(0.7, 0.7, 0.7, x, h + 0.3, z, '#a8d8ff', T.FACET, { r: [0.6, 0.78, 0], glow: 1.8, c: 0 }).light(x, h, z, '#8fc8ff', 9, 12); }
    // Klaarliggende bliksems, netjes in een rek
    s.box(3.4, 0.2, 0.8, -4, 1.3, -6.4, DARK, T.PLANK); for (let i = 0; i < 4; i++) s.box(0.16, 1.2, 0.12, -5.2 + i * 0.8, 1.9, -6.4, '#ffe24a', T.PLAIN, { r: [0, 0, 0.5], glow: 1.4, c: 0 }).box(0.16, 1, 0.12, -5 + i * 0.8, 1.2, -6.4, '#ffe24a', T.PLAIN, { r: [0, 0, 0.5], glow: 1.4, c: 0 });
    return s.chest(4.6, -5.6, -0.5).light(0, 3, 0, '#9ad0ff', 12, 12);
  },
  /** De Slapende Reus: de grootvader van Bulder. Hij ligt hier al zo lang dat er gras op zijn deken groeit. */
  reus(s) {
    const SK = '#e8b48c', B = '#f0eef4', bed = [];
    // Kussen, hoofd en baard; het hoofd ligt naar achteren (-z)
    s.box(12, 1.6, 7, 0, 0.7, -9.4, '#f6f0ff', T.CLOTH).box(11, 0.6, 6, 0, 1.6, -9.4, WHITE, T.CLOTH);
    s.box(6.2, 4.4, 5.6, 0, 3.8, -9, SK, T.PLAIN).box(1.7, 2, 1.8, 0, 6.8, -8.7, shade(SK, 0.94), T.PLAIN, { c: 1 }).box(1.2, 0.8, 1.2, 0, 8, -8.7, '#e89a86', T.PLAIN, free); for (const k of [-1, 1]) s.box(1, 1.6, 1.5, k * 3.5, 3.8, -8.6, shade(SK, 0.92), T.PLAIN, { c: 1 }).box(1.7, 0.4, 0.7, k * 1.6, 6.1, -9.9, shade(SK, 0.82), T.PLAIN, free).box(1.8, 0.5, 0.6, k * 1.6, 6.24, -10.9, B, T.THATCH, { r: [0, k * 0.2, 0], c: 0 }).box(1.4, 0.2, 1.2, k * 2, 6.06, -8, '#e89a86', T.PLAIN, free);
    s.box(4.4, 1, 2, 0, 5.6, -7, B, T.THATCH, free).box(5.6, 3, 3.2, 0, 3.6, -5.4, B, T.THATCH).box(4.4, 2.2, 3, 0, 3, -3, B, T.THATCH).box(1.6, 0.24, 0.6, 0, 6.14, -7.1, '#8a3a3a', T.PLAIN, free);
    // Slaapmuts met een kwast die van het kussen valt
    for (let i = 0; i < 6; i++) s.box(5.8 - i * 0.9, 4.2 - i * 0.62, 1.3, i * 0.6, 3.8 - i * 0.44, -12.2 - i * 1.1, i % 2 ? CREAM : BLUE, T.CLOTH, i > 3 ? free : undefined); s.box(1.5, 1.5, 1.5, 4.4, 1, -18, YELLOW, T.CLOTH, { r: [0.3, 0.5, 0], c: 1 });
    // De lappendeken gaat op en neer; de rand blijft liggen
    const P = ['#5a8ac8', '#e8a04a', '#6ab87a', '#d86a7a', '#f0e0b8', '#8a6ab8'];
    for (let j = 0; j < 6; j++) for (let i = -3; i <= 3; i++) { const h = 3.6 - i * i * 0.26 - abs(j - 2) * 0.24; bed.push([2, h, 2.5, i * 1.96, h / 2, -2.4 + j * 2.46, P[(i + 3 + j * 2) % 6], T.CLOTH, { c: 1 }]); }
    for (const [w, h, d, x, y, z] of bed) s.box(w - 0.1, h - 0.5, d, x, y - 0.3, z, '#8a7a9a', T.CLOTH);
    s.moving.push({ kind: 'slaper', x: 0, y: 0, z: 0, parts: bed.map(([w, h, d, x, y, z, c, t]) => [w, h, d, x, y, z, c, t]) });
    for (const k of [-1, 1]) { s.box(2.2, 3.4, 1.6, k * 2.4, 1.7, 13.4, SK, T.PLAIN); for (let i = 0; i < 4; i++) s.box(0.5, 0.7, 0.8, k * 2.4 - 0.8 + i * 0.54, 3.6 - i * 0.12 * k, 13.7, shade(SK, 0.95), T.PLAIN, free); }
    s.box(2.4, 1.4, 3.2, 8.6, 0.7, 10, RED, T.CLOTH).box(1.8, 0.6, 1.4, 8.6, 1.6, 9, WHITE, T.CLOTH, free); // één pantoffel; de andere is hij al dertig jaar kwijt
    return s.chest(9, 3, -1.2).put('kei', -9, 6).light(0, 9, -3, '#ffe8c0', 14, 16);
  },
  /** De Pot Goud, aan het eind van de regenboog. Hij is echt. Dat valt iedereen tegen, want nu moet je hem ook tillen. */
  goud(s) {
    oct(s, 2.4, 0.4, 0, '#2a2a34', T.METAL); oct(s, 3, 1.8, 0.4, '#343440', T.METAL); oct(s, 2.7, 0.5, 2.1, '#2a2a34', T.METAL); oct(s, 3.1, 0.3, 2.5, '#4a4a58', T.METAL);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.38; s.box(0.7, 0.24, 0.7, sin(a) * r, 2.9 + (1 - r / 2.8) * 1.3, cos(a) * r, i % 3 ? YELLOW : '#ffe27a', T.METAL, { r: [rand(-0.5, 0.5, s.rng), a, rand(-0.5, 0.5, s.rng)], glow: 0.4, c: 0 }); }
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 3.6 + (i % 7) * 0.5; s.box(0.4, 0.1, 0.4, sin(a) * r, 0.06, cos(a) * r, YELLOW, T.METAL, { r: [0, a, 0], glow: 0.4, c: 0 }); }
    s.moving.push({ kind: 'koker', x: 0, y: 0, z: -6, to: [70, 56], naam: 'terug naar de Windpost', k: 2 });
    return ring(s.chest(-4.4, 3.4, 0.6).chest(4.4, 3.4, -0.6), 'klokje', 9, 7).light(0, 4.6, 0, '#ffd84a', 26, 18);
  },
  /** Het nest van De Dondervogel, met drie eieren die af en toe knetteren. */
  nest(s) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI + j * 0.2, r = 3.7 + j * 0.42; s.box(2.6, 0.34, 0.4, sin(a) * r, 0.2 + j * 0.42, cos(a) * r, i % 3 ? '#7a5a3e' : '#94704a', T.BARK, { r: [rand(-0.2, 0.2, s.rng), a + rand(-0.4, 0.4, s.rng), rand(-0.3, 0.3, s.rng)], c: j === 3 && i % 2 ? 1 : 0 }); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; if (i > 1 && i < 15) s.box(1.7, 1.7, 0.5, sin(a) * 4.5, 0.85, cos(a) * 4.5, '#6a4a34', T.BARK, { r: [0, a, 0], c: 1 }); }
    oct(s, 3.6, 0.3, 0, '#c8a868', T.THATCH, free);
    for (const [x, z, c] of [[-1.3, -1, '#a8c8f0'], [1.2, -1.2, '#c8b8f0'], [0, 0.8, '#a8e0f0']]) for (let i = 0; i < 5; i++) { const w = [1, 1.4, 1.5, 1.2, 0.7][i]; s.box(w, 0.46, w, x, 0.5 + i * 0.42, z, i % 2 ? c : shade(c, 0.94), T.FACET, { r: [0, i * 0.4, 0], glow: 0.35, c: i < 4 ? 1 : 0 }); }
    // De boom waar de bliksem zo graag in slaat
    s.box(0.9, 7, 0.9, -7, 3.5, -5, '#3a3440', T.BARK); bar(s, [-7, 5, -5], [-9.4, 8, -4.4], 0.4, '#3a3440', T.BARK); bar(s, [-7, 6, -5], [-5, 9, -6], 0.4, '#3a3440', T.BARK); for (let i = 0; i < 5; i++) s.box(0.12, 0.8, 0.1, -6.5, 1.4 + i, -4.5, '#ffe24a', T.PLAIN, { r: [0, 0, i % 2 ? 0.5 : -0.5], glow: 1.6, c: 0 });
    return s.chest(0, 6.6, 0).light(0, 2.4, 0, '#a8d0ff', 14, 12);
  },
  /** Het Nachtlampje: een lamp in de vorm van een paddenstoel, zoals er een naast elk kinderbed staat. Deze is vijftien meter hoog. */
  lamp(s) {
    const H = 9.6;
    oct(s, 5, 0.5, 0, '#f4ecd8', T.BLOCK); oct(s, 4.2, 0.4, 0.5, YELLOW, T.METAL);
    for (let i = 0; i < 6; i++) oct(s, 2.5 - sin(i * 0.5) * 0.4, H / 6 + 0.04, 0.8 + (i * H) / 6, i % 2 ? '#fff6e4' : CREAM, T.CLOTH, i ? free : undefined);
    s.box(1.2, 2.2, 0.3, 0, 2, 2.5, '#5ac08a', T.PLANK, free).box(0.14, 0.14, 0.14, 0.36, 2, 2.7, YELLOW, T.METAL, free); for (const [x, y] of [[-1.1, 5], [1.1, 6.4], [-0.7, 8]]) s.box(0.7, 0.8, 0.2, x, y, 2.2, LAMP, T.WINDOW, { fit: true, glow: 0.7, c: 0 });
    // De hoed, met stippen. Onderaan is hij open, daar zit de vlam
    for (let i = 0; i < 6; i++) oct(s, 6.8 * cos(i * 0.27) + 0.1, 1.02, H + 2.6 + i * 0.98, i ? (i % 2 ? '#e0503f' : RED) : CREAM, T.CLOTH, free); for (let q = 0; q < 8; q++) { const a = (q * PI) / 4 + 0.2, u = q % 2 ? 1 : 3, r = 6.8 * cos(u * 0.27) + 0.2; s.box(1.4 - u * 0.12, 0.9, 0.24, sin(a) * r, H + 3 + u * 0.98, cos(a) * r, WHITE, T.CLOTH, { r: [0, a, 0], c: 0 }); }
    for (let q = 0; q < 4; q++) { const a = (q * PI) / 2 + 0.78; s.box(0.3, 2.6, 0.3, sin(a) * 1.8, H + 1.7, cos(a) * 1.8, YELLOW, T.METAL, free); }
    s.moving.push({ kind: 'baken', x: 0, y: H + 1.7, z: 0 }, { kind: 'vuur', x: -3.4, y: 0.9, z: 3 });
    // Een snoer met een stekker. Het stopcontact is er nooit gekomen
    for (let i = 0; i < 9; i++) s.box(0.3, 0.22, 0.9, 3.6 + i * 0.5, 0.1, 2 + sin(i * 0.8) * 0.8 + i * 0.3, '#3a3440', T.PLAIN, { r: [0, 0.9 + cos(i * 0.8) * 0.5, 0], c: 0 }); s.box(0.8, 0.6, 0.8, 8.3, 0.3, 5, '#2a2438').box(0.1, 0.12, 0.5, 8.1, 0.3, 5.6, '#c8c8d8', T.METAL, free).box(0.1, 0.12, 0.5, 8.5, 0.3, 5.6, '#c8c8d8', T.METAL, free);
    return ring(s.chest(5.4, -2, -1), 'ster', 6, 8.4).light(0, 3.4, 5, '#ffd8a0', 16, 14);
  },
};

/** Het Luchtkasteel. De voordeur is voor reuzen, maar onderin zit een luikje voor de kat. */
export function gate(s) {
  const W = '#e4e9f8', B = '#5f86cc', DOOR = '#a86a3e', H = 12.4;
  oct(s, 8.4, 0.34, 0, STONE, T.BLOCK);
  // De deur, met planken, een klopper en het luikje
  for (let i = -4; i <= 4; i++) if (abs(i) > 1) s.box(0.98, H, 0.6, i, H / 2, -0.7, i % 2 ? DOOR : shade(DOOR, 0.92), T.PLANK); else s.box(0.98, H - 3.8, 0.6, i, 3.8 + (H - 3.8) / 2, -0.7, i % 2 ? DOOR : shade(DOOR, 0.92), T.PLANK);
  for (const y of [5.4, 10.6]) s.box(9.2, 0.7, 0.8, 0, y, -0.7, '#5a6480', T.METAL, free);
  s.box(3.5, 0.34, 0.5, 0, 3.8, -0.4, YELLOW, T.METAL, free); for (const k of [-1, 1]) s.box(0.3, 3.8, 0.5, k * 1.6, 1.9, -0.4, YELLOW, T.METAL, free).box(0.8, 0.8, 0.3, k * 0.9, 4.6, -0.3, YELLOW, T.METAL, { r: [0, 0, PI / 4], c: 0 }); s.box(1.5, 1.2, 0.3, 0, 4.5, -0.3, YELLOW, T.METAL, free); // een kattenkop van koper
  s.box(1.6, 1.6, 0.4, 0, 8, -0.2, YELLOW, T.METAL, free).box(0.4, 1.4, 0.4, 0, 7.2, 0.1, '#c89a3a', T.METAL, free).box(1, 1, 0.7, 3.4, 6.4, -0.2, YELLOW, T.METAL, free);
  // De poort eromheen en twee torens
  for (const k of [-1, 1]) {
    s.box(1.8, H + 2, 2.4, k * 5.6, H / 2 + 1, -1.2, W, T.BLOCK);
    oct(s, 3.4, H + 6, 0, W, T.BLOCK, undefined, k * 9.6, -3); for (const y of [5, 11, 16.6]) oct(s, 3.6, 0.4, y, YELLOW, T.METAL, free, k * 9.6, -3); for (const y of [7.6, 13.4]) s.box(1.2, 2.2, 0.3, k * 9.6, y, 0.5, LAMP, T.WINDOW, { fit: true, glow: 1, c: 0 });
    for (let i = 0; i < 7; i++) oct(s, 4.1 - i * 0.58, 1.1, H + 6 + i * 1.04, i % 2 ? B : shade(B, 0.92), T.ROOF, free, k * 9.6, -3); s.box(0.2, 3, 0.2, k * 9.6, H + 14.6, -3, DARK, T.BARK, free).box(2, 1, 0.08, k * 9.6 + 1.1, H + 15.4, -3, RED, T.CLOTH, free);
    cloud(s, k * 13, 1, -1, 1.7); cloud(s, k * 10, 0.5, 3.4, 1.1, SHADE);
  }
  s.box(13, 1.6, 2.4, 0, H + 1.4, -1.2, W, T.BLOCK).box(13.4, 0.4, 2.8, 0, H + 2.3, -1.2, YELLOW, T.METAL, free); for (let i = -4; i <= 4; i++) s.box(0.9, 1.3, 1, i * 1.5, H + 3.1, -0.6, W, T.BLOCK, free);
  // Achter de poort: de rest van het kasteel, in de wolken
  s.box(20, 16, 10, 0, 8, -12, '#d4dcf2', T.BLOCK); for (let i = 0; i < 6; i++) s.box(21 - i * 3.4, 1.4, 11 - i * 1.2, 0, 16.6 + i * 1.34, -12, i % 2 ? B : shade(B, 0.92), T.ROOF, free);
  oct(s, 3.8, 27, 0, W, T.BLOCK, undefined, 0, -19); for (let i = 0; i < 8; i++) oct(s, 4.6 - i * 0.56, 1.2, 27 + i * 1.14, i % 2 ? RED : shade(RED, 0.92), T.ROOF, free, 0, -19); s.box(1.8, 2.6, 0.3, 0, 22, -15.1, LAMP, T.WINDOW, { fit: true, glow: 1.3, c: 0 });
  for (const [x, y, z, k] of [[-12, 2, -14, 2.6], [12, 3, -15, 2.8], [0, 1, -25, 3], [-7, 9, -20, 1.6], [8, 12, -19, 1.7]]) cloud(s, x, y, z, k);
  // Wat er bij elke voordeur staat: een mat, twee flessen melk, een krant en laarzen
  s.box(6, 0.16, 2.4, 0, 0.42, 3.4, '#8a6a3e', T.THATCH, free).box(4.4, 0.05, 0.3, 0, 0.52, 3.4, '#4a3420', T.PLAIN, free);
  for (const [x, z] of [[4.6, 1.6], [6, 2.2]]) s.box(1, 2.2, 1, x, 1.4, z, '#eef6ff', T.ICE).box(0.6, 0.7, 0.6, x, 2.8, z, '#eef6ff', T.ICE, free).box(0.7, 0.24, 0.7, x, 3.2, z, BLUE, T.METAL, free);
  for (const k of [0, 1]) s.box(1.3, 2.8, 1.4, -4.8 - k * 1.7, 1.7, 1.4, '#5a3a2a', T.CLOTH).box(1.3, 1, 2.3, -4.8 - k * 1.7, 0.8, 2, '#5a3a2a', T.CLOTH);
  s.box(2.6, 0.7, 0.7, 2.4, 0.7, 5.4, '#e8e4d8', T.CLOTH, { r: [0, 0.4, 0] }).box(0.3, 0.76, 0.76, 2.4, 0.7, 5.4, RED, T.CLOTH, { r: [0, 0.4, 0], c: 0 });
  return s.light(0, 3, 4, '#ffe8b0', 24, 16).light(-9.6, 8, 3, '#ffd8a0', 10, 12).light(9.6, 8, 3, '#ffd8a0', 10, 12);
}
