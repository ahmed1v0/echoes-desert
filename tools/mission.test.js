import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newMission, visit } from '../src/mission.js';

function readData(name) {
  return JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
}

const mission = readData('mission');
const englishMission = readData('mission.en');
const world = readData('world');
const order = mission.clues.map(clue => clue.id);

test('both translations present the same mission in the same order', () => {
  assert.deepEqual(englishMission.clues.map(clue => clue.id), order);
  for (const field of ['title', 'intro', 'lookoutClue', 'wrongOrder', 'complete', 'beforeGuide']) {
    assert.ok(mission[field] && englishMission[field], field);
  }
});

test('every mission clue has exactly one world landmark', () => {
  assert.equal(new Set(order).size, order.length);
  assert.deepEqual(world.landmarks.map(landmark => landmark.id).sort(), [...order, 'lookout'].sort());
});

test('guide, ordered landmarks and lookout are required, and a new run resets progress', () => {
  const state = newMission();
  const visitLandmark = id => visit(state, id, order);

  assert.equal(visitLandmark('pillars'), 'before');
  assert.equal(state.index, 0);
  state.started = true;
  assert.equal(visitLandmark('arch'), 'wrong');
  assert.equal(visitLandmark('lookout'), 'wrong');
  assert.equal(state.index, 0);
  assert.equal(visitLandmark('pillars'), 'found');
  assert.equal(visitLandmark('pillars'), 'done');
  assert.equal(visitLandmark('split'), 'wrong');
  assert.equal(state.index, 1);
  assert.equal(visitLandmark('arch'), 'found');
  assert.equal(visitLandmark('split'), 'found');
  assert.equal(visitLandmark('lookout'), 'complete');
  assert.equal(visitLandmark('lookout'), 'done');
  assert.equal(visitLandmark('arch'), 'done');
  assert.deepEqual(newMission(), { started: false, index: 0, complete: false });
});
