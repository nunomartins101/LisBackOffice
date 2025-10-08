'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { Search, Loader2 } from 'lucide-react'
import { locationsApi, storiesApi, routesApi } from '@/lib/api'
import type { Location, Story, RouteEntity } from '@/types'
import mapboxgl from 'mapbox-gl'
import { getMapboxToken, getMapboxStyle, MAPBOX_CONFIG } from '@/lib/mapbox'
import { valhallaService, type ValhallaLocation } from '@/lib/valhallaService'

// Import Mapbox CSS
import 'mapbox-gl/dist/mapbox-gl.css'

export default function MapContent() {
  const router = useRouter()
  const [locations, setLocations] = useState<Location[]>([])
  const [stories, setStories] = useState<Story[]>([])
  const [routes, setRoutes] = useState<RouteEntity[]>([])
  const [loading, setLoading] = useState(false)
  const [mapSearchQuery, setMapSearchQuery] = useState('')
  const [mapSearchLoading, setMapSearchLoading] = useState(false)
  const [mapSearchResults, setMapSearchResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([])
  const [showLocations, setShowLocations] = useState(true)
  const [showStories, setShowStories] = useState(true)
  const [showRoutes, setShowRoutes] = useState(true)
  
  // Map references
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const circlesRef = useRef<Map<string, string>>(new Map()) // Store layer IDs
  const storyMarkersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const storyCirclesRef = useRef<Map<string, string>>(new Map())
  const routeLayersRef = useRef<Map<string, string>>(new Map()) // Store route layer IDs

  // Fetch locations
  const fetchLocations = async () => {
    try {
      const response = await locationsApi.getAll({
        limit: 1000,
        lang: 'pt'
      })
      console.log('Fetched locations from API:', response.data)
      setLocations(response.data || [])
    } catch (error) {
      console.error('Error fetching locations:', error)
    }
  }

  // Fetch stories
  const fetchStories = async () => {
    try {
      const response = await storiesApi.getAll({
        limit: 1000,
        lang: 'pt'
      })
      console.log('Fetched stories from API:', response.data)
      setStories(response.data || [])
    } catch (error) {
      console.error('Error fetching stories:', error)
    }
  }

  // Fetch routes
  const fetchRoutes = async () => {
    try {
      const response = await routesApi.getAll({
        limit: 1000,
        lang: 'pt'
      })
      console.log('Fetched routes from API:', response.data)
      setRoutes(response.data || [])
    } catch (error) {
      console.error('Error fetching routes:', error)
    }
  }

  // Fetch map search results
  const fetchMapSearch = async (query: string) => {
    if (!query || query.trim().length < 3) {
      setMapSearchResults([])
      return
    }
    setMapSearchLoading(true)
    try {
      let bboxParams = ''
      if (mapInstanceRef.current) {
        try {
          const bounds = mapInstanceRef.current.getBounds()
          if (bounds) {
            const ne = bounds.getNorthEast()
            const sw = bounds.getSouthWest()
            const left = sw.lng
            const right = ne.lng
            const top = ne.lat
            const bottom = sw.lat
            bboxParams = `&viewbox=${left},${top},${right},${bottom}&bounded=1`
          }
        } catch {
          // ignore bounds errors
        }
      }
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1${bboxParams}`
      const res = await fetch(url, { headers: { 'Accept-Language': 'pt' } })
      const data = await res.json()
      setMapSearchResults(Array.isArray(data) ? data : [])
    } catch {
      setMapSearchResults([])
    } finally {
      setMapSearchLoading(false)
    }
  }

  // Initialize map
  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return
    if (mapInstanceRef.current) return // Already initialized

    try {
      // Set Mapbox access token
      mapboxgl.accessToken = getMapboxToken()

      // Initialize map
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: getMapboxStyle(),
        center: MAPBOX_CONFIG.defaultCenter,
        zoom: MAPBOX_CONFIG.defaultZoom,
        collectResourceTiming: MAPBOX_CONFIG.collectResourceTiming,
      })

      // Add navigation controls
      map.addControl(new mapboxgl.NavigationControl(), 'top-right')

      mapInstanceRef.current = map

      console.log('Mapbox map initialized successfully')
    } catch (error) {
      console.error('Error initializing Mapbox map:', error)
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        markersRef.current.clear()
        circlesRef.current.clear()
        storyMarkersRef.current.clear()
        storyCirclesRef.current.clear()
      }
    }
  }, [])

  // Load locations, stories, and routes
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        await Promise.all([fetchLocations(), fetchStories(), fetchRoutes()])
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Render locations, stories, and routes on map
  useEffect(() => {
    if (!mapInstanceRef.current) return

    const map = mapInstanceRef.current

    // Clear existing markers and circles
    markersRef.current.forEach(marker => marker.remove())
    storyMarkersRef.current.forEach(marker => marker.remove())
    markersRef.current.clear()
    storyMarkersRef.current.clear()

    // Remove circle layers
    circlesRef.current.forEach((layerId) => {
      if (map.getLayer(layerId)) map.removeLayer(layerId)
      if (map.getSource(layerId)) map.removeSource(layerId)
    })
    storyCirclesRef.current.forEach((layerId) => {
      if (map.getLayer(layerId)) map.removeLayer(layerId)
      if (map.getSource(layerId)) map.removeSource(layerId)
    })
    circlesRef.current.clear()
    storyCirclesRef.current.clear()

    // Remove route layers
    routeLayersRef.current.forEach((layerId) => {
      if (map.getLayer(layerId)) map.removeLayer(layerId)
      if (map.getSource(layerId)) map.removeSource(layerId)
    })
    routeLayersRef.current.clear()

    // Render locations
    if (showLocations) {
      locations.forEach(location => {
        if (!location.latitude || !location.longitude) return

        console.log(`Location: ${location.name}`, {
          latitude: location.latitude,
          longitude: location.longitude,
          radius: location.radius,
          isInLisbonRange: location.latitude >= 38.6 && location.latitude <= 38.9 && 
                          location.longitude >= -9.3 && location.longitude <= -8.9
        })

        const lat = typeof location.latitude === 'string' ? parseFloat(location.latitude) : location.latitude
        const lng = typeof location.longitude === 'string' ? parseFloat(location.longitude) : location.longitude
        
        if (isNaN(lat) || isNaN(lng)) {
          console.warn(`Invalid coordinates for location ${location.name}:`, { lat, lng })
          return
        }

        // Create circle layer for radius
        const circleLayerId = `location-circle-${location.id}`
        const circleSourceId = `location-circle-${location.id}`
        
        map.addSource(circleSourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [lng, lat]
            },
            properties: {}
          }
        })

        map.addLayer({
          id: circleLayerId,
          type: 'circle',
          source: circleSourceId,
          paint: {
            'circle-radius': {
              stops: [
                [0, 0],
                [20, location.radius / 0.075] // Approximate conversion for Mapbox
              ],
              base: 2
            },
            'circle-color': '#2563eb', // Always blue in general map
            'circle-opacity': 0.2,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#2563eb' // Always blue in general map
          }
        })

        circlesRef.current.set(location.id, circleLayerId)

        // Create marker
        const el = document.createElement('div')
        el.className = 'mapbox-marker-location'
        el.style.width = '24px'
        el.style.height = '24px'
        el.style.cursor = 'pointer'
        el.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 20 20" fill="#2563eb">
            <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-3 min-w-64">
                <div class="flex items-start justify-between mb-2">
                  <h3 class="font-semibold text-gray-900 flex items-center">
                    <svg class="w-4 h-4 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
                    </svg>
                    ${location.name}
                  </h3>
                </div>
                ${location.description ? `<p class="text-sm text-gray-600 mb-2">${location.description}</p>` : ''}
                ${location.address ? `<p class="text-xs text-gray-500 mb-1">${location.address}</p>` : ''}
                <p class="text-xs text-gray-500 mb-1">Raio: ${location.radius}m</p>
                <p class="text-xs text-gray-500 mb-3">${location.is_active ? 'Ativo' : 'Inativo'}</p>
                <button 
                  onclick="window.editLocation('${location.id}')"
                  class="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-2 rounded-md flex items-center justify-center transition-colors"
                >
                  <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                  </svg>
                  Editar Localização
                </button>
              </div>
            `))
          .addTo(map)

        markersRef.current.set(location.id, marker)
      })
    }

    // Render stories
    if (showStories) {
      stories.forEach(story => {
        if (!story.latitude || !story.longitude) return

        console.log(`Story: ${story.title}`, {
          latitude: story.latitude,
          longitude: story.longitude,
          radius: story.radius,
          isInLisbonRange: story.latitude >= 38.6 && story.latitude <= 38.9 && 
                          story.longitude >= -9.3 && story.longitude <= -8.9
        })

        const lat = typeof story.latitude === 'string' ? parseFloat(story.latitude) : story.latitude
        const lng = typeof story.longitude === 'string' ? parseFloat(story.longitude) : story.longitude
        
        if (isNaN(lat) || isNaN(lng)) {
          console.warn(`Invalid coordinates for story ${story.title}:`, { lat, lng })
          return
        }

        // Create circle layer for radius
        const circleLayerId = `story-circle-${story.id}`
        const circleSourceId = `story-circle-${story.id}`
        
        map.addSource(circleSourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [lng, lat]
            },
            properties: {}
          }
        })

        map.addLayer({
          id: circleLayerId,
          type: 'circle',
          source: circleSourceId,
          paint: {
            'circle-radius': {
              stops: [
                [0, 0],
                [20, story.radius / 0.075]
              ],
              base: 2
            },
            'circle-color': '#EF4444',
            'circle-opacity': 0.15,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#EF4444'
          }
        })

        storyCirclesRef.current.set(story.id, circleLayerId)

        // Create marker
        const el = document.createElement('div')
        el.className = 'mapbox-marker-story'
        el.style.width = '24px'
        el.style.height = '24px'
        el.style.cursor = 'pointer'
        el.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 20 20" fill="#EF4444">
            <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-3 min-w-64">
                <div class="flex items-start justify-between mb-2">
                  <h3 class="font-semibold text-gray-900 flex items-center">
                    <svg class="w-4 h-4 mr-2 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
                    </svg>
                    ${story.title}
                  </h3>
                </div>
                ${story.description ? `<p class="text-sm text-gray-600 mb-2">${story.description}</p>` : ''}
                <p class="text-xs text-gray-500 mb-1">Raio: ${story.radius}m</p>
                <p class="text-xs text-gray-500">${story.is_active ? 'Ativo' : 'Inativo'} • ${story.is_free ? 'Gratuito' : 'Pago'}</p>
              </div>
            `))
          .addTo(map)

        storyMarkersRef.current.set(story.id, marker)
      })
    }

    // Render routes
    if (showRoutes && routes.length > 0) {
      console.log('🗺️ Starting route rendering, total routes:', routes.length)
      
      // Use Promise.all to properly handle async operations
      const renderRoutes = async () => {
        const routePromises = routes.map(async (route) => {
          if (!route.content_url) {
            console.warn(`⚠️ Route ${route.name} has no content_url`)
            return
          }

          try {
            console.log(`📥 Fetching route data for ${route.name} from:`, route.content_url)
            
            // Fetch route JSON data
            const response = await fetch(route.content_url)
            if (!response.ok) {
              console.warn(`❌ Failed to load route data for ${route.name}:`, response.status)
              return
            }

            const routeData = await response.json()
            console.log(`✅ Route data loaded for ${route.name}:`, routeData)
            
            if (!routeData.valhalla_response?.trip?.legs) {
              console.warn(`⚠️ No valhalla route data found for ${route.name}`)
              return
            }

            // Decode route shapes
            const allDecodedPoints: ValhallaLocation[] = []
            
            for (const leg of routeData.valhalla_response.trip.legs) {
              if (leg.shape) {
                try {
                  const decodedLeg = valhallaService.decodeShape(leg.shape)
                  allDecodedPoints.push(...decodedLeg)
                  console.log(`📍 Decoded leg with ${decodedLeg.length} points`)
                } catch (err) {
                  console.warn('⚠️ Error decoding route leg:', err)
                }
              }
            }

            if (allDecodedPoints.length < 2) {
              console.warn(`⚠️ Not enough points for route ${route.name}: ${allDecodedPoints.length}`)
              return
            }

            console.log(`🎯 Total decoded points for ${route.name}:`, allDecodedPoints.length)

            // Create route line on map
            const routeLayerId = `route-line-${route.id}`
            const routeSourceId = `route-source-${route.id}`

            const coordinates = allDecodedPoints.map(point => [point.lon, point.lat])
            console.log(`📐 Creating route with ${coordinates.length} coordinates`)

            // Check if source/layer already exists and remove them
            if (map.getLayer(routeLayerId)) {
              map.removeLayer(routeLayerId)
            }
            if (map.getSource(routeSourceId)) {
              map.removeSource(routeSourceId)
            }

            map.addSource(routeSourceId, {
              type: 'geojson',
              data: {
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates: coordinates
                },
                properties: {
                  name: route.name,
                  description: route.description || ''
                }
              }
            })

            // Generate a distinct color for each route (cycling through colors)
            const routeColors = ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444']
            const colorIndex = routes.indexOf(route) % routeColors.length
            const routeColor = routeColors[colorIndex]

            map.addLayer({
              id: routeLayerId,
              type: 'line',
              source: routeSourceId,
              paint: {
                'line-color': routeColor,
                'line-width': 4,
                'line-opacity': 0.8
              }
            })

            routeLayersRef.current.set(route.id, routeLayerId)

            // Add route info on click
            const clickHandler = (e: mapboxgl.MapMouseEvent) => {
              // Prevent the click from propagating to the map
              e.preventDefault()
              
              const popup = new mapboxgl.Popup({ 
                offset: 25,
                closeButton: true,
                closeOnClick: true
              })
                .setLngLat(e.lngLat)
                .setHTML(`
                  <div class="p-3 min-w-64">
                    <div class="flex items-start justify-between mb-2">
                      <h3 class="font-semibold text-gray-900 flex items-center">
                        <svg class="w-4 h-4 mr-2" style="color: ${routeColor}" fill="currentColor" viewBox="0 0 20 20">
                          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-11.25a.75.75 0 00-1.5 0v4.59L7.3 9.24a.75.75 0 00-1.1 1.02l3.25 3.5a.75.75 0 001.1 0l3.25-3.5a.75.75 0 10-1.1-1.02l-1.95 2.1V6.75z" clip-rule="evenodd"/>
                        </svg>
                        ${route.name}
                      </h3>
                    </div>
                    ${route.description ? `<p class="text-sm text-gray-600 mb-2">${route.description}</p>` : ''}
                    ${routeData.route_info?.distance ? `<p class="text-xs text-gray-500 mb-1">📏 Distância: ${routeData.route_info.distance}</p>` : ''}
                    ${routeData.route_info?.duration ? `<p class="text-xs text-gray-500 mb-1">⏱️ Duração: ${routeData.route_info.duration}</p>` : ''}
                    ${routeData.route_info?.stops?.length ? `<p class="text-xs text-gray-500 mb-1">📍 Paragens: ${routeData.route_info.stops.length}</p>` : ''}
                    ${routeData.route_info?.transport_type ? `<p class="text-xs text-gray-500 mb-1">🚶 Tipo: ${routeData.route_info.transport_type === 'pedestrian' ? 'A pé' : routeData.route_info.transport_type === 'auto' ? 'Automóvel' : routeData.route_info.transport_type === 'bicycle' ? 'Bicicleta' : 'Transporte Público'}</p>` : ''}
                    <p class="text-xs text-gray-500">${route.is_active ? '✅ Ativo' : '⚠️ Inativo'} • ${route.is_free ? '🆓 Gratuito' : '💰 Pago'}</p>
                  </div>
                `)
                .addTo(map)
            }

            map.on('click', routeLayerId, clickHandler)

            // Change cursor on hover
            map.on('mouseenter', routeLayerId, () => {
              map.getCanvas().style.cursor = 'pointer'
            })

            map.on('mouseleave', routeLayerId, () => {
              map.getCanvas().style.cursor = ''
            })

            console.log(`✅ Route ${route.name} rendered successfully with ${allDecodedPoints.length} points`)
          } catch (error) {
            console.error(`❌ Error rendering route ${route.name}:`, error)
          }
        })

        await Promise.all(routePromises)
        console.log('✅ All routes rendering completed')
      }

      renderRoutes().catch(err => {
        console.error('❌ Error in renderRoutes:', err)
      })
    }
  }, [locations, stories, routes, showLocations, showStories, showRoutes])

  // Update global functions for popup buttons
  useEffect(() => {
    if (typeof window === 'undefined') return

    ;(window as unknown as Record<string, unknown>).editLocation = (locationId: string) => {
      const location = locations.find(l => l.id === locationId)
      if (location) {
        handleEditLocation(location)
      }
    }
  }, [locations])

  // Handle map search
  const handleMapSearch = async () => {
    if (!mapSearchQuery || mapSearchQuery.trim().length < 3) return
    await fetchMapSearch(mapSearchQuery)
  }

  // Handle search result selection
  const handleSelectMapSearch = (item: { display_name: string; lat: string; lon: string }) => {
    const lat = parseFloat(item.lat)
    const lng = parseFloat(item.lon)
    if (Number.isFinite(lat) && Number.isFinite(lng) && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({ center: [lng, lat], zoom: 16 })
      setMapSearchResults([])
    }
  }

  // Handle opening edit page
  const handleEditLocation = (location: Location) => {
    router.push(`/locations/${location.id}/edit`)
  }

  return (
    <AppLayoutWrapper>
      <div className="h-full flex flex-col">
        {/* Map Container */}
        <div className="relative" style={{ height: '75vh' }}>
          {loading && (
            <div className="absolute top-4 right-4 z-10 flex items-center space-x-2 bg-white px-3 py-2 rounded-lg shadow-lg">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-sm text-gray-600">A carregar mapa...</span>
            </div>
          )}
          
          <div 
            ref={mapContainerRef} 
            className="w-full h-full rounded-lg overflow-hidden"
          />
        </div>

        {/* Controls Section - Below Map */}
        <div className="bg-white border-t border-gray-200 p-4 space-y-4 overflow-y-auto" style={{ maxHeight: 'calc(25vh - 1rem)' }}>
          {/* Search Bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={mapSearchQuery}
                onChange={(e) => setMapSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleMapSearch()
                  }
                }}
                className="form-input pl-10"
                placeholder="Pesquisar local no mapa..."
              />
            </div>
            <button
              onClick={handleMapSearch}
              disabled={mapSearchLoading || !mapSearchQuery || mapSearchQuery.trim().length < 3}
              className="btn-primary whitespace-nowrap"
            >
              {mapSearchLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  A procurar...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Procurar
                </>
              )}
            </button>
          </div>
          
          {/* Search Results */}
          {mapSearchResults.length > 0 && (
            <div className="max-h-56 overflow-auto rounded-md border border-gray-200 bg-white shadow">
              {mapSearchResults.slice(0, 5).map((result, idx) => (
                <div
                  key={`${result.lat}-${result.lon}-${idx}`}
                  className="cursor-pointer px-3 py-2 text-sm hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                  onMouseEnter={() => {
                    const lat = parseFloat(result.lat)
                    const lng = parseFloat(result.lon)
                    if (Number.isFinite(lat) && Number.isFinite(lng) && mapInstanceRef.current) {
                      mapInstanceRef.current.flyTo({ center: [lng, lat], zoom: 16, duration: 500 })
                    }
                  }}
                  onClick={() => handleSelectMapSearch(result)}
                >
                  <div className="font-medium text-gray-800 truncate">{result.display_name}</div>
                  <div className="text-xs text-gray-500">
                    {parseFloat(result.lat).toFixed(4)}, {parseFloat(result.lon).toFixed(4)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Toggle Controls */}
          <div className="bg-gray-50 px-4 py-3 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span>Localizações ({locations.filter(l => l.is_active).length})</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span>Histórias ({stories.filter(s => s.is_active).length})</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-1 bg-purple-600"></div>
                  <span>Rotas ({routes.filter(r => r.is_active).length})</span>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showLocations}
                    onChange={(e) => setShowLocations(e.target.checked)}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span>Mostrar Localizações</span>
                </label>
                
                <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showStories}
                    onChange={(e) => setShowStories(e.target.checked)}
                    className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500 focus:ring-2"
                  />
                  <span>Mostrar Histórias</span>
                </label>

                <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showRoutes}
                    onChange={(e) => setShowRoutes(e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <span>Mostrar Rotas</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayoutWrapper>
  )
}
