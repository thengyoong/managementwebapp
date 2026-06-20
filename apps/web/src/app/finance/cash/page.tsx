'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { financeApi } from '@/lib/finance-api'

interface DailyReport {
  outletId: string
  date: string
  orderCount: number
  totalRevenue: number
  totalServiceCharge: number
  totalTax: number
  grandTotal: number
  byPaymentMethod: { cash: number; card: number; ewallet: number }
  orders: any[]
}

export default function CashPage() {
  const router = useRouter()
  const [report, setReport] = useState<DailyReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [outletId, setOutletId] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))

  useEffect(() => {
    const token = getAccessToken()
    if (!token) { router.replace('/login'); return }
  }, [router])

  async function load() {
    if (!outletId) return
    const token = getAccessToken()!
    setLoading(true)
    setError('')
    try {
      const data = await financeApi.cash.daily(outletId, date, token)
      setReport(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Daily Cash Report</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Outlet ID</label>
          <input
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 font-mono"
            placeholder="paste outlet UUID"
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Date</label>
          <input
            type="date"
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <button
          onClick={load}
          disabled={loading || !outletId}
          className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Load'}
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {report && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Orders', value: report.orderCount, prefix: '' },
              { label: 'Revenue', value: `RM ${report.totalRevenue.toFixed(2)}`, prefix: '' },
              { label: 'Tax (SST)', value: `RM ${report.totalTax.toFixed(2)}`, prefix: '' },
              { label: 'Grand Total', value: `RM ${report.grandTotal.toFixed(2)}`, prefix: '' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-xl font-bold text-gray-900 mt-1">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            {Object.entries(report.byPaymentMethod).map(([method, amount]) => (
              <div key={method} className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-xs text-gray-500 capitalize">{method}</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">RM {(amount as number).toFixed(2)}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Order #', 'Subtotal', 'Svc Charge', 'SST', 'Total', 'Method', 'Time'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.orders.map((o) => (
                  <tr key={o.orderId} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-mono text-xs">{o.orderNumber}</td>
                    <td className="px-4 py-2.5">RM {Number(o.subtotal).toFixed(2)}</td>
                    <td className="px-4 py-2.5">RM {Number(o.serviceCharge).toFixed(2)}</td>
                    <td className="px-4 py-2.5">RM {Number(o.taxAmount).toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-semibold">RM {Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-2.5 capitalize">{o.paymentMethod}</td>
                    <td className="px-4 py-2.5 text-gray-500 text-xs">{new Date(o.occurredAt).toLocaleTimeString()}</td>
                  </tr>
                ))}
                {report.orders.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No orders for this date</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
