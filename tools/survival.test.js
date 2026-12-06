import assert from 'node:assert/strict';
import test from 'node:test';
import { consume, craft, craftIssue, gather, newSurvival, recoverAtTrailhead, resources, skyAt,
  stepSurvival, tuning, waterSource } from '../src/survival.js';
import { addItems, discardStack, exchangeItems, items, packCapacity, slotsUsed } from '../src/survival-inventory.js';
import {
  birdContact, collectMeal, cooking, harvest, hearth, hunt, lightFire, newBirds, prepareGame, startCooking, stepBirds
} from '../src/survival-hunt.js';
import { animalAction, blocksMovement, breedAnimals, newLivestock, penAnimals, placeStructure, useStorage } from '../src/survival-camp.js';
import { claimDiscoveryReward, discover, newWildlife, naturalShelter, sites, stepWildlife } from '../src/survival-expedition.js';
import { availableTrades, barter, campRank, sellLivestock, tendPlot, travelerPosition } from '../src/survival-trade.js';
import { loadSurvival, saveSurvival, survivalBackupKey, survivalKey, survivalSaveVersion } from '../src/survival-save.js';

test('gathering, crafting and water storage form a renewable trailhead loop', () => {
  const state = newSurvival();
  const well = resources.find(site => site.id === 'well');
  const fiber = resources.find(site => site.item === 'fiber');
  assert.equal(gather(state, well), 'drank');
  assert.equal(state.needs.thirst, 100);
  assert.equal(craft(state, 'waterskin'), false);
  assert.equal(gather(state, fiber), 'gathered');
  assert.equal(gather(state, fiber), 'regrowing');
  assert.equal(craft(state, 'waterskin'), true);
  assert.equal(craft(state, 'waterskin'), false);
  assert.equal(gather(state, well), 'filled');
  assert.equal(gather(state, well), 'hydrated');
  state.needs.thirst = 82;
  assert.equal(gather(state, well), 'drank');
  assert.equal(state.inventory.water, 5);
  stepSurvival(state, 10);
  assert.ok(state.needs.thirst < 100);
  assert.ok(consume(state, 'water'));
  assert.equal(state.inventory.water, 4);
  assert.equal(state.needs.thirst, 100);
  state.time += 85;
  assert.equal(gather(state, fiber), 'gathered');
});

test('stacks share pack space and rejected operations leave every item intact', () => {
  const state = newSurvival();
  state.inventory = { wood: items.wood.stack * (packCapacity - 1), fiber: 3 };
  assert.equal(slotsUsed(state.inventory), packCapacity);
  assert.ok(addItems(state, { fiber: 1 }));
  const full = structuredClone(state.inventory);
  assert.equal(addItems(state, { dates: 1 }), false);
  assert.equal(addItems(state, { unknown: 2 }), false);
  assert.equal(addItems(state, { wood: -2 }), false);
  assert.equal(exchangeItems(state, { wood: 2, dates: 1 }, { metal: 1 }), false);
  assert.equal(addItems(state, { water: 1 }), false);
  assert.equal(craftIssue(state, 'waterskin'), 'packFull');
  assert.equal(craft(state, 'waterskin'), false);
  assert.deepEqual(state.inventory, full);
  assert.ok(exchangeItems(state, { fiber: 4 }, { waterskin: 1 }));
  assert.equal(addItems(state, { waterskin: 1 }), false);
  assert.equal(craft(state, 'invalid'), false);
});

test('an eligible bench recipe exchanges all ingredients for its full output', () => {
  const state = newSurvival();
  state.inventory = { wood: 2, stone: 2, feathers: 1 };
  assert.equal(craftIssue(state, 'arrows'), 'benchOnly');
  assert.equal(craft(state, 'arrows', true), true);
  assert.deepEqual(state.inventory, { wood: 1, stone: 1, arrows: 5 });
  assert.equal(craft(state, 'arrows', true), false);
});

test('discarding one stack frees a slot and a filled waterskin cannot be discarded by itself', () => {
  const state = newSurvival();
  state.inventory = { wood: items.wood.stack * (packCapacity - 2), water: 4, waterskin: 1 };
  assert.equal(discardStack(state, 'waterskin'), false);
  assert.equal(state.inventory.water, 4);
  assert.ok(discardStack(state, 'wood'));
  assert.equal(slotsUsed(state.inventory), packCapacity - 1);
  assert.ok(addItems(state, { fiber: 4 }));
});

test('dry wells refill, and a full pack leaves water and resources available', () => {
  const state = newSurvival();
  const well = resources.find(site => site.id === 'well');
  const wood = resources.find(site => site.item === 'wood');
  state.inventory = { stone: items.stone.stack * (packCapacity - 1), waterskin: 1 };
  assert.equal(gather(state, well), 'packFull');
  assert.equal(gather(state, wood), 'packFull');
  assert.equal(state.gathered[wood.id], undefined);
  assert.equal(state.waterSources.well, undefined);
  delete state.inventory.stone;
  assert.equal(gather(state, well), 'filled');
  for (let index = 0; index < 5; index++) consume(state, 'water');
  assert.equal(gather(state, well), 'filled');
  assert.equal(state.inventory.water, 4);
  assert.equal(gather(state, well), 'dryWell');
  assert.equal(waterSource(state, 'well').remaining, 0);
  state.time += tuning.water.refill;
  assert.equal(gather(state, well), 'filled');
  assert.equal(gather(state, null), 'unavailableTarget');
});

test('a stone hatchet improves yield, and a failed gather leaves the patch and stamina intact', () => {
  const state = newSurvival();
  const wood = resources.find(site => site.item === 'wood');
  Object.assign(state.inventory, { wood: 2, stone: 2, fiber: 1 });
  assert.ok(craft(state, 'axe'));
  state.needs.stamina = 3;
  assert.equal(gather(state, wood), 'tooTired');
  assert.equal(state.gathered[wood.id], undefined);
  assert.equal(state.needs.stamina, 3);
  state.needs.stamina = 45;
  assert.equal(gather(state, wood), 'gathered');
  assert.equal(state.inventory.wood, 6);
  assert.equal(state.needs.stamina, 45 - tuning.gather.toolStamina);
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

test('hunger and thirst slow recovery, zero water damages health, and exhaustion gates sprinting', () => {
  const active = newSurvival();
  active.needs.stamina = 40;
  const hungry = structuredClone(active);
  const thirsty = structuredClone(active);
  hungry.needs.hunger = tuning.low.hunger;
  thirsty.needs.thirst = tuning.low.thirst;
  const climate = { temperature: 26, storm: 0 };
  for (const state of [active, hungry, thirsty]) stepSurvival(state, 1, { climate });
  assert.ok(active.needs.stamina > hungry.needs.stamina);
  assert.ok(active.needs.stamina > thirsty.needs.stamina);
  thirsty.needs.thirst = 0;
  thirsty.needs.health = 1;
  assert.ok(stepSurvival(thirsty, 1, { climate }));
  recoverAtTrailhead(thirsty);
  assert.equal(thirsty.needs.health, 65);
  active.needs.stamina = 7;
  stepSurvival(active, 1, { climate, sprinting: true });
  assert.equal(active.exhausted, true);
  stepSurvival(active, 1, { climate });
  assert.equal(active.exhausted, true);
  stepSurvival(active, 2, { climate });
  assert.equal(active.exhausted, false);
});

test('splitting active elapsed time into frames yields the same depletion away from thresholds', () => {
  const longFrame = newSurvival();
  longFrame.needs.stamina = 70;
  const manyFrames = structuredClone(longFrame);
  const options = { climate: { temperature: 36, storm: .4 }, sprinting: true };
  stepSurvival(longFrame, 2, options);
  for (let frame = 0; frame < 120; frame++) stepSurvival(manyFrames, 1 / 60, options);
  for (const need of Object.keys(longFrame.needs)) assert.ok(Math.abs(longFrame.needs[need] - manyFrames.needs[need]) < 1e-8, need);
  assert.ok(Math.abs(longFrame.time - manyFrames.time) < 1e-8);
});

test('birds detect fast movement, and a harvest needs a tool, a shot, and a separate collection', () => {
  const state = newSurvival();
  const birds = newBirds();
  const bird = birds[0];
  const player = { x: bird.x, z: bird.z + 7 };
  stepBirds(birds, .1, state.time, player, 5, () => true, 0);
  assert.equal(bird.mode, 'flying');
  assert.equal(birdContact(state, birds, player, 0), undefined);
  Object.assign(state.inventory, { sling: 1, stone: 2 });
  assert.equal(birdContact(state, birds, player, Math.PI), undefined);
  assert.equal(birdContact(state, [bird], player, 0, () => false), undefined);
  assert.equal(birdContact(state, [bird], player, 0).bird, bird);
  assert.ok(hunt(state, bird));
  assert.equal(state.inventory.stone, 1);
  assert.ok(harvest(state, bird));
  assert.equal(harvest(state, bird), false);
  assert.ok(prepareGame(state));
  assert.equal(state.inventory.meat, 1);
});

test('the fire consumes fuel once, cooking consumes ingredients and a ready meal is collected once', () => {
  const state = newSurvival();
  Object.assign(state.inventory, { wood: 2, meat: 1 });
  const recipe = cooking[0];
  assert.equal(startCooking(state, hearth.id, recipe), false);
  assert.equal(lightFire(state, 'missing'), false);
  assert.ok(lightFire(state, hearth.id));
  assert.equal(lightFire(state, hearth.id), false);
  assert.ok(startCooking(state, hearth.id, recipe));
  assert.equal(startCooking(state, hearth.id, recipe), false);
  assert.equal(collectMeal(state, hearth.id), false);
  state.time += recipe.seconds;
  const supplies = state.inventory;
  state.inventory = { wood: items.wood.stack * packCapacity };
  assert.equal(collectMeal(state, hearth.id), false);
  assert.equal(state.fires[hearth.id].job.item, 'grilled');
  state.inventory = supplies;
  assert.ok(collectMeal(state, hearth.id));
  assert.equal(collectMeal(state, hearth.id), false);
  assert.equal(state.inventory.grilled, 1);
});

test('campfire and shelter components are spent only when placement succeeds', () => {
  const state = newSurvival();
  Object.assign(state.inventory, { wood: 10, stone: 4, fiber: 5 });
  assert.ok(craft(state, 'fireKit'));
  assert.ok(craft(state, 'shelterCover'));
  const fire = { type: 'fire', x: 15, z: 15, angle: Math.PI / 4 };
  const shelter = { type: 'tent', x: 21, z: 16, angle: Math.PI / 4 };
  const player = { x: 11, z: 11 };
  const stand = () => true;
  const flat = () => 0;
  assert.equal(placeStructure(state, fire, player, stand, flat, [{ x: 15, z: 15 }]), null);
  assert.equal(state.inventory.fireKit, 1);
  const built = placeStructure(state, fire, player, stand, flat, []);
  assert.ok(built);
  assert.equal(state.inventory.fireKit, undefined);
  assert.equal(placeStructure(state, { ...shelter, x: 16.5 }, player, stand, flat, []), null);
  assert.equal(state.inventory.shelterCover, 1);
  assert.ok(placeStructure(state, shelter, player, stand, flat, []));
  assert.equal(state.inventory.shelterCover, undefined);
});

test('placement charges resources once and preserves terrain access and the pen gate', () => {
  const state = newSurvival();
  Object.assign(state.inventory, { wood: 16, stone: 10 });
  const pen = { type: 'pen', x: 5, z: 2, angle: Math.PI / 2 };
  const player = { x: 12, z: 12 };
  assert.equal(placeStructure(state, pen, player, () => false, () => 0, []), null);
  assert.equal(placeStructure(state, pen, player, () => true, () => 0, [{ x: 6, z: 2 }]), null);
  assert.equal(state.inventory.wood, 16);
  const built = placeStructure(state, pen, player, () => true, () => 0, []);
  assert.ok(built);
  assert.equal(placeStructure(state, pen, player, () => true, () => 0, []), null);
  assert.equal(state.inventory.wood, 9);
  assert.equal(blocksMovement(built, 8, 2), false);
  assert.equal(blocksMovement(built, 2, 2), true);
});

test('a penned, fed and watered herd produces goods and can breed within capacity', () => {
  const state = newSurvival();
  Object.assign(state.inventory, { fiber: 12, water: 5, waterskin: 1 });
  state.livestock = newLivestock();
  const goats = state.livestock.filter(animal => animal.kind === 'goat');
  const pen = { id: 'camp-1', type: 'pen', x: 2, z: 4, angle: 0 };
  state.buildings.push(pen);
  for (const goat of goats) {
    assert.ok(animalAction(state, goat, 'tame'));
    assert.ok(animalAction(state, goat, 'water'));
    Object.assign(goat, { x: 3, z: 7 });
    assert.equal(animalAction(state, goat, 'collect'), false);
  }
  assert.equal(penAnimals(state, pen, { x: 2, z: 8 }), 2);
  state.time += 15;
  assert.ok(animalAction(state, goats[0], 'collect'));
  assert.equal(animalAction(state, goats[0], 'collect'), false);
  assert.equal(state.inventory.milk, 1);
  assert.ok(breedAnimals(state, pen));
  assert.equal(breedAnimals(state, pen), false);
  const store = { id: 'camp-2', type: 'store' };
  state.buildings.push(store);
  assert.ok(useStorage(state, store, 'milk', false));
  assert.ok(useStorage(state, store, 'milk', true));
  assert.equal(state.inventory.milk, 1);
});

test('a failed retrieval leaves the stash intact and a discovery waits for space', () => {
  const state = newSurvival();
  state.inventory = { stone: items.stone.stack * packCapacity };
  const store = { id: 'camp-1', type: 'store' };
  state.buildings.push(store);
  state.stashes[store.id] = { herbs: 1 };
  assert.equal(useStorage(state, store, 'herbs', true), false);
  assert.deepEqual(state.stashes[store.id], { herbs: 1 });
  const site = sites.find(site => site.id === 'oasis');
  assert.equal(discover(state, site), site);
  assert.deepEqual(state.pendingRewards, [site.id]);
  assert.equal(claimDiscoveryReward(state, site), null);
  delete state.inventory.stone;
  assert.equal(claimDiscoveryReward(state, site), site);
  assert.equal(claimDiscoveryReward(state, site), null);
});

test('an expedition discovery is rewarded once and shelter reduces storm exposure', () => {
  const state = newSurvival();
  const cave = sites.find(site => site.id === 'cave');
  assert.equal(discover(state, cave), cave);
  assert.equal(discover(state, cave), null);
  assert.equal(state.inventory.clay, cave.reward.clay);
  assert.ok(naturalShelter(cave));
  state.time = 248;
  assert.equal(skyAt(state.time).kind, 'storm');
  const sheltered = structuredClone(state);
  stepSurvival(state, 20);
  stepSurvival(sheltered, 20, { sheltered: true });
  assert.ok(sheltered.needs.health > state.needs.health);
  assert.ok(sheltered.needs.thirst > state.needs.thirst);
});

test('wolves scatter followers and leave animals inside a pen alone', () => {
  const state = newSurvival();
  const wolf = newWildlife().find(animal => animal.kind === 'wolf');
  const [goat, sheep] = newLivestock();
  Object.assign(goat, { mode: 'following', x: wolf.x, z: wolf.z });
  Object.assign(sheep, { mode: 'penned', pen: 'camp-1', x: wolf.x, z: wolf.z });
  state.livestock = [goat, sheep];
  const player = { x: wolf.x + 12, z: wolf.z };
  assert.equal(stepWildlife([wolf], state, .1, player, () => true, { night: 0, storm: 0 }, false), undefined);
  assert.equal(stepWildlife([wolf], state, .1, player, () => true, { night: 1, storm: 0 }, false), 'herdSpooked');
  assert.equal(goat.mode, 'wild');
  assert.equal(sheep.mode, 'penned');
});

test('trading grants goods or livestock once per payment, and the oasis request can only be completed once', () => {
  const state = newSurvival();
  Object.assign(state.inventory, { clay: 5, herbs: 5, dried: 1 });
  let offers = availableTrades(state);
  assert.ok(!offers.some(trade => trade.once));
  const player = { x: 1, z: 2 };
  assert.ok(barter(state, offers.find(trade => trade.animal === 'sheep'), player));
  assert.equal(state.livestock[0].kind, 'sheep');
  assert.equal(state.hasLivestock, true);
  assert.ok(sellLivestock(state, 5, player));
  assert.equal(sellLivestock(state, 5, player), false);
  state.discovered.push('oasis');
  offers = availableTrades(state);
  const request = offers.find(trade => trade.once);
  assert.ok(barter(state, request, player));
  assert.equal(barter(state, request, player), false);
  assert.equal(state.inventory.metal, 3);
  assert.equal(campRank(state), 1);
  state.buildings.push({ type: 'tent' });
  assert.equal(campRank(state), 2);
  assert.ok(travelerPosition(180).moving);
  assert.ok(travelerPosition(230).x > 45);
});

test('a seed bed consumes one seed and water and cannot be harvested early or twice', () => {
  const state = newSurvival();
  const plot = { id: 'camp-1', type: 'plot' };
  assert.equal(tendPlot(state, plot), 'plantSupplies');
  Object.assign(state.inventory, { seeds: 1, waterskin: 1, water: 1 });
  assert.equal(tendPlot(state, plot), 'planted');
  assert.equal(tendPlot(state, plot), 'growing');
  state.time += 57;
  assert.equal(tendPlot(state, plot), 'crop');
  assert.equal(tendPlot(state, plot), 'plantSupplies');
});

test('a settlement depends on camp facilities, penned livestock, discoveries and exchanges', () => {
  const state = newSurvival();
  state.buildings = ['tent', 'fire', 'pen', 'market', 'cistern'].map(type => ({ type }));
  state.discovered = ['oasis', 'post', 'cave', 'ruins'];
  state.trades = 3;
  state.livestock = newLivestock();
  for (const animal of state.livestock.slice(0, 2)) animal.mode = 'penned';
  assert.equal(campRank(state), 2);
  state.livestock[2].mode = 'penned';
  assert.equal(campRank(state), 3);
});

test('saves round-trip complete state and recover a valid previous snapshot', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const state = newSurvival();
  const snapshot = { state, pose: { x: 0, z: 22, yaw: 0, facing: Math.PI }, birds: newBirds(), wildlife: newWildlife() };
  state.buildings.push({ id: 'camp-1', type: 'pen', x: 22, z: 30, angle: Math.PI / 2 });
  state.livestock = newLivestock();
  Object.assign(state.livestock[0], { mode: 'penned', pen: 'camp-1' });
  state.inventory.game = 1;
  state.fires['trail-fire'] = { until: state.time + 60, job: { item: 'grilled', finish: state.time + 9 } };
  state.discovered.push('oasis');
  assert.equal(loadSurvival(storage).status, 'fresh');
  assert.ok(saveSurvival(snapshot, storage));
  assert.deepEqual(loadSurvival(storage).data, { ...snapshot, version: survivalSaveVersion });
  const original = data.get(survivalKey);
  state.inventory.wood = 10;
  assert.ok(saveSurvival(snapshot, storage));
  assert.equal(data.get(survivalBackupKey), original);
  data.set(survivalKey, '{broken');
  assert.equal(loadSurvival(storage).status, 'recovered');
  assert.equal(loadSurvival(storage).data.state.buildings[0].angle, Math.PI / 2);
  assert.equal(loadSurvival(storage).data.state.inventory.wood, undefined);
  data.set(survivalKey, JSON.stringify({ version: survivalSaveVersion + 1 }));
  assert.equal(loadSurvival(storage).status, 'newer');
  assert.equal(saveSurvival(snapshot, storage), false);
  assert.equal(JSON.parse(data.get(survivalKey)).version, survivalSaveVersion + 1);
});

test('version-one saves retain over-capacity supplies, current needs, shelter, and an active fire', () => {
  const state = newSurvival();
  const snapshot = { version: 1, state, pose: { x: 20, z: 31, yaw: .3, facing: 2.8 }, birds: [], wildlife: [] };
  for (const key of ['packLimit', 'exhausted', 'pendingRewards', 'waterSources']) delete state[key];
  state.inventory = { wood: items.wood.stack * 36, waterskin: 1, water: 3 };
  state.needs.stamina = 4;
  state.buildings.push({ id: 'camp-1', type: 'tent', x: 22, z: 30, angle: .5 });
  state.fires[hearth.id] = { until: state.time + 60 };
  let raw = JSON.stringify(snapshot);
  const storage = { getItem: key => key === survivalKey ? raw : null, setItem: (key, value) => { if (key === survivalKey) raw = value; } };
  const migrated = loadSurvival(storage).data;
  assert.equal(migrated.version, survivalSaveVersion);
  assert.deepEqual(migrated.state.inventory, state.inventory);
  assert.deepEqual(migrated.state.buildings, state.buildings);
  assert.deepEqual(migrated.state.fires, state.fires);
  assert.deepEqual(migrated.state.needs, state.needs);
  assert.equal(migrated.state.exhausted, true);
  assert.equal(migrated.state.packLimit, slotsUsed(state.inventory));
  assert.deepEqual(migrated.state.waterSources, {});
  assert.ok(saveSurvival(migrated, storage));
  assert.equal(JSON.parse(raw).version, survivalSaveVersion);
});

test('blocked storage and malformed world records leave a usable fresh session', () => {
  const blocked = { getItem() { throw new Error('Blocked'); } };
  assert.equal(loadSurvival(blocked).status, 'unavailable');
  assert.equal(saveSurvival({}, blocked), false);
  const state = newSurvival();
  const pose = { x: 0, z: 22, yaw: 0, facing: 0 };
  state.livestock = newLivestock();
  Object.assign(state.livestock[0], { mode: 'penned', pen: 'missing' });
  const raw = JSON.stringify({ state, pose, birds: [], wildlife: [], version: 1 });
  const malformed = { getItem: key => key === survivalKey ? raw : null };
  assert.equal(loadSurvival(malformed).status, 'invalid');
  assert.equal(loadSurvival({ getItem: () => '{"version":0}' }).status, 'outdated');
});
