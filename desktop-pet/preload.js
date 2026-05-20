const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadState: () => ipcRenderer.invoke('pet:load-state'),
  saveState: (state) => ipcRenderer.invoke('pet:save-state', state),
  notify: (title, body) => ipcRenderer.send('pet:notify', title, body),
  getScreenBounds: () => ipcRenderer.invoke('pet:get-screen-bounds'),
  moveWindow: (x, y) => ipcRenderer.send('pet:move-window', x, y),
  setIgnoreMouseEvents: (ignore) => ipcRenderer.send('pet:set-ignore-mouse', ignore),
  onAction: (callback) => ipcRenderer.on('pet:action', (_, action) => callback(action)),
  onTrayAction: (callback) => ipcRenderer.on('pet:action', (_, action) => callback(action)),
  updateTray: (mood) => ipcRenderer.send('pet:update-tray', mood)
});
