// Meesterschap: acht richtingen voor vaardigheidspunten, met op rang 10 een meesterkracht die echt iets doet.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { MASTERY, MASTER_AT, MASTER_MAX } from '../src/data/mastery.js';
import { MILES, MILESTONES } from '../src/data/items.js';
import { CLASSES, MAX_RANK } from '../src/data/classes.js';
import { POWERS } from '../src/game/mastery.js';
import { useSkill } from '../src/game/abilities.js';
import { hurtMob, hurtPlayer } from '../src/game/combat.js';
import { Game } from '../src/game/game.js';
import { makeMob } from '../src/game/mobs.js';
import { chestLoot } from '../src/game/loot.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';
import { short } from '../src/core/util.js';

const DT = 1 / 30, stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), ui = new Proxy({}, { get: () => () => {} });
const hero = (level, cls = 'krijger', master = {}) => { const p = R.newPlayer(cls); while (p.level < level) R.addXp(p, 5000); p.master = master; p.tips = new Proxy({}, { get: () => 1, set: () => true }); return p; };
const start = (id, cls) => { const g = new Game({ stage, player: hero(40, cls, id ? { [id]: MASTER_MAX } : {}), ui, world }); g.put(0, 74); g.safe = false; return g; };
const step = (g, inp = {}) => g.update(DT, { mx: 0, mz: 0, yaw: g.me.yaw, pitch: 0, skill: -1, ...inp });
const foe = (g, o = {}) => { const m = makeMob(g, 'goblin', g.me.x, g.me.z - 1.8, { level: 40, awake: true, ...o }); m.maxHp = m.hp = 1e9; m.speed = 0; m.dmg = 100; m.cd.atk = 1e9; return m; };
const average = (n, f) => { let sum = 0; for (let i = 0; i < n; i++) sum += f(i); return sum / n; };

test('meesterschap gaat open op level 25, kost vaardigheidspunten en komt terug bij opnieuw verdelen', () => {
  const p = hero(MASTER_AT - 1);
  assert.ok(p.skillPoints > 0 && Object.keys(MASTERY).every((id) => !R.canRank(p, id)));
  while (p.level < 60) R.addXp(p, 5000);
  const all = p.skillPoints, ids = Object.keys(MASTERY);
  assert.equal(ids.length, 8);
  // Alle vaardigheden en talenten samen kunnen niet al je punten op: er blijft genoeg over om te kiezen
  const c = CLASSES[p.cls], room = c.skills.length * (MAX_RANK - 1) + c.passives.length * MAX_RANK;
  assert.ok(R.MAX_LEVEL - 1 > room + 3 * MASTER_MAX && R.MAX_LEVEL - 1 < room + ids.length * MASTER_MAX, `${room} plekken voor ${R.MAX_LEVEL - 1} punten`);
  for (const id of ids) {
    const before = R.derive(p);
    assert.ok(R.rankSkill(p, id));
    const after = R.derive(p);
    for (const [k, v] of Object.entries(MASTERY[id].per)) assert.ok(Math.abs(after[k] - before[k] - (k === 'crit' ? v / 100 : v)) < 1e-9, `${id}: ${k}`);
    assert.ok(!after.powers.has(`m_${id}`) && MASTERY[id].text && MASTERY[id].top && POWERS[`m_${id}`], id);
  }
  while (R.rankSkill(p, 'hand'));
  assert.ok(R.masterRank(p, 'hand') === MASTER_MAX && R.derive(p).powers.has('m_hand') && !R.canRank(p, 'hand'));
  assert.equal(p.skillPoints, all - 7 - MASTER_MAX);
  R.respec(p);
  assert.ok(p.skillPoints === all && !Object.keys(p.master).length && !R.derive(p).powers.size);
  // Een ouder spel weet nog niets van meesterschap
  const old = structuredClone({ ...hero(30), tips: {} });
  delete old.master;
  assert.ok(R.derive(old).maxHp > 0);
  const now = R.migrate(old);
  assert.deepEqual(now.master, {});
  assert.ok(R.rankSkill(now, 'hart'));
});

test('elke meesterkracht doet wat er staat', () => {
  // Zware hand: elke achtste klap dubbel
  let g = start('hand'), m = foe(g);
  const hits = Array.from({ length: 16 }, () => hurtMob(g, m, 1000, { kind: 'melee', crit: false })), plain = hits.filter((_, i) => i % 8 !== 7);
  assert.ok(hits[7] > 1.7 * Math.max(...plain) && hits[15] > 1.7 * Math.max(...plain), hits.join());
  // Scherp oog: een kritieke klap maakt je vaardigheden sneller klaar
  g = start('oog'); m = foe(g);
  g.cds.fill(8);
  hurtMob(g, m, 100, { kind: 'melee', crit: false });
  assert.equal(g.cds[0], 8);
  hurtMob(g, m, 100, { kind: 'melee', crit: true });
  hurtMob(g, m, 100, { kind: 'melee', crit: true });
  assert.deepEqual([g.cds[0], g.cds[3]], [7.75, 7.75]);
  // Vlugge voeten: sneller slaan na het wegduiken
  g = start('vlug');
  step(g, { mx: 1, dash: true });
  assert.ok(g.buff.haste?.v >= 0.2 && g.buff.haste.until > g.t + 2.5);
  // Heldere geest: ongeveer een op de acht keer meteen weer klaar, zonder mana
  g = start('geest', 'magier'); m = foe(g);
  const free = average(600, () => { g.cds.fill(0); g.me.mana = g.d.maxMana; assert.ok(useSkill(g, 1)); return +(g.cds[1] < 0.5 && g.me.mana === g.d.maxMana); });
  assert.ok(free > 0.07 && free < 0.19, `${free}`);
  // Groot hart: onder 35% komt er 30% bij, en daarna een tijdje niet
  g = start('hart');
  g.me.hp = g.d.maxHp * 0.3;
  for (let i = 0; i < 90; i++) { g.me.inv = 1e9; step(g); }
  assert.ok(g.me.hp > g.d.maxHp * 0.57, `${g.me.hp / g.d.maxHp}`);
  g.me.hp = g.d.maxHp * 0.3;
  for (let i = 0; i < 60; i++) { g.me.inv = 1e9; step(g); }
  assert.ok(g.me.hp < g.d.maxHp * 0.45);
  // IJzeren huid: wie je raakt, krijgt een tik terug
  g = start('huid'); m = foe(g);
  hurtPlayer(g, 10, 40, { from: m, kind: 'melee' });
  assert.ok(m.hp < m.maxHp && m.st.slow?.until > g.t);
  // Bazenjager: minder schade van elites, evenveel van gewone vijanden
  g = start('jacht');
  const other = start(null), took = (h, o) => average(300, () => { h.me.hp = h.d.maxHp; h.me.inv = 0; const e = { x: h.me.x, z: h.me.z - 1, level: 40, ...o }; hurtPlayer(h, 300, 40, { from: e, kind: 'shot' }); return h.d.maxHp - h.me.hp; });
  const k = took(g, { elite: ['x'] }) / took(other, { elite: ['x'] }), same = took(g, {}) / took(other, {});
  assert.ok(Math.abs(k - 0.92) < 0.03 && Math.abs(same - 1) < 0.03, `${k} ${same}`);
  // Neus voor schatten: in elke kist een voorwerp
  for (const [id, want] of [['neus', 40], [null, 0]]) {
    g = start(id);
    for (let i = 0; i < 40; i++) chestLoot(g, { x: g.me.x + 30, y: 0, z: g.me.z, zone: 'weide', level: 40 });
    for (let i = 0; i < 20; i++) { g.me.inv = 1e9; step(g); }
    const n = g.drops.filter((d) => d.type === 'item').length;
    assert.ok(want ? n === want : n > 14 && n < 37, `${id}: ${n}`);
    g.clearArea();
  }
});

test('mijlpalen lopen door tot 200 punten, en grote getallen blijven kort', () => {
  assert.ok(MILES.length === 7 && Object.values(MILESTONES).every((l) => l.length === MILES.length && l.every((m) => m.text && Object.keys(m.bonus).length)));
  // Met alle punten in één eigenschap haal je de laatste voor level 100, met punten verdeeld over twee niet
  const p = hero(R.MAX_LEVEL);
  p.stats.str = Math.round(p.points * 0.68);
  assert.ok(R.ownStat(p, 'str') >= 200 && CLASSES.krijger.base.str + p.points / 2 < 200);
  assert.deepEqual([950, 9500, 12345, 136933, 999700, 1240000, 25300000].map(short), ['950', '9.500', '12,3k', '137k', '1M', '1,24M', '25,3M']);
});
