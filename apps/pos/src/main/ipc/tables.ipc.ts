import { ipcMain } from 'electron'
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

  db.prepare(`DELETE FROM floor_tables WHERE id IN (SELECT id FROM floor_tables WHERE section_id IN (SELECT id FROM floor_tables WHERE section_name = section_name))`).run()
  db.prepare(`DELETE FROM floor_tables`).run()

  const insert = db.prepare(
    `INSERT OR REPLACE INTO floor_tables (id, section_id, section_name, table_number, capacity, status, pos_x, pos_y, active_order_id, active_order_number)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )

  const tables: CachedTable[] = []
  for (const sec of sections) {
    for (const t of sec.tables ?? []) {
      const activeOrder = t.orders?.[0]
      // Map server order UUID → local order UUID so re-opening works on local-first DB
      let localOrderId: string | null = null
      if (activeOrder?.id) {
        const localRow = db.prepare(`SELECT id FROM orders WHERE server_id = ?`).get(activeOrder.id) as any
        localOrderId = localRow?.id ?? null
      }
      insert.run(
        t.id, sec.id, sec.name, t.tableNumber, t.capacity, t.status,
        t.posX ?? null, t.posY ?? null,
        localOrderId, activeOrder?.orderNumber ?? null
      )
      tables.push({
        id: t.id, sectionId: sec.id, sectionName: sec.name,
        tableNumber: t.tableNumber, capacity: t.capacity, status: t.status,
        posX: t.posX, posY: t.posY,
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
    activeOrderId: r.active_order_id ?? undefined, activeOrderNumber: r.active_order_number ?? undefined,
  }))
}

export function registerTablesIpc() {
  ipcMain.handle('tables:getFloor', async (_event, outletId: string) => {
    try {
      return await fetchAndCacheFloor(outletId)
    } catch {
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
