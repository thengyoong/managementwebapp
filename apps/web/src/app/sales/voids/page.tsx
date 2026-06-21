'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { getSalesVoids } from '@/lib/ops-api'

function fmt(v: any) { return Number(v ?? 0).toFixed(2) }

export default function VoidsPage() {
  const router = useRouter()
  const today = new Date().toISOString().slice(0, 10)
  const sevenDaysAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
  const [outletId, setOutletId] = useState('')
  const [from, setFrom] = useState(sevenDaysAgo)
  const [to, setTo] = useState(today)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

  async function load() {
    const token = getAccessToken()
    if (!token) return
    setLoading(true); setError('')
    try {
      const result = await getSalesVoids(token, { outletId: outletId || undefined, from, to })
      setData(result)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Void & Refund Analytics</h1>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Outlet ID (optional)</label>
          <input value={outletId} onChange={e => setOutletId(e.target.value)}
            placeholder="Leave blank for all outlets"
            className="border rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-red-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
          <input type="date" value={to} onChange={e => setTo(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
        </div>
        <button onClick={load} disabled={loading}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading…' : 'Analyse'}
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="text-xs font-medium text-gray-500 mb-1">Voided Items</div>
              <div className="text-3xl font-bold text-red-600">{data.voidCount}</div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="text-xs font-medium text-gray-500 mb-1">Total Void Value</div>
              <div className="text-3xl font-bold text-red-600">MYR {fmt(data.totalVoidValue)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top voided items */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-700 mb-4">Top Voided Items</h2>
              {data.topVoidedItems.length === 0 ? (
                <p className="text-sm text-gray-400">No voids in this period</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="pb-2">Item</th>
                      <th className="pb-2 text-right">Qty</th>
                      <th className="pb-2 text-right">Value (MYR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topVoidedItems.map((item: any, i: number) => (
                      <tr key={i} className="border-b border-gray-50">
                        <td className="py-2 text-gray-800">{item.name}</td>
                        <td className="py-2 text-right">{item.count}</td>
                        <td className="py-2 text-right font-medium text-red-600">{fmt(item.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Void reasons */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-700 mb-4">Void Reasons</h2>
              {data.topReasons.length === 0 ? (
                <p className="text-sm text-gray-400">No voids in this period</p>
              ) : (
                <div className="space-y-3">
                  {data.topReasons.map((r: any, i: number) => {
                    const pct = data.voidCount > 0 ? (r.count / data.voidCount) * 100 : 0
                    return (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-700 truncate max-w-[60%]">{r.reason}</span>
                          <span className="text-gray-500 ml-2">{r.count}× &nbsp;<span className="text-red-600 font-medium">MYR {fmt(r.value)}</span></span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-1.5">
                          <div className="bg-red-400 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="text-center text-gray-400 mt-16 text-sm">Select a date range and click Analyse</div>
      )}
    </div>
  )
}
