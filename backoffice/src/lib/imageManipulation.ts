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
  needsManipulation: (file: File, maxWidth: number = 600): Promise<boolean> => {
    return new Promise((resolve) => {
      // Para teste, vamos sempre manipular imagens que não sejam WebP
      if (file.type !== 'image/webp') {
        console.log('🔍 Imagem não é WebP, precisa de manipulação')
        resolve(true)
        return
      }
      
      const img = new Image()
      const url = URL.createObjectURL(file)
      
      img.onload = () => {
        URL.revokeObjectURL(url)
        const needsWidthManipulation = img.naturalWidth > maxWidth
        const needsSizeManipulation = file.size > 2 * 1024 * 1024 // 2MB
        
        console.log('🔍 Análise de necessidade de manipulação:', {
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          maxWidth,
          fileSize: file.size,
          maxSize: 2 * 1024 * 1024,
          needsWidthManipulation,
          needsSizeManipulation,
          finalDecision: needsWidthManipulation || needsSizeManipulation
        })
        
        resolve(needsWidthManipulation || needsSizeManipulation)
      }
      
      img.onerror = () => {
        URL.revokeObjectURL(url)
        console.log('⚠️ Erro ao carregar imagem para análise, assumindo que precisa de manipulação')
        resolve(true) // Se não conseguir carregar, assume que precisa
      }
      
      img.src = url
    })
  }
}
