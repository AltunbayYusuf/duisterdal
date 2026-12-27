// De Stormkust: de aanvallen van Kapitein Zoutklauw, de bliksem, het lied van de sirenen en de krachten van de gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { SPECIALS, TRICKS, strike } from '../src/isles/storm_fight.js';
import { storm } from '../src/isles/storm.js';
import { ZONES } from '../src/data/zones.js';
import { SET_TYPES } from '../src/data/items.js';
import { hurtMob } from '../src/game/combat.js';
import { Game } from '../src/game/game.js';
import { makeMob, removeMob } from '../src/game/mobs.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { angleTo, dist } from '../src/core/util.js';

const DT = 1 / 30, LIFE = 1e9, stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), ui = new Proxy({}, { get: () => () => {} });
const start = (cls = 'krijger', gear = null) => {
  const p = R.newPlayer(cls);
  while (p.level < 42) R.addXp(p, 5000);
  p.tips = new Proxy({}, { get: () => 1, set: () => true });
  if (storm.uniques[gear]) p.gear[storm.uniques[gear].type] = R.makeItem(42, 'legendarisch', { unique: gear });
  if (storm.sets[gear]) for (const type of SET_TYPES) p.gear[type] = R.makeItem(42, 'episch', { set: gear, type });
  const g = new Game({ stage, player: p, ui, world });
  g.put(0, 74);
  g.weather = { kind: 'helder', left: 1e9 };
  return g;
};
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
const play = (g, seconds, inp = () => ({}), each = () => {}) => { const end = g.t + seconds; for (let i = 0; i < seconds * 90 && g.t < end; i++) { each(); step(g, inp()); if (each.done?.()) return true; } };
const hardy = (g) => { g.d.maxHp = g.me.hp = LIFE; g.me.inv = 0; };
function meet() {
  const g = start();
  g.buildDungeon('storm', ZONES.storm.dungeon, {});
  const b = g.mobs.find((m) => m.boss), k = g.dungeon.trick;
  for (const m of [...g.mobs]) if (m !== b) removeMob(g, m);
  g.key = g.dungeon.opened = true;
  g.dungeon.setGate(true);
  g.put(...Object.values(k.P(0, -6.5)));
  play(g, 0.5, undefined, () => hardy(g));
  assert.ok(b.awake && k.kind === 'kanon');
  const calm = () => { b.cd.special = b.cd.atk = b.cd.shot = b.cd.room = 1e9; b.speed = 0; for (const m of [...g.mobs]) if (m !== b) removeMob(g, m); };
  b.act = null; b.atk = null;
  g.dangers.length = 0;
  return { g, b, k, calm };
}

test('het anker van Zoutklauw trekt je mee als je blijft staan, en zit vast als je opzij stapt', () => {
  let { g, b, k, calm } = meet();
  // Stilstaan op negen meter
  Object.assign(b, k.P(0, 5));
  g.put(...Object.values(k.P(0, -4)));
  hardy(g);
  const far = dist(b, g.me);
  SPECIALS.haak(g, b);
  let near = far, hurt = 0;
  play(g, 4.4, undefined, () => { calm(); near = Math.min(near, dist(b, g.me)); hurt = Math.max(hurt, LIFE - g.me.hp); });
  assert.ok(near < far - 4 && hurt > b.dmg * 0.4, `van ${far.toFixed(1)} naar ${near.toFixed(1)} meter, schade ${hurt.toFixed(0)}`);
  g.closeDungeon();
  // Opzij stappen zodra de streep er is
  ({ g, b, k, calm } = meet());
  Object.assign(b, k.P(0, 5));
  g.put(...Object.values(k.P(0, -4)));
  SPECIALS.haak(g, b);
  const side = angleTo(b, g.me) + Math.PI / 2;
  let stuck = 0, moved = 0;
  hardy(g);
  play(g, 3.4, () => ((moved += DT) < 1.1 ? { mx: Math.sin(side), mz: Math.cos(side) } : {}), () => { calm(); if (b.act) stuck += DT; });
  assert.ok(g.me.hp === LIFE && stuck > 2, `schade ${LIFE - g.me.hp}, vast ${stuck.toFixed(1)}`);
  g.closeDungeon();
});

test('een vloedgolf raakt je, behalve in de baan die droog blijft, en daarna is de kamer weer leeg', () => {
  for (const safe of [true, false]) for (let round = 0; round < 6; round++) {
    const { g, b, k, calm } = meet();
    Object.assign(b, k.P(0, 0));
    b.phase = 2;
    g.put(...Object.values(k.P(3, -8)));
    SPECIALS.golf(g, b);
    hardy(g);
    let hurt = 0;
    play(g, 7.5, () => {
      const f = k.floods[0];
      if (!f || !safe) return {};
      const [u, v] = k.local(g.me), side = u * f.w[0] + v * f.w[1], to = Math.sign(f.gap - side);
      if (Math.abs(f.gap - side) < 0.6) return {};
      const at = k.P(u + f.w[0] * to, v + f.w[1] * to), a = angleTo(g.me, at);
      return { mx: Math.sin(a), mz: Math.cos(a) };
    }, () => { calm(); hurt = Math.max(hurt, LIFE - g.me.hp); });
    assert.ok(safe ? hurt === 0 : hurt > 0, `${safe ? 'in de droge baan' : 'in het water'}: ${hurt}`);
    assert.equal(k.floods.length, 0);
    g.closeDungeon();
  }
});

test('een scheepskanon raakt hem alleen als hij voor de loop staat, en jou ook', () => {
  const { g, b, k, calm } = meet(), q = k.list[0];
  Object.assign(b, k.P(4, 7));
  g.put(...Object.values(k.P(-7, -4)));
  TRICKS.kanon.use(k, g, q);
  play(g, 2.6, undefined, () => { calm(); hardy(g); });
  assert.ok(!b.tricks && b.hp === b.maxHp && !k.ready({ i: 0 }), 'mis, en eerst weer laden');
  play(g, 9.5, undefined, () => { calm(); hardy(g); });
  assert.ok(k.ready({ i: 0 }));
  // Zelf in de baan staan doet pijn
  g.put(...Object.values(k.P(0, 0)));
  Object.assign(b, k.P(4, 7));
  hardy(g);
  TRICKS.kanon.use(k, g, q);
  play(g, 2.6, undefined, calm);
  assert.ok(g.me.hp < LIFE);
  g.closeDungeon();
});

test('de bliksem slaat in waar de grond oplicht, bij jou en bij je vijanden', () => {
  const g = start(), { me } = g, m = makeMob(g, 'piraat', me.x + 1.5, me.z, { level: 34 });
  m.st.stun = { until: 1e9 };
  g.safe = false;
  hardy(g);
  strike(g, me.x, me.z);
  play(g, 1, undefined, () => { me.hp = LIFE; });
  assert.ok(m.hp === m.maxHp, 'eerst een waarschuwing');
  play(g, 0.7);
  assert.ok(me.hp < LIFE && m.hp < m.maxHp * 0.65 && m.hp > 0);
  // Weglopen helpt
  for (const e of [...g.mobs]) removeMob(g, e);
  hardy(g);
  strike(g, me.x, me.z);
  play(g, 1.8, () => ({ mx: 1 }));
  assert.equal(me.hp, LIFE);
});

test('een sirene zingt je naar zich toe, tot je haar raakt', () => {
  const g = start(), { me } = g, m = makeMob(g, 'sirene', me.x + 12, me.z, { level: 34, awake: true });
  let least = 99, sang = 0;
  play(g, 14, undefined, () => { hardy(g); if (m.act?.kind === 'zing' || m.sing || m.act) { sang++; least = Math.min(least, dist(m, me)); } });
  assert.ok(sang > 5 && least < 10.5, `${sang} ${least}`);
});

test('elk uniek voorwerp van de Stormkust doet wat er staat', () => {
  const by = Object.fromEntries([...Object.entries(storm.uniques).map(([k, u]) => [u.power, k]), ...Object.entries(storm.sets).flatMap(([k, o]) => Object.values(o.bonus).filter((b) => b.power).map((b) => [b.power, k]))]), foe = (g, x = 3, z = 0, o = {}) => { const m = makeMob(g, 'piraat', g.me.x + x, g.me.z + z, { level: 40, awake: true, ...o }); m.maxHp = m.hp = LIFE; m.st.stun = { until: 1e9 }; return m; };
  assert.deepEqual(Object.keys(by).sort(), ['anchor', 'calm', 'cannon', 'crew', 'tempest']);
  let g = start('magier', by.tempest), m = foe(g);
  g.safe = false;
  play(g, 2, undefined, () => { hardy(g); g.safe = false; });
  assert.ok(m.hp < m.maxHp, 'storm: de bliksem slaat vanzelf in');
  g = start('krijger', by.anchor); m = foe(g, 7);
  const near = foe(g, 1.4), was = dist(m, g.me);
  for (let i = 0; i < 4; i++) hurtMob(g, near, 100, { kind: 'melee' });
  play(g, 0.8, undefined, () => hardy(g));
  assert.ok(dist(m, g.me) < was - 2, `anker: van ${was.toFixed(1)} naar ${dist(m, g.me).toFixed(1)}`);
  g = start('jager', by.cannon); foe(g, 0, -9);
  let bombs = 0;
  const seen = new Set();
  play(g, 9, () => ({ attack: true, yaw: 0 }), () => { hardy(g); for (const s of g.shots) if (!seen.has(s)) { seen.add(s); if (s.kind === 'bomb') bombs++; } });
  assert.ok(bombs >= 1 && seen.size >= bombs * 2.4, `${bombs} van ${seen.size}`);
  g = start('krijger', by.calm); m = foe(g, 1.6);
  const hit = () => { let n = 0; for (let i = 0; i < 60; i++) n += hurtMob(g, m, 1000, { kind: 'melee', crit: false }); return n; };
  g.me.still = 0;
  const plain = hit();
  play(g, 1.6, undefined, () => hardy(g));
  assert.ok(hit() > plain * 1.1, 'kalm: stilstaan maakt je sterker');
  g = start('krijger', by.crew);
  for (let i = 0; i < 60 && !g.allies.some((a) => a.crew); i++) { m = makeMob(g, 'piraat', g.me.x + 3, g.me.z, { level: 40, awake: true }); hurtMob(g, m, 1e9, { kind: 'dot' }); }
  assert.ok(g.allies.some((a) => a.crew), 'bemanning: een dode piraat staat aan jouw kant op');
  play(g, 9, undefined, () => hardy(g));
  assert.ok(!g.allies.some((a) => a.crew), 'en gaat na een tijdje weer weg');
});
