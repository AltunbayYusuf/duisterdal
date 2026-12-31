// De gevechten van Het Einde: de vijf vormen van De Punt, zijn vragen en letters, het grote boek waar oude hoofdstukken uit
// omhoog klappen, de streken van De Kat, en de krachten van de gear die je hier vindt.
import * as THREE from 'three';
import { sharedGeo } from '../gfx/build.js';
import { letters } from '../gfx/letters.js';
import { glowing, solid } from '../gfx/material.js';
import { ball } from '../gfx/models_einde.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, clamp, dist, lerp, pick, rand, shuffle } from '../core/util.js';
import { CLASSES } from '../data/classes.js';
import { act, ringShot } from '../game/bosses.js';
import { gone, open, spots } from '../game/bossroom.js';
import { afflict, hurtMob, hurtPlayer } from '../game/combat.js';
import { flow, PEN_COLOR, PENS, pens, pour } from '../game/kleur.js';
import { swing, turn } from '../game/mobs.js';
import { light } from '../game/quirks.js';
import { danger, fire, pool, wave } from '../game/shots.js';
import { landing } from '../game/steps.js';
import { stopTime } from '../game/still.js';
import { fall } from './wolk_mobs.js';

export { USE, air } from './einde_stad.js';

const { sin, cos, abs, floor, hypot, max, min, atan2, PI } = Math, HALF = 10.2, INK = '#16141f', DOT = '#6a62a0', PAPER = '#fbf6ea', GOLD = '#ffc81e', YELLOW = '#ffe45a', SPLAT = ['#16141f', '#3a3850', '#5a5478'];
const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/** Zolang hij met iets groots bezig is, staan zijn helpers stil. */
const hush = (g, m, time) => { for (const n of g.mobs) if (n.owner === m && !n.dead) stopTime(g, n, time); };
/** Springt in `time` tellen met een boog naar p. Geeft een functie voor elke tel. */
const hop = (m, p, time, h = 2.6) => { const x = m.x, z = m.z; return (t) => { const k = clamp(t / time, 0, 1); m.x = lerp(x, p.x, k); m.z = lerp(z, p.z, k); m.leap = 4 * h * k * (1 - k); return k >= 1; }; };
const splat = (g, p, y, n = 18, o = {}) => g.particles.burst(p.x, y, p.z, { n, color: SPLAT, speed: 4, up: 3, size: 0.17, life: 0.8, ...o });
const block = (parts, mat = solid) => { const o = new THREE.Mesh(sharedGeo(parts), mat); o.castShadow = mat === solid; return o; };
/** De kamer met het grote boek, of niets als hij ergens anders vecht. */
const book = (g) => { const k = g.dungeon?.trick; return k?.kind === 'hoofdstuk' ? k : null; };
const plain = (g, m, n = 16) => { ringShot(g, m, n); act(m, 1.4); };
const BALL = ball(0.9, INK, 0, 0.9, 0), DROP = ball(0.55, INK, 0, 0.55, 0, T.PLAIN, {}, 5);
/** Een baan dwars door de kamer, door punt p en in richting a: waar hij begint, en hoe lang hij is. */
function lane(k, p, a) {
  const [u, v] = k.local(p), [du, dv] = k.local({ x: k.cx + sin(a), z: k.cz + cos(a) }), far = (s) => min(...[[u, du], [v, dv]].map(([q, d]) => (abs(d) < 1e-3 ? 99 : (((s * d > 0 ? HALF : -HALF) - q) / d) * s))), back = far(-1);
  return { x: p.x - sin(a) * back, z: p.z - cos(a) * back, len: back + far(1) };
}
/** Waar jij straks bent, maar nooit in een muur. */
function ahead(k, me, s) { const p = { x: me.x + (me.vx || 0) * s, z: me.z + (me.vz || 0) * s }; if (!k) return p; const [u, v] = k.local(p); return k.P(clamp(u, -9.4, 9.4), clamp(v, -9.4, 9.4)); }

// ---------- Wat hij vraagt ----------
/** [vraag, goede antwoord, fout, fout]. Een functie krijgt de speler. */
const QUIZ = [
  ['Hoeveel grote vuren waren er uitgegaan?', 'Zeven', 'Zes', 'Acht'], ['Wat droeg Koning Bulder in zijn kasteel?', 'Een pyjama', 'Een harnas', 'Een regenjas'], ['Hoe laat bleef de tijd staan in Koperstad?', 'Vijf voor twaalf', 'Kwart over drie', 'Etenstijd'],
  ['Hoeveel armen heeft Keizer Octaaf?', 'Acht', 'Zes', 'Tien'], ['Welke lijn rijdt de walvis?', 'Lijn 12', 'Lijn 7', 'Hij rijdt niet, het is een vis'], ['Wie voer jou naar elk eiland?', 'Kapitein Mare', 'Kapitein Zoutklauw', 'Tante Vouw'],
  ['Wat zag je in het paleis van koningin Hannah overal?', 'Jezelf', 'Spinnen', 'Boekenkasten'], ['Waar kun je in het Zwamwoud op springen?', 'Op zwammen', 'Op wolken', 'Op badeenden'], ['Hoe heet het dorp waar je begon?', 'Duisterdal', 'Lichtdal', 'Hoe heette het ook alweer'],
  ['Wat komt er na een punt?', 'Een nieuwe zin', 'Niets', 'Nog minder'], ['Wat houdt burgemeester Alva bij?', 'Het dorp', 'Een dagboek', 'Duiven'],
  (p) => ['En wat ben jij eigenlijk?', CLASSES[p.cls].name, ...shuffle(Object.entries(CLASSES).filter(([k]) => k !== p.cls).map(([, c]) => c.name)).slice(0, 2)],
  (p) => ['Welk level ben jij?', `Level ${p.level}`, `Level ${p.level - 7}`, `Level ${p.level > 95 ? p.level - 3 : p.level + 4}`],
  (p) => ['Hoe heet jij?', p.name, 'Bram', 'Dat weet ik niet meer'],
];
function ask(g, k) {
  k.asked ||= [];
  if (k.asked.length > 9) k.asked.length = 0;
  const i = pick(QUIZ.map((_, n) => n).filter((n) => !k.asked.includes(n))), [q, ...a] = typeof QUIZ[i] === 'function' ? QUIZ[i](g.p) : QUIZ[i], order = shuffle([0, 1, 2]);
  k.asked.push(i);
  return { q, a: order.map((n) => a[n]), good: order.indexOf(0) };
}
const PLACES = [[-6.4, 0.6], [0, -4.4], [6.4, 0.6]];

const WORD = 'EINDE', ROWS = [-7.6, -3.8, 0, 3.8, 7.6];
const FORMS = [null, ['Dubbelpunt', 'Er komt dus toch nog iets:'], ['Uitroepteken', 'Nu is het genoeg!'], ['Vraagteken', 'Waarom ga je niet gewoon weg?'], ['Beletselteken', 'Ik wil niet meer praten...']];
/** Bij elke nieuwe fase wordt hij een ander leesteken, en verdwijnt er een kleur. */
export const PHASES = {
  punt(g, m) {
    const i = m.phase - 2, [name, line] = FORMS[m.phase - 1];
    m.rig.form = m.phase;
    g.ui.banner(name, `"${line}"`, m.phase < 5 ? PEN_COLOR[i] : '#ffffff');
    g.sound('stempel', m);
    if (i < 3 && pens(g)[i] > 0) { pour(g, i, m, false, { v: 26, max: 70 }); g.after(1.2, () => g.ui.msg(`Het ${PENS[i]} loopt uit de bladzijde weg.`, PEN_COLOR[i])); }
  },
};

export const SPECIALS = {
  // ---------- De Punt ----------
  /** Hij stuitert, en komt neer waar jij staat. Na de laatste keer is hij zo plat als een vlek. */
  stuiter(g, m) {
    const k = book(g), N = 1 + m.fury, UP = 0.45, HANG = 0.6, AIM = 0.74, ONE = UP + HANG + AIM + 0.24, y = m.base, { rig } = m, top = 8.4;
    let n = -1, to = null, from = m;
    act(m, N * ONE + 1.7, (dt, t) => {
      const i = min(N, floor(t / ONE)), q = t - i * ONE;
      if (i >= N) { m.leap = 0; rig.squash = max(0, 0.75 * (1 - (t - N * ONE) / 1.6)); return; }
      if (i !== n) { n = i; to = null; rig.squash = -0.3; g.sound('whoosh', m); }
      if (q < UP) m.leap = top * (q / UP) ** 0.6;
      else if (q < UP + HANG) { m.leap = top; const p = ahead(k, g.me, 0.1), D = dist(m, p), v = min(D, 13 * dt); if (D > 0.1) { m.x += ((p.x - m.x) / D) * v; m.z += ((p.z - m.z) / D) * v; } } else {
        if (!to) {
          to = ahead(k, g.me, 0.18); from = { x: m.x, z: m.z };
          danger(g, { shape: 'circle', ...to, y, r: 2.9, time: AIM, dmg: m.dmg * 1.1, level: m.level, color: DOT, from: m, cancel: gone(m), fx: () => {
            g.sound('stempel', m); g.shake(0.4); splat(g, to, y + 0.3, 30, { speed: 6 });
            if (m.fury > 1) wave(g, { x: to.x, y, z: to.z, from: 1.6, max: 11, speed: 13, dmg: m.dmg * 0.7, level: m.level, color: DOT, name: m.name });
            if (i === N - 1) { m.slack = g.t + 1.6; g.popup('Plat!', YELLOW); }
          } });
        }
        const f = clamp((q - UP - HANG) / AIM, 0, 1), s = min(1, f * 1.4);
        m.x = lerp(from.x, to.x, s); m.z = lerp(from.z, to.z, s);
        m.leap = f < 0.76 ? top : top * (1 - ((f - 0.76) / 0.24) ** 2);
        rig.squash = f >= 1 ? 0.6 : -0.3;
      }
    });
    m.act.end = () => { m.leap = 0; rig.squash = 0; };
    g.tip('stuiter', 'De Punt stuitert! Kijk naar de kring op de grond, niet naar hem. Na de laatste stuiter is hij even plat, en komt alles harder aan.');
  },

  /** Puntje, puntje, puntje. Een stippellijn die achter je aan loopt. */
  puntjes(g, m) {
    const N = 5 + m.fury * 2, GAP = 0.36, WARN = 0.92, y = m.base;
    let i = 0;
    act(m, 0.4 + N * GAP + 0.5, (dt, t) => {
      turn(m, angleTo(m, g.me), dt * 4);
      if (i >= N || t < 0.35 + i * GAP) return;
      const p = ahead(book(g), g.me, 0.22);
      i++;
      if (!open(g, p.x, p.z)) return;
      g.sound('krabbel', p);
      danger(g, { shape: 'circle', ...p, y, r: 1.35, time: WARN, dmg: m.dmg * 0.75, level: m.level, color: DOT, from: m, cancel: gone(m), fx: () => { g.sound('stempel', p); splat(g, p, y + 0.2, 10); } });
      fall(g, DROP, p.x, y - 0.3, p.z, WARN, { still: true });
    });
    g.tip('puntjes', 'Puntje, puntje, puntje. Ze volgen je, dus blijf lopen en draai niet om.');
  },

  /** Twee punten rollen kruiselings door de kamer, precies door de plek waar jij staat. */
  dubbel(g, m) {
    const k = book(g);
    if (!k) return plain(g, m, 18);
    const N = 1 + m.fury, WARN = 0.98, GAP = 1.3, y = m.base, { rig } = m;
    let n = 0, a0 = rand(0, PI);
    act(m, 0.4 + N * GAP + 0.4, (dt, t) => {
      turn(m, angleTo(m, g.me), dt * 3);
      rig.show = t > 0.3 && t < 0.3 + N * GAP ? 0 : 1;
      if (n >= N || t < 0.35 + n * GAP) return;
      const p = ahead(k, g.me, 0.3), once = {};
      a0 += 0.8; n++;
      g.sound('throw', m);
      for (const a of [a0, a0 + PI / 2]) {
        const l = lane(k, p, a);
        danger(g, { shape: 'line', x: l.x, z: l.z, y, len: l.len, w: 2, angle: a, time: WARN, dmg: m.dmg * 0.95, level: m.level, once, color: DOT, from: m, cancel: gone(m), fx: () => { g.sound('smak', p); const o = block(BALL); g.fx.add(o, 0.42, (f) => { o.position.set(l.x + sin(a) * l.len * f, y, l.z + cos(a) * l.len * f); o.rotation.set(0, a, 0); o.rotateX(f * 20); }); } });
      }
    });
    m.act.end = () => { rig.show = 1; };
    g.tip('dubbel', 'Een dubbelpunt zijn er twee. Ze rollen kruiselings door de plek waar je staat. Ga in een van de vier hoeken ertussen staan.');
  },

  /** Drie uitroeptekens: eerst valt de streep, dan de punt. */
  uitroep(g, m) {
    const N = 3, WARN = 0.85, GAP = 1.55, y = m.base, k = book(g), LEN = 15;
    let n = 0;
    act(m, 0.3 + N * GAP + 0.4, (dt, t) => {
      if (n >= N || t < 0.3 + n * GAP) { if (t % GAP > 1.1) turn(m, angleTo(m, g.me), dt * 6); return; }
      const a = angleTo(m, g.me), at = { x: m.x, z: m.z };
      n++;
      m.yaw = a;
      g.sound('whoosh', m);
      danger(g, { shape: 'line', ...at, y, len: LEN, w: 2.3, angle: a, time: WARN, dmg: m.dmg * 1.05, level: m.level, color: PEN_COLOR[0], from: m, cancel: gone(m), fx: () => { g.sound('stempel', m); g.shake(0.35); for (let d = 2; d < LEN; d += 2.2) splat(g, { x: at.x + sin(a) * d, z: at.z + cos(a) * d }, y + 0.2, 5); } });
      const o = new THREE.Group(), s = block(Array.from({ length: 9 }, (_, i) => [0.9 + i * 0.13, 0.8, 1.62, 0, 0.4, 1.6 + i * 1.5, INK]));
      o.add(s);
      g.fx.add(o, WARN + 0.35, (f) => { const q = f * (WARN + 0.35), up = 1.45 * (1 - ease((q - WARN * 0.55) / (WARN * 0.45))); o.position.set(at.x, y, at.z); o.rotation.y = a; s.rotation.x = -up; s.scale.setScalar(q > WARN ? max(0.01, 1 - (q - WARN) / 0.35) : 1); });
      g.after(WARN * 0.62, () => { // en de punt eronder
        if (gone(m)()) return;
        const p = ahead(k, g.me, 0.25);
        if (!open(g, p.x, p.z)) return;
        danger(g, { shape: 'circle', ...p, y, r: 2.2, time: 0.85, dmg: m.dmg * 0.9, level: m.level, color: PEN_COLOR[0], from: m, cancel: gone(m), fx: () => { g.sound('stempel', p); splat(g, p, y + 0.3, 16); } });
        fall(g, BALL, p.x, y - 0.3, p.z, 0.85, { still: true });
      });
    });
    g.tip('uitroep', 'Een uitroepteken is een streep en een punt. Stap opzij voor de streep, en blijf daarna niet staan, want de punt komt nog.');
  },

  /** Hij stelt een vraag. Ga op het goede antwoord staan voordat de tijd om is. */
  vraag(g, m) {
    const k = book(g);
    if (!k) return plain(g, m, 20);
    const { q, a, good } = ask(g, k), TIME = 7.6 - m.fury * 0.6, y = m.base, jump = hop(m, k.P(0, 7.4), 0.7);
    let done = false;
    hush(g, m, TIME + 1.2);
    k.wait = max(k.wait, TIME + 4);
    k.goal = k.P(...PLACES[good]);
    g.sound('ping', m);
    PLACES.forEach((p, i) => g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'circle', ...k.P(...p), y, r: 2.2, time: TIME, stay: 0.2, color: PEN_COLOR[i] }));
    act(m, TIME + 0.9, (dt, t) => {
      if (jump(t)) { m.leap = 0; turn(m, k.yaw, dt * 6); }
      const [u, v] = k.local(g.hero), at = PLACES.findIndex(([x, z]) => hypot(u - x, v - z) < 2.35);
      k.signs.forEach((s, i) => { s.visible = !done || i === good; s.position.y = 2.7 + sin(t * 3 + i) * 0.15; s.rotation.y += dt * (at === i ? 2.4 : 0.6); });
      g.quiz = done ? null : { q, a, left: 1 - t / TIME, at };
      if (done || t < TIME) return;
      done = true;
      const right = at === good && !g.hero.dead;
      PLACES.forEach((p, i) => { if (i !== good) { const c = k.P(...p); g.fx.boom(c.x, y, c.z, 2.4, INK); splat(g, c, y + 0.4, 26); } });
      g.shake(0.3);
      if (right) {
        g.sound('achievement'); g.popup('Goed!', '#9be88a'); g.tally('answers');
        m.slack = g.t + 3.4;
        m.st.stun = { until: g.t + 2.6, dps: 0, tick: 0 };
      } else {
        g.sound('nope'); g.popup(`Fout! Het was ${'ABC'[good]}`, '#ff8a8a');
        hurtPlayer(g, m.dmg * 1.3, m.level, { kind: 'area', from: { x: m.x, z: m.z, name: 'een fout antwoord' } });
      }
    });
    m.act.alone = true;
    m.act.end = () => { g.quiz = null; k.goal = null; m.leap = 0; for (const s of k.signs) s.visible = false; };
    g.tip('vraag', 'De Punt stelt een vraag. Boven in beeld staan drie antwoorden. Ga in de kring van het goede antwoord staan voordat de balk leeg is.');
  },

  /** Drie punten kaatsen door de kamer, en hij is er zelf een van. */
  beletsel(g, m) {
    const k = book(g);
    if (!k) return plain(g, m, 22);
    const WARN = 1, TIME = 6.2, V = 8.4, y = m.base, { rig } = m, [u0, v0] = k.local(m), E = HALF - 1.1, a0 = rand(0, 6.28), list = [0, 1, 2].map((i) => { const a = a0 + (i * 2 * PI) / 3 + rand(-0.3, 0.3); return { u: clamp(u0, -E, E), v: clamp(v0, -E, E), du: sin(a), dv: cos(a), hit: 0, o: i ? k.put(block(BALL), 0, 0, 0) : null }; });
    hush(g, m, WARN + TIME);
    k.balls = list;
    for (const b of list) { if (b.o) b.o.visible = false; danger(g, { shape: 'line', x: m.x, z: m.z, y, len: 6, w: 1.6, angle: angleTo(k.P(0, 0), k.P(b.du, b.dv)), time: WARN, dmg: 0, level: 1, color: DOT, from: m, cancel: gone(m) }); }
    g.sound('whoosh', m);
    act(m, WARN + TIME, (dt, t) => {
      rig.show = 0;
      if (t < WARN) { rig.squash = 0.3 * ease(t / WARN); return; }
      rig.squash = 0;
      const { hero } = g;
      for (const b of list) {
        b.u += b.du * V * dt; b.v += b.dv * V * dt;
        if (abs(b.u) > E) { b.u = clamp(b.u, -E, E); b.du *= -1; g.sound('stempel', k.P(b.u, b.v)); }
        if (abs(b.v) > E) { b.v = clamp(b.v, -E, E); b.dv *= -1; g.sound('stempel', k.P(b.u, b.v)); }
        const p = k.P(b.u, b.v);
        if (b.o) { b.o.visible = true; b.o.position.set(b.u, 0, -b.v); b.o.rotation.y = t * 3; } else { m.x = p.x; m.z = p.z; rig.roll = t * 9; }
        if (Math.random() < dt * 9) splat(g, p, y + 0.1, 2, { speed: 0.6, up: 0.8 });
        if (b.hit > g.t || hero.dead || dist(hero, p) > 1.35 || abs(hero.y - y) > 2) continue;
        b.hit = g.t + 1;
        g.sound('hit', hero);
        if (hurtPlayer(g, m.dmg * 0.85, m.level, { kind: 'area', from: { ...p, name: m.name } }) !== 'ontweken') g.push(angleTo(p, hero), 12);
      }
    });
    m.act.alone = true;
    m.act.end = () => { rig.roll = 0; rig.squash = 0; rig.show = 1; k.balls = null; for (const b of list) if (b.o) k.root.remove(b.o); if (!m.dead && !m.kneel) { m.slack = g.t + 2.4; g.popup('Hij is duizelig!', YELLOW); } };
    g.tip('beletsel', 'Drie punten kaatsen heen en weer. Ze rollen altijd recht, en van een muur komen ze terug zoals een bal. Hou ze alle drie in de gaten.');
  },

  /** E, I, N, D, E. Staat het woord er nog als de tijd om is, dan is het dat ook. */
  letters(g, m) {
    const k = book(g);
    if (!k) return plain(g, m, 22);
    const DROP_ = 0.95, GAP = 0.32, TIME = 7.4, y = m.base, all = DROP_ + 4 * GAP + TIME, jump = hop(m, k.P(0, 7.4), 0.7), word = [...WORD].map((ch, i) => ({ ch, i, hp: 3, at: DROP_ + i * GAP, u: ROWS[i], v: 0.4, ...k.P(ROWS[i], 0.4), o: k.put(block(letters(ch, { size: 3, depth: 0.9, color: i % 2 ? '#d8303a' : INK })), ROWS[i], 9, 0.4) }));
    let over = false;
    hush(g, m, all + 1);
    k.word = word;
    k.wait = max(k.wait, all + 4);
    g.sound('whoosh', m);
    for (const q of word) danger(g, { shape: 'circle', x: q.x, z: q.z, y, r: 1.7, time: q.at, dmg: m.dmg * 0.9, level: m.level, color: DOT, from: m, name: 'een letter', cancel: gone(m), fx: () => { g.sound('stempel', q); g.shake(0.25); splat(g, q, y + 0.3, 14); } });
    g.popup('Sla een letter stuk!', YELLOW);
    act(m, all + 0.8, (dt, t) => {
      if (jump(t)) { m.leap = 0; turn(m, k.yaw, dt * 6); }
      const left = all - t, hot = left < 2.6;
      for (const q of word) {
        if (q.hp <= 0) continue;
        const f = clamp(1 - (q.at - t) / 0.5, 0, 1);
        q.down = f >= 1;
        if (q.down && !q.body) q.body = k.D.space.add({ x: q.x, z: q.z, hw: 0.9, hd: 0.5, rot: k.yaw, top: y + 3, bottom: y - 0.5 });
        q.o.position.set(q.u + (hot ? rand(-0.05, 0.05) : 0), 9 * (1 - f * f), -q.v);
        q.o.rotation.z = q.shake > g.t ? sin(g.t * 60) * 0.08 : 0;
      }
      if (over) return;
      const broken = word.find((q) => q.hp <= 0);
      if (broken) {
        over = true;
        g.sound('achievement');
        g.popup(`"${word.map((q) => (q.hp > 0 ? q.ch : ' ')).join('').trim()}" is geen woord`, '#9be88a');
        for (const q of word) crumble(k, g, q, y);
        m.slack = g.t + 2.8;
        m.st.stun = { until: g.t + 2.2, dps: 0, tick: 0 };
        return true;
      }
      if (left > 0) return;
      over = true;
      g.ui.banner('EINDE', 'Dat stond er. Dus toen was het dat ook.', '#ffffff');
      g.sound('boom'); g.shake(0.8);
      for (const q of word) { g.fx.boom(q.x, y, q.z, 3, INK); crumble(k, g, q, y); }
      hurtPlayer(g, m.dmg * 1.7, m.level, { kind: 'area', from: { x: m.x, z: m.z, name: 'het woord EINDE' } });
    });
    m.act.alone = true;
    m.act.end = () => { m.leap = 0; for (const q of word) crumble(k, null, q, y); k.word = null; };
    g.tip('letters', 'Hij schrijft EINDE. Sla een van de letters stuk voordat hij klaar is, met drie gewone klappen of schoten. Dan staat er iets anders.');
  },

  /** Het grote boek slaat open, en er klapt een hoofdstuk uit omhoog. */
  hoofdstuk(g, m) {
    const k = book(g);
    if (!k) return plain(g, m, 18);
    if (!k.todo?.length) k.todo = shuffle(Object.keys(CHAPTERS)).filter((c) => c !== k.last);
    const key = (k.last = k.todo.pop()), C = CHAPTERS[key], S = (k.S = {}), TIME = C.time || 14, WARN = 1.1, jump = hop(m, k.P(...(C.spot || [0, 6.6])), 0.7), y = m.base;
    let shot = 2.4, begun = false;
    k.page = { key, C, S, t: 0 };
    k.wait = max(k.wait, TIME + 6);
    hush(g, m, TIME + WARN);
    g.sound('blad', m);
    g.ui.banner(C.title, C.say, YELLOW);
    act(m, WARN + TIME, (dt, t) => {
      const q = t - WARN, page = k.page, here = jump(t);
      if (here) m.leap = 0;
      if (!page) return true;
      if (q < 0) return false;
      if (!begun) { begun = true; C.start(k, g, m, S); g.sound('scheur', m); splat(g, k.P(0, 0), y + 0.3, 20, { color: ['#fffaf0', '#e8dfc8'] }); }
      page.t = q;
      if (!C.turns) turn(m, angleTo(m, g.hero), dt * 3);
      C.tick(k, g, m, dt, q, S);
      if (S.solved) { k.hit(g, m); return true; }
      if (S.failed) return true;
      if (C.calm || (shot -= dt) > 0) return false;
      shot = 2.2 - m.fury * 0.2;
      swing(m, 0.7, () => { if (gone(m)() || m.kneel || !k.page) return; const a = angleTo(m, g.hero), h = y + 1.4; g.sound('typ', m); fire(g, { x: m.x + sin(a) * m.r, y: h, z: m.z + cos(a) * m.r, to: { x: g.hero.x, y: g.hero.y + 1, z: g.hero.z }, speed: 10.5, dmg: m.dmg * 0.55, level: m.level, color: DOT, kind: 'orb', size: 1.4, life: 2.6, from: m }); }, 'shot');
      return false;
    });
    m.act.alone = true;
    m.act.end = () => { m.leap = 0; const lost = k.page && !S.solved && !m.dead && !m.kneel && begun; close(k); if (lost) g.popup('"Dat hoofdstuk kende je dus niet."', '#c8c0e0'); };
    g.tip('hoofdstuk', 'Uit het boek komt een hoofdstuk dat je al beleefd hebt. Los het op zoals toen, en hij raakt van zijn stuk. Drie keer is genoeg voor de list.');
  },

  // ---------- De Kat ----------
  /** Een poot zo groot als een kar. Katten duwen alles van tafel, en jij staat op tafel. */
  poot(g, m) {
    const N = m.phase2 ? 3 : 2, WARN = 0.85, GAP = 1.25, y = m.base;
    let n = 0, t0 = -9;
    act(m, 0.2 + N * GAP + 0.3, (dt, t) => {
      m.rig.klauw = t - t0 < 1.3 ? clamp((t - t0) / 1.3, 0, 1) : 0;
      if (n >= N || t < 0.2 + n * GAP) return;
      const a = angleTo(m, g.me);
      n++; t0 = t;
      m.yaw = a;
      danger(g, { shape: 'cone', x: m.x, z: m.z, y, r: 7.4, angle: a, half: 0.8, time: WARN, dmg: m.dmg * 1.05, level: m.level, color: '#ff9a4a', from: m, cancel: gone(m), fx: (e) => { const { me } = g; g.sound('whoosh', m); g.shake(0.2); if (!me.dead && !me.merc && dist(m, me) < 7.6 && abs(angleDiff(angleTo(m, me), e.angle)) < 0.85 && abs(me.y - y) < 2.6) g.push(a, 17); } });
    });
    m.act.end = () => { m.rig.klauw = 0; };
    g.tip('kat', 'De Kat haalt uit met haar poot. Ze doet het niet om te plagen. Nou ja, een beetje. Ga naast haar staan, daar komt ze niet bij.');
  },
  /** Ze moet even iets kwijt. */
  haarbal(g, m) {
    const N = m.phase2 ? 4 : 3, y = m.base;
    let n = 0;
    g.sound('spin', m);
    act(m, 0.9 + N * 0.5, (dt, t) => {
      turn(m, angleTo(m, g.me), dt * 4);
      m.rig.squash = sin(t * 20) * 0.02;
      if (n >= N || t < 0.8 + n * 0.5) return;
      const { me } = g, x = me.x + (n ? rand(-3, 3) : 0) + (me.vx || 0) * 0.4, z = me.z + (n ? rand(-3, 3) : 0) + (me.vz || 0) * 0.4, f = landing(g, x, z, 0.3, me.y) ?? me.y;
      n++;
      danger(g, { shape: 'circle', x, z, y: f, r: 2.1, time: 1.05, dmg: m.dmg * 0.85, level: m.level, hit: 'slow', color: '#c89a6a', from: m, name: 'een haarbal', cancel: gone(m), fx: () => { g.sound('smak', { x, z }); pool(g, { kind: 'web', x, z, y: f, r: 2.1, time: 5 }); g.particles.burst(x, f + 0.4, z, { n: 16, color: ['#e8943a', '#a8683a', '#fff4e4'], speed: 3, up: 3, size: 0.16, life: 0.7 }); } });
      fall(g, [[1.1, 0.9, 1.3, 0, 0.5, 0, '#a8683a', T.FUR], [0.9, 1.2, 0.9, 0, 0.5, 0, '#c8803a', T.FUR, { r: [0.4, 0.7, 0] }]], x, f - 0.2, z, 1.05);
    });
    g.tip('haarbal', 'Een haarbal! Vraag maar niet. Stap uit de kring, en loop er daarna niet doorheen, want het plakt.');
  },
};
/** Een letter valt in stukken uiteen. */
function crumble(k, g, q, y) {
  if (q.gone) return;
  q.gone = true;
  k.root.remove(q.o);
  if (q.body) k.D.space.remove(q.body);
  if (g) splat(g, q, y + 1.4, 16, { spread: 0.8 });
}
/** Het boek slaat dicht. */
function close(k) {
  for (const o of k.pops) o.parent?.remove(o);
  for (const b of k.S?.bodies || []) k.D.space.remove(b);
  k.pops.length = 0;
  k.live.clear();
  k.page = null;
}

/** In de tweede fase begint het inkt te regenen. */
export const ROOMS = {
  punt: { say: 'Het regent inkt. Kijk uit voor de druppels!', go(g, m, n) {
    spots(g, 2 + n, 6.5, (x, z, i) => {
      const time = 1.2 + i * 0.14, y = m.base;
      danger(g, { shape: 'circle', x, z, y, r: 1.6, time, dmg: m.dmg * 0.65, level: m.level, color: DOT, name: 'een druppel inkt', cancel: gone(m), fx: () => { g.sound('plas', { x, z }); splat(g, { x, z }, y + 0.3, 16); pool(g, { kind: 'web', x, z, y, r: 1.5, time: 3.5, color: DOT }); } });
      fall(g, DROP, x, y - 0.3, z, time, { still: true });
    });
  } },
};
export const BREAK = {};

// ---------- De list: hoofdstukken die je al kent ----------
const gilt = glowing('#ffb83a', 0.95), scarlet = glowing(PEN_COLOR[0], 0.85); // wat er nu toe doet, houdt zijn kleur, ook als die uit de rest is weggelopen
const dim = glowing('#c8bfa8', 0.5, 0.5), bright = glowing(YELLOW, 1.6), STEEL = '#b8c4d4', BRASS = '#c88a4a', RED = '#e8303a';
const CANNON = [[0.9, 0.5, 1.5, 0, 0.45, 0, '#7a4a2a', T.PLANK], ...[-1, 1].flatMap((s) => [[0.16, 0.8, 0.8, s * 0.55, 0.4, 0.2, '#5a3a22', T.PLANK], [0.16, 0.56, 0.56, s * 0.55, 0.3, -0.6, '#5a3a22', T.PLANK]]), [0.74, 0.74, 2.4, 0, 1.05, 0.5, '#3a3e48', T.METAL], [0.9, 0.9, 0.3, 0, 1.05, 1.6, '#4a4e58', T.METAL], [0.9, 0.9, 0.3, 0, 1.05, -0.5, '#4a4e58', T.METAL], [0.4, 0.4, 0.1, 0, 1.05, 1.74, '#0a0a10']];
const AIM = Array.from({ length: 11 }, (_, i) => [0.16, 0.04, 0.7, 0, 0.05, 2.6 + i * 1.05, '#ffffff']);
const KNOB = [[0.9, 0.5, 0.9, 0, 0.25, 0, '#8a5a3a', T.BARK], [0.5, 1, 0.5, 0, 0.8, 0, '#e8dcc0', T.PLAIN], [1.6, 0.36, 1.6, 0, 1.4, 0, '#a84ac8', T.CAP], [1.1, 0.34, 1.1, 0, 1.7, 0, '#c86ae0', T.CAP]];
const GLASS = [[2, 3, 0.16, 0, 1.6, 0, GOLD, T.METAL], [1.6, 2.6, 0.2, 0, 1.6, 0, '#d8ecfa', T.PLAIN, { glow: 0.2 }], [0.7, 0.4, 0.24, 0, 3.2, 0, GOLD, T.METAL], [1.4, 0.2, 0.9, 0, 0.1, 0, GOLD, T.METAL]];
const LAMP = [[0.7, 0.2, 0.7, 0, 0.1, 0, '#5a6ab8'], [0.16, 1.3, 0.16, 0, 0.75, 0, '#5a6ab8'], [0.9, 0.5, 0.9, 0, 1.5, 0, '#8a9ae8', T.CLOTH], [0.6, 0.3, 0.6, 0, 1.86, 0, '#8a9ae8', T.CLOTH]];
const STACK = [['#5a8a3a', 0.1], ['#8a4a9a', -0.2], ['#c8843a', 0.3], ['#2f9fb4', -0.1], ['#e8303a', 0.2]].flatMap(([c, r], i) => [[1.7, 0.5, 1.3, 0, 0.3 + i * 0.62, 0, c, T.CLOTH, { r: [0, r, 0] }], [1.6, 0.36, 1.34, 0.08, 0.3 + i * 0.62, 0, '#f6f0de', T.PAPER, { r: [0, r, 0] }]]);
const KEY = [[0.2, 0.2, 0.9, 0, 0, -0.45, BRASS, T.METAL], ...[-1, 1].map((s) => [0.7, 0.62, 0.16, s * 0.42, 0, -0.95, BRASS, T.METAL])];
const RIBBON = Array.from({ length: 24 }, (_, i) => i);

/** Wat er uit het boek komt. tick zet S.solved als het gelukt is, en S.failed als het voorbij is. */
export const CHAPTERS = {
  storm: {
    title: 'Hoofdstuk 1: Stormkust', say: 'Er schuift een kanon uit het boek. Vuur als de streep over hem heen gaat',
    start(k, g, m, S) { S.u = Math.random() < 0.5 ? -6 : 6; S.v = -4.8; S.load = 0; S.gun = k.pop(CANNON, S.u, S.v); S.line = k.pop(AIM, S.u, S.v, dim); k.place(0, S.u, S.v, 'Vuur het kanon af'); },
    tick(k, g, m, dt, t, S) {
      const [u, v] = k.local(m), base = atan2(u - S.u, S.v - v), off = sin(t * 1.9) * 0.6;
      S.on = abs(off) < 0.15;
      S.gun.rotation.y = S.line.rotation.y = base + off;
      S.line.material = S.on ? bright : dim;
      S.load = max(0, S.load - dt);
      S.gun.children[0].position.z = -S.load * 0.5;
    },
    use(k, g, m, S) {
      if (S.load > 0) return g.popup('Nog aan het laden', '#c9c9c9');
      S.load = 1.1;
      const a = k.P(S.u, S.v), r = S.line.rotation.y, far = dist(a, m), b = S.on ? m : k.P(S.u + sin(r) * far, S.v - cos(r) * far), o = block(BALL);
      o.scale.setScalar(0.4);
      g.sound('boom', a); g.shake(0.2);
      g.particles.burst(a.x, k.y + 1.2, a.z, { n: 20, color: ['#ffffff', '#b8b0a4'], speed: 3, up: 1, size: 0.3, life: 0.8, gravity: -0.6 });
      g.fx.add(o, 0.28, (f) => o.position.set(lerp(a.x, b.x, f), k.y + 0.9 + sin(f * PI) * 0.8, lerp(a.z, b.z, f)));
      if (S.on) S.solved = true; else g.popup('Mis!', '#c9c9c9');
    },
  },
  zwam: {
    title: 'Hoofdstuk 2: Zwamwoud', say: 'Licht loopt van zwam naar zwam. Raak een zwam aan zolang hij oplicht',
    start(k, g, m, S) { S.caps = PLACES.map(([u, v], i) => { const o = k.pop(KNOB, u, v), l = k.pop([[1.9, 0.5, 1.9, 0, 1.42, 0, '#ffffff'], [1.3, 0.5, 1.3, 0, 1.72, 0, '#ffffff']], u, v, glowing('#e08aff', 1.6, 0.75)); k.place(i, u, v, 'Raak de zwam aan'); return { o, l }; }); },
    tick(k, g, m, dt, t, S) { const n = floor(t / 0.95) % 3; if (n !== S.n) { S.n = n; g.sound('ping', k.P(...PLACES[n])); } S.caps.forEach((c, i) => { c.l.visible = i === n; }); },
    use(k, g, m, S, i) { if (i === S.n) { S.solved = true; return; } g.popup('Donker. Wacht op het licht', '#d0a0e8'); g.sound('nope'); },
  },
  koper: {
    title: 'Hoofdstuk 3: Koperstad', say: 'Er zit een sleutel in zijn rug. Kom achter hem en wind hem op', spot: [0, 0], turns: true, calm: true,
    start(k, g, m, S) { S.key = block(KEY, gilt); S.key.scale.setScalar(1.6); k.pops.push(S.key); k.D.group.add(S.key); k.place(0, 0, 0, 'Draai de sleutel om'); },
    tick(k, g, m, dt, t, S) {
      const { hero } = g, d = angleDiff(angleTo(m, hero), m.yaw), r = m.r + 0.5, o = k.spots[0];
      m.yaw += clamp(d, -1.55 * dt, 1.55 * dt);
      S.key.position.set(m.x - sin(m.yaw) * m.r * 0.8, k.y + 1.4, m.z - cos(m.yaw) * m.r * 0.8); S.key.rotation.set(0, m.yaw, t * 1.5);
      Object.assign(o, { x: m.x - sin(m.yaw) * r, z: m.z - cos(m.yaw) * r });
      if (abs(d) > 1.9 && dist(m, hero) < m.r + 2.9) k.live.add(0); else k.live.delete(0);
      if ((S.jab = (S.jab ?? 2) - dt) > 0) return; // blijf niet voor hem staan
      S.jab = 2.3;
      danger(g, { shape: 'cone', x: m.x, z: m.z, y: m.base, r: 5.4, angle: m.yaw, half: 0.7, time: 0.8, dmg: m.dmg * 0.8, level: m.level, color: DOT, from: m, cancel: () => gone(m)() || !k.page });
    },
    use(k, g, m, S) { g.sound('opwind', m); S.solved = true; },
  },
  zout: {
    title: 'Hoofdstuk 4: Spiegelvlakte', say: 'Eén spiegel toont hem echt. Volg die, en sla hem stuk', calm: true, time: 15,
    start(k, g, m, S) {
      S.good = floor(rand(0, 2.99)); S.at = [0, 1, 2]; S.swaps = []; S.n = 0;
      for (let i = 0, last = null; i < 3 + m.fury; i++) { const p = pick([[0, 1], [1, 2], [0, 2]].filter((q) => q !== last)); last = p; S.swaps.push(p); }
      S.frames = [0, 1, 2].map((i) => { const o = k.pop(GLASS, [-5, 0, 5][i], 1), f = block(ball(0.55, INK, 0, 1.5, 0.12, T.PLAIN, {}, 6).concat([-1, 1].map((s) => [0.16, 0.24, 0.05, s * 0.18, 1.62, 0.66, '#ffffff', T.PLAIN, { glow: 0.5 }]))); f.scale.z = 0.4; f.visible = i === S.good; o.add(f); return { o, f }; });
      g.sound('ping');
    },
    tick(k, g, m, dt, t, S) {
      const SHOW = 1.7, ONE = 0.86 - m.fury * 0.08, q = t - SHOW, i = min(S.swaps.length, floor(max(0, q) / ONE)), X = [-5, 0, 5];
      while (S.n < i) { const [a, b] = S.swaps[S.n++], x = S.at.indexOf(a), z = S.at.indexOf(b); [S.at[x], S.at[z]] = [b, a]; g.sound('whoosh', k.P(X[a], 1)); }
      const f = q > 0 && i < S.swaps.length ? ease((q - i * ONE) / (ONE * 0.85)) : 0, pair = f ? S.swaps[i] : null;
      S.frames.forEach(({ o, f: face }, n) => { const s = S.at[n]; let u = X[s], v = 1; if (pair?.includes(s)) { const to = pair[0] === s ? pair[1] : pair[0]; u = lerp(X[s], X[to], f); v = 1 + sin(f * PI) * (pair[0] === s ? -2.2 : 2.2); } o.position.set(u, 0, -v); face.visible = n === S.good && t < SHOW; });
      if (i < S.swaps.length || S.open) return;
      S.open = true;
      for (const s of [0, 1, 2]) k.place(s, X[s], 0.6, 'Sla deze spiegel stuk', 2.7);
      g.popup('Welke is het?', YELLOW);
    },
    use(k, g, m, S, i) {
      const n = S.at.indexOf(i), p = k.P([-5, 0, 5][i], 1);
      g.sound('glas', p); g.sound('ice', p);
      g.particles.burst(p.x, k.y + 1.6, p.z, { n: 34, color: ['#ffffff', '#cfe4ff', GOLD], speed: 5, up: 3, size: 0.18, life: 0.9, glow: 1.4, spread: 0.6 });
      if (n === S.good) { S.solved = true; return; }
      S.failed = true;
      g.popup('Dat was je eigen spiegelbeeld', '#c8d4e8');
      hurtPlayer(g, m.dmg * 0.7, m.level, { kind: 'area', from: { ...p, name: 'een spiegel vol scherven' } });
    },
  },
  wolk: {
    title: 'Hoofdstuk 5: Wolkenrijk', say: 'Hij is bang in het donker. Laat alle vier de lampjes tegelijk branden', time: 16,
    start(k, g, m, S) { S.lamps = [[-7, -6], [7, -6], [7, 4], [-7, 4]].map(([u, v]) => ({ u, v, ...k.P(u, v), until: -1, o: k.pop(LAMP, u, v), l: k.pop([[1, 0.6, 1, 0, 1.5, 0, '#ffffff'], [0.7, 0.4, 0.7, 0, 1.88, 0, '#ffffff']], u, v, glowing('#ffe6a0', 1.7, 0.8)) })); },
    tick(k, g, m, dt, t, S) {
      for (const q of S.lamps) { if (dist(q, g.hero) < 1.7) { if (q.until < t) { g.sound('click', q); g.particles.burst(q.x, k.y + 1.6, q.z, { n: 12, color: ['#fff0c0', '#ffd27a'], speed: 2, up: 2, size: 0.12, life: 0.7, glow: 2 }); } q.until = t + 8.6 - m.fury * 0.3; } q.l.visible = q.until > t && (q.until - t > 1.6 || sin(t * 26) > 0); }
      if (S.lamps.every((q) => q.until > t)) S.solved = true;
    },
  },
  diep: {
    title: 'Hoofdstuk 6: Verdronken Rijk', say: 'Zijn leeslint zit om je enkel. Ren een heel rondje om de stapel boeken',
    start(k, g, m, S) {
      const C = k.P(0, -1.6);
      Object.assign(S, C, { wind: 0, last: null, stack: k.pop(STACK, 0, -1.6), bodies: [k.D.space.add({ ...C, r: 1, top: k.y + 3.3, bottom: k.y - 0.5 })] });
      const { hero } = g, d = dist(hero, C);
      if (d < 1.6) g.push(angleTo(C, hero) || 1, 8);
      S.band = RIBBON.map((i) => { const a = (i / 24) * 2 * PI, o = k.pop([[0.42, 0.34, 0.1, sin(a) * 1.2, 0.8 + i * 0.05, cos(a) * 1.2, RED, T.CLOTH, { r: [0, a, 0] }]], 0, -1.6, scarlet); o.visible = false; return o; });
      S.tape = block([[0.3, 0.06, 1, 0, 0, 0.5, RED, T.CLOTH]], scarlet); k.pops.push(S.tape); k.D.group.add(S.tape);
    },
    tick(k, g, m, dt, t, S) {
      const { hero } = g, a = angleTo(S, hero), far = dist(S, hero), n = floor((min(1, abs(S.wind) / 5.9)) * 24);
      if (far < 5.2) { if (S.last !== null) S.wind += angleDiff(a, S.last); S.last = a; } else S.last = null;
      S.band.forEach((o, i) => { o.visible = i < n; });
      const A = n > 1 ? S : m, L = max(0.1, dist(A, hero));
      S.tape.position.set(A.x, k.y + (n > 1 ? 1 : 1.3), A.z); S.tape.rotation.set(atan2(n > 1 ? 0.9 : 1.2, L), angleTo(A, hero), 0); S.tape.scale.z = L;
      if (abs(S.wind) > 5.9) S.solved = true;
    },
  },
};

/** De laatste bladzijde: regels vol, tot de zin ineens ophoudt. */
function page(k) {
  const p = (w, h, d, x, y, z, c, t, o) => k.fixed.push([w, h, d, x, y, -z, c, t, o]), v = 10.05;
  // Op de vloer: lijntjes, een kantlijn, en regels die steeds korter worden
  for (let i = -4; i <= 4; i++) p(20.2, 0.02, 0.07, 0, 0.015, i * 2.2, '#8fb4e4', T.PLAIN); p(0.09, 0.022, 20.2, -8.2, 0.016, 0, '#e87c7c', T.PLAIN);
  for (let r = 0; r < 4; r++) for (let x = -7.6, i = 0; x < 8.6 - r * r * 1.5; i++) { const w = 0.5 + ((i * 7 + r * 5) % 5) * 0.32; p(w, 0.024, 0.34, x + w / 2, 0.018, -8.6 + r * 2.2, '#3a3850', T.PLAIN); x += w + 0.34; }
  // Achteraan een opengeslagen boek tegen de muur
  p(18.6, 8.4, 0.5, 0, 4.4, v + 0.1, '#7a2030', T.CLOTH);
  for (const s of [-1, 1]) { p(8.8, 7.8, 0.4, s * 4.5, 4.4, v - 0.2, PAPER, T.PAPER, { r: [0, s * 0.03, 0] }); for (let i = 0; i < (s < 0 ? 9 : 4); i++) p(s < 0 || i < 3 ? 6.8 - (i % 3) * 0.6 : 2.4, 0.14, 0.1, s * 4.5 - (s > 0 && i > 2 ? 2.2 : (i % 3) * 0.3), 7.3 - i * 0.68, v - 0.46, '#3a3850', T.PLAIN); }
  p(0.34, 8, 0.6, 0, 4.4, v - 0.2, '#e4d8bc', T.PAPER); p(0.7, 6.4, 0.1, 5.2, 1.6, v - 0.56, RED, T.CLOTH);
  // Potloden en inktpotten in de hoeken
  for (const s of [-1, 1]) { const c = s < 0 ? PEN_COLOR[2] : GOLD; p(0.9, 7, 0.9, s * 9.5, 3.5, -8.9, c, T.PLAIN); p(0.64, 0.8, 0.64, s * 9.5, 7.3, -8.9, '#e8c490', T.PLANK); p(0.26, 0.5, 0.26, s * 9.5, 7.9, -8.9, INK, T.PLAIN); k.solid(s * 9.5, -8.9, 0.6, 7); for (const [w, h, y] of [[1.7, 1.4, 0.7], [1, 0.5, 1.6]]) p(w, h, w, s * 9.2, y, 8.6, '#2a3470', T.PLAIN); k.solid(s * 9.2, 8.6, 1, 2); }
}
export const TRICKS = {
  hoofdstuk: {
    special: 'hoofdstuk', bare: true,
    ready: (k, i) => !!k.page && k.live.has(i),
    build(k) {
      page(k);
      Object.assign(k, { pops: [], live: new Set(), page: null, word: null, S: null });
      /** Zet iets neer dat omhoog klapt, zoals in een uitklapboek. */
      k.pop = (parts, u, v, mat) => { const o = mat ? block(parts, mat) : new THREE.Group().add(block(parts)); o.userData.k = 0; o.scale.y = 0.01; k.pops.push(k.put(o, u, 0, v)); return o; };
      k.place = (i, u, v, label, r = 2.5) => { Object.assign(k.spots[i], k.P(u, v), { label, r }); k.live.add(i); };
      for (let i = 0; i < 3; i++) { k.touch(0, 0, '', 2.5); k.list.push({ i }); }
      k.signs = [...'ABC'].map((ch, i) => { const o = k.put(new THREE.Mesh(sharedGeo(letters(ch, { size: 2, depth: 0.4, color: '#ffffff' })), glowing(PEN_COLOR[i], 1.1)), PLACES[i][0], 2.7, PLACES[i][1]); o.visible = false; return o; });
      k.lamp(-5, 5, -5, '#fff0d0', 10, 11); k.lamp(5, 5, -5, '#fff0d0', 10, 11); k.lamp(0, 5.6, 5, '#ffe0b0', 14, 13);
    },
    use(k, g, q, m) { if (k.page) k.page.C.use?.(k, g, m, k.page.S, q.i); },
    /** Klappen op de letters van EINDE. */
    swing(k, g) {
      if (!k.word) return false;
      const { hero, d } = g, R = d.weapon.ranged ? 17 : 4, look = hero.yaw + PI, q = k.word.filter((w) => w.down && w.hp > 0 && dist(w, hero) < R && abs(angleDiff(angleTo(hero, w), look)) < atan2(1.5, dist(w, hero)) + 0.08).sort((a, b) => dist(a, hero) - dist(b, hero))[0];
      if (!q) return false;
      q.hp--; q.shake = g.t + 0.2;
      if (d.weapon.ranged) light(g, { x: hero.x, y: hero.y + 1.3, z: hero.z }, { x: q.x, y: k.y + 1.6, z: q.z }, YELLOW, 0.16, 0.08);
      g.sound('hit', q); g.sound('krabbel', q);
      splat(g, q, k.y + 1.7, 12, { spread: 0.5 });
      return true;
    },
    tick(k, g, m, dt) {
      flow(g, dt);
      for (const o of k.pops) if (o.userData.k < 1) { o.userData.k = min(1, o.userData.k + dt * 2.6); o.scale.y = max(0.01, ease(o.userData.k)); }
      if (m) { if (m.rig.form !== m.phase) m.rig.form = m.phase; return; }
      // Geen gevecht meer: de kleuren komen terug
      if (!g.pours?.length) PENS.forEach((c, i) => { if (g.p.kleuren.includes(c) && pens(g)[i] < 1) pour(g, i, k.P(0, 0), true, { v: 34, max: 70 }); });
    },
    reset(k, g) { close(k); if (k.word) for (const q of k.word) crumble(k, null, q, k.y); k.word = null; k.goal = null; g.quiz = null; for (const s of k.signs) s.visible = false; },
  },
};

// ---------- De krachten van de gear ----------
const own = (o) => !(o.echo || o.kind === 'dot' || o.kind === 'list');
export const POWERS = {
  /** Rood, geel, blauw, en dan alles tegelijk. */
  paint: { hit(g, m, o) {
    if (!own(o) || m.dead || m.natAt > g.t) return;
    m.natAt = g.t + 0.12;
    m.verf = (m.verf || 0) + 1;
    g.particles.burst(m.x, m.base + m.h * 0.6, m.z, { n: 9, color: PEN_COLOR[(m.verf - 1) % 3], speed: 3, up: 1.6, size: 0.15, life: 0.5, glow: 1.4 });
    if (m.verf < 3) return;
    m.verf = 0;
    g.sound('splash', m);
    g.fx.ring(m.x, m.base + 0.2, m.z, 4.5, { color: pick(PEN_COLOR), time: 0.35, size: 0.4 });
    g.particles.burst(m.x, m.base + 1, m.z, { n: 34, color: PEN_COLOR, speed: 7, up: 3, size: 0.2, life: 0.7, glow: 1.5 });
    g.after(0.03, () => { for (const n of [...g.mobs]) if (!n.dead && !n.buried && dist(n, m) < 4.5 + n.r && abs(n.base - m.base) < 3) hurtMob(g, n, g.d.dmg * 0.9, { kind: 'skill', type: 'phys', area: true, echo: true }); });
  } },
  /** Elke vierde treffer trekt een streep. */
  ink: { hit(g, m, o) {
    if (!own(o) || (g.inkN = (g.inkN || 0) + 1) % 4) return;
    const { hero } = g, a = angleTo(hero, m), P = (d) => ({ x: hero.x + sin(a) * d, y: hero.y + 1, z: hero.z + cos(a) * d });
    g.sound('krabbel', hero);
    light(g, P(0.8), P(12), '#4a5ac8', 0.35, 0.2);
    g.after(0.03, () => { for (const n of [...g.mobs]) { const D = dist(hero, n); if (n.dead || n.buried || D > 12 + n.r || abs(n.base - hero.y) > 3 || abs(angleDiff(angleTo(hero, n), a)) > atan2(0.8 + n.r, D)) continue; hurtMob(g, n, g.d.dmg * 1.1, { kind: 'skill', type: 'phys', area: true, echo: true }); if (!n.dead) afflict(g, n, 'slow', 1.8); } });
  } },
  /** Hoe langer je wacht, hoe harder het elastiek terugschiet. */
  stretch: {
    deal: (g) => 1 + clamp(g.t - (g.snapAt ?? g.t), 0, 6) * 0.25,
    hit(g, m, o) { if (!own(o)) return; if (g.t - (g.snapAt ?? g.t) > 3) { g.sound('span', m); g.float(m, 'Tjak!', '#ffd08a', 1.1); } g.snapAt = g.t; },
  },
  /** Een op de zeven klappen is nooit gebeurd. */
  erase: { ward(g) {
    if (Math.random() > 1 / 7) return false;
    const { hero } = g;
    g.sound('krabbel', hero);
    g.popup('Uitgegumd', '#ff9ab8');
    g.particles.burst(hero.x, hero.y + 1, hero.z, { n: 16, color: ['#ff9ab8', '#ffffff'], speed: 3, up: 1.6, size: 0.12, life: 0.7 });
    return true;
  } },
  /** Het gaat altijd verder. */
  comma: { kill(g, m) {
    if (m.minion) return;
    for (const b of Object.values(g.buff)) if (b.until > g.t) b.until = min(b.until + 3, g.t + max(20, b.time * 1.5));
    g.cds.forEach((c, i) => { g.cds[i] = max(0, c - 1); });
  } },
};

