/**
 * Exemplo de Integração com Valhalla Transit
 * Para usar em aplicações TypeScript/JavaScript
 */

// ============================================
// 1. TIPOS E INTERFACES
// ============================================

interface Location {
  lat: number;
  lon: number;
  name?: string;
  type?: 'break' | 'through' | 'via' | 'break_through';
}

interface DateTimeRequest {
  type: 0 | 1 | 2;  // 0: now, 1: depart at, 2: arrive by
  value: string;     // ISO 8601 format: "2025-01-15T08:00"
}

interface TransitOptions {
  use_bus?: number;        // 0.0-1.0
  use_rail?: number;       // 0.0-1.0
  use_transfers?: number;  // 0.0-1.0
  filters?: {
    operators?: {
      ids: string[];
      action: 'include' | 'exclude';
    };
    routes?: {
      ids: string[];
      action: 'include' | 'exclude';
    };
    stops?: {
      ids: string[];
      action: 'include' | 'exclude';
    };
  };
}

interface PedestrianOptions {
  walking_speed?: number;                      // km/h
  transit_start_end_max_distance?: number;    // meters
  transit_transfer_max_distance?: number;      // meters
  max_distance?: number;                       // meters
}

interface RouteRequest {
  locations: Location[];
  costing: 'multimodal' | 'pedestrian' | 'auto';
  date_time?: DateTimeRequest;
  costing_options?: {
    transit?: TransitOptions;
    pedestrian?: PedestrianOptions;
  };
  directions_options?: {
    units?: 'kilometers' | 'miles';
    language?: string;
  };
}

interface TransitInfo {
  type: 'platform' | 'transit';
  name?: string;
  onestop_id?: string;
  short_name?: string;
  long_name?: string;
  headsign?: string;
  color?: string;
  text_color?: string;
  operator_name?: string;
  arrival_date_time?: string;
  departure_date_time?: string;
}

interface Maneuver {
  type: number;
  instruction: string;
  time: number;
  length: number;
  transit_info?: TransitInfo;
}

interface Leg {
  summary: {
    time: number;
    length: number;
  };
  maneuvers: Maneuver[];
}

interface RouteResponse {
  trip: {
    legs: Leg[];
    summary: {
      time: number;
      length: number;
    };
  };
}

// ============================================
// 2. CLIENTE VALHALLA
// ============================================

class ValhallaTransitClient {
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:8002') {
    this.baseUrl = baseUrl;
  }

  /**
   * Calcular rota multimodal
   */
  async getRoute(request: RouteRequest): Promise<RouteResponse> {
    const response = await fetch(`${this.baseUrl}/route`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`Erro ao calcular rota: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Verificar disponibilidade de transporte público
   */
  async checkTransitAvailable(
    lat: number,
    lon: number,
    radius: number = 500
  ): Promise<boolean> {
    const response = await fetch(`${this.baseUrl}/transit_available`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        locations: [{ lat, lon, radius }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Erro ao verificar disponibilidade: ${response.statusText}`);
    }

    const data = await response.json();
    return data[0]?.istransit || false;
  }

  /**
   * Calcular múltiplas rotas com diferentes opções
   */
  async getAlternativeRoutes(
    from: Location,
    to: Location,
    dateTime: DateTimeRequest
  ): Promise<RouteResponse[]> {
    const scenarios = [
      { name: 'Mais rápida', transit: { use_bus: 1.0, use_rail: 1.0, use_transfers: 1.0 } },
      { name: 'Menos transbordos', transit: { use_bus: 0.8, use_rail: 0.8, use_transfers: 0.2 } },
      { name: 'Só metro', transit: { use_bus: 0.0, use_rail: 1.0, use_transfers: 0.8 } },
    ];

    const routes = await Promise.all(
      scenarios.map(scenario =>
        this.getRoute({
          locations: [from, to],
          costing: 'multimodal',
          date_time: dateTime,
          costing_options: {
            transit: scenario.transit,
          },
        })
      )
    );

    return routes;
  }
}

// ============================================
// 3. EXEMPLOS DE USO
// ============================================

async function exemplo1_RotaBasica() {
  const client = new ValhallaTransitClient();

  const rota = await client.getRoute({
    locations: [
      { lat: 38.7223, lon: -9.1393, name: 'Praça do Comércio' },
      { lat: 38.7580, lon: -9.1501, name: 'Campo Grande' },
    ],
    costing: 'multimodal',
    date_time: {
      type: 1,
      value: '2025-01-15T08:00',
    },
  });

  console.log('Rota calculada:', rota);
  console.log(`Tempo total: ${rota.trip.summary.time} segundos`);
  console.log(`Distância total: ${rota.trip.summary.length} km`);
}

async function exemplo2_PreferenciaMetro() {
  const client = new ValhallaTransitClient();

  const rota = await client.getRoute({
    locations: [
      { lat: 38.7223, lon: -9.1393 },
      { lat: 38.7580, lon: -9.1501 },
    ],
    costing: 'multimodal',
    costing_options: {
      transit: {
        use_bus: 0.1,
        use_rail: 1.0,
        use_transfers: 0.8,
      },
    },
    date_time: {
      type: 1,
      value: '2025-01-15T08:00',
    },
    directions_options: {
      units: 'kilometers',
      language: 'pt-PT',
    },
  });

  // Extrair informações de transporte
  rota.trip.legs.forEach((leg, i) => {
    console.log(`\nLeg ${i + 1}:`);
    leg.maneuvers.forEach(maneuver => {
      console.log(`- ${maneuver.instruction}`);
      if (maneuver.transit_info) {
        console.log(`  Transporte: ${maneuver.transit_info.long_name}`);
        console.log(`  Destino: ${maneuver.transit_info.headsign}`);
      }
    });
  });
}

async function exemplo3_VerificarDisponibilidade() {
  const client = new ValhallaTransitClient();

  const temTransporte = await client.checkTransitAvailable(
    38.7223,
    -9.1393,
    500
  );

  console.log(`Transporte público disponível: ${temTransporte ? 'Sim' : 'Não'}`);
}

async function exemplo4_RotasAlternativas() {
  const client = new ValhallaTransitClient();

  const rotas = await client.getAlternativeRoutes(
    { lat: 38.7223, lon: -9.1393 },
    { lat: 38.7580, lon: -9.1501 },
    { type: 1, value: '2025-01-15T08:00' }
  );

  rotas.forEach((rota, i) => {
    console.log(`\nRota ${i + 1}:`);
    console.log(`Tempo: ${Math.round(rota.trip.summary.time / 60)} minutos`);
    console.log(`Distância: ${rota.trip.summary.length.toFixed(2)} km`);
  });
}

async function exemplo5_FiltrarOperadores() {
  const client = new ValhallaTransitClient();

  // Apenas Metro de Lisboa
  const rota = await client.getRoute({
    locations: [
      { lat: 38.7223, lon: -9.1393 },
      { lat: 38.7580, lon: -9.1501 },
    ],
    costing: 'multimodal',
    costing_options: {
      transit: {
        filters: {
          operators: {
            ids: ['ML'],  // ML = Metro de Lisboa
            action: 'include',
          },
        },
      },
    },
    date_time: {
      type: 1,
      value: '2025-01-15T08:00',
    },
  });

  console.log('Rota apenas com Metro:', rota);
}

// ============================================
// 4. HELPER FUNCTIONS
// ============================================

/**
 * Formatar tempo em minutos
 */
function formatTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}min`;
}

/**
 * Extrair resumo da rota
 */
function getRouteSummary(route: RouteResponse) {
  const legs = route.trip.legs;
  const totalTime = route.trip.summary.time;
  const totalDistance = route.trip.summary.length;

  const transitLegs = legs.flatMap(leg =>
    leg.maneuvers.filter(m => m.transit_info?.type === 'transit')
  );

  const transfers = transitLegs.length - 1;

  return {
    tempo: formatTime(totalTime),
    distancia: `${totalDistance.toFixed(2)} km`,
    transbordos: transfers,
    linhas: transitLegs.map(leg => ({
      nome: leg.transit_info?.long_name,
      linha: leg.transit_info?.short_name,
      destino: leg.transit_info?.headsign,
    })),
  };
}

/**
 * Comparar rotas
 */
function compareRoutes(routes: RouteResponse[]) {
  return routes.map((route, i) => ({
    opcao: i + 1,
    ...getRouteSummary(route),
  }));
}

// ============================================
// 5. REACT COMPONENT EXAMPLE
// ============================================

/**
 * Exemplo de componente React
 */
/*
import React, { useState, useEffect } from 'react';

export function TransitRoute() {
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const calculateRoute = async () => {
    setLoading(true);
    try {
      const client = new ValhallaTransitClient();
      const result = await client.getRoute({
        locations: [
          { lat: 38.7223, lon: -9.1393, name: 'Origem' },
          { lat: 38.7580, lon: -9.1501, name: 'Destino' },
        ],
        costing: 'multimodal',
        date_time: {
          type: 1,
          value: new Date().toISOString(),
        },
      });
      setRoute(result);
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Calculando rota...</div>;
  if (!route) return <button onClick={calculateRoute}>Calcular Rota</button>;

  const summary = getRouteSummary(route);

  return (
    <div>
      <h2>Rota Calculada</h2>
      <p>Tempo: {summary.tempo}</p>
      <p>Distância: {summary.distancia}</p>
      <p>Transbordos: {summary.transbordos}</p>
      <h3>Linhas:</h3>
      <ul>
        {summary.linhas.map((linha, i) => (
          <li key={i}>
            {linha.linha} - {linha.nome} → {linha.destino}
          </li>
        ))}
      </ul>
    </div>
  );
}
*/

// ============================================
// EXECUTAR EXEMPLOS
// ============================================

// Descomentar para testar:
// exemplo1_RotaBasica();
// exemplo2_PreferenciaMetro();
// exemplo3_VerificarDisponibilidade();
// exemplo4_RotasAlternativas();
// exemplo5_FiltrarOperadores();

export {
  ValhallaTransitClient,
  formatTime,
  getRouteSummary,
  compareRoutes,
};

export type {
  Location,
  DateTimeRequest,
  TransitOptions,
  PedestrianOptions,
  RouteRequest,
  RouteResponse,
  TransitInfo,
  Maneuver,
  Leg,
};
