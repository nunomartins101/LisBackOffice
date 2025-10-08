'use client'

import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { StoryForm } from '@/components/stories/StoryForm'
import { storiesApi } from '@/lib/api'
import type { CreateStoryRequest, UpdateStoryRequest } from '@/types'

export default function NewStoryPage() {
  const handleSubmit = async (data: CreateStoryRequest | UpdateStoryRequest) => {
    try {
      // Since this is a create page, we expect CreateStoryRequest
      await storiesApi.create(data as CreateStoryRequest)
    } catch (error) {
      console.error('Error creating story:', error)
      throw error
    }
  }

  return (
    <AppLayoutWrapper>
      <StoryForm onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

