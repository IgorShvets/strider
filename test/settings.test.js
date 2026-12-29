// Тесты окна настроек: табы, загрузка значений, прозрачность, стартовый каталог.
const test = require('node:test');
const assert = require('node:assert');
const { makeWindow, evalScripts, tick } = require('./helpers');

function setup({ settings = {}, pickResult = null, fonts = ['Inter'] } = {}) {
  const calls = { saved: [], opacities: [], fonts: [], fontSizes: [] };
  const controls = {
    getSettings: () => Promise.resolve(settings),
    saveSettings: (patch) => { calls.saved.push(patch); return Promise.resolve(patch); },
    setOpacity: (v) => { calls.opacities.push(v); },
    pickDirectory: () => Promise.resolve(pickResult),
    listFonts: () => Promise.resolve(fonts),
    setFontFamily: (f) => { calls.fonts.push(f); },
    onFontFamily: () => {},
    setFontSize: (s) => { calls.fontSizes.push(s); },
    onFontSize: () => {},
    onHotkeysChanged: () => {},
    minimize: () => {}, maximize: () => {}, close: () => {}, openSettings: () => {},
  };
  const { window } = makeWindow('settings.html', { controls });
  evalScripts(window, ['locales/ru.js', 'i18n.js', 'settings.js']);
  return { window, calls };
}

test('табы переключают панели настроек', () => {
  const { window } = setup();
  const doc = window.document;
  const mainPanel = doc.querySelector('.tab-panel[data-panel="main"]');
  const appearancePanel = doc.querySelector('.tab-panel[data-panel="appearance"]');
  const appearanceBtn = doc.querySelector('.tab-btn[data-tab="appearance"]');

  // изначально видна панель «Основной»
  assert.strictEqual(mainPanel.classList.contains('hidden'), false);
  assert.strictEqual(appearancePanel.classList.contains('hidden'), true);

  appearanceBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.strictEqual(mainPanel.classList.contains('hidden'), true);
  assert.strictEqual(appearancePanel.classList.contains('hidden'), false);
});

test('при открытии загружаются прошлые значения настроек', async () => {
  const { window } = setup({ settings: { opacity: 60, startupDir: 'C:\\start' } });
  await tick();
  assert.strictEqual(window.document.getElementById('startup-dir').value, 'C:\\start');
  // в настройках прозрачность хранится в процентах; слайдер инвертирован (130 - значение)
  assert.strictEqual(window.document.getElementById('opacity-slider').value, '70');
});

test('кнопка сброса горячих клавиш возвращает значения по умолчанию', async () => {
  const { window, calls } = setup({
    settings: { hotkeys: { cursorUp: ['w', 's', 'q'], cursorDown: ['1', '2', '3'] } },
  });
  await tick();
  const upSlots = window.document.querySelectorAll('.hotkey-slots[data-action="cursorUp"] .hotkey-key');
  assert.strictEqual(upSlots[0].textContent, 'W');
  assert.strictEqual(upSlots[1].textContent, 'S');
  window.document.getElementById('btn-reset-hotkeys').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.strictEqual(upSlots[0].textContent, '↑');
  assert.strictEqual(upSlots[1].textContent, '—');
  const saved = calls.saved[calls.saved.length - 1];
  assert.strictEqual(JSON.stringify(saved), JSON.stringify({
    hotkeys: { cursorUp: ['ArrowUp', null, null], cursorDown: ['ArrowDown', null, null], cursorLeft: ['ArrowLeft', 'Backspace', null], cursorRight: ['ArrowRight', 'Space', 'Enter'], search: ['Ctrl+KeyF', null, null] },
  }));
});

test('ползунок прозрачности применяет и сохраняет значение', () => {
  const { window, calls } = setup({ settings: { opacity: 1 } });
  const slider = window.document.getElementById('opacity-slider');
  slider.value = '100';
  slider.dispatchEvent(new window.Event('input', { bubbles: true }));
  slider.dispatchEvent(new window.Event('change', { bubbles: true }));
  // 130 - 100 = 30% прозрачности (объекты из realm jsdom — сравниваем через JSON)
  assert.strictEqual(JSON.stringify(calls.opacities), JSON.stringify([30]));
  assert.strictEqual(JSON.stringify(calls.saved), JSON.stringify([{ opacity: 30 }]));
});

test('кнопка «Обзор» заполняет стартовый каталог и сохраняет его', async () => {
  const { window, calls } = setup({ settings: {}, pickResult: 'C:\\test-catalog' });
  const btn = window.document.getElementById('btn-browse-dir');
  btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await tick();
  assert.strictEqual(window.document.getElementById('startup-dir').value, 'C:\\test-catalog');
  assert.strictEqual(JSON.stringify(calls.saved), JSON.stringify([{ startupDir: 'C:\\test-catalog' }]));
});

test('ручной ввод стартового каталога сохраняется при change', () => {
  const { window, calls } = setup();
  const input = window.document.getElementById('startup-dir');
  input.value = '  C:\\manual  ';
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.strictEqual(JSON.stringify(calls.saved), JSON.stringify([{ startupDir: 'C:\\manual' }]));
});

test('список размеров шрифта наполняется, сохранённый размер выбирается', async () => {
  const { window } = setup({ settings: { fontSize: 14 } });
  await tick();
  const select = window.document.getElementById('font-size-select');
  const values = Array.from(select.options).map((o) => o.value);
  assert.ok(values.includes('14'), 'ожидаем размер 14 в списке');
  assert.strictEqual(select.value, '14');
});

test('выбор размера шрифта применяет CSS-переменную и сохраняет настройку', async () => {
  const { window, calls } = setup();
  await tick();
  const select = window.document.getElementById('font-size-select');
  select.value = '16';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.deepStrictEqual(calls.fontSizes, [16]);
  assert.strictEqual(window.document.documentElement.style.getPropertyValue('--app-font-size'), '16px');
});

test('список шрифтов наполняется из папки fonts + вариант «Системный»', async () => {
  const { window } = setup({ fonts: ['Inter', 'PT Sans'] });
  await tick();
  const select = window.document.getElementById('font-select');
  const values = Array.from(select.options).map((o) => o.value);
  assert.deepStrictEqual(values, ['', 'Inter', 'PT Sans']);
});

test('выбор шрифта применяет CSS-переменную и сохраняет настройку', async () => {
  const { window, calls } = setup({ fonts: ['Inter'] });
  await tick();
  const select = window.document.getElementById('font-select');
  select.value = 'Inter';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.deepStrictEqual(calls.fonts, ['Inter']);
  const varValue = window.document.documentElement.style.getPropertyValue('--app-font');
  assert.ok(varValue.includes('Inter'));
  // сброс на системный шрифт убирает переменную
  select.value = '';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.strictEqual(window.document.documentElement.style.getPropertyValue('--app-font'), '');
});