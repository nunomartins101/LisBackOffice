'use client'

import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { RouteForm } from '@/components/routes/RouteForm'
import { routesApi } from '@/lib/api'
import type { CreateRouteRequest, UpdateRouteRequest } from '@/types'

export default function NewRoutePage() {
  const handleSubmit = async (data: CreateRouteRequest | UpdateRouteRequest) => {
    try {
      // Since this is a create page, we expect CreateRouteRequest
      await routesApi.create(data as CreateRouteRequest)
    } catch (error) {
      console.error('Error creating route:', error)
      throw error
    }
  }

  return (
    <AppLayoutWrapper>
      <RouteForm onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

