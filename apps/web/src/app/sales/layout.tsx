'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { label: 'Revenue', href: '/sales/revenue' },
  { label: 'Void Analytics', href: '/sales/voids' },
  { label: 'Promotions', href: '/sales/promotions' },
  { label: 'Targets', href: '/sales/targets' },
]

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-slate-900 text-white px-6 py-3 flex items-center gap-6 shadow">
        <Link href="/dashboard" className="text-slate-400 hover:text-white text-sm">&larr; Dashboard</Link>
        <span className="text-slate-500">|</span>
        <span className="font-semibold text-sm">Sales & Analytics</span>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href as any}
            className={['text-sm px-3 py-1.5 rounded-md transition',
              path.startsWith(n.href) ? 'bg-orange-600 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-700',
            ].join(' ')}>
            {n.label}
          </Link>
        ))}
      </nav>
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  )
}
