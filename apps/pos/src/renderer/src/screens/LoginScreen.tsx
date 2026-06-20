import { useState } from 'react'
import type { PosUser, ZReport } from '../../../shared/types'

interface Props {
  onLogin: (user: PosUser) => void
  zReport: ZReport | null
  onDismissReport: () => void
}

export default function LoginScreen({ onLogin, zReport, onDismissReport }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) return
    setError('')
    setLoading(true)
    try {
      const user = await window.pos.auth.login(email, password)
      onLogin(user)
    } catch (err: any) {
      setError(err.message ?? 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  if (zReport) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111827' }}>
        <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 12, padding: 32, width: 440 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f9fafb', marginBottom: 4 }}>Z-Report — Shift Closed</h2>
          <p style={{ color: '#6b7280', fontSize: 12, marginBottom: 20 }}>{zReport.shiftNumber}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
            {[
              ['Total Orders', zReport.totalOrders],
              ['Total Sales', `RM ${zReport.totalSales.toFixed(2)}`],
              ['Total Tax', `RM ${zReport.totalTax.toFixed(2)}`],
              ['Voids', zReport.voidCount],
              ['Opening Float', `RM ${zReport.openingFloat.toFixed(2)}`],
              ['Closing Cash', zReport.closingCash != null ? `RM ${zReport.closingCash.toFixed(2)}` : '—'],
            ].map(([label, value]) => (
              <div key={label as string} style={{ background: '#111827', borderRadius: 8, padding: 12 }}>
                <p style={{ color: '#6b7280', fontSize: 11, marginBottom: 4 }}>{label}</p>
                <p style={{ color: '#f9fafb', fontWeight: 700, fontSize: 16 }}>{value}</p>
              </div>
            ))}
          </div>

          {Object.keys(zReport.paymentBreakdown).length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <p style={{ color: '#6b7280', fontSize: 11, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>Payment Breakdown</p>
              {Object.entries(zReport.paymentBreakdown).map(([method, amount]) => (
                <div key={method} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #374151' }}>
                  <span style={{ color: '#9ca3af', textTransform: 'capitalize' }}>{method}</span>
                  <span style={{ color: '#f9fafb', fontFamily: 'monospace' }}>RM {(amount as number).toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={onDismissReport}
            style={{ width: '100%', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 0', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
          >
            Start New Shift
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111827' }}>
      <div style={{ width: 360 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, background: '#ef4444', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 900, color: '#fff', margin: '0 auto 16px' }}>F</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#f9fafb' }}>FnB POS</h1>
          <p style={{ color: '#6b7280', fontSize: 13, marginTop: 4 }}>Point of Sale Terminal</p>
        </div>

        <form onSubmit={handleSubmit} style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 12, padding: 28 }}>
          {error && (
            <div style={{ background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#fca5a5', fontSize: 13 }}>
              {error}
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', color: '#9ca3af', fontSize: 12, marginBottom: 6 }}>Email</label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ width: '100%', background: '#111827', border: '1px solid #374151', borderRadius: 8, padding: '10px 12px', color: '#f9fafb', fontSize: 14, outline: 'none' }}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', color: '#9ca3af', fontSize: 12, marginBottom: 6 }}>Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: '100%', background: '#111827', border: '1px solid #374151', borderRadius: 8, padding: '10px 12px', color: '#f9fafb', fontSize: 14, outline: 'none' }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{ width: '100%', background: loading ? '#374151' : '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 0', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 15, transition: 'background 0.2s' }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
