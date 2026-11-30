export function relativeBearing({ x, z }, [targetX, targetZ], yaw) {
  if (x === targetX && z === targetZ) return 'ahead';
  const target = Math.atan2(x - targetX, z - targetZ);
  const turn = target - yaw;
  const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const angle = Math.abs(shortestTurn);
  if (angle < Math.PI / 6) return 'ahead';
  if (angle > Math.PI * 3 / 4) return 'behind';
  return shortestTurn > 0 ? 'left' : 'right';
}
