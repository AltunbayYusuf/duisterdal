// Geheimen in de kerkers: muren met barsten, raadsels en de bladzijden van een oud dagboek.
import * as R from './rules.js';
import { RIDDLES, nextRiddle } from './riddles.js';
import { checkReady, onEvent } from './quests.js';
import { hurtPlayer } from './combat.js';
import { PAGES } from '../data/pages.js';
import { STORY, WORLD } from '../data/zones.js';
import { clamp, dist, rand } from '../core/util.js';

/** Wat er in een kerker verstopt zit: altijd een raadsel en een geheime kamer, in de Afgrond maar af en toe. */
export function hidden(p, zone, { abyss = 0, hard = 0 } = {}, rng = Math.random) {
  const rank = clamp(abyss ? Math.floor(abyss / 4) : WORLD.indexOf(zone) + hard, 0, 6), luck = rng();
  if (abyss) return { rank, riddle: luck < 0.35 ? nextRiddle(p, rng) : null, secrets: luck > 0.6 ? 1 : 0 };
  return { rank, riddle: nextRiddle(p, rng), secrets: 1, page: STORY.includes(zone) && !p.pages.includes(zone) };
}

const learn = (g, k) => g.gainXp(Math.round(R.xpWorth(Math.max(1, Math.min(g.p.level, g.area.level))) * k));

/** Een klap tegen een muur met barsten. Drie klappen, en hij is open. */
export function hitWall(g, w) {
  if (w.next > g.t) return;
  w.next = g.t + 0.16; // een draaiende bijl telt niet als tien klappen
  const open = g.dungeon.crack(w);
  g.sound(open ? 'instort' : 'stone', w);
  g.shake(open ? 0.4 : 0.14);
  if (!open) return g.popup(w.hp > 1 ? 'De muur kraakt!' : 'Hij geeft bijna mee!', '#ffe08a');
  g.tally('secrets');
  g.ui.banner('Een geheime kamer!', 'Hier is in jaren niemand geweest', '#ffd86a');
  g.after(0.4, () => g.sound('questdone'));
  learn(g, 0.05);
  onEvent(g, 'secret');
  g.changed();
}

/** Vlak bij een holle muur hoor je gruis vallen, en het stuift een beetje. */
export function senseWall(g, dt) {
  const { me } = g, w = g.dungeon.breakables.find((b) => b.type === 'muur');
  if (!w || (g.wallT = (g.wallT || 0) - dt) > 0) return;
  g.wallT = rand(1.6, 3.4);
  const D = dist(w, me);
  if (D > 11 || Math.abs(w.y - me.y) > 5 || !g.area.space.sees(me.x, me.y + 1.4, me.z, w.x + w.nx * 0.6, w.y + 1.4, w.z + w.nz * 0.6)) return;
  g.sound('gruis', w);
  g.particles.burst(w.x + w.nx * 0.12, w.y + rand(1.2, 2.6), w.z + w.nz * 0.12, { n: 7, color: ['#a8a098', '#c8c0b4'], speed: 0.3, up: 0.1, size: 0.07, life: 1.1, spread: 0.35, floor: w.y + 0.03 });
  if (D < 6) g.tip('barst', 'Hoor je dat gruis? In deze muur zitten barsten, en er schijnt licht doorheen. Sla er eens op.');
}

/** De uitleg van een raadsel, bij binnenkomst en als je de tralies aanraakt. */
export function explain(g, kind) { g.ui.banner(RIDDLES[kind].name, RIDDLES[kind].text, '#8fe8ff'); }

/** Een raadsel is opgelost: de tralies zakken. */
export function solved(g, room) {
  const { p } = g;
  p.riddles[room.kind] = (p.riddles[room.kind] || 0) + 1;
  g.tally('riddles');
  g.ui.banner('Raadsel opgelost!', 'De tralies zakken in de vloer', '#7aff8a');
  g.sound('questdone');
  learn(g, 0.08);
  onEvent(g, 'riddle');
  g.changed();
}
/** Stekels uit een verkeerde tegel: ze doen pijn, maar je gaat er niet van dood. */
export function stab(g, o) {
  const { me } = g, L = g.area.level;
  if (me.hp > 1) hurtPlayer(g, Math.min((6 + L * 4) * 0.7, me.hp * 0.5), L, { kind: 'area', from: { x: o.x + 0.01, z: o.z, name: 'een stekeltegel' } });
}

/** Een bladzijde van het dagboek meenemen en lezen. */
export function readPage(g, o) {
  const { p } = g, { zone } = g.dungeon;
  if (!p.pages.includes(zone)) p.pages.push(zone);
  o.mesh.children[1].visible = false;
  g.dungeon.interact.splice(g.dungeon.interact.indexOf(o), 1);
  g.target = null;
  g.sound('blad');
  g.ui.msg(p.pages.length === Object.keys(PAGES).length ? 'Je hebt alle bladzijden van het dagboek!' : `Bladzijde ${p.pages.length} van ${Object.keys(PAGES).length}. Je leest hem terug in je logboek.`, '#f4e8c8');
  checkReady(g);
  g.changed();
  g.ui.open('blad', zone);
}
