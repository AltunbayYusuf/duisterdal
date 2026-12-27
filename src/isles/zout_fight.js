// De gevechten van de Spiegelvlakte: de beelden, het licht, de scherven en de twee helften van koningin Hannah, de lijsten
// waar ze doorheen loopt, de walvis onder het zout, en de krachten van de gear die je hier vindt.
import * as THREE from 'three';
import { sharedGeo } from '../gfx/build.js';
import { MIRRORED, PLAIN, layer, reflection } from '../gfx/mirror.js';
import { glowing, solid } from '../gfx/material.js';
import { heroModel } from '../gfx/gear.js';
import { makeModel } from '../gfx/models.js';
import { outfit } from '../gfx/self.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, clamp, dist, pick, rand } from '../core/util.js';
import { act, ringShot } from '../game/bosses.js';
import { gone, open } from '../game/bossroom.js';
import { hurtMob, hurtPlayer } from '../game/combat.js';
import { jumpTo, swing, turn, walk } from '../game/mobs.js';
import { RAY, light } from '../game/quirks.js';
import { onEvent } from '../game/quests.js';
import { mobStats } from '../game/rules.js';
import { danger, wave } from '../game/shots.js';
import { stopTime } from '../game/still.js';
import { WATER } from '../world/terrain.js';

const { sin, cos, abs, floor, hypot, max, min, PI } = Math, PINK = '#ff9ac8', ICE = '#cfeaff', GOLD = '#e8bf6a', SHARDS = ['#dff0ff', '#ffd0e8', '#ffffff', '#b8d8f4'];
const awake = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && m.awake && dist(m, g.me) < r + m.r);
/** Een punt r meter van o in richting a. */
const from = (o, a, r) => ({ x: o.x + sin(a) * r, z: o.z + cos(a) * r });
/** Glasscherven op plek p, y meter boven de grond. */
const shatter = (g, p, y, n = 26, o = {}) => g.particles.burst(p.x, y, p.z, { n, color: SHARDS, speed: 4, up: 2.8, size: 0.13, life: 0.9, glow: 1.3, ...o });
/** Zolang ze met haar spiegels bezig is, staan haar helpers stil. */
const hush = (g, m, time) => { for (const n of g.mobs) if (n.owner === m && !n.dead) stopTime(g, n, time); };

// ---------- Aanvallen van koningin Hannah ----------
/** Zet een van haar beelden neer. Je kunt het kapotslaan, maar dat is niet altijd verstandig. */
function stand(D, o) {
  o.mesh.position.set(o.x, o.y, o.z);
  D.group.add(o.mesh);
  o.body = D.space.add({ x: o.x, z: o.z, r: 0.62, bottom: o.y - 0.3, top: o.y + 3 });
  D.breakables.push(o);
  return o;
}
/** Hoe het licht van muur naar muur kaatst: punten in de wereld, te beginnen bij m. */
function bounce(k, m, a, n) {
  const W = 10.9, q = k.local(m).map((v) => clamp(v, -W, W)), d = [sin(a) * k.rx + cos(a) * k.rz, sin(a) * k.ax + cos(a) * k.az], pts = [k.P(...q)];
  for (let i = 0; i < n; i++) {
    const t = [0, 1].map((j) => (abs(d[j]) < 1e-4 ? 1e9 : ((d[j] > 0 ? W : -W) - q[j]) / d[j])), j = t[0] < t[1] ? 0 : 1;
    q[0] += d[0] * t[j]; q[1] += d[1] * t[j];
    d[j] *= -1;
    pts.push(k.P(...q));
  }
  return pts;
}
const SHARD = [[0.62, 1.5, 0.1, 0, 0.75, 0, '#e4f2fc', T.MIRROR, { r: [0.1, 0, 0.12], glow: 0.2 }], [0.34, 1, 0.1, 0.3, 0.5, 0.06, '#ffd0e8', T.FACET, { r: [-0.1, 0.4, -0.3], glow: 0.5 }]];

export const SPECIALS = {
  /** Ze staat er ineens met zijn vieren of vijven. Alleen de echte heeft een spiegelbeeld in de vloer. */
  beelden(g, m) {
    const D = g.dungeon, k = D?.trick;
    if (!k?.fakes || D.breakables.some((o) => o.type === 'beeld')) return ringShot(g, m, 16), act(m, 1.4);
    const n = m.phase > 1 ? 5 : 4, TIME = 5.6, y = m.base, c = k.P(0, 0), spot = (i) => from(c, a0 + (i * 2 * PI) / n, 6.2), real = floor(Math.random() * n), start = g.t, once = {};
    let a0 = rand(0, 6.28);
    for (let i = 0; i < 14 && Array.from({ length: n }, (_, j) => spot(j)).some((p) => dist(p, g.hero) < 2.6); i++) a0 += 0.23;
    hush(g, m, TIME + 1.3);
    shatter(g, m, y + 1.6, 40);
    const list = [];
    for (let i = 0; i < n; i++) {
      const p = spot(i);
      shatter(g, p, y + 1.6, 18);
      if (i === real) jumpTo(g, m, p.x, p.z);
      else { const rig = k.fakes[list.length]; list.push(stand(D, { type: 'beeld', ...p, y, r: 0.85, h: 3.2, mesh: rig.group, rig, m, once })); }
    }
    const here = () => list.filter((o) => D.breakables.includes(o));
    const clear = () => { for (const o of here()) { D.smash(o); shatter(g, o, o.y + 1.4, 22); } };
    let fired = false;
    act(m, TIME + 1.25, (dt, t) => {
      const { hero } = g;
      m.yaw = angleTo(m, hero);
      m.breath = clamp((t - TIME + 0.9) / 0.8, 0, 1);
      for (const o of here()) { o.mesh.rotation.y = angleTo(o, hero); o.rig.animate({ t: m.t, walk: 0, move: 0, atk: 0, breath: m.breath, look: clamp((hero.y + 1.4 - (y + o.rig.eye)) / max(2, dist(o, hero)), -0.6, 0.6) }); }
      if (t > 0.3 && m.struck > start + 0.3) { // gevonden
        clear();
        m.st.stun = { until: g.t + 2.8, dps: 0, tick: 0 };
        m.atk = null;
        g.sound('glas', m);
        g.sound('parry', m);
        g.popup('Gevonden! Ze is even versuft!', '#ffe95a');
        return true;
      }
      if (t < TIME || fired) return false;
      // Te laat: alles wat er nog staat, schiet tegelijk
      fired = true;
      g.sound('schitter', m);
      for (const o of [m, ...here()]) {
        const a = angleTo(o, hero), to = from(o, a, 15);
        danger(g, { shape: 'line', x: o.x, z: o.z, y, len: 15, w: 1, angle: a, time: 0.95, dmg: m.dmg * 0.95, level: m.level, color: PINK, from: m, once, cancel: gone(m), fx: () => light(g, { x: o.x, y: y + 1.5, z: o.z }, { ...to, y: y + 1 }, '#ffe0f4', 0.3, 0.3) });
      }
      return false;
    });
    m.act.alone = true;
    m.act.end = clear;
    g.sound('klank', m);
    g.popup('Welke is de echte?', PINK);
    g.tip('beelden', 'Kijk naar de vloer! Alleen de echte Hannah heeft een spiegelbeeld: een meisje van negen met een strik. Raak haar en ze is versuft. Sla je een nepbeeld stuk, dan ontploft het.');
  },

  /** Licht uit haar handspiegel, dat van muur naar muur kaatst. */
  lichtstraal(g, m) {
    const k = g.dungeon?.trick;
    if (!k) return ringShot(g, m, 18), act(m, 1.4);
    const WARN = 1.3, GAP = 1.1, y = m.base, n = m.phase;
    const shine = () => {
      if (gone(m)() || m.kneel) return;
      const h = g.hero, a = angleTo(m, { x: h.x + h.vx * 0.3, z: h.z + h.vz * 0.3 }) + rand(-0.05, 0.05), pts = bounce(k, m, a, m.phase + 2), once = {}, up = (p) => ({ x: p.x, y: y + 1.35, z: p.z });
      m.yaw = a;
      g.sound('schitter', m);
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i], len = dist(p, q);
        if (len < 0.3) continue;
        light(g, up(p), up(q), PINK, WARN, 0.035);
        danger(g, { shape: 'line', x: p.x, z: p.z, y, len, w: 1.1, angle: angleTo(p, q), time: WARN + i * 0.04, dmg: m.dmg * 0.85, level: m.level, color: '#ffc0e4', from: m, once, cancel: gone(m), fx: () => { light(g, up(p), up(q), '#fff4fb', 0.34, 0.36); g.particles.burst(q.x, y + 1.3, q.z, { n: 12, color: SHARDS, speed: 3, up: 0.6, size: 0.1, life: 0.5, glow: 2.4 }); if (i === 1) { g.sound('glas', m); g.shake(0.15); } } });
      }
    };
    for (let i = 0; i < n; i++) g.after(i * GAP, shine);
    act(m, WARN + (n - 1) * GAP + 0.4, (dt, t) => { m.breath = min(1, t * 2.4); });
    g.tip('lichtstraal', 'Het licht uit haar handspiegel kaatst van muur naar muur. Volg de dunne streep, en ga staan waar hij niet komt.');
  },

  /** Glas dat uit het plafond valt, even blijft staan, en dan terugvliegt naar wie het gegooid heeft. */
  scherven(g, m) {
    const { hero } = g, n = 6 + m.phase, y = m.base, once = {}, back = {}, land = (i) => 1.1 + i * 0.13, HOME = land(n - 1) + 1.1, WARN = 1, list = [];
    for (let i = 0; i < n; i++) for (let t = 0; t < 9; t++) {
      const x = hero.x + (i ? rand(-7, 7) : hero.vx * 0.4), z = hero.z + (i ? rand(-7, 7) : hero.vz * 0.4);
      if (!open(g, x, z) || list.some((o) => hypot(o.x - x, o.z - z) < 1.9)) continue;
      const p = { x, z }, time = land(i), o = new THREE.Mesh(sharedGeo(SHARD), solid), all = HOME + WARN + 0.24, turned = rand(0, 6);
      list.push(p);
      danger(g, { shape: 'circle', x, z, y, r: 1.5, time, dmg: m.dmg * 0.75, level: m.level, color: '#cfe4ff', from: m, once, cancel: gone(m), fx: () => { g.sound('glas', p); shatter(g, p, y + 0.3, 12); } });
      o.castShadow = true;
      g.fx.add(o, all, (q) => { const s = q * all, f = max(0, time - s), h = clamp((s - HOME - WARN) / 0.24, 0, 1); o.position.set(x + (m.x - x) * h, y - 0.12 + f * 16 + h * 1.4, z + (m.z - z) * h); o.rotation.set(h * 1.4, h ? angleTo(p, m) : turned + (s > HOME ? sin(s * 50) * 0.06 : 0), 0); });
      break;
    }
    g.after(HOME, () => {
      if (gone(m)() || m.kneel) return;
      g.sound('schitter', m);
      for (const p of list) { const len = dist(p, m); if (len > 1) danger(g, { shape: 'line', x: p.x, z: p.z, y, len, w: 0.75, angle: angleTo(p, m), time: WARN, dmg: m.dmg * 0.8, level: m.level, color: PINK, from: m, once: back, cancel: gone(m) }); }
      g.after(WARN, () => { if (!gone(m)()) { g.sound('whoosh', m); shatter(g, m, y + 1.8, 24); } });
    });
    swing(m, 1.2, () => g.sound('cast', m), 'shot');
    act(m, HOME + WARN + 0.3, (dt, t) => { turn(m, angleTo(m, g.me), dt * 2); m.breath = clamp(min(t * 2, 1) * (t < 1 ? 1 : t > HOME ? 1 : 0.4), 0, 1); });
    g.tip('scherven', 'De scherven blijven even in de vloer staan, en vliegen dan terug naar Hannah. Ga niet tussen haar en een scherf in staan.');
  },

  /** De kamer is twee helften. Wat je aan de overkant ziet, gebeurt aan jouw kant ook. */
  helften(g, m) {
    const k = g.dungeon?.trick;
    if (!k) return ringShot(g, m, 18), act(m, 1.4);
    const S = 3.75, WARN = m.phase > 2 ? 2.3 : 2.7, y = m.base, once = {}, { hero } = g, [u, v] = k.local(hero), hu = clamp(floor(abs(u) / S), 0, 2), hv = clamp(floor((v + 11.25) / S), 0, 5);
    // Eén veilig vak is altijd vlakbij, en nog drie ergens anders
    const cells = [], near = pick([[hu, hv + 1], [hu, hv - 1], [hu + 1, hv], [hu - 1, hv]].filter(([a, b]) => a >= 0 && a < 3 && b >= 0 && b < 6)), safe = new Set([`${near}`]);
    while (safe.size < 5) safe.add(`${floor(Math.random() * 3)},${floor(Math.random() * 6)}`);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) if (!safe.has(`${a},${b}`)) cells.push([a, b]);
    /** Vak (a, b) op helft s, als baan van S bij S. */
    const box = ([a, b], s) => { const p = k.P(s * (a + 0.5) * S, b * S - 11.25); return { shape: 'line', ...p, y, len: S, w: S, angle: k.yaw + PI }; };
    const show = (s, time, color) => cells.map((c) => g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { ...box(c, s), len: S - 0.24, w: S - 0.24, time, stay: 0.12, color }));
    for (const s of [-1, 1]) for (const c of cells) danger(g, { ...box(c, s), len: S - 0.3, w: S - 0.3, time: WARN, dmg: m.dmg * 1.05, level: m.level, from: m, once, quiet: true, cancel: gone(m), fx: (e) => { const p = from(e, e.angle, S / 2); g.particles.burst(p.x, y + 0.2, p.z, { n: 9, color: SHARDS, speed: 2, up: 5.4, size: 0.17, life: 0.6, glow: 1.6, spread: 1.2 }); } });
    hush(g, m, WARN + 0.3);
    let side = 0, marks = [], late = false;
    const wipe = () => { for (const o of marks) g.fx.remove(o); marks = []; };
    act(m, WARN + 0.5, (dt, t) => {
      m.breath = min(1, t * 1.6);
      const now = k.local(g.hero)[0] < 0 ? -1 : 1;
      if (t < WARN - 0.55 && now !== side) { side = now; wipe(); marks = show(-side, WARN - t, PINK); } // altijd aan de overkant van waar jij staat
      if (t >= WARN - 0.55 && !late) { late = true; marks.push(...show(side || 1, WARN - t, '#ff5a7a')); }
      if (t >= WARN && !m.act.hit) { m.act.hit = true; g.sound('glas', m); g.sound('thud', m); g.shake(0.4); }
    });
    m.act.alone = true;
    m.act.end = () => { if (gone(m)()) wipe(); };
    g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'line', ...k.P(0, -11), y, len: 22, w: 0.16, angle: k.yaw + PI, time: 0.2, stay: WARN, color: '#ffffff' });
    g.sound('klank', m);
    g.popup('Kijk naar de overkant!', PINK);
    g.tip('helften', 'De kamer is twee helften van een spiegel. De vakken die je aan de overkant ziet oplichten, gaan straks aan jouw kant ook stuk. Zoek in gedachten je eigen spiegelbeeld op, en stap naar een leeg vak.');
  },

  /** Ze stapt in een van haar spiegels en wandelt van lijst naar lijst, tot ze ergens even blijft staan. */
  lijst(g, m) {
    const k = g.dungeon?.trick, f = k?.list;
    if (!k?.image) return ringShot(g, m, 18), act(m, 1.4);
    const n = f.length, y = m.base, step = [0.36, 0.32, 0.28][m.phase - 1], dir = pick([-1, 1]), whole = () => f.map((q, i) => i).filter((i) => !(f[i].at > k.t));
    let i = whole().sort((a, b) => dist(f[a].front, m) - dist(f[b].front, m))[0], next = 0.5, steps = 0, stay = 0;
    const walk = 4 + floor(Math.random() * 6); // zoveel lijsten loopt ze zeker langs
    if (i === undefined) return SPECIALS.lichtstraal(g, m);
    hush(g, m, 7);
    shatter(g, m, y + 1.6, 30);
    g.sound('schitter', m);
    m.hide = true;
    m.immune = g.t + 12;
    const leave = () => { m.hide = false; m.immune = 0; k.open = -1; k.image.group.visible = false; };
    act(m, 12, (dt, t) => {
      const q = f[i];
      m.x = q.front.x; m.z = q.front.z; m.yaw = q.a;
      k.seat(i, t, stay ? 0 : 1);
      if (stay) {
        if ((stay -= dt) > 0) return false;
        // Te laat: ze stapt er zelf uit, met een hele vloer scherven
        leave();
        jumpTo(g, m, q.front.x, q.front.z);
        ringShot(g, m, m.phase > 1 ? 18 : 14, rand(0, 1), 9.5, 0.6);
        return true;
      }
      if ((next -= dt) > 0) return false;
      const D = dist(f[i].front, g.hero);
      if (steps >= walk && !(f[i].at > k.t) && ((D > 2.6 && D < 12.5) || steps > walk + 8)) {
        stay = max(1.7, (D - 1.6) / 4.4 + 0.95);
        k.open = i;
        g.sound('klank', f[i].front);
        g.fx.ring(f[i].front.x, y + 0.2, f[i].front.z, 1.8, { color: PINK, time: 0.5, size: 0.2 });
        return false;
      }
      do i = (i + dir + n) % n; while (f[i].at > k.t && whole().length); // een kapotte lijst slaat ze over
      steps++;
      next = step;
      if (steps % 2) g.sound('step', f[i].front);
      return false;
    });
    m.act.alone = true;
    m.act.end = leave;
    g.popup('Ze loopt door haar spiegels!', PINK);
    g.tip('lijst', 'Hannah wandelt door de lijsten aan de muur. Waar ze even blijft staan, gaat de lijst gloeien. Ren erheen en sla die spiegel stuk, met E of met een klap. Schieten mag ook.');
  },

  /** De Droge Walvis duikt onder het zout en komt onder je voeten weer boven. */
  duik(g, m) {
    const DOWN = 0.7, SWIM = 2.3, WARN = 1.2, UP = DOWN + SWIM + WARN;
    let spot = false;
    g.sound('splash', m);
    act(m, UP + 1.1, (dt, t) => {
      const { me } = g, wet = m.base < WATER;
      if (t < DOWN) { m.dig = t / DOWN; return; }
      if (t < DOWN + SWIM) {
        m.buried = true;
        m.dig = 1;
        if (dist(m, me) > 0.6) walk(g, m, angleTo(m, me), 8.4, dt);
        if (Math.random() < dt * 40) { const p = from(m, rand(0, 6.28), rand(0, 1.8)); g.particles.burst(p.x, max(m.base, WATER) + 0.1, p.z, { n: 3, color: wet ? ['#e8f4ff', '#ffd8ea'] : ['#ffffff', '#e4d8e8'], speed: 1.6, up: 2.6, size: 0.17, life: 0.6 }); }
        return;
      }
      if (!spot) { spot = true; danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 4.4, time: WARN, dmg: m.dmg * 1.5, level: m.level, color: '#8fd8ff', from: m, cancel: gone(m) }); g.sound('dig', m); }
      if (t < UP - 0.08) return;
      const q = clamp((t - UP + 0.08) / 1.1, 0, 1);
      if (!m.act.hit) {
        m.act.hit = true;
        m.buried = false;
        g.sound('splash', m);
        g.sound('thud', m);
        g.shake(0.6);
        g.particles.burst(m.x, max(m.base, WATER) + 0.2, m.z, { n: 60, color: ['#e8f4ff', '#ffffff', '#ffd8ea', '#a8d8ff'], speed: 5, up: 9, size: 0.24, life: 1.3, spread: 1.6 });
        g.world.sea?.userData.ring(m.x, m.z, 1);
        wave(g, { name: m.name, x: m.x, y: m.base, z: m.z, from: 3, dmg: m.dmg * 0.8, level: m.level, color: '#a8dcff', max: 14 });
      }
      m.dig = max(0, 1 - q * 4);
      m.leap = sin(q * PI) * 3.4;
    });
    m.act.end = () => { m.buried = false; m.dig = 0; };
    g.tip('duik', 'De walvis zwemt onder het zout naar je toe. Blijf lopen, stap uit de blauwe kring, en spring over de golf als hij bovenkomt.');
  },
};

/** De spiegels aan de muur vangen het licht dat van buiten komt. */
export const ROOMS = {
  hannah: { say: 'De spiegels aan de muur vangen het licht. Stap uit de stralen!', go(g, m, k) {
    const list = g.dungeon?.trick?.list?.filter((q) => !(q.at > g.dungeon.trick.t)) || [], { me } = g, y = m.base;
    for (let i = 0; i <= k && list.length; i++) {
      const [q] = list.splice(floor(Math.random() * list.length), 1), to = { x: me.x + (i ? rand(-4, 4) : me.vx * 0.5), z: me.z + (i ? rand(-4, 4) : me.vz * 0.5) }, a = angleTo(q.front, to);
      if (abs(angleDiff(a, q.a)) > 1.35) continue;
      const end = from(q.front, a, 26);
      danger(g, { shape: 'line', x: q.front.x, z: q.front.z, y, len: 26, w: 1.3, angle: a, time: 1.4 + i * 0.3, dmg: m.dmg * 0.75, level: m.level, color: '#ffe9a0', name: 'het licht uit een spiegel', cancel: gone(m), fx: () => { light(g, { x: q.front.x, y: y + 2.2, z: q.front.z }, { ...end, y: y + 0.8 }, '#fff4d0', 0.34, 0.4); g.sound('glas', q.front); } });
    }
  } },
};

export const BREAK = {
  /** Een van haar beelden. Het was de verkeerde. */
  beeld(g, b) {
    const { m } = b;
    g.sound('glas', b);
    shatter(g, b, b.y + 1.5, 40);
    if (gone(m)() || m.kneel) return;
    g.popup('Dat was een spiegelbeeld!', '#ffb0b0');
    danger(g, { shape: 'circle', x: b.x, z: b.z, y: b.y, r: 2.4, time: 0.62, dmg: m.dmg * 0.7, level: m.level, color: PINK, from: m, once: b.once, cancel: gone(m), fx: (e) => shatter(g, e, e.y + 0.3, 30, { up: 5 }) });
  },
};

// ---------- De list: de spiegel stukslaan waar ze in staat ----------
const FRAME = [
  ...[-1, 1].flatMap((k) => [[0.36, 4.2, 0.34, k * 1.24, 2.2, 0.14, GOLD, T.METAL], [0.5, 0.5, 0.44, k * 1.24, 0.36, 0.18, '#d8a85a', T.METAL], [0.5, 0.5, 0.44, k * 1.24, 4.3, 0.18, '#d8a85a', T.METAL], [0.16, 0.9, 0.2, k * 1.5, 2.3, 0.12, '#d8a85a', T.METAL, { r: [0, 0, k * 0.12] }]]),
  [2.2, 0.32, 0.36, 0, 0.26, 0.15, GOLD, T.METAL], [2.2, 0.32, 0.36, 0, 4.36, 0.15, GOLD, T.METAL], [1.5, 0.3, 0.3, 0, 4.62, 0.14, '#d8a85a', T.METAL], [0.8, 0.3, 0.28, 0, 4.86, 0.14, GOLD, T.METAL], [0.42, 0.42, 0.24, 0, 4.9, 0.24, PINK, T.FACET, { r: [0, 0, 0.785], glow: 0.9 }],
  [2.2, 3.9, 0.06, 0, 2.3, 0.02, '#171226'], ...[[-0.6, 3.4, 0.5], [0.5, 1.2, -0.7], [0.1, 2.4, 0.2]].map(([x, y, a]) => [0.03, 1.5, 0.07, x, y, 0.02, '#4a4468', T.PLAIN, { r: [0, 0, a] }]),
];
const PANE = [[2.14, 3.84, 0.06, 0, 2.3, 0.07, '#cfe2f6', T.MIRROR, { fit: true, glow: 0.12 }]];
const RIM = [[0.1, 3.9, 0.12, -1.02, 2.3, 0.2, '#ffffff'], [0.1, 3.9, 0.12, 1.02, 2.3, 0.2, '#ffffff'], [2.1, 0.1, 0.12, 0, 0.42, 0.2, '#ffffff'], [2.1, 0.1, 0.12, 0, 4.18, 0.2, '#ffffff']];
/** Een vloer die zo glad geboend is dat je alles erin ziet. */
const polish = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: reflection,
  vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${MIRRORED}
varying vec3 vP;
void main() {
  float low = 1.0 - normalize(cameraPosition - vP).y;
  vec2 q = abs(fract(vP.xz / 1.5) - 0.5);
  gl_FragColor = vec4(mirrored(vP, vec2(0.0)) * vec3(0.97, 0.95, 1.0), uMirrorOn * mix(0.62, 0.9, low * low) * (max(q.x, q.y) > 0.48 ? 0.6 : 1.0));
}`,
});
/** Waar de lijsten hangen: [u, v, kijkrichting], in de volgorde waarin ze erlangs loopt. */
const HANG = [[-1, -7.5], [-1, 0], [-1, 7.5], [0, -7.5], [0, 7.5], [1, 7.5], [1, 0], [1, -7.5]];

export const TRICKS = {
  lijst: {
    special: 'lijst', bare: true,
    build(k) {
      const { D } = k, sheet = new THREE.Mesh(new THREE.PlaneGeometry(22.5, 22.5), polish);
      sheet.rotation.x = -PI / 2;
      sheet.renderOrder = 1;
      k.put(layer(sheet, PLAIN), 0, 0.012, 0); // een spiegel staat niet in zijn eigen beeld
      D.mirror = k.y;
      k.open = -1;
      HANG.forEach(([side, t], i) => {
        const [u, v, a, b] = side ? [side * 11.22, t, -side, 0] : [t, 11.22, 0, -1], g = new THREE.Group(), pane = new THREE.Mesh(sharedGeo(PANE), solid), rim = new THREE.Mesh(sharedGeo(RIM), glowing(PINK, 1.6));
        g.add(new THREE.Mesh(sharedGeo(FRAME), solid), pane, rim);
        rim.visible = false;
        k.put(g, u, 0, v);
        g.rotation.y = side ? (-side * PI) / 2 : 0;
        const front = k.P(u + a * 1.9, v + b * 1.9), wall = k.P(u, v);
        k.touch(u + a * 0.7, v + b * 0.7, 'Sla de spiegel stuk', 2.6);
        k.list.push({ ...wall, i, g, pane, rim, front, a: Math.atan2(front.x - wall.x, front.z - wall.z), light: k.lamp(u + a * 1.2, 2.4, v + b * 1.2, '#ffe0f4', 3, 7) });
      });
      // Haar beeld in de lijst: zijzelf, zo plat als een tekening. En vier beelden voor als ze zich vermenigvuldigt
      const model = { kind: 'hannah', skin: '#f4dccc', cloth: '#c8b4e4', eyes: '#ff8ac0', scale: 1.22, fake: true };
      k.image = makeModel(model);
      k.image.group.scale.set(0.84, 0.84, 0.05);
      k.image.group.visible = false;
      k.fakes = Array.from({ length: 4 }, () => { const r = makeModel(model); r.group.scale.x = -1; return r; }); // links en rechts verwisseld, zoals het hoort
      /** Zet haar beeld in lijst i. */
      k.seat = (i, t, move) => { const q = k.list[i], { group } = k.image; if (group.parent !== q.g) q.g.add(group); group.visible = true; group.position.set(move ? sin(t * 6) * 0.12 : 0, 0.42, 0.16); k.image.animate({ t, walk: t * 2.4, move, atk: 0, breath: move ? 0 : 0.5 }); };
    },
    ready: (k, i) => (k.open >= 0 ? i === k.open : false),
    use(k, g, q, m) {
      k.open = -1;
      q.at = k.t + 14;
      m.hide = false;
      m.immune = 0;
      jumpTo(g, m, q.front.x, q.front.z);
      g.sound('instort', q);
      shatter(g, { x: q.x + sin(q.a) * 0.4, z: q.z + cos(q.a) * 0.4 }, m.base + 2.4, 90, { speed: 6, spread: 0.9, floor: m.base });
      k.hit(g, m);
    },
    /** Een klap tegen de lijst werkt ook, en een schot van een afstand. */
    swing(k, g, m) {
      const q = k.list[k.open], { hero } = g;
      if (!q) return false;
      const D = dist(hero, q), off = abs(angleDiff(angleTo(hero, q), hero.yaw + PI));
      if (D < 3.6 ? off > 1 : !g.d.weapon.ranged || off > 0.2) return false;
      if (D >= 3.6) g.fx.bolt({ x: hero.x, y: hero.y + 1.3, z: hero.z }, { x: q.x, y: m.base + 2.3, z: q.z }, '#ffe9a0', 0.16, 0.05);
      this.use(k, g, q, m);
      return true;
    },
    tick(k, g, m, dt) {
      for (const q of k.list) {
        const broken = q.at > k.t, on = k.open === q.i;
        q.pane.visible = !broken;
        q.rim.visible = on;
        if (on) q.rim.scale.set(1 + sin(k.t * 14) * 0.012, 1, 1);
        q.light.power = on ? 8 : broken ? 0 : 3;
      }
      if (k.open < 0 && k.image.group.visible && !(m?.act && m.hide)) k.image.group.visible = false;
    },
    reset(k, g) { k.open = -1; k.image.group.visible = false; if (g.boss) g.boss.hide = false; for (const q of k.list) q.at = 0; },
  },
};

// ---------- Dingen die je kunt aanraken ----------
export const USE = {
  /** Een spiegel in de Lichttuin een stukje draaien. */
  spiegel(g, o) {
    const { garden } = g.world;
    if (!garden || garden.done) return;
    const bloom = garden.turn(o.i);
    g.sound('klank', o);
    if (!bloom) return;
    g.sound('schitter', o);
    g.sound('reward');
    g.popup('De bloem gaat open!', '#ffd0e8');
    g.tally('riddles');
    onEvent(g, 'straal');
  },
};

// ---------- Krachten van gear ----------
export const POWERS = {
  /** Na elke derde klap slaat je spiegelbeeld ook. */
  doppel: { hit(g, m, o) {
    if (o.echo || o.kind === 'dot' || o.kind === 'list') return;
    g.mirrored = (g.mirrored || 0) + (o.area ? 0.34 : 1);
    if (g.mirrored < 3) return;
    g.mirrored = 0;
    const { hero, p } = g, worn = outfit(p), a = angleTo(m, hero) + PI, at = from(m, a, m.r + 1.1), y = g.area.floor(at.x, at.z, m.base + 1.2);
    if (g.other?.worn !== worn) { g.other = { worn, rig: makeModel(heroModel(p)) }; const pale = glowing('#d0e4ff', 1.2, 0.5); g.other.rig.group.traverse((q) => { if (q.isMesh) { q.material = pale; q.castShadow = false; } }); }
    const { rig } = g.other;
    if (!rig.group.parent) { rig.group.position.set(at.x, y, at.z); rig.group.rotation.y = a + PI; g.fx.add(rig.group, 0.42, (k) => rig.animate({ t: k, walk: 0, move: 0, atk: 0.3 + k * 0.6 })); }
    g.sound('glas', m);
    g.after(0.16, () => { for (const n of g.mobs) if (!n.dead && !n.buried && dist(n, m) < 2.2 + n.r) hurtMob(g, n, g.d.dmg * 0.6, { kind: 'skill', type: 'phys', knock: 0, echo: true, area: n !== m }); });
  } },
  /** Wie jou slaat, slaat een spiegel stuk. */
  splinter: { take(g, by) {
    if (!by || (!by.st && !by.level) || g.splinterAt > g.t || g.hero.dead) return 1;
    g.splinterAt = g.t + 1;
    const { hero } = g;
    g.sound('glas');
    shatter(g, hero, hero.y + 1.1, 30, { speed: 7, up: 1.4 });
    g.after(0.05, () => { for (const m of awake(g, 5)) if (abs(m.base - hero.y) < 3) hurtMob(g, m, g.d.dmg * 0.9, { kind: 'skill', type: 'phys', area: true, knock: 2, echo: true }); });
    return 1;
  } },
  /** Wie stilstaat onder de Hoed van Niemand, is er niet. */
  veil: {
    tick(g) {
      const { hero } = g, w = (g.quiet ||= { x: 0, z: 0, n: 0 }), moved = hypot(hero.x - w.x, hero.z - w.z) > 0.15 || hero.atk || hero.cast > 0 || hero.block;
      if (moved && w.n >= 4) hero.hidden = 0;
      Object.assign(w, { x: hero.x, z: hero.z, n: moved || hero.dead ? 0 : w.n + 1 });
      if (w.n < 4) return;
      if (w.n === 4) { g.sound('whisper'); g.popup('Niemand ziet je', '#c8bce0'); g.particles.burst(hero.x, hero.y + 1, hero.z, { n: 24, color: ['#2c2838', '#c8bce0', '#8a80a8'], speed: 1.6, up: 1, size: 0.16, life: 0.9, gravity: -0.2 }); }
      hero.hidden = g.t + 0.75;
      w.strike = g.t + 3.5;
    },
    deal(g) { const w = g.quiet; if (!(w?.strike > g.t)) return 1; w.strike = 0; w.n = 0; return 2.5; },
  },
  /** Elke vierde treffer valt uiteen in drie stralen. */
  prism: { hit(g, m, o) {
    if (o.echo || o.kind === 'dot' || o.kind === 'list') return;
    g.facets = (g.facets || 0) + (o.area ? 0.34 : 1);
    if (g.facets < 4) return;
    g.facets = 0;
    const a0 = angleTo(g.hero, m), y = m.y + m.h * 0.55, L = 10;
    g.sound('schitter', m);
    for (const i of [-1, 0, 1]) {
      const a = a0 + i * 0.55, end = from(m, a, L);
      light(g, { x: m.x, y, z: m.z }, { ...end, y }, RAY[i * 2 + 2], 0.32, 0.2);
      for (const n of [...g.mobs]) {
        if (n.dead || n.buried || (!n.awake && n !== m)) continue;
        const dx = n.x - m.x, dz = n.z - m.z, along = dx * sin(a) + dz * cos(a), off = abs(dx * cos(a) - dz * sin(a));
        if (n === m || (along > 0 && along < L && off < n.r + 0.5 && abs(n.y - m.y) < 3)) hurtMob(g, n, g.d.dmg * 0.5, { kind: 'skill', type: 'magic', knock: 0, echo: true, area: n !== m });
      }
    }
  } },
  /** Na elke vaardigheid doet je spiegelbeeld haar nog eens over. */
  again: { cast(g) {
    g.after(0.5, () => {
      const { hero } = g, a = hero.yaw + PI, y = hero.y + 1;
      if (hero.dead) return;
      g.sound('klank');
      for (let i = -2; i <= 2; i++) light(g, { x: hero.x, y, z: hero.z }, { ...from(hero, a + i * 0.28, 10), y: y - 0.4 }, i % 2 ? '#ffd0e8' : '#cfeaff', 0.34, 0.16);
      for (const m of awake(g, 10)) if (abs(angleDiff(angleTo(hero, m), a)) < 0.72 && abs(m.base - hero.y) < 3.4) hurtMob(g, m, g.d.power * 1.4, { kind: 'skill', type: 'magic', area: true, knock: 1, echo: true });
    });
  } },
};

// ---------- Wat er op de vlakte zelf gebeurt ----------
/** De herberg die er niet is. */
function inn(g, I) {
  const now = I.update(g.hero);
  if (now === 'daar') { g.sound('bel', I); if (dist(g.hero, I) < 14) g.tip('herberg', 'Hoorde je dat? Achter je rug is iets neergezet. Als je omkijkt, is het weg. Loop dus achteruit.'); }
  if (now === 'weg' && dist(g.hero, I) < 16) g.sound('blink', I);
  if (now === 'binnen') {
    g.popup('Je bent binnen! De herberg is er echt.', '#ffd890');
    g.sound('reward');
    onEvent(g, 'fata');
  }
}
/** De wind speelt op het Windorgel. Altijd hetzelfde liedje, en het klopt van voren en van achteren. */
function organ(g, o, dt) {
  o.playing = max(0, o.playing - dt);
  if ((o.next = (o.next ?? 2) - dt) > 0) return;
  const D = dist(g.hero, o);
  o.next = rand(6, 10);
  if (D > 55) return;
  o.playing = 2.8;
  for (let i = 0; i < 5; i++) g.after(i * 0.5, () => g.sound('orgel', o));
}
/** Bij schitterend weer kruipt er een brandvlek over het zout. Hij is niet snel, maar hij geeft nooit op. */
const SPOT = 1.7;
let blaze = null;
function makeBlaze() {
  const o = new THREE.Group(), disc = new THREE.Mesh(new THREE.CylinderGeometry(SPOT, SPOT, 0.05, 9), glowing('#fff0c0', 2.4, 0.4)), core = new THREE.Mesh(new THREE.CylinderGeometry(SPOT * 0.4, SPOT * 0.4, 0.07, 7), glowing('#ffffff', 3, 0.7)), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, SPOT, 40, 9, 1, true), glowing('#fff0c0', 1.2, 0.07));
  shaft.position.y = 20;
  o.add(disc, core, shaft);
  return o;
}
function glare(g, dt) {
  const w = g.world, { hero } = g, on = g.weather?.kind === 'schittering' && !g.indoors && !g.safe && !hero.dead && !hero.glide;
  let s = w.glare;
  if (!on) { if (s) { s.o.removeFromParent(); w.glare = null; } return; }
  if (!s) {
    const o = (blaze ||= makeBlaze());
    w.group.add(o); // hoort bij het eiland, dus hij vaart niet met je mee
    s = w.glare = { o, ...from(hero, rand(0, 6.28), 17), tick: 0.5 };
  }
  const D = dist(s, hero), a = angleTo(s, hero), go = min(D, 2.4 * dt);
  if (D > 40) Object.assign(s, from(hero, rand(0, 6.28), 20));
  s.x += sin(a) * go; s.z += cos(a) * go;
  const y = max(w.floor(s.x, s.z, 1e9), WATER) + 0.05;
  s.o.position.set(s.x, y, s.z);
  s.o.rotation.y = g.t * 0.5;
  if (Math.random() < dt * 14) g.particles.burst(s.x, y + 0.1, s.z, { n: 2, color: ['#fff0c0', '#ffb04a', '#ffffff'], speed: 0.8, up: 2, size: 0.12, life: 0.9, gravity: -0.3, glow: 2, spread: 0.9 });
  if ((s.tick -= dt) > 0) return;
  s.tick = 0.5;
  const level = w.levelAt(s.x, s.z);
  if (D < SPOT + 0.2 && abs(hero.y - y) < 1.6) { hurtPlayer(g, mobStats({ hp: 1, dmg: 1 }, level).dmg * 0.24, level, { kind: 'dot', from: { name: 'een brandglas' } }); g.sound('sizzle'); g.hurtFlash(0.05); }
  if (D < 12) g.tip('brandglas', 'Die felle vlek is een brandglas. Hij kruipt altijd achter je aan. Blijf in beweging, of lok er vijanden in: zij branden net zo goed.');
  for (const m of [...g.mobs]) if (!m.dead && !m.buried && m.awake && dist(m, s) < SPOT + m.r) hurtMob(g, m, m.maxHp * (m.boss ? 0.004 : 0.05), { kind: 'list', type: 'fire' });
}
export function air(g, dt) {
  const { world: w, hero } = g;
  if (w.inn) inn(g, w.inn);
  if (w.organ) organ(g, w.organ, dt);
  glare(g, dt);
  // Stond de bloem al open voor je de opdracht kreeg? Dan telt dat ook
  if (w.garden?.done && (g.bloomT = (g.bloomT ?? 0) - dt) < 0) { g.bloomT = 1; if (dist(hero, w.garden) < 16) onEvent(g, 'straal'); }
}
/** Van glas blijft er niet veel over, en van Niemand helemaal niets. */
export function died(g, m) {
  if (['evenbeeld', 'glasvlinder', 'spiegelridder', 'hannah'].includes(m.kind)) { g.sound('glas', m); shatter(g, m, m.y + m.h * 0.5, m.boss ? 80 : 34, { floor: m.base, spread: m.r }); }
  if (m.kind === 'prisma') { g.sound('schitter', m); for (const color of RAY) g.particles.burst(m.x, m.y + 1, m.z, { n: 9, color, speed: 4.4, up: 3, size: 0.13, life: 1, glow: 2 }); }
  if (m.kind === 'niemand') { g.ui.msg('Je hebt Niemand verslagen.', '#c8bce0'); g.particles.burst(m.x, m.y + 1.6, m.z, { n: 20, color: ['#17131f', '#a83a4a', '#ffffff'], speed: 2, up: 2.4, size: 0.16, life: 1.1, floor: m.base }); }
}
