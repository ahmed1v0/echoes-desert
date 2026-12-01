import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newMission, visit } from '../src/mission.js';
import { relativeBearing } from '../src/bearing.js';
import { isStoneFooting } from '../src/footing.js';

function readData(name) {
  return JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
}

const mission = readData('mission');
const englishMission = readData('mission.en');
const world = readData('world');
const echoes = readData('echoes');
const order = mission.clues.map(clue => clue.id);

test('optional bearings follow the camera heading across a full turn', () => {
  const position = { x: 0, z: 0 };
  assert.equal(relativeBearing(position, [0, -10], 0), 'ahead');
  assert.equal(relativeBearing(position, [10, 0], 0), 'right');
  assert.equal(relativeBearing(position, [-10, 0], 0), 'left');
  assert.equal(relativeBearing(position, [0, 10], 0), 'behind');
  assert.equal(relativeBearing(position, [10, 0], -Math.PI / 2), 'ahead');
});

test('footsteps follow the mapped stone patches and surrounding sand', () => {
  assert.equal(isStoneFooting(20, -26), true);
  assert.equal(isStoneFooting(14, -26), false);
  assert.equal(isStoneFooting(-4, -82), true);
  assert.equal(isStoneFooting(0, 22), false);
});

test('authored trail edges follow the playable valley', () => {
  const [west, east, north, south] = world.bounds;
  const names = new Set();
  for (const { name, points, spread, stoneSize } of world.trailEdges) {
    assert.ok(!names.has(name));
    names.add(name);
    assert.ok(points.length >= 2 && spread > 0 && stoneSize > 0);
    for (const [x, z] of points) {
      assert.ok(x - spread / 2 > west && x + spread / 2 < east);
      assert.ok(z - spread / 2 > north && z + spread / 2 < south);
    }
  }
});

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

test('optional Echoes are bilingual, inside the valley and independent of landmark progression', () => {
  const [left, right, back, front] = world.bounds;
  assert.equal(new Set(echoes.map(site => site.id)).size, echoes.length);
  for (const site of echoes) {
    const [x, z] = site.position;
    assert.ok(x > left && x < right && z > back && z < front);
    assert.ok(world.landmarks.every(landmark => landmark.id !== site.id));
    assert.ok(site.ar.title && site.ar.fragment && site.en.title && site.en.fragment);
  }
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
