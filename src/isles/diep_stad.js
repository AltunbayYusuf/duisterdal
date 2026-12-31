// Wat je in het Verdronken Rijk kunt aanraken en meemaken: klokken luiden, aan de badstop trekken, en met lijn 12 mee.
import { pick, rand } from '../core/util.js';
import { hurl } from '../game/clouds.js';
import { onEvent } from '../game/quests.js';

const { abs, hypot } = Math, FOAM = ['#ffffff', '#c8f4ff', '#8fd8e8'], YELLOW = '#ffe89a';
const LATER = ['Twintig minuten later...', 'Eenentwintig minuten later...', 'Een kwartier later. Het voelde langer.', 'Hij had er allang moeten zijn. En kijk, daar is hij.'];
const OMROEP = [
  'Wij wijzen u erop dat het verboden is om te eten in de bus. De bus mag het wel.', 'Door een school vissen op het spoor hebben wij twee minuten vertraging.', 'Gelieve uw natte paraplu buiten te laten. Uw droge ook.',
  'Links ziet u de zee. Rechts ook.', 'Staat er iemand op mijn spuitgat? Dank u.', 'Wie een grijze handschoen verloren heeft: de krab heeft hem. Hij staat hem goed.', 'Volgende maand rijden wij niet. Dan ga ik naar het zuiden.',
];
const bubbles = (g, x, y, z, n = 24, o = {}) => g.particles.burst(x, y, z, { n, color: FOAM, speed: 2, up: 3, size: 0.16, life: 1.3, gravity: -1.2, glow: 1.2, spread: 0.7, ...o });

export const USE = {
  /** Een van de drie klokken van de kerk. */
  klok(g, o) {
    const { bell } = o, { p, world } = g, goal = p.quests.active.dp3;
    if (bell.swing > 0.6) return;
    bell.swing = 1;
    bell.at = g.t;
    g.sound(`beier${bell.i}`, o);
    g.fx.ring(o.x, o.y + 1.6, o.z, 7, { color: '#ffe8a0', time: 1.1 });
    bubbles(g, o.x, o.y + 1.4, o.z, 16);
    if (goal && !(goal[0] >= 3)) {
      const seen = (p.bells ||= []);
      if (!goal[0]) seen.length = 0;
      if (seen.includes(bell.i)) g.popup('Deze klok heb je al geluid', YELLOW); else { seen.push(bell.i); onEvent(g, 'klok'); }
    }
    // Wie ze alle drie binnen een minuut luidt, maakt de hele stad wakker
    if (world.bells.every((b) => b.at > g.t - 60) && !(g.chimed > g.t)) {
      g.chimed = g.t + 240;
      g.setBuff('power', 120, 0.2, 'Klokgelui');
      g.ui.msg('De drie klokken galmen door elkaar. De hele stad trilt ervan: 20% meer schade, twee minuten lang.', YELLOW);
      g.after(1.6, () => g.sound('walvis', { x: g.hero.x, z: g.hero.z }));
    }
  },

  /** De badstop van de zee. */
  stop(g, o) {
    const { world, hero } = g, isle = world.land.pois.find((q) => q.type === 'eilandje'), x = isle.x + 1.5, z = isle.z + 4.6, y = world.floor(x, z, 40);
    if (g.plugAt > g.t || hero.hurl) return;
    g.plugAt = g.t + 4;
    world.plug.userData.pull();
    g.sound('kurk', o);
    g.shake(0.5);
    bubbles(g, o.x, o.y + 1.6, o.z, 60, { speed: 5, up: 7, spread: 2.4 });
    g.tip('stop', 'Plop! De zee loopt een heel klein beetje leeg, en jij gaat mee. In de lucht kun je gewoon rondkijken. Terug naar beneden is zwemmen.');
    g.after(0.45, () => {
      if (!hurl(g, { x, y, z }, { h: 15, time: 3.1, done: () => { g.sound('land'); g.particles.burst(hero.x, hero.y + 0.2, hero.z, { n: 20, color: ['#f0dfae', '#e4d09a'], speed: 3, up: 1.6, size: 0.16, life: 0.7 }); } })) return;
      g.sound('whoosh');
      g.tally('plugged');
      for (let i = 1; i < 6; i++) g.after(i * 0.16, () => bubbles(g, hero.x, hero.y, hero.z, 16));
    });
  },

  /** Wachten op de bus. Hij komt als hij komt, maar jij hoeft er niet bij te zijn. */
  halte(g, o) {
    const { bus } = g.world;
    if (bus.now(g.t).stop?.i === o.stop) return g.popup('Hij staat er al. Stap maar op!', YELLOW);
    g.sound('halte', o);
    g.transition(() => { bus.call(o.stop, g.t); bus.at = undefined; g.p.clock = (g.p.clock + 0.014) % 1; g.ui.msg(pick(LATER), YELLOW); }, 0.6);
  },
};

/** De dienst van lijn 12: aankomen, vertrekken, en onderweg wat omroepen. */
export function air(g, dt) {
  const { bus } = g.world, { hero } = g;
  if (!bus) return;
  const now = bus.now(g.t), b = bus.ride.body, D = hypot(hero.x - b.x, hero.z - b.z), aboard = !hero.dead && D < 2.7 && abs(hero.y - b.top) < 0.6, spot = { x: b.x, z: b.z };
  if (aboard) bus.onT = g.t;
  const on = g.t - (bus.onT ?? -9) < 2; // een sprongetje telt niet als uitstappen
  if (!on) bus.from = undefined;
  if (now.stop !== bus.at) {
    const first = bus.at === undefined;
    bus.at = now.stop;
    if (first) return;
    if (now.stop) {
      if (D < 46) g.sound('halte', spot);
      if (on && bus.from !== undefined && bus.from !== now.stop.i) {
        g.ui.msg(now.stop.name.startsWith('Halte') ? `${now.stop.name}. Uitstappen aan de linkerkant.` : `Halte ${now.stop.name}.`, YELLOW);
        if (now.stop.name === 'De Markt') onEvent(g, 'lijn');
        g.tally('bussed');
      }
    } else {
      if (D < 46) { g.sound('walvis', spot); bubbles(g, b.x, b.top + 0.6, b.z, 26, { spread: 1.8 }); }
      if (on) { bus.from = now.last.i; bus.say = rand(5, 8); g.ui.msg(`Volgende halte: ${now.next.name}.`, YELLOW); g.tip('lijn12', 'Je rijdt mee met lijn 12. Blijf op het dek staan, dan neemt hij je mee. Uitstappen mag overal, je bent tenslotte onder water.'); }
    }
  }
  if (on && !now.stop && (bus.say -= dt) < 0) { bus.say = rand(12, 18); bus.line = ((bus.line ?? -1) + 1) % OMROEP.length; g.ui.msg(`Omroep: "${OMROEP[bus.line]}"`, '#c8f4ff'); }
}
