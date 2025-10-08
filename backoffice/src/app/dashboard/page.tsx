'use client'

import dynamic from 'next/dynamic'

const DashboardContent = dynamic(() => import('@/app/dashboard/DashboardContent').then(mod => ({ default: mod.DashboardContent })), { ssr: false })

export default function DashboardPage() {
  return <DashboardContent />
}
