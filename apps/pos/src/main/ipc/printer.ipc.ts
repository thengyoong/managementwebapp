import { ipcMain } from 'electron'
import { printReceipt } from '../printer/receipt'

export function registerPrinterIpc() {
  ipcMain.handle('printer:printReceipt', async (_e, orderId: string) => {
    await printReceipt(orderId)
  })
}
