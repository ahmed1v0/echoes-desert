import { addItems, canPay, exchangeItems, packAfter, pay, quantity } from './survival-inventory.js';

export const hearth = { id: 'trail-fire', x: -3.35, z: 15.35 };
export const cooking = [
  { item: 'grilled', cost: { meat: 1 }, seconds: 9 },
  { item: 'tea', cost: { water: 1, herbs: 1 }, seconds: 6 },
  { item: 'flatbread', cost: { water: 1, flour: 1, dates: 1 }, seconds: 8 },
  { item: 'dried', cost: { meat: 1 }, seconds: 17 },
  { item: 'stew', cost: { meat: 1, rice: 1, water: 1 }, seconds: 15 }
];

export const species = {
  sandgrouse: ['Sandgrouse', 'قطا'], houbara: ['Houbara bustard', 'حبَارى'],
  quail: ['Quail', 'سمّان'], pigeon: ['Pigeon', 'حمام']
};

const birdSites = [
  ['sandgrouse', 7, 15], ['sandgrouse', 10, 16], ['quail', -9, 8], ['quail', -11, 3],
  ['houbara', 26, -14], ['houbara', 31, -14], ['pigeon', 17, -35], ['pigeon', 12, -36]
];

export function newBirds() {
  return birdSites.map(([kind, x, z], id) => ({
    id, kind, x, z, homeX: x, homeZ: z, height: 0, facing: id * 1.1, mode: 'feeding',
    changedAt: 2 - id * 2, returnAt: 0
  }));
}

export function stepBirds(birds, dt, time, player, speed, canStand, night) {
  for (const bird of birds) {
    if (bird.mode === 'taken') {
      if (time < bird.returnAt) continue;
      Object.assign(bird, { mode: 'feeding', x: bird.homeX, z: bird.homeZ, height: 0, changedAt: time });
    }
    if (bird.mode === 'down') {
      bird.height = Math.max(0, bird.height - dt * 7);
      continue;
    }
    const dx = bird.x - player.x;
    const dz = bird.z - player.z;
    const age = time - bird.changedAt;
    const distance = Math.hypot(dx, dz);
    if (bird.mode !== 'flying' && distance < (speed > 4.5 ? 14 : speed > 2 ? 8 : 2.7)) {
      bird.mode = 'flying';
      bird.changedAt = time;
      bird.facing = Math.atan2(dx, dz);
    } else if (bird.mode === 'flying' && age > 3.8) {
      bird.mode = 'returning';
      bird.changedAt = time;
    } else if (bird.mode === 'returning' && Math.hypot(bird.x - bird.homeX, bird.z - bird.homeZ) < .55) {
      bird.mode = 'resting';
      bird.changedAt = time;
    } else if (bird.mode !== 'flying' && bird.mode !== 'returning' && age > 4 + bird.id % 4) {
      bird.mode = night > .83 ? 'resting' : bird.mode === 'walking' ? 'feeding' : 'walking';
      bird.changedAt = time;
    }
    const airborne = bird.mode === 'flying' || bird.mode === 'returning';
    bird.height += ((airborne ? 3.25 : 0) - bird.height) * Math.min(1, dt * 2.2);
    if (!airborne && bird.mode !== 'walking') continue;
    const home = Math.atan2(bird.homeX - bird.x, bird.homeZ - bird.z);
    if (bird.mode === 'returning') bird.facing = home;
    if (bird.mode === 'walking') bird.facing = Math.hypot(bird.x - bird.homeX, bird.z - bird.homeZ) > 2.9
      ? home : bird.facing + .34 * dt;
    const pace = bird.mode === 'flying' ? 4.2 : bird.mode === 'returning' ? 2.45 : .73;
    const x = bird.x + Math.sin(bird.facing) * pace * dt;
    const z = bird.z + Math.cos(bird.facing) * pace * dt;
    if (canStand(x, z)) {
      bird.x = x;
      bird.z = z;
    } else if (airborne) {
      bird.mode = 'returning';
      bird.facing = home;
      // Flight can cross boulders when returning to the home patch.
      bird.x += Math.sin(home) * 2.45 * dt;
      bird.z += Math.cos(home) * 2.45 * dt;
    } else bird.facing += 1;
  }
}

export function birdContact(state, birds, player, yaw, clearShot = () => true) {
  let contact;
  const ammunition = huntingAmmo(state);
  let closest = ammunition === 'arrows' ? 13 : 9;
  for (const bird of birds) {
    const dx = bird.x - player.x;
    const dz = bird.z - player.z;
    const distance = Math.hypot(dx, dz);
    if (bird.mode === 'down' && bird.height < .15 && distance < 2.1) return { type: 'harvest', bird };
    if (!ammunition || ['down', 'taken'].includes(bird.mode) || distance >= closest || distance === 0) continue;
    const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
    if (forward < distance * .88 || !clearShot(bird)) continue;
    closest = distance;
    contact = { type: 'hunt', bird };
  }
  return contact;
}

function huntingAmmo(state) {
  if (quantity(state, 'bow') && quantity(state, 'arrows')) return 'arrows';
  if (quantity(state, 'sling') && quantity(state, 'stone')) return 'stone';
  return null;
}

export function hunt(state, bird) {
  const ammunition = huntingAmmo(state);
  if (!ammunition || bird.mode === 'down' || bird.mode === 'taken' || !pay(state, { [ammunition]: 1 })) return false;
  bird.mode = 'down';
  return true;
}

export function harvest(state, bird) {
  if (bird.mode !== 'down') return false;
  if (!addItems(state, { game: 1, feathers: bird.kind === 'houbara' ? 3 : 2 })) return false;
  bird.mode = 'taken';
  bird.returnAt = state.time + 135;
  state.harvested++;
  return true;
}

export function prepareGame(state) {
  return exchangeItems(state, { game: 1 }, { meat: 1 });
}

export function lightFire(state, id) {
  if (id !== hearth.id && !state.buildings.some(building => building.id === id && building.type === 'fire')) return false;
  if (state.fires[id]?.job || state.fires[id]?.until > state.time || !pay(state, { wood: 1 })) return false;
  state.fires[id] = { until: state.time + 69 };
  return true;
}

export function cookIssue(state, id, recipe) {
  if (!cooking.includes(recipe)) return 'unavailableTarget';
  const fire = state.fires[id];
  if (!fire || fire.until <= state.time) return 'coldFire';
  if (fire.job) return 'cookingWait';
  if (fire.until < state.time + recipe.seconds) return 'flameFading';
  if (!canPay(state, recipe.cost)) return 'needMaterials';
  if (!packAfter(state, recipe.cost, { [recipe.item]: 1 })) return 'packFull';
  return null;
}

export function startCooking(state, id, recipe) {
  if (cookIssue(state, id, recipe)) return false;
  if (!pay(state, recipe.cost)) return false;
  state.fires[id].job = { item: recipe.item, finish: state.time + recipe.seconds };
  return true;
}

export function collectMeal(state, id) {
  const fire = state.fires[id];
  if (!fire?.job || fire.job.finish > state.time) return false;
  if (!addItems(state, { [fire.job.item]: 1 })) return false;
  delete fire.job;
  state.meals++;
  return true;
}
