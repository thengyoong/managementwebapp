'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { hrApi } from '@/lib/hr-api'

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  on_leave: 'bg-yellow-100 text-yellow-700',
  suspended: 'bg-orange-100 text-orange-700',
  terminated: 'bg-gray-100 text-gray-500',
}

const TYPE_LABEL: Record<string, string> = {
  full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', intern: 'Intern',
}

export default function EmployeesPage() {
  const router = useRouter()
  const [employees, setEmployees] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nationId, setNationId] = useState('')
  const [outletId, setOutletId] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    const token = getAccessToken()!
    setLoading(true); setError('')
    try {
      const params: Record<string, string> = {}
      if (nationId) params.nationId = nationId
      if (outletId) params.outletId = outletId
      const data = await hrApi.employees.list(params, token)
      setEmployees(data)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const filtered = employees.filter((e) =>
    !search || e.fullName.toLowerCase().includes(search.toLowerCase()) || e.empNumber.includes(search)
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
        <span className="text-sm text-gray-500">{filtered.length} records</span>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Nation ID</label>
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 font-mono"
            placeholder="nation UUID" value={nationId} onChange={(e) => setNationId(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Outlet ID (optional)</label>
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 font-mono"
            placeholder="outlet UUID" value={outletId} onChange={(e) => setOutletId(e.target.value)} />
        </div>
        <button onClick={load} disabled={loading || !nationId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading...' : 'Load'}
        </button>
        {employees.length > 0 && (
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-48"
            placeholder="Search name / emp#" value={search} onChange={(e) => setSearch(e.target.value)} />
        )}
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {filtered.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Emp #', 'Name', 'Department', 'Position', 'Type', 'Outlet', 'Status'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {filtered.map((emp) => (
                <tr key={emp.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{emp.empNumber}</td>
                  <td className="px-4 py-2.5 font-medium">{emp.fullName}</td>
                  <td className="px-4 py-2.5 text-gray-600">{emp.department?.name ?? '—'}</td>
                  <td className="px-4 py-2.5 text-gray-600">{emp.position?.title ?? '—'}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{TYPE_LABEL[emp.employmentType] ?? emp.employmentType}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{emp.outlet?.code ?? '—'}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[emp.status] ?? 'bg-gray-100'}`}>
                      {emp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {employees.length === 0 && !loading && nationId && (
        <div className="text-center py-16 text-gray-400">No employees found</div>
      )}
    </div>
  )
}
