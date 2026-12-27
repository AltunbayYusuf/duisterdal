// Huizen, kampen, ruïnes en kerkeringangen. Elk bouwwerk is een Site: blokken, lampen, kisten en losse spullen.
import { T } from '../gfx/textures.js';
import { shade, blend } from '../gfx/build.js';
import { crystals } from './props.js';
import { mulberry, rand, pick } from '../core/util.js';
import { ISLES, all, looks } from '../isles/index.js';

const { sin, cos, PI, abs, max } = Math;

export class Site {
  constructor(seed = 1) {
    this.parts = []; this.props = []; this.lights = []; this.chests = []; this.moving = []; this.smoke = []; this.crosses = []; this.cooks = [];
    this.rng = mulberry(seed);
  }
  box(...p) { this.parts.push(p); return this; }
  all(list) { this.parts.push(...list); return this; }
  put(type, x, z, o = {}) { this.props.push({ type, x, z, y: o.y || 0, v: o.v ?? Math.floor(this.rng() * 4), q: o.q || 0, s: o.s || 1 }); return this; }
  light(x, y, z, color = '#ffb060', power = 14, range = 12, fire = false) { this.lights.push({ x, y, z, color, power, range, fire, flicker: fire }); return this; }
  torch(x, z, y = 0) { this.put('fakkel', x, z, { y }); return this.light(x, y + 2.1, z, '#ff9a3e', 13, 11, true); }
  lamp(x, z, q = 0) { this.put('lantaarn', x, z, { q }); const a = (q * PI) / 2; return this.light(x + 0.4 * cos(a), 1.95, z - 0.4 * sin(a), '#ffcf7a', 14, 13); }
  chest(x, z, rot = 0, y = 0) { this.chests.push({ x, z, rot, y }); return this; }
  fire(x, z, big = 1) {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; this.box(0.32, 0.26, 0.32, x + sin(a) * 0.72 * big, 0.12, z + cos(a) * 0.72 * big, '#8a8680', T.STONE, { r: [0, a, 0], c: 0 }); }
    this.box(1 * big, 0.16, 0.18, x, 0.14, z, '#5a3a22', T.BARK, { r: [0, 0.6, 0], c: 0 }).box(1 * big, 0.16, 0.18, x, 0.2, z, '#5a3a22', T.BARK, { r: [0, -0.7, 0], c: 0 });
    this.box(0.46 * big, 0.4 * big, 0.46 * big, x, 0.36, z, '#ff8a1f', T.LAVA, { glow: 1.4, r: [0, 0.4, 0], c: 0 }).box(0.24 * big, 0.5 * big, 0.24 * big, x, 0.6 * big, z, '#ffd24a', T.PLAIN, { glow: 2, r: [0, 0.8, 0], c: 0 });
    return this.light(x, 1.1, z, '#ff9a3e', 24 * big, 16, true);
  }
  /** Drie palen met een ketel erboven; hier kun je koken. */
  pot(x, z, big = 1) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; this.box(0.1, 2.3 * big, 0.1, x + sin(a) * 0.62 * big, 1.06 * big, z + cos(a) * 0.62 * big, '#6b4526', T.BARK, { r: [-0.52 * cos(a), 0, 0.52 * sin(a)], c: 0 }); }
    this.box(0.04, 0.8 * big, 0.04, x, 1.66 * big, z, '#4a4a54', T.METAL, { c: 0 }).box(0.78 * big, 0.5 * big, 0.78 * big, x, 1.08 * big, z, '#3a3a46', T.METAL, { c: 0 }).box(0.92 * big, 0.1, 0.92 * big, x, 1.34 * big, z, '#4a4a58', T.METAL, { c: 0 }).box(0.7 * big, 0.06, 0.7 * big, x, 1.38 * big, z, '#c98f4a', T.MUD, { c: 0 });
    this.cooks.push({ x, z });
    this.smoke.push([x, 1.8 * big, z]);
    return this;
  }
  /** Rij hekken van a naar b. */
  fence(x0, z0, x1, z1) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2)), a = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; this.box(0.2, 1.1, 0.2, x, 0.55, z, '#7a5a38', T.BARK); }
    const L = Math.hypot(x1 - x0, z1 - z0);
    for (const y of [0.42, 0.84]) this.box(0.1, 0.13, L, (x0 + x1) / 2, y, (z0 + z1) / 2, '#8a683f', T.PLANK, { r: [0, a, 0], c: y > 0.5 ? 1 : 0 });
    return this;
  }
  banner(x, z, y, c, w = 0.7, h = 1.5) { return this.box(w, h, 0.05, x, y - h / 2, z, c, T.CLOTH, { c: 0 }).box(w * 0.4, h * 0.3, 0.06, x, y - h * 0.45, z, '#ffd86a', T.CLOTH, { c: 0 }).box(w + 0.2, 0.08, 0.1, x, y, z, '#5a4028', T.BARK, { c: 0 }); }
}

// ---------- Huizen ----------
const WALLS = ['#e8dcc0', '#d8c8a8', '#ece4d4', '#d0b890'], ROOFS = ['#a8442e', '#3f6fa8', '#6b7a3a', '#8a4a6a', '#b5702e'];

/** Dak in treden; geeft het aantal treden terug. */
export function roofOf(s, w, d, top, roof, wall, tex, beam) {
  const n = Math.ceil(w / 2 / 0.55), st = (w / 2 + 0.5) / n;
  for (let i = 0; i < n; i++) {
    const rw = w + 1 - i * st * 2;
    s.box(rw, 0.42, d + 0.9, 0, top + 0.18 + i * 0.4, 0, i % 2 ? shade(roof, 0.92) : roof, T.ROOF, { c: 0 });
    if (rw - 1.3 > 0.4) s.box(rw - 1.3, 0.42, d + 0.94, 0, top + 0.18 + i * 0.4, 0, wall, tex, { c: 0 });
  }
  s.box(0.5, 0.2, d + 1.1, 0, top + 0.1 + n * 0.4, 0, beam, T.BARK, { c: 0 });
  return n;
}

/** Vakwerkhuis met trapdak. Voorkant is +z. */
export function house(s, { w, d, h = 3, floors = 1, wall, roof, tex = T.PLAIN, beam = '#5a3a22', chimney = true, door = 0, sign }) {
  const f = 0.4, H = h * floors, top = f + H;
  s.box(w + 0.4, f + 0.6, d + 0.4, 0, f / 2 - 0.3, 0, '#8f8b84', T.COBBLE).box(w, H, d, 0, f + H / 2, 0, wall, tex);
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(0.28, H, 0.28, x * (w / 2), f + H / 2, z * (d / 2), beam, T.BARK, { c: 0 });
  for (let i = 0; i <= floors; i++) s.box(w + 0.24, 0.22, d + 0.24, 0, f + i * h + (i ? -0.1 : 0.1), 0, beam, T.BARK, { c: 0 });
  const n = roofOf(s, w, d, top, roof, wall, tex, beam);
  // Deur en ramen
  const z = d / 2;
  s.box(1.24, 2.16, 0.12, door, f + 1.04, z + 0.05, beam, T.PLANK, { c: 0 }).box(1, 1.96, 0.16, door, f + 0.98, z + 0.06, shade(roof, 0.75), T.PLANK, { c: 0 }).box(0.09, 0.09, 0.1, door + 0.34, f + 1, z + 0.17, '#ffcf5a', T.METAL, { c: 0 });
  s.box(1.8, 0.2, 0.7, door, 0.1, z + 0.5, '#a09a90', T.STONE, { c: 0 });
  const wx = [];
  for (let x = -w / 2 + 1.1; x <= w / 2 - 1; x += 1.9) wx.push(x);
  for (let fl = 0; fl < floors; fl++) {
    const y = f + fl * h + 1.65;
    for (const x of wx) {
      if (fl || abs(x - door) > 1.2) window_(s, x, y, z, 0, beam);
      window_(s, x, y, -z, 2, beam);
    }
    for (let q = -d / 2 + 1.3; q <= d / 2 - 1; q += 2.2) { window_(s, w / 2, y, q, 1, beam); window_(s, -w / 2, y, q, 3, beam); }
  }
  s.light(door, f + 2.6, z + 0.9, '#ffc06a', 10, 9).box(0.24, 0.3, 0.24, door + 0.85, f + 2.1, z + 0.2, '#ffcf6a', T.WINDOW, { fit: true, glow: 0.8, c: 0 });
  if (chimney) { s.box(0.8, H + n * 0.4 + 0.9, 0.8, w / 2 - 1, (H + n * 0.4 + 0.9) / 2, -d / 4, '#8a7468', T.BRICK, { c: 0 }).box(0.96, 0.2, 0.96, w / 2 - 1, H + n * 0.4 + 0.95, -d / 4, '#6a5a50', T.BRICK, { c: 0 }); s.smoke.push([w / 2 - 1, H + n * 0.4 + 1.3, -d / 4]); }
  if (sign) s.box(0.1, 0.1, 1, door + 1.3, f + 2.75, z + 0.5, beam, T.BARK, { c: 0 }).box(0.08, 0.7, 0.8, door + 1.3, f + 2.25, z + 0.55, '#a8783e', T.PLANK, { c: 0 }).box(0.1, 0.34, 0.34, door + 1.3, f + 2.25, z + 0.55, sign, T.CLOTH, { c: 0, glow: 0.1 });
  return s;
}
function window_(s, x, y, z, side, beam) {
  const o = { c: 0, fit: true }, out = side === 1 ? [0.05, 0] : side === 3 ? [-0.05, 0] : [0, side ? -0.05 : 0.05], flip = side % 2;
  s.box(flip ? 0.12 : 0.9, 0.9, flip ? 0.9 : 0.12, x + out[0], y, z + out[1], '#ffffff', T.WINDOW, o);
  s.box(flip ? 0.24 : 1.1, 0.1, flip ? 1.1 : 0.24, x + out[0] * 2, y - 0.5, z + out[1] * 2, beam, T.PLANK, { c: 0 });
}
export const flowerbox = (s, x, z, w) => { s.box(w, 0.3, 0.4, x, 0.6, z, '#7a5228', T.PLANK, { c: 0 }); for (let i = 0; i < w / 0.3; i++) s.box(0.16, 0.16, 0.16, x - w / 2 + 0.15 + i * 0.3, 0.86, z, pick(['#ff5a6a', '#ffd23e', '#ff9ad0', '#ffffff'], s.rng), T.PLAIN, { c: 0 }); };

/** Muur met openingen. along = 'x' of 'z', at = plaats op de andere as, holes = [midden, breedte, onderkant, bovenkant]. */
export function wallWith(s, along, at, len, y0, h, c, holes, frame) {
  const box = (a, b, lo, hi, thick, color, tex, o) => { if (b - a > 0.02 && hi - lo > 0.02) s.box(along === 'x' ? b - a : thick, hi - lo, along === 'x' ? thick : b - a, along === 'x' ? (a + b) / 2 : at, y0 + (lo + hi) / 2, along === 'x' ? at : (a + b) / 2, color, tex, o); };
  let x = -len / 2;
  for (const [m, b, lo, hi] of holes) {
    const l = m - b / 2, r = m + b / 2;
    box(x, l, 0, h, 0.3, c, T.PLAIN, { c: 1 });
    box(l, r, 0, lo, 0.3, c, T.PLAIN, { c: 1 });
    box(l, r, hi, h, 0.3, c, T.PLAIN, { c: 1 });
    // Kozijn, en in een raam een kruis
    for (const [p, q] of [[l - 0.06, l + 0.06], [r - 0.06, r + 0.06]]) box(p, q, lo, hi, 0.38, frame, T.PLANK, { c: 0 });
    box(l - 0.12, r + 0.12, hi - 0.04, hi + 0.12, 0.42, frame, T.PLANK, { c: 0 });
    if (lo) { box(l - 0.14, r + 0.14, lo - 0.1, lo + 0.04, 0.5, frame, T.PLANK, { c: 0 }); box(m - 0.03, m + 0.03, lo, hi, 0.08, frame, T.PLANK, { c: 0 }); box(l, r, (lo + hi) / 2 - 0.03, (lo + hi) / 2 + 0.03, 0.08, frame, T.PLANK, { c: 0 }); }
    x = r;
  }
  box(x, len / 2, 0, h, 0.3, c, T.PLAIN, { c: 1 });
}
/** Maten van jouw huis: breedte, diepte, vloer, hoogte en deuropening. */
export const OWN = { w: 11, d: 8, f: 0.3, h: 3.3, gap: 1.5 };
/** Jouw huis: hol, zodat je er echt in kunt. De inrichting staat in home.js. */
export function ownHouse(s) {
  const { w, d, f, h, gap } = OWN, beam = '#5a3a22', wall = '#efe4cc', roof = '#2f7a72', z = d / 2, sill = [1, 2.2];
  s.box(w + 0.5, f + 0.6, d + 0.5, 0, f / 2 - 0.3, 0, '#8f8b84', T.COBBLE).box(w - 0.2, 0.04, d - 0.2, 0, f - 0.015, 0, '#b07c44', T.PLANK, { c: 0 });
  wallWith(s, 'x', z - 0.15, w, f, h, wall, [[-3.3, 1.4, ...sill], [0, gap, 0, 2.36], [3.3, 1.4, ...sill]], beam);
  wallWith(s, 'x', -z + 0.15, w, f, h, wall, [[-4.2, 1.1, 1.4, 2.3]], beam);
  wallWith(s, 'z', -w / 2 + 0.15, d - 0.6, f, h, wall, [[-0.6, 1.2, ...sill]], beam);
  wallWith(s, 'z', w / 2 - 0.15, d - 0.6, f, h, wall, [[1, 1.1, ...sill]], beam);
  for (const x of [-1, 1]) for (const q of [-1, 1]) s.box(0.36, h, 0.36, x * (w / 2 - 0.05), f + h / 2, q * (z - 0.05), beam, T.BARK, { c: 0 });
  s.box(w, 0.2, d, 0, f + h + 0.1, 0, '#a8834f', T.PLANK, { c: 1 }).box(w + 0.24, 0.24, d + 0.24, 0, f + h + 0.1, 0, beam, T.BARK, { c: 0 });
  for (const x of [-3.6, 0, 3.6]) s.box(0.24, 0.24, d - 0.6, x, f + h - 0.1, 0, beam, T.BARK, { c: 0 });
  const n = roofOf(s, w, d, f + h + 0.2, roof, wall, T.PLAIN, beam);
  s.box(0.5, h + 0.2, 1.7, w / 2 + 0.24, f + h / 2, -1.1, '#9a7a68', T.BRICK).box(0.9, 3.6, 1.2, w / 2 - 0.35, f + h + 1.7, -1.1, '#9a7a68', T.BRICK, { c: 0 }).box(1.06, 0.2, 1.36, w / 2 - 0.35, f + h + 3.5, -1.1, '#6a5a50', T.BRICK, { c: 0 });
  // Stoep, afdak, lantaarn en bloemen
  s.box(2.4, 0.16, 1, 0, 0.08, z + 0.7, '#a09a90', T.STONE, { c: 0 }).box(2.4, 0.12, 1.3, 0, f + 2.78, z + 0.55, roof, T.ROOF, { c: 0, r: [0.16, 0, 0] });
  for (const x of [-1.05, 1.05]) s.box(0.1, 0.9, 0.1, x, f + 2.36, z + 0.5, beam, T.BARK, { c: 0, r: [0.75, 0, 0] });
  s.light(-1.2, f + 2.1, z + 0.8, '#ffc06a', 11, 10).box(0.24, 0.32, 0.24, -1.2, f + 2, z + 0.24, '#ffcf6a', T.WINDOW, { fit: true, glow: 0.9, c: 0 });
  flowerbox(s, -3.3, z + 0.3, 1.5);
  flowerbox(s, 3.3, z + 0.3, 1.5);
  // Rond venster in de gevel
  for (const k of [1, -1]) s.box(0.9, 0.9, 0.06, 0, f + h + 0.2 + n * 0.16, k * (z + 0.48), '#ffffff', T.WINDOW, { fit: true, c: 0 }).box(1.1, 0.1, 0.1, 0, f + h + 0.2 + n * 0.16 - 0.5, k * (z + 0.5), beam, T.PLANK, { c: 0 });
  return s;
}

export const HOUSES = {
  home: (s, w, d) => { house(s, { w, d, wall: pick(WALLS, s.rng), roof: pick(ROOFS, s.rng) }); flowerbox(s, -w / 2 + 1.2, d / 2 + 0.3, 1.2); if (s.rng() < 0.6) s.put('ton', w / 2 - 0.4, d / 2 + 0.7); return s; },
  hall: (s, w, d) => {
    house(s, { w, d, h: 3.4, floors: 1, wall: '#ece4d4', roof: '#3f6fa8', chimney: false });
    s.box(3, 8.6, 3, 0, 4.3, -d / 2 - 0.6, '#dcd2bc', T.PLAIN).box(3.4, 0.3, 3.4, 0, 8.5, -d / 2 - 0.6, '#5a3a22', T.BARK, { c: 0 });
    for (let i = 0; i < 5; i++) s.box(3.6 - i * 0.7, 0.5, 3.6 - i * 0.7, 0, 8.9 + i * 0.5, -d / 2 - 0.6, '#3f6fa8', T.ROOF, { c: 0 });
    s.box(1.5, 1.5, 0.1, 0, 7.2, -d / 2 + 0.95, '#f4ecd8', T.PLAIN, { c: 0, glow: 0.35 }).box(0.1, 0.6, 0.14, 0, 7.4, -d / 2 + 0.98, '#2a2018', T.PLAIN, { c: 0 }).box(0.45, 0.1, 0.14, 0.2, 7.2, -d / 2 + 0.98, '#2a2018', T.PLAIN, { c: 0 });
    return s.banner(-3, d / 2 + 0.16, 3.4, '#3f6fa8').banner(3, d / 2 + 0.16, 3.4, '#3f6fa8');
  },
  smith: (s, w, d) => {
    house(s, { w: w - 2.4, d, wall: '#a89a8a', tex: T.BRICK, roof: '#5a5a62', sign: '#c8d0d8' });
    const x = w / 2 - 0.2;
    s.box(3.4, 0.2, d, x, 0.1, 0.4, '#8f8b84', T.COBBLE, { c: 0 }).box(3.8, 0.26, d + 0.4, x, 3.2, 0.4, '#5a5a62', T.ROOF, { c: 0 });
    for (const z of [-d / 2 + 0.6, d / 2 + 0.2]) s.box(0.3, 3.1, 0.3, x + 1.5, 1.55, z, '#5a3a22', T.BARK);
    s.box(1.8, 1.1, 1.4, x + 0.4, 0.55, -d / 2 + 1.2, '#7a6a60', T.BRICK).box(1.4, 0.2, 1, x + 0.4, 1.16, -d / 2 + 1.2, '#ff7a1f', T.LAVA, { glow: 1.6, c: 0 }).box(1.9, 1.6, 0.5, x + 0.4, 2, -d / 2 + 0.7, '#6a5a50', T.BRICK, { c: 0 });
    s.light(x + 0.4, 1.8, -d / 2 + 1.5, '#ff7a2e', 26, 13, true).smoke.push([x + 0.4, 3.6, -d / 2 + 0.7]);
    return s.box(0.5, 0.6, 0.5, x - 0.2, 0.3, 1.2, '#5a4028', T.LOG).box(0.9, 0.3, 0.4, x - 0.2, 0.76, 1.2, '#4a4e58', T.METAL).box(0.3, 0.16, 0.3, x + 0.36, 0.8, 1.2, '#4a4e58', T.METAL, { c: 0 }).put('ton', x + 1, d / 2 - 0.4).put('krat', x + 1, 0.4);
  },
  shop: (s, w, d) => {
    house(s, { w, d, wall: '#e8dcc0', roof: '#4f8a5a', sign: '#ffd23e', door: -1.6 });
    for (let i = 0; i < 6; i++) s.box(0.56, 0.1, 2, -0.1 + i * 0.56, 2.72, d / 2 + 1.1, i % 2 ? '#f4ecd8' : '#c23a2e', T.CLOTH, { c: 0, r: [0.24, 0, 0] });
    s.box(3.4, 0.9, 0.7, 1.3, 0.45, d / 2 + 1.5, '#8a5a30', T.PLANK).box(0.14, 2.5, 0.14, -0.3, 1.25, d / 2 + 1.95, '#5a3a22', T.BARK).box(0.14, 2.5, 0.14, 2.9, 1.25, d / 2 + 1.95, '#5a3a22', T.BARK);
    for (const [x, c] of [[0.2, '#ff4a5a'], [0.7, '#4f8aff'], [1.2, '#ff4a5a'], [1.7, '#ffcf3e'], [2.3, '#7ae86a']]) s.box(0.2, 0.28, 0.2, x, 1.04, d / 2 + 1.5, c, T.CRYSTAL, { c: 0, glow: 0.4 });
    return s.put('krat', 3, d / 2 + 0.5).put('ton', -3.2, d / 2 + 0.7);
  },
  inn: (s, w, d) => { house(s, { w, d, floors: 2, h: 2.7, wall: '#e0cfa8', roof: '#a8442e', sign: '#ffb02e' }); flowerbox(s, -2.6, d / 2 + 0.3, 1.8); s.box(1.8, 0.12, 0.9, -2.4, 0.86, d / 2 + 2.6, '#8a5a30', T.PLANK, { c: 1 }).box(0.2, 0.8, 0.6, -2.4, 0.4, d / 2 + 2.6, '#6b4526', T.PLANK); for (const z of [1.7, 3.5]) s.box(1.7, 0.1, 0.4, -2.4, 0.46, d / 2 + z, '#8a5a30', T.PLANK, { c: 0 }); return s.box(0.2, 0.3, 0.2, -2.1, 1.05, d / 2 + 2.6, '#ffcf5a', T.METAL, { c: 0 }).put('ton', 3.6, d / 2 + 0.7).put('ton', 2.8, d / 2 + 0.8).lamp(1.8, d / 2 + 2.6); },
  stable: (s, w, d) => {
    s.box(w, 3, 0.3, 0, 1.5, -d / 2, '#8a5a30', T.PLANK).box(0.3, 3, d, -w / 2, 1.5, 0, '#8a5a30', T.PLANK).box(0.3, 3, d, w / 2, 1.5, 0, '#8a5a30', T.PLANK).box(0.2, 1.6, d - 1, 0, 0.8, -0.5, '#7a4e28', T.PLANK);
    for (const x of [-w / 2, 0, w / 2]) s.box(0.36, 3.2, 0.36, x, 1.6, d / 2, '#5a3a22', T.BARK);
    for (let i = 0; i < 5; i++) s.box(w + 1, 0.36, d + 1 - i * 1.7, 0, 3.2 + i * 0.36, 0, i % 2 ? '#b89040' : '#c9a04a', T.THATCH, { c: 0 });
    s.box(w - 0.6, 0.06, d - 0.6, 0, 0.05, 0, '#d8b45a', T.THATCH, { c: 0 }).box(1.6, 0.5, 0.6, -w / 4, 0.25, -d / 2 + 0.7, '#6b4526', T.PLANK).put('hooibaal', w / 4, -d / 2 + 1, { q: 1 }).put('hooibaal', w / 2 + 1.2, 0.6).put('hooibaal', w / 2 + 1.3, 2);
    s.moving.push({ kind: 'horse', x: w / 4, z: 0.6, rot: 0 });
    return s.fence(-w / 2, d / 2 + 4, w / 2, d / 2 + 4).fence(-w / 2, d / 2, -w / 2, d / 2 + 4).light(0, 2.6, 0, '#ffc06a', 10, 10);
  },
  tower: (s) => {
    s.box(5, 1, 5, 0, 0.2, 0, '#8f8b84', T.COBBLE).box(4, 9, 4, 0, 4.7, 0, '#a8a4a0', T.BRICK).box(4.8, 0.5, 4.8, 0, 9.2, 0, '#7a7672', T.BRICK, { c: 0 }).box(4.4, 2.2, 4.4, 0, 10.4, 0, '#a8a4a0', T.BRICK, { c: 0 });
    for (let i = 0; i < 8; i++) s.box(5 - i * 0.62, 0.7, 5 - i * 0.62, 0, 11.8 + i * 0.66, 0, '#2f4a8a', T.ROOF, { c: 0 });
    s.box(0.5, 0.7, 0.5, 0, 17.3, 0, '#7ab8ff', T.CRYSTAL, { c: 0, glow: 1.6 }).light(0, 17, 0, '#7ab8ff', 20, 16);
    s.box(1.2, 2, 0.16, 0, 1.6, 2.04, '#5a3a22', T.PLANK, { c: 0 });
    for (const [x, z, q] of [[0, 2.2, 0], [0, -2.2, 2], [2.2, 0, 1], [-2.2, 0, 3]]) { window_(s, x, 10.4, z, q, '#4a4642'); if (q) window_(s, x * 0.91, 5.4, z * 0.91, q, '#4a4642'); }
    return s.box(0.8, 0.9, 0.12, 0, 5.4, 2.04, '#ffffff', T.WINDOW, { fit: true, c: 0 });
  },
  witch: (s, w, d) => {
    house(s, { w, d, h: 3.2, wall: '#8a78a8', roof: '#4a2f7a', beam: '#3a2a4a', sign: '#c56bff' });
    s.all(crystals(s.rng, '#b05cff', 0.8, 0.8).map((p) => { p[3] -= w / 2 + 1; p[5] += d / 2 + 0.6; return p; })).light(-w / 2 - 1, 1.4, d / 2 + 0.8, '#b05cff', 12, 9);
    return s.box(0.8, 0.7, 0.8, w / 2 + 0.8, 0.45, d / 2 + 0.8, '#2a2a32', T.METAL).box(0.62, 0.08, 0.62, w / 2 + 0.8, 0.82, d / 2 + 0.8, '#7affb0', T.CRYSTAL, { glow: 1.4, c: 0 }).put('gloeipaddo', -w / 2 - 0.5, -1, { s: 0.5 });
  },
};

// ---------- Kampen en bezienswaardigheden ----------
export const STONE = { weide: ['#a8a49c', T.BRICK], bos: ['#8f9a80', T.MOSSY], moeras: ['#7f8a68', T.MOSSY], woestijn: ['#d8b070', T.SANDSTONE], sneeuw: ['#b0c4d4', T.BRICK], vulkaan: ['#6a5450', T.BRICK], schaduw: ['#6a5a88', T.BRICK], ...looks('stone') };
const CLOTHS = { weide: '#8a6a3a', bos: '#5a6a3a', moeras: '#5a6a4a', woestijn: '#c9883a', sneeuw: '#6a8ab0', vulkaan: '#8a2a1c', schaduw: '#5a2f8a', ...looks('cloth') };

function tent(s, x, z, c, q = 0, k = 1) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const w = (3 - i * 0.5) * k, y = 0.18 + i * 0.36 * k;
    if (q % 2) s.box(3 * k, 0.37 * k, w, x, y, z, i % 2 ? c : shade(c, 0.88), T.CLOTH, { c: i < 3 ? undefined : 0 });
    else s.box(w, 0.37 * k, 3 * k, x, y, z, i % 2 ? c : shade(c, 0.88), T.CLOTH, { c: i < 3 ? undefined : 0 });
  }
  const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][q];
  s.box(q % 2 ? 0.06 : 0.9 * k, 1.2 * k, q % 2 ? 0.9 * k : 0.06, x + f[0] * 1.51 * k, 0.6 * k, z + f[1] * 1.51 * k, '#1a1210', T.PLAIN, { c: 0 });
  return s.box(0.12, 2.5 * k, 0.12, x, 1.25 * k, z, '#5a3a22', T.BARK, { c: 0 });
}
function pillar(s, x, z, h, [c, t]) { return s.box(1, 0.4, 1, x, 0.2, z, shade(c, 0.86), t).box(0.72, h, 0.72, x, h / 2, z, c, t).box(1, 0.3, 1, x, h + 0.1, z, shade(c, 0.9), t); }
function wall(s, x0, z0, x1, z1, h, [c, t], broken = 1) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1)), dx = x1 !== x0;
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, y = max(0.5, h - broken * s.rng() * h * 0.8); s.box(dx ? 1.02 : 0.7, y, dx ? 0.7 : 1.02, x0 + (x1 - x0) * k, y / 2, z0 + (z1 - z0) * k, s.rng() < 0.3 ? shade(c, 0.9) : c, t); }
  return s;
}
function grave(s, x, z, c, t) { const k = s.rng(); if (k < 0.6) s.box(0.7, 0.8, 0.2, x, 0.4, z, c, t).box(0.5, 0.2, 0.2, x, 0.9, z, c, t, { c: 0 }); else s.box(0.18, 1.2, 0.18, x, 0.6, z, c, t).box(0.7, 0.18, 0.18, x, 0.86, z, c, t, { c: 0 }); return s.box(0.9, 0.14, 1.6, x, 0.05, z + 0.95, '#5a4a38', T.DIRT, { c: 0 }); }

export const SITES = {
  camp(s, zone) {
    const c = CLOTHS[zone];
    tent(s, -4, -3.4, c, 0); tent(s, 4.2, -2.6, shade(c, 0.85), 3); tent(s, 0.6, 5, blend(c, '#ffffff', 0.12), 2, 0.85);
    s.fire(0, 0).chest(-0.6, -5, 0).put('krat', 2.2, -5).put('ton', 1.4, -5.6).put('krat', -6, 1.6).put('boomstam', -1.6, 1.9, { q: 1, s: 0.7 });
    for (const [x, z] of [[-6.6, -6.4], [6.4, 5.6]]) s.box(0.3, 3, 0.3, x, 1.5, z, '#5a3a22', T.BARK).box(0.5, 0.46, 0.46, x, 3.1, z, '#e8dcc0', T.BONE, { c: 0 }).box(0.12, 0.12, 0.04, x - 0.11, 3.12, z + 0.24, '#1a1210', T.PLAIN, { c: 0 }).box(0.12, 0.12, 0.04, x + 0.11, 3.12, z + 0.24, '#1a1210', T.PLAIN, { c: 0 }).banner(x, z + 0.2, 2.6, c, 0.6, 1.2);
    return s.torch(5.6, -6).torch(-6.2, 5.4);
  },
  ruin(s, zone) {
    const m = STONE[zone];
    s.box(11, 0.2, 9, 0, 0.02, 0, shade(m[0], 0.8), T.TILE, { c: 0 });
    wall(s, -5.5, -4.5, 5.5, -4.5, 3.6, m, 0.8); wall(s, -5.5, -4.5, -5.5, 4.5, 3, m, 1.1); wall(s, 5.5, -4.5, 5.5, 1, 2.6, m, 1.2); wall(s, -5.5, 4.5, -2, 4.5, 1.6, m, 1);
    for (const [x, z, h] of [[-3, -1.6, 3.4], [3, -1.6, 1.4], [-3, 2, 2.2], [3, 2, 3.4]]) pillar(s, x, z, h, m);
    s.box(0.8, 0.7, 3, 1, 0.36, 3.2, m[0], m[1], { r: [0, 0.5, 0], c: 1 }).box(2, 5.4, 2, -5, 2.7, -4, shade(m[0], 0.94), m[1]);
    return s.chest(0, -3.2).torch(4.4, -3.6).torch(-1.6, -3.7);
  },
  shrine(s, zone) {
    const [c, t] = STONE[zone];
    s.box(3, 0.4, 3, 0, 0.1, 0, c, t).box(1.6, 0.4, 1.6, 0, 0.5, 0, shade(c, 1.1), t);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, h = rand(1.8, 3.2, s.rng); s.box(0.9, h, 0.6, sin(a) * 4.6, h / 2, cos(a) * 4.6, c, i % 2 ? T.RUNE : t, { r: [0, a, 0], c: 1 }); }
    s.moving.push({ kind: 'shrine', x: 0, y: 1.5, z: 0 });
    return s.light(0, 2, 0, '#8fe8ff', 16, 11);
  },
  graveyard(s, zone) {
    const [c, t] = STONE[zone];
    for (let i = 0; i < 9; i++) grave(s, -4.6 + (i % 3) * 2.4, -1.6 + Math.floor(i / 3) * 2.8, c, t);
    s.box(4, 2.8, 3.4, 4.4, 1.4, -4.4, c, t).box(4.6, 0.4, 4, 4.4, 2.9, -4.4, shade(c, 0.85), t, { c: 0 }).box(3.4, 0.4, 2.8, 4.4, 3.3, -4.4, shade(c, 0.9), t, { c: 0 }).box(1.2, 2, 0.1, 4.4, 1, -2.66, '#14100e', T.PLAIN, { c: 0 });
    s.fence(-7, -7, 7, -7).fence(-7, -7, -7, 7).fence(7, -7, 7, 7).fence(-7, 7, -2, 7).fence(2, 7, 7, 7);
    return s.chest(4.4, -1.8).put(zone === 'vulkaan' ? 'verkoold' : zone === 'schaduw' ? 'duister' : 'dood', -5.4, -5.2).lamp(1.6, 6.2, 1);
  },
  farm(s) {
    for (const [x0, z0] of [[-10, -6], [-10, 3], [2, 3]]) for (let r = 0; r < 4; r++) { s.box(8, 0.16, 1, x0 + 4, 0.04, z0 + r * 1.7, '#6b4a2e', T.DIRT, { c: 0 }); for (let i = 0; i < 9; i++) s.crosses.push([0.9, 1.1, x0 + 0.4 + i * 0.9, 0.1, z0 + r * 1.7, '#f0d060', T.CROP]); }
    s.box(0.16, 2, 0.16, -0.2, 1, 1, '#6b4526', T.BARK).box(1.6, 0.16, 0.16, -0.2, 1.5, 1, '#6b4526', T.BARK, { c: 0 }).box(0.7, 0.7, 0.4, -0.2, 1.4, 1, '#a83a2a', T.CLOTH, { c: 0 }).box(0.5, 0.5, 0.5, -0.2, 2.1, 1, '#e0b84a', T.THATCH, { c: 0 }).box(0.9, 0.08, 0.9, -0.2, 2.4, 1, '#c9a04a', T.THATCH, { c: 0 });
    const b = new Site(7);
    house(b, { w: 7, d: 6, wall: '#a83a2a', tex: T.PLANK, roof: '#6a5a50', beam: '#f0e8d8', chimney: false });
    for (const p of b.parts) { p[3] += 6; p[5] -= 7; s.parts.push(p); }
    return s.put('hooibaal', 1, -5).put('hooibaal', 1.6, -6.6, { q: 1 }).put('hooibaal', 11, -3).fence(-12, -8, 1, -8).fence(-12, -8, -12, 11).fence(-12, 11, 12, 11).lamp(2.4, -2.6);
  },
  windmill(s) {
    for (let i = 0; i < 5; i++) s.box(5 - i * 0.5, 2, 5 - i * 0.5, 0, 1 + i * 2, 0, i % 2 ? '#e8dcc0' : '#dccfb0', T.PLAIN, { c: i ? 0 : undefined });
    for (let i = 0; i < 4; i++) s.box(3.6 - i * 0.8, 0.6, 3.6 - i * 0.8, 0, 10.2 + i * 0.55, 0, '#8a4a2a', T.ROOF, { c: 0 });
    s.box(1.2, 2.1, 0.14, 0, 1.05, 2.52, '#5a3a22', T.PLANK, { c: 0 }).box(0.4, 0.4, 1.4, 0, 9, 2, '#5a3a22', T.BARK, { c: 0 });
    window_(s, 0, 5, 2.05, 0, '#5a3a22');
    s.moving.push({ kind: 'blades', x: 0, y: 9, z: 2.8 });
    return s.put('krat', 2.4, 3).put('ton', -2.6, 3).light(0, 3, 3.4, '#ffc06a', 10, 9);
  },
  dock(s) {
    for (let i = 0; i < 9; i++) s.box(2.2, 0.16, 1.02, 0, 0.42, i * 1.05, i % 2 ? '#a8783e' : '#9a6c36', T.PLANK, { c: 1 });
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) s.box(0.24, 3.4, 0.24, k * 1.1, -0.7, i * 2.8, '#5a3a22', T.BARK);
    return s.box(1.2, 0.4, 2.6, 2.6, -0.2, 6, '#7a5228', T.PLANK, { c: 0 }).box(0.9, 0.1, 2.2, 2.6, 0.02, 6, '#4a3018', T.PLANK, { c: 0 }).put('krat', -0.5, 1, { y: 0.5 }).lamp(1.8, -0.8).fire(-3.6, -2.6).pot(-3.6, -2.6);
  },
  gianttree(s, zone, dead) {
    const bark = dead ? '#4a3f5e' : '#5a4230', leafC = '#3f7a35';
    s.box(4.4, 15, 4.4, 0, 7.5, 0, bark, T.BARK).box(6, 1.4, 2, 0.4, 0.7, 0, shade(bark, 0.9), T.BARK).box(2, 1.6, 6.6, -0.2, 0.8, 0.2, shade(bark, 0.9), T.BARK).box(1.9, 2.6, 0.1, 0, 1.3, 2.22, '#120c08', T.PLAIN, { c: 0 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05, y = 9 + i * 1.1; s.box(1.2, 6, 1.2, sin(a) * 3, y + 1.4, cos(a) * 3, bark, T.BARK, { r: [0.9 * cos(a), 0, -0.9 * sin(a)] }); }
    if (!dead) for (const [w, h, x, y, z] of [[15, 3, 0, 15, 0], [11, 2.6, 1.5, 17.6, -1], [7, 2.2, -1, 19.8, 0.5], [7, 2.4, 6, 12.6, 3], [7, 2.4, -5.6, 13, -4], [6, 2.2, -4, 12, 5]]) s.box(w * 0.8, h * 0.8, w * 0.8, x, y, z, shade(leafC, 0.5), T.GRASS, { c: 0 }).box(w, h, w, x, y, z, y > 16 ? blend(leafC, '#a8d060', 0.25) : leafC, T.LEAVES, { leaf: true, sway: 0.5, c: 0 });
    else s.all(crystals(s.rng, '#c56bff', 0.7, 1.4, 6).map((p) => { p[5] += 4.6; return p; })).light(0, 2, 5, '#c56bff', 18, 13);
    for (let i = 0; i < 5; i++) s.put(dead ? 'duistersteen' : 'gloeipaddo', sin(i * 1.4 + 0.6) * 5.6, cos(i * 1.4 + 0.6) * 5.6);
    return s.chest(0, 3.6).light(0, 2.4, 3.4, dead ? '#c56bff' : '#7affc8', 12, 10);
  },
  hut(s) { house(s, { w: 5, d: 5, wall: '#7a6248', tex: T.PLANK, roof: '#5a4a35', chimney: false }); return s.put('ton', 3.2, 1).put('stronk', -3.4, 3).put('boomstam', 3.6, -2, { q: 1 }).chest(1.6, 3.9).box(0.9, 0.5, 0.06, -1, 2.2, 2.6, '#8a683f', T.PLANK, { r: [0, 0, 0.3], c: 0 }); },
  witchhut(s) {
    for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) s.box(0.4, 3.6, 0.4, x, 0.9, z, '#4a3a2a', T.BARK);
    s.box(6, 0.3, 7.4, 0, 1.5, 0.6, '#6b4a2e', T.PLANK).box(4.6, 3, 4.4, 0, 3.1, -0.4, '#5a4a5e', T.PLANK);
    for (let i = 0; i < 7; i++) s.box(6 - i * 0.8, 0.5, 6 - i * 0.8, i * 0.08, 4.8 + i * 0.46, -0.4, '#3a2f4a', T.ROOF, { c: 0 });
    s.box(1.2, 2, 0.1, 0, 2.6, 1.84, '#2a1c30', T.PLANK, { c: 0 }); window_(s, 1.5, 3.2, 1.8, 0, '#2a1c30');
    for (let i = 0; i < 3; i++) s.box(2, 0.4 + i * 0.45, 0.7, 0, (0.4 + i * 0.45) / 2, 6.2 - i * 0.7, '#6b4a2e', T.PLANK);
    s.box(1.4, 1, 1.4, 4.6, 0.6, 3, '#22222a', T.METAL).box(1.1, 0.1, 1.1, 4.6, 1.12, 3, '#9bff5a', T.CRYSTAL, { glow: 1.5, c: 0 }).light(4.6, 1.8, 3, '#9bff5a', 20, 13);
    return s.chest(-1.8, 2.9, 0, 1.65).torch(-3.8, 5.4).put('gloeipaddo', -5, 1).put('gloeipaddo', 5.6, -1.6);
  },
  shipwreck(s) {
    const w = '#6b4a30';
    for (let i = 0; i < 14; i++) { const k = 1 - abs(i - 6.5) / 8.6, b = 2.6 * Math.sqrt(k), h = 1.5 + (i < 2 || i > 11 ? 1.4 : 0.5); s.box(1.02, 0.4, b * 2, -6.5 + i, 0.2, 0, shade(w, 0.8), T.PLANK); for (const q of [-1, 1]) if (!(q > 0 && i > 4 && i < 8)) s.box(1.02, h, 0.3, -6.5 + i, h / 2 + 0.2, q * b, i % 2 ? w : shade(w, 0.9), T.PLANK); }
    s.box(0.44, 7, 0.44, -1, 3.2, 0.4, '#5a3a22', T.BARK, { r: [0, 0, 0.3] }).box(0.2, 0.2, 4.4, -2.2, 5.4, 0.4, '#5a3a22', T.BARK, { c: 0 }).box(0.06, 2.4, 3.8, -1.8, 4.2, 0.4, '#d8d0bc', T.CLOTH, { r: [0, 0, 0.3], c: 0 });
    return s.chest(4.4, 0, 1.57, 0.4).chest(-4.6, 0, -1.57, 0.4).put('ton', 2, 1, { y: 0.4 }).put('krat', 0.6, 4.6).put('ton', 5, -4).torch(1, -1, 0.4);
  },
  pyramid(s) {
    for (let i = 0; i < 22; i++) { const w = 34 - i * 1.5; s.box(w, 0.5, w, 0, 0.25 + i * 0.5, 0, i % 4 === 3 ? '#c99a50' : '#e0b870', T.SANDSTONE); }
    s.box(1.4, 1.2, 1.4, 0, 11.6, -0.4, '#ffd23e', T.METAL, { glow: 0.5 }).light(0, 13, 0, '#ffd86a', 26, 18);
    for (const x of [-4, 4]) s.box(1.2, 6, 1.2, x, 3, 18, '#d8a858', T.SANDSTONE).box(0.8, 0.8, 0.8, x, 6.4, 18, '#ffd23e', T.METAL, { glow: 0.3, c: 0 });
    return s.box(3, 3, 0.4, 0, 1.5, 17.1, '#1c140c', T.PLAIN, { c: 0 }).chest(0, 0.9, 0, 11).torch(2.4, 18).torch(-2.4, 18);
  },
  oasis(s) { for (let i = 0; i < 9; i++) s.put('palm', sin(i * 0.7) * 13.4, cos(i * 0.7) * 13.4, { y: null }); return s.chest(-13.5, 5, 1.57, null); },
  skeleton(s, zone) {
    const c = zone === 'vulkaan' ? '#8a7a70' : '#efe4c8', t = T.BONE;
    for (let i = 0; i < 7; i++) { const z = -6 + i * 1.7, h = 3.6 - abs(i - 2.5) * 0.35; s.box(0.8, 0.6, 1.1, 0, h, z, c, t, { c: 0 }); for (const k of [-1, 1]) s.box(0.36, h, 0.36, k * 2.4, h / 2, z, c, t).box(2.3, 0.34, 0.34, k * 1.2, h - 0.05, z, c, t, { r: [0, 0, k * -0.16] }); }
    s.box(3, 2.2, 3.2, 0, 1.3, 8, c, t).box(2.4, 0.9, 1.8, 0, 0.6, 10.2, shade(c, 0.94), t).box(0.8, 0.8, 0.1, -0.8, 1.7, 9.62, '#120c08', T.PLAIN, { c: 0 }).box(0.8, 0.8, 0.1, 0.8, 1.7, 9.62, '#120c08', T.PLAIN, { c: 0 });
    for (const x of [-0.9, -0.3, 0.3, 0.9]) s.box(0.24, 0.5, 0.24, x, 0.2, 11, '#fff8e8', t, { c: 0 });
    return s.chest(0, -2.4).put('botten', 4.4, 3).put('botten', -4.8, -4).torch(-3.8, 6);
  },
  igloo(s) {
    for (let i = 0; i < 6; i++) { const w = 6.4 * Math.sqrt(1 - (i / 6.2) ** 2); s.box(w, 0.6, w, 0, 0.3 + i * 0.58, 0, i % 2 ? '#eaf4fb' : '#dceaf4', T.BRICK, { c: i < 4 ? undefined : 0 }); }
    s.box(2.2, 1.8, 1.8, 0, 0.9, 3.4, '#eaf4fb', T.BRICK).box(1.2, 1.4, 0.1, 0, 0.7, 4.32, '#1a2430', T.PLAIN, { c: 0 });
    return s.fire(3.6, 4.6).chest(-2.6, 4.4).put('krat', 4.8, 0.6).light(0, 1.4, 4.8, '#ffc06a', 10, 8);
  },
  icecrystals(s) { return cluster(s, '#8fdcff', 0.4); },
  voidcrystals(s) { return cluster(s, '#c56bff', 0.6); },
  lighthouse(s) {
    for (let i = 0; i < 8; i++) s.box(5 - i * 0.3, 2, 5 - i * 0.3, 0, 1 + i * 2, 0, i % 2 ? '#c23a2e' : '#f0ece0', T.PLAIN, { c: i ? 0 : undefined });
    s.box(4.4, 0.3, 4.4, 0, 16.1, 0, '#4a4a52', T.METAL, { c: 0 }).box(1.6, 1.8, 1.6, 0, 17.2, 0, '#ffe9a0', T.CRYSTAL, { glow: 2, c: 0 }).box(3, 0.4, 3, 0, 18.4, 0, '#c23a2e', T.ROOF, { c: 0 }).box(1.6, 0.4, 1.6, 0, 18.8, 0, '#c23a2e', T.ROOF, { c: 0 }).box(1.3, 2.2, 0.12, 0, 1.1, 2.54, '#5a3a22', T.PLANK, { c: 0 });
    s.moving.push({ kind: 'beam', x: 0, y: 17.2, z: 0 });
    return s.light(0, 17, 0, '#ffe9a0', 40, 26).chest(2.8, 4).put('ton', -3.4, 3.4).put('krat', -4, 1);
  },
  ...all('sites'),
};
function cluster(s, c, glow) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28, k = rand(1.4, 2.6, s.rng), x = sin(a) * 5.4, z = cos(a) * 5.4; s.all(crystals(s.rng, c, glow, k, 4).map((p) => { p[3] += x; p[5] += z; return p; })); s.parts.push([1.1 * k, 1.4 * k, 1.1 * k, x, 0.5 * k, z, c, T.CRYSTAL, { glow: glow * 0.7, r: [0, a, 0], c: 1 }]); }
  return s.chest(0, -1).light(0, 2.4, 0, c, 28, 16).light(5, 2, -4, c, 12, 10);
}

// ---------- Kerkeringangen ----------
/** Elke ingang kijkt naar +z; het portaal staat op (0, 1.6, 0). */
export const ENTRANCES = {
  cave(s) {
    for (let i = 0; i < 26; i++) { const a = PI * (0.12 + (i % 13) / 13 * 0.76) + PI / 2 + (i > 12 ? 0.05 : 0), r = i > 12 ? 5 : 3.2, h = rand(2.6, 5, s.rng); s.box(2.2, h, 2.2, cos(a + PI / 2 - PI) * -r * 1.1, h / 2, -abs(sin(a - PI / 2 + PI)) * 0 - (i > 12 ? 2.4 : 1.2) - rand(0, 2, s.rng), pick(['#8a7a6a', '#7a6c5e', '#948474'], s.rng), T.STONE, { r: [0, s.rng() * 3, 0], c: 1 }); }
    s.box(6, 1.6, 3, 0, 4.4, -1.4, '#7a6c5e', T.STONE, { c: 0 }).box(4, 1.2, 2.6, 0.4, 5.6, -1.6, '#6fa84a', T.GRASS, { c: 0 });
    return frame(s, '#5a4028', T.BARK).torch(-2.8, 1.6).torch(2.8, 1.6).put('botten', 3.6, 3).box(0.9, 0.8, 0.8, 0, 4.1, 0.6, '#e8dcc0', T.BONE, { c: 0 }).box(0.22, 0.22, 0.1, -0.2, 4.14, 1.02, '#1a1210', T.PLAIN, { c: 0 }).box(0.22, 0.22, 0.1, 0.2, 4.14, 1.02, '#1a1210', T.PLAIN, { c: 0 });
  },
  nest(s) {
    for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i / 8 - 0.5) * 2.7; s.box(1.2, 6.4, 1.2, cos(a) * 3.4, 2.7, sin(a) * 2.4, '#3a2f2c', T.BARK, { r: [sin(a) * -0.24, 0, cos(a) * 0.24], c: 1 }); }
    s.box(6, 1.2, 4, 0, 5.4, -1.2, '#2f2838', T.BARK, { c: 0 });
    for (const [w, x, y, z, r] of [[3, -2.4, 3.4, 1.2, 0.3], [3, 2.6, 3.2, 1.2, -0.3], [2.4, 0, 4.6, 1.3, 0]]) s.crosses.push([w, w, x, y - w / 2, z, '#f0f0ff', T.WEB, 0]);
    for (const [x, z] of [[-3.8, 2.4], [3.4, 3], [-2.6, 4]]) s.box(0.8, 1.1, 0.8, x, 0.5, z, '#e8e4f0', T.FUR, { c: 1 }).box(0.5, 0.4, 0.5, x, 1.2, z, '#e8e4f0', T.FUR, { c: 0 });
    return frame(s, '#2f2838', T.BARK).light(0, 4, 2, '#b98aff', 22, 14).put('gloeipaddo', -4.4, 0.6).put('gloeipaddo', 4.4, 1);
  },
  temple(s) {
    const m = ['#7f8a68', T.MOSSY];
    for (let i = 0; i < 5; i++) s.box(12 - i * 1.4, 1, 6 - i * 0.6, 0, 3.9 + i * 1, -2.6, i % 2 ? m[0] : shade(m[0], 0.9), m[1], { c: 0 });
    s.box(3.6, 3.6, 5.6, -3.7, 1.8, -2.6, m[0], m[1]).box(3.6, 3.6, 5.6, 3.7, 1.8, -2.6, m[0], m[1]).box(4, 3.6, 3, 0, 1.8, -4, m[0], m[1]);
    for (const x of [-4.4, 4.4]) pillar(s, x, 2.6, 3.6, m).box(1.3, 1, 1.3, x, 4.4, 2.6, '#5fa05a', T.SCALE, { c: 0 }).box(0.3, 0.3, 0.1, x - 0.3, 4.6, 3.26, '#ffe14a', T.PLAIN, { glow: 1.4, c: 0 }).box(0.3, 0.3, 0.1, x + 0.3, 4.6, 3.26, '#ffe14a', T.PLAIN, { glow: 1.4, c: 0 });
    return frame(s, '#5f6a4a', T.MOSSY).torch(-2.7, 1.4).torch(2.7, 1.4);
  },
  tomb(s) {
    const c = '#e0b870';
    for (let i = 0; i < 9; i++) s.box(15 - i * 1.5, 0.8, 7 - i * 0.6, 0, 3.8 + i * 0.8, -3, i % 3 === 2 ? '#c99a50' : c, T.SANDSTONE, { c: 0 });
    s.box(5.6, 3.6, 6.4, -4.6, 1.8, -3, c, T.SANDSTONE).box(5.6, 3.6, 6.4, 4.6, 1.8, -3, c, T.SANDSTONE).box(4, 3.6, 4, 0, 1.8, -4.4, c, T.SANDSTONE);
    for (const x of [-3.8, 3.8]) s.box(1.8, 0.8, 2.8, x, 0.4, 3, c, T.SANDSTONE).box(1.2, 1.1, 2, x, 1.3, 2.9, '#d8a858', T.SANDSTONE).box(1, 1, 1, x, 2.2, 3.9, '#d8a858', T.SANDSTONE, { c: 0 }).box(1.3, 0.9, 0.7, x, 2.3, 3.6, '#2f6fb0', T.CLOTH, { c: 0 });
    return frame(s, '#c99a50', T.SANDSTONE).torch(-2.4, 1.6).torch(2.4, 1.6).box(1.2, 0.8, 0.3, 0, 4.2, 0.6, '#ffd23e', T.METAL, { glow: 0.4, c: 0 });
  },
  ice(s) {
    const c = '#b8dcf0';
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) s.box(1.6, 5 + i * 0.7, 1.6, k * (6.4 - i * 0.9), 2.5 + i * 0.3, -2 - i * 0.3, i % 2 ? c : '#a0ccE8', T.ICE);
    s.box(4, 7, 3, 0, 5.6, -3, c, T.ICE, { c: 0 }).box(2, 3, 2, 0, 10, -3, '#d0ecfa', T.ICE, { c: 0 }).box(1, 2, 1, 0, 12.4, -3, '#e8f8ff', T.CRYSTAL, { glow: 0.4, c: 0 }).box(4, 3.6, 2, 0, 1.8, -3.4, c, T.ICE);
    s.box(2, 2, 0.2, 0, 6.6, -1.46, '#7fd8ff', T.CRYSTAL, { glow: 0.9, c: 0, r: [0, 0, 0.785] });
    return frame(s, '#8fc4e0', T.ICE).light(-3, 2.6, 2, '#8fe0ff', 18, 12).light(3, 2.6, 2, '#8fe0ff', 18, 12).put('ijskristal', -4.6, 3).put('ijskristal', 4.6, 2.6);
  },
  fire(s) {
    const c = '#4a3836';
    for (const k of [-1, 1]) { s.box(3.4, 8, 3.4, k * 4.6, 4, -2, c, T.BRICK).box(4, 0.8, 4, k * 4.6, 8.2, -2, shade(c, 0.8), T.BRICK, { c: 0 }); for (const x of [-1.4, 0, 1.4]) s.box(0.8, 1, 0.8, k * 4.6 + x, 9, -0.4, c, T.BRICK, { c: 0 }); s.box(0.6, 3, 0.1, k * 4.6, 4.6, -0.26, '#ff7a1f', T.LAVA, { glow: 1, c: 0 }); }
    s.box(6, 4, 2.6, 0, 6, -2.2, c, T.BRICK, { c: 0 }).box(6, 3.8, 2, 0, 1.9, -3.4, c, T.BRICK).box(1.6, 1.2, 1.4, 0, 6.2, -0.8, '#d8ccb8', T.BONE, { c: 0 }).box(0.36, 0.3, 0.1, -0.4, 6.3, -0.06, '#ff7a1f', T.PLAIN, { glow: 2.4, c: 0 }).box(0.36, 0.3, 0.1, 0.4, 6.3, -0.06, '#ff7a1f', T.PLAIN, { glow: 2.4, c: 0 });
    for (const k of [-1, 1]) s.box(0.5, 1.4, 0.5, k * 0.9, 7.2, -0.9, '#d8ccb8', T.BONE, { c: 0, r: [0, 0, k * -0.5] });
    return frame(s, '#2f2624', T.BRICK).fire(-3, 2.6, 0.9).fire(3, 2.6, 0.9);
  },
  shadow(s) {
    const c = '#3a2f58';
    for (const k of [-1, 1]) { s.box(1.8, 11, 1.8, k * 3.4, 5.5, -1, c, T.BRICK).box(1.2, 3, 1.2, k * 3.4, 12, -1, shade(c, 0.8), T.BRICK, { c: 0 }).box(1.4, 8, 1.4, k * 5.4, 4, -2, shade(c, 0.9), T.BRICK).box(0.5, 3, 0.1, k * 3.4, 6, -0.06, '#c56bff', T.RUNE, { c: 0, fit: true }); }
    s.box(6, 2.4, 1.6, 0, 8, -1, c, T.BRICK, { c: 0 }).box(5, 4, 1.4, 0, 2, -2.6, c, T.BRICK);
    s.box(1.4, 1.4, 0.3, 0, 8, -0.1, '#ff4a8a', T.CRYSTAL, { glow: 1.4, c: 0, r: [0, 0, 0.785] });
    s.moving.push({ kind: 'seals', x: 0, y: 5.2, z: -0.2 });
    return frame(s, '#2a2044', T.BRICK).light(-3, 3, 2.4, '#c56bff', 24, 14).light(3, 3, 2.4, '#c56bff', 24, 14).put('kristal', -5, 3).put('kristal', 5, 3);
  },
  ...Object.fromEntries(ISLES.map((i) => [i.zone.dungeon.theme, (s) => i.gate(s, frame)])),
};
function frame(s, c, t) {
  return s.box(0.7, 3.6, 0.9, -1.6, 1.8, 0, c, t).box(0.7, 3.6, 0.9, 1.6, 1.8, 0, c, t).box(4.2, 0.7, 1, 0, 3.8, 0, shade(c, 1.12), t, { c: 0 }).box(3.4, 0.16, 2.6, 0, 0.04, 0.6, '#8a8680', T.TILE, { c: 0 });
}

/** Kampen in elk gebied: een veilige plek met een reissteen, een handelaar en een vuur. */
export function outpost(s, zone) {
  const c = CLOTHS[zone], m = STONE[zone];
  tent(s, -6.4, -5.4, c, 1, 1.2); tent(s, 6.6, -5, blend(c, '#ffffff', 0.15), 3, 1.2); tent(s, -7, 4.6, shade(c, 0.9), 1);
  s.fire(0, 0, 1.2).pot(0, 0, 1.1).put('boomstam', 0, 2.6, { s: 0.8 }).put('boomstam', -2.6, -0.4, { q: 1, s: 0.8 }).put('krat', 4.4, -7).put('krat', 5.4, -7.4).put('ton', 3.4, -7.2);
  // Kraam van de handelaar
  s.box(3, 1, 0.8, 4.6, 0.5, 3.4, '#8a5a30', T.PLANK).box(0.14, 2.6, 0.14, 3.2, 1.3, 5, '#5a3a22', T.BARK).box(0.14, 2.6, 0.14, 6, 1.3, 5, '#5a3a22', T.BARK).box(0.14, 2.6, 0.14, 3.2, 1.3, 3.2, '#5a3a22', T.BARK).box(0.14, 2.6, 0.14, 6, 1.3, 3.2, '#5a3a22', T.BARK);
  for (let i = 0; i < 5; i++) s.box(0.68, 0.1, 2.6, 3.24 + i * 0.68, 2.66, 4.1, i % 2 ? '#f4ecd8' : c, T.CLOTH, { c: 0 });
  for (const [x, k] of [[3.8, '#ff4a5a'], [4.3, '#4f8aff'], [4.9, '#ffcf3e'], [5.4, '#7ae86a']]) s.box(0.2, 0.28, 0.2, x, 1.14, 3.4, k, T.CRYSTAL, { c: 0, glow: 0.4 });
  for (const [x, z] of [[-10, -9], [10, -9], [-10, 9], [10, 9]]) s.box(0.5, 4, 0.5, x, 2, z, '#5a3a22', T.BARK).banner(x, z + 0.32, 3.8, c, 0.8, 1.8);
  s.box(2.6, 1.1, 0.7, -9.6, 0.5, -0.4, m[0], m[1]).box(0.7, 1.1, 2.6, 9.6, 0.5, -1.6, m[0], m[1]);
  return s.torch(9, 6).torch(-9, -4).torch(3, -9.4).torch(-4, 9.4);
}

/** Poort in de dorpsmuur; kijkt langs z. */
export function gate(s) {
  for (const k of [-1, 1]) { s.box(2, 5.6, 2, k * 4.2, 2.8, 0, '#8a683f', T.PLANK).box(2.3, 0.3, 2.3, k * 4.2, 1, 0, '#8f8b84', T.COBBLE).box(2.5, 0.3, 2.5, k * 4.2, 5.7, 0, '#5a3a22', T.PLANK, { c: 0 }); for (let i = 0; i < 3; i++) s.box(2.8 - i * 0.9, 0.5, 2.8 - i * 0.9, k * 4.2, 6.9 + i * 0.5, 0, '#a8442e', T.ROOF, { c: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.2, 1, 0.2, k * 4.2 + a, 6.2, b, '#5a3a22', T.BARK, { c: 0 }); }
  s.box(6.6, 0.7, 0.8, 0, 4.9, 0, '#6b4a2e', T.BARK, { c: 0 }).box(6.6, 0.4, 0.5, 0, 4, 0, '#6b4a2e', T.BARK, { c: 0 }).banner(-1.4, 0.46, 4.6, '#3f6fa8', 0.9, 1.4).banner(1.4, 0.46, 4.6, '#a8442e', 0.9, 1.4);
  return s.light(-3, 3.2, 1.4, '#ffb060', 12, 11, true).light(3, 3.2, -1.4, '#ffb060', 12, 11, true).box(0.3, 0.4, 0.3, -3, 3, 1.2, '#ff9a2e', T.PLAIN, { glow: 2, c: 0 }).box(0.3, 0.4, 0.3, 3, 3, -1.2, '#ff9a2e', T.PLAIN, { glow: 2, c: 0 });
}
export function bridge(s) {
  const L = 19;
  for (let i = 0; i < L; i++) s.box(1.02, 0.24, 4.6, -L / 2 + 0.5 + i, 0, 0, i % 2 ? '#a8783e' : '#96692f', T.PLANK, { c: 1 });
  for (const k of [-1, 1]) { for (let i = 0; i <= 6; i++) s.box(0.3, 1.3, 0.3, -L / 2 + 0.2 + i * ((L - 0.4) / 6), 0.6, k * 2.2, '#5a3a22', T.BARK); s.box(L, 0.16, 0.16, 0, 1.06, k * 2.2, '#6b4a2e', T.BARK, { c: 1 }).box(L, 0.4, 0.4, 0, -0.3, k * 1.6, '#5a3a22', T.BARK, { c: 0 }); for (const x of [-4.4, 4.4]) s.box(0.7, 4, 0.7, x, -2.2, k * 1.6, '#8a8680', T.COBBLE); }
  return s;
}
export function fountain(s) {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; s.box(2.7, 0.8, 0.6, sin(a) * 3, 0.4, cos(a) * 3, '#b0aca4', T.STONE, { r: [0, a, 0], c: 1 }); }
  for (const k of [-1, 1]) s.box(0.46, 0.36, 2.5, k * 2.53, 0.3, 0, '#3f9ad0', T.ICE, { c: 0, glow: 0.12 }).box(2.5, 0.36, 0.46, 0, 0.3, k * 2.53, '#3f9ad0', T.ICE, { c: 0, glow: 0.12 });
  return s.box(4.6, 0.36, 4.6, 0, 0.3, 0, '#3f9ad0', T.ICE, { c: 0, glow: 0.12 }).box(1.4, 1.4, 1.4, 0, 0.7, 0, '#a09c94', T.STONE).box(1.8, 0.2, 1.8, 0, 1.4, 0, '#b8b4ac', T.STONE, { c: 0 });
}
/** Standbeeld van de eerste held, midden op de fontein. */
export function firstHero(s) {
  const c = '#c4c0b8', t = T.STONE;
  s.box(0.26, 0.9, 0.3, -0.16, 1.9, 0, c, t, { c: 0 }).box(0.26, 0.9, 0.3, 0.16, 1.9, 0, c, t, { c: 0 }).box(0.7, 0.8, 0.4, 0, 2.7, 0, c, t, { c: 0 }).box(0.5, 0.5, 0.5, 0, 3.4, 0, c, t, { c: 0 }).box(0.22, 0.9, 0.26, 0.46, 3.2, 0.06, c, t, { c: 0 }).box(0.12, 1.7, 0.06, 0.46, 4.3, 0.06, '#ffd86a', T.METAL, { c: 0, glow: 0.2 }).box(0.44, 0.1, 0.12, 0.46, 3.6, 0.06, '#c9a04a', T.METAL, { c: 0 }).box(0.7, 0.8, 0.12, -0.46, 2.6, 0.2, c, t, { c: 0 });
  return s;
}
export function board(s) { s.box(0.2, 2.4, 0.2, -1.1, 1.2, 0, '#5a3a22', T.BARK).box(0.2, 2.4, 0.2, 1.1, 1.2, 0, '#5a3a22', T.BARK).box(2.4, 1.4, 0.12, 0, 1.6, 0, '#a8783e', T.PLANK, { c: 1 }).box(2.8, 0.2, 0.6, 0, 2.46, 0, '#a8442e', T.ROOF, { c: 0 }); for (const [x, y, c] of [[-0.7, 1.8, '#f4ecd8'], [-0.1, 1.5, '#f0e0b0'], [0.6, 1.85, '#f4ecd8'], [0.7, 1.3, '#f0e0b0'], [-0.6, 1.2, '#f4ecd8']]) s.box(0.42, 0.5, 0.03, x, y, 0.08, c, T.PLAIN, { c: 0 }).box(0.06, 0.06, 0.04, x, y + 0.2, 0.1, '#c23a2e', T.PLAIN, { c: 0 }); return s; }
/** Het vuur van de huurlingen: tenten, boomstammen, een rek met wapens en een stropop om op te slaan. */
export function mercCamp(s) {
  s.fire(0, 0, 1.15).put('boomstam', 0, 2, { s: 0.8 }).put('boomstam', -2.1, 0.7, { q: 1, s: 0.75 }).put('boomstam', 2.2, 0.9, { q: 1, s: 0.75 });
  tent(s, 5, 4.8, '#8a3f4a', 3, 1); tent(s, -3.5, -4.2, '#4a5f8a', 0, 0.9);
  // Wapenrek
  s.box(0.16, 1.5, 0.16, -4.9, 0.75, -2.4, '#5a3a22', T.BARK).box(0.16, 1.5, 0.16, -4.9, 0.75, 0, '#5a3a22', T.BARK).box(0.14, 0.14, 2.6, -4.9, 1.32, -1.2, '#7a5230', T.PLANK, { c: 0 }).box(0.14, 0.14, 2.6, -4.9, 0.5, -1.2, '#7a5230', T.PLANK, { c: 0 });
  for (const [z, c, h] of [[-2, '#b8c4d4', 1.5], [-1.45, '#d8b45a', 1.7], [-0.85, '#b8c4d4', 1.35], [-0.35, '#8fa8c8', 1.6]]) s.box(0.07, h, 0.12, -4.76, h / 2 + 0.1, z, '#6b4526', T.BARK, { c: 0, r: [0, 0, 0.14] }).box(0.06, 0.42, 0.22, -4.86, h + 0.12, z, c, T.METAL, { c: 0, r: [0, 0, 0.14] });
  // Stropop met een emmer op zijn hoofd
  s.box(0.16, 2, 0.16, 5, 1, 2, '#5a3a22', T.BARK).box(0.62, 0.8, 0.42, 5, 1.2, 2, '#d8b450', T.THATCH, { c: 0 }).box(1.5, 0.16, 0.16, 5, 1.45, 2, '#6b4526', T.BARK, { c: 0 }).box(0.42, 0.4, 0.42, 5, 1.82, 2, '#e0c060', T.THATCH, { c: 0 }).box(0.5, 0.26, 0.5, 5, 2.08, 2, '#8a8f9a', T.METAL, { c: 0 }).box(0.3, 0.3, 0.05, 5, 1.24, 1.78, '#c8402e', T.CLOTH, { c: 0 });
  s.put('krat', 0.6, -4.6).put('ton', 1.6, -3.7).put('ton', -1.2, -4.9);
  // Vaandel met een gouden munt: hier wordt betaald
  s.box(0.22, 4.4, 0.22, -4, 2.2, 3.4, '#5a3a22', T.BARK).banner(-4, 3.56, 4.1, '#7a2f3f', 1, 1.9);
  return s.torch(3.9, -1);
}
/** Put zonder bodem achter het dorp. */
export function abyss(s) {
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, h = rand(0.6, 2.4, s.rng); if (i % 7 === 0) continue; s.box(2.1, h, 1.1, sin(a) * 4.6, h / 2, cos(a) * 4.6, i % 2 ? '#4a4460' : '#3f3a52', T.STONE, { r: [0, a, 0], c: 1 }); }
  s.box(8.2, 0.1, 8.2, 0, 0.02, 0, '#0a0612', T.PLAIN, { c: 0 }).box(6, 0.12, 6, 0, 0.03, 0, '#5a2f9a', T.LAVA, { c: 0, glow: 0.2 });
  for (const [x, z] of [[-6.4, -4], [6.4, -4], [-6.4, 4], [6.4, 4]]) s.box(1, 4.6, 1, x, 2.3, z, '#3a344a', T.RUNE);
  return s.light(0, 2, 0, '#8a5aff', 30, 16);
}
