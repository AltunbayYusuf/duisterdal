import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { ARMS, ARM_AT, ARM_STEP, armRank } from '../src/data/arms.js';
import { CLASSES, MAX_RANK } from '../src/data/classes.js';
import { WEAPONS } from '../src/data/items.js';
import { GIANTS } from '../src/data/mobs.js';
import { ZONES } from '../src/data/zones.js';
import { ARM_DO } from '../src/game/arms.js';
import { useSkill } from '../src/game/abilities.js';
import { Game } from '../src/game/game.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { angleDiff, angleTo, dist } from '../src/core/util.js';
import { skillColor } from '../src/gfx/icons.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), KINDS = Object.keys(WEAPONS), FAR = 5000;
const heard = [], aim = { yaw: 0, pitch: 0 }, ui = new Proxy({}, { get: (_, k) => (...a) => { if (k === 'tip') heard.push(a[0]); } }), look = (yaw, pitch) => Object.assign(aim, { yaw, pitch });
/** Wat de vaardigheden zelf in de wereld zetten en nog niet hebben opgeruimd. */
const left = new Set();
for (const box of [stage.scene, stage.lights]) {
  const { add, remove } = box;
  box.add = (...o) => { if (/game.arms\.js/.test(new Error().stack.split('\n')[2])) o.forEach((x) => left.add(x)); return add.apply(box, o); };
  box.remove = (...o) => { o.forEach((x) => left.delete(x)); return remove.apply(box, o); };
}
const weapon = (p, kind) => { p.gear.weapon = kind && Object.assign(R.makeItem(p.level, 'zeldzaam', { type: 'weapon', kind }), { affixes: {}, unique: undefined }); };
/** Een held in het veld buiten het dorp, met dit wapen en zonder iets om zich heen. */
const begin = (kind, level = 20, cls = 'krijger') => {
  const p = R.newPlayer(cls);
  while (p.level < level) R.addXp(p, 400);
  weapon(p, kind);
  const g = new Game({ stage, player: p, ui, world, look });
  field(g);
  return g;
};
const alone = (g) => { for (const m of [...g.mobs]) removeMob(g, m); for (const c of g.critters) c.dead = true; };
const field = (g) => { g.put(0, 74, Math.PI); alone(g); g.me.inv = 1e9; g.me.mana = g.d.maxMana; };
const play = (g, seconds, input = () => ({}), after = () => {}) => { for (let t = 0; t < seconds; t += 1 / 30) { g.me.inv = 1e9; g.update(1 / 30, { mx: 0, mz: 0, ...aim, skill: -1, ...input(t) }); after(t); } };
/** Een taaie vijand: D meter voor je, q meter opzij. */
const foe = (g, D, q = 0, kind = 'goblin') => { const { me } = g, s = Math.sin(aim.yaw), c = Math.cos(aim.yaw), m = makeMob(g, kind, me.x - s * D + c * q, me.z - c * D - s * q, { level: 20, awake: true }); m.hp = m.maxHp = 1e7; m.speed = 0; m.atkCd = 1e9; return m; };
const face = (g, m) => { const { me } = g; g.look(angleTo(me, m) + Math.PI, Math.atan2(m.y + m.h * 0.6 - (me.camY + 1.62), dist(m, me))); };
/** Druk op C en speel door. */
const cast = (g, seconds, o) => { let n = 0; play(g, seconds, () => (n++ ? { ...o?.() } : { ...o?.(), skill: 4 })); };
const hurt = (m) => m.maxHp - m.hp;
const free = (g, what) => { const { me } = g; assert.ok(g.area.space.free(me.x, me.z, me.r * 0.9, me.y + 0.05) && (!g.dungeon || g.dungeon.open(me.x, me.z)), what); };
const clean = (g, what) => { const { me } = g; assert.ok(!g.arms.length && !me.away && !me.charge && !me.beam && !me.pose && !left.size, `${what}: er is niets blijven hangen`); };

test('elk soort wapen heeft een eigen vaardigheid, met naam, tekst, icoon en rangen', () => {
  assert.deepEqual(Object.keys(ARMS).sort(), [...KINDS].sort());
  const own = Object.values(CLASSES).flatMap((c) => c.skills.map((s) => s.id));
  assert.equal(new Set([...own, ...Object.values(ARMS).map((s) => s.id)]).size, own.length + KINDS.length, 'geen dubbele namen');
  for (const s of Object.values(ARMS)) {
    assert.equal(typeof ARM_DO[s.id], 'function', s.id);
    assert.match(skillColor(s.id), /^#/);
    assert.ok(s.name && s.mana > 0 && s.cd > 0);
    assert.equal(new Set(Array.from({ length: MAX_RANK }, (_, i) => s.text(i + 1))).size, MAX_RANK, `${s.name}: elke rang doet meer`);
  }
  for (let L = 1, last = 0; L <= 60; L++) { const r = armRank(L); assert.ok(r >= last && r <= MAX_RANK && !r === L < ARM_AT, `level ${L}`); last = r; }
  assert.equal(armRank(ARM_STEP * (MAX_RANK - 1)), MAX_RANK);
});

test('elke vaardigheid raakt, kost mana, laat die van je class met rust en ruimt alles op', () => {
  for (const kind of KINDS) {
    const g = begin(kind), s = ARMS[kind], m = foe(g, 7), mana = g.me.mana;
    face(g, m);
    let low = mana;
    cast(g, 0.1);
    low = g.me.mana;
    assert.ok(low < mana - s.mana * 0.8, `${s.name} kost mana`);
    assert.ok(g.cds[4] > s.cd * g.d.cdMult - 0.2, `${s.name} moet afkoelen`);
    assert.deepEqual(g.cds.slice(0, 4), [0, 0, 0, 0]);
    play(g, 12);
    assert.ok(hurt(m) > g.d.power * s.dmg * 0.8, `${s.name} doet schade`);
    clean(g, s.name);
    assert.ok(g.me.cd < 0.1, `${s.name}: daarna kun je weer gewoon slaan`);
    free(g, s.name);
  }
});

test('wat door alles heen gaat, raakt ook alles', () => {
  const hits = (kind, spots, seconds = 4) => {
    const g = begin(kind), list = spots.map(([D, q]) => foe(g, D, q)), seen = list.map(() => 0);
    face(g, list[2]); // schuin omlaag het veld in, dan ligt de hele rij in de lijn
    let was = list.map((m) => m.hp), n = 0;
    play(g, seconds, () => (n++ ? {} : { skill: 4 }), () => list.forEach((m, i) => { if (m.hp < was[i]) { seen[i]++; was[i] = m.hp; } }));
    return seen;
  };
  const row = [[5, 0], [9, 0], [13, 0]];
  assert.deepEqual(hits('zwaard', [...row, [9, 6]]), [1, 1, 1, 0]);
  assert.deepEqual(hits('bijl', row), [2, 2, 2], 'een keer op de heenweg en een keer op de terugweg');
  assert.deepEqual(hits('boog', row), [1, 1, 1]);
  assert.deepEqual(hits('hamer', [[4, 0], [-5, 0], [0, 7], [14, 0]]), [1, 1, 1, 0], 'alles binnen negen meter');
  const beam = hits('staf', row);
  assert.ok(beam.every((n) => n >= 8), `de straal gaat door de hele rij: ${beam}`);
});

test('een geworpen wapen komt altijd terug in je hand', () => {
  const swing = (g, kind, what) => {
    for (let t = 0; t < 7 && g.me.away; t += 0.1) play(g, 0.09);
    play(g, 0.3);
    clean(g, `${kind}, ${what}`);
    let n = 0;
    play(g, 0.5, () => ({ attack: true }), () => { if (g.me.atk) n++; });
    assert.ok(n, `${kind}, ${what}: je kunt weer slaan`);
  };
  const thrown = (kind) => { const g = begin(kind); g.look(Math.PI, 0.05); cast(g, 0.3); assert.ok(g.me.away, `${kind} is onderweg`); return g; };
  for (const kind of ['bijl', 'speer', 'dolk']) {
    swing(thrown(kind), kind, 'in de lucht');
    let g = thrown(kind);
    play(g, 2, () => ({ mx: 0, mz: -1, sprint: true }));
    swing(g, kind, 'terwijl je wegrent');
    g = thrown(kind);
    g.put(0, 9, 0);
    clean(g, `${kind}, ergens anders heen`);
    g = thrown(kind);
    g.me.dead = true;
    play(g, 0.1);
    clean(g, `${kind}, dood`);
    g = thrown(kind);
    weapon(g.p, 'zwaard');
    g.changed();
    play(g, 0.1);
    swing(g, kind, 'met een ander wapen in je hand');
    // In een kerker, recht tegen een muur
    g = begin(kind);
    g.buildDungeon('weide', ZONES.weide.dungeon, {});
    alone(g);
    for (let i = 0; i < 8; i++) { g.cds[4] = 0; g.me.mana = 999; g.look(i * 0.785, 0); cast(g, 0.3); swing(g, kind, 'tegen een muur'); }
    g.closeDungeon();
  }
});

test('de harpoen trekt een vijand naar je toe, en jou naar een reus', () => {
  let g = begin('speer');
  const m = foe(g, 13);
  face(g, m);
  cast(g, 1.4);
  assert.ok(dist(m, g.me) < m.r + 2.4, `nog ${dist(m, g.me).toFixed(1)} meter`);
  g = begin('speer');
  const big = foe(g, 13, 0, Object.keys(GIANTS)[0]), at = { x: g.me.x, z: g.me.z };
  assert.ok(big.boss);
  face(g, big);
  cast(g, 1.4);
  assert.ok(dist(big, g.me) < big.r + 3, `nog ${dist(big, g.me).toFixed(1)} meter tot de reus`);
  assert.ok(dist(g.me, at) > 5, 'jij beweegt');
  free(g, 'je staat niet in de reus of in een muur');
});

test('de flitsworp zet je achter je vijand, en nooit in een muur', () => {
  const g = begin('dolk');
  const m = foe(g, 12);
  m.yaw = angleTo(m, g.me);
  face(g, m);
  cast(g, 0.3);
  assert.ok(dist(m, g.me) < m.r + 1.6 && Math.abs(angleDiff(angleTo(m, g.me), m.yaw)) > 2, 'je staat in zijn rug');
  play(g, 0.9);
  assert.ok(hurt(m) > g.d.power * ARMS.dolk.dmg * 2.6, 'en steekt drie keer');
  let jumps = 0;
  for (const zone of ['weide', 'vulkaan']) {
    g.buildDungeon(zone, ZONES[zone].dungeon, {});
    const D = g.dungeon, rooms = D.map.rooms.filter((r) => ['start', 'mobs', 'schat'].includes(r.type));
    for (let i = 0; i < 24; i++) {
      alone(g);
      const r = rooms[i % rooms.length], x = D.X(r.x), z = D.Z(r.y), a = i * 2.4;
      g.put(x, z, a);
      g.me.inv = 1e9; g.me.mana = 999; g.cds[4] = 0;
      if (!g.area.space.free(g.me.x, g.me.z, g.me.r, g.me.y + 0.05)) continue; // midden in deze kamer staat iets
      // Een vijand vlak tegen de muur in die richting
      let L = 2;
      while (L < 12 && D.space.free(x + Math.sin(a) * L, z + Math.cos(a) * L, 0.45, g.me.y) && D.open(x + Math.sin(a) * L, z + Math.cos(a) * L)) L += 0.25;
      const e = makeMob(g, 'goblin', x + Math.sin(a) * (L - 0.25), z + Math.cos(a) * (L - 0.25), { level: 20, awake: true });
      e.hp = e.maxHp = 1e7; e.speed = 0; e.atkCd = 1e9;
      face(g, e);
      cast(g, 1.6);
      free(g, `${zone}, kamer ${r.type} ${r.x}, ${r.y}`);
      if (hurt(e) > 0) jumps++;
    }
    g.closeDungeon();
  }
  assert.ok(jumps > 20, `${jumps} worpen waren raak`);
});

test('een slapende eindbaas trekt je zijn kamer niet in', () => {
  for (const kind of ['speer', 'dolk']) {
    const g = begin(kind);
    g.buildDungeon('weide', ZONES.weide.dungeon, {});
    alone(g);
    const D = g.dungeon, r = D.boss.room, boss = makeMob(g, D.bossKind || 'grom', D.X(r.x), D.Z(r.y), { level: 8, room: r.id, zone: 'weide' }), { start } = D;
    D.setGate(true);
    g.put(start.x, start.z, 0);
    boss.x = start.x + 6; boss.z = start.z; // zogenaamd in zicht, maar nog niet wakker
    g.me.inv = 1e9;
    face(g, boss);
    const at = { x: g.me.x, z: g.me.z };
    cast(g, 0.9);
    assert.ok(!boss.awake && hurt(boss) === 0, `${kind}: de baas slaapt door`);
    assert.ok(dist(at, g.me) < 0.5, `${kind}: je blijft staan`);
    play(g, 3);
    clean(g, kind);
    g.closeDungeon();
  }
});

test('de ballista schiet vanzelf, er staat er hoogstens één, en ze verdwijnt weer', () => {
  const g = begin('kruisboog'), m = foe(g, 9);
  cast(g, 5);
  const half = hurt(m);
  assert.ok(half > g.d.power * ARMS.kruisboog.dmg * 4, 'ze schiet zonder dat jij iets doet');
  g.cds[4] = 0; g.me.mana = 999;
  cast(g, 0.5);
  assert.equal(g.arms.length, 1);
  play(g, 11);
  clean(g, 'na tien seconden');
  assert.ok(hurt(m) > half * 2);
  g.cds[4] = 0; g.me.mana = 999;
  cast(g, 1);
  g.buildDungeon('weide', ZONES.weide.dungeon, {});
  assert.equal(g.arms.length, 0, 'ze gaat niet mee de kerker in');
  g.closeDungeon();
});

test('zonder wapen, zonder mana of op level 1 gebeurt er niets', () => {
  const g = begin('zwaard');
  g.me.mana = 3;
  assert.equal(useSkill(g, 4), false);
  g.me.mana = 200;
  g.p.level = 1;
  assert.equal(useSkill(g, 4), false);
  g.p.level = 20;
  weapon(g.p, null);
  g.changed();
  assert.equal(useSkill(g, 4), false);
  assert.deepEqual([g.cds[4], g.arms.length], [0, 0]);
  weapon(g.p, 'zwaard');
  g.changed();
  assert.ok(useSkill(g, 4));
  // Van wapen wisselen geeft geen gratis tweede keer
  play(g, 1);
  weapon(g.p, 'hamer');
  g.changed();
  assert.equal(useSkill(g, 4), false);
  assert.ok(heard.some((s) => /C\b/.test(s)), 'buiten het dorp vertelt een tip over toets C');
});

test('elke class kan met elk wapen, ook uit de lucht, op een paard en in het water', () => {
  for (const cls of Object.keys(CLASSES)) for (const kind of KINDS) {
    const g = begin(kind, 12, cls), m = foe(g, 6);
    if (cls === 'jager') { g.me.y += 6; g.me.grounded = false; }
    if (cls === 'magier') { g.p.horse = 'bruin'; g.me.horse = true; }
    face(g, m);
    cast(g, 3.5);
    assert.ok(hurt(m) > 0 || cls === 'jager', `${cls} met ${kind}`);
    play(g, 9);
    clean(g, `${cls} met ${kind}`);
  }
});

test('de wapens zijn onderling eerlijk: geen enkele is veel sterker of zwakker', () => {
  const list = KINDS.map((kind) => {
    const g = begin(kind, 20), s = ARMS[kind], m = foe(g, 7);
    face(g, m);
    cast(g, 11, () => { g.d.crit = 0; return {}; }); // geluk telt hier niet mee
    return [kind, hurt(m) / g.d.power / (s.cd * (1 + 0.18 * (armRank(20) - 1)))];
  });
  for (const [kind, v] of list) assert.ok(v > 0.12 && v < 0.45, `${kind}: ${v.toFixed(2)} keer je kracht per seconde afkoelen`);
});
