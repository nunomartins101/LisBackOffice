'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DataTable } from '@/components/ui/DataTable'
import { Language, CreateLanguageRequest } from '@/types'
import { languagesApi } from '@/lib/api'
import { Plus, Edit, Trash2, Globe } from 'lucide-react'

interface LanguageManagerProps {
  className?: string
}

export function LanguageManager({ className }: LanguageManagerProps) {
  const [languages, setLanguages] = useState<Language[]>([])
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingLanguage, setEditingLanguage] = useState<Language | null>(null)
  const [formData, setFormData] = useState<CreateLanguageRequest>({
    code: '',
    name: '',
    icon: '',
    lang: 'pt'
  })

  const fetchLanguages = useCallback(async () => {
    setLoading(true)
    try {
      const response = await languagesApi.getAll({
        lang: 'pt',
        limit: 100
      })
      setLanguages(response.data || [])
    } catch (error) {
      console.error('Error fetching languages:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLanguages()
  }, [fetchLanguages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (editingLanguage) {
        await languagesApi.update(editingLanguage.id, formData)
      } else {
        await languagesApi.create(formData)
      }
      
      await fetchLanguages()
      setIsModalOpen(false)
      setEditingLanguage(null)
      setFormData({ code: '', name: '', icon: '', lang: 'pt' })
    } catch (error) {
      console.error('Error saving language:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = useCallback((language: Language) => {
    setEditingLanguage(language)
    setFormData({
      code: language.code,
      name: language.name,
      icon: language.icon || '',
      lang: 'pt'
    })
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este idioma?')) return

    setLoading(true)
    try {
      await languagesApi.delete(id)
      await fetchLanguages()
    } catch (error) {
      const message = (error as Error)?.message || ''
      if (
        message.includes('23503') ||
        message.includes('is still referenced') ||
        message.includes('LANGUAGE_IN_USE')
      ) {
        alert('Não é possível eliminar: este Idioma está a ser usado por registos. Remova ou altere os registos que usam este idioma antes de tentar novamente.')
      } else {
        alert('Falha ao eliminar o Idioma. Tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }, [fetchLanguages])

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (value: unknown, language: Language) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <Globe className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{language.name}</span>
          </div>
        </div>
      )
    },
    {
      key: 'code',
      label: 'Code',
      render: (_: unknown, language: Language) => (
        <span className="font-mono text-xs text-gray-700">{language.code}</span>
      )
    },
    {
      key: 'icon',
      label: 'Icon',
      render: (_: unknown, language: Language) => (
        <span className="text-sm">{language.icon || '-'}</span>
      )
    }
  ]

  // Table actions
  const renderActions = useCallback((item: { id: string }) => {
    const language = item as Language
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(language)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Edit language"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(language.id)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Delete language"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    )
  }, [handleEdit, handleDelete])

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Idiomas</h3>
        </div>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <button
              onClick={() => {
                setEditingLanguage(null)
                setFormData({ code: '', name: '', icon: '', lang: 'pt' })
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Idioma
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingLanguage ? 'Editar Idioma' : 'Adicionar Idioma'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Código do Idioma *
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ex: pt, en, es"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Nome do Idioma *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ex: Português, English, Español"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Ícone (emoji)
                </label>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ex: 🇵🇹, 🇺🇸, 🇪🇸"
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Salvando...' : (editingLanguage ? 'Atualizar' : 'Criar')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        data={languages}
        columns={columns as any} // eslint-disable-line @typescript-eslint/no-explicit-any
        total={languages.length}
        page={1}
        limit={100}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        loading={loading}
        actions={renderActions}
      />
    </div>
  )
}
