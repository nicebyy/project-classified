const fs = require('node:fs')
const path = require('node:path')
const { app, BrowserWindow, ipcMain, shell } = require('electron')

// Keep single desktop instance
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
}

let mainWindow = null

function resolveIconPath() {
  const ico = path.join(__dirname, '..', 'build', 'icon.ico')
  if (fs.existsSync(ico)) return ico
  const png = path.join(__dirname, '..', 'build', 'icon.png')
  if (fs.existsSync(png)) return png
  return undefined
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: '정파 후 13분: 1143 kHz — 령하 기록보관소 (1999)',
    icon: resolveIconPath(),
    backgroundColor: '#060908',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.removeMenu()

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  // Open external links in system browser if any
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html')
  mainWindow.loadFile(indexPath)
}

ipcMain.handle('win:set-fullscreen', (_ev, flag) => {
  if (!mainWindow) return false
  mainWindow.setFullScreen(Boolean(flag))
  return mainWindow.isFullScreen()
})

ipcMain.handle('win:is-fullscreen', () => {
  return mainWindow ? mainWindow.isFullScreen() : false
})

ipcMain.handle('win:set-size', (_ev, { width, height }) => {
  if (!mainWindow) return false
  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false)
  if (mainWindow.isMaximized()) mainWindow.unmaximize()
  mainWindow.setSize(Math.max(1024, Number(width) || 1280), Math.max(680, Number(height) || 820))
  mainWindow.center()
  return true
})

ipcMain.handle('app:quit', () => {
  app.quit()
})

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
