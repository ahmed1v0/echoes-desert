import arabicMission from '../data/mission.json';
import englishMission from '../data/mission.en.json';

const ar = {
  title: 'أصداء الصحراء', subtitle: 'Echoes of the Desert', location: 'وادي مستوحى من وادي رم، الأردن',
  tagline: 'اتبع معالم الوادي إلى المطلّ، أو اقضِ صباحًا في المخيّم.',
  play: 'العب منفردًا', freePlay: 'استكشف الوادي', settings: 'الإعدادات', pause: 'إيقاف مؤقت',
  rotateTitle: 'أدِر جهازك', rotateHint: 'العب بالوضع الأفقي لاستخدام عناصر التحكّم باللمس.',
  touchHelp: 'استخدم الأسهم للحركة واسحب على المشهد للنظر. استخدم زرّ الركض للإسراع وزرّ التفاعل للحديث أو التفاعل مع الأشياء.',
  closeHelp: 'إغلاق',
  menu: 'القائمة', compass: 'الاتجاه', campTasks: 'المهامّ',
  moveForward: 'تقدّم', moveLeft: 'تحرّك يسارًا', moveBack: 'تراجع', moveRight: 'تحرّك يمينًا',
  run: 'ركض', gallop: 'عدو', keyboardInteract: 'اضغط E', touchInteract: 'المس «التفاعل»',
  move: 'الحركة', look: 'النظر بالفأرة أو الأسهم', centerView: 'وسّط الكاميرا خلف الشخصية',
  talk: 'التفاعل', clues: 'الوصف', holdSprint: 'اضغط مطولًا للركض', toggleSprint: 'اضغط لتبديل الركض',
  mountPrompt: '{input} لركوب الحصان', dismount: 'انزل عن الحصان',
  holdGallop: 'اضغط مطولًا للعدو', toggleGallop: 'اضغط لتبديل العدو',
  mountBlocked: 'لا توجد مساحة كافية للركوب هنا.', dismountBlocked: 'تحرّك إلى أرض مفتوحة للنزول عن الحصان.',
  preparing: 'جارٍ تهيئة المشهد…', loading: 'جارٍ تحميل الوادي…',
  retry: 'تعذّر تحميل الوادي. اضغط زر اللعب للمحاولة مجددًا.',
  graphicsUnavailable: 'تعذّر تشغيل WebGL 2. جرّب متصفّح كمبيوتر يدعمه بعد تفعيل تسريع الرسومات.',
  guideObjective: 'تحدّث إلى الدليل', orderedObjective: 'اتبع وصف الدليل بالترتيب', lookoutObjective: 'اصعد إلى المطلّ',
  freeObjective: 'اكتملت المهمة — استكشف الوادي', progressLabel: 'تقدّم المهمة',
  progress: (count, total) => `المعالم: ⁦${count} / ${total}⁩`,
  clueButton: 'عرض وصف الطريق', mouseLook: 'استئناف النظر بالفأرة', guidePrompt: '{input} للتحدّث إلى الدليل',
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
  journal: 'سجلّ الأصداء', echoPrompt: '{input} لاكتشاف صدى',
  echoRereadPrompt: '{input} لإعادة قراءة الصدى', echoFound: 'وجدت صدى جديدًا',
  echoProgress: (count, total) => `الأصداء ⁦${count} / ${total}⁩`,
  playEchoAudio: 'استمع إلى الصدى', stopEchoAudio: 'أوقف الاستماع',
  echoAudioUnavailable: 'تعذّر تشغيل صوت الصدى. يمكنك المحاولة مجددًا.',
  challengePlay: title => `ابدأ ${title}`, challengeReplay: title => `أعد لعب ${title}`,
  challengeBack: 'العودة إلى السجلّ', challengeReset: 'ابدأ من جديد', challengeAgain: 'العب مجددًا',
  challengeUnavailable: 'تعذّر تحميل التحدّي. أعد تحميل الصفحة للمحاولة مجددًا.',
  challengeTitles: { weave: 'نسيج المخيّم', cairn: 'رصّ حجارة الحافّة' },
  camp: {
    play: 'حياة المخيّم', log: 'مهامّ المخيّم', day: day => `المخيّم · اليوم ${day}`,
    intro: 'استعِد القِربة وصندوق المؤن. اقترب من الماعز ونادِها، ثم ابقَ بجانبها حتى تصل إلى المعلف. قدّم لها العلف وعد إلى راعي المخيّم.',
    summary: 'عادت المؤن إلى المخيّم، والماعز عند المعلف. انتهت مهامّ الصباح.',
    next: 'ابدأ صباحًا جديدًا', title: 'العودة إلى شاشة البداية',
    waterskin: 'قِربة الماء', provisions: 'صندوق المؤن', goatName: 'الماعز', trough: 'المعلف', keeper: 'راعي المخيّم',
    found: 'تمّ جمعها', pending: 'في الوادي', fed: 'تمّ إطعامها',
    inventory: 'جرد المؤن', progress: (count, total) => `المؤن ⁦${count} / ${total}⁩`,
    task: {
      brief: 'تحدّث إلى راعي المخيّم', supplies: 'ابحث عن مؤن المخيّم', goat: 'اعثر على الماعز',
      lead: 'رافق الماعز إلى المعلف', feed: 'أطعم الماعز عند المعلف', deliver: 'سلّم المؤن إلى راعي المخيّم', complete: 'اكتملت مهامّ الصباح'
    },
    prompt: {
      guide: '{input} للتحدّث إلى راعي المخيّم', waterskin: '{input} لأخذ قِربة الماء',
      provisions: '{input} لأخذ صندوق المؤن', goat: '{input} لمناداة الماعز',
      following: 'ابقَ قرب الماعز حتى تصل إلى المعلف', feed: '{input} لتقديم العلف'
    },
    notice: {
      waterskin: 'وجدت قِربة الماء', provisions: 'وجدت صندوق المؤن', goat: 'ابقَ قرب الماعز وهي تسير إلى المخيّم',
      arrive: 'وصلت الماعز إلى المعلف', feed: 'أطعمت الماعز'
    }
  },
  noEchoes: 'ابحث عن قطع القماش الحمراء المثبّتة قرب الحجارة لقراءة ذكرياتٍ من الوادي.'
};

const en = {
  title: 'Echoes of the Desert', subtitle: 'أصداء الصحراء', location: 'A valley inspired by Wadi Rum, Jordan',
  tagline: 'Follow the valley’s landmarks to the lookout, or spend a morning at camp.',
  play: 'Play solo', freePlay: 'Explore the valley', settings: 'Settings', pause: 'Pause',
  rotateTitle: 'Rotate your device', rotateHint: 'Turn your screen sideways to use the touch controls.',
  touchHelp: 'Use the arrows to move and drag the scene to look around. Use Sprint to move faster and Interact to talk or use nearby objects.',
  closeHelp: 'Close',
  menu: 'Menu', compass: 'Bearing', campTasks: 'Chores',
  moveForward: 'Move forward', moveLeft: 'Move left', moveBack: 'Move backward', moveRight: 'Move right',
  run: 'Sprint', gallop: 'Gallop', keyboardInteract: 'Press E', touchInteract: 'Tap Interact',
  move: 'Move', look: 'Look with mouse or arrows', centerView: 'Center camera behind character', talk: 'Interact', clues: 'Clues',
  holdSprint: 'Hold to sprint', toggleSprint: 'Press to toggle sprint',
  mountPrompt: '{input} to mount the horse', dismount: 'Dismount',
  holdGallop: 'Hold to gallop', toggleGallop: 'Press to toggle gallop',
  mountBlocked: 'There is no room to mount here.', dismountBlocked: 'Move to open ground to dismount.',
  preparing: 'Preparing the scene…', loading: 'Loading the valley…',
  retry: 'The valley could not load. Press Play to try again.', guideObjective: 'Speak to the guide',
  graphicsUnavailable: 'WebGL 2 could not start. Try a desktop browser with WebGL 2 and graphics acceleration enabled.',
  orderedObjective: 'Follow the guide’s clues in order', lookoutObjective: 'Climb to the lookout',
  freeObjective: 'Chapter complete — explore the valley', progressLabel: 'Mission progress',
  progress: (count, total) => `Landmarks: ${count} / ${total}`,
  clueButton: 'Read the clues', mouseLook: 'Resume mouse look', guidePrompt: '{input} to speak to the guide',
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
  journal: 'Echoes journal', echoPrompt: '{input} to read an Echo',
  echoRereadPrompt: '{input} to reread the Echo', echoFound: 'You discovered a new Echo',
  echoProgress: (count, total) => `Echoes ${count} / ${total}`,
  playEchoAudio: 'Listen to Echo', stopEchoAudio: 'Stop listening',
  echoAudioUnavailable: 'The Echo audio could not play. You can try again.',
  challengePlay: title => `Play ${title}`, challengeReplay: title => `Replay ${title}`,
  challengeBack: 'Back to journal', challengeReset: 'Start over', challengeAgain: 'Play again',
  challengeUnavailable: 'The mini-game could not load. Reload the page to try again.',
  challengeTitles: { weave: 'Camp Weave', cairn: 'Ridge Cairn' },
  camp: {
    play: 'Camp Life', log: 'Camp chores', day: day => `Camp · Day ${day}`,
    intro: 'Recover the waterskin and the provisions chest. Find the goat, call it, and stay nearby as it walks home. Feed it at the trough, then bring the supplies to the campkeeper.',
    summary: 'The supplies are back and the goat has been fed. Your morning chores are done.',
    next: 'Start next morning', title: 'Return to title',
    waterskin: 'Waterskin', provisions: 'Provisions chest', goatName: 'Goat', trough: 'Trough', keeper: 'Campkeeper',
    found: 'Collected', pending: 'In the valley', fed: 'Fed',
    inventory: 'Supplies inventory', progress: (count, total) => `Supplies ${count} / ${total}`,
    task: {
      brief: 'Speak to the campkeeper', supplies: 'Search for camp supplies', goat: 'Find the goat',
      lead: 'Walk with the goat to camp', feed: 'Feed the goat at the trough', deliver: 'Bring the supplies to the campkeeper', complete: 'Morning chores complete'
    },
    prompt: {
      guide: '{input} to speak to the campkeeper', waterskin: '{input} to take the waterskin',
      provisions: '{input} to take the provisions chest', goat: '{input} to call the goat',
      following: 'Stay close while the goat walks home', feed: '{input} to feed the goat'
    },
    notice: {
      waterskin: 'Waterskin collected', provisions: 'Provisions collected', goat: 'Stay close as the goat walks home',
      arrive: 'The goat reached its trough', feed: 'You fed the goat'
    }
  },
  noEchoes: 'Look for red cloth next to stone markers to find memories from the valley.'
};

export const languages = {
  ar: { copy: ar, mission: arabicMission, direction: 'rtl' },
  en: { copy: en, mission: englishMission, direction: 'ltr' }
};
