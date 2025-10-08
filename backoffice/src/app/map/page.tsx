'use client'

import dynamic from 'next/dynamic'

const MapContent = dynamic(() => import('./MapContent'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">A carregar mapa...</p>
      </div>
    </div>
  )
})

export default function MapPage() {
  return <MapContent />
}
