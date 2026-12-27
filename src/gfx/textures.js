// Alle pixeltextures (16 × 16) worden hier met code getekend: geen losse bestanden nodig.
// De meeste zijn grijstinten die met de kleur van het blokje vermenigvuldigd worden.
// Alfa betekent bij bladeren "doorzichtig" en bij vaste blokken "geeft licht" (1 = geen licht).
import * as THREE from 'three';
import { hash, clamp, lerp } from '../core/util.js';

const S = 16;
const h = (x, y, s) => hash((x + S * 8) % S, (y + S * 8) % S, s);
/** Zachte ruis die naadloos herhaalt; `c` is het aantal vakken per rand. */
function soft(x, y, c, s) {
  const k = c / S, fx = x * k, fy = y * k, xi = Math.floor(fx), yi = Math.floor(fy);
  const u = fx - xi, v = fy - yi, at = (a, b) => hash(((a % c) + c) % c, ((b % c) + c) % c, s);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return lerp(lerp(at(xi, yi), at(xi + 1, yi), su), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), su), sv);
}
/** Afstand tot de rand van cellen, voor keien en scheuren. */
function cells(x, y, points, s) {
  let a = 99, b = 99, id = 0;
  for (let i = 0; i < points; i++) {
    const px = hash(i, 1, s) * S, py = hash(i, 2, s) * S;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const d = Math.hypot(x - px - ox, y - py - oy);
      if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d;
    }
  }
  return { edge: b - a, id };
}
const g = (v, a = 1) => [v, v, v, a];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const RUNE = ['..XXXX..', '.X....X.', 'X..XX..X', 'X.X..X.X', 'X..XX..X', '.X.XX.X.', '..XXXX..', '...XX...'];

const DRAW = {
  PLAIN: (x, y) => g(0.93 + 0.07 * h(x, y, 1)),
  GRASS: (x, y) => { const n = h(x, y, 2), v = 0.76 + 0.2 * soft(x, y, 4, 3) + 0.1 * n; return n > 0.88 ? [v * 1.12, v * 1.14, v * 0.92, 1] : n < 0.12 ? g(v * 0.8) : g(v); },
  DIRT: (x, y) => { const n = h(x, y, 4), v = 0.74 + 0.26 * soft(x, y, 4, 5); return n > 0.93 ? [1.05, 1.03, 1, 1] : n < 0.1 ? g(v * 0.72) : g(v); },
  SAND: (x, y) => { const w = (y + Math.round(Math.sin((x / S) * Math.PI * 2) * 1.5) + S) % 8; return g(0.9 + 0.08 * h(x, y, 6) - (w === 0 ? 0.09 : w === 1 ? 0.03 : 0)); },
  SNOW: (x, y) => { const v = 0.93 + 0.07 * soft(x, y, 4, 7); return h(x, y, 8) > 0.95 ? [1, 1, 1, 1] : [v * 0.97, v * 0.99, v, 1]; },
  STONE: (x, y) => { const c = cells(x, y, 6, 11), v = 0.72 + 0.2 * soft(x, y, 5, 9) + 0.08 * h(x, y, 10); return g(c.edge < 0.7 ? v * 0.72 : v); },
  COBBLE: (x, y) => { const c = cells(x, y, 9, 21); return g(c.edge < 1.1 ? 0.5 : 0.78 + 0.22 * hash(c.id, 3, 5) - (h(x, y, 12) < 0.12 ? 0.08 : 0)); },
  BRICK: (x, y) => { const row = y >> 2, off = (x + (row & 1) * 4) % S; if (y % 4 === 0 || off % 8 === 0) return g(0.52); return g(0.78 + 0.2 * hash(off >> 3, row, 13) - (y % 4 === 1 ? 0.07 : 0) + 0.05 * h(x, y, 14)); },
  PLANK: (x, y) => { const b = y >> 2; if (y % 4 === 0) return g(0.55); if ((x + b * 5) % S === 0) return g(0.6); return g(0.8 + 0.12 * hash(b, 7, 15) + 0.1 * soft(x, y * 4, 3, 16) - (h(x, y, 17) < 0.06 ? 0.15 : 0)); },
  BARK: (x, y) => { const c = h(x, 0, 18); return g(clamp(0.62 + 0.34 * c + 0.12 * (h(x, y >> 1, 19) - 0.5), 0.45, 1)); },
  LEAVES: (x, y) => { const n = h(x, y, 20), v = 0.62 + 0.34 * soft(x, y, 5, 22); return [v * (n > 0.8 ? 1.2 : 1), v * (n > 0.8 ? 1.2 : 1), v * 0.95, n < 0.17 ? 0 : 1]; },
  TUFT: (x, y) => { // losse sprieten van één of twee pixels breed
    const blade = h(x, 3, 25) > 0.46, top = 4 + h(x, 1, 23) * 11, lean = h(x, 5, 24) > 0.6 && y > top - 3 ? 1 : 0;
    const on = (blade && y < top) || (lean && h(x - 1, 3, 25) > 0.46 && y < top);
    return on ? g(0.42 + (y / S) * 0.72 + h(x, 9, 26) * 0.1) : g(0.75, 0);
  },
  POPPY: (x, y) => flower(x, y, [0.95, 0.12, 0.1], [0.15, 0.1, 0.08]),
  DAISY: (x, y) => flower(x, y, [1, 0.98, 0.9], [1, 0.75, 0.12]),
  BELL: (x, y) => flower(x, y, [0.42, 0.35, 1], [0.9, 0.85, 1]),
  CLOTH: (x, y) => g(((x + y) & 1 ? 0.9 : 1) - 0.05 * h(x, y, 26)),
  METAL: (x, y) => g(0.8 + 0.16 * soft(x, y, 3, 27) + (y > 12 ? 0.08 : 0) - (h(x, y, 28) < 0.05 ? 0.12 : 0) + ((x + y * 2) % 11 === 0 ? 0.08 : 0)),
  FUR: (x, y) => g(0.76 + 0.24 * h(x, (y + (h(x, 0, 29) * 4 | 0)) >> 1, 30)),
  SCALE: (x, y) => { const row = y >> 2, cx = (x + (row & 1) * 2) % 4; const e = y % 4 === 0 || (y % 4 === 1 && (cx === 0 || cx === 3)); return g(e ? 0.66 : 0.86 + 0.14 * hash(x >> 2, row, 31)); },
  LAVA: (x, y) => { const n = soft(x, y, 4, 32) * 0.65 + soft(x, y, 8, 33) * 0.35; const c = n < 0.42 ? mix([0.45, 0.04, 0], [1, 0.16, 0.01], n / 0.42) : mix([1, 0.16, 0.01], [1, 0.72, 0.16], (n - 0.42) / 0.45); return [...c, 0.05]; },
  ROOF: (x, y) => { const row = y >> 2, off = (x + (row & 1) * 2) % 4; return g(y % 4 === 0 ? 0.55 : off === 0 ? 0.68 : 0.82 + 0.18 * hash((x + (row & 1) * 2) >> 2, row, 34)); },
  ICE: (x, y) => { const d = (x + y) % S; const v = 0.86 + 0.1 * soft(x, y, 3, 35); return d === 3 || d === 4 || d === 11 ? [1.05, 1.08, 1.1, 1] : [v * 0.95, v, v * 1.04, 1]; },
  CRYSTAL: (x, y) => { const v = x + y < S ? 0.95 : 0.68; return g(((x - y + S) % 7 === 0 ? 1.15 : v) + 0.05 * h(x, y, 36), 0.72); },
  MUD: (x, y) => { const n = soft(x, y, 4, 37); return n > 0.66 ? [0.72, 0.8, 0.86, 1] : g(0.66 + 0.4 * n - (h(x, y, 38) < 0.08 ? 0.12 : 0)); },
  ASH: (x, y) => { const c = cells(x, y, 5, 41); const v = 0.72 + 0.22 * soft(x, y, 5, 39) + 0.06 * h(x, y, 40); return g(c.edge < 0.6 ? v * 0.6 : v); },
  SKIN: (x, y) => g(0.95 + 0.05 * h(x, y, 42)),
  BONE: (x, y) => g(0.84 + 0.12 * h(0, y, 43) + 0.05 * h(x, y, 44) - (h(x, y, 45) < 0.05 ? 0.2 : 0)),
  WINDOW: (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8 ? [0.2, 0.12, 0.06, 1] : [1, 0.78 - (h(x >> 2, y >> 2, 46) * 0.1), 0.42, 0.45]),
  CROP: (x, y) => { const c = x >> 1, top = 9 + h(c, 1, 47) * 6; if (c % 2 || y > top) return g(0.8, 0); return y > top - 5 ? [1, 0.8, 0.3, 1] : [0.62, 0.62, 0.22, 1]; },
  FERN: (x, y) => { const cx = Math.abs(x - 7.5), v = y / S; const on = cx < 1 || (y % 3 !== 0 && cx < 7 * (1 - v) + 0.5 && (x + y) % 2 === 0) || (cx < 5 * (1 - v)); return g(0.6 + v * 0.5, on && y < 15 ? 1 : 0); },
  REED: (x, y) => { const c = x % 5, top = 10 + h(x / 5 | 0, 1, 48) * 6; if (c !== 2 && !(c === 1 && y > top - 5 && y < top - 1)) return g(0.7, 0); return y > top ? g(1, 0) : y > top - 5 ? [0.5, 0.3, 0.16, 1] : [0.6, 0.72, 0.35, 1]; },
  WEB: (x, y) => { const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy), a = Math.abs(Math.sin(Math.atan2(dy, dx) * 4)); return g(1, a < 0.16 || Math.abs((r % 3.4) - 1.7) < 0.32 ? 1 : 0); },
  MAGMA: (x, y) => { const c = cells(x, y, 7, 51); return c.edge < 0.75 ? [1.6, 0.42, 0.06, 0.2] : g(0.7 + 0.25 * hash(c.id, 3, 52) - 0.08 * h(x, y, 53)); },
  MOSSY: (x, y) => { const b = DRAW.BRICK(x, y), m = soft(x, y, 4, 54); return m > 0.56 ? [b[0] * 0.55, b[1] * 0.86, b[2] * 0.42, 1] : b; },
  SANDSTONE: (x, y) => { const b = [0.98, 0.9, 1, 0.86, 0.95, 0.8, 0.96, 0.9][(y >> 1) % 8]; return g(b - 0.06 * h(x, y, 55) - (y % 8 === 0 ? 0.12 : 0)); },
  RUNE: (x, y) => { const on = RUNE[7 - ((y >> 1) % 8)][(x >> 1) % 8] === 'X'; return on ? [0.7, 1.5, 1.6, 0.05] : g(0.72 + 0.2 * soft(x, y, 5, 56)); },
  CARPET: (x, y) => { const e = Math.min(x, y, 15 - x, 15 - y); return e === 1 ? [1, 0.72, 0.2, 1] : e === 0 ? [0.5, 0.06, 0.07, 1] : ((x + y) % 6 === 0 || (x - y + 18) % 6 === 0) ? [0.78, 0.13, 0.12, 1] : [0.6, 0.07, 0.08, 1]; },
  LOG: (x, y) => { const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return r > 6.6 ? g(0.55) : g((Math.floor(r) % 2 ? 0.95 : 0.78) + 0.05 * h(x, y, 57)); },
  TILE: (x, y) => { const a = x % 8, b = y % 8; if (a === 0 || b === 0) return g(0.5); return g((a === 1 || b === 7 ? 0.95 : 0.8) + 0.14 * hash(x >> 3, y >> 3, 58) - (h(x, y, 59) < 0.08 ? 0.1 : 0) - 0.04 * h(x, y, 60)); },
  FEATHER: (x, y) => { const row = y >> 1, o = (x + (row % 3) * 2) % 5; return g(o === 0 ? 0.72 : 0.88 + 0.12 * h(x, row, 61)); },
  THATCH: (x, y) => g(0.68 + 0.32 * h(x, y >> 2, 62) - (y % 5 === 0 ? 0.14 : 0)),
  // ---------- Voor de kerkers ----------
  /** Grote gehakte blokken met een lichte rand boven en een schaduw eronder. */
  BLOCK: (x, y) => {
    const row = y >> 3, a = (x + row * 8) % S, b = y % 8;
    if (!b || !a) return g(0.46);
    const v = 0.8 + 0.12 * hash(row, 1, 71) + 0.07 * h(x, y, 72) - (h(x >> 1, y >> 1, 73) < 0.1 ? 0.12 : 0);
    return g(b === 7 || a === 1 ? v * 1.14 : b === 1 || a === 15 ? v * 0.82 : v);
  },
  MOSSBLOCK: (x, y) => { const b = DRAW.BLOCK(x, y), n = soft(x, y, 4, 74) + (y % 8 > 5 ? 0.08 : 0); return n > 0.62 ? [b[0] * 0.62, b[1] * 0.8, b[2] * 0.42, 1] : b; },
  /** Ruwe rots met grote vlakken die het licht elk anders vangen. */
  ROCK: (x, y) => { const c = cells(x, y, 7, 75), v = 0.74 + 0.2 * hash(c.id, 4, 76) + 0.1 * soft(x, y, 8, 77); return g(c.edge < 0.5 && h(x >> 1, y >> 1, 98) < 0.7 ? v * 0.8 : c.edge < 1.3 ? v * 1.07 : v); },
  /** Vloertegels van een meter, hier en daar gebarsten. */
  SLAB: (x, y) => { if (!x || !y) return g(0.45); const c = cells(x, y, 4, 78), v = 0.82 + 0.1 * soft(x, y, 3, 79) + 0.06 * h(x, y, 80); return g(c.edge < 0.42 && h(x >> 2, y >> 2, 81) < 0.6 ? v * 0.62 : x === 1 || y === 15 ? v * 1.12 : v); },
  MARBLE: (x, y) => { const v = Math.abs(Math.sin((x * 0.42 + soft(x, y, 4, 82) * 6 + y * 0.2))), e = x % 8 === 0 || y % 8 === 0; return g(e ? 0.6 : v < 0.16 ? 1.25 : 0.82 + 0.1 * soft(x, y, 5, 83)); },
  /** Een band met tekens, voor tempels en graven. */
  GLYPH: (x, y) => {
    if (y < 1 || y > 14) return g(0.55);
    if (y < 2 || y > 13) return g(1.1);
    const c = x >> 2, a = x % 4, b = (y - 2) >> 1;
    return a === 3 || h(c * 5 + a, b, 84) < 0.45 ? g(0.86 + 0.06 * h(x, y, 85)) : g(0.38);
  },
  SKULLS: (x, y) => { const row = y >> 3, on = SKULL[7 - (y % 8)][(x + row * 4) % 8] === 'X', v = 0.9 + 0.12 * hash((x + row * 4) >> 3, row, 86); return on ? [v, v * 0.94, v * 0.8, 1] : [0.2, 0.16, 0.14, 1]; },
  BOOKS: (x, y) => {
    const b = y % 8, row = y >> 3, n = (x * 3 + row * 5) >> 2, c = BOOK[Math.floor(hash(n, row, 87) * BOOK.length)], top = 5 + hash(n, row, 88) * 2.4;
    if (b < 1) return [0.42, 0.27, 0.15, 1];
    if (b > top) return [0.1, 0.07, 0.06, 1];
    return b === 3 && hash(n, row, 89) < 0.5 ? [1, 0.8, 0.35, 1] : (x * 3 + row * 5) % 4 < 1 ? c.map((v) => v * 0.6).concat(1) : [...c, 1];
  },
  /** Glas in lood. Het licht komt er vanzelf doorheen. */
  GLASS: (x, y) => { const c = cells(x, y, 9, 90); return c.edge < 0.8 ? [0.07, 0.07, 0.1, 1] : [...PANE[Math.floor(hash(c.id, 6, 91) * PANE.length)].map((v) => v * (0.85 + 0.2 * h(x, y, 92))), 0.5]; },
  ORE: (x, y) => { const r = DRAW.ROCK(x, y), c = cells(x + 3, y + 5, 5, 93); return c.edge > 3.4 ? [1.5, 1.12, 0.36, 0.72] : r; },
  GRATE: (x, y) => { const a = x % 4, b = y % 4; return a && b ? g(0.5, 0) : g(a === 0 && b === 0 ? 1.1 : 0.8); },
  WATER: (x, y) => { const c = cells(x, y, 7, 94); return c.edge < 0.7 ? [1.25, 1.35, 1.35, 0.8] : g(0.74 + 0.2 * soft(x, y, 4, 95), 0.9); },
  /** Vallend water of licht: strepen die naar beneden lopen. */
  FALL: (x, y) => { const n = h(x, (y + (h(x, 0, 96) * 16 | 0)) >> 2, 97); return n > 0.8 ? g(1.35, 0.75) : g(0.66 + 0.4 * n, 0.88); },
  // ---------- Voor Zwamwoud ----------
  /** Lamellen onder een hoed: stralen vanuit het midden. */
  GILL: (x, y) => { const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy), a = Math.abs(Math.sin(Math.atan2(dy, dx) * 10)); return r < 1.8 ? g(0.62) : g(0.6 + 0.46 * a - (r > 8.6 ? 0.1 : 0)); },
  /** De huid van een paddenstoel: glad, met zachte vlekken. */
  CAP: (x, y) => { const c = cells(x, y, 4, 100), v = 0.84 + 0.12 * soft(x, y, 4, 101) + 0.04 * h(x, y, 102); return g(c.edge > 5.2 ? v * 1.18 : v); },
  /** Witte zwamdraden die door donkere grond kruipen. */
  MYCEL: (x, y) => { const c = cells(x, y, 7, 103), n = soft(x, y, 4, 104); return c.edge < 0.62 ? g(1.06 + 0.12 * n, 0.95) : c.edge < 1.4 ? g(0.86 + 0.08 * n) : g(0.7 + 0.18 * n + 0.06 * h(x, y, 105)); },
  /** Dezelfde draden met niets ertussen, als een vlies. */
  LACE: (x, y) => { const c = cells(x, y, 6, 106); return g(c.edge < 0.9 ? 1.1 : 0.8, c.edge < 0.9 ? 1 : 0); },
  /** Een plaat koper met klinknagels in de hoeken. */
  RIVET: (x, y) => {
    const v = 0.84 + 0.1 * soft(x, y, 3, 107) + 0.05 * h(x, y, 108), a = Math.min(x, 15 - x), b = Math.min(y, 15 - y);
    if (!x || !y) return g(v * 0.56);
    if (x === 1 || y === 1) return g(v * 1.1);
    return a > 1 && a < 4 && b > 1 && b < 4 ? g(a === 2 && b === 2 ? 1.24 : a === 3 && b === 3 ? v * 0.66 : v * 0.96) : g(v);
  },
  /** Een wijzerplaat zonder wijzers: twaalf streepjes op bleek email. */
  DIAL: (x, y) => {
    const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy), q = Math.abs((((Math.atan2(dx, dy) / Math.PI) * 6 + 12.5) % 1) - 0.5);
    if (r > 7.9) return g(0.34);
    if (r > 6.9) return g(0.52);
    return r > 4.7 && r < 6.5 && q < 0.2 ? g(0.2) : g(0.97 + 0.05 * soft(x, y, 4, 109), 0.94);
  },
  /** Tandwielen die in elkaar grijpen, als reliëf in een muur. */
  COG: (x, y) => {
    for (const [cx, cy, R, w] of [[4.5, 5, 4.2, 9], [12.5, 12, 3.4, 7], [12.5, -4, 3.4, 7], [-3.5, 12, 3.4, 7]]) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), t = Math.cos(Math.atan2(dy, dx) * w) > 0 ? 0.9 : 0;
      if (r < 1.1) return g(0.5);
      if (r < R - 1.6) return g(0.82 + 0.06 * h(x, y, 110));
      if (r < R + t) return g(1.08);
    }
    return g(0.46 + 0.08 * h(x, y, 111));
  },
  // ---------- Voor de Spiegelvlakte ----------
  /** Droge zoutkorst: veelhoeken met een opstaand randje. */
  SALT: (x, y) => { const c = cells(x, y, 4, 112); return c.edge < 0.8 ? [1.1, 1.1, 1.12, 1] : g(0.9 + 0.07 * soft(x, y, 4, 113) + (h(x, y, 114) > 0.93 ? 0.08 : 0)); },
  /** Dezelfde korst onder een laagje water: donker, met lichte randen. */
  CRUST: (x, y) => { const c = cells(x, y, 4, 112), n = soft(x, y, 4, 115); return c.edge < 0.6 ? [1.2, 1.18, 1.22, 1] : c.edge < 1.3 ? g(0.86 + 0.08 * n) : g(0.64 + 0.14 * n + 0.04 * h(x, y, 116)); },
  /** Een spiegel: schuine banen licht over koel glas. */
  MIRROR: (x, y) => { const d = (x - y + S * 2) % S, v = y * 0.013; return d > 3 && d < 7 ? [1.2, 1.25, 1.3, 0.93] : d === 8 ? [1.08, 1.12, 1.17, 1] : [0.62 + v, 0.71 + v, 0.82 + v, 1]; },
  /** Een ruit waar je doorheen kijkt: alleen de rand en een paar glimlichten. */
  CLEAR: (x, y) => { const d = (x - y + S * 2) % S; return !x || !y || x === 15 || y === 15 ? [1.08, 1.15, 1.22, 1] : d === 5 || d === 6 || (d === 9 && y % 5 > 1) ? [1.2, 1.27, 1.32, 1] : g(1, 0); },
  /** Geslepen glas: driehoeken die het licht elk anders vangen. */
  FACET: (x, y) => { const a = x % 8, b = y % 8; return g([0.74, 1, 1.24, 0.88][(a > b ? 1 : 0) + (a + b > 7 ? 2 : 0)], 0.88); },
  /** Behang voor een paleis: een lelie, en links en rechts altijd precies gelijk. */
  PAPER: (x, y) => { const m = x > 7 ? 15 - x : x; return g((LILY[15 - y][m] === 'X' ? 1.16 : m < 1 ? 0.72 : 0.84) + 0.05 * h(x >> 1, y >> 1, 117)); },
  /** Een dansvloer: ruiten van licht en donker marmer. */
  CHECK: (x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5), v = Math.abs(Math.sin(x * 0.5 + y * 0.24 + soft(x, y, 4, 118) * 6)); return g(d === 8 ? 0.78 : d < 8 ? (v < 0.16 ? 0.86 : 1.02 + 0.06 * h(x, y, 119)) : v < 0.2 ? 0.6 : 0.4 + 0.05 * h(x, y, 120)); },
};
const LILY = ['........', '.......X', '......XX', '......XX', '.......X', '...X...X', '..XXX..X', '..X..XXX', '.....XXX', '.......X', '.....XXX', '.......X', '.......X', 'X.......', 'XX......', 'X.......'];
const SKULL = ['.XXXXX..', 'XXXXXXX.', 'X..X..X.', 'X..X..X.', 'XXX.XXX.', '.XXXXX..', '.X.X.X..', '........'];
const BOOK = [[0.62, 0.16, 0.13], [0.16, 0.3, 0.52], [0.2, 0.42, 0.24], [0.56, 0.4, 0.16], [0.38, 0.2, 0.46], [0.5, 0.46, 0.4]];
const PANE = [[0.14, 0.34, 1], [0.95, 0.16, 0.26], [1.05, 0.66, 0.14], [0.14, 0.76, 0.86], [0.5, 0.22, 0.95], [0.2, 0.68, 0.34]];

function flower(x, y, petal, heart) {
  const dx = x - 7.5, dy = y - 11.5, r = Math.hypot(dx, dy);
  if (r < 1.3) return [...heart, 1];
  if (r < 3.8 && (Math.abs(dx) < 1.3 || Math.abs(dy) < 1.3 || r < 2.9)) return [...petal.map((c) => c * (0.82 + 0.18 * h(x, y, 63))), 1];
  if ((x === 7 || x === 8) && y < 10) return [0.2, 0.45, 0.12, 1];
  if ((y === 3 && x > 8 && x < 12) || (y === 5 && x > 3 && x < 7)) return [0.24, 0.52, 0.14, 1];
  return [0.3, 0.5, 0.2, 0];
}

/** T.GRASS enzovoort: het nummer van de laag. */
export const T = Object.fromEntries(Object.keys(DRAW).map((k, i) => [k, i]));

/** Eén texture met alle lagen. Waarden boven 1 worden bewaard door alles te halveren. */
export const TEX_SCALE = 2;
export function tileTexture() {
  const names = Object.keys(DRAW), data = new Uint8Array(S * S * 4 * names.length);
  let i = 0;
  for (const n of names) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const c = DRAW[n](x, y);
    for (let k = 0; k < 3; k++) data[i++] = clamp(Math.round((c[k] / TEX_SCALE) * 255), 0, 255);
    data[i++] = clamp(Math.round(c[3] * 255), 0, 255);
  }
  const t = new THREE.DataArrayTexture(data, S, S, names.length);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
