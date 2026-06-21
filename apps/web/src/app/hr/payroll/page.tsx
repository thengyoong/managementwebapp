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

function fmt(v: any) { return Number(v ?? 0).toFixed(2) }

export default function PayrollPage() {
  const router = useRouter()
  const [runs, setRuns] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nationId, setNationId] = useState('')
  const [brandId, setBrandId] = useState('')
  const [periodStart, setPeriodStart] = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10) })
  const [periodEnd, setPeriodEnd] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() + 1, 0); return d.toISOString().slice(0, 10) })
  const [creating, setCreating] = useState(false)
  const [payslipItem, setPayslipItem] = useState<any>(null)

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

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

  async function loadRun(id: string) {
    try { setSelected(await hrApi.payroll.get(id, getAccessToken()!)); setPayslipItem(null) }
    catch (e: any) { setError(e.message) }
  }

  async function runAction(action: 'approve' | 'markPaid' | 'lock') {
    const token = getAccessToken()!
    try {
      const updated = await hrApi.payroll[action](selected.id, token)
      setSelected((s: any) => ({ ...s, status: updated.status }))
      setRuns((rs) => rs.map((r) => r.id === selected.id ? { ...r, status: updated.status } : r))
    } catch (e: any) { setError(e.message) }
  }

  async function openPayslip(item: any) {
    try {
      const full = await hrApi.payroll.payslip(selected.id, item.employeeId, getAccessToken()!)
      setPayslipItem(full)
    } catch (e: any) { setError(e.message) }
  }

  async function downloadBankExport() {
    const token = getAccessToken()!
    try {
      const res = await fetch(hrApi.payroll.bankExportUrl(selected.id), { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error(`Bank export failed: ${res.status}`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `payroll-export-${selected.id.slice(0, 8)}.csv`; a.click()
      URL.revokeObjectURL(url)
    } catch (e: any) { setError(e.message) }
  }

  const payslipD = (payslipItem?.deductions ?? {}) as Record<string, number>
  const payslipEc = (payslipItem?.employerContributions ?? {}) as Record<string, number>
  const totalDed = Object.values(payslipD).reduce((s, v) => s + Number(v), 0)

  return (
    <div className="grid grid-cols-3 gap-6">
      {/* Left — run list */}
      <div className="col-span-1">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Payroll Runs</h1>
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Nation ID</label>
            <input className="border rounded px-2 py-1.5 text-xs w-full font-mono" placeholder="nation UUID" value={nationId} onChange={(e) => setNationId(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Brand ID (new run)</label>
            <input className="border rounded px-2 py-1.5 text-xs w-full font-mono" placeholder="brand UUID" value={brandId} onChange={(e) => setBrandId(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <div className="flex-1"><label className="block text-xs text-gray-500 mb-1">Period Start</label><input type="date" className="border rounded px-2 py-1.5 text-xs w-full" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} /></div>
            <div className="flex-1"><label className="block text-xs text-gray-500 mb-1">Period End</label><input type="date" className="border rounded px-2 py-1.5 text-xs w-full" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} /></div>
          </div>
          <div className="flex gap-2">
            <button onClick={load} disabled={loading || !nationId} className="flex-1 py-2 bg-slate-700 text-white text-xs rounded-lg hover:bg-slate-600 disabled:opacity-50">{loading ? '…' : 'Load Runs'}</button>
            <button onClick={createRun} disabled={creating || !nationId || !brandId} className="flex-1 py-2 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 disabled:opacity-50">{creating ? '…' : '+ New Run'}</button>
          </div>
        </div>
        {error && <p className="text-red-600 text-xs mb-3">{error}</p>}
        <div className="space-y-2">
          {runs.map((run) => (
            <button key={run.id} onClick={() => loadRun(run.id)}
              className={['w-full text-left bg-white rounded-xl border p-3 hover:border-red-200 transition', selected?.id === run.id ? 'border-red-400 shadow-sm' : 'border-gray-200'].join(' ')}>
              <div className="flex justify-between mb-1">
                <span className="text-xs font-mono text-gray-500">{new Date(run.periodStart).toLocaleDateString('en-MY', { month: 'short', year: 'numeric' })}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[run.status]}`}>{run.status}</span>
              </div>
              <p className="text-sm font-semibold">Net: RM {fmt(run.totalNet)}</p>
              <p className="text-xs text-gray-400">Gross: RM {fmt(run.totalGross)}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Right — run detail or payslip */}
      <div className="col-span-2">
        {payslipItem ? (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <button onClick={() => setPayslipItem(null)} className="text-sm text-indigo-600 hover:underline">← Back to run</button>
              <span className="text-gray-300">|</span>
              <h2 className="text-lg font-bold">Payslip — {payslipItem.employee?.fullName}</h2>
              <div className="ml-auto">
                <a href={hrApi.payroll.payslipHtmlUrl(selected.id, payslipItem.employeeId)} target="_blank" rel="noopener noreferrer"
                  className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 inline-block">
                  Print / Save PDF
                </a>
              </div>
            </div>

            <div className="bg-white rounded-xl border p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-500">Employee</span><p className="font-medium">{payslipItem.employee?.fullName}</p></div>
                <div><span className="text-gray-500">Emp No.</span><p className="font-mono">{payslipItem.employee?.empNumber ?? '—'}</p></div>
                <div><span className="text-gray-500">Position</span><p>{payslipItem.employee?.position?.title ?? '—'}</p></div>
                <div><span className="text-gray-500">Department</span><p>{payslipItem.employee?.department?.name ?? '—'}</p></div>
              </div>

              <table className="w-full text-sm">
                <thead><tr className="border-b text-gray-500 text-xs"><th className="pb-1 text-left">Earnings</th><th className="pb-1 text-right">MYR</th></tr></thead>
                <tbody>
                  <tr className="border-b"><td className="py-1.5">Basic Pay</td><td className="py-1.5 text-right font-mono">{fmt(payslipItem.basicPay)}</td></tr>
                  {Number(payslipItem.overtimePay) > 0 && <tr className="border-b"><td className="py-1.5">Overtime</td><td className="py-1.5 text-right font-mono">{fmt(payslipItem.overtimePay)}</td></tr>}
                  <tr className="border-b bg-gray-50 font-bold"><td className="py-1.5">Gross Pay</td><td className="py-1.5 text-right font-mono">{fmt(payslipItem.grossPay)}</td></tr>
                </tbody>
              </table>

              <table className="w-full text-sm">
                <thead><tr className="border-b text-gray-500 text-xs"><th className="pb-1 text-left">Deductions</th><th className="pb-1 text-right">MYR</th></tr></thead>
                <tbody>
                  {payslipD.epf_employee ? <tr className="border-b"><td className="py-1.5">EPF (Employee 11%)</td><td className="py-1.5 text-right font-mono text-red-600">{fmt(payslipD.epf_employee)}</td></tr> : null}
                  {payslipD.socso_employee ? <tr className="border-b"><td className="py-1.5">SOCSO (0.5%)</td><td className="py-1.5 text-right font-mono text-red-600">{fmt(payslipD.socso_employee)}</td></tr> : null}
                  {payslipD.eis_employee ? <tr className="border-b"><td className="py-1.5">EIS (0.2%)</td><td className="py-1.5 text-right font-mono text-red-600">{fmt(payslipD.eis_employee)}</td></tr> : null}
                  {payslipD.pcb ? <tr className="border-b"><td className="py-1.5">PCB / Income Tax (MTD)</td><td className="py-1.5 text-right font-mono text-red-600">{fmt(payslipD.pcb)}</td></tr> : null}
                  <tr className="bg-gray-50 font-bold"><td className="py-1.5">Total Deductions</td><td className="py-1.5 text-right font-mono text-red-700">{totalDed.toFixed(2)}</td></tr>
                </tbody>
              </table>

              <table className="w-full text-sm">
                <thead><tr className="border-b text-gray-500 text-xs"><th className="pb-1 text-left">Employer Contributions</th><th className="pb-1 text-right">MYR</th></tr></thead>
                <tbody>
                  {payslipEc.epf_employer ? <tr className="border-b"><td className="py-1.5">EPF (Employer 13%)</td><td className="py-1.5 text-right font-mono text-blue-600">{fmt(payslipEc.epf_employer)}</td></tr> : null}
                  {payslipEc.socso_employer ? <tr className="border-b"><td className="py-1.5">SOCSO (Employer 1.75%)</td><td className="py-1.5 text-right font-mono text-blue-600">{fmt(payslipEc.socso_employer)}</td></tr> : null}
                  {payslipEc.eis_employer ? <tr className="border-b"><td className="py-1.5">EIS (Employer 0.2%)</td><td className="py-1.5 text-right font-mono text-blue-600">{fmt(payslipEc.eis_employer)}</td></tr> : null}
                </tbody>
              </table>

              <div className="bg-slate-900 text-white rounded-lg p-4 flex justify-between items-center">
                <span className="text-sm font-medium">NET PAY</span>
                <span className="text-2xl font-bold">MYR {fmt(payslipItem.netPay)}</span>
              </div>
            </div>
          </div>
        ) : selected ? (
          <>
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h2 className="text-lg font-bold text-gray-900">
                {new Date(selected.periodStart).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })}
                <span className={`ml-2 text-sm px-2 py-0.5 rounded-full font-normal ${STATUS_COLOR[selected.status]}`}>{selected.status}</span>
              </h2>
              <div className="flex gap-2 flex-wrap">
                {selected.status === 'draft' && (
                  <button onClick={() => runAction('approve')} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg">Approve Run</button>
                )}
                {selected.status === 'approved' && (
                  <>
                    <button onClick={downloadBankExport} className="px-3 py-1.5 bg-slate-700 text-white text-sm rounded-lg">↓ Bank Export CSV</button>
                    <button onClick={() => runAction('markPaid')} className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg">Mark as Paid</button>
                  </>
                )}
                {selected.status === 'paid' && (
                  <button onClick={() => runAction('lock')} className="px-3 py-1.5 bg-gray-500 text-white text-sm rounded-lg">Lock Run</button>
                )}
              </div>
            </div>

            {selected.items?.length > 0 ? (
              <div className="bg-white rounded-xl border overflow-hidden">
                <div className="grid grid-cols-5 bg-gray-50 border-b text-xs text-gray-500 px-4 py-2.5 font-medium">
                  <div className="col-span-2">Employee</div>
                  <div className="text-right">Gross Pay</div>
                  <div className="text-right">Deductions</div>
                  <div className="text-right">Net Pay</div>
                </div>
                {selected.items.map((item: any) => {
                  const d = (item.deductions ?? {}) as Record<string, number>
                  const totalD = Object.values(d).reduce((s, v) => s + Number(v), 0)
                  return (
                    <button key={item.id} onClick={() => openPayslip(item)}
                      className="w-full grid grid-cols-5 px-4 py-2.5 border-b hover:bg-indigo-50 text-left transition text-sm">
                      <div className="col-span-2">
                        <p className="font-medium">{item.employee?.fullName}</p>
                        <p className="text-xs text-gray-400">{item.employee?.empNumber}</p>
                      </div>
                      <div className="text-right text-gray-600 self-center">RM {fmt(item.grossPay)}</div>
                      <div className="text-right text-red-500 self-center">−RM {totalD.toFixed(2)}</div>
                      <div className="text-right font-bold text-green-700 self-center">RM {fmt(item.netPay)}</div>
                    </button>
                  )
                })}
                <div className="grid grid-cols-5 px-4 py-2.5 bg-gray-50 text-sm font-bold border-t">
                  <div className="col-span-2 text-gray-500">Totals ({selected.items.length} employees)</div>
                  <div className="text-right">RM {fmt(selected.totalGross)}</div>
                  <div className="text-right text-red-600">
                    −RM {selected.items.reduce((s: number, i: any) => {
                      const d = (i.deductions ?? {}) as Record<string, number>
                      return s + Object.values(d).reduce((x, v) => x + Number(v), 0)
                    }, 0).toFixed(2)}
                  </div>
                  <div className="text-right text-green-700">RM {fmt(selected.totalNet)}</div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400 text-sm">No payroll items — no active employees found for this brand.</div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Select a payroll run to view details</div>
        )}
      </div>
    </div>
  )
}
