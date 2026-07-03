// Minimal bridge for the tray window: open the main window, update the
// tray badge. Nothing else crosses the boundary.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fable', {
  openMain: () => ipcRenderer.send('fable:open-main'),
  setBadge: (n) => ipcRenderer.send('fable:badge', Number(n) || 0),
});
