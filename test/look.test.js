import test from 'node:test';
import assert from 'node:assert/strict';
import { steady } from '../src/core/look.js';

const F = 1000 / 60, deg = 180 / Math.PI;
const run = (moves, sens = 1) => { const t = steady(); return moves.map((m) => t(m, F, sens) * deg); };
const plain = (m) => m * 0.0014 * deg;

test('een muissprong in de draairichting wordt geen sprong in beeld', () => {
  for (const jump of [[900], [900, 900], [-900, -900]]) {
    const out = run([10, 10, 10, 10, 10, ...jump, 10, 10]);
    assert.ok(out.every((d) => Math.abs(d) < 3.5), String(out));
  }
});

test('na een hapering springt het beeld niet verder', () => {
  const t = steady();
  for (let i = 0; i < 6; i++) t(20, F, 1);
  assert.ok(t(20 * 18, F * 18, 1) * deg < 3.5);
});

test('gewoon en aanhoudend snel draaien blijft precies gelijk', () => {
  for (const moves of [[2, 8, 20, 35, 30, 10, -5, -20, -35, -10], [10, 30, 40, 60, 85, 120, 150, 150, 120, 80, 30]]) {
    run(moves).forEach((d, i) => assert.ok(Math.abs(d - plain(moves[i])) < 1e-9, `stap ${i}`));
  }
});
