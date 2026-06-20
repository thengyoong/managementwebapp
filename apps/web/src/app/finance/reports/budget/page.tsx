'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function BudgetPage() {
  const router = useRouter()
  const [budgets, setBudgets] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [report, setReport] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [brandId, setBrandId] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function loadBudgets() {
    if (!brandId) return
    setLoading(true); setError('')
    try { setBudgets(await financeApi.reports.budgets(brandId, year, getAccessToken()!)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function loadReport(id: string) {
    try { setReport(await financeApi.reports.budgetVsActuals(id, getAccessToken()!)) }
    catch (e: any) { setError(e.message) }
  }

  const varClass = (v: number) => v > 0 ? 'text-red-600' : 'text-green-600'

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-1">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Budgets</h1>
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Brand ID</label>
            <input className="border border-gray-300 rounded-lg px-3 py-2 text-xs w-full font-mono"
              placeholder="brand UUID" value={brandId} onChange={(e) => setBrandId(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Year</label>
            <input type="number" className="border border-gray-300 rounded-lg px-3 py-2 text-xs w-full"
              value={year} onChange={(e) => setYear(Number(e.target.value))} />
          </div>
          <button onClick={loadBudgets} disabled={loading || !brandId}
            className="w-full py-2 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 disabled:opacity-50">
            {loading ? '...' : 'Load Budgets'}
          </button>
        </div>
        {error && <p className="text-red-600 text-xs mb-3">{error}</p>}
        <div className="space-y-2">
          {budgets.map((b) => (
            <button key={b.id} onClick={() => { setSelected(b); loadReport(b.id) }}
              className={['w-full text-left bg-white rounded-xl border p-3 hover:border-red-200 transition',
                selected?.id === b.id ? 'border-red-400 shadow-sm' : 'border-gray-200'].join(' ')}>
              <p className="text-sm font-medium">{b.name}</p>
              <p className="text-xs text-gray-400">{b.year} · {b.type}</p>
            </button>
          ))}
          {budgets.length === 0 && !loading && brandId && (
            <p className="text-xs text-gray-400 text-center py-4">No budgets for {year}</p>
          )}
        </div>
      </div>

      <div className="col-span-2">
        {report ? (
          <>
            <h2 className="text-lg font-bold text-gray-900 mb-4">{report.budget.name} — Budget vs Actuals</h2>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Period</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Account</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Budget</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Actual</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Variance</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">%</th>
                  </tr>
                </thead>
                <tbody>
                  {report.lines.map((line: any, i: number) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="px-4 py-2.5 font-medium text-xs">{MONTH_NAMES[line.period - 1]}</td>
                      <td className="px-4 py-2.5 text-xs">{line.account.code} — {line.account.name}</td>
                      <td className="px-4 py-2.5 text-xs">RM {Number(line.budget).toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-xs">RM {Number(line.actual).toFixed(2)}</td>
                      <td className={`px-4 py-2.5 text-xs font-semibold ${varClass(line.variance)}`}>
                        {line.variance > 0 ? '+' : ''}RM {Number(line.variance).toFixed(2)}
                      </td>
                      <td className={`px-4 py-2.5 text-xs ${varClass(line.variance)}`}>
                        {line.variancePct != null ? `${line.variancePct > 0 ? '+' : ''}${line.variancePct}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-400">
            Select a budget to see variance analysis
          </div>
        )}
      </div>
    </div>
  )
}
