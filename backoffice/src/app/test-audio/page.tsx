'use client'

import { useState } from 'react'
import { AudioUploadField } from '@/components/audio/AudioUploadField'
import { Button } from '@/components/ui/button'
import { testBucketAccess } from '@/lib/supabaseStorage'

interface BucketInfo {
  success: boolean
  bucketName?: string
  files?: Array<{
    name: string
    metadata?: {
      size?: number
    }
  }>
  testUrl?: string
  error?: string
}

export default function TestAudioPage() {
  const [audioUrl, setAudioUrl] = useState<string>('')
  const [bucketInfo, setBucketInfo] = useState<BucketInfo | null>(null)

  const handleTestBucket = async () => {
    console.log('🧪 Iniciando teste do bucket...')
    const result = await testBucketAccess()
    setBucketInfo(result)
    console.log('📊 Resultado do teste:', result)
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Teste de Upload de Áudio
        </h1>
        <p className="text-gray-600">
          Página para testar a funcionalidade de upload e reprodução de áudio.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-semibold mb-4">Upload de Áudio</h2>
          <AudioUploadField
            value={audioUrl}
            onChange={setAudioUrl}
            label="Ficheiro de Áudio"
            required={false}
          />
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Teste do Bucket</h2>
          <div className="space-y-4">
            <Button 
              onClick={handleTestBucket}
              className="w-full"
              variant="outline"
            >
              🧪 Testar Acesso ao Bucket
            </Button>
            
            {bucketInfo && (
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
                <h3 className="font-semibold mb-2">Informações do Bucket:</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Status:</strong> {bucketInfo.success ? '✅ Sucesso' : '❌ Erro'}</div>
                  <div><strong>Bucket:</strong> {bucketInfo.bucketName}</div>
                  <div><strong>Ficheiros:</strong> {bucketInfo.files?.length || 0}</div>
                  {bucketInfo.testUrl && (
                    <div><strong>URL de Teste:</strong> {bucketInfo.testUrl}</div>
                  )}
                  {bucketInfo.error && (
                    <div className="text-red-600"><strong>Erro:</strong> {bucketInfo.error}</div>
                  )}
                </div>
                
                {bucketInfo.files && bucketInfo.files.length > 0 && (
                  <div className="mt-3">
                    <h4 className="font-medium mb-2">Ficheiros no Bucket:</h4>
                    <ul className="text-xs space-y-1">
                      {bucketInfo.files.map((file, index) => (
                        <li key={index} className="bg-white dark:bg-gray-700 p-2 rounded">
                          📁 {file.name} ({file.metadata?.size ? `${Math.round(file.metadata.size / 1024)}KB` : 'N/A'})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {audioUrl && (
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border">
          <h3 className="font-semibold mb-2">URL do Áudio:</h3>
          <code className="text-sm bg-white dark:bg-gray-800 p-2 rounded block break-all">
            {audioUrl}
          </code>
        </div>
      )}
    </div>
  )
}
