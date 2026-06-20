'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { hrApi } from '@/lib/hr-api'

export default function PublicHolidaysPage() {
  const router = useRouter()
  const [nationId, setNationId] = useState('')
  const [year, setYear] = useState(2026)
  const [holidays, setHolidays] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ date: '', name: '', isNational: true, stateCode: '' })

  useEffect(() => { if (!getAccessToken()) router.replace('/login' as any) }, [router])

  async function load() {
    if (!nationId) return
    const token = getAccessToken()!
    setLoading(true)
    try { setHolidays(await hrApi.publicHolidays.list(nationId, year, token)) } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [nationId, year])

  async function seedMY() {
    const token = getAccessToken()!
    try { const r = await hrApi.publicHolidays.seedMY(nationId, year, token); setMsg(`Seeded ${r.seeded} MY public holidays for ${r.year}`); load() } catch (e: any) { setMsg(e.message) }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const token = getAccessToken()!
    try {
      await hrApi.publicHolidays.create({ ...form, nationId }, token)
      setMsg('Holiday added'); setForm({ date: '', name: '', isNational: true, stateCode: '' }); load()
    } catch (e: any) { setMsg(e.message) }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="text-xs text-gray-500 block">Nation ID</label>
          <input value={nationId} onChange={(e) => setNationId(e.target.value)} placeholder="nation-uuid" className="border rounded px-2 py-1 text-sm w-64" />
        </div>
        <div>
          <label className="text-xs text-gray-500 block">Year</label>
          <input type="number" value={year} onChange={(e) => setYear(+e.target.value)} className="border rounded px-2 py-1 text-sm w-24" />
        </div>
        <button onClick={load} className="bg-indigo-600 text-white px-3 py-1 rounded text-sm">Load</button>
        <button onClick={seedMY} className="bg-amber-500 text-white px-3 py-1 rounded text-sm">Seed MY {year} Holidays</button>
      </div>

      {msg && <div className="text-sm text-blue-700 bg-blue-50 rounded p-2">{msg}</div>}

      <form onSubmit={handleCreate} className="bg-gray-50 rounded p-4 flex gap-3 items-end flex-wrap">
        <div><label className="text-xs text-gray-500 block">Date*</label><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required className="border rounded px-2 py-1 text-sm" /></div>
        <div className="flex-1 min-w-40"><label className="text-xs text-gray-500 block">Name*</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Holiday name" className="border rounded px-2 py-1 text-sm w-full" /></div>
        <div><label className="text-xs text-gray-500 block">State Code</label><input value={form.stateCode} onChange={(e) => setForm({ ...form, stateCode: e.target.value })} placeholder="e.g. KL" className="border rounded px-2 py-1 text-sm w-20" /></div>
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={form.isNational} onChange={(e) => setForm({ ...form, isNational: e.target.checked })} /> National</label>
        <button type="submit" className="bg-green-600 text-white px-3 py-1 rounded text-sm">Add Holiday</button>
      </form>

      {loading ? <div className="text-sm text-gray-500">Loading...</div> : (
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-gray-500 text-xs"><th className="pb-1">Date</th><th className="pb-1">Day</th><th className="pb-1">Holiday</th><th className="pb-1">Scope</th></tr></thead>
          <tbody>
            {holidays.map((h) => {
              const d = new Date(h.date)
              const isWeekend = d.getDay() === 0 || d.getDay() === 6
              return (
                <tr key={h.id} className={`border-b hover:bg-gray-50 ${isWeekend ? 'text-gray-400' : ''}`}>
                  <td className="py-2 font-mono text-xs">{d.toLocaleDateString('en-MY', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="py-2 text-gray-500">{d.toLocaleDateString('en-MY', { weekday: 'short' })}</td>
                  <td className="py-2 font-medium">{h.name}</td>
                  <td className="py-2">{h.isNational ? <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">National</span> : <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">State: {h.stateCode}</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {!loading && holidays.length === 0 && nationId && <div className="text-sm text-gray-400 text-center py-8">No holidays found. Use "Seed MY Holidays" to load {year} defaults.</div>}
    </div>
  )
}
