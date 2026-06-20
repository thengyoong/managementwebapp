'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { label: 'Cash', href: '/finance/cash' },
  { label: 'Journals', href: '/finance/journals' },
  { label: 'Accounts', href: '/finance/accounts' },
  { label: 'AP', href: '/finance/ap' },
  { label: 'AR', href: '/finance/ar' },
  { label: 'P&L', href: '/finance/reports/pnl' },
  { label: 'Budget', href: '/finance/reports/budget' },
  { label: 'Periods', href: '/finance/periods' },
]

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-slate-900 text-white px-6 py-3 flex items-center gap-6 shadow">
        <Link href="/dashboard" className="text-slate-400 hover:text-white text-sm">
          &larr; Dashboard
        </Link>
        <span className="text-slate-500">|</span>
        <span className="font-semibold text-sm">Finance</span>
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href as any}
            className={[
              'text-sm px-3 py-1.5 rounded-md transition',
              path.startsWith(n.href) ? 'bg-red-600 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-700',
            ].join(' ')}
          >
            {n.label}
          </Link>
        ))}
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  )
}
