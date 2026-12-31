// Oudejaarsavond en nieuwjaarsdag: boven Duisterdal gaat vuurwerk de lucht in, en soms staat het nieuwe jaar er in blokjes tussen.
// Op alle andere dagen doet dit niets.
import { pick, rand } from '../core/util.js';

const { PI, sin, cos, hypot } = Math;
const KLEUR = [['#ff5a6a', '#ffb0b8'], ['#ffd84a', '#fff2b0'], ['#4ac8ff', '#c8f0ff'], ['#7aff6a', '#d8ffd0'], ['#d07aff', '#f0d0ff'], ['#ff9a3a', '#ffe0b0']];
/** Cijfers van drie bij vijf blokjes: per rij drie bits, van boven naar beneden. */
const CIJFER = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71222', '75757', '75717'];

/** Het jaar dat gevierd wordt, of 0 als er niets te vieren valt. */
export const jaarwisseling = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 16 ? d.getFullYear() + 1 : !d.getMonth() && d.getDate() === 1 ? d.getFullYear() : 0);
/** De blokjes van een jaartal, als [opzij, omhoog, het hoeveelste cijfer], met het midden op nul. */
export const blokjes = (year) => [...String(year)].flatMap((c, i) => [...CIJFER[c]].flatMap((row, y) => [0, 1, 2].filter((x) => row & (4 >> x)).map((x) => [i * 4 + x - 7, 2 - y, i])));

const boom = {
  bol: (g, s) => { g.particles.burst(s.x, s.y, s.z, { n: 74, color: s.c, speed: 13, up: 1.2, size: 0.42, life: 1.9, gravity: 3.4, glow: 3 }); },
  palm: (g, s) => { g.particles.burst(s.x, s.y, s.z, { n: 60, color: ['#ffd84a', '#fff0b8', '#ffb03a'], speed: 9, up: 4.5, size: 0.36, life: 2.6, gravity: 5.5, glow: 3 }); },
  ring: (g, s) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; g.particles.burst(s.x, s.y, s.z, { n: 1, color: s.c, speed: 0, up: 1, size: 0.5, life: 1.8, gravity: 2.2, glow: 3, spread: 0, dir: [cos(a) * 15, sin(a) * 1.5, sin(a) * 15] }); } g.particles.burst(s.x, s.y, s.z, { n: 18, color: '#ffffff', speed: 4, up: 1, size: 0.3, life: 1.3, gravity: 2, glow: 3 }); },
  /** Het jaartal, met de voorkant naar wie kijkt. */
  jaar: (g, s) => { const a = Math.atan2(s.x - g.me.x, s.z - g.me.z), rx = -cos(a), rz = sin(a); for (const [u, v, i] of blokjes(s.year)) g.particles.burst(s.x + rx * u * 1.35, s.y + v * 1.35, s.z + rz * u * 1.35, { n: 2, color: KLEUR[[1, 0, 2, 3][i]][0], speed: 0.25, up: 0.1, size: 0.95, life: 3.4, gravity: 0.25, glow: 1.25, spread: 0.08 }); },
};

/** Elke tel, alleen in de echte wereld: pijlen de lucht in laten gaan en laten knallen. `now` is er voor de tests. */
export function vuurwerk(g, dt, now) {
  const f = (g.feest ||= { check: 0, year: 0, next: 1.5, n: 0, list: [] }), { me } = g;
  if ((f.check -= dt) <= 0) {
    const year = jaarwisseling(now), eve = (now || new Date()).getMonth() === 11;
    if (f.year && f.eve && !eve) f.left = 26; // middernacht: alles tegelijk de lucht in
    if (year && (!f.year || f.eve !== eve)) g.ui.banner(eve ? 'Oudejaarsavond' : 'Gelukkig nieuwjaar!', eve ? 'Kijk omhoog, in het dorp steken ze al vuurwerk af' : `Het is ${year}. Er is vuurwerk boven het dorp`, '#ffd84a');
    Object.assign(f, { check: 5, year, eve });
  }
  for (const s of [...f.list]) {
    s.y += s.v * dt;
    g.particles.burst(s.x, s.y, s.z, { n: 2, color: ['#ffe0a0', '#ff9a3a'], speed: 0.7, up: -1.5, size: 0.17, life: 0.6, gravity: 2, glow: 2.6, spread: 0.06 });
    if (s.y < s.top) continue;
    f.list.splice(f.list.indexOf(s), 1);
    boom[s.kind](g, s);
    g.sound('knalvuur', near(me, s));
  }
  if (!f.year || g.dungeon || g.world.land.id !== 'duisterdal' || hypot(me.x, me.z) > 130 || (f.next -= dt) > 0) return;
  // De meeste pijlen gaan de lucht in waar je kijkt; in het donker komen er meer
  const a = Math.random() < 0.7 ? me.yaw + PI + rand(-0.55, 0.55) : rand(0, PI * 2), r = rand(48, 74), x = me.x + sin(a) * r, z = me.z + cos(a) * r, kind = f.n % 8 === 3 ? 'jaar' : pick(['bol', 'bol', 'palm', 'ring']);
  f.list.push({ x, z, y: g.world.terrain.height(x, z) + 1, top: me.y + rand(22, 33) + (kind === 'jaar' ? 2 : 0), v: rand(24, 30), c: pick(KLEUR), kind, year: f.year });
  f.n++;
  g.sound('pijl', near(me, { x, z }));
  f.next = f.left > 0 ? (f.left--, 0.35) : g.night > 0.4 ? rand(1, 2.6) : rand(3, 6);
}
/** Een knal ver weg hoor je toch: het geluid komt van dichterbij, uit dezelfde richting. */
const near = (me, s) => { const l = hypot(s.x - me.x, s.z - me.z) || 1; return { x: me.x + ((s.x - me.x) / l) * 11, z: me.z + ((s.z - me.z) / l) * 11 }; };
