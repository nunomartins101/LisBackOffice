import { AUDIO_CONFIG } from './audioConfig'

export interface AudioManipulationOptions {
  outputFormat: 'flac' | 'wav' | 'mp3'
  quality: number
  bitrate?: number
  sampleRate?: number
  bitDepth?: number
  channels?: number
}

export interface ManipulatedAudio {
  file: File
  originalSize: number
  convertedSize: number
  compressionRatio: number
  duration: number
  sampleRate: number
  bitDepth: number
  channels: number
  format: string
}

export interface AudioMetadata {
  duration: number
  sampleRate: number
  bitDepth: number
  channels: number
  bitrate: number
  format: string
}

export const audioManipulationService = {
  defaultOptions: {
    outputFormat: 'flac' as const,
    quality: 0.9,
    sampleRate: 44100,
    bitDepth: 16,
    channels: 2
  },

  manipulateAudio: async (
    file: File,
    options?: Partial<AudioManipulationOptions>
  ): Promise<ManipulatedAudio> => {
    const config = { ...audioManipulationService.defaultOptions, ...options }

    const metadata = await audioManipulationService.getAudioMetadata(file)

    const convertedFile = await audioManipulationService.convertToFLAC(file, config)

    return {
      file: convertedFile,
      originalSize: file.size,
      convertedSize: convertedFile.size,
      compressionRatio: Math.round((1 - convertedFile.size / file.size) * 100),
      duration: metadata.duration,
      sampleRate: config.sampleRate || metadata.sampleRate,
      bitDepth: config.bitDepth || metadata.bitDepth,
      channels: config.channels || metadata.channels,
      format: config.outputFormat
    }
  },

  getAudioMetadata: (file: File): Promise<AudioMetadata> => {
    return new Promise((resolve, reject) => {
      const audio = new Audio()
      const url = URL.createObjectURL(file)

      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(url)
        resolve({
          duration: audio.duration,
          sampleRate: 44100,
          bitDepth: 16,
          channels: 2,
          bitrate: 0,
          format: file.type
        })
      }

      audio.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Erro ao carregar áudio'))
      }

      audio.src = url
    })
  },

  convertToFLAC: async (file: File, config: AudioManipulationOptions): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()

      reader.onload = async (event) => {
        try {
          const arrayBuffer = event.target?.result as ArrayBuffer
          const flacData = await audioManipulationService.encodeToFLAC(arrayBuffer, config)
          const blob = new Blob([flacData], { type: 'audio/flac' })
          const fileName = file.name.replace(/\.[^/.]+$/, '.flac')
          const flacFile = new File([blob], fileName, { type: 'audio/flac' })
          resolve(flacFile)
        } catch (error) {
          reject(error)
        }
      }

      reader.onerror = () => reject(new Error('Erro ao ler ficheiro'))
      reader.readAsArrayBuffer(file)
    })
  },

  encodeToFLAC: async (arrayBuffer: ArrayBuffer, cfg: AudioManipulationOptions): Promise<ArrayBuffer> => {
    // Check if FLAC conversion is enabled
    const enableClientFlac = process.env.NEXT_PUBLIC_ENABLE_CLIENT_FLAC === 'true'
    if (!enableClientFlac) {
      console.warn('FLAC conversion is disabled, returning original data')
      return arrayBuffer
    }

    // 1) Decode PCM from input (WAV/AIFF) using Web Audio API
    const AudioCtor = ((window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
    if (!AudioCtor) {
      throw new Error('Web Audio API não suportada neste navegador')
    }

    const audioCtx = new AudioCtor()
    const audioBuffer: AudioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0))

    const channels = Math.min(audioBuffer.numberOfChannels || 2, 2)
    const sampleRate = cfg.sampleRate || audioBuffer.sampleRate || 44100
    const bitsPerSample = cfg.bitDepth || 16
    const compressionLevel = typeof cfg.quality === 'number' ? Math.round((1 - Math.min(Math.max(cfg.quality, 0), 1)) * 8) : 5

    // 2) Gather PCM as Int32 (libflac.js expects Int32 samples)
    const frameLength = audioBuffer.length
    const chData: Float32Array[] = []
    for (let ch = 0; ch < channels; ch++) {
      chData.push(audioBuffer.getChannelData(ch))
    }

    // Interleave to Int32
    const interleaved = new Int32Array(frameLength * channels)
    const view = new DataView(interleaved.buffer)
    let idx = 0
    const maxInt = bitsPerSample === 24 ? 0x7FFFFF : 0x7FFF
    for (let i = 0; i < frameLength; i++) {
      for (let ch = 0; ch < channels; ch++) {
        const sampleFloat = chData[ch][i]
        let sampleInt = Math.max(-1, Math.min(1, sampleFloat))
        sampleInt = sampleInt * maxInt
        view.setInt32(idx, bitsPerSample === 24 ? (sampleInt as number) << 8 : (sampleInt as number), true)
        idx += 4
      }
    }

    // 3) Encode to FLAC using libflacjs
    try {
      // Dynamic import to avoid bundling issues when flag is disabled
      const libflac = await import('libflacjs')
      
      // Initialize the FLAC library
      const flac = await libflac.default()
      
      // Create FLAC encoder using the correct API
      const encoder = flac.create_libflac_encoder(
        sampleRate,
        channels,
        bitsPerSample,
        compressionLevel as unknown as never, // CompressionLevel type
        0, // total_samples (unknown)
        false, // verify
        0 // block_size (auto)
      )
      
      if (encoder === 0) {
        throw new Error('Failed to create FLAC encoder')
      }
      
      // Store encoded data
      const encBuffer: Uint8Array[] = []
      
      // Set up write callback
      const writeCallback = (data: Uint8Array) => {
        encBuffer.push(data)
      }
      
      // Initialize encoder stream
      const status = flac.init_encoder_stream(encoder, writeCallback)
      if (status !== 0) {
        throw new Error(`Failed to initialize encoder stream: ${status}`)
      }
      
      // Convert Int32Array to Int32Array for libflacjs
      const pcmData = new Int32Array(interleaved)
      
      // Encode the PCM data to FLAC
      const encodeResult = flac.FLAC__stream_encoder_process_interleaved(encoder, pcmData, frameLength)
      if (!encodeResult) {
        throw new Error('Failed to encode audio data')
      }
      
      // Finish encoding
      const finishResult = flac.FLAC__stream_encoder_finish(encoder)
      if (!finishResult) {
        throw new Error('Failed to finish encoding')
      }
      
      // Combine all encoded data
      const totalLength = encBuffer.reduce((sum, chunk) => sum + chunk.length, 0)
      const combinedData = new Uint8Array(totalLength)
      let offset = 0
      for (const chunk of encBuffer) {
        combinedData.set(chunk, offset)
        offset += chunk.length
      }
      
      // Clean up
      flac.FLAC__stream_encoder_delete(encoder)
      
      try { audioCtx.close() } catch {}
      return combinedData.buffer
    } catch (flacError) {
      console.warn('Erro na codificação FLAC, usando fallback:', flacError)
      try { audioCtx.close() } catch {}
      // Fallback: return original PCM data as WAV-like format
      return interleaved.buffer as ArrayBuffer
    }
  },

  needsConversion: (file: File): boolean => {
    // Only convert lossless PCM sources (e.g., WAV) to FLAC.
    // Converting from lossy (MP3/AAC/M4A/OGG) to FLAC does not reduce size and can increase it.
    const mime = (file.type || '').toLowerCase()
    const name = file.name.toLowerCase()
    const isFlac = mime.includes('flac') || name.endsWith('.flac')
    const isWav = mime.includes('wav') || name.endsWith('.wav')
    // Add AIFF support if needed:
    const isAiff = mime.includes('aiff') || name.endsWith('.aiff') || name.endsWith('.aif')
    return !isFlac && (isWav || isAiff)
  },

  needsCompression: (file: File): boolean => {
    return file.size > AUDIO_CONFIG.MAX_CONVERTED_SIZE_MB * 1024 * 1024
  }
}

export type { ManipulatedAudio as ManipulatedAudioInfo }

