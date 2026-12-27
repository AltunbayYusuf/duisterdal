// Tandwielen van blokken: voor Koperstad, de kerker eronder en alles wat daar draait.
import { T } from './textures.js';
import { shade } from './build.js';

const { cos, max, round, sin, tan, PI } = Math;
/**
 * Een tandwiel rond (x, y, z). R = straal zonder tanden, w = dikte. o: { axis: 'z' (rechtop, kijkt naar je), 'x' (rechtop,
 * van opzij) of 'y' (plat), n = tanden, spokes, turn = begindraai, hub = kleur van de naaf, dicht = zonder gaten, ring = alleen de
 * rand, x, y, z, c }.
 */
export function gear(R, w, color, { axis = 'z', n = max(8, round(R * 5) * 2), spokes = R > 0.7 ? 6 : 4, turn = 0, hub = shade(color, 0.7), dicht = false, ring = false, x = 0, y = 0, z = 0, c, glow } = {}) {
  const parts = [], o = { ...(c !== undefined && { c }), ...(glow && { glow }) };
  // Een blok langs de straal: q = hoek, r = afstand, len = langs de rand, high = langs de straal
  const at = (q, r, len, high, thick, col, tex = T.METAL) => {
    const s = sin(q) * r, k = cos(q) * r;
    if (axis === 'z') parts.push([len, high, thick, x + k, y + s, z, col, tex, { ...o, r: [0, 0, q - PI / 2] }]);
    else if (axis === 'x') parts.push([thick, high, len, x, y + s, z + k, col, tex, { ...o, r: [PI / 2 - q, 0, 0] }]);
    else parts.push([len, thick, high, x + s, y, z + k, col, tex, { ...o, r: [0, q, 0] }]);
  };
  const rim = R * (dicht ? 0.3 : 0.22), mid = R - rim / 2, tooth = max(0.06, R * 0.16), step = (2 * PI) / n;
  for (let i = 0; i < n; i++) {
    const q = turn + i * step;
    at(q, mid, 2 * R * tan(step / 2) * 1.02, rim, w, i % 2 ? color : shade(color, 0.93));
    if (i % 2 === 0) at(q, R + tooth * 0.42, R * step * 0.86, tooth, w * 0.92, shade(color, 1.08));
  }
  if (ring) return parts;
  if (dicht) for (let i = 0; i < 4; i++) at(turn + i * PI / 4, 0, R * 0.6, R * 1.5, w * 0.7, shade(color, 0.86), T.RIVET);
  else for (let i = 0; i < spokes; i++) at(turn + (i / spokes) * 2 * PI, R * 0.44, R * 0.15, R * 0.8, w * 0.56, shade(color, 0.84));
  for (const q of [0, PI / 4]) at(turn + q, 0, R * 0.42, R * 0.42, w * 1.24, hub);
  at(turn, 0, R * 0.17, R * 0.17, w * 1.5, '#e8d8a8');
  return parts;
}
export const RUST = ['#b0683c', '#8a5a40', '#c98a4a', '#7a8a78', '#a8583a'], BRASS = '#d8a24a', COPPER = '#c4744a', VERDI = '#5fa894', IRON = '#5a5f68', IVORY = '#f4ead0';
