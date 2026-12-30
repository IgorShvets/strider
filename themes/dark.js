// Тема оформления: Тёмная (dark)
// Каждая тема — отдельный файл в папке themes/.
// Файл регистрирует себя в глобальном реестре window.THEMES под именем темы.

window.THEMES = window.THEMES || {};

window.THEMES.dark = {
  '--color-bg': '#2b2b2b',
  '--color-text': '#d0d0d0',

  '--color-titlebar-title': '#c8c8c8',
  // строка пути под заголовком
  '--color-pathbar-bg': '#252525',
  '--color-pathbar-text': '#8f8f8f',
  '--color-pathbar-text-hover': '#c8c8c8',
  '--color-titlebar-grad-1': '#4a4a4a',
  '--color-titlebar-grad-2': '#3a3a3a',
  '--color-titlebar-grad-3': '#303030',
  '--color-titlebar-grad-4': '#383838',
  '--color-border': '#1a1a1a',

  '--color-btn-grad-top': '#454545',
  '--color-btn-grad-bottom': '#333333',
  '--color-btn-border': '#222222',
  '--color-btn-text': '#b0b0b0',
  '--color-btn-hover-grad-top': '#525252',
  '--color-btn-hover-grad-bottom': '#3e3e3e',
  '--color-btn-hover-text': '#e0e0e0',
  '--color-btn-active-grad-top': '#2e2e2e',
  '--color-btn-active-grad-bottom': '#383838',
  '--color-close-hover-grad-top': '#a83a3a',
  '--color-close-hover-grad-bottom': '#8e2e2e',
  '--color-close-hover-text': '#ffffff',

  '--color-menu-bg': '#2e2e2e',
  '--color-menu-border': '#1a1a1a',
  '--color-menu-hover-bg': '#3d3d3d',
  '--color-menu-hover-text': '#e8e8e8',

  '--color-tab-active-bg': '#3d3d3d',
  '--color-tab-active-text': '#e8e8e8',
  '--color-tab-active-border': '#5a5a5a',

  '--color-slider-track': '#1e1e1e',
  '--color-slider-thumb': '#4a4a4a',
  '--color-slider-thumb-hover': '#5a5a5a',

  // полоса прокрутки: сливается с фоном, бегунок едва заметен
  '--color-scrollbar-track': '#2b2b2b',
  '--color-scrollbar-thumb': '#454545',
  '--color-scrollbar-thumb-hover': '#5a5a5a',

  // курсор списка (навигация стрелками): рамка и подложка
  '--color-list-selection-frame': '#7aa5d4',
  '--color-list-selection-bg': 'rgba(122, 165, 212, 0.14)',
  // подсветка каталога, который сейчас открыт в средней части (левая колонка)
  '--color-current-dir-bg': 'rgba(139, 170, 120, 0.16)',

  '--color-divider-dark': '#1a1a1a',
  '--color-divider-light': '#4a4a4a',

  // едва видимая линия между группами настроек
  '--color-setting-divider': '#383838',
  // заголовок подраздела настроек (приглушённый)
  '--color-section-title': '#6b6b6b',
  '--color-warning': '#c98a6b',       // приглушённый терракотовый (захват клавиши)

  // цвета SVG-иконок (применяются через CSS-маски):
  // группы различимы, но приглушены, чтобы вписываться в тёмную тему
  '--color-icon-folder': '#d19a66',        // тёплый янтарный
  '--color-icon-configuration': '#b48ead', // приглушённая слива
  '--color-icon-doc': '#82a8cc',           // приглушённый стальной синий
  '--color-icon-epub': '#a8b8a0',           // приглушённый серо-оливковый

  // медиа
  '--color-icon-image': '#cd8b9f',           // приглушённая роза
  '--color-icon-audio': '#a2bd7d',           // приглушённая зелень
  '--color-icon-video': '#d18b6f',           // приглушённая терракота
  '--color-icon-subtitles': '#bda0d0',       // приглушённый сиреневый

  // архивы и хранение
  '--color-icon-archive': '#b39055',         // приглушённая бронза
  '--color-icon-backup': '#a0907d',          // приглушённый тауп
  '--color-icon-diskimage': '#7ea8b8',       // приглушённый сланец
  '--color-icon-torrent': '#8f7fae',         // приглушённый фиолетово-серый

  // системы
  '--color-icon-exe': '#95a5ae',             // холодный серый
  '--color-icon-system': '#7d8ba1',          // тёмная сталь
  '--color-icon-temp': '#9e9e9e',            // нейтральный серый
  '--color-icon-log': '#a3a08f',              // серо-бежевый
  '--color-icon-certkey': '#caa84e',          // старое золото

  // разработка
  '--color-icon-font': '#c99ac2',            // приглушённая мальва
  '--color-icon-code': '#6ea8a0',            // приглушённая бирюза
  '--color-icon-database': '#7f8fc9',        // приглушённый индиго
  '--color-icon-webpage': '#9fc4d8',         // светлое небо
  '--color-icon-template': '#a8b5c4',        // серо-голубой

  // модели и чертежи
  '--color-icon-model3d': '#9d8ec4',         // приглушённый фиолетовый
  '--color-icon-cad': '#bfb56b',              // приглушённая хаки
  '--color-icon-project': '#b5766d',          // приглушённый кирпичный

  // данные и наука
  '--color-icon-geo': '#6fae88',              // зелёный
  '--color-icon-science': '#8fbfae',          // свежая бирюза
  '--color-icon-medical': '#d67f7f',          // клинический красный
  '--color-icon-gamemod': '#a06fb5',          // насыщеннее фиолетовый
};