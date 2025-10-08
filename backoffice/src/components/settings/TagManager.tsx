'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DataTable } from '@/components/ui/DataTable'
import { Tag, CreateTagRequest } from '@/types'
import { tagsApi } from '@/lib/api'
import { Plus, Edit, Trash2, Tag as TagIcon } from 'lucide-react'

interface TagManagerProps {
  className?: string
}

export function TagManager({ className }: TagManagerProps) {
  const [tags, setTags] = useState<Tag[]>([])
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTag, setEditingTag] = useState<Tag | null>(null)
  const [formData, setFormData] = useState<CreateTagRequest>({
    name: '',
    lang: 'pt'
  })

  const fetchTags = useCallback(async () => {
    setLoading(true)
    try {
      const response = await tagsApi.getAll({
        lang: 'pt',
        limit: 100
      })
      setTags(response.data || [])
    } catch (error) {
      console.error('Error fetching tags:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTags()
  }, [fetchTags])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (editingTag) {
        await tagsApi.update(editingTag.id, formData)
      } else {
        await tagsApi.create(formData)
      }
      
      await fetchTags()
      setIsModalOpen(false)
      setEditingTag(null)
      setFormData({ name: '', lang: 'pt' })
    } catch (error) {
      console.error('Error saving tag:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = useCallback((tag: Tag) => {
    setEditingTag(tag)
    setFormData({
      name: tag.name,
      lang: 'pt'
    })
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta tag?')) return

    setLoading(true)
    try {
      await tagsApi.delete(id)
      await fetchTags()
    } catch (error) {
      const message = (error as Error)?.message || ''
      if (
        message.includes('23503') ||
        message.includes('is still referenced') ||
        message.includes('TAG_IN_USE')
      ) {
        alert('Não é possível eliminar: esta Tag está a ser usada por registos. Remova ou altere os registos que usam esta tag antes de tentar novamente.')
      } else {
        alert('Falha ao eliminar a Tag. Tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }, [fetchTags])

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (value: unknown, tag: Tag) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
            <TagIcon className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{tag.name}</span>
          </div>
        </div>
      )
    }
  ]

  // Table actions
  const renderActions = useCallback((item: { id: string }) => {
    const tag = item as Tag
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(tag)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Edit tag"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(tag.id)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Delete tag"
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
          <TagIcon className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Tags</h3>
        </div>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <button
              onClick={() => {
                setEditingTag(null)
                setFormData({ name: '', lang: 'pt' })
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Tag
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingTag ? 'Editar Tag' : 'Adicionar Tag'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Nome da Tag *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ex: História, Cultura, Arte"
                  required
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Salvando...' : (editingTag ? 'Atualizar' : 'Criar')}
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
        data={tags}
        columns={columns as any} // eslint-disable-line @typescript-eslint/no-explicit-any
        total={tags.length}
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
