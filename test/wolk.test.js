// Het Wolkenrijk: wie valt, wordt eruit geniesd. Verder het weer dat je zelf kiest, reizen per postkoker, de gewoontes van wie er
// woont, de aanvallen van Koning Bulder en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { SPECIALS, USE } from '../src/isles/wolk_fight.js';
import { wolk } from '../src/isles/wolk.js';
import { ZONES } from '../src/data/zones.js';
import { FISH } from '../src/data/fish.js';
import { SET_TYPES } from '../src/data/items.js';
import { has, hurtMob, hurtPlayer } from '../src/game/combat.js';
import { castSpot, pickFish } from '../src/game/fishing.js';
import { Game } from '../src/game/game.js';
import { ashore, goTo } from '../src/game/lands.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { Stage } from '../src/gfx/stage.js';
import { rim } from '../src/world/bridges.js';
import { Overworld } from '../src/world/overworld.js';
import { WATER } from '../src/world/terrain.js';
import { angleTo, dist } from '../src/core/util.js';

const { sin, cos, abs, min, hypot, PI } = Math, DT = 1 / 30, LIFE = 1e9;
const stage = new Stage(), home = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), said = [];
const ui = new Proxy({}, { get: () => () => {} });
const LEVEL = ZONES.wolk.dungeon.bossLevel, I = wolk.land.islets, POI = Object.fromEntries(wolk.land.pois.map(([, x, z, o]) => [o.name, { x, z, r: o.r }]));
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < LEVEL) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (wolk.uniques[gear]) p.gear[wolk.uniques[gear].type] = R.makeItem(LEVEL, 'legendarisch', { unique: gear });
  if (wolk.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(LEVEL, 'episch', { set: gear, type });
  const g = new Game({ stage, player: p, ui, world: home }), { popup } = g;
  g.popup = (text, ...rest) => { said.push(text); return popup.call(g, text, ...rest); };
  return g;
};
const quiet = (g, keep = []) => { for (const m of [...g.mobs]) if (!keep.includes(m)) removeMob(g, m); };
const sky = (g, kind, left = 99) => { g.weather = { kind, left }; };
const ashoreAt = (x, z, cls, gear) => { const g = start(cls, gear); g.clearArea(); goTo(g, 'wolk'); ashore(g); sky(g, 'helder'); g.put(x, z); quiet(g); return g; };
const away = (g) => { g.clearArea(); goTo(g, 'thuis'); };
const field = (cls, gear) => { const g = start(cls, gear); g.put(0, 74); quiet(g); return g; };
/** De wereld doet zijn eigen dingen (schapen, golven, haver) elk beeldje; hier na elke stap. */
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { if (each() === 'klaar') return true; step(g, inp()); } return false; };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.d.dodgeChance = 0; g.me.inv = 0; };
const to = (g, o) => { const a = angleTo(g.me, o), k = min(1, dist(g.me, o) / 0.4); return { mx: sin(a) * k, mz: cos(a) * k, yaw: a + PI }; };
/** Loopt langs een rij plekken. Geeft terug of het lukt binnen `max` tellen per stuk. */
const walk = (g, list, max = 20, each = () => {}) => list.every(([x, z]) => { const p = { x, z }; return play(g, max, () => to(g, p), () => { quiet(g); g.me.inv = 1e9; each(); return dist(g.me, p) < 0.5 ? 'klaar' : 0; }); });
const foe = (g, kind, x, z, o = {}) => makeMob(g, kind, g.me.x + x, g.me.z + z, { level: LEVEL, awake: true, ...o });
const floorOf = (g) => g.world.floor(g.me.x, g.me.z, g.me.y + 0.5);
const flown = (g, max = 9) => { play(g, max, undefined, () => { quiet(g); return g.me.hurl ? 0 : 'klaar'; }); play(g, 1.2, undefined, () => quiet(g)); };
const solid = (g, what) => assert.ok(g.me.grounded && g.me.y > 3 && abs(g.me.y - floorOf(g)) < 0.2 && g.world.space.free(g.me.x, g.me.z, 0.3, g.me.y), `${what}: ${[g.me.x, g.me.y, g.me.z].map((v) => v.toFixed(1)).join(' ')} vloer ${floorOf(g).toFixed(1)}`);

// ---------- Vallen, vliegen en het weer ----------
test('wie van een eiland valt, wordt er weer op geniesd, en dat overleef je altijd', () => {
  const g = ashoreAt(-16, 146), { me, p } = g;
  for (const last of [false, true]) {
    const n = p.tally.sneezes || 0;
    me.hp = last ? 1 : g.d.maxHp;
    play(g, 25, () => ({ mx: -1, yaw: PI / 2 }), () => { quiet(g); if (last) me.hp = min(me.hp, 1); return (p.tally.sneezes || 0) > n ? 'klaar' : 0; });
    assert.equal(p.tally.sneezes, n + 1, 'over de rand kun je lopen');
    assert.ok(!me.dead && me.hp >= 1 && (last || me.hp > g.d.maxHp * 0.85));
    flown(g);
    solid(g, 'na het niezen');
    assert.ok(me.x > -36 && me.y > 5, 'terug op het eiland waar je vandaan kwam');
    g.put(-16, 146);
  }
  away(g);
});

test('vriest het, dan loop je over de wolken naar het wrak, en als het dooit word je eruit geniesd', () => {
  const g = ashoreAt(0, 140), { me, p, world } = g, W = world.wreck, a = rim(world.terrain, I.haven, [5, 97], 2);
  assert.ok(walk(g, [[a.x, a.z], [5, 98]]), 'over de wolkenbrug naar beneden');
  sky(g, 'vorst');
  play(g, 0.2);
  assert.ok(world.frozen && world.sea.userData.frost === 1);
  assert.ok(walk(g, [[W.chest.x, W.chest.z + 5]], 20, () => sky(g, 'vorst')), 'over het ijs');
  assert.ok(abs(me.y - WATER) < 0.4 && !p.tally.sneezes, `je zakt er niet doorheen: ${me.y}`);
  let sides = 0;
  for (let a = 0; a < 6.28; a += 0.4) { g.put(W.chest.x + sin(a) * 2.1, W.chest.z + cos(a) * 2.1, undefined, WATER); play(g, 0.2, () => ({ yaw: angleTo(me, W.chest) + PI }), () => { quiet(g); sky(g, 'vorst'); }); if (g.target === W.chest) sides++; }
  assert.ok(sides > 3, `bij de kist in het wrak kun je: ${sides}`);
  g.put(W.x + 14, W.z - 6, undefined, WATER);
  play(g, 0.5, undefined, () => sky(g, 'vorst'));
  sky(g, 'helder');
  play(g, 3, undefined, () => (p.tally.sneezes ? 'klaar' : 0));
  assert.equal(p.tally.sneezes, 1, 'gewone wolken zijn zacht');
  flown(g);
  assert.ok(me.y > -0.6 && !me.dead);
  away(g);
});

test('zon na regen: de regenboog draagt je naar De Pot Goud, en gaat weer weg', () => {
  const g = ashoreAt(4, 34), { me, world, p } = g, B = world.rainbow;
  play(g, 0.2);
  assert.ok(!B.on && !B.mesh.visible, 'zonder regen geen regenboog');
  const lever = (k) => { const o = world.interact.find((q) => q.weer === k); USE.weer(g, o); play(g, 0.2, undefined, () => quiet(g)); assert.equal(g.weather.kind, k); };
  lever('regen');
  lever('helder');
  assert.ok(B.on && B.mesh.visible);
  assert.ok(walk(g, [[B.a.x, B.a.z], [B.b.x, B.b.z]], 40), `eroverheen lopen, tot ${me.x.toFixed(0)}, ${me.y.toFixed(0)}, ${me.z.toFixed(0)}`);
  solid(g, 'bij de pot goud');
  assert.ok(dist(me, POI['De Pot Goud']) < 17 && !p.tally.sneezes);
  B.until = g.t + 1;
  play(g, 1.5);
  assert.ok(!B.on && !B.mesh.visible, 'en dan is hij weg');
  // Met de koker ben je zo weer terug
  const back = world.interact.find((o) => o.use === 'worp' && dist(o, POI['De Pot Goud']) < 16);
  assert.ok(back, 'er is een weg terug');
  USE.worp(g, back);
  flown(g);
  solid(g, 'terug van de regenboog');
  away(g);
});

test('elke postkoker en de waterval zetten je neer op een plek waar je kunt staan', () => {
  const g = ashoreAt(-112, 14), { me, world, p } = g, F = world.fall;
  g.put(F.x, F.z + 6);
  play(g, 8, () => to(g, F), () => { quiet(g); return me.hurl ? 'klaar' : 0; });
  assert.ok(me.hurl && p.tally.upfalls === 1, 'in de vijver val je omhoog');
  flown(g);
  solid(g, 'boven aan de waterval');
  assert.ok(me.y > 40);
  const tubes = world.interact.filter((o) => o.use === 'worp');
  assert.ok(tubes.length > 4);
  for (const o of tubes) {
    me.hp = g.d.maxHp;
    let spot = null; // je moet er ook echt bij kunnen
    for (let a = 0; a < 6.28 && !spot; a += 0.4) { const x = o.x + sin(a) * 2.2, z = o.z + cos(a) * 2.2; if (abs(world.floor(x, z, o.y + 1) - o.y) < 0.7 && world.space.free(x, z, 0.4, world.floor(x, z, o.y + 1))) spot = [x, z]; }
    assert.ok(spot, `${o.label}: je kunt er niet bij`);
    g.put(...spot);
    play(g, 0.1, () => ({ yaw: angleTo(me, o) + PI }));
    assert.equal(g.target?.label, o.label);
    g.interact();
    assert.ok(me.hurl, o.label);
    flown(g);
    solid(g, o.label);
    assert.ok(hypot(me.x - o.to[0], me.z - o.to[1]) < 3, o.label);
  }
  away(g);
});

test('de veerwolk vaart je naar het Weerhuis terwijl je stilstaat, en de ballon brengt je omhoog', () => {
  const g = ashoreAt(0, 130), { me, world } = g, keep = () => { quiet(g); me.inv = 1e9; };
  const [, ferry] = world.rides.map((r) => r.body), up = (r) => abs(r.top - me.y) < 0.8;
  const far = I.weerhuis, land = rim(world.terrain, I.haven, I.weerhuis);
  // Aan de kant wachten tot hij er is, erop stappen en stil blijven staan
  g.put(land.x, land.z + 1);
  let on = false, near = 999;
  play(g, 90, () => { const d = dist(ferry, me); if (!on && d < 6 && up(ferry)) { if (d < 0.5) on = true; else return to(g, ferry); } return {}; }, () => { keep(); if (on) near = min(near, hypot(me.x - far[0], me.z - far[1])); return on && near < far[2] + 4 ? 'klaar' : 0; });
  assert.ok(on && near < far[2] + 5 && !g.p.tally.sneezes, `op de wolk: ${on}, dichtst bij: ${near.toFixed(0)}`);
  // De luchtballon naar de wolk met de kist
  const B = world.basket;
  g.put(B.x, B.z + 0.2);
  play(g, 40, undefined, () => { keep(); return me.y > B.top - 0.4 ? 'klaar' : 0; });
  assert.ok(me.y > B.top - 0.6, `omhoog met de ballon: ${me.y.toFixed(1)} van ${B.top}`);
  assert.ok(walk(g, [[B.cx, B.cz]], 5), 'van de mand op de wolk stappen');
  assert.ok(abs(me.y - B.top) < 0.5);
  away(g);
});

test('wie je van een eiland duwt, is weg, en zijn buit blijft liggen waar je erbij kunt', () => {
  const g = ashoreAt(-16, 50), { me, world } = g;
  me.inv = 1e9;
  const before = g.p.kills.donderschaap || 0;
  const e = rim(world.terrain, I.weerhuis, [-40, 80], 1.4), L = hypot(-40, 40), ux = -40 / L, uz = 40 / L; // hier zit geen brug
  g.put(e.x - ux * 3, e.z - uz * 3);
  const m = foe(g, 'donderschaap', ux * 2.4, uz * 2.4);
  play(g, 0.3, undefined, () => { me.inv = 1e9; });
  m.struck = g.t;
  play(g, 1.6, undefined, () => { me.inv = 1e9; if (!m.gone && m.base > 5) { m.kx = ux * 14; m.kz = uz * 14; m.struck = g.t; } return m.gone ? 'klaar' : 0; });
  play(g, 2.5, undefined, () => { me.inv = 1e9; quiet(g, [m]); });
  assert.ok(m.gone && g.p.kills.donderschaap === before + 1, 'gevallen telt als verslagen');
  for (const d of g.drops) assert.ok(d.y > 8, `buit ligt op het eiland: ${d.type} ${d.y.toFixed(1)}`);
  // Wie vliegt, valt niet, en laat zijn buit bij jou vallen
  const v = foe(g, 'dondervalk', -ux * 2, -uz * 2), low = [];
  play(g, 0.2, undefined, () => { me.inv = 1e9; });
  Object.assign(v, { x: me.x + ux * 8, z: me.z + uz * 8 });
  play(g, 2, undefined, () => { me.inv = 1e9; quiet(g, [v]); v.act = v.atk = null; v.cd.atk = v.cd.alt = 9; v.speed = 0; low.push(v.base); });
  assert.ok(!v.gone && Math.min(...low.slice(20)) > 8, `boven de wolken: ${Math.min(...low.slice(20)).toFixed(1)}`);
  const n = g.drops.length;
  for (let i = 0; i < 12 && g.drops.length === n; i++) { const o = foe(g, 'dondervalk', ux * 8, uz * 8, { elite: true }); play(g, 0.2, undefined, () => { me.inv = 1e9; }); hurtMob(g, o, 1e12, { kind: 'list' }); play(g, 1.5, undefined, () => { me.inv = 1e9; quiet(g, [o]); }); }
  for (const d of g.drops) assert.ok(d.y > 8, `buit van een vogel: ${d.type} ${d.y.toFixed(1)}`);
  away(g);
});

test('vissen boven de wolken: over de rand gooien, en er bijt iets anders dan in zee', () => {
  const g = ashoreAt(0, 146), { me, world } = g, e = rim(world.terrain, I.haven, [-60, 146], 1.6);
  g.put(e.x, e.z);
  g.p.rod = 2;
  play(g, 0.2, () => ({ yaw: PI / 2 }));
  me.yaw = PI / 2;
  const at = castSpot(g);
  assert.ok(at && at.zone === 'wolken' && at.y === WATER, JSON.stringify(at));
  for (let i = 0; i < 40; i++) assert.ok(FISH[pickFish(g.p, at.zone, i % 2)].in.includes('wolken'));
  away(g);
});

// ---------- Wie er woont ----------
/** Zet één vijand neer en kijkt wat er gebeurt. */
const alone = (kind, inp, seconds, each = () => {}, o = {}) => { const g = field(), m = foe(g, kind, o.x ?? 3, o.z ?? 0, o); let hits = 0; const { me } = g; play(g, seconds, () => inp?.(g, m) ?? {}, () => { hardy(g); quiet(g, [m, ...(m.mate ? [m.mate] : [])]); if (me.lastHit === g.t) hits++; return each(g, m); }); return { g, m, hits }; };

test('een donderschaap doet niets tot je het slaat, en dan gaat het onweren', () => {
  let dark = 0, rings = 0;
  const a = alone('donderschaap', null, 5, (g, m) => { dark = Math.max(dark, m.rig.dark || 0); });
  assert.ok(dark < 0.05, 'zolang je het met rust laat, blijft het wit');
  assert.ok(a.g.dangers.every((d) => d.color !== '#ffe24a'));
  // Een schaap dat net wakker is, wacht tot vijf tellen met zijn eerste onweer.
  alone('donderschaap', null, 9, (g, m) => { if (g.t % 1 < 0.05) hurtMob(g, m, 1, { kind: 'melee' }); dark = Math.max(dark, m.rig.dark || 0); rings += g.dangers.filter((d) => d.color === '#ffe24a').length; });
  assert.ok(dark > 0.8 && rings > 10, `donker ${dark}, kringen ${rings}`);
});

test('een windhoos gooit je de lucht in, maar niet als je uit de kring loopt', () => {
  let up = 0;
  const fly = alone('windhoos', null, 9, (g) => { up = Math.max(up, g.me.y - 0); return g.me.hurl ? 'klaar' : 0; });
  assert.ok(fly.g.me.hurl, 'wie blijft staan, vliegt');
  flown(fly.g);
  assert.ok(fly.g.me.grounded && abs(fly.g.me.y - floorOf(fly.g)) < 0.3, 'en komt gewoon weer neer');
  let thrown = 0;
  alone('windhoos', (g, m) => (m.suck > g.t ? { mx: sin(angleTo(m, g.me)), mz: cos(angleTo(m, g.me)) } : {}), 12, (g) => { if (g.me.hurl) thrown++; });
  assert.equal(thrown, 0, 'weglopen helpt');
});

test('een vonkenpaar: een draad van bliksem ertussen, en in je eentje is er geen draad meer', () => {
  let lines = 0;
  const { g, m } = alone('vonk', null, 9, (G) => { lines += G.dangers.filter((d) => d.shape === 'line').length; });
  assert.ok(m.mate && lines > 5, 'samen spannen ze een draad');
  hurtMob(g, m.mate, 1e12, { kind: 'list' });
  play(g, 1.5, undefined, () => { hardy(g); quiet(g, [m]); });
  let after = 0;
  play(g, 8, undefined, () => { hardy(g); quiet(g, [m]); after += g.dangers.filter((d) => d.shape === 'line').length; });
  assert.equal(after, 0, 'alleen lukt het niet');
});

test('de ballon van een kobold knapt bij de helft van zijn leven, en dan komt hij op de grond', () => {
  const { g, m } = alone('ballonkobold', null, 1);
  assert.ok(m.hov > 2 && !m.rig.popped);
  m.hp = m.maxHp * 0.45;
  play(g, 2.5, undefined, () => { hardy(g); quiet(g, [m]); });
  assert.ok(m.rig.popped && m.hov === 0 && abs(m.y - g.world.floor(m.x, m.z, m.y + 1)) < 0.3, `zweeft nog op ${m.hov}`);
  let hit = false;
  play(g, 14, undefined, () => { hardy(g); quiet(g, [m]); if (g.me.lastHit === g.t) hit = true; return hit ? 'klaar' : 0; });
  assert.ok(hit, 'lopend raakt hij je ook');
});

test('sst! In haar kring vallen je vaardigheden twee tellen stil, erbuiten niet', () => {
  const calm = (g) => { const d = g.dangers.find((e) => e.hit === 'sst'); return d && hypot(g.me.x - d.x, g.me.z - d.z) < d.r + 0.6 ? { mx: 0, mz: -1 } : {}; };
  let quietT = 0, free = 0;
  alone('kindermeisje', null, 9, (g) => { quietT = Math.max(quietT, Math.min(...g.cds.slice(0, 4))); }, { x: 7 });
  alone('kindermeisje', calm, 9, (g) => { free = Math.max(free, Math.min(...g.cds.slice(0, 4))); }, { x: 7 });
  assert.ok(quietT > 1.5 && quietT < 2.6 && free < 0.1, `${quietT} ${free}`);
});

// ---------- Koning Bulder ----------
function meet(cls, gear) {
  const g = start(cls, gear);
  g.buildDungeon('wolk', ZONES.wolk.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  quiet(g, [b]);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'nachtlampje');
  const calm = () => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; b.speed = 0; quiet(g, [b]); };
  const set = (u, v, bu, bv) => { b.act?.end?.(); b.act = b.atk = null; b.hide = false; b.immune = 0; b.slack = 0; b.st = {}; b.leap = 0; g.dangers.length = 0; const p = k.P(bu, bv); Object.assign(b, { x: p.x, z: p.z }); g.put(...Object.values(k.P(u, v))); g.me.st = {}; };
  return { g, b, k, calm, set };
}

test('schaapjes tellen: spring over drie schaapjes en Bulder valt in slaap', () => {
  const { g, b, k, calm, set } = meet(), { me } = g;
  let slept = 0, tries = 0;
  for (; tries < 6 && !slept; tries++) {
    b.phase = 3;
    set(0, 1.3, 0, 7);
    SPECIALS.schaapjes(g, b);
    play(g, 13, () => {
      // Springen als er een schaap in jouw baan aankomt
      const [u, v] = k.local(me), near = k.sheep.some((o) => o.visible && abs(-o.position.z - v) < 1.2 && abs(o.position.x - u) < 3.4 && abs(o.position.x - u) > 0.4);
      return { jump: near && me.grounded };
    }, () => { calm(); hardy(g); if (has(g, b, 'stun')) slept++; return b.act ? 0 : 'klaar'; });
  }
  assert.ok(slept > 0, `niet gelukt in ${tries} keer`);
  play(g, 5, undefined, () => { calm(); hardy(g); });
  assert.ok(k.sheep.every((o) => !o.visible && !o.busy), 'alle schapen zijn weer weg');
});

test('geeuwen is besmettelijk: wie in de waaier staat, valt even in slaap, en daarna is Bulder zelf slaperig', () => {
  const { g, b, calm, set } = meet(), { me } = g;
  set(0, -3, 0, 3);
  let slept = false;
  SPECIALS.geeuw(g, b);
  play(g, 6, undefined, () => { calm(); hardy(g); if (me.st.root?.until > g.t + 1) slept = true; return b.slack > g.t ? 'klaar' : 0; });
  assert.ok(slept, 'je knikkebolt');
  assert.ok(b.slack > g.t, 'en hij ook');
});

test('een kussen dat blijft liggen, is een trampoline, en wordt weer opgeruimd', () => {
  const { g, b, calm, set } = meet(), { me } = g, D = g.dungeon;
  set(0, -4, 0, 5);
  SPECIALS.kussens(g, b);
  play(g, 3.4, undefined, () => { calm(); hardy(g); });
  assert.ok(D.springs.length >= 3, `${D.springs.length} kussens`);
  const s = D.springs[0], y = b.base;
  g.put(s.x, s.z, undefined, s.y);
  let top = 0;
  play(g, 1.5, undefined, () => { calm(); hardy(g); top = Math.max(top, me.y - y); });
  assert.ok(top > 1.6, `je veert ${top.toFixed(1)} meter op`);
  play(g, 9, undefined, () => { calm(); hardy(g); });
  assert.equal(D.springs.length, 0);
});

test('de nacht valt en gaat weer voorbij: het licht komt altijd terug', () => {
  const { g, b, k, calm, set } = meet(), D = g.dungeon;
  set(0, -4, 0, 5);
  SPECIALS.nachtlampje(g, b);
  let low = 1, rides = 0;
  play(g, 20, undefined, () => { calm(); hardy(g); low = min(low, D.dim); if (k.mare.group.visible) rides++; return b.act ? 0 : 'klaar'; });
  assert.ok(low < 0.12 && rides > 5, `donker ${low.toFixed(2)}, merrie ${rides}`);
  play(g, 3, undefined, () => { calm(); hardy(g); });
  assert.ok(D.dim === 1 && !k.dark && !b.hide && !(b.immune > g.t) && k.list.every((q) => q.lit) && !k.blanket.visible && !k.mare.group.visible);
});

// ---------- Krachten van gear ----------
test('elke bijzondere vondst uit de wolken doet wat erop staat', () => {
  const tough = (g, x, z) => { const m = foe(g, 'merrie', x, z); m.hp = m.maxHp = 1e12; m.speed = 0; m.cd.atk = m.cd.alt = m.cd.move = 1e9; return m; };
  // De Rammelaar: elke vijfde treffer is een donderklap om je heen
  let g = field('krijger', 'rammelaar');
  assert.ok(g.d.powers.has('rattle'));
  const a = tough(g, 2, 0), b = tough(g, 2, 3), full = b.hp;
  Object.assign(g.d, { fire: 0, ice: 0, poison: 0, shock: 0 }); // zonder toevallige extra's op de gear
  const hit = (n) => { for (let i = 0; i < n; i++) hurtMob(g, a, 10, { kind: 'melee' }); play(g, 0.3, undefined, () => { hardy(g); quiet(g, [a, b]); }); };
  hit(4);
  assert.equal(b.hp, full, 'vier keer: nog niets');
  hit(1);
  assert.ok(b.hp < full && has(g, a, 'stun'), 'de vijfde keer dondert het');
  // De Slaapmuts: bijna dood, en iedereen valt in slaap
  g = field('krijger', 'slaapmuts');
  const c = tough(g, 3, 0);
  g.me.hp = g.d.maxHp * 0.3;
  play(g, 1, undefined, () => { quiet(g, [c]); g.me.inv = 1e9; g.me.hp = g.d.maxHp * 0.3; });
  assert.ok(has(g, c, 'stun'), 'slaap lekker');
  // De Wolkenlopers: over de rand gewoon even door
  g = ashoreAt(-16, 146, 'krijger', 'wolkenlopers');
  let t = 0;
  const e = rim(g.world.terrain, I.haven, [-60, 146], 1.2), y = g.world.floor(e.x, e.z, 20);
  g.put(e.x, e.z);
  play(g, 6, () => ({ mx: -1, yaw: PI / 2 }), () => { quiet(g); g.me.inv = 1e9; if (g.world.floor(g.me.x, g.me.z, g.me.y + 0.5) < y - 3 && abs(g.me.y - y) < 0.2) t += DT; return g.p.tally.sneezes ? 'klaar' : 0; });
  assert.ok(t > 1 && t < 1.8, `${t.toFixed(1)} tellen over de wolken`);
  flown(g);
  away(g);
  // De Paraplu: af en toe wordt een klap helemaal opgevangen
  g = field('krijger', 'paraplu');
  const m = tough(g, 2, 0), blow = () => { g.me.inv = 0; g.d.dodgeChance = 0; g.me.hp = g.d.maxHp; return hurtPlayer(g, 50, LEVEL, { from: m, kind: 'melee' }); };
  assert.equal(blow(), 'ontweken');
  assert.notEqual(blow(), 'ontweken', 'daarna moet hij weer drogen');
  play(g, 12.5, undefined, () => { quiet(g, [m]); g.me.inv = 1e9; });
  assert.equal(blow(), 'ontweken');
  // Alles van de herder: een wolkje dat met je meedrijft en af en toe inslaat
  g = field('krijger', 'herder');
  assert.ok(g.d.powers.has('flock'));
  const s = tough(g, 6, 0), was = s.hp;
  play(g, 6, undefined, () => { hardy(g); quiet(g, [s]); });
  assert.ok(s.hp < was, 'het wolkje slaat in');
});
