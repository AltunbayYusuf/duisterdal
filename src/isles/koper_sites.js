// Bouwwerken van Koperstad: de grote klok met zijn liften, een reuzenrad waar je in kunt stappen, een fabriek die maar doorgaat,
// en een kade vol mensen die al tweehonderd jaar staan te zwaaien. Alles kijkt naar +z. Wat draait of beweegt staat in
// world/clockwork.js en komt hier in `moving`.
import { T } from '../gfx/textures.js';
import { shade } from '../gfx/build.js';
import { BRASS, COPPER, IRON, IVORY, RUST, VERDI, gear } from '../gfx/gears.js';
import { pick, rand } from '../core/util.js';

const { abs, atan2, asin, cos, hypot, max, sin, PI } = Math, BRICKS = ['#a8604a', '#94543e', '#b8785a'], LAMP = '#ffd88a', free = { c: 0 };
/** Een tandwiel dat stilstaat, los van botsingen. */
const cog = (s, R, w, c, o) => s.all(gear(R, w, c, { c: 0, ...o }));
/** Een balk van a naar b. */
function bar(s, [x0, y0, z0], [x1, y1, z1], w, c, tex = T.METAL, o = free) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = hypot(dx, dy, dz);
  return s.box(w, l, w, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c, tex, { ...o, r: [atan2(dz, dy), 0, -asin(dx / l)] });
}
/** Een pijp met ringen, recht omhoog. */
const pipe = (s, x, z, y0, y1, w, c, solid) => { s.box(w, y1 - y0, w, x, (y0 + y1) / 2, z, c, T.METAL, solid ? undefined : free); for (let y = y0 + 0.5; y < y1; y += 1.6) s.box(w + 0.12, 0.14, w + 0.12, x, y, z, shade(c, 1.2), T.METAL, free); return s; };
/** Een schoorsteen met rook. */
const chimney = (s, x, z, y0, y1, w, c = BRICKS[1]) => { s.box(w, y1 - y0, w, x, (y0 + y1) / 2, z, c, T.BRICK).box(w + 0.34, 0.4, w + 0.34, x, y1 - 0.1, z, shade(c, 0.8), T.BRICK, free).box(w - 0.3, 0.1, w - 0.3, x, y1 + 0.12, z, '#1a1412', T.PLAIN, free); s.smoke.push([x, y1 + 0.5, z]); return s; };
/** Een staande wijzerplaat van b breed, aan kant q (kwartslagen). */
function dial(s, x, y, z, b, q = 0, hands = true) {
  const a = (q * PI) / 2, [u, v] = [sin(a), cos(a)], side = abs(u) > 0.5;
  s.box(side ? 0.16 : b, b, side ? b : 0.16, x, y, z, IVORY, T.DIAL, { fit: true, glow: b > 4 ? 0.12 : 0.3, c: 0 });
  if (hands) s.moving.push({ kind: 'wijzers', x: x + u * 0.12, y, z: z + v * 0.12, rot: a, R: b * 0.48 });
  return s;
}
/** Letters van blokjes, voor borden. */
const TALL = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 5: [7, 4, 7, 1, 7], ':': [0, 2, 0, 2, 0], A: [7, 5, 7, 5, 5], E: [7, 4, 6, 4, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], O: [7, 5, 5, 5, 7], T: [7, 2, 2, 2, 2], V: [5, 5, 5, 5, 2] };
function letters(s, text, x, y, z, k, c, glow = 0.8) {
  [...text].forEach((ch, i) => (TALL[ch] || []).forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) s.box(k, k, 0.06, x + (i * 4 + b - (text.length * 4 - 2) / 2) * k, y + (2 - j) * k, z, c, T.PLAIN, { glow, c: 0 }); }));
  return s;
}
/** Een smal stadshuis met een koperen dak, een buis langs de gevel en een klok die stilstaat. */
function townHouse(s, x, z, w, d, floors, c, turn = 0) {
  const h = floors * 2.7, f = [[0, 1], [1, 0], [0, -1], [-1, 0]][turn], at = (a, b) => [x + f[0] * b + f[1] * a, z + f[1] * b - f[0] * a], put = (bw, bh, bd, a, y, b, ...m) => { const [px, pz] = at(a, b); return s.box(f[0] ? bd : bw, bh, f[0] ? bw : bd, px, y, pz, ...m); }, F = d / 2, roof = pick([VERDI, COPPER, '#7a8a78'], s.rng);
  put(w, h, d, 0, h / 2, 0, c, T.BRICK).box(w + 0.3, 0.5, d + 0.3, x, 0.1, z, '#8a7a6c', T.COBBLE, free);
  for (let i = 1; i <= floors; i++) put(w + 0.2, 0.18, d + 0.2, 0, i * 2.7, 0, shade(c, 0.7), T.METAL, free);
  for (let i = 0; i < 4; i++) put(w + 0.5 - i * 0.62, 0.72, d + 0.5 - i * 0.62, 0, h + 0.4 + i * 0.68, 0, i % 2 ? shade(roof, 0.9) : roof, T.RIVET, i ? free : undefined);
  put(1.1, 1.9, 0.12, -w * 0.2, 1.0, F + 0.04, pick(['#3a5a6a', '#7a2a34', '#4a5a34'], s.rng), T.PLANK, free); put(0.1, 0.1, 0.1, -w * 0.2 + 0.36, 1, F + 0.13, BRASS, T.METAL, free); put(1.4, 0.18, 0.7, -w * 0.2, 0.06, F + 0.3, '#8a7a6c', T.COBBLE, free); put(1.5, 0.16, 0.6, -w * 0.2, 2.16, F + 0.28, roof, T.METAL, free);
  for (let i = 0; i < floors; i++) for (const k of i ? [-1, 1] : [1]) { put(0.86, 1.15, 0.1, k * w * 0.24, i * 2.7 + 1.5, F + 0.03, LAMP, T.WINDOW, { fit: true, glow: 0.8, c: 0 }); put(1.06, 0.12, 0.3, k * w * 0.24, i * 2.7 + 0.86, F + 0.1, COPPER, T.METAL, free); }
  const [cx, cz] = at(0, F + 0.16);
  put(1.7, 1.7, 0.2, 0, h + 1, F + 0.24, COPPER, T.METAL, free); dial(s, at(0, F + 0.36)[0], h + 1, at(0, F + 0.36)[1], 1.46, turn, false);
  put(0.07, 0.56, 0.05, -0.08, h + 1.2, F + 0.47, '#241c1a', T.PLAIN, { c: 0, r: f[0] ? [0.5 * f[0], 0, 0] : [0, 0, 0.5 * f[1]] }); put(0.09, 0.4, 0.05, 0, h + 1.14, F + 0.48, '#241c1a', T.PLAIN, free);
  const [px, pz] = at(w / 2 - 0.24, F + 0.16);
  pipe(s, px, pz, 0, h + 0.6, 0.24, COPPER); s.box(0.44, 0.44, 0.44, px, 0.3, pz, IRON, T.RIVET, free);
  const [qx, qz] = at(w * 0.24, -d * 0.2);
  pipe(s, qx, qz, h, h + 3.6, 0.5, '#7a5a48'); if (s.rng() < 0.6) s.smoke.push([qx, h + 4, qz]);
  return cx + cz;
}
/** Een hoop oud ijzer. */
function heap(s, x, z, k) {
  s.box(k * 2.2, k * 0.8, k * 1.9, x, k * 0.3, z, '#6a5a4e', T.RIVET, { r: [0, 0.4, 0] }).box(k * 1.4, k * 1.2, k * 1.3, x - k * 0.1, k * 0.6, z, '#7a6250', T.RIVET, { r: [0, -0.3, 0] });
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + s.rng(), d = k * rand(0.7, 1.3, s.rng); cog(s, k * rand(0.3, 0.7, s.rng), 0.16, pick(RUST, s.rng), { axis: 'xyz'[i % 3], x: x + sin(a) * d, y: k * rand(0.3, 1.2, s.rng), z: z + cos(a) * d, n: 10, turn: s.rng() * 3, dicht: i % 2 > 0 }); }
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + s.rng() * 2; bar(s, [x + sin(a) * k * 0.3, k * 0.6, z + cos(a) * k * 0.3], [x + sin(a) * k * 1.3, k * rand(1, 1.9, s.rng), z + cos(a) * k * 1.3], 0.16, pick(RUST, s.rng)); }
}
/** Een onderdeel van een pop: hoofd met blosjes, of een romp in een jurk. */
const dollHead = (x, y, z, k, hair) => [[0.34 * k, 0.34 * k, 0.32 * k, x, y, z, '#fff6f0', T.SKIN], [0.38 * k, 0.14 * k, 0.36 * k, x, y + 0.16 * k, z, hair, T.FUR], [0.38 * k, 0.3 * k, 0.1 * k, x, y + 0.04 * k, z - 0.15 * k, hair, T.FUR], ...[-1, 1].flatMap((e) => [[0.05 * k, 0.07 * k, 0.02, x + e * 0.08 * k, y + 0.02 * k, z + 0.165 * k, '#1c2440'], [0.07 * k, 0.05 * k, 0.02, x + e * 0.12 * k, y - 0.06 * k, z + 0.165 * k, '#f09aa0']])];
const dollBody = (y, c) => [[0.4, 0.42, 0.26, 0, y + 0.3, 0, c, T.CLOTH], [0.6, 0.26, 0.44, 0, y + 0.13, 0, shade(c, 0.85), T.CLOTH], [0.1, 0.36, 0.1, -0.26, y + 0.36, 0, '#fff6f0', T.SKIN, { r: [0, 0, -0.3] }], [0.1, 0.36, 0.1, 0.26, y + 0.36, 0, '#fff6f0', T.SKIN, { r: [0, 0, 0.3] }]];
const COATS = [['#4a5a8a', '#2a2430'], ['#8a3a44', '#3a2a24'], ['#4a7a5a', '#2a3428'], ['#b8863a', '#4a3420'], ['#6a4a7a', '#2e2438'], ['#5a6a74', '#24282e']];
const waits = (s, x, z, rot, i, o = {}) => { const [coat, hat] = COATS[i % 6]; s.moving.push({ kind: 'wachter', x, y: 0, z, rot, coat, hat, skin: ['#e8c8a8', '#c89a74', '#f0d4b8', '#8a5f44'][i % 4], up: i % 3 ? 1 : 2, tall: 0.94 + (i % 4) * 0.05, ...o }); return s; };

/** Zo hoog is het bordes van de grote klok. */
export const CLOCK_TOP = 20.2;
export const SITES = {
  /** De grote klok: vier poten, een slinger, een kast met vier wijzerplaten, en boven de schaal voor het vuur. Twee liften gaan op en neer. */
  klok(s) {
    const H = CLOCK_TOP, c = '#a86a4e';
    s.box(12.6, 0.3, 9.4, 0, 0.13, 0, '#9a8674', T.COBBLE).box(9.4, 0.3, 12.6, 0, 0.14, 0, '#9a8674', T.COBBLE);
    for (const x of [-4, 4]) for (const z of [-4, 4]) {
      s.box(1.3, 9.4, 1.3, x, 4.7, z, c, T.BRICK).box(1.9, 1.3, 1.9, x, 0.65, z, '#8a7464', T.BLOCK).box(1.6, 0.3, 1.6, x, 1.4, z, COPPER, T.METAL, free).box(1.6, 0.3, 1.6, x, 8.6, z, COPPER, T.METAL, free);
      for (const [dx, dz] of [[-Math.sign(x), 0], [0, -Math.sign(z)]]) bar(s, [x + dx * 0.5, 6.4, z + dz * 0.5], [x + dx * 3, 9.1, z + dz * 3], 0.4, COPPER);
      s.box(1.2, 3, 1.2, x * 1.24, H + 1.3, z * 1.24, c, T.BRICK).box(1.5, 0.3, 1.5, x * 1.24, H + 2.8, z * 1.24, COPPER, T.METAL, free).box(0.7, 1.4, 0.7, x * 1.24, H + 3.5, z * 1.24, VERDI, T.METAL, free).box(0.3, 1.2, 0.3, x * 1.24, H + 4.6, z * 1.24, BRASS, T.METAL, free);
    }
    // De kast met de vier wijzerplaten
    s.box(9.4, 0.5, 9.4, 0, 9.3, 0, COPPER, T.RIVET).box(8.4, 9.4, 8.4, 0, 14.2, 0, c, T.BRICK).box(9.2, 0.5, 9.2, 0, 18.7, 0, COPPER, T.RIVET, free);
    for (let q = 0; q < 4; q++) {
      const a = (q * PI) / 2, u = sin(a), v = cos(a), side = q % 2;
      for (const k of [-1, 1]) s.box(0.7, 8.8, 0.7, u * 4.2 + v * k * 3.9, 14.1, v * 4.2 - u * k * 3.9, shade(c, 0.8), T.BRICK, free);
      cog(s, 3.5, 0.3, BRASS, { axis: side ? 'x' : 'z', x: u * 4.3, y: 14, z: v * 4.3, n: 36, ring: true });
      dial(s, u * 4.38, 14, v * 4.38, 6.3, q);
      s.light(u * 8, 11, v * 8, LAMP, 14, 13);
    }
    // Het bordes en de schaal waar het vuur in moet
    s.box(11.4, 0.5, 11.4, 0, H - 0.25, 0, '#8a7464', T.RIVET).box(11.8, 0.24, 11.8, 0, H - 0.5, 0, COPPER, T.METAL, free);
    for (const k of [-1, 1]) { s.box(8.4, 0.9, 0.16, 0, H + 0.45, k * 5.6, IRON, T.GRATE).box(0.16, 0.9, 2.6, k * 5.6, H + 0.45, 3, IRON, T.GRATE).box(0.16, 0.9, 2.6, k * 5.6, H + 0.45, -3, IRON, T.GRATE); for (const z of [-1.5, 1.5]) s.box(0.3, 1.5, 0.3, k * 5.6, H + 0.7, z, BRASS, T.METAL, free).box(0.24, 0.24, 0.24, k * 5.6, H + 1.56, z, LAMP, T.PLAIN, { glow: 2, c: 0 }); }
    s.box(2.8, 0.5, 2.8, 0, H + 0.2, 0, '#7a6a5e', T.BLOCK).box(1.2, 1.1, 1.2, 0, H + 0.9, 0, COPPER, T.RIVET).box(2.3, 0.36, 2.3, 0, H + 1.6, 0, BRASS, T.METAL, free);
    s.moving.push({ kind: 'baken', x: 0, y: H + 2.5, z: 0 }, { kind: 'vuur', x: -2.6, y: 0, z: 7.6 });
    for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) s.box(0.22, 4.4, 0.22, x, H + 2.2, z, BRASS, T.METAL, free).box(0.4, 0.3, 0.4, x, H + 0.15, z, COPPER, T.METAL, free);
    for (const k of [-1.6, 1.6]) s.box(3.4, 0.16, 0.16, 0, H + 3.7, k, BRASS, T.METAL, free).box(0.16, 0.16, 3.4, k, H + 3.7, 0, BRASS, T.METAL, free);
    s.box(4, 0.3, 4, 0, H + 4.5, 0, COPPER, T.RIVET, free).box(3.1, 0.5, 3.1, 0, H + 4.9, 0, VERDI, T.METAL, free).box(2, 0.6, 2, 0, H + 5.4, 0, VERDI, T.METAL, free).box(0.9, 0.7, 0.9, 0, H + 6, 0, VERDI, T.METAL, free).box(0.24, 1.6, 0.24, 0, H + 7, 0, BRASS, T.METAL, free);
    s.box(0.5, 1.1, 0.5, -2.6, 0.55, 7.6, IRON, T.METAL);
    // Alles wat pas weer gaat lopen als het vuur brandt
    s.moving.push({ kind: 'slinger', x: 0, y: 9, z: 0, len: 5.2, w: 2, hold: true });
    for (const [x, y, z, R, axis, color, speed] of [[-2.3, 7.4, 3.8, 1.5, 'z', BRASS, 0.4], [0.3, 8.1, 3.9, 0.9, 'z', COPPER, -0.7], [2.5, 7.3, 3.8, 1.3, 'z', VERDI, 0.46], [3.8, 7.6, 0.4, 1.4, 'x', COPPER, 0.4], [-3.8, 7.6, -0.4, 1.4, 'x', BRASS, -0.4]]) s.moving.push({ kind: 'tandwiel', x, y, z, R, axis, color, speed, w: 0.3, hold: true });
    // De liften, elk in een eigen koker van buizen
    for (const k of [-1, 1]) {
      s.moving.push({ kind: 'lift', x: k * 6.95, y: 0, z: 0, high: H, hw: 1.2, hd: 1.2, from: k > 0 ? 0 : 0.5 });
      for (const z of [-1.45, 1.45]) { pipe(s, k * 8.05, z, 0, H + 1.4, 0.26, COPPER); s.box(0.34, 0.34, 0.34, k * 8.05, H + 1.6, z, LAMP, T.PLAIN, { glow: 1.6, c: 0 }); }
      s.box(0.3, 0.3, 3.2, k * 8.05, H + 1.3, 0, IRON, T.METAL, free).light(k * 7, 2.2, 2.4, LAMP, 12, 9);
      cog(s, 0.8, 0.24, BRASS, { axis: 'x', x: k * 8.05, y: H + 1.4, n: 12 });
    }
    return s.chest(3.2, -3.2, 0.7, H).chest(-1.6, -2, 0.4, 0.29).light(0, 4, 0, LAMP, 20, 14).light(0, H + 2.4, 3.4, LAMP, 14, 12);
  },

  /** De Poppenfabriek. De banden lopen, de stampers stampen, en niemand heeft een pop besteld. */
  poppen(s) {
    const [a, b] = BRICKS;
    s.box(15, 0.24, 13, 0, 0.04, -0.4, '#8f7c6a', T.COBBLE);
    s.box(15, 5.4, 0.5, 0, 2.7, -6.6, a, T.BRICK).box(0.5, 5.4, 6, -7.3, 2.7, -3.8, a, T.BRICK).box(0.5, 5.4, 6, 7.3, 2.7, -3.8, a, T.BRICK);
    for (const x of [-7.3, 0, 7.3]) s.box(0.6, 5.6, 0.6, x, 2.8, -0.7, IRON, T.RIVET);
    // Een zaagtanddak met ramen
    for (let i = 0; i < 5; i++) { const x = -6 + i * 3; s.box(3, 0.24, 6.6, x, 6.2, -3.7, VERDI, T.RIVET, { r: [0, 0, 0.42], c: 0 }).box(0.12, 1.3, 6.4, x + 1.44, 6, -3.7, LAMP, T.WINDOW, { glow: 0.6, c: 0 }).box(0.2, 1.4, 0.2, x + 1.44, 6, -0.5, COPPER, T.METAL, free); }
    s.box(15.2, 0.3, 0.5, 0, 5.5, -0.7, COPPER, T.RIVET, free);
    // Een poppengezicht op de gevel
    s.box(2.6, 2.6, 0.3, 0, 7.8, -0.7, '#fff6f0', T.PLAIN, free).box(3, 1, 0.36, 0, 9, -0.7, '#4a2c20', T.FUR, free).box(0.5, 2.2, 0.34, -1.4, 7.9, -0.7, '#4a2c20', T.FUR, free).box(0.5, 2.2, 0.34, 1.4, 7.9, -0.7, '#4a2c20', T.FUR, free).box(0.8, 0.18, 0.1, 0, 7, -0.52, '#c8485a', T.PLAIN, free);
    for (const k of [-1, 1]) s.box(0.44, 0.6, 0.1, k * 0.6, 8.1, -0.52, '#1c2440', T.PLAIN, free).box(0.14, 0.16, 0.12, k * 0.6 + 0.1, 8.24, -0.5, '#ffffff', T.PLAIN, { glow: 0.8, c: 0 }).box(0.54, 0.36, 0.1, k * 0.86, 7.4, -0.53, '#f09aa0', T.PLAIN, free).box(0.8, 0.5, 0.3, k * 1.5, 9.6, -0.7, '#c8485a', T.CLOTH, { r: [0, 0, k * 0.4], c: 0 });
    chimney(s, -5.6, -7.6, 0, 10.5, 1.4); chimney(s, 5.4, -7.8, 0, 9, 1.2);
    // De twee banden, met wat erop ligt
    const cloth = ['#5a8fb8', '#c8485a', '#6a9a5a', '#d8a24a'];
    s.moving.push({ kind: 'band', x: -3.6, y: 0.62, z: -1.4, hw: 0.95, hd: 4.8, speed: 2.4, load: [0, 1, 2, 3].map((i) => dollBody(0, cloth[i])) });
    s.moving.push({ kind: 'band', x: 3.6, y: 0.62, z: -1.4, hw: 0.95, hd: 4.8, speed: 2.4, rot: PI, load: [0, 1, 2, 3].map((i) => dollHead(0, 0.17, 0, 1, ['#4a2c20', '#d8a850', '#2a2024', '#a8482a'][i])) });
    for (const [x, z, from, color] of [[-3.6, -4.2, 0, '#c8485a'], [-3.6, -1.8, 0.4, BRASS], [3.6, -4.2, 0.2, '#5a8fb8'], [3.6, -1.8, 0.7, BRASS]]) {
      s.moving.push({ kind: 'zuiger', x, y: 1.5, z, h: 1.3, w: 1, from, beat: 2, color });
      for (const k of [-1, 1]) s.box(0.24, 4.2, 0.24, x + k * 1.3, 2.1, z, IRON, T.METAL);
      s.box(2.9, 0.4, 0.6, x, 4.1, z, IRON, T.RIVET, free);
    }
    // Planken vol poppen die je aankijken
    s.box(5, 0.12, 0.7, 0, 1.4, -6, '#7a4e30', T.PLANK, free).box(5, 0.12, 0.7, 0, 2.5, -6, '#7a4e30', T.PLANK, free).box(5, 0.12, 0.7, 0, 3.6, -6, '#7a4e30', T.PLANK, free).box(5.2, 3.9, 0.12, 0, 2, -6.3, '#6a4028', T.PLANK, free);
    for (let i = 0; i < 15; i++) s.all(dollHead(-2 + (i % 5) * 1, 1.64 + Math.floor(i / 5) * 1.1, -5.9, 0.9, pick(['#4a2c20', '#d8a850', '#2a2024', '#a8482a'], s.rng)).map((p) => { p[8] = { ...p[8], c: 0 }; return p; }));
    s.moving.push({ kind: 'tandwiel', x: -7.7, y: 3.2, z: -3.8, R: 1.9, axis: 'x', color: BRASS, speed: 0.5, w: 0.3 }, { kind: 'tandwiel', x: -7.7, y: 4.4, z: -1.3, R: 1, axis: 'x', color: COPPER, speed: -0.9, w: 0.3 }, { kind: 'tandwiel', x: 7.7, y: 3, z: -3.6, R: 1.7, axis: 'x', color: VERDI, speed: -0.5, w: 0.3 });
    return s.chest(0, -4.6, 0, 0.16).light(0, 3.6, -3, LAMP, 22, 14).light(-3.6, 2.4, 1.4, '#ffb060', 12, 10).light(3.6, 2.4, 1.4, '#ffb060', 12, 10).put('krat', -6.2, 3.4).put('krat', -5.4, 4.2).put('ton', 6.3, 3.2).put('krat', 6.4, 2);
  },

  /** De tuin van Roestbaard. Alles bloeit hier het hele jaar, want alles is van metaal. */
  tuin(s) {
    s.box(17, 0.1, 17, 0, -0.01, 0, '#a07a5a', T.BRICK, free);
    // Een fontein met een rad dat olie schept
    for (const [w, d] of [[5, 3.6], [3.6, 5]]) s.box(w, 0.6, d, 0, 0.3, -1, '#9a8674', T.BLOCK);
    s.box(4, 0.08, 3, 0, 0.62, -1, '#2a2430', T.CRYSTAL, { glow: 0.12, c: 0 }).box(3, 0.09, 4, 0, 0.62, -1, '#2a2430', T.CRYSTAL, { glow: 0.12, c: 0 });
    for (const k of [-1, 1]) s.box(0.3, 2.6, 0.5, k * 0.62, 1.3, -1, COPPER, T.METAL);
    s.moving.push({ kind: 'tandwiel', x: 0, y: 2.2, z: -1, R: 1.5, axis: 'x', color: BRASS, speed: 0.8, w: 0.5, n: 16 });
    // Vier bedden met bloemen
    for (const [x, z] of [[-5.2, -5], [5.2, -5], [-5.2, 3.6], [5.2, 3.6]]) {
      s.box(4, 0.4, 3, x, 0.16, z, '#7a5a42', T.DIRT).box(4.3, 0.34, 0.2, x, 0.2, z + 1.5, COPPER, T.METAL, free).box(4.3, 0.34, 0.2, x, 0.2, z - 1.5, COPPER, T.METAL, free).box(0.2, 0.34, 3, x + 2.1, 0.2, z, COPPER, T.METAL, free).box(0.2, 0.34, 3, x - 2.1, 0.2, z, COPPER, T.METAL, free);
      for (let i = 0; i < 6; i++) s.put(i % 3 ? 'tandbloem' : 'veerplant', x - 1.3 + (i % 3) * 1.3, z - 0.7 + Math.floor(i / 3) * 1.4, { y: 0.34 });
    }
    // Heggen in de vorm van een hert en een konijn
    for (const [x, c] of [[-4.6, '#6aa58c'], [4.6, '#7ab09a']]) {
      s.box(1, 0.9, 1.8, x, 1.5, -0.8, c, T.LEAVES).box(0.7, 1.2, 0.7, x, 2.3, 0.3, c, T.LEAVES, free).box(0.6, 0.5, 0.9, x, 3, 0.6, c, T.LEAVES, free);
      for (const a of [-0.3, 0.3]) for (const b of [-0.6, 0.6]) s.box(0.24, 1.1, 0.24, x + a, 0.55, -0.8 + b, COPPER, T.METAL, free);
      if (x < 0) for (const k of [-1, 1]) bar(s, [x + k * 0.16, 3.2, 0.4], [x + k * 0.8, 4.3, 0.2], 0.1, BRASS).box(0.5, 0.1, 0.1, x + k * 0.6, 3.8, 0.3, BRASS, T.METAL, free);
      else for (const k of [-1, 1]) s.box(0.18, 0.9, 0.24, x + k * 0.18, 3.6, 0.5, c, T.LEAVES, free);
    }
    // Het schuurtje, met een gieter die er niet hangt
    s.box(3.6, 2.7, 2.6, 0, 1.35, -6.6, '#7a8a78', T.RIVET).box(4.2, 0.24, 3.2, 0, 2.9, -6.6, COPPER, T.RIVET, { r: [0.12, 0, 0], c: 0 }).box(1.1, 2, 0.1, -0.7, 1, -5.26, '#5a3a28', T.PLANK, free).box(0.8, 0.8, 0.1, 0.9, 1.6, -5.26, LAMP, T.WINDOW, { fit: true, glow: 0.8, c: 0 });
    s.fence(-8, 7.4, -2, 7.4).fence(2, 7.4, 8, 7.4).fence(-8, 7.4, -8, -8).fence(8, 7.4, 8, -8);
    return s.chest(2.6, -6, 0.3).lamp(-2, 6.4).lamp(2, 6.4, 2).light(0, 3, -4.6, LAMP, 12, 10).put('ton', -2.6, -6.4);
  },

  /** De Smeltoven: hier maakten ze alles, van schroef tot stoomschip. Het koper loopt nog. */
  oven(s) {
    s.box(16, 0.2, 15, 0, 0.02, -0.4, '#7a6a5e', T.COBBLE);
    s.box(7, 7, 5, 0, 3.5, -5, BRICKS[1], T.BRICK).box(5.4, 3.4, 4, 0, 8.4, -5, BRICKS[1], T.BRICK).box(7.4, 0.5, 5.4, 0, 6.9, -5, IRON, T.RIVET, free).box(5.8, 0.4, 4.4, 0, 10, -5, IRON, T.RIVET, free);
    chimney(s, -1.2, -5, 10, 15, 1.7); chimney(s, 1.6, -5.4, 10, 13.4, 1.2);
    // De mond, en de goot waar het koper door loopt
    s.box(3.4, 3, 0.7, 0, 1.7, -2.4, '#4a3a34', T.BRICK).box(2.4, 2.2, 0.2, 0, 1.5, -2, '#ff9a3a', T.LAVA, { glow: 1.6, c: 0 });
    for (let i = -2; i <= 2; i++) s.box(0.14, 2.2, 0.2, i * 0.5, 1.5, -1.86, IRON, T.METAL, free);
    s.box(1.3, 0.34, 5.4, 0, 0.18, 0.9, '#4a3a34', T.BLOCK).box(0.8, 0.1, 5.4, 0, 0.34, 0.9, '#ffb04a', T.LAVA, { glow: 1.8, c: 0 });
    for (const [x, z] of [[-2.6, 4.4], [0, 4.6], [2.6, 4.4]]) s.box(1.8, 0.5, 1.4, x, 0.24, z, '#4a3a34', T.BLOCK).box(1.4, 0.1, 1, x, 0.48, z, x ? '#c4744a' : '#ffb04a', x ? T.METAL : T.LAVA, { glow: x ? 0.2 : 1.8, c: 0 });
    s.box(4, 0.24, 0.6, 0, 0.3, 3.4, '#4a3a34', T.BLOCK, free).box(3.4, 0.1, 0.3, 0, 0.44, 3.4, '#ffb04a', T.LAVA, { glow: 1.8, c: 0 });
    // Een gietpan aan een kraan
    s.box(0.7, 7, 0.7, 5.6, 3.5, 0.6, IRON, T.RIVET).box(5.6, 0.5, 0.5, 3.2, 6.8, 0.6, IRON, T.RIVET, free); bar(s, [5.4, 4.6, 0.6], [3, 6.7, 0.6], 0.3, IRON);
    s.box(0.08, 2.2, 0.08, 1.6, 5.6, 0.6, '#3a3a42', T.METAL, free).box(1.5, 1.2, 1.5, 1.6, 4, 0.6, '#4a4a54', T.RIVET, free).box(1.7, 0.2, 1.7, 1.6, 4.6, 0.6, COPPER, T.METAL, free).box(1.3, 0.1, 1.3, 1.6, 4.64, 0.6, '#ffb04a', T.LAVA, { glow: 2, c: 0 });
    // Kolen, staven en de blaasbalg
    s.box(3, 1, 2.4, -6, 0.4, -3.4, '#2a2628', T.COBBLE, { r: [0, 0.3, 0] }).box(1.8, 1.4, 1.5, -6.2, 0.7, -3.6, '#322c2e', T.COBBLE, { r: [0, -0.4, 0] });
    for (let i = 0; i < 9; i++) s.box(1.3, 0.24, 0.4, 6 + (Math.floor(i / 3) % 2) * 0.1, 0.24 + Math.floor(i / 3) * 0.25, -3.6 + (i % 3) * 0.5, i % 2 ? COPPER : '#d88a5a', T.METAL, i < 3 ? undefined : { glow: 0.1, c: 0 });
    s.moving.push({ kind: 'zuiger', x: -4.4, y: 0.6, z: 0.4, h: 1.2, w: 1.4, beat: 3.4 }, { kind: 'tandwiel', x: -3.8, y: 4.4, z: -2.3, R: 1.5, color: BRASS, speed: 0.4, w: 0.3 }, { kind: 'tandwiel', x: -1.5, y: 5.6, z: -2.3, R: 1, color: COPPER, speed: -0.6, w: 0.3 }, { kind: 'tandwiel', x: 3.4, y: 4.6, z: -2.3, R: 1.3, color: VERDI, speed: -0.46, w: 0.3 });
    s.box(1.8, 0.7, 1.8, -4.4, 0.3, 0.4, IRON, T.RIVET);
    return s.chest(5, -5.6, -0.4, 0.12).light(0, 2, -0.6, '#ff9a3a', 34, 17, true).light(0, 1.6, 4, '#ffb04a', 16, 11).light(1.6, 5.4, 0.6, '#ffb04a', 12, 10).put('ton', 6.6, 3.4).put('krat', -6.4, 3.8);
  },

  /** De Sterrenwacht: een schijf die langzaam ronddraait, met alle planeten die ze toen kenden. */
  sterren(s) {
    for (const [w, d] of [[13, 9.4], [9.4, 13], [11.6, 11.6]]) s.box(w, 0.4, d, 0, 0.1, 0, '#8a8478', T.BLOCK);
    s.moving.push({ kind: 'schijf', x: 0, y: 0.72, z: 0, R: 4.3, turn: 0.22 }, { kind: 'planeten', x: 0, y: 1.2, z: 0, R: 4.7 });
    s.box(0.5, 1.2, 0.5, 0, 1, 0, BRASS, T.METAL, free);
    // Drie ringen om de hemel
    for (const [R, tilt, c] of [[6.2, 0.2, BRASS], [6.6, -0.5, COPPER], [5.8, 0.9, VERDI]]) for (let i = 0; i < 15; i++) {
      const a = 0.12 + (i / 14) * (PI - 0.24), b = a + 0.23, p = (q) => [cos(q) * R * cos(tilt), sin(q) * R + 0.2, cos(q) * R * sin(tilt)];
      if (sin(a) * R > 2.4) bar(s, p(a), p(b), 0.24, c); else bar(s, p(a), p(b), 0.34, c, T.METAL, { c: abs(cos(a)) > 0.9 ? 1 : 0 });
    }
    // De kijker, gericht op iets wat er niet meer is
    s.box(2, 1.6, 2, -4.6, 1, -5.6, BRICKS[0], T.BRICK).box(0.5, 1.2, 0.5, -4.6, 2.2, -5.6, IRON, T.METAL, free);
    const q = [0.62, 0.7, 0], tube = (l0, l1, w, c) => { const d = [sin(q[1]) * cos(q[0]), sin(q[0]), cos(q[1]) * cos(q[0])], m = (l0 + l1) / 2; s.box(w, w, l1 - l0, -4.6 + d[0] * m, 3.1 + d[1] * m, -5.6 + d[2] * m, c, T.METAL, { r: [-atan2(d[1], d[2]), asin(d[0]), 0], c: 0 }); };
    tube(-1.6, 1, 0.7, COPPER); tube(1, 3, 0.9, BRASS); tube(-2.1, -1.6, 0.4, IRON); tube(2.96, 3.06, 0.7, '#8ff0ff');
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 7 + (i % 3) * 0.5, y = 4 + (i * 1.7) % 5; s.box(0.2, 0.2, 0.2, cos(a) * d, y, sin(a) * d, '#fff4c8', T.PLAIN, { glow: 2, c: 0, r: [0.6, 0.6, 0] }).box(0.02, 9 - y, 0.02, cos(a) * d, (9 + y) / 2, sin(a) * d, '#8a7a5a', T.PLAIN, free); }
    return s.chest(3.6, -5.8, -0.5).light(0, 2.6, 0, '#ffe09a', 24, 15).light(-4.6, 2.6, -3.6, LAMP, 10, 9).lamp(-6.6, 4.6);
  },

  /** De kade. Om twaalf uur zou het schip vertrekken. Iedereen staat al te zwaaien. */
  kade(s) {
    s.box(19, 0.7, 15.6, 0, -0.28, 0, '#a89078', T.COBBLE).box(19.2, 0.4, 0.7, 0, 0.02, 7.7, COPPER, T.RIVET);
    s.box(19, 3.4, 0.6, 0, -1.9, 7.5, '#8a7464', T.BRICK); for (const k of [-1, 1]) { s.box(0.6, 3.4, 9, k * 9.2, -1.9, 3.4, '#8a7464', T.BRICK); for (const z of [1, 4.4]) s.box(0.5, 2.6, 0.5, k * 9.7, -1.2, z, '#6a4a34', T.BARK, free); }
    for (const x of [-8, -4.4, 4.4, 8]) s.box(0.5, 0.8, 0.5, x, 0.44, 7.1, IRON, T.METAL).box(0.7, 0.2, 0.7, x, 0.86, 7.1, IRON, T.METAL, free);
    // Het schip: een romp van klinkwerk, een hut, een schoorsteen en een schoepenrad dat wacht
    const hull = '#7a2e34', deck = 1.1, cz = 11.6;
    for (let i = 0; i < 9; i++) { const x = -8 + i * 2, w = 5.2 - max(0, abs(i - 3.6) - 2.4) * 1.5; s.box(2.04, 3, w, x, -0.4, cz, i % 2 ? hull : shade(hull, 0.93), T.RIVET).box(2.06, 0.24, w + 0.16, x, deck - 0.12, cz, BRASS, T.METAL, free).box(2, 0.1, w - 0.3, x, deck + 0.04, cz, '#a8764a', T.PLANK, free); if (i !== 4) for (const k of [-1, 1]) s.box(2, 0.08, 0.08, x, deck + 0.9, cz + (k * (w - 0.2)) / 2, BRASS, T.METAL, free).box(0.1, 0.9, 0.1, x, deck + 0.5, cz + (k * (w - 0.2)) / 2, BRASS, T.METAL, free); }
    s.box(6, 2.4, 3, -2.4, deck + 1.2, cz + 0.5, IVORY, T.PLANK).box(6.5, 0.24, 3.6, -2.4, deck + 2.5, cz + 0.5, hull, T.RIVET).box(2.6, 1.7, 2.4, -3.8, deck + 3.4, cz + 0.5, IVORY, T.PLANK).box(3, 0.2, 2.9, -3.8, deck + 4.4, cz + 0.5, hull, T.RIVET, free);
    for (let i = 0; i < 4; i++) s.box(0.8, 0.8, 0.08, -4.6 + i * 1.45, deck + 1.4, cz - 1.04, LAMP, T.WINDOW, { fit: true, glow: 0.9, c: 0 });
    s.box(1.8, 0.8, 0.08, -3.8, deck + 3.5, cz - 0.74, LAMP, T.WINDOW, { glow: 0.9, c: 0 }).box(1.3, 4.6, 1.3, 2.2, deck + 2.3, cz + 0.3, '#2e2a34', T.RIVET).box(1.5, 0.8, 1.5, 2.2, deck + 3.7, cz + 0.3, '#c8a04a', T.METAL, free).box(1.6, 0.3, 1.6, 2.2, deck + 4.7, cz + 0.3, '#2e2a34', T.RIVET, free);
    s.moving.push({ kind: 'tandwiel', x: 8.8, y: 0.6, z: cz, R: 2, axis: 'z', color: '#c8a04a', speed: -1.2, w: 2.6, n: 16, hold: true });
    s.box(0.24, 6, 0.24, -7.4, deck + 3, cz, '#6a4a34', T.BARK).box(0.05, 0.9, 1.6, -7.4, deck + 5.3, cz - 0.9, '#d8a24a', T.CLOTH, { leaf: true, sway: 0.6, c: 0 });
    // De loopplank, en zij, die al boven staat te zwaaien
    s.box(2.8, 0.36, 0.7, 0, 0.18, 7.9, '#a8764a', T.PLANK).box(2.8, 0.36, 0.7, 0, 0.54, 8.5, '#a8764a', T.PLANK).box(2.8, 0.3, 0.6, 0, 0.9, 9, '#a8764a', T.PLANK);
    for (const k of [-1, 1]) bar(s, [k * 1.45, 0.9, 7.4], [k * 1.45, 1.9, 9.2], 0.08, BRASS);
    s.moving.push({ kind: 'wachter', x: 2.7, y: 1.1, z: 9.4, rot: PI, coat: '#e8c84a', hat: '#c8485a', skin: '#ecd0b0', up: 2, tall: 0.9 });
    s.box(0.7, 0.5, 0.28, 3.4, 1.4, 9.5, '#f0c83a', T.CLOTH, free).box(0.74, 0.1, 0.32, 3.4, 1.4, 9.5, '#8a5a2a', T.CLOTH, free).box(0.24, 0.12, 0.08, 3.4, 1.72, 9.5, '#8a5a2a', T.CLOTH, free);
    // Wie er op de kade staat. Eén plek is leeg gebleven
    [[-5.6, 5], [-4.2, 5.8], [-2.8, 4.7], [3, 5.4], [4.6, 4.8], [6, 5.7], [-6.8, 3.4]].forEach(([x, z], i) => waits(s, x, z, atan2(-x * 0.3, 3), i));
    s.box(2, 0.12, 0.7, 0, 0.62, 2.2, '#8a5a3a', T.PLANK, { c: 1 }).box(2, 0.6, 0.12, 0, 1, 1.86, '#8a5a3a', T.PLANK, free).box(0.12, 0.5, 0.6, -0.8, 0.32, 2.2, IRON, T.METAL, free).box(0.12, 0.5, 0.6, 0.8, 0.32, 2.2, IRON, T.METAL, free).box(0.2, 0.2, 0.2, 0.5, 0.78, 2.2, '#f4f0e8', T.PLAIN, free).box(0.14, 0.04, 0.14, 0.5, 0.89, 2.2, '#4a2c1c', T.PLAIN, free);
    // Koffers, een klok op een paal en het loket
    for (const [x, z, c] of [[-3.6, 3, '#8a5a3a'], [-3.1, 3.5, '#4a6a5a'], [4, 3.2, '#7a3a44']]) s.box(0.9, 0.62, 0.36, x, 0.36, z, c, T.CLOTH).box(0.94, 0.1, 0.4, x, 0.4, z, shade(c, 0.6), T.CLOTH, free);
    pipe(s, 7.6, 0, 0, 4.2, 0.3, COPPER, true).box(1.8, 1.8, 0.4, 7.6, 4.9, 0, COPPER, T.METAL, free); dial(s, 7.6, 4.9, 0.24, 1.6); dial(s, 7.6, 4.9, -0.24, 1.6, 2);
    s.box(3, 2.6, 2.2, -6.6, 1.3, -4.4, '#7a8a78', T.RIVET).box(3.5, 0.3, 2.8, -6.6, 2.8, -4.4, hull, T.RIVET, free).box(1.6, 1, 0.1, -6.6, 1.6, -3.26, '#2a2024', T.PLAIN, free).box(1.8, 0.14, 0.5, -6.6, 1.06, -3.1, BRASS, T.METAL, free); letters(s, '12:00', -6.6, 3.5, -3.3, 0.13, LAMP); s.box(2.8, 1, 0.1, -6.6, 3.5, -3.36, '#2a2430', T.PLANK, free);
    return s.chest(5.4, cz - 0.4, 0, deck + 0.1).light(2, 3.6, 9, LAMP, 16, 13).light(-6.4, 2.4, -2, LAMP, 10, 9).light(7.2, 3.6, 1.4, LAMP, 10, 10).put('krat', 7, -4.6).put('krat', 6, -5.2).put('ton', 8, -3.4);
  },

  /** De Schroothoop: wat hier ligt, is moe. */
  schroot(s) {
    heap(s, -4.6, -4.4, 2.3); heap(s, 4.8, -4.8, 1.8); heap(s, -6.2, 2.4, 1.3); heap(s, 6, 1.8, 1.5);
    // De hijskraan, met een halve locomotief aan de haak
    s.box(2.4, 1, 2.4, 0.6, 0.4, -6.4, IRON, T.RIVET).box(0.9, 8, 0.9, 0.6, 4.6, -6.4, '#c8903a', T.RIVET).box(0.6, 0.6, 7, 0.6, 8.3, -3.6, '#c8903a', T.RIVET, free); bar(s, [0.6, 6.4, -6.2], [0.6, 8.1, -3], 0.3, '#c8903a');
    s.box(0.08, 3, 0.08, 0.6, 6.6, -0.6, '#3a3a42', T.METAL, free).box(1.5, 0.4, 1.5, 0.6, 5, -0.6, '#c8483a', T.METAL, free).box(1.9, 1.7, 2.6, 0.6, 3.9, -0.6, '#4a6a5a', T.RIVET, { r: [0.1, 0.4, 0.12], c: 0 }).box(1.2, 1.2, 0.2, 0.9, 3.9, 0.7, IVORY, T.DIAL, { fit: true, r: [0.1, 0.4, 0.12], c: 0 });
    // Een reuzenrobot die is gaan zitten
    const g = '#8a9a8a';
    s.box(2.4, 2.4, 1.6, -0.8, 1.6, 4.4, g, T.RIVET, { r: [0, 0.3, 0] }).box(1.4, 1.2, 1.3, -0.6, 3.3, 4.5, shade(g, 1.1), T.RIVET, { r: [0.2, 0.3, 0.1], c: 0 }).box(1, 0.22, 0.1, -0.4, 3.3, 5.16, '#241c1a', T.PLAIN, { r: [0.2, 0.3, 0.1], c: 0 }).box(0.24, 0.16, 0.12, -0.12, 3.3, 5.12, '#ff9a3a', T.PLAIN, { r: [0.2, 0.3, 0.1], glow: 1.2, c: 0 });
    for (const k of [-1, 1]) s.box(0.7, 0.7, 2.4, -0.8 + k * 0.9, 0.4, 6, shade(g, 0.8), T.RIVET, { r: [0, 0.3 + k * 0.2, 0] }).box(0.6, 2, 0.6, -0.8 + k * 1.6, 1.4, 4.4 - k * 0.5, shade(g, 0.86), T.RIVET, { r: [0, 0, k * 0.3], c: 0 });
    s.moving.push({ kind: 'tandwiel', x: 4.4, y: 2.6, z: -3.2, R: 1.2, color: RUST[0], speed: 0.25, w: 0.3 });
    return s.chest(2.6, -2.4, 0.4).light(-0.2, 3.4, 6, '#ff9a3a', 9, 8).light(3, 2.4, -1.6, LAMP, 12, 11).put('buis', -2.4, -7).put('tandsteen', 7.6, 5).put('ton', 3.4, 6).put('krat', 4.4, 6.6);
  },

  /** Kerkhof van de Wekkers. Op elke steen staat hoe laat hij ermee ophield. */
  wekkers(s) {
    s.fence(-8, 7, -2, 7).fence(2, 7, 8, 7).fence(-8, 7, -8, -7.4).fence(8, 7, 8, -7.4).fence(-8, -7.4, 8, -7.4);
    for (let i = 0; i < 12; i++) {
      const x = -5.8 + (i % 4) * 3.85, z = -1.8 + Math.floor(i / 4) * 2.9, k = rand(0.9, 1.25, s.rng), lean = rand(-0.12, 0.12, s.rng), c = pick(['#c8483a', '#5a8ab8', '#d8a24a', '#7a9a6a', '#8a7a6c'], s.rng), h = 0.75 * k;
      if (abs(x) < 1 && z > 3) continue;
      s.box(1.1 * k, 0.2, 0.7 * k, x, 0.08, z, '#7a7068', T.STONE, free).box(0.56 * k, 0.9 * k, 0.24, x, h, z, c, T.METAL, { r: [0, 0, lean], c: 1 }).box(0.9 * k, 0.56 * k, 0.24, x, h, z, c, T.METAL, { r: [0, 0, lean], c: 0 }).box(0.76 * k, 0.76 * k, 0.27, x, h, z, c, T.METAL, { r: [0, 0, lean], c: 0 }).box(0.7 * k, 0.7 * k, 0.06, x, h, z + 0.14, IVORY, T.DIAL, { fit: true, r: [0, 0, lean], c: 0, glow: 0.2 });
      const a = s.rng() * 6.28; s.box(0.04, 0.26 * k, 0.03, x + sin(a) * -0.1 * k, h + cos(a) * 0.1 * k, z + 0.185, '#241c1a', T.PLAIN, { r: [0, 0, a], c: 0 }).box(0.05, 0.17 * k, 0.03, x + sin(a * 2.3) * -0.06, h + cos(a * 2.3) * 0.06, z + 0.187, '#241c1a', T.PLAIN, { r: [0, 0, a * 2.3], c: 0 });
      for (const e of [-1, 1]) s.box(0.22 * k, 0.18 * k, 0.2, x + e * 0.2 * k, h + 0.5 * k, z, BRASS, T.METAL, { r: [0, 0, e * -0.35], c: 0 });
      if (i % 3 === 0) s.put('tandbloem', x + 0.7, z + 0.4, { s: 0.7 });
    }
    // De grootste wekker van allemaal, half in de grond
    const y = 1.9, z = -5.6;
    for (const q of [0, PI / 4]) s.box(4.6, 1.9, 1.5, 0, y, z, '#a83a34', T.METAL, { r: [0, 0, q + 0.12], c: q ? 0 : 1 }).box(1.9, 4.6, 1.5, 0, y, z, '#a83a34', T.METAL, { r: [0, 0, q + 0.12], c: q ? 0 : 1 });
    s.box(3.5, 3.5, 0.2, 0, y, z + 0.8, IVORY, T.DIAL, { fit: true, glow: 0.1, r: [0, 0, 0.12], c: 0 }).box(0.16, 1.4, 0.1, -0.34, y + 0.6, z + 0.96, '#241c1a', T.PLAIN, { r: [0, 0, 0.62], c: 0 }).box(0.22, 0.9, 0.1, -0.06, y + 0.4, z + 0.98, '#241c1a', T.PLAIN, { r: [0, 0, 0.14], c: 0 });
    for (const e of [-1, 1]) s.box(1.3, 1, 1.2, e * 1.2 - 0.3, y + 2.5, z, BRASS, T.METAL, { r: [0, 0, e * -0.35 + 0.12], c: 0 });
    s.box(0.2, 0.9, 0.2, -0.3, y + 2.6, z, IRON, T.METAL, free).box(0.5, 0.36, 0.36, -0.36, y + 3.1, z, IRON, T.METAL, free);
    return s.chest(0, -3.6).light(2.6, 2.6, -1.6, LAMP, 9, 10).light(-5, 1.6, 2, '#8ff0c8', 8, 9).lamp(-2, 7.8).lamp(2, 7.8, 2);
  },

  /** Het Reuzenrad. Beneden stap je in, boven stap je uit. */
  rad(s) {
    const R = 8, hub = R + 2.5, up = 2 * R + 0.3;
    s.box(16, 0.16, 7, 0, 0.02, 0.2, '#a07a5a', T.BRICK, free);
    s.moving.push({ kind: 'rad', x: 0, y: 0, z: 0, R, n: 8, speed: 0.17 });
    for (const z of [-1.75, 1.75]) {
      for (const k of [-1, 1]) bar(s, [k * 5, 0, z], [0, hub, z], 0.46, IRON, T.RIVET).box(1.2, 0.9, 0.9, k * 5, 0.4, z, '#8a7464', T.BLOCK);
      bar(s, [-2.6, hub * 0.48, z], [2.6, hub * 0.48, z], 0.3, COPPER); s.box(1, 1, 0.5, 0, hub, z, BRASS, T.METAL, free);
    }
    // Het platform boven, achter het rad
    for (const x of [-2.1, 2.1]) for (const z of [-2.3, -5.4]) s.box(0.42, up - 0.4, 0.42, x, (up - 0.4) / 2, z, IRON, T.RIVET);
    for (let i = 0; i < 4; i++) for (const x of [-2.1, 2.1]) bar(s, [x, 0.6 + i * 3.8, i % 2 ? -2.3 : -5.4], [x, 4.2 + i * 3.8, i % 2 ? -5.4 : -2.3], 0.18, COPPER);
    s.box(5.6, 0.4, 5, 0, up - 0.2, -3.55, '#a8764a', T.PLANK).box(5.8, 0.24, 5.2, 0, up - 0.44, -3.55, COPPER, T.METAL, free);
    s.box(5.6, 0.9, 0.12, 0, up + 0.45, -6, IRON, T.GRATE); for (const k of [-1, 1]) s.box(0.12, 0.9, 4.6, k * 2.75, up + 0.45, -3.7, IRON, T.GRATE);
    for (const k of [-1, 1]) s.box(0.24, 1.6, 0.24, k * 2.7, up + 0.8, -1.3, BRASS, T.METAL, free).box(0.34, 0.34, 0.34, k * 2.7, up + 1.75, -1.3, LAMP, T.PLAIN, { glow: 2, c: 0 });
    // De gieter van Roestbaard
    s.box(0.5, 0.5, 0.4, 1.7, up + 0.25, -5, '#5a8a9a', T.METAL, free).box(0.09, 0.6, 0.09, 2.06, up + 0.4, -5, '#5a8a9a', T.METAL, { r: [0, 0, -0.8], c: 0 }).box(0.4, 0.07, 0.07, 1.6, up + 0.66, -5, '#5a8a9a', T.METAL, free);
    // Kassa, lampjes, en een bankje dat vroeger een collega was
    s.box(1.8, 2.2, 1.6, -6.2, 1.1, 4.4, '#c8483a', T.PLANK).box(2.3, 0.3, 2.1, -6.2, 2.4, 4.4, IVORY, T.CLOTH, free).box(1.8, 0.24, 1.6, -6.2, 2.66, 4.4, '#c8483a', T.CLOTH, free).box(1.1, 0.8, 0.1, -6.2, 1.5, 5.24, '#2a2024', T.PLAIN, free).box(1.3, 0.12, 0.4, -6.2, 1.06, 5.4, BRASS, T.METAL, free);
    s.box(1.9, 0.14, 0.7, 5.8, 0.62, 5, '#8a9a8a', T.RIVET, { c: 1 }).box(0.24, 0.6, 0.24, 5.1, 0.3, 5, '#7a8a7a', T.METAL, free).box(0.24, 0.6, 0.24, 6.5, 0.3, 5, '#7a8a7a', T.METAL, free).box(1.9, 0.7, 0.14, 5.8, 1, 4.66, '#8a9a8a', T.RIVET, free).box(0.56, 0.5, 0.5, 5.8, 1.62, 4.66, '#a0b0a0', T.RIVET, free).box(0.1, 0.05, 0.04, 5.66, 1.66, 4.93, '#2a2024', T.PLAIN, free).box(0.1, 0.05, 0.04, 5.94, 1.66, 4.93, '#2a2024', T.PLAIN, free).box(0.24, 0.05, 0.04, 5.8, 1.5, 4.93, '#2a2024', T.PLAIN, free);
    for (let i = 0; i < 11; i++) s.box(0.16, 0.16, 0.16, -5 + i, 3.4 - sin((i / 10) * PI) * 0.8, 3.2, ['#ff8a5a', LAMP, '#8ff0c8'][i % 3], T.PLAIN, { glow: 1.8, c: 0 });
    for (const x of [-5.2, 5.2]) s.box(0.16, 3.6, 0.16, x, 1.8, 3.2, BRASS, T.METAL);
    return s.chest(-1.2, -4.8, 0.3, up).light(0, 3, 3, LAMP, 16, 13).light(0, up + 2, -3, LAMP, 12, 11).light(-5.4, 2.4, 6, LAMP, 8, 8);
  },

  /** Het IJzeren Theater. De voorstelling is halverwege. */
  theater(s) {
    const red = '#8a2434';
    s.box(13, 1, 6, 0, 0.5, -4.8, '#7a4e30', T.PLANK).box(13.2, 0.2, 0.3, 0, 0.94, -1.8, BRASS, T.METAL, free).box(3, 0.5, 0.8, 0, 0.25, -1.4, '#7a4e30', T.PLANK);
    s.box(13.6, 8, 0.4, 0, 4.4, -7.8, '#24304a', T.PLANK); for (const k of [-1, 1]) s.box(1.1, 8.4, 1.1, k * 6.6, 4.2, -2, COPPER, T.RIVET).box(1.5, 0.4, 1.5, k * 6.6, 8.2, -2, BRASS, T.METAL, free);
    s.box(15, 1.6, 1, 0, 9, -2, red, T.CLOTH, free).box(15.4, 0.4, 1.4, 0, 9.9, -2, BRASS, T.METAL, free);
    for (let i = 0; i < 8; i++) s.box(1.7, 0.8, 0.3, -6.1 + i * 1.74, 8, -1.8, i % 2 ? red : shade(red, 1.2), T.CLOTH, { r: [0, 0, i % 2 ? 0.1 : -0.1], c: 0 });
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.box(0.7, 7.4, 0.4, k * (5.7 - i * 0.62), 4.7, -2.4 - i * 0.24, i % 2 ? shade(red, 1.2) : red, T.CLOTH, free);
    // Het decor: een zon, een maan en golven die nog draaien
    s.moving.push({ kind: 'tandwiel', x: -3, y: 6.2, z: -7.3, R: 1.2, color: '#ffc84a', speed: 0.3, w: 0.2 }, { kind: 'tandwiel', x: 3.4, y: 6.6, z: -7.3, R: 0.8, color: '#d8e0f0', speed: -0.3, w: 0.2 });
    for (let i = 0; i < 6; i++) s.moving.push({ kind: 'tandwiel', x: -5 + i * 2, y: 1.3, z: -6.9 + (i % 2) * 0.4, R: 0.9, color: i % 2 ? '#3f8a9a' : '#5ab0b8', speed: i % 2 ? 0.6 : -0.6, w: 0.24, n: 12 });
    // Twee marionetten midden in een gevecht: een ridder en een draak
    const string = (x, y, z) => s.box(0.03, 9 - y, 0.03, x, (9 + y) / 2, z, '#e8dcc0', T.PLAIN, free);
    s.box(0.9, 1.2, 0.5, -2, 2.9, -4.2, '#a8b0bc', T.METAL, free).box(0.6, 0.6, 0.6, -2, 3.9, -4.2, '#c0c8d4', T.METAL, free).box(0.4, 0.1, 0.62, -2, 3.94, -4.18, '#1a1a24', T.PLAIN, free).box(0.14, 0.5, 0.5, -2, 4.4, -4.3, '#c8483a', T.FEATHER, free).box(0.3, 1, 0.3, -2.3, 1.9, -4.2, '#8a92a0', T.METAL, { r: [0.4, 0, 0.1], c: 0 }).box(0.3, 1, 0.3, -1.7, 1.9, -4.2, '#8a92a0', T.METAL, { r: [-0.3, 0, -0.1], c: 0 });
    bar(s, [-1.5, 3.2, -4.2], [-0.7, 3.7, -4.1], 0.24, '#8a92a0'); bar(s, [-0.7, 3.7, -4.1], [0.6, 4.7, -4], 0.12, '#f0f4ff');
    for (const [x, y] of [[-2.4, 3.4], [-1.6, 3.4], [-0.7, 3.8]]) string(x, y, -4.2);
    for (let i = 0; i < 6; i++) { const x = 1.5 + i * 0.62, y = 2.6 + sin(i * 1.1) * 0.6; s.box(0.8, 0.8 - i * 0.06, 0.7 - i * 0.06, x, y, -4.2, i % 2 ? '#4a8a5a' : '#5a9a64', T.SCALE, { r: [0, 0, cos(i * 1.1) * 0.4], c: 0 }).box(0.24, 0.3, 0.1, x, y + 0.5, -4.2, '#d8a24a', T.METAL, free); if (i % 2 === 0) string(x, y + 0.4, -4.2); }
    s.box(1.1, 0.7, 0.8, 1.1, 3.6, -4.1, '#5a9a64', T.SCALE, free).box(0.8, 0.3, 0.7, 0.4, 3.4, -4.1, '#5a9a64', T.SCALE, free).box(0.2, 0.2, 0.86, 1.1, 3.8, -4.1, '#ffd84a', T.PLAIN, { glow: 1.4, c: 0 }); string(1.1, 3.9, -4.1);
    // Het publiek
    for (let j = 0; j < 3; j++) for (const k of [-1, 1]) s.box(4, 0.14, 0.6, k * 3.4, 0.56, 1.2 + j * 1.9, '#8a5a3a', T.PLANK, { c: 1 }).box(4, 0.5, 0.12, k * 3.4, 0.9, 1.48 + j * 1.9, '#8a5a3a', T.PLANK, free).box(0.14, 0.5, 0.5, k * 1.6, 0.28, 1.2 + j * 1.9, IRON, T.METAL, free).box(0.14, 0.5, 0.5, k * 5.2, 0.28, 1.2 + j * 1.9, IRON, T.METAL, free);
    waits(s, -4.6, 2.2, PI, 1); waits(s, 2.6, 2.2, PI, 3); waits(s, -2.4, 6, PI - 0.2, 4);
    for (let i = 0; i < 5; i++) s.box(0.4, 0.3, 0.3, -5 + i * 2.5, 1.1, -2, '#2a2024', T.METAL, free).box(0.3, 0.2, 0.06, -5 + i * 2.5, 1.12, -2.16, LAMP, T.PLAIN, { glow: 2, c: 0 });
    return s.chest(4.4, -5.6, -0.3, 1).light(-3, 2.4, -2.8, LAMP, 18, 12).light(3, 2.4, -2.8, LAMP, 18, 12).light(0, 6.4, -4, '#ffb080', 12, 11);
  },

  /** Een halte waar de tijd niet verder komt dan 11:55. De trein is al weg. Te voet. */
  station(s) {
    s.box(17, 0.5, 6, 0, 0.16, -2.4, '#a89078', T.COBBLE).box(17, 0.16, 0.4, 0, 0.42, 0.5, LAMP, T.PLAIN, free);
    for (let i = 0; i < 12; i++) s.box(0.4, 0.14, 2.6, -8.2 + i * 1.5, 0.04, 3, '#5a4030', T.PLANK, free);
    for (const z of [2.2, 3.8]) s.box(17, 0.16, 0.16, 0, 0.18, z, IRON, T.METAL, free);
    s.box(0.6, 1.2, 2.6, 8.6, 0.6, 3, '#c8483a', T.PLANK); for (const z of [2.2, 3.8]) s.box(0.5, 0.5, 0.5, 8.2, 0.8, z, IRON, T.METAL, free);
    // Het gebouw en de overkapping
    s.box(9, 3.6, 3, 0, 2.2, -5.4, BRICKS[0], T.BRICK).box(9.6, 0.3, 3.6, 0, 4.1, -5.4, VERDI, T.RIVET, free).box(8, 0.5, 2.6, 0, 4.4, -5.4, VERDI, T.RIVET, free).box(1.4, 2.3, 0.1, -2.6, 1.56, -3.86, '#3a5a6a', T.PLANK, free);
    for (const x of [0.2, 2.6]) s.box(1.3, 1.4, 0.1, x, 2.2, -3.86, LAMP, T.WINDOW, { fit: true, glow: 0.9, c: 0 });
    for (const x of [-7, -2.4, 2.4, 7]) { pipe(s, x, -0.4, 0.4, 4.4, 0.28, COPPER, true); bar(s, [x, 3.4, -0.5], [x, 4.4, -1.5], 0.16, COPPER); }
    s.box(16.4, 0.2, 3.8, 0, 4.6, -1.6, VERDI, T.RIVET, { r: [0.08, 0, 0], c: 0 }); for (let i = 0; i < 17; i++) s.box(0.7, 0.4, 0.08, -8 + i, 4.32, 0.32, i % 2 ? IVORY : '#c8483a', T.METAL, free);
    // Het bord. Iemand heeft er met krijt iets onder geschreven
    s.box(4.4, 1.3, 0.16, 0, 5.6, -0.4, '#24202a', T.PLANK, free); letters(s, '12:05', 0, 5.6, -0.28, 0.17, LAMP, 1.2); for (const x of [-1.9, 1.9]) s.box(0.14, 1, 0.14, x, 4.9, -0.4, IRON, T.METAL, free);
    s.box(1.5, 1.5, 0.4, -5, 3.4, -0.9, COPPER, T.METAL, free); dial(s, -5, 3.4, -0.66, 1.3);
    // Wie er wacht
    for (const x of [-5, 4.6]) s.box(2.4, 0.12, 0.6, x, 0.96, -2.6, '#8a5a3a', T.PLANK, { c: 1 }).box(2.4, 0.5, 0.1, x, 1.3, -2.9, '#8a5a3a', T.PLANK, free).box(0.12, 0.5, 0.5, x - 1, 0.66, -2.6, IRON, T.METAL, free).box(0.12, 0.5, 0.5, x + 1, 0.66, -2.6, IRON, T.METAL, free);
    waits(s, -1.4, -0.6, 0.2, 5, { y: 0.41 }); waits(s, 3.4, -0.9, -0.3, 2, { y: 0.41 }); waits(s, 6, -1, 0.1, 0, { y: 0.41 });
    s.box(0.9, 0.62, 0.36, 2.6, 0.72, -1.2, '#4a6a5a', T.CLOTH).box(0.8, 0.5, 0.36, 2.7, 1.26, -1.2, '#8a5a3a', T.CLOTH, free);
    return s.chest(-6.6, -4.6, 0.5, 0.41).lamp(-7.6, 5.4).light(0, 3.4, -2, LAMP, 18, 13).light(-6, 3, -3.6, LAMP, 8, 8).put('krat', 6.4, -5).put('ton', 7.4, -4.4);
  },

  /** Een straat waar iedereen bleef staan waar hij stond. */
  straat(s) {
    s.box(16, 0.1, 9, 0, 0, 2.6, '#a89078', T.COBBLE, free);
    const c = [...BRICKS, '#c8a07a', '#8a9a8a'], n = Math.floor(s.rng() * 3);
    townHouse(s, -5.6, -4.4, 4, 5, 2 + (n % 2), c[n]); townHouse(s, -0.6, -4.8, 4.4, 5, 3, c[(n + 1) % 5]); townHouse(s, 5, -4.4, 4.6, 5.2, 2, c[(n + 3) % 5]);
    waits(s, -3.4, 1.6, 0.9, n); waits(s, 2.2, 2.6, -1.2, n + 1); waits(s, 3, 3.1, -1.6, n + 4, { tall: 0.7 });
    // Een handkar met brood dat al tweehonderd jaar vers is
    s.box(1.8, 0.3, 1.1, -6, 0.9, 3.4, '#8a5a3a', T.PLANK).box(1.9, 0.3, 0.1, -6, 1.1, 3.9, '#7a4e30', T.PLANK, free).box(1.9, 0.3, 0.1, -6, 1.1, 2.9, '#7a4e30', T.PLANK, free); for (const z of [2.7, 4.1]) cog(s, 0.5, 0.12, BRASS, { x: -6, y: 0.56, z, n: 10 });
    for (let i = 0; i < 5; i++) s.box(0.5, 0.2, 0.24, -6.6 + i * 0.3, 1.16, 3.4 + (i % 2) * 0.2, '#d8a05a', T.THATCH, { r: [0, 0.3 * i, 0], c: 0 });
    return s.chest(2.5, -2.2, 0).lamp(-3, 5.4).lamp(5.6, 5.4, 2).put('ton', 7.4, -1).light(-0.6, 3, 0.4, LAMP, 12, 11);
  },
};

/** De ingang van Het Uurwerk: een zakhorloge zo groot als een huis, met de deur onder de zes. */
export function gate(s, frame) {
  const R = 6.4, y = 7, z = -1.9;
  s.all(gear(R, 1.7, BRASS, { axis: 'z', y, z, n: 40, dicht: true, c: 0 }));
  s.box(11, 5.4, 1.6, 0, 2.7, z - 0.1, '#b8863a', T.METAL).box(8.6, 0.7, 2.6, 0, 0.3, z, '#8a7464', T.BLOCK, free);
  s.box(9.6, 9.6, 0.3, 0, y, z + 0.94, IVORY, T.DIAL, { fit: true, glow: 0.08, c: 0 });
  s.moving.push({ kind: 'wijzers', x: 0, y, z: z + 1.2, R: 4.6 });
  // De knop en de ring bovenaan
  s.box(1.8, 1.4, 1.2, 0, y + R + 1, z, BRASS, T.METAL, free).box(2.4, 0.5, 1.6, 0, y + R + 1.8, z, shade(BRASS, 1.15), T.METAL, free);
  for (let i = 0; i < 9; i++) { const a = -0.5 + (i / 8) * (PI + 1), k = 1.7; s.box(0.44, 0.76, 0.44, cos(a) * k, y + R + 3.6 + sin(a) * k, z, BRASS, T.METAL, { r: [0, 0, a], c: 0 }); }
  // Het tuimeltje waar je binnengaat, uit de wijzerplaat gezaagd
  s.box(4.4, 4.9, 0.9, 0, 2.4, z + 1, '#5a4030', T.PLANK, { c: 0 });
  for (const k of [-1, 1]) {
    s.moving.push({ kind: 'tandwiel', x: k * 6.6, y: 1.2, z: 0.2, R: 2.5, color: k > 0 ? COPPER : VERDI, speed: k * 0.24, w: 0.5 }, { kind: 'tandwiel', x: k * 9.4, y: 3.4, z: -0.6, R: 1.6, color: k > 0 ? BRASS : COPPER, speed: k * -0.38, w: 0.4 }, { kind: 'tandwiel', x: k * 7.4, y: 5.4, z: -0.9, R: 1, color: BRASS, speed: k * 0.6, w: 0.3 });
    s.box(1.3, 6.4, 1.3, k * 7.2, 3.2, -2.4, BRICKS[1], T.BRICK).box(1.7, 0.4, 1.7, k * 7.2, 6.5, -2.4, COPPER, T.METAL, free).box(0.9, 0.9, 0.9, k * 7.2, 7.1, -2.4, LAMP, T.WINDOW, { fit: true, glow: 1.4, c: 0 }).light(k * 7.6, 5, 2.6, LAMP, 12, 12);
    pipe(s, k * 9.6, -2.6, 0, 5, 0.5, COPPER, true); s.smoke.push([k * 9.6, 5.4, -2.6]);
  }
  return frame(s, '#8a5a30', T.METAL).lamp(-3.6, 4).lamp(3.6, 4, 2).put('tandsteen', -6, 4.4).put('buis', 6, 4);
}
