'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { X, Image as ImageIcon, AlertCircle, CheckCircle, Search } from 'lucide-react'
import Image from 'next/image'
import { toast } from 'sonner'
import { imageUploadApi } from '@/lib/imageUpload'
import { useImageBucket } from '@/hooks/useImageBucket'
import { ManipulatedImage } from '@/lib/imageManipulation'

// Component to handle image loading errors gracefully
interface ImageWithErrorFallbackProps {
  src: string
  alt: string
  width: number
  height: number
  className?: string
  [key: string]: unknown
}

function ImageWithErrorFallback({ src, alt, width, height, className, ...props }: ImageWithErrorFallbackProps) {
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Validar e limpar o src da imagem
  const cleanSrc = (() => {
    if (!src || typeof src !== 'string') {
      console.log('🔍 ImageWithErrorFallback: Invalid src type or empty:', { src, type: typeof src })
      return ''
    }
    const trimmed = src.trim()
    // Só rejeitar se estiver completamente vazio após trim
    if (!trimmed) {
      console.log('🔍 ImageWithErrorFallback: Empty src after trim:', { src, trimmed })
      return ''
    }
    console.log('🔍 ImageWithErrorFallback: Valid src:', { src, trimmed })
    return trimmed
  })()

  // Se o src não for válido, mostrar erro
  if (!cleanSrc) {
    return (
      <div 
        className={`${className} flex items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300`}
        style={{ width, height }}
      >
        <div className="text-center text-gray-500">
          <AlertCircle className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm">Imagem inválida</p>
        </div>
      </div>
    )
  }

  if (hasError) {
    return (
      <div 
        className={`${className} flex items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300`}
        style={{ width, height }}
      >
        <div className="text-center text-gray-500">
          <AlertCircle className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm">Imagem inválida</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      {isLoading && (
        <div 
          className={`${className} flex items-center justify-center bg-gray-100`}
          style={{ width, height }}
        >
          <div className="text-gray-500">Carregando...</div>
        </div>
      )}
      <Image
        src={cleanSrc}
        alt={alt}
        width={width}
        height={height}
        className={`${className} ${isLoading ? 'opacity-0 absolute' : 'opacity-100'}`}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setHasError(true)
          setIsLoading(false)
        }}
        {...props}
      />
    </div>
  )
}

interface ImageUploadFieldProps {
  label: string
  value: string
  onChange: (url: string) => void
  required?: boolean
  searchTitle?: string | undefined // Título da história para pesquisa no Google Images
}

export function ImageUploadField({ label, value, onChange, required = false, searchTitle }: ImageUploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [manipulationInfo, setManipulationInfo] = useState<ManipulatedImage | null>(null)
  const { isInitialized, isLoading, error: bucketError, retry } = useImageBucket()

  // Função para gerar link de pesquisa no Google Images
  const getGoogleImagesSearchUrl = (title?: string) => {
    const searchTerm = (title && typeof title === 'string' && title.trim()) ? title.trim() : 'história de Lisboa'
    const encodedTitle = encodeURIComponent(searchTerm)
    return `https://www.google.com/search?q=${encodedTitle}&tbm=isch`
  }

  // Garantir que searchTitle é sempre uma string válida
  const safeSearchTitle = (searchTitle && typeof searchTitle === 'string' && searchTitle.trim()) ? searchTitle.trim() : 'história de Lisboa'

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    const file = acceptedFiles[0]
    setIsUploading(true)
    setUploadProgress(0)
    setManipulationInfo(null) // Reset

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 100)

      const result = await imageUploadApi.uploadImage(file)
      console.log('🔍 ImageUploadField: Upload result:', result)

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (result.success && result.url) {
        console.log('🔍 ImageUploadField: Setting image URL:', result.url)
        onChange(result.url)
        
        // Mostrar info de manipulação se disponível
        if (result.manipulationInfo) {
          setManipulationInfo(result.manipulationInfo)
          toast.success(`Imagem carregada e otimizada! Reduzida em ${result.manipulationInfo.compressionRatio}%`)
        } else {
          toast.success('Imagem carregada com sucesso!')
        }
      } else {
        console.log('🔍 ImageUploadField: Upload failed:', result.error)
        toast.error(result.error || 'Erro ao carregar imagem')
      }
    } catch (error) {
      console.error('Erro no upload da imagem:', error)
      toast.error('Erro inesperado ao carregar imagem')
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }, [onChange])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']
    },
    maxFiles: 1,
    disabled: isUploading || !isInitialized
  })

  const handleDelete = async () => {
    if (!value) return

    try {
      const result = await imageUploadApi.deleteImage(value)
      
      if (result.success) {
        onChange('')
        toast.success('Imagem eliminada com sucesso!')
      } else {
        toast.error(result.error || 'Erro ao eliminar imagem')
      }
    } catch (error) {
      console.error('Erro ao eliminar imagem:', error)
      toast.error('Erro inesperado ao eliminar imagem')
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-2">
        <label className="block text-base font-semibold text-gray-800">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="animate-pulse">
          <div className="h-32 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    )
  }

  // Error state
  if (bucketError) {
    return (
      <div className="space-y-2">
        <label className="block text-base font-semibold text-gray-800">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <div>
              <p className="text-sm font-medium text-red-800">Erro ao inicializar bucket de imagens</p>
              <p className="text-sm text-red-600">{bucketError}</p>
            </div>
          </div>
          <button
            onClick={retry}
            className="mt-3 px-3 py-2 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 rounded-lg transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  // Determinar se devemos mostrar a área de upload ou o preview
  const hasValidImage = value && value.trim() && value.trim() !== ''
  const showUploadArea = !hasValidImage && isInitialized && !bucketError

  return (
    <div className="space-y-2">
      <label className="block text-base font-semibold text-gray-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      
      {/* Upload Area */}
      {showUploadArea && (
        <div className="space-y-4">
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200
              ${isDragActive 
                ? 'border-blue-400 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
              }
              ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <input {...getInputProps()} />
            
            {isUploading ? (
              <div className="space-y-3">
                <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">A carregar imagem...</p>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{uploadProgress}%</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
                  <ImageIcon className="h-8 w-8 text-gray-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {isDragActive ? 'Largar imagem aqui' : 'Clique para selecionar ou arraste uma imagem'}
                  </p>
                  <p className="text-xs text-gray-500">
                    Apenas upload de ficheiros • JPG, PNG, GIF, WebP, SVG até 20MB
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Google Images Search Link */}
          <div className="text-center">
            <a
              href={getGoogleImagesSearchUrl(searchTitle)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <Search className="h-4 w-4" />
              <span>Pesquisar imagens para &quot;{safeSearchTitle}&quot;</span>
            </a>
          </div>
        </div>
      )}

      {/* Preview */}
      {hasValidImage && (
        <div className="space-y-3">
          <div className="relative inline-block">
            <ImageWithErrorFallback
              src={value}
              alt="Preview"
              width={200}
              height={200}
              className="max-w-full h-auto max-h-48 rounded-lg border border-gray-200"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center space-x-2 px-3 py-2 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
              <span className="text-sm font-medium">Eliminar imagem</span>
            </button>
            
            <div className="flex items-center space-x-2 text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm">Imagem carregada</span>
            </div>
          </div>

          {/* Info de manipulação */}
          {manipulationInfo && (
            <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center space-x-2 text-blue-800">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Imagem otimizada</span>
              </div>
              <div className="mt-1 text-xs text-blue-600 space-y-1">
                <div>Reduzida em {manipulationInfo.compressionRatio}%</div>
                <div>Dimensões: {manipulationInfo.dimensions.width}x{manipulationInfo.dimensions.height}px</div>
                <div>Tamanho: {(manipulationInfo.compressedSize / 1024 / 1024).toFixed(2)}MB</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
