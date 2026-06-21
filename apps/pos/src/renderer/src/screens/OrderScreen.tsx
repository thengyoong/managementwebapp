import { useState, useEffect } from 'react'
import type { AppState } from '../App'
import type { LocalOrder, CachedMenuCategory, CachedMenuItem, OrderItemModifier } from '../../../shared/types'
import ItemGrid from '../components/ItemGrid'
import OrderTicket from '../components/OrderTicket'
import ModifierModal from '../components/ModifierModal'

interface Props {
  appState: AppState
  orderId: string
  tableId?: string
  onBack: () => void
  onPay: (orderId: string) => void
  onClose: (order: LocalOrder) => void
}

export default function OrderScreen({ appState, orderId, onBack, onPay, onClose }: Props) {
  const [order, setOrder] = useState<LocalOrder | null>(null)
  const [categories, setCategories] = useState<CachedMenuCategory[]>([])
  const [selectedItem, setSelectedItem] = useState<CachedMenuItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [orderId])

  async function loadData() {
    setLoading(true)
    try {
      const [o, cats] = await Promise.all([
        window.pos.orders.getOrder(orderId),
        window.pos.menu.getCategories(),
      ])
      setOrder(o)
      setCategories(cats)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddItem(item: CachedMenuItem, qty: number, modifiers: OrderItemModifier[], notes: string) {
    setSelectedItem(null)
    try {
      await window.pos.orders.addItem(orderId, item.id, qty, modifiers, notes)
      const updated = await window.pos.orders.getOrder(orderId)
      if (updated) setOrder(updated)
    } catch (e: any) {
      setError(e.message)
    }
  }

  async function handleVoidItem(itemId: string) {
    try {
      await window.pos.orders.voidItem(orderId, itemId, 'cashier void')
      const updated = await window.pos.orders.getOrder(orderId)
      if (updated) setOrder(updated)
    } catch (e: any) {
      setError(e.message)
    }
  }

  async function handleBack() {
    const activeItems = order?.items.filter((i) => i.status !== 'voided') ?? []
    if (activeItems.length === 0) {
      await window.pos.orders.cancelEmpty(orderId)
    }
    onBack()
  }

  async function handleFire() {
    try {
      await window.pos.orders.updateStatus(orderId, 'in_prep')
      const updated = await window.pos.orders.getOrder(orderId)
      if (updated) setOrder(updated)
      // Route kitchen chits to the correct printer(s) per category
      window.pos.printer.fireOrder(orderId).catch((e: any) => setError(`Print error: ${e.message}`))
    } catch (e: any) {
      setError(e.message)
    }
  }

  if (loading) {
    return <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', background: '#111827' }}>Loading order…</div>
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#111827' }}>
      {/* Toolbar */}
      <div style={{ background: '#1f2937', borderBottom: '1px solid #374151', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <button onClick={handleBack} style={{ background: '#374151', border: 'none', borderRadius: 8, padding: '6px 14px', color: '#d1d5db', cursor: 'pointer', fontSize: 13 }}>
          ← Back
        </button>
        <span style={{ color: '#9ca3af', fontSize: 12 }}>Order</span>
        <span style={{ color: '#f9fafb', fontWeight: 700, fontSize: 13, fontFamily: 'monospace' }}>{order?.orderNumber}</span>

        <div style={{ flex: 1 }} />

        {order && order.status === 'open' && order.items.some((i) => i.status !== 'voided') && (
          <button
            onClick={handleFire}
            style={{ background: '#d97706', border: 'none', borderRadius: 8, padding: '7px 16px', color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}
          >
            Fire to Kitchen
          </button>
        )}
        {order && ['in_prep', 'served'].includes(order.status) && (
          <span style={{ background: '#374151', borderRadius: 8, padding: '7px 14px', color: '#9ca3af', fontSize: 12 }}>
            {order.status === 'in_prep' ? 'In Kitchen' : 'Served'} — new items sent to kitchen on add
          </span>
        )}

        {order && order.status !== 'closed' && order.status !== 'voided' && (
          <button
            onClick={() => onPay(orderId)}
            style={{ background: '#22c55e', border: 'none', borderRadius: 8, padding: '7px 16px', color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}
          >
            Pay · RM {order.total.toFixed(2)}
          </button>
        )}
      </div>

      {error && (
        <div style={{ margin: '8px 16px', background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '8px 12px', color: '#fca5a5', fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
          {error}
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Split: menu items | order ticket */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', gap: 0 }}>
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {order && ['closed', 'voided'].includes(order.status) && (
            <div style={{ background: '#1e3a5f', padding: '8px 16px', fontSize: 12, color: '#93c5fd' }}>
              Order <strong>{order.status}</strong> — no further changes allowed.
            </div>
          )}
          <div style={{ flex: 1, overflow: 'auto' }}>
            {order && ['open', 'in_prep', 'served'].includes(order.status) ? (
              <ItemGrid categories={categories} onSelect={setSelectedItem} />
            ) : (
              <div style={{ padding: 20, color: '#6b7280', fontSize: 13 }}>
                Order is {order?.status}.
              </div>
            )}
          </div>
        </div>

        <div style={{ width: 280, borderLeft: '1px solid #374151', display: 'flex', flexDirection: 'column' }}>
          {order && <OrderTicket order={order} onVoidItem={handleVoidItem} />}
        </div>
      </div>

      {selectedItem && (
        <ModifierModal
          item={selectedItem}
          onConfirm={(qty, mods, notes) => handleAddItem(selectedItem, qty, mods, notes)}
          onCancel={() => setSelectedItem(null)}
        />
      )}
    </div>
  )
}
