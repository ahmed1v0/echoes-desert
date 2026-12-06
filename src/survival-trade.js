import { dayLength } from './survival.js';
import { addItems, exchangeItems, packAfter, pay } from './survival-inventory.js';
import { makeAnimal, maxLivestock, siteDistance } from './survival-camp.js';

const bargains = [
  { id: 'fodder', cost: { dates: 2 }, receive: { fiber: 4 } },
  { id: 'tea', cost: { herbs: 2 }, receive: { dates: 4, flour: 1 } },
  { id: 'grain', cost: { feathers: 2 }, receive: { flour: 3, rice: 2 } },
  { id: 'seeds', cost: { clay: 2 }, receive: { seeds: 2 } },
  { id: 'metal', cost: { wool: 2 }, receive: { metal: 2, fiber: 3 } },
  { id: 'sandstone', cost: { milk: 1 }, receive: { clay: 3, stone: 4 } },
  { id: 'goat', cost: { feathers: 4, dates: 3 }, animal: 'goat' },
  { id: 'sheep', cost: { dried: 1, clay: 3 }, animal: 'sheep' },
  { id: 'waterkeepers', cost: { clay: 2, herbs: 2 }, receive: { flour: 2, metal: 1 }, once: true }
];

export function availableTrades(state) {
  return bargains.filter(trade => trade.id !== 'waterkeepers' || state.discovered.includes('oasis'));
}

export function canTrade(state, trade) {
  const known = availableTrades(state).find(offer => offer.id === trade?.id);
  return Boolean(known && known === trade && (!trade.once || !state.completedRequest) &&
    (!trade.animal || state.livestock.length < maxLivestock) && packAfter(state, trade.cost, trade.receive));
}

export function barter(state, trade, player) {
  if (!canTrade(state, trade)) return false;
  if (!exchangeItems(state, trade.cost, trade.receive ?? {})) return false;
  if (trade.animal) {
    const animal = makeAnimal(state.nextAnimal++, trade.animal, player.x, player.z);
    animal.mode = 'following';
    animal.fedUntil = state.time + 115;
    state.livestock.push(animal);
    state.hasLivestock = true;
  }
  if (trade.once) state.completedRequest = true;
  state.trades++;
  return true;
}

export function sellLivestock(state, id, player) {
  const index = state.livestock.findIndex(animal => animal.id === id && animal.mode === 'following' &&
    siteDistance(animal, player) < 7);
  if (index < 0 || !addItems(state, { metal: 2, rice: 2 })) return false;
  state.livestock.splice(index, 1);
  state.trades++;
  return true;
}

const stops = [[3, 19], [8, 6], [28, -12], [39, -13], [49, -5]];
const offsets = stops.reduce((distances, stop, index) => {
  if (index) distances.push(distances[index - 1] + Math.hypot(stop[0] - stops[index - 1][0], stop[1] - stops[index - 1][1]));
  return distances;
}, [0]);

export function travelerPosition(time) {
  const hour = time % dayLength / dayLength * 24;
  const proportion = hour < 9 ? 0 : hour < 12 ? (hour - 9) / 3 : hour < 16 ? 1 : hour < 19 ? (19 - hour) / 3 : 0;
  const routeDistance = proportion * offsets.at(-1);
  const index = offsets.findIndex(distance => distance >= routeDistance);
  if (index <= 0) return { x: stops[0][0], z: stops[0][1], moving: false, open: hour >= 6 };
  const from = stops[index - 1];
  const to = stops[index];
  const fraction = (routeDistance - offsets[index - 1]) / (offsets[index] - offsets[index - 1]);
  const forward = hour < 12 ? 1 : -1;
  return {
    x: from[0] + (to[0] - from[0]) * fraction,
    z: from[1] + (to[1] - from[1]) * fraction,
    yaw: Math.atan2((to[0] - from[0]) * forward, (to[1] - from[1]) * forward),
    moving: proportion < 1,
    open: true
  };
}

export function milestones(state) {
  const built = type => state.buildings.some(building => building.type === type);
  return {
    day: state.time >= dayLength,
    water: state.foundWater,
    shelter: built('tent') || built('bed'),
    meal: state.meals > 0,
    hunt: state.harvested > 0,
    herd: state.hasLivestock,
    pen: built('pen'),
    oasis: state.discovered.includes('oasis') || state.discovered.includes('post'),
    trade: state.trades > 0,
    settlement: ['tent', 'fire', 'pen', 'market', 'cistern'].every(built) && state.discovered.length >= 4 &&
      state.livestock.filter(animal => animal.mode === 'penned').length >= 3 && state.trades >= 3
  };
}

export function campRank(state) {
  const goals = milestones(state);
  if (goals.settlement) return 3;
  if (goals.shelter && goals.oasis && (goals.meal || goals.trade || goals.herd)) return 2;
  if (goals.water || goals.hunt || goals.oasis || state.buildings.length) return 1;
  return 0;
}

export function tendPlot(state, building) {
  const readyAt = state.plots[building.id];
  if (readyAt !== undefined) {
    if (readyAt > state.time) return 'growing';
    if (!addItems(state, { dates: 2, herbs: 3, seeds: 1 })) return 'packFull';
    delete state.plots[building.id];
    return 'crop';
  }
  if (!pay(state, { seeds: 1, water: 1 })) return 'plantSupplies';
  state.plots[building.id] = state.time + 56;
  return 'planted';
}
