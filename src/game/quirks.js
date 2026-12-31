// Vreemde gewoontes van vijanden, los van hoe ze vechten.
import { GHOST, PLAIN, layer } from '../gfx/mirror.js';
import { glowing } from '../gfx/material.js';
import { mesh } from '../gfx/build.js';
import { T } from '../gfx/textures.js';
import { WATER } from '../world/terrain.js';
import { angleDiff, angleTo, dist, rand } from '../core/util.js';
import { hurtPlayer } from './combat.js';
import { makeMob, shootAt, swing, turn, walk } from './mobs.js';
import { danger } from './shots.js';
import { landing, toward } from './steps.js';
import { QUIRKS } from '../isles/wolk_mobs.js';
import { QUIRKS as DEEP } from '../isles/diep_mobs.js';
import { QUIRKS as PAPER } from '../isles/einde_mobs.js';

/** Een opwindsoldaat loopt af. Dan staat hij even stil met zijn hoofd omlaag, en komt elke klap harder aan. */
function wind(g, m, dt) {
  if (m.slack > g.t) { m.move = 0; return true; }
  if (m.wound) { m.wound = false; g.sound('opwind', m); }
  m.spring = (m.spring ?? rand(5, 9)) - dt;
  if (m.spring > 0 || m.atk) return false;
  m.spring = rand(8, 11);
  m.slack = g.t + 2.4;
  m.wound = true;
  g.sound('afloop', m);
  g.tip('wind', 'Zijn veer is afgelopen! Zolang de sleutel in zijn rug stilstaat, doet hij niets en krijgt hij de helft meer schade.');
  return true;
}
/** Een porseleinen pop beweegt niet zolang je naar haar kijkt. Heel even dan, want iedereen moet eens knipperen. */
function shy(g, m, dt) {
  const { hero, me } = g, D = dist(m, hero), seen = !me.merc && D > m.range + 0.4 && Math.abs(angleDiff(angleTo(hero, m), hero.yaw + Math.PI)) < 0.62 && g.area.space.sees(hero.x, hero.y + 1.5, hero.z, m.x, m.base + 1, m.z);
  if (!seen) { m.stare = Math.max(0, (m.stare || 0) - dt * 2); return false; }
  m.stare = (m.stare || 0) + dt;
  if (m.stare > 2.6) { if (m.stare > 3.3) m.stare = 0; return false; }
  m.move = 0;
  m.atk = null;
  if (D < 12) g.tip('pop', 'Een porseleinen pop. Ze beweegt alleen als je niet naar haar kijkt, of als je knippert.');
  return true;
}

// ---------- De Spiegelvlakte ----------
/** Een evenbeeld doet wat jij doet. Sla je, dan slaat het. Schiet je, dan schiet het terug. En duurt het te lang, dan begint het zelf. */
function copy(g, m, dt) {
  const { me } = g, D = dist(m, me), c = (m.twin ||= { last: me.atk, bored: rand(3.4, 4.8) });
  if (m.atk) return false;
  const level = Math.abs(me.y - m.base) < 2, close = D < m.range + 0.25 && level;
  c.bored -= dt * (close ? 1 : 0.4);
  if (me.atk && me.atk !== c.last) {
    c.last = me.atk;
    if (D < m.range + 1.1 && level) c.go = true;
    else if (!me.merc && g.d.weapon.ranged && D < 26 && m.cd.shot <= 0 && g.area.space.sees(m.x, m.y + 1.4, m.z, me.x, me.y + 1.4, me.z)) {
      m.cd.shot = 1.15;
      swing(m, 0.6, () => { g.sound('cast', m); shootAt(g, m, { color: '#cfe4ff', speed: 13, size: 1.1 }, { k: 0.8 }); }, 'shot');
      c.bored = rand(3.4, 4.8);
      return true;
    }
  }
  if (c.go || (c.bored <= 0 && close)) {
    c.go = false;
    c.bored = rand(3.4, 4.8);
    swing(m, 0.74, () => {
      const q = g.me, d = dist(m, q);
      if (d < m.range + 0.55 && Math.abs(q.y - m.base) < m.h + 0.8 && Math.abs(angleDiff(angleTo(m, q), m.yaw)) < 1.1) hurtPlayer(g, m.dmg, m.level, { from: m, kind: 'melee', hit: m.hit });
      else g.sound('whoosh', m);
    });
    return true;
  }
  if (!close) return false; // eerst dichterbij, op de gewone manier
  // Het stapt mee naar dezelfde kant, zoals een spiegelbeeld dat doet
  const a = angleTo(m, me), side = me.vx * Math.cos(a) - me.vz * Math.sin(a);
  m.cd.atk = Math.max(m.cd.atk, 0.3);
  turn(m, a, dt * 9);
  if (Math.abs(side) > 0.6) { walk(g, m, a + (side > 0 ? 1 : -1) * (Math.PI / 2), Math.min(m.speed, Math.abs(side)), dt, false); turn(m, a, dt * 9); } else m.move *= 0.8;
  g.tip('evenbeeld', 'Dat ben jij! Je evenbeeld slaat zodra jij slaat. Haal uit en stap meteen opzij, dan slaat het mis.');
  return true;
}

export const RAY = ['#ff5a6a', '#ffb84a', '#fff08a', '#5affa0', '#5ab8ff'];
/** Een prisma vangt het licht en breekt het in vijf kleuren. Ernaast staan is genoeg. */
function ray(g, m, dt) {
  const { me } = g, { cd } = m, D = dist(m, me), a = angleTo(m, me);
  if (m.beam > g.t) { m.move = 0; return true; } // hij staat stil zolang het licht op komst is
  if ((m.peek = (m.peek || 0) - dt) <= 0) { m.peek = 0.25; m.sees = D < 24 && Math.abs(me.y - m.base) < 3 && g.area.space.sees(m.x, m.y + 1.2, m.z, me.x, me.y + 1.3, me.z); }
  if (m.sees && cd.alt <= 0 && D < 15) {
    const time = 1.15, y = m.base, once = {};
    cd.alt = m.ai.ray * rand(0.8, 1.15);
    m.beam = g.t + time + 0.25;
    m.yaw = a;
    swing(m, time / 0.6, () => {}, 'shot');
    g.sound('schitter', m);
    RAY.forEach((color, i) => {
      const q = a + (i - 2) * 0.27, len = 17;
      danger(g, { shape: 'line', x: m.x + Math.sin(q) * 0.7, z: m.z + Math.cos(q) * 0.7, y, len, w: 0.75, angle: q, time, dmg: m.dmg * 1.25, level: m.level, color, from: m, once, cancel: () => m.dead, fx: () => {
        if (i === 2) { g.sound('glas', m); if (D < 14) g.shake(0.12); }
        light(g, { x: m.x, y: m.y + 1, z: m.z }, { x: m.x + Math.sin(q) * len, y: y + 0.7, z: m.z + Math.cos(q) * len }, color, 0.3, 0.26);
      } });
    });
    g.tip('prisma', 'Een prisma! Uit wit licht maakt het vijf gekleurde stralen. Ga tussen twee stralen staan, of kom vlak achter hem.');
    return true;
  }
  if (!m.sees || D > 10) walk(g, m, toward(g, m, me), m.speed, dt);
  else if (D < 5) walk(g, m, a + Math.PI, m.speed * 0.8, dt, false);
  else { if (cd.move <= 0) { cd.move = rand(1.2, 2.6); m.strafe = Math.random() < 0.5 ? 1 : -1; } walk(g, m, a + m.strafe * (Math.PI / 2), m.speed * 0.5, dt, false); }
  turn(m, a, dt * 8);
  return true;
}
/** Een straal licht van a naar b, die even blijft staan. */
export function light(g, a, b, color, time = 0.3, w = 0.2) {
  const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), o = mesh([[1, 1, 1, 0, 0, 0, '#ffffff']], false);
  o.material = glowing(color, 2.6, 0.85);
  o.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  o.lookAt(b.x, b.y, b.z);
  g.fx.add(o, time, (k) => { const v = w * (1 - k * k); o.scale.set(v, v, l); });
}

const BUBBLE = Array.from({ length: 26 }, (_, i) => { const y = 1 - ((i + 0.5) / 26) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; return [0.5, 0.5, 0.5, Math.sin(a) * r, y, Math.cos(a) * r, i % 3 ? '#dff4ff' : '#ffd8f0', T.PLAIN, { r: [y * 0.8, a, 0] }]; });
/** Een glasblazer blaast een bel om een vriend. Die vangt één klap op, hoe hard je ook slaat. */
function bubble(g, m) {
  if (m.atk || m.cd.alt > 0) return false;
  const f = g.mobs.filter((n) => !n.dead && !n.boss && !n.bubble && n !== m && n.awake && dist(n, m) < 13).sort((a, b) => b.maxHp - a.maxHp)[0] || (m.bubble ? null : m);
  m.cd.alt = m.ai.bubble * rand(0.85, 1.2);
  if (!f) return false;
  swing(m, 1.1, () => { if (!f.dead && !f.gone) blow(g, f); }, 'shot');
  g.sound('cast', m);
  return true;
}
export function blow(g, f) {
  const o = mesh(BUBBLE, false);
  o.material = glowing('#ffffff', 1.1, 0.2);
  o.position.y = (f.hov || 0) + f.h * 0.5;
  o.scale.setScalar(Math.max(f.r * 1.5, f.h * 0.62));
  f.rig.group.add(o);
  f.bubble = o;
  g.sound('klank', f);
  g.tip('bel', 'Een glazen bel! Die vangt precies één klap op. Prik hem door met een snelle, zwakke klap, en bewaar je beste voor daarna.');
}
/** De bel knapt. */
export function pop(g, m) {
  const o = m.bubble;
  m.bubble = null;
  o.parent?.remove(o);
  o.geometry.dispose();
  g.sound('glas', m);
  g.float(m, 'Knap!', '#dff4ff', 1);
  g.particles.burst(m.x, m.y + m.h * 0.5, m.z, { n: 26, color: ['#dff4ff', '#ffd8f0', '#ffffff'], speed: 3.4, up: 1.6, size: 0.12, life: 0.7, glow: 1.6, spread: m.r * 1.2 });
}

/** Een glasvlinder maakt zich met drie. Alleen de echte heeft een spiegelbeeld. */
function twins(g, m) {
  if (m.split || m.fake || g.dungeon) return false;
  m.split = true;
  for (let i = 0; i < m.ai.twins; i++) {
    const a = rand(0, 6.28), x = m.x + Math.sin(a) * 2.4, z = m.z + Math.cos(a) * 2.4;
    if (landing(g, x, z, 0.4, m.base) === null) continue;
    const c = makeMob(g, m.kind, x, z, { level: m.level, minion: true, awake: true, tiny: false });
    c.fake = true;
    c.left = 14;
    c.dmg = 0;
    c.owner = m;
    layer(c.rig.group, PLAIN);
    if (c.lamp) { g.lights.remove(c.lamp); c.lamp = null; }
  }
  g.sound('klank', m);
  g.tip('vlinder', 'Drie vlinders, maar er is er maar één echt. Kijk in het water: alleen de echte heeft een spiegelbeeld.');
  return false;
}
/** Wat niet echt is, valt uit elkaar zodra je het aanraakt. */
export function vanish(g, m) {
  g.float(m, 'Nep!', '#ffd0e8', 1.1);
  g.sound('glas', m);
  g.particles.burst(m.x, m.y + m.h * 0.5, m.z, { n: 22, color: ['#ffd0e8', '#cfeaff', '#ffffff'], speed: 2.6, up: 1.4, size: 0.11, life: 0.8, gravity: 0.4, glow: 1.8, spread: m.r });
  m.dead = true;
  m.deadT = 9; // meteen weg
}

/** Niemand zie je alleen in de spiegel. Boven zie je de kringen in het water, of het stof van zijn stappen. En even hemzelf, als je hem raakt. */
function unseen(g, m) {
  const seen = g.t - (m.hitT ?? -9) < 0.55 || !!m.atk;
  if (seen !== !m.veiled) { m.veiled = !seen; layer(m.rig.group, seen ? 0 : GHOST); }
  if (Math.abs(m.walk - (m.puffAt ?? -9)) > 0.8) {
    m.puffAt = m.walk;
    if (m.base >= WATER) g.particles.burst(m.x, m.base + 0.06, m.z, { n: 5, color: ['#ffffff', '#e8dcea'], speed: 0.9, up: 0.9, size: 0.12, life: 0.8, spread: 0.14 });
    if (dist(m, g.me) < 16 && Math.random() < 0.4) g.sound('step', m);
  }
  if (dist(m, g.me) < 13) g.tip('niemand', 'Hoor je dat? Daar loopt niemand. Kijk in het water: daar zie je hem wel. Boven het water zie je alleen de kringen van zijn voeten.');
  return false;
}

/** Weet je nu niet waar hij is? Dan staat hij ook niet op de kaart. */
export const outOfSight = (g, m) => !!m.veiled && g.t - (m.hitT ?? -99) > 2.5;

/** True als hij deze tel niets anders mag doen. */
const habit = (Q, g, m, dt) => { for (const k in Q) if (m.ai[k] && Q[k](g, m, dt)) return true; return false; };
export const quirks = (g, m, dt) => {
  const { ai } = m;
  if (m.fake && ((m.left -= dt) < 0 || m.owner?.dead || m.owner?.gone)) { vanish(g, m); return true; }
  if (ai.unseen) unseen(g, m);
  if (habit(QUIRKS, g, m, dt) || habit(DEEP, g, m, dt) || habit(PAPER, g, m, dt)) return true;
  return (ai.wind && wind(g, m, dt)) || (ai.shy && shy(g, m, dt)) || (ai.copy && copy(g, m, dt)) || (ai.ray && ray(g, m, dt)) || (ai.bubble && bubble(g, m)) || (ai.twins && twins(g, m)) || false;
};
