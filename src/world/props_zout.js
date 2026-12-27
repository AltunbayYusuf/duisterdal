// Wat er groeit en ligt op de Spiegelvlakte: bomen van glas, zuilen van zout en scherven die in de grond staan.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { pick, rand } from '../core/util.js';

const { cos, floor, sin } = Math, WHITE = '#f2eef6';
/** Pasteltinten van glas: [donker, licht]. */
export const TINTS = [['#f0b0d0', '#ffd8ec'], ['#9fd4f2', '#d4f0ff'], ['#c0b0f2', '#e6dcff'], ['#a8e8d2', '#dcfff2']];

export const GLASSWORK = {
  /** Een boom van glas. De kruin bestaat uit platen, en aan de rand hangen druppels die nooit vallen. */
  glasboom: (r) => {
    const h = rand(2.6, 4.6, r), [a, b] = pick(TINTS, r), t = '#dce8f6', p = [[0.32, h + 0.5, 0.32, 0, h / 2, 0, t, T.ICE], [0.5, h * 0.3, 0.5, 0, h * 0.14, 0, shade(t, 0.94), T.ICE], [0.8, 0.16, 0.8, 0, 0.06, 0, WHITE, T.SALT]];
    for (let i = 0; i < 4; i++) { const q = i * 1.57 + r(), l = rand(0.9, 1.5, r), y = h * rand(0.55, 0.8, r); p.push([l, 0.13, 0.13, cos(q) * l * 0.45, y + l * 0.2, -sin(q) * l * 0.45, t, T.ICE, { r: [0, q, 0.42] }]); }
    for (let i = 0, y = h, w = rand(2.5, 3.4, r); i < 4; i++, y += rand(0.46, 0.7, r), w *= 0.73) p.push([w, 0.36, w * rand(0.8, 1, r), rand(-0.2, 0.2, r), y, rand(-0.2, 0.2, r), i % 2 ? b : a, T.CRYSTAL, { r: [0, r() * 1.5, 0] }], [w * 0.7, 0.42, w * 0.7, 0, y + 0.04, 0, blend(a, b, 0.5), T.FACET, { r: [0, r() * 1.5, 0] }]);
    for (let i = 0; i < 9; i++) { const q = i * 0.7 + r(), d = rand(0.8, 1.5, r), l = rand(0.25, 0.9, r), x = cos(q) * d, z = sin(q) * d; p.push([0.03, l, 0.03, x, h - 0.12 - l / 2, z, '#ffffff', T.PLAIN, { leaf: true, sway: 1.2, flat: true }], [0.12, 0.2, 0.12, x, h - 0.2 - l, z, b, T.FACET, { leaf: true, sway: 1.2, glow: 0.7 }]); }
    return p;
  },
  /** Een zuil van zout. Ze groeien een duim per eeuw, dus deze staan er al even. */
  zoutzuil: (r) => {
    const p = [], n = 3 + floor(r() * 3);
    for (let i = 0, y = -0.1, w = rand(1, 1.5, r); i < n; i++) { const h = rand(0.5, 1.2, r); p.push([w, h, w * rand(0.82, 1, r), rand(-0.1, 0.1, r), y + h / 2, rand(-0.1, 0.1, r), shade(WHITE, rand(0.9, 1.02, r)), T.SALT, { r: [0, r() * 1.5, 0] }]); y += h * 0.94; w *= rand(0.66, 1.04, r); }
    return p;
  },
  zoutbrok: (r) => { const w = rand(1, 1.7, r), h = rand(0.7, 1.3, r), k = r() * 1.5; return [[w, h, w * 0.85, 0, h / 2 - 0.05, 0, WHITE, T.SALT, { r: [0, k, 0] }], [w * 0.6, h * 0.6, w * 0.7, w * 0.5, h * 0.27, 0.2, shade(WHITE, 0.92), T.SALT, { r: [0, k + 0.5, 0] }], [w * 0.4, h * 0.5, w * 0.4, -w * 0.42, h * 0.2, w * 0.3, '#f2cfe0', T.CRYSTAL, { r: [0.2, k - 0.4, 0.3] }]]; },
  /** Dunne roze plaatjes die in elkaar gegroeid zijn, als een roos. */
  zoutroos: (r) => { const c = pick(['#f4c4d8', '#e4d8f6', '#fff0ee', '#f8d8c8'], r), p = []; for (let i = 0; i < 7; i++) p.push([rand(0.4, 0.85, r), rand(0.3, 0.75, r), 0.07, rand(-0.18, 0.18, r), 0.2, rand(-0.18, 0.18, r), i % 2 ? c : shade(c, 0.9), T.FACET, { r: [rand(-0.7, 0.7, r), r() * 3.1, rand(-0.5, 0.5, r)] }]); return p; },
  /** Riet van glas. Het klinkt als een glas water waar je tegenaan tikt. */
  glasriet: (r) => { const p = [], c = pick(['#ffb8dc', '#a8ecff', '#d8c8ff'], r); for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), d = rand(0.05, 0.45, r), h = rand(0.8, 1.8, r), x = cos(a) * d, z = sin(a) * d; p.push([0.05, h, 0.05, x, h / 2, z, '#d4e8f6', T.ICE, { leaf: true, sway: 0.8 }], [0.1, 0.26, 0.1, x, h, z, c, T.PLAIN, { leaf: true, sway: 0.8, glow: 1 }]); } return p; },
  /** Een scherf van een heel grote spiegel. Niemand weet waar de rest gebleven is. */
  scherf: (r) => { const h = rand(1, 2.2, r), w = rand(0.5, 1, r), q = r() * 3; return [[w, h, 0.08, 0, h * 0.42, 0, '#d8eaf8', T.MIRROR, { r: [rand(-0.2, 0.2, r), q, rand(-0.35, 0.35, r)] }], [w * 0.5, h * 0.6, 0.07, w * 0.6, h * 0.24, 0.2, '#c4dcf0', T.MIRROR, { r: [0.2, q + 0.9, -0.3] }], [0.9, 0.14, 0.8, 0, 0.04, 0, WHITE, T.SALT, { r: [0, q, 0] }]]; },
  /** Een vaas van wit porselein met één roos van glas. Er staat er altijd nog eentje. */
  vaas: (r) => { const [a, b] = pick(TINTS, r); return [[0.42, 0.36, 0.42, 0, 0.3, 0, WHITE, T.MARBLE], [0.3, 0.12, 0.3, 0, 0.06, 0, '#e8bf6a', T.METAL], [0.24, 0.2, 0.24, 0, 0.56, 0, WHITE, T.MARBLE], [0.34, 0.06, 0.34, 0, 0.68, 0, '#e8bf6a', T.METAL], [0.44, 0.08, 0.44, 0, 0.32, 0, a, T.MARBLE], [0.04, 0.4, 0.04, 0.02, 0.86, 0, '#a8e0cc', T.ICE, { r: [0.1, 0, 0.1] }], [0.2, 0.18, 0.2, 0, 1.1, 0.02, b, T.FACET, { r: [0.2, 0.5, 0.1], glow: 0.5 }]]; },
  /** Een dunne paal met een lint en een glazen lamp, om de weg te vinden als alles op alles lijkt. */
  baak: (r) => { const c = pick(TINTS, r); return [[0.14, 2.5, 0.14, 0, 1.2, 0, '#f0e8ee', T.PLANK], [0.5, 0.16, 0.5, 0, 0.1, 0, WHITE, T.SALT], [0.18, 0.1, 0.18, 0, 1.7, 0, c[0], T.CLOTH], [0.05, 0.5, 0.16, 0.12, 1.4, 0, c[0], T.CLOTH, { leaf: true, sway: 1 }], [0.3, 0.36, 0.3, 0, 2.6, 0, c[1], T.FACET, { glow: 1.3 }], [0.4, 0.08, 0.4, 0, 2.82, 0, '#e8bf6a', T.METAL], [0.4, 0.08, 0.4, 0, 2.4, 0, '#e8bf6a', T.METAL]]; },
};
export const GLASSWORK_SOLID = { baak: [0.16, 2.6], glasboom: [0.36, 4], zoutzuil: [0.7, 1.8], zoutbrok: [0.8, 0.95], scherf: [0.34, 1.2] };
