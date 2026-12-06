export const dayLength = 420;

const smooth = value => {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
};

export function weatherAt(time) {
  const day = Math.floor(time / dayLength);
  const phase = time % dayLength;
  const gustStart = 174 + day % 4 * 8;
  const stormStart = 216 + day % 4 * 9;
  const gust = smooth((phase - gustStart) / 12) * (1 - smooth((phase - gustStart - 18) / 14));
  const storm = day % 3 !== 2
    ? smooth((phase - stormStart) / 14) * (1 - smooth((phase - stormStart - 35) / 18)) : 0;
  return { storm, wind: .15 + Math.max(gust * .47, storm * .85), kind: storm > .22 ? 'storm' : gust > .3 ? 'wind' : 'clear' };
}
