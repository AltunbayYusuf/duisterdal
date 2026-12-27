import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import * as trade from '../src/game/trade.js';
import * as town from '../src/game/town.js';
import * as Q from '../src/game/quests.js';
import { Stage } from '../src/gfx/stage.js';
import { spoilParts } from '../src/gfx/spoils.js';
import { Overworld } from '../src/world/overworld.js';
import { Game } from '../src/game/game.js';
import { makeMob } from '../src/game/mobs.js';
import { killMob, hurtPlayer } from '../src/game/combat.js';
import { chestLoot, spoilsOf, treasure } from '../src/game/loot.js';
import { buyMap, mapPrice } from '../src/game/hunt.js';
import { BOSSES, GIANTS, MOBS } from '../src/data/mobs.js';
import { AFFIXES, RARITY_ORDER } from '../src/data/items.js';
import { CLASSES } from '../src/data/classes.js';
import { NPCS } from '../src/data/quests.js';
import { STORY, ZONES } from '../src/data/zones.js';
import { BAG_PRICES, BAG_STEP, CRAFTS, DROPS, ELIXIR_POINTS, FEATHER_MAX, SPOILS, TREASURES, TROPHY, spoilValue } from '../src/data/spoils.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const quiet = new Proxy({}, { get: () => () => {} });
const start = (cls = 'krijger', level = 1, more = {}) => { const p = R.newPlayer(cls); while (p.level < level) R.addXp(p, 400); return new Game({ stage, player: Object.assign(p, more), ui: quiet, world }); };
const play = (g, seconds, input = () => ({})) => { for (let t = 0; t < seconds; t += 1 / 30) g.update(1 / 30, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...input(t) }); };
const shops = Object.keys(NPCS).filter((n) => NPCS[n].does === 'shop');

test('elke vijand laat iets vallen dat goud waard is, en elk stuk is ergens te vinden', () => {
  for (const k of Object.keys(MOBS)) { if (k === 'schatgoblin') continue; assert.equal(DROPS[k]?.length, 2, `${k} laat niets vallen`); for (const id of DROPS[k]) assert.ok(SPOILS[id], `${k}: ${id} bestaat niet`); }
  for (const k of [...Object.keys(BOSSES), ...Object.keys(GIANTS)]) assert.ok(TROPHY[k], `${k} heeft geen trofee`);
  const found = new Set([...Object.values(DROPS).flat(), ...Object.values(TROPHY), ...TREASURES]);
  for (const [id, s] of Object.entries(SPOILS)) {
    assert.ok(found.has(id), `${id} is nergens te vinden`);
    assert.ok(spoilValue(id) > 0 && s.name && RARITY_ORDER.includes(s.rare), id);
    assert.ok(spoilParts(id).length, `${id} heeft geen vorm`);
  }
});

test('hoe zeldzamer, hoe meer goud, voor buit en voor gear', () => {
  for (const zone of STORY) {
    const mean = (rare) => { const l = Object.keys(SPOILS).filter((k) => SPOILS[k].zone === zone && SPOILS[k].rare === rare).map(spoilValue); return l.length ? l.reduce((a, b) => a + b) / l.length : null; };
    const row = RARITY_ORDER.map(mean).filter((v) => v !== null);
    assert.ok(row.length >= 3, zone);
    for (let i = 1; i < row.length; i++) assert.ok(row[i] > row[i - 1] * 1.4, `${zone}: ${row}`);
  }
  for (const level of [1, 12, 30]) { const row = RARITY_ORDER.map((r) => R.sellPrice(R.makeItem(level, r))); for (let i = 1; i < row.length; i++) assert.ok(row[i] > row[i - 1] * 1.4, `${row}`); }
  assert.ok(TREASURES.every((id, i) => !i || spoilValue(id) > spoilValue(TREASURES[i - 1])));
});

test('buit van vijanden en uit kisten raap je op en verkoop je in elke winkel', () => {
  const g = start('krijger', 12), { p } = g;
  for (let i = 0; i < 40; i++) killMob(g, makeMob(g, 'wolf', 60, 10, { level: 3 }));
  const c = world.interact.find((o) => o.kind === 'chest');
  chestLoot(g, { ...c, level: 5 });
  play(g, 0.2);
  const dropped = g.drops.filter((d) => d.type === 'spoil');
  assert.ok(dropped.some((d) => d.id === 'wolvenvacht') && dropped.some((d) => SPOILS[d.id].value), 'geen buit van wolven of uit de kist');
  for (const d of dropped) g.pickup(d);
  for (const d of [...g.drops]) d.t = 999;
  play(g, 0.1);
  assert.equal(trade.have(p, 'wolvenvacht'), dropped.filter((d) => d.id === 'wolvenvacht').reduce((s, d) => s + d.n, 0));

  // Eén stuk, een hele soort, en alles tegelijk
  const gold = p.gold, n = trade.have(p, 'wolvenvacht'), all = trade.worth(p);
  assert.equal(trade.sellSpoil(g, 'wolvenvacht', 1), spoilValue('wolvenvacht'));
  assert.equal(trade.have(p, 'wolvenvacht'), n - 1);
  p.spoils.knortand = 1; p.spoils.barnsteen = 2;
  trade.keep(p, 'barnsteen');
  trade.sellSpoils(g);
  assert.equal(p.gold, gold + all, 'de opbrengst klopt niet');
  assert.deepEqual(p.spoils, { knortand: 1, barnsteen: 2 }, 'een trofee of iets op slot is mee verkocht');
  assert.equal(p.tally.sold, all);
  // Terugkopen kost precies wat je kreeg
  trade.buyBackSpoil(g, 'buit:wolvenvacht');
  assert.equal(trade.have(p, 'wolvenvacht'), n);
  assert.equal(p.gold, gold + all - n * spoilValue('wolvenvacht'));
});

test('in de Afgrond past de buit bij het level, niet bij het soort vijand', () => {
  for (const kind of Object.keys(DROPS)) for (const level of [1, 6, 9, 13, 20, 29]) for (let i = 0; i < 4; i++) for (const id of spoilsOf(kind, level)) assert.ok(ZONES[SPOILS[id].zone].levels[0] <= level + 2, `${kind} van level ${level} laat ${SPOILS[id].name} vallen`);
  assert.deepEqual(spoilsOf('ridder', 28), DROPS.ridder);
});

test('met de knoppen in de winkel verkoop je nooit iets dat je nog kunt gebruiken', () => {
  const g = start('jager', 10), { p } = g, worse = R.makeItem(1, 'episch', { cls: 'jager', type: 'helm' }), better = R.makeItem(14, 'episch', { cls: 'jager', type: 'armor' }), set = R.makeItem(2, 'episch', { cls: 'jager', set: 'wolf' }), locked = R.makeItem(1, 'gewoon', { type: 'boots' });
  p.gear.helm = R.makeItem(12, 'episch', { cls: 'jager', type: 'helm' });
  p.gear.boots = R.makeItem(12, 'episch', { cls: 'jager', type: 'boots' });
  locked.lock = true;
  p.bag = [worse, better, set, locked, R.makeItem(1, 'gewoon', { type: 'boots' })];
  town.sellJunk(g);
  assert.deepEqual(p.bag, [worse, better, set, locked]);
  town.sellJunk(g, 'episch');
  assert.deepEqual(p.bag, [better, set, locked]);
});

test('smid Bram kan elk recept maken, voor elke class, en doorverkopen levert niets op', () => {
  for (const cls of Object.keys(CLASSES)) {
    const g = start(cls, 5), { p } = g;
    for (const [id, c] of Object.entries(CRAFTS)) {
      const cost = R.craftPrice(id) + Object.entries(c.need).reduce((s, [k, n]) => s + n * spoilValue(k), 0);
      assert.equal(trade.craft(g, id), undefined, 'zonder buit lukt het niet');
      p.bag = []; p.gold = 1e6; p.spoils = { ...c.need };
      const i = trade.craft(g, id);
      assert.ok(i, id);
      for (const k of Object.keys(i.affixes)) assert.ok(AFFIXES[k].on.includes(i.slot), `${id}: ${k} hoort niet op ${i.slot}`);
      assert.deepEqual(p.spoils, {}, 'de buit is niet opgebruikt');
      assert.ok(R.sellPrice(i) < cost, `${id} kost ${cost} en brengt ${R.sellPrice(i)} op`);
      assert.equal(R.equip(p, i.id), i.ilvl <= 5, 'wat Bram maakt, draag je pas als je het level hebt');
      p.level = R.MAX_LEVEL;
      assert.ok(p.gear[i.slot] === i || R.equip(p, i.id), `${cls} kan ${id} niet dragen`);
      p.level = 5;
    }
  }
});

test('een setrecept maakt steeds het deel dat je nog mist', () => {
  const g = start('schurk', 10), { p } = g, slots = new Set();
  p.gold = 1e6;
  for (let i = 0; i < 5; i++) { p.spoils = { ...CRAFTS.setbos.need }; slots.add(trade.craft(g, 'setbos').slot); }
  assert.equal(slots.size, 5);
});

test('bijzondere waren: topstukken liggen een dag klaar, en alles doet wat er staat', () => {
  assert.ok(shops.length >= 2);
  const g = start('magier', 15), { p } = g;
  p.gold = 1e6;
  for (const n of shops) {
    const top = trade.wares(g, n);
    assert.equal(top.length, 3);
    assert.deepEqual(trade.wares(g, n), top);
    assert.ok(['episch', 'legendarisch'].includes(top[0].rarity) && top.slice(1).every((i) => i.rarity === 'zeldzaam'), 'één echt topstuk per dag');
    for (const i of top) assert.ok(i.ilvl <= p.level + R.LOOT_AHEAD && trade.warePrice(i) > R.sellPrice(i) * 4);
  }
  const later = new Game({ stage, player: JSON.parse(JSON.stringify(p)), ui: quiet, world });
  assert.deepEqual(trade.wares(later, shops[0]).map((i) => i.id), trade.wares(g, shops[0]).map((i) => i.id), 'na het laden liggen er andere');
  const [first] = trade.wares(g, shops[0]);
  trade.buyWare(g, shops[0], first.id);
  assert.ok(p.bag.includes(first) && !trade.wares(g, shops[0]).includes(first));
  p.time += 900;
  assert.equal(trade.wares(g, shops[0]).length, 3, 'de volgende dag ligt er nieuw spul');

  const size = R.bagSize(p);
  for (let i = 0; i < 9; i++) trade.buyBag(g);
  assert.equal(R.bagSize(p), size + BAG_PRICES.length * BAG_STEP);
  p.bag = Array.from({ length: R.bagSize(p) }, () => R.makeItem(1, 'gewoon'));
  assert.ok(R.bagFull(p));

  const before = R.derive(p).total.int, price = trade.elixirPrice(p);
  trade.buyElixir(g, 'int');
  assert.equal(R.derive(p).total.int, before + ELIXIR_POINTS);
  assert.ok(trade.elixirPrice(p) > price);
  const essence = p.essence;
  trade.buyEssence(g);
  assert.equal(p.essence, essence + trade.ESSENCE_PACK);
});

test('een feniksveer redt je leven en je goud', () => {
  const g = start('krijger', 8), { p, me } = g;
  p.gold = 5000;
  for (let i = 0; i < 5; i++) trade.buyFeather(g);
  assert.equal(p.feathers, FEATHER_MAX);
  g.put(70, 40);
  play(g, 0.2);
  const gold = p.gold;
  me.inv = 0;
  g.d.dodgeChance = 0;
  hurtPlayer(g, 99999, 8);
  assert.ok(!me.dead && me.hp > g.d.maxHp * 0.5, 'de veer werkt niet');
  assert.equal(p.gold, gold);
  assert.equal(p.feathers, FEATHER_MAX - 1);
  p.feathers = 0;
  me.inv = 0;
  g.d.dodgeChance = 0;
  hurtPlayer(g, 99999, 8);
  assert.ok(me.dead, 'zonder veer ga je gewoon dood');
});

test('een schatkaart wijst naar een plek waar je kunt komen, en graven loont', () => {
  const foot = world.onFoot();
  for (const level of [1, 8, 15, 24, 33]) {
    const g = start('krijger', level), { p } = g, top = STORY.filter((z) => ZONES[z].levels[0] <= level).slice(-2);
    p.gold = 1e6;
    buyMap(g);
    const { hunt } = p, paid = 1e6 - p.gold;
    assert.equal(paid, mapPrice(level));
    assert.ok(top.includes(hunt.zone), `level ${level} moet naar ${hunt.zone}`);
    assert.ok(foot(hunt.x, hunt.z) && world.space.free(hunt.x, hunt.z, 0.5, world.terrain.height(hunt.x, hunt.z)));
    buyMap(g);
    assert.equal(p.gold, 1e6 - paid, 'een tweede kaart kan pas als de eerste op is');
    // Verder met een bewaard spel: het kruis staat er nog
    const h = new Game({ stage, player: JSON.parse(JSON.stringify(p)), ui: quiet, world });
    world.removeThing(g.cross);
    // Van minstens een van de acht kanten kun je erbij; aan een kant kan een rots of een boom staan
    assert.ok([0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
      const yaw = k * Math.PI / 4;
      h.put(hunt.x + Math.sin(yaw) * 1.5, hunt.z + Math.cos(yaw) * 1.5);
      play(h, 0.1, () => ({ yaw }));
      return h.target?.kind === 'schat';
    }), `het kruis op ${hunt.x}, ${hunt.z} is niet op te graven`);
    // Soms wordt de schat bewaakt; met kale gear overleef je dat niet altijd, en hier gaat het om wat erin zit
    h.me.inv = 1e9;
    h.interact();
    play(h, 2);
    assert.equal(h.p.hunt, null);
    assert.ok(!h.me.dead);
    assert.ok(h.drops.filter((d) => d.type === 'item').length + h.p.bag.length >= 2 && Object.keys(h.p.spoils).length, 'de kist is leeg');
    play(h, 26);
    assert.ok(!world.interact.some((o) => o.kind === 'leeg' || o.kind === 'schat'), 'het kruis of de kist blijft liggen');
  }
  // Wat er gemiddeld in zit, brengt meer op dan de kaart kost, maar geen fortuin
  for (const level of [5, 20, 32]) {
    const g = start('krijger', level), n = 150;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      chestLoot(g, { x: 0, y: 5, z: 0, level, zone: STORY.filter((z) => ZONES[z].levels[0] <= level).at(-1), big: true });
      play(g, 0.6);
      for (const d of g.drops) sum += d.type === 'gold' ? d.n : d.type === 'item' ? R.sellPrice(d.item) : d.type === 'spoil' ? d.n * spoilValue(d.id) : 0;
      for (const d of g.drops) d.t = 999;
      play(g, 0.05);
    }
    const ratio = sum / n / mapPrice(level);
    assert.ok(ratio > 1.1 && ratio < 3, `level ${level}: een kist van ${Math.round(sum / n)} voor een kaart van ${mapPrice(level)}`);
  }
});

test('schatten zijn meestal bescheiden en heel soms een fortuin', () => {
  const n = 20000, got = {};
  for (let i = 0; i < n; i++) { const id = treasure(180, 0); got[id] = (got[id] || 0) + 1; }
  const mean = Object.entries(got).reduce((s, [id, k]) => s + spoilValue(id) * k, 0) / n;
  assert.ok(mean > 120 && mean < 420, `gemiddeld ${mean}`);
  assert.ok(Object.keys(got).length >= 4);
  assert.ok((got.ster || 0) / n < 0.01);
});

test('opdrachten over handel, en een spel van voor de handel laden', () => {
  const g = start('krijger', 4), { p } = g;
  Q.accept(g, 'd1'); Q.accept(g, 'd2');
  p.spoils = { slijmklodder: 20, ...CRAFTS.wolvenmantel.need };
  p.gold = 5000;
  trade.craft(g, 'wolvenmantel');
  assert.ok(Q.isReady(p, 'd2'));
  trade.sellSpoil(g, 'slijmklodder', 8);
  assert.ok(Q.isReady(p, 'd1'));

  const old = JSON.parse(JSON.stringify(R.newPlayer('jager')));
  old.level = 20; old.gold = 900;
  for (const k of ['spoils', 'found', 'kept', 'crafted', 'wares', 'bagUps', 'elixirs', 'feathers', 'hunt']) delete old[k];
  const h = new Game({ stage, player: R.migrate(old), ui: quiet, world });
  trade.gain(h, 'wolvenvacht', 2);
  trade.sellSpoils(h);
  assert.equal(h.p.gold, 900 + 2 * spoilValue('wolvenvacht'));
  assert.equal(R.bagSize(h.p), 40);
  assert.equal(trade.wares(h, 'mira').length, 3);
});
