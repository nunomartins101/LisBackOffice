/**
 * Script de teste para verificar a conectividade com o serviço Valhalla
 * Execute com: node test-valhalla.js
 */

const VALHALLA_URL = 'http://localhost:8002'

async function testValhallaConnection() {
  console.log('🔍 Testando conexão com Valhalla...')
  console.log(`URL: ${VALHALLA_URL}`)
  
  try {
    // Test 1: Check status
    console.log('\n1. Verificando status do serviço...')
    const statusResponse = await fetch(`${VALHALLA_URL}/status`)
    
    if (!statusResponse.ok) {
      throw new Error(`HTTP ${statusResponse.status}: ${statusResponse.statusText}`)
    }
    
    const statusData = await statusResponse.json()
    console.log('✅ Status OK:', statusData)
    
    // Test 2: Simple route calculation
    console.log('\n2. Testando cálculo de rota...')
    const routeRequest = {
      locations: [
        { lat: 38.7223, lon: -9.1393 }, // Lisboa - Praça do Comércio
        { lat: 38.7139, lon: -9.1314 }  // Lisboa - Castelo de São Jorge
      ],
      costing: 'pedestrian',
      directions_options: {
        units: 'kilometers',
        language: 'pt-PT',
        format: 'text'
      }
    }
    
    const routeResponse = await fetch(`${VALHALLA_URL}/route`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(routeRequest)
    })
    
    if (!routeResponse.ok) {
      const errorData = await routeResponse.json()
      throw new Error(`Route calculation failed: ${errorData.error || routeResponse.statusText}`)
    }
    
    const routeData = await routeResponse.json()
    console.log('✅ Rota calculada com sucesso!')
    console.log(`   Distância: ${routeData.trip.summary.length.toFixed(2)} km`)
    console.log(`   Tempo: ${Math.round(routeData.trip.summary.time / 60)} minutos`)
    console.log(`   Status: ${routeData.trip.status_message}`)
    
    // Test 3: Decode shape
    if (routeData.trip.legs && routeData.trip.legs[0] && routeData.trip.legs[0].shape) {
      console.log('\n3. Testando decodificação da forma da rota...')
      const shape = routeData.trip.legs[0].shape
      console.log(`   Shape encoded: ${shape.substring(0, 50)}...`)
      
      // Simple decode test (first few points)
      const decoded = decodeShape(shape)
      console.log(`   Pontos decodificados: ${decoded.length}`)
      console.log(`   Primeiro ponto: ${decoded[0].lat.toFixed(6)}, ${decoded[0].lon.toFixed(6)}`)
      console.log(`   Último ponto: ${decoded[decoded.length - 1].lat.toFixed(6)}, ${decoded[decoded.length - 1].lon.toFixed(6)}`)
    }
    
    console.log('\n🎉 Todos os testes passaram! O serviço Valhalla está funcionando corretamente.')
    
  } catch (error) {
    console.error('\n❌ Erro no teste:', error.message)
    console.log('\n💡 Verifique se:')
    console.log('   - O serviço Valhalla está rodando em http://localhost:8002')
    console.log('   - A porta 8002 está acessível')
    console.log('   - Não há firewall bloqueando a conexão')
    process.exit(1)
  }
}

// Simple polyline decoder (same as in valhallaService.ts)
function decodeShape(encoded) {
  const points = []
  let index = 0
  let lat = 0
  let lng = 0

  while (index < encoded.length) {
    let shift = 0
    let result = 0
    let byte

    // Decode latitude
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)

    const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
    lat += deltaLat

    shift = 0
    result = 0

    // Decode longitude
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)

    const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
    lng += deltaLng

    points.push({
      lat: lat * 1e-5,
      lon: lng * 1e-5,
    })
  }

  return points
}

// Run the test
testValhallaConnection()
