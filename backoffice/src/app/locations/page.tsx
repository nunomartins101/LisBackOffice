'use client'

import dynamic from 'next/dynamic'

const LocationsContent = dynamic(() => import('@/app/locations/LocationsContent'), { ssr: false })

export default function LocationsPage() {
  return <LocationsContent />
}
