'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function PeriodsPage() {
  const router = useRouter()
  const [periods, setPeriods] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [brandId, setBrandId] = useState('')
  const [actionMsg, setActionMsg] = useState('')

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    if (!brandId) return
    setLoading(true); setError('')
    try { setPeriods(await financeApi.periods.list(brandId, getAccessToken()!)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function act(year: number, month: number, action: 'lock' | 'unlock') {
    const token = getAccessToken()!
    setActionMsg('')
    try {
      const fn = action === 'lock' ? financeApi.periods.lock : financeApi.periods.unlock
      await fn({ brandId, year, month }, token)
      setActionMsg(`${action === 'lock' ? 'Locked' : 'Unlocked'} ${MONTH_NAMES[month - 1]} ${year}`)
      await load()
    } catch (e: any) { setError(e.message) }
  }

  // Generate 12 months of current year if no data
  const displayPeriods = periods.length > 0 ? periods : (
    brandId ? Array.from({ length: 12 }, (_, i) => ({
      brandId, year: new Date().getFullYear(), month: i + 1, status: 'open',
    })) : []
  )

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Accounting Periods</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Brand ID</label>
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="brand UUID" value={brandId} onChange={(e) => setBrandId(e.target.value)} />
        </div>
        <button onClick={load} disabled={loading || !brandId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading...' : 'Load Periods'}
        </button>
        {actionMsg && <span className="text-sm text-green-600">{actionMsg}</span>}
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {displayPeriods.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {displayPeriods.map((p: any) => (
            <div key={`${p.year}-${p.month}`}
              className={['rounded-xl border p-4',
                p.status === 'locked' ? 'bg-gray-100 border-gray-300' : 'bg-white border-gray-200'].join(' ')}>
              <p className="text-sm font-semibold text-gray-900">{MONTH_NAMES[p.month - 1]}</p>
              <p className="text-xs text-gray-400 mb-2">{p.year}</p>
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mb-3 ${
                p.status === 'locked' ? 'bg-gray-200 text-gray-600' : 'bg-green-100 text-green-700'
              }`}>{p.status}</span>
              <div>
                {p.status === 'open' ? (
                  <button onClick={() => act(p.year, p.month, 'lock')}
                    className="w-full py-1 bg-slate-700 text-white text-xs rounded hover:bg-slate-600">
                    Lock
                  </button>
                ) : (
                  <button onClick={() => act(p.year, p.month, 'unlock')}
                    className="w-full py-1 bg-orange-500 text-white text-xs rounded hover:bg-orange-600">
                    Unlock
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {displayPeriods.length === 0 && !loading && !brandId && (
        <div className="text-center py-16 text-gray-400">Enter a Brand ID to manage periods</div>
      )}
    </div>
  )
}
