import test from 'node:test';
import assert from 'node:assert/strict';
import { limiter } from '../src/look.js';

const run = (moves, max) => moves.map(limiter(max));
const degrees = (moves) => Math.abs(run(moves, 70).reduce((a, b) => a + b, 0)) * 0.0024 * (180 / Math.PI);

test('een sprong van de muis draait het beeld nauwelijks', () => {
  assert.ok(degrees([3, 4, 5, -600, 4, 3]) < 4);
  assert.ok(degrees([20, 30, 40, -600, -600, -600]) < 25); // drie na elkaar, tegen de richting in
});

test('gewone en snelle bewegingen blijven gelijk', () => {
  const upDown = [2, 8, 20, 35, 50, 30, 10, -5, -20, -45, -60, -30], fast = [10, 40, 90, 160, 180, 120, 60];
  assert.deepEqual(run(upDown, 70), upDown);
  assert.deepEqual(run(fast, 180), fast);
});
