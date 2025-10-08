import { supabase } from './supabase'
import { IMAGE_CONFIG } from './imageConfig'

// Storage configuration for Audio, Text and Image buckets
export const storageConfig = {
  audioBucket: 'Audio',
  textBucket: 'Text',
  imageBucket: 'Image',
  maxFileSize: 50 * 1024 * 1024, // 50MB
  maxTextFileSize: 10 * 1024 * 1024, // 10MB for text files
  maxImageFileSize: 20 * 1024 * 1024, // 20MB for image files
  allowedAudioTypes: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/aac', 'audio/ogg', 'audio/flac'],
  allowedAudioExtensions: ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac'],
  allowedTextTypes: ['text/plain', 'text/markdown', 'text/html', 'application/json', 'application/xml'],
  allowedTextExtensions: ['.txt', '.md', '.html', '.json', '.xml'],
  allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  allowedImageExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']
}

// Check if Audio bucket exists and is accessible
export const checkAudioBucketAccess = async () => {
  try {
    const { error } = await supabase.storage
      .from(storageConfig.audioBucket)
      .list('', { limit: 1 })
    
    if (error) {
      console.error('Erro ao aceder ao bucket Audio:', error)
      return { success: false, error: error.message }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Erro inesperado ao verificar bucket:', error)
    return { success: false, error: 'Erro inesperado' }
  }
}

// Check if Text bucket exists and is accessible
export const checkTextBucketAccess = async () => {
  try {
    const { error } = await supabase.storage
      .from(storageConfig.textBucket)
      .list('', { limit: 1 })
    
    if (error) {
      console.error('Erro ao aceder ao bucket Text:', error)
      return { success: false, error: error.message }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Erro inesperado ao verificar bucket:', error)
    return { success: false, error: 'Erro inesperado' }
  }
}

// Check if Image bucket exists and is accessible
export const checkImageBucketAccess = async () => {
  try {
    const { error } = await supabase.storage
      .from(storageConfig.imageBucket)
      .list('', { limit: 1 })
    
    if (error) {
      console.error('Erro ao aceder ao bucket Image:', error)
      return { success: false, error: error.message }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Erro inesperado ao verificar bucket:', error)
    return { success: false, error: 'Erro inesperado' }
  }
}

// Get public URL for audio file
export const getAudioPublicUrl = (filePath: string) => {
  try {
    // Debug: verificar variáveis de ambiente
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    console.log('🔧 NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl)
    
    const { data } = supabase.storage
      .from(storageConfig.audioBucket)
      .getPublicUrl(filePath)
    
    if (data?.publicUrl) {
      console.log('✅ URL pública gerada pelo Supabase:', data.publicUrl)
      return data.publicUrl
    } else {
      console.warn('⚠️ data.publicUrl está vazio, usando fallback')
      // Fallback: construir URL manualmente
      if (supabaseUrl) {
        const manualUrl = `${supabaseUrl}/storage/v1/object/public/${storageConfig.audioBucket}/${filePath}`
        console.log('🔗 URL manual gerada (fallback):', manualUrl)
        return manualUrl
      } else {
        console.error('❌ NEXT_PUBLIC_SUPABASE_URL não está definida!')
        return ''
      }
    }
  } catch (error) {
    console.error('❌ Erro inesperado ao gerar URL pública:', error)
    return ''
  }
}

// Get public URL for text file
export const getTextPublicUrl = (filePath: string) => {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    console.log('🔧 NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl)
    
    const { data } = supabase.storage
      .from(storageConfig.textBucket)
      .getPublicUrl(filePath)
    
    if (data?.publicUrl) {
      console.log('✅ URL pública gerada pelo Supabase:', data.publicUrl)
      return data.publicUrl
    } else {
      console.warn('⚠️ data.publicUrl está vazio, usando fallback')
      if (supabaseUrl) {
        const manualUrl = `${supabaseUrl}/storage/v1/object/public/${storageConfig.textBucket}/${filePath}`
        console.log('🔗 URL manual gerada (fallback):', manualUrl)
        return manualUrl
      } else {
        console.error('❌ NEXT_PUBLIC_SUPABASE_URL não está definida!')
        return ''
      }
    }
  } catch (error) {
    console.error('❌ Erro inesperado ao gerar URL pública:', error)
    return ''
  }
}

// Get public URL for image file
export const getImagePublicUrl = (filePath: string) => {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    console.log('🔧 NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl)
    
    const { data } = supabase.storage
      .from(storageConfig.imageBucket)
      .getPublicUrl(filePath)
    
    if (data?.publicUrl) {
      console.log('✅ URL pública gerada pelo Supabase:', data.publicUrl)
      return data.publicUrl
    } else {
      console.warn('⚠️ data.publicUrl está vazio, usando fallback')
      if (supabaseUrl) {
        const manualUrl = `${supabaseUrl}/storage/v1/object/public/${storageConfig.imageBucket}/${filePath}`
        console.log('🔗 URL manual gerada (fallback):', manualUrl)
        return manualUrl
      } else {
        console.error('❌ NEXT_PUBLIC_SUPABASE_URL não está definida!')
        return ''
      }
    }
  } catch (error) {
    console.error('❌ Erro inesperado ao gerar URL pública:', error)
    return ''
  }
}

// Check if file is valid audio
export const isValidAudioFile = (file: File) => {
  // Check file size
  if (file.size > storageConfig.maxFileSize) {
    return false
  }
  
  // Check MIME type
  if (!storageConfig.allowedAudioTypes.includes(file.type)) {
    return false
  }
  
  // Check file extension
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!storageConfig.allowedAudioExtensions.includes(extension)) {
    return false
  }
  
  return true
}

// Upload audio file directly to Supabase Storage
export const uploadAudioWithManipulation = async (file: File): Promise<{
  success: boolean
  url?: string
  error?: string
  filePath?: string
}> => {
  try {
    if (!isValidAudioFile(file)) {
      return { success: false, error: 'Ficheiro de áudio inválido. Verifique o tipo, extensão e tamanho.' }
    }

    // Generate unique filename with original extension
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const extension = file.name.split('.').pop()?.toLowerCase() || 'mp3'
    const fileName = `audio_${timestamp}_${randomId}.${extension}`

    // Upload file directly to Supabase Storage
    const { error } = await supabase.storage
      .from(storageConfig.audioBucket)
      .upload(fileName, file, { cacheControl: '3600', upsert: false })

    if (error) {
      console.error('Erro no upload do áudio:', error)
      return { success: false, error: `Erro no upload: ${error.message}` }
    }

    const publicUrl = getAudioPublicUrl(fileName)
    if (!publicUrl) {
      return { success: false, error: 'Erro ao gerar URL pública' }
    }

    console.log('📁 Ficheiro de áudio uploadado:', fileName)
    console.log('🔗 URL pública gerada:', publicUrl)
    console.log('🌐 Bucket:', storageConfig.audioBucket)

    return { success: true, url: publicUrl, filePath: fileName }
  } catch (error) {
    console.error('Erro inesperado no upload do áudio:', error)
    return { success: false, error: 'Erro inesperado no upload' }
  }
}

// Check if file is valid text
export const isValidTextFile = (file: File) => {
  // Check file size
  if (file.size > storageConfig.maxTextFileSize) {
    return false
  }
  
  // Check MIME type
  if (!storageConfig.allowedTextTypes.includes(file.type)) {
    return false
  }
  
  // Check file extension
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!storageConfig.allowedTextExtensions.includes(extension)) {
    return false
  }
  
  return true
}

// Check if file is valid image
export const isValidImageFile = (file: File) => {
  // Verificar tipo MIME
  if (!IMAGE_CONFIG.SUPPORTED_FORMATS.includes(file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp')) {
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

// Test function to verify bucket access and list files
export const testBucketAccess = async () => {
  try {
    console.log('🧪 Testando acesso direto ao bucket...')
    
    // List files in bucket
    const { data: files, error: listError } = await supabase.storage
      .from(storageConfig.audioBucket)
      .list('', { limit: 10 })
    
    if (listError) {
      console.error('❌ Erro ao listar ficheiros:', listError)
      return { success: false, error: listError.message }
    }
    
    console.log('✅ Ficheiros no bucket:', files)
    
    // Test public URL generation
    if (files && files.length > 0) {
      const testFile = files[0]
      console.log('🧪 Testando URL para ficheiro:', testFile.name)
      
      const testUrl = getAudioPublicUrl(testFile.name)
      console.log('🔗 URL de teste gerada:', testUrl)
      
      return { 
        success: true, 
        files: files,
        testUrl: testUrl,
        bucketName: storageConfig.audioBucket
      }
    }
    
    return { success: true, files: [], bucketName: storageConfig.audioBucket }
  } catch (error) {
    console.error('❌ Erro no teste do bucket:', error)
    return { success: false, error: 'Erro inesperado no teste' }
  }
}
