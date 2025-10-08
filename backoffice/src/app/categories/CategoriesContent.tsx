'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Edit, Trash2, Tag } from 'lucide-react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { DataTable } from '@/components/ui/DataTable'
import { Filters } from '@/components/ui/Filters'
import { categoriesApi } from '@/lib/api'
import type { Category } from '@/types'

export default function CategoriesContent() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [filters, setFilters] = useState<Record<string, unknown>>({ lang: 'pt' })

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    setLoading(true)
    try {
      const response = await categoriesApi.getAll({
        page,
        limit,
        ...filters
      })
      
      setCategories(response.data || [])
      setTotal(response.total || 0)
    } catch (error) {
      console.error('Error fetching categories:', error)
      // In a real app, you'd show a toast notification here
    } finally {
      setLoading(false)
    }
  }, [page, limit, filters])

  useEffect(() => {
    fetchCategories()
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
    // Default language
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

  // Handle edit
  const handleEdit = useCallback((category: Category) => {
    router.push(`/categories/${category.id}/edit`)
  }, [router])

  // Handle delete
  const handleDelete = useCallback(async (category: Category) => {
    if (!confirm(`Tem a certeza de que pretende eliminar "${category.name}"?`)) {
      return
    }

    try {
      await categoriesApi.delete(category.id)
      fetchCategories() // Refresh the list
    } catch (error) {
      console.error('Error deleting category:', error)
      alert('Falha ao eliminar categoria. Tente novamente.')
    }
  }, [fetchCategories])

  // Table columns
  const columns = [
    {
      key: 'name',
      label: 'Nome',
      render: (value: unknown) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
            <Tag className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{String(value)}</span>
          </div>
        </div>
      )
    },
    {
      key: 'description',
      label: 'Descrição',
      render: (value: unknown) => (
        <span className="text-gray-600 max-w-xs truncate block">
          {String(value) || 'Sem descrição'}
        </span>
      )
    },
    {
      key: 'icon',
      label: 'Ícone',
      render: (value: unknown) => (
        <div className="flex items-center space-x-2">
          <span className="text-2xl">{String(value)}</span>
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
            style={{ backgroundColor: String(value) }}
          />
        </div>
      )
    },
    {
      key: 'is_active',
      label: 'Estado',
      render: (value: unknown) => {
        // Handle different data types more robustly
        let isActive: boolean
        
        if (typeof value === 'boolean') {
          isActive = value
        } else if (typeof value === 'string') {
          isActive = value === 'true' || value === '1'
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
    }
  ]

  // Filter options (compatible with Filters component)
  const filterOptions = [
    {
      id: 'is_active',
      label: 'Estado',
      icon: Tag,
      type: 'select' as const,
      options: [
        { value: 'true', label: 'Ativo' },
        { value: 'false', label: 'Inativo' }
      ]
    }
  ]

  // Table actions
  const renderActions = useCallback((item: { id: string }) => {
    const category = item as Category
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(category)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Editar categoria"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(category)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Eliminar categoria"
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Categorias</h1>
            <p className="text-gray-600 text-lg">Organize o seu conteúdo com categorias e etiquetas</p>
          </div>
          <button
            onClick={() => router.push('/categories/new')}
            className="btn-primary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Categoria
          </button>
        </div>

        {/* Filters */}
        <Filters
          filters={filterOptions}
          onFiltersChange={handleFiltersChange}
        />

        {/* Data Table */}
        <DataTable
          data={categories}
          columns={columns}
          total={total}
          page={page}
          limit={limit}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          loading={loading}
          actions={renderActions}
        />
      </div>
    </AppLayoutWrapper>
  )
}
