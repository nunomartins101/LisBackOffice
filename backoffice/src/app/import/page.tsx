'use client'

import dynamic from 'next/dynamic'

const ImportContent = dynamic(() => import('@/app/import/ImportContent'), { ssr: false })

export default function ImportPage() {
  return <ImportContent />
}
