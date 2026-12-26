// Pure spelregels, zonder 3D of scherm. Hierop draaien de tests.
import { RARITIES, WEAPONS, TIERS, STATS, SLOTS, LOOT } from './data.js';
import { pick, weighted } from './util.js';

export const BAG_SIZE = 24;
export const MAX_PLUS = 10;
export const POINTS_PER_LEVEL = 3;

export const xpNeeded = (level) => Math.round(40 * level ** 1.6);

export function mobStats(def, level, elite = false) {
  const e = elite ? 1 : 0;
  return {
    maxHp: Math.round((20 + 10 * level + 1.4 * level * level) * def.hp * (1 + e * 1.6)),
    dmg: (5 + 2.2 * level + 0.1 * level * level) * def.dmg * (1 + e * 0.35),
    xp: Math.round((8 + 4 * level) * (1 + e * 2)),
    gold: Math.round((3 + 1.6 * level) * (1 + e * 3)),
  };
}

/** Vijanden boven jouw level slaan veel harder en incasseren meer. Dat maakt zones te gevaarlijk. */
export const damageTakenFactor = (mobLevel, level) => 1 + 0.12 * Math.max(0, mobLevel - level);
export const damageDealtFactor = (mobLevel, level) => Math.max(0.35, 1 - 0.05 * Math.max(0, mobLevel - level));
/** Vijanden ver onder jouw level geven nog maar weinig XP. */
export const xpFactor = (mobLevel, level) => Math.max(0.1, 1 - 0.12 * Math.max(0, level - mobLevel - 2));

export const tierOf = (ilvl) => TIERS.filter((t) => t.min <= ilvl).pop();

let nextId = Date.now();
export function makeItem(ilvl, rarity, slot, kind, rng = Math.random) {
  slot ??= pick(Object.keys(SLOTS), rng);
  if (slot === 'weapon') kind ??= pick(Object.keys(WEAPONS), rng);
  const r = RARITIES[rarity];
  const affixes = {};
  for (let i = 0; i < r.affixes + (slot === 'ring' ? 1 : 0); i++) {
    const s = pick(Object.keys(STATS), rng);
    affixes[s] = (affixes[s] || 0) + Math.max(1, Math.round((1 + ilvl * 0.28) * (0.8 + rng() * 0.4)));
  }
  const tier = tierOf(ilvl).name;
  const base = slot === 'weapon' ? WEAPONS[kind].name : SLOTS[slot];
  return { id: (nextId++).toString(36), slot, kind, ilvl, rarity, affixes, plus: 0, name: `${tier} ${base.toLowerCase()}` };
}

export const lootItem = (table, ilvl, rng = Math.random) =>
  makeItem(Math.max(1, ilvl), weighted(LOOT[table], rng), undefined, undefined, rng);

/** De basiswaarden van een item, inclusief zeldzaamheid en smid-upgrades. */
export function itemStats(item) {
  const m = RARITIES[item.rarity].mult * (1 + 0.08 * item.plus);
  const L = item.ilvl;
  switch (item.slot) {
    case 'weapon': return { dmg: (6 + 3 * L) * WEAPONS[item.kind].dmg * m };
    case 'helm': return { armor: (3 + 1.5 * L) * m };
    case 'armor': return { armor: (5 + 2.6 * L) * m, hp: (6 + 4 * L) * m };
    case 'boots': return { armor: (2 + 1.2 * L) * m };
    default: return { hp: (8 + 5 * L) * m };
  }
}

/** Eén getal om items snel mee te vergelijken. */
export function itemPower(item) {
  const s = itemStats(item);
  const affix = Object.values(item.affixes).reduce((a, b) => a + b, 0);
  const dps = s.dmg ? s.dmg / WEAPONS[item.kind].speed / 2 : 0;
  return Math.round(dps + (s.armor || 0) + (s.hp || 0) * 0.4 + affix * 3);
}

export const sellPrice = (i) => Math.round((4 + i.ilvl * 3) * RARITIES[i.rarity].price * (1 + i.plus * 0.2));
export const buyPrice = (i) => sellPrice(i) * 4;
export const upgradePrice = (i) => Math.round((12 + i.ilvl * 7) * (1 + i.plus) * (0.8 + RARITIES[i.rarity].price * 0.2));
export const potionPrice = (level) => 10 + level * 3;

export function newPlayer() {
  const weapon = makeItem(1, 'gewoon', 'weapon', 'zwaard');
  weapon.name = 'Roestig zwaard';
  return {
    level: 1, xp: 0, points: 0, gold: 0, potions: 3,
    stats: { str: 0, vit: 0, agi: 0, def: 0 },
    gear: { weapon, helm: null, armor: null, boots: null, ring: null },
    bag: [], bosses: [], chests: [],
  };
}

export function derive(p) {
  const total = { ...p.stats };
  let armor = 0, hp = 0, dmg = 4;
  for (const item of Object.values(p.gear)) {
    if (!item) continue;
    const s = itemStats(item);
    armor += s.armor || 0;
    hp += s.hp || 0;
    if (s.dmg) dmg = s.dmg;
    for (const [k, v] of Object.entries(item.affixes)) total[k] += v;
  }
  armor += total.def * 3;
  return {
    total,
    maxHp: Math.round(100 + 8 * (p.level - 1) + total.vit * 10 + hp),
    dmg: dmg * (1 + total.str * 0.04),
    armor: Math.round(armor),
    crit: Math.min(0.6, 0.05 + total.agi * 0.006),
    speed: 6.5 * Math.min(1.35, 1 + total.agi * 0.005),
    weapon: WEAPONS[p.gear.weapon?.kind] || { ...WEAPONS.zwaard, name: 'Vuisten', range: 2 },
  };
}

export const armorReduction = (armor, mobLevel) => armor / (armor + 60 + 12 * mobLevel);
export const incomingDamage = (raw, mobLevel, p, d) =>
  Math.max(1, Math.round(raw * damageTakenFactor(mobLevel, p.level) * (1 - armorReduction(d.armor, mobLevel))));

/** Geeft het aantal gewonnen levels terug. */
export function addXp(p, amount) {
  p.xp += amount;
  let gained = 0;
  while (p.xp >= xpNeeded(p.level)) {
    p.xp -= xpNeeded(p.level);
    p.level++;
    p.points += POINTS_PER_LEVEL;
    gained++;
  }
  return gained;
}

export function equip(p, id) {
  const i = p.bag.findIndex((x) => x.id === id);
  if (i < 0) return false;
  const item = p.bag[i];
  const old = p.gear[item.slot];
  p.gear[item.slot] = item;
  if (old) p.bag[i] = old;
  else p.bag.splice(i, 1);
  return true;
}
