import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceRace, newRace, raceGates, raceLimitMs, raceSpawn } from '../src/race.js';

test('the ride accepts gates in order and records elapsed time only until the finish', () => {
  const race = newRace();
  assert.equal(advanceRace(race, ...raceGates[1], 1000), false);
  assert.equal(race.gate, 0);
  for (const gate of raceGates) assert.equal(advanceRace(race, ...gate, 2000), true);
  assert.equal(race.result, 'win');
  assert.equal(race.elapsedMs, 15000);
  assert.equal(advanceRace(race, ...raceSpawn, 1000), false);
  assert.equal(race.elapsedMs, 15000);
});

test('the deadline takes precedence over entering a gate and replay starts at zero', () => {
  const race = newRace();
  assert.equal(advanceRace(race, ...raceGates[0], raceLimitMs), false);
  assert.deepEqual(race, { gate: 0, elapsedMs: raceLimitMs, result: 'timeout' });
  assert.deepEqual(newRace(), { gate: 0, elapsedMs: 0, result: 'running' });
});
