import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { MOBS, BOSSES, GIANTS, CRITTERS } from '../src/data/mobs.js';
import { ZONES, WORLD } from '../src/data/zones.js';
import { LANDS } from '../src/world/layout.js';
import { CLASSES } from '../src/data/classes.js';
import { QUESTS, NPCS, ACHIEVEMENTS } from '../src/data/quests.js';
import { UNIQUES, SETS, SET_TYPES, WEAPONS, AFFIXES, SUFFIX, RARITIES } from '../src/data/items.js';
import { FLOOR, dungeonMap, edgeY } from '../src/world/dungeonmap.js';
import { mulberry } from '../src/core/util.js';

/** Speler op een bepaald level met gear en punten die daarbij passen. */
function typical(cls, L, seed = 1) {
  const rng = mulberry(seed * 977 + L), p = R.newPlayer(cls), c = CLASSES[cls];
  p.level = L;
  const pts = (L - 1) * R.POINTS_PER_LEVEL;
  p.stats[c.main] = Math.round(pts * 0.5);
  p.stats.vit = Math.round(pts * 0.35);
  p.stats.def = Math.round(pts * 0.15);
  if (L > 1) for (const s of Object.keys(p.gear)) {
    const type = R.SLOTS[s].type;
    if (L < 4 && ['cape', 'amulet', 'ring', 'pants'].includes(type)) continue;
    const kind = type === 'weapon' ? c.weapon : type === 'offhand' ? c.offhand || 'schild' : undefined;
    p.gear[s] = R.makeItem(L - 1, L < 5 ? 'gewoon' : L < 10 ? 'ongewoon' : 'zeldzaam', { type, kind, cls, rng });
  }
  let sp = L - 1;
  for (let i = 0; i < 5; i++) for (const x of c.passives) if (sp-- > 0) p.ranks[x.id] = (p.ranks[x.id] || 0) + 1;
  return p;
}
const seconds = (p, def, level) => {
  const d = R.derive(p);
  return R.mobStats(def, level).maxHp / ((d.dmg * R.damageDealtFactor(level, p.level) * (1 + d.crit * (d.critMult - 1)) * d.hasteMult) / d.weapon.speed);
};
const hitsToDie = (p, def, level) => {
  const d = R.derive(p);
  return d.maxHp / R.incomingDamage(R.mobStats(def, level).dmg, level, p, d);
};

test('gevechten op eigen level zijn te doen, voor elke class in elk gebied', () => {
  for (const cls of Object.keys(CLASSES)) for (const z of Object.values(ZONES)) for (const L of z.levels) {
    const p = typical(cls, L);
    for (const m of Object.keys(z.mobs)) {
      const kill = seconds(p, MOBS[m], L), die = hitsToDie(p, MOBS[m], L);
      assert.ok(kill > 0.3 && kill < 12, `${cls} ${m} L${L}: dood in ${kill.toFixed(1)} s`);
      assert.ok(die > 2.5 && die < 45, `${cls} ${m} L${L}: ${die.toFixed(1)} klappen om te sterven`);
    }
  }
});

test('een beginner sterft meteen in de zware gebieden', () => {
  const p = R.newPlayer('krijger');
  assert.ok(hitsToDie(p, MOBS.spin, 6) < 4);
  for (const m of ['mummie', 'yeti', 'duivel', 'ridder']) assert.ok(hitsToDie(p, MOBS[m], 16) <= 1, m);
});

test('eindbazen zijn zwaar maar haalbaar', () => {
  for (const cls of Object.keys(CLASSES)) for (const z of Object.values(ZONES)) {
    const { boss, bossLevel: L } = z.dungeon, p = typical(cls, L - 1);
    const kill = seconds(p, BOSSES[boss], L), die = hitsToDie(p, BOSSES[boss], L);
    assert.ok(kill > 45 && kill < (BOSSES[boss].phases > 3 ? 320 : 240), `${cls} ${boss}: ${kill.toFixed(0)} s`); // alleen met gewone klappen, en de allerlaatste heeft vijf fases
    assert.ok(die > 1.8, `${cls} ${boss}: dood in ${die.toFixed(1)}`);
  }
});

test('xp geeft levels, punten en vaardigheidspunten', () => {
  const p = R.newPlayer('jager');
  assert.equal(R.addXp(p, R.xpNeeded(1) + R.xpNeeded(2) + 5), 2);
  assert.deepEqual([p.level, p.xp, p.points, p.skillPoints], [3, 5, 6, 2]);
  p.level = R.MAX_LEVEL;
  assert.equal(R.addXp(p, 1e9), 0);
});

test('uitrusten wisselt met het oude voorwerp en vult beide ringen', () => {
  const p = R.newPlayer('krijger');
  const old = p.gear.weapon, axe = R.makeItem(5, 'zeldzaam', { type: 'weapon', kind: 'bijl' });
  const rings = [1, 2, 9].map((l) => R.makeItem(l, 'zeldzaam', { type: 'ring' }));
  p.bag.push(axe, ...rings);
  assert.ok(!R.equip(p, axe.id) && p.gear.weapon === old, 'een bijl van level 5 is nog te hoog');
  p.level = 9;
  for (const i of [axe, ...rings]) assert.ok(R.equip(p, i.id));
  assert.equal(p.gear.weapon, axe);
  assert.ok(p.bag.includes(old));
  assert.ok(p.gear.ring === rings[2] || p.gear.ring2 === rings[2]);
  assert.equal(p.bag.length, 2);
  assert.ok(R.unequip(p, 'weapon'));
  assert.equal(p.gear.weapon, null);
  R.derive(p); // zonder wapen mag niets stukgaan
});

test('upgraden en betoveren maken een voorwerp sterker', () => {
  let gain = 0, n = 0;
  for (const type of R.ITEM_TYPES) for (const kind of type === 'weapon' ? Object.keys(WEAPONS) : type === 'offhand' ? ['schild', 'boek', 'koker'] : [undefined]) {
    const i = R.makeItem(6, 'zeldzaam', { type, kind });
    const a = R.itemPower(i);
    i.plus = 3;
    const b = R.itemPower(i);
    const { key } = R.enchant(i), c = R.itemPower(i);
    assert.ok(b > a && c >= b, `${type} ${kind} ${key}: ${a}, ${b}, ${c}`); // één bonus kan zo klein zijn dat hij in de afronding verdwijnt
    gain += c - b;
    n++;
  }
  assert.ok(gain > n * 0.2, `betoveren geeft gemiddeld ${(gain / n).toFixed(2)} levels`);
});

test('buit: unieke voorwerpen en sets vallen, en betere buit helpt', () => {
  const rng = mulberry(4), seen = { unique: 0, set: 0 };
  let plain = 0, lucky = 0;
  for (let n = 0; n < 4000; n++) {
    const i = R.lootItem('boss', 20, { cls: 'magier', zone: 'sneeuw', boss: true, rng });
    if (i.unique) { seen.unique++; assert.ok(UNIQUES[i.unique].min <= 22); }
    if (i.set) { seen.set++; assert.equal(i.set, 'vorst'); }
    for (const v of Object.values(i.affixes)) assert.ok(Number.isFinite(v) && v > 0);
    plain += RARITIES[R.rollRarity('mob', 0, rng)].price;
    lucky += RARITIES[R.rollRarity('mob', 400, rng)].price;
  }
  assert.ok(seen.unique > 5 && seen.unique < 60 && seen.set > 80 && seen.set < 300, JSON.stringify(seen));
  assert.ok(lucky > plain * 1.2);
});

test('sets en unieke krachten tellen mee', () => {
  const p = R.newPlayer('krijger');
  for (const t of SET_TYPES) p.gear[t] = R.makeItem(20, 'episch', { type: t, set: 'vuur' });
  p.gear.weapon = R.makeItem(20, 'legendarisch', { unique: 'zonneklinge' });
  const d = R.derive(p);
  assert.ok(d.powers.has('aura') && d.powers.has('sun'));
  assert.equal(d.sets.vuur, 5);
  for (const u of Object.keys(UNIQUES)) assert.ok(R.itemPower(R.makeItem(30, 'episch', { unique: u })) > 0);
});

test('oude saves gaan niet verloren', () => {
  const old = { level: 7, xp: 12, points: 2, gold: 340, potions: 4, stats: { str: 9, vit: 5, agi: 1, def: 1 }, gear: { weapon: { id: 'a', slot: 'weapon', kind: 'bijl', ilvl: 6, rarity: 'zeldzaam', affixes: { str: 3 }, plus: 2, name: 'Leren bijl' }, helm: null, armor: null, boots: null, ring: null }, bag: [{ id: 'b', slot: 'helm', ilvl: 5, rarity: 'gewoon', affixes: {}, plus: 0, name: 'Leren helm' }], bosses: ['weide'], chests: ['w1'] };
  const p = R.migrate(old);
  assert.deepEqual([p.level, p.gold, p.points, p.gear.weapon.plus, p.bag.length, p.horse], [7, 340, 18, 2, 1, true]);
  assert.ok(R.derive(p).dmg > 0);
  assert.deepEqual(R.migrate(JSON.parse(JSON.stringify(p))).gear.weapon, p.gear.weapon);
});

test('talenten: rangen, opnieuw verdelen en van class wisselen', () => {
  const p = R.newPlayer('magier');
  R.addXp(p, 4000);
  const n = p.skillPoints;
  assert.ok(R.rankSkill(p, 'vuurbal') && R.rankSkill(p, 'brand'));
  assert.equal(p.ranks.vuurbal, 2);
  assert.equal(p.skillPoints, n - 2);
  assert.ok(!R.rankSkill(p, 'meteoor') || p.level >= 10);
  R.respec(p, 'schurk');
  assert.deepEqual([p.cls, p.skillPoints, Object.keys(p.ranks).length], ['schurk', n, 0]);
});

test('alle inhoud verwijst naar dingen die bestaan', () => {
  assert.deepEqual([...WORLD].sort(), Object.keys(ZONES).sort());
  for (const [id, z] of Object.entries(ZONES)) {
    for (const m of [...Object.keys(z.mobs), ...Object.keys(z.night), ...Object.keys(z.dungeon.mobs)]) assert.ok(MOBS[m], `${id}: ${m}`);
    for (const a of z.animals) assert.ok(CRITTERS[a], a);
    assert.ok(BOSSES[z.dungeon.boss]);
  }
  for (const b of Object.values(BOSSES)) assert.ok(MOBS[b.minion]);
  for (const g of Object.values(GIANTS)) assert.ok(MOBS[g.base] && ZONES[g.zone]);
  for (const m of Object.values(MOBS)) for (const k of ['split', 'summon']) if (m.ai?.[k]) assert.ok(MOBS[m.ai[k]]);
  for (const [id, q] of Object.entries(QUESTS)) {
    assert.ok(NPCS[q.giver], id);
    if (q.after) assert.ok(QUESTS[q.after], id);
    for (const g of q.goals) {
      if (g.mobs) for (const m of g.mobs) assert.ok(MOBS[m], `${id} ${m}`);
      if (g.zone) assert.ok(ZONES[g.zone], id);
      if (g.type === 'giant') assert.ok(GIANTS[g.id], id);
      if (g.land) assert.ok(LANDS[g.land], id);
      if (g.poi) assert.ok(LANDS[g.land].pois.some((o) => o.name === g.poi), `${id}: ${g.poi}`);
    }
    assert.ok(R.questReward(q).xp > 0);
  }
  for (const s of Object.values(SETS)) assert.ok(ZONES[s.zone]);
  for (const k of Object.keys(AFFIXES)) assert.ok(SUFFIX[k], k);
  for (const a of Object.values(ACHIEVEMENTS)) assert.ok(a.n > 0 && (a.stat || a.check));
});

test('elke kerkerkamer is bereikbaar vanaf de start, over trappen en bruggen', () => {
  const plans = { vlak: 1, zuilen: 1, kuil: 1, kloof: 1, balkon: 1 }, built = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const up = seed % 4 > 1, m = dungeonMap(seed, { length: 6, sides: 2, puzzles: seed % 2, secrets: seed % 3 ? 1 : 0, up, rough: seed % 5 < 2, plans });
    assert.deepEqual(['raadsel', 'geheim'].map((t) => m.rooms.filter((r) => r.type === t).length), [seed % 2, seed % 3 ? 1 : 0]);
    const start = m.rooms.find((r) => r.type === 'start');
    const seen = new Uint8Array(m.w * m.h);
    const stack = [start.y * m.w + start.x];
    seen[stack[0]] = 1;
    while (stack.length) {
      const i = stack.pop();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = i + dx + dz * m.w; // tussen twee tegels mag nooit een te hoge trede zitten
        if (seen[k] || m.open[k] !== FLOOR || Math.abs(edgeY(m, i, dx, dz) - edgeY(m, k, -dx, -dz)) > 0.6) continue;
        seen[k] = 1;
        stack.push(k);
      }
    }
    for (const r of m.rooms) { built.add(r.plan); assert.ok(seen[r.y * m.w + r.x], `seed ${seed} ${r.type} ${r.plan}`); }
    const boss = m.rooms.filter((r) => r.type === 'boss');
    assert.deepEqual([boss.length, boss[0].base, m.floors], [1, 0, 3]);
    assert.ok((up ? -1 : 1) * start.base > 6, `seed ${seed}: van ${start.base} naar 0`); // twee verdiepingen naar boven of naar beneden
    assert.deepEqual([...new Set(m.path.map((r) => r.floor))], [0, 1, 2]);
    for (let x = 0; x < m.w; x++) assert.ok(!m.open[x] && !m.open[(m.h - 1) * m.w + x]);
  }
  assert.deepEqual([...built].sort(), ['kloof', 'kuil', 'vlak', 'zaal', 'zuilen']);
});

test('een reservekopie gaat heen en terug, en een vreemd bestand wordt geweigerd', async () => {
  const S = await import('../src/core/save.js'), p = R.newPlayer('jager', 'Zoë <b>');
  R.addXp(p, 900);
  p.gold = 777; p.spoils = { wolvenvacht: 3 };
  p.bag.push(R.makeItem(5, 'episch', { cls: 'jager' }));
  assert.equal(S.copyName(p), 'duisterdal-zoeb-level-' + p.level + '.json');
  const back = S.readCopy(S.copyText(p));
  assert.deepEqual([back.level, back.gold, back.spoils, back.bag.length], [p.level, 777, { wolvenvacht: 3 }, 1]);
  assert.equal(back.name, 'Zoë b', 'opmaak hoort er niet in');
  for (const bad of ['', 'hallo', '{}', '[]', 'null', '{"v":2,"level":3}', '{"v":2,"level":3,"cls":"koning","bag":[]}', '{"v":2,"level":999,"cls":"jager","bag":[]}', '{"v":2,"level":3,"cls":"jager","bag":[{"slot":"weapon","kind":"kanon","rarity":"x"}]}']) assert.equal(S.readCopy(bad), null, bad);
  assert.equal(S.copyAge({ copied: { at: 0 } }, 3 * 864e5), 'van 3 dagen geleden');
  assert.ok(S.copyDue({ level: 9, time: 6000 }) && !S.copyDue({ level: 9, time: 6000, copied: { time: 3000 } }) && !S.copyDue({ level: 2, time: 9000 }));
});
