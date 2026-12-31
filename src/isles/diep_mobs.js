// Vreemde gewoontes van de bewoners van het Verdronken Rijk. Elke gewoonte is een functie (g, m, dt) die true geeft als hij
// deze tel niets anders mag doen. game/quirks.js loopt ze langs.
import { T } from '../gfx/textures.js';
import { angleTo, clamp, dist, lerp, rand } from '../core/util.js';
import { hurl } from '../game/clouds.js';
import { hurtPlayer } from '../game/combat.js';
import { turn } from '../game/mobs.js';
import { light } from '../game/quirks.js';
import { danger, fire, inside, pool } from '../game/shots.js';
import { landing } from '../game/steps.js';
import { fall } from './wolk_mobs.js';

const { abs, cos, hypot, max, min, sin } = Math, FOAM = ['#ffffff', '#c8f4ff', '#8fd8e8'], TAU = 6.283;
const near = (g, m, r) => dist(m, g.me) < r && abs(g.me.y - m.base) < 3 && !g.me.dead;
const STAMP = [[0.24, 1.1, 0.24, 0, 1.3, 0, '#a8643a', T.PLANK], [0.44, 0.4, 0.44, 0, 1.9, 0, '#a8643a', T.PLANK], [1.5, 0.4, 1.5, 0, 0.6, 0, '#8a4a2a', T.PLANK], [1.6, 0.2, 1.6, 0, 0.3, 0, '#e8404a', T.PLAIN, { glow: 0.6 }]];
const FINES = ['te hard gezwommen', 'geen badmuts', 'ademen zonder vergunning', 'natte voeten', 'te lang onder water', 'fout geparkeerd'];

export const QUIRKS = {
  /** Een discokwal flitst, en daarna is er een schok. Dan is de batterij even leeg. */
  zap(g, m, dt) {
    const { rig } = m;
    if (m.slack > g.t) { rig.flash = 0; m.move = 0; return true; }
    if (m.beam > g.t) { rig.flash = min(1, rig.flash + dt); m.move = 0; return true; }
    rig.flash = max(0, (rig.flash || 0) - dt * 3);
    if (m.atk || m.cd.alt > 0 || !near(g, m, 5.4)) return false;
    m.cd.alt = m.ai.zap * rand(0.9, 1.25);
    m.beam = g.t + 1.2;
    g.sound('disco', m);
    danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 3.3, time: 1.15, dmg: m.dmg * 1.25, level: m.level, hit: 'slow', color: '#ff8ad8', from: m, cancel: () => m.dead, fx: () => { m.slack = g.t + 1.7; g.sound('zap', m); g.fx.ring(m.x, m.base + 0.7, m.z, 3.3, { color: '#8af0ff', time: 0.35 }); g.particles.burst(m.x, m.base + 1, m.z, { n: 26, color: ['#ff5ac8', '#5ad8ff', '#ffe04a', '#7aff8a'], speed: 6, up: 1, size: 0.14, life: 0.6, gravity: 0, glow: 2 }); } });
    g.tip('disco', 'Een discokwal. Gaan de lampen knipperen, zwem dan weg uit de kring. Na de schok is haar batterij even leeg: sla dan toe.');
    return true;
  },

  /** Haaien ruiken bloed: hoe minder leven je hebt, hoe harder ze zwemmen. */
  bloed(g, m) {
    m.calm ??= m.speed;
    const hot = !g.me.merc && !g.me.dead && g.me.hp < g.d.maxHp * 0.5;
    if (hot && !m.hot && dist(m, g.me) < 16) { g.sound('growl', m); g.tip('haai', 'Haaien ruiken bloed. Onder de helft van je leven zwemmen ze een stuk harder. Drink op tijd.'); }
    m.hot = hot;
    m.speed = m.calm * (hot ? 1.32 : 1);
    return false;
  },

  /** Een kogelvis blaast zich op. Prik je hem dan lek, dan vliegt hij weg als een ballon. Wacht je te lang, dan komen de stekels. */
  opblaas(g, m, dt) {
    const { rig } = m, b = (m.ball ||= { s: 0, t: 0, at: 0 });
    b.t += dt;
    if (b.s === 1) {
      rig.puff = min(1, b.t / 0.8);
      m.move = 0;
      turn(m, angleTo(m, g.me), dt * 5);
      if (m.struck > b.at + 0.25 && b.t > 0.3) { Object.assign(b, { s: 2, t: 0, a: angleTo(g.me, m) + rand(-0.4, 0.4) }); g.sound('ballon', m); m.atk = null; return true; }
      if (b.t < 1.5) return true;
      Object.assign(b, { s: 0, t: 0 });
      g.sound('spikes', m);
      const a0 = rand(0, 1);
      for (let i = 0; i < 9; i++) { const a = a0 + (i / 9) * TAU; fire(g, { x: m.x + sin(a) * 0.6, y: m.base + 0.9, z: m.z + cos(a) * 0.6, dir: [sin(a), 0, cos(a)], speed: 10.5, dmg: m.dmg * 0.7, level: m.level, color: '#ffe08a', kind: 'orb', size: 0.7, life: 1.2 }); }
      return true;
    }
    if (b.s === 2) {
      b.a += sin(b.t * 9) * dt * 7;
      const v = 13 * (1 - b.t / 1.25);
      if (g.area.space.move(m, sin(b.a) * v * dt, cos(b.a) * v * dt, 0.6)) b.a += 2.2;
      rig.puff = max(0, 1 - b.t / 1.2); rig.spin = b.t * 22; m.move = 0;
      g.particles.burst(m.x, m.base + 0.8, m.z, { n: 2, color: FOAM, speed: 1, up: 0.6, size: 0.14, life: 0.6, gravity: -0.6, spread: 0.2 });
      if (b.t > 1.25) { Object.assign(b, { s: 0, t: 0 }); rig.spin = rig.puff = 0; m.slack = g.t + 2.2; }
      return true;
    }
    rig.puff = max(0, (rig.puff || 0) - dt * 3);
    if (m.slack > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 6)) return false;
    m.cd.alt = m.ai.opblaas * rand(0.9, 1.25);
    Object.assign(b, { s: 1, t: 0, at: g.t });
    g.sound('blaas', m);
    g.tip('kogelvis', 'Hij blaast zich op! Raak hem snel, dan loopt hij leeg en vliegt hij weg als een ballon. Wacht je te lang, dan komen de stekels.');
    return true;
  },

  /** Een leeg duikerspak gooit zijn anker en trekt je naar zich toe. */
  anker(g, m, dt) {
    const { rig } = m;
    if (m.beam > g.t) { rig.swing = 1; m.move = 0; return true; }
    rig.swing = 0;
    rig.empty = m.gooi > g.t;
    if (m.atk || m.cd.alt > 0 || !near(g, m, 11) || dist(m, g.me) < 3.6) return false;
    const a = angleTo(m, g.me), L = 11, P = (d) => ({ x: m.x + sin(a) * d, y: m.base + 1.2, z: m.z + cos(a) * d });
    m.cd.alt = m.ai.anker * rand(0.9, 1.2);
    m.beam = g.t + 0.95;
    m.yaw = a;
    g.sound('ketting', m);
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len: L, w: 1.5, angle: a, time: 0.92, dmg: 0, level: 1, color: '#c8a06a', from: m, cancel: () => m.dead, fx: (e) => {
      const q = g.me, hit = !q.dead && abs(q.y - e.y) < 2.6 && inside(e, q.x, q.z), D = hit ? dist(m, q) : L;
      m.gooi = g.t + 0.6;
      g.sound('anvil', m);
      light(g, P(0.6), P(D), '#c8a06a', 0.45, 0.14);
      if (!hit || hurtPlayer(g, m.dmg * 0.9, m.level, { from: m, kind: 'area' }) === 'ontweken' || q.merc || q.dead) return;
      const x = m.x + sin(a) * 1.9, z = m.z + cos(a) * 1.9, y = landing(g, x, z, 0.4, q.y);
      if (y !== null) hurl(g, { x, y, z }, { h: 0.8, time: 0.42 });
    } });
    g.tip('duiker', 'Er zit niemand in dat pak, maar het gooit wel een anker. Stap uit de streep, anders trekt het je naar zich toe.');
    return true;
  },

  /** Een murene doet of hij een kruik is, tot je dichtbij komt. */
  kruik(g, m, dt) {
    const { rig } = m;
    if (!m.uit) {
      rig.out = 0; m.move = 0; m.atk = null;
      const D = dist(m, g.me);
      rig.shake = D < 9 && sin(g.t * 0.9 + m.x) > 0.93 ? 1 : 0;
      m.geduld = D < 11 ? (m.geduld || 0) + dt : 0; // blijf je in de buurt hangen, dan wordt hij het wachten zat
      if ((D > 3.7 || abs(g.me.y - m.base) > 3) && m.geduld < 6 && !(m.struck > g.t - 0.3)) return true;
      m.uit = g.t;
      rig.shake = 0;
      g.sound('pot', m); g.sound('hiss', m);
      g.particles.burst(m.x, m.base + 1.1, m.z, { n: 18, color: ['#c8784a', '#e8b88a', '#8ae07a'], speed: 3, up: 3, size: 0.14, life: 0.6 });
      m.cd.atk = 0.5;
      g.tip('murene', 'Er zat een murene in die kruik. Een kruik die een beetje schudt, is niet leeg.');
    }
    rig.out = min(1, rig.out + dt * 3.4);
    return rig.out < 1;
  },

  /** Een inktklerk schrijft een boete. De stempel valt waar je dan staat. */
  boete(g, m, dt) {
    const { rig } = m;
    if (m.beam > g.t) { rig.write = true; m.move = 0; turn(m, angleTo(m, g.me), dt * 4); return true; }
    rig.write = false;
    if (m.atk || m.cd.alt > 0 || !near(g, m, 13)) return false;
    const { me } = g, time = 1.35, once = {};
    m.cd.alt = m.ai.boete * rand(0.9, 1.25);
    m.beam = g.t + 0.8;
    g.sound('blad', m);
    for (let i = 0; i < 2; i++) {
      const x = me.x + me.vx * i * 0.7, z = me.z + me.vz * i * 0.7, y = landing(g, x, z, 0.2, me.y) ?? me.y;
      danger(g, { shape: 'circle', x, z, y, r: 1.7, time: time + i * 0.4, dmg: m.dmg * 1.15, level: m.level, hit: 'slow', once, color: '#e8404a', from: m, name: 'een boete', cancel: () => m.dead, fx: (e) => { g.sound('stempel', e); g.particles.burst(x, y + 0.2, z, { n: 12, color: ['#fff4d8', '#e8404a'], speed: 3.4, up: 2, size: 0.16, life: 0.6 }); if (!me.dead && inside(e, me.x, me.z) && abs(me.y - y) < 2.4) g.popup(`Boete: ${FINES[Math.floor(rand(0, 5.99))]}`, '#ffb0a8'); } });
      fall(g, STAMP, x, y, z, time + i * 0.4, { still: true });
    }
    g.tip('boete', 'Een inktklerk schrijft een boete uit. De stempel valt waar je zwemt, dus zwem ergens anders heen.');
    return true;
  },

  /** Een garnaalruiter raakt halverwege zijn zeepaard kwijt. */
  zadel(g, m) {
    if (m.rig.off || m.hp > m.maxHp * 0.5) return m.slack > g.t && !!m.rig.off;
    m.rig.off = true;
    m.ai = { ...m.ai, charge: null, fly: 0, swim: m.ai.swim };
    Object.assign(m, { speed: m.speed * 0.72, slack: g.t + 1.8, atk: null, charge: 0, act: m.act && null });
    g.sound('neigh', m); g.sound('blub', m);
    g.particles.burst(m.x, m.base + 1.2, m.z, { n: 30, color: ['#5ac0b0', '#ffe08a', '#ffffff'], speed: 5, up: 3, size: 0.18, life: 0.8, gravity: -0.4 });
    g.tip('garnaal', 'Zijn zeepaard is ervandoor! Te voet kan hij niet meer stormlopen.');
    return true;
  },

  /** Een werpster gooit zichzelf, en komt ook weer terug. */
  werp(g, m, dt) {
    const { rig } = m, b = m.worp;
    if (b) {
      b.t += dt;
      m.move = 0;
      const out = b.t > 0.7 && b.t < 1.12, back = b.t > 1.6 && b.t < 2.02;
      rig.spin = b.t > 0.45 && b.t < 2.05 ? 1 : 0;
      if (out || back) { const v = (b.L / 0.42) * dt * (back ? -1 : 1); if (!(g.area.space.move(m, sin(b.a) * v, cos(b.a) * v, 0.6) && out)) g.particles.burst(m.x, m.base + 0.8, m.z, { n: 1, color: FOAM, speed: 0.6, up: 0.3, size: 0.14, life: 0.5, gravity: -0.4 }); }
      if (b.t > 2.1) { m.worp = null; m.slack = g.t + 0.9; }
      return true;
    }
    if (m.slack > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 8.5) || dist(m, g.me) < 2.4) return false;
    const a = angleTo(m, g.me), L = 9, x = m.x, z = m.z, o = { shape: 'line', y: m.base, len: L, w: 1.6, dmg: m.dmg * 1.05, level: m.level, color: '#ffb04a', from: m, cancel: () => m.dead || !m.worp };
    m.cd.alt = m.ai.werp * rand(0.9, 1.3);
    m.worp = { t: 0, a, L };
    m.yaw = a;
    g.sound('throw', m);
    danger(g, { ...o, x, z, angle: a, time: 0.88, fx: () => g.sound('whoosh', m) });
    g.after(0.9, () => { if (!m.dead && m.worp) danger(g, { ...o, x, z, angle: a, time: 0.88, fx: () => g.sound('whoosh', m) }); });
    g.tip('werpster', 'Een werpster gooit zichzelf naar je toe, en ze komt langs dezelfde weg terug. Stap opzij en blijf daar even staan.');
    return true;
  },

  /** De badmeester fluit: niet rennen! Wie op het einde stilstaat, krijgt geen straf. */
  fluit(g, m) {
    if (m.beam > g.t) { m.move = 0; return true; }
    if (m.slack > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 10)) return false;
    const { me } = g, T0 = 1.5;
    m.cd.alt = m.ai.fluit * rand(0.95, 1.3);
    m.beam = g.t + T0;
    g.sound('fluitje', m);
    g.ui.msg('Badmeester: "NIET RENNEN!"', '#ffd84a');
    danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: 11, time: T0, dmg: 0, level: 1, color: '#ffd84a', from: m, cancel: () => m.dead, fx: () => {
      const q = g.me;
      if (q.dead || dist(m, q) > 11.4) return;
      if (hypot(q.vx || 0, q.vz || 0) > 1.6 || q.rush || q.dashT > 0) {
        g.sound('fluitje', m); g.fx.ring(q.x, q.y + 0.1, q.z, 1.6, { color: '#e8404a', time: 0.4 });
        hurtPlayer(g, m.dmg * 1.35, m.level, { from: m, kind: 'area', name: 'rennen langs de badrand' });
      } else { m.slack = g.t + 1.6; if (!q.merc) g.ui.msg('Badmeester: "Zo. Dank u wel."', '#c8f4ff'); }
    } });
    g.tip('badmeester', 'Als de badmeester fluit, moet je stilstaan tot de kring weg is. Doe je dat, dan is hij even tevreden en staat hij open voor een klap.');
    return true;
  },

  /** Een kraanvogel zet zichzelf open: een straal heet water, en daarna een plas die nog even brandt. */
  heet(g, m, dt) {
    const { rig } = m;
    rig.steam = clamp((rig.steam || 0) + (m.beam > g.t ? dt * 2 : -dt * 3), 0, 1);
    if (m.beam > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 10)) return false;
    const a = angleTo(m, g.me), L = 10, y = g.me.y, x = m.x, z = m.z;
    m.cd.alt = m.ai.heet * rand(0.9, 1.25);
    m.beam = g.t + 1.05;
    m.yaw = a;
    g.sound('sizzle', m);
    danger(g, { shape: 'line', x, z, y, len: L, w: 1.4, angle: a, time: 1, dmg: m.dmg * 1.1, level: m.level, hit: 'burn', color: '#ff9a6a', from: m, cancel: () => m.dead, fx: () => {
      g.sound('stoom', m);
      const P = (d, h) => ({ x: x + sin(a) * d, y: y + h, z: z + cos(a) * d });
      light(g, P(0.6, 1.6), P(L, 0.3), '#d8f4ff', 0.4, 0.3);
      for (let d = 2; d < L; d += 2) { const p = P(d, 0.3); g.particles.burst(p.x, p.y, p.z, { n: 6, color: ['#ffffff', '#e8f4f8'], speed: 1.6, up: 2.4, size: 0.24, life: 0.9, gravity: -0.8, spread: 0.6 }); }
      const e = P(lerp(5, 8, Math.random()), 0), f = landing(g, e.x, e.z, 0.4, y);
      if (f !== null) pool(g, { kind: 'vuur', x: e.x, z: e.z, y: f, r: 1.7, time: 2.6, dmg: m.dmg * 0.4, level: m.level, name: 'heet water' });
    } });
    g.tip('kraanvogel', 'Een kraanvogel. Gaat de knop op zijn kop draaien, stap dan uit de streep. Het water is heet.');
    return true;
  },
};
