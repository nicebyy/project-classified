const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  setFullscreen: (flag) => ipcRenderer.invoke('win:set-fullscreen', Boolean(flag)),
  isFullscreen: () => ipcRenderer.invoke('win:is-fullscreen'),
  setWindowSize: (width, height) => ipcRenderer.invoke('win:set-size', { width, height }),
  setZoomFactor: (factor) => ipcRenderer.invoke('win:set-zoom', Number(factor)),
  quit: () => ipcRenderer.invoke('app:quit'),
})
