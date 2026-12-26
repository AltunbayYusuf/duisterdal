import test from 'node:test';
import assert from 'node:assert/strict';
import { spikeFilter } from '../src/look.js';

const run = (moves) => moves.map(spikeFilter());

test('een losse uitschieter van de muis telt niet mee', () => {
  assert.deepEqual(run([3, 4, 5, -420, 4, 3]), [3, 4, 5, 0, 4, 3]);
  assert.deepEqual(run([0, 0, 600, 2]), [0, 0, 0, 2]);
});

test('gewone en snelle bewegingen blijven gelijk', () => {
  const slow = [1, -2, 5, 12, 20, 14, 3], fast = [10, 40, 90, 160, 220, 180, 60];
  assert.deepEqual(run(slow), slow);
  assert.deepEqual(run(fast), fast);
});
