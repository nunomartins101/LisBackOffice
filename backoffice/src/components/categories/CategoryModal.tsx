'use client'

import { useState, useEffect } from 'react'
import { X, Tag, Save, Loader2, Languages } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createCategorySchema } from '@/lib/schemas'
import type { Category, CreateCategoryRequest, UpdateCategoryRequest } from '@/types'

interface CategoryModalProps {
  isOpen: boolean
  onClose: () => void
  category?: Category | null
  onSubmit: (data: CreateCategoryRequest | UpdateCategoryRequest) => Promise<void>
}

const ICON_OPTIONS = [
  '🏛️', '🎭', '🎨', '📚', '🏺', '⚔️', '👑', '🏰', '⛪', '🌊', '🌅', '🌙', '⭐', '🔥', '💎', '🌹', '🍷', '🎵', '🎪', '🚢'
]

const COLOR_OPTIONS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
]

export function CategoryModal({ isOpen, onClose, category, onSubmit }: CategoryModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedColor, setSelectedColor] = useState('#3B82F6')
  const [language, setLanguage] = useState<'pt' | 'en'>('pt')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isValid }
  } = useForm({
    resolver: zodResolver(createCategorySchema),
    mode: 'onChange'
  })

  const watchedIcon = watch('icon')

  // Reset form when modal opens/closes or category changes
  useEffect(() => {
    if (isOpen) {
      const defaultValues = {
        name: category?.name || '',
        description: category?.description || '',
        icon: category?.icon || '🏛️',
        color: category?.color || '#3B82F6',
        is_active: category?.is_active ?? true
      }
      reset(defaultValues)
      setSelectedColor(defaultValues.color)
      setLanguage('pt')
    }
  }, [isOpen, category, reset])

  const handleFormSubmit = async (data: CreateCategoryRequest) => {
    try {
      console.log('🎯 Modal handleFormSubmit called with data:', data)
      console.log('🎯 Form is valid:', isValid)
      console.log('🎯 Form errors:', errors)
      
      setIsSubmitting(true)
      console.log('🎯 Calling onSubmit function...')
      
      await onSubmit({ ...data, lang: language })
      
      console.log('🎯 onSubmit completed successfully')
      onClose()
    } catch (error) {
      // Error is handled by the parent component
      console.error('🎯 Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleIconSelect = (icon: string) => {
    setValue('icon', icon)
  }

  const handleColorSelect = (color: string) => {
    setValue('color', color)
    setSelectedColor(color)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-200"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-200">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <Tag className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {category ? 'Editar Categoria' : 'Criar Categoria'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {category ? 'Atualizar detalhes da categoria' : 'Adicionar uma nova categoria para organizar conteúdo'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(handleFormSubmit)} className="px-6 py-5 space-y-6">
            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Nome *
              </label>
              <input
                type="text"
                {...register('name')}
                className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="Introduza o nome da categoria"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Descrição
              </label>
              <textarea
                {...register('description')}
                rows={3}
                className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm resize-none ${errors.description ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="Introduza a descrição da categoria (opcional)"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Icon Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Ícone *
              </label>
              <div className="grid grid-cols-10 gap-2">
                {ICON_OPTIONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => handleIconSelect(icon)}
                    className={`w-10 h-10 text-2xl rounded-lg border-2 transition-all duration-200 hover:scale-110 ${
                      watchedIcon === icon
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
              <input
                type="hidden"
                {...register('icon')}
              />
              {errors.icon && (
                <p className="mt-1 text-sm text-red-600">{errors.icon.message}</p>
              )}
            </div>

            {/* Color Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Cor *
              </label>
              <div className="grid grid-cols-10 gap-2">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleColorSelect(color)}
                    className={`w-10 h-10 rounded-lg border-2 transition-all duration-200 hover:scale-110 ${
                      selectedColor === color
                        ? 'border-gray-800 ring-2 ring-offset-2 ring-blue-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <input
                type="hidden"
                {...register('color')}
              />
              {errors.color && (
                <p className="mt-1 text-sm text-red-600">{errors.color.message}</p>
              )}
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Estado
              </label>
              <select
                {...register('is_active')}
                className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm"
              >
                <option value="true">Ativo</option>
                <option value="false">Inativo</option>
              </select>
            </div>

            {/* Language */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Idioma
              </label>
              <div className="relative">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'pt' | 'en')}
                  className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm"
                >
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                </select>
                <Languages className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Preview */}
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-semibold text-gray-700 mb-3 text-sm text-gray-600 mb-2">Pré-visualização</label>
              <div className="flex items-center space-x-3">
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                  style={{ backgroundColor: selectedColor }}
                >
                  {watchedIcon}
                </div>
                <span className="font-medium text-gray-900">{watch('name') || 'Nome da Categoria'}</span>
                <span className="text-gray-500 text-xs">({language.toUpperCase()})</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95"
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95"
                disabled={!isValid || isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    A guardar...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {category ? 'Atualizar' : 'Criar'} Categoria
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
