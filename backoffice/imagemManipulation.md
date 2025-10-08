# Plano de Implementação - Manipulação de Imagens

## Objetivo
Implementar manipulação de imagens durante o upload para o Supabase, convertendo para formato WebP e redimensionando para 600px de largura.

## Análise da Situação Atual

### Estrutura Existente
- **Componente**: `ImageUploadField.tsx` - Interface de upload com drag & drop
- **API**: `imageUpload.ts` - Lógica de upload para Supabase Storage
- **Hook**: `useImageBucket.ts` - Gestão do estado do bucket
- **Validação**: `supabaseStorage.ts` - Validação de ficheiros

### Fluxo Atual
1. Utilizador seleciona/arrasta imagem
2. Validação do ficheiro (tipo, tamanho)
3. Upload direto para Supabase Storage
4. Retorno da URL pública

## Plano de Implementação

### Fase 1: Instalação de Dependências

#### 1.1 Biblioteca de Manipulação de Imagens
```bash
npm install browser-image-compression
npm install --save-dev @types/browser-image-compression
```

**Justificação**: 
- `browser-image-compression` é otimizada para browsers
- Suporte nativo para WebP
- Redimensionamento automático mantendo proporções
- Compressão inteligente

#### 1.2 Dependências Opcionais
```bash
npm install sharp
```

**Nota**: `sharp` seria para processamento server-side, mas como estamos no cliente, `browser-image-compression` é suficiente.

### Fase 2: Criação do Serviço de Manipulação

#### 2.1 Novo Ficheiro: `src/lib/imageManipulation.ts`
```typescript
import imageCompression from 'browser-image-compression'

export interface ImageManipulationOptions {
  maxWidth: number
  maxHeight?: number
  quality: number
  format: 'webp' | 'jpeg' | 'png'
  maxSizeMB: number
}

export interface ManipulatedImage {
  file: File
  originalSize: number
  compressedSize: number
  compressionRatio: number
  dimensions: {
    width: number
    height: number
  }
}

export const imageManipulationService = {
  // Configurações padrão
  defaultOptions: {
    maxWidth: 600,
    quality: 0.8,
    format: 'webp' as const,
    maxSizeMB: 2
  },

  // Função principal de manipulação
  manipulateImage: async (
    file: File, 
    options?: Partial<ImageManipulationOptions>
  ): Promise<ManipulatedImage> => {
    const config = { ...imageManipulationService.defaultOptions, ...options }
    
    // Opções para browser-image-compression
    const compressionOptions = {
      maxSizeMB: config.maxSizeMB,
      maxWidthOrHeight: config.maxWidth,
      useWebWorker: true,
      fileType: `image/${config.format}`,
      initialQuality: config.quality,
      alwaysKeepResolution: false
    }

    try {
      const compressedFile = await imageCompression(file, compressionOptions)
      
      // Obter dimensões da imagem comprimida
      const dimensions = await imageManipulationService.getImageDimensions(compressedFile)
      
      return {
        file: compressedFile,
        originalSize: file.size,
        compressedSize: compressedFile.size,
        compressionRatio: Math.round((1 - compressedFile.size / file.size) * 100),
        dimensions
      }
    } catch (error) {
      throw new Error(`Erro na manipulação da imagem: ${error}`)
    }
  },

  // Obter dimensões da imagem
  getImageDimensions: (file: File): Promise<{width: number, height: number}> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        })
      }
      
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Erro ao carregar imagem'))
      }
      
      img.src = url
    })
  },

  // Validar se a imagem precisa de manipulação
  needsManipulation: (file: File, maxWidth: number = 600): boolean => {
    return new Promise((resolve) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve(img.naturalWidth > maxWidth || file.size > 2 * 1024 * 1024) // 2MB
      }
      
      img.onerror = () => {
        URL.revokeObjectURL(url)
        resolve(true) // Se não conseguir carregar, assume que precisa
      }
      
      img.src = url
    })
  }
}
```

### Fase 3: Integração no Upload Existente

#### 3.1 Modificação do `imageUpload.ts`
```typescript
// Adicionar import
import { imageManipulationService, ManipulatedImage } from './imageManipulation'

// Modificar a função uploadImage
uploadImage: async (file: File): Promise<ImageUploadResult> => {
  try {
    // Validar ficheiro original
    if (!isValidImageFile(file)) {
      return {
        success: false,
        error: 'Ficheiro de imagem inválido. Verifique o tipo, extensão e tamanho.'
      }
    }

    let fileToUpload = file
    let manipulationInfo: ManipulatedImage | null = null

    // Verificar se precisa de manipulação
    const needsManipulation = await imageManipulationService.needsManipulation(file)
    
    if (needsManipulation) {
      console.log('🔧 Manipulando imagem...')
      
      // Manipular imagem
      manipulationInfo = await imageManipulationService.manipulateImage(file, {
        maxWidth: 600,
        quality: 0.8,
        format: 'webp'
      })
      
      fileToUpload = manipulationInfo.file
      
      console.log('✅ Imagem manipulada:', {
        originalSize: `${(manipulationInfo.originalSize / 1024 / 1024).toFixed(2)}MB`,
        compressedSize: `${(manipulationInfo.compressedSize / 1024 / 1024).toFixed(2)}MB`,
        compressionRatio: `${manipulationInfo.compressionRatio}%`,
        dimensions: `${manipulationInfo.dimensions.width}x${manipulationInfo.dimensions.height}`
      })
    }

    // Gerar nome do ficheiro (manter extensão original ou usar webp)
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const extension = manipulationInfo ? 'webp' : (file.name.split('.').pop()?.toLowerCase() || 'jpg')
    const fileName = `image_${timestamp}_${randomId}.${extension}`

    // Upload para Supabase
    const { data, error } = await supabase.storage
      .from(storageConfig.imageBucket)
      .upload(fileName, fileToUpload, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) {
      console.error('Erro no upload da imagem:', error)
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
    const publicUrl = getImagePublicUrl(data.path)
    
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
      manipulationInfo // Incluir info de manipulação no resultado
    }

  } catch (error) {
    console.error('Erro inesperado no upload da imagem:', error)
    return {
      success: false,
      error: 'Erro inesperado no upload'
    }
  }
}
```

#### 3.2 Atualização da Interface `ImageUploadResult`
```typescript
export interface ImageUploadResult {
  success: boolean
  url?: string
  error?: string
  filePath?: string
  manipulationInfo?: ManipulatedImage // Nova propriedade
}
```

### Fase 4: Melhorias na Interface do Utilizador

#### 4.1 Modificação do `ImageUploadField.tsx`
```typescript
// Adicionar estado para mostrar info de manipulação
const [manipulationInfo, setManipulationInfo] = useState<ManipulatedImage | null>(null)

// Modificar a função onDrop
const onDrop = useCallback(async (acceptedFiles: File[]) => {
  if (acceptedFiles.length === 0) return

  const file = acceptedFiles[0]
  setIsUploading(true)
  setUploadProgress(0)
  setManipulationInfo(null) // Reset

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

// Adicionar componente para mostrar info de manipulação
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
```

### Fase 5: Configurações Avançadas

#### 5.1 Ficheiro de Configuração: `src/lib/imageConfig.ts`
```typescript
export const IMAGE_CONFIG = {
  // Dimensões máximas
  MAX_WIDTH: 600,
  MAX_HEIGHT: 600,
  
  // Qualidade de compressão
  QUALITY: 0.8,
  
  // Formato de saída
  OUTPUT_FORMAT: 'webp' as const,
  
  // Tamanho máximo em MB
  MAX_SIZE_MB: 2,
  
  // Formatos suportados para manipulação
  SUPPORTED_FORMATS: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  
  // Configurações específicas por tipo
  FORMAT_SETTINGS: {
    'image/jpeg': { quality: 0.8 },
    'image/png': { quality: 0.9 },
    'image/webp': { quality: 0.8 },
    'image/gif': { quality: 0.7 }
  }
} as const
```

#### 5.2 Validação Melhorada
```typescript
// Atualizar isValidImageFile em supabaseStorage.ts
export const isValidImageFile = (file: File): boolean => {
  // Verificar tipo MIME
  if (!IMAGE_CONFIG.SUPPORTED_FORMATS.includes(file.type)) {
    return false
  }
  
  // Verificar tamanho (aumentar limite para ficheiros originais)
  const maxSizeBytes = 20 * 1024 * 1024 // 20MB para ficheiros originais
  if (file.size > maxSizeBytes) {
    return false
  }
  
  // Verificar extensão
  const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']
  const extension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
  
  return validExtensions.includes(extension)
}
```

### Fase 6: Testes e Validação

#### 6.1 Testes Unitários
```typescript
// src/lib/__tests__/imageManipulation.test.ts
import { imageManipulationService } from '../imageManipulation'

describe('Image Manipulation Service', () => {
  test('should compress large image', async () => {
    // Criar mock de File
    const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
    
    const result = await imageManipulationService.manipulateImage(mockFile)
    
    expect(result.compressedSize).toBeLessThan(result.originalSize)
    expect(result.dimensions.width).toBeLessThanOrEqual(600)
  })
})
```

#### 6.2 Testes de Integração
- Testar upload com diferentes tipos de imagem
- Verificar compressão e redimensionamento
- Validar URLs geradas
- Testar com imagens muito grandes

### Fase 7: Monitorização e Logs

#### 7.1 Logging Melhorado
```typescript
// Adicionar logs detalhados
console.log('🖼️ Image Upload Process:', {
  originalFile: {
    name: file.name,
    size: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
    type: file.type
  },
  manipulation: manipulationInfo ? {
    compressed: `${(manipulationInfo.compressedSize / 1024 / 1024).toFixed(2)}MB`,
    ratio: `${manipulationInfo.compressionRatio}%`,
    dimensions: `${manipulationInfo.dimensions.width}x${manipulationInfo.dimensions.height}`
  } : 'No manipulation needed',
  result: {
    url: publicUrl,
    path: data.path
  }
})
```

## Cronograma de Implementação

### Semana 1
- [ ] Instalar dependências
- [ ] Criar serviço de manipulação
- [ ] Implementar testes básicos

### Semana 2
- [ ] Integrar no upload existente
- [ ] Atualizar interface do utilizador
- [ ] Testes de integração

### Semana 3
- [ ] Configurações avançadas
- [ ] Otimizações de performance
- [ ] Documentação

### Semana 4
- [ ] Testes finais
- [ ] Deploy e monitorização
- [ ] Ajustes baseados em feedback

## Considerações Técnicas

### Performance
- Processamento no cliente reduz carga no servidor
- WebP oferece melhor compressão que JPEG
- Redimensionamento mantém proporções

### Compatibilidade
- WebP é suportado por todos os browsers modernos
- Fallback para JPEG se necessário
- Validação de suporte do browser

### Segurança
- Validação rigorosa de tipos de ficheiro
- Limites de tamanho apropriados
- Sanitização de nomes de ficheiro

## Métricas de Sucesso

1. **Redução de tamanho**: Média de 60-80% de compressão
2. **Performance**: Upload < 5 segundos para imagens < 10MB
3. **Qualidade**: Manter qualidade visual aceitável
4. **Compatibilidade**: 100% de sucesso em browsers modernos

## Riscos e Mitigações

### Riscos
- **Performance**: Processamento pesado no cliente
- **Memória**: Imagens grandes podem causar problemas
- **Compatibilidade**: WebP não suportado em browsers antigos

### Mitigações
- Processamento assíncrono com Web Workers
- Limites de tamanho apropriados
- Fallback para JPEG quando necessário
- Progress indicators para UX

## Conclusão

Este plano implementa uma solução robusta para manipulação de imagens que:
- Melhora a performance do upload
- Reduz o uso de armazenamento
- Mantém a qualidade visual
- Oferece feedback claro ao utilizador
- É facilmente configurável e extensível
