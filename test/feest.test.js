// Het vuurwerk rond nieuwjaar: alleen op die twee dagen, alleen buiten in Duisterdal.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/game/rules.js';
import { blokjes, jaarwisseling, vuurwerk } from '../src/game/feest.js';
import { Game } from '../src/game/game.js';
import { Stage } from '../src/gfx/stage.js';
import { Overworld } from '../src/world/overworld.js';

const stage = new Stage(), world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles }), said = [];
const ui = new Proxy({}, { get: (_, k) => (...a) => { if (k === 'banner') said.push(a[0]); } });
const NIGHT = new Date(2026, 11, 31, 20), DAY = new Date(2027, 0, 1, 12);

test('vuurwerk hoort bij oudejaarsavond en nieuwjaarsdag, en bij geen enkele andere dag', () => {
  for (const [d, year] of [[NIGHT, 2027], [new Date(2026, 11, 31, 9), 0], [DAY, 2027], [new Date(2027, 0, 1, 0, 0, 1), 2027], [new Date(2027, 0, 2), 0], [new Date(2027, 5, 1), 0], [new Date(2027, 11, 30, 23), 0]]) assert.equal(jaarwisseling(d), year, String(d));
  const b = blokjes(2027);
  assert.equal(b.length, 11 + 12 + 11 + 7);
  assert.ok(b.every(([x, y]) => Math.abs(x) <= 7 && Math.abs(y) <= 2) && new Set(b.map(String)).size === b.length);
});

test('de pijlen vliegen, knallen en houden vanzelf weer op', () => {
  const g = new Game({ stage, player: R.newPlayer('krijger'), ui, world }), shots = () => g.feest.list.length;
  let bursts = 0, now = new Date(2026, 11, 20);
  const { burst } = g.particles;
  g.particles.burst = (...a) => { bursts++; assert.ok(a.slice(0, 3).every(Number.isFinite), 'op een echte plek'); };
  const run = (s) => { for (let i = 0; i < s * 30; i++) vuurwerk(g, 1 / 30, now); };
  try {
    g.put(0, 20);
    run(60);
    assert.ok(!bursts && !said.length, 'op een gewone dag gebeurt er niets');
    now = NIGHT;
    run(90);
    assert.ok(bursts > 500 && g.feest.n > 12, `${g.feest.n} pijlen`);
    assert.deepEqual(said, ['Oudejaarsavond']);
    const n = g.feest.n;
    now = DAY;
    run(16);
    assert.deepEqual(said, ['Oudejaarsavond', 'Gelukkig nieuwjaar!']);
    assert.ok(g.feest.n - n > 22, 'om middernacht gaat alles tegelijk de lucht in');
    now = new Date(2027, 0, 2, 0, 1);
    run(12);
    const last = g.feest.n;
    run(20);
    assert.ok(g.feest.n === last && !shots(), 'en daarna is het voorbij');
  } finally { g.particles.burst = burst; g.clearArea(); }
});
