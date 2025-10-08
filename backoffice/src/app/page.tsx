'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    // Temporary: Redirect to dashboard at app start
    router.push('/dashboard')
  }, [router])

  return null
}
