// Boven de wolken: wie valt, wordt eruit geniesd. Hier staat ook de worp zelf, want daar gebruiken de windpost, de omgekeerde
// waterval en een windhoos hem ook voor. Je kijkrichting blijft altijd van jou; alleen je lichaam vliegt.
import { clamp, lerp, rand, smooth } from '../core/util.js';
import { WATER } from '../world/terrain.js';

const WHITE = ['#ffffff', '#e4eefc', '#f6fbff'];

/** Gooit je met een boog naar `to`. h = hoeveel meter je boven de rechte lijn uitkomt, late = eerst omhoog en dan pas opzij. */
export function hurl(g, to, { h = 8, time = 1.5, late = 0, done } = {}) {
  const { me } = g;
  if (me.dead || me.hurl) return false;
  if (me.horse) g.dismount();
  Object.assign(me, { glide: false, plunge: false, rush: null, dashT: 0, atk: null, block: false, px: 0, pz: 0, grounded: false, air: 1 });
  me.hurl = { t: 0, time, h, late, done, from: { x: me.x, y: me.y, z: me.z }, to: { x: to.x, y: to.y, z: to.z } };
  return true;
}
/** Eén beeldje van een worp. Over het hoogste punt kun je je vleugels opendoen en zelf verder vliegen. */
export function flyHurl(g, dt, inp) {
  const { me, p } = g, q = me.hurl, { from, to } = q, x0 = me.x, y0 = me.y, z0 = me.z;
  q.t += dt;
  const k = clamp(q.t / q.time, 0, 1), s = q.late ? smooth(q.late, 1, k) : k;
  me.x = lerp(from.x, to.x, s);
  me.z = lerp(from.z, to.z, s);
  me.y = lerp(from.y, to.y, k) + 4 * q.h * k * (1 - k);
  if (dt > 0) { me.vx = (me.x - x0) / dt; me.vy = (me.y - y0) / dt; me.vz = (me.z - z0) / dt; }
  Object.assign(me, { camY: me.y, top: me.y, high: 5, moving: false, grounded: false, air: 1, inv: Math.max(me.inv, g.t + 0.15) });
  if (Math.random() < 0.6) g.particles.burst(me.x, me.y + 0.4, me.z, { n: 2, color: WHITE, speed: 0.6, up: 0.2, size: 0.2, life: 0.7, gravity: 0, spread: 0.4 });
  const free = p.glider && inp.jump && k > 0.45 && k < 0.95;
  if (k < 1 && !free && !me.dead) return;
  me.hurl = null;
  me.soft = true; // je komt zacht neer
  if (free) { me.glide = true; me.gs = clamp(Math.hypot(me.vx, me.vz), 6, 19); me.vy = Math.max(me.vy, -4); g.sound('glide'); return; }
  me.vx *= 0.25; me.vz *= 0.25; me.vy = Math.min(0, me.vy * 0.3);
  q.done?.();
}

/** Onthoudt waar je het laatst stevig stond: op een eiland of een brug, met een beetje grond om je heen. */
export function remember(g) {
  const { me, world } = g;
  if (!me.grounded || g.riding > g.t - 0.2 || me.y < 2) return;
  for (const [a, b] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (world.floor(me.x + a, me.z + b, me.y + 0.7) < me.y - 1.3) return;
  me.perch = { x: me.x, y: me.y, z: me.z, land: world.land.id };
}
/** De wolken kriebelen, en dan: hatsjoe. Je vliegt terug naar waar je het laatst stevig stond. Het kost wat leven, maar nooit alles. */
export function sneeze(g) {
  const { me, world } = g, [hx, hz] = world.land.harbour.step, home = { x: hx, z: hz, y: world.floor(hx, hz) }, to = me.perch?.land === world.land.id ? me.perch : home;
  if (me.dead || me.hurl) return;
  const cost = Math.round(g.d.maxHp * 0.08);
  me.hp = Math.max(1, me.hp - cost);
  g.hurtFlash(0.06);
  g.sound('nies');
  g.shake(0.35);
  g.tally('sneezes');
  g.particles.burst(me.x, WATER + 0.5, me.z, { n: 60, color: WHITE, speed: 8, up: 9, size: 0.5, life: 1.3, spread: 1.4 });
  g.ui.msg(['HATSJOE! De wolken niezen je er weer uit.', 'Hatsjoe! Je kriebelt in de neus van een wolk.', 'Ha... ha... HATSJOE! Daar ga je weer.'][Math.floor(rand(0, 2.99))], '#e4f2ff');
  hurl(g, to, { h: Math.max(7, (to.y - me.y) * 0.5 + 6), time: 2, late: 0.3 });
}

/** Met de Wolkenlopers loop je over een rand gewoon even door. Geeft de vloer waar je nu op staat. */
export function cloudWalk(g, floor, dt) {
  const { me } = g;
  if (me.y <= floor + 0.1) { me.cloudT = 1.5; return floor; }
  if (!me.grounded || !(me.cloudT > 0) || me.vy > 0 || me.glide || me.horse || floor > me.y - 0.62) return floor;
  me.cloudT -= dt;
  if (Math.random() < dt * 30) g.particles.burst(me.x, me.y - 0.1, me.z, { n: 2, color: WHITE, speed: 0.7, up: -0.2, size: 0.26, life: 0.6, gravity: 0, spread: 0.4 });
  return me.y;
}

/** Een vijand die van een eiland af valt, is weg. Zijn buit blijft liggen waar hij het laatst stond. Reuzen en bazen klimmen terug. */
export function lost(g, m, kill, remove) {
  const at = m.brink || m.home;
  g.particles.burst(m.x, WATER + 0.6, m.z, { n: 30, color: WHITE, speed: 5, up: 5, size: 0.4, life: 1, spread: 1 });
  if (m.boss || m.giant) { Object.assign(m, { x: m.home.x, z: m.home.z, base: m.home.y, kx: 0, kz: 0 }); return; }
  if (!(m.struck > g.t - 12)) return remove(g, m);
  g.sound('nies', m);
  g.ui.msg(`${m.name || m.def.name} valt in de wolken.`, '#e4f2ff');
  const { x, z } = m;
  Object.assign(m, { x: at.x, z: at.z, base: at.y ?? m.base, y: at.y ?? m.y, immune: 0 });
  kill(g, m);
  Object.assign(m, { x, z, base: WATER - 4, deadT: 9 });
}
