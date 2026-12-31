// De gevechten van het Wolkenrijk: de kussens, het geeuwen, de schaapjes en het woelen van Koning Bulder, de vier
// nachtlampjes, het weer dat je zelf maakt, en de krachten van de gear die je hier vindt.
import * as THREE from 'three';
import { mesh, sharedGeo } from '../gfx/build.js';
import { glowing, solid } from '../gfx/material.js';
import { makeModel } from '../gfx/models.js';
import { BLUE, CREAM, RED, SHEEP, STRIPES, WEATHERS, WHITE, YELLOW, puff } from '../gfx/skykit.js';
import { T } from '../gfx/textures.js';
import { angleTo, clamp, dist, lerp, pick, rand } from '../core/util.js';
import { act, ringShot } from '../game/bosses.js';
import { gone, open, spots } from '../game/bossroom.js';
import { hurl } from '../game/clouds.js';
import { afflict, hurtMob, hurtPlayer } from '../game/combat.js';
import { swing, turn, walkStraight } from '../game/mobs.js';
import { onEvent } from '../game/quests.js';
import { danger, wave } from '../game/shots.js';
import { stopTime } from '../game/still.js';
import { landing } from '../game/steps.js';
import { bolt, fall } from './wolk_mobs.js';

const { sin, cos, abs, floor, hypot, max, min, PI } = Math, ZAP = '#ffe24a', DREAM = '#c8b8ff', DOWN = ['#ffffff', '#f2f6ff', '#dfe8fa'];
const awake = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && m.awake && dist(m, g.me) < r + m.r);
const from = (o, a, r) => ({ x: o.x + sin(a) * r, z: o.z + cos(a) * r });
/** Veren op plek p. */
const feathers = (g, p, y, n = 26, o = {}) => g.particles.burst(p.x, y, p.z, { n, color: DOWN, speed: 3.4, up: 2.6, size: 0.17, life: 1.4, gravity: 0.25, ...o });
/** Zolang hij met iets groots bezig is, staan zijn helpers stil. */
const hush = (g, m, time) => { for (const n of g.mobs) if (n.owner === m && !n.dead) stopTime(g, n, time); };
/** Springt in `time` tellen met een boog naar p. Geeft een functie voor elke tel. */
const hop = (m, p, time, h = 2.6) => { const x = m.x, z = m.z; return (t) => { const k = clamp(t / time, 0, 1); m.x = lerp(x, p.x, k); m.z = lerp(z, p.z, k); m.leap = 4 * h * k * (1 - k); return k >= 1; }; };

// ---------- Aanvallen van Koning Bulder ----------
const PILLOW = [[1.7, 0.44, 1.3, 0, 0.22, 0, WHITE, T.CLOTH], [1.4, 0.56, 1.05, 0, 0.24, 0, '#f2f6ff', T.CLOTH], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [0.24, 0.24, 0.24, a * 0.84, 0.22, b * 0.62, BLUE, T.CLOTH]))];
/** Een kussen dat blijft liggen. Spring erop en je veert omhoog. */
function lay(g, x, y, z, life = 9) {
  const D = g.dungeon, o = new THREE.Mesh(sharedGeo(PILLOW), solid), a = rand(0, 6.28), body = D.space.add({ x, z, r: 0.95, top: y + 0.46, bottom: y - 0.2 }), s = { x, y: y + 0.46, z, r: 0.85, power: 8.2, color: '#ffffff', mesh: o };
  let squash = 0;
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  o.userData.squash = () => { squash = 1; };
  (D.springs ||= []).push(s);
  g.fx.add(o, life, (k) => { squash *= 0.86; const q = min(1, (1 - k) * 12); o.scale.set((1 + squash * 0.24) * q, (1 - squash * 0.6) * q, (1 + squash * 0.24) * q); o.rotation.y = a; });
  g.after(life, () => { D.space.remove(body); const i = D.springs.indexOf(s); if (i >= 0) D.springs.splice(i, 1); });
}
const NUMBERS = ['Eén schaapje...', 'Twee schaapjes...', 'Drie schaapjes!'];

export const SPECIALS = {
  /** Een kussengevecht. Waar een kussen neerkomt, blijft het liggen, en daar kun je op springen. */
  kussens(g, m) {
    const D = g.dungeon, n = 3 + m.phase, y = m.base, once = {}, { hero } = g, list = [];
    if (!D) return ringShot(g, m, 16), act(m, 1.4);
    swing(m, 1, () => {
      if (gone(m)() || m.kneel) return;
      m.rig.empty = true;
      g.sound('whoosh', m);
      for (let i = 0; i < n; i++) for (let t = 0; t < 9; t++) {
        const x = hero.x + (i ? rand(-7, 7) : hero.vx * 0.4), z = hero.z + (i ? rand(-7, 7) : hero.vz * 0.4), time = 1 + i * 0.13;
        if (!open(g, x, z) || list.some((o) => hypot(o.x - x, o.z - z) < 2.2) || dist({ x, z }, m) < m.r + 1.6) continue;
        list.push({ x, z });
        const o = new THREE.Mesh(sharedGeo(PILLOW), solid), A = { x: m.x, y: m.base + m.h * 0.9, z: m.z }, s = rand(5, 9);
        o.castShadow = true;
        g.fx.add(o, time, (k) => { o.position.set(lerp(A.x, x, k), lerp(A.y, y + 0.2, k) + 4 * 2.6 * k * (1 - k), lerp(A.z, z, k)); o.rotation.set(k * s, k * 3, k * s * 0.6); o.scale.setScalar(1.15); });
        danger(g, { shape: 'circle', x, z, y, r: 1.8, time, dmg: m.dmg * 0.85, level: m.level, color: '#ffffff', from: m, once, name: 'een kussen', cancel: gone(m), fx: () => { g.sound('poef', { x, z }); feathers(g, { x, z }, y + 0.4); lay(g, x, y, z); } });
        break;
      }
    }, 'shot');
    act(m, 1.7);
    m.act.end = () => { m.rig.empty = false; };
    g.tip('kussens', 'Een kussengevecht! Stap uit de witte kringen. Een kussen dat blijft liggen, is een trampoline: spring erop en je veert over een schokgolf heen.');
  },

  /** Geeuwen is besmettelijk. Wie ervoor staat, valt in slaap. En zelf dommelt hij daarna ook even weg. */
  geeuw(g, m) {
    const WARN = 1.35, NAP = 2.5, y = m.base, a = angleTo(m, g.me);
    m.yaw = a;
    g.sound('geeuw', m);
    hush(g, m, WARN + 1.4);
    danger(g, { shape: 'cone', x: m.x, z: m.z, y, r: 13, angle: a, half: 0.6, time: WARN, dmg: m.dmg * 0.5, level: m.level, color: DREAM, from: m, hit: 'slaap', cancel: gone(m), fx: () => { for (let i = 0; i < 40; i++) { const q = a + rand(-0.55, 0.55), p = from(m, q, rand(1.5, 12)); g.particles.burst(p.x, y + rand(0.4, 2), p.z, { n: 1, color: [DREAM, '#ffffff', '#e8e0ff'], speed: 0.5, up: 0.8, size: 0.24, life: 1, gravity: -0.1, glow: 1.2 }); } } });
    act(m, WARN + NAP + 0.2, (dt, t) => {
      if (t < WARN) { m.breath = min(1, t * 1.5); return; }
      m.breath = 0;
      m.rig.nap = clamp(min((t - WARN) * 2.5, (WARN + NAP - t) * 4), 0, 1);
      if (m.act.hit) return;
      m.act.hit = true;
      m.slack = g.t + NAP; // hij knikkebolt: elke klap komt harder aan
      g.sound('snurk', m);
      g.popup('Hij dommelt weg!', '#ffe95a');
    });
    m.act.end = () => { m.rig.nap = 0; m.breath = 0; };
    g.tip('geeuw', 'Geeuwen is besmettelijk! Stap opzij, uit de paarse waaier. Daarna dommelt Bulder zelf even weg, en dan krijgt hij de helft meer schade.');
  },

  /** Hij klapt in zijn handen, en dan dondert het. Spring over de ring. */
  donderklap(g, m) {
    const n = m.giant ? 2 : m.phase, GAP = 1.2, WARN = 0.95, y = m.base;
    let i = 0;
    act(m, WARN + (n - 1) * GAP + 0.5, (dt, t) => {
      const next = WARN + i * GAP, q = clamp((t - next + 0.9) / 0.9, 0, 1);
      m.rig.clap = i < n ? (q < 0.7 ? 0.05 : (q - 0.7) / 0.3) : 1;
      m.breath = i < n && q < 0.7 ? q * 0.7 : 0;
      turn(m, angleTo(m, g.me), dt * 2);
      if (i >= n || t < next) return;
      i++;
      g.sound('donder', m);
      g.shake(0.4);
      g.particles.burst(m.x, y + m.h * 0.6, m.z, { n: 30, color: [ZAP, '#ffffff'], speed: 7, up: 1, size: 0.13, life: 0.5, glow: 2.6 });
      wave(g, { name: m.name, x: m.x, y, z: m.z, from: m.r + 0.3, dmg: m.dmg * 0.95, level: m.level, color: ZAP, max: 17 });
      if (m.phase2) spots(g, 1, 0, (x, z) => danger(g, { shape: 'circle', x, z, y, r: 1.7, time: 1, dmg: m.dmg * 0.75, level: m.level, color: ZAP, from: m, cancel: gone(m), fx: () => { bolt(g, { x, z }, y); g.sound('zap', { x, z }); } }));
    });
    m.act.end = () => { m.rig.clap = 0; m.breath = 0; };
    g.tip('donderklap', 'Elke klap in zijn handen is een donderslag. Spring over de gele ring, en blijf daarna niet staan.');
  },

  /** De Dondervogel laat rijen bliksem over het land lopen. Ga ertussen staan. */
  bliksems(g, m) {
    let row = 0;
    act(m, 2.7, (dt, t) => {
      turn(m, angleTo(m, g.me), dt * 3);
      if (row > 1 || t < 0.2 + row * 1.2) return;
      const a = angleTo(m, g.me) + row * 0.3, once = {};
      row++;
      g.sound('rumble', m);
      for (const s of [-0.6, 0, 0.6]) for (let i = 1; i < 7; i++) {
        const r = m.r + i * 2.6, x = m.x + sin(a + s) * r, z = m.z + cos(a + s) * r, y = landing(g, x, z, 0.2, m.base);
        if (y !== null) danger(g, { shape: 'circle', x, z, y, r: 1.25, time: 0.9 + i * 0.08, dmg: m.dmg * 0.85, level: m.level, color: ZAP, from: m, once, cancel: gone(m), fx: () => { bolt(g, { x, z }, y); g.sound('zap', { x, z }); } });
      }
    });
    g.tip('bliksems', 'Rijen bliksem lopen over het land. Ga tussen twee rijen in staan.');
  },

  /** Schaapjes tellen. Spring je er zelf over drie, dan valt hij in slaap. */
  schaapjes(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.sheep) return ringShot(g, m, 18), act(m, 1.4);
    const V = 9, END = 10.6, LANES = [-8.6, -5.3, -2, 1.3, 4.6], ROWS = 1 + m.phase, GAP = 2, WARN = 1, y = m.base, all = 0.8 + (ROWS - 1) * GAP + WARN + (2 * END) / V + 0.2, herd = [], jump = hop(m, k.P(0, 7.4), 0.7);
    let row = 0, count = 0, safe = 0;
    hush(g, m, all);
    act(m, all, (dt, t) => {
      if (jump(t)) { m.leap = 0; turn(m, k.yaw, dt * 6); m.rig.nap = clamp((t - 0.7) * 2, 0, 0.7); }
      if (row < ROWS && t > 0.8 + row * GAP) {
        const dir = row % 2 ? 1 : -1, skip = floor(rand(0, LANES.length)), a = angleTo(k.P(0, 0), k.P(dir, 0));
        row++;
        g.sound('beh', m);
        LANES.forEach((v, i) => {
          const o = k.sheep.find((q) => !q.busy);
          if (i === skip || !o) return;
          o.busy = true;
          o.rotation.y = dir * (PI / 2);
          g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'line', ...k.P(-dir * END, v), y, len: 2 * END, w: 1.8, angle: a, time: WARN, stay: 0.3, color: '#ffffff' });
          herd.push({ u: -dir * END, v, dir, a, wait: WARN, o, off: rand(0, 3) });
        });
      }
      const { hero } = g, [hu, hv] = k.local(hero), up = hero.y - y;
      for (const s of herd) {
        if (s.done || (s.wait -= dt) > 0) continue;
        s.u += s.dir * V * dt;
        const high = abs(sin(s.u * 0.8 + s.off)) * 0.3;
        s.o.visible = true;
        s.o.position.set(s.u, high, -s.v);
        s.o.rotation.z = cos(s.u * 0.8 + s.off) * 0.14;
        if (abs(s.u) > END) { s.done = true; s.o.visible = s.o.busy = false; continue; }
        if (s.met || hero.dead || abs(hv - s.v) > 1.15 || abs(hu - s.u) > 0.95) continue;
        s.met = true;
        if (up > 0.6) { g.popup(NUMBERS[min(2, count)], DREAM); g.sound(`toon${min(2, count)}`); count++; continue; }
        if (safe > g.t) continue;
        safe = g.t + 0.7;
        if (hurtPlayer(g, m.dmg * 0.75, m.level, { from: { ...k.P(s.u, s.v), name: 'een schaapje' }, kind: 'area' }) !== 'ontweken') g.push(s.a, 9);
        g.sound('beh', hero);
      }
      if (count < 3) return false;
      const time = 3.6;
      m.st.stun = { until: g.t + time, dps: 0, tick: 0 };
      g.sound('snurk', m);
      g.ui.msg('Drie schaapjes geteld. Bulder slaapt!', '#ffe95a');
      g.after(0.02, () => { m.rig.nap = 1; });
      g.after(time, () => { m.rig.nap = 0; });
      return true;
    });
    m.act.alone = true;
    m.act.end = () => { m.leap = 0; m.rig.nap = 0; for (const s of herd) { if (s.o.visible) feathers(g, k.P(s.u, s.v), y + 0.5, 8); s.o.visible = s.o.busy = false; } };
    g.popup('Hij telt schaapjes!', DREAM);
    g.tip('schaapjes', 'Schaapjes tellen! Spring over drie schaapjes, en Bulder valt in slaap. Lukt dat niet, ga dan in de baan staan waar er geen loopt.');
  },

  /** Hij ligt te woelen, en rolt daarbij de hele kamer door. */
  woelen(g, m) {
    const N = 1 + m.phase, WARN = 0.85, SPEED = 15, y = m.base, R = m.r + 0.75;
    let i = 0, t0 = 0, a = 0, hit = false, still = 0, gone_ = 0;
    const aim = (t) => {
      const h = g.hero, p = { x: h.x + h.vx * 0.25, z: h.z + h.vz * 0.25 };
      a = angleTo(m, p);
      t0 = t; hit = false; gone_ = 0;
      m.yaw = a - PI / 2; // hij rolt op zijn zij
      danger(g, { shape: 'line', x: m.x, z: m.z, y, len: 24, w: R * 2 - 0.3, angle: a, time: WARN, dmg: 0, level: 1, color: '#9ab8ff', from: m, cancel: gone(m) });
      g.sound('grunt', m);
    };
    hush(g, m, 1.2);
    act(m, N * (WARN + 1.7) + 1.6, (dt, t) => {
      if (still) {
        m.rig.roll = 0;
        return (still -= dt) <= 0;
      }
      if (!i) { i = 1; aim(t); }
      if (t - t0 < WARN) { m.rig.roll = -sin((t - t0) * 9) * 0.3; return false; }
      m.rig.roll = -(gone_ += SPEED * dt) / (1.1 * m.r + 0.4);
      const ok = walkStraight(g, m, a, SPEED * dt), { hero } = g;
      m.yaw = a - PI / 2;
      if (Math.random() < dt * 24) feathers(g, m, y + 0.5, 1);
      if (!hit && !hero.dead && dist(m, hero) < R && abs(hero.y - y) < 1.7) { hit = true; if (hurtPlayer(g, m.dmg * 1.05, m.level, { from: m, kind: 'area' }) !== 'ontweken') g.push(a, 12); }
      if (ok && gone_ < 23) return false;
      g.sound('thud', m);
      g.shake(0.35);
      if (i++ < N) { aim(t); return false; }
      m.slack = g.t + 1.6;
      still = 1.6;
      g.popup('Hij is duizelig!', '#ffe95a');
      return false;
    });
    m.act.end = () => { m.rig.roll = 0; };
    g.tip('woelen', 'Hij woelt! Hij rolt van muur tot muur. Stap uit de blauwe baan, en sla toe als hij duizelig is.');
  },

  /** De storm waait alle nachtlampjes uit. In het donker komen de merries. */
  nachtlampje(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.night) return ringShot(g, m, 18), act(m, 1.4);
    const TIME = [14.5, 13.5, 12.5][m.phase - 1], y = m.base, jump = hop(m, k.P(0, 7.4), 0.7);
    let next = 2.6, told = false;
    k.night(true);
    k.wait = TIME + 9;
    hush(g, m, TIME + 1);
    m.immune = g.t + TIME + 2;
    g.sound('zucht', m);
    g.sound('whoosh');
    act(m, TIME + 0.5, (dt, t) => {
      if (jump(t)) { m.leap = 0; m.hide = true; k.blanket.visible = true; k.blanket.scale.y = 1 + sin(t * 26) * 0.02; }
      if (t > next && t < TIME - 2) { next = t + rand(2, 2.7) - m.phase * 0.2; k.gallop(g, m); }
      const lit = k.list.filter((q) => q.lit);
      if (t > TIME - 1.6 && !told) {
        told = true;
        g.popup('Snel, naar een lampje dat brandt!', '#ffd890');
        for (const q of lit) g.fx.mark((x, z) => g.area.floor(x, z, y + 1.4), { shape: 'circle', x: q.x, z: q.z, y, r: 3.6, time: 0.3, stay: 1.6, color: '#ffd890' });
      }
      if (t < TIME || m.act.hit) return;
      m.act.hit = true;
      g.sound('ghost');
      g.sound('neigh');
      g.shake(0.4);
      const { hero } = g;
      g.particles.burst(hero.x, hero.y + 1, hero.z, { n: 50, color: ['#241e38', '#6a5aff', '#3a2a5e'], speed: 5, up: 2, size: 0.26, life: 1, spread: 2 });
      if (!lit.some((q) => dist(q, hero) < 3.8)) hurtPlayer(g, m.dmg * 1.35, m.level, { from: { x: hero.x + 1, z: hero.z, name: 'een nachtmerrie' }, kind: 'area' });
    });
    m.act.alone = true;
    m.act.end = () => { k.night(false); m.hide = false; m.immune = 0; m.leap = 0; k.blanket.visible = false; };
    g.ui.banner('Het wordt donker', 'Bulder kruipt onder zijn deken. Steek de vier lampjes aan!', DREAM);
    g.tip('nachtlampje', 'Alle nachtlampjes zijn uit! Loop langs de vier lampjes en druk op E. Kijk uit voor de merries die door het donker draven. Bij een lampje dat brandt, durven ze niet te komen.');
  },
};

const STAR = [[0.62, 0.62, 0.3, 0, 0, 0, YELLOW, T.PLAIN, { glow: 0.9 }], [0.62, 0.62, 0.28, 0, 0, 0, '#fff0b0', T.PLAIN, { r: [0, 0, PI / 4], glow: 0.9 }], [0.05, 1.4, 0.05, 0, 1, 0, '#e8dcc0']];
/** Boven zijn bed hangt een mobiel met sterren. Het touw is oud. */
export const ROOMS = {
  bulder: { say: 'De sterren vallen van het plafond. Het touw is oud!', go(g, m, k) {
    spots(g, 2 + k, 6.5, (x, z, i) => {
      const time = 1.25 + i * 0.15, y = m.base;
      danger(g, { shape: 'circle', x, z, y, r: 1.6, time, dmg: m.dmg * 0.7, level: m.level, color: YELLOW, name: 'een vallende ster', cancel: gone(m), fx: () => { g.sound('klank', { x, z }); g.particles.burst(x, y + 0.3, z, { n: 18, color: [YELLOW, '#fff0b0'], speed: 3.4, up: 3, size: 0.12, life: 0.7, glow: 2.2 }); } });
      fall(g, STAR, x, y, z, time);
    });
  } },
};

export const BREAK = {};

// ---------- De list: vier nachtlampjes ----------
const LAMPS = [[-8.7, -5.4], [8.7, -5.4], [-8.7, 5.6], [8.7, 5.6]];
const TABLE = [[1.5, 0.14, 1.5, 0, 0.9, 0, '#c89658', T.PLANK], [1.3, 0.8, 1.3, 0, 0.46, 0, '#a8743e', T.PLANK], [1.02, 0.3, 0.06, 0, 0.6, 0.66, '#c89658', T.PLANK], [0.14, 0.14, 0.1, 0, 0.6, 0.72, YELLOW, T.METAL]];
const STEM = [[0.44, 0.7, 0.44, 0, 1.3, 0, CREAM, T.PLAIN], [0.6, 0.12, 0.6, 0, 1.02, 0, YELLOW, T.METAL]];
const CAP = (on) => [[1.5, 0.3, 1.5, 0, 1.76, 0, RED, T.PLAIN, { glow: on ? 1.1 : 0 }], [1.14, 0.3, 1.14, 0, 2.04, 0, RED, T.PLAIN, { glow: on ? 1.1 : 0 }], [0.66, 0.2, 0.66, 0, 2.26, 0, RED, T.PLAIN, { glow: on ? 1.1 : 0 }], ...[[0.4, 1.78, 0.76, 0], [-0.45, 1.8, 0.76, 0], [0, 2.08, 0.58, 0]].map(([x, y, z]) => [0.26, 0.2, 0.06, x, y, z, WHITE, T.PLAIN, { glow: on ? 1.6 : 0 }])];
const BLANKET = [[3.4, 1.5, 2.8, 0, 0.75, 0, BLUE, T.CLOTH], [2.8, 0.9, 2.3, 0, 1.8, 0, '#5a9ae4', T.CLOTH], [1.8, 0.6, 1.6, 0.1, 2.4, 0, BLUE, T.CLOTH], ...[-1.2, 0, 1.2].map((x) => [0.4, 1.52, 2.84, x, 0.76, 0, CREAM, T.CLOTH]), ...[-0.5, 0.5].map((x) => [0.5, 0.34, 0.8, x, 0.2, 1.6, '#f0c4a0', T.SKIN]), ...[-1, 1].map((k) => [0.26, 0.2, 0.08, k * 0.34, 1.3, 1.44, '#ffffff', T.PLAIN, { glow: 1.6 }])];
/** Zijn bed, half in de muur: een bedstee waar een heel dorp in zou kunnen slapen. */
function bed(k) {
  const v = 9.9, W = 11.4, p = (w, h, d, x, y, z, c, t, o) => k.fixed.push([w, h, d, x, y, -z, c, t, o]);
  p(W, 1.1, 2.6, 0, 0.55, v, '#b8824a', T.PLANK); p(W - 0.4, 0.7, 2.4, 0, 1.3, v, '#f4f0ff', T.CLOTH); p(W + 0.4, 0.4, 0.3, 0, 1, v - 1.36, '#d8a05a', T.PLANK);
  for (const s of [-1, 1]) { p(0.6, 5.2, 0.6, (s * W) / 2, 2.6, v - 1.1, '#a8743e', T.PLANK); p(0.8, 0.8, 0.8, (s * W) / 2, 5.4, v - 1.1, YELLOW, T.METAL, { r: [0, PI / 4, 0] }); }
  p(W + 1, 0.5, 2.8, 0, 6, v, '#c89658', T.PLANK);
  for (let i = -5; i <= 5; i++) p(1.02, 0.9 + (i % 2 ? 0.16 : 0), 0.2, i * 1.04, 5.4, v - 1.3, i % 2 ? BLUE : CREAM, T.CLOTH);
  for (const [s, c] of [[-1, STRIPES[1]], [1, STRIPES[1]]]) for (let i = 0; i < 3; i++) p(0.42, 4.2, 0.26, s * (W / 2 - 0.5 - i * 0.4), 3.2, v - 1.16 + (i % 2) * 0.1, c[i % 2], T.CLOTH);
  p(3.8, 0.8, 1.4, -3, 1.9, v + 0.5, WHITE, T.CLOTH, { r: [0.3, 0, 0] }); p(3.8, 0.8, 1.4, 3, 1.9, v + 0.5, WHITE, T.CLOTH, { r: [0.3, 0, 0] });
  for (let i = -5; i <= 5; i++) p(0.9, 0.3, 1.7, i * 1, 1.72 + (i % 2) * 0.05, v - 0.5, ['#5a8ac8', '#e8a04a', '#6ab87a', '#d86a7a', '#f0e0b8'][(i + 5) % 5], T.CLOTH);
  k.D.space.add({ ...k.P(0, v), hw: W / 2 + 0.2, hd: 1.4, rot: k.yaw, top: k.y + 6, bottom: k.y - 0.5 });
}
export const TRICKS = {
  nachtlampje: {
    special: 'nachtlampje', bare: true,
    build(k) {
      bed(k);
      LAMPS.forEach(([u, v], i) => {
        const g = new THREE.Group(), on = new THREE.Mesh(sharedGeo(CAP(true)), solid), off = new THREE.Mesh(sharedGeo(CAP(false)), solid);
        g.add(new THREE.Mesh(sharedGeo([...TABLE, ...STEM]), solid), on, off);
        g.traverse((o) => { o.castShadow = true; });
        off.visible = false;
        k.put(g, u, 0, v);
        g.rotation.y = u < 0 ? PI / 2 : -PI / 2;
        k.solid(u, v, 0.86, 1.3);
        k.touch(u, v, 'Steek het lampje aan', 2.8);
        k.list.push({ ...k.P(u, v), i, lit: true, on, off, light: k.lamp(u * 0.92, 2.5, v, '#ffd890', 10, 11) });
      });
      k.sheep = Array.from({ length: 13 }, () => { const o = new THREE.Mesh(sharedGeo(SHEEP), solid); o.scale.setScalar(0.74); o.castShadow = true; o.visible = false; return k.put(o, 0, 0, 0); });
      k.blanket = k.put(new THREE.Mesh(sharedGeo(BLANKET), solid), 0, 0, 7.4);
      k.blanket.visible = false;
      k.blanket.castShadow = true;
      k.mare = makeModel({ kind: 'merrie', skin: '#241e38', cloth: '#6a5aff', scale: 1.2 });
      k.mare.group.visible = false;
      k.D.group.add(k.mare.group);
      k.dark = false;
      k.night = (on) => { k.dark = on; k.ride = null; k.mare.group.visible = false; for (const q of k.list) q.lit = !on; };
      /** Een merrie draaft dwars door de kamer, recht over de plek waar je staat. */
      k.gallop = (g, m) => {
        const { hero } = g, lit = k.list.filter((q) => q.lit), L = 26, TIME = 1.3, y = m.base;
        if (lit.some((q) => dist(q, hero) < 3)) return; // bij het licht durft ze niet te komen
        const a = rand(0, 6.28), p = { x: hero.x + hero.vx * 0.5, z: hero.z + hero.vz * 0.5 }, s = from(p, a, -L / 2);
        g.sound('neigh', hero);
        danger(g, { shape: 'line', ...s, y, len: L, w: 1.9, angle: a, time: TIME, dmg: m.dmg * 0.7, level: m.level, color: '#8a7aff', from: m, name: 'een merrie', cancel: () => gone(m)() || !k.dark });
        k.ride = { s, a, L, y, t: 0, at: TIME };
      };
    },
    ready: (k, i) => k.dark && !k.list[i].lit,
    use(k, g, q, m) {
      const n = k.list.filter((o) => o.lit).length + 1;
      q.lit = true;
      g.sound('flame', q);
      g.sound(`toon${n - 1}`, q);
      g.particles.burst(q.x, k.y + 2, q.z, { n: 24, color: ['#ffd890', '#ffffff', RED], speed: 2.6, up: 2, size: 0.12, life: 0.8, glow: 2.4 });
      if (n < 4) { g.popup(`${n} van de 4 lampjes`, '#ffd890'); return; }
      m.hide = false;
      m.immune = 0;
      k.night(false);
      g.sound('slaaplied', m);
      k.hit(g, m);
    },
    tick(k, g, m, dt) {
      if (k.dark && !m?.act) k.night(false);
      const n = k.list.filter((q) => q.lit).length, want = k.dark ? 0.07 + n * 0.06 : 1, { D } = k;
      D.dim = lerp(D.dim ?? 1, want, min(1, dt * 3));
      if (!k.dark && D.dim > 0.99) D.dim = 1;
      for (const q of k.list) { q.on.visible = q.lit; q.off.visible = !q.lit; q.light.power += ((q.lit ? (k.dark ? 26 : 9) : 0) - q.light.power) * min(1, dt * 8); }
      const r = k.ride;
      if (!r) return;
      r.t += dt;
      const s = clamp((r.t - r.at + 0.32) / 0.64, 0, 1), { group } = k.mare;
      group.visible = r.t > 0.2 && s < 1;
      group.position.set(r.s.x + sin(r.a) * r.L * s, r.y, r.s.z + cos(r.a) * r.L * s);
      group.rotation.y = r.a;
      k.mare.animate({ t: k.t, walk: s * r.L, move: 1.2, charge: 1, atk: 0, hover: 0 });
      if (s >= 1) k.ride = null;
    },
    reset(k, g) { k.night(false); k.blanket.visible = false; for (const o of k.sheep) o.visible = o.busy = false; k.D.dim = 1; if (g.boss) g.boss.hide = false; },
  },
};

// ---------- Dingen die je kunt aanraken ----------
const SAYS = { helder: 'De zon komt tevoorschijn.', regen: 'Het begint te regenen.', vorst: 'Het gaat sneeuwen. De wolken worden hard!', onweer: 'Er komt onweer aan.' };
const land = (g, [x, z]) => ({ x, z, y: g.world.floor(x, z) });
export const USE = {
  /** Een hendel van het Weerhuis. */
  weer(g, o) {
    const { p, world } = g, was = g.weather?.kind || 'helder';
    g.sound('locked', o);
    const goal = p.quests.active.wo3;
    if (goal) {
      const seen = (p.skies ||= []);
      if (!goal[0]) seen.length = 0;
      if (!seen.includes(o.weer)) { seen.push(o.weer); onEvent(g, 'weer'); }
    }
    if (was === o.weer) return g.popup('Dat weer is er al', '#cfe4ff');
    g.weather = { kind: o.weer, left: o.weer === 'helder' ? 260 : 210 };
    if (world.weer) world.weer.kind = o.weer;
    g.sound(o.weer === 'onweer' ? 'thunder' : o.weer === 'helder' ? 'shrine' : o.weer === 'vorst' ? 'ice' : 'plas', o);
    g.ui.msg(SAYS[o.weer], '#cfe4ff');
  },
  /** De postkoker: je vliegt met een boog naar een ander eiland. */
  worp(g, o) {
    const to = land(g, o.to), D = dist(o, to);
    if (!hurl(g, to, { h: 12 + D * 0.09, time: 2 + D * 0.013, done: () => { g.sound('land'); g.particles.burst(g.hero.x, g.hero.y + 0.2, g.hero.z, { n: 20, color: DOWN, speed: 3, up: 1.4, size: 0.18, life: 0.7 }); } })) return;
    g.sound('kanon', o);
    g.shake(0.4);
    g.tally('mailed');
    g.particles.burst(o.x, o.y + 3, o.z, { n: 50, color: [...DOWN, '#ffcf4a', '#e8584a'], speed: 6, up: 6, size: 0.2, life: 1.1 });
    g.tip('koker', 'Je bent een pakje! In de lucht kun je gewoon rondkijken. Met zweefvleugels houd je na het hoogste punt spatie vast, en dan vlieg je zelf verder.');
  },
  /** Trek aan de maan en hij wisselt met de zon. */
  maan(g, o) {
    const day = g.night < 0.5;
    g.sound('klok', o);
    g.transition(() => { g.p.clock = day ? 0.9 : 0.36; });
    g.ui.msg(day ? 'De maan zakt naar beneden. Het wordt nacht.' : 'De maan schiet omhoog, en daar is de zon weer.', '#fff0b0');
  },
  /** Het aambeeld van de Dondersmidse. */
  aambeeld(g, o) {
    if (g.forged > g.t) return g.popup('Je wapen knettert nog na', '#a8d8ff');
    g.forged = g.t + 120;
    bolt(g, o, o.y + 0.4, 14);
    g.sound('anvil', o);
    g.sound('donder', o);
    g.shake(0.5);
    g.setBuff('power', 75, 0.25, 'Bliksem in je wapen');
    g.ui.msg('De bliksem kruipt in je wapen: 25% meer schade, 75 tellen lang.', ZAP);
  },
};

// ---------- Krachten van gear ----------
export const POWERS = {
  /** Elke vijfde treffer is een donderklap. */
  rattle: { hit(g, m, o) {
    if (o.echo || o.kind === 'dot' || o.kind === 'list') return;
    g.rattled = (g.rattled || 0) + (o.area ? 0.34 : 1);
    if (g.rattled < 5) return;
    g.rattled = 0;
    const p = { x: m.x, y: m.y, z: m.z };
    g.sound('donder', m);
    g.shake(0.25);
    g.fx.ring(p.x, m.base + 0.15, p.z, 5, { color: ZAP, time: 0.4, size: 0.3 });
    g.after(0.05, () => { for (const n of [...g.mobs]) if (!n.dead && !n.buried && (n.awake || n === m) && hypot(n.x - p.x, n.z - p.z) < 5 + n.r && abs(n.y - p.y) < 3.5) { hurtMob(g, n, g.d.dmg * 0.9, { kind: 'skill', type: 'shock', area: true, knock: 3, echo: true }); afflict(g, n, 'stun', 1.1); } });
  } },
  /** Onder een derde van je leven valt iedereen om je heen in slaap. */
  nightcap: { tick(g) {
    const { hero, d } = g;
    if (hero.dead || hero.hp > d.maxHp * 0.35 || g.napAt > g.t) return;
    const list = awake(g, 9);
    if (!list.length) return;
    g.napAt = g.t + 45;
    g.sound('slaaplied');
    g.popup('Slaap lekker', DREAM);
    g.fx.ring(hero.x, hero.y + 0.15, hero.z, 9, { color: DREAM, time: 0.7, size: 0.4 });
    for (const m of list) { if (m.boss) afflict(g, m, 'slow', 8); else { m.st.stun = { until: g.t + 4, dps: 0, tick: 0 }; m.atk = null; g.float(m, 'Zzz...', DREAM, 1.1); } }
  } },
  /** Over de rand lopen (zie game/clouds.js), en hoger springen. */
  cloudwalk: { jump: () => 1.12 },
  /** De paraplu van het Kindermeisje vangt af en toe een klap op. */
  umbrella: { ward(g) {
    const { hero } = g;
    if (g.brella > g.t) return false;
    g.brella = g.t + 12;
    g.sound('whoosh');
    g.sound('block');
    g.popup('Paraplu!', '#ffb0a0');
    g.fx.ring(hero.x, hero.y + 1.1, hero.z, 4, { color: '#ff8a7a', time: 0.35, size: 0.4 });
    g.after(0.04, () => { for (const m of awake(g, 4)) if (abs(m.base - hero.y) < 3) hurtMob(g, m, g.d.dmg * 0.4, { kind: 'skill', type: 'phys', area: true, knock: 9, echo: true }); });
    return true;
  } },
  /** Een wolkje dat met je meedrijft en af en toe inslaat. */
  flock: { tick(g) {
    const { hero } = g, spot = (t) => { const s = sin(hero.yaw), c = cos(hero.yaw); return { x: hero.x - s * 1 + c * 1.7, y: hero.y + 2.3 + sin(t * 1.6) * 0.12, z: hero.z - c * 1 - s * 1.7 }; };
    let f = g.cloudlet;
    if (!f || (!f.o.parent && g.t - f.at > 1.5)) {
      const o = mesh(puff(0, 0, 0, 0.34).concat(puff(0.1, 0.12, 0.1, 0.22, '#e6effc')), false), e = g.fx.add(o, 1e6, () => { const q = spot(g.t); o.position.lerp(new THREE.Vector3(q.x, q.y, q.z), o.userData.near ? 0.08 : 1); o.userData.near = true; o.rotation.y = hero.yaw; if (!g.d.powers.has('flock')) g.fx.remove(e); });
      f = g.cloudlet = { o, at: g.t, next: g.t + 1 };
    }
    if (hero.dead || f.next > g.t) return;
    const m = awake(g, 12).filter((n) => !n.hide && !(n.immune > g.t) && g.area.space.sees(hero.x, hero.y + 1.6, hero.z, n.x, n.y + n.h * 0.6, n.z)).sort((a, b) => dist(a, hero) - dist(b, hero))[0];
    if (!m) return;
    const q = spot(g.t);
    f.next = g.t + 2.4;
    g.fx.bolt(q, { x: m.x, y: m.y + m.h * 0.5, z: m.z }, ZAP, 0.2, 0.08);
    g.sound('zap', m);
    hurtMob(g, m, g.d.dmg * 0.85, { kind: 'skill', type: 'shock', knock: 0.5, echo: true });
  } },
};

// ---------- Wat er op de eilanden zelf gebeurt ----------
const DREAMS = ['"Bulder, jongen... doe je ogen nou dicht..."', '"Nee, geen glaasje water meer... zzz..."', '"Er zit niks onder je bed... ik heb gekeken... zzz..."', '"Laat het lampje maar aan... dan slaapt hij wel..."', '"Zestig jaar... wat een lange avond..."', '"Wie heeft mijn andere pantoffel..."'];
export function air(g, dt) {
  const w = g.world, { hero, p } = g, W = w.weer;
  if (!W) return;
  // Het weer: bij vorst kun je over de wolken lopen
  const kind = WEATHERS.includes(g.weather?.kind) ? g.weather.kind : 'helder', cold = kind === 'vorst';
  if (cold !== w.frozen) {
    w.frozen = cold;
    if (w.sea) w.sea.userData.frost = cold ? 1 : 0;
    if (w.wreck) w.wreck.warned = false;
    if (cold) g.tip('vorst', 'De wolken zijn bevroren! Je kunt eroverheen lopen, tot het weer omslaat. Ergens tussen de haven en het Weerhuis steekt een wrak uit de wolken.');
  }
  if (cold && g.weather.left < 14 && !w.wreck?.warned) { if (w.wreck) w.wreck.warned = true; g.ui.msg('Het dooit. De wolken worden straks weer zacht!', '#cfe4ff'); }
  const bow = w.rainbow;
  if (W.was === 'regen' && kind === 'helder') { bow.until = g.t + 160; bow.show(true); g.sound('schitter'); g.ui.msg('Een regenboog! Hij begint bij het Weerhuis.', '#ffd8f0'); g.tip('regenboog', 'Zon vlak na regen geeft een regenboog. Loop eroverheen, naar het goud. Doorlopen, want hij blijft niet lang staan.'); }
  W.was = W.kind = kind;
  if (bow.on) {
    const left = bow.until - g.t;
    if (left < 25 && !bow.pale) { bow.pale = true; g.ui.msg('De regenboog wordt vaag...', '#ffd8f0'); }
    bow.mesh.visible = left > 12 || sin(g.t * (left > 5 ? 6 : 12)) > -0.3;
    if (left < 0) { bow.show(false); bow.pale = false; }
  }
  // De Omgekeerde Waterval
  const F = w.fall;
  if (F && !hero.dead && !hero.hurl && hypot(hero.x - F.x, hero.z - F.z) < F.r && abs(hero.y - F.y) < 1.4 && hurl(g, F.to, { h: 3, time: 3.6, late: 0.3 })) { g.sound('splash'); g.sound('whoosh'); g.popup('Je valt omhoog!', '#8fd4ff'); g.tally('upfalls'); }
  // De Slapende Reus snurkt, en soms zegt hij iets
  const S = w.snore;
  if (S && abs(S.x - hero.x) + abs(S.z - hero.z) < 60) {
    const D = dist(S, hero);
    if (S.k > 0.2 && !S.loud) { S.loud = true; if (D < 40) g.sound('snurk', S); } else if (S.k < 0) S.loud = false;
    if (D < 22 && (S.next = (S.next ?? 1.5) - dt) < 0) { S.next = rand(9, 14); S.i = ((S.i ?? -1) + 1) % DREAMS.length; g.ui.msg(DREAMS[S.i], '#e8dcff'); }
  }
  // De hamer van de smidse
  const A = w.forge;
  if (A?.hit) { A.hit = false; if (dist(A, hero) < 60) { g.sound('anvil', A); g.particles.burst(A.x, A.y + 2.3, A.z, { n: 40, color: [ZAP, '#ffffff', '#a8d8ff'], speed: 7, up: 5, size: 0.12, life: 0.8, glow: 2.8, spread: 1 }); if (dist(A, hero) < 16) g.shake(0.25); } }
  // De schapen van Pluis
  const K = w.flock, Q = p.quests.active.wos2;
  if (K && K.n !== K.said) { if (K.n > (K.said || 0)) { g.sound('beh', K); g.popup(`${K.n} van de 3 schapen binnen`, '#ffffff'); } K.said = K.n; }
  if (K && Q && K.n > (Q[0] || 0)) onEvent(g, 'schaap', K.n - (Q[0] || 0));
}
