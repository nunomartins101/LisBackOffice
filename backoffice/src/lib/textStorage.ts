import { supabase, storageConfig } from './storageCommon'

export const checkTextBucketAccess = async () => {
  try {
    const { error } = await supabase.storage.from(storageConfig.textBucket).list('', { limit: 1 })
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch {
    return { success: false, error: 'Erro inesperado' }
  }
}

export const getTextPublicUrl = (filePath: string) => {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const { data } = supabase.storage.from(storageConfig.textBucket).getPublicUrl(filePath)
    if (data?.publicUrl) return data.publicUrl
    if (!supabaseUrl) return ''
    return `${supabaseUrl}/storage/v1/object/public/${storageConfig.textBucket}/${filePath}`
  } catch {
    return ''
  }
}

export const isValidTextFile = (file: File) => {
  if (file.size > storageConfig.maxTextFileSize) return false
  const allowedTypes = ['text/plain', 'text/markdown', 'text/html', 'application/json', 'application/xml']
  if (!allowedTypes.includes(file.type)) return false
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  const allowedExt = ['.txt', '.md', '.html', '.json', '.xml']
  return allowedExt.includes(extension)
}




