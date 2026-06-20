'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { hrApi } from '@/lib/hr-api'

export default function AttendancePage() {
  const router = useRouter()
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [outletId, setOutletId] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    if (!outletId) return
    const token = getAccessToken()!
    setLoading(true); setError('')
    try {
      const data = await hrApi.attendance.forDate(outletId, date, token)
      setRecords(data)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  function hoursWorked(clockIn: string, clockOut?: string) {
    if (!clockOut) return '—'
    const h = (new Date(clockOut).getTime() - new Date(clockIn).getTime()) / 3600000
    return `${h.toFixed(1)}h`
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Daily Attendance</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Outlet ID</label>
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="outlet UUID" value={outletId} onChange={(e) => setOutletId(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Date</label>
          <input type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button onClick={load} disabled={loading || !outletId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading...' : 'Load'}
        </button>
        {records.length > 0 && <span className="text-sm text-gray-500">{records.length} records</span>}
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {records.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Employee', 'Position', 'Clock In', 'Clock Out', 'Hours', 'Method'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{r.employee?.fullName}</p>
                    <p className="text-xs text-gray-400">{r.employee?.empNumber}</p>
                  </td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{r.employee?.position?.title ?? '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{r.clockIn ? new Date(r.clockIn).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">
                    {r.clockOut ? new Date(r.clockOut).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : <span className="text-yellow-600">Still in</span>}
                  </td>
                  <td className="px-4 py-2.5 font-semibold">{hoursWorked(r.clockIn, r.clockOut)}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs capitalize">{r.method ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {records.length === 0 && !loading && outletId && (
        <div className="text-center py-16 text-gray-400">No attendance records for this date</div>
      )}
    </div>
  )
}
