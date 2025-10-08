// Script para testar a API de backup
// Execute com: node test-backup-api.js

const testBackupAPI = async () => {
  try {
    console.log('Testando API de backup...')
    
    const response = await fetch('http://localhost:3000/api/backup/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tables: ['users', 'categories'],
        format: 'json'
      })
    })

    console.log('Status:', response.status)
    console.log('Headers:', Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erro:', errorText)
      return
    }

    const data = await response.text()
    console.log('Resposta (primeiros 500 chars):', data.substring(0, 500))
    console.log('✅ API funcionando!')
    
  } catch (error) {
    console.error('❌ Erro ao testar API:', error.message)
  }
}

testBackupAPI()















