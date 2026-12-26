// Pure spelregels, zonder 3D of scherm. Hierop draaien de tests.
import { RARITIES, RARITY_ORDER, WEAPONS, OFFHANDS, TIERS, STATS, SLOTS, ITEM_TYPES, TYPE_NAMES, LOOT, AFFIXES, SUFFIX, UNIQUES, SETS, SET_TYPES } from '../data/items.js';
import { CLASSES, MAX_RANK, FORM_RANKS } from '../data/classes.js';
import { BAG_STEP, CRAFTS, ELIXIR_POINTS } from '../data/spoils.js';
import { ZONES } from '../data/zones.js';
import { bonus as townBonus, bountyFactor, sellFactor, smithFactor } from './village.js';
import { pick, weighted, clamp } from '../core/util.js';

export const BAG_SIZE = 40;
/** Zoveel vakjes heeft je tas nu; je kunt haar in de winkel laten vergroten. */
export const bagSize = (p) => BAG_SIZE + (p.bagUps || 0) * BAG_STEP;
export const bagFull = (p) => p.bag.length >= bagSize(p);
export const STASH_SIZE = 60;
export const MAX_PLUS = 10;
export const POINTS_PER_LEVEL = 3;
export const MAX_LEVEL = 40;

export const xpNeeded = (level) => Math.round(42 * level ** 1.62);

// ---------- Vijanden ----------
export function mobStats(def, level, { elite = false } = {}) {
  const e = elite ? 1 : 0;
  return {
    maxHp: Math.round((22 + 6 * level + 6.2 * level * level) * def.hp * (1 + e * 1.6)),
    dmg: (5 + 2.5 * level + 0.4 * level * level) * def.dmg * (1 + e * 0.3),
    xp: Math.round((8 + 4 * level + 0.06 * level * level) * (0.6 + 0.4 * def.hp) * (1 + e * 2)),
    gold: Math.round(0.75 * (3 + 1.5 * level) * (0.6 + 0.4 * def.hp) * (1 + e * 3)), // de rest van de opbrengst zit in de buit
  };
}
export const BOSS_REWARD = 11; // zoveel keer de xp en het goud van een gewone mob

/** Vijanden boven jouw level slaan veel harder en incasseren meer. Dat maakt gebieden te gevaarlijk. */
export const damageTakenFactor = (mobLevel, level) => 1 + 0.12 * Math.max(0, mobLevel - level);
export const damageDealtFactor = (mobLevel, level) => Math.max(0.35, 1 - 0.05 * Math.max(0, mobLevel - level));
/** Vijanden ver onder jouw level geven nog maar weinig XP. */
export const xpFactor = (mobLevel, level) => Math.max(0.1, 1 - 0.12 * Math.max(0, level - mobLevel - 2));

// ---------- Voorwerpen ----------
export const tierOf = (ilvl) => TIERS.filter((t) => t.min <= ilvl).pop();
export const affixValue = (key, ilvl, roll = 1) => {
  const v = (AFFIXES[key].a + AFFIXES[key].b * ilvl) * roll;
  return AFFIXES[key].pct || key === 'regen' ? Math.max(0.1, Math.round(v * 10) / 10) : Math.max(1, Math.round(v));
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
    for (const [k, m] of Object.entries(u.affixes)) affixes[k] = affixValue(k, ilvl, 1.15 * m);
    fillAffixes(affixes, u.type, ilvl, RARITIES[rarity].affixes, rng);
    return { id: newId(), slot: u.type, kind: u.kind, ilvl, rarity, affixes, plus: 0, unique: opts.unique, name: u.name };
  }
  const type = opts.type || (opts.set ? pick(SET_TYPES, rng) : weighted({ weapon: 2.2, offhand: 1, helm: 1, armor: 1, gloves: 1, pants: 1, boots: 1, cape: 0.8, amulet: 0.7, ring: 1.1 }, rng));
  const kind = type === 'weapon' || type === 'offhand' ? opts.kind || kindFor(type, opts.cls, rng) : undefined;
  const affixes = {};
  const jewelry = type === 'ring' || type === 'amulet' || type === 'cape';
  fillAffixes(affixes, type, ilvl, RARITIES[rarity].affixes + (jewelry ? 1 : 0), rng, opts.cls);
  const tier = tierOf(ilvl).name;
  const base = (WEAPONS[kind] || OFFHANDS[kind])?.name || TYPE_NAMES[type];
  let name = `${tier} ${base.toLowerCase()}`;
  if (opts.set) name = `${base} ${SETS[opts.set].of}`;
  else if (rarity !== 'gewoon' && Object.keys(affixes).length) {
    const best = Object.keys(affixes).sort((a, b) => affixes[b] / affixValue(b, ilvl) - affixes[a] / affixValue(a, ilvl))[0];
    name += ` ${SUFFIX[best]}`;
  }
  const item = { id: newId(), slot: type, kind, ilvl, rarity, affixes, plus: 0, name };
  if (opts.set) item.set = opts.set;
  return item;
}

function fillAffixes(affixes, type, ilvl, count, rng, cls) {
  while (Object.keys(affixes).length < count) {
    const pool = affixPool(type, affixes);
    if (!Object.keys(pool).length) return;
    // De hoofdeigenschap van je class komt wat vaker voor.
    const main = CLASSES[cls]?.main;
    if (main && pool[main]) pool[main] *= 2;
    for (const s of ['str', 'agi', 'int']) if (main && s !== main && pool[s]) pool[s] *= 0.45;
    const k = weighted(pool, rng);
    affixes[k] = affixValue(k, ilvl, 0.8 + rng() * 0.45);
  }
}

/** Trekt zeldzaamheid uit een tabel; `luck` (procent betere buit) verhoogt de kans op beter spul. */
export function rollRarity(table, luck = 0, rng = Math.random) {
  const w = { ...LOOT[table] };
  for (const r of ['zeldzaam', 'episch', 'legendarisch', 'mythisch']) if (w[r]) w[r] *= 1 + luck / 100;
  return weighted(w, rng);
}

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
const SET_AFFIX = { helm: ['crit', 1.2], armor: ['regen', 1.3], gloves: ['haste', 1.2], pants: ['def', 1.3], boots: ['speed', 1.3] };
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
  for (const [k, roll] of c.set ? [['main', 1.2], ['vit', 1.2], SET_AFFIX[slot]] : Object.entries(c.affixes)) { const key = k === 'main' ? cls.main : k; affixes[key] = affixValue(key, ilvl, roll); }
  return { id: newId(), slot, kind, ilvl, rarity: c.rare, affixes, plus: 0, name: c.set ? `${base} ${SETS[c.set].of}` : c.of ? `${base} ${c.of}` : c.name, craft: id, ...(c.set ? { set: c.set } : {}) };
}
export const craftPrice = (id, p) => Math.round(((4 + 2.6 * craftLevel(id)) * RARITIES[CRAFTS[id].rare].price * 0.9 * smithFactor(p)) / 5) * 5;

/** De basiswaarden van een voorwerp, inclusief zeldzaamheid en smid-upgrades. */
export function itemStats(item) {
  const m = RARITIES[item.rarity].mult * (1 + 0.07 * item.plus);
  const L = item.ilvl;
  switch (item.slot) {
    case 'weapon': return { dmg: (6 + 3 * L) * WEAPONS[item.kind].dmg * m };
    case 'offhand':
      if (item.kind === 'boek') return { mana: (10 + 1.6 * L) * m, spell: (5 + 0.45 * L) * m };
      if (item.kind === 'koker') return { haste: (5 + 0.28 * L) * m, critdmg: (5 + 0.4 * L) * m };
      return { armor: (5 + 2.4 * L) * m, hp: (4 + 1.5 * L) * m };
    case 'helm': return { armor: (3 + 1.4 * L) * m };
    case 'armor': return { armor: (5 + 2.2 * L) * m, hp: (6 + 2.6 * L) * m };
    case 'gloves': return { armor: (2 + 0.9 * L) * m };
    case 'pants': return { armor: (3 + 1.6 * L) * m, hp: (3 + 1.2 * L) * m };
    case 'boots': return { armor: (2 + 1 * L) * m };
    case 'cape': return { armor: (1 + 0.7 * L) * m, hp: (3 + 1.2 * L) * m };
    case 'amulet': return { hp: (5 + 1.6 * L) * m, mana: (6 + 0.8 * L) * m };
    default: return { hp: (6 + 2 * L) * m };
  }
}

export const allAffixes = (item) => {
  const out = { ...item.affixes };
  if (item.ench) out[item.ench.key] = Math.round(((out[item.ench.key] || 0) + item.ench.val) * 10) / 10;
  return out;
};

export const affixName = (key) => (AFFIXES[key].pct ? '% ' : ' ') + AFFIXES[key].name;

const WORTH = { str: 3, agi: 3, int: 3, vit: 2.6, def: 1.8, crit: 5, critdmg: 1.3, haste: 4, spell: 2.5, leech: 9, cdr: 4, mana: 0.5, regen: 5, thorns: 0.5, fire: 1.4, ice: 1.4, poison: 1.4, shock: 1.4, speed: 4, gold: 0.4, magic: 0.7, xp: 1.4 };
/** Eén getal om voorwerpen snel mee te vergelijken. Met `cls` telt de eigen hoofdeigenschap mee. */
export function itemPower(item, cls) {
  const s = itemStats(item);
  const main = CLASSES[cls]?.main;
  let v = (s.dmg ? s.dmg / WEAPONS[item.kind].speed / 1.6 : 0) + (s.armor || 0) + (s.hp || 0) * 0.35 + (s.mana || 0) * 0.4 + (s.spell || 0) * 2 + (s.haste || 0) * 3 + (s.critdmg || 0) * 0.8;
  if (cls && item.slot === 'weapon' && !CLASSES[cls].affinity.includes(item.kind)) v *= 0.8;
  for (const [k, a] of Object.entries(allAffixes(item))) v += a * (WORTH[k] || 1) * (main && ['str', 'agi', 'int'].includes(k) && k !== main ? 0.15 : 1);
  if (item.unique) v *= 1.12;
  return Math.max(1, Math.round(v));
}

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
  const key = weighted(Object.keys(pool).length ? pool : { vit: 1 }, rng);
  item.ench = { key, val: affixValue(key, item.ilvl, 0.9 + rng() * 0.5) };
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
    stats: { str: 0, agi: 0, int: 0, vit: 0, def: 0 }, ranks: {}, forms: {},
    gear: { weapon, offhand, helm: null, armor: null, gloves: null, pants: null, boots: null, cape: null, amulet: null, ring: null, ring2: null },
    bag: [], stash: [], potions: { hp: 3, mana: 2 }, food: null,
    bosses: [], giants: [], visited: [], runes: [], chests: {}, kills: {}, tally: {}, achievements: [], pets: [], pet: null, horse: false, glider: null, routes: {}, hard: {}, omens: {},
    rod: 0, fishBook: {}, pantry: {}, dishes: {}, cooked: {}, picked: {}, house: null, rest: null,
    copied: null, spoils: {}, found: {}, kept: {}, crafted: {}, wares: {}, bagUps: 0, elixirs: {}, feathers: 0, hunt: null, riddles: {}, pages: [], mercs: {}, hire: null,
    village: { paid: {}, tax: 0, quiz: 0, asked: 0 }, bless: null,
    quests: { active: {}, done: [], bounties: 0, offers: {}, track: null }, abyss: 0, clock: 0.3, time: 0, home: 'dorp', seen: {}, tips: {}, bonusSkill: 0,
  };
}

/** Zet een bewaard spel van versie 1 om. De speler kiest daarna een class. */
export function migrate(s) {
  if (s.v === 2) {
    const base = newPlayer(s.cls, s.name);
    return { ...base, ...s, stats: { ...base.stats, ...s.stats }, gear: { ...base.gear, weapon: null, offhand: null, ...s.gear }, potions: { ...base.potions, ...s.potions }, quests: { ...base.quests, ...s.quests } };
  }
  const p = newPlayer('krijger', 'Held');
  const fix = (i) => i && { ...i, affixes: { ...i.affixes }, plus: i.plus || 0 };
  Object.assign(p, {
    level: s.level, xp: s.xp, gold: s.gold, points: (s.level - 1) * POINTS_PER_LEVEL, skillPoints: s.level - 1,
    potions: { hp: s.potions || 0, mana: 3 }, bosses: s.bosses || [], bag: (s.bag || []).map(fix), needsClass: true,
  });
  for (const k of ['weapon', 'helm', 'armor', 'boots', 'ring']) if (s.gear?.[k]) p.gear[k] = fix(s.gear[k]);
  for (const z of p.bosses) if (z === 'weide') p.horse = true;
  return p;
}

export const skillRank = (p, id) => p.ranks[id] || 0;
/** Een vaardigheid is bruikbaar vanaf haar level; rang 1 krijg je gratis. */
export const activeRank = (p, skill) => (p.level >= skill.at ? Math.max(1, skillRank(p, skill.id)) : 0);
export const canRank = (p, id) => {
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
  p.skillPoints = p.level - 1 + bonus;
}

export function setCounts(p) {
  const n = {};
  for (const i of Object.values(p.gear)) if (i?.set) n[i.set] = (n[i.set] || 0) + 1;
  return n;
}

/** Rekent alles samen: class, punten, talenten, gear, sets, eten, zegen en het dorp. */
export function derive(p) {
  const c = CLASSES[p.cls];
  const t = { armorPct: 0, dmgPct: 0, takenPct: 0, critdmg: 0, crit: 0, haste: 0, spell: 0, leech: 0, cdr: 0, mana: 0, manaPct: 0, regen: 0, thorns: 0, fire: 0, ice: 0, poison: 0, shock: 0, speed: 0, gold: 0, magic: 0, xp: 0, pierce: 0, pet: 0, elite: 0, burn: 0, chill: 0, manashield: 0, back: 0, venom: 0, dodge: 0 };
  const total = { ...c.base };
  for (const k of Object.keys(STATS)) total[k] += p.stats[k] + (p.elixirs?.[k] || 0) * ELIXIR_POINTS;
  const add = (key, v) => { if (key in STATS) total[key] += v; else if (key in t) t[key] += v; };

  let armor = 0, hp = 0, weaponDmg = 5;
  const powers = new Set();
  for (const item of Object.values(p.gear)) {
    if (!item) continue;
    const s = itemStats(item);
    armor += s.armor || 0;
    hp += s.hp || 0;
    if (s.dmg) weaponDmg = s.dmg;
    for (const k of ['mana', 'spell', 'haste', 'critdmg']) t[k] += s[k] || 0;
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
  if (p.food) for (const [k, v] of Object.entries(p.food.bonus)) add(k, v);
  if (p.rest) add('xp', p.rest.xp);
  if (p.bless) for (const [k, v] of Object.entries(p.bless.bonus)) add(k, v);
  for (const [k, v] of Object.entries(townBonus(p))) add(k, v);
  const home = p.house?.items || {};
  if (home.boekenkast) add('xp', 5);
  if (home.standbeeld) add('gold', 10);
  if (home.mand) add('pet', 20);
  if (home.trofeeen) add('elite', p.bosses.length + p.giants.length);

  const kind = p.gear.weapon?.kind;
  const weapon = WEAPONS[kind] || { ...WEAPONS.zwaard, name: 'Vuisten', range: 2.2, dmg: 0.6 };
  const mainFactor = (k) => 1 + total[k] * 0.03;
  const affinity = c.affinity.includes(kind) ? 1.1 : 1;
  const more = 1 + t.dmgPct / 100;
  armor = (armor + total.def * 3) * (1 + t.armorPct / 100);
  return {
    ...t, total, powers, sets, weapon, kind,
    maxHp: Math.round(100 + 8 * (p.level - 1) + total.vit * 10 + hp),
    maxMana: Math.round(60 + 2 * (p.level - 1) + total.int * 3 + t.mana),
    manaRegen: (3 + 0.05 * p.level + total.int * 0.03) * (1 + t.manaPct / 100),
    dmg: weaponDmg * mainFactor(weapon.stat) * affinity * more, // per klap
    // Vaardigheden rekenen met je hoofdeigenschap en los van de snelheid van het wapen.
    power: (weaponDmg / weapon.dmg) * mainFactor(c.main) * more * (1 + t.spell / 100),
    armor: Math.round(armor),
    crit: clamp(0.05 + total.agi * 0.002 + t.crit / 100 + (weapon.crit || 0), 0, 0.75),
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

export const armorReduction = (armor, mobLevel) => armor / (armor + 70 + 16 * mobLevel);
export const incomingDamage = (raw, mobLevel, p, d) =>
  Math.max(1, Math.round(raw * damageTakenFactor(mobLevel, p.level) * (1 - armorReduction(d.armor, mobLevel)) * d.takenMult));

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
  if (i < 0) return false;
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
export const isUpgrade = (p, item) => {
  const worn = p.gear[slotFor(p, item)];
  return itemPower(item, p.cls) > (worn ? itemPower(worn, p.cls) : 0);
};

/** Beloning van een opdracht in echte getallen. */
export function questReward(q, p) {
  return { ...q.reward, xp: Math.round((q.reward.xp || 0) * xpNeeded(q.level)), gold: Math.round((q.reward.gold || 0) * (12 + q.level * 9) * (q.bounty ? bountyFactor(p) : 1)) };
}
export { ITEM_TYPES, SLOTS };
