import { ipcMain } from 'electron'
import { getDb, nextShiftNumber } from '../db'
import { getValidToken } from '../auth'
import { isOnline } from '../sync/connectivity'
import { randomUUID } from 'crypto'
import type { LocalShift, ZReport } from '../../shared/types'

const OPS_URL = process.env.OPS_URL ?? 'http://localhost:3003'

export function registerShiftsIpc() {
  ipcMain.handle('shifts:open', async (_e, outletId: string, openingFloat: number): Promise<LocalShift> => {
    const db = getDb()

    const existing = db.prepare(`SELECT * FROM shifts WHERE outlet_id=? AND status='open'`).get(outletId) as any
    if (existing) {
      return {
        id: existing.id, serverId: existing.server_id ?? undefined,
        outletId: existing.outlet_id, shiftNumber: existing.shift_number,
        status: 'open', openingFloat: existing.opening_float,
        openedAt: existing.opened_at, synced: !!existing.synced,
      }
    }

    const id = randomUUID()
    const shiftNumber = nextShiftNumber()
    const openedAt = new Date().toISOString()

    db.prepare(
      `INSERT INTO shifts (id, outlet_id, shift_number, status, opening_float, opened_at, synced)
       VALUES (?, ?, ?, 'open', ?, ?, 0)`
    ).run(id, outletId, shiftNumber, openingFloat, openedAt)

    if (isOnline()) {
      const token = await getValidToken()
      if (token) {
        fetch(`${OPS_URL}/api/v1/ops/shifts/open`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ outletId, openingFloat }),
          signal: AbortSignal.timeout(10_000),
        }).then(async (r) => {
          if (r.ok) {
            const data = await r.json() as any
            db.prepare(`UPDATE shifts SET server_id=?, synced=1 WHERE id=?`).run(data.id, id)
          }
        }).catch(() => {})
      }
    }

    return { id, outletId, shiftNumber, status: 'open', openingFloat, openedAt, synced: false }
  })

  ipcMain.handle('shifts:close', async (_e, shiftId: string, closingCash: number): Promise<ZReport> => {
    const db = getDb()
    const shift = db.prepare(`SELECT * FROM shifts WHERE id=?`).get(shiftId) as any
    if (!shift) throw new Error('Shift not found')

    const closedAt = new Date().toISOString()
    db.prepare(`UPDATE shifts SET status='closed', closed_at=?, closing_cash=? WHERE id=?`).run(closedAt, closingCash, shiftId)

    const orders = db.prepare(`SELECT * FROM orders WHERE shift_id=? AND status='closed'`).all(shiftId) as any[]
    const payments = db.prepare(`SELECT method, amount FROM payments WHERE order_id IN (SELECT id FROM orders WHERE shift_id=?) AND synced <= 1`).all(shiftId) as any[]
    const voidedOrders = db.prepare(`SELECT COUNT(*) as n FROM orders WHERE shift_id=? AND status='voided'`).get(shiftId) as { n: number }
    const voidedItems = db.prepare(`SELECT COUNT(*) as n FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE shift_id=?) AND status='voided'`).get(shiftId) as { n: number }

    const totalSales = orders.reduce((s: number, o: any) => s + o.total, 0)
    const totalTax = orders.reduce((s: number, o: any) => s + o.tax_amount, 0)
    const paymentBreakdown = payments.reduce((acc: Record<string, number>, p: any) => {
      acc[p.method] = (acc[p.method] ?? 0) + p.amount
      return acc
    }, {})

    if (shift.server_id && isOnline()) {
      const token = await getValidToken()
      if (token) {
        fetch(`${OPS_URL}/api/v1/ops/shifts/${shift.server_id}/close`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ closingCash }),
          signal: AbortSignal.timeout(10_000),
        }).then((r) => {
          if (r.ok) db.prepare(`UPDATE shifts SET synced=1 WHERE id=?`).run(shiftId)
        }).catch(() => {})
      }
    }

    return {
      shiftNumber: shift.shift_number, outletId: shift.outlet_id,
      openedAt: shift.opened_at, closedAt,
      openingFloat: shift.opening_float, closingCash,
      totalOrders: orders.length, totalSales, totalTax,
      voidCount: voidedOrders.n + voidedItems.n,
      paymentBreakdown,
    }
  })

  ipcMain.handle('shifts:getCurrent', async (_e, outletId: string): Promise<LocalShift | null> => {
    const db = getDb()
    const row = db.prepare(`SELECT * FROM shifts WHERE outlet_id=? AND status='open' LIMIT 1`).get(outletId) as any
    if (!row) return null
    return {
      id: row.id, serverId: row.server_id ?? undefined,
      outletId: row.outlet_id, shiftNumber: row.shift_number,
      status: 'open', openingFloat: row.opening_float, openedAt: row.opened_at, synced: !!row.synced,
    }
  })
}
