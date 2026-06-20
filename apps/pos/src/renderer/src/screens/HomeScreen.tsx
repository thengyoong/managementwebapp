import { useState, useEffect, useCallback } from 'react'
import type { AppState } from '../App'
import type { CachedTable, TableStatus } from '../../../shared/types'

interface Props {
  appState: AppState
  onOpenOrder: (orderId: string, tableId?: string) => void
}

const STATUS_STYLE: Record<TableStatus, { bg: string; border: string; label: string; text: string }> = {
  available: { bg: '#052e16', border: '#16a34a', label: 'Open', text: '#4ade80' },
  occupied: { bg: '#450a0a', border: '#dc2626', label: 'Occupied', text: '#f87171' },
  reserved: { bg: '#1e1b4b', border: '#6366f1', label: 'Reserved', text: '#a5b4fc' },
  dirty: { bg: '#422006', border: '#d97706', label: 'Dirty', text: '#fcd34d' },
  inactive: { bg: '#111827', border: '#374151', label: 'Inactive', text: '#4b5563' },
}

export default function HomeScreen({ appState, onOpenOrder }: Props) {
  const [tables, setTables] = useState<CachedTable[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [menuSyncLoading, setMenuSyncLoading] = useState(false)
  const [lastSync, setLastSync] = useState<string | null>(null)

  const loadFloor = useCallback(async () => {
    try {
      const data = await window.pos.tables.getFloor(appState.outletId)
      setTables(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [appState.outletId])

  useEffect(() => {
    loadFloor()
    window.pos.menu.getLastSyncAt().then(setLastSync)
    const interval = setInterval(loadFloor, 30_000)
    return () => clearInterval(interval)
  }, [loadFloor])

  async function syncMenu() {
    setMenuSyncLoading(true)
    try {
      await window.pos.menu.sync(appState.outletId)
      setLastSync(new Date().toISOString())
    } catch (e: any) {
      setError(e.message)
    } finally {
      setMenuSyncLoading(false)
    }
  }

  async function handleTableClick(table: CachedTable) {
    if (table.status === 'inactive') return

    if (table.activeOrderId) {
      onOpenOrder(table.activeOrderId, table.id)
      return
    }

    if (table.status === 'dirty') {
      await window.pos.tables.updateStatus(table.id, 'available')
      setTables((prev) => prev.map((t) => t.id === table.id ? { ...t, status: 'available' } : t))
      return
    }

    if (table.status === 'available') {
      try {
        const order = await window.pos.orders.create(
          appState.outletId, table.id, appState.shift?.id, 1
        )
        onOpenOrder(order.id, table.id)
      } catch (e: any) {
        setError(e.message)
      }
    }
  }

  const sections = [...new Set(tables.map((t) => t.sectionName))]

  const counts = {
    available: tables.filter((t) => t.status === 'available').length,
    occupied: tables.filter((t) => t.status === 'occupied').length,
    reserved: tables.filter((t) => t.status === 'reserved').length,
    dirty: tables.filter((t) => t.status === 'dirty').length,
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#111827' }}>
      {/* Header */}
      <div style={{ background: '#1f2937', borderBottom: '1px solid #374151', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <h1 style={{ color: '#f9fafb', fontWeight: 700, fontSize: 16, flex: 1 }}>Floor Plan</h1>

        <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
          {Object.entries(counts).map(([status, count]) => (
            <span key={status} style={{ color: STATUS_STYLE[status as TableStatus].text }}>
              {count} {status}
            </span>
          ))}
        </div>

        <button
          onClick={syncMenu}
          disabled={menuSyncLoading}
          style={{ background: '#374151', border: '1px solid #4b5563', color: '#d1d5db', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 12 }}
        >
          {menuSyncLoading ? 'Syncing menu…' : `↻ Sync Menu${lastSync ? ` · ${new Date(lastSync).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
        </button>

        <button
          onClick={loadFloor}
          style={{ background: '#374151', border: '1px solid #4b5563', color: '#d1d5db', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 12 }}
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div style={{ margin: 16, background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', color: '#fca5a5', fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
          {error}
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Floor grid */}
      <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
        {loading ? (
          <div style={{ color: '#6b7280', textAlign: 'center', paddingTop: 60 }}>Loading floor plan…</div>
        ) : tables.length === 0 ? (
          <div style={{ color: '#6b7280', textAlign: 'center', paddingTop: 60 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🪑</div>
            <p>No tables configured. Sync menu or check outlet ID.</p>
          </div>
        ) : (
          sections.map((section) => (
            <div key={section} style={{ marginBottom: 28 }}>
              <p style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 12 }}>{section}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {tables.filter((t) => t.sectionName === section).map((table) => {
                  const s = STATUS_STYLE[table.status]
                  return (
                    <button
                      key={table.id}
                      onClick={() => handleTableClick(table)}
                      disabled={table.status === 'inactive'}
                      style={{
                        width: 100, height: 100, background: s.bg, border: `2px solid ${s.border}`,
                        borderRadius: 12, cursor: table.status === 'inactive' ? 'not-allowed' : 'pointer',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        gap: 4, transition: 'opacity 0.15s',
                      }}
                    >
                      <span style={{ color: s.text, fontWeight: 800, fontSize: 18 }}>{table.tableNumber}</span>
                      <span style={{ color: s.text, fontSize: 10 }}>{s.label}</span>
                      {table.activeOrderNumber && (
                        <span style={{ color: '#6b7280', fontSize: 9, fontFamily: 'monospace' }}>
                          #{table.activeOrderNumber.slice(-4)}
                        </span>
                      )}
                      <span style={{ color: '#374151', fontSize: 9 }}>{table.capacity}p</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
