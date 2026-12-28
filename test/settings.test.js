// Тесты окна настроек: табы, загрузка значений, прозрачность, стартовый каталог.
const test = require('node:test');
const assert = require('node:assert');
const { makeWindow, evalScripts, tick } = require('./helpers');

function setup({ settings = {}, pickResult = null } = {}) {
  const calls = { saved: [], opacities: [] };
  const controls = {
    getSettings: () => Promise.resolve(settings),
    saveSettings: (patch) => { calls.saved.push(patch); return Promise.resolve(patch); },
    setOpacity: (v) => { calls.opacities.push(v); },
    pickDirectory: () => Promise.resolve(pickResult),
    minimize: () => {}, maximize: () => {}, close: () => {}, openSettings: () => {},
  };
  const { window } = makeWindow('settings.html', { controls });
  evalScripts(window, ['settings.js']);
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
  const { window } = setup({ settings: { opacity: 0.7, startupDir: 'C:\\start' } });
  await tick();
  assert.strictEqual(window.document.getElementById('startup-dir').value, 'C:\\start');
  // прозрачность 70% соответствует значению слайдера 60 (130 - 70)
  assert.strictEqual(window.document.getElementById('opacity-slider').value, '60');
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