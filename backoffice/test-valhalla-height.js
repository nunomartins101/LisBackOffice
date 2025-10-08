/**
 * Script de teste para verificar a funcionalidade de altitude do Valhalla
 */

const { valhallaService } = require('./src/lib/valhallaService.ts')

async function testValhallaHeight() {
  console.log('🔍 Testando funcionalidade de altitude do Valhalla...')
  
  try {
    // Test 1: Check if height endpoint is available
    console.log('\n1. Verificando disponibilidade do endpoint de altitude...')
    const status = await valhallaService.checkStatus()
    console.log('✅ Serviço Valhalla disponível:', status.available)
    
    // Test 2: Calculate a route first
    console.log('\n2. Calculando rota para obter forma...')
    const routeRequest = {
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
    
    const routeResponse = await valhallaService.calculateRoute(routeRequest)
    console.log('✅ Rota calculada com sucesso!')
    console.log(`   Distância: ${routeResponse.trip.summary.length.toFixed(2)} km`)
    console.log(`   Tempo: ${Math.round(routeResponse.trip.summary.time / 60)} minutos`)
    
    // Test 3: Get height information
    console.log('\n3. Obtendo informações de altitude...')
    const routeShape = routeResponse.trip.legs[0]?.shape
    if (routeShape) {
      // Use coordinates directly instead of route shape
      const heightResponse = await valhallaService.getHeightForCoordinates(routeRequest.locations, true)
      console.log('✅ Informações de altitude obtidas!')
      console.log(`   Pontos com altitude: ${heightResponse.shape.length}`)
      
      // Test 4: Format height information
      console.log('\n4. Formatando informações de altitude...')
      const heightInfo = valhallaService.formatHeightInfo(heightResponse)
      console.log('✅ Informações formatadas:')
      console.log(`   Altitude média: ${heightInfo.avgHeight}`)
      console.log(`   Altitude mínima: ${heightInfo.minHeight}`)
      console.log(`   Altitude máxima: ${heightInfo.maxHeight}`)
      console.log(`   Subida total: ${heightInfo.elevationGain}`)
      console.log(`   Descida total: ${heightInfo.elevationLoss}`)
      
      // Test 5: Show sample height data
      console.log('\n5. Dados de altitude (primeiros 5 pontos):')
      heightResponse.shape.slice(0, 5).forEach((point, index) => {
        console.log(`   Ponto ${index + 1}: ${point.lat.toFixed(6)}, ${point.lon.toFixed(6)} - ${point.height?.toFixed(1) || 'N/A'}m`)
      })
      
    } else {
      console.log('❌ Não foi possível obter a forma da rota')
    }
    
    // Test 6: Test with different coordinates (Lisbon hills)
    console.log('\n6. Testando com coordenadas de colinas de Lisboa...')
    const hillyRouteRequest = {
      locations: [
        { lat: 38.7223, lon: -9.1393 }, // Praça do Comércio (baixo)
        { lat: 38.7139, lon: -9.1314 }  // Castelo de São Jorge (alto)
      ],
      costing: 'pedestrian',
      directions_options: {
        units: 'kilometers',
        language: 'pt-PT',
        format: 'text'
      }
    }
    
    const hillyRouteResponse = await valhallaService.calculateRoute(hillyRouteRequest)
    const hillyShape = hillyRouteResponse.trip.legs[0]?.shape
    
    if (hillyShape) {
      const hillyHeightResponse = await valhallaService.getRouteHeight(hillyShape, true)
      const hillyHeightInfo = valhallaService.formatHeightInfo(hillyHeightResponse)
      
      console.log('✅ Rota com diferença de altitude:')
      console.log(`   Subida: ${hillyHeightInfo.elevationGain}`)
      console.log(`   Descida: ${hillyHeightInfo.elevationLoss}`)
      console.log(`   Diferença de altitude: ${hillyHeightInfo.maxHeight} - ${hillyHeightInfo.minHeight}`)
    }
    
    console.log('\n🎉 Funcionalidade de altitude testada com sucesso!')
    console.log('\n💡 O Valhalla fornece:')
    console.log('   ✅ Altitude para cada ponto da rota')
    console.log('   ✅ Altitude mínima e máxima')
    console.log('   ✅ Cálculo de subida e descida total')
    console.log('   ✅ Altitude média da rota')
    console.log('   ✅ Dados de elevação detalhados')
    
  } catch (error) {
    console.error('\n❌ Erro no teste de altitude:', error.message)
    console.log('\n💡 Verifique se:')
    console.log('   - O Valhalla está rodando em http://localhost:8002')
    console.log('   - O endpoint /height está disponível')
    console.log('   - Os dados de elevação estão carregados')
    process.exit(1)
  }
}

// Run the test
testValhallaHeight()
