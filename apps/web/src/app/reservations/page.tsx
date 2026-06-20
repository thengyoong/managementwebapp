'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { listReservations, createReservation, updateReservationStatus } from '@/lib/ops-api'

type ReservationStatus = 'confirmed' | 'seated' | 'completed' | 'no_show' | 'cancelled'

const STATUS_COLORS: Record<ReservationStatus, string> = {
  confirmed: 'bg-blue-100 text-blue-800',
  seated: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-600',
  no_show: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-400 line-through',
}

const STATUS_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  confirmed: ['seated', 'no_show', 'cancelled'],
  seated: ['completed', 'cancelled'],
  completed: [],
  no_show: [],
  cancelled: [],
}

const OUTLET_ID = process.env.NEXT_PUBLIC_DEFAULT_OUTLET_ID ?? ''

export default function ReservationsPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [reservations, setReservations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [outletId, setOutletId] = useState(OUTLET_ID)
  const [outletInput, setOutletInput] = useState(OUTLET_ID)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    guestName: '', guestPhone: '', partySize: 2,
    reservedFor: `${new Date().toISOString().slice(0, 10)}T19:00`,
    notes: '',
  })
  const [creating, setCreating] = useState(false)

  const loadReservations = useCallback(async (t: string, oid: string, d: string) => {
    if (!oid) return
    setLoading(true)
    try {
      const data = await listReservations(t, oid, d)
      setReservations(data)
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
    if (outletId) loadReservations(t, outletId, date)
    else setLoading(false)
  }, [router, outletId, date, loadReservations])

  async function handleCreate() {
    if (!token || !outletId) return
    setCreating(true)
    try {
      const res = await createReservation(token, {
        outletId,
        guestName: form.guestName,
        guestPhone: form.guestPhone || undefined,
        partySize: form.partySize,
        reservedFor: new Date(form.reservedFor).toISOString(),
        notes: form.notes || undefined,
      })
      setReservations(prev => [...prev, res].sort((a, b) => new Date(a.reservedFor).getTime() - new Date(b.reservedFor).getTime()))
      setShowCreate(false)
      setForm({ guestName: '', guestPhone: '', partySize: 2, reservedFor: `${date}T19:00`, notes: '' })
    } catch (e: any) {
      setError(e.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleStatusChange(id: string, status: ReservationStatus) {
    if (!token) return
    try {
      const updated = await updateReservationStatus(token, id, { status })
      setReservations(prev => prev.map(r => r.id === id ? updated : r))
    } catch (e: any) {
      setError(e.message)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-slate-400 hover:text-white text-sm">&larr; Dashboard</button>
          <span className="text-slate-600">|</span>
          <span className="font-semibold">Reservations</span>
        </div>
        <div className="flex gap-2 items-center">
          <input
            type="date"
            className="bg-slate-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none"
            value={date}
            onChange={e => setDate(e.target.value)}
          />
          <input
            className="bg-slate-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none w-64 placeholder-slate-400"
            placeholder="Outlet ID"
            value={outletInput}
            onChange={e => setOutletInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { setOutletId(outletInput); if (token) loadReservations(token, outletInput, date) } }}
          />
          <button
            onClick={() => setShowCreate(true)}
            className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-500 rounded-lg"
          >
            + Reserve
          </button>
        </div>
      </nav>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}<button onClick={() => setError('')} className="ml-2 font-bold">✕</button>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-6">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          {new Date(date + 'T00:00').toLocaleDateString('en-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </h2>

        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading…</div>
        ) : !outletId ? (
          <div className="py-12 text-center text-gray-400">Enter an outlet ID and press Enter to load.</div>
        ) : reservations.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <p className="text-3xl mb-2">📅</p>
            <p>No reservations for this date</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reservations.map(res => (
              <div key={res.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-900">{res.guestName}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[res.status as ReservationStatus]}`}>
                        {res.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {new Date(res.reservedFor).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })} · {res.partySize} pax
                      {res.guestPhone && ` · ${res.guestPhone}`}
                      {res.table && ` · Table ${res.table.tableNumber}`}
                    </p>
                    {res.notes && <p className="text-xs text-blue-600 mt-1 italic">{res.notes}</p>}
                  </div>
                  <div className="flex gap-1 flex-wrap justify-end ml-4">
                    {STATUS_TRANSITIONS[res.status as ReservationStatus]?.map(nextStatus => (
                      <button
                        key={nextStatus}
                        onClick={() => handleStatusChange(res.id, nextStatus)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-medium transition hover:opacity-80 ${STATUS_COLORS[nextStatus]}`}
                      >
                        {nextStatus.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h2 className="text-lg font-semibold mb-4">New Reservation</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Guest name *</label>
                <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={form.guestName} onChange={e => setForm(f => ({ ...f, guestName: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Phone</label>
                <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={form.guestPhone} onChange={e => setForm(f => ({ ...f, guestPhone: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Party size *</label>
                  <input type="number" min={1} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={form.partySize} onChange={e => setForm(f => ({ ...f, partySize: parseInt(e.target.value) || 1 }))} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Date & time *</label>
                  <input type="datetime-local" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={form.reservedFor} onChange={e => setForm(f => ({ ...f, reservedFor: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Notes</label>
                <textarea rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleCreate} disabled={creating || !form.guestName} className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-500 disabled:opacity-50">
                {creating ? 'Saving…' : 'Book'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
