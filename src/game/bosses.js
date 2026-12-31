// Eindbazen en reuzen: achtervolgen, uithalen en bijzondere aanvallen met een waarschuwing vooraf.
import { angleDiff, angleTo, clamp, dist, pick, rand } from '../core/util.js';
import { hurtPlayer, afflict } from './combat.js';
import { danger, pool, wave, fire, fallingRock } from './shots.js';
import { walk, turn, swing, blinkTo, jumpTo, shootAt, walkStraight } from './mobs.js';
import { helper, roomTick } from './bossroom.js';
import { forget, kneeling } from './ways.js';
import { find } from '../isles/fights.js';

/** Begin een actie die `dur` tellen duurt; tick(dt, t) mag true geven om eerder te stoppen. */
export const act = (m, dur, tick) => { m.act = { t: 0, dur, tick }; };
const dead = (m) => () => m.dead;

/** Kring van projectielen rond de baas. */
export function ringShot(g, m, n, off = 0, speed = 10, dmg = 0.6) {
  const y = Math.min(m.base + 1.1, m.base + m.h * 0.5);
  for (let i = 0; i < n; i++) { const a = off + (i / n) * Math.PI * 2; fire(g, { x: m.x + Math.sin(a) * m.r, y, z: m.z + Math.cos(a) * m.r, dir: [Math.sin(a), 0, Math.cos(a)], speed, kind: 'orb', color: m.def.shot || m.def.model.cloth || '#ffb05a', size: 1.5, dmg: m.dmg * dmg, level: m.level, hit: m.hit, life: 3.2 }); }
  g.sound('cast', m);
}

const SPECIALS = {
  slam(g, m) {
    const a = angleTo(m, g.me), r = 3.6 + m.r, off = Math.min(dist(m, g.me), m.r + 2.4), x = m.x + Math.sin(a) * off, z = m.z + Math.cos(a) * off;
    m.yaw = a;
    swing(m, 1.6, () => {});
    danger(g, { shape: 'circle', x, z, y: m.base, r, time: 0.96, dmg: m.dmg * 1.6, level: m.level, from: m, hit: m.hit, boom: true, color: '#ff8a3a', cancel: dead(m) });
    act(m, 1.7);
  },
  shock(g, m) {
    swing(m, 1.7, () => {});
    act(m, 1.8, (dt, t) => { if (t >= 1.02 && !m.act.hit) { m.act.hit = true; for (let i = 0; i < (m.phase2 ? 2 : 1); i++) g.after(i * 0.75, () => { if (!m.dead) wave(g, { name: m.name, x: m.x, y: m.base, z: m.z, from: m.r, dmg: m.dmg * 1.1, level: m.level, color: '#ffd27a' }); }); g.shake(0.4); g.sound('thud', m); } });
    g.tip('schok', 'Spring over de schokgolf!');
  },
  summon(g, m) {
    const kind = m.def.minion, have = g.mobs.filter((n) => n.owner === m && !n.dead).length;
    if (!kind || have > 4) return SPECIALS.slam(g, m);
    swing(m, 1.4, () => {
      for (let i = 0; i < (m.phase2 ? 4 : 3); i++) {
        const a = rand(0, 6.28), r = rand(4, 7), x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r;
        if (!g.area.space.free(x, z, 0.6, m.base) || (g.dungeon && !g.dungeon.open(x, z))) continue;
        helper(g, m, kind, x, z, { level: m.level - 3, tiny: true, k: 0.6 });
      }
      g.sound('summon', m);
    }, 'shot');
    act(m, 1.5);
  },
  ring(g, m) { swing(m, 1.2, () => ringShot(g, m, m.phase2 ? 22 : 16, rand(0, 1)), 'shot'); if (m.phase2) g.after(1.25, () => { if (!m.dead) ringShot(g, m, 22, rand(0, 1)); }); act(m, m.phase2 ? 1.8 : 1.3); },
  charge(g, m) {
    const a = angleTo(m, g.me), len = clamp(dist(m, g.me) + 7, 12, 20);
    m.yaw = a;
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len, w: m.r * 2 + 1, angle: a, time: 0.95, dmg: 0, level: 1, color: '#ff8a3a', cancel: () => m.dead });
    g.sound(m.def.sound, m);
    let hit = false;
    act(m, 0.95 + len / 19, (dt, t) => {
      if (t < 0.95) return false;
      m.charge = 1;
      const ok = walkStraight(g, m, a, 19 * dt);
      if (!hit && dist(m, g.me) < m.r + 0.9 && Math.abs(g.me.y - m.base) < 2) { hit = true; hurtPlayer(g, m.dmg * 1.5, m.level, { from: m, kind: 'melee', hit: m.hit }); g.push(a, 10); }
      if (!ok) { m.charge = 0; afflict(g, m, 'stun', 5); g.shake(0.5); g.sound('thud', m); g.popup('De baas is even versuft!', '#ffe95a'); return true; }
      return false;
    });
  },
  bombs(g, m) {
    swing(m, 1.1, () => {
      for (let i = 0; i < 6; i++) { const x = g.me.x + (i ? rand(-5, 5) : 0), z = g.me.z + (i ? rand(-5, 5) : 0); if (g.dungeon && !g.dungeon.open(x, z)) continue; danger(g, { shape: 'circle', x, z, r: 2.1, time: 1.15 + i * 0.16, dmg: m.dmg * 1.1, level: m.level, boom: true, color: '#ffb02e', from: m, cancel: dead(m) }); throwBomb(g, m, x, z, 1.15 + i * 0.16); }
    }, 'shot');
    act(m, 1.3);
  },
  webs(g, m) {
    swing(m, 1, () => { for (let i = 0; i < 5; i++) { const x = g.me.x + (i ? rand(-6, 6) : 0), z = g.me.z + (i ? rand(-6, 6) : 0); if (g.dungeon && !g.dungeon.open(x, z)) continue; danger(g, { shape: 'circle', x, z, r: 2.2, time: 0.85, dmg: m.dmg * 0.45, level: m.level, color: '#e8e4f8', from: m, hit: 'slow', fx: (e) => pool(g, { x, z, y: e.y, r: 2.2, time: 7, kind: 'web' }), cancel: dead(m) }); } }, 'shot');
    act(m, 1.2);
  },
  spiral(g, m) {
    let next = 0, a = rand(0, 6), dir = Math.random() < 0.5 ? 1 : -1;
    act(m, 3.2, (dt, t) => { m.yaw += dt * 5 * dir; if (t > 0.5 && t > next) { next = t + 0.11; a += 0.33 * dir; for (let k = 0; k < (m.phase2 ? 4 : 3); k++) { const q = a + (k * Math.PI * 2) / (m.phase2 ? 4 : 3); fire(g, { x: m.x + Math.sin(q) * m.r, y: m.base + 1.1, z: m.z + Math.cos(q) * m.r, dir: [Math.sin(q), 0, Math.cos(q)], speed: 8.5, kind: 'orb', color: m.def.shot || '#d65cff', size: 1.3, dmg: m.dmg * 0.5, level: m.level, hit: m.hit, life: 3 }); } if (Math.random() < 0.4) g.sound('cast', m); } });
  },
  leap(g, m) {
    const x0 = m.x, z0 = m.z, x = g.me.x, z = g.me.z, r = 3 + m.r;
    danger(g, { shape: 'circle', x, z, r, time: 1.35, dmg: m.dmg * 1.7, level: m.level, boom: true, color: '#ff8a3a', from: m, cancel: dead(m) });
    m.yaw = angleTo(m, g.me);
    act(m, 1.6, (dt, t) => { const k = clamp((t - 0.45) / 0.9, 0, 1); m.leap = Math.sin(k * Math.PI) * 6; m.x = x0 + (x - x0) * k; m.z = z0 + (z - z0) * k; if (k >= 1) m.leap = 0; });
  },
  pools(g, m) {
    const gif = m.def.hit !== 'burn';
    swing(m, 1.1, () => { for (let i = 0; i < 6; i++) { const x = g.me.x + (i ? rand(-7, 7) : 0), z = g.me.z + (i ? rand(-7, 7) : 0); if (g.dungeon && !g.dungeon.open(x, z)) continue; danger(g, { shape: 'circle', x, z, r: 2.3, time: 0.9 + i * 0.08, dmg: m.dmg * 0.5, level: m.level, color: gif ? '#8fe04a' : '#ff7a2e', from: m, cancel: dead(m), fx: (e) => pool(g, { x, z, y: e.y, r: 2.3, time: 8, kind: gif ? 'gif' : 'vuur', dps: m.dmg * 0.4, level: m.level }) }); } g.sound('splash', m); }, 'shot');
    act(m, 1.3);
  },
  beams(g, m) {
    const n = m.phase2 && m.kind === 'schaduwkoning' ? 4 : 3, dir = Math.random() < 0.5 ? 1 : -1, L = 26, beams = [], a0 = rand(0, 6.28);
    for (let i = 0; i < n; i++) { const b = g.fx.beam(m.def.shot || '#ff3a6a', 0.42); g.stage.scene.add(b); beams.push(b); }
    m.beams = beams;
    let next = 0;
    act(m, 5.4, (dt, t) => {
      const on = t > 1, a = a0 + dir * Math.max(0, t - 1) * 0.62, y = m.base + 1;
      beams.forEach((b, i) => {
        const q = a + (i / n) * Math.PI * 2, sx = Math.sin(q), cz = Math.cos(q);
        let len = 1;
        while (len < L && !g.area.space.hit(m.x + sx * len, y, m.z + cz * len)) len += 0.7;
        b.userData.set({ x: m.x + sx * m.r * 0.6, y, z: m.z + cz * m.r * 0.6 }, { x: m.x + sx * len, y, z: m.z + cz * len });
        b.scale.setScalar(on ? 1 : 0.18 + t * 0.1);
        if (!on || t < next) return;
        const dx = g.me.x - m.x, dz = g.me.z - m.z, along = dx * sx + dz * cz, side = Math.abs(dx * cz - dz * sx);
        if (along > 0 && along < len && side < 0.62 && g.me.y - m.base < 1.1) { next = t + 0.45; hurtPlayer(g, m.dmg * 0.75, m.level, { kind: 'area', from: m, hit: m.hit }); }
      });
      if (Math.random() < 0.15) g.sound('zap', m);
    });
    m.act.end = () => { for (const b of beams) g.stage.scene.remove(b); m.beams = null; };
    g.tip('stralen', 'Loop met de stralen mee, of spring eroverheen!');
  },
  blink(g, m) {
    if (!blinkTo(g, m, g.me.yaw + rand(-0.5, 0.5), 2.6 + m.r)) return SPECIALS.ring(g, m);
    danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 3.4 + m.r, time: 0.8, dmg: m.dmg * 1.2, level: m.level, color: m.def.shot || '#d65cff', from: m, hit: m.hit, boom: true, cancel: dead(m) });
    swing(m, 1.3, () => {});
    act(m, 1.4);
  },
  spikes(g, m) {
    const a = angleTo(m, g.me);
    swing(m, 1.2, () => {}, 'shot');
    for (const k of m.phase2 ? [-0.7, -0.35, 0, 0.35, 0.7] : [-0.45, 0, 0.45]) for (let i = 0; i < 7; i++) {
      const r = m.r + 1.4 + i * 2, x = m.x + Math.sin(a + k) * r, z = m.z + Math.cos(a + k) * r;
      if (g.dungeon && !g.dungeon.open(x, z)) break;
      danger(g, { shape: 'circle', x, z, r: 1.15, time: 0.75 + i * 0.12, dmg: m.dmg * 1.1, level: m.level, hit: m.hit, color: '#8fdcff', from: m, cancel: dead(m), fx: (e) => { g.fx.spike(e.x, e.y, e.z); g.sound('ice', e); } });
    }
    act(m, 1.7);
  },
  nova(g, m) {
    // Alleen vlak bij de baas ben je veilig.
    danger(g, { shape: 'ring', x: m.x, z: m.z, y: m.base, r0: 4 + m.r, r: 15, time: 2, dmg: m.dmg * 1.9, level: m.level, hit: m.hit, color: '#8fdcff', from: m, cancel: dead(m), fx: () => { g.fx.ring(m.x, m.base + 0.2, m.z, 15, { color: '#bfefff', time: 0.45, size: 0.6, from: 4 }); g.sound('ice', m); g.shake(0.5); } });
    g.tip('nova', 'Ga dicht bij de baas staan!');
    act(m, 2.2, () => { m.leap = Math.min(1.2, (m.leap || 0) + 0.03); });
    m.act.end = () => { m.leap = 0; };
  },
  breath(g, m) {
    const a0 = angleTo(m, g.me), dir = Math.random() < 0.5 ? 1 : -1;
    let next = 0;
    danger(g, { shape: 'cone', x: m.x, z: m.z, y: m.base, r: 13, angle: a0, half: 0.55, time: 0.9, dmg: 0, level: 1, color: '#ff6a1f', cancel: dead(m) });
    m.yaw = a0;
    act(m, 3, (dt, t) => {
      m.breath = Math.min(1, t * 2);
      if (t < 0.9) return;
      m.yaw = a0 + dir * (t - 0.9) * 0.32;
      const s = Math.sin(m.yaw), c = Math.cos(m.yaw), mo = m.rig.mouth || { y: m.h * 0.7, z: m.r };
      g.particles.burst(m.x + s * mo.z, m.base + mo.y * 0.8, m.z + c * mo.z, { n: 9, color: ['#ff6a1f', '#ffb02e', '#ffe08a', '#d8301a'], speed: 2.4, up: -0.6, size: 0.36, life: 0.8, gravity: 0.6, glow: 2.6, spread: 0.3, dir: [s * 15, -1.6, c * 15] });
      if (Math.random() < 0.3) g.sound('flame', m);
      if (t < next) return;
      const D = dist(m, g.me);
      if (D < 13 && Math.abs(angleDiff(angleTo(m, g.me), m.yaw)) < 0.5) { next = t + 0.4; hurtPlayer(g, m.dmg * 0.42, m.level, { kind: 'area', from: m, hit: 'burn' }); }
    });
    m.act.mouth = true;
    m.act.end = () => { m.breath = 0; };
  },
  /** Slibora spert haar bek open en zuigt je naar zich toe. Gooi er iets in, of ren weg. */
  hap(g, m) {
    m.yaw = angleTo(m, g.me);
    g.sound('frog', m);
    act(m, 3.1, (dt, t) => {
      const { me } = g, D = dist(m, me), a = angleTo(me, m), s = Math.sin(m.yaw), c = Math.cos(m.yaw);
      m.breath = t < 2.55 ? Math.min(1, t * 2.4) : 0;
      m.act.mouth = t > 0.35 && t < 2.55;
      if (t < 2.55) {
        turn(m, angleTo(m, me), dt * 1.5);
        if (t > 0.5 && D < 15 && D > m.r + 1) g.area.space.move(me, Math.sin(a) * 3.9 * dt, Math.cos(a) * 3.9 * dt, 0.6);
        const r = rand(3, 9), q = m.yaw + rand(-0.6, 0.6), x = m.x + Math.sin(q) * r, z = m.z + Math.cos(q) * r;
        g.particles.burst(x, rand(0.4, 2.2), z, { n: 2, color: ['#d8f0c8', '#ffffff', '#b8e05a'], speed: 0.2, up: 0, size: 0.09, life: 0.5, gravity: 0, glow: 1.4, dir: [-Math.sin(q) * r * 1.8, 0.4, -Math.cos(q) * r * 1.8] });
        if (Math.random() < dt * 5) g.sound('whoosh', m);
      } else if (!m.act.bit) {
        m.act.bit = true;
        g.sound('thud', m);
        g.shake(0.4);
        if (D < m.r + 2.4 && Math.abs(angleDiff(angleTo(m, me), m.yaw)) < 1) hurtPlayer(g, m.dmg * 1.8, m.level, { from: m, kind: 'area', hit: m.hit });
        g.particles.burst(m.x + s * m.r, m.base + 0.8, m.z + c * m.r, { n: 16, color: ['#b8e05a', '#d8f0c8'], speed: 3, up: 1.5, size: 0.14, life: 0.5 });
      }
    });
    m.act.end = () => { m.breath = 0; };
    g.tip('hap', 'Slibora zuigt je naar haar bek! Ren weg, of gooi er iets in wat ze niet lust.');
  },
  /** Morvath gaat ver van je af staan en gooit een zwarte zon. Zolang die vliegt, wacht hij af. */
  zon(g, m) {
    const k = g.dungeon.trick, { space } = g.area, sees = (q) => space.sees(q.x, 1.6, q.z, g.hero.x, 1.6, g.hero.z);
    const far = [[0, 0], [0, 5], [0, -5], [5, 0], [-5, 0]].map(([u, v]) => k.P(u, v)).filter(sees).sort((a, b) => dist(b, g.hero) - dist(a, g.hero))[0];
    if (far && dist(far, g.hero) > dist(m, g.hero) + 1) jumpTo(g, m, far.x, far.z);
    swing(m, 1.7, () => k.own.cast(k, g, m), 'shot');
    act(m, 18, (dt, t) => { turn(m, angleTo(m, g.hero), dt * 3); return t > 1.5 && !k.orb; });
    m.act.end = () => { m.cd.special = rand(1.4, 2.6); };
    g.tip('zon', 'Een zwarte zon! Haal uit op het moment dat hij vlak bij je is, dan vliegt hij terug.');
  },
  meteors(g, m) {
    swing(m, 1.3, () => {}, 'shot');
    const n = m.phase2 ? 11 : 7;
    for (let i = 0; i < n; i++) g.after(0.4 + i * 0.24, () => {
      if (m.dead || m.gone) return;
      const x = g.me.x + (i % 3 ? rand(-7, 7) : g.me.vx * 0.5), z = g.me.z + (i % 3 ? rand(-7, 7) : g.me.vz * 0.5);
      if (g.dungeon && !g.dungeon.open(x, z)) return;
      const y = g.area.floor(x, z, g.me.y + 2);
      danger(g, { shape: 'circle', x, z, y, r: 2.5, time: 1.2, dmg: m.dmg * 1.25, level: m.level, hit: 'burn', boom: true, color: '#ff7a2e', from: m });
      fallingRock(g, x, y, z, 1.2, 1.6);
    });
    act(m, 1.4);
  },
};

function throwBomb(g, m, x, z, time) {
  const y0 = m.base + m.h * 0.8, y1 = g.area.floor(x, z, g.me.y + 2) + 0.3, s = fire(g, { x: m.x, y: y0, z: m.z, dir: [0, 1, 0], speed: 0.01, kind: 'bomb', color: '#ffb02e', dmg: 0, level: 1, life: time });
  s.done.add(g.hero);
  s.vx = (x - m.x) / time; s.vz = (z - m.z) / time; s.gravity = 12; s.vy = (y1 - y0) / time + 0.5 * 12 * time;
}

/** Wat een baas elke tel doet. */
export function bossThink(g, m, dt, D) {
  const { me } = g, { cd } = m;
  for (const k in cd) cd[k] -= dt;
  const away = me.dead || (me.hidden > g.t && !m.act);
  if (!m.awake) {
    if (m.giant && D < 17 && !me.dead && !g.safe) { m.awake = true; g.bossWakes(m); }
    if (m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2 * dt);
    if (m.giant && cd.move <= 0) { cd.move = rand(4, 9); const a = rand(0, 6.28); m.goal = { x: m.home.x + Math.sin(a) * 9, z: m.home.z + Math.cos(a) * 9 }; }
    if (m.goal && dist(m, m.goal) > 1) walk(g, m, angleTo(m, m.goal), m.speed * 0.35, dt); else m.move = 0;
    return;
  }
  // Te ver weg of je bent dood: terug naar zijn plek en weer heel.
  if (me.dead || (m.giant && (dist(m, m.home) > 58 || D > 55 || g.safe))) { stop(m); forget(g, m); m.awake = false; m.phase2 = m.told = false; m.phase = 1; m.goal = { ...m.home }; cd.move = 12; if (g.boss === m) g.boss = null; return; }

  if (m.kneel) return kneeling(g, m, dt);
  roomTick(g, m, dt);
  if (m.act) {
    const a = m.act;
    a.t += dt;
    if (a.tick?.(dt, a.t) === true || a.t >= a.dur) stop(m);
    m.move *= 0.9;
    return;
  }
  const ang = angleTo(m, me);
  if (m.atk) { if (m.atk.t < m.atk.dur * 0.35) turn(m, ang, dt * 3); m.move *= 0.8; return; }
  if (away) { m.move = 0; return; }

  if (cd.special === undefined) cd.special = 3;
  if (cd.special <= 0) {
    const list = (m.def.perPhase?.[m.phase - 1] || [...m.def.specials, ...(m.phase2 ? m.def.phase2 || [] : [])]).filter((s) => s !== m.last);
    m.last = (!m.giant && g.dungeon?.trick?.special()) || pick(list);
    (SPECIALS[m.last] || find('SPECIALS', m.last))(g, m);
    cd.special = (m.fury > 2 ? rand(1.1, 2) : m.phase2 ? rand(1.6, 2.8) : rand(2.6, 4)) + (m.act?.dur || 0);
    return;
  }
  const reach = m.range + m.r * 0.4;
  if (D < reach && cd.atk <= 0) {
    m.yaw += clamp(angleDiff(ang, m.yaw), -0.8, 0.8);
    const a = m.yaw;
    danger(g, { shape: 'cone', x: m.x, z: m.z, y: m.base, r: reach + 0.9, angle: a, half: 0.95, time: 0.66, dmg: m.dmg, level: m.level, hit: m.hit, from: m, color: '#ff4a3a', cancel: dead(m) });
    swing(m, 1.1, () => g.sound('whoosh', m));
    cd.atk = m.fury > 2 ? rand(0.4, 0.8) : m.phase2 ? rand(0.5, 1) : rand(0.8, 1.4);
    return;
  }
  if (m.def.shot && D > 9 && cd.shot <= 0) {
    swing(m, 1, () => { for (const k of m.phase2 ? [-0.24, 0, 0.24] : [0]) shootAt(g, m, { speed: 13, color: m.def.shot, size: 1.7, homing: true }, { spread: k, k: 0.8 }); g.sound('cast', m); }, 'shot');
    cd.shot = rand(2, 3.4);
    return;
  }
  if (D > reach * 0.8) walk(g, m, ang, m.speed * (m.fury > 2 ? 1.35 : m.phase2 ? 1.2 : 1) * (D > 14 ? 1.35 : 1), dt);
  else { turn(m, ang, dt * 4); m.move *= 0.8; }
}

function stop(m) {
  m.act?.end?.();
  m.act = null;
  m.charge = 0;
  m.leap = 0;
  m.breath = 0;
}
export { stop as stopBoss, SPECIALS };
