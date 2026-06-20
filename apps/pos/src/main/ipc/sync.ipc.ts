import { ipcMain } from 'electron'
import { drain, queuedCount } from '../sync/queue'
import { isOnline } from '../sync/connectivity'
import type { SyncStatus } from '../../shared/types'

export function registerSyncIpc() {
  ipcMain.handle('sync:getStatus', async (): Promise<SyncStatus> => {
    return { online: isOnline(), queuedCount: queuedCount() }
  })

  ipcMain.handle('sync:drain', async () => {
    await drain()
  })
}
