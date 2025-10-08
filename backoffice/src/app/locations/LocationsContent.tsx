'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2, MapPin, Tag, ExternalLink, Languages } from 'lucide-react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { DataTable } from '@/components/ui/DataTable'
import { Filters } from '@/components/ui/Filters'
import { LocationModal } from '@/components/locations/LocationModal'
import { locationsApi } from '@/lib/api'
import type { Location, CreateLocationRequest, UpdateLocationRequest } from '@/types'

// Placeholder until we wire a types lookup; UI will show type_id
// const LOCATION_TYPES: Array<{ value: string; label: string }> = []

export default function LocationsContent() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [filters, setFilters] = useState<Record<string, unknown>>({ lang: 'pt' })

  // Fetch locations
  const fetchLocations = useCallback(async () => {
    setLoading(true)
    try {
      const response = await locationsApi.getAll({
        page,
        limit,
        ...filters
      })
      setLocations(response.data)
      setTotal(response.total)
    } catch (error) {
      console.error('Error fetching locations:', error)
      // In a real app, you'd show a toast notification here
    } finally {
      setLoading(false)
    }
  }, [page, limit, filters])

  useEffect(() => {
    fetchLocations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, filters])

  // Handle filters change
  const handleFiltersChange = useCallback((newFilters: Record<string, unknown>) => {
    const normalizedFilters: Record<string, unknown> = { ...newFilters }
    if (typeof normalizedFilters.is_active === 'string') {
      if (normalizedFilters.is_active === '') {
        delete normalizedFilters.is_active
      } else {
        normalizedFilters.is_active = normalizedFilters.is_active === 'true'
      }
    }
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
  const handleSubmit = async (data: CreateLocationRequest | UpdateLocationRequest) => {
    try {
      // Normalize is_active and is_free in case they come as strings from the form
      const normalizedData: CreateLocationRequest | UpdateLocationRequest = {
        ...(data as CreateLocationRequest),
        is_active: typeof (data as CreateLocationRequest).is_active === 'string'
          ? ((data as unknown as { is_active: string }).is_active === 'true')
          : (data as CreateLocationRequest).is_active,
        is_free: typeof (data as CreateLocationRequest).is_free === 'string'
          ? ((data as unknown as { is_free: string }).is_free === 'true')
          : (data as CreateLocationRequest).is_free
      }

      if (editingLocation) {
        await locationsApi.update(editingLocation.id, normalizedData as UpdateLocationRequest)
      } else {
        await locationsApi.create(normalizedData as CreateLocationRequest)
      }
      
      await fetchLocations() // Refresh the list
      
      // Close modal after successful submission
      setModalOpen(false)
      setEditingLocation(null)
      
    } catch (error) {
      console.error('Error saving location:', error)
      throw error // Re-throw to let the modal handle the error
    }
  }

  // Handle edit
  const handleEdit = useCallback((location: Location) => {
    setEditingLocation(location)
    setModalOpen(true)
  }, [])

  // Handle delete
  const handleDelete = useCallback(async (location: Location) => {
    if (!confirm(`Tem a certeza de que pretende eliminar "${location.name}"?`)) {
      return
    }

    try {
      await locationsApi.delete(location.id)
      fetchLocations() // Refresh the list
    } catch (error) {
      console.error('Error deleting location:', error)
      alert('Falha ao eliminar localização. Tente novamente.')
    }
  }, [fetchLocations])

  // Handle modal close
  const handleModalClose = () => {
    setModalOpen(false)
    setEditingLocation(null)
  }

  // Table columns
  const columns = [
    {
      key: 'name',
      label: 'Nome',
      render: (value: unknown) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <MapPin className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{String(value)}</span>
          </div>
        </div>
      )
    },
    {
      key: 'type_name',
      label: 'Tipo',
      render: (value: unknown) => (
        <span className="badge badge-info">{String(value) || 'Sem tipo'}</span>
      )
    },
    {
      key: 'icon',
      label: 'Ícone',
      render: (value: unknown) => (
        <div className="flex items-center justify-center">
          <span className="text-2xl">{String(value) || '📍'}</span>
        </div>
      )
    },
    {
      key: 'color',
      label: 'Cor',
      render: (value: unknown) => (
        <div className="flex items-center space-x-2">
          <div 
            className="w-6 h-6 rounded-lg border border-gray-200"
            style={{ backgroundColor: String(value) || '#3B82F6' }}
          />
        </div>
      )
    },
    {
      key: 'city',
      label: 'Cidade',
      render: (value: unknown) => (
        <span className="text-gray-700 font-medium">{String(value)}</span>
      )
    },
    {
      key: 'coordinates',
      label: 'Coordenadas',
      render: (_value: unknown, item: { id: string }) => {
        const location = item as Location
        if (typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
          return <span className="text-gray-400">-</span>
        }
        const latAbs = Math.abs(location.latitude)
        const lngAbs = Math.abs(location.longitude)
        const latDir = location.latitude >= 0 ? 'N' : 'S'
        const lngDir = location.longitude >= 0 ? 'E' : 'W'
        const latTxt = `${latAbs.toFixed(2)}° ${latDir}`
        const lngTxt = `${lngAbs.toFixed(2)}° ${lngDir}`
        const mapsUrl = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
        return (
          <div className="flex items-center space-x-2 text-sm text-gray-700">
            <span className="font-medium">{latTxt}, {lngTxt}</span>
            <a href={mapsUrl} target="_blank" rel="noreferrer" title="Abrir no Google Maps" className="text-blue-600 hover:text-blue-700">
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )
      }
    },
    {
      key: 'radius',
      label: 'Raio',
      render: (value: unknown) => (
        <span className="text-gray-700 font-medium">
          {Number(value)}m
        </span>
      )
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
      }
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
      }
    }
  ]

  // Filter options (compatible with Filters component)
  const filterOptions = [
    {
      id: 'type_name',
      label: 'Tipo',
      icon: MapPin,
      type: 'search' as const,
      options: [],
      placeholder: 'Filtrar por nome do tipo'
    },
    {
      id: 'city',
      label: 'Cidade',
      icon: MapPin,
      type: 'search' as const,
      options: [],
      placeholder: 'Procurar cidade...'
    },
    {
      id: 'is_active',
      label: 'Estado',
      icon: Tag,
      type: 'select' as const,
      options: [
        { value: 'true', label: 'Ativo' },
        { value: 'false', label: 'Inativo' }
      ]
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
    const location = item as Location
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(location)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Editar localização"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(location)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Eliminar localização"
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Localizações</h1>
            <p className="text-gray-600 text-lg">Gerir localizações geográficas e pontos de interesse</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Localização
          </button>
        </div>

        {/* Filters */}
        <Filters
          filters={filterOptions}
          onFiltersChange={handleFiltersChange}
        />

        {/* Data Table */}
        <DataTable
          data={locations}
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
        <LocationModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          location={editingLocation}
          onSubmit={handleSubmit}
        />
      </div>
    </AppLayoutWrapper>
  )
}