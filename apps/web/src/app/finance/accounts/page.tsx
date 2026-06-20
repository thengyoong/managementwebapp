'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

const TYPE_COLOR: Record<string, string> = {
  asset: 'bg-blue-100 text-blue-700',
  liability: 'bg-orange-100 text-orange-700',
  equity: 'bg-purple-100 text-purple-700',
  revenue: 'bg-green-100 text-green-700',
  expense: 'bg-red-100 text-red-700',
}

export default function AccountsPage() {
  const router = useRouter()
  const [accounts, setAccounts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [brandId, setBrandId] = useState('')
  const [seeding, setSeeding] = useState(false)
  const [seedMsg, setSeedMsg] = useState('')

  useEffect(() => {
    const token = getAccessToken()
    if (!token) { router.replace('/login') }
  }, [router])

  async function load() {
    if (!brandId) return
    const token = getAccessToken()!
    setLoading(true)
    setError('')
    try {
      const data = await financeApi.accounts.list(brandId, token)
      setAccounts(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function seed() {
    if (!brandId) return
    const token = getAccessToken()!
    setSeeding(true)
    setSeedMsg('')
    try {
      const result = await financeApi.accounts.seed(brandId, token)
      setSeedMsg(result.message ?? `Seeded ${result.seeded} accounts`)
      if (result.seeded > 0) await load()
    } catch (e: any) {
      setSeedMsg(`Error: ${e.message}`)
    } finally {
      setSeeding(false)
    }
  }

  const grouped = accounts.reduce((acc, a) => {
    if (!acc[a.type]) acc[a.type] = []
    acc[a.type].push(a)
    return acc
  }, {} as Record<string, any[]>)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
        <span className="text-sm text-gray-500">{accounts.length} accounts</span>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Brand ID</label>
          <input
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="paste brand UUID"
            value={brandId}
            onChange={(e) => setBrandId(e.target.value)}
          />
        </div>
        <button
          onClick={load}
          disabled={loading || !brandId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Load'}
        </button>
        <button
          onClick={seed}
          disabled={seeding || !brandId}
          className="px-4 py-2 bg-slate-700 text-white text-sm rounded-lg hover:bg-slate-600 disabled:opacity-50"
        >
          {seeding ? 'Seeding...' : 'Seed MY Default Accounts'}
        </button>
        {seedMsg && <p className="text-sm text-green-600">{seedMsg}</p>}
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {Object.entries(grouped).map(([type, accs]) => (
        <div key={type} className="mb-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2 capitalize">{type}</h2>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Code', 'Name', 'Sub-type', 'Type'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(accs as any[]).map((a) => (
                  <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{a.code}</td>
                    <td className="px-4 py-2.5">{a.name}</td>
                    <td className="px-4 py-2.5 text-gray-500 text-xs">{a.subType ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLOR[a.type] ?? 'bg-gray-100 text-gray-600'}`}>
                        {a.type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {accounts.length === 0 && !loading && brandId && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg mb-2">No accounts found</p>
          <p className="text-sm">Click &ldquo;Seed MY Default Accounts&rdquo; to set up the standard Malaysian F&B chart of accounts.</p>
        </div>
      )}
    </div>
  )
}
