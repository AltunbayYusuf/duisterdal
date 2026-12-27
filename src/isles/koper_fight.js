// De gevechten van Koperstad: de messen, de twaalf slagen, de gong en de echo van De Klokkenmaker, de sleutel in zijn rug
// waarmee je hem te slim af bent, wekkers die alles stilzetten, en de krachten van de gear die je hier vindt.
import * as THREE from 'three';
import { mesh, shade, sharedGeo } from '../gfx/build.js';
import { glowing, solid } from '../gfx/material.js';
import { BRASS, COPPER, IRON, IVORY, VERDI, gear } from '../gfx/gears.js';
import { makeModel } from '../gfx/models.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, dist, rand } from '../core/util.js';
import { act, ringShot } from '../game/bosses.js';
import { gone, open, spots } from '../game/bossroom.js';
import { afflict, hurtMob, hurtPlayer } from '../game/combat.js';
import { jumpTo, swing, turn, walk } from '../game/mobs.js';
import { onEvent } from '../game/quests.js';
import { danger } from '../game/shots.js';
import { still, stopAround, stopTime } from '../game/still.js';
import { alarmClock } from '../world/clockwork.js';

const { sin, cos, abs, max, min, PI } = Math, HOUR = PI / 6, GOLD = '#ffd88a', BLUE = '#7ad8ff', SAFE = '#8ff0a0', DARK = '#2a2026', SPARKS = [GOLD, '#fff4d8', '#ffb04a'];
const awake = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && m.awake && dist(m, g.me) < r + m.r);
const facing = (g, o, half) => abs(angleDiff(angleTo(g.hero, o), g.hero.yaw + PI)) < half;
/** Een punt r meter van o in richting a. */
const from = (o, a, r) => ({ x: o.x + sin(a) * r, z: o.z + cos(a) * r });
/** Raakt altijd jou, ook als hij het net op je huurling gemunt had. */
const strike = (g, dmg, level, o) => { const foe = g.me; g.me = g.hero; hurtPlayer(g, dmg, level, o); g.me = foe; };

// ---------- Aanvallen van De Klokkenmaker ----------
/** Zolang hij met de tijd zelf bezig is, staan zijn helpers stil. */
const hush = (g, m, time) => { for (const n of g.mobs) if (n.owner === m && !n.dead) stopTime(g, n, time); };
/** Hij gaat in het midden van zijn klok staan. Geeft het midden terug, en waar twaalf uur is. */
function centre(g, m) {
  const k = g.dungeon?.trick;
  if (!k) return null;
  const c = k.P(0, 0);
  if (dist(m, c) > 1) jumpTo(g, m, c.x, c.z);
  return { ...c, k, noon: k.yaw + PI };
}
/** Een wijzer van gesmeed ijzer die naar +z wijst, van 0 tot `l` lang. */
const pointer = (l, w, c = DARK, glow = 0) => [[w, 0.12, l * 0.86, 0, 0, l * 0.43, c, T.METAL, { glow }], [w * 2.4, 0.13, w * 2.4, 0, 0, l * 0.74, c, T.METAL, { r: [0, PI / 4, 0], glow }], [w * 1.5, 0.14, w * 1.5, 0, 0, l * 0.9, BRASS, T.METAL, { r: [0, PI / 4, 0], glow: glow + 0.3 }], [w * 2, 0.16, w * 2, 0, 0, 0, BRASS, T.METAL, { glow }]];
const KNIFE = [[0.14, 0.05, 1.3, 0, 0, 0, DARK, T.METAL], [0.34, 0.06, 0.34, 0, 0, 0.3, DARK, T.METAL, { r: [0, PI / 4, 0] }], [0.2, 0.05, 0.2, 0, 0, 0.72, '#fff0c8', T.METAL, { r: [0, PI / 4, 0], glow: 1.4 }], [0.24, 0.1, 0.24, 0, 0, -0.66, BRASS, T.METAL, { r: [0, PI / 4, 0] }]];

/** Een blauwe echo van hemzelf. */
function ghost(m) {
  const r = makeModel(m.def.model), g = new THREE.Group(), mat = glowing(BLUE, 0.9, 0.42);
  r.animate({ t: 0, walk: 0, move: 0, atk: 0, breath: 0.5 });
  r.group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
  g.add(r.group);
  g.userData.tick = (dt, t) => { r.group.position.x = sin(t * 23) * 0.03; r.group.visible = (t * 9) % 7 > 0.5; };
  return g;
}
/** Haalt iets weg wat maar even in de kerker stond. */
function pop(D, o) {
  D.smash(o);
  const i = D.moving.indexOf(o.mesh);
  if (i >= 0) D.moving.splice(i, 1);
}
/** Zet iets breekbaars neer. */
function put(D, o, body) {
  o.mesh.position.set(o.x, o.y, o.z);
  D.group.add(o.mesh);
  D.moving.push(o.mesh);
  o.body = D.space.add({ x: o.x, z: o.z, bottom: o.y - 0.3, ...body });
  D.breakables.push(o);
  return o;
}

export const SPECIALS = {
  /** Hij zet de tijd stil voor een handvol messen. Ze hangen om je heen, en dan vliegen ze allemaal tegelijk. */
  messen(g, m) {
    const { me } = g, n = m.phase + 3, once = {}, time = 1.45, fly = 0.22, to = angleTo(me, m), y = m.base;
    for (let i = 0; i < n; i++) {
      const a = to + ((i + 0.5) / n - 0.5) * 2.7 + rand(-0.1, 0.1), at = from(me, a + PI / 2, i ? rand(-1.3, 1.3) : 0);
      let R = 6.6;
      while (R > 2.5 && !open(g, at.x + sin(a) * R, at.z + cos(a) * R)) R -= 0.6;
      const p = from(at, a, R), far = R + 6, knife = new THREE.Mesh(sharedGeo(KNIFE), solid), high = y + 1.1 + (i % 3) * 0.16;
      danger(g, { shape: 'line', ...p, y, len: far, w: 0.9, angle: a + PI, time: time + 0.1, dmg: m.dmg * 0.8, level: m.level, color: GOLD, from: m, once, cancel: gone(m) });
      knife.rotation.y = a + PI;
      g.fx.add(knife, time + fly, (q) => { const t = q * (time + fly), d = max(0, t - time) / fly * far; knife.position.set(p.x - sin(a) * d, high + (t < time ? sin(t * 40 + i) * 0.015 : 0), p.z - cos(a) * d); knife.scale.setScalar(min(1, t * 5)); });
      g.particles.burst(p.x, high, p.z, { n: 6, color: SPARKS, speed: 1.4, up: 0.4, size: 0.1, life: 0.5, gravity: 0, glow: 2.4 });
    }
    g.sound('tik', m);
    for (const at of [0.5, 1]) g.after(at, () => g.sound('tik', m));
    g.after(time, () => g.sound('whoosh', me));
    swing(m, 1.7, () => {}, 'shot');
    act(m, 1.8, (dt) => { turn(m, angleTo(m, g.me), dt * 2); });
    g.tip('messen', 'De messen hangen stil in de lucht. Straks vliegen ze allemaal tegelijk rechtdoor. Zoek een plek tussen de strepen.');
  },

  /** De klok slaat van één tot elf, en elke slag raakt een punt van de taart. Twaalf uur slaat hij nooit. */
  twaalf(g, m) {
    const c = centre(g, m);
    if (!c) return ringShot(g, m, 18), act(m, 1.4);
    const y = m.base, STEP = 0.44, WARN = 1.25, once = {}, both = m.phase > 2, total = WARN + 11 * STEP, hands = both ? [1, -1] : [1];
    const hour = (h) => c.noon - h * HOUR, at = (t) => min(12, max(0, (t - WARN) / STEP + 1));
    hush(g, m, total + 0.4);
    for (const dir of hands) for (let i = 1; i <= 11; i++) g.after((i - 1) * STEP, () => {
      if (gone(m)() || m.kneel) return;
      const a = hour(dir > 0 ? i : 12 - i);
      danger(g, { shape: 'cone', x: c.x, z: c.z, y, r: 15.5, angle: a, half: HOUR / 2, time: WARN, dmg: m.dmg * 0.85, level: m.level, color: '#ffb04a', from: m, once, cancel: gone(m), fx: () => {
        if (dir > 0) g.sound('klok', m);
        g.shake(0.12);
        for (const r of [3, 6, 9]) { const p = from(c, a, r); g.particles.burst(p.x, y + 0.3, p.z, { n: 9, color: SPARKS, speed: 1.6, up: 4, size: 0.16, life: 0.6, glow: 2.2, spread: r * 0.12 }); }
      } });
    });
    g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'cone', x: c.x, y, z: c.z, r: 13, angle: c.noon, half: HOUR / 2, time: 0.3, stay: total, color: SAFE });
    for (const dir of hands) {
      const hand = new THREE.Mesh(sharedGeo(pointer(9.6, 0.3, '#ffe9b0', 0.9)), solid);
      hand.position.set(c.x, y + 0.5, c.z);
      g.fx.add(hand, total, (q) => { hand.rotation.y = hour(dir * at(q * total)); hand.scale.setScalar(min(1, q * total * 3)); });
    }
    act(m, total + 0.2, (dt, t) => { m.breath = min(1, t * 2); m.yaw = hour(at(t)); });
    m.act.alone = true;
    g.sound('opwind', m);
    g.popup('Hij slaat alle uren, behalve twaalf!', GOLD);
    g.tip('twaalf', 'De grote klok slaat van één tot elf. Elke slag raakt het stuk vloer waar de wijzer komt. Twaalf uur slaat hij nooit, dus daar sta je veilig. Je kunt ook achter de wijzer aan lopen.');
  },

  /** Eén slag op de grote gong. Wie hem kan zien, voelt hem. */
  gong(g, m) {
    const c = centre(g, m), WAIT = 3.3;
    if (!c) return ringShot(g, m, 18), act(m, 1.4);
    const y = m.base, { space } = g.area;
    hush(g, m, WAIT + 0.5);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = c.k.P(a * 9.3, b * 9.3); g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'circle', ...p, y, r: 1.3, time: WAIT, stay: 0.2, color: SAFE }); }
    let beat = 0;
    act(m, WAIT + 0.5, (dt, t) => {
      m.breath = min(1, t * 0.8);
      if (t > beat && t < WAIT) { beat += max(0.16, 0.6 - t * 0.14); g.sound('tik', m); g.fx.ring(m.x, y + 2.4 + t * 0.2, m.z, 0.6 + (WAIT - t) * 1.6, { color: GOLD, time: 0.3, size: 0.16 }); }
      if (t < WAIT || m.act.hit) return;
      m.act.hit = true;
      g.sound('gong', m);
      g.shake(0.7);
      g.fx.ring(m.x, y + 0.4, m.z, 16, { color: GOLD, time: 0.45, size: 0.8, from: 1 });
      g.fx.ring(m.x, y + 1.8, m.z, 16, { color: '#ffffff', time: 0.4, size: 0.4, from: 1 });
      const { hero } = g;
      if (!hero.dead && space.sees(m.x, y + 1.7, m.z, hero.x, hero.y + 1.1, hero.z)) strike(g, m.dmg * 1.6, m.level, { kind: 'area', from: m, hit: 'slow' });
      else if (!hero.dead) g.popup('De slag gaat aan je voorbij', SAFE);
    });
    m.act.alone = true;
    g.popup('Zoek dekking achter een pilaar!', GOLD);
    g.tip('gong', 'Hij gaat op de grote gong slaan. Iedereen die hem dan kan zien, wordt geraakt. Ga achter een pilaar staan, op de groene plek.');
  },

  /** Hij laat een echo van zichzelf achter. Breek je die niet, dan springt hij terug in de tijd. */
  terug(g, m) {
    const D = g.dungeon, k = D?.trick;
    if (!k || D.breakables.some((o) => o.type === 'echo')) return SPECIALS.messen(g, m);
    const free = (p) => open(g, p.x, p.z) && D.space.free(p.x, p.z, 0.9, m.base), TIME = 4.6, hp = m.hp;
    const p = [...(k.path || []), ...Array.from({ length: 14 }, () => k.P(rand(-9, 9), rand(-9, 9)))].find((q) => dist(q, m) > 4 && dist(q, g.hero) > 2.5 && free(q));
    if (!p) return SPECIALS.messen(g, m);
    const o = put(D, { type: 'echo', x: p.x, y: m.base, z: p.z, r: 0.85, h: 2.8, mesh: ghost(m), m }, { r: 0.62, top: m.base + 2.6 }), here = () => D.breakables.includes(o);
    o.mesh.rotation.y = angleTo(p, g.hero);
    danger(g, { shape: 'circle', x: p.x, z: p.z, y: m.base, r: 1.7, time: TIME, dmg: 0, color: BLUE, cancel: () => !here() });
    g.fx.bolt({ x: m.x, y: m.base + 2, z: m.z }, { x: p.x, y: m.base + 2, z: p.z }, BLUE, 0.4, 0.1);
    g.after(TIME, () => {
      if (!here()) return;
      pop(D, o);
      if (g.dungeon !== D || gone(m)() || m.kneel) return;
      const back = min(hp - m.hp, m.maxHp * 0.06);
      jumpTo(g, m, p.x, p.z);
      if (back > 0) m.hp += back;
      g.fx.ring(m.x, m.base + 0.3, m.z, 3, { color: BLUE, time: 0.5, size: 0.3 });
      g.popup('Hij heeft de tijd teruggedraaid!', BLUE);
    });
    g.sound('afloop', p);
    act(m, 0.9, (dt, t) => { m.breath = max(0, 1 - t); });
    g.popup('Een echo! Sla hem kapot!', BLUE);
    g.tip('echo', 'Dat blauwe is wie hij daarnet was. Breek die echo snel, anders springt hij terug en krijgt hij zijn leven weer. Lukt het je, dan is hij even versuft.');
  },

  /** Zijn veer is afgelopen. Loop om hem heen en draai aan zijn sleutel, voor een van zijn soldaten het doet. */
  leeg(g, m) {
    const TIME = 3.6, start = g.t, stop = gone(m), empty = () => m.slack > g.t;
    m.slack = g.t + TIME;
    m.atk = null;
    g.sound('afloop', m);
    g.popup('Zijn veer is leeg!', GOLD);
    const n = g.mobs.filter((q) => q.owner === m && !q.dead && q.kind === 'opwinder' && !still(g, q)).sort((a, b) => dist(a, m) - dist(b, m))[0];
    if (n) n.task = (dt) => {
      if (stop() || !empty() || n.slack > g.t) return false;
      const p = from(m, m.yaw + PI, m.r + n.r + 0.35);
      if (dist(n, p) > 0.8) { walk(g, n, angleTo(n, p), n.speed, dt); return true; }
      turn(n, angleTo(n, m), dt * 9);
      if (g.t < start + 2.1) return true;
      m.slack = 0;
      g.popup('Een soldaat windt hem weer op!', '#ff8a5a');
      return false;
    };
    act(m, TIME + 0.1, () => !empty());
    m.act.alone = true;
    m.act.end = () => { m.slack = 0; if (!m.dead) g.sound('opwind', m); };
    g.tip('leeg', 'Zijn veer is leeg! Ren om hem heen en draai aan de sleutel in zijn rug, met E of met een klap. Pas op: zijn soldaten proberen hem weer op te winden.');
  },
};

/** De wijzers van de grote klok boven zijn kamer laten los. Soms valt er een wekker mee, en die is voor jou. */
const FALLING = pointer(17, 0.62);
export const ROOMS = {
  klokkenmaker: { say: 'De wijzers van de grote klok vallen naar beneden! En er vallen wekkers mee.', go(g, m, k) {
    const { me } = g, y = m.base, D = g.dungeon, a0 = rand(0, PI);
    for (let i = 0; i < k; i++) {
      const a = a0 + i * (PI / 2) + rand(-0.3, 0.3), mid = from({ x: me.x + (i ? rand(-3, 3) : me.vx * 0.4), z: me.z + (i ? rand(-3, 3) : me.vz * 0.4) }, a, -8.5), time = 1.4 + i * 0.45, o = new THREE.Mesh(sharedGeo(FALLING), solid);
      danger(g, { shape: 'line', ...mid, y, len: 17, w: 1.9, angle: a, time, dmg: m.dmg * 0.8, level: m.level, color: '#d8a24a', name: 'een vallende wijzer', cancel: gone(m), fx: () => {
        g.sound('thud', me);
        g.shake(0.3);
        for (const r of [2, 6, 10, 14]) { const p = from(mid, a, r); if (open(g, p.x, p.z)) g.particles.burst(p.x, y + 0.2, p.z, { n: 7, color: ['#8a7a68', GOLD], speed: 3, up: 2, size: 0.16, life: 0.6 }); }
      } });
      o.rotation.y = a;
      o.castShadow = true;
      g.fx.add(o, time + 0.5, (q) => { const t = q * (time + 0.5), h = max(0, 1 - t / time); o.position.set(mid.x, y + 0.1 + h * h * 11 - max(0, t - time - 0.2) * 1.4, mid.z); });
    }
    if (D && D.breakables.filter((o) => o.type === 'wekker').length < 2) spots(g, 1, 6, () => {
      for (let t = 0; t < 12; t++) {
        const p = from(me, rand(0, 6.28), rand(3.5, 6.5));
        if (!open(g, p.x, p.z) || !D.space.free(p.x, p.z, 0.7, y)) continue;
        const o = put(D, { type: 'wekker', ...p, y, r: 0.62, h: 1.1, mesh: alarmClock() }, { r: 0.5, top: y + 0.95 });
        g.fx.ring(p.x, y + 0.2, p.z, 1.3, { color: SAFE, time: 0.5, size: 0.18 });
        g.after(16, () => { if (D.breakables.includes(o)) pop(D, o); });
        break;
      }
    });
  } },
};

/** Wat er gebeurt als iets van dit eiland breekt. */
export const BREAK = {
  /** Een wekker loopt af, en iedereen die hem hoort, schrikt zich stil. */
  wekker(g, b) {
    const { area } = g, i = area.moving.indexOf(b.mesh);
    if (g.dungeon && i >= 0) area.moving.splice(i, 1);
    g.sound('wekker', b);
    g.tally('clocks');
    g.shake(0.15);
    g.particles.burst(b.x, b.y + 0.7, b.z, { n: 34, color: ['#c8483a', BRASS, IVORY, '#5a5f68'], speed: 4.4, up: 3.4, size: 0.14, life: 1, floor: b.y });
    const n = stopAround(g, b, 8, 3);
    if (n) g.popup(n > 1 ? `${n} vijanden staan stil!` : 'Hij staat stil!', GOLD);
    onEvent(g, 'barst');
    g.tip('wekker', 'Een wekker! Alles binnen acht meter staat drie tellen stil, ook wat er al door de lucht vliegt. Behalve jij.');
  },
  /** De echo van De Klokkenmaker. */
  echo(g, b) {
    const { m } = b, i = g.area.moving.indexOf(b.mesh);
    if (i >= 0) g.area.moving.splice(i, 1);
    g.sound('ice', b);
    g.particles.burst(b.x, b.y + 1.4, b.z, { n: 50, color: [BLUE, '#ffffff', '#3a9ac8'], speed: 4, up: 2, size: 0.18, life: 0.9, gravity: 0.2, glow: 2.4, spread: 0.7 });
    if (m.dead || m.kneel) return;
    g.fx.bolt({ x: b.x, y: b.y + 1.5, z: b.z }, { x: m.x, y: m.base + m.h * 0.5, z: m.z }, BLUE, 0.4, 0.14);
    afflict(g, m, 'stun', 5);
    g.popup('Echo gebroken! Hij is even versuft!', '#ffe95a');
  },
};

// ---------- De list: de sleutel in zijn rug ----------
const ARROW = [...Array.from({ length: 9 }, (_, i) => { const a = 0.5 + i * 0.6; return [0.3, 0.06, 0.05, cos(a) * 0.7, sin(a) * 0.7, 0, '#ffffff', T.PLAIN, { r: [0, 0, a + PI / 2] }]; }), [0.28, 0.07, 0.05, 0.8, 0.24, 0, '#ffffff', T.PLAIN, { r: [0, 0, 0.75] }], [0.28, 0.07, 0.05, 0.56, 0.26, 0, '#ffffff', T.PLAIN, { r: [0, 0, 2.3] }]];
const INLAY = '#c8a868', flat = (w, d, u, v, c, a = 0, o = {}) => [w, 0.05, d, u, 0.012, -v, c, T.METAL, { r: [0, a, 0], ...o }];

export const TRICKS = {
  sleutel: {
    special: 'leeg',
    /** De vloer is een grote wijzerplaat, en twaalf uur is recht tegenover de deur. */
    build(k) {
      for (let h = 0; h < 12; h++) {
        const a = h * HOUR, big = h % 3 === 0, r = 5.3, u = sin(a), v = cos(a);
        k.fixed.push(flat(big ? 0.46 : 0.24, big ? 1.5 : 1, u * r, v * r, h ? INLAY : '#ffe9a8', -a, { glow: h ? 0.08 : 0.5 }));
        if (!h) for (const s of [-1, 1]) k.fixed.push(flat(0.12, 1.5, s * 0.42, r, '#ffe9a8', 0, { glow: 0.5 }));
        for (let i = 0; i < 4; i++) { const q = a + ((i + 0.5) / 4) * HOUR; k.fixed.push(flat(0.84, 0.16, sin(q) * 6.3, cos(q) * 6.3, i % 2 ? INLAY : shade(INLAY, 0.8), -q)); }
      }
      for (const [h, len, w] of [[11, 4.4, 0.24], [11.92, 3, 0.36]]) { const a = h * HOUR; k.fixed.push(flat(w, len, sin(a) * len * 0.5, cos(a) * len * 0.5, '#3a2e34', -a)); }
      k.fixed.push(...gear(0.7, 0.07, BRASS, { axis: 'y', y: 0.02, n: 12, c: 0 }));
      // Tandwielen die uit de vloer steken, tegen de muren
      for (const [u, v, R, c] of [[-10.6, 2.6, 1.5, COPPER], [-10.6, -1.2, 1, VERDI], [10.6, -2.6, 1.5, BRASS], [10.6, 1.2, 1, COPPER]]) k.fixed.push(...gear(R, 0.4, c, { axis: 'x', x: u, y: 0.3, z: -v, n: 14, c: 0 }));
      for (const [u, v] of [[-10.2, 9.6], [10.2, 9.6]]) k.lamp(u, 3, v, GOLD, 8, 9);
      k.touch(0, 0, 'Draai aan de sleutel', 1.7);
      k.list.push({ at: 0 });
      k.arrow = new THREE.Mesh(sharedGeo(ARROW), glowing('#ffc23a', 1.9));
      k.arrow.visible = false;
      k.D.group.add(k.arrow);
      k.light = k.lamp(0, 2, 0, GOLD, 0, 6);
      k.path = [];
      k.note = 0;
    },
    ready: (k) => !!k.open,
    use(k, g, q, m) {
      k.open = false;
      m.slack = 0;
      const b = from(m, m.yaw + PI, m.r);
      g.sound('opwind', m);
      g.sound('instort', m);
      g.particles.burst(b.x, m.base + 1.8, b.z, { n: 40, color: [BRASS, GOLD, COPPER, '#ffffff'], speed: 5.4, up: 4, size: 0.15, life: 1.1, floor: m.base, glow: 1.4 });
      for (let i = 0; i < 5; i++) { const o = mesh(gear(rand(0.14, 0.26), 0.08, i % 2 ? BRASS : COPPER, {})), a = m.yaw + PI + rand(-1, 1), v = rand(3, 6), up = rand(4, 7); g.fx.add(o, 1.3, (t) => { const s = t * 1.3; o.position.set(b.x + sin(a) * v * s, max(m.base + 0.1, m.base + 1.8 + up * s - 9 * s * s), b.z + cos(a) * v * s); o.rotation.set(s * 9, s * 4, s * 7); }); }
      k.hit(g, m);
    },
    /** Een gewone klap van achteren draait de sleutel ook om. */
    swing(k, g, m) {
      if (!k.open || dist(k.spots[0], g.hero) > k.spots[0].r || !facing(g, m, 0.9)) return false;
      this.use(k, g, null, m);
      return true;
    },
    tick(k, g, m, dt) {
      const [spot] = k.spots, open = (k.open = !!m && k.rest <= 0 && m.slack > g.t);
      k.arrow.visible = open;
      k.light.power = open ? 9 : 0;
      if (!m) { k.path.length = 0; return; }
      const a = m.yaw + PI, b = from(m, a, m.r + 0.75);
      Object.assign(spot, b, { y: m.base });
      if (open) {
        const q = from(m, a, m.r + 0.42);
        k.arrow.position.set(q.x, m.base + 1.95, q.z);
        k.arrow.rotation.set(0, a, 0);
        k.arrow.rotateZ(-k.t * 3.4);
        k.arrow.scale.setScalar(1 + sin(k.t * 7) * 0.08);
        Object.assign(k.light, { x: b.x, y: m.base + 2, z: b.z });
      }
      // Onthoud waar hij de laatste vier tellen was, voor zijn echo
      if ((k.note -= dt) > 0) return;
      k.note = 0.5;
      k.path.push({ x: m.x, z: m.z });
      if (k.path.length > 8) k.path.shift();
    },
  },
};

// ---------- Krachten van gear ----------
const SAW = 6;
export const POWERS = {
  /** Elke twaalfde klap is de klokslag. */
  twelfth: { hit(g, m, o) {
    if (o.echo || o.kind === 'dot' || o.kind === 'list') return;
    g.strokes = (g.strokes || 0) + 1;
    if (g.strokes < 12) return;
    g.strokes = 0;
    g.sound('klok', m);
    g.popup('Twaalf uur!', GOLD);
    g.shake(0.3);
    g.fx.ring(m.x, m.y + 0.2, m.z, 6, { color: GOLD, time: 0.45, size: 0.3 });
    for (const n of awake(g, 14)) if (dist(n, m) < 6 + n.r) afflict(g, n, 'stun', 1.6);
    hurtMob(g, m, g.d.dmg * 5, { kind: 'skill', type: 'phys', knock: 0, echo: true });
  } },
  /** Pijlen ketsen door naar wie er in de buurt staat. */
  ricochet: { hit(g, m, o) {
    if (o.kind !== 'shot' || o.echo) return;
    const next = awake(g, 40).filter((n) => n !== m && dist(n, m) < 9 + n.r).sort((a, b) => dist(a, m) - dist(b, m)).slice(0, 2);
    if (!next.length) return;
    g.sound('metal', m);
    for (const n of next) { g.fx.bolt({ x: m.x, y: m.y + m.h * 0.6, z: m.z }, { x: n.x, y: n.y + n.h * 0.6, z: n.z }, '#8ff0c8', 0.18, 0.05); hurtMob(g, n, g.d.dmg * 0.5, { kind: 'skill', type: 'phys', knock: 1, echo: true }); }
  } },
  /** Wegduiken kost jou een tel, en de rest anderhalve. */
  stolen: { dash(g) {
    if (g.stolenAt > g.t || !awake(g, 6).length) return;
    g.stolenAt = g.t + 10;
    stopAround(g, g.me, 6, 1.5);
    g.sound('tik');
    g.popup('Een seconde gestolen', '#8ff0ff');
  } },
  /** Bijna dood? Dan is het weer vier tellen geleden. */
  rewind: { tick(g) {
    const { hero, d } = g, past = (g.past ||= []);
    if (hero.dead) { past.length = 0; return; }
    if (hero.hp < d.maxHp * 0.25 && past[0] > hero.hp && !(g.rewindAt > g.t)) {
      g.rewindAt = g.t + 60;
      hero.hp = min(d.maxHp, max(...past));
      hero.st = {};
      stopAround(g, hero, 7, 2.5);
      g.sound('afloop');
      g.popup('De tijd draait terug!', BLUE);
      g.particles.burst(hero.x, hero.y + 1, hero.z, { n: 40, color: [BLUE, '#ffffff', GOLD], speed: 3, up: 2, size: 0.14, life: 0.9, gravity: 0, glow: 2.4 });
    }
    past.push(hero.hp);
    if (past.length > 8) past.shift();
  } },
  /** Vaardigheden zetten tandwielen om je heen in beweging. */
  gears: {
    cast(g) {
      const list = (g.saws = (g.saws || []).filter((s) => s > g.t));
      if (list.length > 2) { list.shift(); list.push(g.t + SAW); return; }
      const { hero } = g, o = mesh(gear(0.42, 0.12, [BRASS, COPPER, VERDI][list.length], { axis: 'y', n: 12 })), a0 = list.length * 2.1;
      list.push(g.t + SAW);
      g.sound('metal');
      g.fx.add(o, SAW, (k) => { const t = k * SAW, a = a0 + t * 4.4, r = 2.1 * min(1, t * 3); o.position.set(hero.x + sin(a) * r, hero.y + 0.5, hero.z + cos(a) * r); o.rotation.y = t * 14; o.scale.setScalar(min(1, t * 4, (SAW - t) * 4)); });
    },
    tick(g) {
      const n = g.saws?.filter((s) => s > g.t).length;
      if (!n || g.hero.dead) return;
      for (const m of awake(g, 2.8)) if (abs(m.base - g.hero.y) < 2.4) { hurtMob(g, m, g.d.dmg * 0.3 * n, { kind: 'skill', type: 'phys', area: true, knock: 0, echo: true }); g.particles.burst(m.x, m.y + m.h * 0.4, m.z, { n: 5, color: SPARKS, speed: 3, up: 1.5, size: 0.08, life: 0.4, glow: 2.4 }); }
    },
  },
};

// ---------- Als de tijd hapert ----------
/** Af en toe slaat de tijd een paar tellen over, en staan je vijanden zomaar stil. */
export function air(g, dt) {
  if (g.weather?.kind !== 'hapering' || g.indoors || g.hero.dead) return;
  g.hiccup = (g.hiccup ?? 5) - dt;
  if (g.hiccup > 0) return;
  g.hiccup = rand(6, 9);
  for (const m of g.mobs) if (!m.dead && !m.buried && dist(m, g.hero) < 60) stopTime(g, m, 1.6);
  if (!awake(g, 24).length) return;
  g.sound('tik');
  g.tip('hapering', 'De tijd hapert! Om de paar tellen staan je vijanden even stil. Dat is jouw moment.');
}
/** Een porseleinen pop breekt in scherven, en bij een tijddief vind je je eigen tijd terug. */
export function died(g, m) {
  if (m.kind === 'porselein') {
    g.sound('pot', m);
    g.particles.burst(m.x, m.y + 0.8, m.z, { n: 40, color: ['#fff6f0', '#5a8fb8', '#f09aa0'], speed: 4.4, up: 3, size: 0.13, life: 1, floor: m.base });
    danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 1.7, time: 0.75, dmg: m.dmg * 0.5, level: m.level, color: '#fff0e8', name: 'scherven van een pop', fx: (e) => g.particles.burst(e.x, e.y + 0.2, e.z, { n: 18, color: ['#fff6f0', '#c8d8e8'], speed: 2, up: 4.4, size: 0.12, life: 0.6 }) });
  }
  if (m.kind === 'tijddief' && g.cds.some((c) => c > 0)) {
    for (let i = 0; i < g.cds.length; i++) g.cds[i] = max(0, g.cds[i] - 5);
    g.popup('Vijf tellen tijd terug!', GOLD);
    g.sound('tik');
  }
}
