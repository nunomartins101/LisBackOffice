import { supabase } from './supabase'
import { storageConfig } from './storageCommon'
import { checkImageBucketAccess, getImagePublicUrl, isValidImageFile } from './imageStorage'
import { imageManipulationService, ManipulatedImage } from './imageManipulation'
import { IMAGE_CONFIG } from './imageConfig'

export interface ImageUploadResult {
  success: boolean
  url?: string
  error?: string
  filePath?: string
  manipulationInfo?: ManipulatedImage // Nova propriedade
}

export const imageUploadApi = {
  // Check if Image bucket is accessible
  checkBucketAccess: async (): Promise<{ success: boolean; error?: string }> => {
    return await checkImageBucketAccess()
  },

  // Upload image file to Supabase storage
  uploadImage: async (file: File): Promise<ImageUploadResult> => {
    try {
      // Validate file
      if (!isValidImageFile(file)) {
        return {
          success: false,
          error: 'Ficheiro de imagem inválido. Verifique o tipo, extensão e tamanho.'
        }
      }

      let fileToUpload = file
      let manipulationInfo: ManipulatedImage | undefined = undefined

      // Verificar se precisa de manipulação
      console.log('🔍 Verificando se imagem precisa de manipulação:', {
        fileName: file.name,
        fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
        fileType: file.type
      })
      
      const needsManipulation = await imageManipulationService.needsManipulation(file)
      console.log('🔍 Precisa de manipulação:', needsManipulation)
      
      if (needsManipulation) {
        console.log('🔧 Manipulando imagem...')
        
        // Manipular imagem
        manipulationInfo = await imageManipulationService.manipulateImage(file, {
          maxWidth: IMAGE_CONFIG.MAX_WIDTH,
          quality: IMAGE_CONFIG.QUALITY,
          format: IMAGE_CONFIG.OUTPUT_FORMAT
        })
        
        fileToUpload = manipulationInfo.file
        
        console.log('✅ Imagem manipulada:', {
          originalSize: `${(manipulationInfo.originalSize / 1024 / 1024).toFixed(2)}MB`,
          compressedSize: `${(manipulationInfo.compressedSize / 1024 / 1024).toFixed(2)}MB`,
          compressionRatio: `${manipulationInfo.compressionRatio}%`,
          dimensions: `${manipulationInfo.dimensions.width}x${manipulationInfo.dimensions.height}`
        })
      } else {
        console.log('ℹ️ Imagem não precisa de manipulação, usando ficheiro original')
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
  },

  // Delete image file from Supabase storage
  deleteImage: async (filePath: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Extract filename from URL if needed
      let fileName = filePath
      if (filePath.includes('/')) {
        fileName = filePath.split('/').pop() || filePath
      }

      const { error } = await supabase.storage
        .from(storageConfig.imageBucket)
        .remove([fileName])

      if (error) {
        console.error('Erro ao eliminar imagem:', error)
        return {
          success: false,
          error: `Erro ao eliminar: ${error.message}`
        }
      }

      return { success: true }

    } catch (error) {
      console.error('Erro inesperado ao eliminar imagem:', error)
      return {
        success: false,
        error: 'Erro inesperado ao eliminar'
      }
    }
  }
}
