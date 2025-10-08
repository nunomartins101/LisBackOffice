import { useState, useEffect } from 'react'
import { imageUploadApi } from '@/lib/imageUpload'

export function useImageBucket() {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const initializeBucket = async () => {
      try {
        setIsLoading(true)
        setError(null)
        
        const result = await imageUploadApi.checkBucketAccess()
        
        if (result.success) {
          setIsInitialized(true)
        } else {
          setError(result.error || 'Erro ao verificar acesso ao bucket de imagens')
        }
      } catch (err) {
        setError('Erro inesperado ao inicializar bucket de imagens')
        console.error('Erro ao inicializar bucket de imagens:', err)
      } finally {
        setIsLoading(false)
      }
    }

    initializeBucket()
  }, [])

  const retry = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const result = await imageUploadApi.checkBucketAccess()
      
      if (result.success) {
        setIsInitialized(true)
      } else {
        setError(result.error || 'Erro ao verificar acesso ao bucket de imagens')
      }
    } catch (err) {
      setError('Erro inesperado ao inicializar bucket de imagens')
      console.error('Erro ao inicializar bucket de imagens:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return {
    isInitialized,
    isLoading,
    error,
    retry
  }
}
