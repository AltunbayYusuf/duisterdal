// Groeien: het level van gear telt het zwaarst, punten maken het verschil, en zwaardere kerkers geven betere buit.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { CLASSES } from '../src/data/classes.js';
import { HARD } from '../src/data/hard.js';
import { AFFIXES, MILES, MILESTONES, RARITY_ORDER, STATS, UNIQUES } from '../src/data/items.js';
import { MOBS } from '../src/data/mobs.js';
import { STORY, ZONES } from '../src/data/zones.js';
import { bossTable, chestLoot, dropLoot, dungeonLuck } from '../src/game/loot.js';
import { Game } from '../src/game/game.js';
import { makeMob } from '../src/game/mobs.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { mulberry } from '../src/core/util.js';

const CLS = Object.keys(CLASSES), stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const start = (cls, level) => { const p = R.newPlayer(cls); p.level = level; p.points = (level - 1) * R.POINTS_PER_LEVEL; return new Game({ stage, player: p, ui: new Proxy({}, { get: () => () => {} }), world }); };
const kindOf = (type, cls) => (type === 'weapon' ? CLASSES[cls].weapon : type === 'offhand' ? CLASSES[cls].offhand || 'koker' : undefined);
/** Gemiddelde kracht van een soort stuk, als level van een gewoon stuk. */
const power = (type, level, rarity, cls, n = 8) => { const rng = mulberry(level * 31 + type.length); let s = 0; for (let i = 0; i < n; i++) s += R.itemPower(R.makeItem(level, rarity, { type, kind: kindOf(type, cls), cls, rng }), cls); return s / n; };
/** Verdeelt alle punten zoals een speler dat zou doen. */
const spend = (p) => { const n = p.points, m = CLASSES[p.cls].main; p.stats[m] += Math.round(n * 0.55); p.stats.vit += Math.round(n * 0.35); p.stats.def += n - Math.round(n * 0.55) - Math.round(n * 0.35); p.points = 0; return p; };
const wear = (p, rarity) => { const rng = mulberry(p.level); for (const s of Object.keys(p.gear)) { const type = R.SLOTS[s].type; if (type !== 'offhand' || CLASSES[p.cls].offhand) p.gear[s] = R.makeItem(p.level, rarity, { type, kind: kindOf(type, p.cls), cls: p.cls, rng }); } return p; };

test('het level telt zwaarder dan de zeldzaamheid: gewoon van een hoog level verslaat legendarisch van een laag level', () => {
  for (const cls of CLS) for (const type of R.ITEM_TYPES) {
    if (type === 'offhand' && !CLASSES[cls].offhand) continue;
    for (const L of [5, 12, 20, 28]) {
      const at = `${cls} ${type} L${L}`, by = RARITY_ORDER.map((r) => power(type, L, r, cls));
      for (let i = 1; i < by.length; i++) assert.ok(by[i] > by[i - 1], `${at}: ${RARITY_ORDER[i]} hoort sterker te zijn dan ${RARITY_ORDER[i - 1]} (${by.map((v) => v.toFixed(1))})`);
      assert.ok(power(type, L + 11, 'gewoon', cls) > by[4], `${at}: gewoon van level ${L + 11} verliest van legendarisch (${by[4].toFixed(1)})`);
    }
  }
  // Een heel stel bij elkaar: legendarisch is een handvol levels waard, geen twintig
  for (const cls of CLS) for (const L of [10, 20, 30]) {
    const own = spend(R.newPlayer(cls)), hero = (level, rarity) => { const p = { ...structuredClone(own), level }; wear(p, rarity); p.level = L; p.points = (L - 1) * 3; return R.might(spend(p)); };
    assert.ok(hero(L, 'legendarisch') > hero(L + 2, 'gewoon') && hero(L, 'legendarisch') < hero(L + 9, 'gewoon'), `${cls} L${L}`);
  }
});

test('voor gear heb je het level nodig, en buit ligt nooit ver boven je', () => {
  const p = R.newPlayer('jager');
  p.level = 8;
  const later = R.makeItem(11, 'episch', { type: 'weapon', kind: 'boog' });
  p.bag.push(later);
  assert.equal(R.needLevel(later), 11);
  assert.ok(!R.canWear(p, later) && !R.isUpgrade(p, later) && R.wouldHelp(p, later), 'bewaren loont');
  assert.equal(R.equip(p, later.id), false);
  assert.ok(p.bag.includes(later));
  p.level = 11;
  assert.ok(R.isUpgrade(p, later) && R.equip(p, later.id) && p.gear.weapon === later);
  assert.equal(R.needLevel(R.makeItem(R.MAX_LEVEL + 4, 'mythisch', { type: 'ring' })), R.MAX_LEVEL, 'op het hoogste level mag je alles dragen');

  const g = start('jager', 6);
  g.put(0, 74, 0);
  for (let i = 0; i < 300; i++) dropLoot(g, makeMob(g, 'ridder', 5, 80, { level: 30, elite: true }));
  for (let i = 0; i < 40; i++) chestLoot(g, { x: 0, y: 5, z: 74, level: 30, zone: 'schaduw', big: true, dungeon: true });
  const list = g.drops.filter((d) => d.type === 'item').map((d) => d.item);
  assert.ok(list.length > 60 && list.every((i) => i.ilvl <= 6 + R.LOOT_AHEAD));
});

test('hoe zwaarder de kerker, hoe beter de kansen, en goede buit blijft zeldzaam', () => {
  const g = start('krijger', 20), good = (o) => (o.episch || 0) + (o.legendarisch || 0) * 6 + (o.mythisch || 0) * 30, top = (o) => (o.legendarisch || 0) + (o.mythisch || 0);
  for (const zone of STORY) for (let hard = 0; hard < HARD.length; hard++) {
    const o = R.odds(bossTable(hard), dungeonLuck(g, zone, hard));
    assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b, 0) - 100) < 1e-6);
    if (hard) assert.ok(good(o) > good(R.odds(bossTable(hard - 1), dungeonLuck(g, zone, hard - 1))) * 1.5, `${zone}: ${HARD[hard].name} hoort veel meer te geven`);
    const next = STORY[STORY.indexOf(zone) + 1];
    if (next) assert.ok(good(R.odds(bossTable(hard), dungeonLuck(g, next, hard))) > good(o), `${next} hoort meer te geven dan ${zone}`);
  }
  assert.ok(top(R.odds('boss', 0)) < 1, 'de eerste baas geeft bijna nooit legendarisch');
  assert.ok(top(R.odds('mob', 0)) < 0.1 && top(R.odds('chest', 0)) < 2);

  // Buiten vallen er weinig stukken: gewoon vijand voor gewoon vijand geteld
  g.put(0, 74, 0);
  for (let i = 0; i < 1500; i++) dropLoot(g, makeMob(g, 'spin', 5, 80, { level: 10 }));
  const list = g.drops.filter((d) => d.type === 'item').map((d) => d.item), epic = list.filter((i) => RARITY_ORDER.indexOf(i.rarity) > 2).length;
  assert.ok(list.length > 30 && list.length < 130, `${list.length} stukken van 1500 vijanden`);
  assert.ok(epic <= 4, `${epic} keer episch of beter`);
});

test('je eigen punten maken het verschil', () => {
  for (const cls of CLS) for (const [L, more] of [[10, 1.35], [20, 1.75], [30, 2.1]]) {
    const bare = wear({ ...R.newPlayer(cls), level: L }, 'ongewoon'), full = spend({ ...structuredClone(bare), points: (L - 1) * 3 }), a = R.might(bare), b = R.might(full);
    assert.ok(b > a * more, `${cls} L${L}: met punten maar ${(b / a).toFixed(2)} keer zo sterk`);
  }
  // Gear geeft geen kracht of vitaliteit meer
  for (const k of Object.keys(STATS)) assert.ok(!(k in AFFIXES));
  for (const u of Object.values(UNIQUES)) for (const k of Object.keys(u.affixes)) assert.ok(AFFIXES[k], `${u.name}: ${k}`);
  // Elke mijlpaal is een sprong die je merkt
  for (const cls of CLS) for (const k of Object.keys(STATS)) MILES.forEach((need, i) => {
    const p = { ...wear(R.newPlayer(cls), 'gewoon'), level: 20 }, at = (n) => { p.stats[k] = n - CLASSES[cls].base[k]; assert.equal(R.ownStat(p, k), n); return R.derive(p); };
    const [a, b, c] = [at(need - 2), at(need - 1), at(need)];
    for (const key of Object.keys(MILESTONES[k][i].bonus)) assert.ok(c[key] - b[key] > b[key] - a[key], `${k} ${need}: ${key}`);
  });
});

test('levelen kost steeds meer werk, en opdrachten groeien rustig mee', () => {
  let last = 0;
  for (let L = 1; L < R.MAX_LEVEL; L++) {
    const need = R.xpNeeded(L), kills = need / R.mobStats({ hp: 1, dmg: 1 }, L).xp;
    assert.ok(need > last, `level ${L}`);
    assert.ok(kills > (L < 3 ? 2 : 8) && kills < 200, `level ${L}: ${kills.toFixed(0)} vijanden`);
    last = need;
  }
  const slow = (L) => R.xpNeeded(L) / R.xpWorth(L);
  assert.ok(slow(1) === 1 && slow(5) > 2 && slow(20) > 2.8 && slow(20) < 3);
});

test('een held uit versie 2.10 houdt al zijn gear, met nieuwe cijfers', () => {
  const staff = { id: 'a', slot: 'weapon', kind: 'staf', ilvl: 9, rarity: 'legendarisch', affixes: { poison: 9, crit: 2.5, fire: 7, spell: 5.9 }, plus: 3, name: 'IJzeren staf van de Havik' };
  const mail = { id: 'b', slot: 'armor', ilvl: 12, rarity: 'episch', affixes: { thorns: 21, int: 3, vit: 3 }, plus: 0, name: 'Stalen harnas van de Egel', ench: { key: 'str', val: 4 }, lock: true };
  const ring = { id: 'c', slot: 'ring', ilvl: 8, rarity: 'episch', affixes: { str: 2, haste: 3.7, int: 3, regen: 1.6 }, plus: 0, name: 'IJzeren ring van het Leven' };
  const sun = { id: 'd', slot: 'weapon', kind: 'zwaard', ilvl: 22, rarity: 'legendarisch', affixes: { fire: 28, str: 6, poison: 16, spell: 11.4 }, plus: 0, unique: 'zonneklinge', name: 'Zonnekling' };
  const { sys, ...rest } = R.newPlayer('magier'), old = { ...rest, level: 9, xp: 300, gold: 1625, points: 2, stats: { str: 0, agi: 0, int: 14, vit: 8, def: 0 }, gear: { ...rest.gear, weapon: staff, armor: mail, ring }, bag: [sun], stash: [{ ...ring, id: 'e' }], elixirs: { vit: 2, int: 1 }, mercs: { dirk: { days: 1, bond: 5, gear: { armor: { ...mail, id: 'f' } } } }, wares: { mira: { until: 99, items: [ring] } } };
  assert.equal(sys, 3);
  const p = R.migrate(JSON.parse(JSON.stringify(old)));
  for (const [a, b] of [[staff, p.gear.weapon], [mail, p.gear.armor], [ring, p.gear.ring], [sun, p.bag[0]], [ring, p.stash[0]], [mail, p.mercs.dirk.gear.armor]]) {
    for (const k of ['name', 'slot', 'kind', 'ilvl', 'rarity', 'plus', 'unique', 'lock']) assert.equal(b[k], a[k], `${a.name}: ${k}`);
    assert.equal(Object.keys(b.affixes).length, Object.keys(a.affixes).length, `${a.name}: een bonus kwijt`);
    for (const [k, v] of Object.entries(b.affixes)) assert.ok(AFFIXES[k]?.on.includes(b.slot) && v > 0, `${a.name}: ${k}`);
  }
  assert.ok(p.gear.armor.ench.key === 'dmgPct' && p.gear.armor.ench.val > 0);
  assert.ok(p.gear.armor.ilvl > p.level, 'wat je droeg, blijf je dragen');
  assert.deepEqual([p.level, p.xp, p.gold, p.points, p.fresh3, p.wares], [9, 300, 1625, 5, true, {}], 'per elixer een punt erbij');
  assert.ok(R.derive(p).dmg > 0 && R.derive(p).maxHp > 100);
  delete p.fresh3;
  const again = R.migrate(JSON.parse(JSON.stringify(p)));
  assert.deepEqual([again.gear, again.points, again.fresh3], [p.gear, 5, undefined], 'omzetten gebeurt maar één keer');
  // De buit in de wereld van een nieuw spel klopt ook meteen
  assert.equal(R.newPlayer('jager').fresh3, undefined);
  assert.ok(Object.values(MOBS).length && Object.values(ZONES).length);
});
