'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { getAccessToken } from '@/lib/auth'

export default function FinancePage() {
  const router = useRouter()
  useEffect(() => {
    if (!getAccessToken()) { router.replace('/login'); return }
    router.replace('/finance/cash' as any)
  }, [router])
  return null
}
