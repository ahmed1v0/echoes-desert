export const campTrough = [5.7, 20.5];
export const goatTrail = [[5.1, 10.6], [5.5, 14.0], [6.3, 17.1], [6.1, 20.1]];
export const campSupplyIds = ['waterskin', 'provisions'];
const supplySpots = [
  [[-4.4, 15.9], [7.3, 24.5]],
  [[-5.6, 13.4], [6.0, 26.4]],
  [[6.0, 25.7], [-3.8, 15.2]]
];

export function startCampDay(day) {
  const [waterskin, provisions] = supplySpots[(day - 1) % supplySpots.length];
  return {
    day, supplies: { waterskin, provisions }, collected: new Set(),
    goat: 'loose', started: false, complete: false
  };
}

export function campTask(camp) {
  if (camp.complete) return 'complete';
  if (!camp.started) return 'brief';
  if (camp.goat === 'following') return 'lead';
  if (camp.goat === 'home') return 'feed';
  if (camp.collected.size < campSupplyIds.length) return 'supplies';
  if (camp.goat === 'loose') return 'goat';
  return 'deliver';
}

export function doCampAction(camp, action) {
  if (action === 'guide') {
    if (!camp.started) {
      camp.started = true;
      return 'brief';
    }
    if (campTask(camp) === 'deliver') {
      camp.complete = true;
      return 'complete';
    }
    return 'checklist';
  }
  if (!camp.started || camp.complete) return;
  if (Object.hasOwn(camp.supplies, action) && !camp.collected.has(action)) {
    camp.collected.add(action);
    return action;
  }
  if (action === 'goat' && camp.goat === 'loose') camp.goat = 'following';
  else if (action === 'arrive' && camp.goat === 'following') camp.goat = 'home';
  else if (action === 'feed' && camp.goat === 'home') camp.goat = 'fed';
  else return;
  return action;
}
