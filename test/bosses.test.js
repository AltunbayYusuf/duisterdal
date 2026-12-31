// Eindbazen: drie fases, wachters, en een kamer die meevecht en altijd eerst waarschuwt.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { ZONES, WORLD } from '../src/data/zones.js';
import { find } from '../src/isles/fights.js';
import { GIANTS } from '../src/data/mobs.js';
import { ROOMS } from '../src/game/bossroom.js';
import { hurtMob } from '../src/game/combat.js';
import { Game } from '../src/game/game.js';
import { makeMob } from '../src/game/mobs.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const roomOf = (kind) => ROOMS[kind] || find('ROOMS', kind);
const heard = [], ui = new Proxy({}, { get: (_, k) => (...a) => { if (k === 'msg') heard.push(a[0]); if (k === 'dead') heard.push(`dood door ${a[0]}`); } });
const play = (g, seconds, input = () => ({}), after = () => {}) => { for (let t = 0; t < seconds; t += 1 / 30) { g.update(1 / 30, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...input(t) }); if (after(t)) return true; } };
/** Een held tegenover de baas van dit gebied, met de deur open en zonder de rest van de kerker. */
function meet(zone, level = ZONES[zone].dungeon.bossLevel, tough = true) {
  const p = R.newPlayer('krijger');
  while (p.level < level) R.addXp(p, 5000);
  const g = new Game({ stage, player: p, ui, world });
  g.buildDungeon(zone, ZONES[zone].dungeon, {});
  const b = g.mobs.find((m) => m.boss);
  for (const m of [...g.mobs]) if (m !== b) { m.dead = true; m.deadT = 9; }
  g.key = true;
  g.dungeon.opened = true;
  g.dungeon.setGate(false);
  const [dx, dz] = [[0, -6], [0, 6], [6, 0], [-6, 0]].find(([x, z]) => g.dungeon.open(b.x + x, b.z + z));
  g.put(b.x + dx, b.z + dz, 0);
  play(g, 0.4, undefined, () => { g.me.inv = 1e9; });
  if (!b.awake) g.bossWakes(b);
  b.awake = true;
  heard.length = 0;
  g.me.inv = 0;
  return { g, b, p, safe: () => { if (tough) g.me.inv = g.t + 9; } };
}
const hit = (g, b, to) => { b.immune = 0; hurtMob(g, b, b.hp - b.maxHp * to, { kind: 'dot', type: 'phys' }); };

test('elke eindbaas heeft fases met wachters, en geen klap slaat er een over', () => {
  for (const zone of WORLD) {
    const { g, b, safe } = meet(zone), guards = () => g.mobs.filter((m) => m.owner === b && !m.dead).length;
    assert.ok(roomOf(b.kind), zone);
    assert.equal(b.phase, 1);
    safe();
    b.act = null; b.cd.special = 99;
    hit(g, b, 0.05);
    assert.equal(b.phase, 2, `${zone}: na een reuzenklap hoort fase 2 te komen`);
    assert.ok(b.hp > b.maxHp * 0.55 && !b.dead && b.phases >= 3, `${zone}: ${b.hp} van ${b.maxHp}`);
    assert.ok(guards() >= 1, `${zone}: geen wachters`);
    const n = guards();
    hit(g, b, 0.02);
    assert.equal(b.phase, 3);
    assert.ok(b.hp > b.maxHp * 0.25 && guards() > n);
    while (b.phase < b.phases) { const was = b.phase; hit(g, b, 0.001); assert.ok(b.phase === was + 1 && !b.kneel, `${zone}: fase ${was + 1}`); }
    hit(g, b, -1);
    assert.ok(b.kneel && !b.dead && !guards(), `${zone}: bijna verslagen hoort hij om genade te smeken`);
    play(g, 2.3, undefined, safe);
    hurtMob(g, b, 1, { kind: 'melee' });
    assert.ok(b.dead, `${zone}: de laatste klap hoort raak te zijn`);
    g.closeDungeon();
  }
});

test('de kamer vecht mee vanaf fase 2, en waarschuwt altijd eerst', () => {
  for (const zone of WORLD) {
    const { g, b, safe } = meet(zone), D = g.dungeon;
    b.cd.special = b.cd.atk = b.cd.shot = 1e9; // alleen de kamer
    b.speed = 0;
    play(g, 6, undefined, () => { safe(); b.cd.special = 1e9; b.cd.atk = 1e9; });
    assert.equal(g.dangers.length, 0, `${zone}: in de eerste fase doet de kamer niets`);
    hit(g, b, 0.6);
    for (const m of g.mobs) if (m !== b) { m.dead = true; m.deadT = 9; }
    const seen = new Map();
    let pools = 0;
    play(g, 24, (t) => ({ mx: Math.sin(t), mz: Math.cos(t) }), () => {
      safe(); b.cd.special = b.cd.atk = b.cd.shot = 1e9;
      for (const m of g.mobs) if (m !== b) { m.dead = true; m.deadT = 9; }
      for (const e of g.dangers) if (!seen.has(e)) seen.set(e, { wait: e.time - e.t, dmg: e.dmg, name: e.name, x: e.x, z: e.z, shape: e.shape });
      for (const e of g.pools) { pools++; if (e.kind === 'gif' || e.kind === 'vuur') assert.ok(e.dps > 0 && e.level === b.level && e.name, `${zone}: een plas zonder schade of naam`); }
      assert.ok(Number.isFinite(g.me.hp), zone);
    });
    assert.ok(seen.size >= 4, `${zone}: de kamer deed maar ${seen.size} dingen in 24 tellen`);
    for (const e of seen.values()) {
      assert.ok(e.wait > 0.85, `${zone}: maar ${e.wait.toFixed(2)} tel om weg te stappen`);
      const sign = e.name === 'een stuifzwam'; // de kring zelf doet niets: de klap komt van de zwam (test/zwam.test.js)
      assert.ok(e.name && (sign ? !e.dmg : e.dmg > 0) && e.dmg < b.dmg * 1.2, `${zone}: ${e.name} ${e.dmg}`);
      if (e.shape === 'circle') assert.ok(D.open(e.x, e.z), `${zone}: een vlek in de muur`);
    }
    assert.equal(heard.filter((x) => x === roomOf(b.kind).say).length, 1, `${zone}: de waarschuwing komt één keer`);
    g.closeDungeon();
  }
});

test('sterf je, dan begint de baas opnieuw en weet je waaraan het lag', () => {
  for (const zone of WORLD) {
    const { g, b, p } = meet(zone, 1, false);
    p.level = 1; // zonder gear en ver onder zijn level
    g.changed?.();
    hit(g, b, 0.6);
    const died = play(g, 40, undefined, () => g.me.dead);
    assert.ok(died, `${zone}: een held van level 1 hoort dit niet te overleven`);
    assert.ok(heard.some((x) => /^dood door ./.test(x) && x !== 'dood door undefined'), `${zone}: ${heard.at(-1)}`);
    play(g, 6);
    assert.ok(!g.me.dead && b.phase === 1 && !b.awake && b.hp === b.maxHp, `${zone}: fase ${b.phase}, ${b.hp}/${b.maxHp}`);
    g.closeDungeon();
  }
});

test('een reus in het wild heeft twee fases en roept geen wachters', () => {
  const p = R.newPlayer('krijger');
  while (p.level < 30) R.addXp(p, 5000);
  const g = new Game({ stage, player: p, ui, world });
  g.put(0, 74, 0);
  for (const kind of Object.keys(GIANTS)) {
    const m = makeMob(g, kind, 5, 84, { giant: true, boss: true, level: 20, awake: true }), n = g.mobs.length;
    hit(g, m, 0.45);
    assert.deepEqual([m.phase, !!m.dead, g.mobs.length], [2, false, n], kind);
    hit(g, m, -1);
    assert.ok(m.dead, kind);
  }
});
