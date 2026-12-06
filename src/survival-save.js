import { needs, resources, tuning } from './survival.js';
import { items, knownItem, packCapacity, slotsUsed, stashCapacity, waterCapacity } from './survival-inventory.js';
import { cooking, hearth, newBirds } from './survival-hunt.js';
import { canStore, livestockNames, maxBuildings, maxLivestock, penCapacity, structures } from './survival-camp.js';
import { newWildlife, sites, survivalBounds } from './survival-expedition.js';

export const survivalKey = 'echoes-desert.survival';
export const survivalBackupKey = survivalKey + '.previous';
export const survivalSaveVersion = 2;
const maxTime = 1e9;
const maxSaveSize = 128 * 1024;
const resourceIds = new Set(resources.map(site => site.id));
const waterIds = new Set(resources.filter(site => site.item === 'water').map(site => site.id));
const siteIds = new Set(sites.map(site => site.id));
const mealIds = new Set(cooking.map(recipe => recipe.item));
const birdIds = new Set(newBirds().map(animal => animal.id));
const wildlifeIds = new Set(newWildlife().map(animal => animal.id));
const [left, right, back, front] = survivalBounds;
const validNumber = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const validInt = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const validTime = value => validNumber(value, 0, maxTime);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const bool = value => typeof value === 'boolean';
const angle = value => Number.isFinite(value) && Math.abs(value) < 1e5;
const within = value => record(value) && validNumber(value.x, left, right) && validNumber(value.z, back, front);
const entriesMatch = (value, validate) => record(value) && Object.entries(value).every(validate);

function validPack(value, allowed = knownItem) {
  return entriesMatch(value, ([item, count]) =>
    allowed(item) && validInt(count, 1, items[item].unique ? 1 : Number.MAX_SAFE_INTEGER));
}

function validPopulation(array, ids, validate) {
  if (!Array.isArray(array) || array.length > ids.size) return false;
  const seen = new Set();
  for (const entity of array) {
    if (!within(entity) || !ids.has(entity.id) || seen.has(entity.id) || !validate(entity)) return false;
    seen.add(entity.id);
  }
  return true;
}

function validState(state) {
  if (!record(state) || !validTime(state.time) || !record(state.needs) ||
      !needs.every(need => validNumber(state.needs[need], 0, tuning.maxNeed)) || !bool(state.exhausted) || !validPack(state.inventory) ||
      !validInt(state.packLimit, packCapacity, Number.MAX_SAFE_INTEGER) || slotsUsed(state.inventory) > state.packLimit ||
      (state.inventory.water ?? 0) > waterCapacity(state.inventory) ||
      !entriesMatch(state.gathered, ([id, until]) => resourceIds.has(id) && validTime(until)) ||
      !entriesMatch(state.waterSources, ([id, source]) => waterIds.has(id) && record(source) &&
        validInt(source.remaining, 0, tuning.water.supply) && validTime(source.refillsAt)) ||
      !['harvested', 'meals', 'trades'].every(key => validInt(state[key], 0, Number.MAX_SAFE_INTEGER)) ||
      !['hasLivestock', 'foundWater', 'completedRequest'].every(key => bool(state[key]))) return false;
  if (!Array.isArray(state.buildings) || state.buildings.length > maxBuildings ||
      !state.buildings.every((building, index) => within(building) && building.id === 'camp-' + (index + 1) &&
        Object.hasOwn(structures, building.type) && angle(building.angle))) return false;
  const buildings = new Map(state.buildings.map(building => [building.id, building]));
  if (!Array.isArray(state.discovered) || new Set(state.discovered).size !== state.discovered.length ||
      !state.discovered.every(site => siteIds.has(site))) return false;
  if (!Array.isArray(state.pendingRewards) || new Set(state.pendingRewards).size !== state.pendingRewards.length ||
      !state.pendingRewards.every(site => state.discovered.includes(site))) return false;
  if (!entriesMatch(state.fires, ([id, fire]) => (id === hearth.id || buildings.get(id)?.type === 'fire') && record(fire) &&
      validTime(fire.until) && (fire.job === undefined || (record(fire.job) && mealIds.has(fire.job.item) &&
        validTime(fire.job.finish) && fire.job.finish <= fire.until)))) return false;
  if (!entriesMatch(state.stashes, ([id, pack]) => {
    const building = buildings.get(id);
    if (building?.type !== 'cistern' && building?.type !== 'store') return false;
    return validPack(pack, item => canStore(building, item)) &&
      Object.values(pack).reduce((sum, count) => sum + count, 0) <= stashCapacity;
  }) || !entriesMatch(state.plots, ([id, readyAt]) => buildings.get(id)?.type === 'plot' && validTime(readyAt))) return false;
  if (!Array.isArray(state.livestock) || state.livestock.length > maxLivestock ||
      !validInt(state.nextAnimal, 5, Number.MAX_SAFE_INTEGER)) return false;
  const animals = new Set();
  const penned = new Map();
  for (const animal of state.livestock) {
    if (!within(animal) || !within({ x: animal.homeX, z: animal.homeZ }) ||
        !validInt(animal.id, 1, state.nextAnimal - 1) || animals.has(animal.id) ||
        !Object.hasOwn(livestockNames, animal.kind) || !angle(animal.facing) ||
        !['wild', 'penned', 'following'].includes(animal.mode) ||
        !['fedUntil', 'wateredUntil', 'produceAt', 'breedAt', 'alarmUntil'].every(key => validTime(animal[key]))) return false;
    if (animal.mode === 'penned') {
      if (buildings.get(animal.pen)?.type !== 'pen') return false;
      const count = (penned.get(animal.pen) ?? 0) + 1;
      if (count > penCapacity) return false;
      penned.set(animal.pen, count);
    } else if (animal.pen !== null) return false;
    animals.add(animal.id);
  }
  return true;
}

function decode(raw) {
  if (raw === null) return {};
  if (raw.length > maxSaveSize) return { status: 'invalid' };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: 'invalid' };
  }
  if (!record(data) || !Number.isSafeInteger(data.version)) return { status: 'invalid' };
  if (data.version > survivalSaveVersion) return { status: 'newer' };
  if (data.version < 1) return { status: 'outdated' };
  if (data.version === 1 && record(data.state) && record(data.state.inventory)) {
    const { state } = data;
    const inventory = { ...state.inventory };
    // Old saves never enforced pack space. Keep existing supplies and open a full-capacity pack for new runs.
    if (inventory.water > 0 && !inventory.waterskin) inventory.waterskin = 1;
    data = { ...data, version: survivalSaveVersion, state: {
      ...state, inventory, packLimit: Math.max(packCapacity, slotsUsed(inventory)),
      exhausted: state.needs?.stamina <= tuning.sprint.stop, waterSources: {}, pendingRewards: []
    } };
  }
  if (!validState(data.state) || !within(data.pose) || !angle(data.pose.yaw) || !angle(data.pose.facing) ||
    !validPopulation(data.birds, birdIds, bird => angle(bird.facing) && validNumber(bird.height, 0, 4) &&
      validNumber(bird.changedAt, -20, maxTime) && validTime(bird.returnAt) &&
      ['feeding', 'walking', 'resting', 'flying', 'returning', 'down', 'taken'].includes(bird.mode)) ||
    !validPopulation(data.wildlife, wildlifeIds, animal => angle(animal.facing) && validTime(animal.alarmUntil))) {
    return { status: 'invalid' };
  }
  return { data, status: 'loaded' };
}

export function loadSurvival(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const current = decode(store.getItem(survivalKey));
    if (current.data || current.status === 'newer') return current;
    const backup = decode(store.getItem(survivalBackupKey));
    if (backup.data) return { data: backup.data, status: 'recovered' };
    return { status: current.status ?? backup.status ?? 'fresh' };
  } catch {
    return { status: 'unavailable' };
  }
}

export function saveSurvival(snapshot, storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const serialized = JSON.stringify({ ...snapshot, version: survivalSaveVersion });
    if (!decode(serialized).data) return false;
    const current = store.getItem(survivalKey);
    const previous = decode(current);
    if (previous.status === 'newer') return false;
    if (current === serialized) return true;
    if (previous.data) store.setItem(survivalBackupKey, current);
    store.setItem(survivalKey, serialized);
    return true;
  } catch {
    return false;
  }
}
