'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Tag, Save, Loader2, Languages, ArrowLeft, Palette, Search } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createCategorySchema } from '@/lib/schemas'
import { ColorPickerModal } from '@/components/ui/ColorPickerModal'
import { IconPickerModal } from '@/components/ui/IconPickerModal'
import type { Category, CreateCategoryRequest, UpdateCategoryRequest } from '@/types'

interface CategoryFormProps {
  category?: Category | null
  onSubmit: (data: CreateCategoryRequest | UpdateCategoryRequest) => Promise<void>
}

const ICON_OPTIONS = [
  '🏛️', '🎭', '🎨', '📚', '🏺', '⚔️', '👑', '🏰', '⛪', '🌊', '🌅', '🌙', '⭐', '🔥', '💎', '🌹', '🍷', '🎵', '🎪', '🚢'
]

const COLOR_OPTIONS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
]

export function CategoryForm({ category, onSubmit }: CategoryFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedColor, setSelectedColor] = useState('#3B82F6')
  const [language, setLanguage] = useState<'pt' | 'en'>('pt')
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showIconPicker, setShowIconPicker] = useState(false)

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

  // Reset form when category changes
  useEffect(() => {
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
  }, [category, reset])

  const handleFormSubmit = async (data: CreateCategoryRequest) => {
    try {
      setIsSubmitting(true)
      await onSubmit({ ...data, lang: language })
      router.push('/categories')
    } catch (error) {
      console.error('Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleIconSelect = (icon: string) => {
    setValue('icon', icon, { shouldValidate: true })
  }

  const handleIconPickerOpen = () => {
    setShowIconPicker(true)
  }

  const handleIconPickerClose = () => {
    setShowIconPicker(false)
  }

  const handleIconPickerSelect = (icon: string) => {
    handleIconSelect(icon)
  }

  const handleColorSelect = (color: string) => {
    setValue('color', color, { shouldValidate: true })
    setSelectedColor(color)
  }

  const handleColorPickerOpen = () => {
    setShowColorPicker(true)
  }

  const handleColorPickerClose = () => {
    setShowColorPicker(false)
  }

  const handleColorPickerSelect = (color: string) => {
    handleColorSelect(color)
  }

  const handleCancel = () => {
    router.push('/categories')
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={handleCancel}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Voltar para Categorias
        </button>
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
            <Tag className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {category ? 'Editar Categoria' : 'Criar Categoria'}
            </h1>
            {!category && (
              <p className="text-gray-600 mt-1">
                Adicionar uma nova categoria para organizar conteúdo
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="w-full">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
          {/* Main form grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column */}
            <div className="space-y-6">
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
                  rows={4}
                  className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm resize-none ${errors.description ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Introduza a descrição da categoria (opcional)"
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
                )}
              </div>

              {/* Status and Language */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      disabled
                      className="block w-full rounded-xl border-gray-200 shadow-sm bg-gray-100 cursor-not-allowed transition-all duration-200 px-4 py-3 text-sm text-gray-700"
                    >
                      <option value="pt">PT - Português</option>
                    </select>
                    <Languages className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Icon Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Ícone *
                </label>
                
                {/* Current Icon Display */}
                <div className="mb-4">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-16 h-16 rounded-xl border-2 border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-all duration-200 flex items-center justify-center text-2xl bg-blue-50"
                      onClick={handleIconPickerOpen}
                    >
                      {watchedIcon}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Ícone Atual</div>
                      <div className="text-sm text-gray-500">{watchedIcon}</div>
                      <button
                        type="button"
                        onClick={handleIconPickerOpen}
                        className="mt-2 inline-flex items-center text-sm text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        <Search className="h-4 w-4 mr-1" />
                        Procurar mais ícones
                      </button>
                    </div>
                  </div>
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
                
                {/* Current Color Display */}
                <div className="mb-4">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-16 h-16 rounded-xl border-2 border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-all duration-200"
                      style={{ backgroundColor: selectedColor }}
                      onClick={handleColorPickerOpen}
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Cor Atual</div>
                      <div className="text-sm text-gray-500 font-mono">{selectedColor.toUpperCase()}</div>
                      <button
                        type="button"
                        onClick={handleColorPickerOpen}
                        className="mt-2 inline-flex items-center text-sm text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        <Palette className="h-4 w-4 mr-1" />
                        Personalizar cor
                      </button>
                    </div>
                  </div>
                </div>

                
                <input
                  type="hidden"
                  {...register('color')}
                />
                {errors.color && (
                  <p className="mt-1 text-sm text-red-600">{errors.color.message}</p>
                )}
              </div>

            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200"
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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

      {/* Color Picker Modal */}
      <ColorPickerModal
        isOpen={showColorPicker}
        onClose={handleColorPickerClose}
        currentColor={selectedColor}
        onColorSelect={handleColorPickerSelect}
        title="Escolher Cor da Categoria"
      />

      {/* Icon Picker Modal */}
      <IconPickerModal
        isOpen={showIconPicker}
        onClose={handleIconPickerClose}
        currentIcon={watchedIcon}
        onIconSelect={handleIconPickerSelect}
        title="Escolher Ícone da Categoria"
      />
    </div>
  )
}

