import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL
const DIST = path.join(__dirname, '..')
const PUBLIC = VITE_DEV_SERVER_URL ? path.join(DIST, '../public') : path.join(DIST, '../dist')

let win: BrowserWindow | null = null

/** The core writes this file (mode 0600) on first start; only this user can read it. */
function readToken(): string {
  const home = process.env.ALLY_HOME || path.join(os.homedir(), '.ally')
  try {
    return readFileSync(path.join(home, 'token'), 'utf8').trim()
  } catch {
    return ''
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1080,
    minHeight: 680,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0a0e1a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  if (process.platform === 'win32') {
    // Windows 11 acrylic backdrop; a no-op elsewhere
    ;(win as unknown as { setBackgroundMaterial?: (m: string) => void }).setBackgroundMaterial?.('acrylic')
  }

  // Links open in the system browser, never inside the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })

  win.once('ready-to-show', () => win?.show())

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(PUBLIC, 'index.html'))
  }
}

ipcMain.handle('ally:token', () => readToken())
ipcMain.on('window:minimize', () => win?.minimize())
ipcMain.on('window:close', () => win?.close())

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
  win = null
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
