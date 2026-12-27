// De weg vinden in een kerker: om muren en afgronden heen en over de trap.
import { angleTo, dist } from '../core/util.js';

/** Past iemand met straal r op deze plek, ongeveer op hoogte y? Geeft de hoogte van de vloer daar, of null. */
export function landing(g, x, z, r, y, far = 1.6) {
  if (g.dungeon && !g.dungeon.open(x, z)) return null;
  const h = g.area.floor(x, z, y + far);
  return Math.abs(h - y) <= far && g.area.space.free(x, z, r, h) ? h : null;
}

/** Welke kant moet a op om bij goal te komen? Buiten is dat gewoon recht eropaf. */
export function toward(g, a, goal, r = Math.min(0.6, a.r)) {
  const D = g.dungeon;
  if (!D) return angleTo(a, goal);
  if (!(a.leadT > g.t) || a.leadTo !== goal || dist(a, a.lead) < 0.35) {
    a.leadT = g.t + 0.18;
    a.leadTo = goal;
    a.lead = D.paths.lead(a, goal, r, !!a.over);
  }
  return angleTo(a, a.lead);
}
