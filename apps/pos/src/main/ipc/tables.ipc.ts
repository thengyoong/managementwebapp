import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { getValidToken } from '../auth'
import { getDb } from '../db'
import type { CachedTable, TableStatus } from '../../shared/types'

const OPS_URL = process.env.OPS_URL ?? 'http://localhost:3003'

async function fetchAndCacheFloor(outletId: string): Promise<CachedTable[]> {
  const token = await getValidToken()
  if (!token) throw new Error('Not authenticated')

  const res = await fetch(`${OPS_URL}/api/v1/ops/floor?outletId=${outletId}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  })

  if (!res.ok) throw new Error(`Floor fetch failed: ${res.status}`)

  const sections = await res.json() as any[]
  const db = getDb()

  db.prepare(`DELETE FROM floor_tables`).run()

  const insert = db.prepare(
    `INSERT OR REPLACE INTO floor_tables (id, section_id, section_name, table_number, capacity, status, pos_x, pos_y, width, height, shape, active_order_id, active_order_number)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )

  const tables: CachedTable[] = []
  for (const sec of sections) {
    for (const t of sec.tables ?? []) {
      const activeOrder = t.orders?.[0]
      let localOrderId: string | null = null

      if (activeOrder?.id) {
        const localRow = db.prepare(`SELECT id FROM orders WHERE server_id = ?`).get(activeOrder.id) as any
        if (localRow) {
          localOrderId = localRow.id
        } else {
          // Server has an active order this terminal doesn't know — import it into local DB
          try {
            const orderRes = await fetch(`${OPS_URL}/api/v1/ops/orders/${activeOrder.id}`, {
              headers: { Authorization: `Bearer ${token}` },
              signal: AbortSignal.timeout(8_000),
            })
            if (orderRes.ok) {
              const o = await orderRes.json() as any
              console.log('[POS] Importing server order:', o.orderNumber, 'items:', o.items?.length)
              const localId = randomUUID()
              db.prepare(
                `INSERT OR IGNORE INTO orders
                 (id, server_id, outlet_id, table_id, table_number, shift_id, order_number, status,
                  guest_count, subtotal, service_charge, tax_amount, total, opened_at, synced)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
              ).run(
                localId, o.id, o.outletId, t.id, t.tableNumber, null,
                o.orderNumber, o.status,
                o.guestCount ?? 1,
                Number(o.subtotal ?? 0), Number(o.serviceCharge ?? 0),
                Number(o.taxAmount ?? 0), Number(o.total ?? 0),
                o.openedAt
              )
              for (const item of o.items ?? []) {
                db.prepare(
                  `INSERT OR IGNORE INTO order_items
                   (id, order_id, menu_item_id, name, unit_price, quantity, line_total, status, notes)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
                ).run(
                  item.id, localId, item.menuItemId, item.name,
                  Number(item.unitPrice), item.quantity, Number(item.lineTotal),
                  item.status ?? 'served', item.notes ?? null
                )
              }
              localOrderId = localId
              console.log('[POS] Imported order', o.orderNumber, '→ local id', localId)
            } else {
              console.error('[POS] Order fetch failed:', orderRes.status, await orderRes.text())
            }
          } catch (err) {
            console.error('[POS] Order import error for table', t.tableNumber, ':', err)
          }
        }
      }

      insert.run(
        t.id, sec.id, sec.name, t.tableNumber, t.capacity, t.status,
        t.posX ?? null, t.posY ?? null, t.width ?? 88, t.height ?? 88, t.shape ?? 'square',
        localOrderId, activeOrder?.orderNumber ?? null
      )
      tables.push({
        id: t.id, sectionId: sec.id, sectionName: sec.name,
        tableNumber: t.tableNumber, capacity: t.capacity, status: t.status,
        posX: t.posX, posY: t.posY, width: t.width ?? 88, height: t.height ?? 88, shape: (t.shape ?? 'square') as 'square' | 'round',
        activeOrderId: localOrderId ?? undefined, activeOrderNumber: activeOrder?.orderNumber,
      })
    }
  }
  return tables
}

function getCachedTables(): CachedTable[] {
  const db = getDb()
  const rows = db.prepare(`SELECT * FROM floor_tables ORDER BY section_name, table_number`).all() as any[]
  return rows.map((r) => ({
    id: r.id, sectionId: r.section_id, sectionName: r.section_name,
    tableNumber: r.table_number, capacity: r.capacity, status: r.status as TableStatus,
    posX: r.pos_x ?? undefined, posY: r.pos_y ?? undefined,
    width: r.width ?? 88, height: r.height ?? 88, shape: (r.shape ?? 'square') as 'square' | 'round',
    activeOrderId: r.active_order_id ?? undefined, activeOrderNumber: r.active_order_number ?? undefined,
  }))
}

export function registerTablesIpc() {
  ipcMain.handle('tables:getFloor', async (_event, outletId: string) => {
    try {
      return await fetchAndCacheFloor(outletId)
    } catch (err: any) {
      if (err?.message === 'Not authenticated') throw err
      console.error('[POS] fetchAndCacheFloor failed:', err)
      return getCachedTables()
    }
  })

  ipcMain.handle('tables:updateStatus', async (_event, tableId: string, status: TableStatus) => {
    const db = getDb()
    db.prepare(`UPDATE floor_tables SET status = ? WHERE id = ?`).run(status, tableId)

    const token = await getValidToken()
    if (token) {
      fetch(`${OPS_URL}/api/v1/ops/tables/${tableId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      }).catch(() => {})
    }
  })
}
