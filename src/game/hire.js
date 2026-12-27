// Huurlingen, de rekenkant: wat ze kosten, wat ze dragen en hoe goed jullie elkaar kennen. Draait zonder 3D.
import * as R from './rules.js';
import { CLASSES } from '../data/classes.js';
import { BONDS, BOND_POWER, BOND_PRICE, HIRE_DAY, HIRE_MAX, MERCS, WEARS } from '../data/mercs.js';

const NEW = { gear: {}, bond: 0, days: 0 };
/** Alles wat je van een huurling bewaart. */
export const known = (p, id) => p.mercs[id] || NEW;
const own = (p, id) => (p.mercs[id] ||= { gear: {}, bond: 0, days: 0 });

/** Zit deze huurling al bij het vuur? */
export const isOpen = (p, id) => !MERCS[id].after || p.bosses.includes(MERCS[id].after);
export const bondRank = (p, id) => BONDS.filter((b) => known(p, id).bond >= b.at).length - 1;

const round = (n) => Math.round(n / 5) * 5;
export const dayPrice = (p, id) => round((60 + 55 * p.level + 3 * p.level ** 2) * MERCS[id].price * (1 - BOND_PRICE * bondRank(p, id)));
/** Drie dagen tegelijk is goedkoper dan drie keer een dag. */
export const hirePrice = (p, id, days) => round(dayPrice(p, id) * (days >= 3 ? days * 0.87 : days));
/** Hoeveel dagen kun je er nu nog bij kopen? */
export const roomFor = (p, id, days) => (p.hire?.id === id ? p.hire.left : 0) + days * HIRE_DAY <= HIRE_MAX * HIRE_DAY;

/** Resterende tijd als minuten en tellen. */
export const clock = (left) => `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;

// ---------- Gear ----------
const plain = (slot, ilvl, kind) => ({ slot, kind, ilvl, rarity: 'gewoon', affixes: {}, plus: 0 });
/** Een huurling is voor de spelregels een speler van jouw level, met zijn eigen kleren of die van jou. */
export function asPlayer(p, id) {
  const M = MERCS[id], L = Math.max(1, p.level - 2), stats = { str: 0, agi: 0, int: 0, vit: 0, def: 0 }, gear = {};
  for (const [k, f] of Object.entries(M.points)) stats[k] = Math.round((p.level - 1) * R.POINTS_PER_LEVEL * f);
  for (const slot of WEARS) gear[slot] = known(p, id).gear[slot] || (slot === 'cape' ? null : plain(slot, L, slot === 'weapon' ? M.weapon : undefined));
  return { cls: M.cls, level: p.level, stats, ranks: {}, gear, bosses: [], giants: [] };
}
export function mercStats(p, id) {
  const M = MERCS[id], d = R.derive(asPlayer(p, id)), more = 1 + BOND_POWER * bondRank(p, id), rate = d.hasteMult / d.weapon.speed;
  const dps = ((d.dmg * (1 + d.crit * (d.critMult - 1)) + d.fire + d.ice + d.shock + d.poison * 1.5) * rate) * M.dmg * more;
  return { ...d, dps, maxHp: Math.round(d.maxHp * M.hp * more) };
}
export const canWear = (id, item) => WEARS.includes(item.slot) && (item.slot !== 'weapon' || CLASSES[MERCS[id].cls].affinity.includes(item.kind));
/** Is dit beter dan wat de huurling nu draagt? */
export const betterFor = (p, id, item) => canWear(id, item) && R.isUpgrade(asPlayer(p, id), item);

export function giveItem(p, id, itemId) {
  const i = p.bag.findIndex((x) => x.id === itemId), item = p.bag[i];
  if (!item || !canWear(id, item) || !R.canWear(p, item)) return false;
  const { gear } = own(p, id), old = gear[item.slot];
  gear[item.slot] = item;
  if (old) p.bag[i] = old; else p.bag.splice(i, 1);
  return true;
}
export function takeItem(p, id, slot) {
  const { gear } = own(p, id);
  if (!gear[slot] || R.bagFull(p)) return false;
  p.bag.push(gear[slot]);
  delete gear[slot];
  return true;
}
/** Wat je in je tas hebt en zelf niet beter kunt gebruiken, het beste eerst. */
export const spare = (p, id) => { const { cls } = MERCS[id]; return p.bag.filter((i) => !i.lock && !R.isUpgrade(p, i) && betterFor(p, id, i)).sort((a, b) => R.itemPower(b, cls) - R.itemPower(a, cls)); };
/** Geeft de huurling het beste dat jij niet nodig hebt. Geeft terug hoeveel stukken dat waren. */
export function giveBest(p, id) {
  let n = 0;
  for (let next; (next = spare(p, id)[0]); n++) giveItem(p, id, next.id);
  return n;
}

// ---------- Elkaar leren kennen ----------
/** Samen vijanden verslaan schept een band. Geeft de nieuwe stap terug, of null. */
export function addBond(p, id, n) {
  const was = bondRank(p, id);
  own(p, id).bond += n;
  const now = bondRank(p, id);
  return now > was ? now : null;
}
/** Het afscheidscadeau hoort bij de hoogste stap. */
export const giftFor = (p, id) => R.makeItem(p.level, 'legendarisch', { type: MERCS[id].gift, cls: p.cls });
export const addDays = (p, id, days) => { own(p, id).days += days; };
