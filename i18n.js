// Движок локализации. Надписи хранятся централизованно в папке locales/
// (один файл — один язык, реестр window.LOCALES). Текущий язык — window.LOCALE.
// t(key) возвращает надпись для ключа; если ключа нет в словаре — возвращает сам ключ.
// applyLocale() подставляет надписи в разметку:
//   data-i18n="ключ"       — текст элемента
//   data-i18n-title="ключ" — всплывающая подсказка (title)
window.LOCALE = window.LOCALE || 'ru';

function t(key) {
  const dict = (window.LOCALES || {})[window.LOCALE] || {};
  return dict[key] !== undefined ? dict[key] : key;
}

function applyLocale() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
  });
}

applyLocale();