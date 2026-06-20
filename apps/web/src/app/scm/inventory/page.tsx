'use client'
import { useState, useEffect } from 'react'
import { scmApi } from '@/lib/scm-api'

type Tab = 'stock' | 'adjust' | 'count' | 'transactions'

export default function InventoryPage() {
  const [outletId, setOutletId] = useState('')
  const [tab, setTab] = useState<Tab>('stock')
  const [stock, setStock] = useState<any[]>([])
  const [txns, setTxns] = useState<any[]>([])
  const [lowOnly, setLowOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  const [adjForm, setAdjForm] = useState({ ingredientId: '', delta: '', type: 'adjustment', notes: '' })
  const [countRows, setCountRows] = useState<Array<{ ingredientId: string; actualQty: string }>>([{ ingredientId: '', actualQty: '' }])

  async function loadStock() {
    if (!outletId) return
    setLoading(true)
    try { setStock(await scmApi.inventory.stock(outletId, lowOnly)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  async function loadTxns() {
    if (!outletId) return
    setLoading(true)
    try { setTxns(await scmApi.inventory.transactions(outletId)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    if (tab === 'stock') loadStock()
    else if (tab === 'transactions') loadTxns()
  }, [outletId, tab, lowOnly])

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault()
    try {
      await scmApi.inventory.adjust({ outletId, ingredientId: adjForm.ingredientId, delta: +adjForm.delta, type: adjForm.type, notes: adjForm.notes })
      setMsg('Adjustment recorded'); setAdjForm({ ingredientId: '', delta: '', type: 'adjustment', notes: '' }); loadStock()
    } catch (e: any) { setMsg(e.message) }
  }

  async function handleCount(e: React.FormEvent) {
    e.preventDefault()
    try {
      const counts = countRows.filter((r) => r.ingredientId && r.actualQty).map((r) => ({ ingredientId: r.ingredientId, actualQty: +r.actualQty }))
      const results = await scmApi.inventory.count({ outletId, counts })
      setMsg(`Physical count complete — ${results.length} items processed`); loadStock()
    } catch (e: any) { setMsg(e.message) }
  }

  const TABS: { id: Tab; label: string }[] = [{ id: 'stock', label: 'Stock Levels' }, { id: 'adjust', label: 'Adjust' }, { id: 'count', label: 'Physical Count' }, { id: 'transactions', label: 'Transactions' }]

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Outlet ID</label>
          <input value={outletId} onChange={(e) => setOutletId(e.target.value)} placeholder="outlet-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`px-3 py-1 rounded text-sm font-medium ${tab === t.id ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{t.label}</button>
          ))}
        </div>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {tab === 'stock' && (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> Show low stock only</label>
          {loading ? <div className="text-sm text-gray-500">Loading...</div> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Ingredient</th><th className="pb-1">Code</th><th className="pb-1">Unit</th><th className="pb-1 text-right">On Hand</th><th className="pb-1 text-right">Reorder</th><th className="pb-1">Status</th></tr></thead>
              <tbody>
                {stock.map((s) => {
                  const onHand = Number(s.quantityOnHand)
                  const reorder = Number(s.ingredient.reorderPoint ?? 0)
                  const low = reorder > 0 && onHand <= reorder
                  return (
                    <tr key={s.id} className={`border-b hover:bg-gray-50 ${low ? 'bg-red-50' : ''}`}>
                      <td className="py-2 font-medium">{s.ingredient.name}</td>
                      <td className="py-2 font-mono text-xs">{s.ingredient.code}</td>
                      <td className="py-2 text-gray-500">{s.ingredient.unit}</td>
                      <td className={`py-2 text-right font-mono ${low ? 'text-red-600 font-bold' : ''}`}>{onHand.toFixed(3)}</td>
                      <td className="py-2 text-right text-gray-500">{reorder > 0 ? reorder.toFixed(3) : '—'}</td>
                      <td className="py-2">{low ? <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Low Stock</span> : <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">OK</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'adjust' && (
        <form onSubmit={handleAdjust} className="bg-gray-50 rounded p-4 space-y-3 max-w-md">
          <div>
            <label className="text-xs text-gray-500 block">Ingredient ID</label>
            <input value={adjForm.ingredientId} onChange={(e) => setAdjForm({ ...adjForm, ingredientId: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block">Quantity Delta (+ to add, - to remove)</label>
            <input type="number" step="0.001" value={adjForm.delta} onChange={(e) => setAdjForm({ ...adjForm, delta: e.target.value })} required className="border rounded px-2 py-1 text-sm w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block">Type</label>
            <select value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })} className="border rounded px-2 py-1 text-sm w-full">
              <option value="adjustment">Adjustment</option>
              <option value="grn">Goods Received (GRN)</option>
              <option value="waste">Waste</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block">Notes</label>
            <input value={adjForm.notes} onChange={(e) => setAdjForm({ ...adjForm, notes: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" />
          </div>
          <button type="submit" className="bg-indigo-600 text-white px-4 py-1 rounded text-sm">Record Adjustment</button>
        </form>
      )}

      {tab === 'count' && (
        <form onSubmit={handleCount} className="space-y-3">
          <p className="text-sm text-gray-600">Enter the physical counts for each ingredient. Variances will be automatically recorded as adjustments.</p>
          {countRows.map((row, i) => (
            <div key={i} className="flex gap-3">
              <input value={row.ingredientId} onChange={(e) => setCountRows(countRows.map((r, j) => j === i ? { ...r, ingredientId: e.target.value } : r))} placeholder="Ingredient ID" className="border rounded px-2 py-1 text-sm flex-1" />
              <input type="number" step="0.001" value={row.actualQty} onChange={(e) => setCountRows(countRows.map((r, j) => j === i ? { ...r, actualQty: e.target.value } : r))} placeholder="Actual Qty" className="border rounded px-2 py-1 text-sm w-32" />
            </div>
          ))}
          <div className="flex gap-3">
            <button type="button" onClick={() => setCountRows([...countRows, { ingredientId: '', actualQty: '' }])} className="text-sm text-indigo-600 underline">+ Add Row</button>
            <button type="submit" className="bg-indigo-600 text-white px-4 py-1 rounded text-sm">Submit Count</button>
          </div>
        </form>
      )}

      {tab === 'transactions' && (
        loading ? <div className="text-sm text-gray-500">Loading...</div> : (
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Date</th><th className="pb-1">Ingredient</th><th className="pb-1">Type</th><th className="pb-1 text-right">Qty</th><th className="pb-1">Notes</th></tr></thead>
            <tbody>
              {txns.map((t) => (
                <tr key={t.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 text-gray-500 text-xs">{new Date(t.createdAt).toLocaleString('en-MY')}</td>
                  <td className="py-2">{t.ingredient?.name}</td>
                  <td className="py-2"><span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{t.type}</span></td>
                  <td className={`py-2 text-right font-mono ${Number(t.quantity) < 0 ? 'text-red-600' : 'text-green-600'}`}>{Number(t.quantity) > 0 ? '+' : ''}{Number(t.quantity).toFixed(3)}</td>
                  <td className="py-2 text-gray-500 text-xs">{t.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
    </div>
  )
}
