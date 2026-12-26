import test from 'node:test';
import assert from 'node:assert/strict';
import { turn, PITCH_SPEED, YAW_SPEED, MAX_PITCH } from '../src/look.js';

const dt = 1 / 60;

test('ook een enorme muissprong draait het beeld maar een klein stukje', () => {
  assert.ok(turn(5000, 1, PITCH_SPEED, dt) < 0.06);
  // Van recht vooruit helemaal naar boven duurt altijd minstens een derde seconde.
  assert.ok(MAX_PITCH / PITCH_SPEED > 0.33);
});

test('gewoon rondkijken wordt niet afgeremd', () => {
  assert.equal(turn(30, 1, PITCH_SPEED, dt), 30 * 0.0014);
  assert.equal(turn(-100, 1, YAW_SPEED, dt), -100 * 0.0014);
});
