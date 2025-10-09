'use client'

import { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Download, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { useImportCategories } from '@/hooks/useImportCategories'
import { Button } from '@/components/ui/button'
import * as XLSX from 'xlsx'

export function ImportCategories() {
  const { isImporting, previewData, loadPreview, importCategories, clearPreview } = useImportCategories()
  const [importResult, setImportResult] = useState<{ success: number; errors: number; details: string[] } | null>(null)

  // Dropzone config
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    maxFiles: 1,
    onDrop: async (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setImportResult(null)
        await loadPreview(acceptedFiles[0])
      }
    }
  })

  // Handle import
  const handleImport = async () => {
    if (previewData.length === 0) return
    
    const result = await importCategories(previewData)
    setImportResult(result)
  }

  // Download template
  const downloadTemplate = () => {
    const template = [
      {
        icon: 'building',
        color: '#FF5733',
        is_active: true,
        name: 'Histórico',
        description: 'Locais históricos de Lisboa',
        lang: 'pt'
      },
      {
        icon: 'palette',
        color: '#3498DB',
        is_active: true,
        name: 'Arte',
        description: 'Obras de arte e cultura',
        lang: 'pt'
      },
      {
        icon: 'music',
        color: '#2ECC71',
        is_active: false,
        name: 'Música',
        description: 'Eventos musicais',
        lang: 'pt'
      }
    ]

    const ws = XLSX.utils.json_to_sheet(template)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Categorias')
    XLSX.writeFile(wb, 'template_categorias.xlsx')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Importar Categorias</h2>
          <p className="text-sm text-gray-600 mt-1">Carregue ficheiro Excel com categorias e traduções</p>
        </div>
        <Button
          onClick={downloadTemplate}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Template Excel
        </Button>
      </div>

      {/* Dropzone */}
      {previewData.length === 0 && (
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors
            ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          `}
        >
          <input {...getInputProps()} />
          <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-lg font-medium text-gray-700 mb-2">
            {isDragActive ? 'Solte o ficheiro aqui' : 'Arraste ficheiro Excel ou clique para selecionar'}
          </p>
          <p className="text-sm text-gray-500">Apenas ficheiros .xlsx ou .xls</p>
        </div>
      )}

      {/* Preview Table */}
      {previewData.length > 0 && !importResult && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Pré-visualização</h3>
              <p className="text-sm text-gray-600">{previewData.length} categoria(s) carregada(s)</p>
            </div>
            <button
              onClick={clearPreview}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ícone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ativa
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Idioma
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {previewData.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {row.icon}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded border border-gray-300"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="text-sm text-gray-600">{row.color}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {row.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {row.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`
                        px-2 py-1 text-xs font-medium rounded-full
                        ${row.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
                      `}>
                        {row.is_active ? 'Sim' : 'Não'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {row.lang}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
            <Button
              onClick={clearPreview}
              variant="outline"
              disabled={isImporting}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleImport}
              disabled={isImporting}
              className="btn-primary"
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  A importar...
                </>
              ) : (
                'Confirmar Importação'
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Import Results */}
      {importResult && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Resultado da Importação</h3>
          </div>

          <div className="p-6 space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="text-sm font-medium text-green-900">Sucesso</span>
                </div>
                <p className="text-2xl font-bold text-green-600 mt-2">{importResult.success}</p>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-medium text-red-900">Erros</span>
                </div>
                <p className="text-2xl font-bold text-red-600 mt-2">{importResult.errors}</p>
              </div>
            </div>

            {/* Details */}
            {importResult.details.length > 0 && (
              <div className="border border-gray-200 rounded-lg p-4 max-h-64 overflow-y-auto">
                <h4 className="text-sm font-medium text-gray-900 mb-2">Detalhes</h4>
                <ul className="space-y-1">
                  {importResult.details.map((detail, index) => (
                    <li
                      key={index}
                      className={`text-sm ${
                        detail.startsWith('✓') ? 'text-green-700' : 'text-red-700'
                      }`}
                    >
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button
                onClick={() => {
                  setImportResult(null)
                  clearPreview()
                }}
                variant="outline"
              >
                Nova Importação
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

