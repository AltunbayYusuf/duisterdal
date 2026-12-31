// Vreemde gewoontes van de bewoners van het Wolkenrijk. Elke gewoonte is een functie (g, m, dt) die true geeft als hij deze
// tel niets anders mag doen. game/quirks.js loopt ze langs.
import { mesh, sharedGeo } from '../gfx/build.js';
import { solid } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import * as THREE from 'three';
import { angleTo, clamp, dist, rand } from '../core/util.js';
import { hurl } from '../game/clouds.js';
import { hurtPlayer } from '../game/combat.js';
import { makeMob, swing, turn, walk } from '../game/mobs.js';
import { light } from '../game/quirks.js';
import { danger, inside } from '../game/shots.js';
import { landing } from '../game/steps.js';

const { abs, cos, hypot, max, min, sin, PI } = Math, ZAP = ['#ffe24a', '#ffffff', '#a8d8ff'];
const near = (g, m, r) => dist(m, g.me) < r && abs(g.me.y - m.base) < 3 && !g.me.dead;
/** Een bliksem uit de lucht op plek p. */
export function bolt(g, p, y, h = 13) {
  g.fx.bolt({ x: p.x + rand(-2, 2), y: y + (g.dungeon ? 6 : h), z: p.z + rand(-2, 2) }, { x: p.x, y: y + 0.1, z: p.z }, '#fff2a8', 0.28, 0.16);
  g.particles.burst(p.x, y + 0.2, p.z, { n: 22, color: ZAP, speed: 5, up: 4, size: 0.12, life: 0.5, glow: 2.6 });
}
const ICE = [[0.5, 0.5, 0.5, 0, 0, 0, '#dff4ff', T.ICE, { r: [0.6, 0.4, 0], glow: 0.4 }]];
/** Iets dat uit de lucht valt en na `time` tellen op (x, y, z) neerkomt. */
export function fall(g, parts, x, y, z, time, o = {}) {
  const m = new THREE.Mesh(sharedGeo(parts), o.mat || solid), H = g.dungeon ? 8 : 16, s = rand(4, 8);
  m.scale.setScalar(o.size || 1);
  m.castShadow = true;
  g.fx.add(m, time, (k) => { m.position.set(x, y + 0.3 + (1 - k * k) * H, z); if (!o.still) m.rotation.set(k * s, k * s * 0.7, 0); });
}

export const QUIRKS = {
  /** Een donderschaap betrekt als je het slaat, en daarna onweert het. */
  storm(g, m) {
    const q = (m.sky ||= { until: 0, k: 0, at: m.t }), dt = max(0, m.t - q.at);
    q.at = m.t;
    if (q.until > g.t) { q.k = min(1, q.k + dt * 1.5); m.rig.dark = q.k; m.move = 0; return true; }
    q.k = max(0, q.k - dt * 0.9);
    m.rig.dark = q.k;
    if (!(m.struck > g.t - 0.25) || m.cd.alt > 0 || !near(g, m, 7)) return false;
    m.cd.alt = m.ai.storm * rand(0.9, 1.3);
    q.until = g.t + 1.25;
    m.atk = null;
    g.sound('rumble', m);
    danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 2.9, time: 1.15, dmg: m.dmg * 1.3, level: m.level, color: '#ffe24a', from: m, cancel: () => m.dead, fx: () => { bolt(g, m, m.base); g.sound('zap', m); } });
    g.tip('schaap', 'Een donderschaap! Sla je erop, dan betrekt het. Stap uit de gele kring voordat het gaat onweren.');
    return true;
  },

  /** Een windhoos zuigt je naar zich toe en gooit je dan de lucht in. */
  pull(g, m, dt) {
    const { me } = g, TIME = 1.7;
    if (m.suck > g.t) {
      m.x = m.eye.x; m.z = m.eye.z; // het oog van de storm staat stil
      const D = dist(m, me), a = angleTo(me, m);
      m.move = 0;
      if (D < 10 && D > m.r + me.r + 0.1 && abs(me.y - m.base) < 3 && !me.hurl && !me.dead) g.area.space.move(me, sin(a) * 3.4 * dt, cos(a) * 3.4 * dt, 0.62);
      const q = rand(0, 6.28), r = rand(3, 7);
      g.particles.burst(m.x + sin(q) * r, m.base + rand(0.3, 1.6), m.z + cos(q) * r, { n: 1, color: ['#ffffff', '#b4c8e8'], speed: 0.4, up: 0.8, size: 0.16, life: 0.6, gravity: 0 });
      return true;
    }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 9)) return false;
    m.cd.alt = m.ai.pull * rand(0.9, 1.25);
    m.suck = g.t + TIME + 0.2;
    m.eye = { x: m.x, z: m.z };
    g.sound('zucht', m);
    danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 2.7, time: TIME, dmg: 0, level: 1, color: '#b4c8e8', from: m, cancel: () => m.dead, fx: (e) => {
      const q = g.me;
      g.sound('whoosh', m);
      g.particles.burst(m.x, m.base + 0.4, m.z, { n: 40, color: ['#ffffff', '#b4c8e8'], speed: 4, up: 9, size: 0.2, life: 0.9, spread: 1 });
      if (q.dead || abs(q.y - e.y) > 2.6 || !inside(e, q.x, q.z)) return;
      if (hurtPlayer(g, m.dmg * 0.9, m.level, { from: m, kind: 'area' }) === 'ontweken' || q.merc || q.dead) return;
      // Je komt een eindje verderop neer, op een plek waar je kunt staan. Is die er niet, dan waar je stond
      const a = angleTo(m, q) + rand(-0.6, 0.6), x = q.x + sin(a) * 4, z = q.z + cos(a) * 4, y = landing(g, x, z, 0.4, q.y);
      hurl(g, y === null ? { x: q.x, y: q.y, z: q.z } : { x, y, z }, { h: 7, time: 1.5 });
    } });
    g.tip('windhoos', 'Een windhoos zuigt je naar binnen. Loop of duik weg uit de kring, anders vlieg je de lucht in. Net als die koe.');
    return true;
  },

  /** Vonken zijn altijd met zijn tweeën, met een draad van bliksem ertussen. */
  wire(g, m, dt) {
    const { me } = g;
    if (m.side === undefined) {
      m.side = 1;
      for (let i = 0; i < 6; i++) {
        const a = rand(0, 6.28), x = m.x + sin(a) * 2.4, z = m.z + cos(a) * 2.4;
        if (landing(g, x, z, 0.4, m.base) === null) continue;
        const c = makeMob(g, m.kind, x, z, { level: m.level, minion: true, awake: true, tiny: !!m.tiny, y: m.base, room: m.room });
        Object.assign(c, { side: -1, mate: m, owner: m.owner });
        m.mate = c;
        break;
      }
    }
    const n = m.mate;
    if (!n || n.dead || n.gone || m.atk) return false; // alleen over: dan maar gewoon erop af
    const D = dist(m, me), gap = dist(m, n);
    if (m.beam > g.t) { m.move = 0; return true; }
    if (D > 13 || abs(me.y - m.base) > 3) return false;
    // Elk aan een andere kant van je, langzaam om je heen
    const w = m.side > 0 ? (m.turn = (m.turn ?? angleTo(me, m)) + dt * 0.5) : (n.turn ?? 0) + PI, to = { x: me.x + sin(w) * 3.4, z: me.z + cos(w) * 3.4 };
    if (dist(m, to) > 0.5) walk(g, m, angleTo(m, to), m.speed, dt); else { m.move *= 0.8; turn(m, angleTo(m, me), dt * 8); }
    if (m.side < 0 || m.cd.alt > 0 || gap > 9 || gap < 2.6 || D > 6) return true;
    m.cd.alt = m.ai.wire * rand(0.32, 0.46);
    const a = angleTo(m, n), up = (o) => ({ x: o.x, y: o.base + 1, z: o.z }), A = up(m), B = up(n), off = () => m.dead || n.dead;
    m.beam = n.beam = g.t + 1.15;
    g.sound('fuse', m);
    light(g, A, B, '#ffe24a', 0.95, 0.05);
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len: gap, w: 1, angle: a, time: 0.95, dmg: m.dmg * 1.1, level: m.level, color: '#ffe24a', from: m, cancel: off, fx: () => { light(g, A, B, '#fff6c0', 0.22, 0.3); g.sound('zap', m); } });
    g.tip('vonken', 'Twee vonken, met bliksem ertussen. Stap uit de lijn. Als er een dood is, kan de ander niets meer.');
    return true;
  },

  /** Een boze bui laat het hagelen waar jij loopt. */
  hail(g, m) {
    if (m.atk || m.cd.alt > 0 || !near(g, m, 14)) return false;
    const { me } = g, once = {}, y = me.y;
    m.cd.alt = m.ai.hail * rand(0.9, 1.25);
    swing(m, 1.2, () => {}, 'shot');
    g.sound('blad', m);
    for (let i = 0; i < 5; i++) {
      const x = me.x + (i ? rand(-3.4, 3.4) : me.vx * 0.5), z = me.z + (i ? rand(-3.4, 3.4) : me.vz * 0.5), time = 1.05 + i * 0.13, f = landing(g, x, z, 0.2, y);
      if (f === null) continue;
      danger(g, { shape: 'circle', x, z, y: f, r: 1.2, time, dmg: m.dmg * 0.95, level: m.level, color: '#bfe8ff', from: m, once, name: 'een hagelsteen', cancel: () => m.dead, fx: () => { g.sound('ice', { x, z }); g.particles.burst(x, f + 0.2, z, { n: 12, color: ['#dff4ff', '#ffffff'], speed: 3, up: 3, size: 0.12, life: 0.5 }); } });
      fall(g, ICE, x, f, z, time, { size: 1.5 });
    }
    g.tip('hagel', 'Een bui met een slecht humeur. Blijf lopen als het hagelt, en stap uit de lichte kringen.');
    return true;
  },

  /** Een weerhaan kraait, en dan komt de wind. */
  gust(g, m) {
    if (m.beam > g.t) { m.move = 0; return true; }
    m.rig.crow = false;
    m.rig.whirl = m.t < (m.spun || 0);
    if (m.atk || m.cd.alt > 0 || !near(g, m, 11)) return false;
    const a = angleTo(m, g.me), TIME = 1, L = 13;
    m.cd.alt = m.ai.gust * rand(0.9, 1.25);
    m.beam = g.t + TIME + 0.15;
    m.spun = m.t + TIME + 0.8;
    m.yaw = a;
    m.rig.crow = true;
    g.sound('haan', m);
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len: L, w: 2.5, angle: a, time: TIME, dmg: m.dmg * 0.6, level: m.level, color: '#cfe4ff', from: m, cancel: () => m.dead, fx: (e) => {
      const { me } = g;
      g.sound('whoosh', m);
      for (let i = 0; i < 26; i++) { const r = (i / 26) * L, s = rand(-1.1, 1.1); g.particles.burst(m.x + sin(a) * r + cos(a) * s, m.base + rand(0.3, 1.7), m.z + cos(a) * r - sin(a) * s, { n: 1, color: ['#ffffff', '#cfe4ff'], speed: 0.3, up: 0.1, size: 0.2, life: 0.5, gravity: 0 }); }
      if (!me.merc && !me.dead && !(me.inv > g.t) && abs(me.y - e.y) < 2.6 && inside(e, me.x, me.z)) g.push(a, me.block ? 7 : 17);
    } });
    g.tip('weerhaan', 'Kukeleku! Na het kraaien komt een windvlaag. Stap opzij, of je waait zo het eiland af.');
    return true;
  },

  /** De ballon van een kobold knapt als hij half dood is. Dan moet hij het lopend doen, en dat vindt hij niet leuk. */
  ballon(g, m) {
    if (m.rig.popped || m.hp > m.maxHp * 0.5) return false;
    m.rig.popped = true;
    m.ai = { hit: 'burn' };
    m.over = false;
    m.range = 2;
    m.speed *= 1.35;
    m.atk = null;
    m.st.stun = { until: g.t + 0.9, dps: 0, tick: 0 };
    m.drop = m.hov;
    g.sound('poef', m);
    g.sound('gob', m);
    g.float(m, 'PLOF!', '#ff8a7a', 1.3);
    g.particles.burst(m.x, m.y + 2.6, m.z, { n: 34, color: [m.def.model.cloth, '#fff2dc'], speed: 5, up: 2, size: 0.2, life: 0.9, spread: 0.6 });
    g.tip('kobold', 'Zijn ballon is stuk! Nu komt hij op je af gerend. Hij heeft hoogtevrees, dus eigenlijk is hij je dankbaar.');
    return false;
  },

  /** Een kindermeisje legt een vinger op haar lippen. */
  sst(g, m) {
    if (m.beam > g.t) { m.move = 0; turn(m, angleTo(m, g.me), 0.1); return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 12) || g.me.merc) return false;
    const { me } = g, TIME = 1.1, x = me.x + me.vx * 0.3, z = me.z + me.vz * 0.3, f = landing(g, x, z, 0.2, me.y);
    m.cd.alt = m.ai.sst * rand(0.9, 1.3);
    if (f === null) return false;
    m.beam = g.t + TIME;
    m.blockT = g.t + TIME;
    g.sound('sst', m);
    danger(g, { shape: 'circle', x, z, y: f, r: 2.3, time: TIME, dmg: m.dmg * 0.55, level: m.level, color: '#ffb8c8', from: m, hit: 'sst', cancel: () => m.dead });
    return true;
  },
};
