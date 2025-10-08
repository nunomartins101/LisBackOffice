/**
 * Script de teste para validar a funcionalidade Transit
 * Para usar: node backoffice/test-transit.js
 */

const VALHALLA_URL = 'http://localhost:8002';

// Coordenadas de teste em Lisboa
const TEST_LOCATIONS = {
  praca_comercio: { lat: 38.7071, lon: -9.1359 },
  campo_grande: { lat: 38.7564, lon: -9.1552 },
  cais_do_sodre: { lat: 38.7065, lon: -9.1444 },
  marques_pombal: { lat: 38.7252, lon: -9.1500 }
};

/**
 * Testa cálculo de rota multimodal básica
 */
async function testBasicMultimodal() {
  console.log('\n🧪 Teste 1: Rota Multimodal Básica');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const request = {
    locations: [
      TEST_LOCATIONS.praca_comercio,
      TEST_LOCATIONS.campo_grande
    ],
    costing: 'multimodal',
    costing_options: {
      transit: {
        use_bus: 1.0,
        use_rail: 1.0,
        use_transfers: 1.0
      },
      pedestrian: {
        walking_speed: 5.1,
        transit_start_end_max_distance: 2145,
        transit_transfer_max_distance: 800
      }
    },
    date_time: {
      type: 0, // now
      value: new Date().toISOString()
    },
    directions_options: {
      units: 'kilometers',
      language: 'pt-PT'
    }
  };

  try {
    const response = await fetch(`${VALHALLA_URL}/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    console.log('✅ Rota calculada com sucesso!');
    console.log(`⏱️  Tempo: ${Math.round(data.trip.summary.time / 60)} minutos`);
    console.log(`📏 Distância: ${data.trip.summary.length.toFixed(2)} km`);
    
    // Extrair informações de transit
    const transitLegs = [];
    data.trip.legs.forEach(leg => {
      leg.maneuvers.forEach(maneuver => {
        if (maneuver.transit_info && maneuver.transit_info.type === 'transit') {
          transitLegs.push(maneuver.transit_info);
        }
      });
    });

    if (transitLegs.length > 0) {
      console.log(`🚇 Linhas de transporte: ${transitLegs.length}`);
      transitLegs.forEach((transit, idx) => {
        console.log(`   ${idx + 1}. ${transit.short_name || transit.long_name || transit.name}`);
        if (transit.headsign) console.log(`      → ${transit.headsign}`);
        if (transit.operator_name) console.log(`      Operador: ${transit.operator_name}`);
      });
    } else {
      console.log('⚠️  Nenhuma linha de transporte encontrada (pode não haver dados GTFS)');
    }

    return true;
  } catch (error) {
    console.error('❌ Erro:', error.message);
    return false;
  }
}

/**
 * Testa preferências de transit (só metro)
 */
async function testMetroOnly() {
  console.log('\n🧪 Teste 2: Apenas Metro');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const request = {
    locations: [
      TEST_LOCATIONS.praca_comercio,
      TEST_LOCATIONS.marques_pombal
    ],
    costing: 'multimodal',
    costing_options: {
      transit: {
        use_bus: 0.0,  // Sem autocarros
        use_rail: 1.0,  // Só metro/comboio
        use_transfers: 0.5
      },
      pedestrian: {
        walking_speed: 5.1,
        transit_start_end_max_distance: 2145,
        transit_transfer_max_distance: 800
      }
    },
    date_time: {
      type: 0,
      value: new Date().toISOString()
    },
    directions_options: {
      units: 'kilometers',
      language: 'pt-PT'
    }
  };

  try {
    const response = await fetch(`${VALHALLA_URL}/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    console.log('✅ Rota calculada (preferência por metro)');
    console.log(`⏱️  Tempo: ${Math.round(data.trip.summary.time / 60)} minutos`);
    console.log(`📏 Distância: ${data.trip.summary.length.toFixed(2)} km`);

    return true;
  } catch (error) {
    console.error('❌ Erro:', error.message);
    return false;
  }
}

/**
 * Testa agendamento de partida
 */
async function testScheduledDeparture() {
  console.log('\n🧪 Teste 3: Partida Agendada');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  // Agendar para 2 horas no futuro
  const departureTime = new Date();
  departureTime.setHours(departureTime.getHours() + 2);
  
  const request = {
    locations: [
      TEST_LOCATIONS.cais_do_sodre,
      TEST_LOCATIONS.campo_grande
    ],
    costing: 'multimodal',
    costing_options: {
      transit: {
        use_bus: 0.8,
        use_rail: 1.0,
        use_transfers: 0.8
      },
      pedestrian: {
        walking_speed: 5.1,
        transit_start_end_max_distance: 2145,
        transit_transfer_max_distance: 800
      }
    },
    date_time: {
      type: 1,  // depart at
      value: departureTime.toISOString()
    },
    directions_options: {
      units: 'kilometers',
      language: 'pt-PT'
    }
  };

  try {
    const response = await fetch(`${VALHALLA_URL}/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    console.log('✅ Rota agendada calculada');
    console.log(`🕐 Partida: ${departureTime.toLocaleString('pt-PT')}`);
    console.log(`⏱️  Duração: ${Math.round(data.trip.summary.time / 60)} minutos`);
    console.log(`📏 Distância: ${data.trip.summary.length.toFixed(2)} km`);

    return true;
  } catch (error) {
    console.error('❌ Erro:', error.message);
    return false;
  }
}

/**
 * Testa disponibilidade de transit
 */
async function testTransitAvailable() {
  console.log('\n🧪 Teste 4: Verificar Disponibilidade de Transit');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const request = {
    locations: [{
      ...TEST_LOCATIONS.praca_comercio,
      radius: 500
    }]
  };

  try {
    const response = await fetch(`${VALHALLA_URL}/transit_available`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data[0]?.istransit) {
      console.log('✅ Transporte público disponível nesta área');
    } else {
      console.log('⚠️  Transporte público não disponível nesta área');
    }

    return true;
  } catch (error) {
    console.error('❌ Erro:', error.message);
    return false;
  }
}

/**
 * Testa status do servidor Valhalla
 */
async function testServerStatus() {
  console.log('\n🧪 Teste 0: Status do Servidor Valhalla');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  try {
    const response = await fetch(`${VALHALLA_URL}/status`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Servidor Valhalla online');
    if (data.version) {
      console.log(`   Versão: ${data.version}`);
    }
    return true;
  } catch (error) {
    console.error('❌ Servidor Valhalla não está acessível');
    console.error(`   URL testado: ${VALHALLA_URL}`);
    console.error(`   Erro: ${error.message}`);
    console.log('\n💡 Dica: Certifique-se que o servidor Valhalla está a correr:');
    console.log('   docker-compose up valhalla');
    return false;
  }
}

/**
 * Executa todos os testes
 */
async function runAllTests() {
  console.log('\n╔═══════════════════════════════════════════╗');
  console.log('║   TESTES DE FUNCIONALIDADE TRANSIT        ║');
  console.log('╚═══════════════════════════════════════════╝');
  
  const results = {
    serverStatus: await testServerStatus(),
  };

  // Só continua se o servidor estiver online
  if (!results.serverStatus) {
    console.log('\n❌ Testes cancelados - servidor não está disponível');
    process.exit(1);
  }

  results.transitAvailable = await testTransitAvailable();
  results.basicMultimodal = await testBasicMultimodal();
  results.metroOnly = await testMetroOnly();
  results.scheduledDeparture = await testScheduledDeparture();

  // Resumo
  console.log('\n╔═══════════════════════════════════════════╗');
  console.log('║            RESUMO DOS TESTES              ║');
  console.log('╚═══════════════════════════════════════════╝');
  
  const passed = Object.values(results).filter(r => r).length;
  const total = Object.keys(results).length;
  
  Object.entries(results).forEach(([test, result]) => {
    const status = result ? '✅' : '❌';
    const name = test.replace(/([A-Z])/g, ' $1').trim();
    console.log(`${status} ${name}`);
  });
  
  console.log(`\n${passed}/${total} testes passaram`);
  
  if (passed === total) {
    console.log('\n🎉 Todos os testes passaram!');
    console.log('✅ A funcionalidade Transit está operacional');
  } else {
    console.log('\n⚠️  Alguns testes falharam');
    console.log('💡 Verifique:');
    console.log('   - Servidor Valhalla está a correr');
    console.log('   - Dados GTFS estão carregados');
    console.log('   - Configuração de rede permite acesso ao servidor');
  }
}

// Executar testes
runAllTests().catch(console.error);

