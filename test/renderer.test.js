// Тесты главного окна: перетаскивание линий-разделителей,
// ограничения 100 px, сохранение/восстановление ширин, resize.
const test = require('node:test');
const assert = require('node:assert');
const { makeWindow, evalScripts, tick } = require('./helpers');

function setup({ settings = {}, entries = [], dirCalls } = {}) {
  const saved = [];
  const controls = {
    getSettings: () => Promise.resolve(settings),
    saveSettings: (patch) => { saved.push(patch); return Promise.resolve(patch); },
    minimize: () => {}, maximize: () => {}, close: () => {},
    openSettings: () => {}, setOpacity: () => {}, pickDirectory: () => Promise.resolve(null),
    listStartupParent: () => Promise.resolve(entries),
    listStartup: () => Promise.resolve(entries),
    listDirectory: (dir) => { if (dirCalls) dirCalls.push(dir); return Promise.resolve(entries); },
    listParentOf: (dir) => { if (dirCalls) dirCalls.push('parent:' + dir); return Promise.resolve(entries); },
    onFontFamily: () => {},
    setFontSize: () => {},
    onFontSize: () => {},
    onHotkeysChanged: () => {},
  };
  const { window } = makeWindow('index.html', { controls });
  evalScripts(window, ['locales/ru.js', 'i18n.js', 'icons.js', 'renderer.js']);
  return { window, saved };
}

function mouse(window, el, type, clientX) {
  el.dispatchEvent(new window.MouseEvent(type, { clientX, bubbles: true }));
}

test('при запуске применяется сохранённый размер шрифта', async () => {
  const { window } = setup({ settings: { fontSize: 14 } });
  await tick();
  assert.strictEqual(window.document.documentElement.style.getPropertyValue('--app-font-size'), '14px');
});

test('в центральной панели отображается содержимое стартового каталога', async () => {
  const entries = [{ name: 'b.txt', isDirectory: false }, { name: 'sub', isDirectory: true }];
  const { window } = setup({ entries });
  await tick(window);
  const items = Array.from(window.document.querySelectorAll('#pane-center .dir-list-item'));
  assert.strictEqual(items.length, 2);
  // порядок как пришёл из главного процесса; папка помечена классом dir
  assert.strictEqual(items[0].textContent, 'b.txt');
  assert.ok(!items[0].classList.contains('dir'));
  assert.strictEqual(items[1].textContent, 'sub');
  assert.ok(items[1].classList.contains('dir'));
});

test('«Курсор влево»: средняя колонка поднимается на уровень выше, но не выше корня', async () => {
  const calls = [];
  const { window } = setup({ settings: { startupDir: 'C:\\a\\b' }, dirCalls: calls });
  await tick();
  const pressLeft = () => window.document.dispatchEvent(
    new window.KeyboardEvent('keydown', { code: 'ArrowLeft', bubbles: true }));
  pressLeft();
  await tick();
  // на уровень выше: центр — C:\a, левая колонка — корень диска C:\
  assert.deepStrictEqual(calls, ['C:\\a', 'parent:C:\\a']);
  pressLeft();
  await tick();
  // ещё уровень: центр — корень C:\, левая колонка запрашивает родителя корня (диски)
  assert.deepStrictEqual(calls, ['C:\\a', 'parent:C:\\a', 'C:\\', 'parent:C:\\']);
  pressLeft();
  await tick();
  // центр уже на уровне корня — подняться выше нельзя, ничего не меняется
  assert.deepStrictEqual(calls, ['C:\\a', 'parent:C:\\a', 'C:\\', 'parent:C:\\']);
});

test('перетаскивание первой линии двигает только две соседние части', () => {
  const { window } = setup();
  const splitter = window.document.getElementById('splitter-1');
  const left = window.document.getElementById('pane-left');
  const center = window.document.getElementById('pane-center');
  const right = window.document.getElementById('pane-right');

  mouse(window, splitter, 'mousedown', 333);
  mouse(window, window.document, 'mousemove', 433); // +100 вправо
  mouse(window, window.document, 'mouseup', 433);

  assert.strictEqual(parseFloat(left.style.width), 431.333);
  assert.strictEqual(parseFloat(center.style.width), 231.333);
  // третья часть зафиксирована на исходной ширине и не двигалась
  assert.strictEqual(parseFloat(right.style.width), 331.333);
});

test('левую линию нельзя пододвинуть ближе 100 px к левому краю', () => {
  const { window } = setup();
  const splitter = window.document.getElementById('splitter-1');
  const left = window.document.getElementById('pane-left');

  mouse(window, splitter, 'mousedown', 333);
  mouse(window, window.document, 'mousemove', -1000); // тянем далеко влево
  mouse(window, window.document, 'mouseup', -1000);

  assert.strictEqual(parseFloat(left.style.width), 100);
});

test('между линиями нельзя сделать часть меньше 100 px', () => {
  const { window } = setup();
  const splitter = window.document.getElementById('splitter-1');
  const center = window.document.getElementById('pane-center');

  mouse(window, splitter, 'mousedown', 333);
  mouse(window, window.document, 'mousemove', 100000); // тянем далеко вправо
  mouse(window, window.document, 'mouseup', 100000);

  assert.strictEqual(parseFloat(center.style.width), 100);
});

test('правую линию нельзя пододвинуть ближе 100 px к правому краю', () => {
  const { window } = setup();
  const splitter = window.document.getElementById('splitter-2');
  const center = window.document.getElementById('pane-center');
  const right = window.document.getElementById('pane-right');

  mouse(window, splitter, 'mousedown', 666);
  mouse(window, window.document, 'mousemove', 100000); // тянем далеко вправо
  mouse(window, window.document, 'mouseup', 100000);

  // правая часть сжимается до минимума 100 px, центр растёт
  assert.strictEqual(parseFloat(right.style.width), 100);
  assert.ok(parseFloat(center.style.width) > 331);
});

test('при отпускании линии ширины сохраняются в настройки', () => {
  const { window, saved } = setup();
  const splitter = window.document.getElementById('splitter-1');

  mouse(window, splitter, 'mousedown', 333);
  mouse(window, window.document, 'mousemove', 433);
  mouse(window, window.document, 'mouseup', 433);

  assert.strictEqual(saved.length, 1);
  // объект создан в realm jsdom, сравниваем через JSON
  assert.strictEqual(saved[0].paneWidths.length, 3);
  assert.ok(Math.abs(saved[0].paneWidths[0] - 431) < 1);
});

test('при запуске ширины частей восстанавливаются из настроек', async () => {
  const { window } = setup({ settings: { paneWidths: [200, 400, 300] } });
  await tick();
  const widths = Array.from(window.document.querySelectorAll('.pane'))
    .map((p) => parseFloat(p.style.width));
  assert.deepStrictEqual(widths, [200, 400, 300]);
});

test('при изменении размера окна ширины пересчитываются, минимум 100 px', () => {
  const contentWidth = { value: 1000 };
  const controls = {
    getSettings: () => Promise.resolve({}),
    saveSettings: () => Promise.resolve({}),
    minimize: () => {}, maximize: () => {}, close: () => {},
    openSettings: () => {}, setOpacity: () => {}, pickDirectory: () => Promise.resolve(null),
    listStartupParent: () => Promise.resolve([]),
    listStartup: () => Promise.resolve([]),
    onFontFamily: () => {},
    setFontSize: () => {},
    onFontSize: () => {},
    onHotkeysChanged: () => {},
  };
  const { window } = makeWindow('index.html', { controls, contentWidth });
  evalScripts(window, ['locales/ru.js', 'i18n.js', 'icons.js', 'renderer.js']);

  // фиксируем ширины перетаскиванием
  const splitter = window.document.getElementById('splitter-1');
  mouse(window, splitter, 'mousedown', 333);
  mouse(window, window.document, 'mousemove', 433);
  mouse(window, window.document, 'mouseup', 433);

  // уменьшили окно вдвое
  contentWidth.value = 500;
  window.dispatchEvent(new window.Event('resize'));
  const left = parseFloat(window.document.getElementById('pane-left').style.width);
  assert.ok(left >= 100);
  assert.ok(left < 431); // уменьшилась пропорционально

  // уменьшили до минимума: каждая часть не меньше 100 px
  contentWidth.value = 200;
  window.dispatchEvent(new window.Event('resize'));
  const widths = Array.from(window.document.querySelectorAll('.pane'))
    .map((p) => parseFloat(p.style.width));
  widths.forEach((w) => assert.ok(w >= 100, `часть ${w} меньше 100 px`));
});

test('клик по иконке меню (SVG внутри кнопки) открывает меню', () => {
  const { window } = setup();
  const doc = window.document;
  const menu = doc.getElementById('menu');
  const btnMenu = doc.getElementById('btn-menu');
  assert.ok(menu.classList.contains('hidden'));

  // клик именно по внутренней части кнопки (SVG), а не по её полям
  const icon = btnMenu.querySelector('svg');
  icon.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.strictEqual(menu.classList.contains('hidden'), false);

  // клик вне меню закрывает
  doc.getElementById('pane-left').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.strictEqual(menu.classList.contains('hidden'), true);
});

test('левая колонка показывает файлы и папки из списка', async () => {
  const { window } = setup({
    entries: [
      { name: 'beta', isDirectory: true },
      { name: 'alpha', isDirectory: true },
      { name: 'file_001.txt', isDirectory: false },
    ],
  });
  await tick();
  const items = Array.from(window.document.querySelectorAll('#pane-left .dir-list-item'));
  assert.strictEqual(items.length, 3);
  // порядок как пришёл из главного процесса; папки помечены классом dir
  assert.strictEqual(items[0].textContent, 'beta');
  assert.ok(items[0].classList.contains('dir'));
  assert.strictEqual(items[2].textContent, 'file_001.txt');
  assert.ok(!items[2].classList.contains('dir'));
});

test('пункт меню «Настройки» вызывает openSettings', () => {
  let opened = 0;
  const controls = {
    getSettings: () => Promise.resolve({}),
    saveSettings: () => Promise.resolve({}),
    minimize: () => {}, maximize: () => {}, close: () => {},
    openSettings: () => { opened++; }, setOpacity: () => {},
    pickDirectory: () => Promise.resolve(null),
    listStartupParent: () => Promise.resolve([]),
    listStartup: () => Promise.resolve([]),
    onFontFamily: () => {},
    setFontSize: () => {},
    onFontSize: () => {},
    onHotkeysChanged: () => {},
  };
  const { window } = makeWindow('index.html', { controls });
  evalScripts(window, ['locales/ru.js', 'i18n.js', 'icons.js', 'renderer.js']);
  const item = window.document.querySelector('.menu-item[data-action="settings"]');
  item.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.strictEqual(opened, 1);
});