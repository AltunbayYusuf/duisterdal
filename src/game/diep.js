// Onder water: in het Verdronken Rijk en in het bad van de keizer. Ademen gaat gewoon door, daar heeft Nonkel Snorkel voor
// gezorgd. Je zakt rustig naar de bodem en met spatie zwem je omhoog. Kijk je omhoog of omlaag en loop je vooruit, dan zwem je daarheen.
import { factor } from '../isles/fights.js';
import { WATER } from '../world/terrain.js';
import { rand } from '../core/util.js';

const { cos, hypot, max, min, sin } = Math, UP = 3.9, DOWN = -2.1, FLOAT = 1.28, BUBBLE = ['#e8ffff', '#bff0ff', '#ffffff'];

/** Hoe hoog het water staat op deze plek, of null als het er droog is. */
export function seaAt(g, x, y, z) {
  if (g.dungeon) return g.dungeon.flood ?? null;
  const w = g.world;
  if (!w.land.deep) return null;
  for (const d of w.domes) if (hypot(x - d.x, y - d.y, z - d.z) < d.r) return null;
  return WATER;
}
/** Zit je hoofd onder water? */
export function under(g) {
  const { hero: h } = g, y = h.y + 1.62, s = seaAt(g, h.x, y, h.z);
  return s !== null && y < s;
}
/** Onderkant van wat er boven je hangt, zodat je niet door een dak omhoog zwemt. */
function lid(g, x, z, y) {
  if (g.dungeon) return g.dungeon.roof(x, z);
  const { space } = g.area;
  let top = 1e9;
  space.near(x, z, 0.3, (c) => { if (c.bottom > y && c.bottom < top && space.inside(c, x, z, 0.2)) top = c.bottom; });
  return top;
}
export function splash(g, x, z, sea, power = 1) {
  g.sound(power > 0.6 ? 'splash' : 'plas', { x, z });
  g.particles.burst(x, sea + 0.1, z, { n: Math.round(26 * power), color: ['#e8f8ff', '#8fd8e8', '#ffffff'], speed: 2.4 + power * 1.6, up: 2.6 + power * 2, size: 0.13, life: 0.7, spread: 0.5 });
  g.world.sea?.userData.ring?.(x, z, 0.9);
}

/** Ben je in het water? Zet me.wet en laat het spatten als je erin of eruit gaat. Geeft terug hoe hoog het water staat. */
export function soak(g) {
  const { me } = g, sea = seaAt(g, me.x, me.y + 1, me.z), wet = sea !== null && me.y + 1 < sea;
  if (wet === !!me.wet) return sea;
  me.wet = wet;
  if (sea === null || Math.abs(me.y + 1 - sea) > 1.5) return sea; // door de deur van een stolp, zonder spat
  splash(g, me.x, me.z, sea, wet ? min(1.4, 0.3 + Math.abs(me.vy) * 0.08) : 0.4);
  if (wet && me.horse) { g.sound('neigh'); g.tip('zeepaard', 'Je paard is een zeepaard geworden. Niemand weet hoe. Hij doet of het heel gewoon is.'); }
  if (wet) { me.glide = me.plunge = false; g.tip('duiken', 'Je bent onder water, en je kunt er gewoon ademen. Spatie ingedrukt houden: omhoog zwemmen. Kijk omlaag of omhoog en loop vooruit om die kant op te zwemmen. Boven tik je op spatie om eruit te springen.'); }
  return sea;
}

/** Omhoog en omlaag onder water, in plaats van springen en vallen. floor = de grond onder je. */
export function dive(g, dt, inp, sea, floor) {
  const { me } = g, y0 = me.y, stuck = me.dead || me.st.root?.until > g.t, k = factor(g, 'swim') * (me.horse ? 1.5 : 1);
  const len = hypot(inp.mx, inp.mz), ahead = len > 0.1 ? -(inp.mx * sin(me.yaw) + inp.mz * cos(me.yaw)) / len : 0, tilt = sin(me.pitch) * ahead;
  me.top = me.y;
  if (me.grounded) {
    // Afzetten: met spatie, of door schuin omhoog te kijken en vooruit te lopen
    if ((inp.jump || inp.glide || tilt > 0.42) && !stuck) { me.vy = 4.6; me.grounded = false; me.air = 1; g.sound('jump'); } else if (floor > me.y - 0.62) { me.y = max(floor, me.y - 9 * dt); me.vy = 0; me.air = 0; return; }
  }
  // Aan de oppervlakte: een tik op spatie en je springt eruit
  if (inp.jump && !stuck && !me.grounded && me.y > sea - FLOAT - 0.4) { me.vy = 9.8 * factor(g, 'jump'); me.y += me.vy * dt; splash(g, me.x, me.z, sea, 0.5); return; }
  let want = DOWN;
  if (!stuck) want = inp.glide ? UP * k : ahead ? (Math.abs(tilt) > 0.12 ? tilt * 5.6 * k : -0.7) : DOWN;
  const col = g.dungeon ? null : g.world.bubbles?.find((b) => hypot(me.x - b.x, me.z - b.z) < b.r);
  if (col && !stuck) { want = 10; if (me.y > sea - 2.2) { me.vy = col.leap ?? 10.5; me.y += me.vy * dt; g.sound('whoosh'); return; } }
  me.vy += (want - me.vy) * min(1, dt * (me.vy < -3 ? 5 : col ? 6 : 3.4));
  me.y += me.vy * dt;
  me.air += dt;
  me.grounded = false;
  if (me.vy > 0) {
    const top = lid(g, me.x, me.z, y0 + 1.3) - 1.85, line = sea - FLOAT;
    if (me.y > top) { me.y = max(y0, top); me.vy = 0; }
    if (me.y > line && y0 < sea - 1.1) {
      me.y = min(me.y, max(y0, line)); // en anders blijf je drijven
      me.vy = min(me.vy, 0.2);
    }
  }
  if (me.y <= floor) { me.y = floor; me.vy = 0; me.grounded = true; me.air = 0; g.particles.burst(me.x, floor + 0.1, me.z, { n: 6, color: ['#d8cca0', '#c8bc94'], speed: 1.1, up: 0.5, size: 0.12, life: 0.9, gravity: 0.4, spread: 0.3 }); }
}

/** Belletjes uit je mond. */
export function breathe(g, dt) {
  const { hero } = g;
  if (!hero.wet || (g.puffAt = (g.puffAt ?? 2) - dt) > 0) return;
  g.puffAt = rand(3, 5.5);
  g.sound('blub');
  const s = sin(hero.yaw), c = cos(hero.yaw);
  g.particles.burst(hero.x - s * 1.3 + c * 0.5, hero.y + 1.05, hero.z - c * 1.3 - s * 0.5, { n: 5, color: BUBBLE, speed: 0.25, up: 1.2, size: 0.035, life: 1.4, gravity: -1.2, spread: 0.1 });
}
