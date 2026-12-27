// Bouwen aan het dorp: betalen in delen, de feestelijke opening, de belasting, de zegen van Broeder Anselm en het raadsel van Juf Roza.
import * as R from './rules.js';
import * as V from './village.js';
import { BLESSINGS, DAY, PARTS, PROJECTS, RANKS, TAX_DAYS } from '../data/village.js';
import { pay } from './town.js';
import { checkReady } from './quests.js';
import { reveal } from './fog.js';
import { ZONES } from '../data/zones.js';
import { fmt, pick, rand } from '../core/util.js';

/** Betaalt het volgende deel van een bouwwerk. Geeft terug hoeveel delen er nu staan, of 0 als het niet lukte. */
export function invest(g, id) {
  const { p } = g, price = V.partPrice(id), was = V.rank(p), first = !V.count(p);
  if (!V.canPay(p, id) || !pay(g, price)) return 0;
  const n = (p.village.paid[id] = V.parts(p, id) + 1), { name, color } = PROJECTS[id];
  g.tally('village', price);
  g.sound('buy');
  if (n === PARTS) p.village.last = id;
  if (n < PARTS) {
    g.main.village.set(p);
    g.folk.set();
    stepAside(g, id);
    g.after(0.3, () => g.sound('crate'));
    g.after(0.7, () => g.sound('anvil'));
    g.ui.msg(n === 1 ? `${name}: de bouw begint!` : `${name}: deel ${n} van ${PARTS} staat er.`, color);
  } else {
    if (first) p.village.tax = p.time;
    open(g, id, V.rank(p) > was);
  }
  checkReady(g);
  g.changed();
  return n;
}

/** Staat er ineens een muur waar jij staat, dan zet je een stap opzij. */
function stepAside(g, id) {
  const { me, main } = g, at = main.village.view(id);
  if (!main.space.free(me.x, me.z, 0.4, me.y)) g.put(at.x, at.z, at.yaw);
}

/** Het bouwwerk is klaar: iedereen komt kijken. */
function open(g, id, grown) {
  const { name, color, gives } = PROJECTS[id];
  g.transition(() => {
    const at = g.main.village.view(id);
    g.main.village.set(g.p);
    g.seat();
    if (g.me.horse) g.dismount();
    g.put(at.x, at.z, at.yaw);
    g.folk.gather(at);
    g.after(0.6, () => {
      g.sound('victory');
      g.ui.banner(`${name} is klaar!`, gives, color);
      // Achter het gebouw, laag genoeg om te zien zonder omhoog te kijken
      for (let i = 0; i < 9; i++) g.after(0.2 + i * 0.6, () => { const a = at.yaw + Math.PI + rand(-0.5, 0.5), r = rand(24, 30); firework(g, at.x + Math.sin(a) * r, at.z + Math.cos(a) * r, g.me.y + rand(9, 15)); });
    });
    if (grown) g.after(6.4, () => { g.sound('questdone'); g.ui.banner(`Duisterdal is nu ${V.rankTitle(g.p)}`, RANKS[V.rank(g.p)].text, '#ffe08a'); });
  });
}

const COLORS = [['#ff5a6a', '#ffb0a0'], ['#ffd23e', '#fff0b0'], ['#7ae86a', '#d0ffc0'], ['#5fb8ff', '#d0ecff'], ['#c56bff', '#f0d0ff'], ['#ff9a3e', '#ffe0a0']];
/** Eén vuurpijl boven (x, z). */
export function firework(g, x, z, y = g.world.floor(x, z, 3) + rand(13, 20)) {
  const color = pick(COLORS);
  g.sound('vuurpijl', { x, z });
  g.particles.burst(x, y, z, { n: 64, color, speed: 8, up: 1, size: 0.32, life: 1.6, gravity: 2.4, glow: 3, spread: 0.2 });
  g.particles.burst(x, y, z, { n: 20, color: ['#ffffff'], speed: 2.8, up: 0.5, size: 0.2, life: 0.8, gravity: 1, glow: 3, spread: 0.2 });
}

// ---------- Belasting ----------
export function collect(g) {
  const { p } = g, n = V.taxNow(p);
  if (n < 1) { g.sound('locked'); g.ui.msg(V.count(p) ? 'De kas is nog leeg. Kom straks terug.' : 'De kas is leeg. Laat eerst iets bouwen in het dorp.', '#c9c9c9'); return 0; }
  p.gold += n;
  p.village.tax = p.time;
  g.tally('gold', n);
  g.tally('tax', n);
  g.sound('chest');
  g.sound('coin');
  g.ui.msg(`${fmt(n)} goud belasting. De kas bewaart hoogstens ${TAX_DAYS * (DAY / 60)} minuten aan belasting.`, '#ffcf3e');
  g.changed();
  return n;
}

// ---------- Kapel ----------
export function bless(g, id) {
  const { p, me } = g, b = BLESSINGS[id];
  if (!V.built(p, 'kapel') || !b) return;
  p.bless = V.blessing(p, id);
  g.tally('blessings');
  g.sound('shrine');
  g.fx.ring(me.x, me.y + 0.1, me.z, 3, { color: b.color, time: 0.9, size: 0.3 });
  g.particles.burst(me.x, me.y + 0.6, me.z, { n: 40, color: [b.color, '#ffffff'], speed: 2, up: 4, size: 0.1, life: 1.3, gravity: -0.5, glow: 2.4, spread: 0.8 });
  g.ui.msg(`${b.name}: ${b.text}, ${DAY / 60} minuten lang.`, b.color);
  g.changed();
}

// ---------- Bibliotheek ----------
/** Geeft { ok, xp, essence } of { ok: false, right }. */
export function answer(g, text) {
  const { p } = g;
  if (!V.built(p, 'school') || !V.quizReady(p)) return null;
  const { right } = V.question(p), ok = text === right;
  p.village.quiz = p.time + DAY;
  p.village.asked++;
  if (!ok) { g.sound('nope'); g.changed(); return { ok, right }; }
  const r = V.quizReward(p.level), xp = Math.round(r.xp * R.xpWorth(p.level));
  p.essence += r.essence;
  g.gainXp(xp);
  g.tally('quiz');
  g.sound('questdone');
  g.changed();
  return { ok, right, xp, essence: r.essence };
}

// ---------- Uitkijktoren ----------
/** De verrekijker vult een groot stuk van de kaart in en zet een vlaggetje bij iets dat je nog niet had. */
export function scope(g) {
  const { p, me, world } = g, n = reveal(p, me.x, me.z, 9.2, world.land);
  const left = world.interact.filter((o) => (o.kind === 'rune' && !p.runes.includes(o.id)) || (o.kind === 'chest' && !g.chestOpen(o)) || (o.kind === 'wind' && !p.routes[o.id])).filter((o) => p.level >= ZONES[world.zoneAt(o.x, o.z)].levels[0] - 1);
  g.tally('scope');
  g.sound('reel');
  const o = left.length ? pick(left) : null;
  if (o) p.flag = { x: Math.round(o.x), z: Math.round(o.z) };
  const what = o && { rune: 'een runensteen', chest: 'een schatkist', wind: 'een vliegroute' }[o.kind];
  g.ui.msg(o ? `Je ziet ${what} in ${ZONES[world.zoneAt(o.x, o.z)].name}. Er staat een vlaggetje op je kaart (M).` : 'Wat een uitzicht! Je kunt het hele eiland zien.', '#ffe08a');
  if (n) g.after(1.2, () => g.ui.msg(`Je kaart is aangevuld met ${n} ${n > 1 ? 'nieuwe stukken' : 'nieuw stuk'}.`, '#9be88a'));
  g.changed();
}

// ---------- Elke tel ----------
/** De klok om acht uur, en vuurwerk in de vroege nacht zodra je standbeeld er staat. */
export function updateTown(g, dt) {
  const { p, me } = g, hour = Math.floor(p.clock * 24), was = g.hour;
  g.hour = hour;
  if (Math.hypot(me.x, me.z) > 110) return;
  if (was !== undefined && was !== hour && hour % 12 === 8 && V.built(p, 'kapel')) for (let i = 0; i < 4; i++) g.after(i * 1.7, () => g.sound('klok', { x: -19, z: -19.7 }));
  if (V.built(p, 'beeld') && p.clock > 0.79 && p.clock < 0.93 && (g.rocket = (g.rocket ?? 2) - dt) <= 0) { g.rocket = rand(1.6, 5); firework(g, rand(-20, 20), rand(-24, 14), rand(19, 32)); }
}
/** Wat er op het kistje van de kas staat, en een tip als je iets kunt laten bouwen. */
export function slowTown(g) {
  const { p, main } = g, { tax } = main.village, n = V.taxNow(p);
  if (tax && V.count(p)) tax.label = n ? `Haal ${fmt(n)} goud belasting op` : 'De kas is leeg';
  if (g.safe && Math.hypot(g.me.x, g.me.z) < 40 && p.level >= 5 && !Object.keys(p.village.paid).length && p.gold >= V.partPrice('tuin')) g.tip('dorp', 'Burgemeester Alva wil het dorp laten groeien. Met jouw goud komen er gebouwen, nieuwe bewoners en vaste voordelen bij. Praat met Alva of kijk naar de blauwe bouwtekeningen.');
}
