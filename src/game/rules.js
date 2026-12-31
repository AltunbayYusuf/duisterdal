// Pure spelregels, zonder 3D of scherm. Hierop draaien de tests.
import { RARITIES, RARITY_ORDER, WEAPONS, OFFHANDS, TIERS, STATS, SLOTS, ITEM_TYPES, TYPE_NAMES, LOOT, AFFIXES, SIZE, SUFFIX, UNIQUES, SETS, SET_TYPES, MILES, MILESTONES } from '../data/items.js';
import { CLASSES, MAX_RANK, FORM_RANKS } from '../data/classes.js';
import { MASTERY, MASTER_AT, MASTER_MAX } from '../data/mastery.js';
import { BAG_STEP, CRAFTS, ELIXIR_POINTS } from '../data/spoils.js';
import { FIRE, STORY, WORLD, ZONES } from '../data/zones.js';
import { WAYS } from '../data/ways.js';
import { bonus as townBonus, bountyFactor, sellFactor, smithFactor } from './village.js';
import { pick, weighted, clamp } from '../core/util.js';

export const BAG_SIZE = 40;
/** Zoveel vakjes heeft je tas nu; je kunt haar in de winkel laten vergroten. */
export const bagSize = (p) => BAG_SIZE + (p.bagUps || 0) * BAG_STEP;
export const bagFull = (p) => p.bag.length >= bagSize(p);
export const STASH_SIZE = 60;
export const MAX_PLUS = 10;
export const POINTS_PER_LEVEL = 3;
export const MAX_LEVEL = 100;
/** Tot dit level speelt het verhaal van Duisterdal. De eilanden over zee gaan verder, en daar groeit alles in een rustiger tempo. */
export const FIRST_LAND = 40;
const beyond = (level) => Math.max(0, level - FIRST_LAND);
/** Wat één punt doet, als deel erbij: schade voor de eigenschap van je wapen, leven en pantser. */
export const POINT = { main: 0.04, vit: 0.03, def: 0.04 };

/** Zoveel XP is een opdracht, een ontdekking of een raadsel van dit level ongeveer waard. */
export const xpWorth = (level) => 42 * level ** 1.62;
/** Het eerste level gaat vlot. Daarna kost elk level steeds meer werk: vanaf level 10 bijna drie keer zoveel. */
export const xpNeeded = (level) => Math.round(xpWorth(level) * (1 + 1.9 * (1 - Math.exp((1 - level) / 3.5))));

// ---------- Vijanden ----------
/** Vanaf level 10 worden vijanden per level sneller sterker, net als jouw gear en je eigenschappen. Na level 40 vlakt dat af. */
const late = (level, slow) => Math.exp(0.045 * Math.max(0, Math.min(FIRST_LAND, level) - 10) + slow * beyond(level));
export function mobStats(def, level, { elite = false } = {}) {
  const e = elite ? 1 : 0;
  return {
    maxHp: Math.round((22 + 6 * level + 6.2 * level * level) * late(level, 0.032) * def.hp * (1 + e * 1.6)),
    dmg: (5.5 + 3 * level + 0.47 * level * level) * late(level, 0.0235) * def.dmg * (1 + e * 0.3),
    xp: Math.round((8 + 4 * level + 0.11 * level * level) * (0.6 + 0.4 * def.hp) * (1 + e * 2)),
    gold: Math.round(0.75 * (3 + 1.5 * level) * (0.6 + 0.4 * def.hp) * (1 + e * 3)), // de rest van de opbrengst zit in de buit
  };
}
export const BOSS_REWARD = 16; // zoveel keer de xp en het goud van een gewone mob

/** Vijanden boven jouw level slaan veel harder en incasseren meer. Dat maakt gebieden te gevaarlijk. */
export const damageTakenFactor = (mobLevel, level) => 1 + 0.12 * Math.max(0, mobLevel - level);
export const damageDealtFactor = (mobLevel, level) => Math.max(0.35, 1 - 0.05 * Math.max(0, mobLevel - level));
/** Vijanden ver onder jouw level geven nog maar weinig XP. */
export const xpFactor = (mobLevel, level) => Math.max(0.1, 1 - 0.12 * Math.max(0, level - mobLevel - 2));

// ---------- Voorwerpen ----------
export const tierOf = (ilvl) => TIERS.filter((t) => t.min <= ilvl).pop();
/** Hoe sterk gear van een level is. Elk level maakt 6 tot 13% verschil, en daarmee telt het level zwaarder dan de zeldzaamheid. */
export const gearPower = (ilvl) => 21.6 * (Math.exp(0.05 * Math.min(FIRST_LAND, ilvl)) - 1) * Math.exp(0.04 * beyond(ilvl));
/** Hetzelfde voor wat gear in procenten geeft. Dat groeit na level 40 veel trager, anders tellen de procenten alles bij elkaar op. */
const percentPower = (ilvl) => gearPower(Math.min(FIRST_LAND, ilvl)) + beyond(ilvl);
/** De waarde van een bonus op een stuk gear. `slot` bepaalt hoe groot die is: op een wapen telt hij drie keer zo zwaar. */
export const affixValue = (key, ilvl, roll = 1, slot = '') => {
  const A = AFFIXES[key], v = (A.a + A.b * (A.grow ? gearPower(ilvl) : ilvl)) * (SIZE[slot] || 1) * roll;
  return A.pct || key === 'regen' ? Math.max(0.1, Math.round(v * 10) / 10) : Math.max(1, Math.round(v));
};

let counter = 0;
const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}`;

const affixPool = (type, taken) => Object.fromEntries(Object.entries(AFFIXES).filter(([k, a]) => a.on.includes(type) && !(k in taken)).map(([k, a]) => [k, a.w]));

function kindFor(type, cls, rng) {
  if (type === 'offhand') {
    const fav = CLASSES[cls]?.offhand;
    return fav && rng() < 0.55 ? fav : pick(Object.keys(OFFHANDS), rng);
  }
  const fav = CLASSES[cls]?.affinity;
  return fav && rng() < 0.62 ? pick(fav, rng) : pick(Object.keys(WEAPONS), rng);
}

/** opts: { type, kind, cls, set, unique, rng } */
export function makeItem(ilvl, rarity, opts = {}) {
  const rng = opts.rng || Math.random;
  ilvl = Math.max(1, Math.round(ilvl));
  if (opts.unique) {
    const u = UNIQUES[opts.unique];
    rarity = u.mythic ? 'mythisch' : 'legendarisch';
    const affixes = {};
    for (const [k, m] of Object.entries(u.affixes)) affixes[k] = affixValue(k, ilvl, 1.15 * m, u.type);
    fillAffixes(affixes, u.type, ilvl, RARITIES[rarity].affixes, rng);
    return { id: newId(), slot: u.type, kind: u.kind, ilvl, rarity, affixes, plus: 0, unique: opts.unique, name: u.name };
  }
  const type = opts.type || (opts.set ? pick(SET_TYPES, rng) : weighted({ weapon: 2.2, offhand: 1, helm: 1, armor: 1, gloves: 1, pants: 1, boots: 1, cape: 0.8, amulet: 0.7, ring: 1.1 }, rng));
  const kind = type === 'weapon' || type === 'offhand' ? opts.kind || kindFor(type, opts.cls, rng) : undefined;
  const affixes = {};
  const jewelry = type === 'ring' || type === 'amulet' || type === 'cape';
  fillAffixes(affixes, type, ilvl, RARITIES[rarity].affixes + (jewelry ? 1 : 0), rng);
  const tier = tierOf(ilvl).name;
  const base = (WEAPONS[kind] || OFFHANDS[kind])?.name || TYPE_NAMES[type];
  let name = `${tier} ${base.toLowerCase()}`;
  if (opts.set) name = `${base} ${SETS[opts.set].of}`;
  else if (rarity !== 'gewoon' && Object.keys(affixes).length) {
    const best = Object.keys(affixes).sort((a, b) => affixes[b] / affixValue(b, ilvl, 1, type) - affixes[a] / affixValue(a, ilvl, 1, type))[0];
    name += ` ${SUFFIX[best]}`;
  }
  const item = { id: newId(), slot: type, kind, ilvl, rarity, affixes, plus: 0, name };
  if (opts.set) item.set = opts.set;
  return item;
}

function fillAffixes(affixes, type, ilvl, count, rng) {
  while (Object.keys(affixes).length < count) {
    const pool = affixPool(type, affixes);
    if (!Object.keys(pool).length) return;
    const k = weighted(pool, rng);
    affixes[k] = affixValue(k, ilvl, 0.8 + rng() * 0.45, type);
  }
}

/** Zo ver boven je eigen level kan buit liggen. Je bewaart haar dan tot je het level hebt. */
export const LOOT_AHEAD = 4;
export const lootLevel = (p, level) => clamp(Math.round(level), 1, Math.min(MAX_LEVEL, p.level + LOOT_AHEAD));
/** Een winkel verkoopt gear van jouw level. In het kamp van een zwaarder gebied ligt al iets voor later. */
export const shopLevel = (p, zone) => Math.max(p.level, zone ? lootLevel(p, ZONES[zone].levels[0]) : 1);
/** Hoe zwaarder de kerker, hoe meer kans op goede buit: Morvaths kerker geeft ruim twee keer zo vaak episch als de eerste. Over zee komt er per eiland nog een beetje bij. */
export function tierLuck(zone) { const i = Math.max(0, WORLD.indexOf(zone)), last = STORY.length - 1; return 30 * Math.min(i, last) + 10 * Math.max(0, i - last); }
/** Geluk helpt het beste spul het meest. */
const LUCK = { zeldzaam: 0.5, episch: 1, legendarisch: 1.4, mythisch: 1.6 };
/** De kansen van een tabel in procenten, met alles meegerekend. */
export function odds(table, luck = 0) {
  const w = { ...LOOT[table] };
  for (const [r, k] of Object.entries(LUCK)) if (w[r]) w[r] *= 1 + (luck / 100) * k;
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(w).map(([r, v]) => [r, (v / sum) * 100]));
}
/** Trekt zeldzaamheid uit een tabel; `luck` (procent betere buit) verhoogt de kans op beter spul. */
export const rollRarity = (table, luck = 0, rng = Math.random) => weighted(odds(table, luck), rng);

/** Welk uniek voorwerp er kan vallen op dit level, of null. ctx: { cls, zone, hard, rng } */
export function uniqueFor(ilvl, rarity, ctx = {}) {
  const pool = {};
  for (const [id, u] of Object.entries(UNIQUES)) {
    if (u.min > ilvl + 2 || (u.mythic && rarity !== 'mythisch') || (u.hard && !(ctx.hard && u.from === ctx.zone))) continue;
    pool[id] = (u.hard ? 12 : u.from && u.from === ctx.zone ? 4 : 1) * (u.kind && CLASSES[ctx.cls]?.affinity.includes(u.kind) ? 2 : 1);
  }
  return Object.keys(pool).length ? weighted(pool, ctx.rng || Math.random) : null;
}

/** Maakt buit: soms een uniek voorwerp of een setdeel. ctx: { cls, luck, zone, boss, rng } */
export function lootItem(table, ilvl, ctx = {}) {
  const rng = ctx.rng || Math.random;
  const rarity = rollRarity(table, ctx.luck, rng);
  if (rarity === 'legendarisch' || rarity === 'mythisch') {
    const unique = rng() < 0.75 && uniqueFor(ilvl, rarity, ctx);
    if (unique) return makeItem(ilvl, rarity, { unique, rng });
  }
  if (rarity === 'episch' || rarity === 'legendarisch') {
    const set = Object.keys(SETS).find((s) => SETS[s].zone === ctx.zone);
    if (set && rng() < (ctx.boss ? 0.6 : 0.3)) return makeItem(ilvl, rarity, { set, cls: ctx.cls, rng });
  }
  return makeItem(ilvl, rarity, { cls: ctx.cls, rng });
}

// ---------- Gemaakt van buit ----------
const SET_AFFIX = { helm: ['crit', 1.2], armor: ['regen', 1.3], gloves: ['haste', 1.2], pants: ['armorPct', 1.3], boots: ['speed', 1.3] };
/** Van buit gemaakte gear hoort bij het zwaarste stuk van haar gebied. */
export const craftLevel = (id) => ZONES[CRAFTS[id].zone].levels[1] + 1;
/** Een setrecept maakt het deel dat je nog mist; heb je alles, dan het oudste. */
export function craftSlot(p, id) {
  const c = CRAFTS[id];
  if (!c.set) return c.slot;
  const own = [...Object.values(p.gear), ...p.bag, ...p.stash].filter((i) => i?.set === c.set), level = (t) => Math.max(0, ...own.filter((i) => i.slot === t).map((i) => i.ilvl));
  return SET_TYPES.reduce((a, b) => (level(b) < level(a) ? b : a));
}
/** Precies wat smid Bram voor deze speler van zijn buit maakt. Er zit geen toeval in. */
export function craftItem(p, id) {
  const c = CRAFTS[id], cls = CLASSES[p.cls], slot = craftSlot(p, id), ilvl = craftLevel(id), worn = p.gear.weapon?.kind;
  const kind = slot === 'weapon' ? (cls.affinity.includes(worn) ? worn : cls.weapon) : slot === 'offhand' ? cls.offhand || 'koker' : undefined;
  const base = (WEAPONS[kind] || OFFHANDS[kind])?.name || TYPE_NAMES[slot], affixes = {};
  for (const [k, roll] of c.set ? [['dmgPct', 1.2], ['hpPct', 1.2], SET_AFFIX[slot]] : Object.entries(c.affixes)) affixes[k] = affixValue(k, ilvl, roll, slot);
  return { id: newId(), slot, kind, ilvl, rarity: c.rare, affixes, plus: 0, name: c.set ? `${base} ${SETS[c.set].of}` : c.of ? `${base} ${c.of}` : c.name, craft: id, ...(c.set ? { set: c.set } : {}) };
}
export const craftPrice = (id, p) => Math.round(((4 + 2.6 * craftLevel(id)) * RARITIES[CRAFTS[id].rare].price * 0.9 * smithFactor(p)) / 5) * 5;

/** De basiswaarden van een voorwerp: het level bepaalt ze, met een beetje zeldzaamheid en de verbeteringen van de smid. */
export function itemStats(item) {
  const m = RARITIES[item.rarity].mult * (1 + 0.04 * item.plus), L = item.ilvl, G = gearPower(L), P = percentPower(L);
  switch (item.slot) {
    case 'weapon': return { dmg: (6 + 3 * G) * WEAPONS[item.kind].dmg * m };
    case 'offhand':
      if (item.kind === 'boek') return { spell: (4 + 0.5 * P) * m, mana: (10 + 1.6 * L) * m, hp: (4 + 1.5 * G) * m };
      if (item.kind === 'koker') return { haste: (3 + 0.22 * P) * m, critdmg: (5 + 0.4 * P) * m, hp: (4 + 1.5 * G) * m };
      return { armor: (5 + 2.4 * G) * m, hp: (4 + 1.5 * G) * m };
    case 'helm': return { armor: (3 + 1.5 * G) * m, hp: (3 + 0.9 * G) * m };
    case 'armor': return { armor: (5 + 2.2 * G) * m, hp: (6 + 2.2 * G) * m };
    case 'gloves': return { armor: (2 + 1 * G) * m, dmgPct: (1 + 0.1 * P) * m };
    case 'pants': return { armor: (3 + 1.6 * G) * m, hp: (3 + 1.2 * G) * m };
    case 'boots': return { armor: (2 + 1.2 * G) * m, hp: (3 + 1.1 * G) * m };
    case 'cape': return { armor: (1 + 0.8 * G) * m, hp: (4 + 1.5 * G) * m };
    case 'amulet': return { hp: (5 + 1.6 * G) * m, mana: (6 + 0.8 * L) * m, spell: (1 + 0.12 * P) * m };
    default: return { hp: (5 + 1.4 * G) * m, dmgPct: (1 + 0.08 * P) * m };
  }
}

export const allAffixes = (item) => {
  const out = { ...item.affixes };
  if (item.ench) out[item.ench.key] = Math.round(((out[item.ench.key] || 0) + item.ench.val) * 10) / 10;
  return out;
};

export const affixName = (key) => (AFFIXES[key].pct ? '% ' : ' ') + AFFIXES[key].name;

/** Hoe sterk een held is in één getal: uitdelen en incasseren samen, plus een beetje voor handige extra's. */
export function might(p, d = derive(p)) {
  const crit = 1 + d.crit * (d.critMult - 1), hit = (d.dmg * crit + d.fire + d.ice + d.shock + d.poison * 1.5) * (d.hasteMult / d.weapon.speed);
  const out = hit * 0.6 + (d.power * crit * 0.5) / d.cdMult + d.thorns * 0.1;
  const life = (d.maxHp + 10 * (d.regen + (hit * d.leech) / 100)) / (1 - armorReduction(d.armor, p.level)) / d.takenMult;
  return Math.sqrt(out * life) * (1 + d.speed * 0.003 + d.gold * 0.0004 + d.magic * 0.001 + d.xp * 0.002 + d.maxMana * 0.0002) * 1.05 ** d.powers.size;
}
const dressed = (p, slot, item) => might({ ...p, gear: { ...p.gear, [slot]: item } });

const RATED = new WeakMap();
/** Een doorsnee held van dit level, met gewone gear. Daarmee wegen we losse voorwerpen. */
function mannequin(cls, level) {
  const c = CLASSES[cls], n = (level - 1) * POINTS_PER_LEVEL, plain = (slot, kind) => ({ slot, kind, ilvl: level, rarity: 'gewoon', affixes: {}, plus: 0 }), gear = {};
  for (const [s, { type }] of Object.entries(SLOTS)) gear[s] = plain(type, type === 'weapon' ? c.weapon : type === 'offhand' ? c.offhand || 'koker' : undefined);
  return { cls, level, stats: { str: 0, agi: 0, int: 0, def: Math.round(n * 0.1), vit: Math.round(n * 0.35), [c.main]: Math.round(n * 0.55) }, ranks: {}, gear, bosses: [], giants: [] };
}
/**
 * Het level van een gewoon stuk dat even sterk is als dit voorwerp. Zo zie je in één getal dat een legendarisch
 * stuk van een laag level het aflegt tegen een gewoon stuk van een hoog level. `cls` is de class die het draagt.
 */
export function itemPower(item, cls) {
  const key = `${cls}|${item.plus}|${item.ench ? item.ench.key + item.ench.val : ''}`, had = RATED.get(item);
  if (had?.key === key) return had.v;
  const who = CLASSES[cls] ? cls : Object.keys(CLASSES).find((c) => CLASSES[c].affinity.includes(item.kind) || CLASSES[c].offhand === item.kind) || 'krijger';
  const p = mannequin(who, clamp(item.ilvl, 1, MAX_LEVEL)), kind = item.slot === 'weapon' && !CLASSES[who].affinity.includes(item.kind) ? CLASSES[who].weapon : item.kind;
  const goal = dressed(p, item.slot, item), at = (ilvl) => dressed(p, item.slot, { slot: item.slot, kind, ilvl, rarity: 'gewoon', affixes: {}, plus: 0 });
  let lo = 0, hi = 160;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (at(mid) < goal) lo = mid; else hi = mid; }
  const v = Math.max(1, Math.round(lo * 10) / 10);
  RATED.set(item, { key, v });
  return v;
}
/** Vanaf dit level mag je iets dragen. */
export const needLevel = (item) => Math.min(MAX_LEVEL, item.ilvl);
export const canWear = (p, item) => p.level >= needLevel(item);


/** Wat Bram van je buit maakte, brengt half zoveel op: je maakt het om te dragen. */
export const sellPrice = (i) => Math.round((6 + i.ilvl * 3.9) * RARITIES[i.rarity].price * (1 + i.plus * 0.2) * (i.craft ? 0.5 : 1));
export const buyPrice = (i) => Math.round(sellPrice(i) * 2.7);
/** Wat een winkel jou voor een bedrag aan spullen geeft, en wat terugkopen kost. Met een marktplein is dat meer. */
export const cash = (p, v) => Math.floor(v * sellFactor(p) + 1e-6);
export const uncash = (p, v) => Math.ceil(v * sellFactor(p) - 1e-6);
export const salvageValue = (i) => Math.round(RARITIES[i.rarity].essence * (1 + i.ilvl * 0.03) + i.plus * 2);
/** Met de grote smeltoven in het dorp werkt Bram goedkoper, maar nooit voor minder dan je er bij verkoop aan overhoudt. */
export const upgradePrice = (i, p) => ({
  gold: Math.max(Math.round((12 + i.ilvl * 7) * (1 + i.plus * 0.9) * (0.8 + RARITIES[i.rarity].price * 0.12) * smithFactor(p)), cash(p, sellPrice({ ...i, plus: i.plus + 1 })) - cash(p, sellPrice(i)) + 1),
  essence: i.plus < 4 ? 0 : Math.round((i.plus - 3) * (2 + RARITY_ORDER.indexOf(i.rarity) * 2)),
});
export const enchantPrice = (i) => ({ gold: 20 + i.ilvl * 12, essence: 5 + Math.round(i.ilvl * 0.5) + RARITY_ORDER.indexOf(i.rarity) * 3 });
export const potionPrice = (level) => 8 + level * 3;
export const respecPrice = (level) => (level < 8 ? 0 : level * 30);

export function enchant(item, rng = Math.random) {
  const pool = affixPool(item.slot, item.affixes);
  if (item.ench) delete pool[item.ench.key];
  const key = weighted(Object.keys(pool).length ? pool : { hpPct: 1 }, rng);
  item.ench = { key, val: affixValue(key, item.ilvl, 0.9 + rng() * 0.5, item.slot) };
  return item.ench;
}

// ---------- Speler ----------
export function newPlayer(cls = 'krijger', name = 'Held') {
  const c = CLASSES[cls];
  const weapon = makeItem(1, 'gewoon', { type: 'weapon', kind: c.weapon });
  weapon.name = { zwaard: 'Roestig zwaard', boog: 'Kromme boog', staf: 'Oude wandelstaf', dolk: 'Botte dolk' }[c.weapon];
  let offhand = null;
  if (c.offhand) {
    offhand = makeItem(1, 'gewoon', { type: 'offhand', kind: c.offhand });
    offhand.name = { schild: 'Houten deksel', boek: 'Gescheurd boek', koker: 'Oude pijlenkoker' }[c.offhand];
  }
  return {
    v: 2, name, cls, level: 1, xp: 0, points: 0, skillPoints: 0, gold: 0, essence: 0,
    stats: { str: 0, agi: 0, int: 0, vit: 0, def: 0 }, ranks: {}, forms: {}, master: {},
    gear: { weapon, offhand, helm: null, armor: null, gloves: null, pants: null, boots: null, cape: null, amulet: null, ring: null, ring2: null },
    bag: [], stash: [], potions: { hp: 3, mana: 2 }, food: null,
    bosses: [], ways: {}, giants: [], visited: [], runes: [], chests: {}, kills: {}, tally: {}, achievements: [], pets: [], pet: null, horse: false, glider: null, routes: {}, hard: {}, omens: {}, vuren: [], fogs: {},
    rod: 0, fishBook: {}, pantry: {}, dishes: {}, cooked: {}, picked: {}, house: null, rest: null,
    copied: null, spoils: {}, found: {}, kept: {}, crafted: {}, wares: {}, bagUps: 0, elixirs: {}, feathers: 0, hunt: null, riddles: {}, pages: [], kleuren: [], briefjes: [], woorden: [], mercs: {}, hire: null,
    village: { paid: {}, tax: 0, quiz: 0, asked: 0 }, bless: null, sys: SYSTEM,
    quests: { active: {}, done: [], bounties: 0, offers: {}, track: null }, abyss: 0, clock: 0.3, time: 0, home: 'dorp', seen: {}, tips: {}, bonusSkill: 0,
  };
}

/** Nummer van het gearsysteem. Vanaf 3 telt het level het zwaarst, en komen kracht en vitaliteit alleen van je punten. */
const SYSTEM = 3;
// Bonussen van gear uit systeem 2: [a, b] van toen, en waar kracht, magie, vitaliteit en verdediging nu onder vallen.
const OLD = { str: [1, 0.2], agi: [1, 0.2], int: [1, 0.2], vit: [1, 0.2], def: [1, 0.2], crit: [1.5, 0.07], critdmg: [6, 0.4], haste: [2.5, 0.12], spell: [4, 0.3], leech: [0.8, 0.04], cdr: [2, 0.1], mana: [6, 1], regen: [0.5, 0.12], thorns: [3, 1.3], fire: [2, 0.7], ice: [2, 0.6], poison: [2, 0.7], shock: [2, 0.7], speed: [3, 0.12], gold: [8, 0.5], magic: [5, 0.35], xp: [2, 0.1] };
const NOW = { str: 'dmgPct', agi: 'dmgPct', int: 'dmgPct', vit: 'hpPct', def: 'armorPct' };
/** Rekent een stuk gear uit systeem 2 om. Naam, soort, level en zeldzaamheid blijven; elke bonus houdt zijn geluk van toen. */
export function renew(i) {
  if (!i) return i;
  const { ilvl, slot } = i, luck = (k, v) => clamp(v / (OLD[k][0] + OLD[k][1] * ilvl), 0.7, 2.6), affixes = {}, spare = [];
  for (const [k, v] of Object.entries(i.affixes)) {
    const key = NOW[k] || k;
    if (!OLD[k]) affixes[k] = v; else if (key in affixes) spare.push(luck(k, v)); else affixes[key] = affixValue(key, ilvl, luck(k, v), slot);
  }
  // Twee keer schade past niet op één stuk: de tweede wordt een andere bonus
  for (const roll of spare) { const k = Object.keys(AFFIXES).find((a) => AFFIXES[a].on.includes(slot) && !(a in affixes)); if (k) affixes[k] = affixValue(k, ilvl, roll, slot); }
  const e = i.ench && OLD[i.ench.key] && { key: NOW[i.ench.key] || i.ench.key };
  if (e) e.val = affixValue(e.key, ilvl, luck(i.ench.key, i.ench.val), slot);
  return { ...i, affixes, ...(e ? { ench: e } : {}) };
}
const each = (o, f) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, f(v)]));
/** Een held van voor systeem 3: alle gear krijgt de nieuwe cijfers, en voor elk elixer komt er een punt bij om zelf te verdelen. */
function toSystem3(p) {
  p.gear = each(p.gear, renew);
  p.bag = p.bag.map(renew);
  p.stash = p.stash.map(renew);
  p.mercs = each(p.mercs, (m) => ({ ...m, gear: each(m.gear, renew) }));
  p.wares = {};
  p.points += Object.values(p.elixirs || {}).reduce((a, b) => a + b, 0);
  p.sys = SYSTEM;
  p.fresh3 = true; // het spel legt de nieuwe regels één keer uit
  return p;
}

/** Wie een eindbaas al versloeg voordat er drie manieren waren, deed dat met kracht. */
function oldWins(p) { for (const z of p.bosses) if (!p.ways[z]) p.ways[z] = { kracht: 1 }; return p; }

/** Zet een bewaard spel van een oudere versie om. Uit versie 1 kiest de speler daarna nog een class. */
export function migrate(s) {
  if (s.v === 2) {
    const base = newPlayer(s.cls, s.name), p = { ...base, ...s, stats: { ...base.stats, ...s.stats }, gear: { ...base.gear, weapon: null, offhand: null, ...s.gear }, potions: { ...base.potions, ...s.potions }, quests: { ...base.quests, ...s.quests } };
    oldWins(p);
    return s.sys >= SYSTEM ? p : toSystem3(p);
  }
  const p = newPlayer('krijger', 'Held');
  const fix = (i) => i && { ...i, affixes: { ...i.affixes }, plus: i.plus || 0 };
  Object.assign(p, {
    level: s.level, xp: s.xp, gold: s.gold, points: (s.level - 1) * POINTS_PER_LEVEL, skillPoints: s.level - 1,
    potions: { hp: s.potions || 0, mana: 3 }, bosses: s.bosses || [], bag: (s.bag || []).map(fix), needsClass: true,
  });
  for (const k of ['weapon', 'helm', 'armor', 'boots', 'ring']) if (s.gear?.[k]) p.gear[k] = fix(s.gear[k]);
  for (const z of p.bosses) if (z === 'weide') p.horse = true;
  return toSystem3(oldWins(p));
}

export const skillRank = (p, id) => p.ranks[id] || 0;
export const masterRank = (p, id) => p.master?.[id] || 0;
/** Een vaardigheid is bruikbaar vanaf haar level; rang 1 krijg je gratis. */
export const activeRank = (p, skill) => (p.level >= skill.at ? Math.max(1, skillRank(p, skill.id)) : 0);
export const canRank = (p, id) => {
  if (MASTERY[id]) return p.skillPoints > 0 && p.level >= MASTER_AT && masterRank(p, id) < MASTER_MAX;
  const c = CLASSES[p.cls];
  const skill = c.skills.find((s) => s.id === id);
  const rank = skill ? activeRank(p, skill) : skillRank(p, id);
  return p.skillPoints > 0 && rank < MAX_RANK && (!skill || p.level >= skill.at);
};
/** Varianten: 0 is de gewone vaardigheid, 1 en 2 komen vrij op een hogere rang. */
export const formOpen = (p, skill, form) => activeRank(p, skill) >= FORM_RANKS[form];
export const formOf = (p, skill) => { const f = p.forms[skill.id] || 0; return formOpen(p, skill, f) ? f : 0; };
/** De vaardigheid zoals ze nu ingesteld staat, met de cijfers en de tekst van de gekozen variant. */
export const skillNow = (p, skill, form = formOf(p, skill)) => (form ? { ...skill, ...skill.forms[form - 1], form } : skill);
export function setForm(p, id, form) {
  const skill = CLASSES[p.cls].skills.find((s) => s.id === id);
  if (!skill || !formOpen(p, skill, form)) return false;
  p.forms[id] = form;
  return true;
}
export function rankSkill(p, id) {
  if (!canRank(p, id)) return false;
  if (MASTERY[id]) { p.master[id] = masterRank(p, id) + 1; p.skillPoints--; return true; }
  const skill = CLASSES[p.cls].skills.find((s) => s.id === id);
  p.ranks[id] = (skill ? activeRank(p, skill) : skillRank(p, id)) + 1;
  p.skillPoints--;
  return true;
}
export function respec(p, cls = p.cls) {
  const bonus = p.bonusSkill || 0;
  p.cls = cls;
  p.stats = { str: 0, agi: 0, int: 0, vit: 0, def: 0 };
  p.points = (p.level - 1) * POINTS_PER_LEVEL;
  p.ranks = {};
  p.master = {};
  p.skillPoints = p.level - 1 + bonus;
}

export function setCounts(p) {
  const n = {};
  for (const i of Object.values(p.gear)) if (i?.set) n[i.set] = (n[i.set] || 0) + 1;
  return n;
}

/** Hoeveel je van een eigenschap hebt: van je class, je eigen punten en elixers. Hieraan hangen de mijlpalen. */
export const ownStat = (p, k) => CLASSES[p.cls].base[k] + p.stats[k] + (p.elixirs?.[k] || 0) * ELIXIR_POINTS;
/** Rekent alles samen: class, punten, talenten, gear, sets, eten, zegen en het dorp. */
export function derive(p) {
  const c = CLASSES[p.cls];
  const t = { armorPct: 0, hpPct: 0, dmgPct: 0, takenPct: 0, critdmg: 0, crit: 0, haste: 0, spell: 0, leech: 0, cdr: 0, mana: 0, manaPct: 0, regen: 0, thorns: 0, fire: 0, ice: 0, poison: 0, shock: 0, speed: 0, gold: 0, magic: 0, xp: 0, pierce: 0, pet: 0, elite: 0, burn: 0, chill: 0, manashield: 0, back: 0, venom: 0, dodge: 0 };
  const total = { ...c.base };
  for (const k of Object.keys(STATS)) total[k] = ownStat(p, k);
  const add = (key, v) => { if (key in STATS) total[key] += v; else if (key in t) t[key] += v; };

  let armor = 0, hp = 0, weaponDmg = 5;
  const powers = new Set();
  for (const item of Object.values(p.gear)) {
    if (!item) continue;
    const s = itemStats(item);
    armor += s.armor || 0;
    hp += s.hp || 0;
    if (s.dmg) weaponDmg = s.dmg;
    for (const k of ['mana', 'spell', 'haste', 'critdmg', 'dmgPct']) t[k] += s[k] || 0;
    for (const [k, v] of Object.entries(allAffixes(item))) add(k, v);
    if (item.unique) powers.add(UNIQUES[item.unique].power);
  }
  const sets = setCounts(p);
  for (const [id, n] of Object.entries(sets)) {
    for (const [need, bonus] of Object.entries(SETS[id].bonus)) {
      if (n < need) continue;
      for (const [k, v] of Object.entries(bonus)) k === 'power' ? powers.add(v) : add(k, v);
    }
  }
  for (const passive of c.passives) {
    const r = skillRank(p, passive.id);
    if (r) for (const [k, v] of Object.entries(passive.per)) add(k, v * r);
  }
  for (const k of Object.keys(STATS)) MILES.forEach((need, i) => { if (ownStat(p, k) >= need) for (const [b, v] of Object.entries(MILESTONES[k][i].bonus)) add(b, v); });
  for (const [id, n] of Object.entries(p.master || {})) {
    for (const [k, v] of Object.entries(MASTERY[id].per)) add(k, v * n);
    if (n >= MASTER_MAX) powers.add(`m_${id}`);
  }
  if (p.food) for (const [k, v] of Object.entries(p.food.bonus)) add(k, v);
  if (p.rest) add('xp', p.rest.xp);
  if (p.bless) for (const [k, v] of Object.entries(p.bless.bonus)) add(k, v);
  for (const [k, v] of Object.entries(townBonus(p))) add(k, v);
  const home = p.house?.items || {};
  if (home.boekenkast) add('xp', 5);
  if (home.standbeeld) add('gold', 10);
  if (home.mand) add('pet', 20);
  if (home.trofeeen) add('elite', p.bosses.length + p.giants.length);
  // Elk groot vuur dat over zee weer brandt
  for (const [k, v] of Object.entries(FIRE)) add(k, v * (p.vuren?.length || 0));
  // Wat een gespaarde eindbaas je geeft
  for (const [z, w] of Object.entries(p.ways || {})) if (w.genade) for (const [k, v] of Object.entries(WAYS[ZONES[z].dungeon.boss].gift.bonus)) add(k, v);

  const kind = p.gear.weapon?.kind;
  const weapon = WEAPONS[kind] || { ...WEAPONS.zwaard, name: 'Vuisten', range: 2.2, dmg: 0.6 };
  const mainFactor = (k) => 1 + total[k] * POINT.main;
  const affinity = c.affinity.includes(kind) ? 1.1 : 1;
  const more = 1 + t.dmgPct / 100;
  armor = (armor + 2 * total.def) * (1 + total.def * POINT.def) * (1 + t.armorPct / 100);
  return {
    ...t, total, powers, sets, weapon, kind,
    maxHp: Math.round((90 + 8 * (p.level - 1) + hp) * (1 + total.vit * POINT.vit) * (1 + t.hpPct / 100)),
    maxMana: Math.round(60 + 2 * (p.level - 1) + total.int * 3 + t.mana),
    manaRegen: (3 + 0.05 * p.level + total.int * 0.03) * (1 + t.manaPct / 100),
    dmg: weaponDmg * mainFactor(weapon.stat) * affinity * more, // per klap
    // Vaardigheden rekenen met je hoofdeigenschap en los van de snelheid van het wapen.
    power: (weaponDmg / weapon.dmg) * mainFactor(c.main) * more * (1 + t.spell / 100),
    armor: Math.round(armor),
    crit: clamp(0.05 + Math.min(80, total.agi) * 0.002 + Math.max(0, total.agi - 80) * 0.0008 + t.crit / 100 + (weapon.crit || 0), 0, 0.75),
    critMult: 1.8 + t.critdmg / 100,
    hasteMult: 1 + Math.min(1, t.haste / 100),
    cdMult: 1 - Math.min(0.5, t.cdr / 100),
    moveSpeed: 6.6 * (1 + Math.min(0.6, t.speed / 100)),
    dodgeChance: Math.min(0.4, t.dodge / 100),
    takenMult: Math.max(0.4, 1 - t.takenPct / 100 - (powers.has('titan') ? 0.12 : 0)),
    block: p.gear.offhand?.kind === 'schild' ? 0.8 : weapon.ranged ? 0 : 0.45,
    backMult: 1 + (weapon.back || 0) + t.back / 100,
  };
}

/** Hoe hoger het level van de vijand, hoe meer pantser je nodig hebt voor dezelfde bescherming. */
export const armorReduction = (armor, mobLevel) => armor / (armor + (70 + 16 * Math.min(FIRST_LAND, mobLevel)) * Math.exp(0.05 * beyond(mobLevel)));
export const incomingDamage = (raw, mobLevel, p, d) =>
  Math.max(1, Math.round(raw * damageTakenFactor(mobLevel, p.level) * (1 - armorReduction(d.armor, mobLevel)) * d.takenMult));
/** Gif en vuur bijten deels door je pantser heen. Op de eilanden over zee, waar elke klap zwaarder is, telt je pantser bijna helemaal mee. */
export const dotDamage = (raw, mobLevel, p, d) =>
  Math.max(1, Math.round(raw * damageTakenFactor(mobLevel, p.level) * (1 - armorReduction(d.armor, mobLevel) * (0.6 + 0.035 * Math.min(10, beyond(mobLevel)))) * d.takenMult));

/** Geeft het aantal gewonnen levels terug. */
export function addXp(p, amount) {
  if (p.level >= MAX_LEVEL) { p.xp = 0; return 0; }
  p.xp += amount;
  let gained = 0;
  while (p.level < MAX_LEVEL && p.xp >= xpNeeded(p.level)) {
    p.xp -= xpNeeded(p.level);
    p.level++;
    p.points += POINTS_PER_LEVEL;
    p.skillPoints++;
    gained++;
  }
  return gained;
}

/** Op welke plek een voorwerp komt: een ring gaat naar de lege of de zwakste plek. */
export function slotFor(p, item) {
  if (item.slot !== 'ring') return item.slot;
  if (!p.gear.ring) return 'ring';
  if (!p.gear.ring2) return 'ring2';
  return itemPower(p.gear.ring, p.cls) <= itemPower(p.gear.ring2, p.cls) ? 'ring' : 'ring2';
}

export function equip(p, id) {
  const i = p.bag.findIndex((x) => x.id === id);
  if (i < 0 || !canWear(p, p.bag[i])) return false;
  const item = p.bag[i], slot = slotFor(p, item);
  const old = p.gear[slot];
  p.gear[slot] = item;
  if (old) p.bag[i] = old;
  else p.bag.splice(i, 1);
  return true;
}
export function unequip(p, slot) {
  if (!p.gear[slot] || bagFull(p)) return false;
  p.bag.push(p.gear[slot]);
  p.gear[slot] = null;
  return true;
}
/** Word je sterker van dit stuk? Zolang je het level nog niet hebt, telt het niet als verbetering. */
export const isUpgrade = (p, item) => canWear(p, item) && wouldHelp(p, item);
/** Hetzelfde, maar dan los van je level: ook voor wat je pas later kunt dragen. */
export const wouldHelp = (p, item) => dressed(p, slotFor(p, item), item) > might(p) * 1.0005;

/** Beloning van een opdracht in echte getallen. */
export function questReward(q, p) {
  return { ...q.reward, xp: Math.round((q.reward.xp || 0) * xpWorth(q.level)), gold: Math.round((q.reward.gold || 0) * (12 + q.level * 9) * (q.bounty ? bountyFactor(p) : 1)) };
}
export { ITEM_TYPES, SLOTS };
