'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { CategoryForm } from '@/components/categories/CategoryForm'
import { categoriesApi } from '@/lib/api'
import type { Category, UpdateCategoryRequest } from '@/types'
import { Loader2 } from 'lucide-react'

export default function EditCategoryPage() {
  const params = useParams()
  const id = params.id as string
  const [category, setCategory] = useState<Category | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        setLoading(true)
        const response = await categoriesApi.getAll({ 
          page: 1, 
          limit: 1,
          // We'll fetch all and filter by id
        })
        
        const foundCategory = response.data?.find((cat: Category) => cat.id === id)
        
        if (!foundCategory) {
          setError('Categoria não encontrada')
          return
        }
        
        setCategory(foundCategory)
      } catch (err) {
        console.error('Error fetching category:', err)
        setError('Erro ao carregar categoria')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchCategory()
    }
  }, [id])

  const handleSubmit = async (data: UpdateCategoryRequest) => {
    try {
      await categoriesApi.update(id, data)
    } catch (error) {
      console.error('Error updating category:', error)
      throw error
    }
  }

  if (loading) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">A carregar categoria...</p>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  if (error || !category) {
    return (
      <AppLayoutWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 text-lg mb-4">{error || 'Categoria não encontrada'}</p>
            <a href="/categories" className="text-blue-600 hover:text-blue-700 underline">
              Voltar para Categorias
            </a>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  return (
    <AppLayoutWrapper>
      <CategoryForm category={category} onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

