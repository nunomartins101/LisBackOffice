/**
 * Teste específico para formatação de altitude
 */

const { valhallaService } = require('./src/lib/valhallaService.ts')

function testHeightFormat() {
  console.log('🔍 Testando formatação de altitude...')
  
  // Simular dados como os que estão chegando
  const mockHeightResponse = {
    shape: [
      { lat: 38.7121, lon: -9.1394 },
      { lat: 38.71238, lon: -9.1402 },
      { lat: 38.7136, lon: -9.1457 }
    ],
    range_height: [
      [0, null],
      [1394, null],
      [2279, null]
    ]
  }
  
  console.log('Mock height response:', mockHeightResponse)
  
  const heightInfo = valhallaService.formatHeightInfo(mockHeightResponse)
  console.log('Formatted height info:', heightInfo)
  
  // Test with different data structure
  const mockHeightResponse2 = {
    shape: [
      { lat: 38.7121, lon: -9.1394, height: 10 },
      { lat: 38.71238, lon: -9.1402, height: 15 },
      { lat: 38.7136, lon: -9.1457, height: 20 }
    ],
    range_height: [
      [0, 10],
      [1394, 15],
      [2279, 20]
    ]
  }
  
  console.log('\nMock height response 2:', mockHeightResponse2)
  const heightInfo2 = valhallaService.formatHeightInfo(mockHeightResponse2)
  console.log('Formatted height info 2:', heightInfo2)
}

testHeightFormat()
