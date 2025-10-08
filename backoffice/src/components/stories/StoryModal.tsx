'use client'

import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, BookOpen, Languages, Navigation, Save, Loader2 } from 'lucide-react'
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

interface StoryModalProps {
  isOpen: boolean
  onClose: () => void
  story?: Story | null
  onSubmit: (data: CreateStoryRequest | UpdateStoryRequest) => Promise<void>
}

export function StoryModal({ isOpen, onClose, story, onSubmit }: StoryModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [language, setLanguage] = useState<'pt' | 'en'>('pt')
  const [errors] = useState<Record<string, string>>({})

  // Form data for new structure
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
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const circleSourceId = 'story-circle-source'
  const circleLayerId = 'story-circle-layer'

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

  // Portal dropdown component
  // Note: PortalDropdown is currently unused; keeping for future inline dropdowns
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const PortalDropdown = ({ anchorRef, children }: { anchorRef: React.RefObject<HTMLDivElement | null>, children: React.ReactNode }) => {
    const [rect, setRect] = useState<DOMRect | null>(null)
    useEffect(() => {
      const update = () => {
        if (anchorRef.current) setRect(anchorRef.current.getBoundingClientRect())
      }
      update()
      window.addEventListener('resize', update)
      window.addEventListener('scroll', update, { passive: true })
      return () => {
        window.removeEventListener('resize', update)
        window.removeEventListener('scroll', update)
      }
    }, [anchorRef])
    if (!rect) return null
    return createPortal(
      <div style={{ position: 'fixed', top: rect.bottom + 4, left: rect.left, width: rect.width, zIndex: 10000 }}>
        {children}
      </div>,
      document.body
    )
  }

  // Reset form when modal opens/closes or story changes
  useEffect(() => {
    if (isOpen) {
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
      // Don't reset selected items here - they will be loaded by the relationships effect
      setSelectedCategories([])
      setSelectedLocations([])
      setSelectedTags([])
    }
  }, [isOpen, story])

  // Load relationships when editing
  useEffect(() => {
    if (!isOpen || !story) return
    
    const loadRelationships = async () => {
      try {
        console.log('🚀 StoryModal: Loading relationships for story:', story);
        console.log('🚀 StoryModal: Story category_ids:', story.category_ids);
        console.log('🚀 StoryModal: Story location_ids:', story.location_ids);
        console.log('🚀 StoryModal: Story tag_ids:', story.tag_ids);
        
        // Load categories if we have category_ids
        if (story.category_ids && story.category_ids.length > 0) {
          console.log('🚀 StoryModal: Loading categories with IDs:', story.category_ids);
          try {
            const categoriesRes = await categoriesApi.getAll({ 
              limit: 100, 
              lang: language 
            });
            console.log('🚀 StoryModal: All available categories:', categoriesRes.data);
            const matchingCategories = categoriesRes.data.filter(cat => 
              story.category_ids!.includes(cat.id)
            );
            console.log('🚀 StoryModal: Matching categories found:', matchingCategories);
            setSelectedCategories(matchingCategories);
            console.log('🚀 StoryModal: Set selectedCategories to:', matchingCategories);
          } catch (error) {
            console.error('Error loading categories:', error);
          }
        } else {
          console.log('🚀 StoryModal: No category_ids found, clearing selectedCategories');
          setSelectedCategories([]);
        }
        
        // Load locations if we have location_ids
        if (story.location_ids && story.location_ids.length > 0) {
          console.log('🚀 StoryModal: Loading locations with IDs:', story.location_ids);
          try {
            const locationsRes = await locationsApi.getAll({ 
              limit: 100, 
              lang: language 
            });
            console.log('🚀 StoryModal: All available locations:', locationsRes.data);
            const matchingLocations = locationsRes.data.filter(loc => 
              story.location_ids!.includes(loc.id)
            );
            console.log('🚀 StoryModal: Matching locations found:', matchingLocations);
            setSelectedLocations(matchingLocations);
            console.log('🚀 StoryModal: Set selectedLocations to:', matchingLocations);
          } catch (error) {
            console.error('Error loading locations:', error);
          }
        } else {
          console.log('🚀 StoryModal: No location_ids found, clearing selectedLocations');
          setSelectedLocations([]);
        }
        
        // Load tags if we have tag_ids
        if (story.tag_ids && story.tag_ids.length > 0) {
          console.log('🚀 StoryModal: Loading tags with IDs:', story.tag_ids);
          try {
            const tagsRes = await tagsApi.getAll({ 
              limit: 100, 
              lang: language 
            });
            console.log('🚀 StoryModal: All available tags:', tagsRes.data);
            const matchingTags = tagsRes.data.filter(tag => 
              story.tag_ids!.includes(tag.id)
            );
            console.log('🚀 StoryModal: Matching tags found:', matchingTags);
            setSelectedTags(matchingTags);
            console.log('🚀 StoryModal: Set selectedTags to:', matchingTags);
          } catch (error) {
            console.error('Error loading tags:', error);
          }
        } else {
          console.log('🚀 StoryModal: No tag_ids found, clearing selectedTags');
          setSelectedTags([]);
        }
      } catch (error) {
        console.error('Error loading relationships:', error)
      }
    }
    
    loadRelationships()
  }, [isOpen, story, language])

  // Load initial categories when modal opens
  useEffect(() => {
    const loadInitialCategories = async () => {
      if (!isOpen) {
        setCategoryOptions([])
        return
      }
      
      setCategoryLoading(true)
      try {
        console.log('🚀 StoryModal: Loading initial categories with params:', { 
          search: '', 
          limit: 50, 
          lang: language 
        })
        const res = await categoriesApi.getAll({ 
          search: '', 
          limit: 50, 
          lang: language 
        })
        console.log('🚀 StoryModal: Initial categories API response:', res)
        setCategoryOptions(res.data || [])
        console.log('🚀 StoryModal: Set initial categoryOptions to:', res.data || [])
      } catch (error) {
        console.error('Error loading initial categories:', error)
        setCategoryOptions([])
      } finally {
        setCategoryLoading(false)
      }
    }

    if (isOpen) {
      loadInitialCategories()
    }
  }, [isOpen, language])

  // Load categories for combobox search
  useEffect(() => {
    const loadCategories = async () => {
      if (!isOpen || !categoryQuery) {
        return
      }
      
      setCategoryLoading(true)
      try {
        console.log('🚀 StoryModal: Loading categories with search:', categoryQuery)
        const res = await categoriesApi.getAll({ 
          search: categoryQuery, 
          limit: 50, 
          lang: language 
        })
        console.log('🚀 StoryModal: Search categories API response:', res)
        setCategoryOptions(res.data || [])
        console.log('🚀 StoryModal: Set search categoryOptions to:', res.data || [])
      } catch (error) {
        console.error('Error loading categories with search:', error)
        setCategoryOptions([])
      } finally {
        setCategoryLoading(false)
      }
    }

    const timer = setTimeout(loadCategories, 250)
    return () => clearTimeout(timer)
  }, [categoryQuery, isOpen, language])

  // Load initial locations when modal opens
  useEffect(() => {
    const loadInitialLocations = async () => {
      if (!isOpen) {
        setLocationOptions([])
        return
      }
      
      setLocationLoading(true)
      try {
        console.log('🚀 StoryModal: Loading initial locations with params:', { 
          search: '', 
          limit: 50, 
          lang: language 
        })
        const res = await locationsApi.getAll({ 
          search: '', 
          limit: 50, 
          lang: language 
        })
        console.log('🚀 StoryModal: Initial locations API response:', res)
        setLocationOptions(res.data || [])
        console.log('🚀 StoryModal: Set initial locationOptions to:', res.data || [])
      } catch (error) {
        console.error('Error loading initial locations:', error)
        setLocationOptions([])
      } finally {
        setLocationLoading(false)
      }
    }

    if (isOpen) {
      loadInitialLocations()
    }
  }, [isOpen, language])

  // Load locations for combobox search
  useEffect(() => {
    const loadLocations = async () => {
      if (!isOpen || !locationQuery) {
        return
      }
      
      setLocationLoading(true)
      try {
        console.log('🚀 StoryModal: Loading locations with search:', locationQuery)
        const res = await locationsApi.getAll({ 
          search: locationQuery, 
          limit: 50, 
          lang: language 
        })
        console.log('🚀 StoryModal: Search locations API response:', res)
        setLocationOptions(res.data || [])
        console.log('🚀 StoryModal: Set search locationOptions to:', res.data || [])
      } catch (error) {
        console.error('Error loading locations with search:', error)
        setLocationOptions([])
      } finally {
        setLocationLoading(false)
      }
    }

    const timer = setTimeout(loadLocations, 250)
    return () => clearTimeout(timer)
  }, [locationQuery, isOpen, language])

  // Load initial tags when modal opens
  useEffect(() => {
    const loadInitialTags = async () => {
      if (!isOpen) {
        setTagOptions([])
        return
      }
      
      setTagLoading(true)
      try {
        console.log('🚀 StoryModal: Loading initial tags with params:', { 
          search: '', 
          limit: 50, 
          lang: language 
        })
        const res = await tagsApi.getAll({ 
          search: '', 
          limit: 50, 
          lang: language 
        })
        console.log('🚀 StoryModal: Initial tags API response:', res)
        setTagOptions(res.data || [])
        console.log('🚀 StoryModal: Set initial tagOptions to:', res.data || [])
      } catch (error) {
        console.error('Error loading initial tags:', error)
        setTagOptions([])
      } finally {
        setTagLoading(false)
      }
    }

    if (isOpen) {
      loadInitialTags()
    }
  }, [isOpen, language])

  // Load tags for combobox search
  useEffect(() => {
    const loadTags = async () => {
      if (!isOpen || !tagQuery) {
        return
      }
      
      setTagLoading(true)
      try {
        console.log('🚀 StoryModal: Loading tags with search:', tagQuery)
        const res = await tagsApi.getAll({ 
          search: tagQuery, 
          limit: 50, 
          lang: language 
        })
        console.log('🚀 StoryModal: Search tags API response:', res)
        setTagOptions(res.data || [])
        console.log('🚀 StoryModal: Set search tagOptions to:', res.data || [])
      } catch (error) {
        console.error('Error loading tags with search:', error)
        setTagOptions([])
      } finally {
        setTagLoading(false)
      }
    }

    const timer = setTimeout(loadTags, 250)
    return () => clearTimeout(timer)
  }, [tagQuery, isOpen, language])

  // Initialize map when modal opens
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined' || !mapContainerRef.current) return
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
  }, [isOpen, formData.latitude, formData.longitude])

  // Update circle radius when it changes
  useEffect(() => {
    if (!mapInstanceRef.current || !isOpen) return
    
    const map = mapInstanceRef.current
    if (map.getLayer(circleLayerId)) {
      map.setPaintProperty(circleLayerId, 'circle-radius', {
        stops: [
          [0, 0],
          [20, (formData.radius || 100) / 0.075]
        ],
        base: 2
      })
    }
  }, [formData.radius, isOpen])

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
      setFormData(prev => ({ ...prev, latitude: parseFloat(lat.toFixed(4)), longitude: parseFloat(lng.toFixed(4)) }))
      setMapSearchResults([])
    }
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
      
      console.log('🚀 StoryModal: Selected categories:', selectedCategories);
      console.log('🚀 StoryModal: Selected locations:', selectedLocations);
      console.log('🚀 StoryModal: Selected tags:', selectedTags);
      console.log('🚀 StoryModal: Normalized data:', normalized);
      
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
        <div className="modal-content max-w-6xl w-full mx-4">
        {/* Header */}
          <div className="card-header">
            <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {story ? 'Edit Story' : 'Create Story'}
                  </h3>
              <p className="text-sm text-gray-500">
                    {story ? 'Update story details' : 'Add a new historical story'}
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
          <form onSubmit={handleFormSubmit} className="card-content">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column - Basic Information */}
              <div className="space-y-6">
                {/* Language Selection */}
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
                    className={`form-input ${errors.title ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="Introduza o título da história"
                  />
                  {errors.title && (
                    <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                  )}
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
                    className={`form-input resize-none ${errors.description ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="Introduza a descrição da história (opcional)"
                  />
                  {errors.description && (
                    <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                  )}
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
                {/* Content */}
                <div>
                  <TextUploadField
                    label="Conteúdo da História"
                    value={formData.content || ''}
                    onChange={(contentUrl) => setFormData(prev => ({ ...prev, content: contentUrl }))}
                    required={false}
                  />
                </div>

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
            <div className="mt-8 pt-6 border-t border-gray-200">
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
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Location & Map</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Map */}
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
                  <div ref={mapContainerRef} className="w-full h-80 rounded-lg border border-gray-200 overflow-hidden mb-4" />
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                    <div>
                      Lat: <span className="font-medium">{formData.latitude?.toFixed(4) || '—'}</span> · Lng: <span className="font-medium">{formData.longitude?.toFixed(4) || '—'}</span>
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
                          setFormData(prev => ({ 
                            ...prev, 
                            latitude: parseFloat(latitude.toFixed(4)), 
                            longitude: parseFloat(longitude.toFixed(4)) 
                          }))
                        })
                      }}
                    >
                      <Navigation className="h-4 w-4" />
                      Usar a minha localização
                    </button>
                  </div>
                </div>

                {/* Coordinates and Radius */}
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
                  
                  <div>
                    <label className="form-label">
                      Raio (metros) *
                    </label>
                    <input
                      type="number"
                      value={formData.radius || 100}
                      onChange={(e) => setFormData(prev => ({ ...prev, radius: parseInt(e.target.value) || 100 }))}
                      className="form-input"
                      placeholder="100"
                    />
                  </div>
                </div>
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
        </div>
      </div>
    </div>
  )
}