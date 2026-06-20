'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { getAccessToken } from '@/lib/auth'

type TicketStatus = 'pending' | 'in_prep' | 'ready'

interface KdsItem {
  id: string
  name: string
  quantity: number
  notes?: string
  modifiers: Array<{ name: string }>
  status: TicketStatus
}

interface KdsTicket {
  orderId: string
  orderNumber: string
  tableNumber?: string
  items: KdsItem[]
  receivedAt: Date
}

function KdsContent() {
  const router = useRouter()
  const [tickets, setTickets] = useState<KdsTicket[]>([])
  const [connected, setConnected] = useState(false)
  const [outletId, setOutletId] = useState('')
  const [outletInput, setOutletInput] = useState('')
  const socketRef = useRef<any>(null)

  useEffect(() => {
    const t = getAccessToken()
    if (!t) { router.replace('/login'); return }
  }, [router])

  function connect() {
    if (!outletId) return
    if (socketRef.current) socketRef.current.disconnect()

    import('socket.io-client').then(({ io }) => {
      const socket = io('http://localhost:3003/kds', {
        transports: ['websocket'],
        auth: { token: getAccessToken() },
      })

      socket.on('connect', () => {
        setConnected(true)
        socket.emit('join_outlet', { outletId })
      })

      socket.on('disconnect', () => setConnected(false))

      socket.on('order:new_item', (data: any) => {
        setTickets(prev => {
          const existing = prev.find(t => t.orderId === data.orderId)
          const newItem: KdsItem = {
            id: data.item.id,
            name: data.item.name,
            quantity: data.item.quantity,
            notes: data.item.notes,
            modifiers: data.item.modifiers ?? [],
            status: 'pending',
          }
          if (existing) {
            return prev.map(t => t.orderId === data.orderId
              ? { ...t, items: [...t.items, newItem] }
              : t)
          }
          return [...prev, {
            orderId: data.orderId,
            orderNumber: data.orderNumber,
            tableNumber: data.tableNumber,
            items: [newItem],
            receivedAt: new Date(),
          }]
        })
      })

      socket.on('order:item_voided', (data: any) => {
        setTickets(prev => prev.map(t => t.orderId === data.orderId
          ? { ...t, items: t.items.filter(i => i.id !== data.itemId) }
          : t).filter(t => t.items.length > 0))
      })

      socket.on('order:status_changed', (data: any) => {
        if (data.status === 'closed' || data.status === 'voided') {
          setTickets(prev => prev.filter(t => t.orderId !== data.orderId))
        }
      })

      socketRef.current = socket
    })
  }

  useEffect(() => {
    return () => { socketRef.current?.disconnect() }
  }, [])

  function bumpItem(orderId: string, itemId: string) {
    setTickets(prev => prev.map(t => {
      if (t.orderId !== orderId) return t
      const updatedItems = t.items.map(i => {
        if (i.id !== itemId) return i
        const next: TicketStatus = i.status === 'pending' ? 'in_prep' : 'ready'
        return { ...i, status: next }
      })
      return { ...t, items: updatedItems }
    }).filter(t => t.items.some(i => i.status !== 'ready')))
  }

  const ITEM_STATUS_COLORS: Record<TicketStatus, string> = {
    pending: 'bg-red-500',
    in_prep: 'bg-orange-400',
    ready: 'bg-green-500',
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <nav className="bg-gray-950 px-6 py-3 flex items-center justify-between border-b border-gray-800">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-gray-400 hover:text-white text-sm">&larr;</button>
          <span className="font-bold text-lg">KDS</span>
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-500'}`} />
          <span className="text-xs text-gray-400">{connected ? 'Live' : 'Disconnected'}</span>
        </div>
        <div className="flex gap-2 items-center">
          <input
            className="bg-gray-800 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-600 w-72 placeholder-gray-500"
            placeholder="Outlet ID"
            value={outletInput}
            onChange={e => setOutletInput(e.target.value)}
          />
          <button
            onClick={() => { setOutletId(outletInput); setTimeout(connect, 0) }}
            className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded-lg"
          >
            Connect
          </button>
        </div>
      </nav>

      {tickets.length === 0 ? (
        <div className="flex items-center justify-center h-[calc(100vh-56px)] text-gray-600">
          <div className="text-center">
            <p className="text-6xl mb-4">🍳</p>
            <p className="text-lg">{connected ? 'Waiting for orders…' : 'Enter outlet ID and connect'}</p>
          </div>
        </div>
      ) : (
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-min">
          {tickets.map(ticket => (
            <div key={ticket.orderId} className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700">
              <div className="bg-gray-700 px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold font-mono">{ticket.orderNumber}</p>
                  {ticket.tableNumber && <p className="text-xs text-gray-400">Table {ticket.tableNumber}</p>}
                </div>
                <p className="text-xs text-gray-400">
                  {Math.floor((Date.now() - new Date(ticket.receivedAt).getTime()) / 60000)}m ago
                </p>
              </div>
              <ul className="divide-y divide-gray-700">
                {ticket.items.map(item => (
                  <li key={item.id} className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-3 h-3 rounded-full mt-0.5 flex-shrink-0 cursor-pointer ${ITEM_STATUS_COLORS[item.status]}`}
                        onClick={() => bumpItem(ticket.orderId, item.id)}
                        title="Tap to bump status"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.quantity}× {item.name}</p>
                        {item.modifiers.length > 0 && (
                          <p className="text-xs text-gray-400 mt-0.5">{item.modifiers.map(m => m.name).join(', ')}</p>
                        )}
                        {item.notes && <p className="text-xs text-yellow-400 mt-0.5 italic">{item.notes}</p>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default dynamic(() => Promise.resolve(KdsContent), { ssr: false })
