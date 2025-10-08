'use client'

import dynamic from 'next/dynamic'

const StoriesContent = dynamic(() => import('@/app/stories/StoriesContent'), { ssr: false })

export default function StoriesPage() {
  return <StoriesContent />
}
