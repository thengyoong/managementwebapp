'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { getSalesRevenue } from '@/lib/ops-api'

function fmt(v: any) { return Number(v ?? 0).toFixed(2) }
function fmtMYR(v: any) { return `MYR ${fmt(v)}` }

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash', card: 'Card', ewallet: 'E-Wallet', loyalty_points: 'Loyalty Points', voucher: 'Voucher',
}

export default function RevenuePage() {
  const router = useRouter()
  const [outletId, setOutletId] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

  async function load() {
    const token = getAccessToken()
    if (!token) return
    setLoading(true); setError('')
    try {
      const result = await getSalesRevenue(token, { outletId: outletId || undefined, date, period })
      setData(result)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [date, period, outletId]) // eslint-disable-line react-hooks/exhaustive-deps

  const byMethod = data?.byPaymentMethod ?? {}
  const methodTotal = Object.values(byMethod).reduce((s: number, v: any) => s + Number(v), 0)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Revenue Dashboard</h1>
        <button onClick={load} disabled={loading}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Outlet ID (optional)</label>
          <input value={outletId} onChange={e => setOutletId(e.target.value)}
            placeholder="Leave blank for all outlets"
            className="border rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Period</label>
          <select value={period} onChange={e => setPeriod(e.target.value as any)}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Revenue', value: fmtMYR(data.totalRevenue), color: 'text-orange-600' },
              { label: 'Orders', value: String(data.orderCount), color: 'text-blue-600' },
              { label: 'Avg Order Value', value: fmtMYR(data.avgOrderValue), color: 'text-green-600' },
              { label: 'Tax Collected', value: fmtMYR(data.totalTax), color: 'text-purple-600' },
            ].map(c => (
              <div key={c.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="text-xs font-medium text-gray-500 mb-1">{c.label}</div>
                <div className={`text-2xl font-bold ${c.color}`}>{c.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Payment method breakdown */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-700 mb-4">Revenue by Payment Method</h2>
              {Object.keys(byMethod).length === 0 ? (
                <p className="text-sm text-gray-400">No transactions in this period</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(byMethod).sort(([, a]: any, [, b]: any) => b - a).map(([method, amount]: [string, any]) => {
                    const pct = methodTotal > 0 ? (Number(amount) / methodTotal) * 100 : 0
                    return (
                      <div key={method}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-700">{METHOD_LABEL[method] ?? method}</span>
                          <span className="font-medium">{fmtMYR(amount)} <span className="text-gray-400">({pct.toFixed(1)}%)</span></span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Service charge */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-700 mb-4">Revenue Breakdown</h2>
              <table className="w-full text-sm">
                <tbody>
                  {[
                    { label: 'Net Sales (excl. tax & SC)', value: Number(data.totalRevenue) - Number(data.totalTax) - Number(data.totalServiceCharge) },
                    { label: 'Service Charge (10%)', value: data.totalServiceCharge },
                    { label: 'SST (6%)', value: data.totalTax },
                    { label: 'Gross Revenue', value: data.totalRevenue, bold: true },
                  ].map(r => (
                    <tr key={r.label} className={r.bold ? 'border-t font-bold' : ''}>
                      <td className="py-2 text-gray-600">{r.label}</td>
                      <td className="py-2 text-right">{fmtMYR(r.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Hourly breakdown (day only) */}
          {period === 'day' && data.hourly.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-700 mb-4">Hourly Breakdown</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="pb-2">Hour</th>
                      <th className="pb-2 text-right">Orders</th>
                      <th className="pb-2 text-right">Revenue (MYR)</th>
                      <th className="pb-2 pl-4">Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.hourly.map((h: any) => {
                      const maxRev = Math.max(...data.hourly.map((x: any) => x.revenue))
                      const pct = maxRev > 0 ? (h.revenue / maxRev) * 100 : 0
                      return (
                        <tr key={h.hour} className="border-b border-gray-50">
                          <td className="py-2">{String(h.hour).padStart(2, '0')}:00</td>
                          <td className="py-2 text-right">{h.orders}</td>
                          <td className="py-2 text-right font-medium">{fmt(h.revenue)}</td>
                          <td className="py-2 pl-4">
                            <div className="w-32 bg-gray-100 rounded h-2">
                              <div className="bg-orange-400 h-2 rounded" style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!data && !loading && !error && (
        <div className="text-center text-gray-400 mt-16 text-sm">Select a date and period to load revenue data</div>
      )}
    </div>
  )
}
