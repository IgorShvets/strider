const { app, BrowserWindow, ipcMain, dialog } = require('electron');
// Надписи главного процесса хранятся так же централизованно, как и в интерфейсе:
// по одной папке locales/ на язык. Пока язык один — Russian.
const strings = require('./locales/ru.js');
const path = require('path');
const fs = require('fs');
const os = require('os');

let settingsWindow = null;

// Настройки приложения хранятся в settings.json рядом с приложением.
// При запуске всё восстанавливается как в прошлой сессии.
const settingsFile = path.join(__dirname, 'settings.json');
// Стартовый каталог по умолчанию — каталог, из которого запущена программа
let appSettings = { opacity: 100, startupDir: process.cwd(), fontFamily: '', fontSize: 12 };
try {
  Object.assign(appSettings, JSON.parse(fs.readFileSync(settingsFile, 'utf8')));
} catch (_) {
  // файла нет или он битый — используем значения по умолчанию
}
// пустой сохранённый путь тоже считаем «не задан»
if (!appSettings.startupDir) appSettings.startupDir = process.cwd();
let currentOpacity = Math.min(1, Math.max(0.3, appSettings.opacity / 100));

function createWindow(file, width, height) {
  const win = new BrowserWindow({
    width,
    height,
    frame: false,
    backgroundColor: '#1e1e1e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  win.loadFile(file);
  win.setOpacity(currentOpacity);
  return win;
}

app.whenReady().then(() => {
  createWindow('index.html', 1000, 700);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow('index.html', 1000, 700);
  });
});

// Управление окном: действие применяется к окну-отправителю
ipcMain.on('window-minimize', (e) => {
  BrowserWindow.fromWebContents(e.sender)?.minimize();
});

ipcMain.on('window-maximize', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win) return;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
});

ipcMain.on('window-close', (e) => {
  BrowserWindow.fromWebContents(e.sender)?.close();
});

// Временный лог действий с редактированием строки пути.
// Файл PATH_EDIT_LOG.txt — удалить после отладки!
const pathEditLogFile = path.join(__dirname, 'PATH_EDIT_LOG.txt');
ipcMain.on('path-edit-log', (_e, line) => {
  try { fs.appendFileSync(pathEditLogFile, line + '\n'); } catch (_) {}
});

ipcMain.on('set-opacity', (_e, value) => {
  // Прозрачность всего интерфейса: применяем ко всем окнам
  currentOpacity = Math.min(1, Math.max(0.3, value / 100));
  BrowserWindow.getAllWindows().forEach((win) => win.setOpacity(currentOpacity));
});

// Чтение/запись настроек. save-merge: принимаем только переданные ключи.
ipcMain.handle('get-settings', () => appSettings);
ipcMain.handle('save-settings', (_e, patch) => {
  Object.assign(appSettings, patch);
  try { fs.writeFileSync(settingsFile, JSON.stringify(appSettings, null, 2)); } catch (_) {}
  // Горячие клавиши мгновенно распространяем на все окна (главное + настройки)
  if (patch.hotkeys) {
    BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('hotkeys-changed', patch.hotkeys));
  }
  return appSettings;
});

// файловые системы, которые не считаем «дисками» (виртуальные)
const VIRTUAL_FS = new Set([
  'proc', 'sysfs', 'devpts', 'devtmpfs', 'tmpfs', 'cgroup', 'cgroup2',
  'overlay', 'autofs', 'binfmt_misc', 'debugfs', 'securityfs', 'pstore',
  'tracefs', 'fusectl', 'configfs', 'mqueue', 'hugetlbfs', 'nsfs', 'ramfs',
  'efivarfs', 'bpf', 'pipefs', 'rpc_pipefs', 'squashfs',
]);

// смонтированные точки (Linux): внешние диски и разделы — из /proc/mounts,
// плюс всегда домашняя папка
function listMountPoints() {
  const seen = new Set();
  const entries = [];
  try {
    const lines = fs.readFileSync('/proc/mounts', 'utf8').split('\n');
    for (const line of lines) {
      const parts = line.split(' ');
      if (parts.length < 3) continue;
      if (VIRTUAL_FS.has(parts[2])) continue;
      const mountpoint = parts[1];
      if (seen.has(mountpoint)) continue;
      seen.add(mountpoint);
      entries.push({ name: mountpoint, isDirectory: true });
    }
  } catch (_) {}
  const home = os.homedir();
  if (home && !seen.has(home)) entries.push({ name: home, isDirectory: true });
  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

// диски, доступные на этой машине (только Windows)
function listDrives() {
  const drives = [];
  for (let code = 65; code <= 90; code++) {
    const letter = String.fromCharCode(code);
    try {
      if (fs.existsSync(letter + ':\\')) drives.push({ name: letter + ':', isDirectory: true });
    } catch (_) {}
  }
  return drives.sort((a, b) => a.name.localeCompare(b.name));
}

// Список файлов и папок каталога на уровень выше заданного.
// Папки первыми, внутри — по имени.
// Если каталог — корень файловой системы, выше него ничего нет:
// на Windows показываем список дисков, на Linux — смонтированные точки.
function listParentOfDir(dir) {
  const raw = String(dir || '');
  if (!raw) return [];
  try {
    const p = path.resolve(raw);
    const isRoot = p.toLowerCase() === path.parse(p).root.toLowerCase();
    if (isRoot && process.platform === 'win32') return listDrives();
    if (isRoot && process.platform === 'linux') return listMountPoints();
    const parent = path.dirname(p);
    return fs.readdirSync(parent, { withFileTypes: true })
      .map((d) => ({ name: d.name, isDirectory: d.isDirectory() }))
      .sort((a, b) => (Number(b.isDirectory) - Number(a.isDirectory)) || a.name.localeCompare(b.name));
  } catch (_) {
    return [];
  }
}

// Список каталога на уровень выше стартового
ipcMain.handle('list-startup-parent', () => listParentOfDir(appSettings.startupDir));

// То же для произвольного каталога (навигация «Курсор влево»)
ipcMain.handle('list-parent-of', (_e, dir) => listParentOfDir(dir));

// Содержимое стартового каталога (центральный блок).
// Папки первыми, внутри — по имени.
ipcMain.handle('list-startup', () => {
  try {
    return fs.readdirSync(appSettings.startupDir, { withFileTypes: true })
      .map((d) => ({ name: d.name, isDirectory: d.isDirectory() }))
      .sort((a, b) => (Number(b.isDirectory) - Number(a.isDirectory)) || a.name.localeCompare(b.name));
  } catch (_) {
    return [];
  }
});

// Проверка существования пути (редактирование строки пути: введённый
// текст проверяется перед переходом).
ipcMain.handle('path-exists', (_e, p) => {
  try {
    return fs.existsSync(String(p || ''));
  } catch (_) {
    return false;
  }
});

// Содержимое произвольного каталога (навигация кнопкой «влево»).
// Папки первыми, внутри — по имени. Если каталог не читается — пустой список.
ipcMain.handle('list-directory', (_e, dir) => {
  try {
    const p = String(dir || '');
    if (!p) return [];
    return fs.readdirSync(p, { withFileTypes: true })
      .map((d) => ({ name: d.name, isDirectory: d.isDirectory() }))
      .sort((a, b) => (Number(b.isDirectory) - Number(a.isDirectory)) || a.name.localeCompare(b.name));
  } catch (_) {
    return [];
  }
});

// Список шрифтов приложения: имена семейств из css-файлов папки fonts
ipcMain.handle('list-fonts', () => {
  try {
    const dir = path.join(__dirname, 'fonts');
    const names = new Set();
    fs.readdirSync(dir).filter((f) => f.endsWith('.css')).forEach((f) => {
      const css = fs.readFileSync(path.join(dir, f), 'utf8');
      const m = css.match(/font-family:\s*["']([^"']+)["']/);
      if (m) names.add(m[1]);
    });
    return Array.from(names).sort();
  } catch (_) {
    return [];
  }
});

// Выбор шрифта: сохраняем в настройки и применяем во всех окнах
ipcMain.on('set-font-family', (_e, family) => {
  appSettings.fontFamily = family || '';
  try { fs.writeFileSync(settingsFile, JSON.stringify(appSettings, null, 2)); } catch (_) {}
  BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('apply-font', appSettings.fontFamily));
});

// Размер шрифта: сохраняем в настройки и применяем во всех окнах.
// 0 — размер по умолчанию (12 px из CSS).
ipcMain.on('set-font-size', (_e, size) => {
  appSettings.fontSize = Number(size) || 0;
  try { fs.writeFileSync(settingsFile, JSON.stringify(appSettings, null, 2)); } catch (_) {}
  BrowserWindow.getAllWindows().forEach((win) => win.webContents.send('apply-font-size', appSettings.fontSize));
});

// Диалог выбора каталога: возвращает путь или null, если отменено
ipcMain.handle('pick-directory', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: strings.pickDialogTitle,
    properties: ['openDirectory', 'createDirectory'],
    buttonLabel: strings.pickDialogButton,
  });
  return canceled || filePaths.length === 0 ? null : filePaths[0];
});

// Размер окна настроек хранится в настройках: при следующем открытии
// восстанавливается последний, выбранный пользователем
const DEFAULT_SETTINGS_WINDOW = { width: 740, height: 640 };
let saveSettingsWinTimer = null;

ipcMain.on('open-settings', () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }
  const size = appSettings.settingsWindowSize || DEFAULT_SETTINGS_WINDOW;
  settingsWindow = createWindow('settings.html', size.width, size.height);
  // сохраняем размер с дебаунсом, чтобы не писать файл на каждый кадр
  settingsWindow.on('resize', () => {
    clearTimeout(saveSettingsWinTimer);
    saveSettingsWinTimer = setTimeout(() => {
      if (!settingsWindow || settingsWindow.isDestroyed()) return;
      const b = settingsWindow.getBounds();
      appSettings.settingsWindowSize = { width: b.width, height: b.height };
      try { fs.writeFileSync(settingsFile, JSON.stringify(appSettings, null, 2)); } catch (_) {}
    }, 300);
  });
  settingsWindow.on('closed', () => {
    clearTimeout(saveSettingsWinTimer);
    settingsWindow = null;
  });
});