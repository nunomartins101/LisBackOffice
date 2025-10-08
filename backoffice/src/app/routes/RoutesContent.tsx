'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { DataTable } from '@/components/ui/DataTable'
import { Filters } from '@/components/ui/Filters'
import { Plus, Edit, Trash2, Route as RouteIcon } from 'lucide-react'
import { routesApi } from '@/lib/api'
import type { RouteEntity, CreateRouteRequest, UpdateRouteRequest } from '@/types'
import { RouteModal } from '@/components/routes/RouteModal'

type TableColumn<T extends { id: string }> = { key: string; label: string; render?: (value: unknown, item: T) => React.ReactNode; sortable?: boolean }

export default function RoutesContent() {
  const [routes, setRoutes] = useState<RouteEntity[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRoute, setEditingRoute] = useState<RouteEntity | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [filters, setFilters] = useState<Record<string, unknown>>({ lang: 'pt' })

  const fetchRoutes = useCallback(async () => {
    setLoading(true)
    try {
      const response = await routesApi.getAll({
        page,
        limit,
        search: (filters.search as string) || '',
        is_active: filters.is_active as boolean | undefined,
        lang: (filters.lang as string) || 'pt'
      })
      setRoutes(response.data || [])
      setTotal(response.total || 0)
    } catch (err) {
      console.error('Error fetching routes:', err)
    } finally {
      setLoading(false)
    }
  }, [page, limit, filters])

  useEffect(() => {
    fetchRoutes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, filters])

  const handleFiltersChange = useCallback((newFilters: Record<string, unknown>) => {
    const normalized: Record<string, unknown> = { ...newFilters }
    if (typeof normalized.is_active === 'string') {
      if (normalized.is_active === '') delete normalized.is_active
      else normalized.is_active = normalized.is_active === 'true'
    }
    if (!normalized.lang) normalized.lang = 'pt'
    setFilters(normalized)
    setPage(1)
  }, [])

  // Handle form submission
  const handleSubmit = async (data: CreateRouteRequest | UpdateRouteRequest) => {
    try {
      // Normalize is_active and is_free in case they come as strings from the form
      const normalizedData: CreateRouteRequest | UpdateRouteRequest = {
        ...(data as CreateRouteRequest),
        is_active: typeof (data as CreateRouteRequest).is_active === 'string'
          ? ((data as unknown as { is_active: string }).is_active === 'true')
          : (data as CreateRouteRequest).is_active,
        is_free: typeof (data as CreateRouteRequest).is_free === 'string'
          ? ((data as unknown as { is_free: string }).is_free === 'true')
          : (data as CreateRouteRequest).is_free,
        lang: filters.lang as string || 'pt'
      }

      if (editingRoute) {
        await routesApi.update(editingRoute.id, normalizedData as UpdateRouteRequest)
      } else {
        await routesApi.create(normalizedData as CreateRouteRequest)
      }
      
      await fetchRoutes() // Refresh the list
      
      // Close modal after successful submission
      setModalOpen(false)
      setEditingRoute(null)
      
    } catch (error) {
      console.error('Error saving route:', error)
      throw error // Re-throw to let the modal handle the error
    }
  }

  // Handle edit
  const handleEdit = useCallback((route: RouteEntity) => {
    setEditingRoute(route)
    setModalOpen(true)
  }, [])

  // Handle delete
  const handleDelete = useCallback(async (route: RouteEntity) => {
    if (!confirm(`Tem a certeza de que pretende eliminar "${route.name}"?`)) {
      return
    }

    try {
      await routesApi.delete(route.id)
      fetchRoutes() // Refresh the list
    } catch (error) {
      console.error('Error deleting route:', error)
      alert('Falha ao eliminar rota. Tente novamente.')
    }
  }, [fetchRoutes])

  // Handle modal close
  const handleModalClose = () => {
    setModalOpen(false)
    setEditingRoute(null)
  }

  const columns = useMemo<TableColumn<{ id: string }>[]>(() => ([
    {
      key: 'name',
      label: 'Nome',
      render: (value: unknown) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <RouteIcon className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{String(value)}</span>
          </div>
        </div>
      )
    },
    { key: 'description', label: 'Descrição' },
    {
      key: 'stop_names',
      label: 'Paragens',
      render: (_value: unknown, item: { id: string }) => {
        const route = item as RouteEntity
        const names = Array.isArray(route.stop_names) ? route.stop_names : []
        if (names.length === 0) return <span className="text-gray-400">—</span>
        const visible = names.slice(0, 3)
        const extra = names.length - visible.length
        return (
          <div className="flex flex-wrap gap-1">
            {visible.map((nm, idx) => (
              <span key={`${route.id}-stop-${idx}`} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                {nm}
              </span>
            ))}
            {extra > 0 && (
              <span className="text-xs text-gray-500">+{extra}</span>
            )}
          </div>
        )
      }
    }
  ]), [])

  // Filter options (compatible with Filters component)
  const filterOptions = [
    {
      id: 'search',
      label: 'Pesquisa',
      icon: Plus,
      type: 'search' as const,
      options: [],
      placeholder: 'Procurar rotas...'
    },
    {
      id: 'is_active',
      label: 'Estado',
      icon: Plus,
      type: 'select' as const,
      options: [
        { label: 'Todas', value: '' },
        { label: 'Ativas', value: 'true' },
        { label: 'Inativas', value: 'false' }
      ]
    },
    {
      id: 'lang',
      label: 'Idioma',
      icon: Plus,
      type: 'select' as const,
      options: [
        { label: 'Português', value: 'pt' },
        { label: 'Inglês', value: 'en' }
      ]
    }
  ]

  // Table actions
  const renderActions = useCallback((item: { id: string }) => {
    const route = item as RouteEntity
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(route)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Editar rota"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(route)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Eliminar rota"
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Rotas</h1>
            <p className="text-gray-600 text-lg">Gerir rotas com paragens ordenadas</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Rota
          </button>
        </div>

        {/* Filters */}
        <Filters
          filters={filterOptions}
          onFiltersChange={handleFiltersChange}
        />

        {/* Data Table */}
        <DataTable
          data={routes}
          columns={columns}
          loading={loading}
          total={total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={setLimit}
          actions={renderActions}
        />

        {/* Create/Edit Modal */}
        <RouteModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          route={editingRoute}
          onSubmit={handleSubmit}
          language={filters.lang as string}
        />
      </div>
    </AppLayoutWrapper>
  )
}