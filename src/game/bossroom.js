// De kamer van een eindbaas vecht mee. Vanaf de tweede fase gebeurt er om de paar tellen iets in de kamer zelf,
// los van wat de baas doet. Alles waarschuwt eerst op de grond, dus wie blijft bewegen, blijft heel.
import { rand } from '../core/util.js';
import { danger, fallingRock, pool } from './shots.js';
import { makeMob } from './mobs.js';
import { find } from '../isles/fights.js';

export const open = (g, x, z) => !g.dungeon || g.dungeon.open(x, z);
/** Een cirkel op de grond: de eerste waar jij naartoe loopt, de rest eromheen. */
export function spots(g, n, far, put) {
  const { me } = g;
  for (let i = 0; i < n; i++) {
    const x = me.x + (i ? rand(-far, far) : me.vx * 0.45), z = me.z + (i ? rand(-far, far) : me.vz * 0.45);
    if (open(g, x, z)) put(x, z, i);
  }
}
export const gone = (m) => () => m.dead || !m.awake;

export const ROOMS = {
  goblinkoning: { say: 'De grot beeft. Kijk uit voor vallende rotsen!', go(g, m, k) {
    spots(g, 2 + k, 6, (x, z, i) => { const time = 1.25 + i * 0.16; danger(g, { shape: 'circle', x, z, r: 2, time, dmg: m.dmg * 0.85, level: m.level, boom: true, color: '#c98a4a', name: 'een vallende rots', cancel: gone(m) }); fallingRock(g, x, g.area.floor(x, z, g.me.y + 2), z, time, 1.5); });
  } },
  spinnenkoningin: { say: 'Er vallen cocons van het plafond!', go(g, m, k) {
    spots(g, 1 + k, 7, (x, z) => danger(g, { shape: 'circle', x, z, r: 1.8, time: 1.3, dmg: m.dmg * 0.55, level: m.level, color: '#e8e4f8', hit: 'slow', name: 'een cocon', cancel: gone(m), fx: (e) => {
      pool(g, { x, z, y: e.y, r: 2, time: 5, kind: 'web' });
      if (g.mobs.filter((n) => n.owner === m && !n.dead).length < 4) helper(g, m, 'spin', x, z, { tiny: true, level: m.level - 3, k: 0.5 });
    } }));
  } },
  moerasmoeder: { say: 'Het gif borrelt op uit de vloer!', go(g, m, k) {
    spots(g, 2 + k, 7, (x, z) => danger(g, { shape: 'circle', x, z, r: 2.3, time: 1.3, dmg: m.dmg * 0.45, level: m.level, color: '#8fe04a', name: 'opborrelend gif', cancel: gone(m), fx: (e) => pool(g, { x, z, y: e.y, r: 2.3, time: 5 + k, kind: 'gif', dps: m.dmg * 0.35, level: m.level, name: 'opborrelend gif' }) }));
  } },
  farao: { say: 'Het zand stroomt door de tombe. Stap uit de banen!', go(g, m, k) {
    const { me } = g, a0 = rand(0, 6.28);
    for (let i = 0; i < 1 + k; i++) { const a = a0 + i * (Math.PI / (1 + k)), L = 26; danger(g, { shape: 'line', x: me.x - Math.sin(a) * L * 0.5, z: me.z - Math.cos(a) * L * 0.5, len: L, w: 2.4, angle: a, time: 1.45 + i * 0.3, dmg: m.dmg * 0.85, level: m.level, color: '#ffd27a', boom: true, name: 'het stromende zand', cancel: gone(m) }); }
  } },
  ijskoningin: { say: 'IJspegels breken los van het plafond!', go(g, m, k) {
    spots(g, 3 + k, 6, (x, z, i) => danger(g, { shape: 'circle', x, z, r: 1.6, time: 1.15 + i * 0.12, dmg: m.dmg * 0.75, level: m.level, hit: 'slow', color: '#8fdcff', name: 'een ijspegel', cancel: gone(m), fx: (e) => { g.fx.spike(e.x, e.y, e.z); g.sound('ice', e); } }));
  } },
  vuurdraak: { say: 'De vloer scheurt open!', go(g, m, k) {
    const { me } = g;
    for (let j = 0; j < k; j++) { const a = rand(0, 6.28), dx = Math.sin(a), dz = Math.cos(a); for (let i = -3; i <= 3; i++) { const x = me.x + dx * i * 2.3, z = me.z + dz * i * 2.3; if (open(g, x, z)) danger(g, { shape: 'circle', x, z, r: 1.35, time: 1.25 + (i + 3) * 0.09, dmg: m.dmg * 0.6, level: m.level, hit: 'burn', color: '#ff7a2e', boom: !(i % 2), name: 'een vuurscheur', cancel: gone(m), fx: i % 2 ? (e) => pool(g, { x, z, y: e.y, r: 1.3, time: 2.5, kind: 'vuur', dps: m.dmg * 0.4, level: m.level, name: 'een vuurscheur' }) : undefined }); } }
  } },
  schaduwkoning: { say: 'De schaduwen sluiten je in. Zoek het gat!', go(g, m, k) {
    // Een kring om je heen met één opening, en daarna het midden
    const { me } = g, x = me.x, z = me.z, gap = rand(0, 6.28);
    for (let i = 0; i < 9; i++) { const a = gap + 0.75 + (i / 8) * (Math.PI * 2 - 1.5), sx = x + Math.sin(a) * 3.7, sz = z + Math.cos(a) * 3.7; if (open(g, sx, sz)) danger(g, { shape: 'circle', x: sx, z: sz, r: 1.45, time: 1.5, dmg: m.dmg * 0.6, level: m.level, color: '#d65cff', name: 'een schaduw', cancel: gone(m) }); }
    danger(g, { shape: 'circle', x, z, r: 2.6, time: 1.75 - k * 0.12, dmg: m.dmg * 1.05, level: m.level, color: '#ff4a6a', boom: true, name: 'de schaduwen', cancel: gone(m) });
  } },
};

/** Zet een helper van de baas neer. k = deel van het leven van een gewone vijand. */
export function helper(g, m, kind, x, z, o = {}) {
  const c = makeMob(g, kind, x, z, { minion: true, awake: true, room: m.room, ...o, level: Math.max(1, o.level ?? m.level - 1) });
  c.owner = m;
  c.maxHp = c.hp = Math.round(c.maxHp * (o.k || 1));
  g.particles.burst(x, c.base + 0.6, z, { n: 16, color: [m.def.model.cloth || '#c56bff', '#ffffff'], speed: 3, up: 2, size: 0.14, life: 0.7, glow: 1.6 });
  return c;
}

/** Bij elke nieuwe fase roept de baas wachters: eerst gewone, in de laatste fase een elite erbij. Met `guard` komt er nog een ander soort mee. */
export function callGuards(g, m) {
  const { guard, minion } = m.def, strong = m.phase > 2 && m.level > 8, n = guard && strong ? 3 : 2;
  for (let i = 0, t = 0; i < n && t < 30; t++) {
    const a = rand(0, 6.28), r = rand(4, 7), x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r;
    if (!g.area.space.free(x, z, 0.7, m.base) || !open(g, x, z)) continue;
    helper(g, m, i && guard ? guard : minion, x, z, { elite: strong && !i, k: strong && !i ? 0.6 : 0.8 });
    i++;
  }
  g.sound('summon', m);
}

/** Loopt elke tel mee in het denken van een eindbaas. */
export function roomTick(g, m, dt) {
  const room = ROOMS[m.kind] || find('ROOMS', m.kind);
  if (!room || m.phase < 2 || g.me.dead) return;
  m.cd.room = (m.cd.room ?? 2.5) - dt;
  if (m.cd.room > 0 || m.beams || m.act?.alone || (['zon', 'golf'].includes(m.last) && m.act)) return;
  if (!m.told) { m.told = true; g.ui.msg(room.say, '#ff9a6a'); }
  room.go(g, m, m.phase - 1);
  m.cd.room = m.phase > 2 ? rand(4, 5.4) : rand(6, 7.8);
}
