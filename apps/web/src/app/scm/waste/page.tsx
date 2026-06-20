'use client'
import { useState } from 'react'
import { scmApi } from '@/lib/scm-api'

export default function WastePage() {
  const [outletId, setOutletId] = useState('')
  const [form, setForm] = useState({ ingredientId: '', quantity: '', notes: '' })
  const [report, setReport] = useState<any>(null)
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10))
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10))
  const [msg, setMsg] = useState('')

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault()
    try {
      await scmApi.waste.record({ outletId, ingredientId: form.ingredientId, quantity: +form.quantity, notes: form.notes })
      setMsg('Waste recorded'); setForm({ ingredientId: '', quantity: '', notes: '' })
    } catch (e: any) { setMsg(e.message) }
  }

  async function loadReport() {
    if (!outletId) return
    try { setReport(await scmApi.waste.report(outletId, from, to)) } catch (e: any) { setMsg(e.message) }
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="text-xs text-gray-500 block">Outlet ID</label>
        <input value={outletId} onChange={(e) => setOutletId(e.target.value)} placeholder="outlet-uuid" className="border rounded px-2 py-1 text-sm w-64" />
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="font-semibold text-gray-700 mb-3">Record Waste</h2>
          <form onSubmit={handleRecord} className="bg-gray-50 rounded p-4 space-y-3">
            <div>
              <label className="text-xs text-gray-500 block">Ingredient ID</label>
              <input value={form.ingredientId} onChange={(e) => setForm({ ...form, ingredientId: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block">Quantity Wasted</label>
              <input type="number" step="0.001" min="0.001" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block">Reason / Notes</label>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Expired, dropped, overcooked..." className="border rounded px-2 py-1 text-sm w-full" />
            </div>
            <button type="submit" className="bg-red-600 text-white px-4 py-1 rounded text-sm">Record Waste</button>
          </form>
        </div>

        <div>
          <h2 className="font-semibold text-gray-700 mb-3">Waste Report</h2>
          <div className="flex gap-2 mb-3">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded px-2 py-1 text-sm" />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded px-2 py-1 text-sm" />
            <button onClick={loadReport} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Load</button>
          </div>
          {report && (
            <div className="space-y-3">
              <div className="bg-red-50 rounded p-3 text-sm">
                <span className="text-gray-600">Est. Cost of Waste: </span>
                <span className="font-bold text-red-700">RM {Number(report.totalCost).toFixed(2)}</span>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Ingredient</th><th className="pb-1 text-right">Total Wasted</th><th className="pb-1 text-right">Events</th><th className="pb-1 text-right">Est. Cost</th></tr></thead>
                <tbody>
                  {report.summary?.map((s: any) => (
                    <tr key={s.ingredientId} className="border-b hover:bg-gray-50">
                      <td className="py-2">{s.name} <span className="text-xs text-gray-400">({s.unit})</span></td>
                      <td className="py-2 text-right font-mono">{s.totalWasted.toFixed(3)}</td>
                      <td className="py-2 text-right text-gray-500">{s.events}</td>
                      <td className="py-2 text-right">RM {s.estimatedCost.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
