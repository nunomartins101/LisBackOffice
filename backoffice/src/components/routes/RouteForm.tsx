'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Route as RouteIcon, Save, Loader2, Languages, Navigation, AlertCircle, Download, Trash2, CheckCircle, ArrowLeft, Maximize2, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { RouteEntity, CreateRouteRequest, UpdateRouteRequest, Story } from '@/types'
import { storiesApi, routesApi } from '@/lib/api'
import { ImageUploadField } from '@/components/image/ImageUploadField'
import { Combobox } from '@/components/ui/Combobox'
import { Button } from '@/components/ui/button'
import { AltitudeChart } from '@/components/ui/AltitudeChart'
import { valhallaService, type ValhallaLocation, type ValhallaRouteRequest, type ValhallaRouteResponse } from '@/lib/valhallaService'
import { routeUploadApi } from '@/lib/routeUpload'
import { toast } from 'sonner'
import mapboxgl from 'mapbox-gl'
import { getMapboxToken, getMapboxStyle } from '@/lib/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'

interface RouteFormProps {
  route?: RouteEntity | null
  onSubmit: (data: CreateRouteRequest | UpdateRouteRequest) => Promise<void>
  language?: string
}

const routeSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  description: z.string().optional(),
  is_active: z.boolean(),
  is_free: z.boolean(),
  image_url: z.string().optional(),
  content_url: z.string().optional(),
  location_ids: z.array(z.string()),
  lang: z.string()
})

type StopOption = { id: string; name: string }

export function RouteForm({ route, onSubmit, language = 'pt' }: RouteFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState<'pt' | 'en'>(language as 'pt' | 'en')

  // Route stops selection (ordered)
  const [selectedStops, setSelectedStops] = useState<StopOption[]>([])
  const [showAddStop, setShowAddStop] = useState(false)

  // Stories search/options and metadata (coords)
  const [storyOptions, setStoryOptions] = useState<StopOption[]>([])
  const [storyLoading, setStoryLoading] = useState(false)
  const [storyQuery, setStoryQuery] = useState('')
  const storyMetaRef = useRef<Record<string, { lat: number; lng: number }>>({})

  // Map search states for location search
  const [mapSearchQuery, setMapSearchQuery] = useState('')
  const [mapSearchLoading, setMapSearchLoading] = useState(false)
  type MapSearchItem = { display_name: string; lat: string; lon: string }
  const [mapSearchResults, setMapSearchResults] = useState<MapSearchItem[]>([])
  const mapSearchDebounceRef = useRef<number | null>(null)

  // Map refs (Mapbox)
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapModalContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const mapModalRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  const modalMarkersRef = useRef<mapboxgl.Marker[]>([])
  const previewLayerId = 'route-preview-layer'
  const previewSourceId = 'route-preview-source'
  const valhallaLayerId = 'valhalla-route-layer'
  const valhallaSourceId = 'valhalla-route-source'
  const modalPreviewLayerId = 'modal-route-preview-layer'
  const modalPreviewSourceId = 'modal-route-preview-source'
  const modalValhallaLayerId = 'modal-valhalla-route-layer'
  const modalValhallaSourceId = 'modal-valhalla-route-source'
  const instructionMarkersRef = useRef<mapboxgl.Marker[]>([])
  const modalInstructionMarkersRef = useRef<mapboxgl.Marker[]>([])
  const [isMapModalOpen, setIsMapModalOpen] = useState(false)

  // Valhalla route generation states
  const [isGeneratingRoute, setIsGeneratingRoute] = useState(false)
  const [routeError, setRouteError] = useState<string | null>(null)
  const [routeInfo, setRouteInfo] = useState<{ 
    duration: string; 
    distance: string; 
    transportType: string; 
    heightInfo?: {
      avgHeight: string;
      minHeight: string;
      maxHeight: string;
      elevationGain: string;
      elevationLoss: string;
    };
    transitInfo?: {
      transfers: number;
      lines: Array<{
        type: string;
        name: string;
        shortName?: string;
        headsign?: string;
        color?: string;
        operator?: string;
        departureTime?: string;
        arrivalTime?: string;
      }>;
    };
  } | null>(null)
  const [valhallaRoute, setValhallaRoute] = useState<ValhallaLocation[] | null>(null)
  const [selectedTransportType, setSelectedTransportType] = useState<'pedestrian' | 'auto' | 'bicycle' | 'multimodal'>('pedestrian')
  
  // Transit-specific options
  const [transitOptions, setTransitOptions] = useState({
    use_bus: 1.0,
    use_rail: 1.0,
    use_transfers: 1.0
  })
  const [departureDateTime, setDepartureDateTime] = useState<string>('')
  const [dateTimeType, setDateTimeType] = useState<0 | 1 | 2>(1)
  const [valhallaResponse, setValhallaResponse] = useState<ValhallaRouteResponse | null>(null)
  const [isLoadingHeight, setIsLoadingHeight] = useState(false)
  const [heightData, setHeightData] = useState<Array<[number, number | null]> | null>(null)
  const [isUploadingRouteData, setIsUploadingRouteData] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isValid }
  } = useForm<z.infer<typeof routeSchema>>({
    resolver: zodResolver(routeSchema),
    mode: 'onChange'
  })

  // Reset form when route changes
  useEffect(() => {
    console.log('🔄 Form initialized/route changed')
    
    // Clear ALL map elements first
    console.log('🧹 Clearing all map elements')
    if (mapRef.current) {
      const map = mapRef.current
      if (map.getLayer(valhallaLayerId)) {
        console.log('🔄 Removing valhalla route layer')
        map.removeLayer(valhallaLayerId)
      }
      if (map.getSource(valhallaSourceId)) {
        console.log('🔄 Removing valhalla route source')
        map.removeSource(valhallaSourceId)
      }
      if (map.getLayer(previewLayerId)) {
        console.log('🔄 Removing preview route layer')
        map.removeLayer(previewLayerId)
      }
      if (map.getSource(previewSourceId)) {
        console.log('🔄 Removing preview route source')
        map.removeSource(previewSourceId)
      }
    }
    
    // Clear instruction markers
    if (instructionMarkersRef.current && instructionMarkersRef.current.length > 0) {
      console.log('🔄 Clearing instruction markers:', instructionMarkersRef.current.length)
      instructionMarkersRef.current.forEach((m) => m.remove())
      instructionMarkersRef.current = []
    }
    
    // Clear all markers
    if (markersRef.current && markersRef.current.length > 0) {
      console.log('🔄 Clearing all markers:', markersRef.current.length)
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
    }
    
    // Reset form with route data or defaults
    const defaultValues = {
      name: route?.name || '',
      description: route?.description || '',
      is_active: route?.is_active ?? true,
      is_free: route?.is_free ?? true,
      image_url: route?.image_url || '',
      content_url: route?.content_url || '',
      location_ids: [],
      lang: selectedLanguage
    }
    reset(defaultValues)
    setSelectedLanguage(language as 'pt' | 'en')
    
    // Clear all state variables
    console.log('🔄 Resetting all state variables')
    setSelectedStops([])
    setShowAddStop(false)
    setMapSearchResults([])
    setValhallaRoute(null)
    setRouteInfo(null)
    setRouteError(null)
    setValhallaResponse(null)
    setSelectedTransportType('pedestrian')
    setIsGeneratingRoute(false)
    setIsLoadingHeight(false)
    setHeightData(null)
    setTransitOptions({
      use_bus: 1.0,
      use_rail: 1.0,
      use_transfers: 1.0
    })
    setDepartureDateTime('')
    setDateTimeType(1)
    
    // Clear story metadata
    console.log('🔄 Clearing story metadata')
    storyMetaRef.current = {}
    
    console.log('✅ Form state cleaned up')
  }, [route, reset, language, selectedLanguage])

  // Load route JSON data when editing an existing route
  useEffect(() => {
    if (!route || !route.content_url) {
      return
    }

    const loadRouteData = async () => {
      try {
        console.log('📥 Carregando dados da rota do Supabase...')
        console.log('📁 Route data URL:', route.content_url)
        
        if (!route.content_url) return
        
        try {
          new URL(route.content_url)
        } catch {
          console.warn('⚠️ URL de conteúdo inválido, rota sem dados guardados')
          return
        }
        
        const response = await fetch(route.content_url)
        
        if (!response.ok) {
          if (response.status === 404 || response.status === 400) {
            console.log('ℹ️ Rota ainda não tem dados guardados (status:', response.status, ')')
            return
          }
          console.warn('⚠️ Erro ao carregar rota:', response.status, response.statusText || 'Sem descrição')
          toast.warning('Não foi possível carregar os dados da rota')
          return
        }
        
        const routeData = await response.json()
        console.log('✅ Dados da rota carregados:', routeData)
        
        // Reconstituir estados da rota
        if (routeData.valhalla_response) {
          console.log('🔄 Reconstituindo rota Valhalla...')
          setValhallaResponse(routeData.valhalla_response)
          
          const allDecodedPoints: ValhallaLocation[] = []
          
          if (routeData.valhalla_response.trip?.legs) {
            for (const leg of routeData.valhalla_response.trip.legs) {
              if (leg.shape) {
                try {
                  const decodedLeg = valhallaService.decodeShape(leg.shape)
                  allDecodedPoints.push(...decodedLeg)
                } catch (err) {
                  console.warn('Erro ao decodificar leg:', err)
                }
              }
            }
          }
          
          if (allDecodedPoints.length > 0) {
            setValhallaRoute(allDecodedPoints)
            console.log('✅ Rota Valhalla reconstituída:', allDecodedPoints.length, 'pontos')
          }
        }
        
        // Reconstituir informações da rota
        if (routeData.route_info) {
          const info = routeData.route_info
          
          if (info.transport_type) {
            setSelectedTransportType(info.transport_type)
          }
          
          const transportTypeNames: Record<string, string> = {
            pedestrian: 'A pé',
            auto: 'Automóvel',
            bicycle: 'Bicicleta'
          }
          
          setRouteInfo({
            duration: info.duration || 'N/A',
            distance: info.distance || 'N/A',
            transportType: transportTypeNames[info.transport_type] || 'Desconhecido',
            heightInfo: info.altitude_info ? {
              avgHeight: info.altitude_info.average_height || 'N/A',
              minHeight: info.altitude_info.min_height || 'N/A',
              maxHeight: info.altitude_info.max_height || 'N/A',
              elevationGain: info.altitude_info.elevation_gain || 'N/A',
              elevationLoss: info.altitude_info.elevation_loss || 'N/A'
            } : undefined
          })
          
          console.log('✅ Informações da rota reconstituídas')
        }
        
        // Reconstituir dados de altitude
        if (routeData.altitude_data?.chart_data) {
          setHeightData(routeData.altitude_data.chart_data)
          console.log('✅ Dados de altitude reconstituídos:', routeData.altitude_data.chart_data.length, 'pontos')
        }
        
        toast.success('Dados da rota carregados com sucesso!')
        
      } catch (error) {
        console.log('ℹ️ Rota sem dados guardados ou erro ao carregar:', error instanceof Error ? error.message : 'Erro desconhecido')
      }
    }
    
    const timer = setTimeout(loadRouteData, 300)
    return () => clearTimeout(timer)
  }, [route])

  // Load route stops when editing
  useEffect(() => {
    if (!route) {
      setSelectedStops([])
      return
    }
    
    const loadRouteStops = async () => {
      try {
        console.log('🔄 Loading route stops for route:', route.id)
        console.log('🔄 Selected language:', selectedLanguage)
        
        const details = await routesApi.getById(route.id, selectedLanguage)
        
        console.log('🔄 Route details received:', details)
        console.log('🔄 Points array:', details.points)
        console.log('🔄 Points count:', details.points?.length || 0)
        
        const stops: StopOption[] = (Array.isArray(details.points) ? details.points : []).map((p) => ({ id: p.story_id, name: '' }))
        console.log('🔄 Stops mapped:', stops)
        
        if (stops.length > 0) {
          const storyRes = await storiesApi.getAll({ limit: 200, lang: selectedLanguage })
          const byId: Record<string, string> = {}
          const nextMeta: Record<string, { lat: number; lng: number }> = {}
          ;(storyRes.data || []).forEach((s: Story) => { 
            byId[s.id] = s.title
            if (s.latitude && s.longitude) {
              nextMeta[s.id] = { lat: s.latitude, lng: s.longitude }
            }
          })
          stops.forEach(s => { s.name = byId[s.id] || s.id })
          storyMetaRef.current = { ...storyMetaRef.current, ...nextMeta }
          console.log('🔄 Story metadata updated:', nextMeta)
        }
        
        console.log('🔄 Final stops to set:', stops)
        setSelectedStops(stops)
        setShowAddStop(false)
        console.log('✅ Route stops loaded successfully:', stops.length, 'stops')
      } catch (e) {
        console.error('❌ Failed to load route details', e)
        setSelectedStops([])
      }
    }
    
    const timer = setTimeout(loadRouteStops, 100)
    return () => clearTimeout(timer)
  }, [route, selectedLanguage])

  // Fetch map search results
  const fetchMapSearch = async (query: string) => {
    if (!query || query.trim().length < 3) {
      setMapSearchResults([])
      return
    }
    setMapSearchLoading(true)
    try {
      let bboxParams = ''
      if (mapRef.current) {
        try {
          const bounds = (mapRef.current as unknown as { getBounds: () => { getNorthEast: () => { lat: number; lng: number }; getSouthWest: () => { lat: number; lng: number } } }).getBounds()
          const ne = bounds.getNorthEast()
          const sw = bounds.getSouthWest()
          const left = sw.lng
          const right = ne.lng
          const top = ne.lat
          const bottom = sw.lat
          bboxParams = `&viewbox=${left},${top},${right},${bottom}&bounded=1`
        } catch {
          // ignore bounds errors
        }
      }
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1${bboxParams}`
      const res = await fetch(url, { headers: { 'Accept-Language': selectedLanguage } })
      const data = await res.json() as MapSearchItem[]
      setMapSearchResults(Array.isArray(data) ? data : [])
    } catch {
      setMapSearchResults([])
    } finally {
      setMapSearchLoading(false)
    }
  }

  // Load initial stories and search
  useEffect(() => {
    const loadInitialStories = async () => {
      setStoryLoading(true)
      try {
        const res = await storiesApi.getAll({ search: '', limit: 50, lang: selectedLanguage })
        const data = (res.data || []) as Story[]
        setStoryOptions(data.map(s => ({ id: s.id, name: s.title })))
        const nextMeta: Record<string, { lat: number; lng: number }> = {}
        data.forEach(s => { 
          if (s.latitude && s.longitude) {
            nextMeta[s.id] = { lat: s.latitude, lng: s.longitude } 
          }
        })
        storyMetaRef.current = nextMeta
        console.log('✅ Loaded', data.length, 'stories with metadata')
      } finally {
        setStoryLoading(false)
      }
    }
    loadInitialStories()
  }, [selectedLanguage])

  useEffect(() => {
    const loadSearch = async () => {
      if (!storyQuery) return
      setStoryLoading(true)
      try {
        const res = await storiesApi.getAll({ search: storyQuery, limit: 50, lang: selectedLanguage })
        const data = (res.data || []) as Story[]
        setStoryOptions(data.map(s => ({ id: s.id, name: s.title })))
        const nextMeta: Record<string, { lat: number; lng: number }> = {}
        data.forEach(s => { 
          if (s.latitude && s.longitude) {
            nextMeta[s.id] = { lat: s.latitude, lng: s.longitude } 
          }
        })
        storyMetaRef.current = { ...storyMetaRef.current, ...nextMeta }
        console.log('✅ Search results:', data.length, 'stories')
      } finally {
        setStoryLoading(false)
      }
    }
    const t = setTimeout(loadSearch, 250)
    return () => clearTimeout(t)
  }, [storyQuery, selectedLanguage])

  // Initialize Mapbox map
  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return
    if (mapRef.current) return

    try {
      mapboxgl.accessToken = getMapboxToken()
      
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: getMapboxStyle(),
        center: [-9.1393, 38.7223],
        zoom: 13,
        collectResourceTiming: false,
      })

      map.addControl(new mapboxgl.NavigationControl(), 'top-right')

      mapRef.current = map
      console.log('Mapbox map initialized successfully in RouteForm')
    } catch (error) {
      console.error('Error initializing Mapbox map:', error)
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
      markersRef.current = []
      instructionMarkersRef.current = []
    }
  }, [])

  // Initialize modal map
  useEffect(() => {
    if (!isMapModalOpen || typeof window === 'undefined' || !mapModalContainerRef.current) return
    if (mapModalRef.current) return

    try {
      mapboxgl.accessToken = getMapboxToken()
      
      const map = new mapboxgl.Map({
        container: mapModalContainerRef.current,
        style: getMapboxStyle(),
        center: [-9.1393, 38.7223],
        zoom: 13,
        collectResourceTiming: false,
      })

      map.addControl(new mapboxgl.NavigationControl(), 'top-right')

      mapModalRef.current = map
      console.log('Modal Mapbox map initialized successfully in RouteForm')

      // Render content when map is loaded
      map.on('load', () => {
        console.log('🗺️ Modal map loaded, rendering content...')
        renderMapContent(
          map,
          modalMarkersRef,
          modalInstructionMarkersRef,
          modalPreviewLayerId,
          modalPreviewSourceId,
          modalValhallaLayerId,
          modalValhallaSourceId,
          true
        )
      })
    } catch (error) {
      console.error('Error initializing modal Mapbox map:', error)
    }

    return () => {
      if (mapModalRef.current) {
        mapModalRef.current.remove()
        mapModalRef.current = null
      }
      modalMarkersRef.current = []
      modalInstructionMarkersRef.current = []
    }
  }, [isMapModalOpen])

  // Debounced geocoding search
  useEffect(() => {
    if (!mapSearchQuery || mapSearchQuery.trim().length < 3) {
      setMapSearchResults([])
      return
    }
    if (mapSearchDebounceRef.current) {
      window.clearTimeout(mapSearchDebounceRef.current)
    }
    mapSearchDebounceRef.current = window.setTimeout(() => {
      fetchMapSearch(mapSearchQuery)
    }, 350)
    return () => {
      if (mapSearchDebounceRef.current) {
        window.clearTimeout(mapSearchDebounceRef.current)
      }
    }
  }, [mapSearchQuery, selectedLanguage])

  const handleSelectMapSearch = (item: MapSearchItem) => {
    const lat = parseFloat(item.lat)
    const lng = parseFloat(item.lon)
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      // Update both maps
      if (mapRef.current) {
        mapRef.current.flyTo({ center: [lng, lat], zoom: 16, duration: 500 })
      }
      if (isMapModalOpen && mapModalRef.current) {
        mapModalRef.current.flyTo({ center: [lng, lat], zoom: 16, duration: 500 })
      }
      setMapSearchResults([])
    }
  }

  // Helper function to render map content (markers, routes, etc.)
  const renderMapContent = useCallback((
    map: mapboxgl.Map,
    markers: React.MutableRefObject<mapboxgl.Marker[]>,
    instructionMarkers: React.MutableRefObject<mapboxgl.Marker[]>,
    previewLayer: string,
    previewSource: string,
    valhallaLayer: string,
    valhallaSource: string,
    isModal: boolean = false
  ) => {
    console.log(`🗺️ ${isModal ? 'Modal ' : ''}Map Rendering Check:`)
    console.log('🗺️ map exists:', !!map)
    
    if (!map) {
      console.log('🗺️ Early return - missing map')
      return
    }

    console.log('🧹 Clearing old markers and routes')
    
    markers.current.forEach((m) => m.remove())
    markers.current = []
    
    if (map.getLayer(previewLayer)) {
      console.log('🧹 Removing preview layer')
      map.removeLayer(previewLayer)
    }
    if (map.getSource(previewSource)) {
      console.log('🧹 Removing preview source')
      map.removeSource(previewSource)
    }
    
    if (map.getLayer(valhallaLayer)) {
      console.log('🧹 Removing valhalla layer')
      map.removeLayer(valhallaLayer)
    }
    if (map.getSource(valhallaSource)) {
      console.log('🧹 Removing valhalla source')
      map.removeSource(valhallaSource)
    }
    
    instructionMarkers.current.forEach((m) => m.remove())
    instructionMarkers.current = []
    
    console.log('🧹 Cleanup completed')

    // Add markers for all available stories
    const coords: [number, number][] = []
    storyOptions.forEach(story => {
      const meta = storyMetaRef.current[story.id]
      if (meta) {
        const isSelected = selectedStops.some(s => s.id === story.id)
        
        const el = document.createElement('div')
        el.style.width = isModal ? '32px' : '24px'
        el.style.height = isModal ? '32px' : '24px'
        el.style.cursor = 'pointer'
        const iconSize = isModal ? '32' : '24'
        el.innerHTML = isSelected 
          ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#10b981" width="${iconSize}" height="${iconSize}">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>`
          : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#3b82f6" width="${iconSize}" height="${iconSize}">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>`

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([meta.lng, meta.lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div class="p-2">
              <h4 class="font-semibold text-sm">${story.name}</h4>
              <p class="text-xs text-gray-600 mt-1">Clique para ${isSelected ? 'remover da' : 'adicionar à'} rota</p>
            </div>
          `))
          .addTo(map)

        el.addEventListener('click', () => {
          if (isSelected) {
            setSelectedStops(prev => prev.filter(s => s.id !== story.id))
          } else {
            setSelectedStops(prev => [...prev, story])
          }
        })

        markers.current.push(marker)
        coords.push([meta.lat, meta.lng])
      }
    })

    // Add polyline for selected stops only
    const selectedCoords: [number, number][] = []
    console.log('🟢 Preview Line Debug:')
    console.log('🟢 Selected stops:', selectedStops.map(s => ({ id: s.id, name: s.name })))
    
    selectedStops.forEach((stop, index) => {
      const meta = storyMetaRef.current[stop.id]
      console.log(`🟢 Stop ${index + 1} (${stop.name}):`, meta)
      if (meta) {
        selectedCoords.push([meta.lat, meta.lng])
        console.log(`🟢 Added coord for ${stop.name}:`, [meta.lat, meta.lng])
      } else {
        console.warn(`🟢 No meta found for stop: ${stop.name} (${stop.id})`)
      }
    })
    
    console.log('🟢 Final selectedCoords:', selectedCoords)

    // Render Valhalla route if available
    console.log('🔍 Map Rendering Debug:')
    console.log('valhallaRoute exists:', !!valhallaRoute)
    console.log('valhallaRoute length:', valhallaRoute?.length)
    
    if (valhallaRoute && valhallaRoute.length > 1) {
      console.log('🎯 Rendering Valhalla route with', valhallaRoute.length, 'points')
      const valhallaCoords: [number, number][] = valhallaRoute.map(point => [point.lat, point.lon])
      
      const validCoords = valhallaCoords.filter(coord => 
        typeof coord[0] === 'number' && 
        typeof coord[1] === 'number' && 
        !isNaN(coord[0]) && 
        !isNaN(coord[1])
      )
      console.log('🎯 Valid coordinates:', validCoords.length, 'out of', valhallaCoords.length)
      
      if (validCoords.length > 1) {
        console.log('🎯 Creating Mapbox LineString with', validCoords.length, 'points')
        
        const mapboxCoords = validCoords.map(c => [c[1], c[0]])
        
        map.addSource(valhallaSource, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: mapboxCoords
            },
            properties: {}
          }
        })

        map.addLayer({
          id: valhallaLayer,
          type: 'line',
          source: valhallaSource,
          paint: {
            'line-color': '#dc2626',
            'line-width': isModal ? 5 : 4,
            'line-opacity': 0.8
          }
        })
        
        console.log('✅ Valhalla route added to map successfully')
        
        if (valhallaResponse && !isModal) {
          addInstructionMarkersToMap(map, valhallaResponse, validCoords)
        }
      } else {
        console.error('❌ No valid coordinates found for route rendering')
      }
    } else if (selectedCoords.length > 1) {
      console.log('🟢 Creating preview line with coordinates:', selectedCoords)
      
      const mapboxCoords = selectedCoords.map(c => [c[1], c[0]])
      
      map.addSource(previewSource, {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: mapboxCoords
          },
          properties: {}
        }
      })

      map.addLayer({
        id: previewLayer,
        type: 'line',
        source: previewSource,
        paint: {
          'line-color': '#10b981',
          'line-width': isModal ? 4 : 3,
          'line-opacity': 0.7
        }
      })
      
      console.log('🟢 Preview line created successfully')
    } else {
      console.log('🟢 No preview line - selectedCoords length:', selectedCoords.length)
    }
  }, [selectedStops, storyOptions, valhallaRoute, valhallaResponse])

  // Update markers and polyline on main map
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.loaded()) return

    renderMapContent(
      map,
      markersRef,
      instructionMarkersRef,
      previewLayerId,
      previewSourceId,
      valhallaLayerId,
      valhallaSourceId,
      false
    )
  }, [selectedStops, storyOptions, valhallaRoute, valhallaResponse])

  // Update markers and polyline on modal map when data changes
  useEffect(() => {
    const map = mapModalRef.current
    if (!map || !isMapModalOpen) return

    // Wait for map to be loaded if it's not ready yet
    if (!map.loaded()) {
      const onLoad = () => {
        console.log('🗺️ Modal map loaded (from update effect), rendering content...')
        renderMapContent(
          map,
          modalMarkersRef,
          modalInstructionMarkersRef,
          modalPreviewLayerId,
          modalPreviewSourceId,
          modalValhallaLayerId,
          modalValhallaSourceId,
          true
        )
      }
      map.once('load', onLoad)
      return () => {
        map.off('load', onLoad)
      }
    }

    // Map is already loaded, render immediately
    console.log('🗺️ Modal map already loaded, rendering content...')
    renderMapContent(
      map,
      modalMarkersRef,
      modalInstructionMarkersRef,
      modalPreviewLayerId,
      modalPreviewSourceId,
      modalValhallaLayerId,
      modalValhallaSourceId,
      true
    )
  }, [selectedStops, storyOptions, valhallaRoute, valhallaResponse, isMapModalOpen])

  // Generate route using Valhalla
  const handleGenerateRoute = async () => {
    if (selectedStops.length < 2) {
      setRouteError('É necessário selecionar pelo menos 2 paragens para gerar uma rota')
      return
    }

    setIsGeneratingRoute(true)
    setRouteError(null)
    setRouteInfo(null)
    setValhallaRoute(null)
    setValhallaResponse(null)
    
    console.log('🧹 Clearing previous instruction markers before generating new route')
    instructionMarkersRef.current.forEach((marker) => {
      try { marker.remove() } catch {}
    })
    instructionMarkersRef.current = []

    try {
      const locations: ValhallaLocation[] = selectedStops.map(stop => {
        const meta = storyMetaRef.current[stop.id]
        if (!meta) {
          throw new Error(`Coordenadas não encontradas para a história: ${stop.name}`)
        }
        return { lat: meta.lat, lon: meta.lng }
      })

      console.log('🚀 Route Generation Debug:')
      console.log('Selected stops:', selectedStops.map(s => ({ id: s.id, name: s.name })))
      console.log('Converted locations:', locations)
      console.log('Transport type:', selectedTransportType)

      const routeRequest: Record<string, unknown> = {
        locations,
        costing: selectedTransportType,
        directions_options: {
          units: 'kilometers',
          language: selectedLanguage === 'pt' ? 'pt-PT' : 'en',
          format: 'text'
        }
      }

      if (selectedTransportType === 'multimodal') {
        routeRequest.costing_options = {
          transit: transitOptions,
          pedestrian: {
            walking_speed: 5.1,
            transit_start_end_max_distance: 2145,
            transit_transfer_max_distance: 800
          }
        }

        if (departureDateTime) {
          routeRequest.date_time = {
            type: dateTimeType,
            value: departureDateTime
          }
        } else {
          routeRequest.date_time = {
            type: 0,
            value: new Date().toISOString()
          }
        }

        console.log('🚌 Transit request:', routeRequest)
      }

      const response = await valhallaService.calculateRoute(routeRequest as unknown as ValhallaRouteRequest)

      setValhallaResponse(response)
      
      console.log('🚀 Route Response Debug:')
      console.log('Full response:', response)
      
      const allDecodedPoints: ValhallaLocation[] = []
      
      try {
        if (response.trip.legs && response.trip.legs.length > 0) {
          for (let legIndex = 0; legIndex < response.trip.legs.length; legIndex++) {
            const leg = response.trip.legs[legIndex]
            const routeShape = leg?.shape
            
            if (routeShape) {
              try {
                console.log(`🚀 Decoding Leg ${legIndex + 1} Shape:`)
                const decodedLeg = valhallaService.decodeShape(routeShape)
                console.log(`Leg ${legIndex + 1} decoded points:`, decodedLeg.length)
                allDecodedPoints.push(...decodedLeg)
              } catch (decodeError) {
                console.warn(`Failed to decode leg ${legIndex + 1} shape:`, decodeError)
              }
            }
          }
          
          console.log('🚀 Combined Route Results:')
          console.log('Total decoded points from all legs:', allDecodedPoints.length)
          
          if (allDecodedPoints.length > 0) {
            setValhallaRoute(allDecodedPoints)
            console.log('✅ Combined route successfully decoded and set')
          } else {
            throw new Error('No route points decoded from any leg')
          }
        } else {
          throw new Error('No legs found in route response')
        }
      } catch (decodeError) {
        console.warn('Failed to decode Valhalla route shapes, using interpolation:', decodeError)
        const routePoints: ValhallaLocation[] = []
        
        locations.forEach((location, index) => {
          routePoints.push(location)
          
          if (index < locations.length - 1) {
            const nextLocation = locations[index + 1]
            const steps = 20
            
            for (let i = 1; i < steps; i++) {
              const ratio = i / steps
              const lat = location.lat + (nextLocation.lat - location.lat) * ratio
              const lon = location.lon + (nextLocation.lon - location.lon) * ratio
              routePoints.push({ lat, lon })
            }
          }
        })
        
        console.log('Created route points:', routePoints.length)
        setValhallaRoute(routePoints)
      }
      
      const summary = response.trip.summary
      const transportTypeNames = {
        pedestrian: 'A pé',
        auto: 'Automóvel',
        bicycle: 'Bicicleta',
        multimodal: 'Transporte Público'
      }

      let transitInfo = undefined
      if (selectedTransportType === 'multimodal') {
        const transitLegs: Array<{
          type: string;
          name: string;
          shortName?: string;
          headsign?: string;
          color?: string;
          operator?: string;
          departureTime?: string;
          arrivalTime?: string;
        }> = []
        
        response.trip.legs?.forEach((leg) => {
          leg.maneuvers?.forEach((maneuver) => {
            const transitInfo = maneuver.transit_info as { type?: string; long_name?: string; name?: string; short_name?: string; headsign?: string; color?: string; operator_name?: string; departure_date_time?: string; arrival_date_time?: string } | undefined
            if (transitInfo && transitInfo.type === 'transit') {
              transitLegs.push({
                type: (maneuver.travel_type as string) || 'transit',
                name: transitInfo.long_name || transitInfo.name || 'Transporte',
                shortName: transitInfo.short_name,
                headsign: transitInfo.headsign,
                color: transitInfo.color,
                operator: transitInfo.operator_name,
                departureTime: transitInfo.departure_date_time,
                arrivalTime: transitInfo.arrival_date_time
              })
            }
          })
        })

        if (transitLegs.length > 0) {
          transitInfo = {
            transfers: Math.max(0, transitLegs.length - 1),
            lines: transitLegs
          }
          console.log('🚌 Transit info extracted:', transitInfo)
        }
      }

      setIsLoadingHeight(true)
      try {
        console.log('Getting height for coordinates:', locations)
        const heightResponse = await valhallaService.getHeightForCoordinates(locations, true)
        console.log('Height response:', heightResponse)
        const heightInfo = valhallaService.formatHeightInfo(heightResponse)
        console.log('Formatted height info:', heightInfo)
        
        if (heightResponse.range_height && heightResponse.range_height.length > 0) {
          const interpolatedData = valhallaService.interpolateHeightPoints(heightResponse.range_height, 50, summary.length)
          console.log('Interpolated height data:', interpolatedData.length, 'points')
          setHeightData(interpolatedData)
        } else if (heightResponse.shape && heightResponse.shape.length > 0) {
          const shapeData: Array<[number, number | null]> = heightResponse.shape.map((point, index) => [
            point.distance || index * 0.1,
            point.height || null
          ])
          const interpolatedData = valhallaService.interpolateHeightPoints(shapeData, 50, summary.length)
          console.log('Interpolated shape data:', interpolatedData.length, 'points')
          setHeightData(interpolatedData)
        }
        
        setRouteInfo({
          duration: valhallaService.formatDuration(summary.time),
          distance: valhallaService.formatDistance(summary.length),
          transportType: transportTypeNames[selectedTransportType],
          heightInfo,
          transitInfo
        })
      } catch (heightError) {
        console.warn('Failed to get height information:', heightError)
        
        let errorMessage = 'Não foi possível obter informações de altitude.'
        if (heightError instanceof Error) {
          if (heightError.message.includes('Servidor Valhalla não está disponível')) {
            errorMessage = 'Servidor Valhalla não está disponível. Verifique se o servidor está ligado.'
          } else if (heightError.message.includes('fetch')) {
            errorMessage = 'Não foi possível conectar ao servidor Valhalla.'
          } else {
            errorMessage = heightError.message
          }
        }
        
        console.error('Altitude error:', errorMessage)
        
        setRouteInfo({
          duration: valhallaService.formatDuration(summary.time),
          distance: valhallaService.formatDistance(summary.length),
          transportType: transportTypeNames[selectedTransportType],
          transitInfo
        })
      } finally {
        setIsLoadingHeight(false)
      }

    } catch (error) {
      console.error('Route generation failed:', error)
      
      let errorMessage = 'Erro ao gerar rota.'
      if (error instanceof Error) {
        if (error.message.includes('Servidor Valhalla não está disponível')) {
          errorMessage = 'Servidor Valhalla não está disponível. Verifique se o servidor está ligado.'
        } else if (error.message.includes('fetch')) {
          errorMessage = 'Não foi possível conectar ao servidor Valhalla. Verifique se o servidor está ligado e acessível.'
        } else if (error.message.includes('Route calculation failed')) {
          errorMessage = 'Não foi possível calcular a rota. Verifique os pontos selecionados.'
        } else {
          errorMessage = error.message
        }
      }
      
      setRouteError(errorMessage)
    } finally {
      setIsGeneratingRoute(false)
    }
  }

  // Generate route data object
  const generateRouteData = () => {
    if (!valhallaResponse) return null

    return {
      route_info: {
        name: watch('name') || 'Rota sem nome',
        description: watch('description') || '',
        transport_type: selectedTransportType,
        stops: selectedStops.map((stop, index) => ({
          order: index + 1,
          id: stop.id,
          name: stop.name,
          coordinates: storyMetaRef.current[stop.id]
        })),
        duration: routeInfo?.duration,
        distance: routeInfo?.distance,
        altitude_info: routeInfo?.heightInfo ? {
          average_height: routeInfo.heightInfo.avgHeight,
          min_height: routeInfo.heightInfo.minHeight,
          max_height: routeInfo.heightInfo.maxHeight,
          elevation_gain: routeInfo.heightInfo.elevationGain,
          elevation_loss: routeInfo.heightInfo.elevationLoss
        } : null
      },
      valhalla_response: valhallaResponse,
      altitude_data: heightData ? {
        chart_data: heightData,
        total_points: heightData.length,
        description: "Altitude data points for chart visualization [distance_km, height_m]"
      } : null,
      generated_at: new Date().toISOString(),
      language: selectedLanguage
    }
  }

  // Download route JSON
  const handleDownloadRoute = () => {
    const routeData = generateRouteData()
    if (!routeData) return

    const jsonString = JSON.stringify(routeData, null, 2)
    const blob = new Blob([jsonString], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `rota_${watch('name')?.replace(/[^a-zA-Z0-9]/g, '_') || 'sem_nome'}_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Add instruction markers to the map
  const addInstructionMarkersToMap = (map: mapboxgl.Map, valhallaResponse: ValhallaRouteResponse, routeCoords: [number, number][]) => {
    console.log('📝 Adding instruction markers to map')
    console.log('📝 Route coords length:', routeCoords.length)
    
    if (!valhallaResponse?.trip?.legs) {
      console.log('📝 No legs found in response')
      return
    }
    
    console.log('📝 Number of legs:', valhallaResponse.trip.legs.length)
    
    let cumulativeShapeIndex = 0
    const legShapeOffsets: number[] = []
    
    const legs = valhallaResponse.trip.legs
    legs?.forEach((leg, legIndex: number) => {
      legShapeOffsets.push(cumulativeShapeIndex)
      const maneuvers = leg.maneuvers
      const legShapeLength = maneuvers ? Math.max(...maneuvers.map((m) => (m.end_shape_index as number) || 0)) + 1 : 0
      cumulativeShapeIndex += legShapeLength
      console.log(`📝 Leg ${legIndex + 1} shape offset: ${legShapeOffsets[legIndex]}, shape length: ${legShapeLength}`)
    })
    
    let instructionIndex = 0
    const instructions: Array<{coord: [number, number], instruction: string, index: number}> = []
    
    legs?.forEach((leg, legIndex: number) => {
      console.log(`📝 Processing leg ${legIndex + 1}`)
      const legManeuvers = leg.maneuvers
      console.log(`📝 Leg ${legIndex + 1} maneuvers:`, legManeuvers?.length)
      
      if (legManeuvers) {
        legManeuvers.forEach((maneuver, maneuverIndex: number) => {
          console.log(`📝 Maneuver ${maneuverIndex + 1}:`, {
            type: maneuver.type,
            instruction: maneuver.instruction,
            begin_shape_index: maneuver.begin_shape_index,
            end_shape_index: maneuver.end_shape_index
          })
          
          if (maneuver.type === 1 || maneuver.type === 4) {
            console.log(`📝 Skipping maneuver ${maneuverIndex + 1} (type ${maneuver.type})`)
            return
          }
          
          const legShapeIndex = (maneuver.begin_shape_index as number) || 0
          const combinedShapeIndex = legShapeOffsets[legIndex] + legShapeIndex
          console.log(`📝 Leg shape index: ${legShapeIndex}, Combined shape index: ${combinedShapeIndex}, Route coords length: ${routeCoords.length}`)
          
          if (combinedShapeIndex < routeCoords.length) {
            const coord = routeCoords[combinedShapeIndex]
            console.log(`📝 Using coordinate:`, coord)
            
            instructions.push({
              coord,
              instruction: (maneuver.instruction as string) || '',
              index: instructionIndex + 1
            })
            
            instructionIndex++
          } else {
            console.warn(`📝 Combined shape index ${combinedShapeIndex} is out of bounds (route coords length: ${routeCoords.length})`)
          }
        })
      }
    })
    
    console.log('📝 Sorting instructions by route order')
    instructions.sort((a, b) => {
      const indexA = routeCoords.findIndex(coord => coord[0] === a.coord[0] && coord[1] === a.coord[1])
      const indexB = routeCoords.findIndex(coord => coord[0] === b.coord[0] && coord[1] === b.coord[1])
      return indexA - indexB
    })
    
    instructions.forEach((instruction, sortedIndex) => {
      const coord = instruction.coord
      const displayNumber = sortedIndex + 1
      
      console.log(`📝 Creating marker ${displayNumber} at position ${sortedIndex} in route`)
      console.log(`📝 Instruction: ${instruction.instruction}`)
      console.log(`📝 Coordinate:`, coord)
      
      const el = document.createElement('div')
      el.style.width = '30px'
      el.style.height = '30px'
      el.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ff6b35" width="30" height="30">
          <circle cx="12" cy="12" r="10" fill="#ff6b35" stroke="#fff" stroke-width="2"/>
          <text x="12" y="16" text-anchor="middle" fill="white" font-size="10" font-weight="bold">${displayNumber}</text>
        </svg>
      `
      
      const popupContent = `
        <div style="max-width: 200px; font-size: 12px;">
          <div style="font-weight: bold; color: #ff6b35; margin-bottom: 5px;">
            Instrução ${displayNumber}
          </div>
          <div style="margin-bottom: 5px;">
            ${instruction.instruction}
          </div>
        </div>
      `
      
      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([coord[1], coord[0]])
        .setPopup(new mapboxgl.Popup({ offset: 15 }).setHTML(popupContent))
        .addTo(map)
      
      instructionMarkersRef.current.push(marker)
      
      console.log(`📝 Added instruction ${displayNumber}: ${instruction.instruction}`)
    })
    
    console.log(`📝 Total instruction markers added: ${instructionMarkersRef.current.length}`)
  }

  // Clear route function
  const handleClearRoute = () => {
    console.log('🧹 Clear Route Function Called')
    
    if (markersRef.current) {
      console.log('🧹 Clearing markers:', markersRef.current.length)
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
    }
    
    if (instructionMarkersRef.current) {
      console.log('🧹 Clearing instruction markers:', instructionMarkersRef.current.length)
      instructionMarkersRef.current.forEach((marker) => marker.remove())
      instructionMarkersRef.current = []
    }
    
    if (mapRef.current) {
      const map = mapRef.current
      
      if (map.getLayer(previewLayerId)) {
        console.log('🧹 Removing preview layer')
        map.removeLayer(previewLayerId)
      }
      if (map.getSource(previewSourceId)) {
        console.log('🧹 Removing preview source')
        map.removeSource(previewSourceId)
      }
      
      if (map.getLayer(valhallaLayerId)) {
        console.log('🧹 Removing valhalla layer')
        map.removeLayer(valhallaLayerId)
      }
      if (map.getSource(valhallaSourceId)) {
        console.log('🧹 Removing valhalla source')
        map.removeSource(valhallaSourceId)
      }
    }

    console.log('🧹 Resetting state variables')
    setSelectedStops([])
    setValhallaRoute(null)
    setRouteInfo(null)
    setRouteError(null)
    setValhallaResponse(null)
    setSelectedTransportType('pedestrian')
    setIsGeneratingRoute(false)
    setIsLoadingHeight(false)
    setHeightData(null)
    
    setTransitOptions({
      use_bus: 1.0,
      use_rail: 1.0,
      use_transfers: 1.0
    })
    setDepartureDateTime('')
    setDateTimeType(1)
    
    setMapSearchQuery('')
    setMapSearchResults([])
    
    setStoryQuery('')
    setShowAddStop(false)
    
    setValue('location_ids', [])
    
    console.log('✅ Rota limpa com sucesso')
  }

  const handleFormSubmit = async (data: z.infer<typeof routeSchema>) => {
    try {
      setIsSubmitting(true)
      
      let contentUrlToSave = data.content_url || ''
      
      // Se temos uma rota gerada, guardar o JSON automaticamente
      if (valhallaResponse) {
        console.log('📤 Guardando dados da rota automaticamente...')
        const routeData = generateRouteData()
        
        if (routeData) {
          // Se está a editar, eliminar ficheiro antigo
          const currentContentUrl = watch('content_url')
          if (currentContentUrl) {
            console.log('🗑️ Eliminando ficheiro JSON antigo:', currentContentUrl)
            const oldFileName = currentContentUrl.split('/').pop()
            if (oldFileName) {
              const deleteResult = await routeUploadApi.deleteRoute(oldFileName)
              if (deleteResult.success) {
                console.log('✅ Ficheiro antigo eliminado')
              } else {
                console.warn('⚠️ Não foi possível eliminar o ficheiro antigo:', deleteResult.error)
              }
            }
          }
          
          const routeName = data.name || 'rota_sem_nome'
          const uploadResult = await routeUploadApi.uploadRouteJSON(routeData, routeName)
          
          if (uploadResult.success && uploadResult.url) {
            contentUrlToSave = uploadResult.url
            setValue('content_url', uploadResult.url)
            toast.success('Dados da rota guardados automaticamente!')
            console.log('✅ Route data uploaded:', uploadResult.url)
          } else {
            console.warn('⚠️ Falha ao guardar dados da rota:', uploadResult.error)
            toast.warning('Rota criada mas dados não foram guardados: ' + uploadResult.error)
          }
        }
      }
      
      const normalized: CreateRouteRequest = {
        ...data,
        content_url: contentUrlToSave,
        location_ids: selectedStops.map(s => s.id),
        lang: selectedLanguage
      }
      
      console.log('📤 Submetendo rota com dados:', normalized)
      
      await onSubmit(normalized)
      router.push('/routes')
    } catch (error) {
      console.error('Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    router.push('/routes')
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={handleCancel}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Voltar para Rotas
        </button>
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
            <RouteIcon className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {route ? 'Editar Rota' : 'Criar Rota'}
            </h1>
            {!route && (
              <p className="text-gray-600 mt-1">
                Adicionar uma nova rota com histórias
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Basic Information */}
          <div className="space-y-6">
            {/* Language Selection */}
            <div>
              <label className="form-label">Idioma</label>
              <div className="relative">
                <select
                  value={selectedLanguage}
                  disabled
                  className="form-select pr-8 bg-gray-100 cursor-not-allowed"
                >
                  <option value="pt">PT - Português</option>
                </select>
                <Languages className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="form-label">Nome *</label>
              <input
                type="text"
                {...register('name')}
                className={`form-input ${errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="Introduza o nome da rota"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="form-label">Descrição</label>
              <textarea
                {...register('description')}
                rows={3}
                className={`form-input resize-none ${errors.description ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="Introduza a descrição da rota (opcional)"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Status and Free */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Estado</label>
                <select
                  {...register('is_active', { setValueAs: (value) => value === 'true' })}
                  className="form-select"
                >
                  <option value="true">Ativo</option>
                  <option value="false">Inativo</option>
                </select>
              </div>
              <div>
                <label className="form-label">Gratuito</label>
                <select
                  {...register('is_free', { setValueAs: (value) => value === 'true' })}
                  className="form-select"
                >
                  <option value="true">Gratuito</option>
                  <option value="false">Pago</option>
                </select>
              </div>
            </div>
          </div>

          {/* Right Column - Media */}
          <div className="space-y-6">
            {/* Image */}
            <ImageUploadField
              label="Imagem da rota"
              value={watch('image_url') || ''}
              onChange={(url) => setValue('image_url', url)}
              required={false}
              searchTitle={watch('name')}
            />
            
            {/* Content URL Status */}
            {watch('content_url') && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Dados da rota guardados</span>
                  </div>
                  <a
                    href={watch('content_url') || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-green-600 hover:text-green-700 underline"
                  >
                    Ver JSON
                  </a>
                </div>
                <p className="text-xs text-green-600 mt-1">
                  URL: {watch('content_url')?.substring(0, 60)}...
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Map Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Mapa da rota</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="form-label">Vista prévia</label>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-4 text-xs text-gray-600">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span>Disponível</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span>Selecionada</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMapModalOpen(true)}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Abrir mapa em tela cheia"
                >
                  <Maximize2 className="h-4 w-4" />
                  Abrir Mapa
                </button>
              </div>
            </div>
            
            <div className="relative mb-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={mapSearchQuery}
                  onChange={(e) => setMapSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      if (mapSearchResults.length > 0) {
                        handleSelectMapSearch(mapSearchResults[0])
                      } else {
                        fetchMapSearch(mapSearchQuery)
                      }
                    }
                  }}
                  className="form-input"
                  placeholder="Pesquisar local no mapa..."
                />
                <button
                  type="button"
                  className="btn-primary whitespace-nowrap"
                  onClick={() => fetchMapSearch(mapSearchQuery)}
                  disabled={mapSearchLoading || !mapSearchQuery || mapSearchQuery.trim().length < 3}
                >
                  {mapSearchLoading ? 'A procurar…' : 'Procurar'}
                </button>
              </div>
              {mapSearchResults.length > 0 && (
                <ul className="absolute z-[10000] mt-1 max-h-56 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow pointer-events-auto">
                  {mapSearchResults.slice(0, 5).map((r, idx) => (
                    <li
                      key={`${r.lat}-${r.lon}-${idx}`}
                      className="cursor-pointer px-3 py-2 text-sm hover:bg-gray-50"
                      onClick={() => handleSelectMapSearch(r)}
                    >
                      <div className="font-medium text-gray-800 truncate">{r.display_name}</div>
                      <div className="text-xs text-gray-500">{parseFloat(r.lat).toFixed(4)}, {parseFloat(r.lon).toFixed(4)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            
            <div ref={mapContainerRef} className="w-full h-80 rounded-lg border border-gray-200" />
            
            <p className="text-xs text-gray-500 mt-2">
              💡 Clique nos pins azuis para adicionar histórias à rota, ou nos pins verdes para removê-las
            </p>
            
            {/* Route Generation Section */}
            {selectedStops.length >= 2 && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-blue-900">Geração de Rota</h4>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={handleGenerateRoute}
                      disabled={isGeneratingRoute || selectedStops.length < 2}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {isGeneratingRoute ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          A gerar rota...
                        </>
                      ) : (
                        <>
                          <Navigation className="h-4 w-4 mr-2" />
                          Gerar Rota
                        </>
                      )}
                    </Button>
                    {valhallaResponse && (
                      <Button
                        type="button"
                        onClick={handleDownloadRoute}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download JSON
                      </Button>
                    )}
                    {(selectedStops.length > 0 || valhallaRoute || routeInfo) && (
                      <Button
                        type="button"
                        onClick={handleClearRoute}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Limpar Tudo
                      </Button>
                    )}
                  </div>
                </div>
                
                {/* Transport Type Selector */}
                <div className="mb-3">
                  <label className="block text-sm font-medium text-blue-800 mb-1">
                    Tipo de Transporte
                  </label>
                  <select
                    value={selectedTransportType}
                    onChange={(e) => setSelectedTransportType(e.target.value as 'pedestrian' | 'auto' | 'bicycle' | 'multimodal')}
                    className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="pedestrian">🚶 A pé</option>
                    <option value="auto">🚗 Automóvel</option>
                    <option value="bicycle">🚴 Bicicleta</option>
                    <option value="multimodal">🚇 Transporte Público</option>
                  </select>
                </div>

                {/* Transit Options (only for multimodal) */}
                {selectedTransportType === 'multimodal' && (
                  <div className="mb-3 p-3 bg-blue-100 rounded-md border border-blue-300">
                    <h5 className="text-sm font-semibold text-blue-900 mb-2">Opções de Transporte Público</h5>
                    
                    <div className="mb-3">
                      <label className="block text-xs font-medium text-blue-800 mb-1">
                        Quando partir/chegar
                      </label>
                      <div className="grid grid-cols-2 gap-2 mb-2">
                        <select
                          value={dateTimeType}
                          onChange={(e) => setDateTimeType(Number(e.target.value) as 0 | 1 | 2)}
                          className="px-2 py-1 border border-blue-300 rounded-md bg-white text-xs"
                        >
                          <option value={0}>Agora</option>
                          <option value={1}>Partir às</option>
                          <option value={2}>Chegar às</option>
                        </select>
                        <input
                          type="datetime-local"
                          value={departureDateTime}
                          onChange={(e) => setDepartureDateTime(e.target.value)}
                          disabled={dateTimeType === 0}
                          className="px-2 py-1 border border-blue-300 rounded-md bg-white text-xs disabled:bg-gray-100 disabled:text-gray-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="flex items-center justify-between text-xs text-blue-800">
                          <span>🚌 Autocarros</span>
                          <span>{(transitOptions.use_bus * 100).toFixed(0)}%</span>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={transitOptions.use_bus}
                          onChange={(e) => setTransitOptions({...transitOptions, use_bus: parseFloat(e.target.value)})}
                          className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                      
                      <div>
                        <label className="flex items-center justify-between text-xs text-blue-800">
                          <span>🚇 Metro/Comboio</span>
                          <span>{(transitOptions.use_rail * 100).toFixed(0)}%</span>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={transitOptions.use_rail}
                          onChange={(e) => setTransitOptions({...transitOptions, use_rail: parseFloat(e.target.value)})}
                          className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                      
                      <div>
                        <label className="flex items-center justify-between text-xs text-blue-800">
                          <span>🔄 Transbordos</span>
                          <span>{(transitOptions.use_transfers * 100).toFixed(0)}%</span>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={transitOptions.use_transfers}
                          onChange={(e) => setTransitOptions({...transitOptions, use_transfers: parseFloat(e.target.value)})}
                          className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>

                    <p className="text-xs text-blue-600 mt-2">
                      💡 Ajuste as preferências para customizar a rota de transporte público
                    </p>
                  </div>
                )}
                
                {/* Route Info */}
                {routeInfo && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-4 text-sm text-blue-800">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span>Rota calculada ({routeInfo.transportType})</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span>⏱️ {routeInfo.duration}</span>
                        <span>📏 {routeInfo.distance}</span>
                      </div>
                    </div>
                    
                    {/* Transit Information */}
                    {routeInfo.transitInfo && routeInfo.transitInfo.lines.length > 0 && (
                      <div className="mt-2 p-2 bg-purple-50 border border-purple-200 rounded">
                        <h6 className="text-xs font-semibold text-purple-900 mb-1">
                          🚇 Linhas de Transporte ({routeInfo.transitInfo.transfers} transbordo{routeInfo.transitInfo.transfers !== 1 ? 's' : ''})
                        </h6>
                        <div className="space-y-1">
                          {routeInfo.transitInfo.lines.map((line, idx) => (
                            <div key={idx} className="text-xs text-purple-800 bg-white px-2 py-1 rounded border border-purple-100">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">
                                  {line.type === 'tram' && '🚊'}
                                  {line.type === 'metro' && '🚇'}
                                  {line.type === 'rail' && '🚆'}
                                  {line.type === 'bus' && '🚌'}
                                  {line.type === 'ferry' && '⛴️'}
                                  {!['tram', 'metro', 'rail', 'bus', 'ferry'].includes(line.type) && '🚌'}
                                </span>
                                <span className="font-bold" style={{ color: line.color ? `#${line.color}` : 'inherit' }}>
                                  {line.shortName || line.name}
                                </span>
                                {line.headsign && (
                                  <span className="text-purple-600">→ {line.headsign}</span>
                                )}
                              </div>
                              {line.operator && (
                                <div className="text-xs text-purple-600 ml-6">
                                  Operador: {line.operator}
                                </div>
                              )}
                              {(line.departureTime || line.arrivalTime) && (
                                <div className="text-xs text-purple-600 ml-6">
                                  {line.departureTime && `Partida: ${new Date(line.departureTime).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`}
                                  {line.departureTime && line.arrivalTime && ' • '}
                                  {line.arrivalTime && `Chegada: ${new Date(line.arrivalTime).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Height Information */}
                    {routeInfo.heightInfo && (
                      <div className="flex items-center gap-4 text-xs text-blue-700 bg-blue-100 px-2 py-1 rounded">
                        <span>🏔️ Alt: {routeInfo.heightInfo.avgHeight}</span>
                        <span>📈 Subida: {routeInfo.heightInfo.elevationGain}</span>
                        <span>📉 Descida: {routeInfo.heightInfo.elevationLoss}</span>
                        <span>Min: {routeInfo.heightInfo.minHeight} | Max: {routeInfo.heightInfo.maxHeight}</span>
                      </div>
                    )}
                    
                    {/* Altitude Chart */}
                    {heightData && heightData.length > 0 && (
                      <div className="mt-3">
                        <AltitudeChart heightData={heightData} />
                      </div>
                    )}
                    
                    {isLoadingHeight && (
                      <div className="flex items-center gap-2 text-xs text-blue-600">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>A calcular informações de altitude...</span>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Route Error */}
                {routeError && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                    <AlertCircle className="h-4 w-4" />
                    <span>{routeError}</span>
                  </div>
                )}
                
                <p className="text-xs text-blue-600 mt-2">
                  💡 A rota será calculada usando o backend Valhalla e renderizada no mapa. 
                  {valhallaResponse && !watch('content_url') && ' Os dados da rota serão guardados automaticamente no Supabase quando clicar em "Criar/Atualizar Rota".'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Ordered stops */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Histórias da rota (por ordem)</h3>
          
          {selectedStops.length > 0 && (
            <ol className="space-y-2 mb-4">
              {selectedStops.map((stop, idx) => (
                <li key={`${stop.id}-${idx}`} className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-md px-3 py-2">
                  <div className="text-sm text-gray-800">
                    {idx + 1}. {stop.name}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setSelectedStops(prev => prev.filter((_, i) => i !== idx))}
                    >
                      Remover
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {!showAddStop ? (
            <Button variant="secondary" onClick={() => setShowAddStop(true)}>+ Adicionar história</Button>
          ) : (
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <Combobox
                  key={`add-stop-${selectedStops.length}`}
                  options={storyOptions.filter(o => !selectedStops.some(s => s.id === o.id))}
                  selectedOptions={[]}
                  onSelectionChange={(opts) => {
                    if (opts.length > 0) {
                      setSelectedStops(prev => [...prev, opts[0]])
                      setShowAddStop(false)
                      setStoryQuery('')
                    }
                  }}
                  placeholder={`Escolher ${selectedStops.length + 1}ª história...`}
                  loading={storyLoading}
                  searchQuery={storyQuery}
                  onSearchChange={setStoryQuery}
                  multiple={false}
                  colorScheme="indigo"
                />
              </div>
              <Button variant="secondary" onClick={() => { setShowAddStop(false); setStoryQuery('') }}>Cancelar</Button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200"
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                A guardar...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {route ? 'Atualizar' : 'Criar'} Rota
              </>
            )}
          </button>
        </div>
      </form>

      {/* Map Modal */}
      {isMapModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setIsMapModalOpen(false)}
            />
            
            {/* Modal */}
            <div className="relative bg-white rounded-lg shadow-xl max-w-7xl w-full max-h-[95vh] flex flex-col">
              {/* Close button */}
              <button
                onClick={() => setIsMapModalOpen(false)}
                className="absolute top-4 right-4 z-10 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200 bg-white shadow-lg"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Map Content */}
              <div className="flex-1 p-4">
                <div className="space-y-4">
                  {/* Search */}
                  <div className="relative">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={mapSearchQuery}
                        onChange={(e) => setMapSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            if (mapSearchResults.length > 0) {
                              handleSelectMapSearch(mapSearchResults[0])
                            } else {
                              fetchMapSearch(mapSearchQuery)
                            }
                          }
                        }}
                        className="form-input flex-1"
                        placeholder="Pesquisar local no mapa..."
                      />
                      <button
                        type="button"
                        className="btn-primary whitespace-nowrap"
                        onClick={() => fetchMapSearch(mapSearchQuery)}
                        disabled={mapSearchLoading || !mapSearchQuery || mapSearchQuery.trim().length < 3}
                      >
                        {mapSearchLoading ? 'A procurar…' : 'Procurar'}
                      </button>
                    </div>
                    {mapSearchResults.length > 0 && (
                      <ul className="absolute z-[10000] mt-1 max-h-56 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow pointer-events-auto">
                        {mapSearchResults.slice(0, 5).map((r, idx) => (
                          <li
                            key={`${r.lat}-${r.lon}-${idx}`}
                            className="cursor-pointer px-3 py-2 text-sm hover:bg-gray-50"
                            onClick={() => handleSelectMapSearch(r)}
                          >
                            <div className="font-medium text-gray-800 truncate">{r.display_name}</div>
                            <div className="text-xs text-gray-500">{parseFloat(r.lat).toFixed(4)}, {parseFloat(r.lon).toFixed(4)}</div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Map */}
                  <div 
                    ref={mapModalContainerRef} 
                    className="w-full h-[75vh] rounded-lg border border-gray-200 overflow-hidden"
                  />

                  {/* Legend */}
                  <div className="flex items-center justify-center gap-6 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                      <span>Histórias disponíveis</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                      <span>Histórias selecionadas</span>
                    </div>
                    {valhallaRoute && valhallaRoute.length > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-1 bg-red-600"></div>
                        <span>Rota calculada</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end space-x-3 p-4 border-t border-gray-200 bg-gray-50">
                <button
                  type="button"
                  onClick={() => setIsMapModalOpen(false)}
                  className="btn-secondary"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

