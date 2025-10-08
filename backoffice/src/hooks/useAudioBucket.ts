import { useEffect, useState } from 'react'
import { checkAudioBucketAccess } from '@/lib/supabaseStorage'

export const useAudioBucket = () => {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const initBucket = async () => {
      try {
        setIsLoading(true)
        setError(null)
        
        const result = await checkAudioBucketAccess()
        
        if (result.success) {
          setIsInitialized(true)
        } else {
          setError(result.error || 'Erro ao inicializar bucket de áudio')
        }
      } catch (err) {
        setError('Erro inesperado ao inicializar bucket')
        console.error('Erro ao inicializar bucket:', err)
      } finally {
        setIsLoading(false)
      }
    }

    initBucket()
  }, [])

  return {
    isInitialized,
    isLoading,
    error,
          retry: () => {
        setIsLoading(true)
        setError(null)
        checkAudioBucketAccess()
          .then(result => {
            if (result.success) {
              setIsInitialized(true)
            } else {
              setError(result.error || 'Erro ao verificar bucket de áudio')
            }
          })
          .catch(err => {
            setError('Erro inesperado ao verificar bucket')
            console.error('Erro ao verificar bucket:', err)
          })
          .finally(() => setIsLoading(false))
      }
  }
}
