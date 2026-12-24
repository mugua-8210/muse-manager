const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mgr', {
  switchTo: (id) => ipcRenderer.invoke('switch', id),
  reload: () => ipcRenderer.invoke('reload'),
  removeView: (id) => ipcRenderer.invoke('remove-view', id)
});
