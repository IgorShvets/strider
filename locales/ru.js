// Локаль приложения: русский.
// Один язык — один файл в папке locales/. Файл регистрирует себя
// в глобальном реестре window.LOCALES (в окне рендера) и экспортируется
// через module.exports (для require в главном процессе, main.js).
// Все надписи интерфейса хранятся только здесь; в HTML/JS — ключи.

(function (root) {
  const ru = {
    // Главное окно
    menu: 'Меню',
    settings: 'Настройки',
    minimize: 'Свернуть',
    maximize: 'Развернуть',
    close: 'Закрыть',

    // Окно настроек
    settingsTitlebar: 'НАСТРОЙКИ',
    tabMain: 'Основной',
    tabAppearance: 'Внешний вид',
    tabHotkeys: 'Горячие клавиши',
    hotkeyCursorUp: 'Курсор вверх',
    hotkeyCursorDown: 'Курсор вниз',
    hotkeyCursorLeft: 'Курсор влево',
    hotkeyCursorRight: 'Курсор вправо',
    hotkeySearch: 'Поиск',
    hotkeysSectionNormal: 'Обычный режим',
    hotkeyReset: 'Сбросить',
    startupDir: 'Стартовый каталог',
    browse: 'Обзор...',
    browseTitle: 'Выбрать каталог',
    opacity: 'Прозрачность интерфейса',
    font: 'Шрифт',
    fontSize: 'Размер шрифта',
    systemFont: 'Системный',

    // Диалог выбора каталога (главный процесс)
    pickDialogTitle: 'Выбор стартового каталога',
    pickDialogButton: 'Выбрать',
  };

  if (typeof window !== 'undefined') {
    root.LOCALES = root.LOCALES || {};
    root.LOCALES.ru = ru;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = ru;
})(typeof window !== 'undefined' ? window : global);