import { z } from 'zod'

// Category schemas
export const createCategorySchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100, 'Nome deve ter menos de 100 caracteres'),
  description: z.string().max(500, 'Descrição deve ter menos de 500 caracteres').optional(),
  icon: z.string().min(1, 'Ícone é obrigatório').max(50, 'Ícone deve ter menos de 50 caracteres'),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor deve ser um código hexadecimal válido'),
  is_active: z.union([z.boolean(), z.string()]).transform((val) => {
    if (typeof val === 'string') {
      return val === 'true'
    }
    return val
  }).default(true)
})

export const updateCategorySchema = createCategorySchema.partial()

// Location schemas (base + translation + lang)
export const createLocationSchema = z.object({
  // base
  latitude: z.number().min(-90).max(90, 'Latitude deve estar entre -90 e 90'),
  longitude: z.number().min(-180).max(180, 'Longitude deve estar entre -180 e 180'),
  radius: z.number().min(1, 'Raio deve ser pelo menos 1 metro').max(10000, 'Raio deve ser menos de 10km'),
  is_active: z.string().optional(),
  is_free: z.string().optional(),
  icon: z.string().max(50).optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor deve ser um código hexadecimal válido').optional(),
  type_id: z.string().uuid().nullable().optional(),
  // translation
  name: z.string().min(1, 'Nome é obrigatório').max(100, 'Nome deve ter menos de 100 caracteres'),
  description: z.string().max(500, 'Descrição deve ter menos de 500 caracteres').optional(),
  address: z.string().max(200, 'Endereço deve ter menos de 200 caracteres').optional(),
  city: z.string().max(100, 'Cidade deve ter menos de 100 caracteres').optional(),
  country: z.string().max(100, 'País deve ter menos de 100 caracteres').optional(),
  // language context
  lang: z.enum(['pt', 'en']).optional()
})

export const updateLocationSchema = createLocationSchema.partial()

// Story schemas (base + translation + lang)
export const createStorySchema = z.object({
  // base
  latitude: z.number().min(-90).max(90, 'Latitude deve estar entre -90 e 90').optional(),
  longitude: z.number().min(-180).max(180, 'Longitude deve estar entre -180 e 180').optional(),
  radius: z.number().min(1, 'Raio deve ser pelo menos 1 metro').max(10000, 'Raio deve ser menos de 10km'),
  is_active: z.union([z.boolean(), z.string()]).transform((val) => {
    if (typeof val === 'string') {
      return val === 'true'
    }
    return val
  }).default(true).optional(),
  is_free: z.union([z.boolean(), z.string()]).transform((val) => {
    if (typeof val === 'string') {
      return val === 'true'
    }
    return val
  }).default(true).optional(),
  image_url: z.string().url('URL da imagem deve ser válida').optional(),
  // translation
  title: z.string().min(1, 'Título é obrigatório').max(200, 'Título deve ter menos de 200 caracteres'),
  description: z.string().max(1000, 'Descrição deve ter menos de 1000 caracteres').optional(),
  content: z.string().max(10000, 'Conteúdo deve ter menos de 10000 caracteres').optional(),
  audio_url: z.string().url('URL do áudio deve ser válida').optional(),
  duration: z.number().min(0, 'Duração deve ser pelo menos 0 segundos').max(7200, 'Duração deve ser menos de 2 horas').optional(),
  observation: z.string().max(500, 'Observação deve ter menos de 500 caracteres').optional(),
  // relationships
  category_ids: z.array(z.string().uuid('ID da categoria deve ser um UUID válido')).optional(),
  location_ids: z.array(z.string().uuid('ID da localização deve ser um UUID válido')).optional(),
  tag_ids: z.array(z.string().uuid('ID da tag deve ser um UUID válido')).optional(),
  // language context
  lang: z.enum(['pt', 'en']).optional()
})

export const updateStorySchema = createStorySchema.partial()

// Search and filter schemas
export const searchSchema = z.object({
  q: z.string().min(1, 'Consulta de pesquisa é obrigatória'),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20)
})

export const categoryFilterSchema = z.object({
  is_active: z.boolean().optional(),
  search: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20)
})

export const locationFilterSchema = z.object({
  is_active: z.boolean().optional(),
  type: z.enum(['monumento', 'praça', 'bairro', 'igreja', 'palácio', 'museu']).optional(),
  city: z.string().optional(),
  search: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20)
})

export const storyFilterSchema = z.object({
  is_active: z.boolean().optional(),
  is_free: z.boolean().optional(),
  category_id: z.string().uuid().optional(),
  location_id: z.string().uuid().optional(),
  lang: z.enum(['pt', 'en']).optional(),
  search: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20)
})
