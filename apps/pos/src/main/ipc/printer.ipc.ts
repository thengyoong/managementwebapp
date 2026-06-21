import { ipcMain } from 'electron'
import { getDb } from '../db'
import { printReceipt } from '../printer/receipt'
import { printKitchenChit } from '../printer/kitchen'
import type { KitchenChitItem } from '../printer/kitchen'

export function registerPrinterIpc() {
  ipcMain.handle('printer:printReceipt', async (_e, orderId: string) => {
    await printReceipt(orderId)
  })

  // Returns all cached printers
  ipcMain.handle('printer:getAll', async () => {
    const db = getDb()
    return db.prepare(`SELECT * FROM printers ORDER BY name ASC`).all()
  })

  // Fire kitchen chits: groups order items by their category's printer, sends one chit per printer.
  // Falls back to PRINTER_IP env var if an item's category has no assigned printer.
  ipcMain.handle('printer:fireOrder', async (_e, orderId: string) => {
    const db = getDb()
    const order = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    if (!order) throw new Error('Order not found')

    const items = db.prepare(
      `SELECT oi.*, mi.category_id, mc.printer_id, mc.name as category_name
       FROM order_items oi
       JOIN menu_items mi ON mi.id = oi.menu_item_id
       JOIN menu_categories mc ON mc.id = mi.category_id
       WHERE oi.order_id = ? AND oi.status != 'voided'`
    ).all(orderId) as any[]

    if (!items.length) return { printed: 0 }

    // Group items by printer_id (null = default fallback printer)
    const groups = new Map<string | null, any[]>()
    for (const item of items) {
      const key = item.printer_id ?? null
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(item)
    }

    const printers = db.prepare(`SELECT * FROM printers`).all() as any[]
    const printerMap = new Map(printers.map((p: any) => [p.id, p]))
    const fallbackIp = process.env.PRINTER_IP ?? null

    const results: { printer: string; ok: boolean; error?: string }[] = []

    for (const [printerId, groupItems] of groups) {
      const printer = printerId ? printerMap.get(printerId) : null
      const ip = printer?.ip_address ?? fallbackIp
      const port = printer?.port ?? 9100
      const printerName = printer?.name ?? 'Kitchen'

      const chitItems: KitchenChitItem[] = groupItems.map((i: any) => {
        const mods = db.prepare(
          `SELECT name FROM order_item_modifiers WHERE order_item_id=?`
        ).all(i.id) as any[]
        return { name: i.name, quantity: i.quantity, notes: i.notes ?? undefined, modifiers: mods }
      })

      if (!ip) {
        console.log(`[printer] No IP for printer "${printerName}" — chit logged:\n`, buildChitLog(chitItems))
        results.push({ printer: printerName, ok: true })
        continue
      }

      try {
        await printKitchenChit(ip, port, order.order_number, order.table_number ?? undefined, printerName, chitItems)
        results.push({ printer: printerName, ok: true })
      } catch (e: any) {
        console.error(`[printer] Failed to print to ${printerName} (${ip}):`, e.message)
        results.push({ printer: printerName, ok: false, error: e.message })
      }
    }

    return { printed: results.filter((r) => r.ok).length, results }
  })
}

function buildChitLog(items: KitchenChitItem[]): string {
  return items.map((i) => `  ${i.quantity}x ${i.name}${i.notes ? ` [${i.notes}]` : ''}`).join('\n')
}
