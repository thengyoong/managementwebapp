'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { listPromotions, createPromotion, updatePromotion, deletePromotion } from '@/lib/ops-api'

const TYPE_LABEL: Record<string, string> = {
  happy_hour: 'Happy Hour', combo: 'Combo', item_discount: 'Item Discount',
  percentage_off: '% Off', fixed_off: 'Fixed Off', bundle: 'Bundle',
}
const STATUS_COLOR: Record<string, string> = {
  active: 'bg-green-100 text-green-700', inactive: 'bg-gray-100 text-gray-500',
  scheduled: 'bg-blue-100 text-blue-700', expired: 'bg-red-100 text-red-600',
}

const EMPTY_FORM = {
  name: '', description: '', type: 'percentage_off', discountType: 'percentage',
  discountValue: '', validFrom: new Date().toISOString().slice(0, 10), validUntil: '',
}

export default function PromotionsPage() {
  const router = useRouter()
  const [brandId, setBrandId] = useState('')
  const [promotions, setPromotions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<any>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

  async function load() {
    if (!brandId) return
    const token = getAccessToken()!
    setLoading(true); setError('')
    try { setPromotions(await listPromotions(token, brandId)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function save() {
    const token = getAccessToken()!
    setSaving(true)
    try {
      const payload = { ...form, brandId, discountValue: Number(form.discountValue) }
      if (editId) {
        const updated = await updatePromotion(token, editId, payload)
        setPromotions(ps => ps.map(p => p.id === editId ? updated : p))
      } else {
        const created = await createPromotion(token, payload)
        setPromotions(ps => [created, ...ps])
      }
      setShowForm(false); setForm(EMPTY_FORM); setEditId(null)
    } catch (e: any) { setError(e.message) }
    finally { setSaving(false) }
  }

  async function toggleStatus(p: any) {
    const token = getAccessToken()!
    const newStatus = p.status === 'active' ? 'inactive' : 'active'
    try {
      const updated = await updatePromotion(token, p.id, { status: newStatus })
      setPromotions(ps => ps.map(x => x.id === p.id ? updated : x))
    } catch (e: any) { setError(e.message) }
  }

  async function remove(id: string) {
    if (!confirm('Delete this promotion?')) return
    const token = getAccessToken()!
    try {
      await deletePromotion(token, id)
      setPromotions(ps => ps.filter(p => p.id !== id))
    } catch (e: any) { setError(e.message) }
  }

  function startEdit(p: any) {
    setForm({
      name: p.name, description: p.description ?? '', type: p.type,
      discountType: p.discountType, discountValue: String(p.discountValue),
      validFrom: p.validFrom?.slice(0, 10) ?? '', validUntil: p.validUntil?.slice(0, 10) ?? '',
    })
    setEditId(p.id)
    setShowForm(true)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Promotions Engine</h1>
        <button onClick={() => { setShowForm(true); setEditId(null); setForm(EMPTY_FORM) }}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700">
          + New Promotion
        </button>
      </div>

      {/* Brand filter */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-500 mb-1">Brand ID</label>
          <input value={brandId} onChange={e => setBrandId(e.target.value)}
            placeholder="Enter Brand ID to load promotions"
            className="border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <button onClick={load} disabled={loading || !brandId}
          className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm hover:bg-slate-800 disabled:opacity-50">
          {loading ? 'Loading…' : 'Load'}
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="font-semibold text-gray-800 mb-4">{editId ? 'Edit Promotion' : 'New Promotion'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Name', key: 'name', type: 'text' },
              { label: 'Description', key: 'description', type: 'text' },
              { label: 'Valid From', key: 'validFrom', type: 'date' },
              { label: 'Valid Until (optional)', key: 'validUntil', type: 'date' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{f.label}</label>
                <input type={f.type} value={form[f.key]} onChange={e => setForm((x: any) => ({ ...x, [f.key]: e.target.value }))}
                  className="border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
            ))}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
              <select value={form.type} onChange={e => setForm((x: any) => ({ ...x, type: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400">
                {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Discount Type</label>
              <select value={form.discountType} onChange={e => setForm((x: any) => ({ ...x, discountType: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (MYR)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Discount Value ({form.discountType === 'percentage' ? '%' : 'MYR'})
              </label>
              <input type="number" min="0" step="0.01" value={form.discountValue}
                onChange={e => setForm((x: any) => ({ ...x, discountValue: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={save} disabled={saving || !form.name || !form.discountValue}
              className="px-5 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">
              {saving ? 'Saving…' : editId ? 'Update' : 'Create'}
            </button>
            <button onClick={() => { setShowForm(false); setEditId(null); setForm(EMPTY_FORM) }}
              className="px-5 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Promotions list */}
      {promotions.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Name', 'Type', 'Discount', 'Valid From', 'Valid Until', 'Status', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {promotions.map(p => (
                <tr key={p.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{p.name}</td>
                  <td className="px-4 py-3 text-gray-600">{TYPE_LABEL[p.type] ?? p.type}</td>
                  <td className="px-4 py-3 font-medium">
                    {p.discountType === 'percentage' ? `${Number(p.discountValue).toFixed(1)}%` : `MYR ${Number(p.discountValue).toFixed(2)}`}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{p.validFrom?.slice(0, 10)}</td>
                  <td className="px-4 py-3 text-gray-500">{p.validUntil?.slice(0, 10) ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[p.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => toggleStatus(p)}
                        className="text-xs px-2 py-1 rounded border hover:bg-gray-100">
                        {p.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button onClick={() => startEdit(p)}
                        className="text-xs px-2 py-1 rounded border hover:bg-gray-100">Edit</button>
                      <button onClick={() => remove(p.id)}
                        className="text-xs px-2 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : brandId && !loading ? (
        <div className="text-center text-gray-400 mt-12 text-sm">No promotions found for this brand</div>
      ) : null}
    </div>
  )
}
