// Тесты главного процесса: настройки (дефолты, merge, запись файла),
// IPC-обработчики, диалог выбора каталога. Модуль electron подменяется.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const realFs = require('fs');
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
      // settings.json — только из подмены; остальные файлы (например шрифты) — с диска
      if (p === SETTINGS_FILE) {
        if (!files.has(p)) { const e = new Error('ENOENT'); e.code = 'ENOENT'; throw e; }
        return files.get(p);
      }
      return realFs.readFileSync(p, enc);
    },
    writeFileSync: (p, data) => { files.set(p, data); },
    readdirSync: realFs.readdirSync.bind(realFs),
    existsSync: realFs.existsSync.bind(realFs),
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
      this.sentMessages = [];
      this.webContents = { send: (channel, ...args) => this.sentMessages.push({ channel, args }) };
      windows.push(this);
    }
    loadFile(file) { this.loadedFile = file; }
    setOpacity(v) { this.opacityValue = v; }
    isMaximized() { return this.maximized; }
    maximize() { this.maximized = true; }
    unmaximize() { this.maximized = false; }
    minimize() { this.minimized = true; }
    close() { this.destroyed = true; if (this.closedCb) this.closedCb(); }
    isDestroyed() { return this.destroyed; }
    focus() { this.focused = true; }
    getBounds() { return { width: this.opts.width, height: this.opts.height }; }
    setBounds(b) { this.opts.width = b.width; this.opts.height = b.height; }
    on(event, cb) { this.handlers = this.handlers || {}; this.handlers[event] = cb; }
    fire(event) { if (this.handlers && this.handlers[event]) this.handlers[event](); }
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

test('list-startup-parent отдаёт содержимое каталога-родителя стартового', async () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ startupDir: path.join(realFs.realpathSync.native(process.cwd()), 'test-catalog') + path.sep }) });
  const list = electron._handle('list-startup-parent');
  const entries = await list();
  assert.ok(Array.isArray(entries));
  // родитель test-catalog — корень проекта: там есть и папки, и файлы
  assert.ok(entries.some((e) => e.isDirectory));
  assert.ok(entries.some((e) => !e.isDirectory));
  // папки первыми
  const firstFileIdx = entries.findIndex((e) => !e.isDirectory);
  entries.slice(0, firstFileIdx).forEach((e) => assert.ok(e.isDirectory));
});

test('list-startup отдаёт содержимое стартового каталога', async () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ startupDir: realFs.realpathSync.native(process.cwd()) }) });
  const list = electron._handle('list-startup');
  const entries = await list();
  assert.ok(Array.isArray(entries));
  // в корне проекта есть и папки, и файлы
  assert.ok(entries.some((e) => e.isDirectory));
  assert.ok(entries.some((e) => !e.isDirectory));
  const firstFileIdx = entries.findIndex((e) => !e.isDirectory);
  entries.slice(0, firstFileIdx).forEach((e) => assert.ok(e.isDirectory));
});

test('list-startup возвращает пустой список при недоступном каталоге', async () => {
  const bad = process.platform === 'win32' ? 'Z:\\нет-такого-каталога' : '/нет-такого-каталога';
  const { electron } = loadMain({ settingsJson: JSON.stringify({ startupDir: bad }) });
  const list = electron._handle('list-startup');
  assert.deepStrictEqual(await list(), []);
});

test('list-startup-parent показывает диски, когда стартовый каталог — корень диска (Windows)', { skip: process.platform !== 'win32' }, async () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ startupDir: 'C:\\' }) });
  const entries = await electron._handle('list-startup-parent')();
  assert.ok(Array.isArray(entries) && entries.length > 0, 'ожидаем список дисков');
  assert.ok(entries.every((e) => e.isDirectory), 'диски — это папки');
  assert.ok(entries.some((e) => e.name === 'C:'), 'ожидаем диск C:');
});

test('list-startup-parent показывает смонтированные точки на Linux при корневом стартовом каталоге', { skip: process.platform !== 'linux' }, async () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ startupDir: '/' }) });
  const entries = await electron._handle('list-startup-parent')();
  assert.ok(Array.isArray(entries) && entries.length > 0, 'ожидаем список точек монтирования');
  assert.ok(entries.every((e) => e.isDirectory), 'все записи — папки');
  assert.ok(entries.some((e) => e.name === '/'), 'ожидаем корень /');
  assert.ok(entries.some((e) => e.name === require('os').homedir()), 'ожидаем домашнюю папку');
});

test('list-startup-parent возвращает пустой список при недоступном каталоге', async () => {
  const bad = process.platform === 'win32' ? 'Z:\\нет-такого-каталога' : '/нет-такого-каталога';
  const { electron } = loadMain({ settingsJson: JSON.stringify({ startupDir: bad }) });
  const list = electron._handle('list-startup-parent');
  assert.deepStrictEqual(await list(), []);
});

test('list-parent-of отдаёт содержимое каталога-родителя запрошенного пути', async () => {
  const { electron } = loadMain();
  const child = path.join(realFs.realpathSync.native(process.cwd()), 'test-catalog');
  const entries = await electron._handle('list-parent-of')(null, child);
  assert.ok(Array.isArray(entries));
  assert.ok(entries.some((e) => e.isDirectory));
  assert.ok(entries.some((e) => !e.isDirectory));
});

test('list-parent-of показывает диски при корневом пути на Windows', { skip: process.platform !== 'win32' }, async () => {
  const { electron } = loadMain();
  const entries = await electron._handle('list-parent-of')(null, 'C:\\');
  assert.ok(Array.isArray(entries) && entries.length > 0, 'ожидаем список дисков');
  assert.ok(entries.every((e) => e.isDirectory), 'диски — это папки');
  assert.ok(entries.some((e) => e.name === 'C:'), 'ожидаем диск C:');
});

test('list-parent-of возвращает пустой список при недоступном пути', async () => {
  const { electron } = loadMain();
  assert.deepStrictEqual(await electron._handle('list-parent-of')(null, ''), []);
});

test('list-directory отдаёт содержимое запрошенного каталога, папки первыми', async () => {
  const { electron } = loadMain();
  const list = electron._handle('list-directory');
  const dir = path.join(realFs.realpathSync.native(process.cwd()), 'test-catalog');
  const entries = await list(null, dir);
  assert.ok(Array.isArray(entries) && entries.length > 0);
  const firstFileIdx = entries.findIndex((e) => !e.isDirectory);
  if (firstFileIdx > 0) entries.slice(0, firstFileIdx).forEach((e) => assert.ok(e.isDirectory));
  // родитель test-catalog — тот же каталог, что и в тесте list-startup
  assert.ok(entries.some((e) => e.isDirectory));
});

test('list-directory возвращает пустой список при пустом или недоступном пути', async () => {
  const { electron } = loadMain();
  const list = electron._handle('list-directory');
  assert.deepStrictEqual(await list(null, ''), []);
  const bad = process.platform === 'win32' ? 'Z:\\нет-такого-каталога' : '/нет-такого-каталога';
  assert.deepStrictEqual(await list(null, bad), []);
});

test('list-fonts отдаёт имена семейств из css-файлов папки fonts', async () => {
  const { electron } = loadMain();
  const fonts = await electron._handle('list-fonts')();
  assert.ok(Array.isArray(fonts));
  assert.ok(fonts.includes('Inter'), 'ожидаем Inter в списке шрифтов');
});

test('set-font-family сохраняет настройку и рассылает apply-font во все окна', () => {
  const { electron, files } = loadMain();
  electron._on('open-settings')(); // создаём окно настроек
  electron._on('set-font-family')(null, 'Inter');
  const saved = JSON.parse(files.get(SETTINGS_FILE));
  assert.strictEqual(saved.fontFamily, 'Inter');
  electron.windows.forEach((w) => {
    const msg = w.sentMessages.find((m) => m.channel === 'apply-font');
    assert.ok(msg, 'окно должно получить apply-font');
    assert.deepStrictEqual(msg.args, ['Inter']);
  });
  // пустое значение сбрасывает шрифт на системный
  electron._on('set-font-family')(null, '');
  assert.strictEqual(JSON.parse(files.get(SETTINGS_FILE)).fontFamily, '');
});

test('set-font-size сохраняет настройку и рассылает apply-font-size во все окна', () => {
  const { electron, files } = loadMain();
  electron._on('open-settings')(); // создаём окно настроек
  electron._on('set-font-size')(null, 16);
  const saved = JSON.parse(files.get(SETTINGS_FILE));
  assert.strictEqual(saved.fontSize, 16);
  electron.windows.forEach((w) => {
    const msg = w.sentMessages.find((m) => m.channel === 'apply-font-size');
    assert.ok(msg, 'окно должно получить apply-font-size');
    assert.deepStrictEqual(msg.args, [16]);
  });
  // нечисловое значение сбрасывает размер на 0 (по умолчанию из CSS)
  electron._on('set-font-size')(null, 'abc');
  assert.strictEqual(JSON.parse(files.get(SETTINGS_FILE)).fontSize, 0);
});

test('окно настроек создаётся один раз (синглтон)', () => {
  const { electron } = loadMain();
  const open = electron._on('open-settings');
  open();
  open();
  const settingsWindows = electron.windows.filter((w) => w.opts.width === 740);
  assert.strictEqual(settingsWindows.length, 1);
});

test('окно настроек открывается в сохранённом размере', () => {
  const { electron } = loadMain({ settingsJson: JSON.stringify({ settingsWindowSize: { width: 900, height: 700 } }) });
  electron._on('open-settings')();
  const win = electron.windows.find((w) => w.opts.width === 900);
  assert.ok(win, 'окно должно быть создано с сохранённой шириной');
  assert.strictEqual(win.opts.height, 700);
});

test('изменение размера окна настроек сохраняется в settings.json', async () => {
  const { electron, files } = loadMain();
  const open = electron._on('open-settings');
  open();
  const win = electron.windows.find((w) => w.opts.width === 740);
  win.setBounds({ width: 800, height: 600 });
  win.fire('resize');
  await new Promise((r) => setTimeout(r, 400));
  const saved = JSON.parse(files.get(SETTINGS_FILE));
  assert.deepStrictEqual(saved.settingsWindowSize, { width: 800, height: 600 });
  // повторное открытие использует сохранённый размер
  win.close();
  open();
  const win2 = electron.windows.find((w) => w.opts.width === 800);
  assert.ok(win2, 'после изменения размера окно должно открыться в новом размере');
});