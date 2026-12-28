const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let settingsWindow = null;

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