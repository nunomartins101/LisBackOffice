import { supabase } from './supabase'
import { storageConfig } from './storageCommon'
import { getRoutePublicUrl, checkRouteBucketAccess } from './routeStorage'

export interface RouteUploadResult {
  success: boolean
  url?: string
  filePath?: string
  error?: string
}

export const routeUploadApi = {
  // Check if Routes bucket is accessible
  async checkBucketAccess(): Promise<{ success: boolean; error?: string }> {
    return await checkRouteBucketAccess()
  },

  // Upload route JSON to Supabase Storage bucket "Routes"
  async uploadRouteJSON(routeData: Record<string, unknown>, routeName: string): Promise<RouteUploadResult> {
    try {
      console.log('🚀 Iniciando upload de rota JSON')
      console.log('📝 Nome da rota:', routeName)
      console.log('📦 Bucket:', storageConfig.routeBucket)
      
      // Check bucket access
      console.log('🔍 Verificando acesso ao bucket...')
      const bucketCheck = await this.checkBucketAccess()
      console.log('✅ Resultado do check:', bucketCheck)
      
      if (!bucketCheck.success) {
        console.error('❌ Bucket não acessível:', bucketCheck.error)
        return {
          success: false,
          error: bucketCheck.error || 'Erro ao aceder ao bucket de rotas'
        }
      }

      // Generate JSON string
      const jsonString = JSON.stringify(routeData, null, 2)
      const jsonBlob = new Blob([jsonString], { type: 'application/json' })
      console.log('📊 Tamanho do JSON:', (jsonBlob.size / 1024).toFixed(2), 'KB')

      // Check file size
      if (jsonBlob.size > storageConfig.maxRouteFileSize) {
        console.error('❌ Ficheiro excede tamanho máximo')
        return {
          success: false,
          error: 'Ficheiro JSON excede o tamanho máximo permitido (10MB)'
        }
      }

      // Generate unique filename
      const timestamp = Date.now()
      const randomId = Math.random().toString(36).substring(2, 15)
      const fileName = `route_${timestamp}_${randomId}.json`
      console.log('📁 Nome do ficheiro:', fileName)

      // Upload to Supabase Storage bucket "Routes"
      console.log('⬆️ Fazendo upload para Supabase...')
      const { data, error } = await supabase.storage
        .from(storageConfig.routeBucket)
        .upload(fileName, jsonBlob, {
          cacheControl: '3600',
          upsert: false,
          contentType: 'application/json'
        })

      console.log('📤 Resultado do upload - data:', data)
      console.log('📤 Resultado do upload - error:', error)

      if (error) {
        console.error('❌ Erro no upload da rota:', error)
        console.error('❌ Error message:', error.message)
        console.error('❌ Error details:', JSON.stringify(error, null, 2))
        return {
          success: false,
          error: `Erro no upload: ${error.message}`
        }
      }

      if (!data?.path) {
        console.error('❌ Upload concluído mas sem path')
        return {
          success: false,
          error: 'Upload concluído mas sem caminho do ficheiro'
        }
      }

      console.log('✅ Upload bem-sucedido! Path:', data.path)

      // Get public URL using the helper function
      const publicUrl = getRoutePublicUrl(data.path)
      
      // Debug: verificar a URL gerada
      console.log('📁 Ficheiro de rota uploadado:', fileName)
      console.log('🔗 URL pública gerada:', publicUrl)
      console.log('🌐 Bucket:', storageConfig.routeBucket)
      
      if (!publicUrl || publicUrl.trim() === '') {
        console.error('❌ URL pública está vazia ou inválida')
        return {
          success: false,
          error: 'Erro ao gerar URL pública do ficheiro'
        }
      }

      console.log('✨ Upload completo com sucesso!')
      return {
        success: true,
        url: publicUrl,
        filePath: data.path
      }
    } catch (error) {
      console.error('❌ Erro inesperado no upload:', error)
      console.error('❌ Error stack:', error instanceof Error ? error.stack : 'N/A')
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro inesperado no upload'
      }
    }
  },

  // Delete route file from bucket
  async deleteRoute(filePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Extract filename from URL if needed
      let fileName = filePath
      if (filePath.includes('/')) {
        fileName = filePath.split('/').pop() || filePath
      }

      const { error } = await supabase.storage
        .from(storageConfig.routeBucket)
        .remove([fileName])

      if (error) {
        console.error('Erro ao eliminar ficheiro de rota:', error)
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

