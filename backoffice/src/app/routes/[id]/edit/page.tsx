'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { RouteForm } from '@/components/routes/RouteForm'
import { routesApi } from '@/lib/api'
import type { RouteEntity, UpdateRouteRequest } from '@/types'
import { Loader2 } from 'lucide-react'

export default function EditRoutePage() {
  const params = useParams()
  const id = params.id as string
  const [route, setRoute] = useState<RouteEntity | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRoute = async () => {
      try {
        setLoading(true)
        const fetchedRoute = await routesApi.getById(id, 'pt')
        setRoute(fetchedRoute as RouteEntity)
      } catch (err) {
        console.error('Error fetching route:', err)
        setError('Erro ao carregar rota')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchRoute()
    }
  }, [id])

  const handleSubmit = async (data: UpdateRouteRequest) => {
    try {
      await routesApi.update(id, data)
    } catch (error) {
      console.error('Error updating route:', error)
      throw error
    }
  }

  if (loading) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">A carregar rota...</p>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  if (error || !route) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 text-lg mb-4">{error || 'Rota não encontrada'}</p>
            <a href="/routes" className="text-blue-600 hover:text-blue-700 underline">
              Voltar para Rotas
            </a>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  return (
    <AppLayoutWrapper>
      <RouteForm route={route} onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

