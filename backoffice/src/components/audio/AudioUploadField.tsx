'use client'

import React, { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Music, Loader2, Play, Trash2, AlertCircle } from 'lucide-react'
const uploadAudioWithManipulation = async (file: File) => {
  const mod = await import('@/lib/supabaseStorage')
  return mod.uploadAudioWithManipulation(file)
}
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useAudioBucket } from '@/hooks/useAudioBucket'

interface AudioUploadFieldProps {
  value?: string
  onChange?: (audioUrl: string, duration?: number) => void
  onDelete?: () => void
  label?: string
  required?: boolean
  className?: string
}

export const AudioUploadField: React.FC<AudioUploadFieldProps> = ({
  value,
  onChange,
  onDelete,
  label = 'Ficheiro de Áudio',
  required = false,
  className = ''
}) => {
  const [isUploading, setIsUploading] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isAudioLoaded, setIsAudioLoaded] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const { isInitialized, isLoading, error: bucketError, retry } = useAudioBucket()

  // Helper function to extract filename from URL
  const getFilenameFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url)
      const pathname = urlObj.pathname
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1)
      return decodeURIComponent(filename) || 'audio.mp3'
    } catch {
      // Fallback if URL parsing fails
      const parts = url.split('/')
      const filename = parts[parts.length - 1]
      return decodeURIComponent(filename) || 'audio.mp3'
    }
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    const file = acceptedFiles[0]
    setIsUploading(true)

    try {
      const result = await uploadAudioWithManipulation(file)

      if (result.success && result.url) {
        // Obter duração do áudio
        const duration = await getAudioDuration(file)
        onChange?.(result.url, duration)
        toast.success('Áudio carregado com sucesso!')
      } else {
        toast.error(result.error || 'Erro no upload')
      }
    } catch {
      toast.error('Erro inesperado no upload')
    } finally {
      setIsUploading(false)
    }
  }, [onChange])

  // Função para obter a duração do áudio
  const getAudioDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      const audio = new Audio()
      const url = URL.createObjectURL(file)
      
      audio.addEventListener('loadedmetadata', () => {
        const duration = Math.round(audio.duration)
        URL.revokeObjectURL(url)
        resolve(duration)
      })
      
      audio.addEventListener('error', () => {
        URL.revokeObjectURL(url)
        resolve(0) // Retorna 0 se não conseguir obter a duração
      })
      
      audio.src = url
    })
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Resetar estados locais
    setIsAudioLoaded(false);
    setAudioError(null);
    setIsPlaying(false);
    
    // Notificar o componente pai (resetar URL e duração)
    onChange?.('', 0)
    onDelete?.()
    toast.success('Áudio removido')
  }

  const handleRetry = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    retry();
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac']
    },
    maxFiles: 1,
    disabled: isUploading
  })

  const testAudioUrl = async (url: string) => {
    try {
      console.log('🧪 Testando URL:', url)
      
      const response = await fetch(url, { method: 'HEAD' });
      console.log('📡 Resposta do servidor:', response.status, response.statusText)
      console.log('🔍 Headers da resposta:', Object.fromEntries(response.headers.entries()))
      
      if (response.ok) {
        console.log('✅ URL do áudio é acessível:', response.status, response.statusText);
        return true;
      } else {
        console.error('❌ URL do áudio não é acessível:', response.status, response.statusText);
        
        // Se for erro 400, tentar obter mais detalhes
        if (response.status === 400) {
          try {
            const errorText = await response.text();
            console.error('📝 Detalhes do erro 400:', errorText);
          } catch {
            console.error('❌ Não foi possível ler detalhes do erro 400');
          }
        }
        
        return false;
      }
    } catch (error) {
      console.error('❌ Erro ao testar URL do áudio:', error);
      return false;
    }
  };

  const handlePlayPause = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isPlaying) {
      console.log('⏸️ Pausando reprodução...');
      setIsPlaying(false);
      // NÃO resetar isAudioLoaded nem audioError para manter os controlos visíveis
    } else {
      // Debug: verificar se a URL é válida
      console.log('🎵 Tentando reproduzir áudio:', value);
      if (!value || value === '' || value.trim() === '') {
        toast.error('URL de áudio inválida');
        return;
      }
      
      // Resetar apenas estados de carregamento e erro
      setIsAudioLoaded(false);
      setAudioError(null);
      
      // Ativar reprodução
      console.log('✅ Ativando reprodução...');
      setIsPlaying(true);
      
      // Testar se a URL é acessível em background
      testAudioUrl(value).then(isAccessible => {
        if (!isAccessible) {
          console.error('❌ URL não acessível, mas mantendo reprodução ativa');
          toast.warning('URL pode não ser acessível, mas tentando reproduzir...');
        }
      });
    }
  }

  // Função para lidar com erros de áudio de forma mais robusta
  const handleAudioError = (e: React.SyntheticEvent<HTMLAudioElement, Event>) => {
    const audioElement = e.currentTarget;
    const error = audioElement.error;
    
    console.error('🚨 Erro na reprodução do áudio:', {
      error: error,
      errorCode: error?.code,
      errorMessage: error?.message,
      networkState: audioElement.networkState,
      readyState: audioElement.readyState,
      src: audioElement.src,
      currentSrc: audioElement.currentSrc,
      duration: audioElement.duration,
      currentTime: audioElement.currentTime
    });
    
    console.error('🔗 URL do áudio:', value);
    console.error('📱 Evento completo:', e);
    
    // Tentar obter mais detalhes sobre o erro
    if (error) {
      switch (error.code) {
        case MediaError.MEDIA_ERR_ABORTED:
          console.error('❌ Reprodução abortada pelo utilizador');
          setAudioError('Reprodução abortada');
          break;
        case MediaError.MEDIA_ERR_NETWORK:
          console.error('❌ Erro de rede - verificar CORS ou conectividade');
          setAudioError('Erro de rede - verificar CORS');
          break;
        case MediaError.MEDIA_ERR_DECODE:
          console.error('❌ Erro de decodificação - formato não suportado');
          setAudioError('Formato de áudio não suportado');
          break;
        case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
          console.error('❌ Formato de áudio não suportado');
          setAudioError('Formato de áudio não suportado');
          break;
        default:
          console.error('❌ Erro desconhecido:', error.message);
          setAudioError('Erro desconhecido na reprodução');
      }
    }
    
    setIsAudioLoaded(false);
    toast.error('Erro na reprodução do áudio. Verifique o console para mais detalhes.');
    // NÃO resetar isPlaying automaticamente - deixar o utilizador decidir
  };

  // Função para verificar se o áudio está realmente a funcionar
  const handleAudioLoadStart = () => {
    console.log('🔄 Áudio a carregar...');
    setIsAudioLoaded(false);
    setAudioError(null);
  };

  const handleAudioCanPlay = () => {
    console.log('✅ Áudio pronto para reproduzir');
    setIsAudioLoaded(true);
    setAudioError(null);
    
    // Debug: verificar se o áudio tem duração
    const audioElement = document.querySelector('audio');
    if (audioElement) {
      console.log('📊 Metadados do áudio:', {
        duration: audioElement.duration,
        currentTime: audioElement.currentTime,
        readyState: audioElement.readyState,
        networkState: audioElement.networkState,
        src: audioElement.src,
        currentSrc: audioElement.currentSrc
      });
    }
  };

  const handleAudioPlay = () => {
    console.log('▶️ Áudio iniciou reprodução');
    setIsPlaying(true);
  };

  const handleAudioPause = () => {
    console.log('⏸️ Áudio pausado');
    setIsPlaying(false);
  };

  const handleAudioEnded = () => {
    console.log('🏁 Áudio terminou de reproduzir');
    setIsPlaying(false);
  };

  const handleAudioLoad = () => {
    console.log('📥 Áudio carregado com sucesso');
    setIsAudioLoaded(true);
    setAudioError(null);
  };

  const handleAudioCanPlayThrough = () => {
    console.log('🎯 Áudio pode ser reproduzido completamente');
    setIsAudioLoaded(true);
    setAudioError(null);
  };

  // Resetar estados quando o valor muda
  React.useEffect(() => {
    console.log('🔄 Valor de áudio mudou:', value);
    
    // Resetar apenas estados de carregamento e erro
    setIsAudioLoaded(false);
    setAudioError(null);
    // NÃO resetar isPlaying aqui para manter os controlos visíveis
  }, [value]); // Apenas value como dependência

  return (
    <div className={`space-y-3 ${className}`}>
      {label && (
        <label className="block text-base font-semibold text-gray-800">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Bucket Access Status */}
      {isLoading && (
        <div className="p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
            <span className="text-sm text-blue-700 dark:text-blue-300">
              A verificar acesso ao bucket de áudio...
            </span>
          </div>
        </div>
      )}

      {bucketError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <span className="text-sm text-red-700 dark:text-red-300">
                {bucketError}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="text-red-600 hover:text-red-700"
            >
              Tentar novamente
            </Button>
          </div>
        </div>
      )}

      {/* Upload Area */}
      {(!value || value === '') && isInitialized && !bucketError && (
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
            ${isDragActive 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20' 
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
            }
            ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center space-y-3">
            {isUploading ? (
              <Loader2 className="h-10 w-10 text-blue-500 animate-spin" />
            ) : (
              <Upload className="h-10 w-10 text-gray-400" />
            )}
            
            <div className="space-y-1">
              <div className="text-base font-medium text-gray-700 dark:text-gray-300">
                {isUploading 
                  ? 'A carregar áudio...' 
                  : isDragActive 
                    ? 'Largue o ficheiro aqui' 
                    : 'Clique ou arraste um ficheiro de áudio'
                }
              </div>
              
              {!isUploading && (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Formatos suportados: MP3, WAV, M4A, AAC
                </div>
              )}
            </div>
            
            {!isUploading && (
              <div className="text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full">
                Tamanho máximo: 50MB
              </div>
            )}
          </div>
        </div>
      )}

      {/* Current Audio Display */}
      {value && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Music className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Áudio carregado
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handlePlayPause}
                className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                title={isPlaying ? "Pausar" : "Reproduzir"}
              >
                {isPlaying ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </button>
              
              <button
                type="button"
                onClick={handleDelete}
                className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                title="Eliminar áudio"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          </div>
          
          {/* Filename */}
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 p-2 bg-gray-100 dark:bg-gray-700 rounded break-all overflow-hidden">
            {getFilenameFromUrl(value)}
          </div>
          
          {/* Player de áudio - só quando está a reproduzir */}
          {isPlaying && (
            <div className="space-y-3">
              {/* Erro de áudio */}
              {audioError && (
                <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 p-2 rounded">
                  ❌ Erro: {audioError}
                </div>
              )}
              
              {/* Áudio carregado com sucesso */}
              {isAudioLoaded && !audioError && (
                <div className="text-sm text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/20 p-2 rounded">
                  ✅ Áudio carregado e pronto para reproduzir
                </div>
              )}
              
              {/* Elemento de áudio - só renderizar quando está a reproduzir */}
              <audio 
                key={`audio-${value}`} // Forçar re-render quando URL muda
                controls 
                className="w-full"
                onEnded={handleAudioEnded}
                onPause={handleAudioPause}
                onPlay={handleAudioPlay}
                onLoadStart={handleAudioLoadStart}
                onCanPlay={handleAudioCanPlay}
                onError={handleAudioError}
                onLoad={handleAudioLoad}
                onCanPlayThrough={handleAudioCanPlayThrough}
                preload="metadata"
                crossOrigin="anonymous" // Adicionar CORS
              >
                <source src={value} type="audio/mpeg" />
                <source src={value} type="audio/mp3" />
                <source src={value} type="audio/*" />
                <source src={value} type="audio/wav" />
                <source src={value} type="audio/m4a" />
                <source src={value} type="audio/aac" />
                O seu navegador não suporta o elemento de áudio.
              </audio>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
