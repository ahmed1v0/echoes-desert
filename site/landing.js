const buttons = document.querySelectorAll('[data-locale]');
const localized = document.querySelectorAll('[data-lang]');

function setLanguage(locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  for (const element of localized) element.hidden = element.dataset.lang !== locale;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.locale === locale));
  document.querySelector('.content').setAttribute('aria-labelledby', `trailer-heading-${locale}`);
  document.title = locale === 'ar' ? 'أصداء الصحراء' : 'Echoes of the Desert';
}

for (const button of buttons) button.addEventListener('click', () => setLanguage(button.dataset.locale));
if (new URLSearchParams(location.search).get('lang') === 'en') setLanguage('en');
