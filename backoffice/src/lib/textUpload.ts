import { supabase } from './supabase'
import { storageConfig } from './storageCommon'
import { getTextPublicUrl, isValidTextFile, checkTextBucketAccess } from './textStorage'

export interface TextUploadResult {
  success: boolean
  url?: string
  filePath?: string
  error?: string
}

export const textUploadApi = {
  // Check if Text bucket is accessible
  async checkBucketAccess(): Promise<{ success: boolean; error?: string }> {
    return await checkTextBucketAccess()
  },

  // Upload text file to Supabase Storage bucket "Text"
  async uploadText(file: File): Promise<TextUploadResult> {
    try {
      // Validate file using the storage config
      if (!isValidTextFile(file)) {
        return {
          success: false,
          error: 'Ficheiro inválido. Verifique o tipo e tamanho do ficheiro.'
        }
      }

      // Check bucket access
      const bucketCheck = await this.checkBucketAccess()
      if (!bucketCheck.success) {
        return {
          success: false,
          error: bucketCheck.error || 'Erro ao aceder ao bucket de texto'
        }
      }

      // Generate unique filename
      const timestamp = new Date().getTime()
      const randomId = Math.random().toString(36).substring(2, 15)
      const fileExtension = file.name.split('.').pop()
      const fileName = `text_${timestamp}_${randomId}.${fileExtension}`

      // Upload to Supabase Storage bucket "Text"
      const { error } = await supabase.storage
        .from(storageConfig.textBucket)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        console.error('Erro no upload do texto:', error)
        return {
          success: false,
          error: `Erro no upload: ${error.message}`
        }
      }

      // Get public URL using the helper function
      const publicUrl = getTextPublicUrl(fileName)
      
      // Debug: verificar a URL gerada
      console.log('📁 Ficheiro de texto uploadado:', fileName)
      console.log('🔗 URL pública gerada:', publicUrl)
      console.log('🌐 Bucket:', storageConfig.textBucket)
      
      if (!publicUrl || publicUrl.trim() === '') {
        console.error('❌ URL pública está vazia ou inválida')
        return {
          success: false,
          error: 'Erro ao gerar URL pública do ficheiro'
        }
      }

      return {
        success: true,
        url: publicUrl,
        filePath: fileName
      }
    } catch (error) {
      console.error('Erro inesperado no upload:', error)
      return {
        success: false,
        error: 'Erro inesperado no upload'
      }
    }
  },

  // Delete text file from bucket
  async deleteText(filePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.storage
        .from(storageConfig.textBucket)
        .remove([filePath])

      if (error) {
        console.error('Erro ao eliminar ficheiro de texto:', error)
        return {
          success: false,
          error: `Erro ao eliminar: ${error.message}`
        }
      }

      return { success: true }
    } catch (error) {
      console.error('Erro inesperado ao eliminar:', error)
      return {
        success: false,
        error: 'Erro inesperado ao eliminar'
      }
    }
  }
}
