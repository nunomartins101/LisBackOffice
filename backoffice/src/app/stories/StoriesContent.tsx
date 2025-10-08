'use client'

import { useState, useEffect, useCallback } from 'react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { DataTable } from '@/components/ui/DataTable'
import { Filters } from '@/components/ui/Filters'
import { BookOpen, Plus, Edit, Trash2, Tag, MapPin, Languages } from 'lucide-react'
import { storiesApi } from '@/lib/api'
import type { Story, CreateStoryRequest, UpdateStoryRequest } from '@/types'
import { StoryModal } from '@/components/stories/StoryModal'

export default function StoriesContent() {
  const [stories, setStories] = useState<Story[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingStory, setEditingStory] = useState<Story | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [filters, setFilters] = useState<Record<string, unknown>>({ lang: 'pt' })

  // Fetch stories
  const fetchStories = useCallback(async () => {
    setLoading(true)
    try {
      const response = await storiesApi.getAll({
        page,
        limit,
        ...filters
      })
      
      setStories(response.data || [])
      setTotal(response.total || 0)
    } catch (error) {
      console.error('Error fetching stories:', error)
      // In a real app, you'd show a toast notification here
    } finally {
      setLoading(false)
    }
  }, [page, limit, filters])

  useEffect(() => {
    fetchStories()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, filters])

  // Handle filters change
  const handleFiltersChange = useCallback((newFilters: Record<string, unknown>) => {
    const normalizedFilters: Record<string, unknown> = { ...newFilters }
    
    // Handle is_active filter specifically
    if (typeof normalizedFilters.is_active === 'string') {
      if (normalizedFilters.is_active === '') {
        delete normalizedFilters.is_active
      } else {
        normalizedFilters.is_active = normalizedFilters.is_active === 'true'
      }
    }
    
    // Handle is_free filter specifically
    if (typeof normalizedFilters.is_free === 'string') {
      if (normalizedFilters.is_free === '') {
        delete normalizedFilters.is_free
      } else {
        normalizedFilters.is_free = normalizedFilters.is_free === 'true'
      }
    }
    
    // Ensure language is set
    if (!normalizedFilters.lang) {
      normalizedFilters.lang = 'pt'
    }
    
    setFilters(normalizedFilters)
    setPage(1) // Reset to first page when filters change
  }, [])

  // Handle page change
  const handlePageChange = (newPage: number) => {
    setPage(newPage)
  }

  // Handle limit change
  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit)
    setPage(1) // Reset to first page when limit changes
  }

  // Handle form submission
  const handleSubmit = async (data: CreateStoryRequest | UpdateStoryRequest) => {
    try {
      console.log('🚀 StoriesContent: Received data from modal:', data)
      
      // Normalize is_active and is_free in case they come as strings from the form
      const normalizedData: CreateStoryRequest | UpdateStoryRequest = {
        ...(data as CreateStoryRequest),
        is_active: typeof (data as CreateStoryRequest).is_active === 'string'
          ? ((data as unknown as { is_active: string }).is_active === 'true')
          : (data as CreateStoryRequest).is_active,
        is_free: typeof (data as CreateStoryRequest).is_free === 'string'
          ? ((data as unknown as { is_free: string }).is_free === 'true')
          : (data as CreateStoryRequest).is_free,
        lang: filters.lang as string || 'pt'
      }
      
      console.log('🚀 StoriesContent: Normalized data to send to API:', normalizedData)

      if (editingStory) {
        await storiesApi.update(editingStory.id, normalizedData as UpdateStoryRequest)
      } else {
        await storiesApi.create(normalizedData as CreateStoryRequest)
      }
      
      await fetchStories() // Refresh the list
      
      // Close modal after successful submission
      setModalOpen(false)
      setEditingStory(null)
      
    } catch (error) {
      console.error('Error saving story:', error)
      throw error // Re-throw to let the modal handle the error
    }
  }

  // Handle edit
  const handleEdit = useCallback(async (story: Story) => {
    try {
      // Fetch the full story with relationships for editing
      const fullStory = await storiesApi.getById(story.id, filters.lang as string || 'pt')
      setEditingStory(fullStory)
      setModalOpen(true)
    } catch (error) {
      console.error('Error fetching story for editing:', error)
      // Fallback to the story from the list if API fails
      setEditingStory(story)
      setModalOpen(true)
    }
  }, [filters.lang])

  // Handle delete
  const handleDelete = useCallback(async (story: Story) => {
    if (!confirm(`Tem a certeza de que pretende eliminar "${story.title}"?`)) {
      return
    }

    try {
      await storiesApi.delete(story.id)
      fetchStories() // Refresh the list
    } catch (error) {
      console.error('Error deleting story:', error)
      alert('Falha ao eliminar história. Tente novamente.')
    }
  }, [fetchStories])

  // Handle modal close
  const handleModalClose = () => {
    setModalOpen(false)
    setEditingStory(null)
  }

  const columns = [
    {
      key: 'title',
      label: 'Título',
      render: (_value: unknown, item: { id: string }) => {
        const story = item as Story
        const hasImage = story.image_url && story.image_url.trim() !== ''
        const hasAudio = story.audio_url && story.audio_url.trim() !== ''
        const hasBothMedia = hasImage && hasAudio
        const iconBg = hasBothMedia 
          ? 'bg-gradient-to-br from-blue-500 to-blue-600' 
          : 'bg-gradient-to-br from-red-500 to-red-600'
        
        return (
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 ${iconBg} rounded-lg flex items-center justify-center`}>
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{String(_value)}</p>
            </div>
          </div>
        )
      },
      sortable: true,
      sortAccessor: (item: { id: string }) => (item as Story).title || ''
    },
    {
      key: 'categories',
      label: 'Categorias',
      render: (_value: unknown, item: { id: string }) => {
        const story = item as Story
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            {story.categories?.name || '—'}
          </span>
        )
      },
      sortable: true,
      sortAccessor: (item: { id: string }) => (item as Story).categories?.name?.toLowerCase() || ''
    },
    {
      key: 'locations',
      label: 'Localizações',
      render: (_value: unknown, item: { id: string }) => {
        const story = item as Story
        if (!story.locations?.name) {
          return <span className="text-gray-400 text-sm">—</span>
        }
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
            {story.locations.name}
          </span>
        )
      },
      sortable: true,
      sortAccessor: (item: { id: string }) => (item as Story).locations?.name?.toLowerCase() || ''
    },
    {
      key: 'tags',
      label: 'Etiquetas',
      render: (_value: unknown, item: { id: string }) => {
        const story = item as Story
        if (!story.tags || story.tags.length === 0) {
          return <span className="text-gray-400 text-sm">—</span>
        }
        return (
          <div className="flex flex-wrap gap-1">
            {story.tags.slice(0, 2).map((tag, index) => (
              <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                {tag}
              </span>
            ))}
            {story.tags.length > 2 && (
              <span className="text-xs text-gray-500">+{story.tags.length - 2}</span>
            )}
          </div>
        )
      },
      sortable: false
    },
    {
      key: 'is_active',
      label: 'Estado',
      render: (value: unknown) => {
        let isActive: boolean
        if (typeof value === 'boolean') {
          isActive = value
        } else if (typeof value === 'string') {
          const v = value.toLowerCase()
          isActive = v === 'true' || v === '1' || v === 't' || v === 'yes' || v === 'y'
        } else if (typeof value === 'number') {
          isActive = value === 1
        } else {
          isActive = Boolean(value)
        }
        return (
          <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
            {isActive ? 'Ativo' : 'Inativo'}
          </span>
        )
      },
      sortable: true
    },
    {
      key: 'is_free',
      label: 'Gratuito',
      render: (value: unknown) => {
        let isFree: boolean
        if (typeof value === 'boolean') {
          isFree = value
        } else if (typeof value === 'string') {
          const v = value.toLowerCase()
          isFree = v === 'true' || v === '1' || v === 't' || v === 'yes' || v === 'y'
        } else if (typeof value === 'number') {
          isFree = value === 1
        } else {
          isFree = Boolean(value)
        }
        return (
          <span className={`badge ${isFree ? 'badge-info' : 'badge-warning'}`}>
            {isFree ? 'Gratuito' : 'Pago'}
          </span>
        )
      },
      sortable: true
    }
  ]

  // Filter options (compatible with Filters component)
  const filterOptions = [
    {
      id: 'is_active',
      label: 'Estado',
      icon: BookOpen,
      type: 'select' as const,
      options: [
        { value: 'true', label: 'Ativo' },
        { value: 'false', label: 'Inativo' }
      ]
    },
    {
      id: 'is_free',
      label: 'Gratuito',
      icon: Tag,
      type: 'select' as const,
      options: [
        { value: 'true', label: 'Gratuito' },
        { value: 'false', label: 'Pago' }
      ]
    },
    {
      id: 'category_id',
      label: 'Categoria',
      icon: Tag,
      type: 'search' as const,
      options: [],
      placeholder: 'Procurar por categoria...'
    },
    {
      id: 'location_id',
      label: 'Localização',
      icon: MapPin,
      type: 'search' as const,
      options: [],
      placeholder: 'Procurar por localização...'
    },
    {
      id: 'lang',
      label: 'Idioma',
      icon: Languages,
      type: 'select' as const,
      options: [
        { value: 'pt', label: 'Português' },
        { value: 'en', label: 'English' }
      ]
    }
  ]

  // Table actions
  const renderActions = useCallback((item: { id: string }) => {
    const story = item as Story
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(story)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Editar história"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(story)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Eliminar história"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    )
  }, [handleEdit, handleDelete])

  return (
    <AppLayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Histórias</h1>
            <p className="text-gray-600 text-lg">Gerir e organizar as suas histórias históricas sobre Lisboa com suporte multi-idioma</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar História
          </button>
        </div>

        {/* Filters */}
        <Filters
          filters={filterOptions}
          onFiltersChange={handleFiltersChange}
        />

        {/* Data Table */}
        <DataTable
          data={stories}
          columns={columns}
          total={total}
          page={page}
          limit={limit}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          loading={loading}
          actions={renderActions}
        />

        {/* Create/Edit Modal */}
        <StoryModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          story={editingStory}
          onSubmit={handleSubmit}
        />
      </div>
    </AppLayoutWrapper>
  )
}
