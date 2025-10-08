'use client'

import dynamic from 'next/dynamic'

const RoutesContent = dynamic(() => import('@/app/routes/RoutesContent'), { ssr: false })

export default function RoutesPage() {
  return <RoutesContent />
}


