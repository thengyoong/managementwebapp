'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function PnlPage() {
  const router = useRouter()
  const [report, setReport] = useState<any>(null)
  const [annualReport, setAnnualReport] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [brandId, setBrandId] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [viewMode, setViewMode] = useState<'month' | 'annual'>('month')

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    if (!brandId) return
    const token = getAccessToken()!
    setLoading(true); setError('')
    try {
      if (viewMode === 'month') {
        setReport(await financeApi.reports.pnl(brandId, year, month, token))
      } else {
        setAnnualReport(await financeApi.reports.annualPnl(brandId, year, token))
      }
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Profit & Loss</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Brand ID</label>
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="brand UUID" value={brandId} onChange={(e) => setBrandId(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">View</label>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={viewMode} onChange={(e) => setViewMode(e.target.value as any)}>
            <option value="month">Monthly</option>
            <option value="annual">Annual (all 12 months)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Year</label>
          <input type="number" className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-24"
            value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </div>
        {viewMode === 'month' && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">Month</label>
            <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
        )}
        <button onClick={load} disabled={loading || !brandId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading...' : 'Run Report'}
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {report && viewMode === 'month' && (
        <div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Revenue', value: report.revenue, color: 'text-green-700' },
              { label: 'Expenses', value: report.expenses, color: 'text-red-600' },
              { label: 'Net Profit', value: report.netProfit, color: report.netProfit >= 0 ? 'text-blue-700' : 'text-red-600' },
              { label: 'Gross Margin', value: `${report.grossMarginPct}%`, isText: true, color: 'text-purple-700' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-5">
                <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                <p className={`text-2xl font-bold ${stat.color}`}>
                  {stat.isText ? stat.value : `RM ${Number(stat.value).toFixed(2)}`}
                </p>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['Account', 'Type', 'Net'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {report.breakdown.sort((a: any, b: any) => a.type.localeCompare(b.type)).map((row: any) => (
                  <tr key={row.code} className="border-b border-gray-100">
                    <td className="px-4 py-2 font-mono text-xs">{row.code} — {row.name}</td>
                    <td className="px-4 py-2 text-xs text-gray-500 capitalize">{row.type}</td>
                    <td className={`px-4 py-2 font-semibold ${row.net < 0 ? 'text-green-600' : 'text-red-600'}`}>
                      RM {Math.abs(row.net).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {annualReport && viewMode === 'annual' && (
        <div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Annual Revenue</p>
              <p className="text-2xl font-bold text-green-700">RM {annualReport.totalRevenue.toFixed(2)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Annual Expenses</p>
              <p className="text-2xl font-bold text-red-600">RM {annualReport.totalExpenses.toFixed(2)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Net Profit</p>
              <p className={`text-2xl font-bold ${annualReport.netProfit >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                RM {annualReport.netProfit.toFixed(2)}
              </p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Month</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Revenue</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Expenses</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Net Profit</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Margin %</th>
                </tr>
              </thead>
              <tbody>
                {annualReport.months.map((m: any) => (
                  <tr key={m.month} className="border-b border-gray-100">
                    <td className="px-4 py-2.5 font-medium">{MONTH_NAMES[m.month - 1]}</td>
                    <td className="px-4 py-2.5 text-green-700">RM {m.revenue.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-red-600">RM {m.expenses.toFixed(2)}</td>
                    <td className={`px-4 py-2.5 font-semibold ${m.netProfit >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                      RM {m.netProfit.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-gray-500">{m.grossMarginPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
