// Hulp voor de tests: leest de hoofdstukken die uit het grote boek van De Punt omhoog klappen, en lost ze op zoals een speler.
import { angleDiff, angleTo, dist } from '../src/core/util.js';

const { sin, cos, abs, sign, PI } = Math, SLOTS = [-5, 0, 5], CAPS = [[-6.4, 0.6], [0, -4.4], [6.4, 0.6]];
const face = (g, o) => angleTo(g.me, o) + PI;
/** Loopt naar `to`, kijkt naar `look`, en blijft op `near` meter staan. */
const go = (g, to, look = to, near = 1.7) => { const a = angleTo(g.me, to), on = dist(g.me, to) > near; return { mx: on ? sin(a) : 0, mz: on ? cos(a) : 0, yaw: face(g, look) }; };
const press = (g, i) => { if (g.target?.kind === 'list' && g.target.i === i) g.interact(); };

const READ = {
  // Achter het kanon gaan staan, en vuren als de streep oplicht
  storm(g, b, k, S) { if (S.on && !S.load) press(g, 0); return go(g, k.spots[0]); },
  // Bij één zwam wachten tot het licht er is
  zwam(g, b, k, S) { const at = CAPS.map(([u, v]) => k.P(u, v)), i = [0, 1, 2].sort((x, y) => dist(g.me, at[x]) - dist(g.me, at[y]))[0]; if (S.n === i) press(g, i); return go(g, at[i]); },
  // Om hem heen rennen tot je achter hem staat
  koper(g, b, k) {
    const back = b.yaw + PI, off = angleDiff(angleTo(b, g.me), back), a = back + (abs(off) > 0.8 ? off - sign(off) * 0.8 : 0), r = b.r + 1.5;
    if (k.live.has(0)) press(g, 0);
    return go(g, { x: b.x + sin(a) * r, z: b.z + cos(a) * r }, k.live.has(0) ? k.spots[0] : b, 0.3);
  },
  // De goede spiegel volgen met je ogen
  zout(g, b, k, S) { if (!S.open) return go(g, k.P(0, -4), k.P(0, 1), 0.6); const s = S.at[S.good]; press(g, s); return go(g, k.P(SLOTS[s], 0.6)); },
  // Een rondje langs de vier lampen
  wolk(g, b, k, S) { const q = S.lamps.filter((o) => !(o.until > k.page.t)).sort((x, y) => dist(g.me, x) - dist(g.me, y))[0]; return q ? go(g, q, q, 0.8) : {}; },
  // Om de stapel boeken heen
  diep(g, b, k, S) { const a = angleTo(S, g.me) + 0.75, p = { x: S.x + sin(a) * 2.3, z: S.z + cos(a) * 2.3 }; return go(g, p, p, 0); },
};
/** Wat je nu moet doen: de bladzijde lezen, of rustig bij hem in de buurt blijven. */
export const lees = (g, b, k) => (k.page?.S && k.page.t > 0 ? READ[k.page.key](g, b, k, k.page.S) : go(g, k.P(0, -3), b, 1));
