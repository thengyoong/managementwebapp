import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'FnB Management System',
  description: 'Multi-nation restaurant & bar chain management platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 antialiased">{children}</body>
    </html>
  )
}
