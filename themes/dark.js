// Тема оформления: Тёмная (dark)
// Каждая тема — отдельный файл в папке themes/.
// Файл регистрирует себя в глобальном реестре window.THEMES под именем темы.

window.THEMES = window.THEMES || {};

window.THEMES.dark = {
  '--color-bg': '#2b2b2b',
  '--color-text': '#d0d0d0',

  '--color-titlebar-title': '#c8c8c8',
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

  '--color-divider-dark': '#1a1a1a',
  '--color-divider-light': '#4a4a4a',

  // едва видимая линия между группами настроек
  '--color-setting-divider': '#383838',

  // цвета SVG-иконок (применяются через CSS-маски)
  '--color-icon-folder': '#c0c0c0',
  '--color-icon-txt': '#c0c0c0',
  '--color-icon-configuration': '#ffffff',
};