import { ipcMain } from 'electron'
import { getDb, nextOrderNumber } from '../db'
import { getValidToken } from '../auth'
import { enqueue } from '../sync/queue'
import { isOnline } from '../sync/connectivity'
import { randomUUID } from 'crypto'
import type { LocalOrder, LocalOrderItem, OrderItemModifier, OrderStatus, PaymentResult } from '../../shared/types'

const OPS_URL = process.env.OPS_URL ?? 'http://localhost:3003'
const SST_RATE = 0.06
const SERVICE_CHARGE_RATE = 0.10

function round(v: number): number {
  return Math.round(v * 20) / 20
}

function buildLocalOrder(row: any, items: any[]): LocalOrder {
  return {
    id: row.id, serverId: row.server_id ?? undefined,
    outletId: row.outlet_id, tableId: row.table_id ?? undefined,
    tableNumber: row.table_number ?? undefined, shiftId: row.shift_id ?? undefined,
    orderNumber: row.order_number, status: row.status,
    guestCount: row.guest_count, subtotal: row.subtotal,
    serviceCharge: row.service_charge, taxAmount: row.tax_amount, total: row.total,
    notes: row.notes ?? undefined, openedAt: row.opened_at, closedAt: row.closed_at ?? undefined,
    items, synced: !!row.synced,
  }
}

function getOrderItems(db: ReturnType<typeof getDb>, orderId: string): LocalOrderItem[] {
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid ASC`).all(orderId) as any[]
  const mods = db.prepare(`SELECT * FROM order_item_modifiers WHERE order_item_id IN (SELECT id FROM order_items WHERE order_id = ?)`).all(orderId) as any[]

  const modsByItem = new Map<string, OrderItemModifier[]>()
  for (const m of mods) {
    if (!modsByItem.has(m.order_item_id)) modsByItem.set(m.order_item_id, [])
    modsByItem.get(m.order_item_id)!.push({
      modifierOptionId: m.modifier_option_id, name: m.name, priceAdjustment: m.price_adjustment,
    })
  }

  return items.map((i) => ({
    id: i.id, menuItemId: i.menu_item_id, name: i.name,
    unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total,
    status: i.status, notes: i.notes ?? undefined, voidReason: i.void_reason ?? undefined,
    modifiers: modsByItem.get(i.id) ?? [],
  }))
}

function recalculate(db: ReturnType<typeof getDb>, orderId: string) {
  const items = db.prepare(`SELECT line_total FROM order_items WHERE order_id = ? AND status != 'voided'`).all(orderId) as { line_total: number }[]
  const subtotal = items.reduce((s, i) => s + i.line_total, 0)
  const serviceCharge = round(subtotal * SERVICE_CHARGE_RATE)
  const taxAmount = round((subtotal + serviceCharge) * SST_RATE)
  const total = round(subtotal + serviceCharge + taxAmount)
  db.prepare(`UPDATE orders SET subtotal=?, service_charge=?, tax_amount=?, total=? WHERE id=?`).run(subtotal, serviceCharge, taxAmount, total, orderId)
  return { subtotal, serviceCharge, taxAmount, total }
}

export function registerOrdersIpc() {
  ipcMain.handle('orders:create', async (_e, outletId: string, tableId?: string, shiftId?: string, guestCount = 1) => {
    const db = getDb()
    const id = randomUUID()
    const orderNumber = nextOrderNumber()
    const openedAt = new Date().toISOString()

    let tableNumber: string | undefined
    if (tableId) {
      const t = db.prepare(`SELECT table_number FROM floor_tables WHERE id = ?`).get(tableId) as any
      tableNumber = t?.table_number
      db.prepare(`UPDATE floor_tables SET status='occupied', active_order_id=?, active_order_number=? WHERE id=?`).run(id, orderNumber, tableId)
    }

    db.prepare(
      `INSERT INTO orders (id, outlet_id, table_id, table_number, shift_id, order_number, status, guest_count, subtotal, service_charge, tax_amount, total, opened_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?, 0, 0, 0, 0, ?, 0)`
    ).run(id, outletId, tableId ?? null, tableNumber ?? null, shiftId ?? null, orderNumber, guestCount, openedAt)

    const serverShiftId = shiftId
      ? (db.prepare(`SELECT server_id FROM shifts WHERE id=?`).get(shiftId) as any)?.server_id ?? null
      : null
    const serverPayload = { outletId, tableId: tableId ?? null, shiftId: serverShiftId, guestCount }

    if (isOnline()) {
      const token = await getValidToken()
      if (token) {
        fetch(`${OPS_URL}/api/v1/ops/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(serverPayload),
          signal: AbortSignal.timeout(10_000),
        }).then(async (r) => {
          if (r.ok) {
            const data = await r.json() as any
            db.prepare(`UPDATE orders SET server_id=?, synced=1 WHERE id=?`).run(data.id, id)
          }
        }).catch(() => {
          enqueue('ORDER_CREATE', { localId: id, ...serverPayload })
        })
      }
    } else {
      enqueue('ORDER_CREATE', { localId: id, ...serverPayload })
    }

    const row = db.prepare(`SELECT * FROM orders WHERE id=?`).get(id) as any
    return buildLocalOrder(row, [])
  })

  ipcMain.handle('orders:addItem', async (_e, orderId: string, menuItemId: string, quantity: number, modifiers: OrderItemModifier[], notes?: string) => {
    const db = getDb()

    const menuItem = db.prepare(`SELECT * FROM menu_items WHERE id=?`).get(menuItemId) as any
    if (!menuItem) throw new Error('Menu item not found in local cache')

    const modAdjustment = modifiers.reduce((s, m) => s + m.priceAdjustment, 0)
    const unitPrice = menuItem.effective_price + modAdjustment
    const lineTotal = unitPrice * quantity
    const itemId = randomUUID()

    db.prepare(
      `INSERT INTO order_items (id, order_id, menu_item_id, name, unit_price, quantity, line_total, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(itemId, orderId, menuItemId, menuItem.name, unitPrice, quantity, lineTotal, notes ?? null)

    for (const m of modifiers) {
      db.prepare(
        `INSERT INTO order_item_modifiers (id, order_item_id, modifier_option_id, name, price_adjustment)
         VALUES (?, ?, ?, ?, ?)`
      ).run(randomUUID(), itemId, m.modifierOptionId, m.name, m.priceAdjustment)
    }

    recalculate(db, orderId)

    const order = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    const serverOrderId = order.server_id

    if (isOnline() && serverOrderId) {
      const token = await getValidToken()
      if (token) {
        fetch(`${OPS_URL}/api/v1/ops/orders/${serverOrderId}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ menuItemId, quantity, notes, modifiers: modifiers.map((m) => ({ modifierOptionId: m.modifierOptionId })) }),
          signal: AbortSignal.timeout(10_000),
        }).catch(() => {
          enqueue('ORDER_ADD_ITEM', { orderId: serverOrderId, item: { menuItemId, quantity, notes, modifiers: modifiers.map((m) => ({ modifierOptionId: m.modifierOptionId })) } })
        })
      }
    } else {
      enqueue('ORDER_ADD_ITEM', { orderId: serverOrderId ?? orderId, item: { menuItemId, quantity, notes, modifiers: modifiers.map((m) => ({ modifierOptionId: m.modifierOptionId })) } })
    }

    const item = db.prepare(`SELECT * FROM order_items WHERE id=?`).get(itemId) as any
    const mods = db.prepare(`SELECT * FROM order_item_modifiers WHERE order_item_id=?`).all(itemId) as any[]
    return {
      id: item.id, menuItemId: item.menu_item_id, name: item.name,
      unitPrice: item.unit_price, quantity: item.quantity, lineTotal: item.line_total,
      status: item.status, notes: item.notes ?? undefined,
      modifiers: mods.map((m) => ({ modifierOptionId: m.modifier_option_id, name: m.name, priceAdjustment: m.price_adjustment })),
    } as LocalOrderItem
  })

  ipcMain.handle('orders:voidItem', async (_e, orderId: string, itemId: string, reason: string) => {
    const db = getDb()
    db.prepare(`UPDATE order_items SET status='voided', void_reason=? WHERE id=? AND order_id=?`).run(reason, itemId, orderId)
    recalculate(db, orderId)

    const order = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    if (order?.server_id) {
      if (isOnline()) {
        const token = await getValidToken()
        if (token) {
          fetch(`${OPS_URL}/api/v1/ops/orders/${order.server_id}/items/${itemId}/void`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ reason }),
            signal: AbortSignal.timeout(10_000),
          }).catch(() => enqueue('ORDER_VOID_ITEM', { orderId: order.server_id, itemId, reason }))
        }
      } else {
        enqueue('ORDER_VOID_ITEM', { orderId: order.server_id, itemId, reason })
      }
    }
  })

  ipcMain.handle('orders:cancelEmpty', async (_e, orderId: string) => {
    const db = getDb()
    const order = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    if (!order) return

    const activeItems = (db.prepare(`SELECT COUNT(*) as n FROM order_items WHERE order_id=? AND status != 'voided'`).get(orderId) as any).n
    if (activeItems > 0) return

    db.prepare(`DELETE FROM order_item_modifiers WHERE order_item_id IN (SELECT id FROM order_items WHERE order_id=?)`).run(orderId)
    db.prepare(`DELETE FROM order_items WHERE order_id=?`).run(orderId)
    db.prepare(`DELETE FROM orders WHERE id=?`).run(orderId)

    if (order.table_id) {
      db.prepare(`UPDATE floor_tables SET status='available', active_order_id=NULL, active_order_number=NULL WHERE id=?`).run(order.table_id)
    }

    if (order.server_id) {
      if (isOnline()) {
        const token = await getValidToken()
        if (token) {
          fetch(`${OPS_URL}/api/v1/ops/orders/${order.server_id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ status: 'voided' }),
            signal: AbortSignal.timeout(10_000),
          }).catch(() => enqueue('ORDER_STATUS', { orderId: order.server_id, status: 'voided' }))
        }
      } else {
        enqueue('ORDER_STATUS', { orderId: order.server_id, status: 'voided' })
      }
    }
  })

  ipcMain.handle('orders:getOrder', async (_e, orderId: string) => {
    const db = getDb()
    const row = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    if (!row) return null
    return buildLocalOrder(row, getOrderItems(db, orderId))
  })

  ipcMain.handle('orders:getLive', async (_e, outletId: string) => {
    const db = getDb()
    const rows = db.prepare(`SELECT * FROM orders WHERE outlet_id=? AND status IN ('open','in_prep','served') ORDER BY opened_at ASC`).all(outletId) as any[]
    return rows.map((r) => buildLocalOrder(r, getOrderItems(db, r.id)))
  })

  ipcMain.handle('orders:updateStatus', async (_e, orderId: string, status: OrderStatus) => {
    const db = getDb()
    const closedAt = ['closed', 'voided'].includes(status) ? new Date().toISOString() : null
    db.prepare(`UPDATE orders SET status=?, closed_at=? WHERE id=?`).run(status, closedAt, orderId)

    const order = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    if (['closed', 'voided'].includes(status) && order?.table_id) {
      db.prepare(`UPDATE floor_tables SET status='dirty', active_order_id=NULL, active_order_number=NULL WHERE id=?`).run(order.table_id)
    }

    if (order?.server_id) {
      if (isOnline()) {
        const token = await getValidToken()
        if (token) {
          fetch(`${OPS_URL}/api/v1/ops/orders/${order.server_id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ status }),
            signal: AbortSignal.timeout(10_000),
          }).catch(() => enqueue('ORDER_STATUS', { orderId: order.server_id, status }))
        }
      } else {
        enqueue('ORDER_STATUS', { orderId: order.server_id, status })
      }
    }
  })

  ipcMain.handle('orders:processPayment', async (_e, orderId: string, method: string, amount: number, tenderedAmount?: number): Promise<PaymentResult> => {
    const db = getDb()
    const order = db.prepare(`SELECT * FROM orders WHERE id=?`).get(orderId) as any
    if (!order) throw new Error('Order not found')

    const changeAmount = method === 'cash' && tenderedAmount ? Math.max(0, tenderedAmount - order.total) : undefined
    const paymentId = randomUUID()

    db.prepare(
      `INSERT INTO payments (id, order_id, method, amount, tendered_amount, change_amount, processed_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
    ).run(paymentId, orderId, method, amount, tenderedAmount ?? null, changeAmount ?? null, new Date().toISOString())

    db.prepare(`UPDATE orders SET status='closed', closed_at=? WHERE id=?`).run(new Date().toISOString(), orderId)

    if (order.table_id) {
      db.prepare(`UPDATE floor_tables SET status='dirty', active_order_id=NULL, active_order_number=NULL WHERE id=?`).run(order.table_id)
    }

    if (order.server_id) {
      const paymentBody = { method, amount, tenderedAmount, reference: paymentId }
      if (isOnline()) {
        const token = await getValidToken()
        if (token) {
          fetch(`${OPS_URL}/api/v1/ops/orders/${order.server_id}/payments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(paymentBody),
            signal: AbortSignal.timeout(10_000),
          }).then((r) => {
            if (r.ok) db.prepare(`UPDATE payments SET synced=1 WHERE id=?`).run(paymentId)
          }).catch(() => enqueue('PAYMENT_PROCESS', { orderId: order.server_id, payment: paymentBody }))
        }
      } else {
        enqueue('PAYMENT_PROCESS', { orderId: order.server_id, payment: paymentBody })
      }
    }

    return { success: true, paymentId, changeAmount, orderClosed: true }
  })
}
