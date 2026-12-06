import { dayLength, weatherAt } from './survival-climate.js';
import { addItems, canPay, exchangeItems, items, packAfter, packCapacity, pay, quantity, waterCapacity } from './survival-inventory.js';

export { dayLength };
export const survivalSpawn = [0, 22];

export const resources = [
  ['wood-1', 'wood', -1.4, 17.9], ['stone-1', 'stone', 2.8, 17.3], ['fiber-1', 'fiber', .9, 13.9],
  ['fruit-1', 'dates', -3.8, 13], ['well', 'water', -4.3, 19.3], ['herbs-1', 'herbs', -5.6, 12],
  ['wood-2', 'wood', 6, 2.9], ['stone-2', 'stone', 10, -6], ['fiber-2', 'fiber', 1, -9],
  ['water-2', 'water', 15, -31], ['fruit-2', 'dates', 12, -33], ['wood-3', 'wood', 13, -35], ['herbs-2', 'herbs', 13, -30],
  ['stone-3', 'stone', -1, -53], ['fiber-3', 'fiber', 3, -56], ['wood-4', 'wood', -1, -63],
  ['wood-5', 'wood', 9, 21], ['fiber-4', 'fiber', 10, 27], ['stone-4', 'stone', 12, 26],
  ['clay-1', 'clay', -7, 8], ['clay-2', 'clay', 17, -31],
  ['wadi-herbs', 'herbs', -23, -42], ['wadi-fiber', 'fiber', -19, -39], ['camp-wood', 'wood', -45, -14],
  ['camp-fiber', 'fiber', -48, -15], ['seep', 'water', -42, -74], ['seep-clay', 'clay', -44.5, -72.5],
  ['ruins-metal', 'metal', -73, -109], ['ruins-stone', 'stone', -72, -104], ['ridge-stone', 'stone', 18, -102],
  ['ridge-fiber', 'fiber', 13, -103], ['post-water', 'water', 48, -1], ['post-wood', 'wood', 51, -9],
  ['date-palms', 'dates', 86, 23], ['dunes-fiber', 'fiber', 91, 24], ['dunes-wood', 'wood', 96, 26]
].map(([id, item, x, z]) => ({ id, item, x, z }));

export const recipes = [
  { id: 'waterskin', item: 'waterskin', cost: { fiber: 2 }, amount: 1 },
  { id: 'axe', item: 'axe', cost: { wood: 2, stone: 2, fiber: 1 }, amount: 1 },
  { id: 'fireKit', item: 'fireKit', cost: { wood: 2, stone: 4 }, amount: 1 },
  { id: 'shelterCover', item: 'shelterCover', cost: { wood: 2, fiber: 3 }, amount: 1 },
  { id: 'sling', item: 'sling', cost: { fiber: 2, stone: 1 }, amount: 1 },
  { id: 'bow', item: 'bow', cost: { wood: 6, fiber: 3, metal: 2 }, amount: 1, bench: true },
  { id: 'arrows', item: 'arrows', cost: { wood: 1, stone: 1, feathers: 1 }, amount: 5, bench: true }
];

const recipeById = new Map(recipes.map(recipe => [recipe.id, recipe]));
const resourceById = new Map(resources.map(site => [site.id, site]));

export const tuning = {
  maxNeed: 100,
  low: { health: 35, hunger: 30, thirst: 35, energy: 25 },
  sprint: { drain: 7, stop: 6, resume: 24 },
  gather: { stamina: 8, toolStamina: 4, toolBonus: 2, renew: 85 },
  water: { supply: 9, refill: 100 },
  hunger: { passive: .10, sprint: .18, starvingDamage: .52 },
  thirst: { passive: .14, sprint: .17, exposure: .13, storm: .14, dehydrationDamage: 1.15 },
  fatigue: { passive: .09, sprint: .16, exposureDamage: .38, staminaFloor: 55 },
  recovery: { stamina: 9, lowFood: .56, lowWater: .43, shelterHealing: .9, shelteredMinimum: 55 },
  exposure: { cold: 14, hot: 35, coldDamage: .075, stormDamage: .22 }
};
export const needs = ['health', 'hunger', 'thirst', 'stamina', 'energy'];
const clamp = (value, min = 0, max = tuning.maxNeed) => Math.max(min, Math.min(max, value));

export function newSurvival() {
  return {
    time: dayLength * .275,
    needs: { health: 100, hunger: 83, thirst: 78, stamina: 100, energy: 93 },
    exhausted: false,
    inventory: { dates: 1, flour: 1 },
    packLimit: packCapacity,
    gathered: {},
    waterSources: {},
    fires: {},
    harvested: 0,
    meals: 0,
    buildings: [],
    stashes: {},
    livestock: [],
    nextAnimal: 5,
    discovered: [],
    pendingRewards: [],
    foundWater: false,
    hasLivestock: false,
    trades: 0,
    completedRequest: false,
    plots: {}
  };
}

export function skyAt(time) {
  const hour = time % dayLength / dayLength * 24;
  const arc = (hour - 6) / 24 * Math.PI * 2;
  const sun = Math.sin(arc);
  const weather = weatherAt(time);
  return {
    hour,
    day: Math.floor(time / dayLength) + 1,
    night: 1 - clamp((sun + .16) / .48, 0, 1),
    temperature: Math.round(12 + 26 * Math.max(0, sun) - weather.storm * 5),
    sunX: Math.cos(arc), sunY: Math.max(.14, Math.abs(sun)), ...weather
  };
}

const freshWater = { remaining: tuning.water.supply, refillsAt: 0 };
export function waterSource(state, id) {
  const source = state.waterSources[id];
  return source?.refillsAt > state.time ? source : freshWater;
}

export function gather(state, site) {
  if (!site || resourceById.get(site.id) !== site) return 'unavailableTarget';
  if ((state.gathered[site.id] ?? 0) > state.time) return 'regrowing';
  if (site.item === 'water') {
    const { remaining } = waterSource(state, site.id);
    if (!remaining) return 'dryWell';
    const draw = Math.min(waterCapacity(state.inventory) - quantity(state, 'water'), remaining);
    if (draw > 0) {
      if (!addItems(state, { water: draw })) return 'packFull';
    } else {
      if (state.needs.thirst >= tuning.maxNeed) return 'hydrated';
      restoreNeeds(state, items.water.effects);
    }
    state.waterSources[site.id] = { remaining: remaining - (draw || 1), refillsAt: state.time + tuning.water.refill };
    state.foundWater = true;
    return draw ? 'filled' : 'drank';
  }
  const demanding = site.item === 'wood' || site.item === 'stone';
  const usingAxe = demanding && quantity(state, 'axe');
  const effort = usingAxe ? tuning.gather.toolStamina : demanding ? tuning.gather.stamina : 0;
  if (state.needs.stamina < effort) return 'tooTired';
  const amount = (site.item === 'dates' ? 3 : 4) + (usingAxe ? tuning.gather.toolBonus : 0);
  if (!addItems(state, { [site.item]: amount })) return 'packFull';
  state.needs.stamina -= effort;
  state.gathered[site.id] = state.time + tuning.gather.renew;
  return 'gathered';
}

export function craftIssue(state, id, atBench = false) {
  const recipe = recipeById.get(id);
  if (!recipe) return 'unavailableTarget';
  if (items[recipe.item].unique && quantity(state, recipe.item)) return 'ready';
  if (recipe.bench && !atBench) return 'benchOnly';
  if (!canPay(state, recipe.cost)) return 'needMaterials';
  if (!packAfter(state, recipe.cost, { [recipe.item]: recipe.amount })) return 'packFull';
  return null;
}

export function craft(state, id, atBench = false) {
  if (craftIssue(state, id, atBench)) return false;
  const recipe = recipeById.get(id);
  return exchangeItems(state, recipe.cost, { [recipe.item]: recipe.amount });
}

export function consume(state, item) {
  const serving = Object.hasOwn(items, item) ? items[item].effects : undefined;
  if (!serving || !pay(state, { [item]: 1 })) return false;
  restoreNeeds(state, serving);
  return true;
}

export function restoreNeeds(state, effects) {
  for (const [need, amount] of Object.entries(effects)) state.needs[need] = clamp(state.needs[need] + amount);
}

export function damage(state, amount) {
  state.needs.health = clamp(state.needs.health - amount);
}

export function needWarnings(state) {
  return [
    ...(state.exhausted ? ['exhausted'] : []),
    ...Object.keys(tuning.low).filter(need => state.needs[need] <= tuning.low[need]).map(need => 'low' + need)
  ];
}

export function updateExhaustion(state) {
  if (state.needs.stamina <= tuning.sprint.stop) state.exhausted = true;
  else if (state.needs.stamina >= tuning.sprint.resume) state.exhausted = false;
}

export function stepSurvival(state, dt, { sprinting = false, sheltered = false, climate } = {}) {
  if (!Number.isFinite(dt) || dt <= 0) return state.needs.health === 0;
  state.time += dt;
  const vital = state.needs;
  const { temperature, storm } = climate ?? skyAt(state.time);
  const { exposure, hunger, thirst, fatigue, recovery, low, sprint, maxNeed } = tuning;
  const cold = temperature <= exposure.cold;
  const exposed = !sheltered && (cold || temperature >= exposure.hot);
  vital.hunger = clamp(vital.hunger - dt * (sprinting ? hunger.sprint : hunger.passive));
  vital.thirst = clamp(vital.thirst - dt * (thirst.passive + (sprinting ? thirst.sprint : 0) +
    (exposed ? thirst.exposure : 0) + (sheltered ? 0 : storm * thirst.storm)));
  vital.energy = clamp(vital.energy - dt * (sprinting ? fatigue.sprint : fatigue.passive));
  const regeneration = recovery.stamina * (vital.hunger <= low.hunger ? recovery.lowFood : 1) *
    (vital.thirst <= low.thirst ? recovery.lowWater : 1);
  const staminaCeiling = fatigue.staminaFloor + vital.energy / maxNeed * (maxNeed - fatigue.staminaFloor);
  vital.stamina = clamp(vital.stamina + dt * (sprinting ? -sprint.drain : regeneration), 0, staminaCeiling);
  updateExhaustion(state);
  const strain = (vital.thirst === 0 ? thirst.dehydrationDamage : 0) + (vital.hunger === 0 ? hunger.starvingDamage : 0) +
    (vital.energy === 0 && exposed ? fatigue.exposureDamage : 0) +
    (sheltered ? 0 : storm * exposure.stormDamage + (cold ? exposure.coldDamage : 0));
  if (strain) damage(state, strain * dt);
  else if (sheltered && vital.hunger > recovery.shelteredMinimum && vital.thirst > recovery.shelteredMinimum) {
    restoreNeeds(state, { health: recovery.shelterHealing * dt });
  }
  return vital.health === 0;
}

export function recoverAtTrailhead(state) {
  Object.assign(state.needs, { health: 65, hunger: 50, thirst: 62, stamina: 50, energy: 58 });
  updateExhaustion(state);
}
