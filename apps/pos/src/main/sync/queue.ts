import { getDb } from '../db'
import { getValidToken } from '../auth'
import { isOnline } from './connectivity'
import { randomUUID } from 'crypto'
import type { SyncQueueType, SyncQueueItem } from '../../shared/types'

const OPS_URL = process.env.OPS_URL ?? 'http://localhost:3003'

export function enqueue(type: SyncQueueType, payload: object): string {
  const db = getDb()
  const id = randomUUID()
  db.prepare(
    `INSERT INTO sync_queue (id, type, payload, attempts, status, created_at)
     VALUES (?, ?, ?, 0, 'pending', ?)`
  ).run(id, type, JSON.stringify(payload), new Date().toISOString())
  return id
}

export function queuedCount(): number {
  const db = getDb()
  const row = db.prepare(`SELECT COUNT(*) as n FROM sync_queue WHERE status = 'pending'`).get() as { n: number }
  return row.n
}

export function getQueue(): SyncQueueItem[] {
  const db = getDb()
  return db.prepare(`SELECT * FROM sync_queue ORDER BY created_at ASC`).all() as SyncQueueItem[]
}

async function processItem(item: SyncQueueItem, token: string): Promise<boolean> {
  const payload = JSON.parse(item.payload)

  let url: string
  let method = 'POST'
  let body: object = payload.body ?? payload

  switch (item.type) {
    case 'ORDER_CREATE':
      url = `${OPS_URL}/api/v1/ops/orders`
      body = { outletId: payload.outletId, tableId: payload.tableId, shiftId: payload.shiftId, guestCount: payload.guestCount }
      break
    case 'ORDER_ADD_ITEM': {
      // payload.orderId may be a local UUID if the order hadn't synced when the item was added
      const db = getDb()
      const localOrder = db.prepare(`SELECT server_id FROM orders WHERE id = ?`).get(payload.orderId) as any
      const serverOrderId = localOrder?.server_id ?? payload.orderId
      if (!localOrder?.server_id) {
        // Parent order never reached the server — drop this item to avoid permanent failure
        db.prepare(`UPDATE sync_queue SET status = 'failed', error = ? WHERE id = ?`).run('Parent order not synced', item.id)
        return false
      }
      url = `${OPS_URL}/api/v1/ops/orders/${serverOrderId}/items`
      body = payload.item
      break
    }
    case 'ORDER_VOID_ITEM':
      url = `${OPS_URL}/api/v1/ops/orders/${payload.orderId}/items/${payload.itemId}/void`
      method = 'PATCH'
      body = { reason: payload.reason }
      break
    case 'ORDER_STATUS':
      url = `${OPS_URL}/api/v1/ops/orders/${payload.orderId}/status`
      method = 'PATCH'
      body = { status: payload.status }
      break
    case 'PAYMENT_PROCESS':
      url = `${OPS_URL}/api/v1/ops/orders/${payload.orderId}/payments`
      body = payload.payment
      break
    default:
      return true
  }

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    })

    if (res.ok) {
      const data = await res.json().catch(() => null) as any
      const db = getDb()
      db.prepare(`UPDATE sync_queue SET status = 'synced' WHERE id = ?`).run(item.id)

      if (item.type === 'ORDER_CREATE' && data?.id) {
        db.prepare(`UPDATE orders SET server_id = ?, synced = 1 WHERE id = ?`).run(data.id, payload.localId)
      }
      return true
    }

    if (res.status >= 400 && res.status < 500) {
      const db = getDb()
      const err = await res.json().catch(() => ({ message: res.statusText })) as any
      db.prepare(`UPDATE sync_queue SET status = 'failed', error = ? WHERE id = ?`).run(err.message, item.id)
      return false
    }

    return false
  } catch (e: any) {
    const db = getDb()
    db.prepare(`UPDATE sync_queue SET attempts = attempts + 1 WHERE id = ?`).run(item.id)
    if (item.attempts + 1 >= 3) {
      db.prepare(`UPDATE sync_queue SET status = 'failed', error = ? WHERE id = ?`).run(e.message, item.id)
    }
    return false
  }
}

export async function drain(): Promise<void> {
  if (!isOnline()) return

  const token = await getValidToken()
  if (!token) return

  const db = getDb()
  const items = db.prepare(
    `SELECT * FROM sync_queue WHERE status = 'pending' ORDER BY created_at ASC LIMIT 50`
  ).all() as SyncQueueItem[]

  for (const item of items) {
    await processItem(item, token)
  }
}
