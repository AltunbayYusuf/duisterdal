// De acht wapenvaardigheden op toets C. De teksten en cijfers staan in data/arms.js.
// Wat langer duurt, zoals een bijl in de lucht of een ballista, staat in g.arms en krijgt elk beeldje een tik.
import * as THREE from 'three';
import { dispose, mesh, sharedGeo } from '../gfx/build.js';
import { glowing } from '../gfx/material.js';
import { itemLook, weaponParts } from '../gfx/gear.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, clamp, dist, rand } from '../core/util.js';
import { hurtMob, afflict, ELEMENT } from './combat.js';
import { fire } from './shots.js';
import { aim, view, EYE } from './player.js';
import { around, shotAt, stepBehind } from './aimed.js';

const Y = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), size = new THREE.Vector3(), mat = new THREE.Matrix4();
const CUBE = [[1, 1, 1, 0, 0, 0, '#ffffff']];

/** Een punt voor je ogen, zoals jij het ziet: r naar rechts, u omhoog en f vooruit. */
function before(g, r, u, f) {
  const { me } = g, v = view(me), s = Math.sin(me.yaw), c = Math.cos(me.yaw), q = Math.sin(me.pitch), w = Math.cos(me.pitch);
  return { x: me.x + v[0] * f + c * r + s * q * u, y: me.camY + EYE + v[1] * f + w * u, z: me.z + v[2] * f - s * r + c * q * u };
}
const hand = (g) => before(g, 0.28, -0.26, 0.7);
/** Kleur van de vaardigheid: die van een betoverd of uniek wapen, anders `c`. */
function tint(g, c) {
  const { d, p } = g, w = p.gear.weapon, l = w && itemLook(w);
  return d.fire ? ELEMENT.fire : d.ice ? ELEMENT.ice : d.poison ? ELEMENT.poison : d.shock ? '#a8c8ff' : l?.glow > 0.3 ? l.color : c;
}
/** Je eigen wapen als los model, met de punt omhoog. */
const copy = (g) => mesh(weaponParts(g.d.kind, itemLook(g.p.gear.weapon)), false);
const pose = (g, id, dur) => { g.me.pose = { id, t: 0, dur }; };
/** Je handen zijn even bezig: geen gewone aanval. */
const hold = (g, time) => { g.me.atk = null; g.me.cd = Math.max(g.me.cd, time); };

function start(g, a) { a.t = 0; a.kind = g.d.kind; g.arms.push(a); }
function end(g, a) { const i = g.arms.indexOf(a); if (i >= 0) g.arms.splice(i, 1); a.stop?.(); }
/** Is je wapen nog onderweg of nog bezig? */
export const busy = (g) => g.arms.some((a) => a.busy);
export function clearArms(g) {
  for (const a of [...g.arms]) end(g, a);
  Object.assign(g.hero, { away: false, charge: null, beam: false, pose: null });
}
export function updateArms(g, dt) {
  const { me } = g;
  if (me.dead) return clearArms(g);
  if (me.pose && (me.pose.t += dt) >= me.pose.dur) me.pose = null;
  for (const a of [...g.arms]) {
    if (!g.arms.includes(a)) continue; // intussen opgeruimd
    if (a.busy && a.kind !== g.d.kind) { end(g, a); me.pose = null; continue; } // je hebt een ander wapen gepakt
    a.t += dt;
    if (a.tick(dt, a)) end(g, a);
  }
}

/** Wat een vliegend ding op plek s raakt, telkens één keer. fn(vijand) geeft true als het ding daar stopt. */
function touch(g, s, r, seen, fn) {
  for (const b of [...(g.dungeon?.breakables || [])]) if (!seen.has(b) && Math.hypot(b.x - s.x, b.z - s.z) < b.r + r * 0.7 && s.y > b.y - r && s.y < b.y + b.h + r) { seen.add(b); g.smash(b); }
  for (const c of [...g.critters]) if (!c.dead && Math.hypot(c.x - s.x, c.z - s.z) < c.r + r && Math.abs(c.y + c.h / 2 - s.y) < c.h / 2 + r) g.hitCritter(c);
  for (const m of [...g.mobs]) {
    if (m.dead || m.buried || m.gone || seen.has(m) || Math.hypot(m.x - s.x, m.z - s.z) > m.r + r || s.y < m.y - r || s.y > m.y + m.h + r) continue;
    seen.add(m);
    if (fn(m)) return true;
  }
  return false;
}
const puff = (g, s, n, color, o = {}) => g.particles.burst(s.x, s.y, s.z, { n, color, speed: 2.6, up: 1.4, size: 0.1, life: 0.5, glow: 1.6, ...o });
/** Mis geworpen: dan mag je sneller nog eens. */
const missed = (g) => { g.cds[4] = Math.min(g.cds[4], 2.5); };

/**
 * Gooit je wapen. Het vliegt tot `range`, een muur of een vijand waar `hit` true voor geeft; daarna beslist `then`.
 * Geeft het lopende ding terug: s is de plek, v de richting, far hoe ver het kwam.
 */
function toss(g, { wait, speed, range, r, pad, hit, wall, fly }) {
  const { me } = g, a = {
    busy: true, seen: new Set(), far: 0, stage: 'heen',
    tick(dt) {
      if (a.t < wait) return false;
      if (!a.s) {
        const t = aim(g, range, pad), f = view(me);
        a.s = hand(g);
        const to = t.d < 1.8 ? { x: a.s.x + f[0], y: a.s.y + f[1], z: a.s.z + f[2] } : t, D = Math.hypot(to.x - a.s.x, to.y - a.s.y, to.z - a.s.z) || 1;
        a.v = [(to.x - a.s.x) / D, (to.y - a.s.y) / D, (to.z - a.s.z) / D];
        a.o = new THREE.Group();
        a.model = copy(g);
        a.o.add(a.model);
        g.stage.scene.add(a.o);
        me.away = true;
        g.sound('throw');
      }
      const { s, v } = a;
      if (a.stage === 'heen') {
        const V = typeof speed === 'function' ? speed(a.far) : speed;
        for (let left = V * dt; left > 0 && a.stage === 'heen'; left -= 0.35) {
          const q = Math.min(0.35, left);
          s.x += v[0] * q; s.y += v[1] * q; s.z += v[2] * q;
          a.far += q;
          if (touch(g, s, r, a.seen, (m) => hit(m, a))) { if (a.stage === 'heen') a.stage = 'terug'; } else if (g.area.space.hit(s.x, s.y, s.z, 0.05)) { s.x -= v[0] * 0.4; s.y -= v[1] * 0.4; s.z -= v[2] * 0.4; a.stage = 'terug'; puff(g, s, 8, ['#d8c8a0', '#ffffff']); g.sound('thunk', s); wall?.(a); } else if (a.far > range) { a.stage = 'terug'; wall?.(a); }
        }
      } else if (a.stage === 'terug') {
        // Terug naar je hand, steeds sneller, dwars door alles heen
        const h = hand(g), D = Math.hypot(h.x - s.x, h.y - s.y, h.z - s.z), V = (a.back = Math.min(48, (a.back || speed.home || 26) + 70 * dt)) * dt;
        if (D <= Math.max(0.5, V) || a.t > 6) { pose(g, 'vang', 0.24); g.sound('vang'); return true; }
        a.v = [(h.x - s.x) / D, (h.y - s.y) / D, (h.z - s.z) / D];
        s.x += a.v[0] * V; s.y += a.v[1] * V; s.z += a.v[2] * V;
      }
      a.o.position.set(s.x, s.y, s.z);
      return fly(a, dt);
    },
    stop() {
      if (a.o) { g.stage.scene.remove(a.o); dispose(a.o); }
      if (a.chain) g.stage.scene.remove(a.chain);
      me.away = false;
      me.cd = Math.min(me.cd, 0.06);
    },
  };
  hold(g, 9);
  start(g, a);
  return a;
}

/** Sikkel van licht: een boog van blokjes met de bolle kant naar +z. */
const SICKLE = Array.from({ length: 15 }, (_, i) => { const k = (i - 7) / 7, a = k * 1.25; return [0.3, 0.07 + 0.05 * (1 - k * k), 0.08 + 0.56 * (1 - k * k), Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55 - 1.3, '#ffffff', T.PLAIN, { r: [0, a, 0] }]; });

export const ARM_DO = {
  // Zwaard: een golf van licht die over de grond vooruit snijdt
  maansikkel(g, dmg) {
    const { me } = g, f = view({ ...me, pitch: 0 }), color = tint(g, '#8fd0ff'), seen = new Set();
    pose(g, 'zwaai', 0.46);
    hold(g, 0.42);
    g.sound('heavy');
    let s = null, far = 0, o, light;
    start(g, {
      tick(dt, a) {
        if (a.t < 0.18) return false;
        if (!s) {
          s = { x: me.x + f[0] * 0.5, y: me.y + 1, z: me.z + f[2] * 0.5 };
          o = new THREE.Group();
          const geo = sharedGeo(SICKLE), core = new THREE.Mesh(geo, glowing('#ffffff', 2.2)), glow = new THREE.Mesh(geo, glowing(color, 2, 0.5));
          core.scale.set(0.96, 0.7, 0.62);
          core.position.z = 0.06;
          glow.scale.set(1.06, 2.4, 1.15);
          o.add(core, glow);
          o.rotation.set(0, Math.atan2(f[0], f[2]), 0.42);
          g.stage.scene.add(o);
          light = g.lights.add({ ...s, color, power: 26, range: 10 });
          g.sound('sikkel');
        }
        for (let left = 27 * dt; left > 0; left -= 0.4) {
          const q = Math.min(0.4, left), x = s.x + f[0] * q, z = s.z + f[2] * q, y = g.area.floor(x, z, s.y + 0.3) + Math.max(0, g.area.water(x, z)) + 1;
          far += q;
          if (far > 18 || y > s.y + 0.95 || g.area.space.hit(x, y + 0.1, z, 0.1)) { puff(g, s, 16, [color, '#ffffff'], { speed: 4, glow: 2.2 }); return true; }
          Object.assign(s, { x, z, y: Math.max(y, s.y - q * 1.1) });
          touch(g, s, 1.35, seen, (m) => { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 4, heavy: true, from: me }); });
        }
        o.position.set(s.x, s.y, s.z);
        o.scale.setScalar(Math.min(1, 0.45 + far * 0.2) * (far > 14 ? 1 - (far - 14) * 0.12 : 1));
        Object.assign(light, s);
        for (const k of [-1, 1]) if (Math.random() < 0.7) puff(g, { x: s.x + f[2] * k * 1.3, y: s.y - k * 0.5, z: s.z - f[0] * k * 1.3 }, 1, [color, '#ffffff'], { speed: 0.5, up: 0.2, gravity: 0, glow: 2 });
        return false;
      },
      stop() { if (!s) return; g.stage.scene.remove(o); g.lights.remove(light); },
    });
  },

  // Bijl: vliegt weg en komt terug
  boemerang(g, dmg) {
    pose(g, 'gooi', 0.36);
    let turn = 0, next = 0;
    const speed = (far) => Math.max(8, 27 * (1 - (far / 17) ** 3)), chop = (m) => { hurtMob(g, m, dmg, { kind: 'skill', area: true, knock: 2.5, heavy: true }); }, home = (a) => { for (const q of a.seen) if (q.rig) a.seen.delete(q); };
    speed.home = 9;
    toss(g, {
      wait: 0.13, speed, range: 15, r: 0.75, pad: 0.4, hit: chop, wall: home,
      fly(a, dt) {
        if (a.stage === 'terug') touch(g, a.s, 0.75, a.seen, chop);
        if (!a.set) { a.set = true; a.model.position.set(0, -0.42, 0); a.wheel = new THREE.Group(); a.wheel.add(a.model); a.o.add(a.wheel); a.model.rotation.y = -Math.PI / 2; }
        a.o.rotation.y = Math.atan2(a.v[0], a.v[2]) + (a.stage === 'terug' ? Math.PI : 0);
        a.o.rotation.z = 0.22;
        a.wheel.rotation.x = turn += 21 * dt * (a.stage === 'terug' ? -1 : 1);
        if ((next -= dt) <= 0) { next = 0.15; g.sound('wiek', a.s); }
        if (Math.random() < 0.6) puff(g, a.s, 1, ['#e8eef6', tint(g, '#ffd9a0')], { speed: 0.6, up: 0.1, gravity: 0, size: 0.08, life: 0.35 });
        return false;
      },
    });
  },

  // Hamer: vangt de bliksem en deelt hem uit
  donderslag(g, dmg) {
    const { me } = g, color = tint(g, '#ffe95a'), sky = g.dungeon ? 3.5 : 15, top = () => before(g, 0.2, 0.5, 0.95);
    pose(g, 'donder', 0.86);
    hold(g, 0.8);
    let step = 0;
    start(g, {
      busy: true,
      tick(dt, a) {
        if (step === 0 && a.t > 0.16) {
          step = 1;
          const b = top();
          g.fx.bolt({ x: b.x + rand(-1.5, 1.5), y: b.y + sky, z: b.z + rand(-1.5, 1.5) }, b, '#cfe4ff', 0.24, 0.12);
          puff(g, b, 18, [color, '#ffffff'], { speed: 3.4, glow: 2.4 });
          g.stage.sky.flash = g.dungeon ? 0 : 0.4;
          g.sound('zap');
        }
        if (step === 1 && a.t < 0.46 && Math.random() < 0.6) { const b = top(); g.fx.bolt(b, { x: b.x + rand(-0.6, 0.6), y: b.y + rand(-0.5, 0.5), z: b.z + rand(-0.6, 0.6) }, color, 0.07, 0.02); }
        if (step === 1 && a.t > 0.5) {
          step = 2;
          g.fx.ring(me.x, me.y + 0.1, me.z, 9, { color, time: 0.5, size: 0.4 });
          g.fx.ring(me.x, me.y + 0.1, me.z, 5, { color: '#cfe4ff', time: 0.35, size: 0.3 });
          g.breakAround(me.x, me.z, 5);
          g.shake(0.65);
          g.sound('donder');
          around(g, 9).sort((x, y) => dist(x, me) - dist(y, me)).slice(0, 12).forEach((m, i) => g.after(0.02 + i * 0.045, () => {
            if (m.dead || m.gone) return;
            g.fx.bolt({ x: m.x + rand(-1, 1), y: m.y + sky, z: m.z + rand(-1, 1) }, { x: m.x, y: m.y + m.h * 0.5, z: m.z }, '#cfe4ff', 0.22, 0.1);
            hurtMob(g, m, dmg, { kind: 'skill', type: 'shock', area: true, knock: 3, heavy: true });
            afflict(g, m, 'stun', 1.2);
            g.sound('zap', m);
          }));
        }
        return a.t > 0.86;
      },
    });
  },

  // Speer: een harpoen aan een ketting
  harpoen(g, dmg) {
    const { me } = g, N = 30;
    pose(g, 'stoot', 0.34);
    toss(g, {
      wait: 0.12, speed: 44, range: 22, r: 0.4, pad: 0.6,
      wall: () => missed(g),
      hit(m, a) {
        hurtMob(g, m, dmg, { kind: 'skill', knock: 0, heavy: true });
        g.sound('ketting', a.s);
        if (m.dead || (m.boss && !m.awake)) return true;
        afflict(g, m, 'stun', 1.3);
        a.prey = m;
        a.stage = 'trek';
        a.pull = 0;
        if (m.boss) { const D = dist(m, me) - m.r - 1.5, q = angleTo(me, m); if (D > 0.5) me.rush = { x: Math.sin(q), z: Math.cos(q), t: D / 21, speed: 21, dmg: 0, hit: { has: () => true } }; }
        return true;
      },
      fly(a, dt) {
        const { s, prey: m } = a;
        if (a.stage === 'trek') {
          const D = dist(m, me) - m.r - 1.3;
          a.pull += dt;
          s.x = m.x; s.y = m.y + m.h * 0.55; s.z = m.z;
          if (m.dead || m.gone || a.pull > 0.9 || (m.boss ? !me.rush : D < 0.15)) { a.stage = 'terug'; if (!m.boss) m.kx = m.kz = 0; } else if (!m.boss) { const q = angleTo(m, me), v = clamp(D * 11, 5, 27) / (m.elite ? 1.25 : 1); m.kx = Math.sin(q) * v; m.kz = Math.cos(q) * v; m.atk = null; }
        }
        // De punt wijst van je weg, en de ketting loopt naar je hand.
        const h = before(g, 0.3, -0.34, 0.8), L = Math.hypot(s.x - h.x, s.y - h.y, s.z - h.z) || 1;
        a.o.quaternion.setFromUnitVectors(Y, dir.set((s.x - h.x) / L, (s.y - h.y) / L, (s.z - h.z) / L));
        a.model.position.y = a.stage === 'trek' ? -1.35 : -0.9;
        if (!a.chain) { a.chain = new THREE.InstancedMesh(sharedGeo(CUBE), glowing('#aeb8c8', 0.75), N); a.chain.frustumCulled = false; g.stage.scene.add(a.chain); }
        const end = Math.max(0, L - (a.stage === 'trek' ? 1.9 : 1.4)), sag = a.stage === 'heen' ? 0.05 : 0.02;
        for (let i = 0; i < N; i++) {
          const k = i / (N - 1), t = k * end, w = Math.min(0.11, (end / N) * 0.7);
          mat.makeRotationFromQuaternion(a.o.quaternion).scale(size.set(i % 2 ? 0.055 : 0.02, w, i % 2 ? 0.02 : 0.055));
          mat.setPosition(h.x + dir.x * t, h.y + dir.y * t - Math.sin(k * Math.PI) * sag * L * 0.2, h.z + dir.z * t);
          a.chain.setMatrixAt(i, mat);
        }
        a.chain.instanceMatrix.needsUpdate = true;
        return false;
      },
    });
  },

  // Dolk: gooien, en meteen achter de vijand staan
  flitsworp(g, dmg) {
    const { me } = g;
    pose(g, 'gooi', 0.26);
    toss(g, {
      wait: 0.07, speed: 48, range: 26, r: 0.3, pad: 0.6,
      wall: () => missed(g),
      hit(m, a) {
        hurtMob(g, m, dmg, { kind: 'skill', knock: 0 });
        if (m.dead || (m.boss && !m.awake) || !stepBehind(g, m, true)) return true;
        me.away = false;
        a.o.visible = false;
        a.stage = 'steek';
        a.prey = m;
        a.n = 0;
        a.next = a.t + 0.05;
        pose(g, 'steken', 0.46);
        return true;
      },
      fly(a) {
        if (a.stage === 'steek') {
          const m = a.prey;
          if (a.t < a.next) return false;
          a.next += 0.12;
          if (!m.dead && !m.gone && dist(m, me) < m.r + 2.8) {
            const y = m.y + m.h * 0.6, q = rand(0, 6.28), w = m.r + 0.5;
            g.fx.bolt({ x: m.x + Math.cos(q) * w, y: y + 0.4, z: m.z + Math.sin(q) * w }, { x: m.x - Math.cos(q) * w, y: y - 0.3, z: m.z - Math.sin(q) * w }, tint(g, '#e8b8ff'), 0.12, 0.05);
            hurtMob(g, m, dmg * 0.75, { kind: 'melee', knock: 0, proc: 0.4, ...(a.n === 2 ? { crit: true } : {}) });
          }
          g.sound('swing');
          return ++a.n >= 3;
        }
        a.model.position.y = -0.3;
        a.o.quaternion.setFromUnitVectors(Y, dir.set(...a.v).multiplyScalar(a.stage === 'terug' ? -1 : 1));
        puff(g, a.s, 1, [tint(g, '#c56bff'), '#ffffff'], { speed: 0.3, up: 0, gravity: 0, size: 0.09, life: 0.3, glow: 2 });
        return false;
      },
    });
  },

  // Boog: opladen en dan één reuzenpijl
  drakenpijl(g, dmg) {
    const { me } = g, color = tint(g, '#ff9a2e'), time = 0.8;
    me.charge = { t: 0, time, color };
    hold(g, time + 0.4);
    g.sound('span');
    start(g, {
      busy: true,
      tick(dt, a) {
        me.charge.t = a.t;
        if (a.t < time) return false;
        const o = before(g, -0.16, -0.34, 1.1), f = view(me);
        let L = 2;
        while (L < 44 && !g.area.space.hit(me.x + f[0] * L, me.camY + EYE + f[1] * L, me.z + f[2] * L, 0.05)) L += 0.5;
        const beam = g.fx.beam(color, 0.26);
        beam.userData.set(o, { x: me.x + f[0] * L, y: me.camY + EYE + f[1] * L, z: me.z + f[2] * L });
        const w = beam.children.map((c) => c.scale.x);
        g.fx.add(beam, 0.32, (k) => beam.children.forEach((c, i) => { c.scale.x = c.scale.z = w[i] * (1 - k); }));
        for (let i = 2; i < L; i += 1.6) puff(g, { x: me.x + f[0] * i, y: me.camY + EYE - 0.1 + f[1] * i, z: me.z + f[2] * i }, 3, [color, '#ffffff'], { speed: 1.8, up: 0.3, gravity: 0, size: 0.13, life: 0.55, glow: 2.2 });
        shotAt(g, { kind: 'draak', color, dmg, speed: 85, r: 0.5, pierce: 999, life: 0.55, heavy: true, knock: 8, onHit: (m, s) => puff(g, s, 10, [color, '#ffffff'], { speed: 5, glow: 2.4 }), onEnd: (s) => g.fx.ring(s.x, s.y - 0.3, s.z, 2, { color, time: 0.3, size: 0.16 }) });
        me.kick = 2.2;
        g.push(me.yaw, 5);
        g.shake(0.4);
        g.sound('reuzenpijl');
        return true;
      },
      stop() { me.charge = null; },
    });
  },

  // Kruisboog: een ballista die vanzelf schiet
  ballista(g, dmg) {
    const { me } = g, f = view({ ...me, pitch: 0 }), { space } = g.area, time = 10;
    for (const a of [...g.arms]) if (a.turret) end(g, a); // hoogstens één tegelijk
    let x = me.x, z = me.z, y = me.y;
    // Liefst schuin links voor je, dan staat ze niet voor je vizier.
    for (const [q, r] of [[1.9, -1.15], [1.9, 1.15], [1.2, -1.2], [1.9, 0], [1, 0]]) { const u = me.x + f[0] * q - f[2] * r, v = me.z + f[2] * q + f[0] * r, h = g.area.floor(u, v, me.y + 0.7); if (space.free(u, v, 0.4, h) && Math.abs(h - me.y) < 1.2 && (!g.dungeon || g.dungeon.open(u, v))) { x = u; z = v; y = h; break; } }
    const o = new THREE.Group(), head = new THREE.Group(), gun = copy(g), wood = '#7a5230', leg = [-0.5, 1.6, 3.7].map((a) => [0.09, 0.95, 0.09, Math.sin(a) * 0.24, 0.42, Math.cos(a) * 0.24, wood, T.BARK, { r: [-Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5] }]);
    o.add(mesh([...leg, [0.2, 0.14, 0.2, 0, 0.86, 0, '#5a6472', T.METAL], [0.12, 0.2, 0.12, 0, 0.96, 0, '#aab4c0', T.METAL]], true), head);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 0.06, -0.3);
    gun.scale.setScalar(1.35);
    head.position.y = 1.08;
    head.rotation.order = 'YXZ';
    head.rotation.y = me.yaw + Math.PI;
    head.add(gun);
    o.position.set(x, y, z);
    g.stage.scene.add(o);
    pose(g, 'zet', 0.5);
    hold(g, 0.35);
    g.sound('opzet');
    puff(g, { x, y: y + 0.1, z }, 12, ['#b8a888', '#8a7a68'], { up: 1, glow: 1, size: 0.14 });
    let next = 0.45, kick = 0, look = 0, prey = null;
    const at = { x, y: y + 1.14, z, r: 0.2, h: 1.4 }, sees = (m) => space.sees(x, at.y, z, m.x, m.y + m.h * 0.6, m.z);
    start(g, {
      turret: true, at,
      tick(dt, a) {
        next -= dt;
        kick = Math.max(0, kick - dt * 6);
        if ((look -= dt) <= 0 || prey?.dead || prey?.gone) {
          look = 0.25;
          prey = g.mobs.filter((m) => !m.dead && !m.buried && !m.gone && (m.awake ? dist(m, at) < 20 : !m.boss && dist(m, at) < 11) && sees(m)).sort((p, q) => q.awake - p.awake || dist(p, at) - dist(q, at))[0] || null;
        }
        if (prey) {
          const D = Math.max(0.6, dist(prey, at)), yaw = angleTo(at, prey), up = Math.atan2(prey.y + prey.h * 0.55 - at.y, D), turn = angleDiff(yaw, head.rotation.y);
          head.rotation.y += clamp(turn, -9 * dt, 9 * dt);
          head.rotation.x += clamp(-up - head.rotation.x, -5 * dt, 5 * dt);
          if (next <= 0 && Math.abs(turn) < 0.22 && a.t > 0.4) {
            next = 0.68;
            kick = 1;
            const q = Math.cos(up) * 0.7;
            fire(g, { mine: true, skill: true, kind: 'bolt', x: x + Math.sin(yaw) * q, y: at.y + Math.sin(up) * 0.7, z: z + Math.cos(yaw) * q, to: { x: prey.x, y: prey.y + prey.h * 0.55, z: prey.z }, speed: 46, dmg, pierce: 1, knock: 1.5, life: 0.8 });
            g.sound('crossbow', at);
          }
        }
        gun.position.z = -0.3 - kick * 0.14;
        const k = Math.min(1, a.t * 6) * Math.min(1, (time - a.t) * 4);
        o.scale.setScalar(Math.max(0.01, k));
        return a.t >= time;
      },
      stop() { g.stage.scene.remove(o); dispose(o); puff(g, { x, y: y + 0.5, z }, 14, [wood, '#b8a888'], { glow: 1, size: 0.14 }); },
    });
  },

  // Staf: een straal die je met je muis stuurt
  toverstraal(g, dmg) {
    const { me } = g, color = tint(g, '#9a7aff'), type = g.d.fire ? 'fire' : g.d.ice ? 'ice' : 'magic', time = 2, o = g.fx.beam(color, 0.42), light = g.lights.add({ x: me.x, y: me.y + 1, z: me.z, color, power: 30, range: 9 });
    me.beam = { color };
    hold(g, time);
    g.stage.scene.add(o);
    g.sound('straal');
    let next = 0.12;
    start(g, {
      busy: true,
      tick(dt, a) {
        const f = view(me), e = { x: me.x, y: me.camY + EYE, z: me.z }, tip = me.tip ? before(g, ...me.tip) : hand(g);
        let L = 1.2;
        while (L < 24 && !g.area.space.hit(e.x + f[0] * L, e.y + f[1] * L, e.z + f[2] * L, 0.05)) L += 0.3;
        const to = { x: e.x + f[0] * L, y: e.y + f[1] * L, z: e.z + f[2] * L };
        o.userData.set(tip, to);
        const k = Math.min(1, a.t * 9) * Math.min(1, (time - a.t) * 7 + 0.05);
        for (const c of o.children) { c.scale.x *= k; c.scale.z *= k; }
        Object.assign(light, { x: to.x - f[0] * 0.6, y: to.y - f[1] * 0.6, z: to.z - f[2] * 0.6 });
        puff(g, { x: to.x - f[0] * 0.2, y: to.y - f[1] * 0.2, z: to.z - f[2] * 0.2 }, 2, [color, '#ffffff'], { speed: 2.4, up: 1, glow: 2.4 });
        if ((next -= dt) <= 0 && a.t < time - 0.05) {
          next += 0.2;
          for (const m of [...g.mobs]) {
            if (m.dead || m.buried || m.gone) continue;
            const dx = m.x - e.x, dy = m.y + m.h * 0.5 - e.y, dz = m.z - e.z, t = dx * f[0] + dy * f[1] + dz * f[2];
            if (t < 0 || t > L + m.r || Math.hypot(dx - f[0] * t, dz - f[2] * t) > m.r + 0.5 || Math.abs(dy - f[1] * t) > m.h * 0.5 + 0.45) continue;
            hurtMob(g, m, dmg, { kind: 'skill', type, area: true, knock: 0.6 });
            if (type === 'fire') afflict(g, m, 'burn', 2, dmg * 0.4); else if (type === 'ice') afflict(g, m, 'slow', 1);
          }
          for (const b of [...(g.dungeon?.breakables || [])]) if (b.type !== 'muur' && Math.hypot(b.x - to.x, b.z - to.z) < b.r + 0.5) g.smash(b);
        }
        return a.t >= time;
      },
      stop() { g.stage.scene.remove(o); g.lights.remove(light); me.beam = false; },
    });
  },
};
