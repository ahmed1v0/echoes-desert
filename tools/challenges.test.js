import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseCairnStack, chooseWeaveMark, newCairn, newWeave, toggleWeavePattern } from '../src/challenges.js';

test('weaving requires all three rows and a wrong or revealed mark restarts the current row', () => {
  const state = newWeave(() => 0);
  assert.deepEqual(state.patterns.map(pattern => pattern.length), [3, 4, 5]);
  assert.equal(chooseWeaveMark(state, 0), undefined);
  toggleWeavePattern(state);
  assert.equal(chooseWeaveMark(state, 0), 'matched');
  assert.equal(chooseWeaveMark(state, 0), 'mistake');
  assert.equal(state.entered, 0);
  assert.equal(chooseWeaveMark(state, 0), 'matched');
  toggleWeavePattern(state);
  assert.equal(state.phase, 'study');
  assert.equal(state.entered, 0);

  state.patterns.forEach((pattern, round) => {
    toggleWeavePattern(state);
    const results = pattern.map(mark => chooseWeaveMark(state, mark));
    assert.ok(results.slice(0, -1).every(result => result === 'matched'));
    assert.equal(results.at(-1), round === 2 ? 'complete' : 'next');
  });
  toggleWeavePattern(state);
  assert.equal(state.phase, 'complete');
  assert.equal(chooseWeaveMark(state, 1), undefined);
});

test('the cairn counts legal moves and completes only when all stones are stacked on the ridge', () => {
  const state = newCairn();
  assert.equal(chooseCairnStack(state, 1), 'empty');
  assert.equal(chooseCairnStack(state, 0), 'selected');
  assert.equal(chooseCairnStack(state, 0), 'cancelled');
  assert.equal(chooseCairnStack(state, 0), 'selected');
  assert.equal(chooseCairnStack(state, 2), 'moved');
  assert.equal(chooseCairnStack(state, 0), 'selected');
  assert.equal(chooseCairnStack(state, 2), 'blocked');
  assert.equal(state.moves, 1);
  assert.deepEqual(state.stacks, [[3, 2], [], [1]]);
  assert.equal(chooseCairnStack(state, 1), 'moved');

  for (const [from, to] of [[2, 1], [0, 2], [1, 0], [1, 2], [0, 2]]) {
    assert.equal(chooseCairnStack(state, from), 'selected');
    assert.equal(chooseCairnStack(state, to), state.moves === 7 ? 'complete' : 'moved');
  }
  assert.equal(state.moves, 7);
  assert.deepEqual(state.stacks, [[], [], [3, 2, 1]]);
  assert.equal(chooseCairnStack(state, 2), undefined);
});
