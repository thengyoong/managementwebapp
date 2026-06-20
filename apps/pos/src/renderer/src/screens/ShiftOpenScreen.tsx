import { useState } from 'react'
import type { AppState } from '../App'
import type { LocalShift } from '../../../shared/types'

interface Props {
  appState: AppState
  onShiftOpen: (shift: LocalShift) => void
}

export default function ShiftOpenScreen({ appState, onShiftOpen }: Props) {
  const [float, setFloat] = useState('0.00')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleOpen() {
    setLoading(true)
    setError('')
    try {
      const shift = await window.pos.shifts.open(appState.outletId, parseFloat(float) || 0)
      onShiftOpen(shift)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111827' }}>
      <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 12, padding: 32, width: 380 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#f9fafb', marginBottom: 6 }}>Open Shift</h2>
        <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 24 }}>Count the cash drawer and enter the opening float before starting service.</p>

        {error && (
          <div style={{ background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#fca5a5', fontSize: 13 }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', color: '#9ca3af', fontSize: 12, marginBottom: 8 }}>Opening Float (RM)</label>
          <div style={{ display: 'flex', alignItems: 'center', background: '#111827', border: '1px solid #374151', borderRadius: 8, overflow: 'hidden' }}>
            <span style={{ padding: '12px 14px', color: '#6b7280', fontSize: 16, fontWeight: 600 }}>RM</span>
            <input
              type="number"
              step="0.01"
              min="0"
              autoFocus
              value={float}
              onChange={(e) => setFloat(e.target.value)}
              style={{ flex: 1, background: 'transparent', border: 'none', color: '#f9fafb', fontSize: 20, fontWeight: 600, padding: '12px 14px 12px 0', outline: 'none', fontFamily: 'monospace' }}
            />
          </div>
        </div>

        <button
          onClick={handleOpen}
          disabled={loading}
          style={{ width: '100%', background: '#22c55e', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 0', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 15 }}
        >
          {loading ? 'Opening…' : 'Open Shift & Start Service'}
        </button>
      </div>
    </div>
  )
}
