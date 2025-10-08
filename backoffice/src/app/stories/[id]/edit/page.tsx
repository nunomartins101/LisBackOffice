'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { StoryForm } from '@/components/stories/StoryForm'
import { storiesApi } from '@/lib/api'
import type { Story, UpdateStoryRequest } from '@/types'
import { Loader2 } from 'lucide-react'

export default function EditStoryPage() {
  const params = useParams()
  const id = params.id as string
  const [story, setStory] = useState<Story | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStory = async () => {
      try {
        setLoading(true)
        const fetchedStory = await storiesApi.getById(id, 'pt')
        setStory(fetchedStory)
      } catch (err) {
        console.error('Error fetching story:', err)
        setError('Erro ao carregar história')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchStory()
    }
  }, [id])

  const handleSubmit = async (data: UpdateStoryRequest) => {
    try {
      await storiesApi.update(id, data)
    } catch (error) {
      console.error('Error updating story:', error)
      throw error
    }
  }

  if (loading) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">A carregar história...</p>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  if (error || !story) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 text-lg mb-4">{error || 'História não encontrada'}</p>
            <a href="/stories" className="text-blue-600 hover:text-blue-700 underline">
              Voltar para Histórias
            </a>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  return (
    <AppLayoutWrapper>
      <StoryForm story={story} onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

