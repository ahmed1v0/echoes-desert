export const petraSpawn = [0, 15];
export const surveyor = [1.8, 12];
export const surveyMarks = [
  { id: 'water', position: [-2.1, 4] },
  { id: 'stone', position: [-2, -12] },
  { id: 'sun', position: [7.8, -29] }
];
export const surveyTable = [10, -32];
export const surveyCache = [14.3, -36];

export function gorge(z) {
  const plaza = Math.max(0, Math.min(1, (-z - 18) / 10));
  return {
    center: 1.7 * Math.sin((z - 15) * .13) * (1 - plaza),
    width: 4.2 + plaza * 14
  };
}

export function petraGround(x, z) {
  return .11 * Math.sin(x * .38) * Math.sin(z * .25);
}

export function canWalkPetra(x, z) {
  const { center, width } = gorge(z);
  return z >= -42 && z <= 18 && Math.abs(x - center) <= width - .65;
}

export function newSurvey() {
  return { started: false, marks: new Set(), sequence: 0, opened: false, complete: false };
}

export function readMark(survey, id) {
  if (!survey.started || !surveyMarks.some(mark => mark.id === id) || survey.marks.has(id)) return false;
  survey.marks.add(id);
  return true;
}

export function turnSurveyDial(survey, id) {
  if (survey.marks.size !== surveyMarks.length || survey.opened) return 'locked';
  if (surveyMarks[survey.sequence].id !== id) {
    survey.sequence = 0;
    return 'reset';
  }
  survey.sequence++;
  if (survey.sequence < surveyMarks.length) return 'aligned';
  survey.opened = true;
  return 'opened';
}

export function claimSurveyCache(survey) {
  if (!survey.opened || survey.complete) return false;
  survey.complete = true;
  return true;
}

export const petraCopy = {
  en: {
    expedition: 'World map', valley: 'Wadi Rum', petra: 'Petra', travel: 'Choose a destination',
    valleySummary: 'Red sandstone, a trail camp, and the climb to the valley lookout.',
    petraSummary: 'Follow the Siq to the Treasury and help a surveyor trace Petra’s waterworks.',
    current: 'Current region', visit: 'Travel', dismount: 'Dismount before traveling.',
    guide: 'Speak with the surveyor', guidePrompt: '{input} · Speak with the surveyor',
    findMarks: 'Trace the three survey marks', tableObjective: 'Align the survey dials', cacheObjective: 'Find the cache in the east alcove',
    complete: 'Survey complete', marks: (count) => `Survey marks ${count} / 3`,
    survey: 'The Waterkeepers’ Survey',
    intro: 'The Nabataeans cut channels into both sides of the Siq. I left three replica marks along their route. Look beside the channel, at the gorge bend, and on the east side of the Treasury court.',
    order: 'On my survey board, follow the water from the channel into the stone cistern, then turn to the sun as you emerge into the court.',
    start: 'Begin survey', replay: 'Survey again', keepExploring: 'Keep exploring', back: 'Back',
    markPrompt: '{input} · Read survey mark', tablePrompt: '{input} · Inspect the survey board', cachePrompt: '{input} · Open the survey cache',
    names: { water: 'Water', stone: 'Stone', sun: 'Sun' },
    marker: { water: 'Water · A channel carries water along the gorge.', stone: 'Stone · A cistern stores the water.', sun: 'Sun · The gorge opens into daylight.' },
    needMarks: 'Read all three marks before trying the dials.', dialHint: 'Select the dials in the order described by the surveyor.',
    dialStep: (count) => `Dials aligned ${count} / 3`, wrong: 'The dials slipped back. Try the sequence again.',
    unlocked: 'The survey is aligned. Look for the lit alcove east of the court.',
    cache: 'You recovered the surveyor’s pottery replica.', souvenir: 'Pottery replica added to your discoveries.',
    treasury: 'Al-Khazna · The Treasury',
    history: 'The Nabataeans carved this two-story facade into the sandstone. The building is generally understood to have served a funerary purpose.',
    discovery: 'Landmark discovered · The Treasury'
  },
  ar: {
    expedition: 'خريطة العالم', valley: 'وادي رم', petra: 'البترا', travel: 'اختر وجهتك',
    valleySummary: 'صخور رملية حمراء ومخيّم ودرب يصعد إلى مطلّ الوادي.',
    petraSummary: 'اسلك السيق إلى الخزنة وساعد المسّاح على تتبّع قنوات البترا.',
    current: 'موقعك الحالي', visit: 'السفر', dismount: 'انزل عن الحصان قبل السفر.',
    guide: 'تحدّث إلى المسّاح', guidePrompt: '{input} · تحدّث إلى المسّاح',
    findMarks: 'تتبّع علامات المسح الثلاث', tableObjective: 'رتّب أقراص المسح', cacheObjective: 'اعثر على الصندوق في التجويف الشرقي',
    complete: 'اكتمل المسح', marks: (count) => `علامات المسح: ${count} / 3`,
    survey: 'مسح درب المياه',
    intro: 'حفر الأنباط قنوات على جانبي السيق. وضعت ثلاث علامات على طول هذا الدرب. ابحث بجانب القناة وعند منعطف السيق وفي الجانب الشرقي من ساحة الخزنة.',
    order: 'على لوحة المسح، اتبع الماء من القناة إلى الخزّان الحجري، ثم اتّجه نحو الشمس عند الخروج إلى الساحة.',
    start: 'ابدأ المسح', replay: 'أعِد المسح', keepExploring: 'تابع الاستكشاف', back: 'رجوع',
    markPrompt: '{input} · اقرأ علامة المسح', tablePrompt: '{input} · افحص لوحة المسح', cachePrompt: '{input} · افتح صندوق المسح',
    names: { water: 'الماء', stone: 'الحجر', sun: 'الشمس' },
    marker: { water: 'الماء · قناة تنقل الماء على امتداد السيق.', stone: 'الحجر · خزّان حجري يحفظ الماء.', sun: 'الشمس · ينفتح السيق على ضوء النهار.' },
    needMarks: 'اقرأ العلامات الثلاث قبل تجربة الأقراص.', dialHint: 'اختر الأقراص بالترتيب الذي وصفه المسّاح.',
    dialStep: (count) => `الأقراص المرتّبة: ${count} / 3`, wrong: 'عادت الأقراص إلى وضعها الأول. جرّب الترتيب مرة أخرى.',
    unlocked: 'رتّبت الأقراص. ابحث عن التجويف المضيء شرق الساحة.',
    cache: 'عثرت على القطعة الفخارية التي تركها المسّاح.', souvenir: 'أُضيفت القطعة الفخارية إلى اكتشافاتك.',
    treasury: 'الخزنة',
    history: 'نحت الأنباط هذه الواجهة ذات الطابقين في الصخر الرملي. ويرجّح الباحثون أن المبنى استُخدم لأغراض جنائزية.',
    discovery: 'معلم جديد · الخزنة'
  }
};
