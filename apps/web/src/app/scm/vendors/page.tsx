'use client'
import { useState, useEffect } from 'react'
import { scmApi } from '@/lib/scm-api'

export default function VendorsPage() {
  const [nationId, setNationId] = useState('')
  const [vendors, setVendors] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', type: '', paymentTermsDays: '30', currencyCode: 'MYR', taxId: '' })
  const [msg, setMsg] = useState('')

  async function load() {
    if (!nationId) return
    setLoading(true)
    try { setVendors(await scmApi.vendors.list(nationId)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [nationId])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    try {
      await scmApi.vendors.create({ ...form, nationId, paymentTermsDays: +form.paymentTermsDays })
      setMsg('Vendor created'); setShowForm(false); setForm({ code: '', name: '', type: '', paymentTermsDays: '30', currencyCode: 'MYR', taxId: '' }); load()
    } catch (e: any) { setMsg(e.message) }
  }

  const filtered = vendors.filter((v) => v.name.toLowerCase().includes(search.toLowerCase()) || v.code.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Nation ID</label>
          <input value={nationId} onChange={(e) => setNationId(e.target.value)} placeholder="nation-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name/code..." className="border rounded px-2 py-1 text-sm w-48" />
        <button onClick={load} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Load</button>
        <button onClick={() => setShowForm(!showForm)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">{showForm ? 'Cancel' : '+ Add Vendor'}</button>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded p-4 grid grid-cols-3 gap-3">
          {([['code', 'Code*'], ['name', 'Name*'], ['type', 'Type'], ['taxId', 'Tax ID (SST/BRN)'], ['currencyCode', 'Currency'], ['paymentTermsDays', 'Payment Terms (days)']] as const).map(([f, label]) => (
            <div key={f}>
              <label className="text-xs text-gray-500 block">{label}</label>
              <input value={form[f as keyof typeof form]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} required={['code', 'name'].includes(f)} className="border rounded px-2 py-1 text-sm w-full" />
            </div>
          ))}
          <div className="col-span-3 flex justify-end">
            <button type="submit" className="bg-green-600 text-white px-4 py-1 rounded text-sm">Create Vendor</button>
          </div>
        </form>
      )}

      {loading ? <div className="text-sm text-gray-500">Loading...</div> : (
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Code</th><th className="pb-1">Name</th><th className="pb-1">Type</th><th className="pb-1">Currency</th><th className="pb-1 text-right">Payment Terms</th><th className="pb-1">Tax ID</th><th className="pb-1">Status</th></tr></thead>
          <tbody>
            {filtered.map((v) => (
              <tr key={v.id} className="border-b hover:bg-gray-50">
                <td className="py-2 font-mono text-xs">{v.code}</td>
                <td className="py-2 font-medium">{v.name}</td>
                <td className="py-2 text-gray-500">{v.type || '—'}</td>
                <td className="py-2">{v.currencyCode}</td>
                <td className="py-2 text-right">{v.paymentTermsDays}d</td>
                <td className="py-2 font-mono text-xs">{v.taxId || '—'}</td>
                <td className="py-2">{v.isActive ? <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Active</span> : <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Inactive</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!loading && filtered.length === 0 && nationId && <div className="text-sm text-gray-400 text-center py-8">No vendors found</div>}
    </div>
  )
}
