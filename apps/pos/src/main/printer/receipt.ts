import { getDb } from '../db'
import type { LocalOrder } from '../../shared/types'

function pad(str: string, width: number, right = false): string {
  if (right) return str.slice(0, width).padStart(width)
  return str.slice(0, width).padEnd(width)
}

function line(width = 42): string {
  return '-'.repeat(width)
}

export function buildReceiptText(order: LocalOrder): string {
  const W = 42
  const lines: string[] = []

  lines.push(pad('FNB MANAGEMENT', W, false).replace(/^(.*)$/, (s) => s.replace(/^(\s*)(.+?)(\s*)$/, (_: string, a: string, b: string, c: string) => a + b.toUpperCase().padStart((W + b.length) / 2).padEnd(W - a.length - c.length + b.length))))
  lines.push(pad('Receipt', W / 2).padStart(W / 2 + 7))
  lines.push(line(W))
  lines.push(`Order  : ${order.orderNumber}`)
  if (order.tableNumber) lines.push(`Table  : ${order.tableNumber}`)
  lines.push(`Date   : ${new Date(order.openedAt).toLocaleString('en-MY')}`)
  lines.push(line(W))

  for (const item of order.items.filter((i) => i.status !== 'voided')) {
    const priceStr = `RM ${item.lineTotal.toFixed(2)}`
    const itemLine = `${item.quantity}x ${item.name}`
    lines.push(pad(itemLine, W - priceStr.length) + priceStr)
    for (const m of item.modifiers) {
      const adjStr = m.priceAdjustment !== 0 ? ` (${m.priceAdjustment >= 0 ? '+' : ''}${m.priceAdjustment.toFixed(2)})` : ''
      lines.push(`    + ${m.name}${adjStr}`)
    }
    if (item.notes) lines.push(`    * ${item.notes}`)
  }

  lines.push(line(W))
  const subtotalStr = `RM ${order.subtotal.toFixed(2)}`
  lines.push(pad('Subtotal', W - subtotalStr.length) + subtotalStr)
  const svcStr = `RM ${order.serviceCharge.toFixed(2)}`
  lines.push(pad('Service Charge (10%)', W - svcStr.length) + svcStr)
  const taxStr = `RM ${order.taxAmount.toFixed(2)}`
  lines.push(pad('SST (6%)', W - taxStr.length) + taxStr)
  lines.push(line(W))
  const totalStr = `RM ${order.total.toFixed(2)}`
  lines.push(pad('TOTAL', W - totalStr.length) + totalStr)
  lines.push(line(W))
  lines.push('')
  lines.push(pad('Thank you! Please come again.', W / 2).padStart(W / 2 + 14))
  lines.push(pad('Powered by FnB Management', W / 2).padStart(W / 2 + 12))
  lines.push('')

  return lines.join('\n')
}

export async function printReceipt(orderId: string): Promise<void> {
  const db = getDb()
  const row = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
  if (!row) throw new Error('Order not found')

  const items = db.prepare(`SELECT * FROM order_items WHERE order_id=? ORDER BY rowid ASC`).all(orderId) as any[]
  const mods = db.prepare(`SELECT * FROM order_item_modifiers WHERE order_item_id IN (SELECT id FROM order_items WHERE order_id=?)`).all(orderId) as any[]

  const modsByItem = new Map<string, any[]>()
  for (const m of mods) {
    if (!modsByItem.has(m.order_item_id)) modsByItem.set(m.order_item_id, [])
    modsByItem.get(m.order_item_id)!.push({ modifierOptionId: m.modifier_option_id, name: m.name, priceAdjustment: m.price_adjustment })
  }

  const order: LocalOrder = {
    id: row.id, outletId: row.outlet_id, orderNumber: row.order_number,
    status: row.status, guestCount: row.guest_count, tableNumber: row.table_number,
    subtotal: row.subtotal, serviceCharge: row.service_charge, taxAmount: row.tax_amount, total: row.total,
    openedAt: row.opened_at, closedAt: row.closed_at ?? undefined, synced: !!row.synced,
    items: items.map((i) => ({
      id: i.id, menuItemId: i.menu_item_id, name: i.name,
      unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total,
      status: i.status, notes: i.notes ?? undefined,
      modifiers: modsByItem.get(i.id) ?? [],
    })),
  }

  const text = buildReceiptText(order)

  // Try ESC/POS network print if configured, else log for now
  const printerIp = process.env.PRINTER_IP
  if (printerIp) {
    const { createConnection } = await import('net')
    const ESC = Buffer.from([0x1b])
    const INIT = Buffer.concat([ESC, Buffer.from('@')])
    const CUT = Buffer.concat([ESC, Buffer.from('d\x04')])

    await new Promise<void>((resolve, reject) => {
      const socket = createConnection({ host: printerIp, port: 9100 }, () => {
        socket.write(INIT)
        socket.write(Buffer.from(text, 'ascii'))
        socket.write(CUT)
        socket.end()
        resolve()
      })
      socket.on('error', reject)
      setTimeout(() => reject(new Error('Printer timeout')), 5000)
    })
  } else {
    console.log('--- RECEIPT ---\n' + text + '\n--- END ---')
  }
}
