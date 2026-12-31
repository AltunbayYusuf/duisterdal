// Bomen, stenen, planten en kleine spullen. Elk soort heeft een paar varianten die vooraf gebakken worden.
import { T } from '../gfx/textures.js';
import { bake, shade, blend } from '../gfx/build.js';
import { mulberry, rand, pick } from '../core/util.js';
import { HOODS, hood } from '../gfx/hood.js';
import { BRASS, COPPER, IRON, IVORY, RUST, VERDI, gear } from '../gfx/gears.js';
import { looks } from '../isles/index.js';
import { GLASSWORK, GLASSWORK_SOLID } from './props_zout.js';
import { SKYPLANTS, SKYPLANTS_SOLID } from './props_wolk.js';
import { SEAPLANTS, SEAPLANTS_SOLID } from './props_diep.js';
import { PAPERPLANTS, PAPERPLANTS_SOLID } from './props_einde.js';

const leaf = (w, h, d, x, y, z, c, sway = 0.5) => [w, h, d, x, y, z, c, T.LEAVES, { leaf: true, sway, flat: h < 0.8 }];
/** Bladerkroon: een dichte kern met luchtige bladeren eromheen. */
const crown = (w, h, d, x, y, z, c) => [[w * 0.72, h * 0.7, d * 0.72, x, y, z, shade(c, 0.5), T.GRASS], leaf(w, h, d, x, y, z, c)];

const B = {
  eik: (r) => {
    const h = rand(2.4, 3.6, r), c = pick(['#5fa83a', '#6fb443', '#539a35'], r), t = '#6b4a2e';
    return [[0.52, h + 0.6, 0.52, 0, h / 2, 0, t, T.BARK], [0.78, 0.3, 0.78, 0, 0.15, 0, shade(t, 0.8), T.BARK], [0.24, 0.24, 1.1, 0, h - 0.4, 0.6, t, T.BARK, { r: [-0.5, 0, 0] }], ...crown(3.4, 1.7, 3.4, 0, h + 0.7, 0, c), ...crown(2.2, 1.2, 2.2, rand(-0.4, 0.4, r), h + 2, rand(-0.4, 0.4, r), blend(c, '#a8d860', 0.25)), leaf(1.6, 1.1, 1.6, 1.3, h + 0.2, 0.9, c), leaf(1.5, 1, 1.5, -1.3, h + 0.4, -0.8, shade(c, 0.92))];
  },
  berk: (r) => {
    const h = rand(3.2, 4.6, r), c = pick(['#9cc24a', '#b0cc55', '#c9c04a'], r);
    const p = [[0.36, h + 0.8, 0.36, 0, h / 2, 0, '#ece8dc', T.BONE], ...crown(2.3, 2, 2.3, 0, h + 0.5, 0, c), ...crown(1.5, 1.1, 1.5, 0.1, h + 1.9, 0, blend(c, '#e8e060', 0.3))];
    for (let i = 0; i < 5; i++) p.push([0.38, 0.08, 0.2, 0, 0.6 + i * 0.6, i % 2 ? 0.1 : -0.1, '#3a3630', T.PLAIN, { flat: true }]);
    return p;
  },
  den: (r) => pine(r, pick(['#3f7a3a', '#357035', '#4a8242'], r), false),
  sneeuwden: (r) => pine(r, pick(['#3a6a4a', '#2f5f45'], r), true),
  donkereik: (r) => {
    const h = rand(4, 6, r), c = pick(['#2f5f2c', '#386b30', '#2a5530'], r), t = '#4a3526', p = [[0.9, h + 1, 0.9, 0, h / 2, 0, t, T.BARK], [1.4, 0.4, 0.6, 0.2, 0.2, 0, t, T.BARK], [0.6, 0.5, 1.4, 0, 0.25, 0.1, t, T.BARK]];
    p.push(...crown(5, 1.8, 5, 0, h + 0.6, 0, c), ...crown(3.4, 1.4, 3.4, 0.3, h + 2, -0.2, blend(c, '#6fa040', 0.25)), leaf(2, 1.4, 2, 2, h - 0.2, 1.2, c), leaf(2, 1.2, 2, -1.8, h - 0.1, -1.4, shade(c, 0.9)));
    for (let i = 0; i < 5; i++) p.push(leaf(0.12, rand(0.8, 1.8, r), 0.12, rand(-2.2, 2.2, r), h - 0.7, rand(-2.2, 2.2, r), '#4f7a35', 1.6));
    return p;
  },
  wilg: (r) => {
    const h = rand(3, 4, r), c = pick(['#6f8a3a', '#7d9440', '#627d38'], r), p = [[0.62, h, 0.62, 0, h / 2, 0, '#5a4a35', T.BARK], [1.1, 0.4, 1.1, 0, 0.2, 0, '#4a3c2a', T.BARK], ...crown(4, 1.4, 4, 0, h + 0.4, 0, c)];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28, l = rand(1.3, 2.7, r); p.push(leaf(0.34, l, 0.34, Math.cos(a) * 1.9, h - l / 2 + 0.2, Math.sin(a) * 1.9, blend(c, '#a8b858', r() * 0.4), 2)); }
    return p;
  },
  /** Een den die zijn leven lang in de wind stond: alles wijst dezelfde kant op. */
  waaiden: (r) => {
    const h = rand(3.2, 4.8, r), c = pick(['#4d7348', '#446a46', '#587a4c'], r), t = '#6e5e4e', p = [[0.8, 0.3, 0.7, 0, 0.12, 0, shade(t, 0.8), T.BARK]], at = [];
    let x = 0;
    for (let i = 0; i < 6; i++) { const w = 0.46 - i * 0.045, lean = 0.06 + i * 0.05; x += lean * (h / 6) * 1.8; p.push([w, h / 6 + 0.2, w, x, (i + 0.5) * (h / 6), 0, t, T.BARK, { r: [0, 0, -lean * 1.6] }]); at.push(x); }
    for (const [i, w, up, d] of [[3, 1.9, 0.1, 1.5], [4, 2.7, 0.35, 2], [5, 2.5, 0.75, 1.7], [5, 1.5, 1.3, 1.1]]) p.push(...crown(w, 0.62, d, at[i] + w * 0.34, (i + 0.8) * (h / 6) + up, rand(-0.25, 0.25, r), i === 4 ? c : blend(c, '#8a9a5a', 0.2)));
    p.push([0.9, 0.14, 0.14, at[3] + 0.5, h * 0.62, 0.1, t, T.BARK, { r: [0, 0.3, 0.2] }], leaf(1, 0.5, 0.8, at[3] + 1.1, h * 0.68, 0.25, shade(c, 0.92)));
    return p;
  },
  // ---------- Zwamwoud ----------
  /** Een paddenstoel zo hoog als een boom. Onder de hoed geven de lamellen licht. */
  reuzenzwam: (r) => {
    const h = rand(4.4, 7.6, r), w = rand(3.4, 5.4, r), c = pick(HOODS, r), t = '#eadcc6', g = pick(['#ffd8a8', '#a8f4e0', '#ffc0e4'], r), p = [];
    p.push([w * 0.2, h, w * 0.2, 0, h / 2, 0, t, T.BARK], [w * 0.27, h * 0.36, w * 0.27, 0, h * 0.16, 0, shade(t, 0.92), T.BARK], [w * 0.36, 0.3, w * 0.36, 0, 0.12, 0, shade(t, 0.8), T.BARK], [w * 0.36, 0.07, w * 0.36, 0, h * 0.66, 0, '#f4e8d4', T.CLOTH], [w * 0.3, 0.16, w * 0.3, 0, h * 0.63, 0, '#e4d4bc', T.GILL]);
    p.push(...hood(0, h, 0, w, c, g, r));
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + r(), l = rand(0.3, 1.1, r), x = Math.cos(a) * w * 0.4, z = Math.sin(a) * w * 0.4; p.push([0.04, l, 0.04, x, h - 0.3 - l / 2, z, g, T.PLAIN, { leaf: true, sway: 1.4, glow: 0.6, flat: true }], [0.1, 0.12, 0.1, x, h - 0.32 - l, z, g, T.PLAIN, { leaf: true, sway: 1.6, glow: 1.6, flat: true }]); }
    for (let i = 0; i < 3; i++) { const a = r() * 6.28, s = rand(0.3, 0.75, r), x = Math.cos(a) * w * 0.26, z = Math.sin(a) * w * 0.26; p.push([0.1, s, 0.1, x, s / 2, z, t, T.SKIN], [s * 0.7, 0.14, s * 0.7, x, s, z, c, T.CAP, { glow: 0.2 }]); }
    return p;
  },
  /** Een groepje ranke zwammen met klokjes die licht geven. */
  slankzwam: (r) => {
    const c = pick(['#4fd8c8', '#ff9ac8', '#ffb86a', '#a08aff'], r), p = [], n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r(), d = i ? rand(0.35, 1, r) : 0, h = rand(1.6, 4.8, r) * (i ? 0.75 : 1), x = Math.cos(a) * d, z = Math.sin(a) * d, w = 0.42 + h * 0.13, lean = rand(-0.07, 0.07, r);
      p.push([0.13, h, 0.13, x, h / 2, z, '#f0e6d8', T.SKIN, { r: [lean, 0, lean] }], [w, 0.22, w, x, h - 0.02, z, c, T.CAP, { glow: 0.42 }], [w * 0.74, 0.26, w * 0.74, x, h + 0.2, z, c, T.CAP, { glow: 0.3 }], [w * 0.36, 0.22, w * 0.36, x, h + 0.42, z, blend(c, '#ffffff', 0.3), T.CAP, { glow: 0.3 }], [w * 0.8, 0.05, w * 0.8, x, h - 0.15, z, '#fff4dc', T.GILL, { glow: 0.9, fit: true }]);
    }
    return p;
  },
  /** Een dode stam vol plankzwammen. */
  plaatboom: (r) => {
    const h = rand(3.6, 6.4, r), t = '#54424e', c = pick(['#e08a3a', '#d8604a', '#c8b04a'], r), p = [[0.86, h, 0.86, 0, h / 2, 0, t, T.BARK], [1.3, 0.4, 1.2, 0, 0.18, 0, shade(t, 0.8), T.BARK], [0.5, 0.9, 0.44, 0.16, h + 0.3, 0.08, t, T.BARK, { r: [0.1, 0, -0.16] }], [0.3, 1.5, 0.3, -0.7, h * 0.86, 0.1, t, T.BARK, { r: [0, 0, 0.95] }]];
    for (let i = 0, y = 0.8; y < h - 0.4; i++, y += rand(0.5, 0.9, r)) {
      const a = Math.floor(r() * 4), w = rand(0.7, 1.35, r), x = [1, 0, -1, 0][a] * 0.62, z = [0, 1, 0, -1][a] * 0.62, k = a % 2 ? [w, w * 0.62] : [w * 0.62, w];
      p.push([k[0], 0.13, k[1], x, y, z, i % 3 ? c : shade(c, 1.15), T.CAP, { glow: 0.12 }], [k[0] * 0.9, 0.05, k[1] * 0.9, x, y - 0.09, z, '#ffe8c0', T.GILL, { glow: 0.5 }]);
    }
    return p;
  },
  /** Een wortel die uit de grond komt en er weer in duikt. */
  krulwortel: (r) => {
    const n = 9, R = rand(0.8, 1.5, r), c = pick(['#5e4a56', '#6a5248'], r), p = [];
    for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * Math.PI, w = 0.4 - Math.abs(i - 4) * 0.02; p.push([R * 0.44, w, w, Math.cos(a) * R, Math.sin(a) * R * 0.8 - 0.1, Math.sin(i * 1.7) * 0.08, i % 2 ? c : shade(c, 0.9), T.BARK, { r: [0, 0, a + Math.PI / 2] }]); }
    for (let i = 0; i < 4; i++) { const a = rand(0.6, 2.5, r); p.push([0.05, 0.22, 0.05, Math.cos(a) * R, Math.sin(a) * R * 0.8 + 0.2, 0, '#f0e6d8', T.SKIN], [0.2, 0.08, 0.2, Math.cos(a) * R, Math.sin(a) * R * 0.8 + 0.34, 0, '#ffb86a', T.CAP, { glow: 0.6 }]); }
    return p;
  },
  mosbult: (r) => {
    const w = rand(1.2, 2, r), c = pick(['#4f8a6a', '#6a5a94', '#4a7a7a'], r), p = [[w, 0.36, w * 0.9, 0, 0.12, 0, c, T.GRASS], [w * 0.7, 0.3, w * 0.66, 0.05, 0.36, 0, blend(c, '#a8e8b0', 0.15), T.GRASS]];
    for (let i = 0; i < 4; i++) { const x = rand(-0.4, 0.4, r) * w, z = rand(-0.4, 0.4, r) * w, h = rand(0.16, 0.42, r), k = pick(['#8ff0e0', '#ffb0dc', '#ffd08a'], r); p.push([0.05, h, 0.05, x, 0.4 + h / 2, z, '#f0e6d8', T.SKIN], [0.17, 0.08, 0.17, x, 0.42 + h, z, k, T.CAP, { glow: 1 }]); }
    return p;
  },
  /** Een varen met brede, blauwgroene bladen. */
  veervaren: (r) => {
    const c = pick(['#3f9a80', '#5a7ab8', '#7a5ab0'], r), p = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + r() * 0.3, l = rand(0.6, 0.95, r), s = Math.sin(a), k = Math.cos(a), q = i % 2 ? c : blend(c, '#c8f0c0', 0.2); p.push([0.26, 0.04, l, s * l * 0.42, 0.42, k * l * 0.42, q, T.GRASS, { leaf: true, sway: 0.5, r: [-0.62, a, 0], flat: true }], [0.2, 0.04, l * 0.7, s * l * 1.02, 0.56, k * l * 1.02, q, T.GRASS, { leaf: true, sway: 0.8, r: [0.34, a, 0], flat: true }]); }
    return p;
  },
  /** Een knikkende bloem die 's nachts een lantaarn is. */
  lichtbloem: (r) => {
    const c = pick(['#8ff0e0', '#ff9ad8', '#ffe08a'], r), p = [];
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), h = rand(0.7, 1.4, r), x = Math.cos(a) * 0.24, z = Math.sin(a) * 0.24, q = x * 1.7, w = z * 1.7; p.push([0.05, h, 0.05, x, h / 2, z, '#4a8a70', T.BARK], [0.05, 0.05, 0.3, (x + q) / 2, h, (z + w) / 2, '#4a8a70', T.BARK, { r: [0, Math.PI / 2 - a, 0] }], [0.2, 0.24, 0.2, q, h - 0.14, w, c, T.PLAIN, { glow: 1.5 }], [0.28, 0.08, 0.28, q, h - 0.27, w, blend(c, '#ffffff', 0.4), T.PLAIN, { glow: 1.1 }]); }
    return p;
  },
  ...GLASSWORK,
  ...SKYPLANTS, ...SEAPLANTS, ...PAPERPLANTS,
  // ---------- Koperstad ----------
  /** Een boom van koperen buis, met tandwielen als kruin. */
  koperboom: (r) => {
    const h = rand(3, 4.8, r), t = pick([COPPER, '#a8623c', '#8a5a40'], r), p = [[0.34, h, 0.34, 0, h / 2, 0, t, T.METAL], [0.62, 0.2, 0.62, 0, 0.1, 0, IRON, T.RIVET], [0.48, 0.14, 0.48, 0, 0.27, 0, BRASS, T.METAL]], n = 3 + Math.floor(r() * 2);
    for (let y = 1; y < h - 0.6; y += rand(0.8, 1.2, r)) p.push([0.46, 0.13, 0.46, 0, y, 0, shade(t, 1.2), T.METAL]);
    let y = h - 0.2, R = rand(1.5, 2, r);
    for (let i = 0; i < n; i++, y += rand(0.5, 0.75, r), R *= 0.74) p.push(...gear(R, 0.2, pick([VERDI, VERDI, COPPER, BRASS], r), { axis: 'y', x: rand(-0.2, 0.2, r), y, z: rand(-0.2, 0.2, r), n: 14, turn: r() * 3, dicht: i % 2 > 0 }));
    p.push([0.12, y - h + 0.5, 0.12, 0, (y + h) / 2, 0, IRON, T.METAL], [0.24, 0.24, 0.24, 0, y + 0.1, 0, '#ffd88a', T.PLAIN, { glow: 1.2 }]);
    for (const k of [-1, 1]) { const q = rand(1.2, h - 1, r), l = rand(0.7, 1.1, r); p.push([l, 0.14, 0.14, (k * l) / 2, q, 0, t, T.METAL], [0.16, 0.5, 0.16, k * l, q + 0.2, 0, t, T.METAL], ...gear(0.34, 0.1, pick([VERDI, BRASS], r), { axis: 'y', x: k * l, y: q + 0.5, n: 8, turn: r() })); }
    return p;
  },
  /** Een bosje orgelpijpen. Als de wind erover blaast, hoor je bijna een liedje. */
  buisboom: (r) => {
    const p = [], n = 5 + Math.floor(r() * 3), c = pick([VERDI, COPPER, '#7a9a8a'], r);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r(), d = i ? rand(0.3, 0.75, r) : 0, h = rand(1.8, 5.2, r) * (i ? 0.72 : 1), w = rand(0.24, 0.42, r), x = Math.cos(a) * d, z = Math.sin(a) * d, k = i % 3 ? c : pick(RUST, r);
      p.push([w, h, w, x, h / 2, z, k, T.METAL], [w + 0.1, 0.14, w + 0.1, x, h, z, shade(k, 1.2), T.METAL], [w * 0.7, 0.05, w * 0.7, x, h + 0.08, z, '#1e1614', T.PLAIN], [w + 0.08, 0.1, w + 0.08, x, h * 0.4, z, shade(k, 0.7), T.METAL], [w * 0.5, 0.2, 0.05, x, h * 0.62, z + w / 2, '#ffd88a', T.PLAIN, { glow: 0.9 }]);
    }
    p.push([1.7, 0.2, 1.3, 0, 0.08, 0, IRON, T.RIVET], [1.3, 0.2, 1.7, 0, 0.08, 0, IRON, T.RIVET]);
    return p;
  },
  /** Een springveer met een blaadje eraan. Hij wiebelt als je langsloopt. */
  veerplant: (r) => {
    const h = rand(0.7, 1.5, r), c = pick([BRASS, COPPER, '#8ab8a0'], r), p = [], n = Math.round(h * 12);
    for (let i = 0; i < n; i++) { const a = i * 0.9, w = 0.2 * (1 - (i / n) * 0.4); p.push([0.17, 0.06, 0.06, Math.cos(a) * w, (i / n) * h, Math.sin(a) * w, i % 2 ? c : shade(c, 0.85), T.METAL, { r: [0, -a + Math.PI / 2, 0.24], leaf: true, sway: 0.7 }]); }
    p.push([0.5, 0.05, 0.3, 0.12, h + 0.05, 0, VERDI, T.LEAVES, { leaf: true, sway: 0.9, r: [0, r() * 3, 0.2], flat: true }], [0.16, 0.16, 0.16, 0, h + 0.1, 0, pick(['#ffd88a', '#ff9a5a', '#8ff0c8'], r), T.PLAIN, { leaf: true, sway: 0.9, glow: 1 }]);
    return p;
  },
  /** Bloemen met een tandwiel als hart. */
  tandbloem: (r) => {
    const p = [];
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r(), h = rand(0.45, 1, r), x = Math.cos(a) * 0.26, z = Math.sin(a) * 0.26, c = pick(['#e8a03a', '#d8604a', '#8ad8c0', '#f4ead0'], r);
      p.push([0.05, h, 0.05, x, h / 2, z, '#4a8a78', T.METAL], ...gear(0.19, 0.06, c, { axis: 'y', x, y: h, z, n: 8, spokes: 0, turn: r() }), [0.13, 0.1, 0.13, x, h + 0.04, z, '#ffe9a0', T.PLAIN, { glow: 1.1 }], [0.24, 0.03, 0.1, x + 0.1, h * 0.4, z, VERDI, T.LEAVES, { flat: true, r: [0, r() * 3, 0.3] }]);
    }
    return p;
  },
  /** Een struik van koperdraad, groen uitgeslagen. */
  draadstruik: (r) => {
    const w = rand(0.8, 1.4, r), c = pick(['#5fa894', '#6fb8a0', '#8aa87a', '#c08a5a'], r), p = [...crown(w, w * 0.8, w, 0, w * 0.36, 0, c)];
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), q = rand(0.3, 0.8, r); p.push([0.11, 0.11, 0.11, Math.cos(a) * w * 0.48, w * q, Math.sin(a) * w * 0.48, pick(['#ffb04a', '#d8a24a', '#ff7a4a'], r), T.PLAIN, { glow: 0.7 }]); }
    return p;
  },
  /** Een groot tandwiel dat half in de grond is gezakt. */
  tandsteen: (r) => {
    const R = rand(0.8, 1.5, r), c = pick(RUST, r);
    return [...gear(R, 0.34, c, { y: R * 0.3, n: 16, turn: r(), dicht: r() < 0.4 }).map((q) => { q[8] = { ...q[8] }; return q; }), [R * 1.5, 0.24, 0.8, 0, 0.06, 0, '#7a9a7a', T.GRASS], [R * 0.6, 0.3, 0.5, R * 0.7, 0.12, 0.2, shade(c, 0.7), T.RIVET, { r: [0, 0.5, 0.2] }]];
  },
  /** Een leiding die uit de grond komt, met een kraan eraan. */
  buis: (r) => {
    const h = rand(0.7, 1.2, r), l = rand(0.8, 1.6, r), c = pick([COPPER, VERDI, '#8a5a40'], r);
    return [[0.34, h, 0.34, 0, h / 2, 0, c, T.METAL], [0.46, 0.14, 0.46, 0, 0.08, 0, IRON, T.RIVET], [0.4, 0.4, 0.4, 0, h, 0, shade(c, 1.1), T.METAL], [l, 0.3, 0.3, l / 2, h, 0, c, T.METAL], [0.34, h, 0.34, l, h / 2, 0, c, T.METAL], [0.4, 0.4, 0.4, l, h, 0, shade(c, 1.1), T.METAL], [0.1, 0.3, 0.1, l / 2, h + 0.26, 0, IRON, T.METAL], ...gear(0.2, 0.07, '#c8483a', { axis: 'y', x: l / 2, y: h + 0.42, n: 8 }), [0.2, 0.2, 0.05, l * 0.24, h, 0.18, IVORY, T.DIAL, { fit: true }]];
  },
  dood: (r) => bare(r, '#6a5c4c', null),
  verkoold: (r) => bare(r, '#2e2626', '#ff6a1f'),
  duister: (r) => bare(r, '#3a2f4e', '#c56bff'),
  palm: (r) => {
    const h = rand(4, 6, r), lean = rand(0.1, 0.22, r), p = [], n = 6;
    let x = 0;
    for (let i = 0; i < n; i++) { x += lean * (i / n) * (h / n) * 1.6; p.push([0.36 - i * 0.02, h / n + 0.1, 0.36 - i * 0.02, x, (i + 0.5) * (h / n), 0, i % 2 ? '#a8804a' : '#96703e', T.BARK]); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, c = pick(['#5fa040', '#4f9038', '#74b04a'], r); p.push([0.5, 0.07, 1.5, x + Math.sin(a) * 0.75, h + 0.12, Math.cos(a) * 0.75, c, T.GRASS, { leaf: true, sway: 0.5, r: [0.12, a, 0] }], [0.4, 0.06, 1.1, x + Math.sin(a) * 1.85, h - 0.28, Math.cos(a) * 1.85, shade(c, 0.9), T.GRASS, { leaf: true, sway: 1, r: [0.62, a, 0] }]); }
    p.push([0.2, 0.2, 0.2, x + 0.2, h - 0.12, 0.12, '#6b4526', T.BARK], [0.2, 0.2, 0.2, x - 0.12, h - 0.14, -0.16, '#6b4526', T.BARK]);
    return p;
  },
  cactus: (r) => {
    const h = rand(1.6, 3.2, r), c = pick(['#4f8a3e', '#5a9445'], r), p = [[0.56, h, 0.56, 0, h / 2, 0, c, T.SCALE]];
    for (const k of r() < 0.4 ? [1] : [1, -1]) { const y = rand(0.8, h - 0.6, r), l = rand(0.5, 1.1, r); p.push([0.5, 0.36, 0.36, k * 0.48, y, 0, c, T.SCALE], [0.36, l, 0.36, k * 0.76, y + l / 2 - 0.1, 0, c, T.SCALE]); }
    if (r() < 0.5) p.push([0.24, 0.16, 0.24, 0, h + 0.06, 0, '#ff6a9a', T.CLOTH]);
    return p;
  },
  steen: (r) => rock(r, '#9a9a9c', T.STONE), mossteen: (r) => [...rock(r, '#8a8e80', T.STONE), [0.9, 0.12, 0.8, 0, 0.9, 0, '#5f8a3a', T.GRASS, { c: 0 }]],
  zandsteen: (r) => rock(r, '#d8a868', T.SANDSTONE), ijsblok: (r) => rock(r, '#a8d8f0', T.ICE), lavasteen: (r) => rock(r, '#6a5450', T.MAGMA), duistersteen: (r) => rock(r, '#6a5a88', T.STONE),
  struik: (r) => { const c = pick(['#5f9a3a', '#6faa42', '#4f8a35'], r), p = [...crown(1.3, 0.8, 1.2, 0, 0.4, 0, c), leaf(0.8, 0.6, 0.8, 0.4, 0.6, 0.3, blend(c, '#a8d860', 0.2))]; if (r() < 0.5) for (let i = 0; i < 6; i++) p.push([0.12, 0.12, 0.12, rand(-0.6, 0.6, r), rand(0.3, 0.8, r), 0.62 * (i % 2 ? 1 : -1), '#d8283a', T.PLAIN, { glow: 0.15 }]); return p; },
  donkerstruik: (r) => crown(1.4, 0.9, 1.3, 0, 0.45, 0, pick(['#2f5f2c', '#3a6b35'], r)),
  droogstruik: (r) => { const p = []; for (let i = 0; i < 7; i++) p.push([0.05, rand(0.5, 0.9, r), 0.05, rand(-0.25, 0.25, r), 0.35, rand(-0.25, 0.25, r), '#9a7a45', T.BARK, { r: [rand(-0.6, 0.6, r), 0, rand(-0.6, 0.6, r)] }]); return p; },
  boomstam: (r) => { const l = rand(1.8, 3, r); return [[l, 0.6, 0.6, 0, 0.3, 0, '#6b4a2e', T.BARK], [0.04, 0.5, 0.5, l / 2 + 0.01, 0.3, 0, '#c9a06a', T.LOG], [0.04, 0.5, 0.5, -l / 2 - 0.01, 0.3, 0, '#c9a06a', T.LOG], [l * 0.7, 0.08, 0.4, 0, 0.62, 0, '#5f8a3a', T.GRASS]]; },
  stronk: () => [[0.8, 0.5, 0.8, 0, 0.25, 0, '#6b4a2e', T.BARK], [0.72, 0.04, 0.72, 0, 0.51, 0, '#d0a870', T.LOG]],
  paddo: (r) => shroom(r, pick(['#c2382e', '#c97a35', '#8a5ad0'], r), 0),
  gloeipaddo: (r) => shroom(r, pick(['#4fd0b0', '#7a6aff', '#c56bff'], r), 0.6),
  kristal: (r) => crystals(r, pick(['#9a3cff', '#c93cf0', '#6a4cff'], r), 0.25), ijskristal: (r) => crystals(r, '#6fc8f8', 0.15), gloedkristal: (r) => crystals(r, '#ff5a10', 0.3),
  botten: (r) => [[1.1, 0.14, 0.14, 0, 0.1, 0, '#e8dcc0', T.BONE], [0.36, 0.34, 0.4, 0.7, 0.2, 0.1, '#e8dcc0', T.BONE], [0.1, 0.1, 0.05, 0.6, 0.24, 0.32, '#2a2018'], [0.1, 0.1, 0.05, 0.8, 0.24, 0.32, '#2a2018'], ...[0, 1, 2].map((i) => [0.1, 0.5, 0.5, -0.4 + i * 0.3, 0.24, 0, '#d8ccb0', T.BONE, { c: 0 }])],
  ton: () => [[0.66, 0.86, 0.66, 0, 0.43, 0, '#8a5a30', T.PLANK], [0.7, 0.08, 0.7, 0, 0.2, 0, '#5a5f68', T.METAL], [0.7, 0.08, 0.7, 0, 0.68, 0, '#5a5f68', T.METAL]],
  krat: () => [[0.86, 0.86, 0.86, 0, 0.43, 0, '#a8783e', T.PLANK], [0.92, 0.1, 0.92, 0, 0.05, 0, '#7a5228', T.PLANK], [0.92, 0.1, 0.92, 0, 0.81, 0, '#7a5228', T.PLANK], [0.1, 0.8, 0.92, 0.4, 0.43, 0, '#7a5228', T.PLANK], [0.1, 0.8, 0.92, -0.4, 0.43, 0, '#7a5228', T.PLANK]],
  pot: (r) => { const c = pick(['#b8683a', '#c97a45', '#8a6a9a'], r); return [[0.5, 0.42, 0.5, 0, 0.28, 0, c, T.CLOTH], [0.36, 0.12, 0.36, 0, 0.06, 0, shade(c, 0.8), T.CLOTH], [0.26, 0.12, 0.26, 0, 0.54, 0, c, T.CLOTH], [0.38, 0.07, 0.38, 0, 0.62, 0, shade(c, 1.15), T.CLOTH]]; },
  hooibaal: () => [[1.4, 0.9, 1, 0, 0.45, 0, '#e0b84a', T.THATCH], [0.08, 0.94, 1.04, 0.4, 0.46, 0, '#a83a2a', T.CLOTH], [0.08, 0.94, 1.04, -0.4, 0.46, 0, '#a83a2a', T.CLOTH]],
  paal: (r) => { const h = rand(2.7, 3.4, r), c = pick(['#7a5a38', '#6e5032', '#856240'], r); return [[0.62, h, 0.62, 0, h / 2, 0, c, T.BARK], [0.42, 0.24, 0.42, 0, h + 0.1, 0, shade(c, 1.15), T.LOG], [0.2, 0.2, 0.2, 0, h + 0.3, 0, shade(c, 1.2), T.LOG]]; },
  hek: () => [[0.2, 1.1, 0.2, -1, 0.55, 0, '#7a5a38', T.BARK], [2, 0.14, 0.1, 0, 0.42, 0, '#8a683f', T.PLANK, { c: 1 }], [2, 0.14, 0.1, 0, 0.84, 0, '#8a683f', T.PLANK, { c: 1 }]],
  lantaarn: () => [[0.18, 2.3, 0.18, 0, 1.15, 0, '#4a3a2c', T.BARK], [0.5, 0.1, 0.1, 0.2, 2.24, 0, '#4a3a2c', T.BARK], [0.28, 0.34, 0.28, 0.4, 1.96, 0, '#ffcf6a', T.WINDOW, { fit: true, glow: 0.7 }], [0.34, 0.07, 0.34, 0.4, 2.16, 0, '#3a3a42', T.METAL], [0.4, 0.2, 0.4, 0, 0.1, 0, '#8a8680', T.COBBLE]],
  fakkel: () => [[0.14, 1.7, 0.14, 0, 0.85, 0, '#5a4028', T.BARK], [0.24, 0.16, 0.24, 0, 1.72, 0, '#3a3a42', T.METAL], [0.18, 0.24, 0.18, 0, 1.92, 0, '#ff9a2e', T.PLAIN, { glow: 2.4 }], [0.1, 0.16, 0.1, 0, 2.08, 0, '#ffe08a', T.PLAIN, { glow: 2.8 }]],
  wegwijzer: () => [[0.18, 2, 0.18, 0, 1, 0, '#6b4a2e', T.BARK], [1.3, 0.32, 0.08, 0.35, 1.7, 0.1, '#a8783e', T.PLANK, { r: [0, 0.2, 0] }], [1.2, 0.3, 0.08, -0.3, 1.3, 0.1, '#a8783e', T.PLANK, { r: [0, -0.3, 0] }]],
};

function pine(r, c, snow) {
  const h = rand(5, 8, r), p = [[0.42, h * 0.6, 0.42, 0, h * 0.3, 0, '#5a4028', T.BARK]], n = 5;
  for (let i = 0; i < n; i++) {
    const w = (n - i) * 0.62 + 0.4, y = h * 0.26 + i * (h * 0.15);
    p.push([w * 0.6, h * 0.17, w * 0.6, 0, y + 0.1, 0, shade(c, 0.5), T.GRASS], leaf(w, h * 0.13, w, 0, y, 0, i % 2 ? c : shade(c, 0.88), 0.3));
    if (snow) p.push([w * 0.84, 0.13, w * 0.84, 0, y + h * 0.075, 0, '#f4faff', T.SNOW]);
  }
  p.push(leaf(0.5, 0.8, 0.5, 0, h * 0.26 + n * h * 0.15 - 0.1, 0, c, 0.3));
  if (snow) p.push([0.34, 0.2, 0.34, 0, h * 0.26 + n * h * 0.15 + 0.34, 0, '#ffffff', T.SNOW]);
  return p;
}
function bare(r, c, ember) {
  const h = rand(2.6, 4.4, r), p = [[0.5, h, 0.5, 0, h / 2, 0, c, T.BARK], [0.8, 0.3, 0.8, 0, 0.15, 0, shade(c, 0.8), T.BARK], [0.34, 0.8, 0.34, 0.1, h + 0.3, 0, c, T.BARK]];
  for (let i = 0; i < 4; i++) { const a = r() * 6.28, y = rand(h * 0.5, h, r), l = rand(0.9, 1.7, r); p.push([0.2, l, 0.2, Math.sin(a) * l * 0.34, y + l * 0.3, Math.cos(a) * l * 0.34, c, T.BARK, { r: [0.85 * Math.cos(a), 0, -0.85 * Math.sin(a)] }]); }
  if (ember) for (let i = 0; i < 4; i++) p.push([0.12, rand(0.3, 0.8, r), 0.12, rand(-0.24, 0.24, r), rand(0.4, h, r), 0.22 * (i % 2 ? 1 : -1), ember, T.CRYSTAL, { glow: 1.3 }]);
  return p;
}
function rock(r, c, t) {
  const w = rand(1, 1.8, r), h = rand(0.7, 1.4, r), k = rand(0, 1.5, r);
  return [[w, h, w * 0.85, 0, h / 2 - 0.05, 0, c, t, { r: [0, k, 0] }], [w * 0.6, h * 0.62, w * 0.7, w * 0.5, h * 0.28, 0.2, shade(c, 0.9), t, { r: [0, k + 0.5, 0] }], [w * 0.5, h * 0.36, w * 0.5, -w * 0.4, h * 0.16, w * 0.35, shade(c, 1.06), t, { r: [0, k - 0.4, 0] }]];
}
function shroom(r, c, glow) {
  const h = rand(1, 2.8, r), w = h * 0.9, p = [[w * 0.26, h, w * 0.26, 0, h / 2, 0, '#e8dcc8', T.BONE], [w, h * 0.22, w, 0, h, 0, c, T.SKIN, { glow }], [w * 0.7, h * 0.16, w * 0.7, 0, h * 1.18, 0, c, T.SKIN, { glow }], [w * 0.8, 0.05, w * 0.8, 0, h * 0.87, 0, '#d8c8a8', T.BARK]];
  for (let i = 0; i < 5; i++) p.push([w * 0.16, 0.05, w * 0.16, rand(-0.3, 0.3, r) * w, h * 1.27, rand(-0.3, 0.3, r) * w, '#fff4e0', T.PLAIN, { glow: glow * 1.5, c: 0 }]);
  return p;
}
export function crystals(r, c, glow, size = 1, n = 5) {
  const p = [];
  for (let i = 0; i < n; i++) { const h = rand(0.8, 2.2, r) * size, w = rand(0.24, 0.44, r) * size, a = r() * 6.28, d = i ? rand(0.3, 0.7, r) * size : 0; p.push([w, h, w, Math.sin(a) * d, h * 0.42, Math.cos(a) * d, i % 2 ? c : blend(c, '#ffffff', 0.12), T.CRYSTAL, { r: [i ? 0.4 * Math.cos(a) : 0, a, i ? -0.4 * Math.sin(a) : 0], glow }]); }
  return p;
}

// Botsstraal en hoogte van losse spullen. Soorten die hier niet staan, kun je doorlopen.
export const SOLID = {
  eik: [0.42, 5], berk: [0.32, 5], den: [0.36, 6], sneeuwden: [0.36, 6], donkereik: [0.62, 7], wilg: [0.5, 5], waaiden: [0.36, 4], dood: [0.4, 4], verkoold: [0.4, 4], duister: [0.4, 4], palm: [0.34, 5], cactus: [0.42, 2.6],
  steen: [0.8, 0.95], mossteen: [0.8, 0.95], zandsteen: [0.8, 0.95], ijsblok: [0.8, 0.95], lavasteen: [0.8, 0.95], duistersteen: [0.8, 0.95], boomstam: [0.6, 0.6], stronk: [0.45, 0.5], paddo: [0.32, 2], gloeipaddo: [0.32, 2],
  reuzenzwam: [0.62, 4.6], slankzwam: [0.5, 2.2], plaatboom: [0.6, 4], krulwortel: [0.6, 0.9], mosbult: [0.72, 0.42],
  koperboom: [0.36, 4], buisboom: [0.74, 3], tandsteen: [0.72, 0.9], buis: [0.4, 1], ...GLASSWORK_SOLID, ...SKYPLANTS_SOLID, ...SEAPLANTS_SOLID, ...PAPERPLANTS_SOLID,
  kristal: [0.55, 1.8], ijskristal: [0.55, 1.8], gloedkristal: [0.55, 1.8], ton: [0.38, 0.86], krat: [0.5, 0.86], hooibaal: [0.68, 0.9], paal: [0.52, 3.2], lantaarn: [0.2, 2.3], fakkel: [0.14, 2], wegwijzer: [0.14, 2],
};

const VARIANTS = 4, baked = new Map();
/** Gebakken model van een los ding; `v` kiest de variant. */
export function prop(type, v = 0) {
  const key = `${type}${v % VARIANTS}`;
  if (!baked.has(key)) baked.set(key, bake(B[type](mulberry(type.length * 131 + type.charCodeAt(0) * 7 + (v % VARIANTS) * 977))));
  return baked.get(key);
}
export const propParts = (type, v = 0) => B[type](mulberry(v * 977 + 5));

/** Wat er per gebied groeit: { bomen: gewichten, kans per vak van 4 × 4, kleine dingen }. */
export const FLORA = {
  weide: { trees: { eik: 5, berk: 2 }, density: 0.055, small: { struik: 4, steen: 1.4, boomstam: 0.6, stronk: 0.6 }, smallDensity: 0.055 },
  bos: { trees: { donkereik: 4, den: 5, eik: 1, dood: 0.5 }, density: 0.36, small: { donkerstruik: 4, mossteen: 1.6, boomstam: 1, stronk: 1, paddo: 1.6 }, smallDensity: 0.13 },
  moeras: { trees: { wilg: 4, dood: 3 }, density: 0.12, small: { gloeipaddo: 1.4, paddo: 1, mossteen: 1, boomstam: 1, donkerstruik: 1.4 }, smallDensity: 0.1 },
  woestijn: { trees: { cactus: 5, palm: 0.5 }, density: 0.045, small: { droogstruik: 4, zandsteen: 1.6, botten: 0.7 }, smallDensity: 0.06 },
  sneeuw: { trees: { sneeuwden: 6, dood: 0.6 }, density: 0.12, small: { ijsblok: 1.4, steen: 1, ijskristal: 0.7 }, smallDensity: 0.05 },
  vulkaan: { trees: { verkoold: 5 }, density: 0.06, small: { lavasteen: 3, gloedkristal: 0.9, botten: 0.6 }, smallDensity: 0.08 },
  schaduw: { trees: { duister: 5, gloeipaddo: 1 }, density: 0.1, small: { duistersteen: 2, kristal: 2, gloeipaddo: 1.4, botten: 0.6 }, smallDensity: 0.09 },
  ...looks('flora'),
};
