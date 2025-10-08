'use client'

import { useState, useEffect, useRef } from 'react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { Search, Loader2 } from 'lucide-react'
import { locationsApi, storiesApi } from '@/lib/api'
import type { Location, Story, CreateLocationRequest, UpdateLocationRequest } from '@/types'
import { LocationModal } from '@/components/locations/LocationModal'
import mapboxgl from 'mapbox-gl'
import { getMapboxToken, getMapboxStyle, MAPBOX_CONFIG } from '@/lib/mapbox'

// Import Mapbox CSS
import 'mapbox-gl/dist/mapbox-gl.css'

export default function MapContent() {
  const [locations, setLocations] = useState<Location[]>([])
  const [stories, setStories] = useState<Story[]>([])
  const [loading, setLoading] = useState(false)
  const [mapSearchQuery, setMapSearchQuery] = useState('')
  const [mapSearchLoading, setMapSearchLoading] = useState(false)
  const [mapSearchResults, setMapSearchResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([])
  const [showLocations, setShowLocations] = useState(true)
  const [showStories, setShowStories] = useState(true)
  
  // Modal states
  const [locationModalOpen, setLocationModalOpen] = useState(false)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  
  // Map references
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const circlesRef = useRef<Map<string, string>>(new Map()) // Store layer IDs
  const storyMarkersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const storyCirclesRef = useRef<Map<string, string>>(new Map())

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

  // Load locations and stories
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        await Promise.all([fetchLocations(), fetchStories()])
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Render locations and stories on map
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
            'circle-color': location.color || '#2563eb',
            'circle-opacity': 0.2,
            'circle-stroke-width': 2,
            'circle-stroke-color': location.color || '#2563eb'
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
          <svg width="24" height="24" viewBox="0 0 20 20" fill="${location.color || '#2563eb'}">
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
            'circle-color': '#7c3aed',
            'circle-opacity': 0.15,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#7c3aed'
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
          <svg width="24" height="24" viewBox="0 0 20 20" fill="#7c3aed">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-3 min-w-64">
                <div class="flex items-start justify-between mb-2">
                  <h3 class="font-semibold text-gray-900 flex items-center">
                    <svg class="w-4 h-4 mr-2 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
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
  }, [locations, stories, showLocations, showStories])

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

  // Handle opening edit modal
  const handleEditLocation = (location: Location) => {
    setEditingLocation(location)
    setLocationModalOpen(true)
  }

  // Handle modal submission
  const handleLocationSubmit = async (data: CreateLocationRequest | UpdateLocationRequest) => {
    try {
      if (editingLocation) {
        await locationsApi.update(editingLocation.id, data as UpdateLocationRequest)
      } else {
        await locationsApi.create(data as CreateLocationRequest)
      }
      await fetchLocations()
      setLocationModalOpen(false)
      setEditingLocation(null)
    } catch (error) {
      console.error('Error saving location:', error)
    }
  }

  return (
    <AppLayoutWrapper>
      <div className="h-full flex flex-col">
        {/* Map Container */}
        <div className="flex-1 relative">
          {loading && (
            <div className="absolute top-4 right-4 z-10 flex items-center space-x-2 bg-white px-3 py-2 rounded-lg shadow-lg">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-sm text-gray-600">A carregar localizações...</span>
            </div>
          )}
          
          <div 
            ref={mapContainerRef} 
            className="w-full h-full rounded-lg overflow-hidden"
          />
        </div>

        {/* Controls Section - Below Map */}
        <div className="bg-white border-t border-gray-200 p-4 space-y-4">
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
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <span>Histórias ({stories.filter(s => s.is_active).length})</span>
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
                    className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <span>Mostrar Histórias</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Modal */}
        <LocationModal
          isOpen={locationModalOpen}
          onClose={() => {
            setLocationModalOpen(false)
            setEditingLocation(null)
          }}
          location={editingLocation}
          onSubmit={handleLocationSubmit}
        />
      </div>
    </AppLayoutWrapper>
  )
}
