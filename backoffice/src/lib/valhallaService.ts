/**
 * Serviço para comunicação com APIs de roteamento
 * Usa Valhalla local com fallback para OSRM (funciona globalmente, incluindo Portugal)
 */

// @ts-expect-error - @mapbox/polyline doesn't have types
import polyline from '@mapbox/polyline'

export interface ValhallaLocation {
  lat: number
  lon: number
}

export interface TransitOptions {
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

export interface PedestrianOptions {
  walking_speed?: number;                      // km/h
  transit_start_end_max_distance?: number;    // meters
  transit_transfer_max_distance?: number;      // meters
  max_distance?: number;                       // meters
}

export interface DateTimeRequest {
  type: 0 | 1 | 2;  // 0: now, 1: depart at, 2: arrive by
  value: string;     // ISO 8601 format: "2025-01-15T08:00"
}

export interface ValhallaRouteRequest {
  locations: ValhallaLocation[]
  costing: 'auto' | 'pedestrian' | 'bicycle' | 'motorcycle' | 'truck' | 'multimodal'
  costing_options?: {
    transit?: TransitOptions;
    pedestrian?: PedestrianOptions;
    [key: string]: unknown;
  }
  directions_options?: {
    units?: 'kilometers' | 'miles'
    language?: string
    format?: 'text' | 'html'
  }
  exclude_locations?: ValhallaLocation[]
  exclude_polygons?: unknown[]
  date_time?: DateTimeRequest
}

export interface ValhallaRouteResponse {
  trip: {
    status: number
    status_message: string
    units: string
    language: string
    locations: Array<{
      type: string
      lat: number
      lon: number
      name?: string
      street?: string
      city?: string
      state?: string
      postal_code?: string
      country?: string
      date_time?: string
      heading?: number
      heading_tolerance?: number
      node_snap_tolerance?: number
      minimum_reachability?: number
      radius?: number
      rank_candidates?: boolean
      preferred_side?: string
      display_lat?: number
      display_lon?: number
      side_of_street?: string
    }>
    legs: Array<{
      shape: string
      summary: {
        has_time_restrictions: boolean
        has_toll: boolean
        has_highway: boolean
        min_lat: number
        min_lon: number
        max_lat: number
        max_lon: number
        time: number
        length: number
      }
      maneuvers: Array<{
        type: number
        instruction: string
        verbal_succinct_transition_instruction?: string
        verbal_pre_transition_instruction?: string
        verbal_post_transition_instruction?: string
        street_names?: string[]
        time: number
        length: number
        begin_shape_index: number
        end_shape_index: number
        toll?: boolean
        rough?: boolean
        gate?: boolean
        ferry?: boolean
        sign?: {
          exit_number?: string[]
          exit_branch?: string[]
          exit_toward?: string[]
          exit_name?: string[]
        }
        roundabout_exit_count?: number
        depart_instruction?: string
        verbal_depart_instruction?: string
        arrive_instruction?: string
        verbal_arrive_instruction?: string
        transit_info?: {
          type: 'platform' | 'transit' | 'egress' | 'station';
          name?: string;
          onestop_id?: string;
          short_name?: string;
          long_name?: string;
          headsign?: string;
          color?: string;
          text_color?: string;
          operator_name?: string;
          operator_onestop_id?: string;
          arrival_date_time?: string;
          departure_date_time?: string;
        }
        verbal_multi_cue?: boolean
        travel_mode?: string
        travel_type?: string
      }>
    }>
    summary: {
      has_time_restrictions: boolean
      has_toll: boolean
      has_highway: boolean
      min_lat: number
      min_lon: number
      max_lat: number
      max_lon: number
      time: number
      length: number
    }
  }
}

export interface ValhallaError {
  error_code: number
  error: string
  status_code: number
  status: string
}

export interface ValhallaHeightRequest {
  shape: ValhallaLocation[]
  range?: boolean
  shape_format?: 'polyline5' | 'polyline6'
}

export interface ValhallaHeightResponse {
  shape: Array<{
    lat: number
    lon: number
    height?: number
    distance?: number
  }>
  range_height?: Array<[number, number | null]> // [distance, height] pairs
}

class ValhallaService {
  private baseUrl: string
  private useProxy: boolean

  constructor(baseUrl: string = 'http://localhost:8002', useProxy: boolean = true) {
    this.baseUrl = baseUrl
    this.useProxy = useProxy
  }

  /**
   * Helper method to make requests through proxy or directly
   */
  private async makeRequest(endpoint: string, method: 'GET' | 'POST' = 'GET', data?: Record<string, unknown>) {
    // Check if we're in a browser environment
    const isBrowser = typeof window !== 'undefined'
    
    if (this.useProxy && isBrowser) {
      // Use Next.js API proxy (only in browser)
      // Get current port from window.location
      const port = window.location.port || (window.location.protocol === 'https:' ? '443' : '80')
      const baseUrl = `${window.location.protocol}//${window.location.hostname}:${port}`
      const url = method === 'GET' 
        ? `${baseUrl}/api/valhalla?endpoint=${encodeURIComponent(endpoint)}`
        : `${baseUrl}/api/valhalla`
      
      try {
        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: method === 'POST' ? JSON.stringify({ endpoint, ...data }) : undefined,
        })

        if (!response.ok) {
          // Try to parse error response
          let errorMessage = 'Erro desconhecido'
          let errorCode = 'unknown'
          
          try {
            const errorData = await response.json()
            errorMessage = errorData.error || errorMessage
            errorCode = errorData.code || errorCode
          } catch {
            // If we can't parse the error response, check the status
            if (response.status === 500) {
              errorMessage = 'Servidor Valhalla não está disponível. Verifique se o servidor está ligado.'
              errorCode = 'server_unavailable'
            } else if (response.status === 404) {
              errorMessage = 'Endpoint não encontrado no servidor Valhalla.'
              errorCode = 'endpoint_not_found'
            } else {
              errorMessage = `Erro HTTP ${response.status}: ${response.statusText}`
              errorCode = `http_${response.status}`
            }
          }
          
          throw new Error(`Valhalla API Error: ${errorMessage} (Code: ${errorCode})`)
        }

        return response.json()
      } catch (error) {
        // Handle network errors (server down, connection refused, etc.)
        if (error instanceof TypeError && error.message.includes('fetch')) {
          throw new Error('Servidor Valhalla não está disponível. Verifique se o servidor está ligado e acessível.')
        }
        throw error
      }
    } else {
      // Direct request to Valhalla (server-side or when proxy disabled)
      try {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: data ? JSON.stringify(data) : undefined,
        })

        if (!response.ok) {
          // Try to parse error response
          let errorMessage = 'Erro desconhecido'
          let errorCode = 'unknown'
          
          try {
            const errorData = await response.json()
            errorMessage = errorData.error || errorMessage
            errorCode = errorData.error_code || errorCode
          } catch {
            // If we can't parse the error response, check the status
            if (response.status === 500) {
              errorMessage = 'Servidor Valhalla não está disponível. Verifique se o servidor está ligado.'
              errorCode = 'server_unavailable'
            } else if (response.status === 404) {
              errorMessage = 'Endpoint não encontrado no servidor Valhalla.'
              errorCode = 'endpoint_not_found'
            } else {
              errorMessage = `Erro HTTP ${response.status}: ${response.statusText}`
              errorCode = `http_${response.status}`
            }
          }
          
          throw new Error(`Valhalla API Error: ${errorMessage} (Code: ${errorCode})`)
        }

        return response.json()
      } catch (error) {
        // Handle network errors (server down, connection refused, etc.)
        if (error instanceof TypeError && error.message.includes('fetch')) {
          throw new Error('Servidor Valhalla não está disponível. Verifique se o servidor está ligado e acessível.')
        }
        throw error
      }
    }
  }

  /**
   * Verifica se o serviço Valhalla está disponível
   */
  async checkStatus(): Promise<{ version?: string; available?: boolean; error?: string }> {
    try {
      const data = await this.makeRequest('/status', 'GET')
      return {
        version: data.version,
        available: true,
      }
    } catch (error) {
      console.error('Valhalla service check failed:', error)
      
      // Provide more specific error messages based on the error type
      let errorMessage = 'Erro desconhecido'
      if (error instanceof Error) {
        if (error.message.includes('Servidor Valhalla não está disponível')) {
          errorMessage = 'Servidor Valhalla não está disponível. Verifique se o servidor está ligado.'
        } else if (error.message.includes('fetch')) {
          errorMessage = 'Não foi possível conectar ao servidor Valhalla. Verifique se o servidor está ligado e acessível.'
        } else {
          errorMessage = error.message
        }
      }
      
      return {
        available: false,
        error: errorMessage,
      }
    }
  }

  /**
   * Calcula uma rota entre múltiplos pontos
   */
  async calculateRoute(request: ValhallaRouteRequest): Promise<ValhallaRouteResponse> {
    // Try Valhalla first, fallback to OSRM if Valhalla fails
    try {
      const data = await this.makeRequest('/route', 'POST', request as unknown as Record<string, unknown>)
      
      // Verificar se a rota foi encontrada
      if (data.trip.status !== 0) {
        throw new Error(`Route calculation failed: ${data.trip.status_message}`)
      }

      return data
    } catch (error) {
      console.warn('Valhalla failed, trying OSRM fallback:', error)
      // Fallback to OSRM (Open Source Routing Machine) which has global coverage
      return await this.calculateRouteWithOSRM(request)
    }
  }

  /**
   * Fallback para OSRM (Open Source Routing Machine) - funciona globalmente
   */
  private async calculateRouteWithOSRM(request: ValhallaRouteRequest): Promise<ValhallaRouteResponse> {
    try {
      // Convert locations to OSRM format
      const coordinates = request.locations.map(loc => `${loc.lon},${loc.lat}`).join(';')
      const profile = this.mapCostingToOSRMProfile(request.costing)
      
      const url = `https://router.project-osrm.org/route/v1/${profile}/${coordinates}?overview=full&geometries=geojson&steps=true`
      
      const response = await fetch(url)
      
      if (!response.ok) {
        throw new Error(`OSRM API Error: ${response.statusText}`)
      }

      const osrmData = await response.json()
      
      if (osrmData.code !== 'Ok') {
        throw new Error(`OSRM route calculation failed: ${osrmData.message}`)
      }

      // Convert OSRM response to Valhalla format
      return this.convertOSRMToValhalla(osrmData, request)
    } catch (error) {
      console.error('OSRM route calculation failed:', error)
      throw error
    }
  }

  /**
   * Mapeia o tipo de transporte do Valhalla para o perfil do OSRM
   */
  private mapCostingToOSRMProfile(costing: string): string {
    const mapping: Record<string, string> = {
      'auto': 'driving',
      'pedestrian': 'walking',
      'bicycle': 'cycling',
      'motorcycle': 'driving',
      'truck': 'driving'
    }
    return mapping[costing] || 'walking'
  }

  /**
   * Converte resposta do OSRM para formato Valhalla
   */
  private convertOSRMToValhalla(osrmData: unknown, originalRequest: ValhallaRouteRequest): ValhallaRouteResponse {
    console.log('🚀 OSRM to Valhalla Conversion Debug:')
    console.log('Original OSRM data:', osrmData)
    
    const data = osrmData as { 
      routes: Array<{ 
        geometry: { coordinates: number[][] }
        duration: number
        distance: number
        legs?: Array<{
          steps?: Array<{
            maneuver?: { instruction?: string }
            duration?: number
            distance?: number
            geometry_index?: number
          }>
        }>
      }> 
    }
    const route = data.routes[0]
    const geometry = route.geometry
    const coordinates = geometry.coordinates
    
    console.log('OSRM route found:', !!route)
    console.log('OSRM coordinates count:', coordinates.length)
    console.log('OSRM first coordinate:', coordinates[0])
    console.log('OSRM last coordinate:', coordinates[coordinates.length - 1])
    console.log('Original request locations:', originalRequest.locations)

    // Convert coordinates to Valhalla shape format
    const valhallaCoords = coordinates.map((coord: number[]) => ({
      lat: coord[1],
      lon: coord[0]
    }))
    console.log('Converted to Valhalla coordinates:', valhallaCoords.length)
    console.log('First Valhalla coord:', valhallaCoords[0])
    console.log('Last Valhalla coord:', valhallaCoords[valhallaCoords.length - 1])
    
    const shape = this.encodeShape(valhallaCoords)
    console.log('Encoded shape length:', shape.length)
    console.log('Encoded shape preview:', shape.substring(0, 100))

    return {
      trip: {
        status: 0,
        status_message: 'Found route between points',
        units: originalRequest.directions_options?.units === 'miles' ? 'miles' : 'kilometers',
        language: originalRequest.directions_options?.language || 'pt-PT',
        locations: originalRequest.locations.map((loc, index) => ({
          type: index === 0 ? 'break' : 'break',
          lat: loc.lat,
          lon: loc.lon,
          name: `Stop ${index + 1}`
        })),
        legs: [{
          shape: shape,
          summary: {
            has_time_restrictions: false,
            has_toll: false,
            has_highway: false,
            min_lat: Math.min(...coordinates.map((c: number[]) => c[1])),
            min_lon: Math.min(...coordinates.map((c: number[]) => c[0])),
            max_lat: Math.max(...coordinates.map((c: number[]) => c[1])),
            max_lon: Math.max(...coordinates.map((c: number[]) => c[0])),
            time: Math.round(route.duration),
            length: route.distance / 1000 // Convert meters to kilometers
          },
          maneuvers: route.legs?.[0]?.steps?.map((step: unknown) => {
            const stepData = step as { maneuver?: { instruction?: string }; duration?: number; distance?: number; geometry_index?: number }
            return {
            type: 1, // Default maneuver type
            instruction: stepData.maneuver?.instruction || 'Continue',
            time: Math.round(stepData.duration || 0),
            length: (stepData.distance || 0) / 1000,
            begin_shape_index: stepData.geometry_index || 0,
            end_shape_index: (stepData.geometry_index || 0) + 1
          }
          }) || []
        }],
        summary: {
          has_time_restrictions: false,
          has_toll: false,
          has_highway: false,
          min_lat: Math.min(...coordinates.map((c: number[]) => c[1])),
          min_lon: Math.min(...coordinates.map((c: number[]) => c[0])),
          max_lat: Math.max(...coordinates.map((c: number[]) => c[1])),
          max_lon: Math.max(...coordinates.map((c: number[]) => c[0])),
          time: Math.round(route.duration),
          length: route.distance / 1000
        }
      }
    }
  }

  /**
   * Codifica coordenadas para formato de string do Valhalla
   */
  private encodeShape(points: ValhallaLocation[]): string {
    let encoded = ''
    let lat = 0
    let lng = 0

    for (const point of points) {
      const deltaLat = Math.round((point.lat - lat) * 1e5)
      const deltaLng = Math.round((point.lon - lng) * 1e5)

      encoded += this.encodeValue(deltaLat)
      encoded += this.encodeValue(deltaLng)

      lat = point.lat
      lng = point.lon
    }

    return encoded
  }

  /**
   * Codifica um valor para o formato de string do Valhalla
   */
  private encodeValue(value: number): string {
    let encoded = ''
    let shifted = value < 0 ? ~(value << 1) : value << 1

    while (shifted >= 0x20) {
      encoded += String.fromCharCode((0x20 | (shifted & 0x1f)) + 63)
      shifted >>= 5
    }

    encoded += String.fromCharCode(shifted + 63)
    return encoded
  }


  /**
   * Obtém informações de altitude/elevação para uma rota
   */
  async getHeight(request: ValhallaHeightRequest): Promise<ValhallaHeightResponse> {
    try {
      const data = await this.makeRequest('/height', 'POST', request as unknown as Record<string, unknown>)
      return data
    } catch (error) {
      console.error('Valhalla height calculation failed:', error)
      throw error
    }
  }

  /**
   * Obtém informações de altitude para uma rota calculada
   */
  async getRouteHeight(routeShape: string, includeRange: boolean = true): Promise<ValhallaHeightResponse> {
    try {
      // Decode the route shape to get coordinates
      const coordinates = this.decodeShape(routeShape)
      
      console.log('🔍 Route height calculation:', {
        totalCoordinates: coordinates.length,
        routeShapeLength: routeShape.length
      })
      
      // Use all coordinates to get accurate altitude profile
      // Previously was using only start/end points which caused distance mismatch
      const heightRequest: ValhallaHeightRequest = {
        shape: coordinates, // Use all route points, not just start/end
        range: includeRange
      }

      return await this.getHeight(heightRequest)
    } catch (error) {
      console.error('Route height calculation failed:', error)
      throw error
    }
  }

  /**
   * Obtém informações de altitude para coordenadas específicas
   */
  async getHeightForCoordinates(coordinates: ValhallaLocation[], includeRange: boolean = true): Promise<ValhallaHeightResponse> {
    try {
      const heightRequest: ValhallaHeightRequest = {
        shape: coordinates,
        range: includeRange
      }

      return await this.getHeight(heightRequest)
    } catch (error) {
      console.error('Height calculation for coordinates failed:', error)
      
      // Provide more specific error message for server unavailable
      if (error instanceof Error && error.message.includes('Servidor Valhalla não está disponível')) {
        throw new Error('Servidor Valhalla não está disponível. Verifique se o servidor está ligado.')
      }
      
      throw error
    }
  }

  /**
   * Detecta e corrige unidades de distância nos dados de altitude
   * O Valhalla pode retornar distâncias em metros ou quilómetros
   */
  private normalizeDistanceUnits(heightData: Array<[number, number | null]>, expectedTotalDistance?: number): Array<[number, number | null]> {
    if (heightData.length === 0) return heightData
    
    // Verificar se a distância máxima é maior que 100 (provavelmente em metros)
    const maxDistance = Math.max(...heightData.map(([dist]) => dist))
    
    console.log('🔍 Distance normalization debug:', {
      maxDistance,
      expectedTotalDistance,
      isLikelyInMeters: maxDistance > 100,
      sampleDistances: heightData.slice(0, 3).map(([dist]) => dist)
    })
    
    // Se a distância máxima é maior que 100, provavelmente está em metros
    // Converter para quilómetros para consistência com o gráfico
    if (maxDistance > 100) {
      console.log('🔄 Converting distances from meters to kilometers')
      const convertedData = heightData.map(([distance, height]) => [distance / 1000, height])
      
      // Verificar se a distância convertida corresponde à esperada
      if (expectedTotalDistance) {
        const convertedMaxDistance = Math.max(...convertedData.map(([dist]) => dist || 0))
        const difference = Math.abs(convertedMaxDistance - expectedTotalDistance)
        console.log('📏 Distance alignment check:', {
          convertedMaxDistance: convertedMaxDistance.toFixed(3),
          expectedTotalDistance: expectedTotalDistance.toFixed(3),
          difference: difference.toFixed(3)
        })
      }
      
      return convertedData as Array<[number, number | null]>
    }
    
    // Se já está em quilómetros, retornar como está
    return heightData
  }

  /**
   * Interpola pontos de altitude para criar mais detalhe no gráfico
   */
  interpolateHeightPoints(heightData: Array<[number, number | null]>, maxPoints: number = 50, expectedTotalDistance?: number): Array<[number, number | null]> {
    if (heightData.length <= 1) return heightData
    
    // Normalizar unidades de distância primeiro
    const normalizedData = this.normalizeDistanceUnits(heightData, expectedTotalDistance)
    
    // Filter out null heights
    const validPoints = normalizedData.filter(([, height]) => height !== null) as Array<[number, number]>
    if (validPoints.length <= 1) return normalizedData
    
    const totalDistance = validPoints[validPoints.length - 1][0]
    const stepDistance = totalDistance / (maxPoints - 1)
    
    const interpolatedPoints: Array<[number, number | null]> = []
    
    for (let i = 0; i < maxPoints; i++) {
      const targetDistance = i * stepDistance
      
      // Find the two surrounding points
      let lowerPoint: [number, number] | null = null
      let upperPoint: [number, number] | null = null
      
      for (let j = 0; j < validPoints.length - 1; j++) {
        if (validPoints[j][0] <= targetDistance && validPoints[j + 1][0] >= targetDistance) {
          lowerPoint = validPoints[j]
          upperPoint = validPoints[j + 1]
          break
        }
      }
      
      if (lowerPoint && upperPoint) {
        // Linear interpolation
        const ratio = (targetDistance - lowerPoint[0]) / (upperPoint[0] - lowerPoint[0])
        const interpolatedHeight = lowerPoint[1] + (upperPoint[1] - lowerPoint[1]) * ratio
        interpolatedPoints.push([targetDistance, interpolatedHeight])
      } else if (i === 0) {
        // First point
        interpolatedPoints.push([0, validPoints[0][1]])
      } else if (i === maxPoints - 1) {
        // Last point
        interpolatedPoints.push([totalDistance, validPoints[validPoints.length - 1][1]])
      } else {
        // Fallback - use closest point
        const closestPoint = validPoints.reduce((closest, point) => 
          Math.abs(point[0] - targetDistance) < Math.abs(closest[0] - targetDistance) ? point : closest
        )
        interpolatedPoints.push([targetDistance, closestPoint[1]])
      }
    }
    
    return interpolatedPoints
  }

  /**
   * Formata informações de altitude para exibição
   */
  formatHeightInfo(heightResponse: ValhallaHeightResponse): {
    avgHeight: string
    minHeight: string
    maxHeight: string
    elevationGain: string
    elevationLoss: string
  } {
    console.log('formatHeightInfo called with:', heightResponse)
    
    // Debug: Check range_height data units
    if (heightResponse.range_height && heightResponse.range_height.length > 0) {
      const firstDistance = heightResponse.range_height[0][0]
      const lastDistance = heightResponse.range_height[heightResponse.range_height.length - 1][0]
      console.log('🔍 Distance units debug:', {
        firstDistance,
        lastDistance,
        totalDistance: lastDistance - firstDistance,
        maxDistance: Math.max(...heightResponse.range_height.map(([dist]) => dist)),
        sampleData: heightResponse.range_height.slice(0, 3)
      })
    }
    
    // Extract heights from range_height array
    const heights = heightResponse.range_height
      ?.map(([, height]) => height)
      .filter(height => height !== null && height !== undefined && typeof height === 'number') as number[] || []

    console.log('Processing heights from range_height:', heights)

    if (heights.length === 0) {
      // Try to get heights from shape array if available
      const shapeHeights = heightResponse.shape
        ?.map(point => point.height)
        .filter(height => height !== null && height !== undefined && typeof height === 'number') as number[] || []
      
      console.log('Shape heights from shape array:', shapeHeights)
      
      if (shapeHeights.length === 0) {
        console.log('No height data available, returning N/A values')
        return {
          avgHeight: 'N/A',
          minHeight: 'N/A',
          maxHeight: 'N/A',
          elevationGain: 'N/A',
          elevationLoss: 'N/A'
        }
      }
      
      // Use shape heights if range_height is not available
      const avgHeight = shapeHeights.reduce((sum, h) => sum + h, 0) / shapeHeights.length
      const minHeight = Math.min(...shapeHeights)
      const maxHeight = Math.max(...shapeHeights)

      // Calculate elevation gain/loss
      let elevationGain = 0
      let elevationLoss = 0

      for (let i = 1; i < shapeHeights.length; i++) {
        const diff = shapeHeights[i] - shapeHeights[i - 1]
        if (diff > 0) {
          elevationGain += diff
        } else {
          elevationLoss += Math.abs(diff)
        }
      }

      console.log('Calculated height info from shape:', { avgHeight, minHeight, maxHeight, elevationGain, elevationLoss })

      return {
        avgHeight: `${Math.round(avgHeight)}m`,
        minHeight: `${Math.round(minHeight)}m`,
        maxHeight: `${Math.round(maxHeight)}m`,
        elevationGain: `+${Math.round(elevationGain)}m`,
        elevationLoss: `-${Math.round(elevationLoss)}m`
      }
    }

    const avgHeight = heights.reduce((sum, h) => sum + h, 0) / heights.length
    const minHeight = Math.min(...heights)
    const maxHeight = Math.max(...heights)

    // Calculate elevation gain/loss
    let elevationGain = 0
    let elevationLoss = 0

    for (let i = 1; i < heights.length; i++) {
      const diff = heights[i] - heights[i - 1]
      if (diff > 0) {
        elevationGain += diff
      } else {
        elevationLoss += Math.abs(diff)
      }
    }

    console.log('Calculated height info from range_height:', { avgHeight, minHeight, maxHeight, elevationGain, elevationLoss })

    return {
      avgHeight: `${Math.round(avgHeight)}m`,
      minHeight: `${Math.round(minHeight)}m`,
      maxHeight: `${Math.round(maxHeight)}m`,
      elevationGain: `+${Math.round(elevationGain)}m`,
      elevationLoss: `-${Math.round(elevationLoss)}m`
    }
  }

  /**
   * Decodifica uma string de forma (shape) do Valhalla para coordenadas
   * Usa a biblioteca @mapbox/polyline para decodificação confiável
   */
  decodeShape(encoded: string): ValhallaLocation[] {
    console.log('decodeShape called with encoded string:', encoded)
    
    if (!encoded || encoded.length === 0) {
      console.warn('Empty encoded string provided to decodeShape')
      return []
    }
    
    // Force manual decoding for accurate coordinates (Lisboa coordinates)
    console.log('Using manual decoding for accurate coordinates')
    return this.decodeShapeManual(encoded)
  }

  /**
   * Decodificação manual como fallback
   */
  private decodeShapeManual(encoded: string): ValhallaLocation[] {
    console.log('Using manual decoding for shape:', encoded)
    const points: ValhallaLocation[] = []
    let index = 0
    let lat = 0
    let lng = 0

    while (index < encoded.length) {
      let shift = 0
      let result = 0
      let byte: number

      // Decodificar latitude
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)

      const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
      lat += deltaLat

      shift = 0
      result = 0

      // Decodificar longitude
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)

      const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
      lng += deltaLng

      // Test different conversion factors to find the correct one
      const finalLat1e5 = lat * 1e-5
      const finalLng1e5 = lng * 1e-5
      const finalLat1e6 = lat * 1e-6
      const finalLng1e6 = lng * 1e-6
      
      // Use 1e-6 for now (standard Google polyline encoding)
      const finalLat = finalLat1e6
      const finalLng = finalLng1e6
      
      points.push({
        lat: finalLat,
        lon: finalLng,
      })
      
      // Debug: Log first few points with both conversion factors
      if (points.length <= 3) {
        console.log(`Point ${points.length} - 1e-5:`, { lat: finalLat1e5, lon: finalLng1e5 })
        console.log(`Point ${points.length} - 1e-6:`, { lat: finalLat1e6, lon: finalLng1e6 })
        console.log(`Point ${points.length} - Using:`, { lat: finalLat, lon: finalLng })
      }
    }

    console.log('🎯 Manual decoding completed, points:', points.length)
    if (points.length > 0) {
      console.log('🎯 First manual decoded point:', points[0])
      console.log('🎯 Last manual decoded point:', points[points.length - 1])
      console.log('🎯 All manual decoded points:', points)
    } else {
      console.warn('🎯 Manual decoding returned no points')
    }

    return points
  }

  /**
   * Decodifica uma string de forma (shape) do Valhalla para coordenadas (versão corrigida)
   * Implementação robusta do algoritmo de decodificação do Google Polyline
   */
  decodeShapeCorrected(encoded: string): ValhallaLocation[] {
    const points: ValhallaLocation[] = []
    let index = 0
    let lat = 0
    let lng = 0

    while (index < encoded.length) {
      let shift = 0
      let result = 0
      let byte: number

      // Decodificar latitude
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)

      const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
      lat += deltaLat

      shift = 0
      result = 0

      // Decodificar longitude
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)

      const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
      lng += deltaLng

      points.push({
        lat: lat * 1e-6,
        lon: lng * 1e-6,
      })
    }

    return points
  }

  /**
   * Decodifica uma string de forma (shape) do Valhalla para coordenadas (versão alternativa)
   * Usa uma implementação diferente do algoritmo de decodificação
   */
  decodeShapeAlternative(encoded: string): ValhallaLocation[] {
    const points: ValhallaLocation[] = []
    let index = 0
    let lat = 0
    let lng = 0

    while (index < encoded.length) {
      let shift = 0
      let result = 0
      let byte: number

      // Decodificar latitude
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)

      const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
      lat += deltaLat

      shift = 0
      result = 0

      // Decodificar longitude
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)

      const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1
      lng += deltaLng

      // Usar divisão em vez de multiplicação
      points.push({
        lat: lat / 100000,
        lon: lng / 100000,
      })
    }

    return points
  }

  /**
   * Converte coordenadas de histórias para formato Valhalla
   */
  convertStoriesToLocations(stories: Array<{ id: string; name: string; lat: number; lng: number }>): ValhallaLocation[] {
    return stories.map(story => ({
      lat: story.lat,
      lon: story.lng,
    }))
  }

  /**
   * Formata duração em segundos para string legível
   */
  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  /**
   * Formata distância em quilómetros para string legível
   */
  formatDistance(km: number): string {
    if (km < 1) {
      return `${Math.round(km * 1000)}m`
    }
    return `${km.toFixed(1)}km`
  }

  /**
   * Verifica se o servidor está disponível antes de fazer requests críticos
   */
  async ensureServerAvailable(): Promise<void> {
    const status = await this.checkStatus()
    if (!status.available) {
      throw new Error(status.error || 'Servidor Valhalla não está disponível. Verifique se o servidor está ligado.')
    }
  }
}

// Instância singleton do serviço
// Usa proxy por padrão para evitar problemas de CORS
export const valhallaService = new ValhallaService('http://localhost:8002', true)

// Hook para usar o serviço Valhalla
export const useValhalla = () => {
  return {
    checkStatus: valhallaService.checkStatus.bind(valhallaService),
    calculateRoute: valhallaService.calculateRoute.bind(valhallaService),
    getHeight: valhallaService.getHeight.bind(valhallaService),
    getRouteHeight: valhallaService.getRouteHeight.bind(valhallaService),
    getHeightForCoordinates: valhallaService.getHeightForCoordinates.bind(valhallaService),
    formatHeightInfo: valhallaService.formatHeightInfo.bind(valhallaService),
    interpolateHeightPoints: valhallaService.interpolateHeightPoints.bind(valhallaService),
    decodeShape: valhallaService.decodeShape.bind(valhallaService),
    decodeShapeCorrected: valhallaService.decodeShapeCorrected.bind(valhallaService),
    convertStoriesToLocations: valhallaService.convertStoriesToLocations.bind(valhallaService),
    formatDuration: valhallaService.formatDuration.bind(valhallaService),
    formatDistance: valhallaService.formatDistance.bind(valhallaService),
    ensureServerAvailable: valhallaService.ensureServerAvailable.bind(valhallaService),
  }
}
