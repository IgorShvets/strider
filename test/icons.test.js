// Тесты карты ассоциаций «расширение файла → иконка» (icons.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadIcons() {
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'icons.js'), 'utf8'), ctx);
  return ctx;
}

test('файлы конфигурационных форматов получают иконку configuration', () => {
  const ctx = loadIcons();
  for (const name of ['settings.json', 'config.yaml', 'app.toml', '.gitignore',
    'app.env', 'rules.hcl', 'main.tf', '.htaccess', 'package.JSON']) {
    assert.strictEqual(ctx.iconTypeForFile(name), 'configuration', name);
  }
});

test('*.txt получает иконку txt', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('notes.txt'), 'txt');
  assert.strictEqual(ctx.iconTypeForFile('NOTES.TXT'), 'txt');
});

test('неизвестное расширение — иконки нет', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('photo.png'), null);
  assert.strictEqual(ctx.iconTypeForFile('archive'), null);
  // расширений, убранных из списка, иконка больше нет
  assert.strictEqual(ctx.iconTypeForFile('.env.local'), null);
  assert.strictEqual(ctx.iconTypeForFile('build.gradle.kts'), null);
  assert.strictEqual(ctx.iconTypeForFile('script.lua'), null);
});

test('окончание .json не цепляет другие расширения вроде .jsonc', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('a.jsonc'), 'configuration');
  // .json — окончание только у файлов, действительно оканчивающихся на .json
  assert.strictEqual(ctx.iconTypeForFile('a.json'), 'configuration');
  assert.strictEqual(ctx.iconTypeForFile('a.jsonx'), null);
});