// Verdiepingen in de kerkers: trappen, bruggen, balkons, kuilen en afgronden, voor de speler, de vijanden en de buit.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { Game } from '../src/game/game.js';
import { makeMob } from '../src/game/mobs.js';
import { drop, updateDrops } from '../src/game/loot.js';
import { stepBehind } from '../src/game/aimed.js';
import { angleTo } from '../src/core/util.js';
import { Space } from '../src/world/space.js';
import { ZONES, WORLD } from '../src/data/zones.js';
import { THEMES } from '../src/world/themes.js';
import { dungeonMap } from '../src/world/dungeonmap.js';
import { hike } from './walk.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), quiet = new Proxy({}, { get: () => () => {} });
const p = R.newPlayer('krijger');
while (p.level < 30) R.addXp(p, 4000);
const g = new Game({ stage, player: p, ui: quiet, world }), { me } = g, DT = 1 / 30;
const clear = () => { for (const m of g.mobs) m.gone = true; g.mobs.length = 0; };
const still = (seconds, each = () => false) => { for (let t = 0; t < seconds; t += DT) { g.update(DT, { mx: 0, mz: 0, yaw: 0, pitch: 0, skill: -1 }); if (each(t)) return t; } return null; };

/** Bouwt een kerker met zo'n kamer erin, zonder vijanden. */
function enter(zone, want) {
  const def = ZONES[zone].dungeon, t = THEMES[def.theme];
  for (let seed = 1; seed < 900; seed++) {
    if (want && !dungeonMap(seed, { up: !!t.up, rough: t.rough, plans: t.plans }).rooms.some(want)) continue;
    g.buildDungeon(zone, def, { seed, riddle: null, secrets: 0 });
    clear();
    g.dungeon.opened = true;
    g.dungeon.setGate(true);
    return { D: g.dungeon, room: want && g.dungeon.map.rooms.find(want) };
  }
  return assert.fail(`${zone}: zo'n kamer komt nooit voor`);
}
/** De twee plekken van een kamer die het verst uit elkaar liggen: a uit de eerste groep, b uit de tweede. */
function apart(D, room, A, B) {
  const spots = D.plots(room).filter((q) => D.steps(q) >= 0 && !D.used[q.k] && !q.walls.length), pairs = spots.filter(A).flatMap((a) => spots.filter(B).map((b) => [a, b]));
  return pairs.reduce((x, y) => (Math.hypot(y[0].x - y[1].x, y[0].z - y[1].z) > Math.hypot(x[0].x - x[1].x, x[0].z - x[1].z) ? y : x));
}

test('je loopt in elke kerker van de ingang naar de baas, over drie verdiepingen en langs elke zijkamer', () => {
  const die = g.die;
  g.die = () => {}; // hij is pas level 30 en in de verste kerkers is een spijkerval dan dodelijk
  for (const zone of WORLD) {
    const { D } = enter(zone), { map } = D, up = !!THEMES[D.def.theme].up, seen = new Set(), from = me.y;
    for (const room of [...map.rooms].sort((a, b) => (a.type === 'boss') - (b.type === 'boss') || a.id - b.id)) { // de baas het laatst, want daar valt het hek achter je dicht
      const goal = D.plots(room).filter((q) => D.steps(q) >= 0 && !D.used[q.k]).reduce((a, q) => (Math.hypot(q.x - D.X(room.x), q.z - D.Z(room.y)) < Math.hypot(a.x - D.X(room.x), a.z - D.Z(room.y)) ? q : a));
      assert.ok(hike(g, goal, () => seen.add(D.storey(me.x, me.z))), `${zone}: ${room.type} ${room.plan} is niet te bereiken, je staat op ${me.x}, ${me.y}, ${me.z}`);
      assert.ok(Math.abs(me.y - goal.y) < 0.7, `${zone}: je staat op ${me.y} en niet op ${goal.y}`);
    }
    assert.deepEqual([...seen].sort(), [0, 1, 2], zone);
    assert.ok((up ? -1 : 1) * (from - D.boss.y) > 6, `${zone}: ${up ? 'omhoog' : 'omlaag'} van ${from} naar ${D.boss.y}`);
    g.closeDungeon();
  }
  g.die = die;
});

test('elke soort vijand vindt je over een trap, uit een kuil en over een brug', () => {
  const kinds = ['goblin', 'slijm', 'wolf', 'everzwijn', 'golem', 'mug', 'harpij', 'skelet', 'sluiper'], cases = [['bos', 'kloof', () => true, () => true], ['weide', 'zaal', (q) => q.high, (q) => !q.high], ['weide', 'zaal', (q) => !q.high, (q) => q.high], ['sneeuw', 'kuil', (q) => !q.high, (q) => q.high]];
  const die = g.die;
  g.die = () => {}; // hij blijft staan, hoe hard ze ook slaan
  for (const [zone, plan, A, B] of cases) {
    const { D, room } = enter(zone, (r) => r.plan === plan && (plan !== 'zaal' || r.drop > 6)), [a, b] = apart(D, room, A, B);
    for (const kind of kinds) {
      clear();
      g.dangers.length = g.pools.length = 0;
      g.put(b.x, b.z, 0, b.y);
      me.st = {};
      makeMob(g, kind, a.x, a.z, { y: a.y, level: 30, awake: true, room: room.id });
      const t = still(30, () => { const hit = me.hp < g.d.maxHp - 1; me.hp = g.d.maxHp; me.inv = 0; me.x = b.x; me.z = b.z; return hit; });
      assert.ok(t !== null, `${kind} raakt je niet: van ${a.y.toFixed(1)} naar ${b.y.toFixed(1)} in een ${plan} (${zone})`);
    }
    g.closeDungeon();
  }
  g.die = die;
});

test('in een afgrond verlies je wat leven, maar je gaat er nooit aan dood en je klimt er weer uit', () => {
  for (const zone of ['weide', 'vulkaan', 'storm']) {
    const { D, room } = enter(zone, (r) => r.plan === 'kloof'), { map: m } = D, out = room.ways[0], x = D.X(room.x + out[0] * 4), z = D.Z(room.y + out[1] * 4);
    for (const hp of [g.d.maxHp, 1]) {
      g.put(D.X(room.x), D.Z(room.y), 0, room.base);
      still(0.3);
      g.put(x, z, 0, room.base); // midden op de brug, en dan zijwaarts eraf
      me.hp = hp;
      let low = me.y;
      for (let t = 0; t < 1.6 && !g.trans; t += DT) { g.update(DT, { mx: out[1], mz: out[0], yaw: 0, pitch: 0, skill: -1 }); low = Math.min(low, me.y); }
      assert.ok(g.trans && low < room.base - 1.5, `${zone}: je valt tot ${low} (${room.base})`);
      still(3);
      assert.ok(!me.dead && me.hp > 0 && (hp === 1 || me.hp < g.d.maxHp), `${zone}: ${me.hp} van ${g.d.maxHp}`);
      assert.ok(D.open(me.x, me.z) && Math.abs(me.y - room.base) < 0.7 && m.owner[D.tile(me.x, me.z)] === room.id, `${zone}: je staat op ${me.x}, ${me.y}, ${me.z}`);
    }
    g.closeDungeon();
  }
});

test('buit die boven een afgrond valt, komt op de kant terecht', () => {
  const { D, room } = enter('bos', (r) => r.plan === 'kloof'), { map: m } = D;
  g.put(D.start.x, D.start.z, 0, D.start.y);
  for (let j = room.y - room.hh; j <= room.y + room.hh; j++) for (let i = room.x - room.hw; i <= room.x + room.hw; i++) {
    if (!D.deep(D.X(i), D.Z(j))) continue;
    const e = drop(g, D.X(i), room.base + 1, D.Z(j), { type: 'essence', n: 1 });
    for (let t = 0; t < 1.5; t += DT) updateDrops(g, DT);
    assert.ok(D.open(e.x, e.z) && D.steps({ k: D.tile(e.x, e.z) }) >= 0 && e.y > m.y[D.tile(e.x, e.z)] - 0.1, `${e.x}, ${e.y}, ${e.z}`);
  }
  g.closeDungeon();
});

test('een voorwerp duwt niemand een muur in', () => {
  // Een muur vanaf x = 5, met een ton er vlak voor. Wie ertussen komt, blijft in de kamer.
  const space = new Space((x) => (x > 5 ? 50 : 0));
  space.add({ x: 3.9, z: 0, r: 0.8, top: 2, bottom: 0 });
  space.add({ x: 4.2, z: 3, hw: 0.6, hd: 0.6, rot: 0.4, top: 2, bottom: 0 });
  for (const z0 of [0, 3]) for (let i = 0; i < 400; i++) {
    const a = (i * 2.39) % 6.283, e = { x: 4.1 + (i % 9) * 0.1, y: 0, z: z0 + ((i * 7) % 11) * 0.12 - 0.6, r: 0.36, h: 1.75, over: true };
    for (let n = 0; n < 12; n++) { space.move(e, Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0.62); assert.ok(space.floorAt(e.x, e.z, 0.62) < 1, `in de muur op ${e.x.toFixed(2)}, ${e.z.toFixed(2)}`); }
  }
});

test('een dicht hek houdt je binnen, ook als je er hoog tegenaan springt of achter een vijand verschijnt', () => {
  for (const zone of ['weide', 'bos', 'storm', 'zwam']) {
    const { D } = enter(zone), k = D.trick, p = k.P(0, -9), a = angleTo(p, k.P(0, -13)), out = () => k.local(me)[1] < -12.1;
    g.put(p.x, p.z);
    still(0.5);
    assert.ok(!D.gate.open, `${zone}: het hek valt achter je dicht`);
    // Hoog naar het gat boven de deur toe
    for (const y of [0, 1.2, 2.4, 3.2, 4, 5]) {
      g.put(p.x, p.z);
      Object.assign(me, { y: me.y + y, camY: me.y + y, vy: 2, grounded: false, air: 1 });
      for (let t = 0; t < 1.6; t += DT) {
        me.hp = g.d.maxHp;
        g.update(DT, { mx: Math.sin(a), mz: Math.cos(a), yaw: 0, pitch: 0, skill: -1 });
        assert.ok(!out() && me.y < D.roof(me.x, me.z), `${zone}: van ${y} meter hoog kom je buiten of in het plafond (${me.y})`);
      }
    }
    // Een vijand met zijn rug naar het hek
    const q = k.P(0, -11.2), foe = makeMob(g, 'goblin', q.x, q.z, { level: 5, awake: true });
    for (let i = -6; i <= 6; i++) {
      g.put(p.x, p.z);
      Object.assign(foe, { x: q.x, z: q.z, yaw: a + Math.PI + i * 0.12 });
      stepBehind(g, foe);
      assert.ok(!out(), `${zone}: je verschijnt achter het hek`);
    }
    clear();
    g.closeDungeon();
  }
});
