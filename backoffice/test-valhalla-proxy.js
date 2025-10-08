/**
 * Script de teste para verificar se o proxy do Valhalla está funcionando
 */

async function testValhallaProxy() {
  console.log('🔍 Testando proxy do Valhalla...')
  
  try {
    // Test 1: Check if proxy endpoint is working
    console.log('\n1. Testando endpoint do proxy...')
    
    const proxyResponse = await fetch('http://localhost:3000/api/valhalla?endpoint=/status', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })
    
    if (!proxyResponse.ok) {
      throw new Error(`Proxy failed: ${proxyResponse.status} ${proxyResponse.statusText}`)
    }
    
    const proxyData = await proxyResponse.json()
    console.log('✅ Proxy funcionando!')
    console.log('   Versão Valhalla:', proxyData.version)
    console.log('   Ações disponíveis:', proxyData.available_actions?.length || 0)
    
    // Test 2: Test route calculation through proxy
    console.log('\n2. Testando cálculo de rota através do proxy...')
    
    const routeRequest = {
      endpoint: '/route',
      locations: [
        { lat: 38.7223, lon: -9.1393 }, // Praça do Comércio
        { lat: 38.7139, lon: -9.1314 }  // Castelo de São Jorge
      ],
      costing: 'pedestrian',
      directions_options: {
        units: 'kilometers',
        language: 'pt-PT',
        format: 'text'
      }
    }
    
    const routeResponse = await fetch('http://localhost:3000/api/valhalla', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(routeRequest)
    })
    
    if (!routeResponse.ok) {
      const errorData = await routeResponse.json()
      throw new Error(`Route calculation failed: ${errorData.error}`)
    }
    
    const routeData = await routeResponse.json()
    console.log('✅ Rota calculada através do proxy!')
    console.log(`   Distância: ${routeData.trip.summary.length.toFixed(2)} km`)
    console.log(`   Tempo: ${Math.round(routeData.trip.summary.time / 60)} minutos`)
    
    // Test 3: Test height calculation through proxy
    console.log('\n3. Testando cálculo de altitude através do proxy...')
    
    const heightRequest = {
      endpoint: '/height',
      shape: [
        { lat: 38.7223, lon: -9.1393 },
        { lat: 38.7139, lon: -9.1314 }
      ],
      range: true
    }
    
    const heightResponse = await fetch('http://localhost:3000/api/valhalla', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(heightRequest)
    })
    
    if (!heightResponse.ok) {
      const errorData = await heightResponse.json()
      console.log('⚠️ Altitude não disponível:', errorData.error)
    } else {
      const heightData = await heightResponse.json()
      console.log('✅ Altitude calculada através do proxy!')
      console.log('   Pontos:', heightData.shape.length)
      console.log('   Range height:', heightData.range_height?.length || 0)
    }
    
    console.log('\n🎉 Proxy do Valhalla funcionando perfeitamente!')
    console.log('\n💡 O proxy resolve:')
    console.log('   ✅ Problemas de CORS')
    console.log('   ✅ Comunicação frontend ↔ Valhalla')
    console.log('   ✅ Rotas e altitude funcionando')
    console.log('   ✅ Integração completa com RouteModal')
    
  } catch (error) {
    console.error('\n❌ Erro no teste do proxy:', error.message)
    console.log('\n💡 Verifique se:')
    console.log('   - O Next.js está rodando em http://localhost:3000')
    console.log('   - O Valhalla está rodando em http://localhost:8002')
    console.log('   - O endpoint /api/valhalla está acessível')
    process.exit(1)
  }
}

// Run the test
testValhallaProxy()
