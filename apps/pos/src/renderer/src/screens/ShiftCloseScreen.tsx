import { useState } from 'react'
import type { AppState } from '../App'
import type { ZReport } from '../../../shared/types'

interface Props {
  appState: AppState
  onDone: (report: ZReport) => void
  onCancel: () => void
}

export default function ShiftCloseScreen({ appState, onDone, onCancel }: Props) {
  const [closingCash, setClosingCash] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleClose() {
    if (!appState.shift) return
    setLoading(true)
    setError('')
    try {
      const report = await window.pos.shifts.close(appState.shift.id, parseFloat(closingCash) || 0)
      onDone(report)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111827' }}>
      <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 14, padding: 32, width: 400 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#f9fafb', marginBottom: 4 }}>Close Shift</h2>
        <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 6 }}>{appState.shift?.shiftNumber}</p>
        <p style={{ color: '#9ca3af', fontSize: 13, marginBottom: 24 }}>
          Count the cash drawer and enter the closing amount. A Z-report will be generated.
        </p>

        {error && (
          <div style={{ background: '#450a0a', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#fca5a5', fontSize: 13 }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', color: '#9ca3af', fontSize: 12, marginBottom: 8 }}>Closing Cash Count (RM)</label>
          <div style={{ display: 'flex', alignItems: 'center', background: '#111827', border: '1px solid #374151', borderRadius: 8, overflow: 'hidden' }}>
            <span style={{ padding: '12px 14px', color: '#6b7280', fontSize: 16, fontWeight: 600 }}>RM</span>
            <input
              type="number"
              step="0.01"
              min="0"
              autoFocus
              value={closingCash}
              onChange={(e) => setClosingCash(e.target.value)}
              style={{ flex: 1, background: 'transparent', border: 'none', color: '#f9fafb', fontSize: 20, fontWeight: 600, padding: '12px 14px 12px 0', outline: 'none', fontFamily: 'monospace' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onCancel}
            style={{ flex: 1, background: '#374151', border: 'none', borderRadius: 8, padding: '11px 0', color: '#d1d5db', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
          >
            Cancel
          </button>
          <button
            onClick={handleClose}
            disabled={loading}
            style={{ flex: 2, background: loading ? '#374151' : '#ef4444', border: 'none', borderRadius: 8, padding: '11px 0', color: '#fff', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14 }}
          >
            {loading ? 'Closing shift…' : 'Close Shift & Print Z-Report'}
          </button>
        </div>
      </div>
    </div>
  )
}
