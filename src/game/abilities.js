// De zestien vaardigheden: vier per class, op toets 1 tot 4.
import { CLASSES, rankUp } from '../data/classes.js';
import { activeRank } from './rules.js';
import { angleTo, angleDiff, dist, pick, rand } from '../core/util.js';
import { hurtMob, afflict, chain, meteor, freezeAround } from './combat.js';
import { fire } from './shots.js';
import { aim, view, EYE } from './player.js';
import { summonWolf } from './allies.js';

const around = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && dist(m, g.me) < r + m.r && Math.abs(m.y - g.me.y) < 4);

/** Vijand waar je (ongeveer) naar kijkt, of anders de dichtstbijzijnde voor je. */
function target(g, range) {
  const a = aim(g, range, 0.9);
  if (a.mob) return a.mob;
  const { me } = g, f = me.yaw + Math.PI;
  return g.mobs.filter((m) => !m.dead && !m.buried && dist(m, me) < range && Math.abs(angleDiff(angleTo(me, m), f)) < 0.75 && g.area.space.sees(me.x, me.y + 1.4, me.z, m.x, m.y + m.h * 0.6, m.z)).sort((x, y) => dist(x, me) - dist(y, me))[0];
}
/** Plek op de grond waar je naar kijkt. */
function spot(g, range) {
  const a = aim(g, range, 0.3), p = a.mob ? { x: a.mob.x, z: a.mob.z } : { x: a.x, z: a.z };
  return { ...p, y: g.area.floor(p.x, p.z, g.me.y + 3) };
}

// Elke functie krijgt (g, schade, rang) en geeft false als er niets te doen valt.
const DO = {
  // Krijger
  wervel(g, dmg) {
    const { me } = g;
    me.spin = 0.45;
    g.fx.ring(me.x, me.y + 0.9, me.z, 5, { color: '#ffd9a0', time: 0.3, size: 0.24 });
    for (const m of around(g, 5)) hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 6, heavy: true });
    g.breakAround(me.x, me.z, 5);
    g.sound('heavy');
  },
  storm(g, dmg) { const f = view({ ...g.me, pitch: 0 }); g.me.rush = { x: f[0], z: f[2], t: 0.5, speed: 21, dmg, hit: new Set() }; g.sound('roar'); },
  kreet(g, dmg, r) {
    g.setBuff('power', 10, 0.2 + 0.05 * r, 'Strijdkreet');
    g.setBuff('guard', 10, 0.25);
    g.heal(g.d.maxHp * (0.1 + 0.03 * r));
    g.fx.ring(g.me.x, g.me.y + 0.2, g.me.z, 6, { color: '#ff6a4a', time: 0.5, size: 0.3 });
    g.sound('roar');
  },
  schok(g, dmg) {
    const { me } = g;
    me.slam = 0.5;
    g.after(0.22, () => {
      g.fx.boom(me.x, me.y, me.z, 8, '#ffb05a');
      g.fx.ring(me.x, me.y + 0.1, me.z, 8, { color: '#e8c890', time: 0.55, size: 0.5 });
      for (const m of around(g, 8)) { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 5, heavy: true }); afflict(g, m, 'stun', 2); }
      g.breakAround(me.x, me.z, 8);
      g.shake(0.8);
      g.sound('boom');
    });
  },
  // Jager
  waaier(g, dmg, r) { const n = 4 + r, { me } = g; for (let i = 0; i < n; i++) shotAt(g, { kind: 'arrow', dmg, speed: 42, pierce: 1, gravity: 1.5 }, (i - (n - 1) / 2) * 0.13); me.kick = 1.6; g.sound('bow'); },
  bom(g, dmg) { shotAt(g, { kind: 'bomb', dmg: 0, boomDmg: dmg, speed: 34, gravity: 3, boom: 3.8 }); g.sound('crossbow'); },
  roedel(g, dmg, r) { summonWolf(g, dmg, 22 + r * 3); },
  regen(g, dmg) {
    const p = spot(g, 34);
    g.fx.mark((x, z) => g.area.floor(x, z, p.y + 1.4), { shape: 'circle', ...p, r: 4.6, time: 0.4, stay: 4, color: '#9be05a' });
    for (let i = 0; i < 12; i++) g.after(0.35 + i * 0.33, () => {
      for (let k = 0; k < 7; k++) { const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * 4.4; g.fx.fall(p.x + Math.cos(a) * q, p.y, p.z + Math.sin(a) * q); }
      for (const m of [...g.mobs]) if (!m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 4.6 + m.r) hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 0 });
      g.sound('thunk', p);
    });
  },
  // Magiër
  vuurbal(g, dmg) { shotAt(g, { kind: 'orb', color: '#ff7a2e', size: 2, dmg: 0, boomDmg: dmg, speed: 27, type: 'fire', boom: 3.4, homing: 0.25 }); g.sound('flame'); },
  ijsnova(g, dmg, r) { freezeAround(g, 7, 2 + r * 0.25); for (const m of around(g, 7)) { hurtMob(g, m, dmg, { kind: 'skill', type: 'ice', area: true }); if (Math.random() < 0.7) g.fx.spike(m.x, m.base, m.z); } },
  bliksem(g, dmg, r) {
    const m = target(g, 26);
    if (!m) return false;
    const f = view(g.me);
    chain(g, m, dmg, 2 + r, { start: { x: g.me.x + f[0] * 0.8, y: g.me.camY + 1.35, z: g.me.z + f[2] * 0.8 } });
    g.stage.sky.flash = 0.35;
  },
  meteoor(g, dmg) { const p = spot(g, 34); meteor(g, p.x, p.z, 4.8, dmg, 0.95, { burn: 4 }); g.sound('cast'); },
  // Schurk
  messen(g, dmg) { for (let i = 0; i < 14; i++) shotAt(g, { kind: 'knife', dmg, speed: 26, pierce: 1, life: 0.42, flat: true, onHit: (m) => afflict(g, m, 'poison', 5, g.d.power * 0.16) }, (i / 14) * Math.PI * 2); g.sound('throw'); },
  stap(g, dmg) {
    const m = target(g, 17);
    if (!m) return false;
    const { me } = g, y = g.area.floor(m.x, m.z, m.base + 1);
    for (const q of [0, 0.6, -0.6, 1.3, -1.3, Math.PI]) {
      const a = m.yaw + Math.PI + q, x = m.x + Math.sin(a) * (m.r + 1.1), z = m.z + Math.cos(a) * (m.r + 1.1);
      if (!g.area.space.free(x, z, me.r, y) || (g.dungeon && !g.dungeon.open(x, z))) continue;
      smoke(g);
      me.x = x; me.z = z; me.y = me.camY = g.area.floor(x, z, y + 1);
      me.inv = g.t + 0.4;
      g.look(angleTo(me, m) + Math.PI, 0);
      smoke(g);
      g.sound('blink');
      hurtMob(g, m, dmg, { kind: 'skill', crit: true, knock: 0 });
      return true;
    }
    return false;
  },
  rook(g, dmg, r) { g.me.hidden = g.t + 3 + r * 0.4; g.nextDouble = 2.5 + 0.25 * r; smoke(g, 60); for (const m of g.mobs) if (!m.boss) { m.awake = false; m.atk = null; m.act = null; } g.sound('smoke'); },
  dans(g, dmg) { g.me.dance = { n: 10, next: 0, dmg }; g.me.inv = g.t + 1.7; g.sound('blink'); },
};

const smoke = (g, n = 22) => g.particles.burst(g.me.x, g.me.y + 0.9, g.me.z, { n, color: ['#3a2f4e', '#5a4a72', '#8a7aa0'], speed: 2.6, up: 0.8, size: 0.3, life: 1.1, gravity: -0.3, spread: 0.6 });

/** Schiet vanuit de handen, `a` radialen naast de kijkrichting. */
function shotAt(g, o, a = 0) {
  const { me } = g, f = view(o.flat ? { ...me, pitch: 0 } : me), t = a ? null : aim(g, 38, 0.12), c = Math.cos(a), s = Math.sin(a);
  const x = me.x + f[0] * 0.5, y = me.camY + EYE - 0.24, z = me.z + f[2] * 0.5;
  return fire(g, { mine: true, skill: true, color: '#ffffff', life: 2.2, ...o, x, y, z, ...(t && t.d > 1.6 ? { to: t } : { dir: [f[0] * c + f[2] * s, f[1], -f[0] * s + f[2] * c] }) });
}

export function useSkill(g, i) {
  const { me, d, p } = g, s = CLASSES[p.cls].skills[i], r = activeRank(p, s);
  if (me.dead || g.casting || g.locked) return false;
  if (!r) { g.popup(`${s.name} leer je op level ${s.at}`, '#c9c9c9'); return false; }
  if (g.cds[i] > 0) return false;
  if (me.mana < s.mana) { g.popup('Niet genoeg mana', '#7a9aff'); g.sound('nope'); return false; }
  if (me.horse) g.dismount();
  if (DO[s.id](g, d.power * rankUp(s.dmg, r), r) === false) { g.popup('Geen doel in zicht', '#c9c9c9'); return false; }
  me.mana -= s.mana;
  g.cds[i] = g.cdMax[i] = s.cd * d.cdMult;
  me.cast = 0.4;
  if (s.id !== 'rook') me.hidden = 0;
  if (d.powers.has('sand')) { g.fx.ring(me.x, me.y + 0.2, me.z, 4.5, { color: '#ffd27a', time: 0.35, size: 0.3 }); for (const m of around(g, 4.5)) hurtMob(g, m, d.power * 0.7, { kind: 'skill', area: true, knock: 5 }); }
  g.tally('skills');
  return true;
}

export function updateSkills(g, dt) {
  const { me } = g;
  for (let i = 0; i < 4; i++) g.cds[i] = Math.max(0, g.cds[i] - dt);
  if (!me.dance) return;
  const k = me.dance;
  k.next -= dt;
  if (k.next > 0) return;
  k.next = 0.14;
  const m = pick(around(g, 10).filter((e) => g.area.space.sees(me.x, me.y + 1.3, me.z, e.x, e.y + e.h * 0.5, e.z)));
  if (m) {
    const y = m.y + m.h * 0.6, a = rand(0, 6.28), s = m.r + 0.9;
    g.fx.bolt({ x: m.x + Math.cos(a) * s, y: y + rand(-0.4, 0.6), z: m.z + Math.sin(a) * s }, { x: m.x - Math.cos(a) * s, y: y + rand(-0.5, 0.4), z: m.z - Math.sin(a) * s }, '#c56bff', 0.13, 0.05);
    hurtMob(g, m, k.dmg, { kind: 'skill', knock: 0 });
    g.sound('swing', m);
  }
  if (--k.n <= 0) me.dance = null;
}
