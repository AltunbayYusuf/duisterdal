// Zwamwoud: springen op de hoeden, stuifzwammen, sporenweer, de aanvallen van Moeder Myceel en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { ROOMS, SPECIALS } from '../src/isles/zwam_fight.js';
import { zwam } from '../src/isles/zwam.js';
import { ZONES } from '../src/data/zones.js';
import { SET_TYPES } from '../src/data/items.js';
import { helper } from '../src/game/bossroom.js';
import { has, hurtMob, hurtPlayer } from '../src/game/combat.js';
import { Game } from '../src/game/game.js';
import { ashore, goTo } from '../src/game/lands.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { clearShots } from '../src/game/shots.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { angleTo, dist } from '../src/core/util.js';

const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), ui = new Proxy({}, { get: () => () => {} });
const LEVEL = ZONES.zwam.dungeon.bossLevel, POI = Object.fromEntries(zwam.land.pois.map(([, x, z, o]) => [o.name, { x, z, r: o.r }]));
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < LEVEL) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (zwam.uniques[gear]) p.gear[zwam.uniques[gear].type] = R.makeItem(LEVEL, 'legendarisch', { unique: gear });
  if (zwam.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(LEVEL, 'episch', { set: gear, type });
  const g = new Game({ stage, player: p, ui, world: home });
  g.weather = { kind: 'helder', left: 1e9 };
  return g;
};
let isle = null;
/** Een held op het eiland zelf. Het eiland wordt één keer gebouwd en daarna hergebruikt. */
const ashoreAt = (x, z, cls, gear) => {
  const g = start(cls, gear);
  g.clearArea();
  goTo(g, 'zwam');
  ashore(g);
  g.weather = { kind: 'helder', left: 1e9 };
  g.put(x, z);
  isle = g.world;
  return g;
};
const away = (g) => { g.clearArea(); goTo(g, 'thuis'); };
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
/** Speelt een tijdje door. `each` mag 'klaar' teruggeven om te stoppen. */
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { if (each() === 'klaar') return true; step(g, inp()); } return false; };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.me.inv = 0; };
const quiet = (g) => { for (const m of [...g.mobs]) removeMob(g, m); };
/** Loopt of stuurt naar een plek, en remt op het eind. */
const to = (g, o) => { const d = dist(g.me, o), a = angleTo(g.me, o), k = min(1, d / 0.5); return { mx: sin(a) * k, mz: cos(a) * k, yaw: a + PI }; };

function meet(cls) {
  const g = start(cls);
  g.buildDungeon('zwam', ZONES.zwam.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  for (const m of [...g.mobs]) if (m !== b) removeMob(g, m);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'wortel');
  const calm = (keep = []) => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; b.speed = 0; for (const m of [...g.mobs]) if (m !== b && !keep.includes(m)) removeMob(g, m); };
  const set = (u, v, bu, bv) => { b.act = b.atk = null; g.dangers.length = 0; Object.assign(b, k.P(bu, bv)); g.put(...Object.values(k.P(u, v))); g.me.st = {}; hardy(g); };
  b.act = b.atk = null;
  g.dangers.length = 0;
  return { g, b, k, calm, set };
}

test('van de grond naar de hoogste van De Drie Zussen: alleen met springzwammen en sturen', () => {
  for (const cls of ['krijger', 'magier']) {
    const o = POI['De Drie Zussen'], g = ashoreAt(o.x - 14, o.z, cls), { me, world } = g, ground = world.terrain.height(o.x, o.z);
    const steps = world.springs.filter((s) => dist(s, o) < o.r + 2).sort((a, b) => a.y - b.y), chest = world.interact.filter((c) => c.kind === 'chest' && dist(c, o) < o.r).sort((a, b) => b.y - a.y)[0];
    assert.equal(steps.length, 4);
    assert.ok(chest.y - ground > 17, 'boven staat een kist');
    let i = 0, hurt = 0;
    const bounced = play(g, 40, () => {
      // Van hoed naar hoed: elke keer sturen naar de volgende springzwam, en op het eind naast de kist landen
      const goal = steps[i] && i < 3 ? steps[i] : { x: chest.x + (steps[3].x - chest.x) * -0.35, z: chest.z + (steps[3].z - chest.z) * -0.35 };
      return to(g, goal);
    }, () => { quiet(g); hurt += max(0, g.d.maxHp - me.hp); me.hp = g.d.maxHp; if (i < 3 && me.vy > 12 && dist(me, steps[i]) < 1.3) i++; if (i === 3 && me.grounded && me.y > chest.y - 0.3) return 'klaar'; });
    assert.ok(bounced, `${cls}: blijft steken op hoogte ${(me.y - ground).toFixed(1)}, bij hoed ${i}`);
    play(g, 0.4, () => ({ yaw: angleTo(me, chest) + PI }));
    assert.ok(g.target === chest || dist(me, chest) < 4, 'je kunt bij de kist');
    // En gewoon van de rand af stappen: je valt achttien meter, maar het mos is zacht
    me.hp = g.d.maxHp;
    play(g, 6, () => ({ mx: 1 }), () => { quiet(g); return me.grounded && me.y < ground + 4 ? 'klaar' : 0; });
    assert.ok(me.y < ground + 4 && me.hp >= g.d.maxHp - 1 && hurt < 1, `${cls}: ${me.y.toFixed(1)} hoog, ${Math.round(g.d.maxHp - me.hp)} schade`);
    away(g);
  }
});

test('de trap in de Holle Reus loopt van het mos tot de vuurschaal', () => {
  const o = POI['De Holle Reus'], g = ashoreAt(o.x, o.z + 13), { me, world } = g, lever = world.interact.find((q) => q.kind === 'vuur');
  const turn = angleTo(o, lever) - atan2(-3.2, 6.4), at = (a, r) => ({ x: o.x + sin(a + turn) * r, z: o.z + cos(a + turn) * r }), ground = world.terrain.height(o.x, o.z);
  g.put(...Object.values(at(0.6, 8.4)));
  // Elke trede ligt een stukje verder rond de stam
  let i = 0, high = 0;
  const up = play(g, 40, () => to(g, at(0.86 + i * 0.216, 5.75)), () => { quiet(g); high = max(high, me.y - ground); if (dist(me, at(0.86 + i * 0.216, 5.75)) < 0.45) { if (++i > 29) return 'klaar'; } });
  assert.ok(up && high > 14.4, `trede ${i}, ${high.toFixed(1)} meter hoog`);
  play(g, 3, () => to(g, at(0.86 + 29 * 0.216, 2.6)), () => quiet(g));
  assert.ok(me.y - ground > 14.5 && hypot(me.x - o.x, me.z - o.z) < 3.6, 'en van de laatste trede stap je op de top');
  away(g);
});

test('een stuifzwam neemt een derde van het leven van wie ernaast staat, en groeit weer aan', () => {
  const g = ashoreAt(0, 60), { me, world } = g, puff = world.breakables.filter((o) => o.type === 'stuif' && dist(o, world.land.start ? { x: 0, z: 124 } : o) > 40).sort((a, b) => dist(a, me) - dist(b, me))[0];
  quiet(g);
  g.safe = false;
  const spot = Array.from({ length: 16 }, (_, i) => ({ x: puff.x + sin(i * 0.4) * 1.9, z: puff.z + cos(i * 0.4) * 1.9 })).find((s) => world.space.free(s.x, s.z, 0.5, world.terrain.height(s.x, s.z)));
  g.put(spot.x, spot.z);
  hardy(g);
  const foes = [1.2, 2.6, 7].map((r, i) => { const a = angleTo(me, puff) + (i - 1) * 0.5, m = makeMob(g, 'zwammerik', puff.x + sin(a) * r, puff.z + cos(a) * r, { level: 45, awake: true }); m.st.stun = { until: 1e9 }; m.speed = 0; return m; });
  g.refresh?.();
  const life = (me.hp = R.derive(g.p).maxHp), n = world.breakables.length, hits = play(g, 3, () => ({ yaw: angleTo(me, puff) + PI, pitch: -0.3, attack: true }), () => (world.breakables.includes(puff) ? 0 : 'klaar'));
  assert.ok(hits, 'een gewone klap laat hem barsten');
  assert.ok(foes[0].hp < foes[0].maxHp * 0.7 && foes[1].hp < foes[1].maxHp * 0.7, `${foes.map((m) => (m.hp / m.maxHp).toFixed(2))}`);
  assert.ok(foes[2].hp === foes[2].maxHp, 'wie ver weg staat, merkt niets');
  assert.ok(abs((life - me.hp) / life - 0.12) < 0.01, `zelf verlies je ook wat: ${life - me.hp} van ${life}`);
  assert.ok(world.breakables.length < n && !puff.mesh.visible);
  // Na veertig tellen staat hij er weer, maar niet zolang jij op zijn plek staat
  quiet(g);
  const wait = (s, cam) => { for (let t = 0; t < s; t += 0.1) world.growBack(0.1, cam); };
  wait(45, puff);
  assert.ok(!world.breakables.includes(puff), 'niet dwars door je heen');
  wait(4, { x: 0, z: 0 });
  assert.ok(world.breakables.includes(puff) && puff.mesh.visible);
  // Van een afstand schieten doet jezelf niets
  g.put(puff.x + sin(1) * 6, puff.z + cos(1) * 6);
  me.hp = life;
  g.smash(puff);
  play(g, 0.6, undefined, () => quiet(g));
  assert.equal(me.hp, life);
  away(g);
});

test('twee stuifzwammen naast elkaar gaan na elkaar af', () => {
  const g = ashoreAt(0, 60), { world, me } = g, a = { x: me.x + 7, z: me.z }, b = { x: me.x + 10.5, z: me.z };
  for (const o of [a, b]) world.addPuff(o.x, o.z);
  const [p, q] = world.breakables.slice(-2);
  g.smash(p);
  assert.ok(world.breakables.includes(q));
  play(g, 0.5);
  assert.ok(!world.breakables.includes(q));
  for (const o of [p, q]) { world.regrow.splice(world.regrow.indexOf(o), 1); o.mesh.removeFromParent(); }
  away(g);
});

test('in sporenweer spring je hoger, en staat soms weer op wat je doodt', () => {
  const g = ashoreAt(0, 60), { me } = g;
  const leap = () => { let top = 0, t = 0; const y0 = me.y; step(g, { jump: true }); play(g, 3, undefined, () => { quiet(g); top = max(top, me.y - y0); t += DT; return me.grounded && t > 0.3 ? 'klaar' : 0; }); return [top, t]; };
  play(g, 0.5);
  const [low, short] = leap();
  g.weather = { kind: 'sporen', left: 1e9 };
  const [high, long] = leap();
  assert.ok(high > low * 1.08 && long > short * 1.15, `${low.toFixed(2)} en ${high.toFixed(2)} meter, ${short.toFixed(2)} en ${long.toFixed(2)} tellen`);
  let rose = 0;
  for (let i = 0; i < 60; i++) {
    const m = makeMob(g, 'zwammerik', me.x + 5, me.z + 2, { level: 44, awake: true });
    hurtMob(g, m, 1e9, { kind: 'dot' });
    play(g, 1.7, undefined, () => { me.hp = g.d.maxHp; me.inv = g.t + 1; });
    const up = g.mobs.filter((n) => n.kind === 'zwamloper' && !n.dead);
    assert.ok(up.length <= 1 && up.every((n) => n.minion));
    rose += up.length;
    quiet(g);
  }
  assert.ok(rose > 8 && rose < 36, `${rose} van 60`);
  g.weather = { kind: 'helder', left: 1e9 };
  const m = makeMob(g, 'zwammerik', me.x + 5, me.z + 2, { level: 44, awake: true });
  hurtMob(g, m, 1e9, { kind: 'dot' });
  play(g, 2);
  assert.ok(!g.mobs.some((n) => n.kind === 'zwamloper' && n.minion));
  away(g);
});

test('de wortels van Moeder Myceel missen wie opzij blijft stappen', () => {
  const { g, b, calm, set } = meet();
  for (const phase of [1, 2, 3]) for (const dodge of [false, true]) {
    let hurt = 0;
    set(0, -7.7, 0, 0);
    b.phase = phase;
    SPECIALS.wortels(g, b);
    // Opzij blijven stappen: rond haar heen lopen, steeds even ver weg
    play(g, 1.2 + (phase + 1) * 0.95, () => { if (!dodge) return {}; const a = angleTo(b, g.me) + PI / 2, k = (7.7 - dist(b, g.me)) * 0.6; return { mx: sin(a) + sin(a - PI / 2) * k, mz: cos(a) + cos(a - PI / 2) * k }; }, () => { calm(); hurt = max(hurt, LIFE - g.me.hp); });
    assert.ok(dodge ? hurt === 0 : hurt > b.dmg * 0.4, `fase ${phase}, ${dodge ? 'opzij' : 'stil'}: ${hurt}`);
    play(g, 1.5, undefined, calm);
  }
  g.closeDungeon();
});

test('uit de heksenkring kom je door één zwam kapot te slaan, met elke klasse', () => {
  for (const cls of ['krijger', 'jager', 'magier']) {
    const { g, b, calm, set } = meet(cls), D = g.dungeon, was = D.breakables.length, walls = D.space.count ?? 0;
    // Blijven staan doet veel pijn, en wie alleen loopt komt er niet uit
    for (const how of ['staan', 'lopen', 'slaan']) {
      set(0, -3, 0, 6);
      SPECIALS.heksenkring(g, b);
      const ring = D.breakables.filter((o) => o.type === 'kring'), from = { x: g.me.x, z: g.me.z }, goal = ring.slice().sort((p, q) => dist(q, b) - dist(p, b))[0];
      assert.ok(ring.length >= 9, `${ring.length} zwammen`);
      let hurt = 0, out = 0;
      play(g, 4.2, () => {
        if (how === 'staan') return {};
        const a = angleTo(from, goal), there = { x: from.x + sin(a) * 7, z: from.z + cos(a) * 7 };
        return { ...to(g, there), pitch: -0.12, attack: how === 'slaan' };
      }, () => { calm(); hurt = max(hurt, LIFE - g.me.hp); if (D.breakables.includes(ring[0]) || hurt === 0) out = max(out, dist(from, g.me)); });
      assert.ok(how === 'slaan' ? hurt === 0 && out > 5 : hurt > b.dmg && out < 4.4, `${cls} ${how}: ${Math.round(hurt)} schade, ${out.toFixed(1)} meter`);
      play(g, 0.6, undefined, calm);
      assert.equal(D.breakables.length, was, 'de kring is weer weg');
      const mid = g.dungeon.trick.P(0, -3);
      for (let a = 0; a < 6.2; a += 0.3) assert.ok(D.space.free(mid.x + sin(a) * 4.4, mid.z + cos(a) * 4.4, 0.3, g.me.y + 0.2) || dist({ x: mid.x + sin(a) * 4.4, z: mid.z + cos(a) * 4.4 }, b) < 3 || D.trick.list.some((q) => dist(q, { x: mid.x + sin(a) * 4.4, z: mid.z + cos(a) * 4.4 }) < 1.2) || D.springs.some((q) => dist(q, { x: mid.x + sin(a) * 4.4, z: mid.z + cos(a) * 4.4 }) < 1.5), `er blijft iets staan op ${a.toFixed(1)} (${walls})`);
    }
    g.closeDungeon();
  }
});

test('sporenmist raakt je op de grond, maar niet als je op een springzwam stuitert', () => {
  const { g, b, k, calm, set } = meet();
  for (const [u, v] of [[0, 0], [-7, 7], [3, -8], [8, 6], [-8, -8]]) for (const hop of [false, true]) {
    set(u, v, u > 4 ? -5 : 5, 5);
    SPECIALS.nevel(g, b);
    const spring = g.area.springs.slice().sort((p, q) => dist(p, g.me) - dist(q, g.me))[0];
    let hurt = 0, hits = 0;
    play(g, 5.8, () => (hop ? to(g, spring) : {}), () => { calm(); const now = LIFE - g.me.hp; if (now > hurt) { hits++; hurt = now; } });
    assert.ok(hop ? hits <= 1 : hits >= 6, `${u}, ${v} ${hop ? 'stuiterend' : 'op de grond'}: ${hits} keer geraakt`);
    assert.ok(!b.act || b.act.t < 0.5);
  }
  assert.equal(k.root.children.filter((o) => o.children.length === 3 && !o.visible).length, 0);
  g.closeDungeon();
});

test('uit het plafond vallen stuifzwammen die haar en jou kunnen raken', () => {
  const { g, b, calm, set } = meet(), D = g.dungeon;
  let puffs = 0, hit = 0;
  for (let i = 0; i < 6; i++) {
    set(0, -4, 0, 0.4); // de eerste valt altijd bij jou, en zij staat ernaast
    b.phase = 3;
    const hp = b.hp;
    ROOMS.myceel.go(g, b, 2);
    play(g, 5.6, undefined, () => { calm(); puffs = max(puffs, D.breakables.filter((o) => o.type === 'stuif').length); });
    if (b.hp < hp) hit++;
    b.hp = b.maxHp;
    assert.equal(D.breakables.filter((o) => o.type === 'stuif').length, 0, 'ze barsten vanzelf');
  }
  assert.ok(puffs >= 2 && hit >= 4, `${puffs} zwammen, ${hit} keer raak`);
  g.closeDungeon();
});

test('de lichtpuls: alleen op het juiste moment, met E of met een klap naar beneden', () => {
  for (const by of ['e', 'klap']) {
    const { g, b, k, calm, set } = meet(), q = k.list[0], u = k.local(q), at = [u[0] * 0.72, u[1] * 0.72];
    set(...at, 0, 8);
    const look = () => ({ yaw: angleTo(g.me, q) + PI, pitch: -0.5 }), hits = (inp) => (by === 'e' ? (g.target?.kind === 'list' && g.interact(), inp) : { ...inp, attack: true });
    // Te vroeg: pijn, en geen treffer
    play(g, 8, look, () => { calm(); return !q.hot.visible && q.s < 0 ? 'klaar' : 0; });
    step(g, hits(look()));
    play(g, 0.4, look, calm);
    assert.ok(!b.tricks && g.me.hp < LIFE, `${by}: te vroeg slaan doet pijn`);
    // Op tijd
    set(...at, 0, 8);
    play(g, 1.4, look, calm);
    let struck = false;
    play(g, 12, () => { const now = q.hot.visible && !struck; if (now) struck = true; return now ? hits(look()) : look(); }, () => { calm(); hardy(g); return b.tricks ? 'klaar' : 0; });
    assert.equal(b.tricks, 1, `${by}: raak`);
    assert.ok(has(g, b, 'stun') && k.rest > 0);
    g.closeDungeon();
  }
});

test('elk uniek voorwerp van Zwamwoud doet wat er staat', () => {
  const by = Object.fromEntries([...Object.entries(zwam.uniques).map(([k, u]) => [u.power, k]), ...Object.entries(zwam.sets).flatMap(([k, o]) => Object.values(o.bonus).filter((b) => b.power).map((b) => [b.power, k]))]);
  const foe = (g, x = 3, z = 0, o = {}) => { const m = makeMob(g, 'zwammerik', g.me.x + x, g.me.z + z, { level: 46, awake: true, ...o }); m.maxHp = m.hp = LIFE; m.st.stun = { until: 1e9 }; return m; };
  const on = (cls, power) => { const g = start(cls, by[power]); g.put(0, 74); assert.ok(g.d.powers.has(power), power); return g; };
  assert.deepEqual(Object.keys(by).sort(), ['bounce', 'burst', 'roots', 'share', 'toxin']);
  // Barsten: wie naast een dode staat, wordt vergiftigd, en jij krijgt leven
  let g = on('krijger', 'burst'), m = foe(g), far = foe(g, 12);
  const dies = makeMob(g, 'zwammerik', g.me.x + 4, g.me.z + 1, { level: 46, awake: true });
  g.me.hp = g.d.maxHp * 0.5;
  hurtMob(g, dies, 1e9, { kind: 'melee' });
  assert.ok(has(g, m, 'poison') && !has(g, far, 'poison') && g.me.hp > g.d.maxHp * 0.52, 'barsten');
  // Wortels: een vaardigheid zet de drie dichtste vast
  g = on('magier', 'roots');
  const four = [2, 3.4, 4.8, 6.2].map((x) => foe(g, x, 1));
  for (const n of four) n.st = {};
  step(g, { skill: 0, yaw: angleTo(g.me, four[0]) + PI });
  play(g, 0.6, undefined, () => hardy(g));
  assert.equal(four.filter((n) => has(g, n, 'stun')).length, 3, 'wortels');
  // Gif: elke klap vergiftigt, en gif doet je harder slaan
  g = on('jager', 'toxin'); m = foe(g, 1.6);
  const hit = () => { let n = 0; for (let i = 0; i < 40; i++) { m.hp = LIFE; hurtMob(g, m, 1000, { kind: 'skill', crit: false }); n += LIFE - m.hp; } return n; }, plain = hit();
  hurtMob(g, m, 1000, { kind: 'melee', crit: false });
  assert.ok(has(g, m, 'poison') && abs(hit() / plain - 1.2) < 0.09, `gif: ${(hit() / plain).toFixed(2)}`);
  // Springlaarzen: twee keer zo hoog, met een klap bij het neerkomen
  const leap = (g) => { let top = 0; const y0 = g.me.y; play(g, 0.3); step(g, { jump: true }); play(g, 3, undefined, () => { top = max(top, g.me.y - y0); return g.me.grounded && top > 0.3 ? 'klaar' : 0; }); return top; };
  const low = leap(start());
  g = on('krijger', 'bounce'); m = foe(g, 1.8);
  const high = leap(g);
  assert.ok(abs(high / low - 2) < 0.2 && m.hp < m.maxHp, `springlaarzen: ${low.toFixed(2)} en ${high.toFixed(2)} meter`);
  // Verbonden: minder schade, en wie dichtbij staat voelt het ook
  const bare = start('krijger'), taken = (g) => { let n = 0; g.safe = false; for (let i = 0; i < 60; i++) { g.d.maxHp = g.me.hp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; hurtPlayer(g, 1000, LEVEL, { kind: 'area', from: foe.last }); n += LIFE - g.me.hp; } return n; };
  bare.put(0, 74);
  g = on('krijger', 'share');
  g.d.armor = bare.d.armor;
  const alone = taken(g);
  m = foe(g, 3); foe.last = m;
  const shared = taken(g), hp = m.hp;
  play(g, 0.2, undefined, () => { g.d.maxHp = g.me.hp = LIFE; });
  assert.ok(abs(shared / alone - 0.75) < 0.06 && m.hp < LIFE && hp <= LIFE, `verbonden: ${(shared / alone).toFixed(2)}`);
});

test('terwijl zij zingt, dansen haar helpers: om de kring heen of in de mist, en ze slaan niet', () => {
  const { g, b, calm, set } = meet(), { me } = g;
  for (const what of ['heksenkring', 'nevel']) {
    set(0, -3, 0, 6);
    me.st = {}; // gif, sporen en plassen uit de vorige ronde tellen niet als een klap, en de laatste tik gif van daarnet ook niet
    me.lastHit = -9;
    clearShots(g);
    const pals = [0, 1, 2, 3].map((i) => helper(g, b, i % 2 ? 'sporengooier' : 'zwammerik', me.x + sin(i * 1.57) * 1.8, me.z + cos(i * 1.57) * 1.8)), mid = { x: me.x, z: me.z };
    for (const n of pals) n.cd.atk = 0;
    SPECIALS[what](g, b);
    let struck = 0, inside = 0, high = 0;
    play(g, what === 'nevel' ? 2.2 : 3.4, undefined, () => {
      calm(pals);
      if (me.lastHit === g.t) struck++;
      for (const n of pals) { high = max(high, n.leap || 0); if (what === 'heksenkring' && b.act?.t > 1 && dist(n, mid) < 4.4) inside++; }
    });
    assert.ok(!struck && !inside && high > 0.2, `${what}: ${struck} keer geslagen, ${inside} keer binnen, ${high} hoog`);
    // Daarna vechten ze gewoon weer
    play(g, 4, undefined, () => { calm(pals); if (me.lastHit === g.t) struck++; });
    assert.ok(struck > 0, `${what}: daarna slaan ze weer`);
    for (const n of pals) { assert.ok(!n.leap && !n.task); removeMob(g, n); }
    play(g, 1, undefined, calm);
  }
  g.closeDungeon();
});
