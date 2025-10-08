export const ROUTE_CONFIG = {
  // Tamanho máximo em MB
  MAX_SIZE_MB: 10,
  
  // Formato de saída
  OUTPUT_FORMAT: 'json' as const,
  
  // Formatos suportados
  SUPPORTED_FORMATS: ['application/json', 'text/plain'],
  
  // Extensões aceites
  ACCEPTED_EXTENSIONS: ['.json'],
} as const

