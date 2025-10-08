# Backend Lisbon History - Documentação para Frontend

## 📋 Estado Atual do Backend

### ✅ **IMPLEMENTADO E FUNCIONAL**

#### **1. Base de Dados (PostgreSQL + PostGIS)**
- **Schema completo** com todas as tabelas necessárias
- **Extensões**: UUID, PostGIS para geolocalização
- **Migrações**: Aplicadas e funcionais
- **Dados de seed**: Categorias, localizações e histórias de exemplo

#### **2. Segurança (Row Level Security - RLS)**
- **Políticas implementadas** para todas as tabelas
- **Sistema de roles**: user, admin, moderator
- **Autenticação JWT** via Supabase Auth
- **Validações e triggers** de segurança

#### **3. Edge Functions Implementadas (4 endpoints funcionais)**
- **`/functions/v1/stories`** - CRUD completo para histórias ✅
- **`/functions/v1/categories`** - CRUD completo para categorias ✅
- **`/functions/v1/locations`** - CRUD completo para localizações ✅
- **`/functions/v1/users`** - Gestão de utilizadores ✅

#### **4. Funcionalidades Implementadas**
- **Dashboard** com estatísticas em tempo real
- **CRUD completo** para stories, categories e locations
- **Sistema de autenticação** com RBAC
- **Upload de ficheiros** (imagens, áudio, texto)
- **Filtros e paginação** em todas as entidades

---

## 🚀 **ENDPOINTS DISPONÍVEIS E FUNCIONAIS**

### **Stories** (`/functions/v1/stories`)
```typescript
// GET - Listar histórias com filtros e paginação
GET /stories?page={page}&limit={limit}&search={search}&status={status}&is_published={boolean}&category_id={id}&location_id={id}&language={lang}

// GET - Estatísticas das histórias
GET /stories/stats
// Retorna: { total, published, draft, archived }

// POST - Criar história (auth required)
POST /stories
Body: { title, description, content, image, audio_url, duration, category_id, location_id, era, latitude, longitude, radius, tags, language, is_published, status }

// PUT - Atualizar história (auth required)
PUT /stories/{id}
Body: { title?, description?, content?, image?, audio_url?, duration?, category_id?, location_id?, era?, latitude?, longitude?, radius?, tags?, language?, is_published?, status? }

// DELETE - Eliminar história (auth required)
DELETE /stories/{id}
```

### **Categories** (`/functions/v1/categories`)
```typescript
// GET - Listar categorias com filtros e paginação
GET /categories?page={page}&limit={limit}&search={search}&is_active={boolean}

// GET - Estatísticas das categorias
GET /categories/stats
// Retorna: { total, active }

// GET - Categorias populares
GET /categories/popular?limit={5}

// POST - Criar categoria (auth required)
POST /categories
Body: { name, description, icon, color, is_active }

// PUT - Atualizar categoria (auth required)
PUT /categories/{id}
Body: { name?, description?, icon?, color?, is_active? }

// DELETE - Eliminar categoria (auth required)
DELETE /categories/{id}
```

### **Locations** (`/functions/v1/locations`)
```typescript
// GET - Listar localizações com filtros e paginação
GET /locations?page={page}&limit={limit}&search={search}&is_active={boolean}

// GET - Estatísticas das localizações
GET /locations/stats
// Retorna: { total, active }

// GET - Localização por ID
GET /locations/{id}

// POST - Criar localização (auth required)
POST /locations
Body: { name, description, latitude, longitude, address, city, country, type, radius, is_active }

// PUT - Atualizar localização (auth required)
PUT /locations/{id}
Body: { name?, description?, latitude?, longitude?, address?, city?, country?, type?, radius?, is_active? }

// DELETE - Eliminar localização (auth required)
DELETE /locations/{id}
```

### **Users** (`/functions/v1/users`)
```typescript
// GET - Listar utilizadores com filtros e paginação
GET /users?page={page}&limit={limit}&search={search}&role={role}&is_verified={boolean}&created_after={date}&created_before={date}

// GET - Estatísticas dos utilizadores
GET /users/stats
// Retorna: { total, roles, verified, unverified }

// GET - Utilizador por ID
GET /users/{id}

// PUT - Atualizar role do utilizador (admin only)
PUT /users/{id}/role
Body: { role: 'user' | 'moderator' | 'admin' }
```

### **Dashboard** (API integrada)
```typescript
// GET - Estatísticas gerais do dashboard
GET /api/dashboard/stats
// Retorna: { stories, categories, locations, users }

// GET - Atividade recente
GET /api/dashboard/recent-activity?limit={8}
// Retorna: Array de atividades recentes
```

---

## 🔐 **AUTENTICAÇÃO**

### **Headers Obrigatórios**
```typescript
// Para operações que requerem autenticação
{
  'Authorization': 'Bearer {JWT_TOKEN}',
  'Content-Type': 'application/json'
}
```

### **Como Obter JWT Token**
1. **Sign Up/Sign In** via Supabase Auth
2. **Obter token** da sessão do utilizador
3. **Incluir** no header `Authorization`

### **Sistema de Roles**
- **user**: Acesso básico às funcionalidades
- **moderator**: Pode editar conteúdo existente
- **admin**: Acesso completo, incluindo eliminação

---

## 📊 **ESTRUTURA DE DADOS IMPLEMENTADA**

### **Users**
```typescript
interface User {
  id: string;
  email: string;
  username: string;
  avatar_url?: string;
  role: 'user' | 'admin' | 'moderator';
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}
```

### **Stories**
```typescript
interface Story {
  id: string;
  title: string;
  description?: string;
  content?: string;
  image?: string; // Campo de imagem implementado
  audio_url: string;
  duration: number; // segundos
  category_id?: string;
  location_id?: string;
  era?: string;
  latitude?: number;
  longitude?: number;
  radius: number; // metros
  tags: string[];
  language: 'pt' | 'en';
  is_published: boolean;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
  // Relações opcionais para display
  categories?: { name: string } | null;
  locations?: { name: string } | null;
}
```

### **Categories**
```typescript
interface Category {
  id: string;
  name: string;
  description?: string;
  icon: string;
  color: string; // hex color
  is_active: boolean;
  created_at: string;
}
```

### **Locations**
```typescript
interface Location {
  id: string;
  name: string;
  description?: string;
  latitude: number;
  longitude: number;
  address?: string;
  city: string;
  country: string;
  type: 'monumento' | 'praça' | 'bairro' | 'igreja' | 'palácio' | 'museu';
  radius: number; // metros
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
```

---

## 🌍 **FUNCIONALIDADES IMPLEMENTADAS**

### **1. Sistema de Upload de Ficheiros**
- **Imagens**: Bucket "Image" configurado e funcional
- **Áudio**: Bucket "Audio" configurado e funcional  
- **Texto**: Bucket "Text" configurado e funcional
- **Políticas RLS** implementadas para todos os buckets

### **2. Dashboard em Tempo Real**
- **Estatísticas** de stories, categories, locations e users
- **Atividade recente** de todas as entidades
- **Filtros dinâmicos** e paginação
- **Interface responsiva** e moderna

### **3. CRUD Completo**
- **Criação** de entidades com validação
- **Edição** com campos opcionais
- **Eliminação** com confirmação
- **Listagem** com filtros avançados

### **4. Sistema de Autenticação**
- **Login/Logout** via Supabase Auth
- **Proteção de rotas** baseada em roles
- **Middleware de autenticação** implementado
- **Gestão de sessões** automática

---

## ⚠️ **FUNCIONALIDADES NÃO IMPLEMENTADAS (FASE 2)**

### **Prioridade Média**
- Sistema de favoritos (`/functions/v1/favorites`)
- Histórico de audição (`/functions/v1/history`)
- Busca global (`/functions/v1/search`)
- Sistema de ratings e comentários
- Notificações push

### **Prioridade Baixa**
- Sistema de conquistas/gamificação
- Analytics avançados
- Funcionalidades sociais
- Webhooks para eventos

---

## 🚀 **COMO USAR NO FRONTEND**

### **1. Configuração do Cliente Supabase**
```typescript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://pgupjxuwxsqvlaleixrw.supabase.co',
  'SUA_ANON_KEY'
)
```

### **2. Exemplo de Chamada para Histórias**
```typescript
// Usar Edge Function
const response = await fetch(
  'https://pgupjxuwxsqvlaleixrw.supabase.co/functions/v1/stories?page=1&limit=20',
  {
    headers: {
      'Authorization': `Bearer ${userToken}`,
      'Content-Type': 'application/json'
    }
  }
)

// Ou usar cliente Supabase diretamente (mais eficiente)
const { data, error } = await supabase
  .from('stories')
  .select(`
    *,
    categories(name),
    locations(name)
  `)
  .eq('is_published', true)
  .order('created_at', { ascending: false })
```

### **3. Gestão de Estado**
- **Stories**: Lista, filtros, busca, CRUD completo
- **Categories**: Lista, filtros, CRUD completo
- **Locations**: Lista, filtros, CRUD completo
- **Users**: Lista, filtros, gestão de roles
- **Dashboard**: Estatísticas e atividade recente

---

## 📋 **CHECKLIST PARA FRONTEND**

### **✅ Backend Completo e Funcional**
- [x] Base de dados completa com RLS
- [x] Edge Functions implementadas e funcionais
- [x] Sistema de autenticação configurado
- [x] Upload de ficheiros funcional
- [x] Dashboard com estatísticas reais
- [x] CRUD completo para todas as entidades

### **🔄 Próximos Passos (Fase 2)**
- [ ] Implementar sistema de favoritos
- [ ] Implementar histórico de audição
- [ ] Implementar busca global
- [ ] Adicionar sistema de ratings
- [ ] Implementar notificações

---

## 📞 **SUPORTE E CONFIGURAÇÃO**

### **Documentação**
- [Supabase Docs](https://supabase.com/docs)
- [PostGIS Docs](https://postgis.net/documentation/)
- [Edge Functions](https://supabase.com/docs/guides/functions)

### **Configuração do Projeto**
- **Project Ref**: `pgupjxuwxsqvlaleixrw`
- **URL**: `https://pgupjxuwxsqvlaleixrw.supabase.co`
- **Database**: PostgreSQL + PostGIS
- **Auth**: Supabase Auth integrado
- **Storage**: Buckets configurados para Image, Audio e Text

### **Variáveis de Ambiente**
```env
NEXT_PUBLIC_SUPABASE_URL=https://pgupjxuwxsqvlaleixrw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima
```

---

**Versão**: 2.0.0  
**Fase**: MVP Completo - Fase 1  
**Status**: ✅ Backend Funcional e Estável  
**Última Atualização**: Dezembro 2024  
**Mantenedor**: Equipa Lisbon History  
**Próxima Fase**: Implementação de funcionalidades avançadas (Favoritos, Histórico, Busca)
