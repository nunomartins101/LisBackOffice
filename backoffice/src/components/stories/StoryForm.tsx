'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, Languages, Navigation, Save, Loader2, ArrowLeft, Maximize2, X } from 'lucide-react'
import type { Story, CreateStoryRequest, UpdateStoryRequest, Category, Location, Tag } from '@/types'
import { categoriesApi, locationsApi, tagsApi } from '@/lib/api'
import dynamic from 'next/dynamic'
const AudioUploadField = dynamic(() => import('@/components/audio/AudioUploadField').then(m => m.AudioUploadField), { ssr: false })
import { TextUploadField } from '@/components/text/TextUploadField'
import { ImageUploadField } from '@/components/image/ImageUploadField'
import { Combobox } from '@/components/ui/Combobox'
import mapboxgl from 'mapbox-gl'
import { getMapboxToken, getMapboxStyle } from '@/lib/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'

interface StoryFormProps {
  story?: Story | null
  onSubmit: (data: CreateStoryRequest | UpdateStoryRequest) => Promise<void>
}

export function StoryForm({ story, onSubmit }: StoryFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [language, setLanguage] = useState<'pt' | 'en'>('pt')
  const [isMapModalOpen, setIsMapModalOpen] = useState(false)
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const [locationMessage, setLocationMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Form data
  const [formData, setFormData] = useState<CreateStoryRequest>({
    title: '',
    description: '',
    content: '',
    audio_url: '',
    duration: 0,
    observation: '',
    latitude: 38.7223,
    longitude: -9.1393,
    radius: 100,
    is_active: true,
    is_free: true,
    image_url: '',
    category_ids: [],
    location_ids: [],
    tag_ids: [],
    lang: 'pt'
  })

  // Search states for relationships
  const [categoryQuery, setCategoryQuery] = useState('')
  const [categoryOptions, setCategoryOptions] = useState<Category[]>([])
  const [categoryLoading, setCategoryLoading] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([])

  const [locationQuery, setLocationQuery] = useState('')
  const [locationOptions, setLocationOptions] = useState<Location[]>([])
  const [locationLoading, setLocationLoading] = useState(false)
  const [selectedLocations, setSelectedLocations] = useState<Location[]>([])

  const [tagQuery, setTagQuery] = useState('')
  const [tagOptions, setTagOptions] = useState<Tag[]>([])
  const [tagLoading, setTagLoading] = useState(false)
  const [selectedTags, setSelectedTags] = useState<Tag[]>([])

  // Map references
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapModalContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null)
  const mapModalInstanceRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const mapModalMarkerRef = useRef<mapboxgl.Marker | null>(null)
  const circleSourceId = 'story-circle-source'
  const circleLayerId = 'story-circle-layer'
  const mapModalCircleSourceId = 'story-modal-circle-source'
  const mapModalCircleLayerId = 'story-modal-circle-layer'

  // Geocoding search state (Nominatim)
  const [mapSearchQuery, setMapSearchQuery] = useState('')
  const [mapSearchLoading, setMapSearchLoading] = useState(false)
  type MapSearchItem = { display_name: string; lat: string; lon: string }
  const [mapSearchResults, setMapSearchResults] = useState<MapSearchItem[]>([])
  const mapSearchDebounceRef = useRef<number | null>(null)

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
      const res = await fetch(url, { headers: { 'Accept-Language': language } })
      const data = await res.json() as MapSearchItem[]
      setMapSearchResults(Array.isArray(data) ? data : [])
    } catch {
      setMapSearchResults([])
    } finally {
      setMapSearchLoading(false)
    }
  }

  // Reset form when story changes
  useEffect(() => {
    const defaultValues = {
      title: story?.title || '',
      description: story?.description || '',
      content: story?.content || '',
      audio_url: story?.audio_url || '',
      duration: story?.duration || 0,
      observation: story?.observation || '',
      latitude: story?.latitude || 38.7223,
      longitude: story?.longitude || -9.1393,
      radius: story?.radius || 100,
      is_active: story?.is_active ?? true,
      is_free: story?.is_free ?? true,
      image_url: story?.image_url || '',
      category_ids: story?.category_ids || [],
      location_ids: story?.location_ids || [],
      tag_ids: story?.tag_ids || [],
      lang: 'pt' as const
    }
    setFormData(defaultValues)
    setLanguage('pt')
    setMapSearchQuery(defaultValues.title || '')
    setSelectedCategories([])
    setSelectedLocations([])
    setSelectedTags([])
  }, [story])

  // Load relationships when editing
  useEffect(() => {
    if (!story) return
    
    const loadRelationships = async () => {
      try {
        // Load categories if we have category_ids
        if (story.category_ids && story.category_ids.length > 0) {
          try {
            const categoriesRes = await categoriesApi.getAll({ 
              limit: 100, 
              lang: language 
            })
            const matchingCategories = categoriesRes.data.filter(cat => 
              story.category_ids!.includes(cat.id)
            )
            setSelectedCategories(matchingCategories)
          } catch (error) {
            console.error('Error loading categories:', error)
          }
        }
        
        // Load locations if we have location_ids
        if (story.location_ids && story.location_ids.length > 0) {
          try {
            const locationsRes = await locationsApi.getAll({ 
              limit: 100, 
              lang: language 
            })
            const matchingLocations = locationsRes.data.filter(loc => 
              story.location_ids!.includes(loc.id)
            )
            setSelectedLocations(matchingLocations)
          } catch (error) {
            console.error('Error loading locations:', error)
          }
        }
        
        // Load tags if we have tag_ids
        if (story.tag_ids && story.tag_ids.length > 0) {
          try {
            const tagsRes = await tagsApi.getAll({ 
              limit: 100, 
              lang: language 
            })
            const matchingTags = tagsRes.data.filter(tag => 
              story.tag_ids!.includes(tag.id)
            )
            setSelectedTags(matchingTags)
          } catch (error) {
            console.error('Error loading tags:', error)
          }
        }
      } catch (error) {
        console.error('Error loading relationships:', error)
      }
    }
    
    loadRelationships()
  }, [story, language])

  // Load initial categories
  useEffect(() => {
    const loadInitialCategories = async () => {
      setCategoryLoading(true)
      try {
        const res = await categoriesApi.getAll({ 
          search: '', 
          limit: 50, 
          lang: language 
        })
        setCategoryOptions(res.data || [])
      } catch (error) {
        console.error('Error loading initial categories:', error)
        setCategoryOptions([])
      } finally {
        setCategoryLoading(false)
      }
    }

    loadInitialCategories()
  }, [language])

  // Load categories for combobox search
  useEffect(() => {
    const loadCategories = async () => {
      if (!categoryQuery) return
      
      setCategoryLoading(true)
      try {
        const res = await categoriesApi.getAll({ 
          search: categoryQuery, 
          limit: 50, 
          lang: language 
        })
        setCategoryOptions(res.data || [])
      } catch (error) {
        console.error('Error loading categories with search:', error)
        setCategoryOptions([])
      } finally {
        setCategoryLoading(false)
      }
    }

    const timer = setTimeout(loadCategories, 250)
    return () => clearTimeout(timer)
  }, [categoryQuery, language])

  // Load initial locations
  useEffect(() => {
    const loadInitialLocations = async () => {
      setLocationLoading(true)
      try {
        const res = await locationsApi.getAll({ 
          search: '', 
          limit: 50, 
          lang: language 
        })
        setLocationOptions(res.data || [])
      } catch (error) {
        console.error('Error loading initial locations:', error)
        setLocationOptions([])
      } finally {
        setLocationLoading(false)
      }
    }

    loadInitialLocations()
  }, [language])

  // Load locations for combobox search
  useEffect(() => {
    const loadLocations = async () => {
      if (!locationQuery) return
      
      setLocationLoading(true)
      try {
        const res = await locationsApi.getAll({ 
          search: locationQuery, 
          limit: 50, 
          lang: language 
        })
        setLocationOptions(res.data || [])
      } catch (error) {
        console.error('Error loading locations with search:', error)
        setLocationOptions([])
      } finally {
        setLocationLoading(false)
      }
    }

    const timer = setTimeout(loadLocations, 250)
    return () => clearTimeout(timer)
  }, [locationQuery, language])

  // Load initial tags
  useEffect(() => {
    const loadInitialTags = async () => {
      setTagLoading(true)
      try {
        const res = await tagsApi.getAll({ 
          search: '', 
          limit: 50, 
          lang: language 
        })
        setTagOptions(res.data || [])
      } catch (error) {
        console.error('Error loading initial tags:', error)
        setTagOptions([])
      } finally {
        setTagLoading(false)
      }
    }

    loadInitialTags()
  }, [language])

  // Load tags for combobox search
  useEffect(() => {
    const loadTags = async () => {
      if (!tagQuery) return
      
      setTagLoading(true)
      try {
        const res = await tagsApi.getAll({ 
          search: tagQuery, 
          limit: 50, 
          lang: language 
        })
        setTagOptions(res.data || [])
      } catch (error) {
        console.error('Error loading tags with search:', error)
        setTagOptions([])
      } finally {
        setTagLoading(false)
      }
    }

    const timer = setTimeout(loadTags, 250)
    return () => clearTimeout(timer)
  }, [tagQuery, language])

  // Initialize main map
  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return
    if (mapInstanceRef.current) return

    const currentLat = formData.latitude || 38.7223
    const currentLng = formData.longitude || -9.1393
    const currentRadius = formData.radius || 100

    try {
      mapboxgl.accessToken = getMapboxToken()

      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: getMapboxStyle(),
        center: [currentLng, currentLat],
        zoom: 13,
      })

      mapInstanceRef.current = map

      map.on('load', () => {
        // Add circle source and layer
        map.addSource(circleSourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [currentLng, currentLat]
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
                [20, currentRadius / 0.075]
              ],
              base: 2
            },
            'circle-color': '#7c3aed',
            'circle-opacity': 0.2,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#7c3aed'
          }
        })

        // Create draggable marker
        const el = document.createElement('div')
        el.className = 'mapbox-story-marker'
        el.style.width = '32px'
        el.style.height = '32px'
        el.style.cursor = 'grab'
        el.innerHTML = `
          <svg width="32" height="32" viewBox="0 0 20 20" fill="#7c3aed">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({
          element: el,
          draggable: true
        })
          .setLngLat([currentLng, currentLat])
          .addTo(map)

        markerRef.current = marker

        const updateCoords = (lat: number, lng: number) => {
          const roundedLat = parseFloat(lat.toFixed(4))
          const roundedLng = parseFloat(lng.toFixed(4))
          
          if (markerRef.current) {
            markerRef.current.setLngLat([roundedLng, roundedLat])
          }
          
          if (map.getSource(circleSourceId)) {
            const source = map.getSource(circleSourceId) as mapboxgl.GeoJSONSource
            source.setData({
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [roundedLng, roundedLat]
              },
              properties: {}
            })
          }
          
          setFormData(prev => ({ ...prev, latitude: roundedLat, longitude: roundedLng }))
          try { map.flyTo({ center: [roundedLng, roundedLat], zoom: 16, duration: 500 }) } catch {}
        }

        // Update coordinates when marker is dragged
        marker.on('dragend', () => {
          const lngLat = marker.getLngLat()
          updateCoords(lngLat.lat, lngLat.lng)
        })

        // Update coordinates when map is clicked
        map.on('click', (e) => {
          updateCoords(e.lngLat.lat, e.lngLat.lng)
        })
      })

    } catch (error) {
      console.error('Error initializing Mapbox map:', error)
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        markerRef.current = null
      }
    }
  }, [formData.latitude, formData.longitude])

  // Initialize modal map
  useEffect(() => {
    if (!isMapModalOpen || typeof window === 'undefined' || !mapModalContainerRef.current) return
    if (mapModalInstanceRef.current) return

    const currentLat = formData.latitude || 38.7223
    const currentLng = formData.longitude || -9.1393
    const currentRadius = formData.radius || 100

    try {
      mapboxgl.accessToken = getMapboxToken()

      const map = new mapboxgl.Map({
        container: mapModalContainerRef.current,
        style: getMapboxStyle(),
        center: [currentLng, currentLat],
        zoom: 14,
      })

      mapModalInstanceRef.current = map

      map.on('load', () => {
        // Add circle source and layer
        map.addSource(mapModalCircleSourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [currentLng, currentLat]
            },
            properties: {}
          }
        })

        map.addLayer({
          id: mapModalCircleLayerId,
          type: 'circle',
          source: mapModalCircleSourceId,
          paint: {
            'circle-radius': {
              stops: [
                [0, 0],
                [20, currentRadius / 0.075]
              ],
              base: 2
            },
            'circle-color': '#7c3aed',
            'circle-opacity': 0.2,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#7c3aed'
          }
        })

        // Create draggable marker
        const el = document.createElement('div')
        el.className = 'mapbox-story-marker'
        el.style.width = '40px'
        el.style.height = '40px'
        el.style.cursor = 'grab'
        el.innerHTML = `
          <svg width="40" height="40" viewBox="0 0 20 20" fill="#7c3aed">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({
          element: el,
          draggable: true
        })
          .setLngLat([currentLng, currentLat])
          .addTo(map)

        mapModalMarkerRef.current = marker

        const updateCoords = (lat: number, lng: number) => {
          const roundedLat = parseFloat(lat.toFixed(4))
          const roundedLng = parseFloat(lng.toFixed(4))
          
          if (mapModalMarkerRef.current) {
            mapModalMarkerRef.current.setLngLat([roundedLng, roundedLat])
          }
          
          if (map.getSource(mapModalCircleSourceId)) {
            const source = map.getSource(mapModalCircleSourceId) as mapboxgl.GeoJSONSource
            source.setData({
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [roundedLng, roundedLat]
              },
              properties: {}
            })
          }
          
          setFormData(prev => ({ ...prev, latitude: roundedLat, longitude: roundedLng }))
        }

        // Update coordinates when marker is dragged
        marker.on('dragend', () => {
          const lngLat = marker.getLngLat()
          updateCoords(lngLat.lat, lngLat.lng)
        })

        // Update coordinates when map is clicked
        map.on('click', (e) => {
          updateCoords(e.lngLat.lat, e.lngLat.lng)
        })
      })

    } catch (error) {
      console.error('Error initializing modal Mapbox map:', error)
    }

    return () => {
      if (mapModalInstanceRef.current) {
        mapModalInstanceRef.current.remove()
        mapModalInstanceRef.current = null
        mapModalMarkerRef.current = null
      }
    }
  }, [isMapModalOpen, formData.latitude, formData.longitude])

  // Update circle radius when it changes
  useEffect(() => {
    const radius = formData.radius || 100
    
    // Update main map
    if (mapInstanceRef.current && mapInstanceRef.current.getLayer(circleLayerId)) {
      mapInstanceRef.current.setPaintProperty(circleLayerId, 'circle-radius', {
        stops: [
          [0, 0],
          [20, radius / 0.075]
        ],
        base: 2
      })
    }
    
    // Update modal map
    if (mapModalInstanceRef.current && mapModalInstanceRef.current.getLayer(mapModalCircleLayerId)) {
      mapModalInstanceRef.current.setPaintProperty(mapModalCircleLayerId, 'circle-radius', {
        stops: [
          [0, 0],
          [20, radius / 0.075]
        ],
        base: 2
      })
    }
  }, [formData.radius])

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
  }, [mapSearchQuery, language])

  const handleSelectMapSearch = (item: MapSearchItem) => {
    const lat = parseFloat(item.lat)
    const lng = parseFloat(item.lon)
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo({ center: [lng, lat], zoom: 16 })
      }
      if (markerRef.current) {
        markerRef.current.setLngLat([lng, lat])
      }
      if (mapInstanceRef.current && mapInstanceRef.current.getSource(circleSourceId)) {
        const source = mapInstanceRef.current.getSource(circleSourceId) as mapboxgl.GeoJSONSource
        source.setData({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          properties: {}
        })
      }
      setFormData(prev => ({ ...prev, latitude: parseFloat(lat.toFixed(4)), longitude: parseFloat(lng.toFixed(4)) }))
      setMapSearchResults([])
    }
  }

  const handleGetMyLocation = () => {
    console.log('🔵 Botão clicado - handleGetMyLocation chamado')
    
    // Check if running on non-secure context
    const isSecureContext = window.isSecureContext
    console.log('🔒 Contexto seguro:', isSecureContext)
    console.log('🌐 Hostname:', window.location.hostname)
    console.log('🔐 Protocol:', window.location.protocol)
    
    if (!navigator.geolocation) {
      console.log('❌ Geolocalização não suportada')
      setLocationMessage({ type: 'error', text: 'Geolocalização não é suportada pelo seu navegador' })
      setTimeout(() => setLocationMessage(null), 4000)
      return
    }
    
    // Show debug info
    setLocationMessage({ 
      type: 'success', 
      text: `Debug: Secure=${isSecureContext}, Host=${window.location.hostname}` 
    })
    
    if (!isSecureContext && typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
      console.log('❌ Contexto não seguro detectado')
      setLocationMessage({ 
        type: 'error', 
        text: 'A geolocalização requer HTTPS. Use localhost no PC ou HTTPS em produção.' 
      })
      setTimeout(() => setLocationMessage(null), 6000)
      return
    }

    console.log('✅ A obter localização...')
    setIsGettingLocation(true)
    setLocationMessage(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        console.log('✅ Localização obtida:', pos.coords)
        const { latitude, longitude } = pos.coords
        
        // Update main map
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo({ center: [longitude, latitude], zoom: 14 })
        }
        if (markerRef.current) {
          markerRef.current.setLngLat([longitude, latitude])
        }
        if (mapInstanceRef.current && mapInstanceRef.current.getSource(circleSourceId)) {
          const source = mapInstanceRef.current.getSource(circleSourceId) as mapboxgl.GeoJSONSource
          source.setData({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [longitude, latitude]
            },
            properties: {}
          })
        }

        // Update modal map
        if (mapModalInstanceRef.current) {
          mapModalInstanceRef.current.flyTo({ center: [longitude, latitude], zoom: 14 })
        }
        if (mapModalMarkerRef.current) {
          mapModalMarkerRef.current.setLngLat([longitude, latitude])
        }
        if (mapModalInstanceRef.current && mapModalInstanceRef.current.getSource(mapModalCircleSourceId)) {
          const source = mapModalInstanceRef.current.getSource(mapModalCircleSourceId) as mapboxgl.GeoJSONSource
          source.setData({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [longitude, latitude]
            },
            properties: {}
          })
        }

        setFormData(prev => ({ 
          ...prev, 
          latitude: parseFloat(latitude.toFixed(4)), 
          longitude: parseFloat(longitude.toFixed(4)) 
        }))

        setLocationMessage({ type: 'success', text: 'Localização obtida com sucesso!' })
        setTimeout(() => setLocationMessage(null), 3000)
        setIsGettingLocation(false)
      },
      (error) => {
        console.log('❌ Erro ao obter localização:', error)
        let errorMessage = 'Erro ao obter localização'
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permissão de localização negada. Por favor, permita o acesso à sua localização.'
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Localização indisponível no momento'
            break
          case error.TIMEOUT:
            errorMessage = 'Tempo esgotado ao obter localização'
            break
        }

        setLocationMessage({ type: 'error', text: errorMessage })
        setTimeout(() => setLocationMessage(null), 5000)
        setIsGettingLocation(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setIsSubmitting(true)
      const normalized: CreateStoryRequest = {
        ...formData,
        category_ids: selectedCategories.map(c => c.id),
        location_ids: selectedLocations.map(l => l.id),
        tag_ids: selectedTags.map(t => t.id),
        lang: language
      }
      
      await onSubmit(normalized)
      router.push('/stories')
    } catch (error) {
      console.error('Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    router.push('/stories')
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
          Voltar para Histórias
        </button>
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {story ? 'Editar História' : 'Criar História'}
            </h1>
            {!story && (
              <p className="text-gray-600 mt-1">
                Adicionar uma nova história histórica sobre Lisboa
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleFormSubmit} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Basic Information */}
          <div className="space-y-6">
            {/* Title */}
            <div>
              <label className="form-label">
                Título *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => {
                  const value = e.target.value
                  setFormData(prev => ({ ...prev, title: value }))
                  setMapSearchQuery(value)
                }}
                className="form-input"
                placeholder="Introduza o título da história"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="form-label">
                Descrição
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="form-input resize-none"
                placeholder="Introduza a descrição da história (opcional)"
              />
            </div>

            {/* Observation */}
            <div>
              <label className="form-label">
                Observação
              </label>
              <textarea
                value={formData.observation || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, observation: e.target.value }))}
                rows={2}
                className="form-input resize-none"
                placeholder="Observações adicionais (opcional)"
              />
            </div>

            {/* Status and Free */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">
                  Estado
                </label>
                <select
                  value={formData.is_active ? 'true' : 'false'}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.value === 'true' }))}
                  className="form-select"
                >
                  <option value="true">Ativo</option>
                  <option value="false">Inativo</option>
                </select>
              </div>
              <div>
                <label className="form-label">
                  Gratuito
                </label>
                <select
                  value={formData.is_free ? 'true' : 'false'}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_free: e.target.value === 'true' }))}
                  className="form-select"
                >
                  <option value="true">Gratuito</option>
                  <option value="false">Pago</option>
                </select>
              </div>
            </div>
          </div>

          {/* Right Column - Media and Relationships */}
          <div className="space-y-6">
            {/* Image */}
            <div>
              <ImageUploadField
                label="Imagem da História"
                value={formData.image_url || ''}
                onChange={(imageUrl) => setFormData(prev => ({ ...prev, image_url: imageUrl }))}
                required={false}
                searchTitle={formData.title}
              />
            </div>

            {/* Content */}
            <div>
              <TextUploadField
                label="Conteúdo da História"
                value={formData.content || ''}
                onChange={(contentUrl) => setFormData(prev => ({ ...prev, content: contentUrl }))}
                required={false}
              />
            </div>

            {/* Audio */}
            <div>
              <AudioUploadField
                label="Ficheiro de Áudio"
                value={formData.audio_url || ''}
                onChange={(audioUrl, duration) => {
                  setFormData(prev => ({ 
                    ...prev, 
                    audio_url: audioUrl,
                    duration: duration || prev.duration
                  }))
                }}
                required={false}
              />
            </div>

            {/* Duration */}
            <div>
              <label className="form-label">
                Duração (segundos)
              </label>
              <input
                type="number"
                value={formData.duration || 0}
                onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) || 0 }))}
                className="form-input"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Relationships Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Relacionamentos e Localização</h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Categories */}
            <Combobox
              label="Categorias"
              options={categoryOptions.map(cat => ({ id: cat.id, name: cat.name }))}
              selectedOptions={selectedCategories.map(cat => ({ id: cat.id, name: cat.name }))}
              onSelectionChange={(options) => {
                const categories = options.map(opt => 
                  categoryOptions.find(cat => cat.id === opt.id) || 
                  selectedCategories.find(cat => cat.id === opt.id)
                ).filter(Boolean) as Category[]
                setSelectedCategories(categories)
              }}
              placeholder="Procurar categorias..."
              loading={categoryLoading}
              searchQuery={categoryQuery}
              onSearchChange={setCategoryQuery}
              multiple={true}
              colorScheme="green"
            />

            {/* Locations */}
            <Combobox
              label="Localizações"
              options={locationOptions.map(loc => ({ id: loc.id, name: loc.name }))}
              selectedOptions={selectedLocations.map(loc => ({ id: loc.id, name: loc.name }))}
              onSelectionChange={(options) => {
                const locations = options.map(opt => 
                  locationOptions.find(loc => loc.id === opt.id) || 
                  selectedLocations.find(loc => loc.id === opt.id)
                ).filter(Boolean) as Location[]
                setSelectedLocations(locations)
              }}
              placeholder="Procurar localizações..."
              loading={locationLoading}
              searchQuery={locationQuery}
              onSearchChange={setLocationQuery}
              multiple={true}
              colorScheme="blue"
            />

            {/* Tags */}
            <Combobox
              label="Etiquetas"
              options={tagOptions.map(tag => ({ id: tag.id, name: tag.name }))}
              selectedOptions={selectedTags.map(tag => ({ id: tag.id, name: tag.name }))}
              onSelectionChange={(options) => {
                const tags = options.map(opt => 
                  tagOptions.find(tag => tag.id === opt.id) || 
                  selectedTags.find(tag => tag.id === opt.id)
                ).filter(Boolean) as Tag[]
                setSelectedTags(tags)
              }}
              placeholder="Procurar etiquetas..."
              loading={tagLoading}
              searchQuery={tagQuery}
              onSearchChange={setTagQuery}
              multiple={true}
              colorScheme="purple"
            />
          </div>
        </div>

        {/* Map Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Localização & Mapa</h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Map */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="form-label mb-0">
                  Escolha a localização no mapa *
                </label>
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
                        onMouseEnter={() => {
                          const lat = parseFloat(r.lat)
                          const lng = parseFloat(r.lon)
                          if (Number.isFinite(lat) && Number.isFinite(lng) && mapInstanceRef.current) {
                            mapInstanceRef.current.flyTo({ center: [lng, lat], zoom: 16, duration: 500 })
                          }
                        }}
                        onClick={() => handleSelectMapSearch(r)}
                      >
                        <div className="font-medium text-gray-800 truncate">{r.display_name}</div>
                        <div className="text-xs text-gray-500">{parseFloat(r.lat).toFixed(4)}, {parseFloat(r.lon).toFixed(4)}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div 
                ref={mapContainerRef} 
                className="w-full h-80 rounded-lg border border-gray-200 overflow-hidden mb-4" 
              />
              
              {/* Raio */}
              <div>
                <label className="form-label">
                  Raio *
                </label>
                <input
                  type="number"
                  value={formData.radius || 100}
                  onChange={(e) => setFormData(prev => ({ ...prev, radius: parseInt(e.target.value) || 100 }))}
                  className="form-input"
                  placeholder="100"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">Raio em metros</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <div>
                    Lat: <span className="font-medium">{formData.latitude?.toFixed(4) || '—'}</span> · Lng: <span className="font-medium">{formData.longitude?.toFixed(4) || '—'}</span>
                  </div>
                  <button
                    type="button"
                    className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleGetMyLocation}
                    disabled={isGettingLocation}
                  >
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        A obter localização...
                      </>
                    ) : (
                      <>
                        <Navigation className="h-4 w-4" />
                        Usar a minha localização
                      </>
                    )}
                  </button>
                </div>
                {locationMessage && (
                  <div className={`text-xs p-2 rounded-lg ${
                    locationMessage.type === 'success' 
                      ? 'bg-green-50 text-green-700 border border-green-200' 
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}>
                    {locationMessage.text}
                  </div>
                )}
              </div>
            </div>

            {/* Coordinates */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.latitude || 0}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value)
                      if (!isNaN(value)) {
                        setFormData(prev => ({ ...prev, latitude: parseFloat(value.toFixed(4)) }))
                      }
                    }}
                    className="form-input"
                    placeholder="38.7223"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.longitude || 0}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value)
                      if (!isNaN(value)) {
                        setFormData(prev => ({ ...prev, longitude: parseFloat(value.toFixed(4)) }))
                      }
                    }}
                    className="form-input"
                    placeholder="-9.1393"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Language Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Idioma</h3>
          <div className="max-w-md">
            <label className="form-label">Idioma da História</label>
            <div className="relative">
              <select
                value={language}
                disabled
                className="form-select pr-8 bg-gray-100 cursor-not-allowed"
              >
                <option value="pt">PT - Português</option>
              </select>
              <Languages className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Atualmente apenas o idioma Português está disponível. Multi-idioma será adicionado em breve.
            </p>
          </div>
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
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                A guardar...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {story ? 'Atualizar' : 'Criar'} História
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
                            onMouseEnter={() => {
                              const lat = parseFloat(r.lat)
                              const lng = parseFloat(r.lon)
                              if (Number.isFinite(lat) && Number.isFinite(lng) && mapModalInstanceRef.current) {
                                mapModalInstanceRef.current.flyTo({ center: [lng, lat], zoom: 16, duration: 500 })
                              }
                            }}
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

                  {/* Current Location Info */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                      <div>
                        <span className="font-medium">Localização atual:</span>
                        <span className="ml-2">
                          Lat: {formData.latitude?.toFixed(4) || '—'} · Lng: {formData.longitude?.toFixed(4) || '—'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={handleGetMyLocation}
                        disabled={isGettingLocation}
                      >
                        {isGettingLocation ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            A obter...
                          </>
                        ) : (
                          <>
                            <Navigation className="h-4 w-4" />
                            Usar a minha localização
                          </>
                        )}
                      </button>
                    </div>
                    {locationMessage && (
                      <div className={`text-sm p-3 rounded-lg ${
                        locationMessage.type === 'success' 
                          ? 'bg-green-50 text-green-700 border border-green-200' 
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {locationMessage.text}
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
                <button
                  type="button"
                  onClick={() => setIsMapModalOpen(false)}
                  className="btn-primary"
                >
                  Confirmar Localização
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

