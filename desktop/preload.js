const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mgr', {
  switchTo: (id) => ipcRenderer.invoke('switch', id),
  reload: () => ipcRenderer.invoke('reload'),
  removeView: (id) => ipcRenderer.invoke('remove-view', id),
  onSleepState: (cb) => ipcRenderer.on('sleep-state', (_e, state) => cb(state)),
  setAccountSleep: (id, minutes) => ipcRenderer.invoke('set-account-sleep', id, minutes)
});
