'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { getTargetsWithActuals, upsertSalesTarget } from '@/lib/ops-api'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function fmt(v: any) { return Number(v ?? 0).toFixed(0) }
function fmtMYR(v: any) { return `MYR ${Number(v ?? 0).toLocaleString('en-MY', { minimumFractionDigits: 2 })}` }

export default function TargetsPage() {
  const router = useRouter()
  const [brandId, setBrandId] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [targets, setTargets] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [editCell, setEditCell] = useState<{ month: number } | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

  async function load() {
    if (!brandId) return
    const token = getAccessToken()!
    setLoading(true); setError('')
    try { setTargets(await getTargetsWithActuals(token, brandId, year)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function saveTarget(month: number, targetRevenue: number) {
    const token = getAccessToken()!
    const period = `${year}-${String(month + 1).padStart(2, '0')}-01`
    setSaving(true)
    try {
      const updated = await upsertSalesTarget(token, { brandId, period, targetRevenue })
      setTargets(ts => {
        const existing = ts.find(t => new Date(t.period).getMonth() === month)
        if (existing) return ts.map(t => new Date(t.period).getMonth() === month ? { ...t, ...updated } : t)
        return [...ts, { ...updated, actualRevenue: 0, orderCount: 0, achievementPct: 0 }]
      })
      setEditCell(null)
    } catch (e: any) { setError(e.message) }
    finally { setSaving(false) }
  }

  function getMonthData(month: number) {
    return targets.find(t => new Date(t.period).getMonth() === month)
  }

  const totalTarget = targets.reduce((s, t) => s + Number(t.targetRevenue ?? 0), 0)
  const totalActual = targets.reduce((s, t) => s + Number(t.actualRevenue ?? 0), 0)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Sales Targets vs Actuals</h1>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-500 mb-1">Brand ID</label>
          <input value={brandId} onChange={e => setBrandId(e.target.value)}
            placeholder="Enter Brand ID"
            className="border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Year</label>
          <select value={year} onChange={e => setYear(Number(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button onClick={load} disabled={loading || !brandId}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">
          {loading ? 'Loading…' : 'Load'}
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {brandId && (
        <>
          {/* Summary cards */}
          {targets.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="text-xs font-medium text-gray-500 mb-1">Annual Target</div>
                <div className="text-xl font-bold text-gray-800">{fmtMYR(totalTarget)}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="text-xs font-medium text-gray-500 mb-1">YTD Actual</div>
                <div className="text-xl font-bold text-orange-600">{fmtMYR(totalActual)}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="text-xs font-medium text-gray-500 mb-1">YTD Achievement</div>
                <div className={`text-xl font-bold ${totalActual >= totalTarget ? 'text-green-600' : 'text-red-600'}`}>
                  {totalTarget > 0 ? ((totalActual / totalTarget) * 100).toFixed(1) : '—'}%
                </div>
              </div>
            </div>
          )}

          {/* Monthly table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Month</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Target (MYR)</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Actual (MYR)</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Achievement</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500">Progress</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500"></th>
                </tr>
              </thead>
              <tbody>
                {MONTHS.map((month, i) => {
                  const d = getMonthData(i)
                  const target = Number(d?.targetRevenue ?? 0)
                  const actual = Number(d?.actualRevenue ?? 0)
                  const pct = target > 0 ? Math.min((actual / target) * 100, 100) : 0
                  const isEditing = editCell?.month === i

                  return (
                    <tr key={i} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-700">{month} {year}</td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <input type="number" min="0" value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') saveTarget(i, Number(editValue)) }}
                            autoFocus
                            className="border rounded px-2 py-1 text-sm w-32 text-right focus:outline-none focus:ring-2 focus:ring-orange-400" />
                        ) : (
                          <span className={target > 0 ? 'text-gray-800 font-medium' : 'text-gray-300'}>
                            {target > 0 ? Number(target).toLocaleString('en-MY', { minimumFractionDigits: 2 }) : '—'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={actual > 0 ? 'font-medium' : 'text-gray-300'}>
                          {actual > 0 ? Number(actual).toLocaleString('en-MY', { minimumFractionDigits: 2 }) : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {target > 0 ? (
                          <span className={`font-semibold ${actual >= target ? 'text-green-600' : actual >= target * 0.8 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {((actual / target) * 100).toFixed(1)}%
                          </span>
                        ) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className={`h-2 rounded-full ${actual >= target && target > 0 ? 'bg-green-500' : 'bg-orange-400'}`}
                            style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="flex gap-1">
                            <button onClick={() => saveTarget(i, Number(editValue))} disabled={saving}
                              className="text-xs px-2 py-1 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50">
                              {saving ? '…' : 'Save'}
                            </button>
                            <button onClick={() => setEditCell(null)}
                              className="text-xs px-2 py-1 border rounded hover:bg-gray-50">×</button>
                          </div>
                        ) : (
                          <button onClick={() => { setEditCell({ month: i }); setEditValue(String(target || '')) }}
                            className="text-xs px-2 py-1 border rounded hover:bg-gray-50 text-gray-500">
                            {target > 0 ? 'Edit' : 'Set'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!brandId && (
        <div className="text-center text-gray-400 mt-16 text-sm">Enter a Brand ID to view and set targets</div>
      )}
    </div>
  )
}
