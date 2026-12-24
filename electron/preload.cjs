const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  setFullscreen: (flag) => ipcRenderer.invoke('win:set-fullscreen', Boolean(flag)),
  isFullscreen: () => ipcRenderer.invoke('win:is-fullscreen'),
  setWindowSize: (width, height) => ipcRenderer.invoke('win:set-size', { width, height }),
  quit: () => ipcRenderer.invoke('app:quit'),
})
