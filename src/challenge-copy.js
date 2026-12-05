export const challengeCopy = {
  ar: {
    weave: {
      rules: 'احفظ ترتيب الرموز، ثم أخفِ النمط واختر الرموز بالترتيب نفسه. انسج ثلاثة صفوف لإكمال التحدّي.',
      pattern: 'نمط النسيج', chooseMark: 'اختر رمزًا', emptySlot: 'خانة فارغة',
      marks: { sun: 'شمس', stone: 'حجر', wind: 'ريح', thread: 'خيط' },
      round: (current, count) => `الصف ⁦${current} / ${count}⁩`, hide: 'أخفِ النمط', show: 'أظهر النمط مجددًا',
      matched: (entered, count) => `الرموز المطابقة ⁦${entered} / ${count}⁩`,
      mistake: 'الرمز غير مطابق. أعد المحاولة من بداية هذا الصف.', next: 'اكتمل الصف. احفظ النمط التالي.',
      won: 'أكملت نسج الصفوف الثلاثة.'
    },
    cairn: {
      rules: 'انقل الأحجار من المخيّم إلى الحافّة. اختر كومةً ثم اختر الوجهة لنقل حجرها العلوي. ضع الحجارة الكبيرة أسفل الصغيرة.',
      piles: ['المخيّم', 'الممرّ', 'الحافّة'], sizes: ['صغير', 'متوسّط', 'كبير'], separator: '، ', emptyPile: 'فارغة',
      moves: count => `النقلات ⁦${count}⁩`, selected: 'اختر مكانًا لوضع الحجر العلوي.',
      empty: 'اختر كومةً فيها حجر.', blocked: 'يحتاج هذا الحجر إلى قاعدة أعرض.', won: 'رصصت الأحجار الثلاثة على الحافّة.'
    }
  },
  en: {
    weave: {
      rules: 'Study the pattern, hide it, then pick the marks in the same order. Weave three rows to finish.',
      pattern: 'Weave pattern', chooseMark: 'Choose a mark', emptySlot: 'Empty slot',
      marks: { sun: 'Sun', stone: 'Stone', wind: 'Wind', thread: 'Thread' },
      round: (current, count) => `Row ${current} / ${count}`, hide: 'Hide pattern', show: 'Show pattern again',
      matched: (entered, count) => `${entered} / ${count} marks matched`,
      mistake: 'That mark does not match. Try the row from the start.', next: 'Row complete. Study the next pattern.',
      won: 'You wove all three rows.'
    },
    cairn: {
      rules: 'Move all the stones from Camp to Ridge. Select a pile, then a destination for its top stone. Wider stones go beneath narrower ones.',
      piles: ['Camp', 'Pass', 'Ridge'], sizes: ['small', 'medium', 'wide'], separator: ', ', emptyPile: 'empty',
      moves: count => `Moves ${count}`, selected: 'Choose where to set the top stone.',
      empty: 'Choose a pile with a stone.', blocked: 'That stone needs a wider base.', won: 'Your cairn is standing on the ridge.'
    }
  }
};
