import { app, BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { getDb } from './db'
import { startHeartbeat, stopHeartbeat } from './sync/connectivity'
import { drain } from './sync/queue'
import { registerAuthIpc } from './ipc/auth.ipc'
import { registerMenuIpc } from './ipc/menu.ipc'
import { registerTablesIpc } from './ipc/tables.ipc'
import { registerOrdersIpc } from './ipc/orders.ipc'
import { registerShiftsIpc } from './ipc/shifts.ipc'
import { registerSyncIpc } from './ipc/sync.ipc'
import { registerPrinterIpc } from './ipc/printer.ipc'

process.env.APP_ROOT = app.getAppPath()

let mainWindow: BrowserWindow | null = null
let drainTimer: NodeJS.Timeout | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#111827',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    titleBarStyle: 'default',
    title: 'FnB POS',
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  getDb()

  registerAuthIpc()
  registerMenuIpc()
  registerTablesIpc()
  registerOrdersIpc()
  registerShiftsIpc()
  registerSyncIpc()
  registerPrinterIpc()

  createWindow()
  startHeartbeat()

  drainTimer = setInterval(() => drain(), 60_000)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  stopHeartbeat()
  if (drainTimer) clearInterval(drainTimer)
  if (process.platform !== 'darwin') app.quit()
})
