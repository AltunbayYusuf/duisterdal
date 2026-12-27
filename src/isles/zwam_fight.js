// De gevechten van Zwamwoud: de wortels, de heksenkring en de sporenmist van Moeder Myceel, de lichtpuls waarmee je haar
// te slim af bent, stuifzwammen die ontploffen, sporen in de lucht en de krachten van de gear die je hier vindt.
import * as THREE from 'three';
import { mesh, shade, sharedGeo } from '../gfx/build.js';
import { ghostly, glowing, solid } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, dist, rand } from '../core/util.js';
import { act, ringShot } from '../game/bosses.js';
import { gone, open, spots } from '../game/bossroom.js';
import { afflict, has, hurtMob, hurtPlayer } from '../game/combat.js';
import { makeMob, swing, turn, walk } from '../game/mobs.js';
import { onEvent } from '../game/quests.js';
import { danger } from '../game/shots.js';
import { puffball, springCap } from '../world/objects.js';

const { sin, cos, abs, hypot, min, max, PI, atan2, sqrt, SQRT2 } = Math, WOOD = '#8a7060', LIGHT = '#d8ff8a', MIST = ['#c8ff6a', '#8fe04a', '#e8ffc0'], PUFF = ['#9a5ac8', '#c8a8e8', '#c8ff7a', '#6a8a3a'];
const awake = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && m.awake && dist(m, g.me) < r + m.r);
const facing = (g, o, half) => abs(angleDiff(angleTo(g.hero, o), g.hero.yaw + PI)) < half;

// ---------- Aanvallen van Moeder Myceel ----------
const ROOT = [
  [0.46, 1.1, 0.46, 0, 0.5, 0, WOOD, T.BARK, { r: [0.1, 0.3, 0.06] }], [0.34, 0.9, 0.34, 0.1, 1.3, 0.04, shade(WOOD, 0.9), T.BARK, { r: [0.06, 0.6, -0.2] }], [0.2, 0.7, 0.2, 0.26, 1.95, 0.02, shade(WOOD, 0.78), T.BARK, { r: [0, 0.4, -0.34] }],
  [0.3, 1, 0.3, 0.42, 0.42, 0.16, shade(WOOD, 0.86), T.BARK, { r: [0.1, 0.2, -0.4] }], [0.26, 0.9, 0.26, -0.4, 0.4, -0.14, shade(WOOD, 0.82), T.BARK, { r: [-0.12, 0.5, 0.42] }], [0.24, 0.1, 0.24, 0.3, 1.1, 0.2, '#ff9ad8', T.CAP, { glow: 0.9 }],
];
/** Een wortel die uit de grond schiet en weer wegzakt. */
function rootSpike(g, x, y, z, s = 1) {
  const m = new THREE.Mesh(sharedGeo(ROOT), solid);
  m.scale.setScalar(s);
  m.rotation.y = x * 3 + z;
  m.castShadow = true;
  g.particles.burst(x, y + 0.2, z, { n: 9, color: ['#6a5040', '#8a7060', '#c8e08a'], speed: 2.6, up: 3.2, size: 0.14, life: 0.7, floor: y });
  g.fx.add(m, 1, (k) => { m.position.set(x, y - 2.3 * s + 2.3 * s * min(1, k * 8) - max(0, k - 0.6) * 6 * s, z); });
}
/** Een rij wortels die van haar naar jou loopt, en een stukje verder. */
function row(g, m, once) {
  const a = angleTo(m, g.me), s = sin(a), c = cos(a), far = min(17, dist(m, g.me) + 3.5);
  g.sound('creak', m);
  for (let i = 0, r = m.r + 1.1; r < far; i++, r += 1.95) {
    const x = m.x + s * r, z = m.z + c * r;
    if (!open(g, x, z)) break;
    danger(g, { shape: 'circle', x, z, y: m.base, r: 1.15, time: 0.62 + i * 0.075, dmg: m.dmg * 0.8, level: m.level, hit: 'slow', color: '#d8a86a', from: m, once, cancel: gone(m), fx: (e) => { rootSpike(g, e.x, e.y, e.z); if (i % 2) g.sound('thud', e); } });
  }
}

const RINGCAP = [
  [0.5, 1.2, 0.5, 0, 0.6, 0, '#f0e2cc', T.SKIN], [0.7, 0.24, 0.7, 0, 0.12, 0, '#d8c8ae', T.SKIN], [1.2, 0.06, 1.2, 0, 1.14, 0, '#ffd8a8', T.GILL, { glow: 0.7, fit: true }], [1.44, 0.3, 1.1, 0, 1.3, 0, '#d8364a', T.CAP], [1.1, 0.3, 1.44, 0, 1.3, 0, '#d8364a', T.CAP], [0.94, 0.28, 0.94, 0, 1.54, 0, '#e0485a', T.CAP],
  ...[[0.5, 1.47, 0.2], [-0.48, 1.47, -0.24], [0.1, 1.47, -0.52], [-0.2, 1.7, 0.2], [0.26, 1.7, -0.1]].map(([x, y, z]) => [0.2, 0.05, 0.2, x, y, z, '#fff4e0', T.PLAIN, { glow: 0.5 }]),
];
/** Haalt iets weg wat maar even in de kerker stond. */
function pop(g, D, o) {
  D.smash(o);
  const i = D.moving.indexOf(o.mesh);
  if (i >= 0) D.moving.splice(i, 1);
}
/** Zet iets breekbaars neer dat in een tel uit de grond groeit. */
function grow(D, o, mesh, body) {
  let t = 0;
  const tick = mesh.userData.tick;
  mesh.position.set(o.x, o.y, o.z);
  mesh.userData.tick = (dt, now) => { tick?.(dt, now); if (t < 1) { t = min(1, t + dt * 3); mesh.scale.setScalar(max(0.05, 1 - (1 - t) ** 2 * cos(t * 5))); } };
  D.group.add(mesh);
  D.moving.push(mesh);
  Object.assign(o, { mesh, body: D.space.add({ x: o.x, z: o.z, bottom: o.y - 0.3, ...body }) });
  D.breakables.push(o);
  return o;
}

/** Zolang ze zingt, dansen haar helpers en slaan ze je niet: rond de kring `o`, of op hun plek. */
function dance(g, m, time, o, r) {
  const end = g.t + time, stop = gone(m);
  for (const n of g.mobs) {
    if (n.owner !== m || n.dead) continue;
    const dir = Math.random() < 0.5 ? 1 : -1, beat = rand(0, 6);
    n.atk = null;
    if (o && dist(n, o) < r + 0.4) for (let i = 0; i < 12; i++) { // uit de kring springen
      const a = angleTo(o, n) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = o.x + sin(a) * (r + 1.2), z = o.z + cos(a) * (r + 1.2);
      if (!open(g, x, z) || !g.area.space.free(x, z, n.r, n.base)) continue;
      n.act = { kind: 'leap', t: 0, wind: 0.05, time: 0.5, x0: n.x, z0: n.z, x, z, ang: a, high: 2.4, slam: true };
      break;
    }
    n.task = (dt) => {
      if (g.t > end || stop() || m.kneel) return false;
      n.leap = abs(sin(g.t * 5.5 + beat)) * 0.4;
      if (!o) { n.yaw += dir * dt * 5; n.move = 0.5; n.walk += dt * 1.6; return true; }
      const a = angleTo(o, n) + dir * 0.4;
      walk(g, n, angleTo(n, { x: o.x + sin(a) * (r + 1.2), z: o.z + cos(a) * (r + 1.2) }), n.speed * 0.7, dt);
      return true;
    };
  }
}

export const SPECIALS = {
  /** Ze steekt haar armen in de grond. Rij na rij schieten er wortels op je af, telkens naar waar jij dan staat. */
  wortels(g, m) {
    const rows = m.phase + 1, gap = m.phase > 2 ? 0.75 : 0.95, once = {};
    m.yaw = angleTo(m, g.me);
    swing(m, 1.1, () => g.shake(0.2), 'shot');
    for (let i = 0; i < rows; i++) g.after(0.55 + i * gap, () => { if (!gone(m)() && !m.kneel) row(g, m, once); });
    act(m, 0.8 + rows * gap, (dt) => { turn(m, angleTo(m, g.me), dt * 2); });
    g.tip('wortels', 'Haar wortels lopen in een rechte lijn naar waar jij staat. Blijf opzij stappen, want ze richt elke rij opnieuw.');
  },

  /** Een kring van zwammen sluit je in. Sla er één stuk en ren naar buiten, voor hij ontploft. */
  heksenkring(g, m) {
    const D = g.dungeon, me = g.hero;
    if (!D) return ringShot(g, m, 18), act(m, 1.4);
    const { x, z } = me, y = g.area.floor(x, z, me.y + 1), R = 4.4, N = 13, time = 3.6, ring = [];
    swing(m, 1.2, () => {}, 'shot');
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI, o = { type: 'kring', x: x + sin(a) * R, y, z: z + cos(a) * R, r: 0.7, h: 1.9 }, cap = new THREE.Group();
      if (!(open(g, o.x, o.z) || D.trick?.list.some((q) => dist(q, o) < 1.3)) || dist(o, m) < m.r + 0.9 || [...g.mobs, g.merc].some((n) => n && !n.dead && dist(n, o) < n.r + 0.8)) continue;
      cap.add(new THREE.Mesh(sharedGeo(RINGCAP), solid));
      cap.children[0].castShadow = true;
      cap.rotation.y = a * 5;
      ring.push(grow(D, o, cap, { r: 0.76, top: y + 1.95 }));
    }
    g.sound('poef', me);
    dance(g, m, time, { x, z }, R + 0.7);
    danger(g, { shape: 'circle', x, z, y, r: R - 0.5, time, dmg: m.dmg * 1.6, level: m.level, color: '#ff5fa8', from: m, boom: true, cancel: gone(m) });
    g.after(time + 0.05, () => { for (const o of ring) if (D.breakables.includes(o)) { pop(g, D, o); g.particles.burst(o.x, o.y + 1, o.z, { n: 10, color: ['#d8364a', '#fff4e0'], speed: 3, up: 2, size: 0.13, life: 0.6 }); } });
    act(m, time, (dt) => { turn(m, angleTo(m, g.me), dt * 2); });
    m.act.alone = true;
    g.popup('Breek uit de kring!', '#ff8ac0');
    g.tip('heksenkring', 'Sla of schiet één zwam uit de kring kapot, en ren door het gat naar buiten. Haar helpers dansen zolang om de kring heen.');
  },

  /** Ze schudt haar hoed. De hele vloer loopt vol sporenmist: alleen wie omhoog springt, houdt zijn hoofd erboven. */
  nevel(g, m) {
    const k = g.dungeon?.trick, { springs } = g.area;
    if (!k || !springs?.length) return ringShot(g, m, 18), act(m, 1.4);
    const warn = 2.4, stay = 2.8, fog = new THREE.Group(), layers = [0.2, 0.5, 0.8].map((y, i) => { const o = new THREE.Mesh(sharedGeo([[22.3, 0.03, 22.3, 0, 0, 0, '#ffffff', T.CLOTH]]), glowing(i ? '#b8f06a' : '#7ac04a', 0.7, 0.2)); o.position.y = y; fog.add(o); return o; });
    let next = warn, puff = 0;
    k.root.add(fog);
    g.sound('zucht', m);
    dance(g, m, warn + stay);
    act(m, warn + stay + 0.4, (dt, t) => {
      const me = g.hero, rise = t < warn ? (t / warn) * 0.25 : t < warn + stay ? min(1, 0.25 + (t - warn) * 5) : max(0, 1 - (t - warn - stay) * 3);
      m.breath = min(1, t * 1.2) * min(1, (warn + stay + 0.4 - t) * 3);
      layers.forEach((o, i) => { o.visible = rise > 0.05; o.position.y = (0.18 + i * 0.32) * rise + sin(t * 3 + i * 2) * 0.03; });
      if (t > puff) {
        puff = t + 0.12;
        for (const s of springs) if (t < warn + stay && dist(s, me) < 14) g.particles.burst(s.x, s.y + 0.2, s.z, { n: 2, color: ['#ff9ad0', '#ffffff'], speed: 0.5, up: 3.4, size: 0.12, life: 0.7, gravity: 0, glow: 2.4, spread: 0.6 });
        const p = k.P(rand(-10.5, 10.5), rand(-10.5, 10.5));
        g.particles.burst(p.x, m.base + rand(0.1, 0.8), p.z, { n: t > warn ? 6 : 2, color: MIST, speed: 0.8, up: 0.5, size: 0.24, life: 1, gravity: -0.1, glow: 1.4, spread: 1.4 });
      }
      if (t >= next && t < warn + stay) { next = t + 0.4; if (!me.dead && me.y - m.base < 0.95) { const foe = g.me; g.me = me; hurtPlayer(g, m.dmg * 0.28, m.level, { kind: 'area', from: { name: 'de sporenmist', level: m.level } }); g.me = foe; } }
    });
    m.act.alone = true;
    m.act.end = () => { m.breath = 0; k.root.remove(fog); };
    g.popup('Omhoog! Op een springzwam!', '#c8ff6a');
    g.tip('nevel', 'Er komt sporenmist over de hele vloer. Spring op een roze springzwam en blijf erop stuiteren tot de mist weg is.');
  },
};

/** Stuifzwammen vallen uit het plafond. Na een paar tellen barsten ze vanzelf, of eerder als jij erop slaat. */
export const ROOMS = {
  myceel: { say: 'Er vallen stuifzwammen uit het plafond! Laat ze barsten als zij ernaast staat.', go(g, m, k) {
    spots(g, 1 + k, 6, (x, z) => {
      const y = g.area.floor(x, z, g.me.y + 2), o = puffball();
      if ((g.area.springs || []).some((s) => dist(s, { x, z }) < 2.2)) return;
      danger(g, { shape: 'circle', x, z, y, r: 1.4, time: 1.25, dmg: m.dmg * 0.6, level: m.level, color: '#c89aff', name: 'een vallende stuifzwam', cancel: gone(m), fx: () => ticking(g, x, y, z) });
      g.fx.add(o, 1.25, (q) => { o.position.set(x, y + (1 - q) * 9 + 0.1, z); o.rotation.set(q * 5, q * 3, 0); });
    });
  } },
};
/** Een stuifzwam die opzwelt en dan barst. */
function ticking(g, x, y, z) {
  const D = g.dungeon;
  if (!D || D.breakables.filter((o) => o.type === 'stuif').length > 6) return;
  const cap = puffball(), o = grow(D, { type: 'stuif', x, y, z, r: 0.62, h: 1.1 }, cap, { r: 0.5, top: y + 0.95 }), wait = 3.4;
  let t = 0;
  const { tick } = cap.userData;
  cap.userData.tick = (dt, now) => { t += dt; cap.userData.size = 1 + max(0, t - wait + 1.2) * 0.4 + (t > wait - 1.2 ? sin(t * 26) * 0.06 : 0); tick(dt, now); };
  danger(g, { shape: 'circle', x, z, y, r: 3.1, time: wait, dmg: 0, color: '#a8d85a', name: 'een stuifzwam', cancel: () => !D.breakables.includes(o) });
  g.after(wait, () => { if (g.dungeon === D && D.breakables.includes(o)) { o.self = true; g.smash(o); } });
}

/** Wat er gebeurt als iets van dit eiland breekt. */
export const BREAK = {
  /** self = hij barstte vanzelf. Laat jij hem barsten, dan voelt een eindbaas er vier keer zoveel van. */
  stuif(g, b) {
    const R = 3.6, { hero, area } = g, near = (o, r) => hypot(o.x - b.x, o.z - b.z) < r;
    const i = area.moving.indexOf(b.mesh);
    if (g.dungeon && i >= 0) area.moving.splice(i, 1);
    g.sound('poef', b);
    g.tally('puffs');
    g.fx.ring(b.x, b.y + 0.3, b.z, R, { color: '#c8ff7a', time: 0.5, size: 0.32 });
    g.particles.burst(b.x, b.y + 0.6, b.z, { n: 60, color: PUFF, speed: 4.4, up: 1.8, size: 0.3, life: 1.3, gravity: -0.25, glow: 1.2, spread: 0.4 });
    for (const n of [...g.mobs]) if (!n.dead && !n.buried && near(n, R + n.r) && abs(n.y - b.y) < 3) { hurtMob(g, n, n.maxHp * (!n.boss ? 0.35 : b.self ? 0.006 : 0.025), { kind: 'list', type: 'poison' }); if (!n.dead) afflict(g, n, 'poison', 3, g.d.dmg * 0.2); }
    if (!hero.dead && near(hero, R - 0.5) && abs(hero.y - b.y) < 2) hurtPlayer(g, g.d.maxHp * 0.12, 1, { kind: 'fall', from: { x: b.x, z: b.z, name: 'een stuifzwam' } });
    // De wolk laat ook de buren barsten
    for (const o of [...area.breakables]) if (o.type === 'stuif' && near(o, R + 1)) g.after(0.24, () => { if (g.area === area && area.breakables.includes(o)) { o.self = b.self; g.smash(o); } });
    onEvent(g, 'barst');
    g.tip('stuif', 'Een stuifzwam! Laat hem barsten als er vijanden naast staan: een gewone vijand verliest dan een derde van zijn leven. Zelf blijf je beter een paar passen weg.');
  },
  kring(g, b) {
    g.sound('poef', b);
    g.particles.burst(b.x, b.y + 1, b.z, { n: 26, color: ['#d8364a', '#fff4e0', '#ff8ac0'], speed: 4, up: 2.4, size: 0.18, life: 0.7 });
  },
};

// ---------- De list: een lichtpuls door haar wortels ----------
const CORNER = 9.4, LEN = CORNER * SQRT2, KNOT = LEN - 6.4, PACE = 3.2, CYCLE = 5.6, WINDOW = 1.3;
const BULB = [
  [1.5, 0.3, 1.5, 0, 0.14, 0, shade(WOOD, 0.7), T.BARK], [1.24, 1.1, 0.98, 0, 0.82, 0, '#c8e09a', T.CAP, { glow: 0.35 }], [0.98, 1.1, 1.24, 0, 0.82, 0, '#c8e09a', T.CAP, { glow: 0.35 }], [0.98, 1.36, 0.98, 0, 0.84, 0, '#dcf0b0', T.CAP, { glow: 0.45 }], [0.5, 0.4, 0.5, 0, 1.6, 0, shade(WOOD, 0.8), T.BARK], [0.16, 0.7, 0.16, 0.1, 2, 0, shade(WOOD, 0.7), T.BARK, { r: [0.2, 0, -0.3] }],
  ...[0, 1, 2, 3, 4].map((i) => [0.24, 0.22, 1.1, sin(i * 1.26) * 0.85, 0.1, cos(i * 1.26) * 0.85, shade(WOOD, 0.84), T.BARK, { r: [0.16, i * 1.26, 0] }]),
];
const BURL = [[1.1, 0.34, 0.86, 0, 0.14, 0, shade(WOOD, 0.8), T.BARK], [0.86, 0.34, 1.1, 0, 0.14, 0, shade(WOOD, 0.8), T.BARK], [0.8, 0.5, 0.8, 0, 0.2, 0, WOOD, T.BARK], ...[0, 1, 2, 3, 4, 5].map((i) => [0.14, 0.1, 0.6, sin(i * 1.05) * 0.62, 0.05, cos(i * 1.05) * 0.62, shade(WOOD, 0.7), T.BARK, { r: [0.12, i * 1.05, 0] }])];
const EYE = [[0.5, 0.1, 0.5, 0, 0.47, 0, '#ffffff'], [0.9, 0.09, 0.16, 0, 0.3, 0.38, '#ffffff'], [0.9, 0.09, 0.16, 0, 0.3, -0.38, '#ffffff'], [0.16, 0.09, 0.9, 0.38, 0.3, 0, '#ffffff'], [0.16, 0.09, 0.9, -0.38, 0.3, 0, '#ffffff']];
const RING = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * PI * 2; return [0.44, 0.03, 0.12, cos(a) * 1.5, 0.04, sin(a) * 1.5, '#ffffff', T.PLAIN, { r: [0, PI / 2 - a, 0], flat: true }]; });

export const TRICKS = {
  wortel: {
    bare: true, // geen pilaren: die zouden op de wortels staan en het licht verbergen
    build(k) {
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => {
        // De wortel slingert van de knol in de hoek naar het midden. s = hoeveel meter er al is afgelegd.
        const at = (s) => { const q = 1 - s / LEN, w = sin(s * 1.15 + i * 2) * 0.34 * min(1, s) * min(1, LEN - s); return [a * CORNER * q + (b * w) / SQRT2, b * CORNER * q - (a * w) / SQRT2]; };
        const [u, v] = at(KNOT), glow = (geo, mat) => k.put(new THREE.Mesh(sharedGeo(geo), mat), u, 0, v), pieces = 14;
        for (let j = 0; j < pieces; j++) {
          const [u0, v0] = at((j / pieces) * LEN), [u1, v1] = at(((j + 1) / pieces) * LEN), w = 0.5 - j * 0.012;
          k.fixed.push([w, 0.2, hypot(u1 - u0, v1 - v0) + 0.16, (u0 + u1) / 2, 0.06, -(v0 + v1) / 2, j % 2 ? WOOD : shade(WOOD, 0.88), T.BARK, { r: [0, atan2(u1 - u0, v0 - v1), 0] }]);
        }
        for (const [w, h, d, x, y, z, ...rest] of BULB) k.fixed.push([w, h, d, a * CORNER + x, y, -b * CORNER + z, ...rest]);
        for (const [w, h, d, x, y, z, ...rest] of BURL) k.fixed.push([w, h, d, u + x, y, -v + z, ...rest]);
        k.solid(a * CORNER, b * CORNER, 0.72, 1.7);
        k.solid(u, v, 0.5, 0.45);
        k.lamp(a * CORNER, 1.9, b * CORNER, LIGHT, 8, 8);
        k.touch(u, v, 'Sla op de knoop', 2.4);
        const bead = new THREE.Group();
        bead.add(new THREE.Mesh(sharedGeo([[0.4, 0.4, 0.4, 0, 0, 0, '#ffffff']]), glowing('#f4ffd0', 2.6)), new THREE.Mesh(sharedGeo([[0.78, 0.5, 0.78, 0, 0, 0, '#ffffff']]), glowing(LIGHT, 1.6, 0.35)));
        k.root.add(bead);
        k.list.push({ ...k.P(u, v), y: k.y + 0.5, at: 0, path: at, s: -1, i, bead, light: k.lamp(a * CORNER, 0.9, b * CORNER, LIGHT, 0, 6), dim: glow(EYE, glowing('#8aa85a', 0.7)), hot: glow(EYE, glowing('#f8ffc8', 3)), ring: glow(RING, glowing(LIGHT, 1.8)) });
      });
      k.fixed.push([2.2, 0.16, 1.7, 0, 0.06, 0, shade(WOOD, 0.8), T.BARK], [1.7, 0.16, 2.2, 0, 0.06, 0, shade(WOOD, 0.8), T.BARK], [1.3, 0.05, 1.3, 0, 0.16, 0, LIGHT, T.GILL, { glow: 0.8, fit: true }]);
      // Springzwammen om boven haar aanvallen uit te komen
      for (const [u, v] of [[-9.6, 0.6], [9.6, 0.6], [0, 9.2], [-4.9, -9], [4.9, -9]]) {
        const cap = springCap(), p = k.P(u, v);
        k.put(cap, u, 0, v);
        k.D.moving.push(cap);
        k.D.space.add({ ...p, r: 0.9, top: k.y + 0.55, bottom: k.y - 0.3 });
        k.D.springs.push({ ...p, y: k.y + 0.55, r: 0.9, power: 12, mesh: cap });
      }
    },
    ready: () => true,
    use(k, g, q, m) { if (q.at <= k.t) this.strike(k, g, q, m); },
    /** Ook een gewone klap naar de knoop telt, als je er echt naar kijkt en zij niet vlak voor je staat. */
    swing(k, g, m) {
      const { hero } = g, q = k.list.find((o) => dist(o, hero) < 2.7 && o.at <= k.t && facing(g, o, 0.8));
      if (!q || hero.pitch > -0.24 || (dist(hero, m) < m.r + 2.8 && facing(g, m, 0.8))) return false;
      this.strike(k, g, q, m);
      return true;
    },
    strike(k, g, q, m) {
      const mid = k.P(0, 0), y = q.y;
      q.at = k.t + 1.1;
      if (q.s >= 0 && abs(q.s - KNOT) < WINDOW) {
        g.sound('zap', q);
        g.shake(0.4);
        g.fx.bolt({ x: q.x, y, z: q.z }, { x: mid.x, y, z: mid.z }, '#f4ffd0', 0.4, 0.16);
        g.fx.bolt({ x: mid.x, y, z: mid.z }, { x: m.x, y: m.base + m.h * 0.5, z: m.z }, '#f4ffd0', 0.5, 0.2);
        g.particles.burst(q.x, y, q.z, { n: 34, color: [LIGHT, '#ffffff'], speed: 5, up: 3, size: 0.14, life: 0.8, glow: 3 });
        g.particles.burst(m.x, m.base + m.h * 0.7, m.z, { n: 40, color: [LIGHT, '#c8a8e8', '#ffffff'], speed: 5, up: 2, size: 0.16, life: 1, glow: 2.4 });
        k.hit(g, m);
        return;
      }
      g.popup(q.s < 0 ? 'Wacht op het licht!' : q.s > KNOT ? 'Te laat!' : 'Te vroeg!', '#ffb08a');
      g.sound('creak', q);
      rootSpike(g, q.x, k.y, q.z, 0.8);
      hurtPlayer(g, m.dmg * 0.45, m.level, { kind: 'area', from: { x: q.x, z: q.z, name: 'een boze wortel', level: m.level } });
      g.push(angleTo(q, g.hero), 7);
    },
    tick(k, g, m) {
      for (const q of k.list) {
        const s = k.rest > 0 ? -1 : ((k.t + q.i * 1.4) % CYCLE) * PACE, on = s >= 0 && s < LEN, [u, v] = q.path(on ? s : 0), hot = on && abs(s - KNOT) < WINDOW, p = k.P(u, v);
        q.s = on ? s : -1;
        q.bead.visible = on;
        q.bead.position.set(u, 0.34 + sin(k.t * 9) * 0.05, -v);
        q.bead.rotation.y = k.t * 4;
        q.light.x = p.x; q.light.z = p.z; q.light.power = on ? 5 : 0;
        if (hot && !q.hot.visible && m && dist(q, g.hero) < 4) g.sound('ring', q);
        q.hot.visible = hot;
        q.dim.visible = !hot;
        q.ring.visible = on && s <= KNOT + WINDOW && s > KNOT - 4;
        q.ring.scale.setScalar(max(0.4, 0.4 + abs(s - KNOT) * 0.3));
      }
    },
  },
};

// ---------- Krachten van gear ----------
export const POWERS = {
  /** Wat je doodt, barst open. */
  burst: { kill(g, m) {
    g.sound('poef', m);
    g.fx.ring(m.x, m.y + 0.3, m.z, 5, { color: '#c8ff7a', time: 0.4, size: 0.24 });
    g.particles.burst(m.x, m.y + 0.7, m.z, { n: 30, color: PUFF, speed: 4.6, up: 1.8, size: 0.22, life: 0.9, gravity: -0.2, glow: 1.2 });
    for (const n of g.mobs) if (!n.dead && !n.buried && n.awake && dist(n, m) < 5 + n.r) afflict(g, n, 'poison', 4, g.d.dmg * 0.35);
    g.heal(g.d.maxHp * 0.04, true);
  } },
  /** Bij elke vaardigheid grijpen wortels de dichtste vijanden vast. */
  roots: { cast(g) {
    if (g.rootsAt > g.t) return;
    const near = awake(g, 10).sort((a, b) => dist(a, g.me) - dist(b, g.me)).slice(0, 3);
    if (!near.length) return;
    g.rootsAt = g.t + 3;
    g.sound('creak');
    for (const m of near) { rootSpike(g, m.x, m.base, m.z, 0.8); hurtMob(g, m, g.d.power * 0.8, { kind: 'skill', area: true, knock: 0, echo: true }); afflict(g, m, 'stun', 1.4); }
  } },
  /** Elke klap vergiftigt, en vergiftigde vijanden krijgen meer schade. */
  toxin: {
    hit(g, m, o) { if (o.kind !== 'skill' && !o.echo) afflict(g, m, 'poison', 4, g.d.dmg * 0.1); },
    deal: (g, m) => (has(g, m, 'poison') ? 1.2 : 1),
  },
  /** Twee keer zo hoog springen, en neerkomen met een klap. */
  bounce: {
    jump: () => SQRT2,
    land(g, fell) {
      const { me } = g, near = fell > 1.6 && !(g.bounceAt > g.t) ? awake(g, 3).filter((m) => abs(m.y - me.y) < 2) : [];
      if (!near.length) return;
      g.bounceAt = g.t + 2.5;
      g.sound('boing');
      g.shake(0.15);
      g.fx.ring(me.x, me.y + 0.1, me.z, 3, { color: '#ff8ac0', time: 0.35, size: 0.26 });
      for (const m of near) hurtMob(g, m, g.d.dmg * 1.2, { kind: 'melee', area: true, echo: true, knock: 5 });
    },
  },
  /** Alles is verbonden: wie dicht bij je staat, voelt wat jij voelt. */
  share: { take(g, from) {
    if (g.me.merc) return 1;
    const near = awake(g, 8);
    if (!near.length) return 1;
    if (from?.st && !(g.shareAt > g.t)) {
      g.shareAt = g.t + 0.4;
      g.after(0, () => { for (const m of near) if (!m.dead && !m.gone) { hurtMob(g, m, g.d.dmg * 0.6, { kind: 'skill', type: 'magic', area: true, knock: 0, echo: true }); g.fx.bolt({ x: g.me.x, y: g.me.y + 0.9, z: g.me.z }, { x: m.x, y: m.y + m.h * 0.5, z: m.z }, '#c8a0ff', 0.2, 0.06); } });
    }
    return 0.75;
  } },
};

// ---------- Sporen in de lucht ----------
/** Als de zwammen hun sporen loslaten, val je langzamer. */
export function air(g, dt) {
  const { hero } = g;
  if (g.weather?.kind !== 'sporen' || g.indoors || hero.dead) return;
  if (!hero.grounded && !hero.glide && !hero.plunge && !hero.swim && hero.vy < 3) hero.vy += 8 * dt;
  g.tip('sporen', 'Sporenregen! De sporen dragen je: je springt hoger en je valt langzamer. Maar wat je nu doodt, staat soms weer op.');
}
/** En wat er dan sterft, staat soms weer op als zwamloper. Die laat niets meer vallen. */
export function died(g, m) {
  if (g.weather?.kind !== 'sporen' || g.dungeon || m.boss || m.kind === 'zwamloper' || m.def.ai?.flee || Math.random() > 0.35) return;
  const { area } = g, { x, z, level } = m;
  g.after(1.5, () => {
    if (g.area !== area || g.me.dead) return;
    const n = makeMob(g, 'zwamloper', x, z, { level, awake: true, minion: true });
    g.sound('moan', n);
    g.particles.burst(x, n.base + 0.5, z, { n: 30, color: ['#ff9ad8', '#ffffff', '#c8a8e8'], speed: 2.4, up: 3, size: 0.16, life: 1, glow: 2 });
  });
}
