import { damage } from './survival.js';
import { addItems } from './survival-inventory.js';
import { siteDistance } from './survival-camp.js';

export const survivalBounds = [-147, 118, -155, 64];

export const sites = [
  {
    id: 'oasis', x: 16, z: -31, radius: 7,
    name: ['Waterkeepers’ oasis', 'واحة السقّائين'],
    note: [
      'Reeds mark the low spring. Someone repaired the stone rim with a different kind of clay.',
      'يحدّد القصب موضع النبع المنخفض. رمّم أحدهم الحافة الحجرية بطين مختلف.'
    ],
    reward: { herbs: 2 }
  },
  {
    id: 'oldCamp', x: -45, z: -12, radius: 6,
    name: ['Abandoned camp', 'مخيّم مهجور'],
    note: [
      'Tent stones, a burned hearth and an empty tether mark where a family once camped.',
      'تدلّ أثقال الخيمة وبقايا الموقد وحلقة الربط على مكان أقامت فيه أسرة.'
    ],
    reward: { wood: 3, fiber: 2 }
  },
  {
    id: 'cave', x: -43.7, z: -73.5, radius: 6,
    name: ['The cool cave', 'الكهف البارد'],
    note: [
      'A rocky overhang keeps its shade through the hottest hours. Footprints end beside the seep.',
      'تبقى الصخرة البارزة ظليلة في أشدّ ساعات الحرّ. تنتهي آثار الأقدام عند رشح الماء.'
    ],
    reward: { stone: 3, clay: 2 }
  },
  {
    id: 'ruins', x: -70, z: -110, radius: 7,
    name: ['Wayside ruins', 'آثار على الدرب'],
    note: [
      'A worn channel once carried runoff to a cistern. The collapsed wall still follows the slope of the stone.',
      'كانت القناة البالية تسوق مياه السيل إلى صهريج. ما زال الجدار المتهدّم يتبع ميل الصخر.'
    ],
    reward: { metal: 2, clay: 3 }
  },
  {
    id: 'shelter', x: 15, z: -99, radius: 7,
    name: ['Ridge shelter', 'ملجأ الحافّة'],
    note: [
      'A low dry-stone wall breaks the wind. The valley and the way toward the ruins are both visible from here.',
      'يصدّ جدار حجري منخفض الريح. من هنا يظهر الوادي والطريق المؤدّي إلى الآثار.'
    ],
    reward: { fiber: 3, metal: 1 }
  },
  {
    id: 'post', x: 48, z: -3, radius: 8,
    name: ['Caravan trading post', 'محطّة تجارة القوافل'],
    note: [
      'Water jars stand under the shade. Worn paths lead west to the spring and east to the dunes.',
      'تحت الظلّ جرار ماء. تقود المسالك غربًا إلى النبع وشرقًا إلى الكثبان.'
    ],
    reward: { flour: 2, rice: 1 }
  },
  {
    id: 'dunes', x: 89, z: 21, radius: 10,
    name: ['Eastern dunes', 'الكثبان الشرقيّة'],
    note: [
      'Low dunes offer little shelter. Camel tracks lead back toward the trading post.',
      'لا تستر الكثبان المنخفضة كثيرًا من الريح. تعود آثار الإبل نحو المحطّة.'
    ],
    reward: { dates: 3 }
  },
  {
    id: 'wadi', x: -21, z: -43, radius: 8,
    name: ['Seasonal wadi', 'الوادي الموسميّ'],
    note: [
      'Seeds and herbs grow where floodwater once settled between the rocks.',
      'تنبت البذور والأعشاب حيث استقرّت مياه السيل بين الصخور.'
    ],
    reward: { herbs: 3, fiber: 2 }
  }
];

export const regions = {
  trail: ['Rocky valley', 'الوادي الصخريّ'],
  oasis: ['Oasis', 'الواحة'],
  dunes: ['Sand dunes', 'الكثبان الرمليّة'],
  ridge: ['Sandstone ridge', 'الحافّة الرمليّة'],
  wadi: ['Wadi and scrub', 'الوادي والشجيرات'],
  mesa: ['Western mesa', 'الهضبة الغربيّة']
};

export function regionAt(x, z) {
  if (Math.hypot(x - 16, z + 31) <= 13) return 'oasis';
  if (x >= 60) return 'dunes';
  if (z < -72 && x > -34) return 'ridge';
  if (x < -37) return 'mesa';
  if (z < -29) return 'wadi';
  return 'trail';
}

export function discover(state, player) {
  const site = sites.find(site => !state.discovered.includes(site.id) && Math.hypot(player.x - site.x, player.z - site.z) < site.radius);
  if (!site) return null;
  state.discovered.push(site.id);
  if (!addItems(state, site.reward)) state.pendingRewards.push(site.id);
  return site;
}

export function claimDiscoveryReward(state, player) {
  const site = sites.find(site => state.pendingRewards.includes(site.id) && siteDistance(site, player) < site.radius);
  if (!site || !addItems(state, site.reward)) return null;
  state.pendingRewards = state.pendingRewards.filter(id => id !== site.id);
  return site;
}

export function naturalShelter(player) {
  return sites.some(site => (site.id === 'cave' || site.id === 'shelter') &&
    Math.hypot(player.x - site.x, player.z - site.z) < 3.8);
}

export function newWildlife() {
  return [
    ['camel', 85, 19], ['camel', 93, 16], ['fox', -26, -42],
    ['wolf', -57, -22], ['wolf', 29, -61], ['snake', 69, 24], ['snake', -72, -87]
  ].map(([kind, x, z], id) => ({ id, kind, x, z, homeX: x, homeZ: z, facing: id, alarmUntil: 0 }));
}

export function activeWildlife(animal, time, night) {
  if (animal.kind === 'wolf' || animal.kind === 'fox') return night > .42;
  return animal.kind === 'camel' || (night < .55 && time % 7 < 5);
}

export function scarePredator(animal, time) {
  animal.alarmUntil = time + 20;
}

export function stepWildlife(wildlife, state, dt, player, canStand, climate, sheltered) {
  let danger;
  for (const animal of wildlife) {
    const { kind, homeX, homeZ } = animal;
    if (!activeWildlife(animal, state.time, climate.night)) continue;
    if (siteDistance(animal, player) > 46 && kind !== 'camel') continue;
    const time = state.time + animal.id * 13.1;
    let target = { x: homeX + Math.cos(time * .04) * 6, z: homeZ + Math.sin(time * .045) * 5 };
    let pace = kind === 'camel' ? .68 : kind === 'snake' ? .47 : 1.38;
    const distance = siteDistance(animal, player);
    const wary = kind === 'fox' || kind === 'camel' || animal.alarmUntil > state.time;
    let vulnerable;
    if (wary && distance < (kind === 'camel' ? 4 : 9)) {
      target = { x: animal.x * 2 - player.x, z: animal.z * 2 - player.z };
      pace *= 1.7;
    } else if (kind === 'wolf' && animal.alarmUntil <= state.time) {
      vulnerable = state.livestock.find(livestock => livestock.mode === 'following' && siteDistance(livestock, animal) < 14);
      if (vulnerable || (distance < 11 && !sheltered && climate.storm < .65)) {
        target = vulnerable ?? player;
        pace = 3.1;
      }
      if (vulnerable && siteDistance(vulnerable, animal) < 2) {
        vulnerable.mode = 'wild';
        vulnerable.alarmUntil = state.time + 17;
        vulnerable.pen = null;
        scarePredator(animal, state.time);
        danger = 'herdSpooked';
      }
    }
    const travel = Math.min(siteDistance(animal, target), dt * pace);
    animal.facing = Math.atan2(target.x - animal.x, target.z - animal.z);
    const x = animal.x + Math.sin(animal.facing) * travel;
    const z = animal.z + Math.cos(animal.facing) * travel;
    if (canStand(x, z)) Object.assign(animal, { x, z });
    if (!sheltered && (kind === 'wolf' || kind === 'snake') && distance < 1.6 && animal.alarmUntil <= state.time) {
      damage(state, kind === 'wolf' ? 13 : 8);
      scarePredator(animal, state.time);
      danger = kind === 'snake' ? 'snakeBite' : 'wolfBite';
    }
  }
  return danger;
}
