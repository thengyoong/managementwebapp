import { ipcMain } from 'electron'
import { login, logout, getUser } from '../auth'

export function registerAuthIpc() {
  ipcMain.handle('auth:login', async (_event, email: string, password: string) => {
    return login(email, password)
  })

  ipcMain.handle('auth:logout', async () => {
    logout()
  })

  ipcMain.handle('auth:getSession', async () => {
    return getUser()
  })
}
