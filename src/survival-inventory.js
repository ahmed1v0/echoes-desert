export const packCapacity = 20;
export const waterskinCapacity = 5;
export const stashCapacity = 24;

const item = (en, ar, category, stack, details) => ({ name: [en, ar], category, stack, ...details });

export const items = {
  wood: item('Wood', 'حطب', 'material', 12),
  stone: item('Stone', 'حجر', 'material', 12),
  fiber: item('Fiber', 'ألياف', 'material', 12),
  dates: item('Dates', 'تمر', 'food', 8, { effects: { hunger: 16, stamina: 4 } }),
  water: item('Water', 'ماء', 'drink', waterskinCapacity, { effects: { thirst: 28 } }),
  waterskin: item('Waterskin', 'قربة ماء', 'tool', 1, { unique: true }),
  axe: item('Stone hatchet', 'بلطة حجريّة', 'tool', 1, {
    unique: true, description: ['Gather more wood and stone with less effort.', 'اجمع مزيدًا من الحطب والحجر بجهد أقلّ.']
  }),
  sling: item('Sling', 'مقلاع', 'tool', 1, { unique: true }),
  bow: item('Hunting bow', 'قوس الصيد', 'tool', 1, { unique: true }),
  fireKit: item('Campfire kit', 'عُدّة الموقد', 'component', 4, {
    description: ['Place a campfire from Build.', 'ضع الموقد من قائمة البناء.']
  }),
  shelterCover: item('Woven shelter cover', 'غطاء مأوى منسوج', 'component', 4, {
    description: ['Use with wood and fiber to build a shelter.', 'استخدمه مع الحطب والألياف لبناء مأوى.']
  }),
  game: item('Unprepared bird', 'طريدة', 'ingredient', 4),
  feathers: item('Feathers', 'ريش', 'material', 12),
  meat: item('Raw game', 'لحم نيّئ', 'ingredient', 6),
  grilled: item('Grilled bird', 'طير مشويّ', 'food', 6, { effects: { hunger: 48, stamina: 18 } }),
  tea: item('Desert tea', 'شاي المخيّم', 'drink', 6, { effects: { thirst: 32, stamina: 18 } }),
  herbs: item('Wild herbs', 'أعشاب بريّة', 'ingredient', 8),
  flatbread: item('Flatbread', 'خبز الصاج', 'food', 6, { effects: { hunger: 29 } }),
  flour: item('Flour', 'طحين', 'ingredient', 8),
  dried: item('Dried meat', 'لحم مجفّف', 'food', 6, { effects: { hunger: 31, stamina: 8 } }),
  stew: item('Meat stew', 'يخنة لحم', 'food', 6, { effects: { hunger: 62, thirst: 18 } }),
  rice: item('Rice', 'أرز', 'ingredient', 8),
  clay: item('Clay', 'طين', 'material', 12),
  wool: item('Wool', 'صوف', 'material', 10),
  milk: item('Goat milk', 'حليب ماعز', 'drink', 6, { effects: { hunger: 14, thirst: 16 } }),
  metal: item('Metal', 'معدن', 'material', 10),
  arrows: item('Arrows', 'سهام', 'tool', 15),
  seeds: item('Seeds', 'بذور', 'ingredient', 10)
};

export const knownItem = id => Object.hasOwn(items, id);
export const quantity = (state, id) => knownItem(id) ? state.inventory[id] ?? 0 : 0;

export function slotsUsed(inventory) {
  let slots = 0;
  for (const [id, count] of Object.entries(inventory)) {
    if (knownItem(id)) slots += Math.ceil(count / items[id].stack);
  }
  return Math.min(Number.MAX_SAFE_INTEGER, slots);
}

export const waterCapacity = inventory => inventory.waterskin ? waterskinCapacity : 0;
const validCount = count => Number.isSafeInteger(count) && count > 0;
export const canPay = (state, cost) => Object.entries(cost).every(([id, count]) =>
  knownItem(id) && validCount(count) && quantity(state, id) >= count);

// Return a proposed inventory so compound actions can validate every participant before committing.
export function planItems(inventory, cost, reward, { slots = packCapacity, storage = false } = {}) {
  const next = { ...inventory };
  for (const [id, count] of Object.entries(cost)) {
    if (!knownItem(id) || !validCount(count) || (next[id] ?? 0) < count) return null;
    next[id] -= count;
    if (!next[id]) delete next[id];
  }
  for (const [id, count] of Object.entries(reward)) {
    if (!knownItem(id) || !validCount(count)) return null;
    const total = (next[id] ?? 0) + count;
    if (!validCount(total) || (items[id].unique && total > 1)) return null;
    next[id] = total;
  }
  if (storage) return Object.values(next).reduce((sum, count) => sum + count, 0) <= stashCapacity ? next : null;
  if ((next.water ?? 0) > waterCapacity(next) || slotsUsed(next) > slots) return null;
  return next;
}

export function packAfter(state, cost = {}, reward = {}) {
  return planItems(state.inventory, cost, reward, { slots: state.packLimit });
}

export function exchangeItems(state, cost, reward) {
  const inventory = packAfter(state, cost, reward);
  if (!inventory) return false;
  state.inventory = inventory;
  return true;
}

export const addItems = (state, reward) => exchangeItems(state, {}, reward);
export const pay = (state, cost) => exchangeItems(state, cost, {});

export function discardStack(state, id) {
  if (!knownItem(id)) return false;
  return pay(state, { [id]: Math.min(items[id].stack, quantity(state, id)) });
}
