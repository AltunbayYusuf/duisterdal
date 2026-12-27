// Wat je al van een eiland ontdekt hebt: een raster van vakken van 24 meter, bewaard als tekst van nullen en enen.
import { HOME } from '../isles/index.js';
import { MAINLAND } from '../world/layout.js';

const FOG = 24;
const fogOf = (p, land) => (land.id === HOME ? p.fog : p.fogs[land.id]);
/** Hoeveel vakken een eiland breed is. */
export const fogSize = (land) => land.size / FOG;

/** Onthult alles binnen R vakken; geeft het aantal nieuwe vakken terug. */
export function reveal(p, x, z, R, land = MAINLAND) {
  const N = fogSize(land), half = land.size / 2, ci = (x + half) / FOG, cj = (z + half) / FOG;
  let fog = fogOf(p, land), out = null, n = 0;
  if (fog?.length !== N * N) fog = '0'.repeat(N * N);
  for (let j = Math.floor(cj - R + 0.1); j <= cj + R - 0.1; j++) for (let i = Math.floor(ci - R + 0.1); i <= ci + R - 0.1; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N || Math.hypot(i + 0.5 - ci, j + 0.5 - cj) > R) continue;
    if (fog[j * N + i] === '0') { (out ||= [...fog])[j * N + i] = '1'; n++; }
  }
  if (out) { if (land.id === HOME) p.fog = out.join(''); else p.fogs[land.id] = out.join(''); }
  return n;
}
/** Onthoudt waar je geweest bent; geeft true als er iets nieuws bij is. */
export const explore = (p, x, z, land) => reveal(p, x, z, 2.7, land) > 0;
export function known(p, x, z, land = MAINLAND) {
  const half = land.size / 2;
  return fogOf(p, land)?.[Math.floor((z + half) / FOG) * fogSize(land) + Math.floor((x + half) / FOG)] === '1';
}
