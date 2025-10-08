export const AUDIO_CONFIG = {
  OUTPUT_FORMAT: 'flac' as const,
  QUALITY: 0.9,
  MAX_SIZE_MB: 50,
  MAX_CONVERTED_SIZE_MB: 30,
  SUPPORTED_FORMATS: [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/m4a',
    'audio/aac',
    'audio/ogg',
    'audio/flac'
  ],
  FORMAT_SETTINGS: {
    'audio/mpeg': { quality: 0.9, bitrate: 320 },
    'audio/mp3': { quality: 0.9, bitrate: 320 },
    'audio/wav': { quality: 1.0, bitrate: 1411 },
    'audio/m4a': { quality: 0.9, bitrate: 256 },
    'audio/aac': { quality: 0.9, bitrate: 256 },
    'audio/ogg': { quality: 0.9, bitrate: 320 },
    'audio/flac': { quality: 1.0, bitrate: 0 }
  },
  FLAC_SETTINGS: {
    compressionLevel: 5,
    sampleRate: 44100,
    bitDepth: 16,
    channels: 2
  }
} as const

export type SupportedAudioMimeType = typeof AUDIO_CONFIG.SUPPORTED_FORMATS[number]

