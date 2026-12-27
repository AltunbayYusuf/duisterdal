// De hoed van een reuzenzwam: voor de bossen van Zwamwoud, de bouwwerken daar en alles wat eronder ligt.
import { T } from './textures.js';
import { blend, shade } from './build.js';
import { rand } from '../core/util.js';

export const HOODS = ['#8a4ac8', '#2f9ea6', '#d0466c', '#de8a3c', '#5a68dc'];
/** De hoed van een reuzenzwam: drie lagen, lichte stippen en gloeiende lamellen eronder. */
export function hood(x, y, z, w, c, gill, r, o = {}) {
  const p = [[w * 0.9, 0.09, w * 0.9, x, y - 0.24, z, gill, T.GILL, { fit: true, glow: 0.7, c: 0 }], [w, 0.44, w * 0.74, x, y, z, c, T.CAP, o], [w * 0.74, 0.44, w, x, y, z, c, T.CAP, o], [w * 0.89, 0.43, w * 0.89, x, y, z, shade(c, 0.96), T.CAP, o]];
  p.push([w * 0.76, 0.42, w * 0.6, x, y + 0.4, z, blend(c, '#ffffff', 0.05), T.CAP, o], [w * 0.6, 0.42, w * 0.76, x, y + 0.4, z, blend(c, '#ffffff', 0.05), T.CAP, o], [w * 0.44, 0.34, w * 0.44, x, y + 0.74, z, blend(c, '#ffffff', 0.12), T.CAP, o]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * 0.5, top = i % 3, d = [0.42, 0.3, 0.12][top] * w, s = w * rand(0.05, 0.1, r);
    p.push([s, 0.06, s, x + Math.cos(a) * d, y + [0.23, 0.62, 0.92][top], z + Math.sin(a) * d, '#fff2dc', T.PLAIN, { glow: 0.35, c: 0 }]);
  }
  return p;
}
