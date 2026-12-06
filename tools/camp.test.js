import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campTask, doCampAction, startCampDay } from '../src/camp.js';

test('a camp morning needs gathered supplies, a fed goat and a return to the campkeeper', () => {
  const day = startCampDay(1);
  assert.equal(campTask(day), 'brief');
  assert.equal(doCampAction(day, 'waterskin'), undefined);
  assert.equal(doCampAction(day, 'guide'), 'brief');
  assert.equal(doCampAction(day, 'goat'), 'goat');
  assert.equal(campTask(day), 'lead');
  assert.equal(doCampAction(day, 'feed'), undefined);
  assert.equal(doCampAction(day, 'provisions'), 'provisions');
  assert.equal(doCampAction(day, 'provisions'), undefined);
  assert.equal(doCampAction(day, 'arrive'), 'arrive');
  assert.equal(campTask(day), 'feed');
  assert.equal(doCampAction(day, 'feed'), 'feed');
  assert.equal(campTask(day), 'supplies');
  assert.equal(doCampAction(day, 'guide'), 'checklist');
  assert.equal(doCampAction(day, 'waterskin'), 'waterskin');
  assert.equal(campTask(day), 'deliver');
  assert.equal(doCampAction(day, 'guide'), 'complete');
  assert.equal(campTask(day), 'complete');
  assert.equal(doCampAction(day, 'guide'), 'checklist');
  assert.equal(day.collected.size, 2);
  assert.equal(day.goat, 'fed');
});

test('a new morning starts with fresh chores and moves the supply caches', () => {
  const first = startCampDay(1);
  const next = startCampDay(2);
  assert.notDeepEqual(first.supplies, next.supplies);
  assert.equal(next.collected.size, 0);
  assert.equal(next.goat, 'loose');
  assert.equal(next.complete, false);
  assert.deepEqual(startCampDay(4).supplies, first.supplies);
});
