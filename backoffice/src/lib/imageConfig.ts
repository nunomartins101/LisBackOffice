export const IMAGE_CONFIG = {
  // Dimensões máximas
  MAX_WIDTH: 800,
  MAX_HEIGHT: 800,
  
  // Qualidade de compressão
  QUALITY: 0.8,
  
  // Formato de saída
  OUTPUT_FORMAT: 'webp' as const,
  
  // Tamanho máximo em MB
  MAX_SIZE_MB: 2,
  
  // Formatos suportados para manipulação
  SUPPORTED_FORMATS: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  
  // Configurações específicas por tipo
  FORMAT_SETTINGS: {
    'image/jpeg': { quality: 0.8 },
    'image/png': { quality: 0.9 },
    'image/webp': { quality: 0.8 },
    'image/gif': { quality: 0.7 }
  }
} as const
