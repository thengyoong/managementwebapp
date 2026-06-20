'use client'
import { useState, useEffect } from 'react'
import { scmApi } from '@/lib/scm-api'

const STATUS_COLOR: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  submitted: 'bg-blue-100 text-blue-700',
  approved: 'bg-indigo-100 text-indigo-700',
  partially_received: 'bg-yellow-100 text-yellow-700',
  received: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function PurchaseOrdersPage() {
  const [outletId, setOutletId] = useState('')
  const [pos, setPos] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ vendorId: '', requiredBy: '', notes: '' })
  const [lines, setLines] = useState([{ ingredientId: '', quantity: '', unit: '', unitPrice: '' }])

  async function load() {
    if (!outletId) return
    setLoading(true)
    try { setPos(await scmApi.purchaseOrders.list(outletId)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  async function loadOne(id: string) {
    try { setSelected(await scmApi.purchaseOrders.get(id)) } catch (e: any) { setMsg(e.message) }
  }

  useEffect(() => { load() }, [outletId])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    try {
      const validLines = lines.filter((l) => l.ingredientId && l.quantity && l.unitPrice).map((l) => ({ ingredientId: l.ingredientId, quantity: +l.quantity, unit: l.unit, unitPrice: +l.unitPrice }))
      await scmApi.purchaseOrders.create({ outletId, ...form, lines: validLines })
      setMsg('PO created'); setShowForm(false); setForm({ vendorId: '', requiredBy: '', notes: '' }); setLines([{ ingredientId: '', quantity: '', unit: '', unitPrice: '' }]); load()
    } catch (e: any) { setMsg(e.message) }
  }

  async function action(id: string, act: string) {
    try {
      await scmApi.purchaseOrders[act as 'submit' | 'approve' | 'cancel'](id)
      setMsg(`PO ${act}d`); load(); if (selected?.id === id) loadOne(id)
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
        <button onClick={() => setShowForm(!showForm)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">{showForm ? 'Cancel' : '+ New PO'}</button>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded p-4 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs text-gray-500 block">Vendor ID*</label><input value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" /></div>
            <div><label className="text-xs text-gray-500 block">Required By</label><input type="date" value={form.requiredBy} onChange={(e) => setForm({ ...form, requiredBy: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" /></div>
            <div><label className="text-xs text-gray-500 block">Notes</label><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" /></div>
          </div>
          <p className="text-xs font-medium text-gray-600">Line Items</p>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-4 gap-2">
              <input value={l.ingredientId} onChange={(e) => setLines(lines.map((r, j) => j === i ? { ...r, ingredientId: e.target.value } : r))} placeholder="Ingredient ID" className="border rounded px-2 py-1 text-sm" />
              <input type="number" step="0.001" value={l.quantity} onChange={(e) => setLines(lines.map((r, j) => j === i ? { ...r, quantity: e.target.value } : r))} placeholder="Qty" className="border rounded px-2 py-1 text-sm" />
              <input value={l.unit} onChange={(e) => setLines(lines.map((r, j) => j === i ? { ...r, unit: e.target.value } : r))} placeholder="Unit" className="border rounded px-2 py-1 text-sm" />
              <input type="number" step="0.0001" value={l.unitPrice} onChange={(e) => setLines(lines.map((r, j) => j === i ? { ...r, unitPrice: e.target.value } : r))} placeholder="Unit Price" className="border rounded px-2 py-1 text-sm" />
            </div>
          ))}
          <div className="flex gap-3">
            <button type="button" onClick={() => setLines([...lines, { ingredientId: '', quantity: '', unit: '', unitPrice: '' }])} className="text-sm text-indigo-600 underline">+ Line</button>
            <button type="submit" className="bg-green-600 text-white px-4 py-1 rounded text-sm">Create PO</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-1 space-y-1 max-h-[65vh] overflow-y-auto">
          {loading ? <div className="text-sm text-gray-500">Loading...</div> : pos.map((po) => (
            <button key={po.id} onClick={() => loadOne(po.id)} className={`w-full text-left px-3 py-2 rounded text-sm ${selected?.id === po.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50'}`}>
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs font-medium">{po.poNumber}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[po.status] ?? ''}`}>{po.status}</span>
              </div>
              <div className="text-xs text-gray-500 mt-0.5">{po.vendor?.name} · {po.lines?.length} items · RM {Number(po.totalAmount ?? 0).toFixed(2)}</div>
            </button>
          ))}
        </div>

        <div className="col-span-2">
          {selected ? (
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-lg font-semibold font-mono">{selected.poNumber}</p>
                  <p className="text-sm text-gray-500">{selected.vendor?.name} · {selected.currencyCode}</p>
                  {selected.requiredBy && <p className="text-xs text-gray-400">Required by: {new Date(selected.requiredBy).toLocaleDateString('en-MY')}</p>}
                </div>
                <div className="flex gap-2">
                  {selected.status === 'draft' && <button onClick={() => action(selected.id, 'submit')} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Submit</button>}
                  {selected.status === 'submitted' && <button onClick={() => action(selected.id, 'approve')} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Approve</button>}
                  {['draft', 'submitted'].includes(selected.status) && <button onClick={() => action(selected.id, 'cancel')} className="bg-red-100 text-red-700 px-3 py-1 rounded text-sm">Cancel</button>}
                </div>
              </div>

              <table className="w-full text-sm">
                <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Ingredient</th><th className="pb-1 text-right">Ordered</th><th className="pb-1 text-right">Received</th><th className="pb-1">Unit</th><th className="pb-1 text-right">Unit Price</th><th className="pb-1 text-right">Line Total</th></tr></thead>
                <tbody>
                  {selected.lines?.map((l: any) => (
                    <tr key={l.id} className="border-b hover:bg-gray-50">
                      <td className="py-2">{l.ingredient?.name} <span className="text-xs text-gray-400">{l.ingredient?.code}</span></td>
                      <td className="py-2 text-right font-mono">{Number(l.quantity).toFixed(3)}</td>
                      <td className={`py-2 text-right font-mono ${Number(l.receivedQty) >= Number(l.quantity) ? 'text-green-600' : Number(l.receivedQty) > 0 ? 'text-yellow-600' : ''}`}>{Number(l.receivedQty).toFixed(3)}</td>
                      <td className="py-2 text-gray-500">{l.unit}</td>
                      <td className="py-2 text-right">RM {Number(l.unitPrice).toFixed(4)}</td>
                      <td className="py-2 text-right font-medium">RM {Number(l.lineTotal).toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="font-medium">
                    <td colSpan={5} className="py-2 text-right text-gray-600">Total</td>
                    <td className="py-2 text-right">RM {Number(selected.totalAmount ?? 0).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>

              {selected.grns?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">Linked GRNs</p>
                  <div className="space-y-1">
                    {selected.grns.map((g: any) => (
                      <div key={g.id} className="flex justify-between text-sm bg-gray-50 rounded px-3 py-1">
                        <span className="font-mono text-xs">{g.grnNumber}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${g.status === 'confirmed' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{g.status}</span>
                        <span className="text-xs text-gray-500">{new Date(g.receivedAt).toLocaleDateString('en-MY')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : <div className="text-sm text-gray-400 text-center py-12">Select a purchase order to view details</div>}
        </div>
      </div>
    </div>
  )
}
