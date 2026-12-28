// Тесты движка тем (colors.js + файлы тем в themes/)
const test = require('node:test');
const assert = require('node:assert');
const { makeWindow, evalScripts } = require('./helpers');

test('applyTheme выставляет CSS-переменные тёмной темы', () => {
  const { window } = makeWindow('index.html');
  evalScripts(window, ['themes/dark.js', 'colors.js']);
  const root = window.document.documentElement;
  assert.strictEqual(root.style.getPropertyValue('--color-bg'), '#2b2b2b');
  assert.strictEqual(root.style.getPropertyValue('--color-text'), '#d0d0d0');
  assert.ok(root.style.getPropertyValue('--color-divider-dark'));
});

test('applyTheme с неизвестной темой бросает ошибку', () => {
  const { window } = makeWindow('index.html');
  evalScripts(window, ['themes/dark.js', 'colors.js']);
  assert.throws(() => window.eval("applyTheme('no-such-theme')"), /Тема не найдена/);
});

test('файл темы dark регистрируется в реестре window.THEMES', () => {
  const { window } = makeWindow('index.html');
  evalScripts(window, ['themes/dark.js']);
  assert.ok(window.THEMES);
  assert.ok(window.THEMES.dark);
  assert.strictEqual(typeof window.THEMES.dark, 'object');
  // каждая запись темы — строка с CSS-переменной
  for (const [key, value] of Object.entries(window.THEMES.dark)) {
    assert.match(key, /^--color-/, `ключ темы не CSS-переменная: ${key}`);
    assert.strictEqual(typeof value, 'string');
  }
});

test('тема dark задаёт цвета SVG-иконок', () => {
  const { window } = makeWindow('index.html');
  evalScripts(window, ['themes/dark.js']);
  assert.match(window.THEMES.dark['--color-icon-folder'], /^#/);
  assert.match(window.THEMES.dark['--color-icon-configuration'], /^#/);
});

test('новая тема, добавленная в реестр, может быть применена', () => {
  const { window } = makeWindow('index.html');
  evalScripts(window, ['themes/dark.js', 'colors.js']);
  window.eval(`window.THEMES.testlight = { '--color-bg': '#ffffff' };`);
  window.eval(`applyTheme('testlight')`);
  assert.strictEqual(
    window.document.documentElement.style.getPropertyValue('--color-bg'),
    '#ffffff'
  );
});