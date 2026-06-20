import { useState, useEffect } from 'react'
import type { PosUser, LocalShift, SyncStatus } from '../../../shared/types'

interface Props {
  user: PosUser
  shift: LocalShift | null
  onCloseShift: () => void
}

export default function StatusBar({ user, shift, onCloseShift }: Props) {
  const [sync, setSync] = useState<SyncStatus>({ online: true, queuedCount: 0 })
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const tick = setInterval(() => setTime(new Date()), 1000)
    const syncPoll = setInterval(async () => {
      const status = await window.pos.sync.getStatus()
      setSync(status)
    }, 5000)

    window.pos.sync.getStatus().then(setSync)

    window.pos.on('sync:status-changed', ({ online }: { online: boolean }) => {
      setSync((s) => ({ ...s, online }))
    })

    return () => { clearInterval(tick); clearInterval(syncPoll) }
  }, [])

  const dot = sync.online
    ? sync.queuedCount > 0 ? '#f59e0b' : '#22c55e'
    : '#ef4444'

  const statusLabel = sync.online
    ? sync.queuedCount > 0 ? `Syncing (${sync.queuedCount})` : 'Online'
    : 'Offline'

  return (
    <div style={{
      background: '#1f2937', borderBottom: '1px solid #374151',
      padding: '6px 16px', display: 'flex', alignItems: 'center',
      gap: 16, fontSize: 12, color: '#9ca3af', flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: dot }} />
        <span style={{ color: dot }}>{statusLabel}</span>
      </div>

      <span>|</span>
      <span style={{ color: '#f9fafb', fontWeight: 600 }}>FnB POS</span>

      <span>|</span>
      {shift && (
        <span>Shift: <span style={{ color: '#f9fafb' }}>{shift.shiftNumber}</span></span>
      )}

      <div style={{ flex: 1 }} />

      <span style={{ color: '#f9fafb' }}>{user.displayName}</span>
      <span style={{ color: '#6b7280' }}>
        {time.toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>

      {shift && (
        <button
          onClick={onCloseShift}
          style={{
            background: '#374151', border: '1px solid #4b5563', borderRadius: 6,
            color: '#f9fafb', padding: '3px 10px', cursor: 'pointer', fontSize: 11,
          }}
        >
          Close Shift
        </button>
      )}
    </div>
  )
}
