// Тесты главного процесса: настройки (дефолты, merge, запись файла),
// IPC-обработчики, диалог выбора каталога. Модуль electron подменяется.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const MAIN_PATH = path.join(__dirname, '..', 'main.js');
const SETTINGS_FILE = path.join(__dirname, '..', 'settings.json');

function loadMain({ settingsJson = null } = {}) {
  // чистим кэш, чтобы каждый тест загружал main.js заново
  delete require.cache[MAIN_PATH];

  // подмена require('electron') и require('fs') внутри main.js
  const electron = makeElectronMock();
  const files = new Map();
  if (settingsJson !== null) files.set(SETTINGS_FILE, settingsJson);
  const fakeFs = {
    readFileSync: (p, enc) => {
      if (!files.has(p)) { const e = new Error('ENOENT'); e.code = 'ENOENT'; throw e; }
      return files.get(p);
    },
    writeFileSync: (p, data) => { files.set(p, data); },
  };

  const Module = require('module');
  const origLoad = Module._load;
  Module._load = function (request, ...rest) {
    if (request === 'electron') return electron;
    if (request === 'fs') return fakeFs;
    return origLoad.call(this, request, ...rest);
  };
  let mod;
  try { mod = require(MAIN_PATH); } finally { Module._load = origLoad; }
  return { electron, files, mod };
}

function makeElectronMock() {
  const onHandlers = new Map();
  const handleHandlers = new Map();
  const windows = [];
  let dialogResult = { canceled: false, filePaths: [] };

  class BrowserWindow {
    constructor(opts) {
      this.opts = opts;
      this.opacityValue = 1;
      this.maximized = false;
      this.destroyed = false;
      windows.push(this);
    }
    loadFile(file) { this.loadedFile = file; }
    setOpacity(v) { this.opacityValue = v; }
    isMaximized() { return this.maximized; }
    maximize() { this.maximized = true; }
    unmaximize() { this.maximized = false; }
    minimize() { this.minimized = true; }
    close() { this.destroyed = true; }
    isDestroyed() { return this.destroyed; }
    focus() { this.focused = true; }
    on(_event, cb) { this.closedCb = cb; }
    static getAllWindows() { return windows; }
    static fromWebContents(sender) { return windows.find((w) => w.sender === sender) || null; }
  }

  return {
    BrowserWindow,
    windows,
    ipcMain: {
      on: (ch, h) => onHandlers.set(ch, h),
      handle: (ch, h) => handleHandlers.set(ch, h),
    },
    dialog: { showOpenDialog: async () => dialogResult },
    app: {
      whenReady: () => Promise.resolve(),
      on: () => {},
      getName: () => 'strider',
      quit: () => {},
    },
    _on: (ch) => onHandlers.get(ch),
    _handle: (ch) => handleHandlers.get(ch),
    _setDialogResult: (r) => { dialogResult = r; },
  };
}

// главный процесс использует e.sender для поиска окна; в тестах шлём фиктивный sender
const fakeEvent = (win) => ({ sender: win });

test('при отсутствии settings.json используются значения по умолчанию', async () => {
  const { electron } = loadMain();
  const getSettings = electron._handle('get-settings');
  const s = await getSettings();
  // стартовый каталог по умолчанию — каталог запуска программы
  assert.strictEqual(s.opacity, 100);
  assert.strictEqual(s.startupDir, process.cwd());
});

test('пустой startupDir в settings.json заменяется каталогом запуска', async () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ opacity: 80, startupDir: '' }) });
  const s = await electron._handle('get-settings')();
  assert.strictEqual(s.startupDir, process.cwd());
  assert.strictEqual(s.opacity, 80);
});

test('существующий settings.json читается при старте', async () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ opacity: 50, startupDir: 'C:\\old' }) });
  const s = await electron._handle('get-settings')();
  assert.strictEqual(s.opacity, 50);
  assert.strictEqual(s.startupDir, 'C:\\old');
});

test('save-settings объединяет patch с текущими настройками и пишет файл', async () => {
  const { electron, files } = loadMain({ settingsJson: JSON.stringify({ opacity: 100, startupDir: '' }) });
  const save = electron._handle('save-settings');
  const result = await save(fakeEvent(null), { startupDir: 'C:\\new', paneWidths: [100, 200, 300] });
  assert.strictEqual(result.startupDir, 'C:\\new');
  assert.strictEqual(result.opacity, 100); // не затёрто
  const written = JSON.parse(files.get(SETTINGS_FILE));
  assert.deepStrictEqual(written, result);
});

test('set-opacity ограничивает значение диапазоном 30..100 и применяет ко всем окнам', () => {
  const { electron } = loadMain();
  // создаём окно через обработчик open-settings
  electron._on('open-settings')();
  const handler = electron._on('set-opacity');
  handler(null, 10); // меньше 30
  electron.windows.forEach((w) => assert.strictEqual(w.opacityValue, 0.3));
  handler(null, 60);
  electron.windows.forEach((w) => assert.strictEqual(w.opacityValue, 0.6));
  handler(null, 500); // больше 100
  electron.windows.forEach((w) => assert.strictEqual(w.opacityValue, 1));
});

test('pick-directory возвращает путь или null при отмене', async () => {
  const { electron } = loadMain();
  const pick = electron._handle('pick-directory');
  electron._setDialogResult({ canceled: true, filePaths: [] });
  assert.strictEqual(await pick(fakeEvent(null)), null);
  electron._setDialogResult({ canceled: false, filePaths: ['C:\\chosen'] });
  assert.strictEqual(await pick(fakeEvent(null)), 'C:\\chosen');
});

test('окно настроек создаётся один раз (синглтон)', () => {
  const { electron } = loadMain();
  const open = electron._on('open-settings');
  open();
  open();
  const settingsWindows = electron.windows.filter((w) => w.opts.width === 500);
  assert.strictEqual(settingsWindows.length, 1);
});