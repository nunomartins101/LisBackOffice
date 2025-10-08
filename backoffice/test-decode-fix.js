/**
 * Teste para verificar a correção da decodificação
 */

const { valhallaService } = require('./src/lib/valhallaService.ts')
const polyline = require('@mapbox/polyline')

async function testDecodeFix() {
  console.log('🔍 Testando correção da decodificação...')
  
  try {
    // Calculate route
    const routeRequest = {
      locations: [
        { lat: 38.7223, lon: -9.1393 }, // Praça do Comércio
        { lat: 38.7139, lon: -9.1314 }  // Castelo de São Jorge
      ],
      costing: 'pedestrian'
    }
    
    const response = await valhallaService.calculateRoute(routeRequest)
    const routeShape = response.trip.legs[0]?.shape
    
    if (routeShape) {
      console.log('\n1. Testando decodificação original...')
      const originalDecoded = valhallaService.decodeShape(routeShape)
      console.log('Primeiro ponto (original):', originalDecoded[0])
      console.log('Último ponto (original):', originalDecoded[originalDecoded.length - 1])
      
      console.log('\n2. Testando decodificação corrigida...')
      const correctedDecoded = valhallaService.decodeShapeCorrected(routeShape)
      console.log('Primeiro ponto (corrigido):', correctedDecoded[0])
      console.log('Último ponto (corrigido):', correctedDecoded[correctedDecoded.length - 1])
      
      // Check if coordinates are in valid Lisbon range
      const firstPoint = correctedDecoded[0]
      const lastPoint = correctedDecoded[correctedDecoded.length - 1]
      
      const isValidLat = (lat) => lat >= 38.6 && lat <= 38.9
      const isValidLng = (lng) => lng >= -9.3 && lng <= -8.9
      
      console.log('\n3. Verificando validade das coordenadas...')
      console.log('Primeiro ponto válido:', isValidLat(firstPoint.lat) && isValidLng(firstPoint.lon))
      console.log('Último ponto válido:', isValidLat(lastPoint.lat) && isValidLng(lastPoint.lon))
      
      if (isValidLat(firstPoint.lat) && isValidLng(firstPoint.lon) && 
          isValidLat(lastPoint.lat) && isValidLng(lastPoint.lon)) {
        console.log('✅ Decodificação corrigida funcionando!')
      } else {
        console.log('❌ Coordenadas ainda inválidas')
      }
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message)
  }
}

testDecodeFix()
