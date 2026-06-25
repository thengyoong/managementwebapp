import { useState, useEffect, useCallback } from 'react'
import type { AppState } from '../App'
import type { CachedTable, TableStatus } from '../../../shared/types'

interface Props {
  appState: AppState
  onOpenOrder: (orderId: string, tableId?: string) => void
  onSessionExpired: () => void
}

const STATUS_STYLE: Record<TableStatus, { bg: string; border: string; label: string; text: string }> = {
  available: { bg: '#052e16', border: '#16a34a', label: 'Open', text: '#4ade80' },
  occupied:  { bg: '#450a0a', border: '#dc2626', label: 'Occupied', text: '#f87171' },
  reserved:  { bg: '#1e1b4b', border: '#6366f1', label: 'Reserved', text: '#a5b4fc' },
  dirty:     { bg: '#422006', border: '#d97706', label: 'Dirty', text: '#fcd34d' },
  inactive:  { bg: '#111827', border: '#374151', label: 'Inactive', text: '#4b5563' },
}

const DEFAULT_TABLE_W = 90
const DEFAULT_TABLE_H = 90

export default function HomeScreen({ appState, onOpenOrder, onSessionExpired }: Props) {
  const [tables, setTables] = useState<CachedTable[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [menuSyncLoading, setMenuSyncLoading] = useState(false)
  const [lastSync, setLastSync] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<string | null>(null)

  const loadFloor = useCallback(async () => {
    try {
      const data = await window.pos.tables.getFloor(appState.outletId)
      setTables(data)
      if (data.length > 0 && !activeSection) {
        setActiveSection(data[0].sectionId)
      }
    } catch (e: any) {
      if (e?.message === 'Not authenticated') { onSessionExpired(); return }
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [appState.outletId, activeSection, onSessionExpired])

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

    if (table.status === 'occupied') {
      setError(`Table ${table.tableNumber} is occupied but order could not be loaded. Refreshing…`)
      await loadFloor()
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

  // Build section list from unique sectionId+sectionName pairs
  const sectionMap = new Map<string, string>()
  tables.forEach(t => sectionMap.set(t.sectionId, t.sectionName))
  const sections = [...sectionMap.entries()].map(([id, name]) => ({ id, name }))

  const visibleTables = activeSection
    ? tables.filter(t => t.sectionId === activeSection)
    : tables.filter(t => t.sectionId === sections[0]?.id)

  // Compute canvas size from max posX/posY + table dimensions
  const hasPositions = visibleTables.some(t => t.posX || t.posY)
  const canvasW = hasPositions
    ? Math.max(700, ...visibleTables.map(t => (t.posX ?? 0) + (t.width ?? DEFAULT_TABLE_W) + 20))
    : 700
  const canvasH = hasPositions
    ? Math.max(480, ...visibleTables.map(t => (t.posY ?? 0) + (t.height ?? DEFAULT_TABLE_H) + 20))
    : 480

  const counts = {
    available: tables.filter(t => t.status === 'available').length,
    occupied:  tables.filter(t => t.status === 'occupied').length,
    reserved:  tables.filter(t => t.status === 'reserved').length,
    dirty:     tables.filter(t => t.status === 'dirty').length,
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#111827' }}>

      {/* Header */}
      <div style={{ background: '#1f2937', borderBottom: '1px solid #374151', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
        <h1 style={{ color: '#f9fafb', fontWeight: 700, fontSize: 15 }}>Floor Plan</h1>

        <div style={{ display: 'flex', gap: 10, fontSize: 11 }}>
          {Object.entries(counts).map(([status, count]) => count > 0 ? (
            <span key={status} style={{ color: STATUS_STYLE[status as TableStatus].text }}>
              {count} {status}
            </span>
          ) : null)}
        </div>

        <div style={{ flex: 1 }} />

        <button
          onClick={syncMenu}
          disabled={menuSyncLoading}
          style={{ background: '#374151', border: '1px solid #4b5563', color: '#d1d5db', borderRadius: 6, padding: '5px 11px', cursor: 'pointer', fontSize: 11 }}
        >
          {menuSyncLoading ? 'Syncing…' : `↻ Sync Menu${lastSync ? ` · ${new Date(lastSync).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
        </button>

        <button
          onClick={loadFloor}
          style={{ background: '#374151', border: '1px solid #4b5563', color: '#d1d5db', borderRadius: 6, padding: '5px 11px', cursor: 'pointer', fontSize: 11 }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Section tabs */}
      {sections.length > 1 && (
        <div style={{ background: '#1f2937', borderBottom: '1px solid #374151', display: 'flex', overflowX: 'auto', flexShrink: 0 }}>
          {sections.map(sec => (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id)}
              style={{
                padding: '8px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
                color: (activeSection ?? sections[0]?.id) === sec.id ? '#60a5fa' : '#6b7280',
                borderBottom: (activeSection ?? sections[0]?.id) === sec.id ? '2px solid #3b82f6' : '2px solid transparent',
              }}
            >
              {sec.name}
              <span style={{ marginLeft: 6, fontSize: 10, opacity: 0.7 }}>
                ({tables.filter(t => t.sectionId === sec.id).length})
              </span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div style={{ margin: '8px 16px', background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '8px 14px', color: '#fca5a5', fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
          {error}
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Canvas */}
      <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
        {loading ? (
          <div style={{ color: '#6b7280', textAlign: 'center', paddingTop: 60 }}>Loading floor plan…</div>
        ) : tables.length === 0 ? (
          <div style={{ color: '#6b7280', textAlign: 'center', paddingTop: 60 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🪑</div>
            <p>No tables configured. Sync menu or check outlet ID.</p>
          </div>
        ) : hasPositions ? (
          // Positioned canvas layout
          <div style={{ position: 'relative', width: canvasW, height: canvasH, background: '#1f2937', borderRadius: 12, border: '1px solid #374151' }}>
            {visibleTables.map(table => {
              const s = STATUS_STYLE[table.status]
              const x = table.posX ?? 60
              const y = table.posY ?? 60
              return (
                <button
                  key={table.id}
                  onClick={() => handleTableClick(table)}
                  disabled={table.status === 'inactive'}
                  style={{
                    position: 'absolute', left: x, top: y,
                    width: table.width ?? DEFAULT_TABLE_W, height: table.height ?? DEFAULT_TABLE_H,
                    background: s.bg, border: `2px solid ${s.border}`,
                    borderRadius: table.shape === 'round' ? '50%' : 12,
                    cursor: table.status === 'inactive' ? 'not-allowed' : 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    gap: 3,
                  }}
                >
                  <span style={{ color: s.text, fontWeight: 800, fontSize: 17 }}>{table.tableNumber}</span>
                  <span style={{ color: s.text, fontSize: 10 }}>{s.label}</span>
                  {table.activeOrderNumber && (
                    <span style={{ color: '#6b7280', fontSize: 9, fontFamily: 'monospace' }}>#{table.activeOrderNumber.slice(-4)}</span>
                  )}
                  <span style={{ color: '#374151', fontSize: 9 }}>{table.capacity}p</span>
                </button>
              )
            })}
          </div>
        ) : (
          // Grid fallback when no positions configured
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {visibleTables.map(table => {
              const s = STATUS_STYLE[table.status]
              return (
                <button
                  key={table.id}
                  onClick={() => handleTableClick(table)}
                  disabled={table.status === 'inactive'}
                  style={{
                    width: table.width ?? DEFAULT_TABLE_W, height: table.height ?? DEFAULT_TABLE_H, background: s.bg, border: `2px solid ${s.border}`,
                    borderRadius: table.shape === 'round' ? '50%' : 12, cursor: table.status === 'inactive' ? 'not-allowed' : 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
                  }}
                >
                  <span style={{ color: s.text, fontWeight: 800, fontSize: 17 }}>{table.tableNumber}</span>
                  <span style={{ color: s.text, fontSize: 10 }}>{s.label}</span>
                  {table.activeOrderNumber && (
                    <span style={{ color: '#6b7280', fontSize: 9, fontFamily: 'monospace' }}>#{table.activeOrderNumber.slice(-4)}</span>
                  )}
                  <span style={{ color: '#374151', fontSize: 9 }}>{table.capacity}p</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
