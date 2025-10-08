// User types
export interface User {
  id: string;
  email: string;
  username: string;
  avatar_url?: string;
  role: 'user' | 'admin' | 'moderator';
  is_verified: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UserStats {
  total: number;
  roles: Record<string, number>;
  verified: number;
  unverified: number;
}

// Category types
export interface Category {
  id: string;
  name: string;
  description?: string;
  icon: string;
  color: string; // hex color
  is_active: boolean;
  // created_at removed from new schema; keep optional for compatibility where present
  created_at?: string;
}

export interface CreateCategoryRequest {
  name: string;
  description?: string;
  icon: string;
  color: string;
  is_active?: boolean;
  // language code for the translation to create/update
  lang?: string;
}

export interface UpdateCategoryRequest {
  name?: string;
  description?: string;
  icon?: string;
  color?: string;
  is_active?: boolean;
  // language code for the translation to update
  lang?: string;
}

// Location types (normalized view across base + translations)
export interface Location {
  id: string;
  // Base fields
  latitude: number;
  longitude: number;
  radius: number; // meters
  is_active: boolean;
  is_free?: boolean;
  icon?: string;
  color?: string;
  type_id?: string | null;
  type_name?: string; // resolved from location_types_translations
  // Translated fields (from location_translations)
  name: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  created_at?: string;
  updated_at?: string;
}

// When creating, we accept both base and translation fields plus lang
export interface CreateLocationRequest {
  // base
  latitude: number;
  longitude: number;
  radius: number;
  is_active?: boolean;
  is_free?: boolean;
  icon?: string;
  color?: string;
  type_id?: string | null;
  // translation (required at create)
  name: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  // language code for the translation to create
  lang?: string; // e.g., 'pt' | 'en'
}

export interface UpdateLocationRequest {
  // base optional updates
  latitude?: number;
  longitude?: number;
  radius?: number;
  is_active?: boolean;
  is_free?: boolean;
  icon?: string;
  color?: string;
  type_id?: string | null;
  // translation optional updates
  name?: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  // language code for the translation to update
  lang?: string;
}

// Story types (normalized view across base + translations)
export interface Story {
  id: string;
  // Base fields
  latitude?: number;
  longitude?: number;
  radius: number; // meters
  is_active: boolean;
  is_free?: boolean;
  image_url?: string;
  // Translated fields (from story_translations)
  title: string;
  description?: string;
  content?: string;
  audio_url?: string;
  duration?: number; // seconds
  observation?: string;
  // Optional joined relations for display
  categories?: { name: string } | null;
  locations?: { name: string } | null;
  tags: string[];
  language: 'pt' | 'en';
  // IDs for editing (optional, only present when fetched for editing)
  category_ids?: string[];
  location_ids?: string[];
  tag_ids?: string[];
  created_at?: string;
  updated_at?: string;
}

// When creating, we accept both base and translation fields plus lang
export interface CreateStoryRequest {
  // base
  latitude?: number;
  longitude?: number;
  radius: number;
  is_active?: boolean;
  is_free?: boolean;
  image_url?: string;
  // translation (required at create)
  title: string;
  description?: string;
  content?: string;
  audio_url?: string;
  duration?: number;
  observation?: string;
  // relationships
  category_ids?: string[];
  location_ids?: string[];
  tag_ids?: string[];
  // language code for the translation to create
  lang?: string; // e.g., 'pt' | 'en'
}

export interface UpdateStoryRequest {
  // base optional updates
  latitude?: number;
  longitude?: number;
  radius?: number;
  is_active?: boolean;
  is_free?: boolean;
  image_url?: string;
  // translation optional updates
  title?: string;
  description?: string;
  content?: string;
  audio_url?: string;
  duration?: number;
  observation?: string;
  // relationships optional updates
  category_ids?: string[];
  location_ids?: string[];
  tag_ids?: string[];
  // language code for the translation to update
  lang?: string;
}

// API Response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Language types
export interface Language {
  id: string;
  code: string;
  name: string;
  icon?: string;
}

export interface CreateLanguageRequest {
  code: string;
  name: string;
  icon?: string;
  lang?: string;
}

export interface UpdateLanguageRequest {
  code?: string;
  name?: string;
  icon?: string;
  lang?: string;
}

// Location Type types
export interface LocationType {
  id: string;
  name: string;
}

export interface CreateLocationTypeRequest {
  name: string;
  lang?: string;
}

export interface UpdateLocationTypeRequest {
  name?: string;
  lang?: string;
}

// Tag types
export interface Tag {
  id: string;
  name: string;
}

export interface CreateTagRequest {
  name: string;
  lang?: string;
}

export interface UpdateTagRequest {
  name?: string;
  lang?: string;
}

// Route types
export interface RouteEntity {
  id: string;
  is_active: boolean;
  is_free?: boolean;
  image_url?: string;
  content_url?: string; // URL to the route JSON file in Supabase Storage (auto-populated)
  name: string;
  description?: string;
  points_count?: number;
  stop_names?: string[];
  language: 'pt' | 'en';
}

export interface CreateRouteRequest {
  is_active?: boolean;
  is_free?: boolean;
  image_url?: string;
  content_url?: string; // URL to the route JSON file in Supabase Storage (auto-populated)
  name: string;
  description?: string;
  location_ids?: string[]; // ordered sequence of story IDs (kept for API compatibility)
  lang?: string;
}

export interface UpdateRouteRequest {
  is_active?: boolean;
  is_free?: boolean;
  image_url?: string;
  content_url?: string; // URL to the route JSON file in Supabase Storage (auto-populated)
  name?: string;
  description?: string;
  location_ids?: string[]; // ordered sequence of story IDs (kept for API compatibility)
  lang?: string;
}
