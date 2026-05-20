const { app, BrowserWindow, Tray, Menu, nativeImage, Notification, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray;
const statePath = path.join(app.getPath('userData'), 'pet-state.json');

function createTrayIcon() {
  const size = 16;
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect x="4" y="6" width="8" height="7" rx="1" fill="#ffb6c1"/>
    <polygon points="3,6 5,2 7,6" fill="#ffb6c1"/>
    <polygon points="9,6 11,2 13,6" fill="#ffb6c1"/>
    <circle cx="6" cy="9" r="1" fill="#333"/>
    <circle cx="10" cy="9" r="1" fill="#333"/>
    <ellipse cx="8" cy="11" rx="1.5" ry="1" fill="#ff9999"/>
  </svg>`;
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(canvas).toString('base64')}`;
  return nativeImage.createFromDataURL(dataUrl);
}

function createWindow() {
  const primary = screen.getPrimaryDisplay();
  const { width: sw, height: sh } = primary.workAreaSize;

  mainWindow = new BrowserWindow({
    width: 220,
    height: 200,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.setPosition(Math.floor((sw - 220) / 2), sh - 220);
}

function createTray() {
  const icon = createTrayIcon();
  tray = new Tray(icon);
  tray.setToolTip('桌面宠物 - Pixel');
  updateTrayMenu();

  tray.on('double-click', () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

function updateTrayMenu(mood = '开心') {
  const contextMenu = Menu.buildFromTemplate([
    { label: `状态: ${mood}`, enabled: false },
    { type: 'separator' },
    { label: '喂食', click: () => mainWindow.webContents.send('pet:action', 'feed') },
    { label: '玩耍', click: () => mainWindow.webContents.send('pet:action', 'play') },
    { label: '睡觉', click: () => mainWindow.webContents.send('pet:action', 'sleep') },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() }
  ]);
  tray.setContextMenu(contextMenu);
}

ipcMain.handle('pet:load-state', () => {
  try {
    if (fs.existsSync(statePath)) {
      return JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    }
  } catch (e) {}
  return null;
});

ipcMain.handle('pet:save-state', (_, state) => {
  try {
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  } catch (e) {}
});

ipcMain.on('pet:notify', (_, title, body) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
});

ipcMain.handle('pet:get-screen-bounds', () => {
  const primary = screen.getPrimaryDisplay();
  return primary.workAreaSize;
});

ipcMain.on('pet:move-window', (_, x, y) => {
  mainWindow.setPosition(Math.floor(x), Math.floor(y));
});

ipcMain.on('pet:set-ignore-mouse', (_, ignore) => {
  mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
});

ipcMain.on('pet:update-tray', (_, mood) => {
  updateTrayMenu(mood);
});

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  // don't quit on window close - keep in tray
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
