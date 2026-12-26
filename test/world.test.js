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
import { lift } from '../src/game/glide.js';
import { ZONES, STORY, OUTPOSTS } from '../src/data/zones.js';
import { GIANT_SPOTS, VILLAGE } from '../src/world/layout.js';
import { CLASSES, FORM_RANKS } from '../src/data/classes.js';
import { HARD, MODS } from '../src/data/hard.js';
import { UNIQUES } from '../src/data/items.js';
import { useSkill } from '../src/game/abilities.js';
import { removeAlly } from '../src/game/allies.js';
import { killMob } from '../src/game/combat.js';
import { canEnter, cleared, omens } from '../src/game/hard.js';
import { FISH, RECIPES } from '../src/data/fish.js';
import { ACHIEVEMENTS, PETS } from '../src/data/quests.js';
import { HOME_PRICE, ROOMS } from '../src/data/home.js';
import { GIANTS } from '../src/data/mobs.js';
import { buyHouse, buyRoom, sleepHome } from '../src/game/town.js';
import * as Q from '../src/game/quests.js';
import { castSpot, pickFish, startFish, waterKind } from '../src/game/fishing.js';
import { buyRod, canCook, cook, eatDish, sellCatch, sellFish } from '../src/game/cooking.js';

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

test('elke vliegroute is te vliegen met de zweefvleugels', () => {
  const g = start('krijger', 30);
  g.p.glider = '#c8402e';
  assert.equal(world.winds.length, 8);
  for (const w of world.winds) {
    assert.ok(w.route, `${w.name} heeft geen ringen`);
    g.clearArea();
    g.put(w.x, w.z, 0);
    g.target = w.stone;
    g.interact();
    for (let t = 0; t < 60 && g.route; t += 1 / 30) {
      const { me, route: r } = g, q = r.points[r.next], dx = q.x - me.x, dz = q.z - me.z, slope = (q.y - 1.1 - me.y) / Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz);
      const up = !r.next && me.y < q.y - 1.2 && Math.hypot(me.x - w.x, me.z - w.z) < w.r, f = up ? 0 : 1;
      // De kijkhoek die precies genoeg daalt om de volgende ring te halen.
      let pitch = 0, best = 9;
      for (let a = -0.9; a < 0.5; a += 0.04) { const l = lift(a, me.gs), e = Math.abs(l.vy / me.gs - slope); if (e < best) { best = e; pitch = a; } }
      me.hp = g.d.maxHp;
      g.update(1 / 30, { mx: -Math.sin(yaw) * f, mz: -Math.cos(yaw) * f, yaw, pitch, skill: -1, jump: me.grounded, glide: true });
    }
    assert.ok(g.p.routes[w.id] > 0, `${w.name} niet uitgevlogen`);
  }
});

test('zweven breekt je val en een duikaanval raakt vijanden', () => {
  const fall = (input) => { const g = start('krijger', 12); g.p.glider = '#c8402e'; g.put(60, -100, 0); const { me } = g, y = me.y; me.y = me.camY = me.top = y + 24; me.grounded = false; me.high = 24; let low = me.hp; for (let t = 0; t < 40 && !(me.grounded && t > 0.5); t += 1 / 30) { for (const m of [...g.mobs]) if (!m.test) removeMob(g, m); input(g, y); low = Math.min(low, me.hp); } return [g, low]; };
  const step = (g, o) => g.update(1 / 30, { mx: 0, mz: 0, yaw: 0, pitch: 0, skill: -1, ...o });
  const [a, hurt] = fall((g) => step(g, {}));
  assert.ok(hurt < a.d.maxHp * 0.5, 'een val van 24 meter doet pijn');
  const [b, soft] = fall((g) => step(g, { glide: true }));
  assert.equal(soft, b.d.maxHp);
  const mob = (g) => { const m = makeMob(g, 'golem', g.me.x + 1.5, g.me.z, { level: 12 }); m.test = true; return m; };
  let m;
  const [c, safe] = fall((g) => { m ||= mob(g); step(g, { attack: true }); });
  assert.equal(safe, c.d.maxHp);
  assert.ok(m.hp < m.maxHp, 'de duikaanval mist');
});

test('elke vaardigheid en elke variant doet echt iets', () => {
  for (const [cls, c] of Object.entries(CLASSES)) {
    const g = start(cls, 20);
    g.put(0, 74, Math.PI);
    g.load(150);
    g.p.skillPoints = 60;
    for (const s of c.skills) while (R.rankSkill(g.p, s.id));
    g.changed();
    for (let i = 0; i < 4; i++) for (let form = 0; form < 3; form++) {
      const s = c.skills[i], name = R.skillNow(g.p, s, form).name;
      assert.ok(R.setForm(g.p, s.id, form), name);
      for (const m of [...g.mobs]) removeMob(g, m);
      for (const a of [...g.allies]) removeAlly(g, a);
      g.put(0, 74, Math.PI);
      Object.assign(g, { buff: {}, nextDouble: 0, cds: [0, 0, 0, 0] });
      Object.assign(g.me, { mana: 999, hp: g.d.maxHp, hidden: 0, frost: null, dead: false });
      const foes = [-1.5, 0, 1.5].map((x) => { const m = makeMob(g, 'zompie', x, 78.2, { level: 20, awake: true }); m.hp = m.maxHp = 1e7; return m; });
      play(g, 0.1, () => ({ yaw: Math.PI, pitch: -0.1 }));
      assert.ok(useSkill(g, i), `${name} doet niets`);
      let hit = 0;
      play(g, 6.5, () => { g.d.maxHp = g.me.hp = 1e6; for (const m of foes) { hit += m.maxHp - m.hp; m.hp = m.maxHp; } return { yaw: g.me.yaw, pitch: g.me.pitch }; });
      g.changed();
      assert.ok(hit > 0 || s.dmg === 0 && form === 0 || Object.keys(g.buff).length, `${name} raakt niemand`);
      assert.ok(foes.every((m) => Number.isFinite(m.x + m.z + m.hp)) && Number.isFinite(g.me.x + g.me.y + g.me.z), name);
    }
  }
});

test('varianten komen vrij op rang 2 en 4 en vallen weg na opnieuw leren', () => {
  const p = R.newPlayer('magier');
  while (p.level < 12) R.addXp(p, 400);
  const s = CLASSES.magier.skills[0];
  assert.deepEqual(FORM_RANKS, [1, 2, 4]);
  assert.equal(R.setForm(p, s.id, 1), false);
  R.rankSkill(p, s.id);
  assert.ok(R.setForm(p, s.id, 1));
  assert.equal(R.skillNow(p, s).name, s.forms[0].name);
  assert.equal(R.setForm(p, s.id, 2), false);
  R.rankSkill(p, s.id); R.rankSkill(p, s.id);
  assert.ok(R.setForm(p, s.id, 2));
  R.respec(p);
  assert.equal(R.skillNow(p, s).name, s.name);
});

test('kerkers op Heldhaftig en Mythisch zijn zwaarder, hebben vloeken en geven betere buit', () => {
  const g = start('krijger', 24), { p } = g;
  assert.ok(!canEnter(p, 'weide', 1));
  p.bosses.push('weide');
  assert.ok(canEnter(p, 'weide', 1) && !canEnter(p, 'weide', 2));
  const run = (hard, mods) => {
    p.omens.weide = mods;
    g.enterDungeon('weide', hard);
    play(g, 1.5);
    assert.equal(g.hard, hard);
    const boss = g.dungeon.master, r = g.dungeon.boss.room;
    assert.ok(boss.level >= 24 + hard && g.mobs.every((m) => m.level >= 22));
    const count = g.mobs.length, n = g.mobs.find((m) => !m.boss && !m.elite);
    if (mods.includes('bom') && g.mods.has('bom')) { const was = g.dangers.length; killMob(g, n); assert.ok(g.dangers.length > was); }
    g.put(g.dungeon.X(r.x), g.dungeon.Z(r.y));
    g.me.hp = g.d.maxHp = 1e6;
    play(g, 6, () => { g.me.hp = g.d.maxHp = 1e6; return {}; });
    killMob(g, boss);
    play(g, 3);
    assert.equal(cleared(p, 'weide'), hard);
    assert.ok(p.hard.weide[`t${hard}`] > 0 && !p.omens.weide && g.dungeon.done);
    g.leaveDungeon();
    play(g, 1.5);
    assert.ok(!g.dungeon && !g.hard && !g.mods.size);
    return count;
  };
  const few = run(1, ['bom', 'snel']), many = run(2, ['menigte', 'puin']);
  assert.ok(many > few * 1.2, `${few} en ${many}`);
  assert.equal(omens(p, 'weide').length, 2);
  // Elke vloek kan zonder fouten draaien.
  for (const k of Object.keys(MODS)) { p.omens.weide = [k, 'snel']; g.enterDungeon('weide', 1); play(g, 1.2); const m = g.mobs.find((x) => !x.boss); g.put(m.x, m.z); play(g, 5, () => { g.me.hp = g.d.maxHp; return {}; }); g.leaveDungeon(); play(g, 1.2); }
});

test('bijzondere vondsten uit zware kerkers komen alleen daar vandaan en hun kracht werkt', () => {
  const only = Object.keys(UNIQUES).filter((k) => UNIQUES[k].hard), seen = new Set();
  for (let i = 0; i < 3000; i++) { const a = R.lootItem('mythe', 40, { cls: 'krijger', zone: 'bos', luck: 200 }), b = R.lootItem('mythe', 40, { cls: 'krijger', zone: 'bos', luck: 200, hard: 2 }); assert.ok(!UNIQUES[a.unique]?.hard); if (UNIQUES[b.unique]?.hard) seen.add(b.unique); }
  assert.deepEqual([...seen], only.filter((k) => UNIQUES[k].from === 'bos'));
  assert.ok(HARD[2].luck > HARD[1].luck);
  const g = start('jager', 30);
  g.put(0, 74, Math.PI);
  for (const k of only) {
    const u = UNIQUES[k], item = R.makeItem(30, 'legendarisch', { unique: k });
    g.p.gear[R.SLOTS[u.type] ? u.type : Object.keys(R.SLOTS).find((s) => R.SLOTS[s].type === u.type)] = item;
    g.changed();
    assert.ok(g.d.powers.has(u.power), k);
  }
  const wear = (slot, unique) => { g.p.gear[slot] = R.makeItem(30, 'legendarisch', { unique }); g.changed(); };
  wear('amulet', 'krijgstrofee');
  let shade = false;
  for (let round = 0; round < 6; round++) {
    const foes = [-1, 0, 1].map((x) => makeMob(g, 'zompie', x, 76.5, { level: 30, awake: true, elite: x === 0 }));
    for (const m of foes) for (const k of ['poison', 'freeze', 'burn']) m.st[k] = { until: g.t + 9, dps: 20, tick: 0 };
    g.d.maxHp = g.me.hp = 1e6;
    play(g, 0.6);
    killMob(g, foes[1]);
    play(g, 2, () => { g.me.hp = 1e6; shade ||= g.allies.some((a) => a.summon); return {}; });
    for (const m of [...g.mobs]) removeMob(g, m);
  }
  assert.ok(g.buff.power?.v >= 0.25, 'trofee');
  assert.ok(shade, 'schim');
  wear('amulet', 'moederhart');
  g.me.hp = 1; g.me.potCd = 0; g.p.potions.hp = 1; g.drink('hp');
  assert.ok(g.buff.guard?.v >= 0.3);
});

/** Zet de speler op de steiger met het water voor zich. */
const toDock = (g) => { g.put(-45.5, -45); g.me.yaw = 0; g.waterAt = 0; };
/** Vist zoals een mens: inhalen als het kan, loslaten als de vis trekt. Geeft true als er iets gevangen is. */
const angle = (g, id, clumsy) => {
  const { p } = g, count = () => Object.values(p.fishBook).reduce((n, b) => n + b.n, 0), had = count();
  startFish(g);
  assert.ok(g.fish, 'de lijn gaat niet uit');
  for (let i = 0; i < 2400 && g.fish; i++) {
    const f = g.fish;
    g.mobs.length = 0;
    let attack = f.phase === 'beet' && f.t > 0.2;
    if (f.phase === 'beet') f.id = id;
    if (f.phase === 'strijd') { if (f.odd) { delete f.odd; f.def = FISH[id]; } attack = clumsy || (!f.pulling && f.tension < 0.7); }
    play(g, 1 / 30, () => ({ yaw: 0, attack }));
  }
  return count() > had;
};

test('vissen: elk water heeft zijn vissen, en met geduld vang je ze', () => {
  assert.equal(Object.keys(FISH).length, ACHIEVEMENTS.visboek.n);
  for (const kind of ['weide', 'bos', 'moeras', 'woestijn', 'sneeuw', 'schaduw', 'lava', 'zee']) for (const night of [false, true]) { const id = pickFish({ rod: 1 }, kind, night, () => 0.2); assert.ok(FISH[id].in.includes(kind), kind); }
  const seen = new Set();
  for (let i = 0; i < 6000; i++) for (const k of ['weide', 'bos', 'moeras', 'woestijn', 'sneeuw', 'schaduw', 'lava', 'zee']) seen.add(pickFish({ rod: 3 }, k, true));
  assert.equal(seen.size, 30, 'elke soort bijt ooit');

  const g = start('krijger', 4), { p } = g;
  toDock(g);
  play(g, 0.4, () => ({ yaw: 0 }));
  assert.equal(g.target, null, 'zonder hengel geen vissen');
  p.rod = 1;
  play(g, 0.4, () => ({ yaw: 0 }));
  assert.equal(g.target?.kind, 'water');
  assert.equal(waterKind(world, g.target.x, g.target.z), 'weide');
  let ok = 0;
  for (let i = 0; i < 6; i++) ok += angle(g, 'baars');
  assert.ok(ok >= 5, `${ok} van de 6 gevangen`);
  assert.equal(p.pantry.baars, ok);
  assert.ok(p.fishBook.baars.best >= FISH.baars.cm[0]);
  assert.equal(angle(g, 'zwaardvis', true), false, 'blijven trekken breekt de lijn');
  // Weglopen haalt de lijn in, en de knop die je nog vasthoudt is geen klap
  startFish(g);
  play(g, 1);
  play(g, 0.1, () => ({ mx: 1, attack: true }));
  assert.equal(g.fish, null);
  assert.equal(g.me.atk, null);
  const gold = p.gold;
  sellFish(g, 'baars', 1);
  assert.equal(p.gold, gold + FISH.baars.price);
  p.pantry.goudkarper = 1;
  sellCatch(g);
  assert.deepEqual(p.pantry, { goudkarper: 1 });
});

test('in lava vissen kan alleen met de Magmahengel', () => {
  const g = start('krijger', 22), { p, me } = g;
  p.rod = 2;
  p.gold = 9000;
  let spot = null;
  for (let a = 0; a < 6.28 && !spot; a += 0.1) for (let r = 9; r < 15 && !spot; r += 0.5) { const x = -34 + Math.sin(a) * r, z = -196 + Math.cos(a) * r; if (world.hot(x, z, world.terrain.height(x, z)) || !world.space.free(x, z, 0.6, world.floor(x, z))) continue; g.put(x, z); me.yaw = Math.atan2(-34 - x, -196 - z) + Math.PI; if (castSpot(g)?.zone === 'lava') spot = [x, z, me.yaw]; }
  assert.ok(spot, 'er is een plek aan de lava');
  startFish(g);
  assert.ok(!g.fish, 'een gewone lijn verbrandt');
  buyRod(g, 3);
  assert.equal(p.rod, 3);
  g.mobs.length = 0;
  startFish(g);
  assert.equal(g.fish?.zone, 'lava');
  g.clearArea();
  assert.equal(g.fish, null);
});

test('elk recept is te maken en geeft echt een bonus', () => {
  const g = start('magier', 15), { p } = g;
  for (const [id, r] of Object.entries(RECIPES)) {
    assert.ok(!canCook(p, id));
    for (const [k, n] of Object.entries(r.need)) { assert.ok(k === 'vis' || FISH[k] || ['vlees', 'kruid'].includes(k), k); p.pantry[k === 'vis' ? 'voorn' : k] = (p.pantry[k === 'vis' ? 'voorn' : k] || 0) + n; }
    cook(g, id);
    assert.equal(p.dishes[id], 1, id);
    assert.deepEqual(p.pantry, {}, id);
    p.food = null;
    const before = JSON.stringify(R.derive(p));
    eatDish(g, id);
    assert.equal(p.dishes[id], undefined);
    assert.notEqual(JSON.stringify(R.derive(p)), before, `${id} doet niets`);
  }
  // Vrije keuze neemt de goedkoopste vis
  p.pantry = { goudkarper: 1, voorn: 1 };
  cook(g, 'gebakken');
  assert.deepEqual(p.pantry, { goudkarper: 1 });
});

test('geurkruid plukken, en later groeit het terug', () => {
  const g = start('jager', 5), { p } = g, o = world.interact.find((x) => x.kind === 'kruid');
  g.put(o.x + 1.2, o.z);
  g.me.yaw = Math.atan2(-1.2, 0) + Math.PI;
  play(g, 0.6, () => ({ yaw: g.me.yaw }));
  assert.equal(g.target, o);
  assert.equal(o.mesh.visible, true);
  g.interact();
  assert.ok(p.pantry.kruid >= 1);
  assert.ok(!g.usable(o));
  p.time += 601;
  assert.ok(g.usable(o));
});

test('een eigen huis: dicht tot je het koopt, daarna is alles binnen te bereiken', () => {
  const g = start('krijger', 12), { p } = g, H = world.home, first = [world.interact.length, world.lights.length, world.fires.length, world.smoke.length];
  // Te voet uitwaaieren vanaf de stoep, in stapjes van 25 cm.
  const walk = () => {
    const S = 0.25, N = 140, ox = H.x - 17, oz = H.z - 17, seen = new Map(), at = (k) => [ox + Math.floor(k / N) * S, oz + (k % N) * S], id = (x, z) => Math.round((x - ox) / S) * N + Math.round((z - oz) / S);
    const from = id(H.front.x, H.front.z - 5), queue = [from];
    seen.set(from, world.floor(...at(from), 1e9));
    for (const k of queue) for (const d of [1, -1, N, -N]) {
      const [x, z] = at(k + d), y = seen.get(k), f = world.floor(x, z, y + 0.62);
      if (seen.has(k + d) || Math.max(Math.abs(x - H.x), Math.abs(z - H.z)) > 16 || f - y > 0.62 || !world.space.free(x, z, 0.36, f)) continue;
      seen.set(k + d, f);
      queue.push(k + d);
    }
    const spots = queue.map((k) => [...at(k), seen.get(k)]);
    return { inside: spots.filter(([x, z, y]) => H.inside(x, z) && y < H.y + 1.5).length, near: (o) => spots.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < o.r - 0.2) };
  };
  let w = walk();
  assert.equal(VILLAGE.houses.filter(Boolean).length, 11, 'de andere huizen blijven staan');
  assert.equal(w.inside, 0);
  assert.deepEqual(H.things.map((o) => o.kind), ['huis']);
  assert.ok(w.near(H.things[0]));
  p.gold = HOME_PRICE - 1;
  assert.equal(buyHouse(g), false);
  p.gold = 1e6;
  Q.accept(g, 't1');
  assert.equal(buyHouse(g), true);
  assert.equal(p.gold, 1e6 - HOME_PRICE);
  assert.ok(Q.isReady(p, 't1'));
  assert.equal(ACHIEVEMENTS.thuis.check(p), 1);
  w = walk();
  assert.ok(w.inside > 700);
  assert.deepEqual(H.things.filter((o) => !w.near(o)).map((o) => o.kind), []);
  // Met de volle inboedel, alle trofeeën en alle dieren
  p.bosses = [...STORY]; p.giants = Object.keys(GIANTS); p.pets = Object.keys(PETS); p.fishBook = Object.fromEntries(Object.keys(FISH).map((k) => [k, { n: 1, best: 30 }]));
  for (const id of Object.keys(ROOMS)) { const had = p.gold; buyRoom(g, id); buyRoom(g, id); assert.equal(p.gold, had - ROOMS[id].price, id); }
  assert.equal(ACHIEVEMENTS.droomhuis.check(p), ACHIEVEMENTS.droomhuis.n);
  w = walk();
  assert.ok(w.inside > 500);
  assert.deepEqual(H.things.filter((o) => !w.near(o)).map((o) => `${o.kind} ${o.id || ''}`), []);
  assert.deepEqual([...new Set(H.things.map((o) => o.kind))].sort(), ['bed', 'huis', 'kook', 'kruid', 'stash', 'trofee', 'werkbank']);
  assert.equal(H.pets.length, p.pets.length - (p.pet ? 1 : 0));
  // De deur gaat open als je ervoor staat, en je loopt gewoon naar binnen
  g.put(H.front.x, H.front.z - 1.4);
  for (let i = 0; i < 30; i++) H.update(1 / 30, i / 30, g.me);
  assert.ok(H.open > 0.8);
  play(g, 1.2, () => ({ mx: 0, mz: 1, yaw: Math.PI }));
  assert.ok(g.indoors);
  // Wie binnen bewaart, staat na het laden weer op de vloer en niet op zolder
  g.put(H.x, H.z);
  assert.ok(g.me.y < H.y + 1);
  // Een ander spel in dezelfde wereld begint weer met een leeg huis, ook als je daar vroeger in het gras stond
  const other = start('jager', 3);
  other.put(H.x + 1, H.z);
  assert.ok(!H.inside(other.me.x, other.me.z, 0.5));
  assert.equal(H.owned, false);
  assert.deepEqual([world.interact.length, world.lights.length, world.fires.length, world.smoke.length], first);
  assert.equal(walk().inside, 0);
});

test('wonen loont: uitgerust, meer goud en XP, trofeeën en een extra portie', () => {
  const g = start('magier', 12), { p } = g, base = R.derive(p);
  assert.equal(p.house, null);
  p.house = { items: {} };
  sleepHome(g, 0.29);
  assert.equal(R.derive(p).xp, base.xp + 15);
  assert.equal(Math.round(p.rest.until - p.time), 600);
  p.house.items = Object.fromEntries(Object.keys(ROOMS).map((k) => [k, 1]));
  p.bosses = ['weide', 'bos']; p.giants = ['knor'];
  sleepHome(g, 0.82);
  const d = R.derive(p);
  assert.deepEqual([d.xp - base.xp, d.gold - base.gold, d.pet - base.pet, d.elite - base.elite], [30, 10, 20, 3]);
  // Na twintig minuten is het voorbij
  p.time = p.rest.until + 1;
  play(g, 0.2);
  assert.equal(p.rest, null);
  // In je eigen keuken blijft er soms een portie over, boven een kampvuur nooit
  const real = Math.random;
  Math.random = () => 0.1;
  for (const [home, n] of [[true, 2], [false, 1]]) { p.dishes = {}; p.pantry = { voorn: 1 }; cook(g, 'gebakken', home); assert.equal(p.dishes.gebakken, n); }
  Math.random = real;
  // Het huis blijft bewaard, en wie nog geen huis had krijgt een dichte deur
  const copy = R.migrate(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(copy.house, p.house);
  const old = JSON.parse(JSON.stringify(p));
  delete old.house; delete old.rest;
  assert.equal(R.migrate(old).house, null);
});
