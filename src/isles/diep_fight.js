// De gevechten van het Verdronken Rijk: de acht armen, de badeenden, de golven, de warme kraan en de draaikolk van Keizer
// Octaaf, de arm die je in de knoop kunt leggen, de kluis van de Kluizenaar, en de krachten van de gear die je hier vindt.
import * as THREE from 'three';
import { mesh, sharedGeo } from '../gfx/build.js';
import { ghostly, glowing, solid } from '../gfx/material.js';
import { makeModel } from '../gfx/models.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, clamp, dist, lerp, rand } from '../core/util.js';
import { act, ringShot } from '../game/bosses.js';
import { gone, open, spots } from '../game/bossroom.js';
import { afflict, hurtMob, hurtPlayer } from '../game/combat.js';
import { swing, turn, walkStraight } from '../game/mobs.js';
import { danger, fire } from '../game/shots.js';
import { stopTime } from '../game/still.js';
import { fall } from './wolk_mobs.js';

export { USE, air } from './diep_stad.js';

const { sin, cos, abs, floor, hypot, max, min, sign, PI } = Math, HALF = 10.4, SKIN = '#a05ac8', SOFT = '#e8c8f4', GOLD = '#ffc94a', FOAM = ['#ffffff', '#dff6ff', '#a8e4f4'], ZAP = '#ffe24a';
const awake = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && m.awake && dist(m, g.hero) < r + m.r);
const from = (o, a, r) => ({ x: o.x + sin(a) * r, z: o.z + cos(a) * r });
const foam = (g, p, y, n = 20, o = {}) => g.particles.burst(p.x, y, p.z, { n, color: FOAM, speed: 3, up: 2.6, size: 0.15, life: 0.9, ...o });
/** Zolang hij met iets groots bezig is, staan zijn helpers stil. */
const hush = (g, m, time) => { for (const n of g.mobs) if (n.owner === m && !n.dead) stopTime(g, n, time); };
/** Springt in `time` tellen met een boog naar p. Geeft een functie voor elke tel. */
const hop = (m, p, time, h = 2.2) => { const x = m.x, z = m.z; return (t) => { const k = clamp(t / time, 0, 1); m.x = lerp(x, p.x, k); m.z = lerp(z, p.z, k); m.leap = 4 * h * k * (1 - k); return k >= 1; }; };
const box = (parts, mat = solid) => { const o = new THREE.Mesh(sharedGeo(parts), mat); o.castShadow = mat === solid; return o; };

// ---------- Aanvallen van Keizer Octaaf ----------
/** Een lange arm die plat op de grond ligt, met zuignappen aan de onderkant. */
const LIMB = Array.from({ length: 9 }, (_, i) => { const w = 1 - i * 0.092, z = 1.3 + i * 1.12; return [[w, w * 0.8, 1.24, 0, w * 0.36, z, i % 2 ? '#9450bc' : SKIN, T.PLAIN], [w * 0.5, 0.1, 0.4, 0, 0.02, z - 0.28, SOFT, T.PLAIN], [w * 0.5, 0.1, 0.4, 0, 0.02, z + 0.28, SOFT, T.PLAIN]]; }).flat();
const RIDGE = Array.from({ length: 17 }, (_, i) => { const x = (i - 8) * 1.26, h = i % 2 ? 0.08 : 0; return [[1.27, 0.62, 1.7, x, 0.31, 0, '#58c0e0', T.WATER], [1.27, 0.34 + h, 1, x, 0.74, 0.14, '#8fdcf0', T.WATER], [1.27, 0.16, 0.6, x, 1 + h, 0.3, '#ffffff', T.PLAIN]]; }).flat();
const DUCK = { kind: 'badeend', skin: '#ffd84a', scale: 0.9 };
const SWIRL = Array.from({ length: 3 }, (_, arm) => Array.from({ length: 20 }, (_, i) => { const a = (arm * 2 * PI) / 3 + i * 0.27, r = 1.7 + i * 0.4; return [0.24 + i * 0.018, 0.05, 0.9 + i * 0.06, sin(a) * r, 0.05, cos(a) * r, '#ffffff', T.PLAIN, { r: [0, a + 1.9, 0] }]; })).flat();

/** Het water in de badkamer. h = hoe hoog het staat. Bij 0 loopt alles leeg. */
function fill(k, h) {
  if (!k.sea) {
    k.sea = new THREE.Group();
    k.sea.add(box([[22.4, 0.07, 22.4, 0, 0, 0, '#ffffff']], glowing('#3fb4d8', 0.62, 0.42)), box([-1, 1].flatMap((s) => [[22.4, 0.1, 0.34, 0, 0.02, s * 10.3, '#ffffff'], [0.34, 0.1, 22.4, s * 10.3, 0.02, 0, '#ffffff']]), glowing('#ffffff', 0.85, 0.6)));
    k.put(k.sea, 0, 0, 0);
  }
  k.sea.visible = h > 0.04;
  k.sea.position.y = h;
  k.D.flood = h > 0.04 ? k.y + h : null;
}

export const SPECIALS = {
  /** Acht armen tegelijk op de tegels, en daarna nog eens precies ertussenin. */
  achtarmen(g, m) {
    const WARN = 1.05, GAP = 0.95, N = m.phase2 ? 3 : 2, a0 = angleTo(m, g.me), y = m.base, limbs = [];
    let i = 0;
    const lift = () => {
      const a = a0 + i * (PI / 8), o = new THREE.Group(), once = {}, at = { x: m.x, z: m.z };
      for (let n = 0; n < 8; n++) {
        const b = new THREE.Group(), q = a + (n * PI) / 4;
        b.rotation.y = q;
        b.add(box(LIMB));
        o.add(b);
        danger(g, { shape: 'line', ...at, y, len: 11.6, w: 1.5, angle: q, time: WARN, dmg: m.dmg * 0.95, level: m.level, color: '#d08aff', from: m, once, name: 'een van de acht armen', cancel: gone(m) });
      }
      o.position.set(at.x, y, at.z);
      limbs.push(o);
      g.fx.add(o, WARN + 0.5, (f) => {
        const t = f * (WARN + 0.5), up = t < WARN - 0.13 ? min(1, t * 3) : max(0, (WARN - t) / 0.13), off = clamp((t - WARN - 0.2) / 0.3, 0, 1);
        for (const b of o.children) { b.children[0].rotation.x = -1.15 * up; b.children[0].scale.set(1 - off * 0.7, 1 - off * 0.7, min(1, t * 3) * (1 - off)); }
      });
      g.after(WARN, () => { if (gone(m)()) return; g.sound('smak', m); g.sound('plas', m); g.shake(0.3); for (let n = 0; n < 8; n++) foam(g, from(at, a + (n * PI) / 4, rand(3, 9)), y + 0.2, 5); });
    };
    m.rig.wild = 1;
    act(m, WARN + (N - 1) * GAP + 0.7, (dt, t) => { if (i < N && t >= i * GAP) { lift(); i++; } });
    m.act.end = () => { m.rig.wild = 0; for (const o of limbs) o.visible = false; };
    g.tip('achtarmen', 'Acht armen tegelijk! Ga tussen twee armen in staan. Daarna komen ze precies daar neer waar je stond, dus stap meteen weer opzij.');
  },

  /** Badeenden die achter je aan huppelen en ontploffen. Loop er eentje tegenaan en hij schiet weg. */
  badeenden(g, m) {
    const k = g.dungeon?.trick, n = 2 + m.phase;
    if (!k?.pillars) return ringShot(g, m, 16), act(m, 1.4);
    swing(m, 0.9, () => {
      if (gone(m)() || m.kneel) return;
      g.sound('kwaak', m);
      for (let i = 0; i < n; i++) {
        const a = angleTo(m, g.hero) + (i - (n - 1) / 2) * 0.75, A = { x: m.x, z: m.z };
        let B = from(m, a, clamp(dist(m, g.hero) * rand(0.5, 0.62), 4, 8));
        for (let q = 0; q < 8 && !open(g, B.x, B.z); q++) B = { x: lerp(B.x, A.x, 0.15), z: lerp(B.z, A.z, 0.15) };
        const r = makeModel(DUCK);
        r.group.position.set(A.x, m.base + 1.6, A.z);
        k.D.group.add(r.group);
        k.ducks.push({ r, A, B, x: A.x, z: A.z, y: 1.6, vx: 0, vz: 0, t: 0, life: 4.1 + i * 0.22, yaw: a, m });
      }
    }, 'shot');
    act(m, 1.9);
    g.tip('badeenden', 'Badeenden! Ze huppelen achter je aan en ontploffen als ze rood knipperen. Loop er eentje tegenaan en hij schiet weg, het liefst naar de keizer.');
  },

  /** Hij schommelt in zijn kuip, en het water klotst van muur tot muur. Spring eroverheen. */
  vloedgolf(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.pillars) return ringShot(g, m, 18), act(m, 1.4);
    const N = 1 + m.phase, WARN = 1, GAP = 1.75, V = 9.4, y = m.base, END = HALF + 1, list = [], along = Math.random() < 0.5 ? [1, 0] : [0, 1], first = Math.random() < 0.5 ? 1 : -1;
    let sent = 0;
    hush(g, m, WARN + N * GAP);
    act(m, WARN + (N - 1) * GAP + (2 * END) / V, (dt, t) => {
      m.rig.slip = sin(t * 3.6) * 0.5;
      if (sent < N && t >= sent * GAP) {
        const s = sent % 2 ? -first : first, d = [along[0] * s, along[1] * s], o = box(RIDGE, ghostly(0.9)), p = k.P(-d[0] * HALF, -d[1] * HALF);
        sent++;
        o.rotation.y = Math.atan2(d[0], -d[1]);
        o.visible = false;
        k.put(o, 0, 0, 0);
        list.push({ d, o, at: -END, wait: WARN });
        g.sound('plas', m);
        g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'line', ...p, y, len: 2.2, w: 2 * HALF, angle: angleTo(k.P(0, 0), k.P(d[0], d[1])), time: WARN, stay: 0.2, color: '#5ad8ff' });
      }
      const { hero } = g, [u, v] = k.local(hero);
      k.cue = null;
      for (const f of list) {
        if (f.done || (f.wait -= dt) > 0) continue;
        if (!f.o.visible) { f.o.visible = true; g.sound('golf', m); }
        f.at += V * dt;
        const q = u * f.d[0] + v * f.d[1], edge = clamp((END - abs(f.at)) * 0.9, 0, 1);
        f.o.position.set(f.d[0] * f.at, (edge - 1) * 1.2, -f.d[1] * f.at);
        if (Math.random() < dt * 40) { const w = rand(-HALF, HALF), p = k.P(f.d[0] * f.at + f.d[1] * w, f.d[1] * f.at + f.d[0] * w); foam(g, p, y + 1, 2, { speed: 1.4, up: 1.6 }); }
        if (q - f.at > 0 && q - f.at < 2.4) k.cue = 'spring';
        const [mu, mv] = k.local(m), wave = abs(mu * f.d[0] + mv * f.d[1] - f.at);
        if (wave < 1.6) m.leap = cos((wave / 1.6) * PI * 0.5) * 0.7;
        if (!f.hit && !hero.dead && abs(q - f.at) < 0.7 && hero.y - y < 0.7) {
          f.hit = true;
          if (hurtPlayer(g, m.dmg * 0.95, m.level, { kind: 'area', from: { ...k.P(u - f.d[0] * 3, v - f.d[1] * 3), name: 'een golf badwater' } }) !== 'ontweken') g.push(angleTo(k.P(0, 0), k.P(f.d[0], f.d[1])), 11);
          g.sound('splash');
        }
        if (f.at > END) { f.done = true; k.root.remove(f.o); }
      }
    });
    m.act.end = () => { m.rig.slip = 0; m.leap = 0; k.cue = null; for (const f of list) k.root.remove(f.o); };
    g.tip('vloedgolf', 'Hij klotst! De golven rollen van muur tot muur, om en om. Spring over elke golf heen, net als over een touw.');
  },

  /** De kraan gaat open en het bad loopt vol. Stroom op de bodem: zwem omhoog. Kokend water bovenin: duik. */
  warmekraan(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.pillars) return ringShot(g, m, 18), act(m, 1.4);
    const FILL = 2.2, ROUND = 2.5, N = m.phase, DRAIN = 1.4, H = 3.3, y = m.base, all = FILL + N * ROUND + DRAIN, jump = hop(m, k.P(0, 6.6), 0.7), kinds = Math.random() < 0.6 ? ['onder', 'boven'] : ['boven', 'onder'];
    let i = -1, hit = 0, lamp = null;
    hush(g, m, all);
    k.wait = max(k.wait, all + 4);
    g.sound('kraan', m);
    g.ui.banner('De warme kraan!', 'Het bad loopt vol. Spatie ingedrukt houden: omhoog zwemmen', '#8fe4f4');
    act(m, all, (dt, t) => {
      const h = H * clamp(t / FILL, 0, 1) * clamp((all - t) / DRAIN, 0, 1), down = jump(t);
      fill(k, h);
      if (down) { m.leap = max(0, h - 0.5); turn(m, angleTo(m, g.me), dt * 2); m.rig.wild = 0.4; }
      if (t < FILL) { const p = k.P(rand(-1, 1), 8.2); foam(g, p, y + h + 0.2, 3, { up: 3 }); }
      if (t < FILL || t > all - DRAIN) { k.cue = null; return; }
      const q = t - FILL, n = min(N - 1, floor(q / ROUND)), kind = kinds[n % 2], at = q - n * ROUND, { hero } = g;
      if (n !== i) {
        i = n;
        lamp = null;
        k.cue = kind === 'onder' ? 'op' : 'neer';
        g.sound(kind === 'onder' ? 'zap' : 'sizzle', m);
        g.popup(kind === 'onder' ? 'Sidderaal in bad! Zwem omhoog!' : 'Kokend heet! Duik naar de bodem!', kind === 'onder' ? ZAP : '#ff9a6a');
        const c = k.P(0, 0);
        if (kind === 'onder') g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'circle', ...c, y, r: 13, time: 1.45, stay: 0.4, color: ZAP });
        else { lamp = box([[22.2, 0.5, 22.2, 0, -0.25, 0, '#ffffff']], glowing('#ff6a4a', 1, 0.34)); g.fx.add(k.put(lamp, 0, H, 0), 1.9, (f) => { lamp.scale.y = min(1, f * 1.4) * 2.4; }); }
      }
      if (at < 1.45 || hit > n) return;
      hit = n + 1;
      k.cue = null;
      g.shake(0.3);
      if (kind === 'onder') {
        g.sound('zap');
        for (let b = 0; b < 9; b++) { const A = k.P(rand(-9, 9), rand(-9, 9)), B = k.P(rand(-9, 9), rand(-9, 9)); g.fx.bolt({ ...A, y: y + 0.2 }, { ...B, y: y + 0.3 }, ZAP, 0.4, 0.09); }
        if (!hero.dead && hero.y < y + 1.05) hurtPlayer(g, m.dmg * 1.05, m.level, { kind: 'area', hit: 'slow', from: { x: hero.x + 1, z: hero.z, name: 'een sidderaal' } });
      } else {
        g.sound('sizzle');
        for (let b = 0; b < 14; b++) foam(g, k.P(rand(-9, 9), rand(-9, 9)), y + H, 3, { color: ['#ffffff', '#ffd8c8'], up: 3.4, size: 0.3 });
        if (!hero.dead && hero.y + 1.6 > y + H - 0.85) hurtPlayer(g, m.dmg * 1.05, m.level, { kind: 'area', hit: 'burn', from: { x: hero.x + 1, z: hero.z, name: 'kokend badwater' } });
      }
    });
    m.act.alone = true;
    m.act.end = () => { fill(k, 0); m.leap = 0; m.rig.wild = 0; k.cue = null; };
    g.tip('warmekraan', 'Het bad loopt vol, en jij drijft. Geel op de bodem: houd spatie in en zwem omhoog. Rood bovenin: laat spatie los en zak. De keizer dobbert gewoon mee.');
  },

  /** Hij trekt de stop eruit. Alles draait naar het putje, en hij draait mee. */
  draaikolk(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.pillars) return ringShot(g, m, 20), act(m, 1.4);
    const WARN = 1.1, TIME = 5.2, R = 4.1, y = m.base, C = k.P(0, 0), a0 = angleTo(C, m), S = { x: m.x, z: m.z }, PULL = 3.7 + m.phase * 0.4, o = box(SWIRL, glowing('#bff4ff', 0.9, 0.55)), hole = box([[2.2, 0.06, 1.6, 0, 0.03, 0, '#0a1a22'], [1.6, 0.07, 2.2, 0, 0.03, 0, '#0a1a22']]);
    let bump = 0;
    hush(g, m, WARN + TIME + 1.4);
    g.sound('blub', m);
    g.sound('kraan', m);
    k.root.add(o, hole);
    o.scale.setScalar(0.01);
    act(m, WARN + TIME + 0.1, (dt, t) => {
      const on = clamp(t / WARN, 0, 1) * clamp((WARN + TIME - t) * 2, 0, 1), a = a0 + max(0, t - WARN) * 2.4, p = from(C, a, R), q = clamp(t / WARN, 0, 1), { hero } = g, D = dist(hero, C);
      o.scale.set(max(0.01, on), 1, max(0.01, on));
      o.rotation.y = -t * 2.6;
      hole.scale.setScalar(max(0.01, on));
      m.x = lerp(S.x, p.x, q); m.z = lerp(S.z, p.z, q);
      m.rig.twirl = max(0, t - WARN) * 9;
      m.rig.wild = on;
      if (Math.random() < dt * 40) { const b = rand(0, 6.28), w = rand(2, 9); g.particles.burst(C.x + sin(b) * w, y + 0.2, C.z + cos(b) * w, { n: 1, color: FOAM, speed: 0.4, up: 0.6, size: 0.14, life: 0.7 }); }
      if (t < WARN || hero.dead) return;
      const b = angleTo(hero, C), v = PULL * on * dt;
      // Achter een zuil sta je in de luwte
      const lee = k.pillars.some((q) => dist(q, hero) < 1.9 && D > dist(C, q) && abs(angleDiff(angleTo(C, q), angleTo(C, hero))) < 0.17);
      if (D > 0.4 && !lee) k.D.space.move(hero, sin(b) * v + cos(b) * v * 0.3, cos(b) * v - sin(b) * v * 0.3, 0.62);
      if (bump > g.t) return;
      if (D < 1.35 && hero.y - y < 1) {
        bump = g.t + 1.2;
        g.sound('kurk', hero);
        foam(g, hero, y + 0.4, 30);
        if (hurtPlayer(g, m.dmg * 0.95, m.level, { kind: 'area', from: { ...C, name: 'het putje' } }) !== 'ontweken') { g.popup('Het putje spuugt je weer uit!', '#8fe4f4'); g.push(angleTo(m, hero), 15); }
      } else if (dist(hero, m) < m.r + 0.7 && abs(hero.y - y) < 1.8) {
        bump = g.t + 1.2;
        g.sound('hit', hero);
        if (hurtPlayer(g, m.dmg * 0.85, m.level, { kind: 'area', from: m }) !== 'ontweken') g.push(angleTo(C, hero), 13);
      }
    });
    m.act.end = () => { m.rig.twirl = 0; m.rig.wild = 0; k.root.remove(o, hole); if (!m.dead && !m.kneel) { m.slack = g.t + 2.2; g.popup('Hij is duizelig!', '#ffe95a'); } };
    g.tip('draaikolk', 'Hij trekt de stop eruit! Alles stroomt naar het midden. Loop ertegenin, of ga achter een zuil staan zodat die je tegenhoudt.');
  },

  /** Eén arm kruipt achter je aan, precies over het pad dat jij liep. Ren om een zuil en hij knoopt zichzelf vast. */
  grijparm(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.pillars) return ringShot(g, m, 18), act(m, 1.4);
    const V = 5.05 + m.phase * 0.35, WARN = 1.15, TIME = 11.5, y = m.base, { hero } = g, jump = hop(m, k.P(0, 7.4), 0.7), L = { x: hero.x, z: hero.z, s: 0 }, path = [L], w = k.limb, i = 6;
    let at = 0, end = 0;
    hush(g, m, WARN + TIME);
    for (const p of k.pillars) { p.wind = 0; p.last = null; }
    k.arm = { path, at: 0, m };
    w.visible = true;
    m.rig.gone = i;
    g.sound('blub', m);
    g.sound('whoosh', m);
    danger(g, { shape: 'circle', ...L, y, r: 1.7, time: WARN, dmg: m.dmg * 0.7, level: m.level, color: '#d08aff', from: m, name: 'een grijparm', cancel: gone(m), fx: () => { g.sound('smak', L); foam(g, L, y + 0.3, 14); } });
    act(m, WARN + TIME, (dt, t) => {
      if (jump(t)) { m.leap = 0; turn(m, k.yaw, dt * 6); }
      const tip = path.at(-1), far = dist(tip, hero);
      if (far > 0.35) path.push({ x: hero.x, z: hero.z, s: tip.s + far });
      const B = { x: m.x, y: y + 2.4, z: m.z }, fallen = clamp(t / WARN, 0, 1);
      if (t < WARN) { reach(k, path, 0, B, y, t, fallen); return false; }
      if (end) { reach(k, path, at, B, y, t, 1 - (g.t - end) / 0.5); return g.t - end > 0.5; }
      at = min(path.at(-1).s, at + V * dt);
      k.arm.at = at;
      reach(k, path, at, B, y, t, 1);
      const p = along(path, at);
      if (Math.random() < dt * 14) foam(g, p, y + 0.2, 2, { speed: 1, up: 1 });
      for (const [n, q] of k.pillars.entries()) {
        if (dist(p, q) > 3.8) { q.wind = 0; q.last = null; continue; }
        const a = angleTo(q, p);
        if (q.last !== null) q.wind += angleDiff(a, q.last);
        q.last = a;
        q.ring.scale.setScalar(1 + min(1, abs(q.wind) / 5.7) * 0.25);
        if (abs(q.wind) < 5.7) continue;
        k.knot(g, m, n);
        return true;
      }
      if (hero.dead || dist(p, hero) > 0.95 || abs(hero.y - y) > 1.7) return false;
      if (hurtPlayer(g, m.dmg * 1.1, m.level, { kind: 'area', from: { x: m.x, z: m.z, name: 'een grijparm' } }) === 'ontweken') return false;
      end = g.t;
      g.popup('Hebbes!', '#d08aff');
      g.push(angleTo(hero, m), 14);
      g.sound('smak', hero);
      return false;
    });
    m.act.alone = true;
    m.act.end = () => { m.leap = 0; k.arm = null; if (!k.tied) { w.visible = false; m.rig.gone = -1; } for (const p of k.pillars) p.ring.scale.setScalar(1); };
    g.popup('Een arm kruipt achter je aan!', '#d08aff');
    g.tip('grijparm', 'Die arm volgt precies het pad dat jij loopt. Ren een heel rondje om een van de vier zuilen, en hij legt zichzelf in de knoop.');
  },

  /** De Kluizenaar doet de deur dicht en schuift. Niets komt erdoor, tot hij duizelig is. */
  kluis(g, m) {
    const N = 1 + m.phase, SHUT = 0.7, WARN = 0.95, SPEED = 15, R = m.r + 0.5;
    let i = 0, t0 = 0, a = 0, gone_ = 0, hit = false, rest = 0;
    const aim = (t) => {
      const h = g.me, p = { x: h.x + (h.vx || 0) * 0.3, z: h.z + (h.vz || 0) * 0.3 };
      a = angleTo(m, p); t0 = t; gone_ = 0; hit = false; i++;
      danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len: 17, w: R * 2 - 0.4, angle: a, time: WARN, dmg: 0, level: 1, color: '#ffd84a', from: m, cancel: gone(m) });
    };
    m.immune = g.t + SHUT + N * (WARN + 1.3);
    g.sound('metal', m);
    act(m, SHUT + N * (WARN + 1.3) + 3, (dt, t) => {
      if (rest) { m.rig.shut = max(0, m.rig.shut - dt * 4); return (rest -= dt) <= 0; }
      m.rig.shut = min(1, t / SHUT);
      if (t < SHUT) return false;
      if (!i) aim(t);
      if (t - t0 < WARN) { m.yaw += dt * 9; return false; }
      gone_ += SPEED * dt;
      const ok = walkStraight(g, m, a, SPEED * dt), { me } = g;
      m.yaw += dt * 13;
      if (Math.random() < dt * 30) g.particles.burst(m.x, m.base + 0.2, m.z, { n: 2, color: ['#ffd84a', '#ffffff'], speed: 3, up: 1.4, size: 0.1, life: 0.4, glow: 1.8 });
      if (!hit && !me.dead && dist(m, me) < R + 0.3 && abs(me.y - m.base) < 2) { hit = true; if (hurtPlayer(g, m.dmg * 1.05, m.level, { from: m, kind: 'area' }) !== 'ontweken') g.push(a, 13); }
      if (ok && gone_ < 16) return false;
      g.sound('smak', m);
      g.shake(0.35);
      if (i < N) { aim(t); return false; }
      m.immune = 0;
      m.slack = g.t + 2.4;
      m.rig.dizzy = 1;
      rest = 2.4;
      g.popup('Hij is misselijk!', '#ffe95a');
      return false;
    });
    m.act.end = () => { m.rig.shut = 0; m.rig.dizzy = 0; m.immune = 0; };
    g.tip('kluis', 'De kluis gaat dicht, en daar komt niets doorheen. Stap uit de gele baan als hij schuift. Daarna is hij misselijk, en krijgt hij de helft meer schade.');
  },

  /** Wie geld heeft, kan ermee smijten. */
  schietgeld(g, m) {
    const N = 2 + m.phase, n = 5 + m.phase * 2;
    let i = 0;
    act(m, 0.8 + N * 0.62, (dt, t) => {
      turn(m, angleTo(m, g.me), dt * 4);
      m.rig.rattle = 1;
      if (i >= N || t < 0.8 + i * 0.62) return;
      const a = angleTo(m, g.me) + (i % 2 ? 0.1 : 0);
      i++;
      g.sound('coin', m);
      g.sound('throw', m);
      for (let q = 0; q < n; q++) { const b = a + (q - (n - 1) / 2) * 0.17, y = m.base + 1.7; fire(g, { x: m.x + sin(b) * m.r, y, z: m.z + cos(b) * m.r, dir: [sin(b), -0.05, cos(b)], speed: 14, dmg: m.dmg * 0.5, level: m.level, color: GOLD, kind: 'munt', size: 1.2, life: 1.7, from: m }); }
    });
    m.act.end = () => { m.rig.rattle = 0; };
    g.tip('schietgeld', 'Hij gooit met geld! De munten waaieren uit. Hoe verder je weg bent, hoe makkelijker je ertussen past.');
  },
};

/** Wat een badeend elke tel doet: landen, huppelen, weggetrapt worden, en op het eind knallen. */
function waddle(k, g, d, dt) {
  const { hero } = g, { m } = d, y = k.y, t = (d.t += dt), AIR = 0.7;
  if (t < AIR) { const q = t / AIR; d.x = lerp(d.A.x, d.B.x, q); d.z = lerp(d.A.z, d.B.z, q); d.y = 1.6 * (1 - q) + 8 * q * (1 - q); } else {
    const v = hypot(d.vx, d.vz), near = angleTo(d, hero), hot = t > d.life - 1.05, f = t * 3.4;
    if (dist(d, hero) < 0.95 && abs(hero.y - y) < 1.2 && v < 3) { const s = hypot(hero.vx, hero.vz) > 1 ? Math.atan2(hero.vx, hero.vz) : angleTo(hero, d); d.vx = sin(s) * 13; d.vz = cos(s) * 13; g.sound('kwaak', d); g.popup('Piep!', GOLD); }
    const walk = hot || v > 1 ? 0 : 6.4 * dt * max(0, sin(f * PI)), nx = d.x + d.vx * dt + sin(near) * walk, nz = d.z + d.vz * dt + cos(near) * walk;
    if (k.D.open(nx, nz)) { d.x = nx; d.z = nz; } else { d.vx *= -0.5; d.vz *= -0.5; }
    d.vx *= 1 - min(1, dt * 1.9); d.vz *= 1 - min(1, dt * 1.9);
    d.y = v > 1 ? abs(sin(t * 12)) * 0.3 : hot ? 0 : abs(sin(f * PI)) * 0.5;
    d.yaw = v > 1 ? d.yaw + dt * 14 : near;
    if (hot && !d.zone) d.zone = danger(g, { shape: 'circle', x: d.x, z: d.z, y, r: 2.1, time: 1.02, dmg: m.dmg * 0.8, level: m.level, color: '#ff8a3a', from: m, name: 'een badeend', cancel: gone(m), fx: () => {
      g.sound('ballon', d); g.sound('blub', d);
      foam(g, d, y + 0.5, 26, { color: ['#ffd84a', '#ffffff', '#ff8a2a'] });
      if (!m.dead && !m.kneel && dist(d, m) < 2.7 + m.r) { hurtMob(g, m, g.d.dmg * 2, { kind: 'skill', type: 'phys', area: true, echo: true }); g.popup('Eigen badeend!', '#ffe95a'); }
    } });
    if (d.zone && v > 0.5) { d.zone.x = d.x; d.zone.z = d.z; }
  }
  d.r.fuse = clamp((t - d.life + 1.4) / 1.3, 0, 1);
  d.r.group.position.set(d.x, y + d.y, d.z);
  d.r.group.rotation.y = d.yaw;
  d.r.animate({ t, walk: t, move: t < AIR ? 0 : 1, atk: 0, look: 0 });
  if (t >= d.life || m.dead) { k.D.group.remove(d.r.group); return false; }
  return true;
}

/** Het punt op afstand s langs een pad. */
function along(path, s) {
  let a = 0, b = path.length - 1;
  while (b - a > 1) { const c = (a + b) >> 1; if (path[c].s <= s) a = c; else b = c; }
  const A = path[a], B = path[b], q = B.s > A.s ? clamp((s - A.s) / (B.s - A.s), 0, 1) : 0;
  return { x: lerp(A.x, B.x, q), z: lerp(A.z, B.z, q) };
}
const LINKS = 190, STEP = 0.46, dummy = new THREE.Object3D(), ahead = new THREE.Vector3();
/** Legt alle schakels van de arm goed: van de punt terug langs het pad, en dan met een boog omhoog naar de keizer. */
function reach(k, path, at, B, y, t, show) {
  const L = path[0], span = max(1, hypot(B.x - L.x, B.z - L.z) * 1.12), { limb } = k, spot = (s, j) => {
    if (s >= 0) { const p = along(path, s); return { x: p.x + sin(j * 0.7 - t * 9) * 0.09, y: y + 0.24, z: p.z + cos(j * 0.7 - t * 9) * 0.09 }; }
    const q = min(1, -s / span);
    return { x: lerp(L.x, B.x, q), y: lerp(y + 0.24, B.y, q) + sin(q * PI) * 2.6, z: lerp(L.z, B.z, q) };
  };
  for (let j = 0; j < LINKS; j++) {
    const s = at - (j + (1 - clamp(show, 0, 1)) * span / STEP) * STEP, p = spot(s, j), size = s < -span ? 0 : 0.62 + min(0.5, j * 0.022);
    dummy.position.set(p.x, p.y, p.z);
    if (size) { const n = spot(s + STEP, j - 1); dummy.lookAt(ahead.set(n.x, n.y + 1e-4, n.z)); }
    dummy.scale.set(size, size, size ? 1 : 0);
    dummy.updateMatrix();
    limb.setMatrixAt(j, dummy.matrix);
  }
  limb.instanceMatrix.needsUpdate = true;
}

const BOTTLE = [[0.62, 1.1, 0.62, 0, 0.55, 0, '#ff8ab8', T.PLAIN], [0.5, 0.44, 0.06, 0, 0.6, 0.31, '#ffffff', T.PLAIN], [0.34, 0.24, 0.34, 0, 1.2, 0, '#ffffff', T.PLAIN], [0.12, 0.2, 0.12, 0, 1.4, 0, '#ffffff', T.PLAIN], [0.16, 0.08, 0.4, 0, 1.52, 0.12, '#ffffff', T.PLAIN]];
/** Op de planken langs de muur staat driehonderd jaar shampoo. */
export const ROOMS = {
  octaaf: { say: 'De planken met shampoo wiebelen. Kijk uit voor vallende flessen!', go(g, m, k) {
    spots(g, 2 + k, 6.5, (x, z, i) => {
      const time = 1.25 + i * 0.15, y = m.base;
      danger(g, { shape: 'circle', x, z, y, r: 1.6, time, dmg: m.dmg * 0.7, level: m.level, color: '#ff8ab8', name: 'een fles shampoo', cancel: gone(m), fx: () => { g.sound('plas', { x, z }); g.particles.burst(x, y + 0.3, z, { n: 20, color: ['#ff8ab8', '#ffffff', '#ffd0e4'], speed: 3, up: 3, size: 0.16, life: 0.8 }); } });
      fall(g, BOTTLE, x, y, z, time);
    });
  } },
};

export const BREAK = {};

// ---------- De list: een arm in de knoop ----------
const POSTS = [[-5.2, -4.4], [5.2, -4.4], [-5.2, 3.6], [5.2, 3.6]], TILE = '#eef8fa', TEAL = '#3aa8b8';
const POST = [[1.5, 0.34, 1.5, 0, 0.17, 0, GOLD, T.METAL], [1.06, 5.4, 1.06, 0, 3, 0, TILE, T.TILE], [0.8, 5.4, 1.24, 0, 3, 0, TILE, T.TILE], [1.24, 5.4, 0.8, 0, 3, 0, TILE, T.TILE], ...[0.9, 2.9, 4.9].map((y) => [1.32, 0.2, 1.32, 0, y, 0, TEAL, T.TILE]), [1.5, 0.3, 1.5, 0, 5.8, 0, GOLD, T.METAL], [1.7, 0.2, 1.7, 0, 6.02, 0, TILE, T.MARBLE]];
/** Voetstapjes in een kring: hier kun je een rondje lopen. */
const TRACK = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI, r = 2.05 + (i % 2 ? 0.14 : -0.14); return [[0.2, 0.03, 0.34, sin(a) * r, 0.03, cos(a) * r, '#ffffff', T.PLAIN, { r: [0, a + PI / 2, 0] }]]; }).flat();
const LINK = [[0.52, 0.44, 0.56, 0, 0, 0, SKIN, T.PLAIN], [0.44, 0.52, 0.52, 0, 0, 0, '#9450bc', T.PLAIN], [0.3, 0.06, 0.2, 0, -0.26, 0.12, SOFT, T.PLAIN], [0.3, 0.06, 0.2, 0, -0.26, -0.14, SOFT, T.PLAIN]];

/** Zijn badkamer: een kraan zo groot als een schip, planken vol flessen, en handdoeken op een verwarmd rek. */
function bath(k) {
  const p = (w, h, d, x, y, z, c, t, o) => k.fixed.push([w, h, d, x, y, -z, c, t, o]), v = 10.1;
  // De kraan
  p(2.4, 6.4, 0.9, 0, 3.2, v, GOLD, T.METAL); p(3.2, 0.7, 1.2, 0, 6.5, v - 0.1, '#e8ac34', T.METAL); p(1.1, 1.1, 3.4, 0, 5.4, v - 1.9, GOLD, T.METAL); p(1.2, 1.7, 1.2, 0, 4.7, v - 3.3, GOLD, T.METAL); p(1.4, 0.24, 1.4, 0, 3.86, v - 3.3, '#e8ac34', T.METAL);
  for (const s of [-1, 1]) { p(1.9, 0.6, 0.6, s * 2, 4, v - 0.2, GOLD, T.METAL); p(0.36, 1.9, 0.36, s * 2.9, 4, v - 0.5, GOLD, T.METAL); p(1.9, 0.36, 0.36, s * 2.9, 4, v - 0.5, GOLD, T.METAL); p(0.6, 0.6, 0.2, s * 2.9, 4, v - 0.78, s < 0 ? '#e8404a' : '#3a8ae0', T.PLAIN, { glow: 0.4 }); }
  // Planken vol shampoo
  const PALET = ['#ff8ab8', '#8ae0a0', '#ffd84a', '#8ab8ff', '#e0a0ff', '#ff9a5a'];
  for (const s of [-1, 1]) for (const [y, n] of [[2.6, 5], [4.4, 5]]) { p(5.4, 0.16, 0.9, s * 6.8, y, v + 0.1, '#ffffff', T.MARBLE); for (let i = 0; i < n; i++) { const x = s * 6.8 + (i - 2) * 1, c = PALET[(i + y * 3 + (s > 0 ? 2 : 0) | 0) % 6], h = 0.7 + ((i * 7) % 4) * 0.16; p(0.5, h, 0.46, x, y + 0.08 + h / 2, v, c, T.PLAIN); p(0.28, 0.2, 0.28, x, y + 0.18 + h, v, '#ffffff', T.PLAIN); p(0.34, h * 0.4, 0.04, x, y + 0.1 + h / 2, v - 0.25, '#ffffff', T.PLAIN); } }
  // Verwarmde handdoekrekken
  for (const s of [-1, 1]) for (const q of [-7.6, 7.4]) { for (let i = 0; i < 6; i++) p(0.14, 0.14, 3, s * 10.2, 0.9 + i * 0.7, q, '#d8dee8', T.METAL); for (const e of [-1.5, 1.5]) p(0.18, 4.2, 0.18, s * 10.2, 2.5, q + e, '#d8dee8', T.METAL); p(0.24, 2, 1.7, s * 10.05, 3.2, q, s < 0 ? '#ff8ab8' : TEAL, T.CLOTH); p(0.26, 0.2, 1.7, s * 10.05, 2.5, q, '#ffffff', T.CLOTH); }
  // Zeepbakje waar je een paard in kunt wassen
  p(3, 0.36, 1.8, -7.4, 0.18, v - 1.6, '#ffffff', T.MARBLE); p(2.2, 0.7, 1.2, -7.4, 0.7, v - 1.6, '#ffb0d8', T.PLAIN); p(0.9, 0.1, 0.4, -7.4, 1.07, v - 1.6, '#ff90c4', T.PLAIN);
  k.D.space.add({ ...k.P(-7.4, v - 1.6), hw: 1.5, hd: 0.9, rot: k.yaw, top: k.y + 1.05, bottom: k.y - 0.5 });
}

export const TRICKS = {
  knoop: {
    special: 'grijparm', bare: true,
    build(k) {
      bath(k);
      k.ducks = [];
      k.pillars = POSTS.map(([u, v]) => {
        for (const [w, h, d, x, y, z, c, t, o] of POST) k.fixed.push([w, h, d, x + u, y, z - v, c, t, o]);
        k.solid(u, v, 0.74, 6.2);
        const ring = k.put(box(TRACK, glowing('#ffe95a', 1.2, 0.8)), u, 0, v);
        ring.visible = false;
        return { ...k.P(u, v), wind: 0, last: null, ring };
      });
      k.limb = new THREE.InstancedMesh(sharedGeo(LINK), solid, LINKS);
      k.limb.frustumCulled = false;
      k.limb.castShadow = true;
      k.limb.visible = false;
      k.D.group.add(k.limb);
      /** Gelukt: de arm zit om de zuil, en de keizer trekt en trekt. */
      k.knot = (g, m, n) => {
        const p = k.pillars[n];
        k.tied = { until: g.t + 3.1, m };
        g.sound('kurk', p);
        foam(g, p, k.y + 0.6, 30, { color: ['#d08aff', '#ffffff', SOFT] });
        k.hit(g, m);
        m.rig.knot = 1;
        m.rig.slip = 0.5;
        m.rig.gone = 6;
        k.limb.visible = true;
      };
      for (const [u, v] of [[-5.2, -8], [5.2, -8]]) k.lamp(u, 4.4, v, '#ffe0a8', 8, 9);
      k.lamp(0, 5.4, 5.6, '#a8f0ff', 14, 13);
    },
    tick(k, g, m, dt) {
      if (k.ducks.length) k.ducks = k.ducks.filter((d) => waddle(k, g, d, dt));
      for (const [i, p] of k.pillars.entries()) { p.ring.visible = !!k.arm; if (k.arm) p.ring.rotation.y = k.t * (i % 2 ? 1.4 : -1.4); }
      const q = k.tied;
      if (!q) return;
      if (q.until > g.t && !q.m.dead) { k.limb.position.set(rand(-0.04, 0.04), rand(0, 0.04), rand(-0.04, 0.04)); return; }
      this.loose(k);
    },
    loose(k) {
      if (k.tied) { const r = k.tied.m.rig; if (r) { r.knot = 0; r.slip = 0; r.gone = -1; } }
      k.tied = null;
      k.limb.visible = false;
      k.limb.position.set(0, 0, 0);
    },
    reset(k) { this.loose(k); for (const d of k.ducks) k.D.group.remove(d.r.group); k.ducks.length = 0; k.arm = null; k.cue = null; if (k.sea) fill(k, 0); else k.D.flood = null; for (const p of k.pillars) p.ring.visible = false; },
  },
};

// ---------- De krachten van de gear ----------
const flow = (g) => floor(g.t / 8) % 2 === 0, plain = (o) => !(o.echo || o.kind === 'dot' || o.kind === 'list');
export const POWERS = {
  /** Eb en vloed, om de acht tellen. */
  tide: {
    deal: (g) => (flow(g) ? 1.3 : 1),
    take: (g) => (flow(g) ? 1 : 0.7),
    tick(g) {
      const { hero, d } = g, up = flow(g);
      if (hero.dead) return;
      if (!up) hero.hp = min(d.maxHp, hero.hp + d.maxHp * 0.0075);
      if (g.tideWas === up) return;
      g.tideWas = up;
      if (!awake(g, 16).length) return;
      g.popup(up ? 'Vloed' : 'Eb', up ? '#5ad8ff' : '#ffe8b0');
      g.sound(up ? 'golf' : 'plas');
      g.fx.ring(hero.x, hero.y + 0.12, hero.z, up ? 4 : 2.4, { color: up ? '#5ad8ff' : '#ffe8b0', time: 0.6, size: 0.24 });
    },
  },
  /** Steeds op dezelfde vijand: elke tand van de zaag bijt dieper. */
  nag: {
    deal: (g, m) => (g.sawn?.m === m ? 1 + g.sawn.n * 0.05 : 1),
    hit(g, m, o) {
      if (!plain(o)) return;
      if (g.sawn?.m === m) { g.sawn.n = min(10, g.sawn.n + 1); if (g.sawn.n === 10 && !g.sawn.told) { g.sawn.told = true; g.popup('De zaag gaat er dwars doorheen', '#8ab0c8'); g.sound('metal', m); } } else if (!o.area || !g.sawn || g.sawn.m.dead) g.sawn = { m, n: 0 };
    },
  },
  /** Wegduiken laat een golf achter, en je zwemt als een otter. */
  fins: {
    swim: () => 1.5,
    dash(g) {
      const { hero } = g, p = { x: hero.x, y: hero.y, z: hero.z };
      if (g.finAt > g.t) return;
      g.finAt = g.t + 0.4;
      g.sound('splash', p);
      foam(g, p, p.y + 0.4, 26, { speed: 5 });
      g.fx.ring(p.x, p.y + 0.15, p.z, 3.5, { color: '#5ad8ff', time: 0.35, size: 0.34 });
      g.after(0.03, () => { for (const m of [...g.mobs]) if (!m.dead && !m.buried && dist(m, p) < 3.5 + m.r && abs(m.base - p.y) < 3) hurtMob(g, m, g.d.dmg * 1.1, { kind: 'skill', type: 'phys', area: true, knock: 11, echo: true }); });
    },
  },
  /** Kwak. */
  quack: { hurt(g, o) {
    const m = o.from;
    if (!m?.st || m.dead || Math.random() > 1 / 3) return;
    g.sound('kwaak', g.hero);
    g.float(m, 'Kwak?!', GOLD, 1.1);
    if (m.boss) return void afflict(g, m, 'slow', 2);
    m.st.stun = { until: g.t + 1.5, dps: 0, tick: 0 };
    m.atk = null;
  } },
  /** Elke achtste treffer slaat acht keer. */
  eight: { hit(g, m, o) {
    if (!plain(o)) return;
    g.eighth = (g.eighth || 0) + (o.area ? 0.4 : 1);
    if (g.eighth < 8) return;
    g.eighth = 0;
    const p = { x: m.x, z: m.z };
    g.sound('blub', m);
    g.popup('Acht!', '#d08aff');
    for (let i = 0; i < 7; i++) g.after(0.08 + i * 0.06, () => {
      const list = g.mobs.filter((n) => !n.dead && !n.buried && (n.awake || n === m) && dist(n, p) < 6 + n.r), n = list[i % (list.length || 1)];
      if (!n) return;
      const a = rand(0, 6.28);
      g.fx.bolt({ x: n.x + sin(a) * 1.6, y: n.y + n.h * 0.9, z: n.z + cos(a) * 1.6 }, { x: n.x, y: n.y + n.h * 0.5, z: n.z }, '#d08aff', 0.14, 0.12);
      hurtMob(g, n, g.d.dmg * 0.22, { kind: 'skill', type: 'phys', area: true, echo: true, knock: 0.4 });
    });
  } },
};
