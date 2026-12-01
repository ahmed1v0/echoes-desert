import world from '../data/world.json' with { type: 'json' };

export function isStoneFooting(x, z) {
  return world.stoneFooting.some(({ position: [centerX, centerZ], radii: [radiusX, radiusZ] }) =>
    ((x - centerX) / radiusX) ** 2 + ((z - centerZ) / radiusZ) ** 2 < 1);
}
