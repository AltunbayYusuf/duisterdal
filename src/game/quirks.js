// Vreemde gewoontes van vijanden, los van hoe ze vechten.
import { angleDiff, angleTo, dist, rand } from '../core/util.js';

/** Een opwindsoldaat loopt af. Dan staat hij even stil met zijn hoofd omlaag, en komt elke klap harder aan. */
function wind(g, m, dt) {
  if (m.slack > g.t) { m.move = 0; return true; }
  if (m.wound) { m.wound = false; g.sound('opwind', m); }
  m.spring = (m.spring ?? rand(5, 9)) - dt;
  if (m.spring > 0 || m.atk) return false;
  m.spring = rand(8, 11);
  m.slack = g.t + 2.4;
  m.wound = true;
  g.sound('afloop', m);
  g.tip('wind', 'Zijn veer is afgelopen! Zolang de sleutel in zijn rug stilstaat, doet hij niets en krijgt hij de helft meer schade.');
  return true;
}
/** Een porseleinen pop beweegt niet zolang je naar haar kijkt. Heel even dan, want iedereen moet eens knipperen. */
function shy(g, m, dt) {
  const { hero, me } = g, D = dist(m, hero), seen = !me.merc && D > m.range + 0.4 && Math.abs(angleDiff(angleTo(hero, m), hero.yaw + Math.PI)) < 0.62 && g.area.space.sees(hero.x, hero.y + 1.5, hero.z, m.x, m.base + 1, m.z);
  if (!seen) { m.stare = Math.max(0, (m.stare || 0) - dt * 2); return false; }
  m.stare = (m.stare || 0) + dt;
  if (m.stare > 2.6) { if (m.stare > 3.3) m.stare = 0; return false; }
  m.move = 0;
  m.atk = null;
  if (D < 12) g.tip('pop', 'Een porseleinen pop. Ze beweegt alleen als je niet naar haar kijkt, of als je knippert.');
  return true;
}
/** True als hij deze tel niets anders mag doen. */
export const quirks = (g, m, dt) => (m.ai.wind && wind(g, m, dt)) || (m.ai.shy && shy(g, m, dt));
