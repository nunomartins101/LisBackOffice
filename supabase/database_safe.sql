-- Script seguro para criar tabelas (verifica se já existem)
-- Remove o aviso e permite execução segura

-- 1. Tabelas Lookup/Dimension (sem dependências)
CREATE TABLE IF NOT EXISTS public.location_types (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  CONSTRAINT location_types_pkey PRIMARY KEY (id)
);



CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL UNIQUE,
  CONSTRAINT user_roles_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  icon text NOT NULL,
  color text NOT NULL,
  is_active boolean DEFAULT true,
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.tags (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  CONSTRAINT tags_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.languages (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  code text NOT NULL UNIQUE,
  icon text,
  CONSTRAINT languages_pkey PRIMARY KEY (id),
  updated_at timestamp with time zone DEFAULT now()
);

-- 2. Tabelas de Entidades Principais (com dependências para lookup tables)
CREATE TABLE IF NOT EXISTS public.users (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  email text NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  avatar_url text,
  role_id uuid,
  language_id uuid,
  categories_preferences text,
  is_verified boolean DEFAULT false,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.user_roles(id),
  CONSTRAINT users_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.locations (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  type_id uuid,
  radius integer DEFAULT 100,
  is_active boolean DEFAULT true,
  is_free boolean DEFAULT true,
  icon text,
  color text,
  CONSTRAINT locations_pkey PRIMARY KEY (id),
  CONSTRAINT locations_type_id_fkey FOREIGN KEY (type_id) REFERENCES public.location_types(id),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stories (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  latitude numeric,
  longitude numeric,
  radius integer DEFAULT 100,
  is_active boolean DEFAULT false,
  is_free boolean DEFAULT true,
  image_url text,
  CONSTRAINT stories_pkey PRIMARY KEY (id),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.routes (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  is_active boolean DEFAULT false,
  is_free boolean DEFAULT true,
  image_url text,
  CONSTRAINT routes_pkey PRIMARY KEY (id),
  updated_at timestamp with time zone DEFAULT now()
);

-- 3. Tabelas de Relacionamento (dependem de users, stories, etc.)
CREATE TABLE IF NOT EXISTS public.favorites (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  story_id uuid NOT NULL,
  CONSTRAINT favorites_pkey PRIMARY KEY (id),
  CONSTRAINT favorites_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT favorites_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);

CREATE TABLE IF NOT EXISTS public.history (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  story_id uuid NOT NULL,
  listened_at timestamp with time zone DEFAULT now(),
  progress integer DEFAULT 0,
  completed boolean DEFAULT false,
  CONSTRAINT history_pkey PRIMARY KEY (id),
  CONSTRAINT history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT history_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);

CREATE TABLE IF NOT EXISTS public.story_categories (
  story_id uuid NOT NULL,
  category_id uuid NOT NULL,
  CONSTRAINT story_categories_pkey PRIMARY KEY (story_id, category_id),
  CONSTRAINT story_categories_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE,
  CONSTRAINT story_categories_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.story_locations (
  story_id uuid NOT NULL,
  location_id uuid NOT NULL,
  CONSTRAINT story_locations_pkey PRIMARY KEY (story_id, location_id),
  CONSTRAINT story_locations_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE,
  CONSTRAINT story_locations_location_id_fkey FOREIGN KEY (location_id) REFERENCES public.locations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.story_tags (
  story_id uuid NOT NULL,
  tag_id uuid NOT NULL,
  CONSTRAINT story_tags_pkey PRIMARY KEY (story_id, tag_id),
  CONSTRAINT story_tags_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE,
  CONSTRAINT story_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.story_languages (
  story_id uuid NOT NULL,
  language_id uuid NOT NULL,
  CONSTRAINT story_languages_pkey PRIMARY KEY (story_id, language_id),
  CONSTRAINT story_languages_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE,
  CONSTRAINT story_languages_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.route_points (
  route_id uuid NOT NULL,
  story_id uuid NOT NULL,
  sequence_order integer NOT NULL,
  CONSTRAINT route_points_pkey PRIMARY KEY (route_id, story_id, sequence_order),
  CONSTRAINT route_points_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.routes(id) ON DELETE CASCADE,
  CONSTRAINT route_points_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE
);

-- 4. Tabelas de Traduções (dependem de categories, locations, stories, languages)
CREATE TABLE IF NOT EXISTS public.location_types_translations (
  location_type_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  CONSTRAINT location_types_translations_pkey PRIMARY KEY (location_type_id, language_id),
  CONSTRAINT location_types_translations_location_type_id_fkey FOREIGN KEY (location_type_id) REFERENCES public.location_types(id) ON DELETE CASCADE,
  CONSTRAINT location_types_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);



CREATE TABLE IF NOT EXISTS public.tags_translations (
  tag_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  CONSTRAINT tags_translations_pkey PRIMARY KEY (tag_id, language_id),
  CONSTRAINT tags_translations_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE,
  CONSTRAINT tags_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.routes_translations (
  route_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  description text,
  CONSTRAINT routes_translations_pkey PRIMARY KEY (route_id, language_id),
  CONSTRAINT routes_translations_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.routes(id) ON DELETE CASCADE,
  CONSTRAINT routes_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.languages_translations (
  language_id uuid NOT NULL,
  target_language_id uuid NOT NULL,
  name text,
  CONSTRAINT languages_translations_pkey PRIMARY KEY (language_id, target_language_id),
  CONSTRAINT languages_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  CONSTRAINT languages_translations_target_language_id_fkey FOREIGN KEY (target_language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories_translations (
  category_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  description text,
  CONSTRAINT categories_translations_pkey PRIMARY KEY (category_id, language_id),
  CONSTRAINT categories_translations_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE,
  CONSTRAINT categories_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.location_translations (
  location_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  description text,
  address text,
  city text,
  country text,
  CONSTRAINT location_translations_pkey PRIMARY KEY (location_id, language_id),
  CONSTRAINT location_translations_location_id_fkey FOREIGN KEY (location_id) REFERENCES public.locations(id) ON DELETE CASCADE,
  CONSTRAINT location_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.story_translations (
  story_id uuid NOT NULL,
  language_id uuid NOT NULL,
  title text,
  description text,
  content text,
  audio_url text,
  duration integer,
  observation text,
  CONSTRAINT story_translations_pkey PRIMARY KEY (story_id, language_id),
  CONSTRAINT story_translations_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE,
  CONSTRAINT story_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id) ON DELETE CASCADE,
  updated_at timestamp with time zone DEFAULT now()
);

-- 5. Tabela de Sistema (PostGIS) - só criar se não existir
CREATE TABLE IF NOT EXISTS public.spatial_ref_sys (
  srid integer NOT NULL CHECK (srid > 0 AND srid <= 998999),
  auth_name character varying,
  auth_srid integer,
  srtext character varying,
  proj4text character varying,
  CONSTRAINT spatial_ref_sys_pkey PRIMARY KEY (srid)
);

-- 6. Função e Triggers (usar CREATE OR REPLACE)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$
language 'plpgsql';

-- Triggers para as tabelas com updated_at (usar DROP IF EXISTS primeiro)
DROP TRIGGER IF EXISTS update_locations_updated_at ON public.locations;
CREATE TRIGGER update_locations_updated_at
BEFORE UPDATE ON public.locations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_stories_updated_at ON public.stories;
CREATE TRIGGER update_stories_updated_at
BEFORE UPDATE ON public.stories
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_routes_updated_at ON public.routes;
CREATE TRIGGER update_routes_updated_at
BEFORE UPDATE ON public.routes
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_favorites_updated_at ON public.favorites;
CREATE TRIGGER update_favorites_updated_at
BEFORE UPDATE ON public.favorites
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_history_updated_at ON public.history;
CREATE TRIGGER update_history_updated_at
BEFORE UPDATE ON public.history
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_story_categories_updated_at ON public.story_categories;
CREATE TRIGGER update_story_categories_updated_at
BEFORE UPDATE ON public.story_categories
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_story_locations_updated_at ON public.story_locations;
CREATE TRIGGER update_story_locations_updated_at
BEFORE UPDATE ON public.story_locations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_story_tags_updated_at ON public.story_tags;
CREATE TRIGGER update_story_tags_updated_at
BEFORE UPDATE ON public.story_tags
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_story_languages_updated_at ON public.story_languages;
CREATE TRIGGER update_story_languages_updated_at
BEFORE UPDATE ON public.story_languages
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();



DROP TRIGGER IF EXISTS update_location_types_translations_updated_at ON public.location_types_translations;
CREATE TRIGGER update_location_types_translations_updated_at
BEFORE UPDATE ON public.location_types_translations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();



DROP TRIGGER IF EXISTS update_tags_translations_updated_at ON public.tags_translations;
CREATE TRIGGER update_tags_translations_updated_at
BEFORE UPDATE ON public.tags_translations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_routes_translations_updated_at ON public.routes_translations;
CREATE TRIGGER update_routes_translations_updated_at
BEFORE UPDATE ON public.routes_translations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_languages_translations_updated_at ON public.languages_translations;
CREATE TRIGGER update_languages_translations_updated_at
BEFORE UPDATE ON public.languages_translations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_categories_translations_updated_at ON public.categories_translations;
CREATE TRIGGER update_categories_translations_updated_at
BEFORE UPDATE ON public.categories_translations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_location_translations_updated_at ON public.location_translations;
CREATE TRIGGER update_location_translations_updated_at
BEFORE UPDATE ON public.location_translations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
