// Bouwwerken van de Spiegelvlakte. Wat hier staat, is het gewone deel. Alles wat alleen in de spiegel bestaat, of pas als je
// even niet kijkt, staat in world/lightwork.js en komt hier in `moving`. Alles kijkt naar +z.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { TINTS } from '../world/props_zout.js';
import { mulberry, pick, rand } from '../core/util.js';

const { asin, atan2, cos, floor, hypot, sin, PI } = Math, free = { c: 0 };
export const SALT = '#f4f0f8', SHADE = '#d6cfe4', GOLD = '#e8bf6a', PINK = '#f0b0cc', SKY = '#a8d4f4', GLASS = '#dcecfa', DRIFT = '#b8a898', LAMP = '#ffe2b0';
/** Een balk van a naar b. */
export function bar(s, [x0, y0, z0], [x1, y1, z1], w, c, tex = T.PLANK, o = free) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = hypot(dx, dy, dz);
  return s.box(w, l, w, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c, tex, { ...o, r: [atan2(dz, dy), 0, -asin(dx / l)] });
}
/** Een achthoekige schijf of toren met halve breedte R, van y tot y + h. */
export const oct = (s, R, h, y, c, tex, o, x = 0, z = 0) => { for (let q = 0; q < 4; q++) s.box(R * 2, h - q * 0.012, R * 0.828, x, y + h / 2 - q * 0.006, z, c, tex, { ...o, r: [0, (q * PI) / 4, 0] }); return s; };
/** Een kegel van zout, zoals de werkers ze opscheppen. */
function heap(s, x, z, k, c = SALT) { for (let i = 0; i < 5; i++) { const w = k * (1 - i * 0.19); s.box(w * 2, k * 0.34, w * 2, x, k * (0.13 + i * 0.3), z, i % 2 ? c : shade(c, 0.95), T.SALT, { r: [0, i * 0.5 + x, 0] }); } return s; }
/** Een ondiep bekken met een rand. */
function basin(s, x, z, w, d, c, glow = 0.12) {
  for (const k of [-1, 1]) s.box(w, 0.42, 0.34, x, 0.18, z + k * (d / 2 - 0.17), SALT, T.SALT).box(0.34, 0.42, d - 0.6, x + k * (w / 2 - 0.17), 0.18, z, SALT, T.SALT);
  return s.box(w - 0.6, 0.1, d - 0.6, x, 0.2, z, c, T.WATER, { glow, c: 0 });
}
/** Een huisje met witte muren en een dak van blauwe pannen. Voorkant is +z. */
export function cottage(s, x, z, w, d, h, { wall = '#fbf6f4', roof = '#6a9ad0', door = '#4a7ab8', wood = '#c8b8a8', open = 0 } = {}) {
  const F = d / 2, side = open ? (w - open) / 2 : w;
  if (open) { // een huis waar je in kunt
    s.box(w, h, 0.34, x, h / 2, z - F, wall, T.PLAIN); for (const k of [-1, 1]) s.box(0.34, h, d, x + k * (w / 2 - 0.17), h / 2, z, wall, T.PLAIN).box(side, h, 0.34, x + k * (open + side) / 2, h / 2, z + F, wall, T.PLAIN);
    s.box(open, h - 2.7, 0.34, x, (h + 2.7) / 2, z + F, wall, T.PLAIN);
  } else s.box(w, h, d, x, h / 2, z, wall, T.PLAIN).box(1.1, 2, 0.12, x, 1, z + F + 0.03, door, T.PLANK, free).box(0.1, 0.1, 0.1, x + 0.36, 1, z + F + 0.12, GOLD, T.METAL, free);
  s.box(w + 0.3, 0.4, d + 0.3, x, 0.06, z, SHADE, T.BLOCK, free);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.3, h, 0.3, x + a * (w / 2), h / 2, z + b * F, wood, T.PLANK, free);
  const n = Math.ceil(w / 2 / 0.62);
  for (let i = 0; i < n; i++) s.box(w + 0.9 - i * 1.24, 0.46, d + 0.9, x, h + 0.2 + i * 0.44, z, i % 2 ? shade(roof, 0.92) : roof, T.ROOF, i ? free : undefined);
  s.box(0.44, 0.24, d + 1.1, x, h + 0.24 + n * 0.44, z, wood, T.PLANK, free);
  for (const k of [-1, 1]) if (w > 4) s.box(1, 1.1, 0.1, x + k * (w / 2 - 1), 1.6, z + F + (open ? 0.18 : 0.03), LAMP, T.WINDOW, { fit: true, glow: 0.8, c: 0 }).box(1.2, 0.14, 0.3, x + k * (w / 2 - 1), 1, z + F + 0.14, wood, T.PLANK, free).box(0.24, 0.24, 0.24, x + k * (w / 2 - 1) - 0.2, 1.18, z + F + 0.2, pick(['#f08ab0', '#ffd86a', '#8ac8f0'], s.rng), T.LEAVES, free);
  return s;
}
/** Een lamp op een paal, met een kap van glas. */
const post = (s, x, z, h = 2.6, c = LAMP) => s.box(0.16, h, 0.16, x, h / 2, z, '#efe6ea', T.PLANK, { c: 1 }).box(0.34, 0.44, 0.34, x, h + 0.2, z, c, T.FACET, { glow: 1.1, c: 0 }).box(0.46, 0.08, 0.46, x, h + 0.46, z, GOLD, T.METAL, free).light(x, h + 0.2, z, c, 11, 11);
/** Een schip op het droge; hoe langer het ligt, hoe meer zout eraan groeit. */
function wreck(s, x, z, rot, k, c) {
  const co = cos(rot), si = sin(rot), at = (a, b) => [x + a * co + b * si, z - a * si + b * co], put = (w, h, d, a, y, b, col, tex, o = {}) => { const [px, pz] = at(a, b); return s.box(w * k, h * k, d * k, px, y * k, pz, col, tex, { ...o, r: [o.r?.[0] || 0, rot + (o.r?.[1] || 0), o.r?.[2] || 0] }); };
  const P = (a, b) => [a * k, b * k];
  put(8.6, 0.9, 1.7, ...[0, 0.2, 0], shade(c, 0.7), T.PLANK); put(9.6, 1.2, 3, 0, 1.1, 0, c, T.PLANK); put(9.2, 0.14, 2.7, 0, 1.74, 0, '#b89878', T.PLANK);
  put(1.4, 1.1, 2, ...[P(5.1, 0)[0], 1.5, 0], c, T.PLANK, { c: 1 }); put(1, 0.9, 1.1, P(6, 0)[0], 1.8, 0, shade(c, 1.1), T.PLANK, { c: 1 });
  put(2.4, 1.5, 2.9, P(-3.9, 0)[0], 2.5, 0, shade(c, 1.12), T.PLANK); put(2.8, 0.16, 3.2, P(-3.9, 0)[0], 3.3, 0, '#c8a884', T.PLANK);
  for (const b of [-1, 1]) { put(6, 0.7, 0.16, P(1.4, 0)[0], 2.1, b * 1.42 * k, shade(c, 1.1), T.PLANK); put(6.1, 0.12, 0.22, P(1.4, 0)[0], 2.48, b * 1.42 * k, GOLD, T.METAL, free); }
  put(0.34, 6.4, 0.34, P(0.8, 0)[0], 4.9, 0, '#8a6a4c', T.BARK, { c: 1 }); put(0.16, 0.16, 4.6, P(0.8, 0)[0], 7.2, 0, '#7a5a40', T.BARK, free); put(0.9, 0.5, 0.9, P(0.8, 0)[0], 8, 0, c, T.PLANK, free);
  // Zout dat eraan omhoog kruipt
  for (let i = 0; i < 9; i++) { const a = rand(-5, 5, s.rng), b = (i % 2 ? 1 : -1) * rand(1.4, 2, s.rng), h = rand(0.5, 1.5, s.rng); put(rand(0.8, 1.8, s.rng), h, rand(0.5, 1, s.rng), a * k, h / 2 - 0.1, b * k, i % 3 ? SALT : '#f6dce8', T.SALT, free); }
  return at;
}

/** Zo hoog is het platform van de Zonnespiegel. */
export const TOWER_TOP = 15.2;
export const SITES = {
  /** De Zonnespiegel: een toren van zoutblokken met een trap eromheen. Bovenop draait een schotel met de zon mee. */
  spiegel(s) {
    oct(s, 8.6, 0.5, 0, SALT, T.SALT); oct(s, 7.4, 0.45, 0.45, SHADE, T.BLOCK);
    for (const [y, R, c] of [[0.6, 3.9, '#fbf5f8'], [5.4, 3.7, '#f8e6ee'], [10.2, 3.5, '#fbf5f8']]) { oct(s, R, 4.9, y, c, T.BLOCK); oct(s, R + 0.16, 0.34, y + 4.6, GOLD, T.METAL, free); }
    for (let q = 0; q < 8; q++) for (const y of [3.4, 8.2, 13]) { const a = (q * PI) / 4; s.box(0.9, 1.6, 0.2, sin(a) * 3.92, y, cos(a) * 3.92, LAMP, T.WINDOW, { r: [0, a, 0], fit: true, glow: 0.7, c: 0 }).box(1.2, 0.18, 0.4, sin(a) * 3.95, y - 0.9, cos(a) * 3.95, GOLD, T.METAL, { r: [0, a, 0], c: 0 }); }
    // De trap: dertig treden, ruim anderhalve ronde
    const N = 29, step = 0.345, from = 0.5;
    for (let i = 0; i < N; i++) {
      const a = from + i * step, y = 0.9 + (i + 1) * 0.49, x = sin(a), z = cos(a);
      s.box(2.7, 0.55, 2.3, x * 5.2, y - 0.275, z * 5.2, i % 2 ? SALT : '#eee6f2', T.SALT, { r: [0, a - PI / 2, 0] }).box(0.4, 0.5, 1.6, x * 4.4, y - 0.75, z * 4.4, SHADE, T.BLOCK, { r: [0, a - PI / 2, 0], c: 0 });
      if (i % 2) s.box(0.16, 0.95, 0.16, x * 6.4, y + 0.46, z * 6.4, GLASS, T.ICE, free).box(0.24, 0.24, 0.24, x * 6.4, y + 1.02, z * 6.4, i % 4 > 1 ? PINK : SKY, T.FACET, { glow: 0.9, c: 0 });
    }
    // Het platform, met een opening waar de trap uitkomt
    const H = TOWER_TOP, end = from + N * step;
    oct(s, 4.1, 0.5, H - 0.5, SHADE, T.MARBLE);
    for (let q = 0; q < 16; q++) { const a = (q * PI) / 8, off = Math.abs(((a - end + PI * 9) % (2 * PI)) - PI); if (off < 0.62) continue; s.box(0.26, 1.1, 0.26, sin(a) * 4, H + 0.5, cos(a) * 4, SALT, T.BLOCK).box(1.5, 0.16, 0.3, sin(a) * 3.95, H + 1.08, cos(a) * 3.95, GOLD, T.METAL, { r: [0, a, 0], c: 0 }).box(1.4, 0.7, 0.12, sin(a) * 3.95, H + 0.6, cos(a) * 3.95, GLASS, T.CLEAR, { r: [0, a, 0], leaf: true }); }
    s.box(1.5, 0.7, 1.5, 0, H + 0.35, 0, SALT, T.BLOCK).box(0.8, 0.9, 0.8, 0, H + 1.1, 0, GOLD, T.METAL).box(2, 0.34, 2, 0, H + 1.7, 0, GOLD, T.METAL, free).box(1.5, 0.3, 1.5, 0, H + 1.94, 0, shade(GOLD, 0.8), T.METAL, free);
    s.moving.push({ kind: 'schotel', x: 0, y: H, z: 0 }, { kind: 'baken', x: 0, y: H + 2.7, z: 0 }, { kind: 'vuur', x: -2.4, y: 0.9, z: 6.6 });
    s.box(0.5, 1.1, 0.5, -2.4, 1.44, 6.6, GOLD, T.METAL);
    // De deur, en banken van zout
    s.box(2.3, 3.1, 0.6, 0, 2.3, 3.9, GOLD, T.METAL, free).box(1.8, 2.7, 0.7, 0, 2.2, 3.9, '#5a7ab0', T.PLANK, free).box(0.9, 0.9, 0.76, 0, 2.6, 3.9, '#cfe2f4', T.MIRROR, { fit: true, c: 0 });
    return s.chest(3, 3.4, 0.6, H).chest(-5.4, -4.2, 2.4, 0.9).light(0, 3, 6.4, LAMP, 18, 14).light(0, H + 2, 3, LAMP, 12, 11).light(0, 6, -6, SKY, 10, 12);
  },

  /** De Zoutpannen, waar Anna al zestig jaar schept. Elk bekken heeft een andere kleur, en niemand weet waarom. */
  pannen(s) {
    const C = ['#ff9ac0', '#fff0f6', '#c8b0ff', '#ffc0a0', '#a8e4f8', '#ffb0d8'];
    for (let i = 0; i < 6; i++) basin(s, -6.6 + (i % 3) * 4.9, i < 3 ? 6.4 : 2.4, 4.6, 3.7, C[i]);
    cottage(s, -4.4, -6.4, 5.6, 4.6, 2.7);
    s.box(0.16, 1.7, 0.16, -7.6, 3.9, -7.6, '#e0d4d0', T.BLOCK, free); s.smoke.push([-6.4, 5.6, -7.4]);
    heap(s, 4.6, -5.6, 1.7); heap(s, 7.4, -3.4, 1.2, '#f8e2ec'); heap(s, 1.6, -7.8, 1.1); heap(s, 7.8, -7.6, 1.4);
    // Kruiwagen, harken en zakken
    s.box(1, 0.44, 1.4, 2, 0.6, -2.6, '#8ab0d8', T.PLANK, { r: [0, 0.6, 0] }).box(0.9, 0.24, 1.2, 2, 0.86, -2.6, SALT, T.SALT, { r: [0, 0.6, 0], c: 0 }).box(0.12, 0.5, 0.5, 2.5, 0.26, -1.9, '#6a5a50', T.BARK, { r: [0, 0.6, 0], c: 0 });
    for (const [x, z, r] of [[-0.6, -4, 0.3], [-1, -4.4, -0.2]]) { bar(s, [x, 0.1, z], [x + r, 2.3, z - 0.3], 0.07, '#c8a880'); s.box(0.8, 0.1, 0.1, x + r, 2.3, z - 0.3, '#c8a880', T.PLANK, free); }
    for (const [x, z] of [[-7.8, -3.4], [-7, -3.2], [-7.5, -3.9]]) s.box(0.64, 0.8, 0.5, x, 0.4, z, '#e8dcc8', T.CLOTH, { r: [0, x, 0] }).box(0.3, 0.16, 0.3, x, 0.86, z, '#d8c8b0', T.CLOTH, free);
    // Een pan soep, voor als ze terugkomt
    s.box(1.6, 0.7, 0.8, -1.4, 0.35, -8.6, '#c8b8a8', T.PLANK).box(0.6, 0.4, 0.6, -1.6, 0.9, -8.6, '#4a5a8a', T.METAL, free).box(0.5, 0.06, 0.5, -1.6, 1.1, -8.6, '#f0a050', T.MUD, free).box(0.07, 0.6, 0.07, -1.44, 1.3, -8.6, '#e8d8c0', T.PLANK, { r: [0, 0, -0.4], c: 0 });
    post(s, 0.4, 0.4); post(s, -8.6, 0.2);
    return s.chest(6, -6.8, -0.5).light(-4.4, 2.4, -3, LAMP, 10, 9);
  },

  /** De Lichttuin: een straal licht, vier spiegels die je kunt draaien, en een bloem die er al jaren op wacht. */
  licht(s) {
    oct(s, 9.4, 0.3, -0.16, SHADE, T.MARBLE); oct(s, 6.4, 0.32, -0.15, SALT, T.SALT);
    for (let q = 0; q < 12; q++) { // hagen van glas, met drie openingen
      if (q % 4 === 0) continue;
      const a = (q * PI) / 6, [c, l] = TINTS[q % 4], x = sin(a) * 8.6, z = cos(a) * 8.6;
      s.box(3.2, 1.5, 0.9, x, 0.75, z, c, T.CRYSTAL, { r: [0, a, 0] }).box(2.4, 0.5, 0.7, x, 1.7, z, l, T.FACET, { r: [0, a + 0.1, 0], c: 0 }).box(0.5, 2.6, 0.5, sin(a + 0.26) * 8.6, 1.3, cos(a + 0.26) * 8.6, SALT, T.BLOCK, { r: [0, a, 0] }).box(0.36, 0.36, 0.36, sin(a + 0.26) * 8.6, 2.8, cos(a + 0.26) * 8.6, l, T.FACET, { glow: 1, c: 0 });
    }
    s.moving.push({ kind: 'lichttuin', x: 0, y: 0.14, z: 0 });
    return s.light(0, 3, 0, '#fff0d0', 10, 12);
  },

  /** Een van de Twee Zusters. Boven is ze oud, en beneden, in de spiegel, is ze nog steeds negen. */
  zuster(s) {
    oct(s, 3.6, 0.7, 0, SALT, T.SALT); oct(s, 2.9, 0.5, 0.7, SHADE, T.BLOCK); oct(s, 2.3, 1, 1.2, SALT, T.MARBLE); oct(s, 2.44, 0.2, 2.1, GOLD, T.METAL, free);
    s.box(1.6, 0.7, 0.16, 0, 1.6, 2.32, GOLD, T.METAL, free).box(1.3, 0.44, 0.2, 0, 1.6, 2.32, '#6a5a80', T.GLYPH, free);
    s.moving.push({ kind: 'zuster', x: 0, y: 2.2, z: 0 });
    for (const k of [-1, 1]) s.box(0.5, 0.9, 0.5, k * 3.4, 0.9, 3, SALT, T.BLOCK).box(0.3, 0.3, 0.3, k * 3.4, 1.5, 3, LAMP, T.PLAIN, { glow: 2, c: 0 });
    return s.chest(-3.6, -3.4, 2.4, 0.1).light(0, 2.4, 4.4, LAMP, 16, 13);
  },

  /** De Herberg die er niet is. Wat er wel is: een loper, een tafel en Bob. */
  herberg(s) {
    for (let i = 0; i < 9; i++) s.box(3, 0.26, 1.02, 0, 0.17, 0.5 + i, i % 2 ? '#c84a5a' : '#b84050', T.CLOTH, { c: 1 }).box(0.2, 0.28, 1.02, -1.5, 0.17, 0.5 + i, GOLD, T.CLOTH, free).box(0.2, 0.28, 1.02, 1.5, 0.17, 0.5 + i, GOLD, T.CLOTH, free);
    // Het terras van Bob
    s.box(5, 0.24, 5, 5.4, 0.14, 6.4, '#c8b098', T.PLANK, { c: 1 }).box(1.6, 0.1, 1.2, 5.2, 1.08, 6, '#d8b890', T.PLANK, { c: 1 }).box(0.2, 0.9, 0.2, 5.2, 0.6, 6, '#8a6a4c', T.BARK, free);
    for (const [x, z] of [[3.9, 6], [6.5, 6], [5.2, 4.8]]) s.box(0.6, 0.5, 0.6, x, 0.5, z, '#b89070', T.PLANK);
    s.box(0.2, 0.34, 0.2, 5, 1.3, 6.2, '#e8f4ff', T.ICE, free).box(0.24, 0.3, 0.24, 5.5, 1.28, 5.8, '#f0c060', T.METAL, free).box(0.4, 0.06, 0.4, 4.7, 1.16, 5.8, '#ffffff', T.PLAIN, free);
    s.box(0.18, 3.4, 0.18, 6.9, 1.7, 8, '#c8b098', T.PLANK).box(2.6, 1, 0.14, 5.9, 3, 8, '#5a7ab0', T.PLANK, free); // een uithangbord: bed, beker en een vraagteken
    s.box(0.9, 0.12, 0.18, 5.2, 2.8, 8, '#fff6e8', T.PLAIN, free).box(0.12, 0.34, 0.18, 4.8, 2.9, 8, '#fff6e8', T.PLAIN, free).box(0.3, 0.4, 0.18, 6.1, 2.94, 8, '#ffd86a', T.PLAIN, free).box(0.12, 0.2, 0.18, 6.34, 2.94, 8, '#ffd86a', T.PLAIN, free);
    s.moving.push({ kind: 'herberg', x: 0, y: 0, z: -5 });
    post(s, -2.4, 9.6); post(s, 2.4, 9.6);
    return s.light(5, 2.6, 6.4, LAMP, 12, 10);
  },

  /** Het Glazen Doolhof. Je ziet precies waar je heen moet, maar niet hoe. */
  doolhof(s) {
    const n = 7, C = 3, W = (n * C) / 2, r = mulberry(4242), open = new Set(), seen = new Set(['3,0']), stack = [[3, 0]], id = (a, b, c, d) => (a * 9 + b < c * 9 + d ? `${a},${b},${c},${d}` : `${c},${d},${a},${b}`);
    while (stack.length) { const [i, j] = stack.at(-1), q = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(`${a},${b}`)); if (!q.length) { stack.pop(); continue; } const [a, b] = pick(q, r); open.add(id(i, j, a, b)); seen.add(`${a},${b}`); stack.push([a, b]); }
    // Een paar extra doorgangen, zodat je nooit het hele eind terug hoeft
    for (let k = 0; k < 7; k++) { const i = floor(r() * (n - 1)), j = floor(r() * n); if (k % 2) open.add(id(i, j, i + 1, j)); else open.add(id(j, i, j, i + 1)); }
    const X = (i) => (i + 0.5) * C - W, Z = (j) => W - (j + 0.5) * C, pane = (x, z, turn, k) => {
      const [c, l] = TINTS[k % 4], mirror = k % 5 === 0;
      s.box(turn ? 0.16 : C, 2.8, turn ? C : 0.16, x, 1.5, z, mirror ? '#d8eaf8' : l, mirror ? T.MIRROR : T.CLEAR, mirror ? undefined : { leaf: true, c: 1 });
      if (!mirror) s.box(turn ? 0.1 : C - 0.1, 0.16, turn ? C - 0.1 : 0.1, x, 0.22, z, c, T.FACET, { glow: 0.3, c: 0 });
      s.box(turn ? 0.2 : C, 0.12, turn ? C : 0.2, x, 2.94, z, GOLD, T.METAL, free);
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (i < n - 1 && !open.has(id(i, j, i + 1, j))) pane(X(i) + C / 2, Z(j), true, i * 3 + j * 5);
      if (j < n - 1 && !open.has(id(i, j, i, j + 1))) pane(X(i), Z(j) - C / 2, false, i * 5 + j * 3 + 1);
    }
    for (let i = 0; i < n; i++) { if (i !== 3) pane(X(i), W, false, i + 1); if (i !== 1) pane(X(i), -W, false, i + 6); pane(-W, Z(i), true, i + 2); pane(W, Z(i), true, i + 3); }
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) s.box(0.3, 3.1, 0.3, i * C - W, 1.55, j * C - W, SALT, T.BLOCK).box(0.22, 0.22, 0.22, i * C - W, 3.24, j * C - W, TINTS[(i + j) % 4][1], T.FACET, { glow: 0.8, c: 0 });
    s.box(2.2, 0.3, 2.2, 0, 0.18, 0, GOLD, T.MARBLE, { c: 1 }).light(0, 2.4, 0, PINK, 12, 10).light(-6, 2.4, 6, SKY, 9, 10).light(6, 2.4, -6, LAMP, 9, 10);
    return s.chest(0, 0, 0, 0.33);
  },

  /** De Trap naar Niets. Je ziet er alleen een deurmat van. */
  trap(s) {
    oct(s, 2.2, 0.36, 0, SHADE, T.MARBLE, undefined, 0, 6);
    s.box(1.6, 0.06, 1, 0, 0.4, 6.3, '#8a6a5a', T.CLOTH, free).box(0.16, 1.7, 0.16, 2.2, 0.85, 6.8, '#d8ccd0', T.PLANK).box(1.3, 0.6, 0.12, 2.2, 1.6, 6.9, '#efe6ea', T.PLANK, free).box(0.5, 0.1, 0.16, 2, 1.5, 6.92, '#5a7ab0', T.PLAIN, free).box(0.3, 0.1, 0.16, 2.2, 1.6, 6.92, '#5a7ab0', T.PLAIN, free).box(0.14, 0.1, 0.16, 2.4, 1.7, 6.92, '#5a7ab0', T.PLAIN, free);
    s.moving.push({ kind: 'trap', x: 0, y: 0, z: 0 });
    return s.light(0, 2, 6, SKY, 9, 9);
  },

  /** Het Glasbos. In het midden staat de moeder van alle glazen bomen. */
  glasbos(s) {
    const [a, b] = TINTS[0], t = '#dce8f6';
    s.box(1.2, 6.4, 1.2, 0, 3.2, -1, t, T.ICE).box(2, 1.4, 2, 0, 0.6, -1, shade(t, 0.94), T.ICE, { r: [0, 0.6, 0] }).box(3, 0.5, 3, 0, 0.16, -1, SALT, T.SALT, { r: [0, 0.3, 0] });
    for (let i = 0; i < 6; i++) { const q = i * 1.05 + 0.3; bar(s, [0, 4 + (i % 3) * 0.6, -1], [sin(q) * 3.4, 6.4 + (i % 2), -1 + cos(q) * 3.4], 0.34, t, T.ICE); }
    for (const [y, w] of [[6.6, 7.4], [7.4, 6.4], [8.2, 4.9], [9, 3.2], [9.7, 1.6]]) s.box(w, 0.5, w, 0, y, -1, y % 2 > 1 ? a : b, T.CRYSTAL, { r: [0, y, 0], c: 0 }).box(w * 0.74, 0.7, w * 0.74, 0, y + 0.04, -1, blend(a, b, 0.6), T.FACET, { r: [0, y * 2, 0], c: 0 });
    for (let i = 0; i < 20; i++) { const q = i * 2.4, d = 1 + (i % 7) * 0.42, l = 0.6 + (i % 5) * 0.5; s.box(0.04, l, 0.04, sin(q) * d, 6.4 - l / 2, -1 + cos(q) * d, '#ffffff', T.PLAIN, { leaf: true, sway: 1.4 }).box(0.2, 0.34, 0.2, sin(q) * d, 6.3 - l, -1 + cos(q) * d, TINTS[i % 4][1], T.FACET, { leaf: true, sway: 1.4, glow: 0.9 }); }
    for (const [x, z] of [[-7.4, -5], [7, -6], [-8, 3], [8, 4.4], [-3.4, -8.4], [3.6, -8.6], [6, 8], [-6.4, 7.8]]) s.put('glasboom', x, z);
    for (const [x, z] of [[-4, 2.6], [4.6, 1.2], [2.6, 6], [-2, 7], [-5.6, -1], [5.4, -3]]) s.put('glasriet', x, z);
    for (const [x, z] of [[3.4, 3.6], [-3.6, 5], [-6.4, -7.4]]) s.put('zoutroos', x, z);
    return s.chest(0, 2.2, 0).light(0, 4, 2.4, PINK, 18, 14).light(-5, 2, -4, SKY, 10, 10).light(5, 2, -4, '#c8b0ff', 10, 10);
  },

  /** Het Windorgel. Als je dichterbij komt, begint het zacht te spelen. */
  orgel(s) {
    oct(s, 6.6, 0.4, -0.1, SHADE, T.MARBLE);
    s.box(10.6, 1.4, 1.5, 0, 1, -3.4, '#e8dce8', T.PLANK).box(11, 0.24, 1.8, 0, 1.8, -3.4, GOLD, T.METAL, free).box(3.6, 1.1, 1.2, 0, 0.85, -2.2, '#e0d0dc', T.PLANK).box(3.2, 0.12, 0.5, 0, 1.46, -1.8, '#ffffff', T.PLAIN, free).box(1.8, 0.5, 0.7, 0, 0.55, -0.6, '#8a5a6a', T.CLOTH);
    for (let i = 0; i < 11; i++) s.box(0.12, 0.1, 0.3, -1.4 + i * 0.28, 1.54, -1.9, '#3a3448', T.PLAIN, free);
    for (const k of [-1, 1]) s.box(0.7, 3.2, 1.7, k * 5.4, 1.6, -3.4, '#e8dce8', T.PLANK).box(0.9, 0.3, 1.9, k * 5.4, 3.3, -3.4, GOLD, T.METAL, free).box(0.6, 0.6, 0.6, k * 5.4, 3.8, -3.4, PINK, T.FACET, { glow: 0.8, c: 0 });
    s.moving.push({ kind: 'orgel', x: 0, y: 1.9, z: -3.4 });
    for (const [x, z] of [[-3.4, 3.4], [3.4, 3.4], [-5, 0.6], [5, 0.6]]) s.box(2.2, 0.5, 0.7, x, 0.5, z, SALT, T.BLOCK, { r: [0, x * 0.1, 0] });
    s.put('glasriet', -7, 3).put('glasriet', 7.2, 2.6).put('glasboom', -7.6, -5).put('glasboom', 7.6, -5.4);
    return s.chest(-3.6, -0.6, 0.4, 0.3).light(0, 3.4, -0.4, '#ffd8ec', 18, 14);
  },

  /** De Markt van Twee Kanten. Kramen vol, straten leeg. Kijk eens naar beneden. */
  markt(s) {
    const C = [['#f08ab0', '#fff0f6'], ['#7ab0e8', '#f0f8ff'], ['#f0c060', '#fff8e0'], ['#8ad0b0', '#f0fff8']];
    s.box(16, 0.24, 5, 0, 0.14, 0, '#d8ccd4', T.TILE, { c: 1 });
    let i = 0;
    for (const x of [-5.6, 0, 5.6]) for (const k of [-1, 1]) {
      const [a, b] = C[i++ % 4], z = k * 4.6;
      s.box(3.6, 1, 1.3, x, 0.6, z, '#d8c0a8', T.PLANK).box(3.8, 0.12, 1.5, x, 1.14, z, '#e8d8c8', T.PLANK, free);
      for (const e of [-1, 1]) for (const f of [-0.7, 0.7]) s.box(0.14, 3, 0.14, x + e * 1.8, 1.5, z + f, '#c8b098', T.PLANK, free);
      for (let j = 0; j < 6; j++) s.box(0.66, 0.1, 2.3, x - 1.66 + j * 0.664, 3.05, z, j % 2 ? a : b, T.CLOTH, { r: [k * 0.14, 0, 0], c: 0 }).box(0.66, 0.34, 0.06, x - 1.66 + j * 0.664, 2.82, z - k * 1.12, j % 2 ? b : a, T.CLOTH, free);
      for (let j = 0; j < 5; j++) { const [c, l] = TINTS[(i + j) % 4], h = 0.3 + ((i * 3 + j * 5) % 4) * 0.13; s.box(0.34, h, 0.34, x - 1.3 + j * 0.65, 1.2 + h / 2, z + ((j % 2) - 0.5) * 0.4, j % 2 ? c : l, i % 2 ? T.FACET : T.CLOTH, { glow: 0.25, c: 0 }); }
    }
    s.moving.push({ kind: 'spoken', x: 0, y: 0, z: 0 });
    post(s, -8.6, 0); post(s, 8.6, 0);
    s.put('krat', -8, 6).put('ton', 8.2, 5.6).put('krat', 8.2, -5);
    return s.chest(0, -7, 0, 0.1).light(0, 2.8, 0, '#ffc0d8', 14, 14);
  },

  /** De Vloot op het Droge: schepen die op een zee wilden varen die er niet was. */
  vloot(s) {
    wreck(s, -1.6, -3.6, 0.3, 1, '#a07860'); wreck(s, 3.6, 5.2, -0.5, 0.82, '#7a8aa8');
    wreck(s, -7.4, 6.6, 1.9, 0.62, '#b89080');
    heap(s, 7.6, -5.4, 1.3); heap(s, -8, -8, 1);
    bar(s, [6.6, 0, -1], [7.6, 1.5, -1.4], 0.2, '#6a6a78', T.METAL); s.box(1.5, 0.2, 0.2, 7, 0.5, -1.2, '#6a6a78', T.METAL, { r: [0, 0.4, 0.3], c: 0 }).box(0.6, 0.6, 0.2, 7.7, 1.6, -1.44, '#6a6a78', T.METAL, free); // een anker
    s.moving.push({ kind: 'zeilen', x: 0, y: 0, z: 0 });
    return s.chest(0.4, 1.2, 0.3, 0.1).light(-1, 3.4, -1, LAMP, 14, 12);
  },

  /** De Zoutbergen, zo wit dat je er 's nachts bij kunt lezen. */
  berg(s) {
    for (const [x, z, k] of [[-2.6, -3.4, 4.4], [4.6, -2.6, 3.2], [-6.6, 3.6, 2.2]]) for (let i = 0; i < 7; i++) { const w = k * (1 - i * 0.135); s.box(w * 2, k * 0.26, w * 2, x, k * (0.1 + i * 0.24), z, i % 2 ? SALT : '#f8ecf4', T.SALT, { r: [0, i * 0.3 + x, 0] }); }
    // Een spoorlijntje met een karretje
    for (let i = 0; i < 9; i++) s.box(1.5, 0.1, 0.24, 3.2, 0.06, -0.6 + i, '#9a7a62', T.PLANK, free);
    for (const k of [-0.45, 0.45]) s.box(0.1, 0.14, 9, 3.2 + k, 0.14, 3.4, '#8a90a0', T.METAL, free);
    s.box(1.2, 0.8, 1.7, 3.2, 0.8, 5, '#7a9ac8', T.PLANK).box(1, 0.4, 1.5, 3.2, 1.24, 5, SALT, T.SALT, free);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(0.12, 0.4, 0.4, 3.2 + a * 0.6, 0.3, 5 + b * 0.5, '#5a5a68', T.METAL, free);
    s.put('zoutzuil', 7.6, 5.4).put('zoutbrok', -1.6, 6.6).put('zoutroos', 6.4, 2.6).put('zoutbrok', 0.4, 3.4);
    return s.chest(-1.4, 3, 0.2).light(0, 3, 4, '#ffe8f4', 14, 13);
  },

  /** Het Dubbele Altaar: twee bogen, één bol. */
  shrine(s) {
    oct(s, 5, 0.34, -0.08, SHADE, T.MARBLE); oct(s, 3, 0.36, 0.2, SALT, T.SALT);
    for (const k of [-1, 1]) { s.box(0.7, 4.4, 0.7, k * 2.4, 2.4, 0, SALT, T.BLOCK).box(0.9, 0.24, 0.9, k * 2.4, 4.5, 0, GOLD, T.METAL, free).box(0.4, 2.6, 0.12, k * 2.4, 2.4, 0.4, '#d8eaf8', T.MIRROR, free); bar(s, [k * 2.4, 4.6, 0], [0, 6, 0], 0.5, GOLD, T.METAL); }
    s.box(0.7, 0.7, 0.7, 0, 6.1, 0, PINK, T.FACET, { r: [0.78, 0, 0.62], glow: 1, c: 0 }).box(1.2, 1, 1.2, 0, 0.9, 0, SALT, T.BLOCK).box(1.4, 0.16, 1.4, 0, 1.44, 0, GOLD, T.METAL, free);
    s.moving.push({ kind: 'shrine', x: 0, y: 2.6, z: 0 });
    s.put('zoutroos', -4.4, 2.4).put('zoutroos', 4.4, 2.4).put('glasriet', -4, -3).put('glasriet', 4, -3);
    return s.light(0, 3, 1.4, '#ffd0e8', 16, 12);
  },
};

/** De deur van Het Spiegelpaleis. Er staat alleen een deur. Het paleis zelf staat er alleen in de spiegel. */
export function gate(s) {
  oct(s, 5.6, 0.34, 0, SALT, T.SALT); oct(s, 4.4, 0.34, 0.3, SHADE, T.MARBLE);
  for (const k of [-1, 1]) {
    s.box(1, 5, 1, k * 2.1, 2.9, 0, '#fbf5f8', T.BLOCK).box(1.3, 0.4, 1.3, k * 2.1, 0.8, 0, GOLD, T.METAL, free).box(1.3, 0.4, 1.3, k * 2.1, 5.3, 0, GOLD, T.METAL, free).box(0.5, 2.8, 0.1, k * 2.1, 3, 0.52, '#d8eaf8', T.MIRROR, free);
    s.box(0.8, 0.8, 0.8, k * 2.1, 6, 0, k > 0 ? PINK : SKY, T.FACET, { r: [0.6, 0.78, 0], glow: 1.1, c: 0 }).box(0.3, 1.4, 0.3, k * 3.4, 1.2, 2.4, GOLD, T.METAL).box(0.44, 0.5, 0.44, k * 3.4, 2.1, 2.4, LAMP, T.PLAIN, { glow: 2, c: 0 });
  }
  s.box(5.4, 0.8, 1, 0, 5.1, 0, '#fbf5f8', T.BLOCK).box(5.8, 0.24, 1.3, 0, 5.6, 0, GOLD, T.METAL, free).box(1.6, 1.6, 0.3, 0, 6.2, 0, '#e4f0fa', T.MIRROR, { r: [0, 0, PI / 4], c: 0 }).box(2, 2, 0.2, 0, 6.2, 0, GOLD, T.METAL, { r: [0, 0, PI / 4], c: 0 });
  s.moving.push({ kind: 'paleis', x: 0, y: 0, z: 0 });
  return s.light(0, 3, 4, '#d8e8ff', 22, 15);
}
