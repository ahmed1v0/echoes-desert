import { addItems, canPay, dayLength, pay, quantity } from './survival.js';

export const structures = {
  fire: { name: ['Campfire', 'موقد المخيّم'], size: [1.65, 1.55], cost: { stone: 4, wood: 2 } },
  tent: { name: ['Bayt sha’ar tent', 'بيت شعر'], size: [5, 3.8], cost: { wood: 5, fiber: 5 } },
  bed: { name: ['Sleeping mat', 'حصيرة للنوم'], size: [1.25, 2.2], cost: { fiber: 3 } },
  pen: { name: ['Livestock pen', 'حظيرة المواشي'], size: [5.8, 5.8], cost: { wood: 7, stone: 3 }, rank: 1 },
  cistern: { name: ['Water jar', 'جرّة ماء'], size: [1.5, 1.5], cost: { clay: 3, stone: 2 }, rank: 1 },
  store: { name: ['Provisions chest', 'صندوق المؤن'], size: [1.55, 1.3], cost: { wood: 4, fiber: 2 } },
  bench: { name: ['Crafting bench', 'منضدة الصناعة'], size: [2.1, 1.3], cost: { wood: 5, stone: 3 }, rank: 1 },
  lookout: { name: ['Raised lookout', 'برج المراقبة'], size: [3.1, 5.7], cost: { wood: 10, stone: 5, fiber: 4 }, rank: 2 },
  plot: { name: ['Seed bed', 'حوض الزراعة'], size: [2, 2.4], cost: { stone: 4, clay: 2 }, rank: 1 },
  market: { name: ['Trading shade', 'مظلّة التجارة'], size: [4.2, 3], cost: { wood: 9, fiber: 5, wool: 2 }, rank: 2 }
};
export const maxBuildings = 32;
export const maxLivestock = 12;
export const penCapacity = 4;

export const livestockNames = { sheep: ['Sheep', 'خروف'], goat: ['Goat', 'ماعز'] };

export function newLivestock() {
  return [
    makeAnimal(1, 'goat', 5.1, 10.6),
    makeAnimal(2, 'sheep', 2, 2.2),
    makeAnimal(3, 'goat', 26, -30),
    makeAnimal(4, 'sheep', -1.5, -48)
  ];
}

export function makeAnimal(id, kind, x, z) {
  return { id, kind, x, z, homeX: x, homeZ: z, facing: id, mode: 'wild', pen: null,
    fedUntil: 0, wateredUntil: 0, produceAt: 0, breedAt: 0, alarmUntil: 0, moving: false };
}

export function siteDistance(site, player) {
  return Math.hypot(site.x - player.x, site.z - player.z);
}

export function localPoint(building, x, z) {
  const cos = Math.cos(building.angle);
  const sin = Math.sin(building.angle);
  const dx = x - building.x;
  const dz = z - building.z;
  return [cos * dx - sin * dz, sin * dx + cos * dz];
}

export function worldPoint(building, x, z) {
  const cos = Math.cos(building.angle);
  const sin = Math.sin(building.angle);
  return [building.x + cos * x + sin * z, building.z - sin * x + cos * z];
}

export function inFootprint(building, x, z, margin = 0) {
  const [localX, localZ] = localPoint(building, x, z);
  const [width, depth] = structures[building.type].size;
  return Math.abs(localX) < width / 2 + margin && Math.abs(localZ) < depth / 2 + margin;
}

export function blocksMovement(building, x, z) {
  if (!inFootprint(building, x, z, .3)) return false;
  if (['tent', 'bed', 'lookout', 'market'].includes(building.type)) return false;
  if (building.type !== 'pen') return true;
  const [localX, localZ] = localPoint(building, x, z);
  return Math.abs(localX) > 2.55 || localZ < -2.55 || (localZ > 2.55 && Math.abs(localX) > .84);
}

export function lookoutHeight(buildings, x, z) {
  for (const building of buildings) {
    if (building.type !== 'lookout' || !inFootprint(building, x, z, -.05)) continue;
    const [localX, localZ] = localPoint(building, x, z);
    if (Math.abs(localX) > 1.17) continue;
    return Math.min(1.65, Math.max(0, (2.65 - localZ) * .67));
  }
  return 0;
}

export function canPlace(state, candidate, player, canStand, groundHeight, protectedSites) {
  if (!Object.hasOwn(structures, candidate.type) || state.buildings.length >= maxBuildings) return false;
  if (!canPay(state, structures[candidate.type].cost) || inFootprint(candidate, player.x, player.z, .7)) return false;
  // Sample corners, edges and the interior. Terrain collision proxies also protect the existing landmarks.
  const [width, depth] = structures[candidate.type].size;
  const center = groundHeight(candidate.x, candidate.z);
  for (const x of [-width / 2, 0, width / 2]) {
    for (const z of [-depth / 2, 0, depth / 2]) {
      const [px, pz] = worldPoint(candidate, x, z);
      if (!canStand(px, pz) || Math.abs(groundHeight(px, pz) - center) > .49 ||
        state.buildings.some(building => inFootprint(building, px, pz, .65))) return false;
    }
  }
  // Test in both directions so a smaller building cannot be covered by a larger one.
  return !state.buildings.some(building => inFootprint(candidate, building.x, building.z, .7)) &&
    !protectedSites.some(site => inFootprint(candidate, site.x, site.z, 1.1));
}

export function placeStructure(state, candidate, player, canStand, heightAt, protectedSites) {
  if (!canPlace(state, candidate, player, canStand, heightAt, protectedSites)) return null;
  pay(state, structures[candidate.type].cost);
  const building = { ...candidate, id: 'camp-' + (state.buildings.length + 1) };
  state.buildings.push(building);
  return building;
}

export function useStorage(state, building, item, taking) {
  if (building.type !== 'cistern' && building.type !== 'store') return false;
  if (!storageItems(building).includes(item)) return false;
  const stash = state.stashes[building.id] ??= {};
  const stored = { inventory: stash };
  if (taking) {
    if (item === 'water' && (!quantity(state, 'waterskin') || quantity(state, 'water') >= 5)) return false;
    if (!pay(stored, { [item]: 1 })) return false;
    addItems(state, { [item]: 1 });
    return true;
  }
  if (Object.values(stash).reduce((sum, amount) => sum + amount, 0) >= 24 || !pay(state, { [item]: 1 })) return false;
  addItems(stored, { [item]: 1 });
  return true;
}

export function storageItems(building) {
  return building.type === 'cistern' ? ['water'] :
    ['dates', 'flour', 'rice', 'grilled', 'flatbread', 'dried', 'stew', 'meat', 'milk', 'herbs', 'tea'];
}

export function sleepAtCamp(state) {
  const night = state.time % dayLength / dayLength;
  if ((night > .29 && night < .70) && state.needs.energy > 67) return false;
  const untilDawn = ((.275 - night + 1) % 1) * dayLength;
  state.time += night > .70 || night < .275 ? Math.max(21, untilDawn) : 30;
  state.needs.health = Math.min(100, state.needs.health + 20);
  state.needs.hunger = Math.max(0, state.needs.hunger - 13);
  state.needs.thirst = Math.max(0, state.needs.thirst - 18);
  state.needs.stamina = state.needs.energy = 100;
  return true;
}

export function animalAction(state, animal, action) {
  if (action === 'tame' && animal.mode === 'wild') {
    if (animal.alarmUntil > state.time) return false;
    if (!pay(state, { fiber: 1 })) return false;
    animal.mode = 'following';
    animal.fedUntil = state.time + 160;
    state.hasLivestock = true;
    return true;
  }
  if (action === 'lead' && animal.mode === 'penned') {
    animal.mode = 'following';
    animal.pen = null;
    return true;
  }
  if (action === 'feed' && animal.mode !== 'wild' && animal.fedUntil <= state.time + 35 && pay(state, { fiber: 1 })) {
    animal.fedUntil = state.time + 185;
    animal.produceAt = Math.max(animal.produceAt, state.time + 12);
    return true;
  }
  if (action === 'water' && animal.mode !== 'wild' && animal.wateredUntil <= state.time + 35 && pay(state, { water: 1 })) {
    animal.wateredUntil = state.time + 185;
    animal.produceAt = Math.max(animal.produceAt, state.time + 12);
    return true;
  }
  if (action === 'collect' && animal.mode === 'penned' && animal.fedUntil > state.time &&
      animal.wateredUntil > state.time && animal.produceAt <= state.time) {
    addItems(state, animal.kind === 'sheep' ? { wool: 2 } : { milk: 1 });
    animal.produceAt = state.time + 46;
    return true;
  }
  return false;
}

export function penAnimals(state, pen, player) {
  if (!atPenGate(pen, player)) return 0;
  const occupied = state.livestock.filter(animal => animal.pen === pen.id).length;
  const ready = state.livestock.filter(animal => animal.mode === 'following' && siteDistance(animal, player) < 6);
  const placed = ready.slice(0, Math.max(0, penCapacity - occupied));
  for (const [index, animal] of placed.entries()) {
    animal.mode = 'penned';
    animal.pen = pen.id;
    [animal.x, animal.z] = worldPoint(pen, (index + occupied) % 2 * 1.55 - .75, -1 + Math.floor((index + occupied) / 2) * 1.6);
  }
  return placed.length;
}

export function atPenGate(pen, player) {
  const [x, z] = localPoint(pen, player.x, player.z);
  return Math.abs(x) <= 1.65 && z >= 2 && z <= 4.15;
}

export function breedAnimals(state, pen) {
  const herd = state.livestock.filter(animal => animal.pen === pen.id);
  if (herd.length >= penCapacity || state.livestock.length >= maxLivestock) return false;
  const caredFor = herd.filter(animal => animal.fedUntil > state.time && animal.wateredUntil > state.time &&
    animal.breedAt <= state.time);
  const first = caredFor.find(animal => caredFor.some(other => animal !== other && animal.kind === other.kind));
  if (!first || !pay(state, { fiber: 2, water: 1 })) return false;
  const second = caredFor.find(animal => animal !== first && animal.kind === first.kind);
  const young = makeAnimal(state.nextAnimal++, first.kind, pen.x, pen.z);
  Object.assign(young, { mode: 'penned', pen: pen.id, breedAt: state.time + dayLength, fedUntil: state.time + 120, wateredUntil: state.time + 120, produceAt: state.time + 40 });
  first.breedAt = second.breedAt = state.time + dayLength;
  state.livestock.push(young);
  return true;
}

export function stepLivestock(state, dt, player, canStand, night) {
  for (const animal of state.livestock) {
    animal.moving = false;
    const cycle = state.time + animal.id * 7.1;
    const resting = night > .8 || cycle % 12 < 5;
    let x = animal.homeX + Math.sin(cycle * .14) * 2;
    let z = animal.homeZ + Math.cos(cycle * .12) * 2;
    let pace = .8;
    if (animal.mode === 'following') {
      if (siteDistance(animal, player) < 1.8 + animal.id % 3 * .45) continue;
      x = player.x;
      z = player.z;
      pace = siteDistance(animal, player) > 5.5 ? 4.35 : 2.9;
    } else if (animal.alarmUntil > state.time) {
      x = animal.homeX;
      z = animal.homeZ;
      pace = 4.5;
    } else {
      if (resting) continue;
      const pen = state.buildings.find(building => building.id === animal.pen);
      if (pen) [x, z] = worldPoint(pen, Math.sin(cycle * .2) * 1.9, Math.cos(cycle * .17) * 1.8);
    }
    const distance = Math.hypot(x - animal.x, z - animal.z);
    if (distance < .18) continue;
    animal.facing = Math.atan2(x - animal.x, z - animal.z);
    const travel = Math.min(pace * dt, distance);
    const nextX = animal.x + Math.sin(animal.facing) * travel;
    const nextZ = animal.z + Math.cos(animal.facing) * travel;
    if (canStand(nextX, nextZ)) {
      animal.x = nextX;
      animal.z = nextZ;
      animal.moving = true;
    } else if (animal.mode === 'following') {
      const turn = animal.id % 2 ? 1 : -1;
      for (const angle of [.85 * turn, -.85 * turn, 1.55 * turn, -1.55 * turn]) {
        const detour = animal.facing + angle;
        const detourX = animal.x + Math.sin(detour) * travel;
        const detourZ = animal.z + Math.cos(detour) * travel;
        if (!canStand(detourX, detourZ)) continue;
        Object.assign(animal, { x: detourX, z: detourZ, facing: detour, moving: true });
        break;
      }
    }
  }
}
