'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import { listMenus, createMenu, activateMenu, setItemAvailability } from '@/lib/ops-api'

type MenuStatus = 'draft' | 'active' | 'archived'
type ItemStatus = 'available' | 'unavailable' | 'out_of_stock'

interface MenuItem {
  id: string
  name: string
  basePrice: number
  status: ItemStatus
  preparationMin: number
  modifierGroups: Array<{ id: string; name: string; options: Array<{ id: string; name: string; priceAdjustment: number }> }>
}

interface MenuCategory {
  id: string
  name: string
  items: MenuItem[]
}

interface Menu {
  id: string
  name: string
  status: MenuStatus
  outletId: string | null
  categories: MenuCategory[]
}

const STATUS_COLORS: Record<MenuStatus, string> = {
  draft: 'bg-yellow-100 text-yellow-800',
  active: 'bg-green-100 text-green-800',
  archived: 'bg-gray-100 text-gray-500',
}

const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  available: 'Available',
  unavailable: 'Off',
  out_of_stock: '86\'d',
}

const ITEM_STATUS_COLORS: Record<ItemStatus, string> = {
  available: 'bg-green-100 text-green-700',
  unavailable: 'bg-gray-100 text-gray-500',
  out_of_stock: 'bg-red-100 text-red-700',
}

export default function MenuPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [menus, setMenus] = useState<Menu[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [newMenuName, setNewMenuName] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const t = getAccessToken()
    if (!t) { router.replace('/login'); return }
    setToken(t)
    loadMenus(t)
  }, [router])

  async function loadMenus(t: string) {
    setLoading(true)
    try {
      const data = await listMenus(t)
      setMenus(data)
      if (data.length && !selectedMenu) setSelectedMenu(data[0])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!token || !newMenuName.trim()) return
    setCreating(true)
    try {
      const menu = await createMenu(token, { name: newMenuName.trim() })
      setMenus(prev => [menu, ...prev])
      setSelectedMenu(menu)
      setShowCreate(false)
      setNewMenuName('')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleActivate(menuId: string) {
    if (!token) return
    try {
      const updated = await activateMenu(token, menuId)
      setMenus(prev => prev.map(m => m.id === menuId ? { ...m, status: updated.status } : m))
      if (selectedMenu?.id === menuId) setSelectedMenu(prev => prev ? { ...prev, status: updated.status } : prev)
    } catch (e: any) {
      setError(e.message)
    }
  }

  async function toggleItemStatus(item: MenuItem) {
    if (!token) return
    const next: ItemStatus = item.status === 'available' ? 'out_of_stock' : 'available'
    try {
      await setItemAvailability(token, item.id, next)
      setMenus(prev => prev.map(menu => ({
        ...menu,
        categories: menu.categories.map(cat => ({
          ...cat,
          items: cat.items.map(i => i.id === item.id ? { ...i, status: next } : i),
        })),
      })))
      setSelectedMenu(prev => prev ? {
        ...prev,
        categories: prev.categories.map(cat => ({
          ...cat,
          items: cat.items.map(i => i.id === item.id ? { ...i, status: next } : i),
        })),
      } : prev)
    } catch (e: any) {
      setError(e.message)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-slate-400 hover:text-white text-sm">&larr; Dashboard</button>
          <span className="text-slate-600">|</span>
          <span className="font-semibold">Menu Management</span>
        </div>
        <button onClick={() => setShowCreate(true)} className="px-3 py-1.5 text-sm bg-red-600 hover:bg-red-500 rounded-lg transition">
          + New Menu
        </button>
      </nav>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
          <button onClick={() => setError('')} className="ml-2 font-bold">✕</button>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h2 className="text-lg font-semibold mb-4">Create New Menu</h2>
            <input
              autoFocus
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Menu name (e.g. Lunch Menu)"
              value={newMenuName}
              onChange={e => setNewMenuName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleCreate} disabled={creating || !newMenuName.trim()} className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-500 disabled:opacity-50">
                {creating ? 'Creating…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex h-[calc(100vh-64px)]">
        {/* Sidebar — menu list */}
        <aside className="w-64 bg-white border-r border-gray-200 overflow-y-auto">
          {loading ? (
            <div className="p-6 text-sm text-gray-400">Loading menus…</div>
          ) : menus.length === 0 ? (
            <div className="p-6 text-sm text-gray-400 text-center">
              <p className="mb-2">No menus yet</p>
              <button onClick={() => setShowCreate(true)} className="text-red-600 hover:underline">Create one</button>
            </div>
          ) : (
            <ul className="py-2">
              {menus.map(menu => (
                <li key={menu.id}>
                  <button
                    onClick={() => setSelectedMenu(menu)}
                    className={[
                      'w-full text-left px-4 py-3 text-sm transition',
                      selectedMenu?.id === menu.id ? 'bg-red-50 border-r-2 border-red-500' : 'hover:bg-gray-50',
                    ].join(' ')}
                  >
                    <p className="font-medium text-gray-900 truncate">{menu.name}</p>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[menu.status]}`}>
                      {menu.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Main — selected menu */}
        <main className="flex-1 overflow-y-auto p-6">
          {!selectedMenu ? (
            <div className="flex items-center justify-center h-full text-gray-400">Select a menu</div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-xl font-bold text-gray-900">{selectedMenu.name}</h1>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[selectedMenu.status]}`}>
                    {selectedMenu.status}
                  </span>
                </div>
                {selectedMenu.status === 'draft' && (
                  <button
                    onClick={() => handleActivate(selectedMenu.id)}
                    className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-500 transition"
                  >
                    Activate Menu
                  </button>
                )}
              </div>

              {selectedMenu.categories.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <p className="text-4xl mb-3">🍽️</p>
                  <p>No categories yet. Use the API or seed data to add items.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {selectedMenu.categories.map(cat => (
                    <div key={cat.id} className="bg-white rounded-xl border border-gray-100 shadow-sm">
                      <div className="px-5 py-4 border-b border-gray-100">
                        <h2 className="font-semibold text-gray-900">{cat.name}</h2>
                        <p className="text-xs text-gray-400 mt-0.5">{cat.items.length} item{cat.items.length !== 1 ? 's' : ''}</p>
                      </div>
                      <ul className="divide-y divide-gray-50">
                        {cat.items.map(item => (
                          <li key={item.id} className="px-5 py-4 flex items-center gap-4">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 text-sm">{item.name}</p>
                              {item.modifierGroups?.length > 0 && (
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {item.modifierGroups.map(mg => mg.name).join(' · ')}
                                </p>
                              )}
                            </div>
                            <span className="text-sm font-mono text-gray-700">
                              RM {Number(item.basePrice).toFixed(2)}
                            </span>
                            {item.preparationMin > 0 && (
                              <span className="text-xs text-gray-400">{item.preparationMin}m</span>
                            )}
                            <button
                              onClick={() => toggleItemStatus(item)}
                              className={`px-3 py-1 rounded-full text-xs font-medium transition ${ITEM_STATUS_COLORS[item.status]} hover:opacity-80`}
                            >
                              {ITEM_STATUS_LABELS[item.status]}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
