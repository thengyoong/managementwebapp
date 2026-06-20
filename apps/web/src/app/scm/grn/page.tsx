'use client'
import { useState, useEffect } from 'react'
import { scmApi } from '@/lib/scm-api'

export default function GRNPage() {
  const [outletId, setOutletId] = useState('')
  const [grns, setGrns] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [matchResult, setMatchResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ poId: '', deliveryNote: '', notes: '' })
  const [grnLines, setGrnLines] = useState([{ ingredientId: '', poLineId: '', receivedQty: '', unitCost: '', batchNumber: '', expiryDate: '', isAccepted: true }])

  async function load() {
    if (!outletId) return
    setLoading(true)
    try { setGrns(await scmApi.grn.list(outletId)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  async function loadOne(id: string) {
    try { const g = await scmApi.grn.get(id); setSelected(g); setMatchResult(null) } catch (e: any) { setMsg(e.message) }
  }

  async function runMatch(id: string) {
    try { setMatchResult(await scmApi.grn.match(id)) } catch (e: any) { setMsg(e.message) }
  }

  useEffect(() => { load() }, [outletId])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    try {
      const lines = grnLines.filter((l) => l.ingredientId && l.receivedQty && l.unitCost).map((l) => ({
        ingredientId: l.ingredientId,
        poLineId: l.poLineId || undefined,
        receivedQty: +l.receivedQty,
        unitCost: +l.unitCost,
        batchNumber: l.batchNumber || undefined,
        expiryDate: l.expiryDate || undefined,
        isAccepted: l.isAccepted,
      }))
      await scmApi.grn.create({ outletId, ...form, lines })
      setMsg('GRN created'); setShowForm(false); setForm({ poId: '', deliveryNote: '', notes: '' }); setGrnLines([{ ingredientId: '', poLineId: '', receivedQty: '', unitCost: '', batchNumber: '', expiryDate: '', isAccepted: true }]); load()
    } catch (e: any) { setMsg(e.message) }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Outlet ID</label>
          <input value={outletId} onChange={(e) => setOutletId(e.target.value)} placeholder="outlet-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <button onClick={load} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Load</button>
        <button onClick={() => setShowForm(!showForm)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">{showForm ? 'Cancel' : '+ Receive Goods'}</button>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded p-4 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs text-gray-500 block">PO ID*</label><input value={form.poId} onChange={(e) => setForm({ ...form, poId: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" /></div>
            <div><label className="text-xs text-gray-500 block">Delivery Note</label><input value={form.deliveryNote} onChange={(e) => setForm({ ...form, deliveryNote: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" /></div>
            <div><label className="text-xs text-gray-500 block">Notes</label><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" /></div>
          </div>
          <p className="text-xs font-medium text-gray-600">Items Received</p>
          <div className="overflow-x-auto">
            {grnLines.map((l, i) => (
              <div key={i} className="grid grid-cols-7 gap-2 mb-2">
                <input value={l.ingredientId} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, ingredientId: e.target.value } : r))} placeholder="Ingredient ID" className="border rounded px-2 py-1 text-xs" />
                <input value={l.poLineId} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, poLineId: e.target.value } : r))} placeholder="PO Line ID" className="border rounded px-2 py-1 text-xs" />
                <input type="number" step="0.001" value={l.receivedQty} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, receivedQty: e.target.value } : r))} placeholder="Qty" className="border rounded px-2 py-1 text-xs" />
                <input type="number" step="0.0001" value={l.unitCost} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, unitCost: e.target.value } : r))} placeholder="Unit Cost" className="border rounded px-2 py-1 text-xs" />
                <input value={l.batchNumber} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, batchNumber: e.target.value } : r))} placeholder="Batch#" className="border rounded px-2 py-1 text-xs" />
                <input type="date" value={l.expiryDate} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, expiryDate: e.target.value } : r))} className="border rounded px-2 py-1 text-xs" />
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={l.isAccepted} onChange={(e) => setGrnLines(grnLines.map((r, j) => j === i ? { ...r, isAccepted: e.target.checked } : r))} /> Accept</label>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setGrnLines([...grnLines, { ingredientId: '', poLineId: '', receivedQty: '', unitCost: '', batchNumber: '', expiryDate: '', isAccepted: true }])} className="text-sm text-indigo-600 underline">+ Line</button>
            <button type="submit" className="bg-green-600 text-white px-4 py-1 rounded text-sm">Create GRN</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-1 space-y-1 max-h-[65vh] overflow-y-auto">
          {loading ? <div className="text-sm text-gray-500">Loading...</div> : grns.map((g) => (
            <button key={g.id} onClick={() => loadOne(g.id)} className={`w-full text-left px-3 py-2 rounded text-sm ${selected?.id === g.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50'}`}>
              <div className="flex justify-between">
                <span className="font-mono text-xs font-medium">{g.grnNumber}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${g.status === 'confirmed' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{g.status}</span>
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{g.po?.vendor?.name} · PO {g.po?.poNumber} · {g.lines?.length} items</div>
            </button>
          ))}
        </div>

        <div className="col-span-2">
          {selected ? (
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-lg font-semibold font-mono">{selected.grnNumber}</p>
                  <p className="text-sm text-gray-500">PO: {selected.po?.poNumber} · Vendor: {selected.po?.vendor?.name}</p>
                  <p className="text-xs text-gray-400">Received: {new Date(selected.receivedAt).toLocaleString('en-MY')}</p>
                  {selected.deliveryNote && <p className="text-xs text-gray-400">DO: {selected.deliveryNote}</p>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => runMatch(selected.id)} className="bg-amber-500 text-white px-3 py-1 rounded text-sm">3-Way Match</button>
                  {selected.status === 'draft' && <button onClick={async () => { await scmApi.grn.confirm(selected.id); loadOne(selected.id); load() }} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Confirm</button>}
                </div>
              </div>

              {matchResult && (
                <div className={`rounded p-3 text-sm space-y-1 ${matchResult.matched ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                  <p className={`font-medium ${matchResult.matched ? 'text-green-700' : 'text-red-700'}`}>{matchResult.matched ? '✓ 3-Way Match Passed' : '✗ 3-Way Match Failed'}</p>
                  {matchResult.issues?.map((issue: string, i: number) => <p key={i} className="text-xs text-red-600">{issue}</p>)}
                </div>
              )}

              <table className="w-full text-sm">
                <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Ingredient</th><th className="pb-1 text-right">Received</th><th className="pb-1 text-right">Unit Cost</th><th className="pb-1">Batch</th><th className="pb-1">Expiry</th><th className="pb-1">Status</th></tr></thead>
                <tbody>
                  {selected.lines?.map((l: any) => (
                    <tr key={l.id} className={`border-b hover:bg-gray-50 ${!l.isAccepted ? 'bg-red-50' : ''}`}>
                      <td className="py-2">{l.ingredient?.name} <span className="text-xs text-gray-400">{l.ingredient?.code}</span></td>
                      <td className="py-2 text-right font-mono">{Number(l.receivedQty).toFixed(3)} {l.ingredient?.unit}</td>
                      <td className="py-2 text-right">RM {Number(l.unitCost).toFixed(4)}</td>
                      <td className="py-2 font-mono text-xs">{l.batchNumber || '—'}</td>
                      <td className="py-2 text-xs text-gray-500">{l.expiryDate ? new Date(l.expiryDate).toLocaleDateString('en-MY') : '—'}</td>
                      <td className="py-2">{l.isAccepted ? <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Accepted</span> : <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Rejected</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="text-sm text-gray-400 text-center py-12">Select a GRN to view details</div>}
        </div>
      </div>
    </div>
  )
}
