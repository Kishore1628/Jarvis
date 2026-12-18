const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jarvis', {
  platform: process.platform,
  arch: process.arch,
  info: () => ipcRenderer.invoke('jarvis:info'),
  open: (target) => ipcRenderer.invoke('jarvis:open', target),
});
