// Een schaap de kooi in drijven, zoals een speler dat doet: erachter gaan staan en er rustig naartoe lopen.
import { angleDiff, angleTo, dist } from '../src/core/util.js';

/** step(inp) zet één stap in het spel. Geeft true als het schaap binnen is. */
export function drive(g, s, step, tries = 9000) {
  const { flock } = g.world, { me } = g, [gx, gz] = flock.gate;
  for (let i = 0; i < tries && !s.in; i++) {
    // Achter het schaap staan, met de poort aan de andere kant
    const to = Math.hypot(s.x - gx, s.z - gz) < 2 ? flock : { x: gx, z: gz }, a = angleTo(to, s), back = { x: s.x + Math.sin(a) * 4, z: s.z + Math.cos(a) * 4 };
    const off = dist(me, back), near = dist(me, s) < 5 && off < 2.2;
    let yaw = angleTo(me, near ? s : back);
    // Niet dwars door het schaap heen, maar eromheen
    const side = angleDiff(angleTo(s, back), angleTo(s, me));
    if (!near && dist(me, s) < 7.5 && Math.abs(side) > 0.5) yaw = angleTo(s, me) + (side > 0 ? 1.45 : -1.45);
    const v = near ? 0.55 : 1;
    step({ yaw: yaw + Math.PI, mx: Math.sin(yaw) * v, mz: Math.cos(yaw) * v });
    g.world.eye = me; // in het echt doet de wereld dit zelf, elk beeldje
    flock.tick(1 / 30, g.t);
  }
  return s.in;
}
