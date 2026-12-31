// Letters van blokken, vijf bij vijf puntjes groot. Puntjes die naast elkaar liggen, worden samen één blok.
import { T } from './textures.js';

const FONT = {
  A: '01110 10001 11111 10001 10001', B: '11110 10001 11110 10001 11110', C: '01111 10000 10000 10000 01111', D: '11110 10001 10001 10001 11110', E: '11111 10000 11110 10000 11111',
  F: '11111 10000 11110 10000 10000', G: '01111 10000 10011 10001 01111', H: '10001 10001 11111 10001 10001', I: '111 010 010 010 111', J: '00111 00010 00010 10010 01100', K: '10010 10100 11000 10100 10010',
  L: '1000 1000 1000 1000 1111', M: '10001 11011 10101 10001 10001', N: '10001 11001 10101 10011 10001', O: '01110 10001 10001 10001 01110', P: '11110 10001 11110 10000 10000', Q: '01110 10001 10101 10010 01101',
  R: '11110 10001 11110 10010 10001', S: '01111 10000 01110 00001 11110', T: '11111 00100 00100 00100 00100', U: '10001 10001 10001 10001 01110', V: '10001 10001 10001 01010 00100', W: '10001 10001 10101 11011 10001',
  X: '10001 01010 00100 01010 10001', Y: '10001 01010 00100 00100 00100', Z: '11111 00010 00100 01000 11111', '.': '0 0 0 0 1', ',': '00 00 00 01 10', '!': '1 1 1 0 1', '?': '1110 0001 0110 0000 0100', ':': '0 1 0 1 0', ' ': '000 000 000 000 000', 1: '01 11 01 01 01', 2: '1110 0001 0110 1000 1111', 7: '1111 0001 0010 0100 0100',
};
const made = new Map();
/** De blokken van een teken: [x, y, breed, hoog] in puntjes, linksonder is 0,0. */
export function glyph(ch) {
  if (made.has(ch)) return made.get(ch);
  const rows = FONT[ch].split(' ').map((r) => [...r].map(Number)), W = rows[0].length, out = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < W; x++) {
    if (!rows[y][x]) continue;
    let w = 1, h = 1;
    while (x + w < W && rows[y][x + w]) w++;
    while (y + h < 5 && w === 1 && rows[y + h][x] && !rows[y + h][x - 1] && !rows[y + h][x + 1]) h++;
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) rows[b][a] = 0;
    out.push([x, 5 - y - h, w, h]);
  }
  made.set(ch, { w: W, list: out });
  return made.get(ch);
}
/** Alleen de tekens die er zijn, zonder accenten: voor een naam die iemand zelf bedacht heeft. */
export const spell = (str) => [...String(str || '').normalize('NFD').toUpperCase()].filter((c) => FONT[c]).join('').trim();
/** Een woord van blokken, het midden op x, de onderkant op y. size = hoogte van een letter. lying: plat op de grond, te lezen vanaf +z. stack: onder elkaar, zoals op de rug van een boek. */
export function letters(str, { size = 1, depth = 0.2, color = '#1c1a2c', x = 0, y = 0, z = 0, tex = T.PLAIN, lying = false, stack = false, o = { c: 0 } } = {}) {
  const u = size / 5, all = [...str].map(glyph), W = all.reduce((n, g) => n + g.w + 1, -1), out = [];
  let at = -W / 2, down = 0;
  for (const g of all) {
    const x0 = stack ? -g.w / 2 : at, y0 = stack ? -down : 0;
    for (const [a, b, w, h] of g.list) {
      const cx = x + (x0 + a + w / 2) * u, cy = (y0 + b + h / 2) * u;
      out.push(lying ? [w * u, depth, h * u, cx, y, z - cy + size / 2, color, tex, o] : [w * u, h * u, depth, cx, y + cy, z, color, tex, o]);
    }
    at += g.w + 1;
    down += 6.4;
  }
  return out;
}
