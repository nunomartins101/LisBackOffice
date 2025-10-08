'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DataTable } from '@/components/ui/DataTable'
import { LocationType, CreateLocationTypeRequest } from '@/types'
import { locationTypesApi } from '@/lib/api'
import { Plus, Edit, Trash2, MapPin } from 'lucide-react'

interface LocationTypeManagerProps {
  className?: string
}

export function LocationTypeManager({ className }: LocationTypeManagerProps) {
  const [locationTypes, setLocationTypes] = useState<LocationType[]>([])
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingLocationType, setEditingLocationType] = useState<LocationType | null>(null)
  const [formData, setFormData] = useState<CreateLocationTypeRequest>({
    name: '',
    lang: 'pt'
  })

  const fetchLocationTypes = useCallback(async () => {
    setLoading(true)
    try {
      const response = await locationTypesApi.getAll({
        lang: 'pt',
        limit: 100
      })
      setLocationTypes(response.data || [])
    } catch (error) {
      console.error('Error fetching location types:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLocationTypes()
  }, [fetchLocationTypes])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (editingLocationType) {
        await locationTypesApi.update(editingLocationType.id, formData)
      } else {
        await locationTypesApi.create(formData)
      }
      
      await fetchLocationTypes()
      setIsModalOpen(false)
      setEditingLocationType(null)
      setFormData({ name: '', lang: 'pt' })
    } catch (error) {
      console.error('Error saving location type:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = useCallback((locationType: LocationType) => {
    setEditingLocationType(locationType)
    setFormData({
      name: locationType.name,
      lang: 'pt'
    })
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este tipo de localização?')) return

    setLoading(true)
    try {
      await locationTypesApi.delete(id)
      await fetchLocationTypes()
    } catch (error) {
      console.error('Error deleting location type:', error)
      const message = (error as Error)?.message || ''
      if (message.includes('23503') || message.includes('is still referenced')) {
        alert('Não é possível eliminar: este Tipo de Localização está a ser usado por locais. Remova ou altere os locais que usam este tipo antes de tentar novamente.')
      } else {
        alert('Falha ao eliminar o Tipo de Localização. Tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }, [fetchLocationTypes])

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (value: unknown, locationType: LocationType) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
            <MapPin className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{locationType.name}</span>
          </div>
        </div>
      )
    }
  ]

  // Table actions
  const renderActions = useCallback((item: { id: string }) => {
    const locationType = item as LocationType
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => handleEdit(locationType)}
          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="Edit location type"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(locationType.id)}
          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
          title="Delete location type"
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
          <MapPin className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Tipos de Localização</h3>
        </div>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <button
              onClick={() => {
                setEditingLocationType(null)
                setFormData({ name: '', lang: 'pt' })
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Tipo
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingLocationType ? 'Editar Tipo de Localização' : 'Adicionar Tipo de Localização'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Nome do Tipo *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ex: Monumento, Igreja, Museu"
                  required
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Salvando...' : (editingLocationType ? 'Atualizar' : 'Criar')}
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
        data={locationTypes}
        columns={columns as any} // eslint-disable-line @typescript-eslint/no-explicit-any
        total={locationTypes.length}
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
