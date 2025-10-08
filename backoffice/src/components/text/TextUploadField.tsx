'use client'

import React, { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, FileText, Loader2, Eye, Trash2, AlertCircle } from 'lucide-react'
import { textUploadApi } from '@/lib/textUpload'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useTextBucket } from '@/hooks/useTextBucket'

interface TextUploadFieldProps {
  value?: string
  onChange?: (textUrl: string) => void
  onDelete?: () => void
  label?: string
  required?: boolean
  className?: string
}

export const TextUploadField: React.FC<TextUploadFieldProps> = ({
  value,
  onChange,
  onDelete,
  label = 'Ficheiro de Texto',
  required = false,
  className = ''
}) => {
  const [isUploading, setIsUploading] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [previewContent, setPreviewContent] = useState<string>('')
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const { isInitialized, isLoading, error: bucketError, retry } = useTextBucket()

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    const file = acceptedFiles[0]
    setIsUploading(true)

    try {
      const result = await textUploadApi.uploadText(file)

      if (result.success && result.url) {
        onChange?.(result.url)
        toast.success('Ficheiro de texto carregado com sucesso!')
      } else {
        toast.error(result.error || 'Erro no upload')
      }
    } catch {
      toast.error('Erro inesperado no upload')
    } finally {
      setIsUploading(false)
    }
  }, [onChange])

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Resetar estados locais
    setPreviewContent('');
    setIsPreviewOpen(false);
    
    // Notificar o componente pai
    onChange?.('')
    onDelete?.()
    toast.success('Ficheiro de texto removido')
  }

  const handleRetry = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    retry();
  }

  const handlePreview = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!value || value === '') return;
    
    setIsPreviewOpen(true);
    setIsLoadingPreview(true);
    
    try {
      const response = await fetch(value);
      if (response.ok) {
        const content = await response.text();
        setPreviewContent(content);
      } else {
        setPreviewContent('Erro ao carregar o conteúdo do ficheiro.');
      }
    } catch {
      setPreviewContent('Erro ao carregar o conteúdo do ficheiro.');
    } finally {
      setIsLoadingPreview(false);
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/*': ['.txt', '.md', '.html', '.json', '.xml']
    },
    maxFiles: 1,
    disabled: isUploading
  })

  if (isLoading) {
    return (
      <div className={`space-y-2 ${className}`}>
        <label className="block text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="flex items-center justify-center h-20 border-2 border-dashed border-gray-300 rounded-lg">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">A inicializar bucket...</span>
        </div>
      </div>
    )
  }

  if (bucketError) {
    return (
      <div className={`space-y-2 ${className}`}>
        <label className="block text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="flex items-center justify-center h-20 border-2 border-dashed border-red-300 rounded-lg bg-red-50">
          <AlertCircle className="h-6 w-6 text-red-500" />
          <div className="ml-2 text-sm text-red-600">
            <p>Erro ao inicializar bucket</p>
            <p className="text-xs">{bucketError}</p>
          </div>
          <Button
            onClick={handleRetry}
            variant="outline"
            size="sm"
            className="ml-3"
          >
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }

  if (!isInitialized) {
    return (
      <div className={`space-y-2 ${className}`}>
        <label className="block text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="flex items-center justify-center h-20 border-2 border-dashed border-gray-300 rounded-lg">
          <span className="text-sm text-gray-500">Bucket não inicializado</span>
        </div>
      </div>
    )
  }

  // Helper function to extract filename from URL
  const getFilenameFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url)
      const pathname = urlObj.pathname
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1)
      return decodeURIComponent(filename) || 'ficheiro.txt'
    } catch {
      // Fallback if URL parsing fails
      const parts = url.split('/')
      const filename = parts[parts.length - 1]
      return decodeURIComponent(filename) || 'ficheiro.txt'
    }
  }

  if (value && value !== '') {
    return (
      <div className={`space-y-2 ${className}`}>
        <label className="block text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="flex items-center space-x-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <FileText className="h-5 w-5 text-green-600" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-green-800 truncate">
              Ficheiro carregado
            </p>
            <p className="text-xs text-green-600 truncate">
              {getFilenameFromUrl(value)}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePreview}
              className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
              title="Pré-visualizar conteúdo"
            >
              <Eye className="h-5 w-5" />
            </button>

            <button
              onClick={handleDelete}
              className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              title="Remover ficheiro"
            >
              <Trash2 className="h-5 w-5" />
            </button>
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
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="p-4 max-h-[60vh] overflow-auto">
                {isLoadingPreview ? (
                  <div className="flex items-center justify-center h-32">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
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

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
        } ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        {isUploading ? (
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <span className="ml-2 text-blue-600">A carregar...</span>
          </div>
        ) : (
          <div>
            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              {isDragActive
                ? 'Largue o ficheiro aqui...'
                : 'Arraste e largue um ficheiro de texto aqui, ou clique para selecionar'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Suporta: .txt, .md, .html, .json, .xml (máx. 10MB)
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
