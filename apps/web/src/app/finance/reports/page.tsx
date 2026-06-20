'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function ReportsPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/finance/reports/pnl' as any) }, [router])
  return null
}
