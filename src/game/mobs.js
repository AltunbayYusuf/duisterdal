// Vijanden: aanmaken, denken, bewegen en aanvallen. Bazen staan in bosses.js.
import * as R from './rules.js';
import { MOBS, BOSSES, GIANTS, ELITE } from '../data/mobs.js';
import { HARD } from '../data/hard.js';
import { makeModel } from '../gfx/models.js';
import { heroModel } from '../gfx/gear.js';
import { dispose } from '../gfx/build.js';
import { flash, tinted } from '../gfx/material.js';
import { angleDiff, angleTo, clamp, dist, pick, rand, shuffle } from '../core/util.js';
import { hurtPlayer, killMob, tickStatus, has, afflict } from './combat.js';
import { fire, danger, pool } from './shots.js';
import { bossThink, stopBoss } from './bosses.js';
import { updateDoom } from './forms.js';
import { landing, toward } from './steps.js';
import { quirks } from './quirks.js';
import { still } from './still.js';
import { lost } from './clouds.js';
import { WATER } from '../world/terrain.js';

const FROZEN = tinted('#6fc8ff', 0.5), POISON = tinted('#6ad82a', 0.22), CURSED = tinted('#a03cff', 0.25), STILL = tinted('#ffd9a0', 0.5), PALE = tinted('#a8ccff', 0.42);
const BLOOD = { slime: (m) => m.skin, wisp: (m) => m.skin, golem: (m) => m.cloth, treant: () => '#6a9a3a', spider: () => '#7ab83a', eye: () => '#b05cff', worm: () => '#8a5a2a', flyer: () => '#a8b83a', kat: () => '#ffc88a', punt: () => '#3a3850', ...Object.fromEntries(['propje', 'schaar', 'punaise', 'nietmachine', 'gummetje', 'kladversie', 'vliegtuigje', 'passer', 'boekenwurm', 'zetduivel'].map((k) => [k, () => '#fbf6ea'])) }; // papier bloedt snippers

export function makeMob(g, kind, x, z, o = {}) {
  const giant = GIANTS[kind], base = MOBS[giant?.base] || MOBS[kind];
  const def = BOSSES[kind] || (giant ? { ...base, ...giant, dmg: base.dmg * 1.15, range: base.range * giant.scale * 0.8 + 0.8, model: { ...base.model, ...giant.look, scale: (base.model.scale || 1) * giant.scale }, ai: base.ai?.fly ? { fly: base.ai.fly } : {} } : base);
  const boss = !!(BOSSES[kind] || giant), level = Math.max(1, Math.round(o.level || 1));
  const elite = o.elite ? shuffle(Object.values(ELITE)).slice(0, level > 14 ? 2 : 1) : null;
  const scale = (def.model.scale || 1) * (elite ? 1.22 : o.tiny ? 0.8 : 1);
  const s = R.mobStats(def, level, { elite: !!elite }), plain = boss ? R.mobStats({ hp: 1, dmg: 1 }, level) : s;
  const mul = (k) => (elite || []).reduce((v, e) => v * (e[k] || 1), 1), H = g.dungeon && g.hard ? HARD[g.hard] : { hp: 1, dmg: 1, reward: 1 };
  const rig = makeModel({ ...def.model, ...(def.model.self ? { ...heroModel(g.p), eyes: def.model.eyes } : null), scale }); // een evenbeeld ziet eruit zoals jij
  const m = {
    kind, def, ai: def.ai || {}, level, elite, boss, phase: 1, phases: def.phases || (giant ? 2 : 3), giant: giant ? kind : null,
    /** Hoe wild hij vecht, van 1 tot 3. Wie meer dan drie fases heeft, is pas in de allerlaatste razend. */
    get fury() { return this.phases < 4 ? this.phase : this.phase === this.phases ? 3 : Math.min(2, this.phase); }, zone: o.zone || g.area.zoneAt(x, z), room: o.room, camp: o.camp, key: o.key, minion: o.minion,
    name: elite ? `${elite.map((e, i) => (i ? e.name.toLowerCase() : e.name)).join(' ')} ${def.name}` : def.name,
    x, z, base: 0, y: 0, hov: 0, over: !!def.ai?.fly, r: rig.radius, fit: g.dungeon && !boss ? Math.min(rig.radius, 0.6) : undefined, h: rig.height, rig, yaw: rand(0, 6.28), kx: 0, kz: 0,
    maxHp: Math.round(s.maxHp * mul('hp') * H.hp), dmg: s.dmg * mul('dmg') * H.dmg, xp: (boss ? plain.xp * R.BOSS_REWARD * (giant ? 0.8 : 1) : o.minion ? 0 : s.xp) * H.reward, gold: (boss ? plain.gold * R.BOSS_REWARD : s.gold) * H.reward,
    speed: def.speed * mul('speed') * (g.mods?.has('snel') && !boss ? 1.25 : 1), range: def.range * (elite ? 1.12 : 1), hit: def.ai?.hit || def.hit || elite?.find((e) => e.hit)?.hit || (g.mods?.has('vorst') ? 'slow' : undefined),
    st: {}, cd: { atk: rand(0.2, 1), shot: rand(0.6, 2), move: rand(1, 4), alt: rand(2, 5) }, walk: 0, move: 0, t: rand(0, 9), home: { x, z }, look: rand(0, 0.4),
    blood: BLOOD[def.model.kind]?.(def.model) || (def.model.bones ? '#e8e0c8' : '#a8241c'), awake: !!o.awake,
  };
  m.hp = m.maxHp;
  m.base = o.y ?? g.area.floor(x, z, 1e9);
  m.home.y = m.base;
  m.y = m.base + (m.ai.fly || 0);
  m.hov = m.ai.fly || 0;
  if (def.model.self) m.skin = PALE;
  if (elite) { m.skin = tinted(elite[0].color, 0.2); m.halo = elite[0].color; }
  if (rig.light || elite) m.lamp = g.lights.add({ x, y: m.y + 1, z, color: rig.light && typeof rig.light === 'string' ? rig.light : elite?.[0].color || def.model.skin, power: 5, range: 6 });
  rig.group.position.set(x, m.base, z);
  g.stage.scene.add(rig.group);
  g.mobs.push(m);
  return m;
}

/** Haalt een vijand uit de wereld zonder beloning. */
export function removeMob(g, m) {
  const i = g.mobs.indexOf(m);
  if (i >= 0) g.mobs.splice(i, 1);
  g.stage.scene.remove(m.rig.group);
  dispose(m.rig.group);
  if (m.lamp) g.lights.remove(m.lamp);
  for (const b of m.beams || []) g.stage.scene.remove(b);
  if (g.boss === m) g.boss = null;
  m.gone = true;
}

const seesMe = (g, m) => g.area.space.sees(m.x, m.y + Math.min(m.h * 0.8, 2.4), m.z, g.me.x, g.me.y + 1.4, g.me.z);

/** Mag deze vijand hier lopen? */
function bad(g, m, x, z) {
  if (g.dungeon) return false;
  const a = g.area;
  if (a.land.float) return a.floor(x, z, m.base + 1.2) < m.base - 2.5 || (a.safe(x, z) && !m.boss); // niet van een eiland af, wel een brug op
  return a.water(x, z) > (m.def.model.kind === 'croc' || m.def.model.kind === 'frog' ? 1.6 : 0.8) || (a.hot(x, z, a.floor(x, z, m.base + 1)) && m.zone !== 'vulkaan') || (a.safe(x, z) && !m.boss);
}

/** Zet een stap in richting `ang` en loop om obstakels heen. */
export function walk(g, m, ang, speed, dt, face = true) {
  const slow = has(g, m, 'slow') ? 0.55 : 1, s = speed * slow * dt;
  if (m.sideT > 0) { m.sideT -= dt; ang += m.side * 1.2; }
  const sx = Math.sin(ang), cz = Math.cos(ang), fly = m.hov > 0.4, up = rise(g, m, sx, cz);
  if (!fly && bad(g, m, m.x + sx * 1.1, m.z + cz * 1.1) && !bad(g, m, m.x, m.z)) { if (!(m.sideT > 0)) { m.side = Math.random() < 0.5 ? 1 : -1; m.sideT = 0.9; } m.move = 0; return false; }
  const x = m.x, z = m.z;
  g.area.space.move(m, sx * s, cz * s, m.boss ? 1.6 : 1.1);
  const went = Math.hypot(m.x - x, m.z - z);
  if (went < s * 0.45 && !(m.sideT > 0) && !up) { m.side = Math.random() < 0.5 ? 1 : -1; m.sideT = rand(0.5, 1.1); }
  m.walk += went / Math.max(0.7, m.rig.scale);
  m.move = Math.min(1.4, speed / Math.max(1, m.def.speed));
  if (face) turn(m, ang, dt * 9);
  return went > s * 0.45;
}
/** Wie vliegt, stijgt in een kerker al vóór een rand of een balkon. Geeft terug of hij nog moet stijgen. */
function rise(g, m, sx, cz) {
  const D = g.dungeon, x = m.x + sx * (m.r + 1.1), z = m.z + cz * (m.r + 1.1);
  if (!D || !m.over || !(D.open(x, z) || D.deep(x, z))) return false;
  m.lift = D.floor(x, z, m.base + 1);
  m.liftT = 0.3;
  return m.lift > m.y + 1;
}
export const turn = (m, ang, k) => { m.yaw += clamp(angleDiff(ang, m.yaw), -k, k); };

/** Begin een aanval: `strike` gebeurt op 60% van de beweging. */
export function swing(m, dur, strike, kind = 'melee') { m.atk = { t: 0, dur, strike, kind }; }

function melee(g, m) {
  const heavy = m.r > 0.7;
  swing(m, (heavy ? 1.05 : 0.78) / (m.elite?.some((e) => e.speed) ? 1.2 : 1), () => {
    const { me } = g, D = dist(m, me);
    if (D < m.range + 0.55 && Math.abs(me.y - m.base) < m.h + 0.8 && Math.abs(angleDiff(angleTo(m, me), m.yaw)) < 1.15) hurtPlayer(g, m.dmg, m.level, { from: m, kind: 'melee', hit: m.hit });
    else g.sound('whoosh', m);
    if (m.ai.leech && D < m.range + 0.5) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.05);
  });
  m.cd.atk = rand(0.7, 1.25);
}

/** Schiet op de speler, met een beetje voorspelling. */
export function shootAt(g, m, s, o = {}) {
  const { me } = g, from = { x: m.x + Math.sin(m.yaw) * m.r, y: m.y + (m.rig.mouth?.y || m.h * 0.68), z: m.z + Math.cos(m.yaw) * m.r }, D = dist(m, me), lead = Math.min(0.9, D / s.speed) * 0.55;
  const to = { x: me.x + me.vx * lead, y: me.y + 1.05 + (s.arrow ? D * 0.012 : 0), z: me.z + me.vz * lead }, a = Math.atan2(to.x - from.x, to.z - from.z) + (o.spread || 0), flat = Math.hypot(to.x - from.x, to.z - from.z);
  fire(g, { ...from, to: { x: from.x + Math.sin(a) * flat, y: to.y, z: from.z + Math.cos(a) * flat }, speed: s.speed, kind: s.arrow ? 'arrow' : 'orb', color: s.color, size: s.size || 1, dmg: m.dmg * (s.count ? 0.62 : 0.9) * (o.k || 1), level: m.level, homing: s.homing ? 0.32 : 0, splash: s.splash || 0, hit: s.hit || m.hit, gravity: s.arrow ? 1.2 : 0, life: 4 });
}
function shoot(g, m) {
  const s = m.ai.shot;
  swing(m, s.arrow ? 1.1 : 1, () => {
    g.sound(s.arrow ? 'bow' : 'cast', m);
    const n = s.count || 1;
    for (let i = 0; i < n; i++) if (s.burst) g.after(i * 0.16, () => { if (!m.dead) shootAt(g, m, s); }); else shootAt(g, m, s, { spread: (i - (n - 1) / 2) * 0.17 });
  }, 'shot');
  m.cd.shot = rand(1.8, 2.9) / (m.elite ? 1.3 : 1);
}

const puff = (g, m, color) => g.particles.burst(m.x, m.y + m.h * 0.5, m.z, { n: 18, color, speed: 2.6, up: 1.4, size: 0.16, life: 0.7, gravity: 0, spread: m.r });

/** Verdwijnt en staat op hetzelfde moment ergens anders. */
export function jumpTo(g, m, x, z, y = g.area.floor(x, z, m.base + 2)) {
  puff(g, m, ['#3a2a5e', '#c56bff', '#8fe8ff']);
  m.x = x; m.z = z; m.base = y; m.y = y + m.hov;
  puff(g, m, ['#3a2a5e', '#c56bff', '#8fe8ff']);
  g.sound('blink', m);
  m.yaw = angleTo(m, g.me);
}
/** Verplaatst een vijand in een oogwenk naar een vrije plek rond de speler. */
export function blinkTo(g, m, ang, r) {
  for (let i = 0; i < 9; i++) {
    const a = ang + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = g.me.x + Math.sin(a) * r, z = g.me.z + Math.cos(a) * r, y = g.area.floor(x, z, g.me.y + 2);
    if (Math.abs(y - g.me.y) > (r < 3 ? 1.2 : 3) || !g.area.space.free(x, z, m.r + 0.1, y) || (!g.dungeon && bad(g, m, x, z)) || (g.dungeon && !g.dungeon.open(x, z))) continue;
    jumpTo(g, m, x, z, y);
    return true;
  }
  return false;
}

// ---------- Bijzondere acties: geven true zolang ze bezig zijn ----------
function special(g, m, dt, D) {
  const { me } = g, a = m.act;
  if (!a) return false;
  a.t += dt;
  if (a.kind === 'charge') {
    if (a.t < a.wind) { turn(m, a.ang, dt * 12); m.move = 0.3; m.walk += dt * 3; return true; }
    m.charge = 1;
    const moved = walkStraight(g, m, a.ang, a.speed * dt);
    if (!a.hit && D < m.r + me.r + 0.55 && Math.abs(me.y - m.base) < 1.8) { a.hit = true; hurtPlayer(g, m.dmg * 1.35, m.level, { from: m, kind: 'melee', hit: m.hit }); g.push(a.ang, 7); }
    if (Math.random() < 0.6) g.particles.burst(m.x, m.base + 0.1, m.z, { n: 2, color: ['#c8b898', '#a89878'], speed: 1.4, up: 1, size: 0.16, life: 0.5, spread: 0.3 });
    if (a.t > a.wind + a.time || !moved) { m.charge = 0; m.act = null; m.cd.atk = 0.8; if (!moved && a.t > a.wind + 0.12) { afflict(g, m, 'stun', 1.3); g.sound('thud', m); } }
    return true;
  }
  if (a.kind === 'leap') {
    const k = clamp((a.t - a.wind) / a.time, 0, 1);
    if (a.t < a.wind) { turn(m, a.ang, dt * 12); return true; }
    m.leap = Math.sin(k * Math.PI) * a.high;
    m.x = a.x0 + (a.x - a.x0) * k; m.z = a.z0 + (a.z - a.z0) * k;
    if (k >= 1) { m.leap = 0; m.act = null; m.cd.atk = 0.5; if (!a.slam && D < m.range + 0.4 && Math.abs(me.y - m.base) < 1.2) hurtPlayer(g, m.dmg * 1.1, m.level, { from: m, kind: 'melee', hit: m.hit }); }
    return true;
  }
  if (a.kind === 'fuse') {
    m.fuse = a.t;
    if (a.t >= a.time) { g.fx.boom(m.x, m.base, m.z, a.r, m.def.model.skin); g.sound('boom', m); g.shake(0.4); if (dist(m, me) < a.r + 0.3 && Math.abs(me.y - m.base) < 2.6) hurtPlayer(g, m.dmg * 1.5, m.level, { kind: 'area', from: m, hit: m.hit }); killMob(g, m); m.deadT = 9; }
    return true;
  }
  if (a.kind === 'burrow') {
    m.buried = a.t > 0.35 && a.t < a.time;
    m.dig = a.t < a.time ? Math.min(1, a.t / 0.5) : Math.max(0, 1 - (a.t - a.time) / 0.3);
    if (a.t < a.time) {
      if (a.t > 0.4 && a.t < a.time - 0.75) { walk(g, m, toward(g, m, me), 8.5, dt); a.x = m.x; a.z = m.z; if (dist(m, me) < 1.2 && Math.abs(me.y - m.base) < 2) a.time = Math.min(a.time, a.t + 0.75); }
      else if (!a.mark && a.t >= a.time - 0.75) { a.mark = true; danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 2.3, time: 0.75, dmg: m.dmg * 1.3, level: m.level, color: '#ffb05a', from: m, cancel: () => m.dead }); }
      if (Math.random() < 0.8) g.particles.burst(m.x, m.base + 0.1, m.z, { n: 3, color: ['#d8b878', '#b89858'], speed: 1.8, up: 2.6, size: 0.17, life: 0.6, spread: 0.6 });
    } else if (a.t > a.time + 0.4) { m.act = null; m.buried = false; m.dig = 0; m.cd.alt = rand(5, 8); m.cd.atk = 0.3; }
    return true;
  }
  if (a.kind === 'swoop') {
    const k = a.t / a.time;
    m.hov = m.ai.fly * Math.abs(1 - 2 * Math.min(1, k)) ** 1.4 + 0.35;
    m.dive = k < 0.5 ? 1 : 0;
    walkStraight(g, m, a.ang, 13 * dt);
    if (!a.hit && D < 1.3 && k > 0.25 && Math.abs(me.y - m.base) < 2.2) { a.hit = true; hurtPlayer(g, m.dmg * 1.15, m.level, { from: m, kind: 'melee', hit: m.hit }); }
    if (k >= 1) { m.act = null; m.dive = 0; m.cd.alt = rand(2.4, 4); }
    return true;
  }
  if (a.kind === 'zing') { // haar lied trekt je naar haar toe; raak je haar hard, dan stopt ze
    turn(m, angleTo(m, me), dt * 6);
    m.move = 0;
    if (a.t < a.time) {
      if (m.hp < a.hp) { m.act = null; m.cd.alt = rand(6, 9); g.float(m, 'Stil!', '#8fe8ff', 0.9); return true; }
      if (a.t > 0.35 && D > 2.6 && D < 19 && me === g.hero && !me.dead && me.inv < g.t) { const b = angleTo(me, m); g.area.space.move(me, Math.sin(b) * 3.7 * dt, Math.cos(b) * 3.7 * dt, 0.7); }
      if (Math.random() < dt * 26) { const k = Math.random(); g.particles.burst(m.x + (me.x - m.x) * k, m.y + 1.4 + Math.sin(g.t * 5 + k * 9) * 0.3, m.z + (me.z - m.z) * k, { n: 1, color: ['#8fe8ff', '#ff8ab0', '#ffe95a'], speed: 0.4, up: 0.3, size: 0.13, life: 0.7, gravity: 0, glow: 2.4, spread: 0.2 }); }
      return true;
    }
    if (!a.end) {
      a.end = true;
      if (D < 5) { danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 3.6, time: 0.7, dmg: m.dmg * 1.5, level: m.level, hit: 'slow', color: '#8fe8ff', from: m, cancel: () => m.dead }); g.sound('screech', m); swing(m, 1, () => {}, 'shot'); }
    }
    if (a.t > a.time + 0.8) { m.act = null; m.cd.alt = rand(6, 9); }
    return true;
  }
  if (a.kind === 'side') { walkStraight(g, m, a.ang, 11 * dt); if (a.t > 0.24) m.act = null; return true; }
  m.act = null;
  return false;
}
export function walkStraight(g, m, ang, s) {
  const x = m.x, z = m.z;
  if (!g.dungeon && !m.hov && bad(g, m, m.x + Math.sin(ang) * 0.8, m.z + Math.cos(ang) * 0.8)) return false;
  g.area.space.move(m, Math.sin(ang) * s, Math.cos(ang) * s, 1.1);
  const w = Math.hypot(m.x - x, m.z - z);
  m.walk += w;
  m.move = 1.4;
  return w > s * 0.5;
}

/** Kiest of er iets bijzonders gebeurt in plaats van gewoon aanvallen. */
function trySpecial(g, m, D) {
  const { ai, cd } = m, { me } = g, ang = angleTo(m, me), level = Math.abs(me.y - m.base) < 1.6;
  if (ai.explode && D < m.range + 0.6 && Math.abs(me.y - m.base) < 2.4) { m.act = { kind: 'fuse', t: 0, time: 0.95, r: ai.explode }; danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: ai.explode, time: 0.95, dmg: 0, level: 1, color: '#ff5a2e', cancel: () => m.dead && m.deadT < 9 }); g.sound('fuse', m); return true; }
  if (ai.charge && cd.alt <= 0 && D > 4.5 && D < 15 && level && (!g.dungeon || g.dungeon.paths.straight(m.x, m.z, me.x, me.z, 0.4))) { // niet door een kuil heen
    m.act = { kind: 'charge', t: 0, wind: 0.75, ang, speed: ai.charge.speed, time: ai.charge.time };
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len: ai.charge.speed * ai.charge.time + 1, w: m.r * 2 + 0.6, angle: ang, time: 0.75, dmg: 0, level: 1, color: '#ff8a3a', cancel: () => m.dead || !m.act });
    cd.alt = ai.charge.cd * rand(0.9, 1.4); g.sound(m.def.sound, m); return true;
  }
  if (ai.leap && cd.alt <= 0 && D > 3 && D < ai.leap.range && level) {
    const s = ai.leap.slam, k = Math.max(0, D - (s ? 0 : m.range * 0.6)) / D, x = m.x + (me.x - m.x) * k, z = m.z + (me.z - m.z) * k;
    if (g.area.space.free(x, z, m.r, g.area.floor(x, z, m.base + 2))) {
      m.act = { kind: 'leap', t: 0, wind: s ? 0.55 : 0.3, time: s ? 0.7 : 0.42, x0: m.x, z0: m.z, x, z, ang, high: s ? 3 : 1.4, slam: s };
      if (s) danger(g, { shape: 'circle', x, z, r: s, time: 1.25, dmg: m.dmg * 1.4, level: m.level, color: '#ff8a3a', from: m, hit: m.hit, boom: true, cancel: () => m.dead });
      cd.alt = ai.leap.cd * rand(0.9, 1.5); return true;
    }
  }
  if (ai.burrow && cd.alt <= 0 && D > 3.5 && D < 22) { m.act = { kind: 'burrow', t: 0, time: 3.4 }; g.sound('dig', m); return true; }
  if (ai.swoop && cd.alt <= 0 && D > 3 && D < 12 && (!g.dungeon || level)) { m.act = { kind: 'swoop', t: 0, time: 1, ang }; g.sound(m.def.sound, m); return true; }
  if (ai.blink && cd.alt <= 0 && (ai.behind ? D > 2.5 && D < 14 : D < 5)) { cd.alt = rand(4.5, 7); if (blinkTo(g, m, ai.behind ? me.yaw : rand(0, 6.28), ai.behind ? 1.7 : 10)) { cd.atk = 0.35; return true; } }
  if (ai.lure && cd.alt <= 0 && D > 4 && D < 16 && me === g.hero && seesMe(g, m)) { m.act = { kind: 'zing', t: 0, time: 2.6, hp: m.hp - m.maxHp * 0.1 }; g.sound('zang', m); g.tip('sirene', 'Een sirene zingt en trekt je naar zich toe. Loop weg van het lied, of raak haar hard, dan stopt ze.'); return true; }
  if (ai.dodge && me.atk && me.atk.k < 0.35 && D < 4 && cd.alt <= 0) { cd.alt = rand(1.6, 3); m.act = { kind: 'side', t: 0, ang: ang + (Math.random() < 0.5 ? 1.9 : -1.9) }; return true; }
  if (ai.pool && cd.alt <= 0 && D < 13) {
    cd.alt = rand(6, 9);
    const x = me.x, z = me.z;
    swing(m, 1, () => { danger(g, { shape: 'circle', x, z, r: 2.4, time: 0.7, dmg: m.dmg * 0.5, level: m.level, hit: 'poison', color: '#8fe04a', from: m, fx: (e) => pool(g, { x, z, y: e.y, r: 2.4, time: 5, kind: 'gif', dps: m.dmg * 0.35, level: m.level }) }); g.sound('splash', m); }, 'shot');
    return true;
  }
  if (ai.heal && cd.alt <= 0) {
    const f = g.mobs.find((n) => !n.dead && n !== m && !n.boss && n.hp < n.maxHp * 0.7 && dist(n, m) < 12);
    if (f) { cd.alt = rand(5, 8); swing(m, 1.1, () => { if (f.dead) return; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.3); g.float(f, 'Genezen', '#7aff9a', 0.9); g.fx.bolt({ x: m.x, y: m.y + 1.5, z: m.z }, { x: f.x, y: f.y + f.h * 0.5, z: f.z }, '#7aff9a', 0.3); g.sound('heal', f); }, 'shot'); return true; }
  }
  if (ai.summon && cd.alt <= 0 && g.mobs.filter((n) => n.owner === m && !n.dead).length < 3) {
    cd.alt = rand(8, 12);
    swing(m, 1.3, () => { for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), x = m.x + Math.sin(a) * 2.2, z = m.z + Math.cos(a) * 2.2; if (landing(g, x, z, 0.5, m.base) === null) continue; const c = makeMob(g, ai.summon, x, z, { level: Math.max(1, m.level - 2), minion: true, awake: true, room: m.room, tiny: true }); c.owner = m; puff(g, c, ['#7aff9a', '#2a4a3a']); } g.sound('summon', m); }, 'shot');
    return true;
  }
  return false;
}

/** Aantal vijanden dat tegelijk van dichtbij mag uithalen; de rest draait om je heen. */
const SLOTS = 3;

function think(g, m, dt) {
  const { me } = g, D = dist(m, me), { cd } = m;
  for (const k in cd) cd[k] -= dt;
  const hidden = me.hidden > g.t || me.dead || (g.safe && !m.boss);

  // Zien en vergeten
  if (!m.awake) {
    m.look -= dt;
    // Een reus laat je met rust tot je sterk genoeg bent of te dichtbij komt.
    const sense = hidden ? 0 : m.giant && g.p.level < m.level ? 7 : clamp(13 + (m.level - g.p.level) * 0.35, 6, 16) + (g.night > 0.5 ? 2 : 0) + (me.horse ? 3 : 0);
    if (m.look <= 0) {
      m.look = 0.3;
      if (D < sense && Math.abs(me.y - m.base) < 9 && (Math.abs(angleDiff(angleTo(m, me), m.yaw)) < 1.9 || D < 6) && seesMe(g, m)) wake(g, m);
    }
    // Rondscharrelen
    if (cd.move <= 0) { cd.move = rand(2.5, 6); const a = rand(0, 6.28), r = rand(0, m.camp ? m.camp.r : 7); m.goal = Math.random() < 0.7 ? { x: m.home.x + Math.sin(a) * r, z: m.home.z + Math.cos(a) * r } : null; }
    if (m.goal && dist(m, m.goal) > 0.6) walk(g, m, toward(g, m, m.goal), m.def.speed * 0.38, dt); else { m.goal = null; m.move *= 0.8; }
    if (m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.08 * dt);
    return;
  }
  const far = dist(m, m.home), lost = hidden || D > 38 || (!g.dungeon && far > 46);
  if (lost) { m.lose = (m.lose || 0) + dt; if (m.lose > (hidden ? 0.6 : 2.5) || far > 60) { m.awake = false; m.lose = 0; m.goal = { ...m.home }; cd.move = 9; m.atk = null; return; } } else m.lose = 0;

  if (!m.act && quirks(g, m, dt)) return;
  if (special(g, m, dt, D)) return;
  m.dive = 0;
  if (m.task) { if (m.task(dt)) return; m.task = null; m.leap = 0; } // even iets anders te doen dan vechten
  const ang = angleTo(m, me), near = Math.abs(me.y - m.base) < (g.dungeon ? Math.min(2, m.h + 0.6) : m.h + 1);

  if (m.atk) {
    if (m.atk.t < m.atk.dur * 0.55) turn(m, ang, dt * 5);
    if (m.atk.kind === 'melee' && D > m.range * 0.7 && m.atk.t < m.atk.dur * 0.6) walk(g, m, ang, m.speed * 0.45, dt, false);
    else m.move *= 0.8;
    return;
  }

  if (m.ai.flee) { // schatgoblin: rent weg en verdwijnt
    m.left = (m.left ?? 26) - dt;
    walk(g, m, ang + Math.PI + Math.sin(g.t * 1.3 + m.t) * 0.7, m.speed * (D < 14 ? 1 : 0.6), dt);
    if (Math.random() < dt * 5) g.particles.burst(m.x, m.y + 1, m.z, { n: 3, color: ['#ffcf3e', '#ffe98a'], speed: 1, up: 1, size: 0.09, glow: 2 });
    if (m.left <= 0) { puff(g, m, ['#ffcf3e', '#c56bff']); g.ui.msg('De schatgoblin is ontsnapt!', '#ffcf3e'); removeMob(g, m); }
    return;
  }

  if (trySpecial(g, m, D)) return;

  if (m.ai.shot) {
    m.look -= dt;
    if (m.look <= 0) { m.look = 0.25; m.sees = D < 26 && seesMe(g, m); }
    const want = m.range * 0.72;
    if (m.sees && cd.shot <= 0 && D < m.range + 3) { turn(m, ang, 9); shoot(g, m); return; }
    if (!m.sees || D > want + 2.5) walk(g, m, toward(g, m, me), m.speed, dt);
    else if (D < 5.5) { walk(g, m, ang + Math.PI, m.speed * 0.85, dt, false); turn(m, ang, dt * 8); }
    else { if (cd.move <= 0) { cd.move = rand(1.2, 2.6); m.strafe = pick([-1, 0, 1]); } if (m.strafe) { walk(g, m, ang + (m.strafe * Math.PI) / 2, m.speed * 0.45, dt, false); } else m.move *= 0.8; turn(m, ang, dt * 8); }
    return;
  }

  // Dichtbij vechten: op je af, of eromheen draaien tot er een plek vrij is.
  const busy = g.mobs.reduce((n, o) => n + (o !== m && o.atk?.kind === 'melee' ? 1 : 0), 0), reach = m.range + 0.1, hop = m.ai.hop;
  if (D < reach && near) {
    turn(m, ang, dt * 8);
    if (cd.atk <= 0 && busy < SLOTS && Math.abs(angleDiff(ang, m.yaw)) < 0.7) { melee(g, m); if (Math.random() < 0.25) g.sound(m.def.sound, m); } else if (busy >= SLOTS) walk(g, m, ang + 1.7 * (m.t % 2 > 1 ? 1 : -1), m.speed * 0.4, dt, false);
    else m.move *= 0.8;
    return;
  }
  if (m.ai.fly) m.hov += ((D < 4 ? Math.min(m.ai.fly, 0.75) : m.ai.fly) - m.hov) * Math.min(1, dt * 3);
  if (busy >= SLOTS && D < reach + 2.6 && near) { walk(g, m, ang + 1.4 * (m.t % 2 > 1 ? 1 : -1), m.speed * 0.5, dt, false); turn(m, ang, dt * 8); return; }
  if (hop) { m.hopT = ((m.hopT || 0) + dt * 1.7) % 1; if (m.hopT < 0.62) walk(g, m, toward(g, m, me), m.speed * 1.7, dt); else m.move = 0; return; }
  // Een roedel komt van meerdere kanten.
  const flank = m.ai.pack && D > 5 ? Math.sin(m.t) * 0.55 : 0;
  walk(g, m, toward(g, m, me) + (g.dungeon && m.lead !== me ? 0 : flank), m.speed, dt);
}

/** Maakt een vijand alert, en zijn vrienden in de buurt ook. */
export function wake(g, m, loud = true) {
  if (m.awake || m.dead) return;
  m.awake = true;
  m.cd.atk = Math.max(m.cd.atk, 0.4);
  if (loud) { g.sound(m.def.sound, m); m.alert = g.t; }
  if (loud) for (const n of g.mobs) if (n !== m && !n.awake && dist(n, m) < (n.kind === m.kind || n.camp ? 12 : 6) && !n.boss) wake(g, n, false);
  g.p.seen[m.kind] = 1;
}

export function updateMob(g, m, dt) {
  const { me } = g, D = dist(m, me), rig = m.rig;
  m.t += dt;
  if (m.dead && m.spared) { // hij staat op, en lost op in het licht
    m.deadT += dt;
    const down = 1 - Math.min(1, m.deadT / 0.7);
    rig.animate({ t: m.t, walk: 0, move: 0, atk: 0, hover: 0, kneel: down });
    rig.group.rotation.set(0, m.yaw, 0);
    rig.group.position.y = m.base - (m.def.model.kind === 'humanoid' ? 0 : down * m.h * 0.1);
    rig.group.scale.setScalar(Math.max(0.01, 1 - Math.max(0, m.deadT - 2.2) * 2.4));
    if (m.deadT > 0.8) g.particles.burst(m.x, m.base + rand(0, m.h), m.z, { n: 3, color: ['#fff6d0', '#8fe8ff', '#ffe08a'], speed: 0.8, up: 2.2, size: 0.12, life: 1.2, gravity: -0.6, glow: 2.4, spread: m.r });
    if (m.deadT > 2.7) removeMob(g, m);
    return;
  }
  if (m.dead && m.def.sleeps) { // moe gespeeld: ze blijft nog een poosje liggen slapen
    m.deadT += dt;
    rig.slaap = Math.min(1, m.deadT / 1.4);
    rig.group.position.set(m.x, m.base, m.z);
    rig.group.scale.setScalar(Math.max(0.01, Math.min(1, (m.deadT > 240 ? 240.4 - m.deadT : 1) * 2.5)));
    rig.animate({ t: m.t, walk: 0, move: 0, atk: 0, hover: 0 });
    if (Math.random() < dt * 0.5) { g.float(m, 'Zzz', '#ffe8c0', 1); if (D < 22) g.sound('spin', m); }
    if (m.deadT > 240.4) removeMob(g, m);
    return;
  }
  if (m.dead) {
    m.deadT += dt;
    const k = Math.min(1, m.deadT / 0.35);
    rig.group.rotation.x = m.boss ? 0 : -k * 1.45 * (m.def.model.kind === 'humanoid' || m.def.model.kind === 'beast' ? 1 : 0);
    rig.group.position.y = m.base + (m.boss ? -m.deadT * 0.9 : m.hov * (1 - k));
    rig.group.scale.setScalar(Math.max(0.01, 1 - Math.max(0, m.deadT - (m.boss ? 1.6 : 0.7)) * 2.4));
    if (m.boss && Math.random() < 0.5) g.particles.burst(m.x, m.base + rand(0, m.h), m.z, { n: 4, color: [m.blood, '#ffe9a0'], speed: 3, up: 2, size: 0.2, life: 0.8, glow: 1.6, spread: m.r });
    if (m.deadT > (m.boss ? 2.1 : 1.15)) removeMob(g, m);
    return;
  }
  tickStatus(g, m, dt);
  if (m.doom) updateDoom(g, m);
  if (m.dead) return;
  if (still(g, m)) { // de tijd staat stil: hij blijft precies zo hangen
    m.t -= dt;
    m.flash -= dt;
    rig.skin(m.flash > 0 ? flash : STILL);
    if (Math.random() < 0.05) g.particles.burst(m.x, m.y + m.h * 0.6, m.z, { n: 1, color: '#ffe8b8', speed: 0.2, up: 0.1, size: 0.08, life: 1.2, gravity: 0, glow: 2, spread: m.r });
    return;
  }

  // Terugslag
  if (m.kx || m.kz) { g.area.space.move(m, m.kx * dt, m.kz * dt, 1.1); const f = Math.max(0, 1 - dt * 7); m.kx *= f; m.kz *= f; if (Math.abs(m.kx) + Math.abs(m.kz) < 0.3) m.kx = m.kz = 0; }

  const stuck = has(g, m, 'freeze') || has(g, m, 'stun');
  if (!stuck) {
    if (m.boss) bossThink(g, m, dt, D); else think(g, m, dt);
    if (m.gone) return;
    if (m.atk) { const a = m.atk; a.t += dt * (has(g, m, 'slow') ? 0.7 : 1); if (!a.done && a.t >= a.dur * 0.6) { a.done = true; a.strike(); } if (a.t >= a.dur) m.atk = null; }
  } else { m.move = 0; m.charge = 0; if (m.act && m.act.kind !== 'leap') { if (m.boss) stopBoss(m); m.act = null; m.buried = false; m.dig = 0; } }
  if (m.dead) return;

  // Hoogte: over de grond of zwevend
  if (m.drop > 0) m.hov = m.drop = Math.max(0, m.drop - dt * 7); // zijn ballon is geknapt
  const wing = g.dungeon && m.over;
  let f = Math.max(g.area.floor(m.x, m.z, m.base + 1.3), (m.liftT -= dt) > 0 ? m.lift : -1e9);
  if (f < WATER + 1 && m.hov > 0.4 && !g.dungeon && g.world.land.float) { const y = m.brink?.y ?? me.y; f = m.awake ? clamp(me.y, y - 14, y + 14) : y; } // wie vliegt, valt niet in de wolken
  const swims = m.ai.swim && !g.dungeon && g.world.land.deep;
  if (swims) f = Math.max(f, m.awake ? Math.min(me.y, WATER - 1.9) : f + (m.idle ??= rand(0.4, 4))); // wie zwemt, komt naar je toe, hoe hoog je ook zit
  m.base += clamp(f - m.base, (swims ? -3.4 : wing ? -5 : -14) * dt, (swims ? 3.4 : wing ? 6 : 9) * dt);
  m.y = m.base + m.hov + (m.leap || 0);
  if (!g.dungeon && g.world.land.float) { if (f > WATER + 1 && !m.leap && Math.abs(f - m.base) < 1) m.brink = { x: m.x, y: f, z: m.z }; else if (m.base < WATER - 2.6 && !m.leap) return lost(g, m, killMob, removeMob); }
  if (m.elite?.some((e) => e.aura) && D < 2.6 && !g.safe) { m.auraT = (m.auraT || 0) + dt; if (m.auraT > 0.8) { m.auraT = 0; hurtPlayer(g, m.dmg * 0.16, m.level, { kind: 'dot', from: m }); } }

  // Kringen in ondiep water, ook van wie je niet kunt zien
  if (!g.dungeon && D < 45 && m.base < WATER && m.hov < 0.3 && !m.leap && Math.abs(m.walk - (m.ringAt ?? -9)) > 0.9) { m.ringAt = m.walk; g.world.sea?.userData.ring(m.x, m.z, Math.min(0.9, m.r * 0.8)); }

  // Beeld
  const vis = D < 95 && !m.hide;
  rig.group.visible = vis;
  if (m.lamp) { m.lamp.x = m.x; m.lamp.y = m.y + 0.8; m.lamp.z = m.z; m.lamp.power = vis && !m.buried ? 5 : 0; }
  if (!vis) return;
  rig.group.position.set(m.x, m.base + (m.leap || 0), m.z);
  rig.group.rotation.set(0, m.yaw, stuck && has(g, m, 'stun') ? Math.sin(g.t * 9) * 0.07 : 0);
  const low = (m.low = m.kneel ? Math.min(1, (m.low || 0) + dt * 2.6) : 0); // op zijn knieën
  if (low && m.def.model.kind !== 'humanoid') { rig.group.position.y -= low * m.h * 0.1; rig.group.rotation.x = low * 0.16; }
  if (m.fuse) rig.group.scale.setScalar(1 + Math.abs(Math.sin(m.fuse * 14)) * 0.14);
  m.flash -= dt;
  rig.skin(m.flash > 0 || (m.fuse && Math.sin(m.fuse * 22) > 0.3) ? flash : has(g, m, 'freeze') ? FROZEN : has(g, m, 'poison') ? POISON : has(g, m, 'curse') ? CURSED : m.skin || null);
  if (D > 55 && (m.skipA = !m.skipA)) return;
  const eye = me.y + 1.4 - (m.y + rig.eye);
  rig.animate({ slump: m.slack > g.t ? 1 : 0, t: stuck ? 0 : m.t, walk: m.walk, move: Math.max(0, m.move), atk: m.atk ? m.atk.t / m.atk.dur : 0, hover: m.hov, look: m.awake ? clamp(eye / Math.max(2, D), -0.6, 0.6) : 0, hop: m.ai.hop ? (m.awake && m.hopT < 0.62 ? m.hopT / 0.62 : 0) : m.act?.kind === 'leap' ? clamp((m.act.t - m.act.wind) / m.act.time, 0, 0.99) : 0, dive: m.dive, charge: m.charge, buried: m.dig, breath: m.breath, kneel: low, lean: m.act?.kind === 'charge' && !m.charge ? 0.25 : 0, block: m.blockT > g.t });
  if (m.move > 0) m.move = Math.max(0, m.move - dt * 3);
  if (has(g, m, 'stun') && Math.random() < 0.3) g.particles.burst(m.x, m.y + m.h + 0.2, m.z, { n: 1, color: '#ffe95a', speed: 0.8, up: 0.4, size: 0.08, life: 0.5, gravity: 0, glow: 2, spread: 0.3 });
  if (m.elite && Math.random() < 0.12) g.particles.burst(m.x, m.y + 0.3, m.z, { n: 1, color: m.halo, speed: 0.4, up: 1.2, size: 0.09, life: 0.8, gravity: -0.4, glow: 2, spread: m.r });
}

/** Duwt vijanden uit elkaar zodat ze niet in elkaar staan. */
export function separate(g) {
  const L = g.mobs;
  for (let i = 0; i < L.length; i++) {
    const a = L[i];
    if (a.dead || a.buried) continue;
    for (let j = i + 1; j < L.length; j++) {
      const b = L[j];
      if (b.dead || b.buried) continue;
      const dx = b.x - a.x, dz = b.z - a.z, min = (a.r + b.r) * 0.95, d2 = dx * dx + dz * dz;
      if (d2 >= min * min || Math.abs(a.y - b.y) > 2) continue;
      const d = Math.sqrt(d2) || 0.01, p = (min - d) * 0.3, wa = b.boss ? 1 : a.boss ? 0 : 0.5;
      g.area.space.move(a, (-dx / d) * p * 2 * wa, (-dz / d) * p * 2 * wa, 1.1);
      g.area.space.move(b, (dx / d) * p * 2 * (1 - wa), (dz / d) * p * 2 * (1 - wa), 1.1);
    }
    // Niet in de speler staan
    const { me } = g, dx = a.x - me.x, dz = a.z - me.z, min = a.r + me.r - 0.05, d = Math.hypot(dx, dz);
    if (d < min && Math.abs(a.y - me.y) < 1.6 && !a.charge && !me.dead) g.area.space.move(a, (dx / (d || 1)) * (min - d) * 0.6, (dz / (d || 1)) * (min - d) * 0.6, 1.1);
  }
}
