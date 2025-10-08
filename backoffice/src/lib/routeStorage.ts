import { supabase, storageConfig } from './storageCommon'

export const checkRouteBucketAccess = async () => {
  try {
    const { error } = await supabase.storage.from(storageConfig.routeBucket).list('', { limit: 1 })
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch {
    return { success: false, error: 'Erro inesperado' }
  }
}

export const getRoutePublicUrl = (filePath: string) => {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const { data } = supabase.storage.from(storageConfig.routeBucket).getPublicUrl(filePath)
    if (data?.publicUrl) return data.publicUrl
    if (!supabaseUrl) return ''
    return `${supabaseUrl}/storage/v1/object/public/${storageConfig.routeBucket}/${filePath}`
  } catch {
    return ''
  }
}

export const isValidRouteFile = (file: File) => {
  if (file.size > storageConfig.maxRouteFileSize) return false
  const allowedTypes = ['application/json', 'text/plain']
  if (!allowedTypes.includes(file.type)) return false
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  const allowedExt = ['.json']
  return allowedExt.includes(extension)
}

