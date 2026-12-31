// De eilanden over zee. Alles hier loopt vanzelf over elk eiland dat er is, dus een nieuw eiland wordt meteen nagekeken.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import * as Q from '../src/game/quests.js';
import { ISLES, ISLE, HOME, landOf } from '../src/isles/index.js';
import { find } from '../src/isles/fights.js';
import { Stage } from '../src/gfx/stage.js';
import { makeModel } from '../src/gfx/models.js';
import { Overworld } from '../src/world/overworld.js';
import { Terrain, VOID, WATER } from '../src/world/terrain.js';
import { LANDS } from '../src/world/layout.js';
import { Game } from '../src/game/game.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { hurtMob } from '../src/game/combat.js';
import { canSail, goTo, sail, ashore, CROSSING } from '../src/game/lands.js';
import { copyText, readCopy } from '../src/core/save.js';
import { angleTo, dist } from '../src/core/util.js';
import { FIRE, ZONES } from '../src/data/zones.js';
import { BOSSES, GIANTS, MOBS } from '../src/data/mobs.js';
import { NPCS, QUESTS } from '../src/data/quests.js';
import { SETS, UNIQUES } from '../src/data/items.js';
import { CRAFTS, DROPS, SPOILS } from '../src/data/spoils.js';
import { THEMES } from '../src/world/dungeon.js';
import { drive } from './herd.js';

const DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const heard = [];
const ui = new Proxy({ msg: (t) => heard.push(t), banner: (a, b) => heard.push(`${a} ${b}`) }, { get: (o, k) => o[k] || (() => {}) });
let last = null;
const start = (cls = 'krijger', level = 40) => {
  // Een pagina heeft altijd maar één spel. Hier zijn het er veel, dus de mensen van het vorige spel gaan eerst weg.
  for (const n of last?.people[HOME] || []) { home.space.remove(n.solid); n.rig.group.removeFromParent(); }
  const p = R.newPlayer(cls);
  while (p.level < level) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  return (last = new Game({ stage, player: p, ui, world: home }));
};
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
const play = (g, seconds, each, inp) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { each?.(); step(g, inp?.()); } };
/** Een spel op eiland `id`, zonder de overtocht af te wachten. */
const on = (id, cls, level) => { const g = start(cls, level); g.clearArea(); goTo(g, id); ashore(g); return g; };

for (const isle of ISLES) {
  const { id, name } = isle, land = LANDS[id], zone = ZONES[id], level = zone.dungeon.bossLevel;

  test(`${name}: elke plek is te voet bereikbaar en je zit nergens vast`, () => {
    const g = on(id), { world } = g, { space, terrain } = world, N = land.size, H = N / 2, y = new Float32Array(N * N), kind = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i - H + 0.5, z = j - H + 0.5, k = j * N + i;
      if (Math.hypot(x, z) > terrain.edge) continue;
      const empty = land.float && terrain.height(x, z) <= VOID; // tussen zwevende eilanden tellen alleen de bruggen
      const floor = space.floorAt(x, z, empty ? 60 : terrain.depth(x, z) > 1.1 ? WATER + 2.6 : terrain.height(x, z) + 1.6); // boven diep water telt het dek van een schip
      if (empty && floor < WATER) continue;
      y[k] = terrain.depth(x, z) > 1.1 ? Math.max(floor, WATER - 1.05) : floor;
      kind[k] = space.free(x, z, 0.36, floor) ? (y[k] > floor ? 2 : 1) : 0;
    }
    const apart = (x, z) => !!land.apart?.some(([a, b, r]) => Math.hypot(x - a, z - b) < r); // daar kom je alleen langs een omweg, en die heeft een eigen test
    const at = (x, z) => Math.floor(z + H) * N + Math.floor(x + H), [sx, sz] = land.harbour.step, home = at(sx, sz);
    assert.ok(kind[home], 'je stapt aan wal op een vrije plek');
    const flood = (climb) => { const seen = new Uint8Array(N * N), queue = [home]; seen[home] = 1; for (const a of queue) for (const d of [1, -1, N, -N]) { const b = a + d; if (kind[b] && !seen[b] && climb(a, b)) { seen[b] = 1; queue.push(b); } } return seen; };
    const up = (from, to) => y[to] - y[from] <= (kind[from] === 2 ? 2.3 : 1.8), walk = flood((a, b) => y[b] - y[a] < 1.05), there = flood(up), back = flood((a, b) => up(b, a)), stuck = [];
    const near = (x, z, r) => { for (let a = -r; a <= r; a += 0.7) for (let b = -r; b <= r; b += 0.7) if (Math.hypot(a, b) <= r && walk[at(x + a, z + b)]) return true; return false; };
    const places = [...world.interact.filter((o) => o.y - terrain.height(o.x, o.z) < 5).map((o) => [`${o.kind} ${o.id ?? o.zone ?? ''}`, o.x, o.z, o.r]), ...Object.entries(land.giants).map(([k, o]) => [k, o.x, o.z, 5]), ...land.pois.map((o) => [o.name, o.x, o.z, o.r + 2]), ...g.npcs.map((n) => [n.id, n.x, n.z, 2]), ...world.camps.map((c) => [c.name, c.x, c.z, c.r])];
    assert.ok(places.length > 30, `${places.length} plekken`);
    assert.deepEqual(places.filter(([, x, z, r]) => !near(x, z, r) && !apart(x, z)).map(([n, x, z]) => `${n} (${Math.round(x)}, ${Math.round(z)})`), []);
    for (let k = 0; k < N * N; k++) if (there[k] && !back[k]) stuck.push(`${(k % N) - H}, ${Math.floor(k / N) - H}`);
    assert.ok(stuck.length < 5, `vast bij ${stuck.length} plekken, zoals ${stuck.slice(0, 5).join(' | ')}`);
    // Van de haven kun je naar open zee
    for (let z = land.harbour.z + 18; z < H - 6; z += 2) assert.ok(terrain.height(land.harbour.x, z) < -1.4, `ondiep bij ${z}`);
  });

  test(`${name}: alles wat bij het eiland hoort, bestaat ook echt`, () => {
    assert.ok(THEMES[zone.dungeon.theme] && find('ROOMS', zone.dungeon.boss) && find('TRICKS', isle.ways[zone.dungeon.boss].trick), 'kamer en list');
    for (const [k, m] of [...Object.entries(isle.mobs), ...Object.entries(isle.bosses)]) { const rig = makeModel(MOBS[k]?.model || BOSSES[k].model); rig.animate({ t: 1, walk: 2, move: 1, atk: 0.4, hover: 0 }); assert.ok(rig.height > 0.3 && m.name && m.hp > 0, k); }
    for (const k of Object.keys(isle.mobs)) assert.ok(isle.drops[k]?.length && DROPS[k], `buit van ${k}`);
    for (const c of Object.values(isle.crafts)) for (const n of Object.keys(c.need)) assert.ok(SPOILS[n], n);
    for (const [k, u] of Object.entries(isle.uniques)) { assert.ok(UNIQUES[k] && find('POWERS', u.power), `${k}: ${u.power}`); assert.ok(R.makeItem(50, 'legendarisch', { unique: k }).unique === k); }
    for (const [k, s] of Object.entries(isle.sets)) { assert.ok(SETS[k]); for (const b of Object.values(s.bonus)) if (b.power) assert.ok(find('POWERS', b.power), b.power); }
    for (const [k, n] of Object.entries(isle.npcs)) assert.ok(NPCS[k] && (n.zone === id || land.pois.some((o) => o.name === n.poi)), k);
    assert.deepEqual([...world(id).npcs.map((n) => n.id)].sort(), ['mare', ...Object.keys(isle.npcs)].sort());
  });

  test(`${name}: er lopen vijanden rond en elke soort vecht zonder rekenfouten`, () => {
    const g = on(id, 'krijger', level);
    const field = land.field || [land.start[0], land.start[1] - 40];
    g.put(...field);
    play(g, 12, () => { g.me.inv = 1e9; g.me.hp = g.d.maxHp; });
    assert.ok(g.mobs.length > 2 && g.mobs.every((m) => zone.mobs[m.kind] || zone.night[m.kind] || GIANTS[m.kind] || MOBS[m.kind].ai?.flee), g.mobs.map((m) => m.kind).join());
    for (const kind of Object.keys(isle.mobs)) for (const elite of [false, true]) {
      for (const m of [...g.mobs]) removeMob(g, m);
      g.put(...field); // een windhoos kan je een heel eind weggooien
      const { me } = g, m = makeMob(g, kind, me.x + 4, me.z + 2, { level, elite, awake: true });
      let hits = 0;
      play(g, 20, () => { g.weather = { kind: 'helder', left: 99 }; if (me.hp < LIFE) hits++; g.d.maxHp = me.hp = LIFE; me.inv = 0; });
      assert.ok(Number.isFinite(me.x + me.y + me.z + (m.gone ? 0 : m.x + m.y + m.z)), kind);
      assert.ok(hits > 0 && !me.dead, `${kind} raakt je nooit`);
    }
  });
}

function world(id) { return on(id); }

test('varen: heen en terug, bewaren onderweg, doodgaan en met een poort weer terug', () => {
  const g = start('jager', 40), { p, me } = g, { scene } = stage, talk = (id) => { const n = g.npcs.find((o) => o.id === id); assert.ok(n, id); g.put(n.x + 1.6, n.z, 0); step(g, { yaw: angleTo(me, n) + Math.PI }); return g.target; };
  const crossing = (id) => { assert.ok(sail(g, id), id); assert.ok(!sail(g, id), 'je vaart maar één keer tegelijk'); play(g, CROSSING + 1.2); assert.equal(g.world.land.id, id); };
  assert.equal(talk('mare')?.id, 'mare', 'kapitein Mare staat bij het schip');
  for (const isle of ISLES) {
    const { id } = isle, i = ISLES.indexOf(isle);
    if (i) { assert.ok(!canSail(p, id) && !sail(g, id), 'eerst het vorige vuur'); p.vuren.push(ISLES[i - 1].id); }
    crossing(id);
    const [sx, sz] = g.world.land.harbour.step;
    assert.ok(Math.hypot(me.x - sx, me.z - sz) < 3 && g.zone === id && !home.interact.includes(g.target), `${id}: aan wal op de steiger`);
    assert.ok(p.tally.sailed >= 1 && g.npcs.some((n) => n.id === 'mare') && g.npcs.length > 1);
    // Bewaren en weer laden: je staat waar je stond
    play(g, 1, () => { me.inv = 1e9; });
    p.at = { land: id, x: me.x, y: me.y, z: me.z, yaw: 1 };
    const h = new Game({ stage, player: readCopy(copyText(p)), ui, world: home });
    h.resume(h.p.at);
    step(h);
    assert.ok(h.world.land.id === id && dist(h.me, me) < 1.5 && Math.abs(h.me.y - me.y) < 1, `${id}: na het laden`);
    h.clearArea();
    goTo(h, HOME);
    h.isle.remove();
    for (const n of h.people[HOME]) { home.space.remove(n.solid); n.rig.group.removeFromParent(); }
    // Zonder het kamp te kennen word je op de steiger wakker, daarna in het kamp
    for (const known of [false, true]) {
      if (known) { const s = g.stoneOf(id); g.put(s.x + 3, s.z + 3); play(g, 1.2, () => { me.inv = 1e9; }); assert.ok(p.visited.includes(id) && p.home === id, `${id}: het kamp`); }
      g.die();
      play(g, 6);
      assert.ok(!me.dead && g.world.land.id === id);
      assert.ok(known ? dist(me, g.stoneOf(id)) < 4 : Math.hypot(me.x - sx, me.z - sz) < 3, `${id}: wakker op ${me.x.toFixed()}, ${me.z.toFixed()}`);
    }
    // Met T naar huis, en door de poort terug naar waar je was
    g.put(LANDS[id].start[0], LANDS[id].start[1] - 30);
    play(g, 0.6, () => { me.inv = 1e9; });
    for (const m of [...g.mobs]) removeMob(g, m);
    const was = { x: me.x, z: me.z };
    g.portalHome();
    play(g, 4.5, () => { me.inv = 1e9; });
    assert.ok(g.world.land.id === HOME && g.back, `${id}: met de poort naar het dorp`);
    g.put(g.back.o.x, g.back.o.z + 1.3);
    step(g, { yaw: angleTo(me, g.back.o) + Math.PI });
    assert.ok(g.target === g.back.o, `${id}: de poort terug, niet ${g.target?.kind}`);
    g.interact();
    play(g, 2, () => { me.inv = 1e9; });
    assert.ok(g.world.land.id === id && Math.hypot(me.x - was.x, me.z - was.z) < 6, `${id}: en weer terug`);
    // Kerker in en uit op dit eiland
    const d = ZONES[id].dungeon;
    g.buildDungeon(id, d, {});
    step(g);
    g.leaveDungeon();
    play(g, 2, () => { me.inv = 1e9; });
    assert.ok(g.world.land.id === id && Math.hypot(me.x - d.x, me.z - d.z) < 14 && (LANDS[id].deep || g.world.terrain.height(me.x, me.z) > -0.6), `${id}: voor de deur van de kerker`);
    crossing(HOME);
    assert.ok(g.zone === 'weide' && p.home === 'dorp');
    // Er blijft niets van een eiland achter
    const things = () => { g.clearArea(); let n = 0; scene.traverse(() => n++); return n; }, before = things();
    crossing(id);
    crossing(HOME);
    assert.ok(things() <= before + 1, `${things()} dingen in beeld, eerst ${before}`);
  }
});

test('de opdrachten over zee zijn van begin tot eind te spelen, tot en met het grote vuur', () => {
  for (const isle of ISLES) {
    const { id } = isle, zone = ZONES[id], land = LANDS[id], g = start('krijger', zone.levels[0] + 1), { p, me } = g;
    for (const prev of ISLES.slice(0, ISLES.indexOf(isle))) { p.vuren.push(prev.id); p.quests.done.push(...Object.keys(prev.quests)); }
    const care = () => { g.d.maxHp = me.hp = LIFE; me.inv = 1e9; g.weather = { kind: 'helder', left: 99 }; };
    // Op een vrije plek naast iets of iemand gaan staan, en ernaar kijken
    const beside = (o, far = 1.6) => {
      const { space, terrain } = g.world, spot = Array.from({ length: 12 }, (_, i) => [o.x + Math.sin(i * 0.52) * far, o.z + Math.cos(i * 0.52) * far]).find(([x, z]) => { const y = space.floorAt(x, z, (o.y ?? 0) + 1.2); return Math.abs(y - (o.y ?? y)) < 0.8 && space.free(x, z, 0.45, y) && (land.deep || y > -0.6 && terrain.height(x, z) > -3); }); // hooguit tot je enkels in het water
      assert.ok(spot, `geen plek naast ${o.kind || o.id}`);
      g.put(...spot, undefined, space.floorAt(...spot, (o.y ?? 0) + 1.2)); // op zijn verdieping, niet op het dak
      play(g, 0.5, care);
      step(g, { yaw: angleTo(me, o) + Math.PI });
    };
    const kill = (kind, o = {}) => { const m = makeMob(g, kind, me.x + 3, me.z + 2, { level: zone.levels[1], awake: true, ...o }); hurtMob(g, m, 1e9, { kind: 'dot' }); assert.ok(m.dead, kind); };
    const does = {
      visit: () => { if (g.world.land.id !== id) { sail(g, id); play(g, CROSSING + 1, care); } const s = g.stoneOf(id); beside(s, 3); },
      kill: (goal) => { for (let i = 0; i < goal.n; i++) kill(goal.mobs[i % goal.mobs.length]); },
      find: (goal) => {
        const o = land.pois.find((q) => q.name === goal.poi), ground = g.world.terrain.height(o.x, o.z);
        g.put(o.x, o.z, undefined, goal.high ? ground : undefined);
        play(g, 1.2, care);
        if (!goal.high) return;
        // Hier moet je bovenop staan: beneden telt niet, op het hoogste punt wel
        const tops = [];
        for (let a = 0; a < 6.28; a += 0.2) for (let r = 0; r < o.r; r += 0.5) { const x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; tops.push([x, z, g.world.space.floorAt(x, z, 99)]); }
        const [x, z, y] = tops.sort((a, b) => b[2] - a[2])[0], [q] = Object.keys(p.quests.active).filter((i) => QUESTS[i].goals.includes(goal));
        assert.ok(!Q.isReady(p, q) && y - ground > goal.high + 0.5, `${q}: ${(y - ground).toFixed(1)} meter hoog`);
        g.put(x, z, undefined, y);
        play(g, 0.5, care);
      },
      // Alle hendels van het Weerhuis
      weer: () => { for (const k of ['regen', 'vorst', 'onweer', 'helder']) { beside(g.world.interact.find((o) => o.weer === k), 1.4); assert.equal(g.target?.weer, k); g.interact(); play(g, 0.4, () => { me.inv = 1e9; }); assert.equal(g.weather.kind, k); } },
      schaap: () => { for (const s of g.world.flock.list) { g.put(s.x + 4, s.z + 4); assert.ok(drive(g, s, (inp) => { care(); step(g, inp); }), 'het schaap loopt de kooi in'); } play(g, 0.2, care); },
      klok: () => { for (const o of g.world.interact.filter((q) => q.use === 'klok')) { beside(o, 2.2); assert.ok(g.target === o, 'je kunt bij elke klok'); g.interact(); play(g, 1, care); } },
      // Bij de halte wachten, op de walvis stappen en blijven staan tot De Markt
      lijn: () => {
        const { bus } = g.world, o = g.world.interact.find((q) => q.use === 'halte' && q.stop === 0), b = bus.ride.body;
        beside(o, 1.4);
        assert.equal(g.target?.use, 'halte');
        g.interact();
        play(g, 2, care);
        for (let t = 0; t < 5 && dist(me, b) > 0.8; t += 0.05) { care(); const a = angleTo(me, b); step(g, { mx: Math.sin(a), mz: Math.cos(a) }); }
        assert.ok(dist(me, b) < 1 && Math.abs(me.y - b.top) < 0.3, `je staat op de walvis (${me.y.toFixed(1)} en ${b.top.toFixed(1)})`);
        play(g, 20, care);
        const market = land.pois.find((q) => q.type === 'markt');
        assert.ok(dist(me, market) < 40, 'en hij brengt je naar De Markt');
      },
      barst: (goal) => { for (let i = 0; i < goal.n; i++) g.smash(g.world.breakables[0]); },
      // Achteruit een herberg in lopen die er alleen is als je niet kijkt
      fata: () => {
        const I = g.world.inn, out = I.rot, at = (r) => [I.x + Math.sin(out) * r, I.z + Math.cos(out) * r];
        g.put(...at(11));
        step(g, { yaw: out });
        assert.ok(!I.there, 'wie kijkt, ziet geen herberg');
        play(g, 0.4, care, () => ({ yaw: out + Math.PI }));
        assert.ok(I.there, 'wie zich omdraait, heeft hem achter zich staan');
        play(g, 5, care, () => ({ yaw: out + Math.PI, mx: -Math.sin(out), mz: -Math.cos(out) }));
        assert.ok(I.inside, 'je loopt er achteruit zo in');
      },
      // De spiegels in de tuin draaien tot het licht op de bloem valt
      straal: () => {
        const { garden } = g.world;
        for (const [i, good] of [1, 1, 3, 1].entries()) { beside(garden.knobs[i], 1.3); assert.equal(g.target?.use, 'spiegel'); while (garden.turns[i] !== good) g.interact(); }
        assert.ok(garden.done);
      },
      // De drie reuzenpotloden, de stekker, het papieren vliegtuig, een woord op de schrijfmachine en de briefjes van de Maker
      kleur: () => { for (const o of g.world.interact.filter((q) => q.use === 'kleur')) { beside(o, 2.2); assert.ok(g.target === o, 'je kunt bij elk potlood'); g.interact(); play(g, 11, care); } assert.equal(p.kleuren.length, 3); },
      stekker: () => { const o = g.world.interact.find((q) => q.use === 'stekker'); beside(o, 2); assert.ok(g.target === o); g.interact(); play(g, 0.5, care); },
      vlucht: () => {
        const { plane } = g.world, b = plane.ride.body, o = g.world.interact.find((q) => q.use === 'opstap' && q.stop === 1);
        g.put(o.x, o.z, undefined, o.y);
        play(g, 0.3, care);
        assert.equal(g.target?.stop, 1);
        g.interact();
        play(g, 1.6, care);
        for (let t = 0; t < 4 && dist(me, b) > 0.6; t += 0.05) { care(); const a = angleTo(me, b); step(g, { mx: Math.sin(a), mz: Math.cos(a), jump: me.grounded && b.top - me.y > 0.5 }); }
        play(g, 60, care);
        assert.ok(p.tally.flown, 'je bent een halte verder');
      },
      typ: () => { for (const ch of 'KAT') { const k = g.world.typer.keys.find((q) => q.ch === ch); g.put(k.x, k.z, undefined, k.top); play(g, 0.2, care); step(g, { jump: true }); play(g, 1, care); } play(g, 1, care); assert.deepEqual(p.woorden, ['KAT']); },
      briefje: () => { for (const o of g.world.interact.filter((q) => q.use === 'briefje')) { beside(o, 1.5); assert.ok(g.target === o, `briefje ${o.i}`); g.interact(); } },
      // Terug in Duisterdal, naast het schip: tellen maar
      lichten: () => { g.clearArea(); goTo(g, HOME); const { spot } = g.world.vuren; g.put(spot.x - 1.4, spot.z + 0.8); play(g, 0.2, care); step(g, { yaw: angleTo(me, spot) + Math.PI }); assert.equal(g.target?.use, 'uitkijk'); g.interact(); play(g, 9, care); g.clearArea(); goTo(g, id); },
      chest: (goal) => { for (const c of g.world.interact.filter((o) => o.kind === 'chest').slice(0, goal.n)) g.openChest(c); },
      rune: () => { for (const r of g.world.interact.filter((o) => o.kind === 'rune')) { g.target = r; g.interact(); } },
      giant: (goal) => { kill(goal.id, { giant: true, boss: true }); },
      boss: () => {
        const v = g.world.interact.find((o) => o.kind === 'vuur');
        g.target = v; g.interact();
        assert.ok(!p.vuren.includes(id) && heard.some((s) => /waait hij weer uit/.test(s)), `${id}: eerst de eindbaas`);
        g.buildDungeon(id, zone.dungeon, {});
        const b = g.mobs.find((m) => m.boss);
        g.key = g.dungeon.opened = true;
        g.dungeon.setGate(true);
        g.put(b.x + 3, b.z);
        play(g, 0.4, care);
        for (let i = 0; i < b.phases; i++) { b.immune = 0; hurtMob(g, b, 1e9, { kind: 'dot' }); }
        play(g, 2.4, care);
        hurtMob(g, b, 1, { kind: 'melee' });
        assert.ok(p.bosses.includes(id));
        play(g, 1, care);
        g.boss = null;
        g.leaveDungeon();
        play(g, 2, care);
      },
      vuur: () => {
        const v = g.world.interact.find((o) => o.kind === 'vuur'), was = R.derive(p);
        beside(v, 1.4);
        assert.ok(g.target === v, `${id}: de hendel van het vuur, niet ${g.target?.kind}`);
        g.interact();
        play(g, 2, care);
        const now = R.derive(p);
        assert.ok(p.vuren.includes(id) && !g.usable(v) && now.maxHp > was.maxHp * 1.005 && now.power > was.power * 1.005, `${id}: het vuur maakt je sterker`);
        const next = ISLES[ISLES.indexOf(isle) + 1];
        assert.ok(!next || canSail(p, next.id));
      },
    };
    const todo = Object.keys(isle.quests), seen = new Set();
    assert.ok(todo.filter((q) => QUESTS[q].main).length >= 5, id);
    for (let round = 0; round < todo.length && seen.size < todo.length; round++) for (const q of todo) {
      if (seen.has(q) || QUESTS[q].giver !== 'mare' && g.world.land.id !== id) continue;
      while (p.level < QUESTS[q].level && (!QUESTS[q].after || seen.has(QUESTS[q].after))) R.addXp(p, 5000);
      if (Q.questState(p, q) !== 'open') continue;
      const who = g.npcs.find((n) => n.id === QUESTS[q].giver), xp = R.xpTotal ? 0 : p.xp;
      assert.ok(who, `${q}: ${QUESTS[q].giver} is er niet`);
      beside(who);
      assert.equal(g.target?.id, who.id, q);
      Q.accept(g, q);
      for (const [i, goal] of QUESTS[q].goals.entries()) {
        const spot = Q.questGoal(g, q);
        assert.ok(!spot || Number.isFinite(spot.x + spot.z) && spot.label, `${q}: ${JSON.stringify(spot)}`);
        assert.ok(does[goal.type], `${q}: ${goal.type}`);
        does[goal.type](goal);
        const [have, need] = Q.goalState(p, q, i);
        assert.equal(have, need, `${q}: ${Q.goalLabel(goal)}`);
      }
      const r = Q.finish(g, q);
      assert.ok(r && r.xp > 0 && r.gold > 0 && xp >= 0, q);
      seen.add(q);
      while (g.p.level < QUESTS[q].level) R.addXp(p, 5000);
    }
    assert.deepEqual(todo.filter((q) => !seen.has(q)), [], `${id}: deze opdrachten gaan nooit open`);
    // Na het laden brandt het vuur nog
    g.clearArea();
    goTo(g, HOME);
    goTo(g, id);
    assert.ok(g.world.beacon && !g.usable(g.world.interact.find((o) => o.kind === 'vuur')));
    g.clearArea();
    goTo(g, HOME);
  }
});

test('elk eiland heeft een eigen prikbord, met premies voor de vijanden van dat eiland', () => {
  for (const isle of ISLES) {
    const { id } = isle, g = on(id, 'jager', ZONES[id].levels[0] + 3), { p } = g, atHome = Q.offersAt(p), b = g.world.interact.find((o) => o.kind === 'board');
    assert.ok(b && atHome.length === 3 && !Q.offersAt(p, id).length, id);
    g.target = b;
    g.interact();
    const list = Q.offersAt(p, id);
    assert.equal(list.length, 3);
    assert.deepEqual(Q.offersAt(p), atHome, 'de premies in het dorp blijven hangen');
    for (let i = 0; i < 30; i++) { Q.refreshBounties(p, true, id); for (const k of Q.offersAt(p, id)) { const [goal] = p.quests.offers[k].goals; assert.ok(goal.zone === id || goal.mobs.every((m) => ZONES[id].mobs[m]), JSON.stringify(goal)); } }
    for (let i = 0; i < 30; i++) { Q.refreshBounties(p, true); for (const k of Q.offersAt(p)) { const [goal] = p.quests.offers[k].goals; assert.ok(!ISLE[goal.zone] && !(goal.mobs || []).some((m) => isle.mobs[m]), JSON.stringify(goal)); } }
    // Een premie aannemen, afmaken, en op dit eiland inleveren
    const q = Q.offersAt(p, id)[0], [goal] = p.quests.offers[q].goals;
    Q.accept(g, q);
    for (let i = 0; i < goal.n; i++) { const m = makeMob(g, goal.mobs?.[0] || Object.keys(isle.mobs)[0], g.me.x + 3, g.me.z, { level: 35, elite: !goal.mobs }); hurtMob(g, m, 1e9, { kind: 'dot' }); }
    assert.ok(Q.isReady(p, q));
    assert.ok(Math.hypot(Q.questGoal(g, q).x - b.x, Q.questGoal(g, q).z - b.z) < 0.1, 'de wijzer wijst naar het bord hier');
    g.clearArea();
    goTo(g, HOME);
    assert.ok(/Schip/.test(Q.questGoal(g, q).label), 'thuis wijst hij naar het schip');
    const gold = p.gold;
    assert.ok(Q.finish(g, q) && p.gold > gold && !p.quests.offers[q]);
  }
});
