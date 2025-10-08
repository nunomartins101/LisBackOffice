'use client'

import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { CategoryForm } from '@/components/categories/CategoryForm'
import { categoriesApi } from '@/lib/api'
import type { CreateCategoryRequest, UpdateCategoryRequest } from '@/types'

export default function NewCategoryPage() {
  const handleSubmit = async (data: CreateCategoryRequest | UpdateCategoryRequest) => {
    try {
      await categoriesApi.create(data as CreateCategoryRequest)
    } catch (error) {
      console.error('Error creating category:', error)
      throw error
    }
  }

  return (
    <AppLayoutWrapper>
      <CategoryForm onSubmit={handleSubmit} />
    </AppLayoutWrapper>
  )
}

