/**
 * Teste simples para o endpoint de altitude do Valhalla
 */

async function testHeightEndpoint() {
  console.log('🔍 Testando endpoint de altitude do Valhalla...')
  
  try {
    // Test with simple coordinates
    const heightRequest = {
      shape: [
        { lat: 38.7223, lon: -9.1393 },
        { lat: 38.7139, lon: -9.1314 }
      ],
      range: true
    }
    
    console.log('Enviando requisição:', JSON.stringify(heightRequest, null, 2))
    
    const response = await fetch('http://localhost:8002/height', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(heightRequest)
    })
    
    console.log('Status da resposta:', response.status)
    console.log('Headers:', Object.fromEntries(response.headers.entries()))
    
    if (!response.ok) {
      const errorText = await response.text()
      console.log('Erro:', errorText)
      return
    }
    
    const data = await response.json()
    console.log('Resposta:', JSON.stringify(data, null, 2))
    
  } catch (error) {
    console.error('Erro:', error.message)
  }
}

testHeightEndpoint()

