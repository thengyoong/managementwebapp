import { useState, useEffect } from 'react'
import type { AppState } from '../App'
import type { LocalOrder } from '../../../shared/types'

type PaymentMethod = 'cash' | 'card' | 'ewallet' | 'qr'

interface Props {
  appState: AppState
  orderId: string
  onBack: () => void
  onDone: (order: LocalOrder) => void
}

const METHODS: { method: PaymentMethod; label: string; color: string }[] = [
  { method: 'cash', label: 'Cash', color: '#22c55e' },
  { method: 'card', label: 'Card', color: '#3b82f6' },
  { method: 'ewallet', label: 'eWallet', color: '#a855f7' },
  { method: 'qr', label: 'QR Pay', color: '#f59e0b' },
]

const CASH_PRESETS = [5, 10, 20, 50, 100]

export default function PaymentScreen({ orderId, onBack, onDone }: Props) {
  const [order, setOrder] = useState<LocalOrder | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [tendered, setTendered] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.pos.orders.getOrder(orderId).then((o) => {
      setOrder(o)
      setTendered(o.total.toFixed(2))
    })
  }, [orderId])

  const total = order?.total ?? 0
  const tenderedNum = parseFloat(tendered) || 0
  const change = Math.max(0, tenderedNum - total)
  const canPay = method !== 'cash' || tenderedNum >= total

  async function handlePay() {
    if (!order || !canPay) return
    setLoading(true)
    setError('')
    try {
      const result = await window.pos.orders.processPayment(orderId, method, total, tenderedNum)
      if (result.success) {
        try { await window.pos.printer.printReceipt(orderId) } catch {}
        const updated = await window.pos.orders.getOrder(orderId)
        onDone(updated)
      } else {
        setError(result.error ?? 'Payment failed')
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (!order) {
    return <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', background: '#111827' }}>Loading…</div>
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#111827', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 480, background: '#1f2937', border: '1px solid #374151', borderRadius: 14 }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #374151' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={onBack} style={{ background: '#374151', border: 'none', borderRadius: 8, padding: '6px 14px', color: '#d1d5db', cursor: 'pointer', fontSize: 13 }}>← Back</button>
            <h2 style={{ color: '#f9fafb', fontWeight: 700, fontSize: 18 }}>Payment</h2>
            <div style={{ flex: 1 }} />
            <span style={{ color: '#f9fafb', fontFamily: 'monospace', fontSize: 13 }}>{order.orderNumber}</span>
          </div>
        </div>

        <div style={{ padding: '20px 24px' }}>
          {/* Total */}
          <div style={{ background: '#111827', borderRadius: 10, padding: 20, textAlign: 'center', marginBottom: 20 }}>
            <p style={{ color: '#6b7280', fontSize: 12, marginBottom: 4 }}>Amount Due</p>
            <p style={{ color: '#f9fafb', fontWeight: 900, fontSize: 36, fontFamily: 'monospace' }}>RM {total.toFixed(2)}</p>
          </div>

          {/* Method selector */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 20 }}>
            {METHODS.map((m) => (
              <button
                key={m.method}
                onClick={() => setMethod(m.method)}
                style={{
                  background: method === m.method ? '#1e3a5f' : '#111827',
                  border: `2px solid ${method === m.method ? m.color : '#374151'}`,
                  borderRadius: 8, padding: '10px 6px', cursor: 'pointer',
                  color: method === m.method ? '#f9fafb' : '#6b7280', fontWeight: 600, fontSize: 12,
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Cash tendered */}
          {method === 'cash' && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ color: '#9ca3af', fontSize: 12, display: 'block', marginBottom: 8 }}>Cash Tendered (RM)</label>
              <div style={{ display: 'flex', alignItems: 'center', background: '#111827', border: '1px solid #374151', borderRadius: 8, marginBottom: 10 }}>
                <span style={{ padding: '12px 14px', color: '#6b7280', fontSize: 15 }}>RM</span>
                <input
                  type="number"
                  step="0.01"
                  value={tendered}
                  onChange={(e) => setTendered(e.target.value)}
                  style={{ flex: 1, background: 'transparent', border: 'none', color: '#f9fafb', fontSize: 22, fontWeight: 700, padding: '10px 14px 10px 0', outline: 'none', fontFamily: 'monospace' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                {CASH_PRESETS.filter((p) => p >= total).slice(0, 4).map((p) => (
                  <button
                    key={p}
                    onClick={() => setTendered(p.toFixed(2))}
                    style={{ flex: 1, background: '#374151', border: '1px solid #4b5563', borderRadius: 8, padding: '6px 0', color: '#d1d5db', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setTendered(total.toFixed(2))}
                  style={{ flex: 1, background: '#374151', border: '1px solid #4b5563', borderRadius: 8, padding: '6px 0', color: '#d1d5db', cursor: 'pointer', fontSize: 12 }}
                >
                  Exact
                </button>
              </div>

              {tenderedNum >= total && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, padding: '10px 12px', background: '#052e16', borderRadius: 8 }}>
                  <span style={{ color: '#4ade80', fontSize: 13 }}>Change</span>
                  <span style={{ color: '#4ade80', fontWeight: 700, fontSize: 18, fontFamily: 'monospace' }}>RM {change.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {error && (
            <div style={{ background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 12px', marginBottom: 16, color: '#fca5a5', fontSize: 13 }}>
              {error}
            </div>
          )}

          <button
            onClick={handlePay}
            disabled={loading || !canPay}
            style={{
              width: '100%', background: canPay && !loading ? '#22c55e' : '#374151',
              border: 'none', borderRadius: 10, padding: '14px 0',
              color: '#fff', cursor: canPay && !loading ? 'pointer' : 'not-allowed',
              fontWeight: 800, fontSize: 17,
            }}
          >
            {loading ? 'Processing…' : `Collect Payment · RM ${total.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
