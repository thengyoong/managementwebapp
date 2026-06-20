'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

const STATUS_COLOR: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-500',
  sent: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  overdue: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-400',
}

export default function ArPage() {
  const router = useRouter()
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [brandId, setBrandId] = useState('')
  const [status, setStatus] = useState('sent')
  const [agingData, setAgingData] = useState<any>(null)

  useEffect(() => { if (!getAccessToken()) router.replace('/login') }, [router])

  async function load() {
    if (!brandId) return
    const token = getAccessToken()!
    setLoading(true); setError('')
    try {
      const [data, aging] = await Promise.all([
        financeApi.ar.list(brandId, status, token),
        financeApi.ar.aging(brandId, token),
      ])
      setInvoices(data)
      setAgingData(aging)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function act(id: string, action: 'send' | 'pay') {
    const token = getAccessToken()!
    try {
      await (action === 'send' ? financeApi.ar.send(id, token) : financeApi.ar.pay(id, token))
      await load()
    } catch (e: any) { setError(e.message) }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Accounts Receivable</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Brand ID</label>
          <input className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="brand UUID" value={brandId} onChange={(e) => setBrandId(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Status</label>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={status} onChange={(e) => setStatus(e.target.value)}>
            {['draft', 'sent', 'paid', 'overdue', 'cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button onClick={load} disabled={loading || !brandId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Loading...' : 'Load'}
        </button>
      </div>

      {agingData && (
        <div className="grid grid-cols-5 gap-3 mb-6">
          {Object.entries(agingData.buckets).map(([bucket, total]) => (
            <div key={bucket} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
              <p className="text-xs text-gray-500 mb-1">{bucket === 'current' ? 'Not Due' : `${bucket} days`}</p>
              <p className="text-lg font-bold text-gray-900">RM {Number(total).toFixed(2)}</p>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {invoices.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Invoice #', 'Customer', 'Date', 'Due', 'Amount', 'Status', 'Actions'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{inv.invoiceNumber}</td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-sm">{inv.customerName}</p>
                    {inv.customerEmail && <p className="text-xs text-gray-400">{inv.customerEmail}</p>}
                  </td>
                  <td className="px-4 py-2.5 text-xs">{new Date(inv.invoiceDate).toLocaleDateString('en-MY')}</td>
                  <td className="px-4 py-2.5 text-xs">{new Date(inv.dueDate).toLocaleDateString('en-MY')}</td>
                  <td className="px-4 py-2.5 font-semibold">RM {Number(inv.totalAmount).toFixed(2)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[inv.status]}`}>{inv.status}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-2">
                      {inv.status === 'draft' && (
                        <button onClick={() => act(inv.id, 'send')} className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">Send</button>
                      )}
                      {['sent', 'overdue'].includes(inv.status) && (
                        <button onClick={() => act(inv.id, 'pay')} className="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700">Mark Paid</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {invoices.length === 0 && !loading && brandId && (
        <div className="text-center py-16 text-gray-400">No {status} AR invoices</div>
      )}
    </div>
  )
}
