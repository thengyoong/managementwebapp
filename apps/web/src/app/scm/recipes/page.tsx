'use client'
import { useState, useEffect } from 'react'
import { scmApi } from '@/lib/scm-api'

export default function RecipesPage() {
  const [brandId, setBrandId] = useState('')
  const [recipes, setRecipes] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [selected, setSelected] = useState<any>(null)
  const [costData, setCostData] = useState<any>(null)
  const [outletId, setOutletId] = useState('')
  const [showEditor, setShowEditor] = useState(false)
  const [editorMenuItemId, setEditorMenuItemId] = useState('')
  const [lines, setLines] = useState<Array<{ ingredientId: string; quantity: string; unit: string; isOptional: boolean }>>([{ ingredientId: '', quantity: '', unit: '', isOptional: false }])

  async function load() {
    if (!brandId) return
    setLoading(true)
    try { setRecipes(await scmApi.recipes.list(brandId)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [brandId])

  async function calcCost() {
    if (!selected || !outletId) return
    try { setCostData(await scmApi.recipes.cost(selected.menuItemId, outletId)) } catch (e: any) { setMsg(e.message) }
  }

  async function handleSaveRecipe(e: React.FormEvent) {
    e.preventDefault()
    try {
      await scmApi.recipes.upsert(editorMenuItemId, { lines: lines.filter((l) => l.ingredientId && l.quantity).map((l) => ({ ingredientId: l.ingredientId, quantity: +l.quantity, unit: l.unit, isOptional: l.isOptional })) })
      setMsg('Recipe saved'); setShowEditor(false); load()
    } catch (e: any) { setMsg(e.message) }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Brand ID</label>
          <input value={brandId} onChange={(e) => setBrandId(e.target.value)} placeholder="brand-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <button onClick={load} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Load</button>
        <button onClick={() => setShowEditor(!showEditor)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">{showEditor ? 'Cancel' : '+ New/Edit Recipe'}</button>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {showEditor && (
        <form onSubmit={handleSaveRecipe} className="bg-gray-50 rounded p-4 space-y-3">
          <div>
            <label className="text-xs text-gray-500 block">Menu Item ID</label>
            <input value={editorMenuItemId} onChange={(e) => setEditorMenuItemId(e.target.value)} required className="border rounded px-2 py-1 text-sm w-64" />
          </div>
          <p className="text-xs text-gray-500 font-medium">Ingredients</p>
          {lines.map((line, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input value={line.ingredientId} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, ingredientId: e.target.value } : l))} placeholder="Ingredient ID" className="border rounded px-2 py-1 text-sm flex-1" />
              <input type="number" step="0.0001" value={line.quantity} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, quantity: e.target.value } : l))} placeholder="Qty" className="border rounded px-2 py-1 text-sm w-24" />
              <input value={line.unit} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, unit: e.target.value } : l))} placeholder="Unit" className="border rounded px-2 py-1 text-sm w-20" />
              <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={line.isOptional} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, isOptional: e.target.checked } : l))} /> Opt</label>
            </div>
          ))}
          <div className="flex gap-3">
            <button type="button" onClick={() => setLines([...lines, { ingredientId: '', quantity: '', unit: '', isOptional: false }])} className="text-sm text-indigo-600 underline">+ Line</button>
            <button type="submit" className="bg-green-600 text-white px-4 py-1 rounded text-sm">Save Recipe</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-1 space-y-1 max-h-[60vh] overflow-y-auto">
          {loading ? <div className="text-sm text-gray-500">Loading...</div> : recipes.map((r) => (
            <button key={r.id} onClick={() => { setSelected(r); setCostData(null) }} className={`w-full text-left px-3 py-2 rounded text-sm ${selected?.id === r.id ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-gray-50'}`}>
              <div className="font-medium">{r.menuItem?.name}</div>
              <div className="text-xs text-gray-500">{r.menuItem?.sku} · {r.ingredients?.length} ingredients · v{r.version}</div>
            </button>
          ))}
        </div>

        <div className="col-span-2">
          {selected ? (
            <div className="space-y-4">
              <div className="flex gap-2 items-end">
                <div>
                  <p className="text-lg font-semibold">{selected.menuItem?.name}</p>
                  <p className="text-xs text-gray-500">Yield: {Number(selected.yieldQuantity)} {selected.yieldUnit} · Version {selected.version}</p>
                </div>
                <div className="ml-auto flex gap-2 items-end">
                  <input value={outletId} onChange={(e) => setOutletId(e.target.value)} placeholder="Outlet ID for costing" className="border rounded px-2 py-1 text-sm w-52" />
                  <button onClick={calcCost} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Calc Cost</button>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Ingredient</th><th className="pb-1">Code</th><th className="pb-1 text-right">Qty</th><th className="pb-1">Unit</th><th className="pb-1">Optional</th></tr></thead>
                <tbody>
                  {selected.ingredients?.map((line: any) => (
                    <tr key={line.id} className="border-b hover:bg-gray-50">
                      <td className="py-2">{line.ingredient?.name}</td>
                      <td className="py-2 font-mono text-xs">{line.ingredient?.code}</td>
                      <td className="py-2 text-right font-mono">{Number(line.quantity).toFixed(4)}</td>
                      <td className="py-2">{line.unit}</td>
                      <td className="py-2">{line.isOptional ? <span className="text-xs text-gray-400">optional</span> : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {costData && (
                <div className="bg-amber-50 rounded p-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Total Food Cost</span>
                    <span className="font-bold">RM {costData.totalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Selling Price</span>
                    <span>RM {Number(costData.sellingPrice).toFixed(2)}</span>
                  </div>
                  {costData.foodCostPct !== null && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Food Cost %</span>
                      <span className={`font-bold ${costData.foodCostPct > 35 ? 'text-red-600' : 'text-green-600'}`}>{costData.foodCostPct.toFixed(1)}%</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-gray-400 text-center py-12">Select a recipe to view details</div>
          )}
        </div>
      </div>
    </div>
  )
}
