'use client'
import { useState, useEffect } from 'react'
import { scmApi } from '@/lib/scm-api'

const TEMP_COLOR: Record<string, string> = {
  ambient: 'bg-gray-100 text-gray-700',
  chilled: 'bg-blue-100 text-blue-700',
  frozen: 'bg-indigo-100 text-indigo-700',
}

export default function IngredientsPage() {
  const [brandId, setBrandId] = useState('')
  const [ingredients, setIngredients] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', unit: '', category: '', storageTemp: 'ambient', reorderPoint: '', parLevel: '', shelfLifeDays: '' })
  const [msg, setMsg] = useState('')

  async function load() {
    if (!brandId) return
    setLoading(true)
    try { setIngredients(await scmApi.ingredients.list(brandId)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [brandId])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    try {
      await scmApi.ingredients.create({ ...form, brandId, reorderPoint: form.reorderPoint ? +form.reorderPoint : undefined, parLevel: form.parLevel ? +form.parLevel : undefined, shelfLifeDays: form.shelfLifeDays ? +form.shelfLifeDays : undefined })
      setMsg('Created'); setShowForm(false); setForm({ code: '', name: '', unit: '', category: '', storageTemp: 'ambient', reorderPoint: '', parLevel: '', shelfLifeDays: '' }); load()
    } catch (e: any) { setMsg(e.message) }
  }

  const filtered = ingredients.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()) || i.code.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Brand ID</label>
          <input value={brandId} onChange={(e) => setBrandId(e.target.value)} placeholder="brand-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name/code..." className="border rounded px-2 py-1 text-sm w-48" />
        <button onClick={load} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Load</button>
        <button onClick={() => setShowForm(!showForm)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">{showForm ? 'Cancel' : '+ Add Ingredient'}</button>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded p-4 grid grid-cols-3 gap-3">
          {(['code', 'name', 'unit', 'category'] as const).map((f) => (
            <div key={f}>
              <label className="text-xs text-gray-500 block capitalize">{f}</label>
              <input value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} required={['code', 'name', 'unit'].includes(f)} className="border rounded px-2 py-1 text-sm w-full" />
            </div>
          ))}
          <div>
            <label className="text-xs text-gray-500 block">Storage</label>
            <select value={form.storageTemp} onChange={(e) => setForm({ ...form, storageTemp: e.target.value })} className="border rounded px-2 py-1 text-sm w-full">
              <option value="ambient">Ambient</option>
              <option value="chilled">Chilled</option>
              <option value="frozen">Frozen</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block">Reorder Point</label>
            <input type="number" step="0.001" value={form.reorderPoint} onChange={(e) => setForm({ ...form, reorderPoint: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block">PAR Level</label>
            <input type="number" step="0.001" value={form.parLevel} onChange={(e) => setForm({ ...form, parLevel: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block">Shelf Life (days)</label>
            <input type="number" value={form.shelfLifeDays} onChange={(e) => setForm({ ...form, shelfLifeDays: e.target.value })} className="border rounded px-2 py-1 text-sm w-full" />
          </div>
          <div className="col-span-3 flex justify-end">
            <button type="submit" className="bg-green-600 text-white px-4 py-1 rounded text-sm">Create Ingredient</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500 text-xs">
              <th className="pb-1">Code</th>
              <th className="pb-1">Name</th>
              <th className="pb-1">Category</th>
              <th className="pb-1">Unit</th>
              <th className="pb-1">Storage</th>
              <th className="pb-1 text-right">Reorder Pt</th>
              <th className="pb-1 text-right">PAR</th>
              <th className="pb-1 text-right">Shelf Life</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((i) => (
              <tr key={i.id} className="border-b hover:bg-gray-50">
                <td className="py-2 font-mono text-xs">{i.code}</td>
                <td className="py-2 font-medium">{i.name}</td>
                <td className="py-2 text-gray-500">{i.category || '—'}</td>
                <td className="py-2">{i.unit}</td>
                <td className="py-2"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TEMP_COLOR[i.storageTemp] ?? ''}`}>{i.storageTemp}</span></td>
                <td className="py-2 text-right">{i.reorderPoint ?? '—'}</td>
                <td className="py-2 text-right">{i.parLevel ?? '—'}</td>
                <td className="py-2 text-right">{i.shelfLifeDays ? `${i.shelfLifeDays}d` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!loading && filtered.length === 0 && brandId && <div className="text-sm text-gray-400 text-center py-8">No ingredients found</div>}
    </div>
  )
}
