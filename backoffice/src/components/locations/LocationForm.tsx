'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, Save, Loader2, Languages, ArrowLeft, Palette, Search, Navigation, Maximize2, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createLocationSchema } from '@/lib/schemas'
import { ColorPickerModal } from '@/components/ui/ColorPickerModal'
import { IconPickerModal } from '@/components/ui/IconPickerModal'
import type { Location, CreateLocationRequest, UpdateLocationRequest, LocationType } from '@/types'
import mapboxgl from 'mapbox-gl'
import { getMapboxToken, getMapboxStyle } from '@/lib/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'

interface LocationFormProps {
  location?: Location | null
  onSubmit: (data: CreateLocationRequest | UpdateLocationRequest) => Promise<void>
}

export function LocationForm({ location, onSubmit }: LocationFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedColor, setSelectedColor] = useState('#3B82F6')
  const [language, setLanguage] = useState<'pt' | 'en'>('pt')
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [locationTypes, setLocationTypes] = useState<LocationType[]>([])
  const [typesLoading, setTypesLoading] = useState(false)
  const [isMapModalOpen, setIsMapModalOpen] = useState(false)

  // Map search states
  const [mapSearchQuery, setMapSearchQuery] = useState('')
  const [mapSearchLoading, setMapSearchLoading] = useState(false)
  type MapSearchItem = { display_name: string; lat: string; lon: string }
  const [mapSearchResults, setMapSearchResults] = useState<MapSearchItem[]>([])
  const mapSearchDebounceRef = useRef<number | null>(null)

  // Map references
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapModalContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null)
  const mapModalInstanceRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const mapModalMarkerRef = useRef<mapboxgl.Marker | null>(null)
  const circleSourceId = 'circle-source'
  const circleLayerId = 'circle-layer'
  const mapModalCircleSourceId = 'modal-circle-source'
  const mapModalCircleLayerId = 'modal-circle-layer'

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isValid }
  } = useForm({
    resolver: zodResolver(createLocationSchema),
    mode: 'onChange'
  })

  const watchedIcon = watch('icon')
  const watchedTypeId = watch('type_id')
  const currentRadius = watch('radius')

  // Reset form when location changes
  useEffect(() => {
    const defaultValues = {
      name: location?.name || '',
      description: location?.description || '',
      city: location?.city || 'Lisboa',
      country: location?.country || 'Portugal',
      address: location?.address || '',
      latitude: location?.latitude || 38.7223,
      longitude: location?.longitude || -9.1393,
      radius: location?.radius || 8,
      is_active: location?.is_active ? 'true' : 'false',
      is_free: location?.is_free ? 'true' : 'false',
      icon: location?.icon || '📍',
      color: location?.color || '#3B82F6',
      type_id: location?.type_id || null,
      lang: 'pt' as const
    }
    reset(defaultValues)
    setSelectedColor(defaultValues.color)
    setLanguage('pt')
  }, [location, reset])

  // Load location types
  useEffect(() => {
    const loadTypes = async () => {
      setTypesLoading(true)
      try {
        const url = new URL('/api/location-types', window.location.origin)
        url.searchParams.set('limit', '100')
        url.searchParams.set('lang', language)
        const res = await fetch(url.toString(), { headers: { 'Content-Type': 'application/json' } })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const payload: { data?: LocationType[] } = await res.json()
        setLocationTypes(payload.data || [])
      } catch (e) {
        console.error('Failed to load location types', e)
        setLocationTypes([])
      } finally {
        setTypesLoading(false)
      }
    }
    loadTypes()
  }, [language])

  const handleFormSubmit = async (data: CreateLocationRequest) => {
    try {
      setIsSubmitting(true)
      const normalized: CreateLocationRequest = {
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        radius: Number(data.radius),
        is_active: data.is_active === 'true',
        is_free: data.is_free === 'true',
        icon: data.icon,
        color: data.color,
        type_id: data.type_id ?? null,
        name: data.name,
        description: data.description,
        address: data.address,
        city: data.city,
        country: data.country,
        lang: language
      }
      await onSubmit(normalized)
      router.push('/locations')
    } catch (error) {
      console.error('Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleIconSelect = (icon: string) => {
    setValue('icon', icon, { shouldValidate: true })
  }

  const handleIconPickerOpen = () => {
    setShowIconPicker(true)
  }

  const handleIconPickerClose = () => {
    setShowIconPicker(false)
  }

  const handleIconPickerSelect = (icon: string) => {
    handleIconSelect(icon)
  }

  const handleColorSelect = (color: string) => {
    setValue('color', color, { shouldValidate: true })
    setSelectedColor(color)
  }

  const handleColorPickerOpen = () => {
    setShowColorPicker(true)
  }

  const handleColorPickerClose = () => {
    setShowColorPicker(false)
  }

  const handleColorPickerSelect = (color: string) => {
    handleColorSelect(color)
  }

  const handleCancel = () => {
    router.push('/locations')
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
      const res = await fetch(url, { headers: { 'Accept-Language': language } })
      const data = await res.json() as MapSearchItem[]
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
    if (mapInstanceRef.current) return

    const currentLat = watch('latitude') || 38.7223
    const currentLng = watch('longitude') || -9.1393
    const currentRadius = watch('radius') || 100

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
            'circle-color': '#2563eb',
            'circle-opacity': 0.2,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#2563eb'
          }
        })

        // Create draggable marker
        const el = document.createElement('div')
        el.className = 'mapbox-location-marker'
        el.style.width = '32px'
        el.style.height = '32px'
        el.style.cursor = 'grab'
        el.innerHTML = `
          <svg width="32" height="32" viewBox="0 0 20 20" fill="#2563eb">
            <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({
          element: el,
          draggable: true
        })
          .setLngLat([currentLng, currentLat])
          .addTo(map)

        markerRef.current = marker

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
        
        setValue('latitude', roundedLat)
        setValue('longitude', roundedLng)
      }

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
  }, [setValue, watch])

  // Update circle radius when it changes
  useEffect(() => {
    if (!mapInstanceRef.current) return
    
    const map = mapInstanceRef.current
    if (map.getLayer(circleLayerId)) {
      map.setPaintProperty(circleLayerId, 'circle-radius', {
        stops: [
          [0, 0],
          [20, (currentRadius || 100) / 0.075]
        ],
        base: 2
      })
    }
  }, [currentRadius])

  // Initialize modal map
  useEffect(() => {
    if (!isMapModalOpen || typeof window === 'undefined' || !mapModalContainerRef.current) return
    if (mapModalInstanceRef.current) return

    const currentLat = watch('latitude') || 38.7223
    const currentLng = watch('longitude') || -9.1393
    const currentRadius = watch('radius') || 100

    try {
      mapboxgl.accessToken = getMapboxToken()

      const map = new mapboxgl.Map({
        container: mapModalContainerRef.current,
        style: getMapboxStyle(),
        center: [currentLng, currentLat],
        zoom: 13,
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
            'circle-color': '#2563eb',
            'circle-opacity': 0.2,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#2563eb'
          }
        })

        // Create draggable marker
        const el = document.createElement('div')
        el.className = 'mapbox-location-marker-modal'
        el.style.width = '32px'
        el.style.height = '32px'
        el.style.cursor = 'grab'
        el.innerHTML = `
          <svg width="32" height="32" viewBox="0 0 20 20" fill="#2563eb">
            <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
          </svg>
        `

        const marker = new mapboxgl.Marker({
          element: el,
          draggable: true
        })
          .setLngLat([currentLng, currentLat])
          .addTo(map)

        mapModalMarkerRef.current = marker

        // Update coordinates when marker is dragged
        marker.on('dragend', () => {
          const lngLat = marker.getLngLat()
          updateModalCoords(lngLat.lat, lngLat.lng)
        })

        // Update coordinates when map is clicked
        map.on('click', (e) => {
          updateModalCoords(e.lngLat.lat, e.lngLat.lng)
        })
      })

      const updateModalCoords = (lat: number, lng: number) => {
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
        
        setValue('latitude', roundedLat)
        setValue('longitude', roundedLng)
      }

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
  }, [isMapModalOpen, setValue, watch])

  // Update modal circle radius when it changes
  useEffect(() => {
    if (!mapModalInstanceRef.current || !isMapModalOpen) return
    
    const map = mapModalInstanceRef.current
    if (map.getLayer(mapModalCircleLayerId)) {
      map.setPaintProperty(mapModalCircleLayerId, 'circle-radius', {
        stops: [
          [0, 0],
          [20, (currentRadius || 100) / 0.075]
        ],
        base: 2
      })
    }
  }, [currentRadius, isMapModalOpen])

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
      // Update both maps if they exist
      const currentMap = isMapModalOpen ? mapModalInstanceRef.current : mapInstanceRef.current
      const currentMarker = isMapModalOpen ? mapModalMarkerRef.current : markerRef.current
      const currentCircleSourceId = isMapModalOpen ? mapModalCircleSourceId : circleSourceId
      
      if (currentMap) {
        currentMap.flyTo({ center: [lng, lat], zoom: 16 })
      }
      if (currentMarker) {
        currentMarker.setLngLat([lng, lat])
      }
      if (currentMap && currentMap.getSource(currentCircleSourceId)) {
        const source = currentMap.getSource(currentCircleSourceId) as mapboxgl.GeoJSONSource
        source.setData({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          properties: {}
        })
      }
      setValue('latitude', parseFloat(lat.toFixed(4)))
      setValue('longitude', parseFloat(lng.toFixed(4)))
      setMapSearchResults([])
    }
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
          Voltar para Localizações
        </button>
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
            <MapPin className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {location ? 'Editar Localização' : 'Criar Localização'}
            </h1>
            {!location && (
              <p className="text-gray-600 mt-1">
                Adicionar uma nova localização ao sistema
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="w-full">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
          {/* Main form grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Nome *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Introduza o nome da localização"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Descrição
                </label>
                <textarea
                  {...register('description')}
                  rows={4}
                  className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm resize-none ${errors.description ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Introduza a descrição da localização (opcional)"
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
                )}
              </div>

              {/* City and Country */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Cidade *
                  </label>
                  <input
                    type="text"
                    {...register('city')}
                    className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.city ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="Lisboa"
                  />
                  {errors.city && (
                    <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    País *
                  </label>
                  <input
                    type="text"
                    {...register('country')}
                    className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.country ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="Portugal"
                  />
                  {errors.country && (
                    <p className="mt-1 text-sm text-red-600">{errors.country.message}</p>
                  )}
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Morada
                </label>
                <input
                  type="text"
                  {...register('address')}
                  className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.address ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Introduza a morada (opcional)"
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-600">{errors.address.message}</p>
                )}
              </div>

              {/* Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Tipo
                </label>
                <select
                  className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm"
                  value={watchedTypeId ?? ''}
                  onChange={(e) => {
                    const value = e.target.value
                    setValue('type_id', value === '' ? null : value, { shouldValidate: true })
                  }}
                  disabled={typesLoading}
                >
                  <option value="">
                    {typesLoading ? 'A carregar tipos...' : 'Sem tipo'}
                  </option>
                  {locationTypes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <input type="hidden" {...register('type_id')} />
                {errors.type_id && (
                  <p className="mt-1 text-sm text-red-600">{errors.type_id.message as string}</p>
                )}
              </div>

              {/* Status, Free and Language */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Status */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Estado
                  </label>
                  <select
                    {...register('is_active')}
                    className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </div>

                {/* Free */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Gratuito
                  </label>
                  <select
                    {...register('is_free')}
                    className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm"
                  >
                    <option value="true">Gratuito</option>
                    <option value="false">Pago</option>
                  </select>
                </div>

                {/* Language */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Idioma
                  </label>
                  <div className="relative">
                    <select
                      value={language}
                      disabled
                      className="block w-full rounded-xl border-gray-200 shadow-sm bg-gray-100 cursor-not-allowed transition-all duration-200 px-4 py-3 text-sm text-gray-700"
                    >
                      <option value="pt">PT - Português</option>
                    </select>
                    <Languages className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Icon Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Ícone *
                </label>
                
                {/* Current Icon Display */}
                <div className="mb-4">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-16 h-16 rounded-xl border-2 border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-all duration-200 flex items-center justify-center text-2xl bg-blue-50"
                      onClick={handleIconPickerOpen}
                    >
                      {watchedIcon}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Ícone Atual</div>
                      <div className="text-sm text-gray-500">{watchedIcon}</div>
                      <button
                        type="button"
                        onClick={handleIconPickerOpen}
                        className="mt-2 inline-flex items-center text-sm text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        <Search className="h-4 w-4 mr-1" />
                        Procurar mais ícones
                      </button>
                    </div>
                  </div>
                </div>

                
                <input
                  type="hidden"
                  {...register('icon')}
                />
                {errors.icon && (
                  <p className="mt-1 text-sm text-red-600">{errors.icon.message}</p>
                )}
              </div>

              {/* Color Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Cor *
                </label>
                
                {/* Current Color Display */}
                <div className="mb-4">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-16 h-16 rounded-xl border-2 border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-all duration-200"
                      style={{ backgroundColor: selectedColor }}
                      onClick={handleColorPickerOpen}
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Cor Atual</div>
                      <div className="text-sm text-gray-500 font-mono">{selectedColor.toUpperCase()}</div>
                      <button
                        type="button"
                        onClick={handleColorPickerOpen}
                        className="mt-2 inline-flex items-center text-sm text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        <Palette className="h-4 w-4 mr-1" />
                        Personalizar cor
                      </button>
                    </div>
                  </div>
                </div>

                
                <input
                  type="hidden"
                  {...register('color')}
                />
                {errors.color && (
                  <p className="mt-1 text-sm text-red-600">{errors.color.message}</p>
                )}
              </div>

              {/* Radius */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Raio (metros) *
                </label>
                <input
                  type="number"
                  {...register('radius', { 
                    valueAsNumber: true,
                    setValueAs: (v) => v === '' ? undefined : Number(v)
                  })}
                  onBlur={(e) => {
                    if (e.target.value === '' || e.target.value === null || e.target.value === undefined) {
                      setValue('radius', 8)
                    }
                  }}
                  className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.radius ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="8"
                  min="1"
                />
                {errors.radius && (
                  <p className="mt-1 text-sm text-red-600">{errors.radius.message}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">Mínimo: 1 metro, Máximo: 10.000 metros</p>
              </div>

              {/* Map and Coordinates */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-gray-700">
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
                      className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm"
                      placeholder="Pesquisar local no mapa..."
                    />
                    <button
                      type="button"
                      className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 whitespace-nowrap"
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
                <div ref={mapContainerRef} className="w-full h-64 rounded-lg border border-gray-200 overflow-hidden mb-4" />
                <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                  <div>
                    Lat: <span className="font-medium">{watch('latitude')?.toFixed(4) || '—'}</span> · Lng: <span className="font-medium">{watch('longitude')?.toFixed(4) || '—'}</span>
                  </div>
                  <button
                    type="button"
                    className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                    onClick={() => {
                      if (!navigator.geolocation) return
                      navigator.geolocation.getCurrentPosition((pos) => {
                        const { latitude, longitude } = pos.coords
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
                        setValue('latitude', parseFloat(latitude.toFixed(4)))
                        setValue('longitude', parseFloat(longitude.toFixed(4)))
                      })
                    }}
                  >
                    <Navigation className="h-4 w-4" />
                    Usar a minha localização
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      {...register('latitude', { 
                        valueAsNumber: true,
                        onChange: (e) => {
                          const value = parseFloat(e.target.value)
                          if (!isNaN(value)) {
                            setValue('latitude', parseFloat(value.toFixed(4)))
                          }
                        }
                      })}
                      className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.latitude ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                      placeholder="38.7223"
                    />
                    {errors.latitude && (
                      <p className="mt-1 text-sm text-red-600">{errors.latitude.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      {...register('longitude', { 
                        valueAsNumber: true,
                        onChange: (e) => {
                          const value = parseFloat(e.target.value)
                          if (!isNaN(value)) {
                            setValue('longitude', parseFloat(value.toFixed(4)))
                          }
                        }
                      })}
                      className={`block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm ${errors.longitude ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                      placeholder="-9.1393"
                    />
                    {errors.longitude && (
                      <p className="mt-1 text-sm text-red-600">{errors.longitude.message}</p>
                    )}
                  </div>
                </div>
              </div>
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
                  {location ? 'Atualizar' : 'Criar'} Localização
                </>
              )}
            </button>
          </div>
        </form>
      </div>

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
                className="absolute top-6 right-6 z-10 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200 bg-white shadow-lg"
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

                  {/* Current Location Info */}
                  <div className="space-y-2">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div>
                            <span className="font-medium text-sm text-gray-600">Localização atual:</span>
                            <span className="ml-2 text-sm text-gray-700">
                              Lat: {watch('latitude')?.toFixed(4) || '—'} · Lng: {watch('longitude')?.toFixed(4) || '—'}
                            </span>
                          </div>
                          
                          {/* Radius Control */}
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              {...register('radius', { 
                                valueAsNumber: true,
                                setValueAs: (v) => v === '' ? undefined : Number(v)
                              })}
                              onBlur={(e) => {
                                if (e.target.value === '' || e.target.value === null || e.target.value === undefined) {
                                  setValue('radius', 8)
                                }
                              }}
                              className="w-20 px-2 py-1 border border-gray-300 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all duration-200 text-sm"
                              placeholder="8"
                              min="1"
                              max="10000"
                              step="1"
                            />
                            <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
                              metros
                            </label>
                          </div>
                        </div>
                        
                        <button
                          type="button"
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                          onClick={() => {
                            if (!navigator.geolocation) return
                            navigator.geolocation.getCurrentPosition((pos) => {
                              const { latitude, longitude } = pos.coords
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
                              setValue('latitude', parseFloat(latitude.toFixed(4)))
                              setValue('longitude', parseFloat(longitude.toFixed(4)))
                            })
                          }}
                        >
                          <Navigation className="h-4 w-4" />
                          Usar a minha localização
                        </button>
                      </div>
                    </div>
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

      {/* Color Picker Modal */}
      <ColorPickerModal
        isOpen={showColorPicker}
        onClose={handleColorPickerClose}
        currentColor={selectedColor}
        onColorSelect={handleColorPickerSelect}
        title="Escolher Cor da Localização"
      />

      {/* Icon Picker Modal */}
      <IconPickerModal
        isOpen={showIconPicker}
        onClose={handleIconPickerClose}
        currentIcon={watchedIcon}
        onIconSelect={handleIconPickerSelect}
        title="Escolher Ícone da Localização"
      />
    </div>
  )
}

