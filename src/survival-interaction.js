import { resources } from './survival.js';
import { atPenGate, siteDistance } from './survival-camp.js';
import { activeWildlife } from './survival-expedition.js';
import { birdContact, hearth } from './survival-hunt.js';

export function survivalContact(state, player, { wildlife, birds, traveler, night, yaw, obstacles }) {
  const wolf = wildlife.find(animal => animal.kind === 'wolf' && animal.alarmUntil <= state.time &&
    activeWildlife(animal, state.time, night) && siteDistance(animal, player) < 5);
  if (wolf) return { type: 'wolf', animal: wolf };
  let nearest;
  let distance = 2.55;
  for (const site of resources) {
    if ((state.gathered[site.id] ?? 0) > state.time) continue;
    const current = Math.hypot(site.x - player.x, site.z - player.z);
    if (current < distance) {
      nearest = site;
      distance = current;
    }
  }
  let target = nearest && { type: 'resource', site: nearest };
  for (const site of [hearth, ...state.buildings]) {
    const type = site.type ?? 'fire';
    if (type === 'pen' && atPenGate(site, player)) return { type, building: site };
    const current = siteDistance(site, player);
    const radius = type === 'pen' || type === 'tent' ? 3.55 : 2.5;
    if (current > radius || (target && current > distance) || type === 'lookout') continue;
    distance = current;
    target = { type, building: site };
  }
  for (const animal of state.livestock) {
    const current = siteDistance(animal, player);
    if (current >= Math.min(distance, 2.25)) continue;
    distance = current;
    target = { type: 'animal', animal };
  }
  if (siteDistance(traveler, player) < Math.min(distance, 2.75)) return { type: 'trader' };
  return target ?? birdContact(state, birds, player, yaw, bird => clearShot(player, bird, obstacles));
}

function clearShot(player, bird, obstacles) {
  if (bird.height > 1.8) return true;
  const dx = bird.x - player.x;
  const dz = bird.z - player.z;
  const lengthSquared = dx ** 2 + dz ** 2;
  return !obstacles.some(obstacle => {
    const ratio = ((obstacle.x - player.x) * dx + (obstacle.z - player.z) * dz) / lengthSquared;
    return ratio > .08 && ratio < .97 &&
      Math.hypot(player.x + dx * ratio - obstacle.x, player.z + dz * ratio - obstacle.z) < obstacle.radius;
  });
}
