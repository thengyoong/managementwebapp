'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { label: 'Ingredients', href: '/scm/ingredients' },
  { label: 'Inventory', href: '/scm/inventory' },
  { label: 'Recipes', href: '/scm/recipes' },
  { label: 'Waste', href: '/scm/waste' },
  { label: 'Vendors', href: '/scm/vendors' },
  { label: 'Purchase Orders', href: '/scm/purchase-orders' },
  { label: 'GRN', href: '/scm/grn' },
]

export default function ScmLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <h1 className="text-2xl font-bold">Supply Chain</h1>
        <p className="text-sm text-gray-500">Inventory, recipes &amp; waste management</p>
      </div>
      <nav className="flex gap-1 border-b border-gray-200">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href as any}
            className={`px-4 py-2 text-sm font-medium rounded-t transition-colors ${path.startsWith(n.href) ? 'bg-white border border-b-white text-indigo-600 -mb-px' : 'text-gray-600 hover:text-indigo-600'}`}
          >
            {n.label}
          </Link>
        ))}
      </nav>
      <div>{children}</div>
    </div>
  )
}
