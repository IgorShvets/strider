const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let settingsWindow = null;

// Настройки приложения хранятся в settings.json рядом с приложением.
// При запуске всё восстанавливается как в прошлой сессии.
const settingsFile = path.join(__dirname, 'settings.json');
// Стартовый каталог по умолчанию — каталог, из которого запущена программа
let appSettings = { opacity: 100, startupDir: process.cwd() };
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
  return appSettings;
});

// Диалог выбора каталога: возвращает путь или null, если отменено
ipcMain.handle('pick-directory', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Выбор стартового каталога',
    properties: ['openDirectory', 'createDirectory'],
    buttonLabel: 'Выбрать',
  });
  return canceled || filePaths.length === 0 ? null : filePaths[0];
});

ipcMain.on('open-settings', () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }
  settingsWindow = createWindow('settings.html', 500, 400);
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
});