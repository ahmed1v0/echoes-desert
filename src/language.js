import arabicMission from '../data/mission.json';
import englishMission from '../data/mission.en.json';

const ar = {
  title: 'أصداء الصحراء', subtitle: 'Echoes of the Desert', location: 'وادي مستوحى من وادي رم، الأردن',
  tagline: 'اتبع وصف الدليل واقرأ معالم الوادي حتى تصل إلى المطلّ.',
  play: 'العب منفردًا', freePlay: 'استكشف الوادي', settings: 'الإعدادات', pause: 'إيقاف مؤقت',
  keyboardHelp: 'لوحة مفاتيح وفأرة', move: 'الحركة', look: 'النظر بالفأرة أو الأسهم',
  talk: 'التفاعل', clues: 'الوصف', holdSprint: 'اضغط مطولًا للركض', toggleSprint: 'اضغط لتبديل الركض',
  preparing: 'جارٍ تهيئة المشهد…', loading: 'جارٍ تحميل الوادي…',
  retry: 'تعذّر تحميل الوادي. اضغط زر اللعب للمحاولة مجددًا.',
  graphicsUnavailable: 'تعذّر تشغيل WebGL 2. جرّب متصفّح كمبيوتر يدعمه بعد تفعيل تسريع الرسومات.',
  guideObjective: 'تحدّث إلى الدليل', orderedObjective: 'اتبع وصف الدليل بالترتيب', lookoutObjective: 'اصعد إلى المطلّ',
  freeObjective: 'اكتملت المهمة — استكشف الوادي', progressLabel: 'تقدّم المهمة',
  progress: (count, total) => `المعالم: ⁦${count} / ${total}⁩`,
  clueButton: 'عرض وصف الطريق', mouseLook: 'استئناف النظر بالفأرة', guidePrompt: 'اضغط E للتحدّث إلى الدليل',
  guideDialogue: 'حديث الدليل', resume: 'متابعة الاستكشاف', audio: 'الصوت', camera: 'التحكم',
  language: 'اللغة', sensitivity: 'حساسية الفأرة', sprint: 'طريقة الركض', hold: 'الضغط المطوّل', toggle: 'الضغط للتبديل',
  master: 'مستوى الصوت العام', music: 'الموسيقى', effects: 'المؤثرات الصوتية', mute: 'كتم الصوت',
  defaults: 'استعادة الإعدادات الافتراضية', back: 'رجوع', pauseHint: 'توقّفت الحركة. استأنف الاستكشاف عندما تكون جاهزًا.',
  saveFailed: 'تعذّر الحفظ. ستُطبّق التغييرات في هذه الجلسة فقط.',
  completed: 'اكتمل الفصل الأول', endingTitle: 'الوادي من المطلّ',
  endingBody: 'من هنا ترى الطريق الذي سلكته بين الصخور. يمكنك البقاء عند المطلّ أو النزول واستكشاف الوادي بحرية.',
  resetProgress: 'إعادة بدء الفصل', confirmReset: 'هل تريد مسح تقدّم الفصل والبدء من جديد؟',
  resetTemporary: 'أُعيد بدء الفصل لهذه الجلسة. تعذّر تحديث التقدّم المحفوظ.',
  nextLandmark: name => `المعلم التالي · ${name}`,
  bearing: 'الاتجاه', guideLocation: 'الدليل', lookoutLocation: 'المطلّ',
  bearingHint: (target, direction) => `${target} · ${direction}`,
  bearings: { ahead: 'أمامك', behind: 'خلفك', left: 'إلى يسارك', right: 'إلى يمينك' },
  journal: 'سجلّ الأصداء', echoPrompt: 'اضغط E لاكتشاف صدى', echoFound: 'وجدت صدى جديدًا',
  echoProgress: (count, total) => `الأصداء ⁦${count} / ${total}⁩`,
  noEchoes: 'ابحث عن قطع القماش الحمراء المثبّتة قرب الحجارة لقراءة ذكرياتٍ من الوادي.'
};

const en = {
  title: 'Echoes of the Desert', subtitle: 'أصداء الصحراء', location: 'A valley inspired by Wadi Rum, Jordan',
  tagline: 'Follow the guide’s clues and read the valley’s landmarks on your way to the lookout.',
  play: 'Play solo', freePlay: 'Explore the valley', settings: 'Settings', pause: 'Pause',
  keyboardHelp: 'Keyboard and mouse', move: 'Move', look: 'Look with mouse or arrows', talk: 'Interact', clues: 'Clues',
  holdSprint: 'Hold to sprint', toggleSprint: 'Press to toggle sprint',
  preparing: 'Preparing the scene…', loading: 'Loading the valley…',
  retry: 'The valley could not load. Press Play to try again.', guideObjective: 'Speak to the guide',
  graphicsUnavailable: 'WebGL 2 could not start. Try a desktop browser with WebGL 2 and graphics acceleration enabled.',
  orderedObjective: 'Follow the guide’s clues in order', lookoutObjective: 'Climb to the lookout',
  freeObjective: 'Chapter complete — explore the valley', progressLabel: 'Mission progress',
  progress: (count, total) => `Landmarks: ${count} / ${total}`,
  clueButton: 'Read the clues', mouseLook: 'Resume mouse look', guidePrompt: 'Press E to speak to the guide',
  guideDialogue: 'The guide', resume: 'Keep exploring', audio: 'Audio', camera: 'Controls',
  language: 'Language', sensitivity: 'Mouse sensitivity', sprint: 'Sprint mode', hold: 'Hold', toggle: 'Toggle',
  master: 'Master volume', music: 'Music', effects: 'Sound effects', mute: 'Mute audio',
  defaults: 'Restore defaults', back: 'Back', pauseHint: 'Movement is paused. Continue when you are ready.',
  saveFailed: 'Changes could only be saved for this session.',
  completed: 'Chapter one complete', endingTitle: 'The valley from the lookout',
  endingBody: 'From here you can see the path you took between the rocks. Stay at the lookout or head back down to explore the valley.',
  resetProgress: 'Restart the chapter', confirmReset: 'Clear your chapter progress and start again?',
  resetTemporary: 'The chapter restarted for this session. Saved progress could not be updated.',
  nextLandmark: name => `Next landmark · ${name}`,
  bearing: 'Check bearing', guideLocation: 'Guide', lookoutLocation: 'Lookout',
  bearingHint: (target, direction) => `${target} · ${direction}`,
  bearings: { ahead: 'ahead', behind: 'behind you', left: 'to your left', right: 'to your right' },
  journal: 'Echoes journal', echoPrompt: 'Press E to read an Echo', echoFound: 'You discovered a new Echo',
  echoProgress: (count, total) => `Echoes ${count} / ${total}`,
  noEchoes: 'Look for red cloth next to stone markers to find memories from the valley.'
};

export const languages = {
  ar: { copy: ar, mission: arabicMission, direction: 'rtl' },
  en: { copy: en, mission: englishMission, direction: 'ltr' }
};
