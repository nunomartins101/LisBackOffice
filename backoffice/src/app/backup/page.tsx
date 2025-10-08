'use client'

import dynamic from 'next/dynamic'

const BackupContent = dynamic(() => import('@/app/backup/BackupContent'), { ssr: false })

export default function BackupPage() {
  return <BackupContent />
}
