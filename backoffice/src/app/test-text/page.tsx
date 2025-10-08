'use client'

import { useState } from 'react'
import { TextUploadField } from '@/components/text/TextUploadField'
import { Button } from '@/components/ui/button'
import { FileText, Upload, Trash2, Eye, ExternalLink } from 'lucide-react'

export default function TestTextPage() {
  const [uploadedUrl, setUploadedUrl] = useState<string>('')
  const [previewContent, setPreviewContent] = useState<string>('')
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)

  const handlePreview = async () => {
    if (!uploadedUrl) return
    
    setIsPreviewOpen(true)
    setIsLoadingPreview(true)
    
    try {
      const response = await fetch(uploadedUrl)
      if (response.ok) {
        const content = await response.text()
        setPreviewContent(content)
      } else {
        setPreviewContent('Erro ao carregar o conteúdo do ficheiro.')
      }
    } catch {
      setPreviewContent('Erro ao carregar o conteúdo do ficheiro.')
    } finally {
      setIsLoadingPreview(false)
    }
  }

  const handleClear = () => {
    setUploadedUrl('')
    setPreviewContent('')
    setIsPreviewOpen(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Teste de Upload de Ficheiros de Texto</h1>
          <p className="text-gray-600">
            Teste a funcionalidade de upload de ficheiros de texto para o bucket &quot;Text&quot; do Supabase
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                <Upload className="h-5 w-5 text-blue-600" />
                <span>Upload de Ficheiro</span>
              </h3>
                                <p className="text-sm text-gray-600 mt-1">
                Arraste e largue um ficheiro de texto ou clique para seleccionar
              </p>
            </div>
            <div className="p-6">
              <TextUploadField
                label="Ficheiro de Texto"
                value={uploadedUrl}
                onChange={setUploadedUrl}
                required={false}
              />
              
              {uploadedUrl && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <FileText className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Ficheiro carregado com sucesso!</span>
                  </div>
                  <p className="text-xs text-green-600 break-all">{uploadedUrl}</p>
                </div>
              )}
            </div>
          </div>

          {/* Actions Section */}
          <div className="bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                <FileText className="h-5 w-5 text-green-600" />
                <span>Ações</span>
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Gerir o ficheiro carregado
              </p>
            </div>
            <div className="p-6 space-y-3">
              {uploadedUrl ? (
                <>
                  <Button
                    onClick={handlePreview}
                    className="w-full"
                    variant="outline"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Pré-visualizar Conteúdo
                  </Button>
                  
                  <a
                    href={uploadedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full"
                  >
                    <Button className="w-full" variant="outline">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Abrir em Nova Aba
                    </Button>
                  </a>
                  
                  <Button
                    onClick={handleClear}
                    className="w-full"
                    variant="destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Limpar
                  </Button>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p>Carregue um ficheiro para ver as acções disponíveis</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Info Section */}
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 mt-8">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Informações sobre o Bucket &quot;Text&quot;</h3>
            <p className="text-sm text-gray-600 mt-1">
              Configuração e limitações do sistema de upload
            </p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Tipos de Ficheiro Suportados</h4>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li>• Texto simples (.txt)</li>
                  <li>• Markdown (.md)</li>
                  <li>• HTML (.html)</li>
                  <li>• JSON (.json)</li>
                  <li>• XML (.xml)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Limitações</h4>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li>• Tamanho máximo: 10MB</li>
                  <li>• Bucket: &quot;Text&quot; no Supabase</li>
                  <li>• Visibilidade: Pública</li>
                  <li>• Autenticação: Necessária</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl max-h-[80vh] w-full mx-4">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Pré-visualização do Conteúdo</h3>
              <Button
                onClick={() => setIsPreviewOpen(false)}
                variant="ghost"
                size="sm"
              >
                ✕
              </Button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-auto">
              {isLoadingPreview ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-gray-500">A carregar conteúdo...</span>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 p-4 rounded-lg border">
                  {previewContent}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
