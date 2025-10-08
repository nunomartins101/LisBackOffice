'use client'

import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { LocationForm } from '@/components/locations/LocationForm'
import { locationsApi } from '@/lib/api'
import type { CreateLocationRequest, UpdateLocationRequest } from '@/types'

export default function NewLocationPage() {
  const handleSubmit = async (data: CreateLocationRequest | UpdateLocationRequest) => {
    try {
      await locationsApi.create(data as CreateLocationRequest)
    } catch (error) {
      console.error('Error creating location:', error)
      throw error
    }
  }

  return (
    <AppLayoutWrapper>
      <LocationForm onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

