import { supabase, storageConfig } from './storageCommon'
import { IMAGE_CONFIG } from './imageConfig'

export const checkImageBucketAccess = async () => {
  try {
    const { error } = await supabase.storage.from(storageConfig.imageBucket).list('', { limit: 1 })
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch {
    return { success: false, error: 'Erro inesperado' }
  }
}

export const getImagePublicUrl = (filePath: string) => {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const { data } = supabase.storage.from(storageConfig.imageBucket).getPublicUrl(filePath)
    if (data?.publicUrl) return data.publicUrl
    if (!supabaseUrl) return ''
    return `${supabaseUrl}/storage/v1/object/public/${storageConfig.imageBucket}/${filePath}`
  } catch {
    return ''
  }
}

export const isValidImageFile = (file: File) => {
  if (!IMAGE_CONFIG.SUPPORTED_FORMATS.includes(file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp')) return false
  const maxSizeBytes = 20 * 1024 * 1024
  if (file.size > maxSizeBytes) return false
  const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']
  const extension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
  return validExtensions.includes(extension)
}




