// Drie manieren om een eindbaas te verslaan: met kracht, met een list, of door hem te sparen.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { ZONES, WORLD } from '../src/data/zones.js';
import { SET_TYPES } from '../src/data/items.js';
import { BOSSES } from '../src/data/mobs.js';
import { TRICKS_NEEDED, WAYS, WAY_IDS, allStars, stars } from '../src/data/ways.js';
import { hurtMob, hurtPlayer } from '../src/game/combat.js';
import { Game } from '../src/game/game.js';
import { angleTo, angleDiff, dist } from '../src/core/util.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { lees } from './hoofdstuk.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const heard = [], ui = new Proxy({}, { get: (_, k) => (...a) => { if (['msg', 'banner', 'popup'].includes(k)) heard.push(`${a[0]} ${a[1] || ''}`); } });
const DT = 1 / 30;
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });

/** Een sterke held bij de baas van dit gebied, zonder de rest van de kerker. De baas doet geen schade, maar vecht wel. */
function meet(zone, { cls = 'krijger', p = R.newPlayer(cls) } = {}) {
  while (p.level < ZONES[zone].dungeon.bossLevel) R.addXp(p, 5000);
  for (const type of SET_TYPES) p.gear[type] ||= R.makeItem(p.level, 'zeldzaam', { type });
  const g = new Game({ stage, player: p, ui, world });
  g.buildDungeon(zone, ZONES[zone].dungeon, {});
  const b = g.mobs.find((m) => m.boss), D = g.dungeon, k = D.trick;
  for (const m of [...g.mobs]) if (m !== b) { m.dead = true; m.deadT = 9; }
  g.key = D.opened = true;
  D.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  for (let t = 0; t < 0.4 && !b.awake; t += DT) step(g);
  assert.ok(b.awake && g.boss === b, `${zone}: de baas hoort wakker te worden`);
  heard.length = 0;
  return { g, b, p, D, k };
}
/** Houdt de held in leven en zonder bijzondere effecten, en ruimt helpers van de baas op. */
const care = (g, b) => { g.me.inv = g.t + 9; g.me.hp = g.d.maxHp; g.me.st = {}; for (const m of g.mobs) if (m !== b && !m.dead) { m.dead = true; m.deadT = 9; } };
/** Even wachten terwijl hij knielt, tot je weer kunt slaan. */
const look = (g, b) => { for (const till = g.t + 2.3; g.t < till;) { g.me.hp = g.d.maxHp; g.me.inv = g.t + 9; step(g, { yaw: angleTo(g.me, b) + Math.PI }); } };
/** Loopt naar een plek, om pilaren heen, en kijkt daarbij naar `look`. Geeft terug of hij er is. */
function go(g, to, look, near = 1.6) {
  const { me } = g, D = dist(me, to), yaw = angleTo(me, look || to) + Math.PI;
  if (D < near) return [{ yaw }, true];
  let a = angleTo(me, to);
  const free = (q) => { for (const r of [0.8, 1.6, 2.4]) if (r < D && !g.dungeon.space.free(me.x + Math.sin(q) * r, me.z + Math.cos(q) * r, 0.4, 0)) return false; return true; };
  for (const off of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) if (free(a + off)) { a += off; break; }
  return [{ mx: Math.sin(a), mz: Math.cos(a), yaw }, false];
}
const press = (g, i) => { const o = g.target; if (o?.kind === 'list' && (i === undefined || o.i === i)) { g.interact(); return true; } return false; };

/** Hoe een speler elke list uitvoert: krijgt het spel en de baas, geeft terug wat hij doet. */
const PLAY = {
  hoofdstuk: lees,
  knoop(g, b, k) {
    // Kruipt er een arm achter je aan, dan rondjes rennen om de dichtstbijzijnde zuil
    const p = [...k.pillars].sort((x, y) => dist(g.me, x) - dist(g.me, y))[0];
    if (!k.arm) return go(g, p, p, 3)[0];
    const a = angleTo(p, g.me) + 0.7, q = angleTo(g.me, { x: p.x + Math.sin(a) * 1.9, z: p.z + Math.cos(a) * 1.9 });
    return { mx: Math.sin(q), mz: Math.cos(q) };
  },
  nachtlampje(g, b, k) {
    // Is het donker, dan langs alle lampjes: steeds het dichtstbijzijnde dat nog uit is
    if (!k.dark) return go(g, b, b, 5)[0];
    const i = [0, 1, 2, 3].filter((j) => !k.list[j].lit).sort((x, y) => dist(g.me, k.spots[x]) - dist(g.me, k.spots[y]))[0];
    if (i === undefined) return {};
    const [inp, there] = go(g, k.spots[i], k.spots[i], 2.2);
    if (there) press(g, i);
    return inp;
  },
  rots(g, b, k) {
    // Naar de dichtstbijzijnde paal met een rots, en pas hakken als de baas eronder staat
    const i = k.list.map((q, j) => j).filter((j) => k.list[j].state === 'hangt').sort((x, y) => dist(g.me, k.spots[x]) - dist(g.me, k.spots[y]))[0];
    if (i === undefined) return {};
    const [inp, there] = go(g, k.spots[i], k.spots[i]);
    if (there && k.list[i].bright.visible) press(g, i);
    return inp;
  },
  vuur(g, b, k) {
    if (g.carry) { const [inp, near] = go(g, b, b, b.r + 3.4); return { ...inp, attack: near }; }
    const i = +(dist(g.me, k.spots[1]) < dist(g.me, k.spots[0])), [inp, there] = go(g, k.spots[i], k.spots[i]);
    if (there) press(g, i);
    return inp;
  },
  zwam(g, b, k) {
    if (g.carry) return { yaw: angleTo(g.me, b) + Math.PI, attack: !!b.act?.mouth };
    const i = [0, 1, 2].filter((j) => k.ready({ i: j })).sort((x, y) => dist(g.me, k.spots[x]) - dist(g.me, k.spots[y]))[0];
    if (i === undefined) return {};
    const [inp, there] = go(g, k.spots[i], k.spots[i]);
    if (there) press(g, i);
    return inp;
  },
  spiegel(g, b, k) {
    const o = k.spots[k.sun], [inp, there] = go(g, o, b, 1.9);
    if (there && Math.abs(angleDiff(angleTo(g.me, b), g.me.yaw + Math.PI)) < 0.05 && b.move < 0.3) press(g, k.sun);
    return inp;
  },
  schalen(g, b, k) {
    const i = [0, 1, 2, 3].filter((j) => k.ready({ i: j })).sort((x, y) => dist(g.me, k.spots[x]) - dist(g.me, k.spots[y]))[0];
    if (i === undefined) return {};
    const [inp, there] = go(g, k.spots[i], k.spots[i], 2);
    if (there) press(g, i);
    return inp;
  },
  harpoen(g, b, k) {
    const i = +(dist(g.me, k.spots[1]) < dist(g.me, k.spots[0])), [inp, there] = go(g, k.spots[i], k.spots[i], 1.9);
    if (there && b.act?.mouth) press(g, i);
    return inp;
  },
  zon(g, b, k) {
    const s = k.orb;
    return s ? { yaw: angleTo(g.me, s) + Math.PI, attack: !s.back && dist(g.me, s) < 3.9 + 1.2 } : { yaw: angleTo(g.me, b) + Math.PI };
  },
  kanon(g, b, k) {
    // Achter een kanon gaan staan: dan komt hij vanzelf voor de loop. Duurt dat te lang, dan lok je hem naar het kanon dat het verst van hem af staat
    const lit = k.list.some((q) => q.lit !== null), p = (k.plan ??= { t: 9 });
    p.t += DT;
    if (!lit && (p.t > 8 || !k.ready(p))) Object.assign(p, { t: 0, i: [0, 1, 2].filter((i) => k.ready({ i })).sort((x, y) => dist(b, k.spots[y]) - dist(b, k.spots[x]))[0] });
    const q = k.list[p.i];
    if (!q) { p.t = 9; return {}; }
    if (!lit && k.list[g.target?.i]?.bright.visible) press(g);
    return go(g, { x: q.x - Math.sin(q.a) * 1.7, z: q.z - Math.cos(q.a) * 1.7 }, q, 0.8)[0];
  },
  wortel(g, b, k) {
    // Bij de dichtstbijzijnde knoop gaan staan, en pas slaan als het licht er is
    const i = [0, 1, 2, 3].sort((x, y) => dist(g.me, k.spots[x]) - dist(g.me, k.spots[y]))[0], [inp, there] = go(g, k.spots[i], k.spots[i]);
    if (there && k.list[i].hot.visible) press(g, i);
    return inp;
  },
  sleutel(g, b, k) {
    // Zijn veer is leeg: om hem heen lopen tot je achter hem staat, en dan aan de sleutel draaien
    const [o] = k.spots, back = b.yaw + Math.PI, off = angleDiff(angleTo(b, g.me), back);
    if (!k.open) return go(g, b, b, 4)[0];
    if (dist(g.me, o) < o.r - 0.1) { press(g); return { yaw: angleTo(g.me, b) + Math.PI }; }
    const a = back + (Math.abs(off) > 0.7 ? off - Math.sign(off) * 0.7 : 0), r = b.r + 1.3;
    return go(g, { x: b.x + Math.sin(a) * r, z: b.z + Math.cos(a) * r }, b, 0.3)[0];
  },
  lijst(g, b, k) {
    // Meelopen met haar beeld in de spiegels, en de lijst stukslaan waar ze blijft staan
    if (k.open < 0) return go(g, b, b, 5)[0];
    const [inp, there] = go(g, k.spots[k.open], k.list[k.open], 2.1);
    if (there) press(g, k.open);
    return inp;
  },
};

test('elke eindbaas heeft een list die je echt kunt uitvoeren, in elke fase', () => {
  for (const zone of WORLD) for (const cls of zone === 'weide' ? ['krijger', 'magier'] : ['krijger']) {
    const { g, b, p, k } = meet(zone, { cls }), at = `${zone} (${cls})`, kind = WAYS[b.kind].trick;
    assert.equal(k.kind, kind);
    for (let n = 1; n <= TRICKS_NEEDED; n++) {
      let hp = b.hp, t = 0;
      for (; t < 75 && (b.tricks || 0) < n; t += DT) { care(g, b); hp = b.hp; step(g, PLAY[kind](g, b, k)); }
      assert.equal(b.tricks, n, `${at}: list ${n} lukt niet binnen 75 tellen (fase ${b.phase})`);
      assert.ok(b.hp < hp && b.hp > hp - b.maxHp * 0.15, `${at}: ${hp} naar ${b.hp}`);
      assert.ok(b.st.stun?.until > g.t && k.rest > 0, `${at}: hij hoort versuft te zijn`);
      assert.ok(heard.some((s) => s.includes(n < 3 ? `${n} van 3` : 'Driemaal')), at);
      // Door naar de volgende fase
      care(g, b);
      if (b.phase === n && n < 3) { b.immune = 0; hurtMob(g, b, b.hp - b.maxHp * (b.phases > 3 ? 0.85 - n * 0.2 : n === 1 ? 0.6 : 0.3), { kind: 'dot' }); }
      assert.equal(b.phase, Math.min(3, n + 1), at);
    }
    // Afmaken: dat telt als een list. Wie meer dan drie fases heeft, valt ook dan niet in één keer
    for (; b.phase < b.phases; b.immune = 0) { const was = b.phase; b.immune = 0; hurtMob(g, b, 1e9, { kind: 'dot' }); assert.equal(b.phase, was + 1, at); }
    b.immune = 0;
    hurtMob(g, b, 1e9, { kind: 'dot' });
    assert.ok(b.kneel && !b.dead, `${at}: hij hoort te smeken`);
    look(g, b);
    hurtMob(g, b, 1, { kind: 'melee' });
    assert.ok(b.dead && p.ways[zone].list && !p.ways[zone].kracht, at);
    assert.equal(g.carry, null);
    g.closeDungeon();
  }
});

test('een list die niet klopt, werkt ook niet', () => {
  // De harpoen ketst af zolang de draak zijn bek dicht heeft
  let { g, b, k } = meet('vulkaan');
  const idle = (t, inp = () => ({}), hold = () => {}) => { for (; t > 0; t -= DT) { care(g, b); hold(); step(g, inp()); } };
  b.cd.special = 1e9;
  g.boss.act = null;
  k.use(g, k.spots[0]);
  assert.ok(!k.ready(k.spots[0]) && k.ready(k.spots[1]));
  idle(0.8);
  assert.ok(!b.tricks && heard.some((s) => s.includes('ketst af')));
  g.closeDungeon();

  // Een stinkzwam blijft in je hand zolang haar bek dicht is
  ({ g, b, k } = meet('moeras'));
  const still = () => { b.cd.special = 1e9; b.cd.atk = 1e9; b.speed = 0; };
  k.use(g, k.spots[0]);
  idle(1.5, () => ({ yaw: angleTo(g.me, b) + Math.PI, attack: true }), still);
  assert.ok(g.carry?.kind === 'zwam' && !b.tricks);
  g.closeDungeon();

  // Een fakkel dooft vanzelf, en van ver gooien helpt niet
  ({ g, b, k } = meet('bos'));
  k.use(g, k.spots[0]);
  assert.equal(g.carry.kind, 'fakkel');
  b.x = k.P(0, 9).x; b.z = k.P(0, 9).z;
  idle(1, () => ({ yaw: angleTo(g.me, b) + Math.PI, attack: true }), still);
  assert.ok(g.carry && !b.tricks, 'te ver weg');
  idle(6.5, () => ({}), still);
  assert.ok(!g.carry && !b.tricks);
  g.closeDungeon();

  // De zon gaat alleen waar jij kijkt: naar de muur kijken stuurt niets
  ({ g, b, k } = meet('woestijn'));
  const m = k.spots[k.sun];
  g.put(...Object.values(k.P(-8, 0)));
  step(g, { yaw: angleTo(g.me, m) + Math.PI });
  k.use(g, m);
  assert.ok(!k.ray, 'naar de spiegel zelf kijken stuurt geen straal');
  g.closeDungeon();

  // Drie schalen is niet genoeg, en ze gaan weer uit
  ({ g, b, k } = meet('sneeuw'));
  for (const i of [0, 1, 2]) k.use(g, k.spots[i]);
  assert.ok(!b.tricks && k.list.filter((q) => q.until > k.t).length === 3);
  idle(14.5);
  assert.ok(!b.tricks && k.list.every((q) => q.until <= k.t));
  g.closeDungeon();

  // Sla je de zwarte zon niet terug, dan doet hij flink pijn
  ({ g, b, k } = meet('schaduw'));
  let hit = 0;
  for (let t = 0; t < 40 && !hit; t += DT) {
    g.me.st = {};
    if (k.orb) { g.me.inv = 0; const hp = g.me.hp; step(g); if (!k.orb) hit = hp - g.me.hp; } else { care(g, b); step(g); }
  }
  assert.ok(hit > g.d.maxHp * 0.1, `de zon deed ${hit} schade`);
  assert.ok(!b.tricks);
  g.closeDungeon();

  // In de Afgrond is er geen list, en smeekt ook niemand
  g.buildFloor(5);
  assert.ok(g.dungeon.master && !g.dungeon.trick);
  g.closeDungeon();
});

/** Slaat de baas door zijn fases heen tot hij smeekt. */
function beg(g, b) {
  for (let i = 0; i < b.phases; i++) { b.immune = 0; care(g, b); hurtMob(g, b, b.hp - b.maxHp * 0.02, { kind: 'dot' }); }
  assert.ok(b.kneel && !b.dead && b.phase === b.phases && b.hp > 0);
}

test('een baas smeekt om genade, en jij kiest', () => {
  const { g, b, p, D } = meet('weide'), wait = (t) => { for (; t > 0; t -= DT) { g.me.hp = g.d.maxHp; g.me.inv = g.t + 9; step(g, { yaw: angleTo(g.me, b) + Math.PI }); } };
  beg(g, b);
  assert.ok(g.mobs.every((m) => m === b || m.dead), 'zijn wachters geven op');
  assert.equal(g.dangers.length + g.shots.length, 0);
  // Meteen doorslaan telt niet, en vuur, gif, huisdieren en huurlingen maken hem niet af
  hurtMob(g, b, 1e6, { kind: 'melee' });
  look(g, b);
  for (const kind of ['dot', 'ally', 'list']) hurtMob(g, b, 1e6, { kind });
  hurtMob(g, b, 1e6, { kind: 'skill', echo: true });
  assert.ok(!b.dead);
  // Hij doet zelf ook niets
  const hp = g.me.hp;
  g.me.inv = 0;
  for (let t = 0; t < 3; t += DT) step(g);
  assert.ok(g.me.hp >= hp && !b.atk && !b.act);
  // Te lang wachten: hij staat weer op, en smeekt daarna niet nog eens
  wait(6);
  assert.ok(!b.kneel && !b.dead && b.hp > b.maxHp * 0.1 && !D.interact.some((o) => o.kind === 'spaar'));
  wait(1.2);
  b.immune = 0;
  hurtMob(g, b, 1e6, { kind: 'melee' });
  assert.ok(b.dead && p.ways.weide.kracht && !p.ways.weide.genade && !p.ways.weide.list);
  g.closeDungeon();
});

test('wie een baas spaart, wint ook, en krijgt voor altijd een gunst', () => {
  for (const zone of WORLD) {
    const { g, b, p } = meet(zone), was = R.derive(p), [key, v] = Object.entries(WAYS[b.kind].gift.bonus)[0], { me } = g;
    beg(g, b);
    // Ernaartoe lopen en op E drukken
    for (let t = 0; t < 9 && g.target?.kind !== 'spaar'; t += DT) { me.inv = g.t + 9; const a = angleTo(me, b); step(g, { mx: Math.sin(a), mz: Math.cos(a), yaw: a + Math.PI }); }
    assert.equal(g.target?.kind, 'spaar', zone);
    const xp = p.xp + p.level * 1e6;
    g.interact();
    assert.ok(b.dead && b.spared && p.bosses.includes(zone), zone);
    assert.deepEqual(p.ways[zone], { genade: 1 });
    assert.ok((p.level === R.MAX_LEVEL || p.xp + p.level * 1e6 > xp) && g.drops.some((d) => d.type === 'item'), `${zone}: een gespaarde baas geeft ook buit`);
    const now = R.derive(p);
    assert.equal(+(now[key] - was[key]).toFixed(6), v, `${zone}: ${key}`);
    for (let t = 0; t < 4; t += DT) step(g);
    assert.ok(g.dungeon.done && g.dungeon.interact.some((o) => o.kind === 'chest' && o.big) && !g.mobs.includes(b), `${zone}: de schat hoort er te staan`);
    g.closeDungeon();
  }
});

test('de eerste keer op elke manier geeft iets extra\'s, en alle drie samen een vaardigheidspunt', () => {
  const p = R.newPlayer('jager');
  let got = null;
  for (const [i, way] of WAY_IDS.entries()) for (const again of [false, true]) {
    const { g, b } = meet('bos', { p }), extra = () => p.skillPoints - p.level, points = extra(), n = g.drops.length;
    beg(g, b);
    look(g, b);
    if (way === 'list') b.tricks = TRICKS_NEEDED;
    if (way === 'genade') { g.put(b.x + 2.5, b.z, 0); for (let t = 0; t < 0.2; t += DT) step(g, { yaw: angleTo(g.me, b) + Math.PI }); g.interact(); } else hurtMob(g, b, 1, { kind: 'shot' });
    assert.ok(b.dead, way);
    assert.equal(stars(p, 'bos'), i + 1);
    const epic = g.drops.slice(n).filter((d) => d.type === 'item' && d.item.rarity === 'episch').length, essence = g.drops.slice(n).filter((d) => d.type === 'essence').length;
    if (way === 'kracht') assert.equal(essence, again ? 1 : 2);
    if (way === 'list' && !again) assert.ok(epic >= 1);
    assert.equal(extra() - points, way === 'genade' && !again ? 1 : 0, `${way} ${again}`);
    got = g;
    g.closeDungeon();
  }
  assert.equal(allStars(p), 3);
  assert.equal(got.p.bonusSkill, 1);
  // Punten opnieuw verdelen pakt dat extra punt niet af
  R.respec(p);
  assert.equal(p.skillPoints, p.level - 1 + 1);
});

test('een oud spel houdt zijn gewonnen kerkers', () => {
  const old = structuredClone(R.newPlayer('magier'));
  delete old.ways;
  Object.assign(old, { level: 9, bosses: ['weide'], tally: { bosses: 3 } });
  const p = R.migrate(old);
  assert.deepEqual(p.ways, { weide: { kracht: 1 } });
  assert.deepEqual(R.migrate(structuredClone({ ...p, ways: { weide: { genade: 1 } } })).ways, { weide: { genade: 1 } });
  assert.ok(R.derive({ ...p, ways: undefined }).maxHp > 0, 'ook een voorbeeldheld zonder kerkers rekent goed');
  for (const z of WORLD) { const w = WAYS[ZONES[z].dungeon.boss]; assert.ok(w && w.hint && w.mercy && w.spared && Object.keys(w.gift.bonus).length === (z === WORLD.at(-1) ? 2 : 1), z); }
  assert.equal(Object.keys(WAYS).length, Object.keys(BOSSES).length);
});

test('doodgaan of weggaan ruimt een list netjes op', () => {
  // Morvaths zon hangt in de lucht als je sterft: weg ermee, en zijn gevecht begint van voren af aan
  let { g, b, k } = meet('schaduw');
  for (let t = 0; t < 40 && !k.orb; t += DT) { care(g, b); step(g, { yaw: angleTo(g.me, b) + Math.PI }); }
  assert.ok(k.orb, 'hij hoort zijn zon te gooien');
  const sun = k.orb.o;
  assert.ok(sun.parent);
  b.tricks = 2;
  g.me.inv = g.me.hp = 0;
  hurtPlayer(g, 1e9, 99, { kind: 'area' });
  assert.ok(g.me.dead);
  for (let t = 0; t < 1; t += DT) step(g);
  assert.ok(!k.orb && !sun.parent && !b.tricks && !b.begged && b.hp === b.maxHp && !g.boss);
  g.closeDungeon();
  // Weggaan terwijl de straal schijnt, met een fakkel in je hand
  for (const [zone, act] of [['woestijn', () => k.ray?.beam], ['bos', () => g.carry]]) {
    ({ g, b, k } = meet(zone));
    for (let t = 0; t < 30 && !act(); t += DT) { care(g, b); step(g, PLAY[k.kind](g, b, k)); }
    const beam = k.ray?.beam;
    assert.ok(act() && (g.carry || beam.parent), zone);
    g.closeDungeon();
    assert.ok(!g.carry && !beam?.parent, `${zone}: er blijft iets achter in de wereld`);
  }
  // Knielt hij, en sterf je alsnog, dan kun je hem daarna gewoon weer sparen
  ({ g, b } = meet('weide'));
  beg(g, b);
  g.me.inv = 0;
  hurtPlayer(g, 1e9, 99, { kind: 'area' });
  for (let t = 0; t < 1; t += DT) step(g);
  assert.ok(g.me.dead && !b.kneel && !g.dungeon.interact.some((o) => o.kind === 'spaar'));
  g.closeDungeon();
});

test('de spullen voor een list staan niet in de weg', () => {
  for (const zone of WORLD) for (let i = 0; i < 3; i++) {
    const { g, k, D } = meet(zone), { space } = D;
    // Van de deur naar elke plek lopen, om pilaren heen, zonder vast te lopen
    for (const o of k.spots) {
      g.put(...Object.values(k.P(0, -9)));
      let t = 0;
      for (; t < 14; t += DT) { g.me.hp = g.d.maxHp; g.me.inv = g.t + 9; g.me.st = {}; g.boss.speed = 0; g.boss.cd.atk = g.boss.cd.special = 1e9; if (k.kind === 'sleutel') { g.boss.act ??= { t: 0, dur: 99 }; g.boss.slack = g.t + 1; } const [inp, there] = go(g, o, o, Math.min(1.9, o.r - 0.2)); step(g, inp); if (there && (g.target === o || !k.ready(o))) break; }
      assert.ok(t < 14, `${zone}: ${o.label} is niet te bereiken`);
    }
    // De ingang en het midden zijn vrij
    for (const [u, v] of [[0, -10], [0, -8], [0, 0], [-1.4, -9], [1.4, -9]]) { const p = k.P(u, v); assert.ok(space.free(p.x, p.z, 0.4, 0), `${zone}: ${u}, ${v} is niet vrij`); }
    g.closeDungeon();
  }
});
