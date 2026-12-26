import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/game/rules.js';
import * as V from '../src/game/village.js';
import * as Q from '../src/game/quests.js';
import * as trade from '../src/game/trade.js';
import { answer, bless, collect, invest, scope } from '../src/game/mayor.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { PIECES, TOWER, towerSteps } from '../src/world/projects.js';
import { DOORS, SPOTS } from '../src/world/layout.js';
import { Game } from '../src/game/game.js';
import { hurtPlayer } from '../src/game/combat.js';
import { known } from '../src/game/fog.js';
import { CLASSES } from '../src/data/classes.js';
import { RARITY_ORDER } from '../src/data/items.js';
import { ACHIEVEMENTS, NPCS, QUESTS } from '../src/data/quests.js';
import { CRAFTS, SPOILS, spoilValue } from '../src/data/spoils.js';
import { BLESSINGS, DAY, FOLK, PARTS, PROJECTS, QUIZ, RANKS, TALK, TAX_DAYS } from '../src/data/village.js';
import { HOME_PRICE } from '../src/data/home.js';
import { buyHouse } from '../src/game/town.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), { space, terrain, village } = world;
const heard = [], ui = new Proxy({}, { get: (_, k) => (...a) => { heard.push([k, ...a]); } });
/** Alle prestaties zijn al binnen, anders krijg je er tussendoor goud voor. */
const player = (level = 10, gold = 0, cls = 'krijger') => { const p = R.newPlayer(cls); while (p.level < level) R.addXp(p, 400); return Object.assign(p, { gold, achievements: Object.keys(ACHIEVEMENTS) }); };
const paid = (p, k, ids = V.IDS) => { for (const id of ids) p.village.paid[id] = k; return p; };
const begin = (p) => new Game({ stage, player: p, ui, world });
const play = (g, seconds, input = () => ({})) => { for (let t = 0; t < seconds; t += 1 / 30) g.update(1 / 30, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...input(t) }); };
/** Echt lopen naar (x, z); geeft terug hoe ver je er nog vandaan bent. */
const walk = (g, x, z, seconds = 12, near = 0.35) => { for (let t = 0; t < seconds; t += 1 / 30) { const D = Math.hypot(x - g.me.x, z - g.me.z); if (D < near) break; play(g, 0.03, () => ({ mx: (x - g.me.x) / D, mz: (z - g.me.z) / D })); } return Math.hypot(x - g.me.x, z - g.me.z); };
/** Kijkt naar iets en geeft terug wat je dan met E zou doen. */
const facing = (g, o) => { play(g, 0.1, () => ({ yaw: Math.atan2(o.x - g.me.x, o.z - g.me.z) + Math.PI })); return g.target; };

/** Alles waar je vanaf het plein te voet kunt komen, in vakjes van 40 cm, met de hoogte erbij. */
function flood() {
  const C = 0.4, key = (i, j) => (i + 200) * 1000 + j + 200, queue = [[0, 22, space.floorAt(0, 8.8, 1e9)]], seen = new Set([key(0, 22)]);
  for (const [i, j, y] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const u = i + a, v = j + b, x = u * C, z = v * C, k = key(u, v);
    if (seen.has(k) || Math.hypot(x, z) > 52) continue;
    const h = space.floorAt(x, z, y + 0.62);
    if (h > y + 0.62 || h < y - 1.2 || !space.free(x, z, 0.36, h)) continue;
    seen.add(k);
    queue.push([u, v, h]);
  }
  return queue.map(([i, j, y]) => [i * C, j * C, y]);
}

test('betalen gaat in vier delen, op volgorde van wat het dorp aankan', () => {
  const p = player(10, 0), g = begin(p), all = V.IDS.reduce((s, id) => s + PROJECTS[id].price, 0);
  assert.ok(all > 80000 && all < 130000, `alles samen kost ${all}`);
  for (const id of V.IDS) assert.equal(V.partPrice(id) % 1, 0, `${id}: een deel is geen heel bedrag`);
  assert.equal(invest(g, 'tuin'), 0, 'zonder goud wordt er niets gebouwd');
  assert.deepEqual(p.village.paid, {});
  p.gold = 1000;
  assert.equal(invest(g, 'tuin'), 1);
  assert.equal(p.gold, 1000 - 225);
  assert.deepEqual([V.busy(p), V.count(p), V.rankName(p)], [['tuin'], 0, 'Gehucht']);
  p.gold = 1e6;
  assert.equal(invest(g, 'beeld'), 0, 'het standbeeld komt als laatste');
  assert.equal(p.gold, 1e6);
  // Alles bouwen in elke volgorde die mag
  const names = new Set([V.rankName(p)]);
  for (let turn = 0; turn < 60 && V.count(p) < V.IDS.length; turn++) { const can = V.IDS.filter((id) => V.canPay(p, id)); assert.ok(can.length, 'er valt niets meer te bouwen'); const id = can[turn % can.length]; assert.ok(invest(g, id) > 0); play(g, 0.1); names.add(V.rankName(p)); }
  assert.equal(p.tally.village, all);
  assert.deepEqual([...names], RANKS.map((r) => r.name), 'het dorp krijgt elke naam een keer');
  assert.equal(invest(g, 'tuin'), 0, 'wat klaar is hoef je niet nog eens te betalen');
  assert.ok(V.IDS.every((id) => !V.missing(p, id)));
});

test('het laatste deel is een feest: je staat erbij, iedereen kijkt, en Nel staat achter haar kraam', () => {
  const p = paid(player(8, 5000), 3, ['markt']), g = begin(p), nel = g.npcs.find((n) => n.id === 'nel');
  g.put(20, 0, 0);
  assert.ok(nel.away, 'Nel is er nog niet');
  heard.length = 0;
  assert.equal(invest(g, 'markt'), PARTS);
  play(g, 3);
  const at = village.view('markt');
  assert.ok(Math.hypot(g.me.x - at.x, g.me.z - at.z) < 0.6);
  assert.ok(heard.some(([k, t]) => k === 'banner' && t.includes('Marktplein')));
  assert.ok(!nel.away && nel.rig.group.visible && nel.y < 1, 'Nel staat op de grond');
  assert.ok(g.folk.list.every((f) => Math.hypot(f.x - at.x, f.z - at.z) < 9), 'niet iedereen kwam kijken');
  play(g, 8);
  assert.ok(heard.some(([k, t]) => k === 'banner' && t.includes('een dorp')), 'de nieuwe naam wordt omgeroepen');
  assert.ok(walk(g, 5.6, -5) < 0.4 && walk(g, 8.4, -5.8) < 0.8, 'je komt niet bij de kraam');
  assert.equal(facing(g, nel)?.id, 'nel');
  assert.ok(trade.wares(g, 'nel').length === 3);
});

test('met het marktplein en de smeltoven maak je nooit eindeloos goud', () => {
  const p = paid(player(30, 1e7), PARTS);
  assert.deepEqual([V.sellFactor(p), V.smithFactor(p), V.bountyFactor(p)], [1.1, 0.85, 1.3]);
  assert.deepEqual([R.cash(p, 100), R.cash(player(), 100)], [110, 100]);
  for (const v of [1, 7, 33, 415, 98765]) assert.ok(R.uncash(p, v) >= R.cash(p, v), 'terugkopen is goedkoper dan verkopen');
  for (const rare of RARITY_ORDER) for (const level of [1, 7, 15, 24, 30]) for (const slot of ['weapon', 'armor', 'ring']) {
    const i = R.makeItem(level, rare, { slot });
    assert.ok(R.cash(p, R.sellPrice(i)) < R.buyPrice(i), 'kopen en verkopen levert iets op');
    if (['episch', 'legendarisch'].includes(rare)) assert.ok(R.cash(p, R.sellPrice(i)) < trade.warePrice(i));
    for (; i.plus < 10; i.plus++) { const more = R.cash(p, R.sellPrice({ ...i, plus: i.plus + 1 })) - R.cash(p, R.sellPrice(i)); assert.ok(more < R.upgradePrice(i, p).gold, `${rare} level ${level} van +${i.plus} naar +${i.plus + 1}: ${more} tegen ${R.upgradePrice(i, p).gold}`); }
  }
  for (const cls of Object.keys(CLASSES)) {
    const g = begin(paid(player(12, 1e7, cls), PARTS));
    for (const [id, c] of Object.entries(CRAFTS)) {
      const cost = R.craftPrice(id, g.p) + R.cash(g.p, Object.entries(c.need).reduce((s, [k, n]) => s + n * spoilValue(k), 0));
      g.p.bag = []; g.p.spoils = { ...c.need };
      const i = trade.craft(g, id);
      assert.ok(R.cash(g.p, R.sellPrice(i)) < cost, `${id} kost ${cost} en brengt ${R.cash(g.p, R.sellPrice(i))} op`);
    }
  }
  // Wat je verkoopt, is ook echt meer waard
  const g = begin(paid(player(10), PARTS, ['markt'])), id = Object.keys(SPOILS).find((k) => spoilValue(k) >= 50), was = g.p.gold;
  g.p.spoils = { [id]: 10 };
  trade.sellSpoil(g, id, Infinity);
  assert.equal(g.p.gold - was, Math.floor(spoilValue(id) * 11 + 1e-6));
});

test('de kas loopt vol met belasting, hoogstens twee dagen', () => {
  const p = player(10, 0), g = begin(p);
  assert.equal(V.taxPerDay(p), 0);
  assert.equal(collect(g), 0);
  assert.ok(!world.interact.some((o) => o.kind === 'kas'), 'zonder bouwwerk is er geen kas');
  paid(p, PARTS, ['tuin', 'markt', 'huizen']); p.village.tax = p.time; village.set(p);
  assert.equal(V.taxPerDay(p), 12 * 10 * 3 * 1.5);
  assert.equal(V.taxNow(p), 0);
  p.time += DAY;
  assert.equal(V.taxNow(p), 540);
  p.time += DAY * 9;
  assert.ok(V.taxFull(p));
  assert.equal(V.taxNow(p), 540 * TAX_DAYS, 'de kas bewaart niet alles');
  const kas = world.interact.find((o) => o.kind === 'kas');
  g.put(kas.x, kas.z + 1.6, 0);
  play(g, 1);
  assert.equal(facing(g, kas), kas);
  assert.ok(kas.label.includes('1.080'), kas.label);
  g.interact(kas);
  assert.deepEqual([p.gold, V.taxNow(p), p.tally.tax], [1080, 0, 1080]);
  // Belasting is een extraatje, geen inkomen waar je op kunt wachten
  const rich = paid(player(30), PARTS);
  assert.ok(V.taxPerDay(rich) < 6000, `${V.taxPerDay(rich)} per dag is te veel`);
});

test('een zegen werkt een dag en gaat dan voorbij', () => {
  const p = paid(player(15), PARTS, ['kapel']), g = begin(p), was = R.derive(p);
  for (const [id, b] of Object.entries(BLESSINGS)) {
    bless(g, id);
    const d = R.derive(p);
    if (id === 'kracht') assert.ok(d.dmg > was.dmg * 1.05, 'niet sterker');
    if (id === 'schild') assert.ok(d.takenMult < was.takenMult, 'niet beter beschermd');
    if (id === 'geluk') assert.ok(d.gold > was.gold && d.magic > was.magic, 'geen geluk');
    assert.equal(p.bless.name, b.name);
  }
  p.time = p.bless.until - 0.5;
  play(g, 2);
  assert.equal(p.bless, null);
  assert.equal(R.derive(p).gold, was.gold);
  const none = begin(player(15));
  bless(none, 'kracht');
  assert.equal(none.p.bless, null, 'zonder kapel geen zegen');
});

test('elke dag een raadsel, en elk raadsel klopt', () => {
  assert.ok(QUIZ.length >= 20);
  for (const [q, ...a] of QUIZ) { assert.ok(q.length > 10 && a.length === 3 && new Set(a).size === 3, q); }
  const p = paid(player(9), PARTS, ['school']), g = begin(p), seen = new Set(), places = new Set();
  for (let day = 0; day < QUIZ.length; day++) {
    const { q, right, answers } = V.question(p);
    assert.deepEqual(V.question(p).answers, answers, 'de antwoorden wisselen van plek als je opnieuw kijkt');
    seen.add(q); places.add(answers.indexOf(right));
    const essence = p.essence, xp = p.xp + p.level * 1e6, good = day % 2 === 0, r = answer(g, good ? right : answers.find((x) => x !== right));
    assert.equal(r.ok, good);
    if (good) assert.ok(p.essence > essence && p.xp + p.level * 1e6 > xp); else assert.ok(p.essence === essence && r.right === right);
    assert.equal(answer(g, right), null, 'je mag maar een keer raden');
    p.time += DAY + 1;
  }
  assert.equal(seen.size, QUIZ.length, 'niet elk raadsel komt aan de beurt');
  assert.equal(places.size, 3, 'het goede antwoord staat altijd op dezelfde plek');
});

test('de stadsmuur bewaart je goud, het standbeeld en de bibliotheek maken je sterker', () => {
  const die = (ids) => { const p = paid(player(10, 1000), PARTS, ids), g = begin(p); g.put(0, 75, 0); play(g, 0.2); g.me.inv = 0; g.d.dodgeChance = 0; heard.length = 0; hurtPlayer(g, 1e6, 10); assert.ok(g.me.dead); return [p.gold, heard.find(([k]) => k === 'dead')]; };
  const [poor, a] = die(['tuin']), [rich, b] = die(['muur']);
  assert.ok(poor < 1000 && a[2] > 0 && !a[4]);
  assert.ok(rich === 1000 && b[2] === 0 && b[4]);
  const p = player(20), base = R.derive(p), d = R.derive(paid(player(20), PARTS, ['beeld', 'school']));
  assert.ok(d.dmg > base.dmg && d.takenMult < base.takenMult && d.xp > base.xp);
});

test('alles in het dorp is te voet te bereiken, hoe ver de bouw ook is', () => {
  const states = [['niets', 0, []], ...[1, 2, 3, 4].map((k) => [`alles op ${k}`, k, V.IDS]), ...V.IDS.flatMap((id) => [[`${id} half`, 2, [id]], [`${id} klaar`, 4, [id]]])];
  for (const [name, k, ids] of states) {
    const g = begin(paid(player(12), k, ids)), cells = flood(), reach = (o, r) => cells.some(([x, z, y]) => Math.hypot(x - o.x, z - o.z) < r && Math.abs(y - (o.y ?? y)) < 1.8);
    assert.ok(cells.length > 12000, `${name}: maar ${cells.length} vakjes`);
    // De vier poorten staan open
    for (const [x, z] of [[0, 46], [46, 0], [0, -46], [-46, 0]]) assert.ok(reach({ x, z }, 1.5), `${name}: poort bij ${x}, ${z} is dicht`);
    for (const o of [...world.interact, ...g.npcs]) if (Math.hypot(o.x, o.z) < 40 && !o.away && o.kind !== 'kijker') assert.ok(reach(o, (o.r || 2.6) - 0.35), `${name}: je kunt niet bij ${o.id} (${o.label || o.def?.name}) op ${o.x}, ${o.z}`);
    // Bordjes alleen waar nog gebouwd wordt
    const signs = world.interact.filter((o) => o.kind === 'bouw').map((o) => o.id).sort();
    assert.deepEqual(signs, V.IDS.filter((id) => !V.built(g.p, id)).sort(), name);
    assert.equal(village.workers.length, V.busy(g.p).length, `${name}: bouwvakkers`);
    // En de bewoners kunnen overal heen
    assert.ok(g.folk.nodes.length > (SPOTS.length + DOORS.length) * 0.85, `${name}: bewoners komen op ${g.folk.nodes.length} plekken`);
  }
});

test('waar je ook bij een bouwplaats staat, na het betalen zit je nooit in de muur', () => {
  for (const id of V.IDS) for (let k = 0; k < PARTS - 1; k++) {
    const g = begin(paid(player(12, 1e6), PARTS, V.IDS.filter((x) => x !== id && V.IDS.indexOf(x) < PROJECTS[id].need))), stood = [];
    for (let a = 0; a < 6.2; a += 0.52) {
      g.p.village.paid[id] = k; village.set(g.p);
      const s = world.interact.find((o) => o.kind === 'bouw' && o.id === id), x = s.x + Math.sin(a) * 2.1, z = s.z + Math.cos(a) * 2.1;
      if (!space.free(x, z, 0.4, terrain.height(x, z))) continue;
      g.put(x, z, 0, terrain.height(x, z));
      assert.equal(invest(g, id), k + 1, id);
      assert.ok(space.free(g.me.x, g.me.z, 0.36, g.me.y), `${id} deel ${k + 1}: je zit vast op ${g.me.x.toFixed(1)}, ${g.me.z.toFixed(1)}`);
      assert.equal(g.folk.version, village.version, 'de bewoners weten niet dat er iets bijkwam');
      stood.push([g.me.x, g.me.z, g.me.y]);
    }
    const cells = flood();
    for (const [x, z, h] of stood) assert.ok(cells.some(([u, v, y]) => Math.hypot(u - x, v - z) < 0.6 && Math.abs(y - h) < 0.7), `${id} deel ${k + 1}: je bent ingesloten op ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('na het afbreken en opnieuw zetten blijft er niets achter', () => {
  begin(player(5));
  const size = () => [space.count ?? 0, world.interact.length, world.lights.length, world.fires.length, world.smoke.length, village.root.children.length], empty = size();
  for (let i = 0; i < 3; i++) { begin(paid(player(5), PARTS)); assert.ok(size()[1] !== empty[1] || size()[2] > empty[2]); begin(paid(player(5), 1)); begin(player(5)); assert.deepEqual(size(), empty); }
});

test('de uitkijktoren beklim je lopend, boven kijk je ver, en je kunt eraf zweven', () => {
  const p = paid(player(12), PARTS, ['toren']), g = begin(p), [, tx, tz, q] = PIECES.toren[0], co = [1, 0, -1, 0][q], si = [0, 1, 0, -1][q], steps = towerSteps().map(([x, z]) => [x * co + z * si + tx, -x * si + z * co + tz]);
  g.put(-8, 18, 0);
  assert.ok(walk(g, -17.6, 20.6, 8) < 0.4 && walk(g, -17.6, 22.2, 4) < 0.4, 'je komt niet bij de trap');
  for (const [x, z] of steps) assert.ok(walk(g, x, z, 5) < 0.4, `vast op ${g.me.x.toFixed(1)}, ${g.me.y.toFixed(1)}, ${g.me.z.toFixed(1)}`);
  const kijker = world.interact.find((o) => o.kind === 'kijker');
  assert.ok(g.me.y > TOWER.top - 0.7, `maar ${g.me.y} hoog`);
  walk(g, kijker.x - 0.6, kijker.z - 0.6, 5);
  assert.equal(facing(g, kijker)?.kind, 'kijker', 'je kunt niet bij de verrekijker');
  const seen = (x, z) => known(p, x, z);
  assert.ok(!seen(170, 0));
  scope(g);
  assert.ok(seen(170, 0) && seen(-170, 0) && p.tally.scope === 1);
  assert.ok(p.flag, 'er staat geen vlaggetje');
  g.put(g.me.x, g.me.z, 0, TOWER.top);
  assert.ok(g.me.y > TOWER.top - 0.7, 'na het laden sta je weer boven');
  // Over de plank eraf, met en zonder vleugels
  for (const glider of [true, false]) {
    p.glider = glider;
    g.put(tx + 2.2, tz + 2.2, 0, TOWER.top);
    assert.ok(walk(g, tx, tz + 2.3, 4) < 0.4 && g.me.y > TOWER.top - 0.3, 'je komt niet bij de plank');
    play(g, glider ? 9 : 4, (t) => ({ mz: t < 1.2 || glider ? 1 : 0, jump: glider && t > 0.6 && t < 0.7, glide: glider && t > 0.6 }));
    const far = Math.hypot(g.me.x - tx, g.me.z - tz);
    assert.ok(!g.me.dead && (glider ? far > 40 : far < 12 && g.me.y < 1.5), `${glider ? 'met' : 'zonder'} vleugels kom je op ${g.me.x.toFixed(1)}, ${g.me.y.toFixed(1)}, ${g.me.z.toFixed(1)}`);
    if (!glider) assert.equal(g.me.hp, g.d.maxHp, 'in het dorp val je je geen pijn');
    g.me.hp = g.d.maxHp;
  }
});

test('je kunt de kapel en de bibliotheek in lopen, en een spel dat daar bewaard is begint binnen', () => {
  const p = paid(player(12), PARTS, ['kapel', 'school']), g = begin(p);
  g.put(-12, -17, 0);
  assert.ok(walk(g, -14.8, -19.7, 6) < 0.4 && walk(g, -22, -19.7, 8) < 0.4, `kapel: vast op ${g.me.x.toFixed(1)}, ${g.me.z.toFixed(1)}`);
  assert.equal(g.room, 'kapel');
  assert.ok(g.indoors);
  assert.equal(facing(g, g.npcs.find((n) => n.id === 'anselm'))?.id, 'anselm');
  g.put(g.me.x, g.me.z, 0, g.me.y);
  play(g, 0.2);
  assert.ok(g.room === 'kapel' && g.me.y < 1, `je staat op ${g.me.y}`);
  assert.ok(walk(g, -14.8, -19.7, 8) < 0.4, 'je komt de kapel niet meer uit');
  assert.equal(g.room, null);
  g.put(7, -18, 0);
  assert.ok(walk(g, 7.6, -23, 6) < 0.4 && walk(g, 7.6, -28, 8) < 0.4, `bibliotheek: vast op ${g.me.x.toFixed(1)}, ${g.me.z.toFixed(1)}`);
  assert.equal(g.room, 'school');
  assert.equal(facing(g, g.npcs.find((n) => n.id === 'roza'))?.id, 'roza');
  assert.ok(walk(g, 7.6, -22.6, 8) < 0.4);
});

test('bewoners komen met de gebouwen mee, lopen nergens doorheen en slapen thuis', () => {
  const live = (p) => new Set(begin(p).folk.list.map((f) => f.id));
  assert.deepEqual([...live(player(5))].sort(), FOLK.filter((f) => !f.from).map((f) => f.id).sort());
  for (const id of V.IDS) for (const f of FOLK.filter((x) => x.from === id)) { assert.ok(!live(paid(player(5), 3, [id])).has(f.id)); assert.ok(live(paid(player(5), PARTS, [id])).has(f.id)); }
  const p = paid(player(12), PARTS), g = begin(p), from = new Map();
  assert.equal(g.folk.list.length, FOLK.length);
  p.clock = 0.4;
  g.put(0, 12, 0);
  for (const f of g.folk.list) from.set(f.id, f.gait);
  for (let t = 0; t < 90; t += 0.5) {
    play(g, 0.5);
    for (const f of g.folk.list) assert.ok(space.free(f.x, f.z, 0.3, terrain.height(f.x, f.z)), `${f.id} zit vast in iets op ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`);
  }
  for (const f of g.folk.list) assert.ok(f.gait - from.get(f.id) > 12, `${f.id} liep maar ${(f.gait - from.get(f.id)).toFixed(1)} meter`);
  p.clock = 0.93;
  play(g, 150);
  const up = g.folk.list.filter((f) => !f.away).map((f) => f.id);
  assert.deepEqual(up, FOLK.filter((f) => f.look.weapon).map((f) => f.id), 'alleen de wacht is nog buiten');
  p.clock = 0.3;
  play(g, 3);
  assert.ok(g.folk.list.every((f) => !f.away), 'iemand verslaapt zich');
});

test('iedereen heeft altijd iets te zeggen, en alle teksten zijn er', () => {
  const states = [[0, []], [1, ['tuin']], ...V.IDS.map((id) => [PARTS, [id]]), [PARTS, V.IDS]];
  for (const [k, ids] of states) {
    const p = paid(player(12), k, ids); p.village.last = ids[0]; p.bosses = ['weide', 'bos'];
    const g = begin(p);
    for (const f of g.folk.list) for (let i = 0; i < 25; i++) { const text = g.folk.words(f); assert.ok(text && !/[{}]|undefined/.test(text) && text.length < 130, `${f.id}: ${text}`); }
  }
  for (const id of V.IDS) { assert.ok(TALK[id]?.length >= 2, `niemand praat over ${id}`); const { name, text, gives } = PROJECTS[id]; assert.ok(name && text && gives); }
  for (const f of FOLK) assert.ok(!f.from || PROJECTS[f.from], f.id);
  const lines = JSON.stringify([PROJECTS, RANKS, BLESSINGS, QUIZ, FOLK, TALK]);
  assert.ok(!/[—–→]/.test(lines), 'er staat een streepje of pijltje in de teksten');
});

test('opdrachten van Alva en prestaties voor het dorp', () => {
  // Twee opdrachten met dezelfde naam: dan verdwijnt er stilletjes een
  const names = [...readFileSync(new URL('../src/data/quests.js', import.meta.url), 'utf8').matchAll(/^  (\w+): \{ giver/gm)].map((m) => m[1]);
  assert.equal(new Set(names).size, names.length, 'twee opdrachten hebben dezelfde naam');
  const p = player(30, 1e6), g = begin(p);
  p.achievements = [];
  p.quests.done.push('m1', 'm2');
  assert.ok(Q.questsOf(p, 'alva').some((x) => x.id === 'n1'), 'Alva vraagt je niet om hulp');
  for (const [id, n] of [['n1', 1], ['n2', 4], ['n3', V.IDS.length]]) {
    assert.ok(QUESTS[id], id);
    Q.accept(g, id);
    for (const x of V.IDS) for (let i = 0; i < PARTS && V.count(p) < n; i++) invest(g, x);
    play(g, 1);
    assert.equal(V.count(p), n);
    assert.ok(Q.isReady(p, id), `${id} is niet klaar`);
    assert.ok(Q.finish(g, id));
  }
  collect(g); p.time += DAY; collect(g);
  play(g, 2);
  for (const id of ['steen', 'stad']) assert.ok(ACHIEVEMENTS[id] && p.achievements.includes(id), `${id} is niet behaald`);
  assert.ok(Object.values(NPCS).filter((n) => n.project).every((n) => PROJECTS[n.project]));
});

test('een ouder spel begint met een leeg dorp, en je huis en je dorp staan samen op het plein', () => {
  const old = JSON.parse(JSON.stringify(player(14, 50000)));
  delete old.village; delete old.bless;
  const p = R.migrate(old), g = begin(p);
  assert.deepEqual([V.count(p), V.taxNow(p), V.quizReady(p)], [0, 0, true]);
  assert.ok(p.gold >= HOME_PRICE);
  assert.ok(buyHouse(g));
  paid(p, PARTS); p.village.tax = p.time;
  const again = begin(R.migrate(JSON.parse(JSON.stringify(p)))), cells = flood();
  assert.equal(V.count(again.p), V.IDS.length);
  const { front } = world.home;
  assert.ok(cells.some(([x, z]) => Math.hypot(x - front.x, z - front.z) < 1.5), 'je kunt niet meer bij je eigen huis');
});
