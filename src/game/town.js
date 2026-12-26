// Diensten in het dorp en de kampen: winkel, smid, betoveraar, herberg, stal, leermeester en opslag.
import * as R from './rules.js';
import { ZONES } from '../data/zones.js';
import { NPCS } from '../data/quests.js';
import { RARITY_ORDER } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import { HOME_PRICE, REST, ROOMS } from '../data/home.js';
import { checkReady, onEvent } from './quests.js';
import { fmt } from '../core/util.js';

/** Betaal goud en eventueel essentie; false als het niet kan. */
export function pay(g, gold, essence = 0) {
  const { p } = g;
  if (p.gold < gold || p.essence < essence) { g.sound('nope'); g.ui.msg(p.gold < gold ? 'Je hebt niet genoeg goud.' : 'Je hebt niet genoeg essentie.', '#ff8a6a'); return false; }
  p.gold -= gold;
  p.essence -= essence;
  return true;
}

// ---------- Winkel ----------
export function shopStock(g, npc) {
  const { p } = g, zone = NPCS[npc].zone, level = Math.max(p.level, zone ? ZONES[zone].levels[0] : 1), s = g.shops[npc];
  if (s && g.t - s.at < 540 && Math.abs(s.level - level) < 2) return s.items;
  const items = [];
  for (let i = 0; i < 8; i++) items.push(R.makeItem(Math.max(1, level + (i % 3) - 1), R.rollRarity('shop', zone ? 25 : 0), { cls: p.cls, ...(i < 2 ? { type: 'weapon', kind: CLASSES[p.cls].affinity[i % CLASSES[p.cls].affinity.length] } : {}) }));
  g.shops[npc] = { at: g.t, level, items };
  return items;
}
export function buy(g, npc, id) {
  const list = shopStock(g, npc), i = list.findIndex((x) => x.id === id);
  if (i < 0) return;
  if (R.bagFull(g.p)) return g.ui.msg('Je tas is vol.', '#ff8a6a');
  if (!pay(g, R.buyPrice(list[i]))) return;
  g.give(list.splice(i, 1)[0]);
  g.sound('buy');
  g.changed();
}
export function buyPotion(g, kind, n = 1) {
  if (!pay(g, R.potionPrice(g.p.level) * n)) return;
  g.p.potions[kind] += n;
  g.sound('buy');
  g.changed();
}
const take = (p, id) => { const i = p.bag.findIndex((x) => x.id === id); return i < 0 ? null : p.bag.splice(i, 1)[0]; };
export function sell(g, id) {
  const item = take(g.p, id);
  if (!item) return;
  earn(g, R.cash(g.p, R.sellPrice(item)));
  remember(g, item);
  g.sound('coin');
  g.changed();
}
/** Goud uit de verkoop telt mee voor je prestaties. */
export function earn(g, gold) {
  g.p.gold += gold;
  g.tally('gold', gold);
  g.tally('sold', gold);
}
/** Wat je net verkocht hebt, kun je nog terugkopen: gear, of { spoil, n, id } voor buit. */
export function remember(g, what) {
  const old = what.spoil && g.sold.find((x) => x.spoil === what.spoil);
  if (old) { old.n += what.n; return; }
  g.sold.unshift(what);
  g.sold.length = Math.min(g.sold.length, 16);
}
export function buyBack(g, id) {
  const i = g.sold.findIndex((x) => x.id === id);
  if (i < 0 || g.sold[i].spoil) return;
  if (R.bagFull(g.p)) return g.ui.msg('Je tas is vol.', '#ff8a6a');
  if (!pay(g, R.uncash(g.p, R.sellPrice(g.sold[i])))) return;
  g.p.bag.push(g.sold.splice(i, 1)[0]);
  g.sound('buy');
  g.changed();
}
/** Spul dat je niet mist: niet op slot, geen verbetering en hoogstens zo zeldzaam. */
export const junk = (p, upTo = 'ongewoon') => p.bag.filter((i) => !i.lock && !i.unique && !i.set && RARITY_ORDER.indexOf(i.rarity) <= RARITY_ORDER.indexOf(upTo) && !R.isUpgrade(p, i));
export function sellJunk(g, upTo) {
  const list = junk(g.p, upTo);
  if (!list.length) return;
  let sum = 0;
  for (const i of list) { sum += R.cash(g.p, R.sellPrice(i)); take(g.p, i.id); remember(g, i); }
  earn(g, sum);
  g.ui.msg(`${list.length} ${list.length > 1 ? 'voorwerpen' : 'voorwerp'} verkocht voor ${fmt(sum)} goud.`, '#ffcf3e');
  g.sound('coin');
  g.changed();
}

// ---------- Smid ----------
const find = (p, id) => p.bag.find((i) => i.id === id) || Object.values(p.gear).find((i) => i?.id === id);
export function upgrade(g, id) {
  const item = find(g.p, id);
  if (!item || item.plus >= R.MAX_PLUS) return;
  const c = R.upgradePrice(item, g.p);
  if (!pay(g, c.gold, c.essence)) return;
  item.plus++;
  if (item.plus === R.MAX_PLUS) g.tally('maxplus');
  g.sound('anvil');
  onEvent(g, 'upgrade');
  g.changed();
}
export function salvage(g, id) {
  const item = take(g.p, id);
  if (!item) return;
  g.p.essence += R.salvageValue(item);
  g.sound('salvage');
  g.changed();
}
export function salvageJunk(g, upTo) {
  const list = junk(g.p, upTo);
  if (!list.length) return;
  let sum = 0;
  for (const i of list) { sum += R.salvageValue(i); take(g.p, i.id); }
  g.p.essence += sum;
  g.ui.msg(`${list.length} voorwerpen afgebroken: ${sum} essentie.`, '#7affe0');
  g.sound('salvage');
  g.changed();
}

// ---------- Betoveraar ----------
export function enchant(g, id) {
  const item = find(g.p, id);
  if (!item) return;
  const c = R.enchantPrice(item);
  if (!pay(g, c.gold, c.essence)) return;
  R.enchant(item);
  g.sound('enchant');
  g.changed();
}

// ---------- Herberg ----------
const FOOD_TIME = 900;
export const MEALS = {
  stoofpot: { name: 'Stoofpot', text: (L) => `+${4 + Math.round(L * 0.6)} vitaliteit`, bonus: (L) => ({ vit: 4 + Math.round(L * 0.6) }) },
  gebraad: { name: 'Everzwijn van het spit', text: () => '+8% schade', bonus: () => ({ dmgPct: 8 }) },
  pannenkoek: { name: 'Stapel pannenkoeken', text: () => '+12% XP', bonus: () => ({ xp: 12 }) },
  soep: { name: 'Pittige uiensoep', text: () => '+6% kritieke kans', bonus: () => ({ crit: 6 }) },
  thee: { name: 'Kruidenthee', text: () => '+40% manaherstel', bonus: () => ({ manaPct: 40 }) },
  taart: { name: 'Geluksklavertaart', text: () => '+25% betere buit, +25% goud', bonus: () => ({ magic: 25, gold: 25 }) },
};
export const mealPrice = (level) => 15 + level * 6;
export function eat(g, id) {
  const { p } = g;
  if (!pay(g, mealPrice(p.level))) return;
  p.food = { id, name: MEALS[id].name, bonus: MEALS[id].bonus(p.level), until: p.time + FOOD_TIME };
  g.sound('eat');
  g.ui.msg(`${MEALS[id].name}: ${MEALS[id].text(p.level)}, een kwartier lang.`, '#ffcf8a');
  g.changed();
}
export function sleep(g, clock) {
  g.transition(() => { g.p.clock = clock; g.me.hp = g.d.maxHp; g.me.mana = g.d.maxMana; g.weather = { kind: 'helder', left: 200 }; });
  g.ui.msg(clock < 0.5 ? 'Je wordt uitgerust wakker.' : 'Je slaapt tot het donker is.', '#bcd4ff');
}

// ---------- Jouw huis ----------
export function buyHouse(g) {
  const { p } = g;
  if (p.house || !pay(g, HOME_PRICE)) return false;
  p.house = { items: {} };
  g.world.home.set(p);
  g.sound('victory');
  g.ui.banner('Welkom thuis!', 'De deur is open. Aan de tafel kun je je huis inrichten.', '#ffcf8a');
  checkReady(g);
  g.changed();
  return true;
}
export function buyRoom(g, id) {
  const { p } = g;
  if (!p.house || p.house.items[id] || !pay(g, ROOMS[id].price)) return;
  p.house.items[id] = 1;
  g.world.home.set(p);
  g.sound('crate');
  g.after(0.25, () => g.sound('buy'));
  g.ui.msg(`${ROOMS[id].name} staat er!`, '#ffcf8a');
  checkReady(g);
  g.changed();
}
/** Slapen in je eigen bed maakt je uitgerust. */
export function sleepHome(g, clock) {
  const { p } = g, fire = p.house?.items.haard, time = fire ? REST.fireTime : REST.time;
  sleep(g, clock);
  p.rest = { until: p.time + time, time, xp: fire ? REST.fireXp : REST.xp };
  g.ui.msg(`Uitgerust: ${p.rest.xp}% meer XP, ${time / 60} minuten lang.`, '#bcd4ff');
  g.changed();
}

// ---------- Stal ----------
export const HORSES = { '#8a5a34': 'Bruin', '#e8e0d4': 'Schimmel', '#2a2224': 'Zwart', '#c98f4a': 'Palomino', '#6a4aa8': 'Nachtmerrie', '#ff7a2e': 'Vuurros' };
export const horsePrice = (color) => ({ '#8a5a34': 400, '#e8e0d4': 900, '#2a2224': 900, '#c98f4a': 900, '#6a4aa8': 6000, '#ff7a2e': 9000 })[color];
export function buyHorse(g, color) {
  if (g.p.horse === color || !pay(g, horsePrice(color))) return;
  g.p.horse = color;
  g.sound('neigh');
  g.ui.msg('Druk buiten op H om op te stappen.', '#ffcf8a');
  g.changed();
}

// ---------- Leermeester ----------
export function respec(g, cls = g.p.cls) {
  const { p } = g, change = cls !== p.cls, price = R.respecPrice(p.level) * (change ? 2 : 1);
  if (!pay(g, price)) return false;
  R.respec(p, cls);
  g.cds.fill(0);
  g.sound('level');
  g.changed();
  return true;
}

// ---------- Opslag ----------
export function store(g, id) {
  const { p } = g;
  if (p.stash.length >= R.STASH_SIZE) return g.ui.msg('Je opslagkist is vol.', '#ff8a6a');
  const i = take(p, id);
  if (i) { p.stash.push(i); g.sound('bag'); g.changed(); }
}
export function fetch(g, id) {
  const { p } = g, i = p.stash.findIndex((x) => x.id === id);
  if (i < 0) return;
  if (R.bagFull(p)) return g.ui.msg('Je tas is vol.', '#ff8a6a');
  p.bag.push(p.stash.splice(i, 1)[0]);
  g.sound('bag');
  g.changed();
}
