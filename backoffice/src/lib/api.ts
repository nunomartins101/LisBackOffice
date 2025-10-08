import { supabase } from './supabase'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable')
}

if (!supabaseAnonKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable')
}
import type { 
  Category, 
  CreateCategoryRequest, 
  UpdateCategoryRequest,
  Location,
  CreateLocationRequest,
  UpdateLocationRequest,
  Story,
  CreateStoryRequest,
  UpdateStoryRequest,
  PaginatedResponse,
  User,
  Language,
  CreateLanguageRequest,
  UpdateLanguageRequest,
  LocationType,
  CreateLocationTypeRequest,
  UpdateLocationTypeRequest,
  Tag,
  CreateTagRequest,
  UpdateTagRequest,
  RouteEntity,
  CreateRouteRequest
} from '@/types'

// Dashboard stats interface
interface DashboardStats {
  stories: {
    total: number;
    published: number;
    draft: number;
    archived: number;
  };
  categories: {
    total: number;
    active: number;
  };
  locations: {
    total: number;
    active: number;
  };
  users: {
    total: number;
    roles: Record<string, number>;
    verified: number;
    unverified: number;
  };
}

// Helper function to get headers (without authentication)
// const getHeaders = () => {
//   return {
//     'Content-Type': 'application/json'
//   }
// }

// Categories API
// Use path-based Edge Functions URL: https://<ref>.supabase.co/functions/v1
const functionsBaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1`
  : ''

const getFunctionHeaders = async () => {
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  }

  try {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) {
      return { ...baseHeaders, Authorization: `Bearer ${token}` }
    }
  } catch {
    // ignore auth errors
  }

  // fallback to anon key as bearer if no user session is available
  return { ...baseHeaders, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}` }
}

const fetchFunction = async (path: string, init?: RequestInit) => {
  if (!functionsBaseUrl) {
    throw new Error('No function URL available')
  }

  const url = `${functionsBaseUrl}${path}`
  try {
    console.log('🔗 Calling function URL:', url)
    const res = await fetch(url, init)
    if (!res.ok) {
      const errBody: unknown = await res.json().catch(() => ({} as Record<string, unknown>))
      const body = errBody as { code?: unknown; message?: unknown; error?: unknown; hint?: unknown; details?: unknown }
      const code = body?.code ? ` code=${String(body.code)}` : ''
      const msg = (body?.message as string) || (body?.error as string) || `HTTP ${res.status}`
      const hint = body?.hint ? ` hint=${String(body.hint)}` : ''
      const detailsVal = body?.details
      const details = detailsVal !== undefined
        ? ` details=${typeof detailsVal === 'string' ? detailsVal : JSON.stringify(detailsVal)}`
        : ''
      throw new Error(`${msg}${code}${hint}${details}`)
    }
    return res
  } catch (e) {
    // Demote noisy warnings to debug to keep console clean for handled errors
    console.debug('Function call failed for URL:', url, e)
    throw e
  }
}

export const categoriesApi = {
  // Get all categories
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    is_active?: boolean;
    lang?: string;
  }): Promise<PaginatedResponse<Category>> {
    try {
      console.log('🚀 Categories API: Fetching categories (via function) with params:', params)

      const url = new URL('/categories', 'http://local-placeholder')
      if (params?.page) url.searchParams.set('page', String(params.page))
      if (params?.limit) url.searchParams.set('limit', String(params.limit))
      if (params?.search) url.searchParams.set('search', params.search)
      if (params?.lang) url.searchParams.set('lang', params.lang)
      if (params?.is_active !== undefined) url.searchParams.set('is_active', String(params.is_active))

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Categories API: Error fetching categories:', error)
      throw error
    }
  },

  // Get category by ID
  async getById(id: string, lang?: string): Promise<Category> {
    try {
      console.log('🚀 Categories API: Fetching category by ID (via function):', id, 'lang:', lang)
      const url = new URL(`/categories/${id}`, 'http://local-placeholder')
      if (lang) url.searchParams.set('lang', lang)
      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const data = await res.json()
      return data
    } catch (error) {
      console.error('🚀 Categories API: Error fetching category:', error)
      throw error
    }
  },

  // Create new category
  async create(data: CreateCategoryRequest): Promise<Category> {
    try {
      console.log('🚀 Categories API: Creating category (via function) with data:', data)
      const res = await fetchFunction(`/categories`, {
        method: 'POST',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      return await res.json()
    } catch (error) {
      console.error('🚀 Categories API: Error creating category:', error)
      throw error
    }
  },

  // Update category
  async update(id: string, data: UpdateCategoryRequest): Promise<Category> {
    try {
      console.log('🚀 Categories API: Updating category (via function):', id, 'with data:', data)
      const res = await fetchFunction(`/categories/${id}`, {
        method: 'PUT',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      return await res.json()
    } catch (error) {
      console.error('🚀 Categories API: Error updating category:', error)
      throw error
    }
  },

  // Delete category
  async delete(id: string): Promise<void> {
    try {
      console.log('🚀 Categories API: Deleting category (via function):', id)
      await fetchFunction(`/categories/${id}`, {
        method: 'DELETE',
        headers: await getFunctionHeaders()
      })
    } catch (error) {
      console.error('🚀 Categories API: Error deleting category:', error)
      throw error
    }
  },

  // Get category statistics
  async getStats(): Promise<{ total: number; active: number }> {
    try {
      console.log('🚀 Categories API: Fetching category statistics')
      
      const response = await fetch(`${supabaseUrl}/functions/v1/categories/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (error) {
      console.error('🚀 Categories API: Error fetching category statistics:', error)
      throw error
    }
  }
}

// Locations API
export const locationsApi = {
  // Get all locations
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    is_active?: boolean;
    lang?: string;
  }): Promise<PaginatedResponse<Location>> {
    try {
      console.log('🚀 Locations API: Fetching locations (via function) with params:', params)

      const url = new URL('/locations', 'http://local-placeholder')
      if (params?.page) url.searchParams.set('page', String(params.page))
      if (params?.limit) url.searchParams.set('limit', String(params.limit))
      if (params?.search) url.searchParams.set('search', params.search)
      if (params?.lang) url.searchParams.set('lang', params.lang)
      if (params?.is_active !== undefined) url.searchParams.set('is_active', String(params.is_active))

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Locations API: Error fetching locations:', error)
      throw error
    }
  },

  // Get location by ID
  async getById(id: string, lang?: string): Promise<Location> {
    try {
      console.log('🚀 Locations API: Fetching location by ID (via function):', id, 'lang:', lang)
      const url = new URL(`/locations/${id}`, 'http://local-placeholder')
      if (lang) url.searchParams.set('lang', lang)
      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const data = await res.json()
      return data
    } catch (error) {
      console.error('🚀 Locations API: Error fetching location:', error)
      throw error
    }
  },

  // Create new location
  async create(data: CreateLocationRequest): Promise<Location> {
    try {
      console.log('🚀 Locations API: Creating location (via function) with data:', data)
      const res = await fetchFunction(`/locations`, {
        method: 'POST',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      return await res.json()
    } catch (error) {
      console.error('🚀 Locations API: Error creating location:', error)
      throw error
    }
  },

  // Update location
  async update(id: string, data: UpdateLocationRequest): Promise<Location> {
    try {
      console.log('🚀 Locations API: Updating location (via function):', id, 'with data:', data)
      const res = await fetchFunction(`/locations/${id}`, {
        method: 'PUT',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      return await res.json()
    } catch (error) {
      console.error('🚀 Locations API: Error updating location:', error)
      throw error
    }
  },

  // Delete location
  async delete(id: string): Promise<void> {
    try {
      console.log('🚀 Locations API: Deleting location (via function):', id)
      await fetchFunction(`/locations/${id}`, {
        method: 'DELETE',
        headers: await getFunctionHeaders()
      })
    } catch (error) {
      console.error('🚀 Locations API: Error deleting location:', error)
      throw error
    }
  },

  // Get location statistics
  async getStats(): Promise<{ total: number; active: number }> {
    try {
      console.log('🚀 Locations API: Fetching location statistics')
      
      const response = await fetch(`${supabaseUrl}/functions/v1/locations/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (error) {
      console.error('🚀 Locations API: Error fetching location statistics:', error)
      throw error
    }
  }
}

// Stories API
export const storiesApi = {
  // Get all stories
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category_id?: string;
    location_id?: string;
    is_active?: boolean;
    is_free?: boolean;
    lang?: string;
  }): Promise<PaginatedResponse<Story>> {
    try {
      console.log('🚀 Stories API: Fetching stories with params:', params)
      
      const page = params?.page || 1
      const limit = params?.limit || 10
      const lang = params?.lang || 'pt'
      
      // Build query parameters
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        lang: lang
      })
      
      if (params?.search) {
        queryParams.append('search', params.search)
      }
      
      if (params?.category_id) {
        queryParams.append('category_id', params.category_id)
      }
      
      if (params?.location_id) {
        queryParams.append('location_id', params.location_id)
      }
      
      if (params?.is_active !== undefined) {
        queryParams.append('is_active', params.is_active.toString())
      }
      
      if (params?.is_free !== undefined) {
        queryParams.append('is_free', params.is_free.toString())
      }
      
      const response = await fetch(`${supabaseUrl}/functions/v1/stories?${queryParams.toString()}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      
      return {
        data: result.data || [],
        total: result.total || 0,
        page: result.page || page,
        limit: result.limit || limit,
        totalPages: result.totalPages || Math.ceil((result.total || 0) / limit)
      }
    } catch (error) {
      console.error('🚀 Stories API: Error fetching stories:', error)
      throw error
    }
  },

  // Get story by ID
  async getById(id: string, lang: string = 'pt'): Promise<Story> {
    try {
      console.log('🚀 Stories API: Fetching story by ID:', id)
      
      const response = await fetch(`${supabaseUrl}/functions/v1/stories/${id}?lang=${lang}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (error) {
      console.error('🚀 Stories API: Error fetching story:', error)
      throw error
    }
  },

  // Get nearby stories
  async getNearby(lat: number, lng: number, radius: number): Promise<Story[]> {
    try {
      console.log('🚀 Stories API: Fetching nearby stories for lat:', lat, 'lng:', lng, 'radius:', radius)
      
      const { data, error } = await supabase
        .from('stories')
        .select(`
          *,
          category:categories(name, color, icon),
          location:locations(name, latitude, longitude)
        `)
        .eq('is_published', true)
        .order('created_at', { ascending: false })
      
      if (error) {
        console.error('🚀 Stories API: Supabase error:', error)
        throw error
      }
      
      return data || []
    } catch (error) {
      console.error('🚀 Stories API: Error fetching nearby stories:', error)
      throw error
    }
  },

  // Create new story
  async create(data: CreateStoryRequest): Promise<Story> {
    try {
      console.log('🚀 Stories API: Creating story with data:', data)
      
      const response = await fetch(`${supabaseUrl}/functions/v1/stories`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('🚀 Stories API: HTTP error:', errorData)
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (error) {
      console.error('🚀 Stories API: Error creating story:', error)
      throw error
    }
  },

  // Update story
  async update(id: string, data: UpdateStoryRequest): Promise<Story> {
    try {
      console.log('🚀 Stories API: Updating story:', id, 'with data:', data)
      
      const response = await fetch(`${supabaseUrl}/functions/v1/stories/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('🚀 Stories API: HTTP error:', errorData)
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (error) {
      console.error('🚀 Stories API: Error updating story:', error)
      throw error
    }
  },

  // Delete story
  async delete(id: string): Promise<void> {
    try {
      console.log('🚀 Stories API: Deleting story:', id)
      
      const response = await fetch(`${supabaseUrl}/functions/v1/stories/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('🚀 Stories API: HTTP error:', errorData)
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }
    } catch (error) {
      console.error('🚀 Stories API: Error deleting story:', error)
      throw error
    }
  },

  // Get story statistics
  async getStats(): Promise<{
    total: number;
    published: number;
    draft: number;
    archived: number;
  }> {
    try {
      console.log('🚀 Stories API: Fetching story statistics')
      

      const response = await fetch(`${supabaseUrl}/functions/v1/stories/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result
    } catch (error) {
      console.error('🚀 Stories API: Error fetching story statistics:', error)
      throw error
    }
  }
}

// Users API (simplified without authentication)
export const usersApi = {
  // Get all users
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    is_verified?: boolean;
    created_after?: string;
    created_before?: string;
  }): Promise<PaginatedResponse<User>> {
    try {
      console.log('🚀 Users API: Fetching users (via function) with params:', params)

      const url = new URL('/users', 'http://local-placeholder')
      if (params?.page) url.searchParams.set('page', String(params.page))
      if (params?.limit) url.searchParams.set('limit', String(params.limit))
      if (params?.search) url.searchParams.set('search', params.search)
      if (params?.role) url.searchParams.set('role', params.role)
      if (params?.is_verified !== undefined) url.searchParams.set('is_verified', String(params.is_verified))
      if (params?.created_after) url.searchParams.set('created_after', params.created_after)
      if (params?.created_before) url.searchParams.set('created_before', params.created_before)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Users API: Error fetching users:', error)
      throw error
    }
  },

  // Get user statistics
  async getStats(): Promise<{
    total: number;
    roles: Record<string, number>;
    verified: number;
    unverified: number;
  }> {
    try {
      console.log('🚀 Users API: Fetching user statistics (via function)')
      const res = await fetchFunction('/users/stats', { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Users API: Error fetching statistics:', error)
      throw error
    }
  },

  async updateRole(userId: string, role: 'user' | 'moderator' | 'admin'): Promise<{ success: boolean }> {
    try {
      console.log('🚀 Users API: Updating user role via function:', userId, role)

      const res = await fetchFunction(`/users/${userId}/role`, {
        method: 'PUT',
        headers: await getFunctionHeaders(),
        body: JSON.stringify({ role })
      })

      const data = await res.json().catch(() => ({ success: true }))
      return data || { success: true }
    } catch (error) {
      console.error('🚀 Users API: Error updating user role:', error)
      throw error
    }
  }
}

// Dashboard API
export const dashboardApi = {
  async getStats(): Promise<DashboardStats> {
    try {
      console.log('🚀 Dashboard API: Fetching dashboard statistics from edge function')
      
      const response = await fetch(`${supabaseUrl}/functions/v1/dashboard/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      // Transform the new data structure to match the expected DashboardStats interface
      return {
        stories: {
          total: data.stories?.total || 0,
          published: data.stories?.active || 0,
          draft: data.stories?.inactive || 0,
          archived: 0 // Not tracked in new structure
        },
        categories: {
          total: data.categories?.total || 0,
          active: data.categories?.active || 0
        },
        locations: {
          total: data.locations?.total || 0,
          active: data.locations?.active || 0
        },
        users: {
          total: data.users?.total || 0,
          roles: data.users?.roles || {},
          verified: data.users?.verified || 0,
          unverified: data.users?.unverified || 0
        }
      }
    } catch (error) {
      console.error('🚀 Dashboard API: Error fetching dashboard statistics:', error)
      throw error
    }
  },

  async getRecentActivity(limit: number = 10): Promise<Array<{
    id: string
    type: 'story' | 'category' | 'location'
    title: string
    action: string
    timestamp: string
  }>> {
    try {
      console.log('🚀 Dashboard API: Fetching recent activity from edge function')

      const response = await fetch(`${supabaseUrl}/functions/v1/dashboard/recent-activity?limit=${limit}&lang=pt`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data || []
    } catch (error) {
      console.error('🚀 Dashboard API: Error fetching recent activity:', error)
      // Return empty list to avoid crashing the dashboard
      return []
    }
  },

  // New method to get comprehensive dashboard data
  async getComprehensiveStats(): Promise<unknown> {
    try {
      console.log('🚀 Dashboard API: Fetching comprehensive statistics')
      
      const response = await fetch(`${supabaseUrl}/functions/v1/dashboard/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('🚀 Dashboard API: Error fetching comprehensive statistics:', error)
      throw error
    }
  },

  // New method to get quick overview
  async getOverview(): Promise<unknown> {
    try {
      console.log('🚀 Dashboard API: Fetching overview data')
      
      const response = await fetch(`${supabaseUrl}/functions/v1/dashboard/overview`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('🚀 Dashboard API: Error fetching overview:', error)
      throw error
    }
  }
}

// Languages API
export const languagesApi = {
  // Get all languages
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    lang?: string;
  }): Promise<PaginatedResponse<Language>> {
    try {
      console.log('🚀 Languages API: Fetching languages (via function) with params:', params)

      const url = new URL('/languages', 'http://local-placeholder')
      if (params?.page) url.searchParams.set('page', String(params.page))
      if (params?.limit) url.searchParams.set('limit', String(params.limit))
      if (params?.search) url.searchParams.set('search', params.search)
      if (params?.lang) url.searchParams.set('lang', params.lang)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Languages API: Error fetching languages:', error)
      throw error
    }
  },

  // Get language by ID
  async getById(id: string, lang?: string): Promise<Language> {
    try {
      console.log('🚀 Languages API: Fetching language by ID:', id, 'lang:', lang)

      const url = new URL(`/languages/${id}`, 'http://local-placeholder')
      if (lang) url.searchParams.set('lang', lang)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Languages API: Error fetching language by ID:', error)
      throw error
    }
  },

  // Create language
  async create(data: CreateLanguageRequest): Promise<Language> {
    try {
      console.log('🚀 Languages API: Creating language:', data)

      const res = await fetchFunction('/languages', {
        method: 'POST',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Languages API: Error creating language:', error)
      throw error
    }
  },

  // Update language
  async update(id: string, data: UpdateLanguageRequest): Promise<Language> {
    try {
      console.log('🚀 Languages API: Updating language:', id, data)

      const res = await fetchFunction(`/languages/${id}`, {
        method: 'PUT',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Languages API: Error updating language:', error)
      throw error
    }
  },

  // Delete language
  async delete(id: string): Promise<void> {
    try {
      await fetchFunction(`/languages/${id}`, {
        method: 'DELETE',
        headers: await getFunctionHeaders()
      })
    } catch (error) {
      // This error is handled by caller to show user-friendly alert; keep console clean
      throw error
    }
  }
}

// Location Types API
export const locationTypesApi = {
  // Get all location types
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    lang?: string;
  }): Promise<PaginatedResponse<LocationType>> {
    try {
      console.log('🚀 Location Types API: Fetching location types (via function) with params:', params)

      const url = new URL('/location_types', 'http://local-placeholder')
      if (params?.page) url.searchParams.set('page', String(params.page))
      if (params?.limit) url.searchParams.set('limit', String(params.limit))
      if (params?.search) url.searchParams.set('search', params.search)
      if (params?.lang) url.searchParams.set('lang', params.lang)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Location Types API: Error fetching location types:', error)
      throw error
    }
  },

  // Get location type by ID
  async getById(id: string, lang?: string): Promise<LocationType> {
    try {
      console.log('🚀 Location Types API: Fetching location type by ID:', id, 'lang:', lang)

      const url = new URL(`/location_types/${id}`, 'http://local-placeholder')
      if (lang) url.searchParams.set('lang', lang)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Location Types API: Error fetching location type by ID:', error)
      throw error
    }
  },

  // Create location type
  async create(data: CreateLocationTypeRequest): Promise<LocationType> {
    try {
      console.log('🚀 Location Types API: Creating location type:', data)

      const res = await fetchFunction('/location_types', {
        method: 'POST',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Location Types API: Error creating location type:', error)
      throw error
    }
  },

  // Update location type
  async update(id: string, data: UpdateLocationTypeRequest): Promise<LocationType> {
    try {
      console.log('🚀 Location Types API: Updating location type:', id, data)

      const res = await fetchFunction(`/location_types/${id}`, {
        method: 'PUT',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Location Types API: Error updating location type:', error)
      throw error
    }
  },

  // Delete location type
  async delete(id: string): Promise<void> {
    try {
      console.log('🚀 Location Types API: Deleting location type:', id)

      await fetchFunction(`/location_types/${id}`, {
        method: 'DELETE',
        headers: await getFunctionHeaders()
      })
    } catch (error) {
      console.error('🚀 Location Types API: Error deleting location type:', error)
      throw error
    }
  }
}

// Tags API
export const tagsApi = {
  // Get all tags
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    lang?: string;
  }): Promise<PaginatedResponse<Tag>> {
    try {
      console.log('🚀 Tags API: Fetching tags (via function) with params:', params)

      const url = new URL('/tags', 'http://local-placeholder')
      if (params?.page) url.searchParams.set('page', String(params.page))
      if (params?.limit) url.searchParams.set('limit', String(params.limit))
      if (params?.search) url.searchParams.set('search', params.search)
      if (params?.lang) url.searchParams.set('lang', params.lang)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Tags API: Error fetching tags:', error)
      throw error
    }
  },

  // Get tag by ID
  async getById(id: string, lang?: string): Promise<Tag> {
    try {
      console.log('🚀 Tags API: Fetching tag by ID:', id, 'lang:', lang)

      const url = new URL(`/tags/${id}`, 'http://local-placeholder')
      if (lang) url.searchParams.set('lang', lang)

      const res = await fetchFunction(url.pathname + url.search, { headers: await getFunctionHeaders() })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Tags API: Error fetching tag by ID:', error)
      throw error
    }
  },

  // Create tag
  async create(data: CreateTagRequest): Promise<Tag> {
    try {
      console.log('🚀 Tags API: Creating tag:', data)

      const res = await fetchFunction('/tags', {
        method: 'POST',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Tags API: Error creating tag:', error)
      throw error
    }
  },

  // Update tag
  async update(id: string, data: UpdateTagRequest): Promise<Tag> {
    try {
      console.log('🚀 Tags API: Updating tag:', id, data)

      const res = await fetchFunction(`/tags/${id}`, {
        method: 'PUT',
        headers: await getFunctionHeaders(),
        body: JSON.stringify(data)
      })
      const payload = await res.json()
      return payload
    } catch (error) {
      console.error('🚀 Tags API: Error updating tag:', error)
      throw error
    }
  },

  // Delete tag
  async delete(id: string): Promise<void> {
    try {
      await fetchFunction(`/tags/${id}`, {
        method: 'DELETE',
        headers: await getFunctionHeaders()
      })
    } catch (error) {
      // Handled by UI; avoid noisy console errors
      throw error
    }
  }
}

// Routes API
export const routesApi = {
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    is_active?: boolean;
    lang?: string;
  }): Promise<PaginatedResponse<RouteEntity>> {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.set('page', String(params.page))
    if (params?.limit) searchParams.set('limit', String(params.limit))
    if (params?.search) searchParams.set('search', params.search)
    if (params?.is_active !== undefined) searchParams.set('is_active', String(params.is_active))
    searchParams.set('lang', params?.lang || 'pt')

    const res = await fetchFunction(`/routes?${searchParams.toString()}`, {
      method: 'GET',
      headers: await getFunctionHeaders()
    })
    const payload = await res.json()
    return payload
  },

  async getById(id: string, lang?: string): Promise<RouteEntity & { points?: Array<{ story_id: string; sequence_order: number }> }> {
    const searchParams = new URLSearchParams()
    searchParams.set('lang', lang || 'pt')
    
    const res = await fetchFunction(`/routes/${id}?${searchParams.toString()}`, {
      method: 'GET',
      headers: await getFunctionHeaders()
    })
    const payload = await res.json()
    return payload
  },

  async create(data: CreateRouteRequest): Promise<RouteEntity> {
    const res = await fetchFunction('/routes', {
      method: 'POST',
      headers: await getFunctionHeaders(),
      body: JSON.stringify(data)
    })
    const payload = await res.json()
    return payload
  },

  async update(id: string, data: Partial<CreateRouteRequest> & { lang?: string }): Promise<RouteEntity> {
    const res = await fetchFunction(`/routes/${id}`, {
      method: 'PUT',
      headers: await getFunctionHeaders(),
      body: JSON.stringify(data)
    })
    const payload = await res.json()
    return payload
  },

  async delete(id: string): Promise<void> {
    await fetchFunction(`/routes/${id}`, {
      method: 'DELETE',
      headers: await getFunctionHeaders()
    })
  }
}