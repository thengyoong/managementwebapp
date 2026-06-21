'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SalesPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/sales/revenue' as any) }, [router])
  return null
}
