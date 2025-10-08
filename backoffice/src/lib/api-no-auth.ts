import { supabase } from './supabase'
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
  User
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
export const categoriesApi = {
  // Get all categories
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    is_active?: boolean;
  }): Promise<PaginatedResponse<Category>> {
    try {
      console.log('🚀 Categories API: Fetching categories with params:', params)
      
      const page = params?.page || 1
      const limit = params?.limit || 10
      const offset = (page - 1) * limit
      
      let query = supabase
        .from('categories')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
      
      if (params?.search) {
        query = query.or(`name.ilike.%${params.search}%,description.ilike.%${params.search}%`)
      }
      
      if (params?.is_active !== undefined) {
        query = query.eq('is_active', params.is_active)
      }
      
      const { data, error, count } = await query
      
      if (error) {
        console.error('🚀 Categories API: Supabase error:', error)
        throw error
      }
      
      const totalPages = Math.ceil((count || 0) / limit)
      
      return {
        data: data || [],
        total: count || 0,
        page,
        limit,
        totalPages
      }
    } catch (error) {
      console.error('🚀 Categories API: Error fetching categories:', error)
      throw error
    }
  },

  // Get category by ID
  async getById(id: string): Promise<Category> {
    try {
      console.log('🚀 Categories API: Fetching category by ID:', id)
      
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('id', id)
        .single()
      
      if (error) {
        console.error('🚀 Categories API: Supabase error:', error)
        throw error
      }
      
      return data
    } catch (error) {
      console.error('🚀 Categories API: Error fetching category:', error)
      throw error
    }
  },

  // Create new category
  async create(data: CreateCategoryRequest): Promise<Category> {
    try {
      console.log('🚀 Categories API: Creating category with data:', data)
      
      const { data: result, error } = await supabase
        .from('categories')
        .insert([{
          name: data.name,
          description: data.description || '',
          color: data.color || '#3B82F6',
          icon: data.icon || 'tag',
          is_active: data.is_active !== undefined ? data.is_active : true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single()
      
      if (error) {
        console.error('🚀 Categories API: Supabase error:', error)
        throw error
      }
      
      return result
    } catch (error) {
      console.error('🚀 Categories API: Error creating category:', error)
      throw error
    }
  },

  // Update category
  async update(id: string, data: UpdateCategoryRequest): Promise<Category> {
    try {
      console.log('🚀 Categories API: Updating category:', id, 'with data:', data)
      
      const { data: result, error } = await supabase
        .from('categories')
        .update({
          ...data,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single()
      
      if (error) {
        console.error('🚀 Categories API: Supabase error:', error)
        throw error
      }
      
      return result
    } catch (error) {
      console.error('🚀 Categories API: Error updating category:', error)
      throw error
    }
  },

  // Delete category
  async delete(id: string): Promise<void> {
    try {
      console.log('🚀 Categories API: Deleting category:', id)
      
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)
      
      if (error) {
        console.error('🚀 Categories API: Supabase error:', error)
        throw error
      }
    } catch (error) {
      console.error('🚀 Categories API: Error deleting category:', error)
      throw error
    }
  },

  // Get category statistics
  async getStats(): Promise<{ total: number; active: number }> {
    try {
      console.log('🚀 Categories API: Fetching category statistics')
      
      const { count: total, error: totalError } = await supabase
        .from('categories')
        .select('*', { count: 'exact', head: true })
      
      if (totalError) {
        console.error('🚀 Categories API: Error fetching total count:', totalError)
        throw totalError
      }
      
      const { count: active, error: activeError } = await supabase
        .from('categories')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
      
      if (activeError) {
        console.error('🚀 Categories API: Error fetching active count:', activeError)
        throw activeError
      }
      
      return {
        total: total || 0,
        active: active || 0
      }
    } catch (error) {
      console.error('🚀 Categories API: Error fetching statistics:', error)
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
  }): Promise<PaginatedResponse<Location>> {
    try {
      console.log('🚀 Locations API: Fetching locations with params:', params)
      
      const page = params?.page || 1
      const limit = params?.limit || 10
      const offset = (page - 1) * limit
      
      let query = supabase
        .from('locations')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
      
      if (params?.search) {
        query = query.or(`name.ilike.%${params.search}%,description.ilike.%${params.search}%`)
      }
      
      if (params?.is_active !== undefined) {
        query = query.eq('is_active', params.is_active)
      }
      
      const { data, error, count } = await query
      
      if (error) {
        console.error('🚀 Locations API: Supabase error:', error)
        throw error
      }
      
      const totalPages = Math.ceil((count || 0) / limit)
      
      return {
        data: data || [],
        total: count || 0,
        page,
        limit,
        totalPages
      }
    } catch (error) {
      console.error('🚀 Locations API: Error fetching locations:', error)
      throw error
    }
  },

  // Get location by ID
  async getById(id: string): Promise<Location> {
    try {
      console.log('🚀 Locations API: Fetching location by ID:', id)
      
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .eq('id', id)
        .single()
      
      if (error) {
        console.error('🚀 Locations API: Supabase error:', error)
        throw error
      }
      
      return data
    } catch (error) {
      console.error('🚀 Locations API: Error fetching location:', error)
      throw error
    }
  },

  // Create new location
  async create(data: CreateLocationRequest): Promise<Location> {
    try {
      console.log('🚀 Locations API: Creating location with data:', data)
      
      const { data: result, error } = await supabase
        .from('locations')
        .insert([{
          name: data.name,
          description: data.description || '',
          latitude: data.latitude,
          longitude: data.longitude,
          address: data.address || '',
          city: data.city || '',
          country: data.country || '',
          is_active: data.is_active !== undefined ? data.is_active : true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single()
      
      if (error) {
        console.error('🚀 Locations API: Supabase error:', error)
        throw error
      }
      
      return result
    } catch (error) {
      console.error('🚀 Locations API: Error creating location:', error)
      throw error
    }
  },

  // Update location
  async update(id: string, data: UpdateLocationRequest): Promise<Location> {
    try {
      console.log('🚀 Locations API: Updating location:', id, 'with data:', data)
      
      const { data: result, error } = await supabase
        .from('locations')
        .update({
          ...data,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single()
      
      if (error) {
        console.error('🚀 Locations API: Supabase error:', error)
        throw error
      }
      
      return result
    } catch (error) {
      console.error('🚀 Locations API: Error updating location:', error)
      throw error
    }
  },

  // Delete location
  async delete(id: string): Promise<void> {
    try {
      console.log('🚀 Locations API: Deleting location:', id)
      
      const { error } = await supabase
        .from('locations')
        .delete()
        .eq('id', id)
      
      if (error) {
        console.error('🚀 Locations API: Supabase error:', error)
        throw error
      }
    } catch (error) {
      console.error('🚀 Locations API: Error deleting location:', error)
      throw error
    }
  },

  // Get location statistics
  async getStats(): Promise<{ total: number; active: number }> {
    try {
      console.log('🚀 Locations API: Fetching location statistics')
      
      const { count: total, error: totalError } = await supabase
        .from('locations')
        .select('*', { count: 'exact', head: true })
      
      if (totalError) {
        console.error('🚀 Locations API: Error fetching total count:', totalError)
        throw totalError
      }
      
      const { count: active, error: activeError } = await supabase
        .from('locations')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
      
      if (activeError) {
        console.error('🚀 Locations API: Error fetching active count:', activeError)
        throw activeError
      }
      
      return {
        total: total || 0,
        active: active || 0
      }
    } catch (error) {
      console.error('🚀 Locations API: Error fetching statistics:', error)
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
    status?: string;
    is_published?: boolean;
    era?: string;
    language?: string;
  }): Promise<PaginatedResponse<Story>> {
    try {
      console.log('🚀 Stories API: Fetching stories with params:', params)
      
      const page = params?.page || 1
      const limit = params?.limit || 10
      const offset = (page - 1) * limit
      
      let query = supabase
        .from('stories')
        .select(`
          *,
          category:categories(name, color, icon),
          location:locations(name, latitude, longitude)
        `, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
      
      if (params?.search) {
        query = query.or(`title.ilike.%${params.search}%,description.ilike.%${params.search}%,content.ilike.%${params.search}%`)
      }
      
      if (params?.category_id) {
        query = query.eq('category_id', params.category_id)
      }
      
      if (params?.location_id) {
        query = query.eq('location_id', params.location_id)
      }
      
      if (params?.status) {
        query = query.eq('status', params.status)
      }
      
      if (params?.is_published !== undefined) {
        query = query.eq('is_published', params.is_published)
      }
      
      if (params?.era) {
        query = query.eq('era', params.era)
      }
      
      if (params?.language) {
        query = query.eq('language', params.language)
      }
      
      const { data, error, count } = await query
      
      if (error) {
        console.error('🚀 Stories API: Supabase error:', error)
        throw error
      }
      
      const totalPages = Math.ceil((count || 0) / limit)
      
      return {
        data: data || [],
        total: count || 0,
        page,
        limit,
        totalPages
      }
    } catch (error) {
      console.error('🚀 Stories API: Error fetching stories:', error)
      throw error
    }
  },

  // Get story by ID
  async getById(id: string): Promise<Story> {
    try {
      console.log('🚀 Stories API: Fetching story by ID:', id)
      
      const { data, error } = await supabase
        .from('stories')
        .select(`
          *,
          category:categories(name, color, icon),
          location:locations(name, latitude, longitude)
        `)
        .eq('id', id)
        .single()
      
      if (error) {
        console.error('🚀 Stories API: Supabase error:', error)
        throw error
      }
      
      return data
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
      
      const { data: result, error } = await supabase
        .from('stories')
        .insert([{
          title: data.title,
          description: data.description || '',
          content: data.content || '',
          image_url: data.image_url || '',
          audio_url: data.audio_url || '',
          duration: data.duration || 0,
          category_ids: data.category_ids || [],
          location_ids: data.location_ids || [],
          latitude: data.latitude || 0,
          longitude: data.longitude || 0,
          radius: data.radius || 100,
          tag_ids: data.tag_ids || [],
          lang: data.lang || 'pt',
          is_active: data.is_active || true,
          is_free: data.is_free || true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select(`
          *,
          category:categories(name, color, icon),
          location:locations(name, latitude, longitude)
        `)
        .single()
      
      if (error) {
        console.error('🚀 Stories API: Supabase error:', error)
        throw error
      }
      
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
      
      const { data: result, error } = await supabase
        .from('stories')
        .update({
          ...data,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select(`
          *,
          category:categories(name, color, icon),
          location:locations(name, latitude, longitude)
        `)
        .single()
      
      if (error) {
        console.error('🚀 Stories API: Supabase error:', error)
        throw error
      }
      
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
      
      const { error } = await supabase
        .from('stories')
        .delete()
        .eq('id', id)
      
      if (error) {
        console.error('🚀 Stories API: Supabase error:', error)
        throw error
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
      
      const { count: total, error: totalError } = await supabase
        .from('stories')
        .select('*', { count: 'exact', head: true })
      
      if (totalError) {
        console.error('🚀 Stories API: Error fetching total count:', totalError)
        throw totalError
      }
      
      const { count: published, error: publishedError } = await supabase
        .from('stories')
        .select('*', { count: 'exact', head: true })
        .eq('is_published', true)
      
      if (publishedError) {
        console.error('🚀 Stories API: Error fetching published count:', publishedError)
        throw publishedError
      }
      
      const { count: draft, error: draftError } = await supabase
        .from('stories')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'draft')
      
      if (draftError) {
        console.error('🚀 Stories API: Error fetching draft count:', draftError)
        throw draftError
      }
      
      const { count: archived, error: archivedError } = await supabase
        .from('stories')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'archived')
      
      if (archivedError) {
        console.error('🚀 Stories API: Error fetching archived count:', archivedError)
        throw archivedError
      }
      
      return {
        total: total || 0,
        published: published || 0,
        draft: draft || 0,
        archived: archived || 0
      }
    } catch (error) {
      console.error('🚀 Stories API: Error fetching statistics:', error)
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
      console.log('🚀 Users API: Fetching users with params:', params)
      
      const page = params?.page || 1
      const limit = params?.limit || 10
      const offset = (page - 1) * limit
      
      let query = supabase
        .from('users')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
      
      if (params?.search) {
        query = query.or(`email.ilike.%${params.search}%,first_name.ilike.%${params.search}%,last_name.ilike.%${params.search}%`)
      }
      
      if (params?.role) {
        query = query.eq('role', params.role)
      }
      
      if (params?.is_verified !== undefined) {
        query = query.eq('is_verified', params.is_verified)
      }
      
      if (params?.created_after) {
        query = query.gte('created_at', params.created_after)
      }
      
      if (params?.created_before) {
        query = query.lte('created_at', params.created_before)
      }
      
      const { data, error, count } = await query
      
      if (error) {
        console.error('🚀 Users API: Supabase error:', error)
        throw error
      }
      
      const totalPages = Math.ceil((count || 0) / limit)
      
      return {
        data: data || [],
        total: count || 0,
        page,
        limit,
        totalPages
      }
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
      console.log('🚀 Users API: Fetching user statistics')
      
      const { count: total, error: totalError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
      
      if (totalError) {
        console.error('🚀 Users API: Error fetching total count:', totalError)
        throw totalError
      }
      
      const { count: verified, error: verifiedError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .eq('is_verified', true)
      
      if (verifiedError) {
        console.error('🚀 Users API: Error fetching verified count:', verifiedError)
        throw verifiedError
      }
      
      const { count: unverified, error: unverifiedError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .eq('is_verified', false)
      
      if (unverifiedError) {
        console.error('🚀 Users API: Error fetching unverified count:', unverifiedError)
        throw unverifiedError
      }
      
      // Get role counts
      const { data: roleData, error: roleError } = await supabase
        .from('users')
        .select('role')
      
      if (roleError) {
        console.error('🚀 Users API: Error fetching role data:', roleError)
        throw roleError
      }
      
      const roles: Record<string, number> = {}
      roleData?.forEach(user => {
        const role = user.role || 'user'
        roles[role] = (roles[role] || 0) + 1
      })
      
      return {
        total: total || 0,
        roles,
        verified: verified || 0,
        unverified: unverified || 0
      }
    } catch (error) {
      console.error('🚀 Users API: Error fetching statistics:', error)
      throw error
    }
  }
}

// Dashboard API
export const dashboardApi = {
  async getStats(): Promise<DashboardStats> {
    try {
      console.log('🚀 Dashboard API: Fetching dashboard statistics')
      
      const [storiesStats, categoriesStats, locationsStats, usersStats] = await Promise.all([
        storiesApi.getStats(),
        categoriesApi.getStats(),
        locationsApi.getStats(),
        usersApi.getStats()
      ])
      
      return {
        stories: storiesStats,
        categories: categoriesStats,
        locations: locationsStats,
        users: usersStats
      }
    } catch (error) {
      console.error('🚀 Dashboard API: Error fetching dashboard statistics:', error)
      throw error
    }
  }
}

