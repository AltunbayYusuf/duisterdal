// Varianten van de vaardigheden: per vaardigheid twee andere manieren om haar te gebruiken.
// De namen en teksten staan in data/classes.js, in dezelfde volgorde.
import * as THREE from 'three';
import { angleTo, dist, rand } from '../core/util.js';
import { hurtMob, afflict, blast, chain, meteor } from './combat.js';
import { pool } from './shots.js';
import { view, EYE } from './player.js';
import { summonWolf, summonBear, summonShadows } from './allies.js';
import { projectileModel } from '../gfx/fx.js';
import { around, target, spot, shotAt, smoke, stepBehind } from './aimed.js';

/** Doet iets later, tenzij je intussen dood bent of ergens anders. `repeat` doet dat n keer, telkens `every` tellen later. */
const later = (g, t, fn) => { const at = g.area; g.after(t, () => { if (!g.me.dead && g.area === at) fn(); }); };
const repeat = (g, n, every, fn, wait = 0) => { for (let i = 0; i < n; i++) later(g, wait + i * every, () => fn(i)); };
/** Trekt vijanden naar een punt toe. */
function pull(g, p, r, k = 1) {
  for (const m of around(g, r, p)) {
    if (m.boss) continue;
    const D = Math.max(0, dist(m, p) - 0.8), a = angleTo(m, p), v = Math.min(26, D * 7 * k) / (m.elite ? 1.5 : 1);
    m.kx = Math.sin(a) * v; m.kz = Math.cos(a) * v;
    m.atk = null;
  }
}
const suck = (g, x, y, z, r, color, time = 0.35) => g.fx.ring(x, y, z, 0.4, { from: r, linear: true, color, time, size: 0.2 });

/** Neerkomen na de sprongaanval van de krijger. */
export function leapLand(g, dmg) {
  const { me } = g;
  me.slam = 0.27;
  g.fx.boom(me.x, me.y, me.z, 5, '#ffb05a');
  for (const m of around(g, 5)) { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 5, heavy: true }); afflict(g, m, 'stun', 1.3); }
  g.breakAround(me.x, me.z, 5);
  g.shake(0.6);
  g.sound('boom');
}

export const FORMS = {
  // ---------- Krijger ----------
  wervel: [
    (g, dmg) => repeat(g, 7, 0.36, () => {
      const { me } = g;
      me.spin = 0.45;
      g.fx.ring(me.x, me.y + 0.9, me.z, 4.4, { color: '#cfe4ff', time: 0.3, size: 0.18 });
      for (const m of around(g, 4.4)) hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 0 });
      g.breakAround(me.x, me.z, 4.4);
      g.sound('swing');
    }),
    (g, dmg) => {
      const { me } = g;
      me.spin = 0.45;
      suck(g, me.x, me.y + 0.5, me.z, 10, '#ffb05a');
      pull(g, me, 10);
      g.sound('swing');
      later(g, 0.38, () => {
        me.spin = 0.45;
        g.fx.ring(me.x, me.y + 0.9, me.z, 5, { color: '#ffd9a0', time: 0.3, size: 0.26 });
        for (const m of around(g, 5)) { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 0, heavy: true }); afflict(g, m, 'slow', 3); }
        g.breakAround(me.x, me.z, 5);
        g.sound('heavy');
      });
    },
  ],
  storm: [
    (g, dmg) => {
      const { me } = g, p = spot(g, 15), D = Math.max(1, Math.min(15, dist(p, me))), a = angleTo(me, p);
      me.vy = 8.6; me.grounded = false; me.air = 1; me.glide = false;
      me.rush = { x: Math.sin(a), z: Math.cos(a), t: 1.6, speed: D / 0.9, leap: dmg, hit: new Set() };
      g.sound('roar');
    },
    (g, dmg) => { const f = view({ ...g.me, pitch: 0 }); g.me.rush = { x: f[0], z: f[2], t: 0.55, speed: 21, dmg, fire: dmg * 0.3, hit: new Set() }; g.sound('flame'); },
  ],
  kreet: [
    (g, dmg, r) => {
      g.setBuff('leech', 10, 0.06 + 0.02 * r, 'Bloedkreet');
      g.setBuff('haste', 10, 0.15 + 0.05 * r);
      g.fx.ring(g.me.x, g.me.y + 0.2, g.me.z, 6, { color: '#ff2e4a', time: 0.5, size: 0.3 });
      g.sound('roar');
    },
    (g, dmg, r) => {
      const { me } = g;
      g.setBuff('guard', 6, 0.4, 'Oerbrul');
      g.fx.ring(me.x, me.y + 0.2, me.z, 11, { color: '#ffcf3e', time: 0.6, size: 0.4 });
      for (const m of around(g, 11)) { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 8 }); afflict(g, m, 'stun', 1.4 + 0.15 * r); afflict(g, m, 'curse', 8); }
      g.shake(0.4);
      g.sound('roar');
    },
  ],
  schok: [
    (g, dmg) => {
      g.me.slam = 0.5;
      repeat(g, 4, 0.55, () => {
        const { me } = g;
        g.fx.ring(me.x, me.y + 0.1, me.z, 9, { color: '#e8c890', time: 0.5, size: 0.42 });
        for (let i = 0; i < 6; i++) { const a = rand(0, 6.28), q = rand(1.5, 8); g.particles.burst(me.x + Math.cos(a) * q, me.y + 0.1, me.z + Math.sin(a) * q, { n: 5, color: ['#8a7a62', '#c8b898'], speed: 1.6, up: 4, size: 0.16, life: 0.7, floor: me.y }); }
        for (const m of around(g, 9)) { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 1, heavy: true }); afflict(g, m, 'slow', 2); }
        g.breakAround(me.x, me.z, 9);
        g.shake(0.5);
        g.sound('boom');
      }, 0.22);
    },
    (g, dmg) => {
      const { me } = g, f = view({ ...me, pitch: 0 }), l = Math.hypot(f[0], f[2]), x0 = me.x, z0 = me.z, y0 = me.y, hit = new Set();
      me.slam = 0.5;
      repeat(g, 9, 0.06, (i) => {
        const d = 2 + i * 2, x = x0 + (f[0] / l) * d, z = z0 + (f[2] / l) * d, y = g.area.floor(x, z, y0 + 2);
        if (!g.area.space.sees(x0, y0 + 1.2, z0, x, y + 1.2, z)) return;
        g.fx.boom(x, y, z, 2, '#ff7a2e');
        pool(g, { x, y, z, r: 1.4, time: 4, kind: 'vuur', mine: true, dps: dmg * 0.12 });
        for (const m of around(g, 2.4, { x, y, z })) if (!hit.has(m)) { hit.add(m); hurtMob(g, m, dmg, { kind: 'skill', type: 'fire', area: true, knock: 4, heavy: true }); afflict(g, m, 'stun', 1.2); }
        g.breakAround(x, z, 2.2);
        if (i % 3 === 0) { g.sound('boom', { x, y, z }); g.shake(0.35); }
      }, 0.22);
    },
  ],
  // ---------- Jager ----------
  waaier: [
    (g, dmg, r) => repeat(g, 5 + r, 0.08, () => { shotAt(g, { kind: 'arrow', dmg, speed: 48, gravity: 1.5 }); g.me.kick = 0.9; g.sound('bow'); }),
    (g, dmg, r) => { const n = 4 + r; for (let i = 0; i < n; i++) shotAt(g, { kind: 'arrow', dmg, type: 'ice', speed: 40, pierce: 1, gravity: 1.5, onHit: (m) => afflict(g, m, 'freeze', 1.3) }, (i - (n - 1) / 2) * 0.14); g.me.kick = 1.6; g.sound('bow'); g.sound('ice'); },
  ],
  bom: [
    (g, dmg) => {
      const small = (s) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + rand(0, 1); shotAt(g, { kind: 'bomb', dmg: 0, boomDmg: dmg * 0.55, speed: 1, gravity: 15, boom: 2.4, life: 1.1 }); const b = g.shots[g.shots.length - 1]; Object.assign(b, { x: s.x - s.vx * 0.012, y: s.y + 0.3, z: s.z - s.vz * 0.012, vx: Math.cos(a) * 4.6, vy: 5.5, vz: Math.sin(a) * 4.6 }); } };
      shotAt(g, { kind: 'bomb', dmg: 0, boomDmg: dmg, speed: 34, gravity: 3, boom: 3, onEnd: small });
      g.sound('crossbow');
    },
    (g, dmg) => {
      shotAt(g, { kind: 'bomb', dmg: 0, boomDmg: dmg, type: 'poison', speed: 34, gravity: 3, boom: 3.4, onEnd: (s) => pool(g, { x: s.x, z: s.z, r: 4.4, time: 7, kind: 'gif', mine: true, dps: dmg * 0.36 }) });
      g.sound('crossbow');
    },
  ],
  roedel: [
    (g, dmg, r) => summonWolf(g, dmg, 22 + r * 3, 3),
    (g, dmg, r) => summonBear(g, dmg, 22 + r * 3),
  ],
  regen: [
    (g, dmg) => {
      const p = spot(g, 34);
      g.fx.mark((x, z) => g.area.floor(x, z, p.y + 1.4), { shape: 'circle', ...p, r: 4.2, time: 0.4, stay: 4, color: '#ff7a2e' });
      repeat(g, 10, 0.4, (i) => {
        for (let k = 0; k < 6; k++) { const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * 4; g.fx.fall(p.x + Math.cos(a) * q, p.y, p.z + Math.sin(a) * q); g.particles.burst(p.x + Math.cos(a) * q, p.y + 0.2, p.z + Math.sin(a) * q, { n: 3, color: ['#ff9a2e', '#ffd25a'], speed: 1.2, up: 1.8, size: 0.12, life: 0.6, gravity: -1, glow: 2.2 }); }
        for (const m of around(g, 4.2, p)) { hurtMob(g, m, dmg, { kind: 'skill', type: 'fire', area: true, knock: 0 }); afflict(g, m, 'burn', 4, dmg * 0.7); }
        if (i % 2 === 0) g.sound('flame', p);
      }, 0.35);
    },
    (g, dmg) => repeat(g, 14, 0.36, () => {
      const { me } = g;
      for (let k = 0; k < 8; k++) { const a = rand(0, 6.28), q = 1.6 + Math.sqrt(Math.random()) * 4.2, x = me.x + Math.cos(a) * q, z = me.z + Math.sin(a) * q; g.fx.fall(x, g.area.floor(x, z, me.y + 2), z); }
      for (const m of around(g, 6)) { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 2 }); afflict(g, m, 'slow', 0.8); }
      g.sound('thunk');
    }),
  ],
  // ---------- Magiër ----------
  vuurbal: [
    (g, dmg) => { for (const a of [0, -0.17, 0.17]) shotAt(g, { kind: 'orb', color: '#ffb02e', size: 1.3, dmg: 0, boomDmg: dmg, speed: 29, type: 'fire', boom: 2.4, homing: 0.5 }, a); g.sound('flame'); },
    (g, dmg) => { shotAt(g, { kind: 'orb', color: '#ff5a1f', size: 3.4, r: 0.5, dmg: 0, speed: 8.5, life: 2.8, pierce: 99, type: 'fire', boom: 4, boomDmg: dmg * 2.4, aura: { r: 3.2, every: 0.34, dmg } }); g.sound('flame'); g.sound('cast'); },
  ],
  ijsnova: [
    (g, dmg) => {
      const p = spot(g, 28), r = 5.6;
      g.fx.mark((x, z) => g.area.floor(x, z, p.y + 1.4), { shape: 'circle', ...p, r, time: 0.3, stay: 5, color: '#2f7ab8' });
      repeat(g, 11, 0.5, (i) => {
        g.particles.burst(p.x, p.y + 3.4, p.z, { n: 26, color: ['#dff4ff', '#8fdcff', '#ffffff'], speed: 5, up: -1, size: 0.12, life: 0.9, gravity: 3, spread: r * 0.7 });
        const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * r;
        g.fx.spike(p.x + Math.cos(a) * q, g.area.floor(p.x, p.z, p.y + 1), p.z + Math.sin(a) * q);
        for (const m of around(g, r, p)) { hurtMob(g, m, dmg, { kind: 'skill', type: 'ice', area: true, knock: 0 }); afflict(g, m, i === 10 ? 'freeze' : 'slow', i === 10 ? 1.6 : 1.4); }
        g.sound('ice', p);
      }, 0.3);
    },
    (g, dmg, r) => {
      const { me } = g;
      g.setBuff('guard', 8, 0.35 + 0.03 * r, 'IJsharnas');
      me.frost = { until: g.t + 8, dmg };
      g.fx.ring(me.x, me.y + 0.9, me.z, 2.4, { color: '#8fdcff', time: 0.5, size: 0.3 });
      for (let i = 0; i < 6; i++) g.fx.spike(me.x + Math.cos(i * 1.05) * 1.9, me.y, me.z + Math.sin(i * 1.05) * 1.9);
      for (const m of around(g, 3)) afflict(g, m, 'freeze', 1.4);
      g.sound('ice');
    },
  ],
  bliksem: [
    (g, dmg) => {
      g.setBuff('cloud', 10, 1);
      repeat(g, 12, 0.8, () => {
        const { me } = g, m = around(g, 12).filter((e) => e.awake || dist(e, me) < 6).sort((a, b) => dist(a, me) - dist(b, me))[0];
        if (!m) return;
        chain(g, m, dmg, 1, { start: { x: m.x + rand(-1, 1), y: m.y + (g.dungeon ? 3.4 : 11), z: m.z + rand(-1, 1) } });
        if (!g.dungeon) g.stage.sky.flash = 0.18;
      }, 0.2);
      g.sound('cast');
    },
    (g, dmg) => {
      const { me } = g, f = view(me), o = { x: me.x + f[0] * 0.6, y: me.camY + EYE - 0.2, z: me.z + f[2] * 0.6 };
      let L = 4;
      while (L < 27 && !g.area.space.hit(o.x + f[0] * L, o.y + f[1] * L, o.z + f[2] * L, 0.05)) L += 0.5;
      const end = { x: o.x + f[0] * L, y: o.y + f[1] * L, z: o.z + f[2] * L };
      for (const w of [0.16, 0.08, 0.05]) g.fx.bolt(o, end, w > 0.1 ? '#ffffff' : '#7ac0ff', 0.3, w);
      for (const m of [...g.mobs]) {
        if (m.dead || m.buried) continue;
        const dx = m.x - o.x, dy = m.y + m.h * 0.5 - o.y, dz = m.z - o.z, t = dx * f[0] + dy * f[1] + dz * f[2];
        if (t < 0 || t > L + m.r || Math.hypot(dx - f[0] * t, dz - f[2] * t) > m.r + 0.75 || Math.abs(dy - f[1] * t) > m.h * 0.5 + 0.7) continue;
        hurtMob(g, m, dmg, { kind: 'skill', type: 'shock', area: true, knock: 3 });
        afflict(g, m, 'stun', 0.7);
      }
      me.kick = 1.6;
      g.stage.sky.flash = 0.3;
      g.shake(0.3);
      g.sound('zap');
    },
  ],
  meteoor: [
    (g, dmg) => { const p = spot(g, 34); repeat(g, 9, 0.26, () => { const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * 4.6; meteor(g, p.x + Math.cos(a) * q, p.z + Math.sin(a) * q, 2.7, dmg, 0.7); }); g.sound('cast'); },
    (g, dmg) => {
      const p = spot(g, 30), y = p.y + 1.5, orb = projectileModel('orb', '#8a4aff', 5.5), core = new THREE.Group();
      core.add(orb);
      core.position.set(p.x, y, p.z);
      g.fx.add(core, 2.7, (k) => { orb.scale.setScalar(Math.min(1, k * 5) * (1 + Math.sin(k * 60) * 0.06)); orb.rotation.set(k * 14, k * 19, 0); }, { x: p.x, y, z: p.z, color: '#8a4aff', power: 40, range: 14 });
      repeat(g, 9, 0.28, (i) => {
        suck(g, p.x, p.y + 0.3 + (i % 3) * 0.6, p.z, 8, '#a87aff', 0.5);
        pull(g, p, 8.5, 0.6);
        for (const m of around(g, 4, p)) hurtMob(g, m, dmg * 0.09, { kind: 'skill', type: 'magic', area: true, knock: 0 });
        if (i % 3 === 0) g.sound('portal', p);
      });
      later(g, 2.7, () => { blast(g, p.x, p.y + 0.8, p.z, 6, dmg, 'magic', { knock: 9 }); g.shake(0.7); });
      g.sound('cast');
    },
  ],
  // ---------- Schurk ----------
  messen: [
    (g, dmg) => { for (let i = 0; i < 5; i++) { shotAt(g, { kind: 'knife', dmg, speed: 1, life: 6, pierce: 999, orbit: { a: (i / 5) * Math.PI * 2, r: 2.3, w: 5.2 } }); } g.sound('throw'); },
    (g, dmg) => { for (const a of [0, -0.07, 0.07]) shotAt(g, { kind: 'knife', dmg, speed: 36, life: 1.1, gravity: 1, onHit: (m) => afflict(g, m, 'poison', 9, g.d.power * 0.22) }, a); g.me.kick = 1; g.sound('throw'); },
  ],
  stap: [
    (g, dmg) => {
      const m = target(g, 17), { me } = g, from = { x: me.x, y: me.y, z: me.z };
      if (!m || !stepBehind(g, m)) return false;
      hurtMob(g, m, dmg, { kind: 'skill', crit: true, knock: 0 });
      later(g, 1, () => {
        if (dist(me, from) > 30) return;
        smoke(g);
        Object.assign(me, { x: from.x, y: from.y, camY: from.y, z: from.z, vx: 0, vy: 0, vz: 0, top: from.y });
        me.inv = g.t + 0.6;
        if (!m.dead) g.look(angleTo(me, m) + Math.PI, 0);
        smoke(g);
        g.sound('blink');
      });
    },
    (g, dmg) => {
      const m = target(g, 17);
      if (!m || !stepBehind(g, m)) return false;
      hurtMob(g, m, dmg * (m.hp < m.maxHp * 0.4 ? 1.8 : 1), { kind: 'skill', crit: true, knock: 0 });
      if (m.dead) { g.popup('Doodsteek! Meteen weer klaar', '#c56bff'); return { cd: 0.35, mana: 0 }; }
    },
  ],
  rook: [
    (g, dmg, r) => {
      const { me } = g;
      me.hidden = g.t + 2 + r * 0.25;
      g.nextDouble = 1.8 + 0.15 * r;
      smoke(g, 60);
      pool(g, { x: me.x, z: me.z, r: 5, time: 7, kind: 'gif', mine: true, dps: dmg });
      for (const m of g.mobs) if (!m.boss) { m.awake = false; m.atk = null; m.act = null; }
      g.sound('smoke');
    },
    (g, dmg, r) => {
      const { me } = g;
      g.stage.sky.flash = 0.7;
      g.fx.boom(me.x, me.y + 0.4, me.z, 9, '#fff6c8', { smoke: ['#ffffff', '#fff6c8'] });
      for (const m of around(g, 9)) { afflict(g, m, 'stun', 2 + 0.2 * r); afflict(g, m, 'slow', 4 + 0.2 * r); wakeUp(g, m, dmg); }
      g.setBuff('speed', 7, 0.35);
      g.sound('boom');
    },
  ],
  dans: [
    (g, dmg, r) => summonShadows(g, dmg, 9 + r),
    (g, dmg) => {
      const m = target(g, 20);
      if (!m) return false;
      m.doom = { at: g.t + 5, dmg, sum: 0 };
      g.fx.ring(m.x, m.y + 0.2, m.z, m.r + 1.4, { color: '#c56bff', time: 0.5, size: 0.24, from: m.r + 3, linear: true });
      g.float(m, 'Gemerkt', '#c56bff', 1.1);
      g.sound('blink', m);
    },
  ],
};
/** Een klein tikje, zodat ook slapende vijanden de flitsbom merken. */
const wakeUp = (g, m, dmg) => hurtMob(g, m, dmg, { kind: 'skill', type: 'holy', area: true, knock: 0 });

/** Het doodsmerk van de schurk: alles wat de vijand intussen kreeg, telt mee in de ontploffing. */
export function updateDoom(g, m) {
  const k = m.doom;
  if (!k) return;
  if (Math.random() < 0.3) g.particles.burst(m.x, m.y + m.h + 0.3, m.z, { n: 1, color: '#c56bff', speed: 0.6, up: 0.8, size: 0.14, life: 0.5, gravity: 0, glow: 2.4 });
  if (g.t < k.at && !m.dead) return;
  m.doom = null;
  blast(g, m.x, m.y + m.h * 0.5, m.z, 3.6, k.dmg + k.sum * 0.3, 'magic', { knock: 6 });
}
