/**
 * Script de debug para testar a geração de rotas
 */

const { valhallaService } = require('./src/lib/valhallaService.ts')

async function testRouteDebug() {
  console.log('🔍 Debug da geração de rotas...')
  
  try {
    // Test 1: Check Valhalla status
    console.log('\n1. Verificando status do Valhalla...')
    const status = await valhallaService.checkStatus()
    console.log('Status:', status)
    
    if (!status.available) {
      console.log('❌ Valhalla não está disponível')
      return
    }
    
    // Test 2: Calculate route
    console.log('\n2. Calculando rota...')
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
    
    const response = await valhallaService.calculateRoute(routeRequest)
    console.log('✅ Rota calculada!')
    console.log('Status:', response.trip.status)
    console.log('Message:', response.trip.status_message)
    console.log('Summary:', response.trip.summary)
    
    // Test 3: Check route shape
    console.log('\n3. Verificando forma da rota...')
    const legs = response.trip.legs
    console.log('Legs count:', legs?.length || 0)
    
    if (legs && legs.length > 0) {
      const leg = legs[0]
      console.log('First leg shape:', leg.shape ? 'Present' : 'Missing')
      console.log('Shape length:', leg.shape?.length || 0)
      console.log('Shape preview:', leg.shape?.substring(0, 50) + '...')
      
      if (leg.shape) {
        // Test 4: Decode shape
        console.log('\n4. Decodificando forma...')
        const decodedRoute = valhallaService.decodeShape(leg.shape)
        console.log('Decoded points:', decodedRoute.length)
        console.log('First point:', decodedRoute[0])
        console.log('Last point:', decodedRoute[decodedRoute.length - 1])
        
        // Test 5: Check coordinates
        console.log('\n5. Verificando coordenadas...')
        const coords = decodedRoute.map(p => [p.lat, p.lon])
        console.log('Coordinates array length:', coords.length)
        console.log('First coord:', coords[0])
        console.log('Last coord:', coords[coords.length - 1])
        
        // Check if coordinates are valid
        const validCoords = coords.filter(c => 
          typeof c[0] === 'number' && 
          typeof c[1] === 'number' && 
          !isNaN(c[0]) && 
          !isNaN(c[1])
        )
        console.log('Valid coordinates:', validCoords.length)
        
        if (validCoords.length === 0) {
          console.log('❌ Nenhuma coordenada válida encontrada!')
        } else {
          console.log('✅ Coordenadas válidas encontradas')
        }
      } else {
        console.log('❌ Forma da rota não encontrada!')
      }
    } else {
      console.log('❌ Nenhuma perna da rota encontrada!')
    }
    
    // Test 6: Height information
    console.log('\n6. Testando informações de altitude...')
    try {
      const heightResponse = await valhallaService.getHeightForCoordinates(routeRequest.locations, true)
      console.log('Height response:', heightResponse)
      
      const heightInfo = valhallaService.formatHeightInfo(heightResponse)
      console.log('Formatted height info:', heightInfo)
    } catch (heightError) {
      console.log('❌ Erro na altitude:', heightError.message)
    }
    
  } catch (error) {
    console.error('❌ Erro no teste:', error.message)
    console.error('Stack:', error.stack)
  }
}

// Run the test
testRouteDebug()
