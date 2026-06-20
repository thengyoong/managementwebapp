'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { getLiveOrders, getOrder, processPayment, voidOrderItem } from '@/lib/ops-api'

type OrderStatus = 'open' | 'in_prep' | 'served' | 'closed' | 'voided'

const STATUS_COLORS: Record<OrderStatus, string> = {
  open: 'bg-blue-100 text-blue-800',
  in_prep: 'bg-orange-100 text-orange-800',
  served: 'bg-purple-100 text-purple-800',
  closed: 'bg-green-100 text-green-800',
  voided: 'bg-gray-100 text-gray-500',
}

const OUTLET_ID = process.env.NEXT_PUBLIC_DEFAULT_OUTLET_ID ?? ''

export default function OrdersPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [outletId, setOutletId] = useState(OUTLET_ID)
  const [outletInput, setOutletInput] = useState(OUTLET_ID)
  const [showPayModal, setShowPayModal] = useState(false)
  const [tendered, setTendered] = useState('')
  const [paying, setPaying] = useState(false)
  const [voidingItemId, setVoidingItemId] = useState<string | null>(null)
  const [voidReason, setVoidReason] = useState('')

  const loadOrders = useCallback(async (t: string, oid: string) => {
    if (!oid) return
    setLoading(true)
    try {
      const data = await getLiveOrders(t, oid)
      setOrders(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadOrderDetail = useCallback(async (t: string, id: string) => {
    try {
      const data = await getOrder(t, id)
      setSelectedOrder(data)
    } catch (e: any) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    const t = getAccessToken()
    if (!t) { router.replace('/login'); return }
    setToken(t)
    if (outletId) loadOrders(t, outletId)
    else setLoading(false)
  }, [router, outletId, loadOrders])

  async function handlePayCash() {
    if (!token || !selectedOrder) return
    const tAmt = parseFloat(tendered)
    if (isNaN(tAmt) || tAmt < Number(selectedOrder.total)) {
      setError('Tendered amount must be ≥ order total')
      return
    }
    setPaying(true)
    try {
      const result = await processPayment(token, selectedOrder.id, {
        method: 'cash',
        amount: Number(selectedOrder.total),
        tenderedAmount: tAmt,
      })
      setShowPayModal(false)
      setTendered('')
      await loadOrders(token, outletId)
      if (result.changeAmount !== null) {
        alert(`Payment complete! Change: RM ${Number(result.changeAmount).toFixed(2)}`)
      }
      setSelectedOrder(null)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setPaying(false)
    }
  }

  async function handleVoidItem() {
    if (!token || !selectedOrder || !voidingItemId || !voidReason.trim()) return
    try {
      const updated = await voidOrderItem(token, selectedOrder.id, voidingItemId, voidReason)
      setSelectedOrder(updated)
      setVoidingItemId(null)
      setVoidReason('')
      await loadOrders(token, outletId)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const totalsByStatus = orders.reduce((acc, o) => {
    acc[o.status as OrderStatus] = (acc[o.status as OrderStatus] ?? 0) + 1
    return acc
  }, {} as Record<OrderStatus, number>)

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-slate-400 hover:text-white text-sm">&larr; Dashboard</button>
          <span className="text-slate-600">|</span>
          <span className="font-semibold">Live Orders</span>
          <span className="text-xs bg-slate-700 px-2 py-0.5 rounded-full">{orders.length} active</span>
        </div>
        <div className="flex gap-2 items-center">
          <input
            className="bg-slate-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none w-72 placeholder-slate-400"
            placeholder="Outlet ID (UUID)"
            value={outletInput}
            onChange={e => setOutletInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { setOutletId(outletInput); if (token) loadOrders(token, outletInput) } }}
          />
          <button
            onClick={() => { setOutletId(outletInput); if (token) loadOrders(token, outletInput) }}
            className="px-3 py-1.5 text-xs bg-slate-600 hover:bg-slate-500 rounded-lg"
          >
            Load
          </button>
          <button
            onClick={() => token && loadOrders(token, outletId)}
            className="px-3 py-1.5 text-xs bg-slate-600 hover:bg-slate-500 rounded-lg"
          >
            ↻ Refresh
          </button>
        </div>
      </nav>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}<button onClick={() => setError('')} className="ml-2 font-bold">✕</button>
        </div>
      )}

      <div className="flex h-[calc(100vh-64px)]">
        {/* Order list */}
        <aside className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          {/* Status summary */}
          <div className="p-4 border-b border-gray-100 flex gap-2 flex-wrap">
            {(Object.entries(totalsByStatus) as [OrderStatus, number][]).map(([status, count]) => (
              <span key={status} className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[status]}`}>
                {status}: {count}
              </span>
            ))}
          </div>

          {loading ? (
            <div className="p-6 text-sm text-gray-400">Loading orders…</div>
          ) : orders.length === 0 ? (
            <div className="p-6 text-sm text-gray-400 text-center">
              <p className="text-3xl mb-2">🍽️</p>
              <p>No active orders</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {orders.map(order => (
                <li key={order.id}>
                  <button
                    onClick={() => { setSelectedOrder(order); token && loadOrderDetail(token, order.id) }}
                    className={[
                      'w-full text-left px-4 py-3 text-sm transition',
                      selectedOrder?.id === order.id ? 'bg-red-50 border-r-2 border-red-500' : 'hover:bg-gray-50',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-gray-900 font-mono text-xs">{order.orderNumber}</p>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${STATUS_COLORS[order.status as OrderStatus]}`}>
                        {order.status}
                      </span>
                    </div>
                    {order.table && <p className="text-xs text-gray-400 mt-0.5">Table {order.table.tableNumber}</p>}
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-xs text-gray-400">{order.items?.length ?? 0} items</p>
                      <p className="text-xs font-semibold text-gray-700">RM {Number(order.total ?? 0).toFixed(2)}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Order detail */}
        <main className="flex-1 overflow-y-auto p-6">
          {!selectedOrder ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <div className="text-center">
                <p className="text-4xl mb-3">👈</p>
                <p>Select an order to view details</p>
              </div>
            </div>
          ) : (
            <div className="max-w-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-xl font-bold font-mono text-gray-900">{selectedOrder.orderNumber}</h1>
                  {selectedOrder.table && <p className="text-sm text-gray-500">Table {selectedOrder.table.tableNumber}</p>}
                </div>
                <div className="flex gap-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[selectedOrder.status as OrderStatus]}`}>
                    {selectedOrder.status}
                  </span>
                  {selectedOrder.status !== 'closed' && selectedOrder.status !== 'voided' && (
                    <button
                      onClick={() => setShowPayModal(true)}
                      className="px-4 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-500 transition"
                    >
                      Pay
                    </button>
                  )}
                </div>
              </div>

              {/* Items */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm mb-4">
                <div className="px-4 py-3 border-b border-gray-100 text-sm font-medium text-gray-700">Items</div>
                <ul className="divide-y divide-gray-50">
                  {selectedOrder.items?.map((item: any) => (
                    <li key={item.id} className={`px-4 py-3 ${item.status === 'voided' ? 'opacity-40 line-through' : ''}`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{item.name} × {item.quantity}</p>
                          {item.modifiers?.length > 0 && (
                            <p className="text-xs text-gray-400 mt-0.5">{item.modifiers.map((m: any) => m.name).join(', ')}</p>
                          )}
                          {item.notes && <p className="text-xs text-blue-600 mt-0.5 italic">{item.notes}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono text-gray-700">RM {Number(item.lineTotal).toFixed(2)}</span>
                          {item.status !== 'voided' && selectedOrder.status === 'open' && (
                            <button
                              onClick={() => setVoidingItemId(item.id)}
                              className="text-xs text-red-500 hover:text-red-700"
                            >
                              Void
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Totals */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span>RM {Number(selectedOrder.subtotal ?? 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Service charge (10%)</span>
                  <span>RM {Number(selectedOrder.serviceCharge ?? 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>SST (6%)</span>
                  <span>RM {Number(selectedOrder.taxAmount ?? 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
                  <span>Total</span>
                  <span>RM {Number(selectedOrder.total ?? 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Pay modal */}
      {showPayModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h2 className="text-lg font-semibold mb-4">Cash Payment</h2>
            <p className="text-sm text-gray-600 mb-2">Order total: <span className="font-bold text-gray-900">RM {Number(selectedOrder.total).toFixed(2)}</span></p>
            <label className="block text-sm text-gray-600 mb-1">Tendered amount (RM)</label>
            <input
              type="number"
              step="0.05"
              min={Number(selectedOrder.total)}
              autoFocus
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              value={tendered}
              onChange={e => setTendered(e.target.value)}
            />
            {tendered && !isNaN(parseFloat(tendered)) && parseFloat(tendered) >= Number(selectedOrder.total) && (
              <p className="text-sm text-green-600 mb-4">
                Change: RM {(parseFloat(tendered) - Number(selectedOrder.total)).toFixed(2)}
              </p>
            )}
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => { setShowPayModal(false); setTendered('') }} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handlePayCash} disabled={paying} className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-500 disabled:opacity-50">
                {paying ? 'Processing…' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void item modal */}
      {voidingItemId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h2 className="text-lg font-semibold mb-4">Void Item</h2>
            <label className="block text-sm text-gray-600 mb-1">Reason (required)</label>
            <input
              autoFocus
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="e.g. Customer changed mind"
              value={voidReason}
              onChange={e => setVoidReason(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setVoidingItemId(null); setVoidReason('') }} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleVoidItem} disabled={!voidReason.trim()} className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-500 disabled:opacity-50">
                Void Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
