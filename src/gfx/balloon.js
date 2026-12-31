// Een luchtballon van blokken: gestreepte banen, onderaan smal. Voor het schip, het ballonveld en alles wat verder wil opstijgen.
import { T } from './textures.js';
import { shade } from './build.js';

const { cos, sin, PI } = Math;
/** Halve breedte op hoogte v, van -1 (onderkant) tot 1 (bovenkant). */
const wide = (v) => (v > -0.2 ? cos((v + 0.2) * 1.18) : cos((v + 0.2) * 1.5) * (1 + (v + 0.2) * 0.12));
/** Onderdelen van een ballon met straal R rond (x, y, z). colors = de banen, om en om. */
export function balloon(x, y, z, R, colors, { rows = 9, n = 12, glow = 0 } = {}) {
  const p = [], h = (R * 2.5) / rows;
  for (let j = 0; j < rows; j++) {
    const v = ((j + 0.5) / rows) * 2 - 1, r = R * Math.max(0.16, wide(v)), py = y + v * R * 1.25, seg = 2 * r * Math.tan(PI / n) * 1.04;
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, c = colors[i % colors.length]; p.push([seg, h * 1.02, R * 0.2, x + sin(a) * (r - R * 0.08), py, z + cos(a) * (r - R * 0.08), j % 2 ? c : shade(c, 0.95), T.CLOTH, { r: [0, a, 0], c: 0, glow }]); }
  }
  p.push([R * 0.62, R * 0.12, R * 0.62, x, y + R * 1.25, z, shade(colors[0], 0.85), T.CLOTH, { c: 0, glow }], [R * 0.44, R * 0.08, R * 0.44, x, y - R * 1.28, z, '#8a6a48', T.PLANK, { c: 0 }]);
  return p;
}
/** Een rieten mand met touwen, die onder een ballon met straal R hangt. y = de bodem van de mand. */
export function basket(x, y, z, w, up, { c = '#b98a4e' } = {}) {
  const h = w / 2, p = [[w, 0.2, w, x, y + 0.1, z, '#8a6236', T.PLANK]];
  for (const k of [-1, 1]) p.push([w, 0.9, 0.14, x, y + 0.6, z + k * h, c, T.THATCH], [0.14, 0.9, w, x + k * h, y + 0.6, z, c, T.THATCH], [w + 0.16, 0.14, 0.22, x, y + 1.08, z + k * h, '#6b4a2e', T.BARK, { c: 0 }], [0.22, 0.14, w + 0.16, x + k * h, y + 1.08, z, '#6b4a2e', T.BARK, { c: 0 }]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push([0.06, up, 0.06, x + a * h * 0.9, y + 1 + up / 2, z + b * h * 0.9, '#d8c49a', T.THATCH, { c: 0 }]);
  return p;
}
