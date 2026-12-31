// Het Einde: de kleuren die teruglopen, typen op de schrijfmachine, het papieren vliegtuig, klimmen naar de kisten, de gewoontes
// van wie er woont, de kat, de vijf vormen van De Punt en zijn zes hoofdstukken, en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { CHAPTERS, SPECIALS } from '../src/isles/einde_fight.js';
import { einde } from '../src/isles/einde.js';
import { WORDS } from '../src/isles/einde_stad.js';
import { ISLES } from '../src/isles/index.js';
import { ZONES } from '../src/data/zones.js';
import { FISH } from '../src/data/fish.js';
import { QUESTS } from '../src/data/quests.js';
import { SET_TYPES } from '../src/data/items.js';
import { has, hurtMob, hurtPlayer } from '../src/game/combat.js';
import { canFish, pickFish } from '../src/game/fishing.js';
import { Game } from '../src/game/game.js';
import { flow, paper, pens } from '../src/game/kleur.js';
import { ashore, goTo, lightFire } from '../src/game/lands.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import * as Q from '../src/game/quests.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { angleDiff, angleTo, dist } from '../src/core/util.js';
import { lees } from './hoofdstuk.js';

const { sin, cos, abs, min, hypot, atan2, PI } = Math, DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const said = [], ui = new Proxy({}, { get: (_, k) => (...a) => { if (['msg', 'banner', 'popup'].includes(k)) said.push(`${a[0]} ${a[1] || ''}`); } });
const LEVEL = 98, heard = (re) => said.some((s) => re.test(s));
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < LEVEL) R.addXp(p, 9000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (einde.uniques[gear]) p.gear[einde.uniques[gear].type] = R.makeItem(LEVEL, 'legendarisch', { unique: gear });
  if (einde.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(LEVEL, 'episch', { set: gear, type });
  said.length = 0;
  return new Game({ stage, player: p, ui, world: home });
};
const quiet = (g, keep = []) => { for (const m of [...g.mobs]) if (!keep.includes(m)) removeMob(g, m); };
const ashoreAt = (x, z, cls, gear, y) => { const g = start(cls, gear); g.clearArea(); goTo(g, 'einde'); ashore(g); g.weather = { kind: 'helder', left: 999 }; g.put(x, z, undefined, y); quiet(g); return g; };
const away = (g) => { g.clearArea(); goTo(g, 'thuis'); };
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { if (each() === 'klaar') return true; step(g, inp()); } return false; };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; };
const calm = (g) => () => { quiet(g); g.me.inv = 1e9; g.me.hp = g.d.maxHp; };
const to = (g, o, near = 0.4) => { const a = angleTo(g.me, o), k = min(1, dist(g.me, o) / near); return { mx: sin(a) * k, mz: cos(a) * k, yaw: a + PI }; };
const poi = (g, name) => g.world.land.pois.find((o) => o.name === name);
const foe = (g, kind, x, z, o = {}) => makeMob(g, kind, g.me.x + x, g.me.z + z, { level: LEVEL, awake: true, ...o });
/** Loopt en springt langs punten van een plek: [x, z, hoogte] of [x, z] als de hoogte niet uitmaakt. Geeft het punt terug waar het niet lukt, of null. */
function climb(g, o, points) {
  const { me } = g;
  for (const [u, v, h] of points) {
    const [x, z] = o.at(u, v), y = h === undefined ? -99 : o.base + h;
    if (!play(g, 9, () => { const D = hypot(x - me.x, z - me.z); return { ...to(g, { x, z }), jump: me.grounded && y - me.y > 0.5 && D < 2.9 }; }, () => { calm(g)(); return hypot(x - me.x, z - me.z) < 0.45 && me.grounded && (y < 0 || abs(me.y - y) < 0.35) ? 'klaar' : 0; })) return `${u}, ${v}, ${h}: je staat op ${(me.y - o.base).toFixed(2)}`;
  }
  return null;
}

// ---------- Het papieren land ----------
test('een reuzenpotlood geeft pas kleur als Schets het je leert, en dan loopt die over het hele eiland', () => {
  const g = ashoreAt(0, 100), { p } = g, crayons = g.world.interact.filter((o) => o.use === 'kleur');
  assert.equal(crayons.length, 3);
  assert.deepEqual(pens(g), [0, 0, 0]);
  const go = (o) => { g.put(o.x + 2.2, o.z, angleTo({ x: o.x + 2.2, z: o.z }, o) + PI); play(g, 0.1, () => ({ yaw: angleTo(g.me, o) + PI }), calm(g)); assert.ok(g.target === o, `je kunt bij potlood ${o.i}`); g.interact(); };
  go(crayons[0]);
  assert.ok(!p.kleuren.length && heard(/geen beweging/), 'eerst de opdracht');
  p.quests.done.push('ei1', 'ei2');
  Q.accept(g, 'ei3');
  for (const [n, o] of crayons.entries()) {
    go(o);
    assert.equal(p.kleuren.length, n + 1);
    assert.ok(paper(g).pour && pens(g)[o.i] === 0, 'hij is nog onderweg');
    play(g, 11, undefined, calm(g));
    assert.equal(pens(g)[o.i], 1);
    assert.equal(paper(g).pour, null);
    go(o);
    assert.equal(p.kleuren.length, n + 1, 'twee keer kleuren kan niet');
  }
  assert.ok(Q.isReady(p, 'ei3'));
  // Weggaan en terugkomen: de kleur blijft
  g.pens[0] = 0;
  away(g); goTo(g, 'einde');
  assert.deepEqual(pens(g), [1, 1, 1]);
  assert.deepEqual(R.migrate(structuredClone({ ...p, tips: {} })).kleuren, p.kleuren);
  away(g);
});

test('op de schrijfmachine typ je door te springen, en wat er staat, gebeurt', () => {
  const g = ashoreAt(-33, -20), { p, world } = g, { typer } = world, o = poi(g, 'De Typemachine');
  assert.deepEqual([...new Set(Object.keys(WORDS).join(''))].filter((c) => !typer.keys.some((k) => k.ch === c)), [], 'elke letter heeft een toets');
  const type = (word) => { for (const ch of word) { const k = typer.keys.find((q) => q.ch === ch); assert.ok(play(g, 12, () => to(g, k), () => { calm(g)(); return dist(g.me, k) < 0.35 && g.me.grounded ? 'klaar' : 0; }), `je komt bij de ${ch}`); step(g, { jump: true }); play(g, 1, undefined, calm(g)); } };
  const [x, z] = o.at(0, 11);
  g.put(x, z);
  p.clock = 0.4;
  type('KOFIE');
  assert.equal(typer.text, 'KOFIE', 'wie gewoon over de toetsen loopt, typt niets');
  assert.ok(!p.woorden.length);
  play(g, 2, undefined, calm(g));
  g.weather = { kind: 'regen', left: 99 };
  type('ZON');
  play(g, 1, undefined, calm(g));
  assert.deepEqual(p.woorden, ['ZON']);
  assert.equal(g.weather.kind, 'helder');
  play(g, 3, undefined, calm(g));
  assert.equal(typer.text, '');
  type('EINDE');
  play(g, 1, undefined, calm(g));
  assert.ok(heard(/NOG NIET/));
  away(g);
});

test('de kisten op hoogte haal je springend, zonder vleugels', () => {
  const g = ashoreAt(0, 100), chest = (o, u, v) => { const [x, z] = o.at(u, v), c = g.world.interact.find((q) => q.kind === 'chest' && hypot(q.x - x, q.z - z) < 1); assert.ok(c, `${o.name}: een kist`); assert.ok(play(g, 6, () => to(g, c), () => { calm(g)(); return g.target === c ? 'klaar' : 0; }), `${o.name}: je kunt bij de kist`); };
  const go = (name, from, points, [u, v]) => { const o = poi(g, name); g.put(...o.at(...from)); assert.equal(climb(g, o, points), null, name); chest(o, u, v); };
  go('Het Potlodenbos', [-8, 5.6], [[-10.2, 3.9, 0.45], [-7.4, 2.1], [-5.4, 0.7], [-3.6, -0.5], [-1.8, -1.7], [-0.4, -2.6, 3.2]], [1.2, -3]);
  go('De Typemachine', [0, 11], [[0, 6, 0.5], [0, 1.9, 2.02], [2.12, -0.4, 3.4]], [9.4, -2]);
  go('De Gumberg', [6.5, 6], [[4.9, 3.4, 0.56], [5.3, 1.3, 1.68], [5.7, -0.8, 2.8], [5.9, -1.9, 3.36], [2.4, -3.4, 3.4]], [0.6, -7]);
  away(g);
});

test('het papieren vliegtuig haalt je op, en brengt je van halte naar halte', () => {
  const g = ashoreAt(0, 100), { plane } = g.world, body = plane.ride.body, stops = g.world.interact.filter((o) => o.use === 'opstap').sort((a, b) => a.stop - b.stop);
  assert.ok(stops.length >= 5);
  for (const o of stops) {
    g.put(o.x, o.z, undefined, o.y);
    play(g, 0.2, undefined, calm(g));
    assert.equal(g.target?.stop, o.stop);
    if (plane.now(g.t).stop?.i !== o.stop) { g.interact(); play(g, 1.6, undefined, calm(g)); }
    assert.equal(plane.now(g.t).stop?.i, o.stop, `${o.label}: het komt eraan`);
    assert.ok(dist(o, body) < 5.5 && abs(body.top - g.me.y) < 1.4, `${o.label}: ${dist(o, body).toFixed(1)} meter verder en ${(body.top - g.me.y).toFixed(1)} hoger`);
  }
  const o = stops[0];
  g.put(o.x, o.z, undefined, o.y);
  play(g, 0.1, undefined, calm(g));
  if (plane.now(g.t).stop?.i !== 0) { g.interact(); play(g, 1.6, undefined, calm(g)); }
  assert.ok(play(g, 4, () => ({ ...to(g, body), jump: body.top - g.me.y > 0.5 && g.me.grounded }), () => { calm(g)(); return dist(g.me, body) < 0.6 && abs(g.me.y - body.top) < 0.3 ? 'klaar' : 0; }), 'je staat erop');
  let high = 0;
  assert.ok(play(g, 90, undefined, () => { calm(g)(); high = Math.max(high, g.me.y - g.world.terrain.height(g.me.x, g.me.z)); return g.p.tally.flown ? 'klaar' : 0; }), 'je bent er');
  assert.ok(high > 8 && dist(g.me, body) < 2.2 && plane.now(g.t).stop.i === 1, `${high.toFixed(1)} meter hoog`);
  assert.ok(heard(/Tante Vouw/));
  // Eraf vallen doet geen pijn
  g.put(0, 60, undefined, 30); g.me.hp = g.d.maxHp; g.me.inv = 0;
  play(g, 5, undefined, () => { quiet(g); });
  assert.ok(g.me.grounded && g.me.hp >= g.d.maxHp * 0.999);
  away(g);
});

test('de kat slaapt op het snoer: pas als ze moe is, krijg je de stekker erin', () => {
  const g = ashoreAt(-58, -100), { p, world } = g, plug = world.interact.find((o) => o.use === 'stekker');
  const go = () => { g.put(plug.x + 1.5, plug.z + 1.5); play(g, 0.1, () => ({ yaw: angleTo(g.me, plug) + PI }), calm(g)); assert.ok(g.target === plug); g.interact(); };
  go();
  assert.ok(!world.paper.plug && heard(/snoer/));
  const spot = world.land.giants.kat;
  g.put(spot.x + 6, spot.z);
  const cat = makeMob(g, 'kat', spot.x, spot.z, { level: LEVEL, giant: true, boss: true, awake: true });
  cat.immune = 0;
  for (let i = 0; i < 4 && !cat.dead; i++) { cat.immune = 0; hurtMob(g, cat, 1e9, { kind: 'dot' }); }
  assert.ok(cat.dead && p.giants.includes('kat') && heard(/De Kat is moe/));
  play(g, 20, undefined, () => { g.me.inv = 1e9; });
  assert.ok(g.mobs.includes(cat) && cat.rig.slaap === 1, 'ze blijft nog een poosje liggen');
  go();
  assert.ok(!world.paper.plug, 'eerst Schets vragen');
  p.quests.done.push('ei1', 'ei2', 'ei3', 'ei4');
  Q.accept(g, 'ei5');
  go();
  play(g, 0.5, undefined, calm(g));
  assert.ok(world.paper.plug && Q.isReady(p, 'ei5'));
  away(g);
});

test('uit de inkt vis je andere vissen, en in Duisterdal brandt er een licht voor elk vuur', () => {
  const g = ashoreAt(0, 172), { p } = g, seen = new Set();
  p.rod = 1;
  let spot = null;
  for (let a = 0; a < 6.3 && !spot; a += 0.3) { play(g, 0.05, () => ({ yaw: a, pitch: -0.2 }), calm(g)); if (canFish(g)) spot = a; }
  assert.ok(spot !== null, 'vanaf de steiger kun je vissen');
  for (let i = 0; i < 900; i++) seen.add(pickFish(p, 'inkt', i % 2 > 0));
  assert.deepEqual([...seen].sort(), Object.keys(FISH).filter((k) => FISH[k].in.includes('inkt')).sort());
  away(g);
  let gaze = 0;
  g.look = (yaw) => { gaze = yaw; };
  const { vuren } = g.world, look = () => { g.put(vuren.spot.x - 1.4, vuren.spot.z + 0.8); play(g, 0.1, () => ({ yaw: angleTo(g.me, vuren.spot) + PI }), calm(g)); assert.equal(g.target?.use, 'uitkijk'); g.interact(); }, lit = () => { for (let i = 0; i < 200; i++) vuren.tick(DT, i, 1, g.me); return vuren.lights.filter((o) => o.on.visible).length; };
  look();
  assert.ok(heard(/zeven vuren/) && !lit());
  p.vuren = ISLES.slice(0, 3).map((i) => i.id);
  look();
  play(g, 6, undefined, calm(g));
  assert.ok(lit() === 3 && heard(/3 lichten.*nog 4 donkere/) && g.night > 0.8);
  assert.ok(g.me.x < vuren.spot.x - 1 && abs(angleDiff(gaze, PI * 1.5)) < 0.3, 'je staat achter de kijker en kijkt naar zee');
  p.vuren = ISLES.map((i) => i.id);
  p.quests.done.push(...Object.keys(einde.quests).filter((q) => QUESTS[q].main && q !== 'ei8'));
  Q.accept(g, 'ei8');
  assert.ok(Q.questGoal(g, 'ei8').label.includes('zee'));
  look();
  play(g, 9, undefined, calm(g));
  assert.ok(lit() === 7 && heard(/Zeven lichten/) && Q.isReady(p, 'ei8'));
  g.clearArea();
});

test('op de kaft staat door wie het is, zodra het zevende vuur brandt', () => {
  const g = ashoreAt(0, -98), { p, world } = g, fire = world.interact.find((o) => o.kind === 'vuur'), look = () => { play(g, 0.2, undefined, calm(g)); world.update(DT, g.t, { x: g.me.x, y: g.me.y, z: g.me.z }, 0); return world.paper.cover; };
  p.name = 'Zoë #7';
  assert.equal(look(), 'DOOR IEMAND');
  p.bosses.push('einde');
  g.put(fire.x + 1.6, fire.z);
  lightFire(g, fire);
  play(g, 7, undefined, calm(g));
  assert.ok(p.vuren.includes('einde') && heard(/een naam doorgestreept/));
  g.put(0, -98);
  assert.equal(look(), 'DOOR ZOE 7');
  away(g);
});

// ---------- Wie er woont ----------
test('een propje vouwt zich open, en is dan plat en weerloos', () => {
  const g = ashoreAt(0, 100), m = foe(g, 'propje', 3, 0);
  hurtMob(g, m, m.hp - m.maxHp * 0.4, { kind: 'list' });
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(m.slack > g.t && m.rig.flat > 0.9 && !m.atk);
  play(g, 3.5, undefined, () => hardy(g));
  assert.ok(m.slack < g.t && m.rig.flat < 0.1 && m.open, 'maar één keer');
  away(g);
});

test('schaar, punaise, passer, vliegtuigje en zetduivel: wie goed stapt, wordt niet geraakt', () => {
  const g = ashoreAt(0, 100), { me } = g;
  /** Laat m zijn kunstje één keer doen, en telt hoe vaak je geraakt wordt. */
  const once = (kind, x, z, key, inp) => {
    quiet(g); g.put(0, 100); me.st = {}; g.shots.length = 0; g.dangers.length = 0;
    const m = foe(g, kind, x, z); let hits = 0, began = false;
    m.cd.alt = 0;
    for (let t = 0; t < 7; t += DT) { hardy(g); m.cd.atk = m.cd.shot = 9; if (began) m.cd.alt = 9; step(g, began ? inp(m) : { yaw: angleTo(me, m) + PI }); began ||= m.cd.alt > 1; if (me.lastHit === g.t) hits++; }
    assert.ok(began, `${kind} doet zijn kunstje`);
    return [hits, m];
  };
  const still = (m) => ({ yaw: angleTo(me, m) + PI }), aside = (m) => { const a = angleTo(m, me) + PI / 2; return { mx: sin(a), mz: cos(a), yaw: angleTo(me, m) + PI }; }, closer = (m) => (dist(me, m) > 1.6 ? to(g, m) : still(m)), on = (m) => { const a = angleTo(me, m); return { mx: sin(a), mz: cos(a), yaw: a + PI }; };
  for (const [kind, x, key, good] of [['schaar', 4, 'knip', aside], ['punaise', 5, 'prik', aside], ['passer', 4, 'cirkel', closer], ['vliegtuigje', 7, 'duikvlucht', aside], ['zetduivel', 9, 'drukfout', on]]) {
    assert.ok(once(kind, x, 0, key, still)[0] > 0, `${kind}: blijven staan doet pijn`);
    assert.equal(once(kind, x, 0, key, good)[0], 0, `${kind}: goed stappen helpt`);
  }
  // Een knip halveert je bonussen
  g.setBuff('power', 40, 0.1, 'Test');
  const left = () => g.buff.power.until - g.t, [n] = once('schaar', 4, 0, 'knip', still);
  assert.ok(n > 0 && left() < 25, `${left()}`);
  away(g);
});

test('een nietje zet je vast, en een gummetje veegt wonden weg tot je het slaat', () => {
  const g = ashoreAt(0, 100), { me } = g, m = foe(g, 'nietmachine', 6, 0);
  m.cd.alt = 0;
  assert.ok(play(g, 6, () => ({ yaw: angleTo(me, m) + PI }), () => { hardy(g); return me.st.root?.until > g.t ? 'klaar' : 0; }), 'vastgeniet');
  quiet(g); me.st = {}; g.shots.length = 0;
  const f = foe(g, 'boekenwurm', 7, 0), r = foe(g, 'gummetje', 8, 3), hurt = () => { f.hp = f.maxHp * 0.4; r.cd.alt = 0; r.veeg = null; r.slack = 0; };
  hurt();
  const hold = () => { hardy(g); f.speed = 0; f.cd.atk = f.cd.alt = f.cd.move = 9; f.buried = false; };
  assert.ok(play(g, 9, undefined, () => { hold(); return f.hp > f.maxHp * 0.65 ? 'klaar' : 0; }), 'uitgegumd');
  hurt();
  play(g, 9, undefined, () => { hold(); if (r.veeg?.on && g.t > r.veeg.at + 0.2) { r.struck = g.t; hurtMob(g, r, 1, { kind: 'melee' }); return 'klaar'; } });
  play(g, 0.4, undefined, hold);
  assert.ok(!r.veeg && f.hp < f.maxHp * 0.5, 'een klap, en het schrikt');
  away(g);
});

test('een kladversie wordt telkens anders overgetekend', () => {
  const g = ashoreAt(0, 100), m = foe(g, 'kladversie', 5, 0), forms = new Set(), base = [m.speed, m.dmg];
  for (let i = 0; i < 9; i++) { m.cd.alt = 0; m.atk = null; m.x = g.me.x + 5; m.z = g.me.z; play(g, 0.8, undefined, () => hardy(g)); forms.add(`${m.vorm} ${(m.speed / base[0]).toFixed(2)} ${(m.dmg / base[1]).toFixed(2)}`); }
  assert.equal(forms.size, 3, [...forms].join(' | '));
  away(g);
});

// ---------- De Punt ----------
function meet(cls, gear, phase = 1) {
  const g = start(cls, gear);
  g.p.kleuren.push('rood', 'geel', 'blauw');
  g.buildDungeon('einde', ZONES.einde.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  quiet(g, [b]);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'hoofdstuk');
  b.phase = phase;
  const still = () => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; quiet(g, [b]); };
  const set = (u, v, bu = 0, bv = 6) => { b.act?.end?.(); b.act = b.atk = null; b.immune = 0; b.slack = 0; b.st = {}; b.leap = 0; g.dangers.length = 0; g.shots.length = 0; for (const q of [...(g.pools || [])]) q.time = 0; const p = k.P(bu, bv); Object.assign(b, { x: p.x, z: p.z }); g.put(...Object.values(k.P(u, v))); g.me.st = {}; };
  /** Hoe vaak een aanval je raakt als je `inp` doet. */
  const hits = (name, inp = () => ({}), seconds = 16) => { let n = 0; still(); SPECIALS[name](g, b); play(g, seconds, inp, () => { hardy(g); still(); if (g.me.lastHit === g.t) n++; return b.act || b.atk || g.dangers.length || g.shots.length ? 0 : 'klaar'; }); return n; };
  return { g, b, k, still, set, hits };
}
const circle = (g, k, R = 6, v = 1) => () => { const [u, w] = k.local(g.me), a = atan2(u, w) + v * 0.45, p = k.P(sin(a) * R, cos(a) * R); return { ...to(g, p, 0.1), jump: g.waves.some((q) => abs(dist(q, g.me) - q.R) < 1.6) }; };

test('elke fase een ander leesteken, en elke keer verdwijnt er een kleur', () => {
  const { g, b, still } = meet();
  assert.equal(b.phases, 5);
  said.length = 0;
  for (let n = 2; n <= 5; n++) {
    b.immune = 0; hurtMob(g, b, 1e9, { kind: 'dot' });
    assert.ok(b.phase === n && !b.kneel, `fase ${n}`);
    play(g, 4, undefined, () => { hardy(g); still(); });
    assert.equal(b.rig.form, n);
    assert.deepEqual(pens(g), [0, 1, 2].map((i) => +(i > n - 2)), `fase ${n}: ${pens(g)}`);
  }
  for (const w of ['Dubbelpunt', 'Uitroepteken', 'Vraagteken', 'Beletselteken']) assert.ok(heard(new RegExp(w)), w);
  // Weggelopen: alle kleuren zijn er weer
  g.closeDungeon();
  assert.deepEqual(pens(g), [1, 1, 1]);
  assert.equal(b.fury, 3);
});

/** In het vak tussen twee kruisende banen gaan staan, het dichtst bij waar je al bent. */
const between = (g) => () => {
  const [a, b] = g.dangers.filter((e) => e.shape === 'line').slice(-2);
  if (!b) return {};
  const d = (b.x - a.x) * sin(a.angle) + (b.z - a.z) * cos(a.angle), p = { x: a.x + sin(a.angle) * d, z: a.z + cos(a.angle) * d }, me = angleTo(p, g.me), q = [1, 3, 5, 7].map((i) => a.angle + (i * PI) / 4).sort((x, y) => abs(angleDiff(x, me)) - abs(angleDiff(y, me)))[0];
  return to(g, { x: p.x + sin(q) * 2.3, z: p.z + cos(q) * 2.3 });
};

test('stuiter, stippellijn, dubbelpunt en uitroepteken: stilstaan doet pijn, goed bewegen niet', () => {
  for (const phase of [1, 3, 5]) {
    const { g, b, k, set, hits } = meet('krijger', null, phase), { me } = g;
    for (const [name, most] of [['stuiter', 1], ['puntjes', 1], ['dubbel', 1], ['uitroep', 1]]) {
      set(0, -4);
      assert.ok(hits(name) > 0, `${name} (fase ${phase}): stilstaan`);
      set(0, -6);
      const n = hits(name, name === 'dubbel' ? between(g) : circle(g, k));
      assert.ok(n <= most, `${name} (fase ${phase}): rondjes lopen, en toch ${n} keer geraakt`);
      assert.ok(Number.isFinite(b.x + b.z) && !b.leap && abs(k.local(b)[0]) < 10.3 && abs(k.local(b)[1]) < 10.3, `${name}: hij blijft in de kamer`);
    }
    assert.ok(!me.dead);
    g.closeDungeon();
  }
});

test('zijn vraag: het goede antwoord maakt hem weerloos, een fout antwoord doet pijn', () => {
  const { g, b, k, set, hits } = meet('jager', null, 4);
  for (let i = 0; i < 16; i++) { // alle vragen komen langs, met drie verschillende antwoorden
    set(0, -6);
    let q = null;
    const n = hits('vraag', () => { q ||= g.quiz && { ...g.quiz }; return k.goal ? to(g, k.goal) : {}; }, 9);
    assert.ok(q && new Set(q.a).size === 3 && q.a.every((s) => s && !/undefined|NaN/.test(s)), JSON.stringify(q));
    assert.equal(n, 0, `${q.q}: goed geantwoord`);
    assert.ok(b.slack > g.t && has(g, b, 'stun') && !g.quiz && !k.goal && k.signs.every((s) => !s.visible));
  }
  set(0, -8);
  assert.equal(hits('vraag', undefined, 9), 1, 'niets zeggen is ook fout');
  assert.ok(!(b.slack > g.t));
  g.closeDungeon();
});

test('drie punten kaatsen rond, daarna is hij duizelig', () => {
  const { g, b, k, set, hits } = meet('schurk', null, 5);
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    set(0, -7, 0, 0);
    // Wegstappen van de punt die het eerst bij je is
    sum += hits('beletsel', () => {
      const [u, v] = k.local(g.me), l = (k.balls || []).map((o) => { const du = u - o.u, dv = v - o.v, along = du * o.du + dv * o.dv; return { along, off: du * o.dv - dv * o.du, o }; }).filter((q) => q.along > -1 && q.along < 9 && abs(q.off) < 2.6).sort((x, y) => x.along - y.along)[0];
      if (!l) return to(g, k.P(0, -4), 1);
      const s = l.off >= 0 ? 1 : -1, p = k.P(u + l.o.dv * s * 2, v - l.o.du * s * 2);
      return to(g, p, 0.1);
    }, 9);
    assert.ok(b.slack > g.t && !k.balls && k.root.children.every((o) => o.visible !== undefined), 'duizelig');
  }
  assert.ok(sum <= 4, `${sum} keer geraakt in vier keer`);
  set(0, 0, 0, 5);
  assert.ok(hits('beletsel', undefined, 9) >= 0 && abs(k.local(b)[0]) < 10 && abs(k.local(b)[1]) < 10);
  g.closeDungeon();
});

test('EINDE: sla een letter stuk, met elke klasse, anders is het woord waar', () => {
  for (const cls of ['krijger', 'magier', 'jager', 'schurk']) {
    const { g, b, k, set, hits } = meet(cls, null, 5);
    set(-2, -6);
    const n = hits('letters', () => { const q = k.word?.filter((w) => w.down)[1]; if (!q) return to(g, k.P(-1.9, -4)); const far = g.d.weapon.ranged ? 6 : 1.9; return { ...(dist(g.me, q) > far ? to(g, q) : { yaw: angleTo(g.me, q) + PI }), attack: dist(g.me, q) < far + 1.2 }; }, 12);
    assert.ok(n === 0 && has(g, b, 'stun') && !k.word, `${cls}: ${n} keer geraakt`);
    assert.ok(heard(/is geen woord/));
    g.closeDungeon();
  }
  const { g, b, k, set, hits } = meet('krijger', null, 5);
  set(0, -8);
  assert.ok(hits('letters', undefined, 12) >= 1 && heard(/EINDE/) && !k.word);
  g.closeDungeon();
});

test('elk hoofdstuk uit het grote boek is op te lossen, in elke fase, en blijft niet liggen als je weggaat', () => {
  for (const phase of [1, 5]) for (const key of Object.keys(CHAPTERS)) {
    const { g, b, k, set, still } = meet('krijger', null, phase), was = k.root.children.length;
    set(2, -5);
    k.todo = [key]; k.last = null;
    SPECIALS.hoofdstuk(g, b);
    let hp = b.hp;
    const ok = play(g, 20, () => lees(g, b, k), () => { g.me.inv = 1e9; g.me.hp = g.d.maxHp; still(); if (!b.tricks) hp = b.hp; return b.tricks ? 'klaar' : 0; });
    assert.ok(ok, `${key} (fase ${phase}) lukt niet`);
    assert.ok(b.hp < hp && has(g, b, 'stun'), key);
    play(g, 0.2, undefined, () => { g.me.inv = 1e9; });
    assert.ok(!k.page && !k.pops.length && k.root.children.length === was && !k.live.size, `${key}: het boek is weer dicht`);
    // Niets doen: het hoofdstuk gaat voorbij
    k.rest = 0; b.st = {}; b.act = null; k.todo = [key];
    const n = b.tricks;
    set(0, -9);
    SPECIALS.hoofdstuk(g, b);
    assert.ok(play(g, 24, undefined, () => { g.me.inv = 1e9; still(); return b.act ? 0 : 'klaar'; }) && b.tricks === n && !k.page, `${key}: gaat vanzelf voorbij`);
    // Midden in een hoofdstuk weg
    k.todo = [key];
    SPECIALS.hoofdstuk(g, b);
    play(g, 2, undefined, () => { g.me.inv = 1e9; });
    g.closeDungeon();
    assert.ok(!g.quiz && !k.page && !k.pops.length, key);
  }
});

// ---------- Gear ----------
test('elke bijzondere vondst van Het Einde doet wat erop staat', () => {
  const near = (g, n = 1, d = 2) => Array.from({ length: n }, (_, i) => { const m = foe(g, 'propje', d, i * 1.6); m.maxHp = m.hp = 1e12; m.speed = 0; m.cd.alt = m.cd.atk = m.cd.move = 99; return m; });
  // Verf: elke derde treffer spat op iedereen in de buurt
  let g = ashoreAt(0, 100, 'krijger', 'palet'), [a, c] = near(g, 2);
  assert.ok(g.powers?.includes?.('paint') || Object.values(g.p.gear).filter((q) => q?.set === 'palet').length >= 4);
  for (let i = 0; i < 3; i++) { hurtMob(g, a, 100, { kind: 'melee' }); play(g, 0.2, undefined, () => { g.me.inv = 1e9; }); }
  assert.ok(c.hp < c.maxHp, 'de spat raakt ook de ander');
  away(g);
  // Inkt: elke vierde treffer trekt een streep door alles wat erachter staat
  g = ashoreAt(0, 100, 'krijger', 'vulpen'); [a, c] = near(g, 1).concat(foe(g, 'propje', 7, 0)); c.maxHp = c.hp = 1e12; c.speed = 0; c.cd.move = 99;
  for (let i = 0; i < 4; i++) { hurtMob(g, a, 100, { kind: 'melee' }); play(g, 0.1, undefined, () => { g.me.inv = 1e9; }); }
  assert.ok(c.hp < c.maxHp && has(g, c, 'slow'), 'de streep');
  away(g);
  // Elastiek: wachten maakt de volgende treffer harder
  g = ashoreAt(0, 100, 'jager', 'elastiek'); [a] = near(g, 1);
  const blow = () => { const was = a.hp; hurtMob(g, a, 1e6, { kind: 'melee', type: 'phys', noCrit: true }); return was - a.hp; }, mean = (wait) => { let s = 0; for (let i = 0; i < 12; i++) { play(g, wait, undefined, () => { g.me.inv = 1e9; }); s += blow(); } return s; };
  blow();
  assert.ok(mean(4) > mean(0.1) * 1.5, 'gespannen is harder');
  away(g);
  // Gum: soms is een klap nooit gebeurd
  g = ashoreAt(0, 100, 'krijger', 'gummetjering');
  let gone = 0;
  for (let i = 0; i < 210; i++) { g.me.hp = g.d.maxHp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; if (hurtPlayer(g, 100, LEVEL, { kind: 'area', from: { x: 0, z: 90, name: 'Test' } }) === 'ontweken') gone++; }
  assert.ok(gone > 12 && gone < 55, `${gone} van de 210`);
  away(g);
  // Komma: wie wint, gaat verder
  g = ashoreAt(0, 100, 'magier', 'komma');
  g.setBuff('power', 30, 0.1, 'Test'); g.cds[1] = 6;
  const till = g.buff.power.until, m = foe(g, 'propje', 2, 0);
  hurtMob(g, m, 1e9, { kind: 'melee' });
  assert.ok(m.dead && g.buff.power.until > till + 2 && g.cds[1] < 5.2);
  away(g);
});
void [flow, angleDiff, cos];
