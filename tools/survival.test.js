import assert from 'node:assert/strict';
import test from 'node:test';
import { consume, craft, gather, newSurvival, recipes, resources, skyAt, stepSurvival } from '../src/survival.js';

test('gathering, crafting and water storage form a renewable trailhead loop', () => {
  const state = newSurvival();
  const well = resources.find(site => site.id === 'well');
  const fiber = resources.find(site => site.item === 'fiber');
  assert.equal(gather(state, well), 'drank');
  assert.equal(state.needs.thirst, 100);
  assert.equal(craft(state, recipes[0]), false);
  assert.equal(gather(state, fiber), 'gathered');
  assert.equal(gather(state, fiber), 'regrowing');
  assert.equal(craft(state, recipes[0]), true);
  assert.equal(craft(state, recipes[0]), false);
  assert.equal(gather(state, well), 'filled');
  assert.equal(gather(state, well), 'full');
  stepSurvival(state, 10);
  assert.ok(state.needs.thirst < 100);
  assert.ok(consume(state, 'water'));
  assert.equal(state.inventory.water, 4);
  assert.equal(state.needs.thirst, 100);
  state.time += 85;
  assert.equal(gather(state, fiber), 'gathered');
});

test('needs and day change with simulation time and sprinting exhausts stamina', () => {
  const state = newSurvival();
  const resting = structuredClone(state);
  stepSurvival(state, 10, { sprinting: true });
  stepSurvival(resting, 10);
  assert.equal(state.time, resting.time);
  assert.ok(state.needs.stamina < resting.needs.stamina);
  assert.ok(state.needs.thirst < resting.needs.thirst);
  assert.equal(skyAt(0).night, 1);
  assert.equal(skyAt(210).night, 0);
  assert.equal(skyAt(420).day, 2);
});
