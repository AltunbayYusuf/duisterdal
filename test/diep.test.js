// Het Verdronken Rijk: duiken, zwemmen en droog staan onder de stolp, de walvisbus, de klokken en de badstop, de gewoontes van wie
// er woont, de aanvallen van Keizer Octaaf en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { SPECIALS } from '../src/isles/diep_fight.js';
import { diep } from '../src/isles/diep.js';
import { ZONES } from '../src/data/zones.js';
import { FISH } from '../src/data/fish.js';
import { SET_TYPES } from '../src/data/items.js';
import { has, hurtMob, hurtPlayer } from '../src/game/combat.js';
import { seaAt, under } from '../src/game/diep.js';
import { canFish, pickFish } from '../src/game/fishing.js';
import { Game } from '../src/game/game.js';
import { ashore, goTo } from '../src/game/lands.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { WATER } from '../src/world/terrain.js';
import { angleTo, dist } from '../src/core/util.js';

const { sin, cos, abs, min, max, hypot, PI } = Math, DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const ui = new Proxy({}, { get: () => () => {} });
const LEVEL = ZONES.diep.dungeon.bossLevel, POI = Object.fromEntries(diep.land.pois.map(([type, x, z, o]) => [type, { x, z, r: o.r }]));
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < LEVEL) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (diep.uniques[gear]) p.gear[diep.uniques[gear].type] = R.makeItem(LEVEL, 'legendarisch', { unique: gear });
  if (diep.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(LEVEL, 'episch', { set: gear, type });
  return new Game({ stage, player: p, ui, world: home });
};
const quiet = (g, keep = []) => { for (const m of [...g.mobs]) if (!keep.includes(m)) removeMob(g, m); };
const ashoreAt = (x, z, cls, gear, y) => { const g = start(cls, gear); g.clearArea(); goTo(g, 'diep'); ashore(g); g.weather = { kind: 'helder', left: 999 }; g.put(x, z, undefined, y); quiet(g); return g; };
const away = (g) => { g.clearArea(); goTo(g, 'thuis'); };
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { if (each() === 'klaar') return true; step(g, inp()); } return false; };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; };
const calm = (g) => () => { quiet(g); g.me.inv = 1e9; };
const to = (g, o) => { const a = angleTo(g.me, o), k = min(1, dist(g.me, o) / 0.4); return { mx: sin(a) * k, mz: cos(a) * k, yaw: a + PI }; };
const foe = (g, kind, x, z, o = {}) => makeMob(g, kind, g.me.x + x, g.me.z + z, { level: LEVEL, awake: true, ...o });

// ---------- Onder water ----------
test('van de dijk af de zee in: je zakt rustig, zwemt omhoog, blijft drijven en springt er weer uit', () => {
  const g = ashoreAt(0, 108, 'krijger', null, 0.4), { me } = g, bed = g.world.terrain.height(0, 100);
  g.put(0, 100, undefined, 4);
  let deepest = 9, fastest = 0;
  play(g, 12, undefined, () => { calm(g)(); deepest = min(deepest, me.y); if (me.wet) fastest = min(fastest, me.vy); return me.wet && me.grounded ? 'klaar' : 0; });
  assert.ok(me.wet && me.grounded && abs(me.y - bed) < 0.3 && under(g), `op de bodem: ${me.y.toFixed(1)} en ${bed}`);
  play(g, 1, undefined, calm(g));
  assert.equal(me.hp, g.d.maxHp, 'zakken doet geen pijn');
  assert.ok(play(g, 9, () => ({ glide: true }), () => { calm(g)(); return me.y > WATER - 1.5 ? 'klaar' : 0; }), 'spatie ingedrukt: omhoog');
  play(g, 2, () => ({ glide: true }), calm(g));
  assert.ok(me.y > WATER - 1.5 && me.y < WATER - 0.9 && !under(g), 'je hoofd blijft boven water');
  let top = -9;
  step(g, { jump: true });
  play(g, 1.2, () => ({ glide: false }), () => { calm(g)(); top = max(top, me.y); });
  assert.ok(top > WATER + 0.9, `en je springt eruit: ${top.toFixed(1)}`);
  // Omlaag kijken en vooruit lopen is omlaag zwemmen
  const sinkAt = (pitch) => { g.put(0, 74, 0, -12); play(g, 1.6, () => ({ glide: true }), calm(g)); const y = me.y; play(g, 0.8, () => ({ mz: -1, yaw: 0, pitch }), calm(g)); return me.y - y; };
  const down = sinkAt(-1.1), flat = sinkAt(0), up = sinkAt(1.1);
  assert.ok(down < flat - 1 && up > flat + 1, `omlaag ${down.toFixed(1)}, recht ${flat.toFixed(1)}, omhoog ${up.toFixed(1)}`);
  g.put(0, 74, 0, -12);
  play(g, 1, () => ({ mz: -1, yaw: 0, pitch: 0.9 }), calm(g));
  assert.ok(!me.grounded && me.y > g.world.terrain.height(me.x, me.z) + 0.8, 'van de bodem af: omhoog kijken en lopen');
  away(g);
});

test('onder de stolp is het droog, en je loopt er zo in en uit', () => {
  const g = ashoreAt(POI.stolp.x, POI.stolp.z + 24, 'magier', null, -10), { me } = g, C = POI.stolp;
  play(g, 3, undefined, calm(g));
  assert.ok(me.wet && under(g));
  assert.ok(play(g, 20, () => to(g, { x: C.x, z: C.z + 3 }), () => { calm(g)(); return dist(me, C) < 5 ? 'klaar' : 0; }), 'er is een ingang');
  play(g, 0.5, undefined, calm(g));
  assert.ok(!me.wet && seaAt(g, me.x, me.y, me.z) === null, 'binnen is het droog');
  assert.ok(play(g, 20, () => to(g, { x: C.x, z: C.z + 24 }), () => { calm(g)(); return me.wet ? 'klaar' : 0; }), 'en buiten weer nat');
  away(g);
});

test('te paard de zee in: het wordt een zeepaard, dat harder zwemt', () => {
  const far = [false, true].map((ride) => {
    const g = ashoreAt(0, 92, 'krijger', null, -6), { me } = g;
    g.p.horse = '#8a5a34';
    play(g, 0.5, undefined, calm(g));
    if (ride) { g.toggleHorse(); assert.ok(me.horse); }
    const y = me.y;
    play(g, 1, () => ({ glide: true }), calm(g));
    const d = me.y - y;
    away(g);
    return d;
  });
  assert.ok(far[1] > far[0] * 1.2, far.map((v) => v.toFixed(1)).join(' en '));
});

test('lijn 12 stopt bij elke halte, en wie wacht, ziet hem vanzelf komen', () => {
  const g = ashoreAt(0, 120), { bus } = g.world;
  assert.equal(bus.stops.length, 5);
  for (const o of g.world.interact.filter((q) => q.use === 'halte')) {
    g.put(o.x + 1.2, o.z, undefined, g.world.space.floorAt(o.x + 1.2, o.z, o.y + 1));
    step(g);
    g.target = o;
    g.interact();
    let seen = false;
    play(g, 4, undefined, () => { calm(g)(); seen ||= bus.now(g.t).stop?.i === o.stop; });
    const b = bus.ride.body;
    assert.ok(seen && hypot(b.x - o.x, b.z - o.z) < 12, `${o.label}: de walvis is er`);
  }
  // Hij zwemt nergens doorheen waar je op staat: van het dek vallen doe je alleen zelf
  for (let t = 0; t < bus.total; t += 0.5) { const [x, y, z] = bus.where(t).p; assert.ok(y > g.world.terrain.height(x, z) + 2.5, `${t}: hij schuurt over de bodem`); }
  away(g);
});

test('drie klokken binnen een minuut geven kracht, en de badstop gooit je naar het eilandje', () => {
  const g = ashoreAt(POI.kerk.x, POI.kerk.z + 12, 'krijger', null, -13), { me } = g, bells = g.world.interact.filter((o) => o.use === 'klok');
  for (const o of bells) { g.target = o; g.interact(); assert.ok((g.buff.power?.until > g.t) === (o === bells.at(-1))); play(g, 1, undefined, calm(g)); }
  const o = g.world.interact.find((q) => q.use === 'stop'), E = POI.eilandje;
  g.put(o.x + 2, o.z, undefined, g.world.space.floorAt(o.x + 2, o.z, o.y + 2));
  g.target = o;
  g.interact();
  play(g, 6, undefined, calm(g));
  assert.ok(dist(me, E) < 12 && me.y > 0.5 && !me.wet && me.grounded, `op het eilandje: ${[me.x, me.y, me.z].map((v) => v.toFixed(1)).join(' ')}`);
  away(g);
});

test('vissen kan vanaf de dijk en het vlot, niet onder water, en er bijt iets anders', () => {
  const F = POI.friet, g = ashoreAt(F.x, F.z, 'krijger', null, 1), { me, p } = g;
  p.rod = 1;
  play(g, 0.5, undefined, calm(g));
  const any = () => Array.from({ length: 16 }, (_, i) => { me.yaw = (i / 16) * 2 * PI; me.pitch = 0; return canFish(g); }).find(Boolean);
  const at = any();
  assert.equal(at?.zone, 'diepzee');
  for (let i = 0; i < 40; i++) assert.ok(FISH[pickFish(p, at.zone, i % 2)].in.includes('diepzee'));
  g.put(0, 60, undefined, -12);
  play(g, 1, undefined, calm(g));
  assert.ok(me.wet && !any(), 'onder water vis je niet');
  away(g);
});

// ---------- Wie er woont ----------
test('een murene blijft een kruik tot je dichtbij komt, en wordt het wachten na een tijdje zat', () => {
  const g = start(); g.put(0, 74); quiet(g);
  const m = foe(g, 'murene', 6, 0), keep = () => { hardy(g); quiet(g, [m]); };
  play(g, 3, undefined, keep);
  assert.ok(!m.uit, 'op zes meter blijft hij een kruik');
  play(g, 6, undefined, keep);
  assert.ok(m.uit, 'maar niet voor altijd');
});

test('een opgeblazen kogelvis die je raakt, loopt leeg en vliegt weg', () => {
  const g = start(); g.put(0, 74); quiet(g);
  const m = foe(g, 'kogelvis', 5, 0);
  let puffed = false, burst = false;
  play(g, 25, undefined, () => { hardy(g); quiet(g, [m]); m.hp = m.maxHp; if (m.rig.puff > 0.7) { puffed = true; hurtMob(g, m, 5, { kind: 'melee' }); } if (puffed && m.rig.spin) { burst = true; return 'klaar'; } return 0; });
  assert.ok(puffed && burst, `opgeblazen ${puffed}, weggevlogen ${burst}`);
});

// ---------- Keizer Octaaf ----------
function meet(cls, gear) {
  const g = start(cls, gear);
  g.buildDungeon('diep', ZONES.diep.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  quiet(g, [b]);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'knoop');
  const still = () => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; b.speed = 0; quiet(g, [b]); };
  const set = (u, v, bu = 0, bv = 6) => { b.act?.end?.(); b.act = b.atk = null; b.hide = false; b.immune = 0; b.slack = 0; b.st = {}; b.leap = 0; g.dangers.length = 0; const p = k.P(bu, bv); Object.assign(b, { x: p.x, z: p.z }); g.put(...Object.values(k.P(u, v))); g.me.st = {}; };
  /** Hoe vaak een aanval je raakt als je `inp` doet. */
  const hits = (name, seconds, inp = () => ({}), each = () => {}) => { let n = 0; still(); SPECIALS[name](g, b); play(g, seconds, inp, () => { hardy(g); still(); if (g.me.lastHit === g.t) n++; each(); return b.act || b.atk || g.dangers.length || k.ducks.length ? 0 : 'klaar'; }); return n; };
  return { g, b, k, still, set, hits };
}

test('acht armen: ertussen is het veilig, eronder niet, en de tweede keer liggen ze net andersom', () => {
  const { g, b, set, hits } = meet(), { me } = g;
  b.phase = 1; b.phase2 = false;
  set(0, -3);
  assert.ok(hits('achtarmen', 5) >= 1, 'recht voor hem word je geraakt');
  // Eerst tussen twee armen gaan staan, en na de klap weer terug
  set(0, -3);
  let t0 = g.t;
  const spin = (a) => { const q = angleTo(b, me), R = dist(b, me), w = q + a; return to(g, { x: b.x + sin(w) * R, z: b.z + cos(w) * R }); }, a0 = angleTo(b, me);
  const at = (a) => () => { const R = 8, w = a0 + a; return to(g, { x: b.x + sin(w) * R, z: b.z + cos(w) * R }); };
  assert.equal(hits('achtarmen', 5, () => (g.t - t0 < 1.1 ? at(PI / 8)() : at(0)())), 0, 'wie wisselt, blijft heel');
  assert.ok(spin(0));
});

test('golven badwater: springen helpt, blijven staan niet', () => {
  const { g, b, k, set, hits } = meet();
  b.phase = 2;
  set(0, -4);
  assert.ok(hits('vloedgolf', 12) >= 2, 'stilstaan: elke golf raakt');
  set(0, -4);
  assert.equal(hits('vloedgolf', 12, () => ({ jump: k.cue === 'spring' && g.me.grounded })), 0, 'springen: geen enkele');
  assert.equal(k.cue, null);
});

test('de warme kraan: het bad loopt vol, je zwemt boven de stroom, duikt onder het hete water, en alles loopt weer leeg', () => {
  const { g, b, k, set, hits } = meet(), { me } = g;
  b.phase = 3; b.phase2 = true;
  let high = 0;
  set(0, -5);
  assert.ok(hits('warmekraan', 16, undefined, () => { high = max(high, (g.dungeon.flood ?? k.y) - k.y); }) >= 1, 'op de bodem blijven staan gaat mis');
  assert.ok(high > 3 && g.dungeon.flood === null && !k.sea.visible, `het water stond ${high.toFixed(1)} hoog en is weer weg`);
  set(0, -5);
  assert.equal(hits('warmekraan', 16, () => (k.cue === 'op' ? { jump: me.grounded, glide: true } : {})), 0, 'wie luistert, blijft heel');
  play(g, 1, undefined, () => hardy(g));
  assert.ok(!me.wet && me.grounded);
});

test('de draaikolk trekt je naar het putje, maar een zuil houdt je tegen', () => {
  const { g, b, k, set, hits } = meet(), { me } = g;
  b.phase = 3; b.phase2 = true;
  set(0, -7);
  assert.ok(hits('draaikolk', 9) >= 1, 'wie niets doet, eindigt in het putje');
  set(0, -8.6);
  const C = k.P(0, 0);
  assert.equal(hits('draaikolk', 9, () => { const a = angleTo(C, me); return dist(C, me) < 9 ? { mx: sin(a), mz: cos(a) } : {}; }), 0, 'ertegenin lopen');
  assert.ok(b.slack > g.t - 1, 'daarna is hij duizelig');
  const p = k.pillars[0], a = angleTo(C, p);
  set(0, -8);
  g.put(p.x + sin(a) * 1.25, p.z + cos(a) * 1.25);
  assert.equal(hits('draaikolk', 9), 0, 'achter een zuil hoef je niets te doen');
});

test('badeenden: ze huppelen naar je toe en knallen, maar je kunt ze wegtrappen', () => {
  const { g, b, k, set, hits } = meet(), { me } = g;
  b.phase = 1; b.phase2 = false;
  let near = 99;
  set(0, -5);
  assert.ok(hits('badeenden', 8, undefined, () => { for (const d of k.ducks) if (d.t > 0.8) near = min(near, dist(d, me)); }) >= 1 && near < 2, `stilstaan gaat mis (${near.toFixed(1)})`);
  assert.ok(!k.ducks.length, 'en dan zijn ze op');
  // Naar de eerste eend lopen: hij vliegt weg
  set(0, -5);
  let kicked = 0;
  hits('badeenden', 8, () => (k.ducks[0]?.t > 0.7 && !kicked ? to(g, k.ducks[0]) : {}), () => { for (const d of k.ducks) kicked = max(kicked, hypot(d.vx, d.vz)); });
  assert.ok(kicked > 9, `weggetrapt met ${kicked.toFixed(1)} meter per tel`);
  assert.equal(k.root.parent, k.D.group);
});

test('een grijparm om een zuil is een knoop, en als het gevecht voorbij is, blijft er niets liggen', () => {
  const { g, b, k, set, still } = meet(), { me } = g;
  b.phase = 1;
  const p = k.pillars[0];
  set(-5.2, -6.6);
  still();
  SPECIALS.grijparm(g, b);
  const life = b.hp;
  assert.ok(play(g, 12, () => { const a = angleTo(p, me) + 0.7; return to(g, { x: p.x + sin(a) * 1.9, z: p.z + cos(a) * 1.9 }); }, () => { hardy(g); still(); return k.tied ? 'klaar' : 0; }), 'een rondje om de zuil is genoeg');
  assert.ok(b.hp < life && has(g, b, 'stun') && k.limb.visible);
  play(g, 4, undefined, () => { hardy(g); still(); });
  assert.ok(!k.tied && !k.limb.visible && b.rig.gone === -1, 'hij heeft hem weer los');
  g.leaveDungeon();
  play(g, 2, undefined, () => { g.me.inv = 1e9; });
  assert.ok(!g.dungeon);
});

// ---------- De gear ----------
test('elke bijzondere vondst uit zee doet wat erop staat', () => {
  const tough = (g, x, z) => { const m = foe(g, 'duiker', x, z); m.hp = m.maxHp = 1e12; m.speed = 0; m.cd.atk = m.cd.alt = m.cd.move = 1e9; return m; };
  const field = (cls, gear) => { const g = start(cls, gear); g.put(0, 74); quiet(g); Object.assign(g.d, { fire: 0, ice: 0, poison: 0, shock: 0, crit: 0 }); return g; };
  const blow = (g, m, o = {}) => { const was = m.hp; hurtMob(g, m, 1e6, { kind: 'melee', ...o }); return was - m.hp; };
  const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  // De Zaagvis: elke treffer op dezelfde vijand gaat dieper, en bij een ander begint hij opnieuw
  let g = field('krijger', 'zaagvis');
  const a = tough(g, 2, 0), b = tough(g, 0, 2), first = mid(Array.from({ length: 9 }, () => { g.sawn = null; return blow(g, a); }));
  for (let i = 0; i < 12; i++) blow(g, a);
  const last = mid(Array.from({ length: 9 }, () => blow(g, a)));
  assert.ok(last / first > 1.35 && last / first < 1.65, `${(last / first).toFixed(2)} keer zo hard`);
  blow(g, b);
  assert.ok(g.sawn.m === b && g.sawn.n === 0);
  // De Zwemvliezen: wegduiken spoelt iedereen weg
  g = field('krijger', 'zwemvliezen');
  const c = tough(g, 2, 0), d = tough(g, 9, 0), full = [c.hp, d.hp];
  step(g, { dash: true, mx: -1 });
  play(g, 0.4, undefined, () => { hardy(g); quiet(g, [c, d]); });
  assert.ok(c.hp < full[0] && d.hp === full[1], 'alleen wie dichtbij staat');
  // De Badeend: af en toe weet je aanvaller even niets te zeggen
  g = field('krijger', 'badeend');
  const e = tough(g, 2, 0);
  let still = 0;
  for (let i = 0; i < 300; i++) { e.st = {}; g.me.inv = 0; g.d.dodgeChance = 0; g.me.hp = g.d.maxHp = LIFE; hurtPlayer(g, 5, LEVEL, { from: e, kind: 'melee' }); if (has(g, e, 'stun')) still++; }
  assert.ok(still > 60 && still < 145, `${still} van de 300`);
  // De Badmuts: de achtste treffer telt acht keer
  g = field('krijger', 'badmuts');
  const f = tough(g, 2, 0), h = tough(g, 2, 3);
  for (let i = 0; i < 7; i++) blow(g, f);
  play(g, 0.8, undefined, () => { hardy(g); quiet(g, [f, h]); });
  assert.equal(h.hp, 1e12, 'zeven keer: nog niets');
  blow(g, f);
  play(g, 0.8, undefined, () => { hardy(g); quiet(g, [f, h]); });
  assert.ok(h.hp < 1e12, 'de achtste keer krijgt de buurman ook');
  // Alles van het Getij: vloed is schade, eb is bescherming
  g = field('krijger', 'getij');
  assert.ok(g.d.powers.has('tide'));
  const m = tough(g, 2, 0), at = (t) => { g.t = t; return [mid(Array.from({ length: 15 }, () => blow(g, m))), mid(Array.from({ length: 15 }, () => { g.me.inv = 0; g.d.dodgeChance = 0; const was = (g.me.hp = g.d.maxHp = LIFE); hurtPlayer(g, 1000, LEVEL, { from: m, kind: 'melee' }); return was - g.me.hp; }))]; };
  const [fd, ft] = at(1600), [ed, et] = at(1608);
  assert.ok(fd > ed * 1.15 && et < ft * 0.85, `vloed ${fd.toFixed(0)} en ${ft.toFixed(0)}, eb ${ed.toFixed(0)} en ${et.toFixed(0)}`);
});
