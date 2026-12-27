// Tijd die stilstaat. Wie `still` heeft, beweegt niet en slaat niet, en ook zijn schoten en aankondigingen op de grond wachten.
// Jij kunt intussen gewoon doorgaan.
import { dist } from '../core/util.js';

export const still = (g, o) => !!o && o.still > g.t;
/** Zet één vijand stil. Een eindbaas heeft meer tijd in zich en staat maar even stil. */
export function stopTime(g, m, time) {
  if (m.dead || m.gone) return;
  const until = g.t + time * (m.boss ? 0.4 : 1), more = until - Math.max(m.still || 0, g.t);
  if (more <= 0) return;
  m.still = until;
  for (const x of g.timers) if (x.who === m) x.at += more; // wat hij nog van plan was, komt later
}
/** Zet alles stil binnen r meter van o. Geeft terug hoeveel dat er waren. */
export function stopAround(g, o, r, time) {
  let n = 0;
  for (const m of g.mobs) if (!m.dead && !m.buried && dist(m, o) < r + m.r) { stopTime(g, m, time); n++; }
  g.fx.ring(o.x, o.y + 0.15, o.z, r, { color: '#ffd88a', time: 0.45, size: 0.3 });
  return n;
}
