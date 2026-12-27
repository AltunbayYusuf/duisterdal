import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import * as Q from '../src/game/quests.js';
import * as T from '../src/game/hire.js';
import { goHome, helpUp, hire, hurtMerc } from '../src/game/merc.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { Game } from '../src/game/game.js';
import { makeMob } from '../src/game/mobs.js';
import { killMob } from '../src/game/combat.js';
import { BONDS, HIRE_DAY, HIRE_MAX, MERCS, WEARS } from '../src/data/mercs.js';
import { NPCS } from '../src/data/quests.js';
import { ZONES } from '../src/data/zones.js';
import { dist } from '../src/core/util.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), IDS = Object.keys(MERCS);
const heard = [], ui = new Proxy({}, { get: (_, k) => (...a) => { if (k === 'say') heard.push(a[1]); } });
const player = (cls = 'krijger', level = 10, gold = 50000) => { const p = R.newPlayer(cls); while (p.level < level) R.addXp(p, 400); p.gold = gold; p.bosses.push('weide'); return p; };
const begin = (p) => new Game({ stage, player: p, ui, world });
const play = (g, seconds, input = () => ({})) => { for (let t = 0; t < seconds; t += 1 / 30) { g.update(1 / 30, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...input(t) }); assert.equal(g.me, g.hero, 'na elke tel is de speler weer aan de beurt'); } };
const alone = (g) => { for (const m of g.mobs) m.gone = true; g.mobs.length = 0; };
/** Buiten het dorp, zonder vijanden die er vanzelf bij komen. */
const field = (g, x = 0, z = 75) => { g.put(x, z, 0); alone(g); };
const walk = (g, x, z, seconds = 30) => { for (let t = 0; t < seconds && Math.hypot(x - g.me.x, z - g.me.z) > 0.8; t += 1 / 30) { const D = Math.hypot(x - g.me.x, z - g.me.z); play(g, 0.03, () => ({ mx: (x - g.me.x) / D, mz: (z - g.me.z) / D, yaw: Math.atan2(x - g.me.x, z - g.me.z) + Math.PI })); } };

test('een huurling kost goud en gaat nooit vanzelf mee', () => {
  const p = player('krijger', 10, 0), g = begin(p);
  play(g, 2);
  assert.equal(g.merc, null, 'zonder te betalen loopt er niemand mee');
  for (const id of IDS) assert.equal(hire(g, id, 1), false, `${id} doet niets voor niets`);
  assert.equal(p.hire, null);
  p.gold = 5000;
  const price = T.hirePrice(p, 'dirk', 1);
  assert.ok(price > 500 && T.hirePrice(p, 'dirk', 3) < price * 3 && T.hirePrice(p, 'dirk', 3) > price * 2);
  assert.ok(hire(g, 'dirk', 1));
  assert.equal(p.gold, 5000 - price);
  assert.deepEqual([p.hire.id, p.hire.left], ['dirk', HIRE_DAY]);
  assert.ok(g.npcs.find((n) => n.id === 'dirk').away && !g.npcs.find((n) => n.id === 'jet').away, 'Dirk zit niet meer bij het vuur');
  p.gold = 10;
  assert.equal(hire(g, 'dirk', 1), false, 'langer blijven kost ook goud');
  p.gold = 1e6;
  while (hire(g, 'dirk', 1));
  assert.ok(p.hire.left <= HIRE_MAX * HIRE_DAY && p.hire.left > (HIRE_MAX - 1) * HIRE_DAY, 'je kunt niet eindeloos vooruit betalen');
  assert.ok(hire(g, 'jet', 1), 'een ander inhuren kan altijd');
  assert.equal(p.hire.id, 'jet');
  assert.equal(p.hire.left, HIRE_DAY, 'de tijd van Dirk telt niet voor Jet');
  goHome(g);
});

test('Snik komt pas als Grom verslagen is, en iedere prijs groeit mee', () => {
  const p = player();
  p.bosses = [];
  const g = begin(p);
  assert.equal(hire(g, 'snik', 1), false);
  assert.ok(g.npcs.find((n) => n.id === 'snik').away);
  p.bosses.push('weide');
  play(g, 0.5);
  assert.equal(g.npcs.find((n) => n.id === 'snik').away, false);
  for (const id of IDS) for (let L = 2, last = 0; L <= 36; L++) { const n = T.dayPrice({ ...p, level: L }, id); assert.ok(n > last, `${id} op level ${L}`); last = n; }
});

test('de tijd loopt alleen onderweg, en na afloop gaat hij naar huis met de gear die jij gaf', () => {
  const p = player(), g = begin(p);
  p.bag = [R.makeItem(9, 'zeldzaam', { type: 'helm', cls: 'krijger' })];
  hire(g, 'dirk', 1);
  assert.ok(T.giveItem(p, 'dirk', p.bag[0].id));
  g.changed();
  g.put(0, 9, 0);
  play(g, 5);
  assert.equal(p.hire.left, HIRE_DAY, 'in het dorp staat de tijd stil');
  field(g);
  play(g, 5);
  assert.ok(Math.abs(HIRE_DAY - 5 - p.hire.left) < 0.3, 'buiten loopt de tijd');
  p.hire.left = 1;
  const gold = p.gold;
  for (let i = 0; i < 12 && g.merc; i++) { alone(g); play(g, 0.5); }
  assert.equal(g.merc, null);
  assert.equal(p.hire, null, 'en er wordt niet vanzelf verlengd');
  assert.equal(p.gold, gold);
  assert.ok(p.mercs.dirk.gear.helm, 'zijn helm houdt hij aan');
  assert.equal(g.npcs.find((n) => n.id === 'dirk').away, false, 'en hij zit weer bij het vuur');
  assert.ok(T.takeItem(p, 'dirk', 'helm') && p.bag.length === 1 && !p.mercs.dirk.gear.helm, 'je kunt hem altijd terugvragen');
});

test('niemand gaat weg in een gevecht of halverwege een kerker, en in de Afgrond tot de volgende verdieping', () => {
  const p = player('krijger', 14), g = begin(p);
  hire(g, 'linde', 1);
  field(g);
  makeMob(g, 'wolf', 0, 82, { level: 14, awake: true });
  p.hire.left = 0.2;
  play(g, 2, () => ({}));
  assert.ok(g.merc, 'nog in gevecht');
  g.buildDungeon('weide', ZONES.weide.dungeon, {});
  alone(g);
  play(g, 6);
  assert.ok(g.merc && p.hire.left === 0, 'in de kerker blijft ze');
  g.closeDungeon();
  field(g);
  for (let i = 0; i < 14 && g.merc; i++) { alone(g); play(g, 0.5); }
  assert.equal(g.merc, null, 'buiten gaat ze naar huis');
  hire(g, 'linde', 1);
  g.buildAbyss ? g.buildAbyss(1) : g.buildDungeon('weide', ZONES.weide.dungeon, {});
  p.hire.left = 0;
  alone(g); play(g, 4);
  assert.ok(g.merc);
  g.buildDungeon('bos', ZONES.bos.dungeon, {});
  for (let i = 0; i < 14 && g.merc; i++) { alone(g); play(g, 0.5); }
  assert.equal(g.merc, null, 'op een nieuwe verdieping is de tijd echt om');
  g.closeDungeon();
});

test('gear geven: alleen wat hij kan dragen, ruilen, terugnemen, en het beste houd je zelf', () => {
  const p = player('jager', 12);
  for (const s of ['weapon', 'offhand', 'helm', 'armor', 'gloves', 'pants', 'boots', 'cape', 'amulet', 'ring', 'ring2']) p.gear[s] = R.makeItem(12, 'episch', { type: s === 'ring2' ? 'ring' : s, cls: 'jager', kind: { weapon: 'boog', offhand: 'koker' }[s] });
  const make = (type, kind, level = 11, rarity = 'zeldzaam') => R.makeItem(level, rarity, { type, kind, cls: 'krijger' });
  const ring = make('ring'), staff = make('weapon', 'staf'), hammer = make('weapon', 'hamer'), helm = make('helm'), better = make('helm', undefined, 12, 'episch'), high = make('helm', undefined, 16), locked = make('boots'), mine = make('armor', undefined, 12, 'mythisch');
  locked.lock = true;
  p.bag = [ring, staff, hammer, helm, better, locked, mine, high];
  assert.equal(T.giveItem(p, 'dirk', high.id), false, 'ook voor hem geldt het level');
  p.bag.pop();
  assert.equal(T.giveItem(p, 'dirk', ring.id), false, 'een ring draagt hij niet');
  assert.equal(T.giveItem(p, 'dirk', staff.id), false, 'met een staf kan Dirk niets');
  assert.ok(T.canWear('linde', staff));
  const before = T.mercStats(p, 'dirk');
  assert.ok(T.giveItem(p, 'dirk', hammer.id));
  assert.ok(T.mercStats(p, 'dirk').dps > before.dps, 'een betere hamer slaat harder');
  assert.ok(T.giveItem(p, 'dirk', helm.id) && T.giveItem(p, 'dirk', better.id));
  assert.ok(p.bag.includes(helm) && p.mercs.dirk.gear.helm === better, 'de oude helm komt terug in je tas');
  assert.ok(T.mercStats(p, 'dirk').maxHp >= before.maxHp && T.mercStats(p, 'dirk').armor > before.armor);
  p.mercs = {};
  p.bag = [hammer, helm, better, locked, mine, ring];
  T.giveBest(p, 'dirk');
  assert.ok(p.bag.includes(mine), 'wat beter is voor jou, blijft bij jou');
  assert.ok(p.bag.includes(locked) && p.bag.includes(ring), 'wat op slot staat ook');
  assert.equal(p.mercs.dirk.gear.weapon, hammer);
  const n = p.bag.length + Object.keys(p.mercs.dirk.gear).length;
  assert.equal(n, 6, 'er raakt niets kwijt');
  while (!R.bagFull(p)) p.bag.push(make('boots'));
  assert.equal(T.takeItem(p, 'dirk', 'weapon'), false, 'met een volle tas houdt hij het aan');
  assert.ok(p.mercs.dirk.gear.weapon);
});

test('ze volgen je lopend, vechten mee en blijven bij je', () => {
  for (const id of IDS) {
    const p = player('krijger', 12), g = begin(p);
    hire(g, id, 1);
    field(g, 0, 60);
    g.merc.x = 0; g.merc.z = 57;
    let jumps = 0, last = null, far = 0;
    const upd = g.update.bind(g);
    g.update = (dt, inp) => { upd(dt, inp); const a = g.merc; if (last && Math.hypot(a.x - last[0], a.z - last[1]) > 1.5) jumps++; last = [a.x, a.z]; far = Math.max(far, dist(a, g.me)); alone(g); };
    walk(g, 6, 95); walk(g, -10, 80); walk(g, 0, 62);
    assert.equal(jumps, 0, `${id} moet echt lopen`);
    assert.ok(far < 13, `${id} raakt ${far.toFixed(1)} m achter`);
    play(g, 2);
    assert.ok(dist(g.merc, g.me) < 5 && dist(g.merc, g.me) > 0.7, `${id} staat ${dist(g.merc, g.me).toFixed(1)} m van je`);
    delete g.update;
    field(g, 0, 75);
    const m = makeMob(g, 'goblin', 0, 80, { level: 5, awake: true }), hp = m.hp;
    g.me.inv = 1e9;
    for (let i = 0; i < 60 && !m.dead; i++) { g.mobs = g.mobs.filter((x) => x === m); play(g, 0.5); }
    assert.ok(m.dead || m.hp < hp * 0.5, `${id} vecht mee`);
    goHome(g);
  }
});

test('Dirk trekt vijanden naar zich toe, Linde geneest je en Snik vindt meer', () => {
  const p = player('krijger', 14), g = begin(p);
  hire(g, 'dirk', 1);
  field(g);
  const pack = [-3, 0, 3].map((x) => makeMob(g, 'wolf', x, 81, { level: 14, awake: true }));
  g.me.inv = 1e9;
  let on = 0, n = 0;
  for (let i = 0; i < 24; i++) { g.mobs = g.mobs.filter((m) => pack.includes(m)); play(g, 0.5); g.merc.hp = g.merc.maxHp; for (const m of pack) if (!m.dead) { n++; if (m.foe || m.lured > g.t) on++; } }
  assert.ok(on / n > 0.6, `${Math.round((on / n) * 100)}% van de tijd op Dirk gericht`);
  assert.ok(T.hirePrice(p, 'linde', 1) < p.gold && hire(g, 'linde', 1));
  field(g);
  play(g, 1);
  g.me.hp = Math.round(g.d.maxHp * 0.25);
  const was = g.me.hp;
  play(g, 3);
  assert.ok(g.me.hp > was + g.d.maxHp * 0.04, 'Linde geneest');
  assert.ok(g.buff.guard, 'en zet een schild van licht als het misgaat');
  hire(g, 'snik', 1);
  field(g);
  play(g, 0.5);
  alone(g); g.drops.length = 0;
  let extra = 0;
  g.gold = ((f) => (x, y, z, v) => { extra += v; f.call(g, x, y, z, v); })(g.gold);
  const sum = (with_) => { extra = 0; for (let i = 0; i < 60; i++) { const m = makeMob(g, 'goblin', g.me.x + 3, g.me.z + 3, { level: 14 }); if (!with_) g.merc.dead = true; killMob(g, m); g.merc.dead = false; } return extra; };
  assert.ok(sum(true) > sum(false) * 1.05, 'met Snik erbij levert een goblin meer goud op');
  goHome(g);
});

test('hij kan neergaan, en komt er altijd weer bovenop', () => {
  const p = player('krijger', 12), g = begin(p);
  hire(g, 'jet', 1);
  field(g);
  play(g, 1);
  assert.equal(hurtMerc(g, 1e6, 12, { kind: 'melee' }), 'geraakt');
  assert.ok(g.merc.dead);
  const m = makeMob(g, 'wolf', 0, 81, { level: 12, awake: true });
  g.me.inv = 1e9;
  play(g, 1);
  assert.ok(!m.foe && g.merc.dead, 'wie op de grond ligt, wordt met rust gelaten');
  g.me.x = g.merc.x + 1; g.me.z = g.merc.z;
  g.me.yaw = Math.atan2(g.merc.x - g.me.x, g.merc.z - g.me.z) + Math.PI;
  play(g, 0.1);
  assert.equal(g.target?.kind, 'huurling');
  g.interact();
  assert.ok(!g.merc.dead && g.merc.hp > 0, 'met E help je haar overeind');
  g.merc.inv = 0;
  hurtMerc(g, 1e6, 12, { kind: 'melee' });
  for (let i = 0; i < 20 && g.merc.dead; i++) { alone(g); play(g, 0.5); }
  assert.ok(!g.merc.dead, 'na het gevecht staat ze zelf weer op');
  g.merc.inv = 0;
  hurtMerc(g, 1e6, 12, { kind: 'melee' });
  g.me.inv = 0;
  g.die({ name: 'een test' });
  g.respawn();
  assert.ok(!g.merc.dead && g.merc.hp === g.merc.maxHp && p.hire.id === 'jet', 'als jij opnieuw begint, is zij er ook weer');
  goHome(g);
});

test('in een kerker loopt hij mee tot bij de baas, door gangen en poorten', () => {
  for (const [zone, id] of [['weide', 'dirk'], ['vulkaan', 'linde']]) {
    const p = player('krijger', 30), g = begin(p);
    hire(g, id, 1);
    g.buildDungeon(zone, ZONES[zone].dungeon, {});
    const D = g.dungeon, { map } = D, goal = D.tile(D.boss.x, D.boss.z), next = new Int32Array(map.w * map.h).fill(-1), queue = [goal];
    alone(g);
    D.opened = true;
    D.setGate(true);
    next[goal] = goal;
    // Een route om tonnen, pilaren en lava heen
    const fits = (n) => map.open[n] && !D.hazard[n] && D.space.free(D.X(n % map.w), D.Z(Math.floor(n / map.w)), 0.55, 0);
    for (const k of queue) for (const d of [1, -1, map.w, -map.w]) if (next[k + d] < 0 && fits(k + d)) { next[k + d] = k; queue.push(k + d); }
    let late = 0, ticks = 0, jumps = 0, last = null, steps = 0, k = D.tile(g.me.x, g.me.z);
    for (; k !== goal && steps < 400; steps++) {
      k = next[k];
      const x = D.X(k % map.w), z = D.Z(Math.floor(k / map.w));
      for (let t = 0; t < 60 && Math.hypot(x - g.me.x, z - g.me.z) > 0.35; t++) {
        const L = Math.hypot(x - g.me.x, z - g.me.z), a = g.merc;
        play(g, 0.03, () => ({ mx: (x - g.me.x) / L, mz: (z - g.me.z) / L, yaw: 0 }));
        alone(g);
        g.me.hp = g.d.maxHp;
        ticks++;
        if (dist(a, g.me) > 8) late++;
        if (last && Math.hypot(a.x - last[0], a.z - last[1]) > 1.5) jumps++;
        last = [a.x, a.z];
      }
      assert.ok(Math.hypot(x - g.me.x, z - g.me.z) < 1.2, `${zone}: de speler komt niet verder bij stap ${steps}`);
    }
    assert.ok(k === goal && steps > 12, `${zone}: ${steps} stappen`);
    assert.ok(jumps <= 2, `${id} in ${zone}: ${jumps} keer bijgesprongen`); // een keer hoort: het hek van de baas valt dicht
    assert.ok(late / ticks < 0.12, `${id} in ${zone}: ${Math.round((late / ticks) * 100)}% van de tijd ver achter`);
    const { room } = D.boss;
    assert.ok(Math.abs(g.merc.x - D.X(room.x)) < (room.hw + 0.5) * 1.5 && Math.abs(g.merc.z - D.Z(room.y)) < (room.hh + 0.5) * 1.5, `${id} staat mee binnen bij de baas`);
    g.closeDungeon();
    goHome(g);
  }
});

test('samen vechten schept een band: goedkoper, sterker en op het eind een cadeau', () => {
  const p = player('magier', 12), g = begin(p), dps = T.mercStats(p, 'dirk').dps, price = T.dayPrice(p, 'dirk');
  hire(g, 'dirk', 1);
  field(g);
  play(g, 0.5);
  const start = p.mercs.dirk.bond;
  for (let i = 0; i < BONDS[1].at - start; i++) killMob(g, makeMob(g, 'slijm', 1, 77, { level: 2 }));
  assert.equal(T.bondRank(p, 'dirk'), 1);
  assert.ok(T.mercStats(p, 'dirk').dps > dps * 1.05 && T.dayPrice({ ...p, level: 12 }, 'dirk') < price);
  p.mercs.dirk.bond = BONDS[3].at - 1;
  p.bag = [];
  killMob(g, makeMob(g, 'slijm', 1, 77, { level: 2 }));
  assert.equal(T.bondRank(p, 'dirk'), 3);
  alone(g);
  play(g, 3);
  assert.ok(p.bag.some((i) => i.slot === MERCS.dirk.gift && i.rarity === 'legendarisch'), 'het cadeau zit in je tas');
  assert.equal(p.tally.friends, 1);
  goHome(g);
});

test('opdrachten en prestaties voor huurlingen', () => {
  const p = player('krijger', 14), g = begin(p);
  assert.ok(Q.questsOf(p, 'olle').some((q) => q.id === 'u1' && q.state === 'open'));
  Q.accept(g, 'u1');
  const at = Q.questGoal(g, 'u1');
  assert.ok(world.zoneAt(at.x, at.z) !== undefined && Math.hypot(at.x, at.z) < 40, 'de pijl wijst naar het kamp');
  hire(g, 'jet', 1);
  assert.ok(Q.isReady(p, 'u1'));
  Q.finish(g, 'u1');
  Q.accept(g, 'u2');
  g.buildDungeon('bos', ZONES.bos.dungeon, {});
  const boss = g.mobs.find((m) => m.boss) || makeMob(g, 'spinnenkoningin', g.me.x + 3, g.me.z, { level: 14 });
  boss.x = g.merc.x + 2; boss.z = g.merc.z;
  killMob(g, boss);
  assert.ok(Q.isReady(p, 'u2'), 'samen een baas verslagen');
  g.closeDungeon();
  Q.finish(g, 'u2');
  Q.accept(g, 'u3');
  assert.ok(!Q.isReady(p, 'u3'));
  p.mercs.jet.bond = BONDS[2].at;
  assert.ok(Q.isReady(p, 'u3'));
  goHome(g);
});

test('een ouder spel werkt nog, en een bewaard contract gaat gewoon verder', () => {
  const old = JSON.parse(JSON.stringify(player('schurk', 9)));
  delete old.mercs; delete old.hire;
  const p = R.migrate(old);
  assert.deepEqual([p.mercs, p.hire], [{}, null]);
  const g = begin(p);
  p.gold = 9000;
  p.bag = [R.makeItem(9, 'zeldzaam', { type: 'armor', cls: 'krijger' })];
  T.giveItem(p, 'dirk', p.bag[0].id);
  hire(g, 'dirk', 1);
  field(g);
  play(g, 10);
  p.hire.close = true;
  const again = R.migrate(JSON.parse(JSON.stringify(p)));
  goHome(g);
  const h = begin(again);
  assert.ok(h.merc?.id === 'dirk' && again.hire.close && Math.abs(again.hire.left - (HIRE_DAY - 10)) < 0.5);
  assert.equal(again.mercs.dirk.gear.armor.slot, 'armor');
  play(h, 1);
  goHome(h);
});

test('elke huurling heeft al zijn zinnen, een plek bij het vuur en een eigen verhaal', () => {
  for (const id of IDS) {
    const M = MERCS[id];
    for (const k of ['hire', 'again', 'bye', 'soon', 'stay', 'fight', 'boss', 'down', 'up', 'low', 'dead', 'wall', 'riddle', 'night', 'level', 'idle']) assert.ok(M.lines[k]?.length && M.lines[k].every((t) => t.length > 5 && t.length < 90), `${id} ${k}`);
    for (const z of Object.keys(ZONES)) assert.ok(M.lines.zones[z], `${id} over ${z}`);
    assert.equal(M.story.length, BONDS.length - 1);
    assert.ok(NPCS[id].does === 'hire' && WEARS.includes('weapon') && Math.abs(Object.values(M.points).reduce((a, b) => a + b) - 1) < 1e-9);
  }
  const g = begin(player());
  const spots = IDS.map((id) => g.npcs.find((n) => n.id === id));
  for (const n of spots) { assert.ok(Math.hypot(n.x, n.z) < 38, `${n.id} zit in het dorp`); for (const o of spots) assert.ok(o === n || dist(o, n) > 1.2); }
  assert.ok(heard.length > 10, 'en ze praten echt');
  assert.ok(helpUp(g) === undefined, 'zonder huurling gebeurt er niets');
});
