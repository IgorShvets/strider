const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  openSettings: () => ipcRenderer.send('open-settings'),
  setOpacity: (value) => ipcRenderer.send('set-opacity', value),
  pickDirectory: () => ipcRenderer.invoke('pick-directory'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (patch) => ipcRenderer.invoke('save-settings', patch),
  listStartupParent: () => ipcRenderer.invoke('list-startup-parent'),
  listStartup: () => ipcRenderer.invoke('list-startup'),
  listDirectory: (dir) => ipcRenderer.invoke('list-directory', dir),
  pathExists: (p) => ipcRenderer.invoke('path-exists', p),
  listParentOf: (dir) => ipcRenderer.invoke('list-parent-of', dir),
  listFonts: () => ipcRenderer.invoke('list-fonts'),
  setFontFamily: (family) => ipcRenderer.send('set-font-family', family),
  onFontFamily: (cb) => ipcRenderer.on('apply-font', (_e, family) => cb(family)),
  setFontSize: (size) => ipcRenderer.send('set-font-size', size),
  onFontSize: (cb) => ipcRenderer.on('apply-font-size', (_e, size) => cb(size)),
  onHotkeysChanged: (cb) => ipcRenderer.on('hotkeys-changed', (_e, hotkeys) => cb(hotkeys)),
  logPathEdit: (line) => ipcRenderer.send('path-edit-log', line),
});