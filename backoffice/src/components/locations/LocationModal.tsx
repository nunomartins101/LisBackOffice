'use client'

import { useState, useEffect, useRef } from 'react'
import { z } from 'zod'
import { X, MapPin, Save, Loader2, Languages, Navigation } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createLocationSchema } from '@/lib/schemas'
import type { Location, CreateLocationRequest, UpdateLocationRequest, LocationType } from '@/types'
import mapboxgl from 'mapbox-gl'
import { getMapboxToken, getMapboxStyle } from '@/lib/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'

interface LocationModalProps {
  isOpen: boolean
  onClose: () => void
  location?: Location | null
  onSubmit: (data: CreateLocationRequest | UpdateLocationRequest) => Promise<void>
}

const ICON_OPTIONS = [
  '📍', '🏛️', '🏰', '⛪', '🎭', '🎨', '📚', '🏺', '⚔️', '👑', '🌊', '🌅', '🌙', '⭐', '🔥', '💎', '🌹', '🍷', '🎵', '🎪', '🚢'
]
  
const COLOR_OPTIONS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
]

export function LocationModal({ isOpen, onClose, location, onSubmit }: LocationModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [language, setLanguage] = useState<'pt' | 'en'>('pt')
  const [selectedColor, setSelectedColor] = useState('#3B82F6')
  const [locationTypes, setLocationTypes] = useState<LocationType[]>([])
  const [typesLoading, setTypesLoading] = useState(false)

  // Map search states
  const [mapSearchQuery, setMapSearchQuery] = useState('')
  const [mapSearchLoading, setMapSearchLoading] = useState(false)
  type MapSearchItem = { display_name: string; lat: string; lon: string }
  const [mapSearchResults, setMapSearchResults] = useState<MapSearchItem[]>([])
  const mapSearchDebounceRef = useRef<number | null>(null)

  // Map references
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const circleSourceId = 'circle-source'
  const circleLayerId = 'circle-layer'

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isValid }
  } = useForm<z.infer<typeof createLocationSchema>>({
    resolver: zodResolver(createLocationSchema),
    mode: 'onChange'
  })

  const watchedIcon = watch('icon')
  const watchedTypeId = watch('type_id')

  // Reset form when modal opens/closes or location changes
  useEffect(() => {
    if (isOpen) {
      const defaultValues = {
        name: location?.name || '',
        description: location?.description || '',
        city: location?.city || 'Lisboa',
        country: location?.country || 'Portugal',
        address: location?.address || '',
        latitude: location?.latitude || 38.7223,
        longitude: location?.longitude || -9.1393,
        radius: location?.radius || 300,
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
      setMapSearchQuery(defaultValues.name || '')
    }
  }, [isOpen, location, reset])

  // Load location types when modal opens or language changes
  useEffect(() => {
    const loadTypes = async () => {
      if (!isOpen) return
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
  }, [isOpen, language])

  const handleIconSelect = (icon: string) => {
    setValue('icon', icon)
  }

  const handleColorSelect = (color: string) => {
    setValue('color', color)
    setSelectedColor(color)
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

  // Initialize map when modal opens
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined' || !mapContainerRef.current) return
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
  }, [isOpen, setValue, watch])

  // Update circle radius when it changes
  const currentRadius = watch('radius')
  useEffect(() => {
    if (!mapInstanceRef.current || !isOpen) return
    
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
  }, [currentRadius, isOpen])

  // Debounced geocoding search
  useEffect(() => {
    if (!isOpen) return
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
  }, [mapSearchQuery, isOpen, language])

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
      setValue('latitude', parseFloat(lat.toFixed(4)))
      setValue('longitude', parseFloat(lng.toFixed(4)))
      setMapSearchResults([])
    }
  }

  const handleFormSubmit = async (data: z.infer<typeof createLocationSchema>) => {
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
      onClose()
    } catch (error) {
      console.error('Form submission error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="modal-overlay"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="modal-content">
          {/* Header */}
          <div className="card-header">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {location ? 'Editar Localização' : 'Criar Localização'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {location ? 'Atualizar detalhes da localização' : 'Adicionar uma nova localização ao sistema'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(handleFormSubmit)} className="card-content space-y-6">
            {/* Name */}
            <div>
              <label className="form-label">
                Nome *
              </label>
              <input
                type="text"
                {...register('name')}
                className={`form-input ${errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="Introduza o nome da localização"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="form-label">
                Descrição
              </label>
              <textarea
                {...register('description')}
                rows={3}
                className={`form-input resize-none ${errors.description ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="Introduza a descrição da localização (opcional)"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Icon Selection */}
            <div>
              <label className="form-label">
                Ícone
              </label>
              <div className="grid grid-cols-10 gap-2">
                {ICON_OPTIONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => handleIconSelect(icon)}
                    className={`w-10 h-10 text-2xl rounded-lg border-2 transition-all duration-200 hover:scale-110 ${
                      watchedIcon === icon
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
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
              <label className="form-label">
                Cor
              </label>
              <div className="grid grid-cols-10 gap-2">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleColorSelect(color)}
                    className={`w-10 h-10 rounded-lg border-2 transition-all duration-200 hover:scale-110 ${
                      selectedColor === color
                        ? 'border-gray-800 ring-2 ring-offset-2 ring-blue-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <input
                type="hidden"
                {...register('color')}
              />
              {errors.color && (
                <p className="mt-1 text-sm text-red-600">{errors.color.message}</p>
              )}
            </div>

            {/* Type */}
            <div>
              <label className="form-label">
                Tipo
              </label>
              <select
                className="form-select"
                value={watchedTypeId ?? ''}
                onChange={(e) => {
                  const value = e.target.value
                  setValue('type_id', value === '' ? null : value)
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

            {/* City and Country */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">
                  Cidade *
                </label>
                <input
                  type="text"
                  {...register('city')}
                  className={`form-input ${errors.city ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Introduza o nome da cidade"
                />
                {errors.city && (
                  <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
                )}
              </div>
              <div>
                <label className="form-label">
                  País *
                </label>
                <input
                  type="text"
                  {...register('country')}
                  className={`form-input ${errors.country ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Portugal"
                />
                {errors.country && (
                  <p className="mt-1 text-sm text-red-600">{errors.country.message}</p>
                )}
              </div>
            </div>

            {/* Address and Radius */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">
                  Morada
                </label>
                <input
                  type="text"
                  {...register('address')}
                  className={`form-input ${errors.address ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="Introduza a morada (opcional)"
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-600">{errors.address.message}</p>
                )}
              </div>

              <div>
                <label className="form-label">
                  Raio (metros) *
                </label>
                <input
                  type="number"
                  {...register('radius', { valueAsNumber: true })}
                  className={`form-input ${errors.radius ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="300"
                />
                {errors.radius && (
                  <p className="mt-1 text-sm text-red-600">{errors.radius.message}</p>
                )}
              </div>
            </div>

            {/* Map and Coordinates */}
            <div>
              <label className="form-label">
                Escolha a localização no mapa *
              </label>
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
                    className={`form-input ${errors.latitude ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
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
                    className={`form-input ${errors.longitude ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="-9.1393"
                  />
                  {errors.longitude && (
                    <p className="mt-1 text-sm text-red-600">{errors.longitude.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Status, Free and Language */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="form-label">
                  Estado
                </label>
                <select
                  {...register('is_active')}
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
                  {...register('is_free')}
                  className="form-select"
                >
                  <option value="true">Gratuito</option>
                  <option value="false">Pago</option>
                </select>
              </div>
              <div>
                <label className="form-label">Idioma</label>
                <div className="relative">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as 'pt' | 'en')}
                    className="form-select pr-8"
                  >
                    <option value="pt">Português</option>
                    <option value="en">English</option>
                  </select>
                  <Languages className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Preview */}
            <div className="bg-gray-50 rounded-lg p-4">
              <label className="block text-sm font-semibold text-gray-700 mb-3 text-sm text-gray-600 mb-2">Pré-visualização</label>
              <div className="flex items-center space-x-3">
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                  style={{ backgroundColor: selectedColor }}
                >
                  {watchedIcon}
                </div>
                <span className="font-medium text-gray-900">{watch('name') || 'Nome da Localização'}</span>
                <span className="text-gray-500 text-xs">({language.toUpperCase()})</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary"
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary"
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
      </div>
    </div>
  )
}
