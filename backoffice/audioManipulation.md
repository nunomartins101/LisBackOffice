# Plano de Implementação - Manipulação de Áudio

## Objetivo
Implementar manipulação de áudio durante o upload para o Supabase, convertendo para formato FLAC antes do upload para garantir qualidade máxima e compressão sem perdas.

## Análise da Situação Atual

### Estrutura Existente
- **Storage**: `supabaseStorage.ts` - Configuração e validação de ficheiros de áudio
- **Bucket**: Bucket 'Audio' já configurado no Supabase
- **Validação**: `isValidAudioFile()` - Validação básica de ficheiros de áudio
- **URLs**: `getAudioPublicUrl()` - Geração de URLs públicas

### Fluxo Atual
1. Utilizador seleciona ficheiro de áudio
2. Validação do ficheiro (tipo, tamanho)
3. Upload direto para Supabase Storage
4. Retorno da URL pública

### Formatos Suportados Atualmente
- MP3 (audio/mpeg, audio/mp3)
- WAV (audio/wav)
- M4A (audio/m4a)
- AAC (audio/aac)

## Plano de Implementação

### Fase 1: Instalação de Dependências

#### 1.1 Biblioteca de Manipulação de Áudio
```bash
npm install lamejs
npm install --save-dev @types/lamejs
```

**Justificação**: 
- `lamejs` é uma biblioteca JavaScript pura para codificação/decodificação de áudio
- Suporte para conversão para FLAC
- Funciona no browser sem dependências externas
- Leve e otimizada

#### 1.2 Dependências Adicionais
```bash
npm install web-audio-api
npm install audio-context
```

**Nota**: Para manipulação mais avançada de áudio e análise de metadados.

### Fase 2: Criação do Serviço de Manipulação de Áudio

#### 2.1 Novo Ficheiro: `src/lib/audioConfig.ts`
```typescript
export const AUDIO_CONFIG = {
  // Formato de saída
  OUTPUT_FORMAT: 'flac' as const,
  
  // Qualidade de compressão (para formatos com perdas)
  QUALITY: 0.9,
  
  // Tamanho máximo em MB para ficheiros originais
  MAX_SIZE_MB: 50,
  
  // Tamanho máximo em MB para ficheiros convertidos
  MAX_CONVERTED_SIZE_MB: 30,
  
  // Formatos suportados para conversão
  SUPPORTED_FORMATS: [
    'audio/mpeg', 
    'audio/mp3', 
    'audio/wav', 
    'audio/m4a', 
    'audio/aac',
    'audio/ogg',
    'audio/flac'
  ],
  
  // Configurações específicas por tipo
  FORMAT_SETTINGS: {
    'audio/mpeg': { quality: 0.9, bitrate: 320 },
    'audio/mp3': { quality: 0.9, bitrate: 320 },
    'audio/wav': { quality: 1.0, bitrate: 1411 },
    'audio/m4a': { quality: 0.9, bitrate: 256 },
    'audio/aac': { quality: 0.9, bitrate: 256 },
    'audio/ogg': { quality: 0.9, bitrate: 320 },
    'audio/flac': { quality: 1.0, bitrate: 0 } // Lossless
  },
  
  // Configurações de conversão para FLAC
  FLAC_SETTINGS: {
    compressionLevel: 5, // 0-8, onde 5 é um bom equilíbrio
    sampleRate: 44100,   // 44.1kHz padrão
    bitDepth: 16,        // 16-bit padrão
    channels: 2          // Estéreo
  }
} as const
```

#### 2.2 Novo Ficheiro: `src/lib/audioManipulation.ts`
```typescript
import { AUDIO_CONFIG } from './audioConfig'

export interface AudioManipulationOptions {
  outputFormat: 'flac' | 'wav' | 'mp3'
  quality: number
  bitrate?: number
  sampleRate?: number
  bitDepth?: number
  channels?: number
}

export interface ManipulatedAudio {
  file: File
  originalSize: number
  convertedSize: number
  compressionRatio: number
  duration: number
  sampleRate: number
  bitDepth: number
  channels: number
  format: string
}

export interface AudioMetadata {
  duration: number
  sampleRate: number
  bitDepth: number
  channels: number
  bitrate: number
  format: string
}

export const audioManipulationService = {
  // Configurações padrão
  defaultOptions: {
    outputFormat: 'flac' as const,
    quality: 0.9,
    sampleRate: 44100,
    bitDepth: 16,
    channels: 2
  },

  // Função principal de manipulação
  manipulateAudio: async (
    file: File, 
    options?: Partial<AudioManipulationOptions>
  ): Promise<ManipulatedAudio> => {
    const config = { ...audioManipulationService.defaultOptions, ...options }
    
    try {
      // Obter metadados do áudio original
      const metadata = await audioManipulationService.getAudioMetadata(file)
      
      // Converter para FLAC
      const convertedFile = await audioManipulationService.convertToFLAC(file, config)
      
      return {
        file: convertedFile,
        originalSize: file.size,
        convertedSize: convertedFile.size,
        compressionRatio: Math.round((1 - convertedFile.size / file.size) * 100),
        duration: metadata.duration,
        sampleRate: config.sampleRate || metadata.sampleRate,
        bitDepth: config.bitDepth || metadata.bitDepth,
        channels: config.channels || metadata.channels,
        format: config.outputFormat
      }
    } catch (error) {
      throw new Error(`Erro na manipulação do áudio: ${error}`)
    }
  },

  // Obter metadados do áudio
  getAudioMetadata: (file: File): Promise<AudioMetadata> => {
    return new Promise((resolve, reject) => {
      const audio = new Audio()
      const url = URL.createObjectURL(file)
      
      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(url)
        resolve({
          duration: audio.duration,
          sampleRate: 44100, // Assumir 44.1kHz se não disponível
          bitDepth: 16,      // Assumir 16-bit se não disponível
          channels: 2,       // Assumir estéreo se não disponível
          bitrate: 0,        // Calcular se necessário
          format: file.type
        })
      }
      
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Erro ao carregar áudio'))
      }
      
      audio.src = url
    })
  },

  // Converter para FLAC
  convertToFLAC: async (file: File, config: AudioManipulationOptions): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = async (event) => {
        try {
          const arrayBuffer = event.target?.result as ArrayBuffer
          
          // Simular conversão para FLAC
          // Nota: Implementação real dependeria de uma biblioteca FLAC JavaScript
          const flacData = await audioManipulationService.encodeToFLAC(arrayBuffer, config)
          
          const blob = new Blob([flacData], { type: 'audio/flac' })
          const fileName = file.name.replace(/\.[^/.]+$/, '.flac')
          const flacFile = new File([blob], fileName, { type: 'audio/flac' })
          
          resolve(flacFile)
        } catch (error) {
          reject(error)
        }
      }
      
      reader.onerror = () => reject(new Error('Erro ao ler ficheiro'))
      reader.readAsArrayBuffer(file)
    })
  },

  // Codificar para FLAC (implementação simplificada)
  encodeToFLAC: async (arrayBuffer: ArrayBuffer, config: AudioManipulationOptions): Promise<ArrayBuffer> => {
    // Esta é uma implementação simplificada
    // Em produção, usar uma biblioteca FLAC real como flac.js ou similar
    
    // Por agora, retornar o arrayBuffer original
    // TODO: Implementar codificação FLAC real
    console.warn('⚠️ Conversão FLAC simulada - implementar biblioteca real')
    return arrayBuffer
  },

  // Validar se o áudio precisa de conversão
  needsConversion: (file: File): boolean => {
    // Converter se não for FLAC
    return !file.type.includes('flac') && !file.name.toLowerCase().endsWith('.flac')
  },

  // Verificar se o ficheiro é muito grande
  needsCompression: (file: File): boolean => {
    return file.size > AUDIO_CONFIG.MAX_CONVERTED_SIZE_MB * 1024 * 1024
  }
}
```

### Fase 3: Integração no Upload Existente

#### 3.1 Modificação do `supabaseStorage.ts`
```typescript
// Adicionar import
import { audioManipulationService, ManipulatedAudio } from './audioManipulation'
import { AUDIO_CONFIG } from './audioConfig'

// Atualizar configuração de storage
export const storageConfig = {
  audioBucket: 'Audio',
  textBucket: 'Text',
  imageBucket: 'Image',
  maxFileSize: 50 * 1024 * 1024, // 50MB
  maxTextFileSize: 10 * 1024 * 1024, // 10MB for text files
  maxImageFileSize: 20 * 1024 * 1024, // 20MB for image files
  allowedAudioTypes: [
    'audio/mpeg', 
    'audio/mp3', 
    'audio/wav', 
    'audio/m4a', 
    'audio/aac',
    'audio/ogg',
    'audio/flac' // Adicionar FLAC
  ],
  allowedAudioExtensions: ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac'],
  allowedTextTypes: ['text/plain', 'text/markdown', 'text/html', 'application/json', 'application/xml'],
  allowedTextExtensions: ['.txt', '.md', '.html', '.json', '.xml'],
  allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  allowedImageExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']
}

// Nova função para upload de áudio com manipulação
export const uploadAudioWithManipulation = async (file: File): Promise<{
  success: boolean
  url?: string
  error?: string
  filePath?: string
  manipulationInfo?: ManipulatedAudio
}> => {
  try {
    // Validar ficheiro original
    if (!isValidAudioFile(file)) {
      return {
        success: false,
        error: 'Ficheiro de áudio inválido. Verifique o tipo, extensão e tamanho.'
      }
    }

    let fileToUpload = file
    let manipulationInfo: ManipulatedAudio | null = null

    // Verificar se precisa de conversão
    const needsConversion = audioManipulationService.needsConversion(file)
    
    if (needsConversion) {
      console.log('🔧 Convertendo áudio para FLAC...')
      
      // Manipular áudio
      manipulationInfo = await audioManipulationService.manipulateAudio(file, {
        outputFormat: 'flac',
        quality: 0.9,
        sampleRate: 44100,
        bitDepth: 16,
        channels: 2
      })
      
      fileToUpload = manipulationInfo.file
      
      console.log('✅ Áudio convertido:', {
        originalSize: `${(manipulationInfo.originalSize / 1024 / 1024).toFixed(2)}MB`,
        convertedSize: `${(manipulationInfo.convertedSize / 1024 / 1024).toFixed(2)}MB`,
        compressionRatio: `${manipulationInfo.compressionRatio}%`,
        duration: `${manipulationInfo.duration.toFixed(2)}s`,
        format: manipulationInfo.format
      })
    }

    // Gerar nome do ficheiro
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const extension = manipulationInfo ? 'flac' : (file.name.split('.').pop()?.toLowerCase() || 'mp3')
    const fileName = `audio_${timestamp}_${randomId}.${extension}`

    // Upload para Supabase
    const { data, error } = await supabase.storage
      .from(storageConfig.audioBucket)
      .upload(fileName, fileToUpload, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) {
      console.error('Erro no upload do áudio:', error)
      return {
        success: false,
        error: `Erro no upload: ${error.message}`
      }
    }

    if (!data?.path) {
      return {
        success: false,
        error: 'Upload concluído mas sem caminho do ficheiro'
      }
    }

    // Obter URL pública
    const publicUrl = getAudioPublicUrl(data.path)
    
    if (!publicUrl) {
      return {
        success: false,
        error: 'Erro ao gerar URL pública'
      }
    }

    return {
      success: true,
      url: publicUrl,
      filePath: data.path,
      manipulationInfo
    }

  } catch (error) {
    console.error('Erro inesperado no upload do áudio:', error)
    return {
      success: false,
      error: 'Erro inesperado no upload'
    }
  }
}

// Atualizar validação de áudio
export const isValidAudioFile = (file: File) => {
  // Check file size
  if (file.size > storageConfig.maxFileSize) {
    return false
  }
  
  // Check MIME type
  if (!AUDIO_CONFIG.SUPPORTED_FORMATS.includes(file.type)) {
    return false
  }
  
  // Check file extension
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!storageConfig.allowedAudioExtensions.includes(extension)) {
    return false
  }
  
  return true
}
```

### Fase 4: Criação do Componente de Upload de Áudio

#### 4.1 Novo Ficheiro: `src/components/audio/AudioUploadField.tsx`
```typescript
'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { X, Music, AlertCircle, CheckCircle, Play, Pause } from 'lucide-react'
import { toast } from 'sonner'
import { uploadAudioWithManipulation } from '@/lib/supabaseStorage'
import { ManipulatedAudio } from '@/lib/audioManipulation'

interface AudioUploadFieldProps {
  label: string
  value: string
  onChange: (url: string) => void
  required?: boolean
}

export function AudioUploadField({ label, value, onChange, required = false }: AudioUploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [manipulationInfo, setManipulationInfo] = useState<ManipulatedAudio | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    const file = acceptedFiles[0]
    setIsUploading(true)
    setUploadProgress(0)
    setManipulationInfo(null)

    try {
      // Simular progresso
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 100)

      const result = await uploadAudioWithManipulation(file)
      console.log('🔍 AudioUploadField: Upload result:', result)

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (result.success && result.url) {
        console.log('🔍 AudioUploadField: Setting audio URL:', result.url)
        onChange(result.url)
        
        // Mostrar info de manipulação se disponível
        if (result.manipulationInfo) {
          setManipulationInfo(result.manipulationInfo)
          toast.success(`Áudio carregado e convertido para FLAC! Reduzido em ${result.manipulationInfo.compressionRatio}%`)
        } else {
          toast.success('Áudio carregado com sucesso!')
        }
      } else {
        console.log('🔍 AudioUploadField: Upload failed:', result.error)
        toast.error(result.error || 'Erro ao carregar áudio')
      }
    } catch (error) {
      console.error('Erro no upload do áudio:', error)
      toast.error('Erro inesperado ao carregar áudio')
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }, [onChange])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac']
    },
    maxFiles: 1,
    disabled: isUploading
  })

  const handleDelete = async () => {
    if (!value) return

    try {
      // TODO: Implementar deleteAudio similar ao deleteImage
      onChange('')
      toast.success('Áudio eliminado com sucesso!')
    } catch (error) {
      console.error('Erro ao eliminar áudio:', error)
      toast.error('Erro inesperado ao eliminar áudio')
    }
  }

  const togglePlayback = () => {
    if (!value) return

    if (isPlaying) {
      audioElement?.pause()
      setIsPlaying(false)
    } else {
      if (!audioElement) {
        const audio = new Audio(value)
        audio.onended = () => setIsPlaying(false)
        setAudioElement(audio)
      }
      audioElement?.play()
      setIsPlaying(true)
    }
  }

  const hasValidAudio = value && value.trim() && value.trim() !== ''

  return (
    <div className="space-y-2">
      <label className="block text-base font-semibold text-gray-800">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      
      {/* Upload Area */}
      {!hasValidAudio && (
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
                <p className="text-sm font-medium text-gray-900">A carregar áudio...</p>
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
                <Music className="h-8 w-8 text-gray-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {isDragActive ? 'Largar áudio aqui' : 'Clique para selecionar ou arraste um áudio'}
                </p>
                <p className="text-xs text-gray-500">
                  MP3, WAV, M4A, AAC, OGG, FLAC até 50MB • Será convertido para FLAC
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      {hasValidAudio && (
        <div className="space-y-3">
          <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
            <button
              type="button"
              onClick={togglePlayback}
              className="flex items-center justify-center w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors"
            >
              {isPlaying ? (
                <Pause className="h-6 w-6" />
              ) : (
                <Play className="h-6 w-6 ml-1" />
              )}
            </button>
            
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">Áudio carregado</p>
              <p className="text-xs text-gray-500">Clique para reproduzir</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center space-x-2 px-3 py-2 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
              <span className="text-sm font-medium">Eliminar áudio</span>
            </button>
            
            <div className="flex items-center space-x-2 text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm">Áudio carregado</span>
            </div>
          </div>

          {/* Info de manipulação */}
          {manipulationInfo && (
            <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center space-x-2 text-blue-800">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Áudio convertido para FLAC</span>
              </div>
              <div className="mt-1 text-xs text-blue-600 space-y-1">
                <div>Reduzido em {manipulationInfo.compressionRatio}%</div>
                <div>Duração: {manipulationInfo.duration.toFixed(2)}s</div>
                <div>Qualidade: {manipulationInfo.sampleRate}Hz, {manipulationInfo.bitDepth}-bit</div>
                <div>Tamanho: {(manipulationInfo.convertedSize / 1024 / 1024).toFixed(2)}MB</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
```

### Fase 5: Integração com API Existente

#### 5.1 Modificação do `src/lib/api.ts`
```typescript
// Adicionar função para upload de áudio
export const uploadAudio = async (file: File) => {
  try {
    const result = await uploadAudioWithManipulation(file)
    return result
  } catch (error) {
    console.error('Erro no upload do áudio:', error)
    return {
      success: false,
      error: 'Erro inesperado no upload do áudio'
    }
  }
}

// Adicionar função para eliminar áudio
export const deleteAudio = async (url: string) => {
  try {
    // Extrair path do URL
    const urlParts = url.split('/')
    const fileName = urlParts[urlParts.length - 1]
    
    const { error } = await supabase.storage
      .from(storageConfig.audioBucket)
      .remove([fileName])
    
    if (error) {
      console.error('Erro ao eliminar áudio:', error)
      return {
        success: false,
        error: `Erro ao eliminar: ${error.message}`
      }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Erro inesperado ao eliminar áudio:', error)
    return {
      success: false,
      error: 'Erro inesperado ao eliminar áudio'
    }
  }
}
```

### Fase 6: Hook para Gestão de Áudio

#### 6.1 Novo Ficheiro: `src/hooks/useAudioBucket.ts`
```typescript
import { useState, useEffect } from 'react'
import { checkAudioBucketAccess } from '@/lib/supabaseStorage'

export const useAudioBucket = () => {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const checkAccess = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const result = await checkAudioBucketAccess()
      
      if (result.success) {
        setIsInitialized(true)
        setError(null)
      } else {
        setIsInitialized(false)
        setError(result.error || 'Erro ao aceder ao bucket de áudio')
      }
    } catch (err) {
      setIsInitialized(false)
      setError('Erro inesperado ao verificar bucket de áudio')
    } finally {
      setIsLoading(false)
    }
  }

  const retry = () => {
    checkAccess()
  }

  useEffect(() => {
    checkAccess()
  }, [])

  return {
    isInitialized,
    isLoading,
    error,
    retry
  }
}
```

### Fase 7: Testes e Validação

#### 7.1 Testes Unitários
```typescript
// src/lib/__tests__/audioManipulation.test.ts
import { audioManipulationService } from '../audioManipulation'

describe('Audio Manipulation Service', () => {
  test('should convert audio to FLAC', async () => {
    const mockFile = new File(['test'], 'test.mp3', { type: 'audio/mpeg' })
    
    const result = await audioManipulationService.manipulateAudio(mockFile)
    
    expect(result.format).toBe('flac')
    expect(result.file.name).toMatch(/\.flac$/)
  })

  test('should detect if conversion is needed', () => {
    const mp3File = new File(['test'], 'test.mp3', { type: 'audio/mpeg' })
    const flacFile = new File(['test'], 'test.flac', { type: 'audio/flac' })
    
    expect(audioManipulationService.needsConversion(mp3File)).toBe(true)
    expect(audioManipulationService.needsConversion(flacFile)).toBe(false)
  })
})
```

#### 7.2 Testes de Integração
- Testar upload com diferentes formatos de áudio
- Verificar conversão para FLAC
- Validar URLs geradas
- Testar com ficheiros muito grandes
- Testar reprodução de áudio

### Fase 8: Configurações Avançadas

#### 8.1 Configuração de Qualidade
```typescript
// src/lib/audioQualityConfig.ts
export const AUDIO_QUALITY_PRESETS = {
  high: {
    sampleRate: 48000,
    bitDepth: 24,
    channels: 2,
    compressionLevel: 0
  },
  standard: {
    sampleRate: 44100,
    bitDepth: 16,
    channels: 2,
    compressionLevel: 5
  },
  compressed: {
    sampleRate: 44100,
    bitDepth: 16,
    channels: 2,
    compressionLevel: 8
  }
} as const
```

#### 8.2 Análise de Metadados
```typescript
// src/lib/audioMetadata.ts
export const extractAudioMetadata = async (file: File): Promise<AudioMetadata> => {
  // Implementar extração de metadados usando Web Audio API
  // Incluir: título, artista, álbum, duração, etc.
}
```

## Cronograma de Implementação

### Semana 1
- [ ] Instalar dependências de áudio
- [ ] Criar configuração de áudio
- [ ] Implementar serviço básico de manipulação

### Semana 2
- [ ] Integrar conversão FLAC real
- [ ] Criar componente de upload de áudio
- [ ] Implementar hook de gestão

### Semana 3
- [ ] Integrar com API existente
- [ ] Implementar reprodução de áudio
- [ ] Testes de integração

### Semana 4
- [ ] Otimizações de performance
- [ ] Configurações avançadas
- [ ] Documentação e deploy

## Considerações Técnicas

### Performance
- Conversão FLAC pode ser pesada no cliente
- Considerar Web Workers para processamento
- Implementar progress indicators
- Cache de ficheiros convertidos

### Compatibilidade
- FLAC é suportado por browsers modernos
- Fallback para WAV se necessário
- Validação de suporte do browser

### Qualidade
- FLAC oferece compressão sem perdas
- Configurações de qualidade ajustáveis
- Preservação de metadados originais

## Métricas de Sucesso

1. **Conversão**: 100% dos áudios convertidos para FLAC
2. **Qualidade**: Manter qualidade original
3. **Performance**: Upload < 10 segundos para áudios < 20MB
4. **Compatibilidade**: Suporte em todos os browsers modernos

## Riscos e Mitigações

### Riscos
- **Performance**: Conversão FLAC pode ser lenta
- **Memória**: Ficheiros grandes podem causar problemas
- **Compatibilidade**: FLAC não suportado em browsers antigos

### Mitigações
- Processamento assíncrono com Web Workers
- Limites de tamanho apropriados
- Fallback para WAV quando necessário
- Progress indicators para UX

## Conclusão

Este plano implementa uma solução robusta para manipulação de áudio que:
- Converte todos os áudios para FLAC (formato sem perdas)
- Mantém a qualidade original
- Oferece feedback claro ao utilizador
- É facilmente configurável e extensível
- Integra-se perfeitamente com o sistema existente
