// Wat er in Het Spiegelpaleis staat, hangt en danst. Zelfde vorm als world/furniture.js: gezien vanaf de muur, met x naar
// rechts, y omhoog en z de kamer in. De muur zit op z = -0.75. Hannah heeft alles twee keer laten maken: één keer voor
// haarzelf, en één keer voor Anna, voor als die terugkomt.
import { T } from '../gfx/textures.js';
import { blend, shade } from '../gfx/build.js';
import { pick, rand } from '../core/util.js';

const W = -0.75, GOLD = '#e8bf6a', WHITE = '#fbf3f8', PINK = '#f7a8c8', BLUE = '#9fc4f0', LAMP = '#ffe0f0', GL = '#d8e8f8', { cos, floor, max, min, sin, PI } = Math, abs3 = (i) => Math.abs(i - 3) * 0.05;
/** Alles nog een keer, maar dan ondersteboven aan het plafond. */
const twice = (parts, h) => [...parts, ...parts.map(([w, a, d, x, y, z, c, t, o = {}]) => [w, a, d, x, h - y, z, c, t, o.r ? { ...o, r: [-o.r[0], o.r[1], -o.r[2]] } : o])];
/** Een gouden lijst met een spiegel erin, w breed en h hoog, met het midden op (x, y). */
const framed = (x, y, w, h, z = W + 0.1, tint = GL) => [
  [w, h, 0.06, x, y, z, tint, T.MIRROR, { fit: true, glow: 0.14 }], ...[-1, 1].flatMap((k) => [[0.16, h + 0.3, 0.16, x + k * (w / 2 + 0.06), y, z, GOLD, T.METAL], [w + 0.3, 0.16, 0.16, x, y + k * (h / 2 + 0.06), z, GOLD, T.METAL], ...[-1, 1].map((q) => [0.26, 0.26, 0.2, x + k * (w / 2 + 0.06), y + q * (h / 2 + 0.06), z + 0.01, shade(GOLD, 1.1), T.METAL])]),
];
const tie = (x, y, z, s, c = PINK) => [...[-1, 1].flatMap((k) => [[0.2 * s, 0.16 * s, 0.07 * s, x + k * 0.13 * s, y, z, c, T.CLOTH, { r: [0, 0, k * -0.35] }], [0.08 * s, 0.24 * s, 0.05 * s, x + k * 0.08 * s, y - 0.17 * s, z, shade(c, 0.88), T.CLOTH, { r: [0, 0, k * 0.3] }]]), [0.09 * s, 0.1 * s, 0.1 * s, x, y, z, shade(c, 0.8), T.CLOTH]];
const chair = (x, z, k, c = PINK) => [[0.44, 0.08, 0.44, x, 0.46, z, c, T.CLOTH], [0.44, 0.6, 0.07, x, 0.82, z - k * 0.2, WHITE, T.PLANK], [0.3, 0.36, 0.08, x, 0.84, z - k * 0.19, c, T.CLOTH], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [0.06, 0.44, 0.06, x + a * 0.18, 0.22, z + b * 0.18, GOLD, T.METAL])];
const table = [[1.1, 0.08, 1.1, 0, 0.8, 0, WHITE, T.CLOTH], [0.8, 0.07, 1.3, 0, 0.8, 0, WHITE, T.CLOTH], [1.3, 0.07, 0.8, 0, 0.8, 0, WHITE, T.CLOTH], [0.14, 0.76, 0.14, 0, 0.38, 0, GOLD, T.METAL], [0.6, 0.08, 0.6, 0, 0.05, 0, GOLD, T.METAL]];
/** Een rond kleed met een gouden rand. */
const rug = (R, c, b = GOLD) => [[b, 1, 0.012], [c, 0.9, 0.018], [shade(c, 1.24), 0.56, 0.024], [c, 0.44, 0.03]].flatMap(([k, s, y]) => [0, PI / 6, PI / 3].map((a) => [R * 1.74 * s, 0.016, R * 1.74 * s, 0, y, 0, k, T.CLOTH, { r: [0, a, 0], c: 0 }]));
/** Hetzelfde stuk, maar dan met de muur als vloer. */
const tipped = (parts, y) => parts.map(([w, h, d, a, b, z, c, t, o = {}]) => [w, d, h, a, y - z, W + b, c, t, { ...o, r: [0, 0, o.r?.[1] || 0], c: 0 }]);
const drops = (y, R, n, c) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [0.09, 0.26, 0.09, sin(a) * R, y - 0.13, cos(a) * R, i % 2 ? c : '#ffffff', T.FACET, { r: [0, a, 0], glow: 0.5 }]; });

/** Een paar dat al zestig jaar hetzelfde rondje danst. */
const couple = (a, b) => {
  const one = (z, k, c, dress) => [[0.24, 0.28, 0.24, 0, 1.58, z, blend(c, '#ffffff', 0.5), T.FACET, { glow: 0.3 }], [0.34, 0.5, 0.24, 0, 1.18, z, c, T.FACET, { glow: 0.24 }], ...(dress ? [[0.44, 0.24, 0.4, 0, 0.84, z, c, T.FACET, { glow: 0.24 }], [0.64, 0.3, 0.58, 0, 0.58, z - k * 0.06, c, T.FACET, { glow: 0.24 }], [0.84, 0.32, 0.74, 0, 0.28, z - k * 0.12, blend(c, '#ffffff', 0.3), T.FACET, { glow: 0.24 }], [0.26, 0.14, 0.26, 0, 1.76, z - k * 0.03, c, T.FACET, { glow: 0.3 }]] : [-1, 1].map((q) => [0.14, 0.86, 0.18, q * 0.1, 0.5, z, shade(c, 0.9), T.FACET, { glow: 0.2 }])),
    [0.1, 0.1, 0.5, k * 0.24, 1.3, z + k * 0.22, c, T.FACET, { r: [0, k * 0.2, 0], glow: 0.24 }], [0.5, 0.1, 0.1, k * -0.4, 1.36, z + k * 0.14, c, T.FACET, { r: [0, k * 0.4, k * -0.2], glow: 0.24 }]];
  return [...one(-0.3, 1, a, false), ...one(0.32, -1, b, true)];
};
const COUPLES = [couple('#9fc4f0', '#f7b8d4'), couple('#c0b0f0', '#ffe0a8'), couple('#a8e0cc', '#f0a8b8')];
const PIECES_OF_SKY = [0, 1, 2].map((k) => Array.from({ length: 5 }, (_, i) => { const a = i * 1.26 + k, R = 0.5 + ((i * 7 + k) % 3) * 0.2; return [0.2 + (i % 3) * 0.12, 0.5 + ((i + k) % 3) * 0.24, 0.05, sin(a) * R, (i - 2) * 0.3, cos(a) * R, i % 2 ? GL : ['#f7c8dc', '#c0d8ff', '#e0d0ff'][k], i % 2 ? T.MIRROR : T.FACET, { r: [i * 0.5, a, i * 0.4], glow: 0.3 }]; }));
const HANDS = [[[0.06, 0.6, 0.04, 0, 0.26, 0, '#3a3048']], [[0.09, 0.42, 0.04, 0, 0.17, 0, '#3a3048']]];

export const PIECES = {
  /** Een tafel voor twee. Aan het plafond staat hij nog eens. */
  dubbeltafel: (c) => {
    const p = [...table, ...chair(0, -0.86, 1), ...chair(0, 0.86, -1, BLUE)], mat = rug(1.5, pick(['#c8567e', '#5a78c0'], c.rng));
    for (const [z, k] of [[-0.3, PINK], [0.3, BLUE]]) p.push([0.3, 0.03, 0.3, 0, 0.86, z, '#ffffff', T.MARBLE], [0.22, 0.09, 0.22, 0, 0.91, z, k, T.MARBLE], [0.17, 0.02, 0.17, 0, 0.965, z, '#e8603a', T.PLAIN, { glow: 0.2 }], [0.04, 0.02, 0.26, 0.24, 0.86, z, GOLD, T.METAL]);
    p.push([0.1, 0.24, 0.1, 0, 0.96, 0, LAMP, T.FACET, { glow: 1.2 }]);
    return { parts: [...mat, ...(c.h > 3.9 ? twice(p, c.h) : p)], solid: [[0, 0, 0.7, 1.1]], lights: [[0, 1.5, 0, LAMP, 7, 7]] };
  },
  /** Een spiegel van vloer tot plafond, met kaarsen ernaast. */
  wandspiegel: (c) => {
    const p = [...framed(0, 1.75, 1.1, 2.7), [1.7, 0.24, 0.4, 0, 0.12, W + 0.2, WHITE, T.MARBLE], ...tie(0, 3.36, W + 0.2, 1.7)];
    for (const k of [-1, 1]) p.push([0.08, 0.08, 0.34, k * 0.86, 1.7, W + 0.2, GOLD, T.METAL], [0.22, 0.05, 0.22, k * 0.86, 1.76, W + 0.36, GOLD, T.METAL], [0.09, 0.24, 0.09, k * 0.86, 1.9, W + 0.36, '#ffffff', T.CLOTH], [0.08, 0.14, 0.08, k * 0.86, 2.08, W + 0.36, c.flame, T.PLAIN, { glow: 2 }]);
    return { parts: p, solid: [[0, W + 0.2, 0.84, 0.2, 3]], lights: [[0, 2.2, 0.1, LAMP, 11, 9]] };
  },
  /** De haard waar de soep op staat. Hij is al zestig jaar warm. */
  soephaard: (c) => ({
    parts: [
      ...[-1, 1].flatMap((k) => [[0.36, 1.7, 0.6, k * 0.72, 0.85, W + 0.3, WHITE, T.BLOCK], [0.44, 0.16, 0.68, k * 0.72, 1.62, W + 0.32, GOLD, T.METAL]]), [1.9, 0.3, 0.8, 0, 1.86, W + 0.38, WHITE, T.MARBLE], [1.7, 0.18, 0.7, 0, 0.08, W + 0.36, shade(c.stone, 0.7), T.BLOCK], [1.1, 1.5, 0.1, 0, 0.9, W + 0.06, '#241a26', T.PLAIN],
      [0.9, 0.16, 0.16, 0, 0.24, W + 0.44, '#6a4434', T.LOG, { r: [0, 0.2, 0] }], [0.8, 0.16, 0.16, 0, 0.3, W + 0.3, '#6a4434', T.LOG, { r: [0, -0.3, 0] }], [0.5, 0.36, 0.2, 0, 0.44, W + 0.36, '#ff9a3a', T.LAVA, { glow: 1.6 }],
      [0.04, 0.6, 0.04, 0, 1.4, W + 0.36, '#4a4658', T.METAL], [0.62, 0.36, 0.42, 0, 0.92, W + 0.36, '#4a4658', T.METAL], [0.42, 0.36, 0.62, 0, 0.92, W + 0.36, '#4a4658', T.METAL], [0.5, 0.04, 0.42, 0, 1.11, W + 0.36, '#e8603a', T.PLAIN, { glow: 0.4 }], [0.05, 0.7, 0.05, 0.16, 1.36, W + 0.4, GOLD, T.METAL, { r: [0, 0, -0.3] }],
      ...framed(0, 2.72, 0.9, 0.9), ...tie(-0.7, 2.12, W + 0.5, 0.9), ...tie(0.7, 2.12, W + 0.5, 0.9, BLUE),
    ],
    solid: [[0, W + 0.36, 0.94, 0.4, 2]], lights: [[0, 0.9, 0.3, '#ffb070', 14, 10, 0.7]],
  }),
  /** Een kast vol borden. Van elk zijn er precies twee. */
  servieskast: (c) => {
    const p = [[1.6, 0.9, 0.5, 0, 0.45, W + 0.27, WHITE, T.PLANK], [1.6, 1.8, 0.08, 0, 1.8, W + 0.06, shade(BLUE, 0.94), T.PLANK], [1.76, 0.14, 0.6, 0, 2.74, W + 0.3, GOLD, T.METAL], ...[-0.78, 0.78].map((x) => [0.08, 1.8, 0.42, x, 1.8, W + 0.23, WHITE, T.PLANK]), ...[-0.4, 0.4].map((x) => [0.12, 0.12, 0.06, x * 0.3, 0.5, W + 0.54, GOLD, T.METAL])];
    for (let i = 0; i < 3; i++) { const y = 1 + i * 0.58, k = [PINK, '#ffe0a0', BLUE][(i + floor(c.rng() * 3)) % 3]; p.push([1.5, 0.06, 0.4, 0, y, W + 0.23, WHITE, T.PLANK]); for (const s of [-1, 1]) p.push([0.32, 0.32, 0.05, s * 0.5, y + 0.2, W + 0.16, '#ffffff', T.MARBLE, { r: [-0.14, 0, 0] }], [0.18, 0.18, 0.055, s * 0.5, y + 0.2, W + 0.17, k, T.MARBLE, { r: [-0.14, 0, 0] }], [0.14, 0.18, 0.14, s * 0.2, y + 0.12, W + 0.26, k, T.MARBLE]); }
    return { parts: p, solid: [[0, W + 0.27, 0.8, 0.27, 2.7]] };
  },
  /** Een glazen kroonluchter, zoals een bevroren fontein. */
  luster: (c) => {
    const y = max(2.75, c.h - 2), p = [[0.06, c.h - y, 0.06, 0, (c.h + y) / 2 + 0.2, 0, GOLD, T.METAL], [0.3, 0.3, 0.3, 0, y + 0.44, 0, GOLD, T.METAL, { r: [0, 0.78, 0] }], [0.2, 0.5, 0.2, 0, y, 0, LAMP, T.FACET, { glow: 1.3, r: [0, 0.4, 0] }]];
    for (const [R, v, n, k] of [[0.72, 0.2, 10, PINK], [0.44, 0.02, 7, BLUE], [0.2, -0.16, 4, '#ffffff']]) p.push(...drops(y + v, R, n, k), ...[0, PI / 4, PI / 2, -PI / 4].map((a) => [R * 2, 0.05, 0.06, 0, y + v, 0, GOLD, T.METAL, { r: [0, a, 0] }]));
    return { parts: p, lights: [[0, y, 0, LAMP, 15, 11]] };
  },
  /** Twee dansers van glas. */
  dansers: (c) => ({ parts: [...rug(1.35, pick(['#7a2e58', '#3a4a90'], c.rng)), [0.9, 0.07, 0.9, 0, 0.035, 0, GOLD, T.METAL, { r: [0, 0.2, 0], c: 0 }], [0.9, 0.07, 0.9, 0, 0.035, 0, GOLD, T.METAL, { r: [0, 0.98, 0], c: 0 }]], solid: [[0, 0, 0.6, 1.8]], lights: [[0, 1.3, 0, pick([PINK, BLUE], c.rng), 5, 6]], spin: [{ parts: COUPLES[floor(c.rng() * 3)], x: 0, y: 0.05, z: 0, s: 1, speed: rand(0.5, 0.9, c.rng) * (c.rng() < 0.5 ? 1 : -1), axis: 'y' }] }),
  /** Een vleugel met twee klavieren: ze speelden altijd samen. */
  vleugel: (c) => {
    const p = [[1.7, 0.34, 1.2, 0, 0.94, 0, WHITE, T.PLANK], [1.1, 0.34, 1.6, 0.2, 0.94, 0, WHITE, T.PLANK], [1.5, 0.06, 1, 0, 0.8, 0, GOLD, T.METAL], [0.06, 0.9, 0.06, 0.6, 1.4, -0.2, GOLD, T.METAL, { r: [0, 0, 0.3] }], [1.5, 0.07, 1.1, 0.24, 1.62, 0, WHITE, T.PLANK, { r: [0, 0, 0.5] }], ...[[-0.6, -0.4], [-0.6, 0.4], [0.7, 0]].map(([x, z]) => [0.14, 0.8, 0.14, x, 0.4, z, GOLD, T.METAL])];
    for (let i = 0; i < 9; i++) p.push([0.22, 0.04, 0.09, -0.94, 1.02, -0.44 + i * 0.11, i % 2 ? '#2a2438' : '#ffffff', T.PLAIN]);
    p.push([0.4, 0.08, 0.9, -1.42, 0.46, 0, PINK, T.CLOTH], [0.3, 0.42, 0.7, -1.42, 0.22, 0, WHITE, T.PLANK]);
    return { parts: p, solid: [[0, 0, 0.95, 0.72, 1.3], [-1.42, 0, 0.24, 0.46, 0.6]] };
  },
  /** Een taart van vier verdiepingen. Er ontbreekt precies één stuk. */
  taart: () => {
    const p = [...table.map((q) => { const o = [...q]; o[0] *= 0.8; o[2] *= 0.8; return o; })];
    for (let i = 0; i < 4; i++) { const w = 0.74 - i * 0.17, y = 0.95 + i * 0.22; p.push([w, 0.22, w, 0, y, 0, i % 2 ? '#fff6ee' : PINK, T.CLOTH], [w * 1.05, 0.05, w * 1.05, 0, y + 0.1, 0, '#ffffff', T.SNOW]); for (let k = 0; k < 4; k++) p.push([0.07, 0.07, 0.07, (k < 2 ? -1 : 1) * w * 0.4, y + 0.16, (k % 2 ? -1 : 1) * w * 0.4, '#d8343a', T.SKIN]); }
    p.push(...tie(0, 1.96, 0, 0.9, '#d8343a'));
    return { parts: p, solid: [[0, 0, 0.55, 1.7]] };
  },
  /** Een hoog raam met roze licht erachter. Buiten is het altijd vijf over negen. */
  avondraam: (c) => {
    const y = (c.y || 0) + 2.2, p = [[1.16, 2.3, 0.06, 0, y, W + 0.05, '#ffd0c0', T.WINDOW, { fit: true, glow: 1 }], [0.8, 0.4, 0.06, 0, y + 1.3, W + 0.05, '#ffc0d8', T.WINDOW, { glow: 1 }], ...[-1, 1].map((k) => [0.18, 2.8, 0.2, k * 0.66, y, W + 0.1, WHITE, T.BLOCK]), [1.6, 0.18, 0.34, 0, y - 1.24, W + 0.16, WHITE, T.MARBLE], [1.4, 0.2, 0.24, 0, y + 1.56, W + 0.12, GOLD, T.METAL]];
    for (const k of [-1, 1]) p.push([0.4, 2.7, 0.12, k * 0.84, y + 0.02, W + 0.24, k > 0 ? PINK : BLUE, T.CLOTH], [0.44, 0.1, 0.16, k * 0.82, y - 0.3, W + 0.25, GOLD, T.CLOTH]);
    return { parts: p, lights: [[0, y, 0.5, '#ffc8d0', 10, 9]] };
  },
  /** Portretten: links Anna en rechts Hannah. Of andersom. */
  portretten: (c) => {
    const y = (c.y || 0) + 2.1, p = [];
    for (const k of [-1, 1]) p.push(...framed(k * 0.42, y, 0.56, 0.8, W + 0.08, k > 0 ? '#e8d8f8' : '#d8e8f8'), [0.24, 0.26, 0.05, k * 0.42, y + 0.02, W + 0.14, '#f4d4bc', T.SKIN], [0.3, 0.12, 0.06, k * 0.42, y + 0.18, W + 0.14, '#c8884a', T.FUR], [0.36, 0.24, 0.05, k * 0.42, y - 0.24, W + 0.13, k > 0 ? PINK : BLUE, T.CLOTH], ...tie(k * 0.42, y + 0.28, W + 0.17, 0.7, '#f07aa8'), ...[-1, 1].map((q) => [0.035, 0.05, 0.02, k * 0.42 + q * 0.06, y + 0.02, W + 0.172, '#2a2030']));
    return { parts: p, lights: [[0, y - 0.2, 0.4, LAMP, 5, 6]] };
  },
  /** Een slinger met strikken, van muur tot muur. */
  strikken: (c) => {
    const y = max(2.7, c.h - 0.7), p = [];
    for (let i = -2; i <= 2; i++) p.push([0.44, 0.06, 0.06, i * 0.4, y - (4 - i * i) * 0.05, 0, i % 2 ? PINK : WHITE, T.CLOTH, { r: [0, 0, i * 0.18] }], ...tie(i * 0.4, y - (4 - i * i) * 0.05 - 0.1, 0, 0.9, i % 2 ? BLUE : PINK));
    return { parts: p };
  },
  /** Een stoel en een tafel die aan het plafond staan. Voor wie daar woont, sta jij op je kop. */
  omgekeerd: (c) => ({ parts: twice([...table, ...chair(-0.9, 0, 1, BLUE), [0.3, 0.03, 0.3, 0, 0.86, 0, '#ffffff', T.MARBLE], [0.12, 0.2, 0.12, 0.2, 0.95, 0.1, PINK, T.MARBLE]], c.h).slice(table.length + 7 + 2) }),
  /** Scherven van een andere hemel, die om elkaar heen draaien. */
  zweefscherven: (c) => { const y = max(2.9, c.h * rand(0.5, 0.66, c.rng)), v = rand(0.2, 0.5, c.rng) * (c.rng() < 0.5 ? 1 : -1); return { parts: [], lights: [[0, y, 0, '#c8d8ff', 6, 7]], spin: [{ parts: PIECES_OF_SKY[floor(c.rng() * 3)], x: 0, y, z: 0, s: rand(0.8, 1.2, c.rng), speed: v, axis: 'y' }] }; },
  /** Een scherf die uit de vloer steekt, groter dan jij. */
  vloerscherf: (c) => { const h = rand(1.6, 2.7, c.rng); return { parts: [[0.9, h, 0.1, 0, h * 0.44, 0, GL, T.MIRROR, { r: [0.1, 0, 0.16], glow: 0.14 }], [0.5, h * 0.6, 0.1, 0.5, h * 0.26, 0.14, '#f0d0e4', T.FACET, { r: [-0.16, 0.5, -0.3], glow: 0.4 }], [0.4, h * 0.44, 0.09, -0.46, h * 0.2, 0.1, '#c8dcff', T.FACET, { r: [0.1, -0.4, 0.4], glow: 0.4 }]], solid: [[0, 0, 0.6, h * 0.8]] }; },
  /** Een klok die achteruit loopt. Elke dag is ze weer een dag dichter bij negen jaar. */
  achteruit: (c) => {
    const y = (c.y || 0) + 2.5, p = [[1.3, 1.3, 0.1, 0, y, W + 0.08, GOLD, T.METAL], [1.3, 1.3, 0.1, 0, y, W + 0.08, GOLD, T.METAL, { r: [0, 0, PI / 4] }], [1.1, 1.1, 0.13, 0, y, W + 0.08, WHITE, T.MARBLE, { fit: true, glow: 0.3 }]];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.push([0.06, i % 3 ? 0.1 : 0.18, 0.06, sin(a) * 0.46, y + cos(a) * 0.46, W + 0.13, i % 3 ? '#8a80a8' : '#f07aa8', T.PLAIN, { r: [0, 0, -a] }]); }
    return { parts: p, spin: [{ parts: HANDS[0], x: 0, y, z: W + 0.17, s: 1, speed: 1.1, axis: 'z' }, { parts: HANDS[1], x: 0, y, z: W + 0.19, s: 1, speed: 0.12, axis: 'z' }] };
  },
  /** Twee bedjes. Eén is al heel lang netjes opgemaakt. */
  bedjes: () => {
    const p = [];
    for (const [k, c] of [[-1, BLUE], [1, PINK]]) p.push([0.72, 0.3, 1.5, k * 0.42, 0.2, 0.02, WHITE, T.PLANK], [0.72, 0.9, 0.1, k * 0.42, 0.55, W + 0.06, WHITE, T.PLANK], [0.64, 0.16, 1.4, k * 0.42, 0.42, 0.02, '#ffffff', T.CLOTH], [0.66, 0.12, 0.96, k * 0.42, 0.5, 0.24, c, T.CLOTH, k > 0 ? { r: [0, 0.12, 0.06] } : {}], [0.44, 0.14, 0.26, k * 0.42, 0.54, W + 0.3, '#ffffff', T.CLOTH], ...tie(k * 0.42, 0.96, W + 0.14, 1, c));
    // Hannah slaapt nog altijd met haar pop
    p.push([0.16, 0.16, 0.16, 0.5, 0.66, -0.3, '#f4d4bc', T.SKIN], [0.18, 0.08, 0.18, 0.5, 0.76, -0.3, '#c8884a', T.FUR], [0.14, 0.1, 0.24, 0.5, 0.6, -0.12, '#f07aa8', T.CLOTH]);
    return { parts: p, solid: [[0, 0.02, 0.8, 0.76, 0.7]] };
  },
  /** Een zitbank met twee kussens. Hij is maar aan één kant doorgezeten. */
  bankstel: (c) => {
    const k = pick([PINK, BLUE, '#f0d890'], c.rng), d = shade(k, 0.82), p = [[2, 0.2, 0.74, 0, 0.36, W + 0.44, WHITE, T.PLANK], [1.8, 0.18, 0.66, 0, 0.52, W + 0.46, k, T.CLOTH], [1.8, 0.62, 0.16, 0, 0.9, W + 0.14, k, T.CLOTH], [1.5, 0.16, 0.18, 0, 1.24, W + 0.14, GOLD, T.METAL], [0.5, 0.14, 0.18, 0, 1.36, W + 0.14, GOLD, T.METAL], [0.03, 0.02, 0.6, 0, 0.62, W + 0.46, d, T.CLOTH]];
    for (const s of [-1, 1]) p.push([0.24, 0.44, 0.72, s * 0.98, 0.66, W + 0.44, d, T.CLOTH], [0.3, 0.3, 0.76, s * 1.02, 0.9, W + 0.44, k, T.CLOTH, { r: [0, 0, 0.78] }], ...[0.14, 0.72].map((z) => [0.1, 0.28, 0.1, s * 0.9, 0.14, W + z, GOLD, T.METAL]), [0.4, 0.36, 0.14, s * 0.52, 0.78, W + 0.3, s > 0 ? WHITE : d, T.CLOTH, { r: [-0.24, 0, s * 0.3] }]);
    return { parts: p, solid: [[0, W + 0.44, 1.14, 0.4, 1.3]] };
  },
  /** Een kaptafel met een spiegel in drieën. Je ziet jezelf van alle kanten, behalve van voren. */
  kaptafel: (c) => {
    const p = [[1.3, 0.1, 0.56, 0, 0.8, W + 0.34, WHITE, T.PLANK], [1.2, 0.2, 0.48, 0, 0.66, W + 0.32, BLUE, T.PLANK], ...[-1, 1].flatMap((k) => [[0.09, 0.62, 0.09, k * 0.54, 0.31, W + 0.54, GOLD, T.METAL], [0.09, 0.62, 0.09, k * 0.54, 0.31, W + 0.14, GOLD, T.METAL], [0.1, 0.06, 0.05, k * 0.3, 0.66, W + 0.58, GOLD, T.METAL]]), ...framed(0, 1.5, 0.66, 1.06)];
    for (const k of [-1, 1]) p.push([0.4, 0.92, 0.05, k * 0.6, 1.42, W + 0.2, GL, T.MIRROR, { fit: true, r: [0, k * -0.5, 0], glow: 0.14 }], [0.46, 0.1, 0.09, k * 0.6, 1.92, W + 0.2, GOLD, T.METAL, { r: [0, k * -0.5, 0] }], [0.46, 0.1, 0.09, k * 0.6, 0.94, W + 0.2, GOLD, T.METAL, { r: [0, k * -0.5, 0] }], [0.09, 0.2, 0.09, k * 0.5, 0.95, W + 0.48, '#ffffff', T.CLOTH], [0.08, 0.13, 0.08, k * 0.5, 1.1, W + 0.48, c.flame, T.PLAIN, { glow: 2 }]);
    p.push([0.1, 0.05, 0.3, -0.2, 0.88, W + 0.46, GOLD, T.METAL, { r: [0, 0.5, 0] }], [0.14, 0.16, 0.14, 0.2, 0.93, W + 0.44, PINK, T.FACET, { glow: 0.5 }], [0.46, 0.12, 0.42, 0, 0.5, W + 1.02, PINK, T.CLOTH], ...[-1, 1].map((k) => [0.07, 0.46, 0.3, k * 0.17, 0.23, W + 1.02, GOLD, T.METAL]), ...tie(0, 2.16, W + 0.2, 1.1));
    return { parts: p, solid: [[0, W + 0.36, 0.72, 0.34, 1.9], [0, W + 1.02, 0.26, 0.24, 0.6]], lights: [[0, 1.3, 0.1, LAMP, 8, 7]] };
  },
  /** Een poppenhuis: een huisje met twee kamers, en voor de deur een meisje met een pannetje. Zo groot was het vroeger echt. */
  pophuis: () => {
    const p = [[1.5, 0.08, 1.1, 0, 0.6, 0, WHITE, T.PLANK], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [0.1, 0.58, 0.1, a * 0.62, 0.29, b * 0.42, GOLD, T.METAL]), [1.4, 0.04, 1, 0, 0.66, 0, '#a8d8b0', T.CLOTH], [0.96, 0.62, 0.62, 0, 0.99, -0.12, '#f6e4d0', T.PLAIN]];
    for (const k of [-1, 1]) p.push([0.72, 0.08, 0.84, k * 0.29, 1.49, -0.12, '#c8506a', T.ROOF, { r: [0, 0, k * -0.72] }], [0.2, 0.2, 0.04, k * 0.29, 1.08, 0.2, '#ffd890', T.WINDOW, { fit: true, glow: 1.4 }]);
    p.push([0.94, 0.3, 0.56, 0, 1.4, -0.12, '#f6e4d0', T.PLAIN], [0.17, 0.32, 0.04, 0, 0.84, 0.2, '#8a5a3a', T.PLANK], [0.14, 0.4, 0.14, 0.28, 1.72, -0.2, '#d8b8a8', T.BRICK], [0.18, 0.02, 0.32, 0, 0.69, 0.36, '#e8d8b8', T.SAND]);
    p.push([0.11, 0.13, 0.09, 0.13, 0.76, 0.36, PINK, T.CLOTH], [0.09, 0.09, 0.09, 0.13, 0.87, 0.36, '#f4d4bc', T.SKIN], [0.1, 0.04, 0.1, 0.13, 0.93, 0.36, '#c8884a', T.FUR], [0.1, 0.06, 0.1, 0.24, 0.8, 0.4, '#4a4658', T.METAL]);
    return { parts: p, solid: [[0, 0, 0.78, 0.58, 1.6]], lights: [[0, 1.1, 0.9, '#ffd890', 6, 6]] };
  },
  /** Een gouden harp. De snaren staan achterstevoren gespannen. */
  harp: () => {
    const z = W + 0.5, p = [[0.9, 0.16, 0.5, 0, 0.08, z, WHITE, T.MARBLE], [0.24, 1.9, 0.3, -0.42, 1.06, z, GOLD, T.METAL, { r: [0, 0, 0.06] }], [0.12, 1.86, 0.12, 0.52, 1.02, z, GOLD, T.METAL, { r: [0, 0, 0.18] }], [0.34, 0.34, 0.34, 0.68, 1.98, z, GOLD, T.METAL, { r: [0, 0, 0.78] }]];
    for (const [x, y, a, l] of [[-0.3, 2.02, 0.5, 0.5], [0.08, 2.02, -0.42, 0.52], [0.46, 1.9, -0.1, 0.42]]) p.push([l, 0.16, 0.16, x, y, z, GOLD, T.METAL, { r: [0, 0, a] }]);
    for (let i = 0; i < 7; i++) p.push([0.02, 1.62 - abs3(i), 0.02, -0.28 + i * 0.11, 1.12, z, i % 3 ? '#ffffff' : PINK, T.PLAIN, { r: [0, 0, 0.1], glow: 0.6 }]);
    return { parts: p, solid: [[0, z, 0.6, 0.3, 2]], lights: [[0, 1.4, 0.2, LAMP, 5, 6]] };
  },
  /** Een gedekte tafel die op de muur staat. Wie daar zit, vindt jou raar. */
  aandemuur: (c) => {
    const y = min(3.1, c.h - 1.25), p = tipped([...rug(1.1, '#7a4a9a'), ...table, ...chair(0, -0.8, 1), ...chair(0, 0.8, -1, BLUE), [0.3, 0.03, 0.3, 0, 0.86, -0.26, '#ffffff', T.MARBLE], [0.3, 0.03, 0.3, 0, 0.86, 0.26, '#ffffff', T.MARBLE], [0.12, 0.26, 0.12, 0.2, 0.96, 0, PINK, T.MARBLE], [0.09, 0.2, 0.09, -0.2, 0.94, 0, '#ffffff', T.CLOTH], [0.08, 0.13, 0.08, -0.2, 1.1, 0, c.flame, T.PLAIN, { glow: 2 }]], y);
    return { parts: p, lights: [[-0.2, y, 0.5, LAMP, 9, 8]] };
  },
  /** Een trap met een loper, ondersteboven. Hij is schoon, dus er loopt iemand over. */
  plafondtrap: (c) => {
    const n = min(7, floor((c.h - 2.7) / 0.24)), p = [];
    for (let i = 0; i < n; i++) p.push([1.5, 0.24 * (n - i), 0.42, 0, c.h - 0.12 * (n - i), (i - n / 2) * 0.42, WHITE, T.MARBLE], [0.8, 0.03, 0.44, 0, c.h - 0.24 * (n - i) - 0.015, (i - n / 2) * 0.42, PINK, T.CLOTH], ...[-1, 1].map((k) => [0.06, 0.6, 0.06, k * 0.7, c.h - 0.24 * (n - i) - 0.3, (i - n / 2) * 0.42, GOLD, T.METAL]));
    return { parts: p };
  },
  /** Boven elke lijst in haar kamer: een waaier van glas. */
  kuif: (c) => {
    const y = (c.y || 0) + 0.4, p = [[1.2, 0.2, 0.24, 0, y, W + 0.14, GOLD, T.METAL]];
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.5, h = 1.5 - Math.abs(i - 3) * 0.14; p.push([0.24, h, 0.06, sin(a) * 0.76, y + cos(a) * 0.76, W + 0.12, i % 2 ? PINK : GL, i % 2 ? T.FACET : T.MIRROR, { r: [0, 0, -a], glow: i % 2 ? 0.5 : 0.1 }]); }
    return { parts: p, lights: [[0, y + 0.6, 0.6, LAMP, 5, 7]] };
  },
};

/** Welke stukken bij welke verdieping horen. */
export const SETS = {
  spiegelhal: { loper: true, muur: { wandspiegel: [2, 3], bankstel: [1, 1], servieskast: [1, 1], soephaard: [0, 1], kaptafel: [0, 1] }, vrij: { dubbeltafel: [1, 2] }, los: { taart: [0, 1], pophuis: [0, 1] }, hangt: { portretten: [1, 3], avondraam: [1, 2] }, plafond: { luster: [2, 2] } },
  balzaal: { loper: true, muur: { wandspiegel: [1, 2], bankstel: [1, 2], harp: [0, 1], servieskast: [0, 1] }, vrij: { dansers: [2, 3], vleugel: [0, 1] }, los: { taart: [0, 1] }, hangt: { avondraam: [2, 3], portretten: [0, 1] }, plafond: { luster: [1, 2], strikken: [1, 2] } },
  achter: { loper: true, muur: { bedjes: [0, 1], wandspiegel: [1, 1], kaptafel: [0, 1], soephaard: [0, 1] }, vrij: { vloerscherf: [1, 2], pophuis: [0, 1] }, los: { vloerscherf: [1, 1] }, hangt: { achteruit: [1, 2], aandemuur: [1, 2] }, plafond: { omgekeerd: [1, 2], zweefscherven: [2, 3], plafondtrap: [1, 1] } },
};
export const HALL = { zout: [['kuif', 4.9], ['luster', 'luster', 'zweefscherven', 'zweefscherven']] };
export const ABOVE = { spiegelhal: 'luster', balzaal: 'strikken', achter: 'zweefscherven' };
/** Wat er in een nis in de muur staat. w = een toevalsgetal van 0 tot 1. */
export const NICHES = { zout: (w, candles) => (w < 0.4 ? candles : w < 0.7 ? [[0.44, 0.6, 0.06, 0, 0.4, -0.04, GL, T.MIRROR, { fit: true, glow: 0.16 }], [0.54, 0.08, 0.1, 0, 0.07, 0, GOLD, T.METAL], [0.54, 0.08, 0.1, 0, 0.73, 0, GOLD, T.METAL], ...[-1, 1].map((k) => [0.08, 0.7, 0.1, k * 0.25, 0.4, 0, GOLD, T.METAL])] : [[0.34, 0.1, 0.3, 0, 0.05, 0, GOLD, T.METAL], [0.22, 0.3, 0.2, 0, 0.26, 0, PINK, T.CLOTH], [0.22, 0.22, 0.22, 0, 0.52, 0, '#f4d4bc', T.SKIN], [0.26, 0.1, 0.26, 0, 0.64, 0, '#c8884a', T.FUR], ...tie(0, 0.74, 0.02, 0.8)]) };

export const RELIEFS = {
  /** De grote haard met de gouden soeppan, en daarboven twee meisjes die elkaars hand vasthouden. */
  zout: () => {
    const p = [], y = 0.7;
    // De haard
    for (const k of [-1, 1]) p.push([0.9, 3.2, 0.8, k * 2.2, y + 1.6, W + 0.4, WHITE, T.BLOCK], [1.1, 0.3, 1, k * 2.2, y + 3.1, W + 0.46, GOLD, T.METAL], [1.1, 0.4, 1, k * 2.2, y + 0.2, W + 0.46, GOLD, T.METAL], [0.4, 1.6, 0.1, k * 2.2, y + 1.6, W + 0.82, k > 0 ? PINK : BLUE, T.FACET, { glow: 0.5 }]);
    p.push([5.8, 0.5, 1.1, 0, y + 3.5, W + 0.5, WHITE, T.MARBLE], [5.4, 0.14, 1.16, 0, y + 3.8, W + 0.5, GOLD, T.METAL], [3.5, 3.1, 0.1, 0, y + 1.6, W + 0.06, '#1e1624', T.PLAIN], [3.4, 0.2, 0.9, 0, y + 0.06, W + 0.45, '#6a5a78', T.BLOCK]);
    for (let i = 0; i < 4; i++) p.push([1.9, 0.26, 0.26, 0, y + 0.3 + i * 0.1, W + 0.3 + (i % 2) * 0.3, '#6a4434', T.LOG, { r: [0, i % 2 ? 0.24 : -0.2, 0] }]);
    p.push([1.5, 0.7, 0.4, 0, y + 0.8, W + 0.4, '#ff9a3a', T.LAVA, { glow: 1.6 }], [0.9, 1, 0.3, 0.1, y + 0.9, W + 0.4, '#ffd06a', T.LAVA, { glow: 1.8 }]);
    // De pan, met een lepel erin
    p.push([0.08, 1.2, 0.08, 0, y + 2.9, W + 0.42, '#4a4658', T.METAL], [1.5, 0.9, 0.7, 0, y + 1.86, W + 0.45, GOLD, T.METAL], [1.7, 0.16, 0.86, 0, y + 2.3, W + 0.45, shade(GOLD, 1.15), T.METAL], [1.4, 0.06, 0.6, 0, y + 2.38, W + 0.45, '#e8603a', T.PLAIN, { glow: 0.6 }], [0.12, 1.5, 0.12, 0.4, y + 2.7, W + 0.5, '#c8a070', T.PLANK, { r: [0, 0, -0.35] }]);
    // Twee meisjes, hand in hand
    for (const k of [-1, 1]) {
      const x = k * 0.92, c = k > 0 ? PINK : BLUE, v = y + 4.1;
      p.push([1, 0.5, 0.3, x, v + 0.3, W + 0.22, c, T.FACET, { glow: 0.3 }], [0.7, 0.7, 0.3, x, v + 0.8, W + 0.22, c, T.FACET, { glow: 0.3 }], [0.5, 0.5, 0.3, x, v + 1.3, W + 0.22, c, T.FACET, { glow: 0.3 }], [0.56, 0.56, 0.32, x, v + 1.84, W + 0.23, '#fbe4d8', T.MARBLE], [0.64, 0.24, 0.36, x, v + 2.12, W + 0.23, GOLD, T.METAL], [0.14, 0.6, 0.3, x + k * 0.36, v + 1.8, W + 0.2, GOLD, T.METAL], ...tie(x, v + 2.36, W + 0.36, 2.2, '#f07aa8'));
      p.push([0.62, 0.16, 0.2, k * 0.36, v + 1.16, W + 0.26, '#fbe4d8', T.MARBLE, { r: [0, 0, k * 0.4] }], [0.6, 0.16, 0.2, k * 1.44, v + 1.16, W + 0.26, '#fbe4d8', T.MARBLE, { r: [0, 0, k * -0.7] }]);
      // Sterren van glas eromheen
      for (let i = 0; i < 4; i++) p.push([0.3 - i * 0.03, 0.3 - i * 0.03, 0.08, k * (2.1 + i * 0.5), v + 2.5 - i * 0.55, W + 0.12, i % 2 ? '#ffffff' : '#ffe9a0', T.FACET, { r: [0, 0, 0.78], glow: 1 }]);
    }
    return { parts: p.map((q) => { q[8] = { ...q[8], c: 0 }; return q; }), lights: [[0, y + 1.4, 1, '#ffb070', 26, 15, 1.2], [0, y + 5.6, 1.4, LAMP, 14, 12]] };
  },
};
