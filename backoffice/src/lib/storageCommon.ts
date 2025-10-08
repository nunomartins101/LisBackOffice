import { supabase } from './supabase'

// Central shared config used by domain-specific helpers
export const storageConfig = {
  audioBucket: 'Audio',
  textBucket: 'Text',
  imageBucket: 'Image',
  routeBucket: 'Routes',
  maxFileSize: 50 * 1024 * 1024, // 50MB
  maxTextFileSize: 10 * 1024 * 1024, // 10MB for text files
  maxImageFileSize: 20 * 1024 * 1024, // 20MB for image files
  maxRouteFileSize: 10 * 1024 * 1024, // 10MB for route JSON files
}

export { supabase }




