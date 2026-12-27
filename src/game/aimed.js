// Richten: wie of wat je voor je hebt, en schieten vanuit de handen. Gedeeld door de vaardigheden en hun varianten.
import { angleTo, angleDiff, dist } from '../core/util.js';
import { fire } from './shots.js';
import { aim, view, EYE } from './player.js';
import { landing } from './steps.js';

export const around = (g, r, at = g.me) => g.mobs.filter((m) => !m.dead && !m.buried && dist(m, at) < r + m.r && Math.abs(m.y - at.y) < 4);

/** Vijand waar je (ongeveer) naar kijkt, of anders de dichtstbijzijnde voor je. */
export function target(g, range) {
  const a = aim(g, range, 0.9);
  if (a.mob) return a.mob;
  const { me } = g, f = me.yaw + Math.PI;
  return g.mobs.filter((m) => !m.dead && !m.buried && dist(m, me) < range && Math.abs(angleDiff(angleTo(me, m), f)) < 0.75 && g.area.space.sees(me.x, me.y + 1.4, me.z, m.x, m.y + m.h * 0.6, m.z)).sort((x, y) => dist(x, me) - dist(y, me))[0];
}
/** Plek op de grond waar je naar kijkt. */
export function spot(g, range) {
  const a = aim(g, range, 0.3), p = a.mob ? { x: a.mob.x, z: a.mob.z } : { x: a.x, z: a.z };
  return { ...p, y: g.area.floor(p.x, p.z, g.me.y + 3) };
}
export const smoke = (g, n = 22) => g.particles.burst(g.me.x, g.me.y + 0.9, g.me.z, { n, color: ['#3a2f4e', '#5a4a72', '#8a7aa0'], speed: 2.6, up: 0.8, size: 0.3, life: 1.1, gravity: -0.3, spread: 0.6 });

/** Schiet vanuit de handen, `a` radialen naast de kijkrichting. */
export function shotAt(g, o, a = 0) {
  const { me } = g, f = view(o.flat ? { ...me, pitch: 0 } : me), t = a ? null : aim(g, 38, 0.12), c = Math.cos(a), s = Math.sin(a);
  const x = me.x + f[0] * 0.5, y = me.camY + EYE - 0.24, z = me.z + f[2] * 0.5;
  return fire(g, { mine: true, skill: true, color: '#ffffff', life: 2.2, ...o, x, y, z, ...(t && t.d > 1.6 ? { to: t } : { dir: [f[0] * c + f[2] * s, f[1], -f[0] * s + f[2] * c] }) });
}

/** Verschijnt achter een vijand en kijkt hem aan. Geeft terug of er plek was. */
export function stepBehind(g, m, calm = false) {
  const { me } = g, y = g.area.floor(m.x, m.z, m.base + 1);
  for (const q of [0, 0.6, -0.6, 1.3, -1.3, Math.PI]) {
    const a = m.yaw + Math.PI + q, x = m.x + Math.sin(a) * (m.r + 1.1), z = m.z + Math.cos(a) * (m.r + 1.1), h = landing(g, x, z, me.r, y), shut = [0.3, 0.55, 0.8, 1].some((t) => g.area.space.hit(m.x + (x - m.x) * t, y + 1, m.z + (z - m.z) * t));
    if (h === null || shut) continue; // niet door een muur of een dicht hek
    smoke(g);
    me.x = x; me.z = z; me.y = me.camY = h;
    me.inv = g.t + 0.4;
    g.look(angleTo(me, m) + Math.PI, 0);
    if (!calm) smoke(g);
    g.sound('blink');
    return true;
  }
  return false;
}
