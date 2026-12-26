import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import { MOBS, BOSSES, ZONES } from '../src/data.js';
import { dungeonMap } from '../src/dungeonmap.js';

/** Speler op een bepaald level met gewone gear van dat level en verdeelde punten. */
function typicalPlayer(level) {
  const p = R.newPlayer();
  p.level = level;
  const pts = (level - 1) * R.POINTS_PER_LEVEL;
  p.stats = { str: Math.round(pts * 0.45), vit: Math.round(pts * 0.35), agi: 0, def: Math.round(pts * 0.2) };
  if (level > 1) for (const s of Object.keys(p.gear)) p.gear[s] = R.makeItem(level, 'ongewoon', s, s === 'weapon' ? 'zwaard' : undefined, () => 0.5);
  return p;
}
const hitsToKill = (p, def, level) => {
  const d = R.derive(p);
  return R.mobStats(def, level).maxHp / (d.dmg * R.damageDealtFactor(level, p.level));
};
const hitsToDie = (p, def, level) => {
  const d = R.derive(p);
  return d.maxHp / R.incomingDamage(R.mobStats(def, level).dmg, level, p, d);
};

test('gevechten op eigen level zijn te doen in elke zone', () => {
  for (const z of Object.values(ZONES)) {
    for (const L of z.levels) {
      const p = typicalPlayer(L);
      for (const m of z.mobs) {
        const kill = hitsToKill(p, MOBS[m], L), die = hitsToDie(p, MOBS[m], L);
        assert.ok(kill > 1 && kill < 14, `${m} L${L}: ${kill.toFixed(1)} klappen om te doden`);
        assert.ok(die > 5 && die < 30, `${m} L${L}: ${die.toFixed(1)} klappen om te sterven`);
      }
    }
  }
});

test('een beginner sterft bijna meteen in de zware zones', () => {
  const p = R.newPlayer();
  assert.ok(hitsToDie(p, MOBS.spin, 6) < 4);
  assert.ok(hitsToDie(p, MOBS.schorpioen, 14) <= 1);
  assert.ok(hitsToDie(p, MOBS.duivel, 19) <= 1);
});

test('eindbazen zijn zwaar maar haalbaar', () => {
  for (const z of Object.values(ZONES)) {
    const { boss, bossLevel: L } = z.dungeon;
    const p = typicalPlayer(L - 1);
    const kill = hitsToKill(p, BOSSES[boss], L), die = hitsToDie(p, BOSSES[boss], L);
    assert.ok(kill > 20 && kill < 90, `${boss}: ${kill.toFixed(0)} klappen`);
    assert.ok(die > 4, `${boss}: dood in ${die.toFixed(1)}`);
  }
});

test('xp geeft levels en punten', () => {
  const p = R.newPlayer();
  assert.equal(R.addXp(p, R.xpNeeded(1) + R.xpNeeded(2) + 5), 2);
  assert.deepEqual([p.level, p.xp, p.points], [3, 5, 6]);
});

test('uitrusten wisselt met het oude item', () => {
  const p = R.newPlayer();
  const old = p.gear.weapon, axe = R.makeItem(5, 'zeldzaam', 'weapon', 'bijl'), helm = R.makeItem(5, 'gewoon', 'helm');
  p.bag.push(axe, helm);
  assert.ok(R.equip(p, axe.id));
  assert.ok(R.equip(p, helm.id));
  assert.equal(p.gear.weapon, axe);
  assert.deepEqual(p.bag, [old]);
});

test('upgraden maakt een item altijd sterker', () => {
  for (const slot of Object.keys(R.newPlayer().gear)) {
    const i = R.makeItem(6, 'zeldzaam', slot);
    const before = R.itemPower(i);
    i.plus = 3;
    assert.ok(R.itemPower(i) > before);
  }
});

test('elke kerkerkamer is bereikbaar vanaf de start', () => {
  for (let seed = 0; seed < 300; seed++) {
    const m = dungeonMap(seed);
    const start = m.rooms.find((r) => r.type === 'start');
    const seen = new Uint8Array(m.w * m.h);
    const stack = [start.y * m.w + start.x];
    while (stack.length) {
      const i = stack.pop();
      if (seen[i] || !m.open[i]) continue;
      seen[i] = 1;
      stack.push(i + 1, i - 1, i + m.w, i - m.w);
    }
    for (const r of m.rooms) assert.ok(seen[r.y * m.w + r.x], `seed ${seed} ${r.type}`);
    assert.equal(m.rooms.filter((r) => r.type === 'boss').length, 1);
    for (let x = 0; x < m.w; x++) assert.ok(!m.open[x] && !m.open[(m.h - 1) * m.w + x]);
  }
});
