// Wat je al van het eiland ontdekt hebt: een raster van vakken van 24 meter, bewaard als tekst van nullen en enen.
import { SIZE, HALF } from '../world/terrain.js';

const FOG = 24, FN = SIZE / FOG;
/** Onthult alles binnen R vakken; geeft het aantal nieuwe vakken terug. */
export function reveal(p, x, z, R) {
  if (p.fog?.length !== FN * FN) p.fog = '0'.repeat(FN * FN);
  const ci = (x + HALF) / FOG, cj = (z + HALF) / FOG;
  let out = null, n = 0;
  for (let j = Math.floor(cj - R + 0.1); j <= cj + R - 0.1; j++) for (let i = Math.floor(ci - R + 0.1); i <= ci + R - 0.1; i++) {
    if (i < 0 || j < 0 || i >= FN || j >= FN || Math.hypot(i + 0.5 - ci, j + 0.5 - cj) > R) continue;
    if (p.fog[j * FN + i] === '0') { (out ||= [...p.fog])[j * FN + i] = '1'; n++; }
  }
  if (out) p.fog = out.join('');
  return n;
}
/** Onthoudt waar je geweest bent; geeft true als er iets nieuws bij is. */
export const explore = (p, x, z) => reveal(p, x, z, 2.7) > 0;
export const known = (p, x, z) => p.fog?.[Math.floor((z + HALF) / FOG) * FN + Math.floor((x + HALF) / FOG)] === '1';
