// Vreemde gewoontes van de bewoners van Het Einde. Elke gewoonte is een functie (g, m, dt) die true geeft als hij deze tel
// niets anders mag doen. game/quirks.js loopt ze langs.
import { T } from '../gfx/textures.js';
import { letters } from '../gfx/letters.js';
import { angleTo, clamp, dist, rand } from '../core/util.js';
import { hurtPlayer } from '../game/combat.js';
import { PEN_COLOR } from '../game/kleur.js';
import { turn, walk } from '../game/mobs.js';
import { danger, fire, inside } from '../game/shots.js';
import { landing } from '../game/steps.js';
import { fall } from './wolk_mobs.js';

const { abs, cos, min, sin } = Math, INK = '#1c1a2c', SNIPS = ['#fffaf0', '#efe6d2', '#e8303a', '#2f6ae8'], STEEL = ['#ffffff', '#c8d4e0'];
const near = (g, m, r) => dist(m, g.me) < r && abs(g.me.y - m.base) < 3 && !g.me.dead;
const busy = (g, m) => m.slack > g.t || m.beam > g.t;
const snips = (g, m, n = 16, color = SNIPS) => g.particles.burst(m.x, m.base + 0.8, m.z, { n, color, speed: 4, up: 3, size: 0.13, life: 0.8 });
/** Drukfouten van een zetduivel. */
const TYPOS = ['hij wordt', 'hij word', 'groeten uit', 'groten uit', 'zwaard', 'zwart', 'draak', 'dark', 'goud', 'fout'];

export const QUIRKS = {
  /** Halverwege vouwt een propje zich open. Dan dwarrelt het, en is het zo dun als papier. */
  ontvouw(g, m, dt) {
    const { rig } = m, open = m.slack > g.t;
    rig.flat = clamp(rig.flat + (open ? dt * 5 : -dt * 4), 0, 1);
    if (open) { m.move = 0; m.atk = null; return true; }
    if (m.open || m.hp > m.maxHp * 0.5) return false;
    m.open = true;
    m.slack = g.t + 2.4;
    Object.assign(m, { act: null, charge: 0, atk: null });
    g.sound('prop', m);
    snips(g, m);
    g.tip('propje', 'Een propje vouwt zich open als het veel klappen kreeg. Zolang het plat is, doet het niets, en komt alles anderhalf keer zo hard aan.');
    return true;
  },

  /** Een schaar zet zijn bladen wijd open. Knipt hij je, dan zijn je tijdelijke bonussen nog maar half zo lang. */
  knip(g, m, dt) {
    const { rig } = m;
    rig.open = clamp(rig.open + (m.beam > g.t ? dt * 2 : -dt * 12), 0, 1);
    if (busy(g, m)) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 5.6)) return false;
    const a = angleTo(m, g.me), P = (d) => ({ x: m.x + sin(a) * d, z: m.z + cos(a) * d });
    m.cd.alt = m.ai.knip * rand(0.9, 1.25);
    m.beam = g.t + 0.95;
    m.yaw = a;
    g.sound('metal', m);
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len: 6.4, w: 1.9, angle: a, time: 0.92, dmg: 0, level: 1, color: '#e8303a', from: m, cancel: () => m.dead, fx: (e) => {
      const { me } = g, q = P(3.4);
      m.slack = g.t + 1;
      g.sound('knip', m);
      g.particles.burst(q.x, m.base + 1, q.z, { n: 14, color: STEEL, speed: 5, up: 1, size: 0.1, life: 0.4, glow: 1.6 });
      if (me.dead || abs(me.y - e.y) > 2.4 || !inside(e, me.x, me.z) || hurtPlayer(g, m.dmg * 1.3, m.level, { from: m, kind: 'area' }) === 'ontweken' || me.merc) return;
      const b = Object.values(g.buff).filter((v) => v.until > g.t);
      for (const v of b) v.until = g.t + (v.until - g.t) / 2;
      if (b.length) g.popup('Knip! Je bonus is half zo lang', '#ff9aa8');
    } });
    g.tip('schaar', 'Een schaar met gympen aan. Gaan zijn bladen wijd open, stap dan opzij. Een knip halveert je tijdelijke bonussen, zoals die van eten en koffie.');
    return true;
  },

  /** Een punaise springt omhoog en komt op zijn punt neer. Daarna zit hij vast. */
  prik(g, m, dt) {
    const { rig } = m, b = m.sprong;
    rig.stuck = m.slack > g.t && m.vast ? 1 : 0;
    if (m.slack > g.t) { m.move = 0; return true; }
    m.vast = false;
    if (b) {
      b.t += dt;
      const k = min(1, b.t / b.time);
      if (!b.to && k > 0.55) { const { me } = g, y = landing(g, me.x, me.z, 0.4, me.y); b.to = y === null || dist(m, me) > 9 ? { x: m.x, z: m.z } : { x: me.x, z: me.z }; b.x = m.x; b.z = m.z; danger(g, { shape: 'circle', ...b.to, y: m.base, r: 1.7, time: b.time - b.t, dmg: m.dmg * 1.35, level: m.level, color: '#ffc81e', from: m, cancel: () => m.dead }); }
      if (b.to) { const q = (k - 0.55) / 0.45, dx = b.x + (b.to.x - b.x) * q - m.x, dz = b.z + (b.to.z - b.z) * q - m.z; g.area.space.move(m, dx, dz, 1.1); }
      m.leap = sin(k * Math.PI) * 4.4;
      m.move = 0;
      if (k < 1) return true;
      Object.assign(m, { leap: 0, sprong: null, slack: g.t + 2.1, vast: true });
      g.sound('metal', m);
      snips(g, m, 10, ['#fffaf0', '#e8dfc8']);
      return true;
    }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 8)) return false;
    m.cd.alt = m.ai.prik * rand(0.9, 1.3);
    m.sprong = { t: 0, time: 1.5 };
    g.sound('whoosh', m);
    g.tip('punaise', 'De punaise springt! Let op de kring op de grond. Is hij geland, dan zit zijn punt vast in het papier, en is hij even weerloos.');
    return true;
  },

  /** Drie nieten achter elkaar. Raakt er een, dan zit je even aan de grond vast. */
  niet(g, m, dt) {
    const { rig } = m, b = m.reeks;
    rig.open = clamp(rig.open + (b ? dt * 3 : -dt * 6), 0, 1);
    if (b) {
      b.t += dt;
      m.move = 0;
      if (b.n < 1) turn(m, angleTo(m, g.me), dt * 5);
      if (b.t < 0.75 + b.n * 0.32) return true;
      const a = m.yaw + (b.n - 1) * 0.16;
      b.n++;
      rig.open = 0.2;
      g.sound('niet', m);
      fire(g, { x: m.x + sin(a) * 1.2, y: m.base + 0.9, z: m.z + cos(a) * 1.2, dir: [sin(a), 0, cos(a)], speed: 13, dmg: m.dmg * 0.75, level: m.level, color: '#dfe8f4', kind: 'bolt', size: 1.2, life: 1.3, hit: 'root', from: m });
      if (b.n > 2) { m.reeks = null; m.slack = g.t + 0.8; }
      return true;
    }
    if (busy(g, m)) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 12) || dist(m, g.me) < 3) return false;
    m.cd.alt = m.ai.niet * rand(0.9, 1.25);
    m.reeks = { t: 0, n: 0 };
    g.sound('metal', m);
    g.tip('nietmachine', 'Een nietmachine schiet drie nieten achter elkaar. Wie geraakt wordt, zit even vastgeniet. Loop dus opzij, en niet achteruit.');
    return true;
  },

  /** Een gummetje veegt de wonden van zijn vrienden weg. Sla je het, dan houdt het op. */
  gumt(g, m, dt) {
    const { rig } = m, b = m.veeg;
    rig.rub = clamp(rig.rub + (b?.on ? dt * 5 : -dt * 5), 0, 1);
    if (b) {
      const f = b.f;
      if (f.dead || (b.t += dt) > 6) { m.veeg = null; return false; }
      if (!b.on) { if (dist(m, f) < 1.4 + f.r + m.r) { b.on = g.t; b.at = g.t; g.sound('krabbel', m); } else { walk(g, m, angleTo(m, f), m.speed * 1.3, dt); return true; } }
      m.move = 0;
      turn(m, angleTo(m, f), dt * 6);
      if (m.struck > b.at + 0.05) { m.veeg = null; m.slack = g.t + 1.6; g.float(m, 'Hé!', '#ff9ab8', 1); return true; }
      if (Math.random() < dt * 20) g.particles.burst(f.x, f.base + f.h * 0.5, f.z, { n: 2, color: ['#ff9ab8', '#ffffff'], speed: 1.4, up: 1, size: 0.12, life: 0.7 });
      if (g.t - b.on < 1.5) return true;
      const heal = min(f.maxHp - f.hp, f.maxHp * 0.3);
      f.hp += heal;
      if (heal > 0) g.float(f, 'uitgegumd', '#ffb0c8', 1);
      g.sound('krabbel', f);
      m.veeg = null;
      return true;
    }
    if (m.slack > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0) return false;
    const f = g.mobs.find((n) => n !== m && !n.dead && !n.boss && n.awake && !n.buried && n.hp < n.maxHp * 0.65 && dist(n, m) < 11 && abs(n.base - m.base) < 1.6);
    if (!f) return false;
    m.cd.alt = m.ai.gumt * rand(0.9, 1.2);
    m.veeg = { f, t: 0, on: 0, at: 0 };
    g.tip('gummetje', 'Een gummetje veegt de wonden van een ander weg! Geef het zelf een klap, dan schrikt het en stopt het ermee.');
    return true;
  },

  /** Een kladversie tekent zichzelf over: lang en dun, breed en sterk, of klein en vol stekels. */
  overteken(g, m) {
    const { rig } = m, form = (m.vorm ??= Math.floor(rand(0, 2.99))), S = (m.schets ||= { speed: m.speed, dmg: m.dmg, range: m.range });
    rig.form = form;
    if (busy(g, m)) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 14)) return false;
    m.cd.alt = m.ai.overteken * rand(0.9, 1.3);
    m.vorm = (form + 1 + Math.floor(rand(0, 1.99))) % 3;
    const [v, d, r] = [[1, 0.95, 1.5], [0.7, 1.4, 1], [1.5, 0.8, 0.9]][m.vorm];
    Object.assign(m, { speed: S.speed * v, dmg: S.dmg * d, range: S.range * r, beam: g.t + 0.5 });
    g.sound('krabbel', m);
    g.particles.burst(m.x, m.base + 1, m.z, { n: 22, color: [INK, '#4a4660', '#fffaf0'], speed: 3, up: 1.6, size: 0.12, life: 0.6, gravity: 0 });
    g.tip('kladversie', 'Iemand tekent hem telkens over. Lang en dun komt hij ver, breed slaat hij hard, en met stekels is hij snel. Kijk dus even wat er voor je staat.');
    return true;
  },

  /** Een vliegtuigje duikt recht door je heen, en blijft daarna met zijn neus in het papier steken. */
  duikvlucht(g, m, dt) {
    const { rig } = m, b = m.duik;
    rig.stuck = m.slack > g.t && m.neus ? 1 : 0;
    if (m.slack > g.t) { m.move = 0; m.over = false; return true; }
    m.over = true;
    m.neus = false;
    if (b) {
      b.t += dt;
      m.move = 0;
      if (b.t < 0.85) return true;
      const v = (b.L / 0.4) * dt;
      if (b.t < 1.25 && g.area.space.move(m, sin(b.a) * v, cos(b.a) * v, 0.6)) return true;
      Object.assign(m, { duik: null, slack: g.t + 1.7, neus: true });
      g.sound('prop', m);
      snips(g, m, 8);
      return true;
    }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 11) || dist(m, g.me) < 2.5) return false;
    const a = angleTo(m, g.me), L = min(12, dist(m, g.me) + 3);
    m.cd.alt = m.ai.duikvlucht * rand(0.9, 1.3);
    m.duik = { t: 0, a, L };
    m.yaw = a;
    g.sound('whoosh', m);
    danger(g, { shape: 'line', x: m.x, z: m.z, y: g.me.y, len: L, w: 1.4, angle: a, time: 0.95, dmg: m.dmg * 1.2, level: m.level, color: '#e8303a', from: m, cancel: () => m.dead });
    g.tip('vliegtuigje', 'Het duikt langs de rode streep. Daarna zit het met zijn neus in het papier, en kan het nergens meer heen.');
    return true;
  },

  /** Een passer zet zijn naald neer en trekt een cirkel. Vlak bij hem sta je veilig, en ver weg ook. */
  cirkel(g, m, dt) {
    const { rig } = m, on = m.beam > g.t;
    rig.wide = clamp(rig.wide + (on ? dt * 2.4 : -dt * 3), 0, 1);
    if (on) { rig.spin += dt * (4 + rig.wide * 12); m.move = 0; return true; }
    rig.spin = 0;
    if (m.slack > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 6.5)) return false;
    m.cd.alt = m.ai.cirkel * rand(0.9, 1.25);
    m.beam = g.t + 1.25;
    g.sound('krabbel', m);
    danger(g, { shape: 'ring', x: m.x, z: m.z, y: m.base, r0: 2.3, r: 5, time: 1.2, dmg: m.dmg * 1.25, level: m.level, color: '#5ab848', from: m, cancel: () => m.dead, fx: () => { m.slack = g.t + 1.5; g.sound('potlood', m); g.fx.ring(m.x, m.base + 0.1, m.z, 5, { color: PEN_COLOR[2], time: 0.3 }); } });
    g.tip('passer', 'Een passer trekt een cirkel om zich heen. Ga vlak bij zijn naald staan, daar komt het potlood niet. Daarna is hij duizelig.');
    return true;
  },

  /** Een zetduivel laat een woord uit de lucht vallen, letter voor letter. */
  drukfout(g, m) {
    if (m.beam > g.t) { m.move = 0; return true; }
    if (m.atk || m.cd.alt > 0 || !near(g, m, 13)) return false;
    const { me } = g, word = 'FOUT', a = angleTo(m, me) + Math.PI / 2, once = {};
    m.cd.alt = m.ai.drukfout * rand(0.9, 1.25);
    m.beam = g.t + 0.7;
    g.sound('cackle', m);
    [...word].forEach((ch, i) => {
      const d = (i - 1.5) * 2.1, x = me.x + sin(a) * d, z = me.z + cos(a) * d, y = landing(g, x, z, 0.2, me.y);
      if (y === null) return;
      const time = 1.15 + i * 0.18;
      danger(g, { shape: 'circle', x, z, y, r: 1.15, time, dmg: m.dmg * 1.1, level: m.level, once, color: '#e8404a', from: m, name: 'een drukfout', cancel: () => m.dead, fx: () => { g.sound('stempel', { x, z }); g.particles.burst(x, y + 0.2, z, { n: 8, color: [INK, '#e8404a'], speed: 3, up: 2, size: 0.14, life: 0.5 }); } });
      fall(g, letters(ch, { size: 1.7, depth: 0.7, color: i % 2 ? INK : '#d8303a', lying: true, tex: T.PLAIN }), x, y, z, time, { still: true });
    });
    if (Math.random() < 0.3) { const q = Math.floor(rand(0, 4.99)) * 2; g.float(m, `${TYPOS[q]}, ${TYPOS[q + 1]}`, '#ff9a9a', 0.9); }
    g.tip('zetduivel', 'Een zetduivel laat letters vallen. Ze staan op een rij, dus loop naar voren of naar achteren, en niet opzij.');
    return true;
  },
};

