// Koperstad: liften en het reuzenrad, tijd die stilstaat, soldaten die aflopen, de aanvallen van De Klokkenmaker en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import * as Q from '../src/game/quests.js';
import { ROOMS, SPECIALS } from '../src/isles/koper_fight.js';
import { koper } from '../src/isles/koper.js';
import { CLOCK_TOP } from '../src/isles/koper_sites.js';
import { ZONES } from '../src/data/zones.js';
import { SET_TYPES } from '../src/data/items.js';
import { helper } from '../src/game/bossroom.js';
import { has, hurtMob, hurtPlayer } from '../src/game/combat.js';
import { danger } from '../src/game/shots.js';
import { Game } from '../src/game/game.js';
import { ashore, goTo } from '../src/game/lands.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { still, stopTime } from '../src/game/still.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { CLOCKWORK } from '../src/world/clockwork.js';
import { angleDiff, angleTo, dist } from '../src/core/util.js';

const { sin, cos, abs, min, max, hypot, PI } = Math, DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), said = [];
const ui = new Proxy({}, { get: () => () => {} });
const LEVEL = ZONES.koper.dungeon.bossLevel, POI = Object.fromEntries(koper.land.pois.map(([, x, z, o]) => [o.name, { x, z, r: o.r }]));
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < LEVEL) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (koper.uniques[gear]) p.gear[koper.uniques[gear].type] = R.makeItem(LEVEL, 'legendarisch', { unique: gear });
  if (koper.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(LEVEL, 'episch', { set: gear, type });
  const g = new Game({ stage, player: p, ui, world: home }), { popup } = g;
  g.popup = (text, ...rest) => { said.push(text); return popup.call(g, text, ...rest); };
  g.weather = { kind: 'helder', left: 1e9 };
  return g;
};
/** Een held op het eiland zelf. */
const ashoreAt = (x, z, cls, gear) => {
  const g = start(cls, gear);
  g.clearArea();
  goTo(g, 'koper');
  ashore(g);
  g.weather = { kind: 'helder', left: 1e9 };
  g.put(x, z);
  return g;
};
const away = (g) => { g.clearArea(); goTo(g, 'thuis'); };
const quiet = (g, keep = []) => { for (const m of [...g.mobs]) if (!keep.includes(m)) removeMob(g, m); };
const field = (cls, gear) => { const g = start(cls, gear); g.put(0, 74); quiet(g); return g; };
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
/** Speelt een tijdje door. `each` mag 'klaar' teruggeven om te stoppen. */
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { if (each() === 'klaar') return true; step(g, inp()); } return false; };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; };
/** Loopt naar een plek zonder te draaien, en remt op het eind. */
const to = (g, o) => { const d = dist(g.me, o), a = angleTo(g.me, o), k = min(1, d / 0.4); return { mx: sin(a) * k, mz: cos(a) * k }; };

function meet(cls) {
  const g = start(cls);
  g.buildDungeon('koper', ZONES.koper.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  quiet(g, [b]);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'sleutel');
  const calm = (keep = []) => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; b.speed = 0; quiet(g, [b, ...keep]); };
  const set = (u, v, bu, bv) => { b.act?.end?.(); b.act = b.atk = null; b.slack = 0; b.still = 0; b.st = {}; g.dangers.length = 0; g.timers.length = 0; Object.assign(b, k.P(bu, bv)); g.put(...Object.values(k.P(u, v))); g.me.st = {}; hardy(g); };
  set(0, -6.5, 0, 4);
  /** Speelt een aanval en telt hoe vaak je geraakt wordt. */
  const hits = (seconds, inp, each = () => {}) => { let n = 0; const { me } = g; play(g, seconds, inp, () => { calm(g.mobs.filter((m) => m.pal)); if (me.lastHit === g.t) n++; return each(); }); return n; };
  return { g, b, k, calm, set, hits };
}

// ---------- Dingen die je meenemen ----------
test('een lift brengt je naar het bordes van de grote klok, zonder aan je ogen te draaien', () => {
  const g = ashoreAt(0, 16), { me, world } = g, ground = world.terrain.height(0, 0);
  for (const side of [-1, 1]) {
    const { body } = world.rides.find((r) => r.kind === 'lift' && abs(r.body.x - side * 6.95) < 0.1), pad = { x: body.x, z: body.z };
    g.put(body.x, 5, 0.7);
    // Wachten tot hij beneden is, en er dan op lopen
    play(g, 30, () => (body.top < ground + 0.3 ? to(g, pad) : {}), () => { quiet(g); hardy(g); return dist(me, pad) < 0.3 && abs(me.y - body.top) < 0.05 ? 'klaar' : 0; });
    let wild = 0, last = me.y;
    play(g, 20, () => ({ yaw: 0.7 }), () => { quiet(g); wild = max(wild, abs(me.y - last)); last = me.y; return me.y > ground + CLOCK_TOP - 0.02 ? 'klaar' : 0; });
    assert.ok(abs(me.y - ground - CLOCK_TOP) < 0.05, `${(me.y - ground).toFixed(2)} meter hoog`);
    assert.ok(wild < 0.2 && abs(me.yaw - 0.7) < 1e-6 && dist(me, pad) < 0.4, `soepel: ${wild.toFixed(2)}`);
    // Boven stap je het bordes op
    play(g, 3, () => ({ ...to(g, { x: side * 3.6, z: 0 }), yaw: 0.7 }), () => quiet(g));
    assert.ok(dist(me, { x: side * 3.6, z: 0 }) < 0.6 && abs(me.y - ground - CLOCK_TOP) < 0.1, 'op het bordes');
  }
  away(g);
});

test('wie onder een dalende lift staat, komt er altijd weer onderuit', () => {
  const g = ashoreAt(0, 16), { me, world } = g, ground = world.terrain.height(0, 0);
  const { body } = world.rides.find((r) => r.kind === 'lift' && r.body.x > 6);
  for (const [dx, dz] of [[0, 0], [0.9, 0], [0, 0.9], [-0.9, -0.9]]) {
    play(g, 30, undefined, () => { quiet(g); hardy(g); return body.top > ground + 12 ? 'klaar' : 0; });
    g.put(body.x + dx, body.z + dz, undefined, ground);
    assert.ok(me.y < ground + 1);
    play(g, 30, undefined, () => { quiet(g); return body.top < ground + 0.25 ? 'klaar' : 0; });
    play(g, 1.2, undefined, () => quiet(g));
    const from = { x: me.x, z: me.z };
    play(g, 2, () => ({ mx: 0.2, mz: 1 }), () => quiet(g));
    assert.ok(me.y < ground + 25 && dist(me, from) > 4, `${dx}, ${dz}: ${dist(me, from).toFixed(1)} meter verder`);
  }
  away(g);
});

test('het reuzenrad brengt je tot helemaal boven, en dan pas is de opdracht van Roestbaard klaar', () => {
  const o = POI['Het Reuzenrad'], g = ashoreAt(o.x + 8, o.z), { me, world, p } = g, ground = world.terrain.height(o.x, o.z), cabs = world.rides.filter((r) => r.kind === 'gondel');
  assert.equal(cabs.length, 8);
  p.quests.done.push('ko1');
  Q.accept(g, 'kos4');
  assert.ok(p.quests.active.kos4 && !Q.isReady(p, 'kos4'));
  g.put(o.x + 2.6, o.z);
  // Voor het rad wachten tot er een bakje laag voorbijkomt, en dan instappen
  let mine = null, wild = 0, last = 0;
  play(g, 40, () => { const c = cabs.find((r) => r.body.top < ground + 0.6 && abs(r.body.z - o.z) < 0.9); return c ? to(g, { x: c.body.x, z: c.body.z }) : to(g, { x: o.x + 2.6, z: o.z }); }, () => { quiet(g); hardy(g); mine = cabs.find((r) => dist(r.body, me) < 0.5 && abs(me.y - r.body.top) < 0.05); return mine ? 'klaar' : 0; });
  assert.ok(mine, 'ingestapt');
  last = me.y;
  play(g, 40, () => to(g, { x: mine.body.x, z: mine.body.z }), () => { quiet(g); wild = max(wild, abs(me.y - last)); last = me.y; return me.y > ground + 16.1 ? 'klaar' : 0; });
  assert.ok(me.y > ground + 16 && wild < 0.25, `${(me.y - ground).toFixed(1)} meter hoog, sprongen van ${wild.toFixed(2)}`);
  play(g, 3, () => to(g, { x: o.x - 3.4, z: o.z }), () => quiet(g));
  assert.ok(me.y > ground + 16 && me.x < o.x - 2.4, `op het platform: ${(me.x - o.x).toFixed(1)}, ${(me.y - ground).toFixed(1)}`);
  play(g, 0.6, undefined, () => quiet(g));
  assert.ok(Q.isReady(p, 'kos4'), 'de gieter');
  assert.ok(world.interact.some((c) => c.kind === 'chest' && dist(c, me) < 5 && abs(c.y - me.y) < 1.5), 'boven staat een kist');
  away(g);
});

test('lopende banden, de schijf en stoomroosters', () => {
  const g = ashoreAt(0, 16), { me, world } = g, calm = () => { quiet(g); hardy(g); };
  // Een band duwt je vooruit
  const band = world.rides.find((r) => r.kind === 'band'), [px, pz] = band.push;
  g.put(band.body.x, band.body.z, 0.3);
  assert.ok(abs(me.y - band.body.top) < 0.1);
  const a = { x: me.x, z: me.z };
  play(g, 1, () => ({ yaw: 0.3 }), calm);
  assert.ok(abs(me.x - a.x - px) < 0.4 && abs(me.z - a.z - pz) < 0.4 && hypot(px, pz) > 2, 'de band');
  // De schijf draait je lichaam mee, maar niet je blik
  const { body, turn } = world.rides.find((r) => r.kind === 'schijf');
  g.put(body.x + 2.6, body.z, 0.3);
  const q = angleTo(body, me);
  play(g, 4, () => ({ yaw: 0.3 }), calm);
  assert.ok(abs(abs(angleDiff(angleTo(body, me), q)) - turn * 4) < 0.15 && abs(dist(body, me) - 2.6) < 0.2, 'de schijf');
  assert.ok(abs(me.yaw - 0.3) < 1e-6, 'je blik blijft van jou');
  // Een rooster gooit je alleen omhoog als het blaast
  const steam = world.springs.filter((s) => s.steam);
  assert.ok(steam.length >= 8, `${steam.length} stoomroosters`);
  for (const s of steam.slice(0, 5)) {
    play(g, 6, undefined, () => { calm(); return !s.on(g.t) && s.on(g.t + 1.2) && !s.on(g.t + 1) ? 'klaar' : 0; });
    g.put(s.x, s.z, undefined, s.y);
    const y = me.y;
    let early = 0, high = 0;
    play(g, 0.9, undefined, () => { calm(); early = max(early, me.y - y); });
    play(g, 2.4, undefined, () => { calm(); high = max(high, me.y - y); });
    assert.ok(early < 0.2 && high > 5, `${early.toFixed(1)} en daarna ${high.toFixed(1)} meter`);
  }
  away(g);
});

test('de klokken staan stil tot het grote vuur brandt', () => {
  const g = ashoreAt(0, 16), { world } = g, hand = CLOCKWORK.wijzers(world, 0, 5, 0, 0, { R: 2 }), at = () => hand.children[0].rotation.z, was = at(), run = () => { for (let i = 0; i < 90; i++) hand.userData.tick(DT, i * DT); };
  run();
  assert.ok(at() === was && abs((-was / (2 * PI)) % 1 - 55 / 60) < 1e-6, 'vijf voor twaalf');
  world.setFire(true);
  run();
  assert.ok(at() < was, 'hij loopt');
  world.setFire(false);
  world.group.remove(hand);
  world.moving.splice(world.moving.indexOf(hand), 1);
  away(g);
});

// ---------- Tijd die stilstaat ----------
test('wie stilstaat, doet niets: geen stap, geen klap, geen schot en geen aankondiging', () => {
  const g = field(), { me } = g, foe = (kind, x, z) => { const m = makeMob(g, kind, me.x + x, me.z + z, { level: LEVEL, awake: true }); m.maxHp = m.hp = LIFE; return m; };
  let struck = 0;
  const count = () => { hardy(g); if (me.lastHit === g.t) struck++; };
  let m = foe('ketelaar', 0, 2.4);
  play(g, 5, undefined, count);
  assert.ok(struck > 0, 'eerst vecht hij gewoon');
  stopTime(g, m, 3);
  const { x, z, hp } = m;
  me.st = {};
  struck = 0;
  play(g, 2.8, undefined, count);
  assert.ok(still(g, m) && !struck && m.x === x && m.z === z, `${struck} keer geslagen terwijl hij stilstond`);
  hurtMob(g, m, 100, { kind: 'melee' });
  assert.ok(m.hp < hp, 'jij kunt hem wel raken');
  play(g, 6, undefined, count);
  assert.ok(struck > 0, 'daarna gaat hij verder');
  // Schoten hangen stil in de lucht, en vliegen daarna door
  quiet(g);
  m = foe('lantaarnman', 0, 12);
  assert.ok(play(g, 12, undefined, () => { hardy(g); return g.shots.some((s) => dist(s, me) > 5) ? 'klaar' : 0; }), 'hij schiet');
  const [s] = g.shots, p = { x: s.x, y: s.y, z: s.z };
  stopTime(g, m, 2);
  play(g, 1.8, undefined, () => hardy(g));
  assert.ok(g.shots.includes(s) && hypot(s.x - p.x, s.y - p.y, s.z - p.z) < 1e-6, 'het schot hangt stil');
  play(g, 0.6, undefined, () => hardy(g));
  assert.ok(!g.shots.includes(s) || dist(s, p) > 1, 'en vliegt daarna door');
  // Een aankondiging op de grond wacht ook
  quiet(g);
  g.shots.length = 0;
  m = foe('ketelaar', 0, 30);
  m.st.stun = { until: 1e9 };
  struck = 0;
  danger(g, { shape: 'circle', x: me.x, z: me.z, r: 2, time: 0.5, dmg: 10, level: LEVEL, from: m });
  stopTime(g, m, 2);
  play(g, 1.9, undefined, count);
  assert.equal(struck, 0, 'de aankondiging wacht');
  play(g, 1, undefined, count);
  assert.equal(struck, 1, 'en komt daarna alsnog');
  // Een baas staat maar even stil
  quiet(g);
  const boss = { boss: true }, small = {};
  stopTime(g, boss, 5); stopTime(g, small, 5);
  assert.ok(abs(boss.still - g.t - 2) < 1e-9 && abs(small.still - g.t - 5) < 1e-9);
});

test('een opwindsoldaat loopt af, en dan komt elke klap harder aan', () => {
  const g = field(), { me } = g, m = makeMob(g, 'opwinder', me.x, me.z + 9, { level: LEVEL, awake: true });
  m.maxHp = m.hp = LIFE;
  const hurt = () => { let n = 0; for (let i = 0; i < 40; i++) { const { hp } = m; hurtMob(g, m, 1000, { kind: 'skill', crit: false, area: true }); n += hp - m.hp; } return n; };
  const plain = hurt();
  let slack = 0, longest = 0, moved = 0;
  play(g, 26, () => ({ yaw: angleTo(me, m) + PI }), () => { hardy(g); if (m.slack > g.t) { if (!slack) { slack = g.t; moved = 0; m.was = { x: m.x, z: m.z }; } longest = max(longest, g.t - slack); moved = max(moved, dist(m, m.was)); } else if (slack) return 'klaar'; });
  assert.ok(longest > 2 && longest < 2.6 && moved < 0.05, `${longest.toFixed(1)} tellen stil, ${moved.toFixed(2)} meter`);
  m.slack = g.t + 5;
  assert.ok(abs(hurt() / plain - 1.5) < 0.08);
});

test('een porseleinen pop beweegt alleen als je niet kijkt, of als je knippert', () => {
  const g = field(), { me } = g, m = makeMob(g, 'porselein', me.x, me.z + 10, { level: LEVEL, awake: true });
  m.maxHp = m.hp = LIFE;
  const look = () => ({ yaw: angleTo(me, m) + PI }), aside = () => ({ yaw: angleTo(me, m) }), from = { x: m.x, z: m.z };
  play(g, 2.3, look, () => hardy(g));
  assert.ok(dist(m, from) < 0.1, `ze bewoog ${dist(m, from).toFixed(2)} meter terwijl je keek`);
  play(g, 0.9, look, () => hardy(g));
  assert.ok(dist(m, from) > 0.5, 'even knipperen');
  let struck = 0;
  play(g, 5, aside, () => { hardy(g); if (me.lastHit === g.t) struck++; });
  assert.ok(struck > 0, 'met je rug naar haar toe slaat ze');
});

test('een wekker zet alles binnen acht meter stil, en een tijddief pakt je tijd af tot je hem verslaat', () => {
  const g = ashoreAt(0, 16), { me, world } = g, o = world.breakables.find((b) => b.type === 'wekker');
  g.put(o.x + 1.6, o.z);
  quiet(g);
  const near = [3, 6].map((x) => makeMob(g, 'opwinder', o.x + x, o.z, { level: LEVEL, awake: true })), far = makeMob(g, 'opwinder', o.x + 12, o.z, { level: LEVEL, awake: true });
  g.smash(o);
  assert.ok(near.every((m) => still(g, m)) && !still(g, far) && !world.breakables.includes(o));
  quiet(g);
  // De tijddief
  g.cds = [6, 6, 0, 0, 3];
  hurtPlayer(g, 10, LEVEL, { kind: 'melee', hit: 'tijd', from: makeMob(g, 'tijddief', me.x + 2, me.z, { level: LEVEL, awake: true }) });
  assert.deepEqual(g.cds, [7, 7, 0, 0, 4], 'elke klap kost je een tel');
  const thief = g.mobs.at(-1);
  hurtMob(g, thief, 1e9, { kind: 'melee' });
  assert.ok(g.cds.every((c, i) => abs(c - [2, 2, 0, 0, 0][i]) < 1e-9), `terug: ${g.cds}`);
  // Een pop breekt in scherven
  g.dangers.length = 0;
  hurtMob(g, makeMob(g, 'porselein', me.x + 1, me.z, { level: LEVEL, awake: true }), 1e9, { kind: 'melee' });
  assert.equal(g.dangers.length, 1, 'scherven');
  away(g);
});

test('als de tijd hapert, staan je vijanden af en toe stil', () => {
  const g = ashoreAt(0, 16), { me } = g;
  quiet(g);
  g.weather = { kind: 'hapering', left: 1e9 };
  const m = makeMob(g, 'opwinder', me.x + 6, me.z, { level: LEVEL, awake: true });
  m.maxHp = m.hp = LIFE;
  let time = 0;
  play(g, 40, undefined, () => { quiet(g, [m]); hardy(g); if (still(g, m)) time += DT; });
  assert.ok(time > 4 && time < 14, `${time.toFixed(1)} van de 40 tellen`);
  away(g);
});

// ---------- De Klokkenmaker ----------
test('de messen: stil blijven staan doet pijn, tussen de strepen niet', () => {
  const { g, b, k, set, hits } = meet(), { me } = g;
  for (let i = 0; i < 9; i++) {
    b.phase = 1 + (i % 3);
    set(0, -4, 0, 5);
    SPECIALS.messen(g, b);
    assert.equal(g.dangers.length, b.phase + 3);
    assert.equal(hits(2.4), 1, 'midden in de strepen');
    // Tussen de strepen is altijd een plek waar je op tijd kunt zijn
    set(0, -4, 0, 5);
    SPECIALS.messen(g, b);
    const lines = [...g.dangers], clear = (q) => lines.every((e) => { const dx = q.x - e.x, dz = q.z - e.z, along = dx * sin(e.angle) + dz * cos(e.angle), side = abs(dx * cos(e.angle) - dz * sin(e.angle)); return along < -0.5 || along > e.len + 0.5 || side > e.w / 2 + 0.25; });
    let spot = null;
    for (let r = 1; r < 5 && !spot; r += 0.25) for (let a = 0; a < 6.28 && !spot; a += 0.15) { const q = { x: me.x + sin(a) * r, z: me.z + cos(a) * r }; if (g.dungeon.open(q.x, q.z) && g.dungeon.space.free(q.x, q.z, 0.4, 0) && clear(q)) spot = q; }
    assert.ok(spot, 'er is een plek');
    assert.equal(hits(2.4, () => to(g, spot)), 0, `fase ${b.phase}: ${dist(spot, k.P(0, -4)).toFixed(1)} meter verder sta je goed`);
  }
  g.closeDungeon();
});

test('de klok slaat elk uur, behalve twaalf', () => {
  const { g, b, k, set, hits } = meet();
  for (const phase of [1, 3]) for (let h = 0; h < 12; h += h ? 2 : 3) {
    b.phase = phase;
    const a = (h * PI) / 6;
    set(sin(a) * 5, cos(a) * 5, 0, 6);
    SPECIALS.twaalf(g, b);
    assert.ok(dist(b, k.P(0, 0)) < 0.1, 'hij staat in het midden');
    const n = hits(7);
    assert.equal(n, h ? (phase > 2 && h !== 6 ? 2 : 1) : 0, `fase ${phase}, ${h || 12} uur: ${n} keer geraakt`);
  }
  // Achter de wijzer aan lopen kan ook: telkens het uur in dat net geweest is
  b.phase = 1;
  set(0, 4, 0, 6);
  SPECIALS.twaalf(g, b);
  const t0 = g.t, n = hits(6.6, () => { const h = max(0, min(11, (g.t - t0 - 1.25) / 0.44 + 1) - 1.1), a = (h * PI) / 6; return to(g, k.P(sin(a) * 4, cos(a) * 4)); });
  assert.equal(n, 0, 'achter de wijzer');
  assert.ok(k.local(g.me)[0] < -1, 'en je bent een heel eind rond');
  g.closeDungeon();
});

test('de gong: wie hem ziet, voelt hem, en achter een pilaar sta je goed', () => {
  const { g, b, k, set, hits } = meet(), { me } = g;
  for (const [u, v, n] of [[0, -8, 1], [6, 0, 1], [-9.3, 9.3, 0], [9.3, 9.3, 0], [9.3, -9.3, 0], [-9.3, -9.3, 0], [1.5, 1.5, 1]]) {
    set(u, v, 0, 6);
    SPECIALS.gong(g, b);
    assert.equal(hits(4.4), n, `${u}, ${v}`);
    assert.ok(n || me.hp > LIFE - 1);
  }
  // Zijn helpers staan zolang stil
  set(0, -6, 0, 6);
  const pal = helper(g, b, 'opwinder', me.x + 1.4, me.z);
  pal.pal = true;
  pal.cd.atk = 0;
  SPECIALS.gong(g, b);
  const p = k.P(9.3, -9.3);
  g.put(p.x, p.z);
  pal.x = p.x - 1; pal.z = p.z;
  assert.equal(hits(3.4), 0, 'zijn soldaat doet niets');
  assert.ok(still(g, pal));
  g.closeDungeon();
});

test('de echo: laat je hem staan, dan krijgt hij leven terug. Breek je hem, dan is hij versuft', () => {
  const { g, b, k, calm, set } = meet(), D = g.dungeon, echo = () => D.breakables.find((o) => o.type === 'echo');
  for (const [lost, back] of [[0.02, 0.02], [0.2, 0.06]]) {
    set(0, -8, 4, 4);
    b.phase = 3; b.hp = b.maxHp * 0.3;
    SPECIALS.terug(g, b);
    const o = echo();
    assert.ok(o && dist(o, b) > 4 && D.space.free(o.x, o.z + 1.4, 0.3, o.y), 'de echo staat ergens anders');
    b.hp -= b.maxHp * lost;
    const { hp } = b;
    play(g, 5, undefined, () => calm());
    assert.ok(!echo() && dist(b, o) < 0.6, 'hij is teruggesprongen');
    assert.ok(abs((b.hp - hp) / b.maxHp - back) < 0.003, `${((b.hp - hp) / b.maxHp).toFixed(3)} terug`);
  }
  set(0, -8, 4, 4);
  SPECIALS.terug(g, b);
  const o = echo(), { hp } = b;
  play(g, 1.2, undefined, () => calm());
  g.smash(o);
  assert.ok(has(g, b, 'stun') && !echo(), 'versuft');
  play(g, 5, undefined, () => calm());
  assert.ok(b.hp === hp && dist(b, o) > 3, 'en hij springt niet meer terug');
  assert.ok(!D.moving.includes(o.mesh) && !D.group.children.includes(o.mesh));
  g.closeDungeon();
});

test('zijn sleutel draai je alleen van achteren om, als zijn veer leeg is en geen soldaat je voor is', () => {
  for (const by of ['e', 'klap']) {
    const { g, b, k, calm, set } = meet(), { me } = g, [spot] = k.spots, face = () => ({ yaw: angleTo(me, b) + PI }), turn = (inp) => (by === 'e' ? (g.target?.kind === 'list' && g.interact(), inp) : { ...inp, attack: true });
    // Hij kijkt je aan: van voren kun je er niet bij, ook niet als zijn veer leeg is
    set(0, 1.6, 0, 3.4);
    b.yaw = angleTo(b, me);
    play(g, 1.2, () => turn(face()), () => calm());
    assert.ok(!b.tricks && !k.open, `${by}: zolang hij loopt niet`);
    SPECIALS.leeg(g, b);
    play(g, 1.5, () => turn(face()), () => calm());
    assert.ok(!b.tricks && k.open, `${by}: van voren niet`);
    // Eromheen lopen en draaien
    const t0 = g.t;
    play(g, 2, () => { const back = b.yaw + PI, off = angleDiff(angleTo(b, me), back), a = back + (abs(off) > 0.6 ? off - Math.sign(off) * 0.8 : 0), r = b.r + 1; return dist(me, spot) < spot.r - 0.2 ? turn(face()) : { ...to(g, { x: b.x + sin(a) * r, z: b.z + cos(a) * r }), ...face() }; }, () => { calm(); return b.tricks ? 'klaar' : 0; });
    assert.equal(b.tricks, 1, `${by}: van achteren wel, na ${(g.t - t0).toFixed(1)} tellen`);
    assert.ok(has(g, b, 'stun') && !(b.slack > g.t) && k.rest > 0);
    g.closeDungeon();
  }
  // Een soldaat windt hem op, maar je krijgt wel de tijd
  const { g, b, k, calm, set } = meet();
  for (const alive of [true, false]) {
    quiet(g, [b]);
    set(0, -9, 0, 3);
    b.yaw = angleTo(b, g.me);
    const at = k.P(3, 6), pal = helper(g, b, 'opwinder', at.x, at.z);
    pal.pal = true; pal.spring = 99;
    SPECIALS.leeg(g, b);
    if (!alive) hurtMob(g, pal, 1e9, { kind: 'dot' });
    const t0 = g.t;
    play(g, 5, undefined, () => { calm(g.mobs.filter((m) => m.pal)); return b.slack > g.t ? 0 : 'klaar'; });
    assert.ok(alive ? g.t - t0 > 2 && g.t - t0 < 3.2 : abs(g.t - t0 - 3.6) < 0.15, `${alive ? 'met' : 'zonder'} soldaat: ${(g.t - t0).toFixed(1)} tellen`);
    assert.ok(!alive || said.at(-1).includes('soldaat'));
    k.rest = 0;
  }
  g.closeDungeon();
});

test('uit het plafond vallen wijzers, en wekkers waar je hem mee stilzet', () => {
  const { g, b, set, hits } = meet(), D = g.dungeon, clocks = () => D.breakables.filter((o) => o.type === 'wekker');
  let struck = 0;
  for (let i = 0; i < 6; i++) { set(0, -4, 0, 6); b.phase = 3; ROOMS.klokkenmaker.go(g, b, 2); struck += hits(2.6); }
  assert.ok(struck >= 6 && struck <= 12, `${struck} keer geraakt als je blijft staan`);
  assert.ok(clocks().length >= 1 && clocks().length <= 2, `${clocks().length} wekkers`);
  const [o] = clocks();
  Object.assign(b, { x: o.x + 2, z: o.z, still: 0 });
  g.smash(o);
  assert.ok(still(g, b) && !D.breakables.includes(o));
  // Een wekker die je laat staan, verdwijnt vanzelf
  for (const c of clocks()) g.smash(c);
  g.timers.length = 0;
  for (let i = 0; i < 8 && !clocks().length; i++) ROOMS.klokkenmaker.go(g, b, 1);
  hits(14);
  assert.equal(clocks().length, 1);
  hits(3);
  assert.equal(clocks().length, 0, 'een wekker blijft niet eeuwig staan');
  g.closeDungeon();
});

// ---------- Gear ----------
test('elk uniek voorwerp van Koperstad doet wat er staat', () => {
  const by = Object.fromEntries([...Object.entries(koper.uniques).map(([k, u]) => [u.power, k]), ...Object.entries(koper.sets).flatMap(([k, o]) => Object.values(o.bonus).filter((b) => b.power).map((b) => [b.power, k]))]);
  assert.deepEqual(Object.keys(by).sort(), ['gears', 'rewind', 'ricochet', 'stolen', 'twelfth']);
  const foe = (g, x = 3, z = 0, o = {}) => { const m = makeMob(g, 'ketelaar', g.me.x + x, g.me.z + z, { level: LEVEL, awake: true, ...o }); m.maxHp = m.hp = LIFE; m.st.stun = { until: 1e9 }; return m; };
  const on = (cls, power) => { const g = field(cls, by[power]); assert.ok(g.d.powers.has(power), power); return g; };
  // De twaalfde klap
  let g = on('krijger', 'twelfth'), m = foe(g, 2), near = foe(g, 5), far = foe(g, 12);
  near.st = {}; far.st = {};
  const lost = [];
  for (let i = 0; i < 24; i++) { m.hp = LIFE; hurtMob(g, m, 1, { kind: 'melee', crit: false }); lost.push(LIFE - m.hp); }
  const big = lost.map((n, i) => [n, i + 1]).filter(([n]) => n > g.d.dmg * 3).map(([, i]) => i);
  assert.deepEqual(big, [12, 24], `twaalfde: ${big}`);
  assert.ok(has(g, near, 'stun') && !has(g, far, 'stun'));
  // Ketsen: twee anderen krijgen de helft
  g = on('jager', 'ricochet'); m = foe(g, 6);
  const rest = [foe(g, 9), foe(g, 6, 4), foe(g, 6, 8), foe(g, 24)];
  hurtMob(g, m, 100, { kind: 'shot', crit: false });
  assert.equal(rest.filter((n) => n.hp < LIFE).length, 2, 'ketsen');
  // De gestolen seconde: wegduiken zet alles om je heen stil, om de tien tellen
  g = on('schurk', 'stolen'); m = foe(g, 3);
  const dash = () => { g.me.dashes = 9; step(g, { mx: -1, dash: true }); play(g, 0.4); return still(g, m); };
  assert.ok(dash(), 'gestolen');
  play(g, 2, undefined, () => hardy(g));
  assert.ok(!dash(), 'niet te snel achter elkaar');
  // De mantel: bijna dood, en dan is het weer vier tellen geleden
  g = on('krijger', 'rewind'); m = foe(g, 3);
  play(g, 5, undefined, () => { g.me.hp = g.d.maxHp * 0.9; });
  g.me.hp = g.d.maxHp * 0.1;
  play(g, 0.6);
  assert.ok(g.me.hp > g.d.maxHp * 0.85 && still(g, m), `teruggedraaid: ${(g.me.hp / g.d.maxHp).toFixed(2)}`);
  g.me.hp = g.d.maxHp * 0.1;
  play(g, 1);
  assert.ok(g.me.hp < g.d.maxHp * 0.3, 'eens per minuut');
  // De set: vaardigheden zetten tandwielen om je heen in beweging
  g = on('magier', 'gears'); m = foe(g, 2);
  play(g, 2, undefined, () => hardy(g));
  assert.equal(m.hp, LIFE);
  for (let i = 0; i < 5; i++) { g.cds.fill(0); g.me.mana = g.d.maxMana; step(g, { skill: 1 }); play(g, 0.2, undefined, () => hardy(g)); }
  assert.equal(g.saws.length, 3, 'hoogstens drie');
  far = foe(g, 9);
  const { hp } = m;
  play(g, 2, undefined, () => hardy(g));
  assert.ok(m.hp < hp && far.hp === LIFE, 'ze zagen wat dichtbij staat');
  play(g, 8, undefined, () => hardy(g));
  const after = m.hp;
  play(g, 2, undefined, () => hardy(g));
  assert.equal(m.hp, after, 'en ze houden weer op');
});
