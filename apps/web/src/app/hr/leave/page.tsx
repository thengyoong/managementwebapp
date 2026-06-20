'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { hrApi } from '@/lib/hr-api'

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
}

export default function LeavePage() {
  const router = useRouter()
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('pending')
  const [nationId, setNationId] = useState('')
  const [seedMsg, setSeedMsg] = useState('')

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    const token = getAccessToken()!
    setLoading(true); setError('')
    try {
      const data = await hrApi.leave.requests({ status }, token)
      setRequests(data)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function seedLeaveTypes() {
    if (!nationId) return
    try {
      const r = await hrApi.leave.seedMY(nationId, getAccessToken()!)
      setSeedMsg(r.message ?? `Seeded ${r.seeded} leave types`)
    } catch (e: any) { setSeedMsg(`Error: ${e.message}`) }
  }

  async function act(id: string, action: 'approve' | 'reject') {
    const token = getAccessToken()!
    try {
      await (action === 'approve' ? hrApi.leave.approve(id, token) : hrApi.leave.reject(id, token))
      await load()
    } catch (e: any) { setError(e.message) }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Leave Requests</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Status</label>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={status} onChange={(e) => setStatus(e.target.value)}>
            {['pending', 'approved', 'rejected', 'cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button onClick={load} disabled={loading}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading...' : 'Load'}
        </button>
        <div className="border-l border-gray-200 pl-4 flex items-end gap-2">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Nation ID (for seeding)</label>
            <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-56 font-mono"
              placeholder="nation UUID" value={nationId} onChange={(e) => setNationId(e.target.value)} />
          </div>
          <button onClick={seedLeaveTypes} disabled={!nationId}
            className="px-3 py-2 bg-slate-700 text-white text-sm rounded-lg hover:bg-slate-600 disabled:opacity-50">
            Seed MY Leave Types
          </button>
          {seedMsg && <span className="text-sm text-green-600">{seedMsg}</span>}
        </div>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <div className="space-y-2">
        {requests.map((req) => (
          <div key={req.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="font-medium text-sm">{req.employee?.fullName}</p>
                <p className="text-xs text-gray-400">{req.employee?.empNumber}</p>
              </div>
              <div>
                <p className="text-sm font-medium">{req.leaveType?.name}</p>
                <p className="text-xs text-gray-500">{new Date(req.startDate).toLocaleDateString('en-MY')} — {new Date(req.endDate).toLocaleDateString('en-MY')} ({Number(req.days)} day{Number(req.days) !== 1 ? 's' : ''})</p>
              </div>
              {req.reason && <p className="text-sm text-gray-500 max-w-xs truncate">{req.reason}</p>}
            </div>
            <div className="flex items-center gap-3">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[req.status]}`}>{req.status}</span>
              {req.status === 'pending' && (
                <>
                  <button onClick={() => act(req.id, 'approve')} className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700">Approve</button>
                  <button onClick={() => act(req.id, 'reject')} className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700">Reject</button>
                </>
              )}
            </div>
          </div>
        ))}
        {requests.length === 0 && !loading && (
          <div className="text-center py-16 text-gray-400">No {status} leave requests</div>
        )}
      </div>
    </div>
  )
}
