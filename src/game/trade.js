// Handel: buit oprapen en verkopen, er bij de smid gear van laten maken, en de bijzondere waren in de winkel.
import * as R from './rules.js';
import { CLASSES } from '../data/classes.js';
import { RARITY_ORDER, SETS } from '../data/items.js';
import { NPCS } from '../data/quests.js';
import { BAG_PRICES, CRAFTS, ELIXIRS, ELIXIR_POINTS, FEATHER_MAX, SPOILS, spoilValue } from '../data/spoils.js';
import { ZONES } from '../data/zones.js';
import { earn, pay, remember } from './town.js';
import { checkReady, onEvent } from './quests.js';
import { fmt, pick } from '../core/util.js';

// ---------- Buit ----------
export const have = (p, id) => p.spoils[id] || 0;
/** Alles wat je bij je hebt, het kostbaarste eerst. */
export const spoilsOf = (p) => Object.keys(p.spoils).filter((id) => SPOILS[id] && p.spoils[id] > 0).sort((a, b) => RARITY_ORDER.indexOf(SPOILS[b].rare) - RARITY_ORDER.indexOf(SPOILS[a].rare) || spoilValue(b) - spoilValue(a));
export const worth = (p, ids = spoilsOf(p)) => R.cash(p, ids.reduce((s, id) => s + have(p, id) * spoilValue(id), 0));
/** Trofeeën en wat je op slot zet, gaan niet mee als je alles in één keer verkoopt. */
export const loose = (p) => spoilsOf(p).filter((id) => !p.kept[id] && !SPOILS[id].trophy);
const use = (p, id, n) => { p.spoils[id] -= n; if (p.spoils[id] <= 0) delete p.spoils[id]; };

/** Opgeraapt van de grond. */
export function gain(g, id, n = 1) {
  const { p } = g, rank = RARITY_ORDER.indexOf(SPOILS[id].rare), fresh = !p.found[id];
  p.spoils[id] = have(p, id) + n;
  p.found[id] = (p.found[id] || 0) + n;
  g.sound(rank >= 4 ? 'legend' : rank >= 2 ? 'key' : 'bag');
  g.ui.spoil(id, n, fresh);
  g.tip('buit', 'Buit! Verkoop haar aan Handelaar Mira of in een kamp, of laat Smid Bram er gear van maken. Je vindt alles in je tas (I).');
}
/** Verkoopt soorten buit: van elk n stuks, of alles. Geeft het goud. */
function sellKinds(g, ids, n = Infinity) {
  const { p } = g;
  let sum = 0, count = 0;
  for (const id of ids) {
    const k = Math.min(n, have(p, id));
    if (!SPOILS[id] || k <= 0) continue;
    use(p, id, k);
    remember(g, { spoil: id, n: k, id: `buit:${id}` });
    sum += k * spoilValue(id);
    count += k;
  }
  if (!count) return 0;
  sum = R.cash(p, sum);
  earn(g, sum);
  g.sound('coin');
  onEvent(g, 'sell', count);
  g.changed();
  return sum;
}
export const sellSpoil = (g, id, n) => sellKinds(g, [id], n);
/** Verkoopt alle losse buit in één keer. */
export function sellSpoils(g) {
  const sum = sellKinds(g, loose(g.p));
  if (sum) g.ui.msg(`Je buit brengt ${fmt(sum)} goud op.`, '#ffcf3e');
  return sum;
}
export function buyBackSpoil(g, id) {
  const i = g.sold.findIndex((x) => x.id === id && x.spoil), s = g.sold[i];
  if (!s || !pay(g, R.uncash(g.p, s.n * spoilValue(s.spoil)))) return;
  g.sold.splice(i, 1);
  g.p.spoils[s.spoil] = have(g.p, s.spoil) + s.n;
  g.sound('buy');
  g.changed();
}
export const keep = (p, id) => { if (p.kept[id]) delete p.kept[id]; else p.kept[id] = 1; };

// ---------- Smeden van buit ----------
export const canCraft = (p, id) => Object.entries(CRAFTS[id].need).every(([k, n]) => have(p, k) >= n);
/** Recepten verschijnen zodra je level bij hun gebied past, of je daar al iets gevonden hebt. */
export const knownCrafts = (p) => Object.keys(CRAFTS).filter((id) => { const { zone, need } = CRAFTS[id]; return p.level >= ZONES[zone].levels[0] - 1 || Object.keys(need).some((k) => p.found[k] && SPOILS[k].zone === zone); });
export function craft(g, id) {
  const { p } = g;
  if (!canCraft(p, id)) return g.sound('nope');
  if (R.bagFull(p)) return g.ui.msg('Je tas is vol.', '#ff8a6a');
  if (!pay(g, R.craftPrice(id, p))) return;
  const item = R.craftItem(p, id), better = R.isUpgrade(p, item);
  for (const [k, n] of Object.entries(CRAFTS[id].need)) use(p, k, n);
  p.bag.push(item);
  p.crafted[id] = (p.crafted[id] || 0) + 1;
  g.tally('crafted');
  g.sound('anvil');
  g.after(0.7, () => g.sound(RARITY_ORDER.indexOf(item.rarity) >= 4 ? 'legend' : 'reward'));
  g.ui.loot(item, better);
  onEvent(g, 'craft');
  checkReady(g);
  g.changed();
  return item;
}

// ---------- Bijzondere waren ----------
const WARE_TIME = 840; // één dag op het eiland
const round = (v) => Math.round(v / 10) * 10;
export const warePrice = (i) => round(R.sellPrice(i) * ({ zeldzaam: 5, episch: 7, legendarisch: 9 }[i.rarity] || 12));
/** Het beste van vijf, zodat een topstuk ook echt bij je class past. */
const finest = (p, make) => Array.from({ length: 5 }, make).sort((a, b) => R.itemPower(b, p.cls) - R.itemPower(a, p.cls))[0];
/** Drie topstukken per winkel, elke dag andere. Ze blijven liggen als je het spel sluit. */
export function wares(g, npc) {
  const { p } = g, zone = NPCS[npc].zone, now = p.wares[npc];
  if (now && now.until > p.time) return now.items;
  const { cls } = p, level = R.shopLevel(p, zone), set = Object.keys(SETS).find((s) => SETS[s].zone === zone), unique = R.uniqueFor(level, 'legendarisch', { cls, zone });
  const type = pick(['helm', 'armor', 'gloves', 'pants', 'boots', 'cape', 'amulet', 'ring']), kind = pick(CLASSES[cls].affinity);
  const rich = Math.random() < 0.3; // niet elke dag ligt er iets legendarisch
  const items = [
    finest(p, () => (rich ? R.makeItem(level, 'legendarisch', unique ? { unique } : { cls, type }) : R.makeItem(level, 'episch', set ? { cls, set } : { cls, type }))),
    finest(p, () => R.makeItem(level, 'zeldzaam', { cls, type: 'weapon', kind })),
    finest(p, () => R.makeItem(level, 'zeldzaam', { cls, type: rich ? pick(['cape', 'amulet', 'ring']) : type })),
  ];
  p.wares[npc] = { until: p.time + WARE_TIME, items };
  return items;
}
export function buyWare(g, npc, id) {
  const list = wares(g, npc), i = list.findIndex((x) => x.id === id);
  if (i < 0) return;
  if (R.bagFull(g.p)) return g.ui.msg('Je tas is vol.', '#ff8a6a');
  if (!pay(g, warePrice(list[i]))) return;
  const item = list.splice(i, 1)[0];
  g.p.bag.push(item);
  if (item.rarity === 'legendarisch') g.tally('legendary');
  g.sound(item.rarity === 'legendarisch' ? 'legend' : 'buy');
  g.ui.loot(item, R.isUpgrade(g.p, item));
  g.changed();
}
export const bagPrice = (p) => BAG_PRICES[p.bagUps] || 0;
export function buyBag(g) {
  const { p } = g, price = bagPrice(p);
  if (!price || !pay(g, price)) return;
  p.bagUps++;
  g.sound('equip');
  g.ui.msg(`Je tas heeft nu ${R.bagSize(p)} vakjes.`, '#ffcf8a');
  g.changed();
}
const drunk = (p) => Object.values(p.elixirs).reduce((s, n) => s + n, 0);
/** Elk volgend elixer is duurder, welke soort je ook neemt. */
export const elixirPrice = (p) => round(250 * 1.17 ** drunk(p));
export function buyElixir(g, k) {
  const { p } = g;
  if (!ELIXIRS[k] || !pay(g, elixirPrice(p))) return;
  p.elixirs[k] = (p.elixirs[k] || 0) + 1;
  g.tally('elixirs');
  g.sound('drink');
  g.after(0.45, () => g.sound('rune'));
  g.ui.msg(`${ELIXIRS[k].name}: voor altijd +${ELIXIR_POINTS}.`, ELIXIRS[k].color);
  g.changed();
}
export const featherPrice = (level) => 120 + level * 40;
export function buyFeather(g) {
  const { p } = g;
  if (p.feathers >= FEATHER_MAX || !pay(g, featherPrice(p.level))) return;
  p.feathers++;
  g.sound('buy');
  g.changed();
}
export const ESSENCE_PACK = 10;
export const essencePrice = (level) => 70 + level * 26;
export function buyEssence(g) {
  if (!pay(g, essencePrice(g.p.level))) return;
  g.p.essence += ESSENCE_PACK;
  g.sound('essence');
  g.changed();
}

/** Een feniksveer brandt op als je zou sterven, en zet je meteen weer op je voeten. */
export function useFeather(g) {
  const { me, p, d } = g;
  if (!(p.feathers > 0)) return false;
  p.feathers--;
  me.hp = Math.round(d.maxHp * 0.6);
  me.mana = Math.max(me.mana, d.maxMana * 0.5);
  me.st = {};
  me.inv = g.t + 3;
  g.sound('shrine');
  g.sound('flame');
  g.fx.ring(me.x, me.y + 0.1, me.z, 5, { color: '#ff9a2e', time: 0.8, size: 0.4 });
  g.particles.burst(me.x, me.y + 0.8, me.z, { n: 60, color: ['#ff9a2e', '#ffcf3e', '#ff5a2e', '#fff0b0'], speed: 4, up: 4, size: 0.13, life: 1.3, gravity: 1, glow: 2.6, spread: 0.7 });
  g.ui.banner('Je feniksveer vlamt op!', p.feathers ? `Je staat weer overeind. Nog ${p.feathers} over.` : 'Je staat weer overeind. Dit was je laatste.', '#ff9a2e');
  g.changed();
  return true;
}
