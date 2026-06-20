'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken, getUser, clearSession } from '@/lib/auth'

interface User {
  id: string
  email: string
  displayName: string
  nationId: string | null
  roles: string[]
  permissions: string[]
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const token = getAccessToken()
    if (!token) {
      router.replace('/login')
      return
    }
    setUser(getUser<User>())
  }, [router])

  function handleLogout() {
    clearSession()
    router.replace('/login')
  }

  if (!user) return null

  const moduleCards = [
    { label: 'Nations', count: null, icon: '🌏', ready: true, href: '/dashboard/nations' },
    { label: 'Brands', count: null, icon: '🏷️', ready: true, href: '/dashboard/brands' },
    { label: 'Regions', count: null, icon: '📍', ready: true, href: '/dashboard/regions' },
    { label: 'Outlets', count: null, icon: '🏪', ready: true, href: '/dashboard/outlets' },
    { label: 'Stations', count: null, icon: '🖥️', ready: true, href: '/dashboard/stations' },
    { label: 'Orders', count: null, icon: '🧾', ready: true, href: '/orders' },
    { label: 'Floor Plan', count: null, icon: '🪑', ready: true, href: '/tables' },
    { label: 'Menu', count: null, icon: '🍽️', ready: true, href: '/menu' },
    { label: 'KDS', count: null, icon: '📺', ready: true, href: '/kds' },
    { label: 'Reservations', count: null, icon: '📅', ready: true, href: '/reservations' },
    { label: 'HR & Payroll', count: null, icon: '👥', ready: true, href: '/hr/employees' },
    { label: 'Finance', count: null, icon: '💰', ready: true, href: '/finance/cash' },
    { label: 'Supply Chain', count: null, icon: '🏭', ready: true, href: '/scm/ingredients' },
    { label: 'CRM & Marketing', count: null, icon: '📣', ready: false, href: '#' },
    { label: 'Analytics', count: null, icon: '📊', ready: false, href: '#' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Nav */}
      <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center font-bold text-sm">F</div>
          <span className="font-semibold">FnB Management</span>
          <span className="text-slate-400 text-sm ml-2">Module 8 — Inventory &amp; Recipes</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium">{user.displayName}</p>
            <p className="text-xs text-slate-400">{user.roles.join(', ')}</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 rounded-lg transition"
          >
            Sign out
          </button>
        </div>
      </nav>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user.displayName.split(' ')[0]}</h1>
          <p className="text-gray-500 mt-1">
            {user.permissions.length} permissions across {user.roles.length} role{user.roles.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Permission summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Roles assigned</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{user.roles.length}</p>
            <p className="text-xs text-gray-400 mt-1">{user.roles.join(' · ')}</p>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Permissions</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{user.permissions.length}</p>
            <p className="text-xs text-gray-400 mt-1">Across all resources</p>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Nation</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">MY</p>
            <p className="text-xs text-gray-400 mt-1">Malaysia pilot</p>
          </div>
        </div>

        {/* Module grid */}
        <h2 className="text-lg font-semibold text-gray-900 mb-4">System Modules</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {moduleCards.map(m => (
            <a
              key={m.label}
              href={m.ready ? m.href : undefined}
              className={[
                'bg-white rounded-xl p-5 border shadow-sm transition group',
                m.ready
                  ? 'border-gray-100 hover:border-red-200 hover:shadow-md cursor-pointer'
                  : 'border-dashed border-gray-200 opacity-60 cursor-not-allowed',
              ].join(' ')}
            >
              <div className="text-2xl mb-3">{m.icon}</div>
              <p className="font-medium text-gray-900 text-sm">{m.label}</p>
              {m.ready ? (
                <p className="text-xs text-green-600 mt-1 font-medium">Live</p>
              ) : (
                <p className="text-xs text-gray-400 mt-1">Coming soon</p>
              )}
            </a>
          ))}
        </div>

        {/* IAM token info */}
        <div className="mt-10 bg-slate-800 text-slate-300 rounded-xl p-6 font-mono text-xs">
          <p className="text-slate-400 mb-3 font-sans text-sm font-medium">JWT payload (decoded)</p>
          <pre className="whitespace-pre-wrap break-all">{JSON.stringify(
            { email: user.email, nationId: user.nationId, roles: user.roles, permissions: user.permissions.slice(0, 8).concat(user.permissions.length > 8 ? [`...+${user.permissions.length - 8} more`] : []) },
            null, 2,
          )}</pre>
        </div>
      </main>
    </div>
  )
}
