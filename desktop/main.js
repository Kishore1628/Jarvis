const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');

const isWindows = process.platform === 'win32';

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    title: 'Jarvis',
    backgroundColor: '#070b14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  window.once('ready-to-show', () => window.show());
  window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  // Jarvis is an offline assistant shell. Do not allow the rendered UI to navigate
  // to arbitrary web content or open new windows.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://') && url !== 'about:blank') event.preventDefault();
  });
}

ipcMain.handle('jarvis:info', () => ({
  platform: process.platform,
  arch: process.arch,
  version: app.getVersion(),
}));

ipcMain.handle('jarvis:open', async (_event, target) => {
  // Only expose a small, explicit allowlist. There is deliberately no generic
  // shell execution or arbitrary URL bridge in the renderer.
  if (target !== 'settings' || !isWindows) {
    return { ok: false, error: 'This action is not available on this platform.' };
  }
  try {
    await shell.openExternal('ms-settings:privacy');
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Unable to open settings.' };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
