// Bouwwerken van Zwamwoud: de holle reus met zijn trap van plankzwammen, drie zusters waar je op kunt springen, een
// huis dat is weggelopen, en de wortelmond waar de kerker begint. Alles kijkt naar +z.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { hood } from '../gfx/hood.js';
import { rand } from '../core/util.js';

const { sin, cos, PI } = Math;
const STALK = '#eadcc6', ROOT = '#5e4a56', OLD = '#6a5258', GILL = '#ffd8a8', TEAL = '#7af0dc', PINK = '#ff9ad8';

/** Een paddenstoel waar je op kunt staan: een vlakke hoed op hoogte y (de bovenkant). */
function table(s, x, y, z, w, c, gill = GILL, foot = 0) {
  const t = w * 0.17, h = y - foot;
  s.box(t, h, t, x, foot + h / 2, z, STALK, T.BARK).box(t * 1.5, 0.5, t * 1.5, x, foot + 0.2, z, shade(STALK, 0.8), T.BARK, { c: 0 }).box(t * 1.9, 0.1, t * 1.9, x, foot + h * 0.66, z, '#f6ead8', T.CLOTH, { c: 0 });
  s.box(w * 0.92, 0.1, w * 0.92, x, y - 0.55, z, gill, T.GILL, { glow: 0.7, fit: true, c: 0 });
  for (const [a, b] of [[1, 0.74], [0.74, 1], [0.89, 0.89]]) s.box(w * a, 0.5, w * b, x, y - 0.25, z, a === b ? shade(c, 0.95) : c, T.CAP);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = w * (0.16 + (i % 4) * 0.085), k = w * rand(0.05, 0.09, s.rng); s.box(k, 0.05, k, x + cos(a) * d, y + 0.01, z + sin(a) * d, '#fff2dc', T.PLAIN, { glow: 0.35, c: 0 }); }
  for (let i = 0; i < 10; i++) { const a = i * 0.63, l = rand(0.4, 1.3, s.rng); s.box(0.05, l, 0.05, x + cos(a) * w * 0.41, y - 0.6 - l / 2, z + sin(a) * w * 0.41, gill, T.PLAIN, { leaf: true, sway: 1.4, glow: 0.8, flat: true }); }
}
/** Een dikke wortel van a naar b die onderweg omhoog bolt. k = dikte, c0 = tot welke hoogte je ertegenaan loopt. */
function root(s, [x0, y0, z0], [x1, y1, z1], up, k, color = ROOT, n = 8) {
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sin(t * PI) * up, z0 + (z1 - z0) * t], back = z1 < z0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay, az] = at(i / n), [bx, by, bz] = at((i + 1) / n), dx = (bx - ax) * back, dy = (by - ay) * back, dz = (bz - az) * back, len = Math.hypot(dx, dy, dz), w = k * (1 - (i / n) * 0.62);
    s.box(w, w, len * 1.16, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, i % 2 ? color : shade(color, 0.9), T.BARK, { r: [Math.atan2(-dy, dz), Math.asin(dx / len), 0], c: ay < 2.2 ? 1 : 0 });
  }
}
/** Een leeg slakkenhuis dat rechtop staat, opgerold langs x. */
function shell(s, x, z, k, c, turn = 0) {
  const q = turn ? [0, 1] : [1, 0];
  for (let i = 0; i < 17; i++) {
    const t = -0.5 + i * 0.52, R = k * (1.75 - i * 0.1), d = R * 0.66, w = k * (1.35 - i * 0.045), size = R * 0.84, u = cos(t) * d, y = k * 1.55 + sin(t) * d;
    s.box(turn ? w : size, size, turn ? size : w, x + u * q[0], y, z + u * q[1], blend(c, '#fff0d8', (i % 4) * 0.12), T.SCALE, { r: turn ? [-t, 0, 0] : [0, 0, t], c: y < 2 ? 1 : 0 });
  }
  for (const e of [-1, 1]) s.box(turn ? 0.1 : k * 0.5, k * 0.5, turn ? k * 0.5 : 0.1, x + (turn ? e * k * 0.7 : 0), k * 1.55, z + (turn ? 0 : e * k * 0.7), shade(c, 0.6), T.LOG, { c: 0 });
}
/** Een huisje van een paddenstoel, met een deur aan de voorkant. */
function capHouse(s, x, z, k, c, turn = 0) {
  const w = 2.5 * k, h = 2.2 * k, f = [[0, 1], [1, 0], [0, -1], [-1, 0]][turn], at = (a, b) => [x + f[0] * b + f[1] * a, z + f[1] * b - f[0] * a], door = (dw, dh, y, off, color, tex, o) => { const [px, pz] = at(0, w / 2 + off); s.box(f[0] ? 0.08 : dw, dh, f[0] ? dw : 0.08, px, y, pz, color, tex, { c: 0, ...o }); };
  s.box(w, h, w, x, h / 2, z, STALK, T.BARK).box(w * 1.12, 0.4, w * 1.12, x, 0.16, z, shade(STALK, 0.8), T.BARK, { c: 0 });
  door(0.95 * k, 1.5 * k, 0.78 * k, 0.03, '#6a4530', T.PLANK); door(0.1, 0.1, 0.8 * k, 0.1, '#ffcf3e', T.METAL, { glow: 0.4 });
  const [wx, wz] = at(w * 0.5 + 0.03, 0);
  s.box(f[0] ? 0.6 * k : 0.08, 0.6 * k, f[0] ? 0.08 : 0.6 * k, wx, 1.3 * k, wz, '#7af0dc', T.WINDOW, { glow: 0.9, fit: true, c: 0 });
  s.all(hood(x, h + 0.2, z, 4.9 * k, c, GILL, s.rng).map((p) => { p[8] = { ...p[8], c: 0 }; return p; }));
}

export const SITES = {
  /** Een holle boom van zeventien meter. Een trap van plankzwammen draait één keer rond naar de top, waar het vuur hoort te branden. */
  hollereus(s) {
    const H = 15, bark = OLD;
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4, high = H + [1.7, 0, 0.4, 2.6, 0.9, 2, 0.2, 1.2][i], low = i ? 0 : 3.4;
      s.box(3.7, high - low, 1, sin(a) * 4.1, low + (high - low) / 2, cos(a) * 4.1, i % 2 ? bark : shade(bark, 0.92), T.BARK, { r: [0, a, 0] });
    }
    s.box(7.4, 0.4, 7.4, 0, H - 0.2, 0, '#a8845c', T.LOG).box(7.6, 0.2, 7.6, 0, 0, 0, '#8a6a4c', T.LOG, { c: 0 });
    for (const k of [-1, 1]) s.box(0.5, 3.4, 1.3, k * 1.5, 1.7, 4.3, shade(bark, 0.8), T.BARK, { c: 0 });
    // De trap
    for (let i = 0; i < 30; i++) {
      const a = 0.86 + i * 0.216, x = sin(a) * 5.75, z = cos(a) * 5.75, y = 0.3 + i * 0.5, c = ['#e08a3a', '#d8604a', '#e0a84a'][i % 3];
      s.box(2, 0.24, 1.8, x, y, z, c, T.CAP, { r: [0, a, 0], c: 1 }).box(1.8, 0.06, 1.6, x, y - 0.15, z, GILL, T.GILL, { r: [0, a, 0], glow: 0.55, c: 0 });
    }
    root(s, [sin(2.7) * 4, 2.2, cos(2.7) * 4], [sin(2.7) * 9.6, -0.4, cos(2.7) * 9.6], 0.7, 1.6);
    root(s, [sin(3.5) * 4, 2.4, cos(3.5) * 4], [sin(3.6) * 9.8, -0.4, cos(3.6) * 9.8], 0.6, 1.8);
    root(s, [sin(4.3) * 4, 2, cos(4.3) * 4], [sin(4.2) * 9.4, -0.4, cos(4.2) * 9.4], 0.9, 1.5);
    root(s, [sin(5.2) * 4, 2.3, cos(5.2) * 4], [sin(5.3) * 9.8, -0.4, cos(5.3) * 9.8], 0.6, 1.7);
    // De kamer van Opa Morel, zonder ook maar één kaars
    s.box(2.2, 0.4, 1.1, -1.6, 0.4, -2.2, '#8a5a3a', T.PLANK).box(2, 0.2, 1, -1.6, 0.66, -2.2, '#7a4a9a', T.CLOTH, { c: 0 }).box(0.5, 0.2, 0.9, -2.3, 0.8, -2.2, '#f4ecd8', T.CLOTH, { c: 0 });
    s.box(1.2, 0.1, 0.8, 1.7, 0.8, -1.6, '#8a5a3a', T.PLANK, { c: 1 }).box(0.14, 0.76, 0.14, 1.7, 0.38, -1.6, '#6a4530', T.BARK, { c: 0 }).box(0.3, 0.1, 0.22, 1.5, 0.9, -1.6, '#a83a2a', T.CLOTH, { c: 0 }).box(2.6, 0.1, 0.4, 0.4, 2, -3.3, '#8a5a3a', T.PLANK, { c: 0 });
    for (let i = 0; i < 7; i++) s.box(0.16, 0.34 + (i % 3) * 0.06, 0.26, -0.6 + i * 0.22, 2.24, -3.3, ['#a83a2a', '#3f6fa8', '#4f8a3a', '#c9a04a'][i % 4], T.CLOTH, { c: 0 });
    s.light(0, 2.6, -0.6, TEAL, 16, 10).put('gloeipaddo', 2.6, 0.4, { s: 0.5 }).put('gloeipaddo', -2.7, 0.6, { s: 0.6 });
    // De schaal waar het vuur in moet
    s.box(2.6, 0.5, 2.6, 0, H + 0.2, 0, '#8f8b98', T.BLOCK).box(1, 1, 1, 0, H + 0.8, 0, '#7f7b88', T.BLOCK).box(2, 0.34, 2, 0, H + 1.4, 0, '#6a5a4a', T.METAL, { c: 0 });
    s.moving.push({ kind: 'baken', x: 0, y: H + 2.3, z: 0 }, { kind: 'vuur', x: -3.2, y: 0, z: 6.4 });
    s.box(0.5, 1.1, 0.5, -3.2, 0.55, 6.4, '#5a5f68', T.METAL);
    for (let i = 0; i < 9; i++) { const a = 2.4 + i * 0.4, y = 6 + (i * 2.7) % 8; s.box(0.09, 2.4, 0.09, sin(a) * 4.7, y, cos(a) * 4.7, '#6fae8a', T.LEAVES, { leaf: true, sway: 1, flat: true }); }
    s.light(sin(2) * 6.4, 5, cos(2) * 6.4, '#ffb86a', 12, 12).light(sin(5) * 6.4, 11, cos(5) * 6.4, '#ffb86a', 12, 12);
    return s.chest(-1.9, -1.9, 0.7, H).chest(1.4, 1.2, 3.6);
  },

  /** Drie reuzenzwammen naast elkaar, elk zes meter hoger dan de vorige. Van de ene hoed spring je op de volgende. */
  zusters(s) {
    table(s, -5.4, 6.4, 2.6, 6.4, '#d0466c', '#ffd8a8');
    table(s, 2, 12.2, 3.6, 6, '#8a4ac8', '#a8f4e0');
    table(s, 3.4, 18, -4.6, 7.4, '#2f9ea6', '#ffc0e4');
    s.moving.push({ kind: 'veer', x: -9, y: 0, z: 5.4 }, { kind: 'veer', x: -3.8, y: 6.4, z: 2.9 }, { kind: 'veer', x: 2.2, y: 12.2, z: 2 }, { kind: 'veer', x: 5.8, y: 18, z: -6.6, power: 20 });
    s.put('slankzwam', -1.4, -3.8).put('slankzwam', 7.4, 2.8, { s: 0.8 }).put('mosbult', -6.8, -3).put('veervaren', -2.6, 6.8);
    s.light(-5.4, 5, 2.6, '#ffd8a8', 14, 12).light(2, 10.6, 3.6, '#a8f4e0', 14, 12).light(3.4, 16.4, -4.6, '#ffc0e4', 14, 13);
    return s.chest(2.4, -4.2, 0.6, 18).chest(-6.6, 3.8, 2.4, 6.4);
  },

  /** Hier danst iemand, elke nacht. Overdag staat er alleen een koude ketel. */
  heksenkring(s) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2 + 0.22, h = rand(0.7, 1.5, s.rng), x = sin(a) * 5.6, z = cos(a) * 5.6, w = h * 0.95;
      s.box(w * 0.26, h, w * 0.26, x, h / 2, z, STALK, T.SKIN, { c: 0 }).box(w, h * 0.24, w, x, h, z, '#d83a4a', T.CAP, { glow: 0.12, c: 0 }).box(w * 0.68, h * 0.2, w * 0.68, x, h * 1.18, z, '#d83a4a', T.CAP, { glow: 0.12, c: 0 }).box(w * 0.2, 0.05, w * 0.2, x + w * 0.16, h * 1.29, z, '#fff4e0', T.PLAIN, { glow: 0.7, c: 0 }).box(w * 0.86, 0.05, w * 0.86, x, h * 0.86, z, GILL, T.GILL, { glow: 0.6, c: 0 });
      s.box(1.1, 0.04, 0.16, sin(a) * 3.9, 0.04, cos(a) * 3.9, '#c8ff8a', T.PLAIN, { r: [0, a, 0], glow: 0.9, flat: true, c: 0 });
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; s.box(0.5, 0.4, 0.5, sin(a) * 0.6, 0.2, cos(a) * 0.6, '#5a5560', T.STONE, { c: 0 }); }
    s.box(1.5, 0.8, 1.5, 0, 0.8, 0, '#2e2c38', T.METAL).box(1.7, 0.14, 1.7, 0, 1.24, 0, '#3e3c4a', T.METAL, { c: 0 }).box(1.3, 0.08, 1.3, 0, 1.24, 0, '#a8ff6a', T.CRYSTAL, { glow: 1.2, c: 0 }).box(0.08, 1.5, 0.08, 0.3, 1.7, 0.1, '#8a6a4c', T.BARK, { r: [0.2, 0, -0.35], c: 0 });
    return s.chest(0, -3).light(0, 2.2, 0, '#a8ff6a', 17, 12).put('slankzwam', -7, -4.6).put('slankzwam', 7.2, -3.4).put('botten', 2.4, 1.8);
  },

  /** Het fundament van het huis van Hanne. De rest is ervandoor. */
  wandelhuis(s) {
    s.box(7.4, 0.34, 6.4, 0, 0.1, -0.6, '#8f8b84', T.COBBLE).box(6.8, 0.06, 5.8, 0, 0.3, -0.6, '#a8783e', T.PLANK, { c: 0 });
    // De deur staat er nog, op slot
    s.box(0.24, 2.5, 0.3, -0.8, 1.5, 2.5, '#5a3a22', T.BARK).box(0.24, 2.5, 0.3, 0.8, 1.5, 2.5, '#5a3a22', T.BARK).box(2, 0.26, 0.36, 0, 2.8, 2.5, '#5a3a22', T.BARK, { c: 0 }).box(1.36, 2.3, 0.14, 0, 1.46, 2.5, '#c23a4a', T.PLANK).box(0.12, 0.12, 0.1, 0.48, 1.4, 2.62, '#ffcf3e', T.METAL, { c: 0, glow: 0.3 }).box(1.2, 0.05, 0.6, 0, 0.32, 3.1, '#8a5a3a', T.THATCH, { c: 0 });
    // Een halve schoorsteen, een bed, een tafel en een kast vol jurken
    s.box(1.5, 2.2, 1.1, 2.6, 1.3, -3.2, '#a86a52', T.BRICK).box(1.1, 0.9, 0.9, 2.5, 2.8, -3.2, '#a86a52', T.BRICK, { r: [0, 0.2, 0.1], c: 0 }).box(0.8, 0.8, 0.1, 2.6, 0.8, -2.62, '#1a1210', T.PLAIN, { c: 0 });
    s.box(1.3, 0.5, 2.3, -2.6, 0.56, -2, '#8a5a3a', T.PLANK).box(1.2, 0.2, 1.6, -2.6, 0.9, -1.7, '#5a8ac8', T.CLOTH, { c: 0 }).box(1, 0.2, 0.5, -2.6, 0.94, -2.8, '#f4ecd8', T.CLOTH, { c: 0 });
    s.box(1.4, 0.1, 1, 0.5, 1, -0.6, '#a8783e', T.PLANK, { c: 1 }).box(0.16, 0.7, 0.16, 0.5, 0.66, -0.6, '#6a4530', T.BARK, { c: 0 }).box(0.34, 0.05, 0.34, 0.3, 1.08, -0.6, '#f4f0e8', T.PLAIN, { c: 0 }).box(0.16, 0.14, 0.16, 0.8, 1.12, -0.7, '#c23a4a', T.PLAIN, { c: 0 });
    s.box(1.3, 2, 0.7, -0.6, 1.3, -3.4, '#7a4e30', T.PLANK).box(0.5, 1.4, 0.06, -0.9, 1.3, -3.02, '#d86a9a', T.CLOTH, { c: 0 }).box(0.4, 1.2, 0.06, -0.4, 1.4, -3.02, '#5ac8a8', T.CLOTH, { c: 0 });
    // Waslijn en het slijmspoor
    for (const x of [-6.4, -3.4]) s.box(0.14, 2.2, 0.14, x, 1.1, 3.6, '#5a3a22', T.BARK);
    s.box(3, 0.04, 0.04, -4.9, 2.1, 3.6, '#e8dcc0', T.CLOTH, { c: 0 });
    for (const [x, c] of [[-5.8, '#f4ecd8'], [-5, '#d86a9a'], [-4.2, '#8ab8d8']]) s.box(0.56, 0.8, 0.04, x, 1.7, 3.6, c, T.CLOTH, { leaf: true, sway: 0.7, c: 0 });
    for (let i = 0; i < 7; i++) s.box(2 - (i % 2) * 0.3, 0.05, 1.5, 3.4 + sin(i * 0.8) * 0.7, 0.06, -3.6 - i * 1.1, '#b8ffd0', T.ICE, { glow: 0.4, flat: true, c: 0, r: [0, i * 0.3, 0] });
    return s.chest(2.4, 0.8, 0, 0.3).lamp(1.7, 4, 1).put('ton', 3.8, 1.4).light(0, 2.4, -1, '#ffcf8a', 10, 9);
  },

  /** Waar de grote slakken heen gaan als ze moe zijn. */
  slakken(s) {
    shell(s, -3.4, -3.6, 1.9, '#c88a5a');
    shell(s, 4.4, -4, 1.3, '#8a7ac8', 1);
    shell(s, 5.2, 2.8, 0.9, '#5a9a8a');
    shell(s, -6, 3.6, 0.75, '#d0708a', 1);
    for (let i = 0; i < 6; i++) s.box(1.7, 0.05, 1.3, -1.5 + i * 0.9, 0.05, 4.6 - i * 0.9, '#b8ffd0', T.ICE, { glow: 0.35, flat: true, c: 0, r: [0, 0.8, 0] });
    s.put('botten', 1.4, 0.6).put('mosbult', -0.6, 6).put('gloeipaddo', 7.4, -0.8).put('gloeipaddo', -7.6, -1);
    return s.chest(-3.4, -0.9).light(-3.4, 1.8, -1.6, '#ffc08a', 13, 10).light(4.4, 2, -1.6, '#b0a0ff', 9, 9);
  },

  /** Het dorp van de zwammeriken: huisjes van paddenstoelen rond een kuil met lichtende zwammen. Vuur is hier verboden. */
  zwamkamp(s) {
    capHouse(s, -4.6, -3.6, 1, '#d0466c'); capHouse(s, 4.4, -4.2, 1.15, '#8a4ac8'); capHouse(s, -5.6, 3, 0.85, '#de8a3c', 1); capHouse(s, 5.8, 3.4, 0.8, '#2f9ea6', 3);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; s.box(0.44, 0.34, 0.44, sin(a) * 1.35, 0.14, cos(a) * 1.35, '#8a8690', T.STONE, { r: [0, a, 0], c: 0 }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05, h = 0.4 + (i % 3) * 0.25, x = sin(a) * 0.6, z = cos(a) * 0.6; s.box(0.12, h, 0.12, x, h / 2, z, STALK, T.SKIN, { c: 0 }).box(0.44, 0.16, 0.44, x, h, z, TEAL, T.CAP, { glow: 1.4, c: 0 }); }
    // Een bord met een doorgestreepte fakkel
    s.box(0.16, 2, 0.16, 1.8, 1, 5.6, '#5a3a22', T.BARK).box(1.3, 1.1, 0.1, 1.8, 1.8, 5.66, '#c9a878', T.PLANK, { c: 0 }).box(0.12, 0.5, 0.04, 1.8, 1.66, 5.73, '#5a3a22', T.BARK, { c: 0 }).box(0.24, 0.26, 0.04, 1.8, 2.02, 5.73, '#ff8a2e', T.PLAIN, { c: 0, glow: 0.4 });
    for (const k of [-1, 1]) s.box(1.2, 0.14, 0.04, 1.8, 1.8, 5.77, '#d8281e', T.PLAIN, { r: [0, 0, k * 0.75], c: 0 });
    return s.chest(0, -4.8).light(0, 1.4, 0, TEAL, 22, 15).put('krat', 1.6, -5.4).put('ton', -2.2, -5.6).put('slankzwam', 0.2, -7.6);
  },

  /** Een eiland in een gloeiende vijver. De ronde bladen eromheen veren. */
  vijver(s) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, x = sin(a) * 8.6, z = cos(a) * 8.6; s.box(0.7, 3, 0.7, x, -2.7, z, STALK, T.SKIN, { c: 0 }); s.moving.push({ kind: 'veer', x, y: -1.3, z, power: 14.5 }); }
    for (let i = 0; i < 12; i++) { const a = i * 0.524 + 0.2, d = 6.4 + (i % 3) * 2.2, k = 0.9 + (i % 4) * 0.25; s.box(k, 0.07, k, sin(a) * d, -1.24, cos(a) * d, ['#3f9a8a', '#5a8ac8', '#7a5ab0'][i % 3], T.CAP, { r: [0, a, 0], c: 0, flat: true }); if (i % 3 === 0) s.box(0.22, 0.26, 0.22, sin(a) * d, -1.08, cos(a) * d, PINK, T.PLAIN, { glow: 1.4, c: 0 }); }
    return s.chest(0, -0.6).put('slankzwam', -1.8, -1.8).put('lichtbloem', 1.8, -1.4).put('lichtbloem', 2, 1.2).put('veervaren', -2, 1.4).light(0, 1.8, 0, TEAL, 18, 14);
  },

  /** Een dode eik vol lantaarns die niemand heeft opgehangen. */
  lantaarnboom(s) {
    const c = '#3e3440';
    s.box(2.2, 8, 2.2, 0, 4, 0, c, T.BARK).box(3.2, 0.8, 2.6, 0, 0.3, 0, shade(c, 0.85), T.BARK).box(1.6, 3, 1.6, 0.3, 9, -0.2, c, T.BARK, { r: [0.1, 0, -0.16], c: 0 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.72, y = 5.2 + (i % 4) * 1.3, l = 3 + (i % 3) * 1.1, x = sin(a), z = cos(a), d = l * 0.8 + 0.9, drop = 1 + ((i * 7) % 5) * 0.4, tip = y + l * 0.34;
      s.box(0.42, 0.42, l + 0.6, x * (l * 0.46 + 0.8), y + l * 0.16, z * (l * 0.46 + 0.8), c, T.BARK, { r: [-0.36, a, 0], c: 0 }).box(0.24, 0.24, l * 0.5, x * (d + 0.5), tip, z * (d + 0.5), c, T.BARK, { r: [0.12, a, 0], c: 0 });
      s.box(0.05, drop, 0.05, x * d, tip - drop / 2, z * d, '#8a7a5a', T.PLAIN, { c: 0 }).box(0.42, 0.52, 0.42, x * d, tip - drop - 0.3, z * d, i % 3 ? '#ffcf6a' : '#ff9ad8', T.WINDOW, { glow: 1.1, fit: true, c: 0 }).box(0.5, 0.1, 0.5, x * d, tip - drop - 0.02, z * d, '#3a3440', T.METAL, { c: 0 });
      if (i % 3 === 0) s.light(x * d, tip - drop - 0.6, z * d, '#ffcf6a', 13, 11);
    }
    root(s, [0.6, 0.9, 0.6], [5, -0.4, 4], 0.5, 0.9, c, 6); root(s, [-0.8, 0.9, 0.4], [-5.4, -0.4, 2.6], 0.6, 1, c, 6); root(s, [-0.2, 0.9, -0.8], [-2.4, -0.4, -6], 0.5, 0.9, c, 6);
    return s.chest(1.2, 2.6, 0.2).put('gloeipaddo', 4.6, -3.4).put('lichtbloem', -4, -3.2).put('mosbult', -5, 5);
  },
};

/** De wortelmond: een stronk zo groot als een huis, met wortels die zich om de deur krullen. */
export function gate(s, frame) {
  for (const [w, d, k] of [[12, 8, 1], [8, 12, 0.94], [10.4, 10.4, 0.97]]) s.box(w, 5.6, d, 0, 2.6, -7.6, shade(ROOT, k), T.BARK, { c: w > 11 ? 1 : undefined });
  s.box(10.6, 0.3, 10.6, 0, 5.5, -7.6, '#a88a6a', T.LOG, { c: 0 }).box(8, 0.3, 11.4, 0, 5.48, -7.6, '#a88a6a', T.LOG, { c: 0 }).box(11.4, 0.3, 8, 0, 5.48, -7.6, '#a88a6a', T.LOG, { c: 0 });
  for (const k of [-1, 1]) {
    root(s, [k * 1.8, 5.2, -2.4], [k * 5.6, -0.5, 4.4], 2.4, 1.3);
    root(s, [k * 3.4, 4.4, -2.6], [k * 9, -0.5, 1.6], 2, 1.5);
    root(s, [k * 5.4, 3.4, -6], [k * 11, -0.5, -4.4], 1.4, 1.4);
    root(s, [k * 0.8, 5.4, -2.2], [k * 2.9, 0.2, 2.2], 1.5, 0.85);
    s.box(2.6, 4.6, 1.6, k * 3.1, 2.2, -1.8, shade(ROOT, 0.86), T.BARK);
    s.light(k * 4.2, 3.2, 2.2, k > 0 ? PINK : TEAL, 20, 13);
    for (const [x, y, z, w, c] of [[4.2, 5.9, -5, 3, '#d0466c'], [2.2, 6.1, -9.6, 3.8, '#8a4ac8'], [5, 2.9, -1.4, 1.5, '#de8a3c']]) s.box(0.4 + w * 0.08, 1.2, 0.4 + w * 0.08, k * x, y + 0.1, z, STALK, T.BARK, { c: 0 }).all(hood(k * x, y + 0.9 + w * 0.12, z, w, c, k > 0 ? GILL : '#a8f4e0', s.rng).map((p) => { p[8] = { ...p[8], c: 0 }; return p; }));
  }
  s.box(3.6, 1.4, 1.4, 0, 4.9, -1.2, shade(ROOT, 0.9), T.BARK, { c: 0 });
  // Draden die voor de deur hangen
  for (let i = 0; i < 9; i++) { const l = 0.5 + ((i * 5) % 4) * 0.34; s.box(0.05, l, 0.05, -1.2 + i * 0.3, 3.5 - l / 2, 0.52, '#f0e8f4', T.PLAIN, { leaf: true, sway: 0.7, glow: 0.35, flat: true, c: 0 }); }
  return frame(s, ROOT, T.BARK).put('gloeipaddo', -3, 3.6).put('slankzwam', 7.2, 4.4).put('slankzwam', -7.6, 3.6).put('mosbult', 3.4, 4.8).put('lichtbloem', -5, 5.4);
}
