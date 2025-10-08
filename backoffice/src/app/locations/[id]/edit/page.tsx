'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { LocationForm } from '@/components/locations/LocationForm'
import { locationsApi } from '@/lib/api'
import type { Location, UpdateLocationRequest } from '@/types'
import { Loader2 } from 'lucide-react'

export default function EditLocationPage() {
  const params = useParams()
  const id = params.id as string
  const [location, setLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        setLoading(true)
        const response = await locationsApi.getAll({ 
          page: 1, 
          limit: 1000,
        })
        
        const foundLocation = response.data?.find((loc: Location) => loc.id === id)
        
        if (!foundLocation) {
          setError('Localização não encontrada')
          return
        }
        
        setLocation(foundLocation)
      } catch (err) {
        console.error('Error fetching location:', err)
        setError('Erro ao carregar localização')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchLocation()
    }
  }, [id])

  const handleSubmit = async (data: UpdateLocationRequest) => {
    try {
      await locationsApi.update(id, data)
    } catch (error) {
      console.error('Error updating location:', error)
      throw error
    }
  }

  if (loading) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">A carregar localização...</p>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  if (error || !location) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 text-lg mb-4">{error || 'Localização não encontrada'}</p>
            <a href="/locations" className="text-blue-600 hover:text-blue-700 underline">
              Voltar para Localizações
            </a>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  return (
    <AppLayoutWrapper>
      <LocationForm location={location} onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

