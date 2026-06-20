import { ipcMain } from 'electron'
import { syncMenu, getCategories, getLastSyncAt } from '../sync/menu-sync'

export function registerMenuIpc() {
  ipcMain.handle('menu:sync', async (_event, outletId: string) => {
    await syncMenu(outletId)
  })

  ipcMain.handle('menu:getCategories', async () => {
    return getCategories()
  })

  ipcMain.handle('menu:getLastSyncAt', async () => {
    return getLastSyncAt()
  })
}
