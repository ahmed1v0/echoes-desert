export const raceLimitMs = 45000;
export const raceSpawn = [12, 30];
export const raceGates = [[21, 30], [36, 33], [51, 28], [48, 18], [33, 18], [23, 25], [11, 27]];
export const raceObstacles = [[28.5, 27.4], [44, 25], [39.5, 21.1], [26, 21.6]];
export const gateRadius = 2.8;

export function newRace() {
  return { gate: 0, elapsedMs: 0, result: 'running' };
}

export function advanceRace(race, x, z, elapsedMs) {
  if (race.result !== 'running') return false;
  race.elapsedMs = Math.min(raceLimitMs, race.elapsedMs + elapsedMs);
  if (race.elapsedMs === raceLimitMs) {
    race.result = 'timeout';
    return false;
  }
  const [gateX, gateZ] = raceGates[race.gate];
  if ((x - gateX) ** 2 + (z - gateZ) ** 2 > gateRadius ** 2) return false;
  race.gate++;
  if (race.gate === raceGates.length) race.result = 'win';
  return true;
}

export const raceCopy = {
  en: {
    name: 'Wadi Rum Timed Ride', start: 'Start ride', replay: 'Ride again', leave: 'Abandon ride',
    instructions: 'Ride through seven gates in order within 45 seconds. Follow the lit gate, gallop on the straights, and steer around the rock piles. The clock pauses when a menu opens.',
    progress: (count) => `Gates ${count} / 7`, timeLeft: (seconds) => `${seconds} s left`,
    win: 'Course complete', timeout: 'Time expired', reward: 'Race ribbon earned.',
    best: time => `Personal best ${time} s`, time: time => `Finish time ${time} s`
  },
  ar: {
    name: 'سباق وادي رم', start: 'ابدأ السباق', replay: 'أعِد السباق', leave: 'انسحب من السباق',
    instructions: 'اعبر البوابات السبع بالترتيب خلال ٤٥ ثانية. اتبع البوابة المضيئة، وأسرع على المقاطع المستقيمة، وتجنّب أكوام الصخور. تتوقّف الساعة عند فتح القائمة.',
    progress: (count) => `البوابات: ${count} / 7`, timeLeft: (seconds) => `متبقٍّ ${seconds} ث`,
    win: 'أكملت المسار', timeout: 'انتهى الوقت', reward: 'حصلت على شارة السباق.',
    best: time => `أفضل زمن: ${time} ث`, time: time => `زمن الوصول: ${time} ث`
  }
};
