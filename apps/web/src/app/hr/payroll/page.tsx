'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { hrApi } from '@/lib/hr-api'

const STATUS_COLOR: Record<string, string> = {
  draft: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  locked: 'bg-gray-100 text-gray-500',
}

export default function PayrollPage() {
  const router = useRouter()
  const [runs, setRuns] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nationId, setNationId] = useState('')
  const [brandId, setBrandId] = useState('')
  const today = new Date()
  const [periodStart, setPeriodStart] = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10) })
  const [periodEnd, setPeriodEnd] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() + 1, 0); return d.toISOString().slice(0, 10) })
  const [creating, setCreating] = useState(false)

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    if (!nationId) return
    const token = getAccessToken()!
    setLoading(true); setError('')
    try { setRuns(await hrApi.payroll.list(nationId, token)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function createRun() {
    if (!nationId || !brandId) return
    setCreating(true)
    try {
      const r = await hrApi.payroll.create({ nationId, brandId, periodStart, periodEnd }, getAccessToken()!)
      setRuns([r, ...runs])
      setSelected(r)
    } catch (e: any) { setError(e.message) }
    finally { setCreating(false) }
  }

  async function approve(id: string) {
    try {
      const r = await hrApi.payroll.approve(id, getAccessToken()!)
      setRuns(runs.map((x) => x.id === id ? { ...x, status: r.status } : x))
      if (selected?.id === id) setSelected({ ...selected, status: r.status })
    } catch (e: any) { setError(e.message) }
  }

  async function loadRun(id: string) {
    try { setSelected(await hrApi.payroll.get(id, getAccessToken()!)) }
    catch (e: any) { setError(e.message) }
  }

  return (
    <div className="grid grid-cols-3 gap-6">
      <div className="col-span-1">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Payroll Runs</h1>
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Nation ID</label>
            <input className="border border-gray-300 rounded-lg px-3 py-2 text-xs w-full font-mono"
              placeholder="nation UUID" value={nationId} onChange={(e) => setNationId(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Brand ID (for new run)</label>
            <input className="border border-gray-300 rounded-lg px-3 py-2 text-xs w-full font-mono"
              placeholder="brand UUID" value={brandId} onChange={(e) => setBrandId(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Period Start</label>
              <input type="date" className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs w-full"
                value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Period End</label>
              <input type="date" className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs w-full"
                value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={load} disabled={loading || !nationId}
              className="flex-1 py-2 bg-slate-700 text-white text-xs rounded-lg hover:bg-slate-600 disabled:opacity-50">
              {loading ? '...' : 'Load Runs'}
            </button>
            <button onClick={createRun} disabled={creating || !nationId || !brandId}
              className="flex-1 py-2 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 disabled:opacity-50">
              {creating ? '...' : '+ New Run'}
            </button>
          </div>
        </div>
        {error && <p className="text-red-600 text-xs mb-3">{error}</p>}
        <div className="space-y-2">
          {runs.map((run) => (
            <button key={run.id} onClick={() => loadRun(run.id)}
              className={['w-full text-left bg-white rounded-xl border p-3 hover:border-red-200 transition',
                selected?.id === run.id ? 'border-red-400 shadow-sm' : 'border-gray-200'].join(' ')}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono text-gray-500">
                  {new Date(run.periodStart).toLocaleDateString('en-MY', { month: 'short', year: 'numeric' })}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[run.status]}`}>{run.status}</span>
              </div>
              <p className="text-sm font-semibold">Net: RM {Number(run.totalNet ?? 0).toFixed(2)}</p>
              <p className="text-xs text-gray-400">Gross: RM {Number(run.totalGross ?? 0).toFixed(2)}</p>
            </button>
          ))}
        </div>
      </div>
      <div className="col-span-2">
        {selected ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                Payroll — {new Date(selected.periodStart).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })}
              </h2>
              {selected.status === 'draft' && (
                <button onClick={() => approve(selected.id)}
                  className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
                  Approve Run
                </button>
              )}
            </div>
            {selected.items && (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>{['Employee', 'Basic Pay', 'EPF (Emp)', 'SOCSO', 'PCB', 'Total Ded.', 'Net Pay'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {selected.items.map((item: any) => {
                      const d = item.deductions ?? {}
                      const totalDed = Object.values(d).reduce((s: number, v: any) => s + Number(v), 0)
                      return (
                        <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-sm">{item.employee?.fullName}</p>
                            <p className="text-xs text-gray-400">{item.employee?.empNumber}</p>
                          </td>
                          <td className="px-4 py-2.5">RM {Number(item.basicPay).toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-gray-500">{d.epf_employee ?? 0}</td>
                          <td className="px-4 py-2.5 text-gray-500">{d.socso_employee ?? 0}</td>
                          <td className="px-4 py-2.5 text-gray-500">{d.pcb ?? 0}</td>
                          <td className="px-4 py-2.5 text-red-600">RM {totalDed.toFixed(2)}</td>
                          <td className="px-4 py-2.5 font-bold text-green-700">RM {Number(item.netPay).toFixed(2)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-400">
            Select a payroll run to view payslip details
          </div>
        )}
      </div>
    </div>
  )
}
