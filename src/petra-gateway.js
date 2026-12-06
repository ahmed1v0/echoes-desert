export const petraGateways = {
  valley: { position: [-14, -45.8], radius: 1.75, angle: 0, destination: 'petra' },
  petra: { position: [0, 17.15], radius: 1.55, angle: Math.PI, destination: 'valley' }
};

export function nearbyPetraGateway(region, position) {
  const gateway = petraGateways[region];
  if (!gateway) return undefined;
  const [x, z] = gateway.position;
  return Math.hypot(position.x - x, position.z - z) < gateway.radius ? gateway : undefined;
}
