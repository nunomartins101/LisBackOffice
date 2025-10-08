/**
 * Script de teste para verificar a integração completa do RouteModal com Valhalla
 * Simula o comportamento do componente React
 */

const { valhallaService } = require('./src/lib/valhallaService.ts')

async function testRouteIntegration() {
  console.log('🔍 Testando integração completa do RouteModal com Valhalla...')
  
  try {
    // Simular dados de histórias (stories) com coordenadas de Lisboa
    const mockStories = [
      { id: '1', name: 'Praça do Comércio', lat: 38.7223, lng: -9.1393 },
      { id: '2', name: 'Castelo de São Jorge', lat: 38.7139, lng: -9.1314 },
      { id: '3', name: 'Torre de Belém', lat: 38.6916, lng: -9.2160 }
    ]
    
    console.log('\n1. Testando conversão de histórias para localizações Valhalla...')
    const locations = valhallaService.convertStoriesToLocations(mockStories)
    console.log('✅ Localizações convertidas:', locations)
    
    console.log('\n2. Testando cálculo de rota com múltiplas paragens...')
    const routeRequest = {
      locations,
      costing: 'pedestrian',
      directions_options: {
        units: 'kilometers',
        language: 'pt-PT',
        format: 'text'
      }
    }
    
    const response = await valhallaService.calculateRoute(routeRequest)
    console.log('✅ Rota calculada com sucesso!')
    console.log(`   Distância total: ${response.trip.summary.length.toFixed(2)} km`)
    console.log(`   Tempo total: ${Math.round(response.trip.summary.time / 60)} minutos`)
    console.log(`   Paragens: ${response.trip.locations.length}`)
    
    console.log('\n3. Testando decodificação da forma da rota...')
    const routeShape = response.trip.legs[0]?.shape
    if (routeShape) {
      const decodedRoute = valhallaService.decodeShape(routeShape)
      console.log(`✅ Forma decodificada: ${decodedRoute.length} pontos`)
      console.log(`   Primeiro ponto: ${decodedRoute[0].lat.toFixed(6)}, ${decodedRoute[0].lon.toFixed(6)}`)
      console.log(`   Último ponto: ${decodedRoute[decodedRoute.length - 1].lat.toFixed(6)}, ${decodedRoute[decodedRoute.length - 1].lon.toFixed(6)}`)
    }
    
    console.log('\n4. Testando formatação de duração e distância...')
    const duration = valhallaService.formatDuration(response.trip.summary.time)
    const distance = valhallaService.formatDistance(response.trip.summary.length)
    console.log(`✅ Duração formatada: ${duration}`)
    console.log(`✅ Distância formatada: ${distance}`)
    
    console.log('\n🎉 Integração completa funcionando perfeitamente!')
    console.log('💡 O RouteModal pode agora:')
    console.log('   - Converter histórias para localizações Valhalla')
    console.log('   - Calcular rotas entre múltiplas paragens')
    console.log('   - Decodificar e renderizar rotas no mapa')
    console.log('   - Exibir informações de duração e distância')
    
  } catch (error) {
    console.error('\n❌ Erro na integração:', error.message)
    console.log('\n💡 Verifique se:')
    console.log('   - O Valhalla está rodando em http://localhost:8002')
    console.log('   - Os dados de Portugal estão carregados')
    console.log('   - As coordenadas de Lisboa são válidas')
    process.exit(1)
  }
}

// Run the test
testRouteIntegration()

