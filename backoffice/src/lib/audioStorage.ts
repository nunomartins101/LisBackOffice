import { supabase, storageConfig } from './storageCommon'
import { AUDIO_CONFIG } from './audioConfig'

export const checkAudioBucketAccess = async () => {
  try {
    const { error } = await supabase.storage.from(storageConfig.audioBucket).list('', { limit: 1 })
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch {
    return { success: false, error: 'Erro inesperado' }
  }
}

export const getAudioPublicUrl = (filePath: string) => {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const { data } = supabase.storage.from(storageConfig.audioBucket).getPublicUrl(filePath)
    if (data?.publicUrl) return data.publicUrl
    if (!supabaseUrl) return ''
    return `${supabaseUrl}/storage/v1/object/public/${storageConfig.audioBucket}/${filePath}`
  } catch {
    return ''
  }
}

export const isValidAudioFile = (file: File) => {
  if (file.size > storageConfig.maxFileSize) return false
  if (!AUDIO_CONFIG.SUPPORTED_FORMATS.includes(file.type as unknown as typeof AUDIO_CONFIG.SUPPORTED_FORMATS[number])) return false
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  const valid = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac']
  return valid.includes(extension)
}




