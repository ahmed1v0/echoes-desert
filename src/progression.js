export const valleyLandmarkIds = ['pillars', 'arch', 'split', 'lookout'];

export const outfits = {
  valley: { cloth: '#395f68', wrap: '#c8b28e' },
  survey: { cloth: '#873f4b', wrap: '#ddab83' },
  rider: { cloth: '#576342', wrap: '#c5a76c' }
};

export function hasOutfit(id, profile) {
  return id === 'valley' || (id === 'survey' && profile.surveyComplete) || (id === 'rider' && profile.raceBestMs !== null);
}

export function expeditionProgress(profile) {
  const valley = profile.valleyLandmarks.length > 0;
  const petra = profile.treasuryDiscovered;
  const raced = profile.raceBestMs !== null;
  const rewards = [
    [profile.valleyLandmarks.length, 25, 8],
    [profile.echoes.length, 15, 5],
    [profile.completedChallenges.length, 35, 10],
    [Number(profile.complete), 45, 15],
    [Number(petra), 45, 15],
    [Number(profile.surveyComplete), 70, 25],
    [Number(raced), 75, 25]
  ];
  const xp = rewards.reduce((total, [count, value]) => total + count * value, 0);
  const coins = rewards.reduce((total, [count, , value]) => total + count * value, 0);
  return {
    xp, coins, level: 1 + Math.floor(xp / 100), regions: Number(valley) + Number(petra),
    achievements: {
      first: valley || petra, petra, runner: raced, treasure: profile.surveyComplete, jordan: valley && petra
    }
  };
}

export const progressCopy = {
  en: {
    title: 'Explorer profile', achievements: 'Achievements', outfit: 'Outfit', explore: 'Explore world',
    stats: (level, xp, coins) => `Level ${level} · ${xp} XP · ${coins} coins`,
    discoveries: (regions, count) => `Regions ${regions} / 2 · Landmarks ${count} / 5`,
    missions: (count) => `Completed journeys ${count} / 3`,
    names: { first: 'First Steps', petra: 'Petra Explorer', runner: 'Desert Runner', treasure: 'Treasure Hunter', jordan: 'Jordan Explorer' },
    goals: {
      first: 'Discover a landmark.', petra: 'Discover Petra’s Treasury.', runner: 'Finish the Wadi Rum timed ride.',
      treasure: 'Recover the surveyor’s pottery replica.', jordan: 'Discover landmarks in both regions.'
    },
    options: { valley: 'Valley blue', survey: 'Petra rose', rider: 'Rider olive' },
    unlock: { survey: 'Complete the Waterkeepers’ Survey', rider: 'Finish the Wadi Rum timed ride' },
    locked: 'Locked', earned: 'Earned', found: 'Discovered', unknown: 'Undiscovered',
    reward: (xp, coins) => `+${xp} XP · +${coins} coins`
  },
  ar: {
    title: 'ملفّ المستكشف', achievements: 'الإنجازات', outfit: 'الزيّ', explore: 'استكشف العالم',
    stats: (level, xp, coins) => `المستوى ${level} · الخبرة ${xp} · العملات ${coins}`,
    discoveries: (regions, count) => `المناطق: ${regions} / ٢ · المعالم: ${count} / ٥`,
    missions: count => `الرحلات المكتملة: ${count} / ٣`,
    names: { first: 'الخطوات الأولى', petra: 'مستكشف البترا', runner: 'متسابق الصحراء', treasure: 'صائد الكنوز', jordan: 'مستكشف الأردن' },
    goals: {
      first: 'اكتشف معلمًا.', petra: 'اكتشف خزنة البترا.', runner: 'أكمل سباق وادي رم.',
      treasure: 'اعثر على القطعة الفخارية التي تركها المسّاح.', jordan: 'اكتشف معالم في المنطقتين.'
    },
    options: { valley: 'أزرق الوادي', survey: 'ورديّ البترا', rider: 'أخضر الفارس' },
    unlock: { survey: 'أكمل مسح درب المياه', rider: 'أكمل سباق وادي رم' },
    locked: 'مقفل', earned: 'مكتسب', found: 'مُكتشف', unknown: 'غير مُكتشف',
    reward: (xp, coins) => `+${xp} خبرة · +${coins} عملة`
  }
};
