import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import * as Q from '../src/game/quests.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { Dungeon } from '../src/world/dungeon.js';
import { Game } from '../src/game/game.js';
import { RIDDLES, makeRiddle, nextRiddle } from '../src/game/riddles.js';
import { hidden } from '../src/game/secrets.js';
import { ZONES, STORY, WORLD } from '../src/data/zones.js';
import { PAGES } from '../src/data/pages.js';
import { QUESTS } from '../src/data/quests.js';
import { mulberry } from '../src/core/util.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
const quiet = new Proxy({}, { get: () => () => {} }), KINDS = Object.keys(RIDDLES);
const start = (cls, level = 1) => { const p = R.newPlayer(cls); while (p.level < level) R.addXp(p, 400); return new Game({ stage, player: p, ui: quiet, world }); };
const play = (g, seconds, input = () => ({})) => { for (let t = 0; t < seconds; t += 1 / 30) g.update(1 / 30, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...input(t) }); };
const empty = (g) => { for (const m of g.mobs) m.gone = true; g.mobs.length = 0; };
const face = (g, o) => { g.me.yaw = Math.atan2(o.x - g.me.x, o.z - g.me.z) + Math.PI; };
/** Welke schalen je moet aanraken om alles te laten branden. */
const burn = (lit) => { const n = lit.length; for (let m = 0; m < 1 << n; m++) { const l = [...lit], list = []; for (let a = 0; a < n; a++) if ((m >> a) & 1) { list.push(a); for (const k of [a, (a + 1) % n, (a + n - 1) % n]) l[k] = !l[k]; } if (l.every(Boolean)) return list; } return null; };

test('elk raadsel is op te lossen, op elke moeilijkheid', () => {
  for (const kind of KINDS) for (let rank = 0; rank < 7; rank++) for (let seed = 1; seed <= 60; seed++) {
    const r = makeRiddle(kind, rank, mulberry(seed * 977 + rank)), at = `${kind} ${rank} ${seed}`;
    let last;
    assert.ok(!r.solved, at);
    if (kind === 'lied') for (let q = 0; q < 3; q++) { r.listen(); r.ready(); for (const n of [...r.song]) last = r.press(n); }
    if (kind === 'licht') for (const m of r.mirrors) if (!r.solved && m.want !== null && m.want !== m.s) last = r.press(r.mirrors.indexOf(m));
    if (kind === 'vuur') for (const i of burn(r.lit)) last = r.press(i);
    if (kind === 'tegels') r.tiles.forEach(([c, y], i) => { if (i) assert.equal(Math.abs(c - r.tiles[i - 1][0]) + Math.abs(y - r.tiles[i - 1][1]), 1, `${at} springt`); last = r.step(i); });
    if (kind === 'pad') { assert.ok(r.path[0] < r.cols && r.path.at(-1) >= r.cols * (r.rows - 1)); for (const k of r.path) last = r.step(k); }
    assert.ok(r.solved && last === 'klaar', at);
  }
});

test('fouten in een raadsel zetten je terug, maar maken het nooit onmogelijk', () => {
  const rng = mulberry(5), song = makeRiddle('lied', 3, rng), steps = makeRiddle('tegels', 3, rng), trail = makeRiddle('pad', 3, rng);
  assert.equal(song.press(0), null, 'eerst luisteren');
  song.listen(); song.ready();
  assert.equal(song.press((song.notes[0] + 1) % 4), 'fout');
  song.listen(); song.ready();
  for (const n of [...song.song]) assert.notEqual(song.press(n), 'fout');
  assert.equal(steps.step(1), null, 'eerst op de ster');
  for (const k of [0, 1, 2]) assert.equal(steps.step(k), 'goed');
  assert.equal(steps.step(1), 'fout');
  assert.equal(steps.lit.size, 0);
  assert.equal(steps.step(0), 'goed');
  assert.equal(steps.step(-1), 'weg', 'eraf stappen begint opnieuw');
  steps.step(0); steps.step(1);
  assert.equal(steps.step(0), 'fout');
  assert.equal(steps.step(1), 'goed', 'terug op de ster sta je meteen weer klaar');
  trail.step(trail.path[0]);
  assert.equal(trail.step(trail.tiles.findIndex((_, i) => !trail.path.includes(i))), 'fout');
  assert.equal(trail.lit.size, 0);
});

test('geheime kamers zijn dicht tot je de muur breekt, en alles in de raadselkamers is bereikbaar', () => {
  const q = 0.5;
  for (const [n, zone] of WORLD.entries()) for (let seed = 1; seed <= 5; seed++) {
    const D = new Dungeon({ scene: stage.scene, lights: stage.lights, particles: stage.particles, def: ZONES[zone].dungeon, seed: seed * 7919 + n, zone, riddle: KINDS[(n + seed) % 5], rank: Math.min(6, n), secrets: 1, page: true }), W = D.map.w * 6 + 40, x0 = D.X(0) - 5, z0 = D.Z(0) - 5, id = (x, z) => Math.round((z - z0) / q) * W + Math.round((x - x0) / q);
    D.setGate(true);
    const flood = () => { const queue = [id(D.start.x, D.start.z)], seen = new Map([[queue[0], true]]); for (const a of queue) for (const d of [1, -1, W, -W]) { const k = a + d; if (seen.has(k)) continue; const x = (k % W) * q + x0, z = Math.floor(k / W) * q + z0, ok = D.open(x, z) && D.space.free(x, z, 0.36, 0); seen.set(k, ok); if (ok) queue.push(k); } return (o, r) => { for (let a = -r; a <= r; a += q) for (let b = -r; b <= r; b += q) if (Math.hypot(a, b) <= r && seen.get(id(o.x + a, o.z + b))) return true; return false; }; };
    const wall = D.breakables.find((b) => b.type === 'muur'), secret = [D.interact.find((o) => o.hidden), D.interact.find((o) => o.kind === 'blad')], at = `${zone} ${seed} ${D.riddle.kind}`;
    let near = flood();
    assert.ok(wall && secret.every(Boolean), at);
    assert.ok(secret.every((o) => !near(o, 2.2)) && near(wall, 1.6), `${at}: de muur is dicht en je kunt erbij`);
    for (const o of [...D.spawns, ...D.interact, D.boss]) if (!secret.includes(o)) assert.ok(near(o, 2), `${at}: ${o.kind || 'vijand'} ${o.label || ''}`);
    for (const t of D.riddle.tiles || []) assert.ok(D.space.free(t.x, t.z, 0.4, 0), `${at}: tegel`);
    assert.deepEqual([D.crack(wall), D.crack(wall), D.crack(wall)], [false, false, true]);
    near = flood();
    assert.ok(secret.every((o) => near(o, 2)), `${at}: open na drie klappen`);
    D.remove();
  }
});

test('elk raadsel in het spel zelf: de kist blijft dicht tot het klaar is', () => {
  const g = start('krijger', 12), { p, me } = g;
  for (const [n, kind] of KINDS.entries()) {
    g.buildDungeon(STORY[n], ZONES[STORY[n]].dungeon, { riddle: kind });
    empty(g);
    const D = g.dungeon, q = D.riddle, L = q.logic, things = D.interact.filter((o) => o.kind === 'raadsel'), go = (u, v, o) => { const a = q.P(u, v); g.put(a.x, a.z, 0); if (o) face(g, o); };
    /** Echt lopen, dus ook over de randen tussen twee tegels. */
    const walk = (u, v) => { const a = q.P(u, v); for (let t = 0; t < 90 && Math.hypot(a.x - me.x, a.z - me.z) > 0.15; t++) { const D = Math.hypot(a.x - me.x, a.z - me.z), k = Math.min(1, D * 3); g.update(1 / 30, { mx: (a.x - me.x) / D * k, mz: (a.z - me.z) / D * k, yaw: 0, pitch: 0, skill: -1 }); } assert.ok(Math.hypot(a.x - me.x, a.z - me.z) < 0.3, `${kind}: kan niet naar de volgende tegel lopen`); };
    /** Loopt naar een ding toe, van het midden van de kamer of van voren, en raakt het aan. */
    const touch = (i) => { const o = things.find((t) => t.i === i), [u, v] = q.local(o); if (kind === 'vuur') go(u * 0.62, v * 0.62, o); else go(u * (kind === 'lied' ? 0.8 : 1), v - 1.3, o); play(g, 0.1); assert.equal(g.target, o, `${kind}: ${o.label}`); g.interact(); };
    go(0, 3.4, q.chest);
    play(g, 0.1);
    assert.equal(g.target, q.chest);
    g.interact();
    assert.ok(!q.chest.used && q.chest.locked, 'achter tralies');
    if (kind === 'lied') { touch(-1); for (let r = 0; r < 3; r++) { play(g, 1.6 + L.len * 0.7); assert.equal(L.phase, 'jij'); for (const note of [...L.song]) { touch(note); play(g, 0.1); } } }
    if (kind === 'licht') L.mirrors.forEach((m, i) => { if (!L.solved && m.want !== null && m.want !== m.s) touch(i); });
    if (kind === 'vuur') for (const i of burn(L.lit)) touch(i);
    if (kind === 'tegels') { go(q.tiles[0].u, q.tiles[0].v); play(g, 0.1); for (const t of q.tiles) walk(t.u, t.v); }
    if (kind === 'pad') {
      const bad = q.tiles.findIndex((_, k) => !L.path.includes(k));
      me.inv = 0;
      go(q.tiles[bad].u, q.tiles[bad].v);
      play(g, 0.1);
      assert.ok(me.hp < g.d.maxHp && !me.dead, 'een foute tegel prikt');
      for (let t = 0; t < 12; t++) { me.inv = 0; play(g, 1); }
      assert.ok(!me.dead, 'maar je gaat er niet van dood');
      const first = q.tiles[L.path[0]];
      go(first.u, first.v - 1.4);
      play(g, 0.1);
      for (const [n, k] of L.path.entries()) { walk(q.tiles[k].u, q.tiles[k].v); assert.equal(L.lit.size, n + 1, 'elke goede stap blijft branden'); }
    }
    play(g, 3);
    assert.ok(q.done && !q.chest.locked && q.bars.position.y < -2, kind);
    go(0, 3.6, q.chest);
    play(g, 0.1);
    g.interact();
    assert.ok(q.chest.used);
    assert.equal(p.riddles[kind], 1);
    g.closeDungeon();
  }
  assert.equal(p.tally.riddles, 5);
  assert.ok(!Object.values(p.riddles).some((n) => n !== 1));
  p.riddles.pad = 0;
  assert.equal(nextRiddle(p), 'pad', 'wat je het minst gezien hebt komt eerst');
});

test('drie klappen, een geheime kamer, een bladzijde en de opdrachten die erbij horen', () => {
  const g = start('krijger', 12), { p } = g;
  assert.equal(Q.questState(p, 'g4'), 'locked');
  p.quests.done.push('s_olle');
  Q.accept(g, 'g1');
  Q.accept(g, 'g2');
  for (const [n, zone] of STORY.entries()) {
    g.buildDungeon(zone, ZONES[zone].dungeon, {});
    empty(g);
    const D = g.dungeon, w = D.breakables.find((b) => b.type === 'muur'), page = D.interact.find((o) => o.kind === 'blad');
    g.put(w.x + w.nx * 1.5, w.z + w.nz * 1.5, 0);
    face(g, w);
    play(g, 5, () => ({ attack: true, yaw: g.me.yaw }));
    assert.ok(w.room.found && !D.breakables.includes(w), zone);
    assert.equal(p.tally.secrets, n + 1);
    g.put(page.x + w.nx * 1.2, page.z + w.nz * 1.2, 0);
    face(g, page);
    play(g, 0.1);
    assert.equal(g.target, page);
    g.interact();
    assert.deepEqual(p.pages, STORY.slice(0, n + 1));
    g.closeDungeon();
    if (!n) { assert.equal(Q.questState(p, 'g4'), 'open'); Q.accept(g, 'g4'); assert.ok(Q.isReady(p, 'g1') && Q.finish(g, 'g1')); assert.equal(Q.questGoal(g, 'g4').label, ZONES.bos.dungeon.name); }
  }
  assert.deepEqual(Object.keys(PAGES), STORY);
  const level = p.level, r = Q.finish(g, 'g4');
  assert.ok(level >= 12 && r.item.ilvl === level && r.item.rarity === 'legendarisch' && r.gold > 20 * 100, 'de beloning groeit mee met je level');
  g.buildDungeon('weide', ZONES.weide.dungeon, {});
  assert.ok(!g.dungeon.interact.some((o) => o.kind === 'blad'), 'een bladzijde ligt er maar een keer');
  g.closeDungeon();
  assert.ok(QUESTS.g4.goals[0].n === STORY.length);
});

test('in de Afgrond zit soms iets verstopt, in gewone kerkers altijd', () => {
  const p = R.newPlayer('jager'), n = { riddle: 0, secrets: 0 };
  for (let i = 1; i <= 400; i++) { const h = hidden(p, 'bos', { abyss: 1 + (i % 30) }); n.riddle += !!h.riddle; n.secrets += h.secrets; assert.ok(!h.page && h.rank >= 0 && h.rank < 7); }
  assert.ok(n.riddle > 90 && n.riddle < 200 && n.secrets > 100 && n.secrets < 230, JSON.stringify(n));
  for (const zone of STORY) for (const hard of [0, 2]) { const h = hidden(p, zone, { hard }); assert.ok(h.riddle && h.secrets === 1 && h.page && h.rank <= 6); }
  const g = start('jager', 25);
  for (let f = 1; f < 14; f++) { g.buildFloor(f); play(g, 0.2); assert.ok(g.mobs.length > 5); g.closeDungeon(); }
});
