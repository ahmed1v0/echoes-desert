import { dayLength, weatherAt } from './survival-climate.js';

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

export const items = {
  wood: ['Wood', 'حطب'], stone: ['Stone', 'حجر'], fiber: ['Fiber', 'ألياف'],
  dates: ['Dates', 'تمر'], water: ['Water', 'ماء'],
  waterskin: ['Waterskin', 'قربة ماء'], sling: ['Sling', 'مقلاع'],
  game: ['Unprepared bird', 'طريدة'], feathers: ['Feathers', 'ريش'], meat: ['Raw game', 'لحم نيّئ'],
  grilled: ['Grilled bird', 'طير مشويّ'], tea: ['Desert tea', 'شاي المخيّم'],
  herbs: ['Wild herbs', 'أعشاب بريّة'], flatbread: ['Flatbread', 'خبز الصاج'], flour: ['Flour', 'طحين'],
  dried: ['Dried meat', 'لحم مجفّف'], stew: ['Meat stew', 'يخنة لحم'], rice: ['Rice', 'أرز'],
  clay: ['Clay', 'طين'], wool: ['Wool', 'صوف'], milk: ['Goat milk', 'حليب ماعز'], metal: ['Metal', 'معدن'],
  bow: ['Hunting bow', 'قوس الصيد'], arrows: ['Arrows', 'سهام'], seeds: ['Seeds', 'بذور']
};

export const recipes = [
  { item: 'waterskin', cost: { fiber: 2 }, unique: true },
  { item: 'sling', cost: { fiber: 2, stone: 1 }, unique: true },
  { item: 'bow', cost: { wood: 6, fiber: 3, metal: 2 }, unique: true, bench: true },
  { item: 'arrows', cost: { wood: 1, stone: 1, feathers: 1 }, amount: 5, bench: true }
];

export const servings = {
  dates: { hunger: 16, stamina: 4 }, water: { thirst: 28 },
  grilled: { hunger: 48, stamina: 18 }, tea: { thirst: 32, stamina: 18 },
  flatbread: { hunger: 29 }, dried: { hunger: 31, stamina: 8 }, stew: { hunger: 62, thirst: 18 },
  milk: { hunger: 14, thirst: 16 }
};
export const needs = ['health', 'hunger', 'thirst', 'stamina', 'energy'];
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));

export function newSurvival() {
  return {
    time: dayLength * .275,
    needs: { health: 100, hunger: 83, thirst: 78, stamina: 100, energy: 93 },
    inventory: { dates: 1, flour: 1 },
    gathered: {},
    fires: {},
    harvested: 0,
    meals: 0,
    buildings: [],
    stashes: {},
    livestock: [],
    nextAnimal: 5,
    discovered: [],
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

export const quantity = (state, item) => state.inventory[item] ?? 0;
export const canPay = (state, cost) => Object.entries(cost).every(([item, amount]) => quantity(state, item) >= amount);

export function addItems(state, amounts) {
  for (const [item, amount] of Object.entries(amounts)) {
    const next = quantity(state, item) + amount;
    if (next > 0) state.inventory[item] = next;
    else delete state.inventory[item];
  }
}

export function pay(state, cost) {
  if (!canPay(state, cost)) return false;
  addItems(state, Object.fromEntries(Object.entries(cost).map(([item, amount]) => [item, -amount])));
  return true;
}

export function gather(state, site) {
  if ((state.gathered[site.id] ?? 0) > state.time) return 'regrowing';
  if (site.item === 'water') {
    state.foundWater = true;
    if (quantity(state, 'waterskin')) {
      if (quantity(state, 'water') >= 5) {
        if (state.needs.thirst >= 100) return 'full';
        state.needs.thirst = 100;
        return 'drank';
      }
      addItems(state, { water: 5 - quantity(state, 'water') });
      return 'filled';
    }
    state.needs.thirst = 100;
    return 'drank';
  }
  addItems(state, { [site.item]: site.item === 'dates' ? 3 : 4 });
  state.gathered[site.id] = state.time + 85;
  return 'gathered';
}

export function canCraft(state, recipe) {
  return (!recipe.unique || !quantity(state, recipe.item)) && canPay(state, recipe.cost);
}

export function craft(state, recipe) {
  if (!canCraft(state, recipe)) return false;
  pay(state, recipe.cost);
  addItems(state, { [recipe.item]: recipe.amount ?? 1 });
  return true;
}

export function consume(state, item) {
  const serving = Object.hasOwn(servings, item) ? servings[item] : undefined;
  if (!serving || !pay(state, { [item]: 1 })) return false;
  for (const [need, amount] of Object.entries(serving)) state.needs[need] = clamp(state.needs[need] + amount);
  return true;
}

export function stepSurvival(state, dt, { sprinting = false, sheltered = false, climate } = {}) {
  state.time += dt;
  const vital = state.needs;
  const { temperature, storm } = climate ?? skyAt(state.time);
  const exposed = !sheltered && (temperature >= 35 || temperature <= 14);
  vital.hunger = clamp(vital.hunger - dt * (sprinting ? .18 : .10));
  vital.thirst = clamp(vital.thirst - dt * (.14 + (sprinting ? .17 : 0) + (exposed ? .13 : 0) + (sheltered ? 0 : storm * .14)));
  vital.energy = clamp(vital.energy - dt * (sprinting ? .16 : .09));
  vital.stamina = clamp(vital.stamina + dt * (sprinting ? -7 : 9), 0, 55 + vital.energy * .45);
  const strain = Number(vital.thirst === 0) + Number(vital.hunger === 0) + Number(vital.energy === 0 && exposed) +
    (sheltered ? 0 : storm * .19 + (temperature <= 14 ? .065 : 0));
  const recovering = sheltered && vital.hunger > 55 && vital.thirst > 55;
  vital.health = clamp(vital.health + dt * (strain ? -strain * 1.15 : recovering ? .9 : 0));
  return vital.health === 0;
}

export function recoverAtTrailhead(state) {
  Object.assign(state.needs, { health: 65, hunger: 50, thirst: 62, stamina: 50, energy: 58 });
}
