// Движок тем оформления.
// Каждая тема хранится в отдельном файле папки themes/ и регистрирует себя
// в глобальном реестре window.THEMES. Файлы тем должны быть подключены
// скриптами ДО colors.js (см. index.html / settings.html).
// applyTheme(name) выставляет цвета темы в CSS-переменные :root.

const themes = window.THEMES || {};

let currentTheme = null;

function applyTheme(name) {
  const theme = themes[name];
  if (!theme) throw new Error(`Тема не найдена: ${name}`);
  currentTheme = name;
  for (const [key, value] of Object.entries(theme)) {
    document.documentElement.style.setProperty(key, value);
  }
}

// применяем тему по умолчанию, если она зарегистрирована
if (themes.dark) applyTheme('dark');