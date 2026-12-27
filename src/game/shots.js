// Alles wat vliegt, brandt of op de grond waarschuwt: projectielen, gevarenzones, plassen en schokgolven.
import * as THREE from 'three';
import { projectileModel } from '../gfx/fx.js';
import { angleDiff, dist, rand } from '../core/util.js';
import { hurtMob, hurtPlayer, afflict, blast, has } from './combat.js';
import { hurtMerc } from './merc.js';
import { still } from './still.js';

const Z = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3();
const SOLID_SHOT = new Set(['arrow', 'bolt', 'knife', 'bomb', 'rock']);

/**
 * Schiet iets af. o: { x, y, z, to of dir, speed, kind, color, size, dmg, level, mine, type,
 * pierce, splash, boom + boomDmg, homing (0..1), gravity, life, crit, skill, hit, from, onHit, proc, ally = de huurling schoot }
 */
export function fire(g, o) {
  const d = o.dir ? dir.set(...o.dir) : dir.set(o.to.x - o.x, o.to.y - o.y, o.to.z - o.z);
  d.normalize();
  const s = { name: o.mine ? undefined : g.acting?.name, who: o.mine ? null : g.acting, foe: !o.mine && g.me.merc ? g.me : null, r: 0.12, life: 2.6, pierce: 0, size: 1, color: '#ffffff', type: 'phys', ...o, vx: d.x * o.speed, vy: d.y * o.speed, vz: d.z * o.speed, t: 0, done: new Set(), mesh: projectileModel(o.kind, o.color, o.size || 1) };
  s.mesh.position.set(s.x, s.y, s.z);
  s.mesh.quaternion.setFromUnitVectors(Z, d);
  g.stage.scene.add(s.mesh);
  if (!SOLID_SHOT.has(o.kind)) s.light = g.lights.add({ x: s.x, y: s.y, z: s.z, color: s.color, power: 7 + s.size * 3, range: 7 });
  g.shots.push(s);
  return s;
}

function drop(g, i) {
  const s = g.shots[i];
  g.shots.splice(i, 1);
  g.stage.scene.remove(s.mesh);
  s.mesh.traverse((m) => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); });
  if (s.light) g.lights.remove(s.light);
}
export function clearShots(g) {
  while (g.shots.length) drop(g, 0);
  for (const e of g.dangers) if (e.mark) g.fx.remove(e.mark);
  g.dangers.length = g.pools.length = g.waves.length = 0;
}

/** Buigt een projectiel langzaam naar zijn doel. */
function steer(g, s, dt) {
  let t = null;
  if (!s.mine) { const q = s.foe && !s.foe.dead ? s.foe : g.me; t = q.hidden > g.t ? null : { x: q.x, y: q.y + 1, z: q.z }; }
  else {
    let best = 11;
    const v = Math.hypot(s.vx, s.vz) || 1;
    for (const m of g.mobs) {
      if (m.dead || m.buried || s.done.has(m)) continue;
      const D = dist(m, s), along = ((m.x - s.x) * s.vx + (m.z - s.z) * s.vz) / v / (D || 1);
      if (D < best && along > 0.72) { best = D; t = { x: m.x, y: m.y + m.h * 0.55, z: m.z }; }
    }
  }
  if (!t) return;
  const sp = Math.hypot(s.vx, s.vy, s.vz), dx = t.x - s.x, dy = t.y - s.y, dz = t.z - s.z, D = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, dt * s.homing * 7);
  s.vx += ((dx / D) * sp - s.vx) * k; s.vy += ((dy / D) * sp - s.vy) * k; s.vz += ((dz / D) * sp - s.vz) * k;
  const n = sp / (Math.hypot(s.vx, s.vy, s.vz) || 1);
  s.vx *= n; s.vy *= n; s.vz *= n;
}

function burstAt(g, s) {
  const solid = SOLID_SHOT.has(s.kind);
  if (s.splash) {
    g.fx.ring(s.x, s.y - 0.3, s.z, s.splash, { color: s.color, time: 0.25, size: 0.12 });
    g.particles.burst(s.x, s.y, s.z, { n: 12, color: [s.color, '#ffffff'], speed: 4, up: 1, size: 0.1, life: 0.45, glow: 2 });
    g.sound('splash', s);
  } else g.particles.burst(s.x, s.y, s.z, { n: solid ? 5 : 8, color: solid ? ['#d8c8a0', '#a89878'] : [s.color, '#ffffff'], speed: 2.4, up: 1, size: 0.07, life: 0.4, glow: solid ? 1 : 2 });
}

/** Een spiegelschild gooit terug wat je gooit, zolang de drager je aankijkt en niet zelf uithaalt. Na de vierde keer breekt het. */
function thrownBack(g, m, s) {
  if (!m.ai.mirror || m.cracked || !m.awake || m.atk || s.heavy || has(g, m, 'stun') || has(g, m, 'freeze') || Math.abs(angleDiff(Math.atan2(-s.vx, -s.vz), m.yaw)) > 1.1) return false;
  m.cracks = (m.cracks || 0) + 1;
  g.tip('spiegelschild', 'Een spiegelschild gooit elk schot naar je terug. Wacht tot hij zelf uithaalt, raak hem van achteren, of schiet vier keer: dan breekt zijn spiegel.');
  if (m.cracks > 3) {
    m.cracked = true;
    g.sound('glas', m);
    g.float(m, 'Spiegel kapot!', '#ffe95a', 1.2);
    g.particles.burst(m.x + Math.sin(m.yaw) * m.r, m.y + 1.2, m.z + Math.cos(m.yaw) * m.r, { n: 30, color: ['#dff0ff', '#a8c8e8', '#ffffff'], speed: 4, up: 2.6, size: 0.13, life: 0.9, floor: m.y });
    afflict(g, m, 'stun', 1.6);
    return false;
  }
  m.blockT = g.t + 0.4;
  g.sound('parry', m);
  g.float(m, 'Teruggekaatst', '#cfeaff', 0.9);
  if (!s.ally) fire(g, { x: s.x, y: s.y, z: s.z, to: { x: g.hero.x, y: g.hero.y + 1.1, z: g.hero.z }, speed: 12, kind: SOLID_SHOT.has(s.kind) && s.kind !== 'bomb' ? s.kind : 'orb', color: s.color, size: Math.min(1.6, s.size), dmg: m.dmg * 0.7, level: m.level, name: m.name, who: m, life: 3 });
  return true;
}

/** Raakt vijanden; geeft terug of het projectiel stopt. */
function hitMobs(g, s) {
  for (const m of g.mobs) {
    if (m.dead || m.buried || m.gone || s.done.has(m)) continue;
    if (s.y < m.y - 0.2 || s.y > m.y + m.h + 0.2 || Math.hypot(m.x - s.x, m.z - s.z) > m.r + s.r + 0.16) continue;
    s.done.add(m);
    if (thrownBack(g, m, s)) return true;
    const head = SOLID_SHOT.has(s.kind) && !s.skill && !s.ally && s.y - m.y > m.rig.headBox.y0;
    if (s.dmg > 0) hurtMob(g, m, s.dmg, { type: s.type, kind: s.ally ? 'ally' : s.skill ? 'skill' : 'shot', crit: s.crit, head, knock: s.knock ?? 2, from: { x: s.x - s.vx, z: s.z - s.vz }, proc: s.proc, heavy: s.heavy });
    s.onHit?.(m, s);
    if (s.splash) {
      for (const n of g.mobs) if (n !== m && !n.dead && !n.buried && Math.hypot(n.x - s.x, n.z - s.z) < s.splash + n.r && Math.abs(n.y + n.h / 2 - s.y) < s.splash + n.h / 2) hurtMob(g, n, s.dmg * 0.6, { type: s.type, kind: s.skill ? 'skill' : 'shot', proc: 0.3, area: true, crit: s.crit });
    }
    if (s.boom) blast(g, s.x, s.y, s.z, s.boom, s.boomDmg ?? s.dmg * 0.8, s.type === 'phys' ? 'fire' : s.type);
    if (s.pierce-- > 0) return false;
    return true;
  }
  for (const c of g.critters) if (!c.dead && Math.hypot(c.x - s.x, c.z - s.z) < c.r + 0.3 && s.y > c.y - 0.1 && s.y < c.y + c.h + 0.25) { g.hitCritter(c); return s.pierce-- <= 0; }
  for (const b of g.area.breakables) if (Math.hypot(b.x - s.x, b.z - s.z) < b.r + 0.15 && s.y > b.y - 0.2 && s.y < b.y + b.h) { g.smash(b); return s.pierce-- <= 0; }
  return false;
}

function hitPlayer(g, s) {
  const { me } = g;
  if (me.dead || s.done.has(me) || s.y < me.y - 0.1 || s.y > me.y + 1.85 || Math.hypot(me.x - s.x, me.z - s.z) > me.r + s.r + 0.14) return false;
  s.done.add(me);
  const r = hurtPlayer(g, s.dmg, s.level, { from: { x: s.x - s.vx * 0.1, z: s.z - s.vz * 0.1, name: s.name, level: s.level }, kind: 'shot', hit: s.hit, shot: true });
  if (r === 'parry' || r === 'kaats') {
    // Terug naar de schutter, met jouw kracht.
    s.mine = true;
    s.who = null;
    s.homing = 0.6;
    s.dmg = g.d.dmg * 1.4;
    s.vx *= -1.2; s.vy *= -0.4; s.vz *= -1.2;
    s.t = 0;
    s.done.clear();
    return false;
  }
  return r !== 'ontweken';
}

/** Je huurling vangt wat voor hem bedoeld is, en ook wat voor jou bedoeld was als hij ervoor staat. */
function hitMerc(g, s) {
  const a = g.merc;
  if (!a || a.dead || s.done.has(a) || !(s.dmg > 0) || s.y < a.y - 0.1 || s.y > a.y + a.h + 0.1 || Math.hypot(a.x - s.x, a.z - s.z) > a.r + s.r + 0.14) return false;
  s.done.add(a);
  hurtMerc(g, s.dmg, s.level, { kind: 'shot' });
  return true;
}

/** Messen die om je heen cirkelen en alles raken waar ze langs komen. */
function circle(g, s, dt) {
  const { me } = g, o = s.orbit, a = o.a + s.t * o.w, r = o.r * Math.min(1, s.t * 4);
  s.x = me.x + Math.cos(a) * r; s.z = me.z + Math.sin(a) * r; s.y = me.y + 1.05 + Math.sin(a * 2) * 0.12;
  s.vx = -Math.sin(a) * 10; s.vz = Math.cos(a) * 10; s.vy = 0;
  if (Math.floor(s.t / 0.55) !== o.lap) { o.lap = Math.floor(s.t / 0.55); s.done.clear(); }
  for (const m of [...g.mobs]) if (!m.dead && !m.buried && !s.done.has(m) && s.y > m.y - 0.3 && s.y < m.y + m.h + 0.4 && Math.hypot(m.x - s.x, m.z - s.z) < m.r + 0.45) { s.done.add(m); hurtMob(g, m, s.dmg, { kind: 'skill', knock: 1, area: true }); }
  s.mesh.position.set(s.x, s.y, s.z);
  s.mesh.quaternion.setFromUnitVectors(Z, dir.set(s.vx, 0, s.vz).normalize());
}

export function updateShots(g, dt) {
  const { space } = g.area;
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    if (!s || still(g, s.who)) continue; // zolang de tijd stilstaat, blijft hij in de lucht hangen
    s.t += dt;
    if (s.orbit) { if (s.t > s.life || g.me.dead) drop(g, i); else circle(g, s, dt); continue; }
    if (s.aura && (s.aura.next = (s.aura.next || 0) - dt) <= 0) { s.aura.next = s.aura.every; g.fx.ring(s.x, s.y - 0.4, s.z, s.aura.r, { color: s.color, time: 0.3, size: 0.16 }); for (const m of [...g.mobs]) if (!m.dead && !m.buried && Math.hypot(m.x - s.x, m.z - s.z) < s.aura.r + m.r && Math.abs(m.y + m.h / 2 - s.y) < s.aura.r + m.h / 2) { hurtMob(g, m, s.aura.dmg, { type: s.type, kind: 'skill', area: true, knock: 0 }); if (s.type === 'fire') afflict(g, m, 'burn', 3, s.aura.dmg * 0.4); } }
    if (s.homing) steer(g, s, dt);
    if (s.gravity) s.vy -= s.gravity * dt;
    const n = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vy, s.vz) * dt) / 0.42));
    let gone = s.t > s.life, wall = false;
    for (let k = 0; k < n && !gone; k++) {
      s.x += (s.vx * dt) / n; s.y += (s.vy * dt) / n; s.z += (s.vz * dt) / n;
      gone = s.mine ? hitMobs(g, s) : hitPlayer(g, s) || hitMerc(g, s);
      if (!gone && space.hit(s.x, s.y, s.z, 0.04)) gone = wall = true;
    }
    if (gone) {
      if (s.t <= s.life || s.boom) {
        burstAt(g, s);
        if (wall && s.boom) blast(g, s.x, s.y + 0.2, s.z, s.boom, s.boomDmg ?? s.dmg * 0.8, s.type === 'phys' ? 'fire' : s.type);
        else if (wall && s.splash && s.mine) { for (const m of [...g.mobs]) if (!m.dead && Math.hypot(m.x - s.x, m.z - s.z) < s.splash + m.r && Math.abs(m.y + m.h / 2 - s.y) < s.splash + m.h / 2) hurtMob(g, m, s.dmg * 0.6, { type: s.type, kind: 'shot', proc: 0.3, area: true }); }
        else if (s.splash && !s.mine && !s.done.has(g.me) && dist(s, g.me) < s.splash + 0.3 && Math.abs(g.me.y + 0.9 - s.y) < 1.6) hurtPlayer(g, s.dmg * 0.6, s.level, { kind: 'area', from: s });
        if (wall && SOLID_SHOT.has(s.kind)) g.sound('thunk', s);
        s.onEnd?.(s);
      }
      const at = g.shots.indexOf(s);
      if (at >= 0) drop(g, at);
      continue;
    }
    s.mesh.position.set(s.x, s.y, s.z);
    dir.set(s.vx, s.vy, s.vz).normalize();
    if (s.mesh.userData.spin) s.mesh.rotation.set(s.t * 9, s.t * 7, 0);
    else if (s.kind === 'bomb' || s.kind === 'rock') s.mesh.rotation.set(s.t * 6, s.t * 3, 0);
    else s.mesh.quaternion.setFromUnitVectors(Z, dir);
    if (s.light) { s.light.x = s.x; s.light.y = s.y; s.light.z = s.z; }
    if (!SOLID_SHOT.has(s.kind) && Math.random() < 0.7) g.particles.burst(s.x, s.y, s.z, { n: 1, color: s.color, speed: 0.4, up: 0.2, size: 0.09 * s.size, life: 0.35, gravity: 0, glow: 1.8, spread: 0.06 });
  }
}

// ---------- Waarschuwingen op de grond ----------
export function inside(o, x, z) {
  const dx = x - o.x, dz = z - o.z, D = Math.hypot(dx, dz);
  if (o.shape === 'line') { const s = Math.sin(o.angle), c = Math.cos(o.angle), a = dx * s + dz * c, b = dx * c - dz * s; return a > -0.2 && a < o.len + 0.2 && Math.abs(b) < o.w / 2 + 0.2; }
  if (o.shape === 'cone') return D < o.r + 0.2 && (D < 0.8 || Math.abs(angleDiff(Math.atan2(dx, dz), o.angle)) < o.half + 0.08);
  if (o.shape === 'ring') return D < o.r && D > o.r0;
  return D < o.r + 0.15;
}

/**
 * Kondigt een aanval aan met een vlek op de grond. Na `time` tellen krijgt wie erin staat een klap.
 * o: { shape, x, y, z, r / len, w, angle, half, time, dmg, level, hit, color, from, boom, fx, quiet }
 */
export function danger(g, o) {
  o.y ??= g.area.floor(o.x, o.z, g.me.y + 3);
  const e = { name: g.acting?.name, who: o.from ?? g.acting, ...o, t: 0 };
  if (!o.quiet) e.mark = g.fx.mark((x, z) => g.area.floor(x, z, o.y + 1.4), { ...o, stay: 0.15 });
  g.dangers.push(e);
  return e;
}

/** Plas die blijft liggen: vuur, gif of ijs. mine = van de speler. */
export function pool(g, o) {
  o.y ??= g.area.floor(o.x, o.z, g.me.y + 3);
  const color = { vuur: '#ff7a2e', gif: '#8fe04a', ijs: '#8fdcff', web: '#e8e4f8' }[o.kind];
  g.pools.push({ name: g.acting?.name, ...o, color, t: 0, tick: 0 });
  g.fx.mark((x, z) => g.area.floor(x, z, o.y + 1.4), { shape: 'circle', x: o.x, y: o.y, z: o.z, r: o.r, time: 0.25, stay: o.time, color });
}

/** Schokgolf over de grond waar je overheen moet springen. */
export function wave(g, o) {
  g.waves.push({ name: g.acting?.name, R: o.from || 1, speed: 8.5, max: 17, ...o });
  g.fx.ring(o.x, o.y + 0.05, o.z, o.max || 17, { color: o.color || '#ffd27a', time: ((o.max || 17) - (o.from || 1)) / (o.speed || 8.5), size: 0.62, from: o.from || 1, linear: true });
}

/** Rotsblok dat uit de lucht valt en precies na `delay` neerkomt. */
export function fallingRock(g, x, y, z, delay, size = 1.2) {
  const m = projectileModel('rock', '', Math.min(1.8, size * 0.45)), dx = rand(-5, 5), dz = rand(-5, 5);
  g.fx.add(m, delay, (k) => {
    const q = 1 - k;
    m.position.set(x + dx * q, y + q * 26, z + dz * q);
    m.rotation.set(k * 9, k * 7, 0);
    g.particles.burst(m.position.x, m.position.y, m.position.z, { n: 2, color: ['#ff9a2e', '#ff5a1f', '#6a5a52'], speed: 1, up: 1, size: 0.2, life: 0.5, gravity: -1, glow: 2, spread: 0.3 });
  });
}

export function updateDangers(g, dt) {
  const { me } = g;
  for (let i = g.dangers.length - 1; i >= 0; i--) {
    const e = g.dangers[i];
    if (!e) continue; // sneuvelt de baas aan je doornen, dan is alles in één keer weg
    if (e.cancel?.()) { if (e.mark) g.fx.remove(e.mark); g.dangers.splice(i, 1); continue; }
    if (still(g, e.who)) { if (e.mark) e.mark.t = Math.max(0, e.mark.t - dt); continue; }
    e.t += dt;
    if (e.t < e.time) continue;
    g.dangers.splice(i, 1);
    if (e.boom) { g.fx.boom(e.x, e.y, e.z, e.r || 2.4, e.color || '#ff8a2e'); g.sound('boom', e); if (dist(e, me) < 14) g.shake(0.35); }
    g.acting = e.from || e;
    e.fx?.(e);
    g.acting = null;
    if (e.dmg > 0 && !me.dead && Math.abs(me.y - e.y) < (g.dungeon ? 1.9 : 2.8) && inside(e, me.x, me.z) && !(e.once?.at > g.t - 0.6)) { if (e.once) e.once.at = g.t; hurtPlayer(g, e.dmg, e.level, { kind: 'area', from: e.from || e, hit: e.hit }); } // once: plekken van één aanval raken je niet allemaal tegelijk
    if (e.dmg > 0 && g.merc && Math.abs(g.merc.y - e.y) < (g.dungeon ? 1.9 : 2.8) && inside(e, g.merc.x, g.merc.z)) hurtMerc(g, e.dmg, e.level, { kind: 'area' });
  }
  for (let i = g.pools.length - 1; i >= 0; i--) {
    const e = g.pools[i];
    if (!e) continue;
    e.t += dt;
    if (e.t > e.time) { g.pools.splice(i, 1); continue; }
    e.tick += dt;
    if (Math.random() < 0.5) { const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * e.r; g.particles.burst(e.x + Math.cos(a) * q, e.y + 0.1, e.z + Math.sin(a) * q, { n: 1, color: e.color, speed: 0.3, up: 1.4, size: 0.12, life: 0.6, gravity: -0.6, glow: 1.8 }); }
    if (e.tick < 0.5) continue;
    e.tick -= 0.5;
    if (e.mine) { const [type, kind] = e.kind === 'gif' ? ['poison', 'poison'] : e.kind === 'ijs' ? ['ice', 'slow'] : ['fire', 'burn']; for (const m of [...g.mobs]) if (!m.dead && !m.buried && Math.hypot(m.x - e.x, m.z - e.z) < e.r + m.r && Math.abs(m.base - e.y) < 1.8) { if (!m.awake) hurtMob(g, m, 1, { kind: 'skill', type, area: true, knock: 0 }); hurtMob(g, m, e.dps * 0.5, { kind: 'dot', type }); afflict(g, m, kind, 1.5, e.dps * 0.3); } } else if (!me.dead && Math.hypot(me.x - e.x, me.z - e.z) < e.r && me.y - e.y < 0.5 && me.y - e.y > -1.5) {
      if (e.kind === 'web' || e.kind === 'ijs') me.st.slow = { until: g.t + 0.8 };
      else if (!(e.kind === 'gif' && g.d.powers.has('swamp'))) hurtPlayer(g, e.dps * 0.5, e.level, { kind: 'dot', from: { name: e.name } });
    }
  }
  for (let i = g.waves.length - 1; i >= 0; i--) {
    const w = g.waves[i];
    if (!w) continue;
    const D = dist(w, me);
    w.R += w.speed * dt;
    if (w.R > w.max) { g.waves.splice(i, 1); continue; }
    if (w.done || me.dead || Math.abs(D - w.R) > 0.75 || Math.abs(me.y - w.y) > 2.5) continue;
    if (me.y - g.area.floor(me.x, me.z, me.y + 0.3) > 0.3) continue; // eroverheen gesprongen
    w.done = true;
    hurtPlayer(g, w.dmg, w.level, { kind: 'area', from: w, hit: w.hit });
  }
}

