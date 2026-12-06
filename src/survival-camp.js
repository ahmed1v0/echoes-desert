import { dayLength, restoreNeeds, tuning } from './survival.js';
import { addItems, canPay, items, knownItem, packAfter, pay, planItems } from './survival-inventory.js';

export const structures = {
  fire: { name: ['Campfire', 'موقد المخيّم'], size: [1.65, 1.55], cost: { fireKit: 1 } },
  tent: { name: ['Bayt sha’ar tent', 'بيت شعر'], size: [5, 3.8], cost: { wood: 3, fiber: 2, shelterCover: 1 } },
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
  if (![candidate.x, candidate.z, candidate.angle].every(Number.isFinite)) return false;
  if (!canPay(state, structures[candidate.type].cost) || inFootprint(candidate, player.x, player.z, .7)) return false;
  const [width, depth] = structures[candidate.type].size;
  const center = groundHeight(candidate.x, candidate.z);
  for (const x of [-width / 2, 0, width / 2]) {
    for (const z of [-depth / 2, 0, depth / 2]) {
      const [px, pz] = worldPoint(candidate, x, z);
      if (!canStand(px, pz) || Math.abs(groundHeight(px, pz) - center) > .49) return false;
    }
  }
  return !state.buildings.some(building => footprintsOverlap(candidate, building)) &&
    !protectedSites.some(site => inFootprint(candidate, site.x, site.z, 1.1));
}

function footprintsOverlap(a, b) {
  const [aw, ad] = structures[a.type].size;
  const [bw, bd] = structures[b.type].size;
  const cos = Math.abs(Math.cos(a.angle - b.angle));
  const sin = Math.abs(Math.sin(a.angle - b.angle));
  const [ax, az] = localPoint(a, b.x, b.z);
  const [bx, bz] = localPoint(b, a.x, a.z);
  const gap = .55;
  return Math.abs(ax) < (aw + bw * cos + bd * sin) / 2 + gap &&
    Math.abs(az) < (ad + bw * sin + bd * cos) / 2 + gap &&
    Math.abs(bx) < (bw + aw * cos + ad * sin) / 2 + gap &&
    Math.abs(bz) < (bd + aw * sin + ad * cos) / 2 + gap;
}

export function placeStructure(state, candidate, player, canStand, heightAt, protectedSites) {
  if (!canPlace(state, candidate, player, canStand, heightAt, protectedSites)) return null;
  if (!pay(state, structures[candidate.type].cost)) return null;
  const building = { ...candidate, id: 'camp-' + (state.buildings.length + 1) };
  state.buildings.push(building);
  return building;
}

function storageTransfer(state, building, item, taking) {
  if (!canStore(building, item) || !state.buildings.includes(building)) return null;
  const one = { [item]: 1 };
  const inventory = taking ? packAfter(state, {}, one) : packAfter(state, one);
  const stash = planItems(state.stashes[building.id] ?? {}, taking ? one : {}, taking ? {} : one, { storage: true });
  return inventory && stash ? { inventory, stash } : null;
}

export const canUseStorage = (state, building, item, taking) => Boolean(storageTransfer(state, building, item, taking));

export function useStorage(state, building, item, taking) {
  const transfer = storageTransfer(state, building, item, taking);
  if (!transfer) return false;
  state.inventory = transfer.inventory;
  state.stashes[building.id] = transfer.stash;
  return true;
}

export function storageItems(building) {
  return Object.keys(items).filter(id => canStore(building, id));
}

export function canStore(building, item) {
  return knownItem(item) && (building.type === 'cistern' ? item === 'water' : building.type === 'store' && item !== 'water');
}

export function sleepAtCamp(state) {
  const night = state.time % dayLength / dayLength;
  if ((night > .29 && night < .70) && state.needs.energy > 67) return false;
  const untilDawn = ((.275 - night + 1) % 1) * dayLength;
  state.time += night > .70 || night < .275 ? Math.max(21, untilDawn) : 30;
  restoreNeeds(state, { health: 20, hunger: -13, thirst: -18, stamina: tuning.maxNeed, energy: tuning.maxNeed });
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
    if (!addItems(state, animal.kind === 'sheep' ? { wool: 2 } : { milk: 1 })) return false;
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
