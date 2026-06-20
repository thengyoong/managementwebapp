'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { getFloor, updateTableStatus } from '@/lib/ops-api'

type TableStatus = 'available' | 'occupied' | 'reserved' | 'dirty' | 'inactive'

interface ActiveOrder {
  id: string
  orderNumber: string
  status: string
  openedAt: string
  total: number
}

interface Table {
  id: string
  tableNumber: string
  capacity: number
  status: TableStatus
  orders: ActiveOrder[]
}

interface FloorSection {
  id: string
  name: string
  tables: Table[]
}

const STATUS_CONFIG: Record<TableStatus, { bg: string; text: string; label: string }> = {
  available: { bg: 'bg-green-100 border-green-300', text: 'text-green-800', label: 'Open' },
  occupied: { bg: 'bg-red-100 border-red-300', text: 'text-red-800', label: 'Occupied' },
  reserved: { bg: 'bg-blue-100 border-blue-300', text: 'text-blue-800', label: 'Reserved' },
  dirty: { bg: 'bg-yellow-100 border-yellow-300', text: 'text-yellow-800', label: 'Dirty' },
  inactive: { bg: 'bg-gray-100 border-gray-300', text: 'text-gray-500', label: 'Inactive' },
}

const STATUS_TRANSITIONS: Record<TableStatus, TableStatus[]> = {
  available: ['occupied', 'reserved', 'inactive'],
  occupied: ['dirty'],
  reserved: ['occupied', 'available'],
  dirty: ['available', 'inactive'],
  inactive: ['available'],
}

const OUTLET_ID = process.env.NEXT_PUBLIC_DEFAULT_OUTLET_ID ?? ''

export default function TablesPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [sections, setSections] = useState<FloorSection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [outletId, setOutletId] = useState(OUTLET_ID)
  const [outletInput, setOutletInput] = useState(OUTLET_ID)

  const loadFloor = useCallback(async (t: string, oid: string) => {
    if (!oid) return
    setLoading(true)
    try {
      const data = await getFloor(t, oid)
      setSections(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const t = getAccessToken()
    if (!t) { router.replace('/login'); return }
    setToken(t)
    if (outletId) loadFloor(t, outletId)
    else setLoading(false)
  }, [router, outletId, loadFloor])

  async function handleStatusChange(tableId: string, status: TableStatus) {
    if (!token) return
    try {
      await updateTableStatus(token, tableId, status)
      setSections(prev => prev.map(s => ({
        ...s,
        tables: s.tables.map(t => t.id === tableId ? { ...t, status } : t),
      })))
      setSelectedTable(prev => prev?.id === tableId ? { ...prev, status } : prev)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const allTables = sections.flatMap(s => s.tables)
  const counts = {
    available: allTables.filter(t => t.status === 'available').length,
    occupied: allTables.filter(t => t.status === 'occupied').length,
    reserved: allTables.filter(t => t.status === 'reserved').length,
    dirty: allTables.filter(t => t.status === 'dirty').length,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-slate-400 hover:text-white text-sm">&larr; Dashboard</button>
          <span className="text-slate-600">|</span>
          <span className="font-semibold">Floor Plan</span>
        </div>
        <div className="flex gap-2 items-center">
          <input
            className="bg-slate-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-400 w-72 placeholder-slate-400"
            placeholder="Outlet ID (UUID)"
            value={outletInput}
            onChange={e => setOutletInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { setOutletId(outletInput); if (token) loadFloor(token, outletInput) } }}
          />
          <button
            onClick={() => { setOutletId(outletInput); if (token) loadFloor(token, outletInput) }}
            className="px-3 py-1.5 text-xs bg-slate-600 hover:bg-slate-500 rounded-lg"
          >
            Load
          </button>
        </div>
      </nav>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}<button onClick={() => setError('')} className="ml-2 font-bold">✕</button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Summary row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {Object.entries(counts).map(([status, count]) => {
            const cfg = STATUS_CONFIG[status as TableStatus]
            return (
              <div key={status} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <p className="text-sm text-gray-500 capitalize">{status}</p>
                <p className={`text-2xl font-bold mt-1 ${cfg.text}`}>{count}</p>
              </div>
            )
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">Loading floor plan…</div>
        ) : !outletId ? (
          <div className="text-center py-20 text-gray-400">Enter an outlet ID above to load the floor plan.</div>
        ) : sections.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-4xl mb-3">🪑</p>
            <p>No floor sections configured for this outlet.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {sections.map(section => (
              <div key={section.id}>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">{section.name}</h2>
                <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">
                  {section.tables.map(table => {
                    const cfg = STATUS_CONFIG[table.status]
                    const activeOrder = table.orders?.[0]
                    return (
                      <button
                        key={table.id}
                        onClick={() => setSelectedTable(table)}
                        className={`border-2 rounded-xl p-3 text-center transition hover:shadow-md ${cfg.bg} ${selectedTable?.id === table.id ? 'ring-2 ring-offset-1 ring-red-500' : ''}`}
                      >
                        <p className={`font-bold text-sm ${cfg.text}`}>{table.tableNumber}</p>
                        <p className={`text-xs mt-0.5 ${cfg.text}`}>{cfg.label}</p>
                        {activeOrder && (
                          <p className="text-xs text-gray-500 mt-1 truncate">#{activeOrder.orderNumber.slice(-4)}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-0.5">{table.capacity}p</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Table detail panel */}
      {selectedTable && (
        <div className="fixed right-0 top-0 h-full w-80 bg-white shadow-xl border-l border-gray-200 p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Table {selectedTable.tableNumber}</h2>
            <button onClick={() => setSelectedTable(null)} className="text-gray-400 hover:text-gray-600">✕</button>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Capacity</span>
              <span className="font-medium">{selectedTable.capacity} pax</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Status</span>
              <span className={`font-medium ${STATUS_CONFIG[selectedTable.status].text}`}>
                {STATUS_CONFIG[selectedTable.status].label}
              </span>
            </div>
          </div>

          {selectedTable.orders?.[0] && (
            <div className="mb-6 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">Active Order</p>
              <p className="font-mono text-sm font-medium">{selectedTable.orders[0].orderNumber}</p>
              <p className="text-xs text-gray-500 mt-1 capitalize">{selectedTable.orders[0].status}</p>
              <p className="text-sm font-bold mt-2">RM {Number(selectedTable.orders[0].total).toFixed(2)}</p>
            </div>
          )}

          <div>
            <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Change Status</p>
            <div className="space-y-2">
              {STATUS_TRANSITIONS[selectedTable.status]?.map(nextStatus => (
                <button
                  key={nextStatus}
                  onClick={() => handleStatusChange(selectedTable.id, nextStatus)}
                  className={`w-full py-2 rounded-lg text-sm font-medium transition ${STATUS_CONFIG[nextStatus].bg} ${STATUS_CONFIG[nextStatus].text} hover:opacity-80`}
                >
                  Mark as {STATUS_CONFIG[nextStatus].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
