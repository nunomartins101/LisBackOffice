import { supabase } from './supabase'
import { storageConfig } from './storageCommon'
import { getAudioPublicUrl, isValidAudioFile, checkAudioBucketAccess } from './audioStorage'

export interface AudioUploadResult {
  success: boolean
  url?: string
  filePath?: string
  error?: string
}

export const audioUploadApi = {
  // Check if Audio bucket is accessible
  async checkBucketAccess(): Promise<{ success: boolean; error?: string }> {
    return await checkAudioBucketAccess()
  },

  // Upload audio file to Supabase Storage bucket "Audio"
  async uploadAudio(file: File): Promise<AudioUploadResult> {
    try {
      // Validate file using the storage config
      if (!isValidAudioFile(file)) {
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
          error: bucketCheck.error || 'Erro ao aceder ao bucket de áudio'
        }
      }

      // Generate unique filename
      const timestamp = new Date().getTime()
      const randomId = Math.random().toString(36).substring(2, 15)
      const fileExtension = file.name.split('.').pop()
      const fileName = `audio_${timestamp}_${randomId}.${fileExtension}`

      // Upload to Supabase Storage bucket "Audio"
      const { error } = await supabase.storage
        .from(storageConfig.audioBucket)
        .upload(fileName, file, {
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

      // Get public URL using the helper function
      const publicUrl = getAudioPublicUrl(fileName)
      
      // Debug: verificar a URL gerada
      console.log('📁 Ficheiro uploadado:', fileName)
      console.log('🔗 URL pública gerada:', publicUrl)
      console.log('🌐 Bucket:', storageConfig.audioBucket)
      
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
        error: 'Erro inesperado no upload do ficheiro'
      }
    }
  },

  // Delete audio file from storage
  async deleteAudio(filePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.storage
        .from(storageConfig.audioBucket)
        .remove([filePath])

      if (error) {
        return {
          success: false,
          error: `Erro ao eliminar ficheiro: ${error.message}`
        }
      }

      return { success: true }
    } catch {
      return {
        success: false,
        error: 'Erro inesperado ao eliminar ficheiro'
      }
    }
  },

  // Get list of audio files
  async listAudioFiles(): Promise<{ data: Array<{ name: string; id: string; updated_at: string }>; error?: string }> {
    try {
      const { data, error } = await supabase.storage
        .from(storageConfig.audioBucket)
        .list('', {
          limit: 100,
          offset: 0
        })

      if (error) {
        return {
          data: [],
          error: `Erro ao listar ficheiros: ${error.message}`
        }
      }

      return { data: data || [] }
    } catch {
      return {
        data: [],
        error: 'Erro inesperado ao listar ficheiros'
      }
    }
  }
}
