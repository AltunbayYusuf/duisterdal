import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { Dungeon } from '../src/world/dungeon.js';
import { WATER } from '../src/world/terrain.js';
import { Game } from '../src/game/game.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { drop, updateDrops } from '../src/game/loot.js';
import { moodFor } from '../src/game/mood.js';
import { ZONES, STORY, OUTPOSTS } from '../src/data/zones.js';
import { GIANT_SPOTS } from '../src/world/layout.js';
import { CLASSES } from '../src/data/classes.js';

// De wereld bouwen duurt even, dus alle tests delen er een.
const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const quiet = new Proxy({}, { get: () => () => {} });
const start = (cls, level = 1) => { const p = R.newPlayer(cls); while (p.level < level) R.addXp(p, 400); return new Game({ stage, player: p, ui: quiet, world }); };
const play = (g, seconds, input = () => ({})) => { for (let t = 0; t < seconds; t += 1 / 30) g.update(1 / 30, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...input(t) }); };

test('elke plek op het eiland is te voet bereikbaar', () => {
  const Q = 1.5, N = 480, H = 360, y = new Float32Array(N * N), ok = new Uint8Array(N * N), { space, terrain } = world;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * Q - H + Q / 2, z = j * Q - H + Q / 2, k = j * N + i;
    y[k] = space.floorAt(x, z, terrain.height(x, z) + 1.6);
    ok[k] = Math.hypot(x, z) < 350 && !world.hot(x, z, y[k]) && space.free(x, z, 0.4, y[k]) ? 1 : 0;
  }
  // Vanaf het dorpsplein uitwaaieren: een sprong omhoog mag, meer niet.
  const id = (x, z) => Math.floor((z + H) / Q) * N + Math.floor((x + H) / Q), seen = new Uint8Array(N * N), queue = [id(0, 9)];
  seen[queue[0]] = 1;
  for (let i = 0; i < queue.length; i++) for (const d of [1, -1, N, -N]) { const a = queue[i], b = a + d; if (b >= 0 && b < N * N && ok[b] && !seen[b] && y[b] - y[a] < 1.05) { seen[b] = 1; queue.push(b); } }
  const near = (x, z, r) => { for (let a = -r; a <= r; a += 0.7) for (let b = -r; b <= r; b += 0.7) if (Math.hypot(a, b) <= r && seen[id(x + a, z + b)]) return true; return false; };
  const places = [...world.interact.filter((o) => o.y - terrain.height(o.x, o.z) < 5).map((o) => [`${o.kind} ${o.id ?? o.zone ?? ''}`, o.x, o.z, o.r]), ...Object.entries(GIANT_SPOTS).map(([k, o]) => [k, o.x, o.z, 5]), ...Object.values(OUTPOSTS).map((o) => [o.name, o.x, o.z, 5])];
  assert.ok(places.length > 85);
  assert.deepEqual(places.filter(([, x, z, r]) => !near(x, z, r)).map(([n, x, z]) => `${n} (${Math.round(x)}, ${Math.round(z)})`), []);
});

test('je kunt nergens vast komen te zitten', () => {
  const N = 712, H = N / 2, { space, terrain } = world, y = new Float32Array(N * N), kind = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i - H + 0.5, z = j - H + 0.5, k = j * N + i;
    if (Math.hypot(x, z) > 351) continue;
    const floor = space.floorAt(x, z, terrain.height(x, z) + 1.6);
    y[k] = terrain.depth(x, z) > 1.1 ? Math.max(floor, WATER - 1.05) : floor;
    kind[k] = space.free(x, z, 0.36, floor) ? (y[k] > floor ? 2 : 1) : 0;
  }
  // Heen: waar kun je komen? Terug: vanaf waar kom je weer in het dorp? Zwemmend trek je je hoger op dan je springt.
  const climb = (from, to) => y[to] - y[from] <= (kind[from] === 2 ? 2.3 : 1.8), home = (9 + H) * N + H;
  const flood = (back) => { const seen = new Uint8Array(N * N), queue = [home]; seen[home] = 1; for (const a of queue) for (const d of [1, -1, N, -N]) { const b = a + d; if (kind[b] && !seen[b] && (back ? climb(b, a) : climb(a, b))) { seen[b] = 1; queue.push(b); } } return seen; };
  const there = flood(false), back = flood(true), stuck = [];
  for (let k = 0; k < N * N; k++) if (there[k] && !back[k]) stuck.push(`${(k % N) - H}, ${Math.floor(k / N) - H}`);
  assert.ok(stuck.length < 5, `vast bij ${stuck.slice(0, 5).join(' | ')}`);
});

test('in elk gebied verschijnen vijanden en blijft alles rekenen', () => {
  const g = start('krijger', 20);
  for (const zone of STORY) {
    const o = zone === 'weide' ? { x: 0, z: 72 } : { x: OUTPOSTS[zone].x * 1.4, z: OUTPOSTS[zone].z * 1.4 };
    g.clearArea();
    g.put(o.x, o.z, 0);
    g.me.inv = g.t + 9;
    play(g, 6, (t) => ({ mx: Math.sin(t), mz: Math.cos(t), attack: true, jump: t % 2 < 0.05, dash: t % 3 < 0.05 }));
    stage.update(1 / 30, g.p.clock, moodFor(g));
    assert.ok(g.mobs.length > 3, `${zone}: ${g.mobs.length} vijanden`);
    for (const m of g.mobs) assert.ok(Number.isFinite(m.x + m.y + m.z + m.hp), `${m.kind} in ${zone}`);
    assert.ok(Number.isFinite(g.me.x + g.me.y + g.me.z + g.me.mana));
  }
});

test('elke class kan slaan en al haar vaardigheden gebruiken', () => {
  for (const cls of Object.keys(CLASSES)) {
    const g = start(cls, 15);
    g.clearArea();
    g.put(0, 75, 0);
    for (let i = 0; i < 4; i++) {
      g.me.mana = g.d.maxMana;
      g.me.inv = g.t + 9; // even onkwetsbaar
      makeMob(g, 'goblin', g.me.x, g.me.z - 3, { level: 2, awake: true });
      play(g, 2.5, (t) => ({ attack: true, skill: t < 0.05 ? i : -1, yaw: 0 }));
      assert.ok(g.cds[i] > 0, `${cls} vaardigheid ${i + 1}`);
    }
    assert.ok(g.p.tally.kills > 0, `${cls} verslaat iets`);
  }
});

test('elke kerker opent en toont zijn eindbaas', () => {
  const g = start('jager', 30);
  for (const zone of STORY) {
    g.buildDungeon(zone, ZONES[zone].dungeon, {});
    play(g, 1);
    assert.equal(g.mobs.filter((m) => m.kind === ZONES[zone].dungeon.boss).length, 1);
    assert.equal(g.mobs.filter((m) => m.key).length, 1, 'precies één sleutelbewaarder');
    g.closeDungeon();
  }
  for (const n of [1, 5, 12]) { g.buildFloor(n); play(g, 0.5); assert.ok(g.mobs.length > 5); g.closeDungeon(); }
});

test('bewaren, laden en een spel uit de eerste versie meenemen', async () => {
  const box = new Map();
  globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  const S = await import('../src/core/save.js');
  const p = R.newPlayer('magier', 'Test');
  R.addXp(p, 900);
  S.saveSlot(2, p);
  const back = S.loadSlot(2);
  assert.equal(back.level, p.level);
  assert.equal(back.name, 'Test');
  assert.equal(S.loadSlot(3), null);
  box.set('duisterdal-save-1', JSON.stringify({ level: 7, xp: 12, gold: 345, points: 1, stats: { str: 9, vit: 6, def: 3 }, bosses: ['weide'], potions: 4, bag: [], gear: {} }));
  const old = S.loadSlot(1);
  assert.equal(old.level, 7);
  assert.equal(old.gold, 345);
  assert.ok(R.derive(old).maxHp > 100);
  assert.ok(new Game({ stage, player: { ...old, cls: 'krijger' }, ui: quiet, world }));
});

test('in elke kerker kun je bij alles komen', () => {
  for (const zone of STORY) for (let seed = 1; seed <= 6; seed++) {
    const def = ZONES[zone].dungeon, D = new Dungeon({ scene: stage.scene, lights: stage.lights, particles: stage.particles, def, seed: seed * 7919, zone, length: def.length, sides: def.sides });
    D.setGate(true);
    const q = 0.5, W = D.map.w * 6 + 40, x0 = D.X(0) - 5, z0 = D.Z(0) - 5, id = (x, z) => Math.round((z - z0) / q) * W + Math.round((x - x0) / q);
    const queue = [id(D.start.x, D.start.z)], seen = new Map([[queue[0], true]]);
    for (const a of queue) for (const d of [1, -1, W, -W]) { const k = a + d; if (seen.has(k)) continue; const x = (k % W) * q + x0, z = Math.floor(k / W) * q + z0, ok = D.open(x, z) && D.space.free(x, z, 0.36, 0); seen.set(k, ok); if (ok) queue.push(k); }
    const near = (o, r) => { for (let a = -r; a <= r; a += q) for (let b = -r; b <= r; b += q) if (Math.hypot(a, b) <= r && seen.get(id(o.x + a, o.z + b))) return true; return false; };
    assert.deepEqual([...D.spawns, ...D.interact, D.boss].filter((o) => !near(o, 2.2)).map((o) => `${o.kind || 'vijand'} ${o.x}, ${o.z}`), [], `${zone} ${seed}`);
    D.remove();
  }
});

test('buit blijft niet in een muur steken', () => {
  const g = start('jager', 5);
  g.enterDungeon('weide');
  play(g, 2);
  const D = g.dungeon, { me } = g;
  let wall = 0;
  while (D.open(me.x + wall, me.z)) wall += 0.5;
  const e = drop(g, me.x + wall - 1, 1, me.z, { type: 'essence', n: 1 });
  e.x = me.x + wall + 0.4; // halverwege de vlucht naar de speler in de muur
  g.put(me.x - 0.5, me.z, 0);
  me.dead = true;
  for (let i = 0; i < 60; i++) updateDrops(g, 1 / 30);
  assert.ok(D.open(e.x, e.z) && e.y < 2.5, `${e.x}, ${e.y}`); // op een ton mag ook
});

test('een sleutelbewaarder die zichzelf opblaast laat de sleutel achter', () => {
  const g = start('krijger', 12);
  g.enterDungeon('weide');
  play(g, 2);
  for (const m of [...g.mobs]) removeMob(g, m);
  g.me.inv = g.t + 99;
  makeMob(g, 'bomgoblin', g.me.x + 1, g.me.z, { level: 4, key: true, awake: true });
  play(g, 8);
  assert.equal(g.key, true);
});
