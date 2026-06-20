'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

const STATUS_COLOR: Record<string, string> = {
  draft: 'bg-yellow-100 text-yellow-700',
  posted: 'bg-green-100 text-green-700',
  void: 'bg-gray-100 text-gray-500',
}

export default function JournalsPage() {
  const router = useRouter()
  const [result, setResult] = useState<{ entries: any[]; total: number; page: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [outletId, setOutletId] = useState('')
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10)
  })
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10))
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    const token = getAccessToken()
    if (!token) { router.replace('/login') }
  }, [router])

  async function load() {
    const token = getAccessToken()!
    setLoading(true)
    setError('')
    try {
      const data = await financeApi.journals.list(
        { ...(outletId && { outletId }), from, to },
        token,
      )
      setResult(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Journal Entries</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Outlet ID (optional)</label>
          <input
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="leave blank for all outlets"
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">From</label>
          <input type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To</label>
          <input type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Load'}
        </button>
        {result && <span className="text-sm text-gray-500">{result.total} entries</span>}
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {result && (
        <div className="space-y-2">
          {result.entries.map((entry) => (
            <div key={entry.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition text-left"
              >
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs text-gray-500">
                    {new Date(entry.period).toLocaleDateString('en-MY', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                  <span className="font-medium text-sm">{entry.reference}</span>
                  {entry.description && <span className="text-gray-400 text-sm">{entry.description}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[entry.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {entry.status}
                  </span>
                  <span className="text-gray-400 text-xs">{entry.lines?.length ?? 0} lines</span>
                  <span className="text-gray-400">{expanded === entry.id ? '▲' : '▼'}</span>
                </div>
              </button>
              {expanded === entry.id && entry.lines && (
                <div className="border-t border-gray-100">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Account', 'Type', 'Debit', 'Credit'].map((h) => (
                          <th key={h} className="text-left px-4 py-2 text-gray-500 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {entry.lines.map((line: any, i: number) => (
                        <tr key={i} className="border-t border-gray-50">
                          <td className="px-4 py-2 font-medium">
                            {line.account?.code} {line.account?.name}
                          </td>
                          <td className="px-4 py-2 capitalize text-gray-500">{line.account?.type}</td>
                          <td className="px-4 py-2 text-blue-700">
                            {Number(line.debit) > 0 ? `RM ${Number(line.debit).toFixed(2)}` : ''}
                          </td>
                          <td className="px-4 py-2 text-green-700">
                            {Number(line.credit) > 0 ? `RM ${Number(line.credit).toFixed(2)}` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
          {result.entries.length === 0 && (
            <div className="text-center py-16 text-gray-400">No journal entries for this period</div>
          )}
        </div>
      )}
    </div>
  )
}
