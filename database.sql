-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  icon text NOT NULL,
  color text NOT NULL,
  is_active boolean DEFAULT true,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);
CREATE TABLE public.categories_translations (
  category_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  description text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT categories_translations_pkey PRIMARY KEY (language_id, category_id),
  CONSTRAINT categories_translations_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id),
  CONSTRAINT categories_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.favorites (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  story_id uuid NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT favorites_pkey PRIMARY KEY (id),
  CONSTRAINT favorites_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT favorites_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
CREATE TABLE public.history (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  story_id uuid NOT NULL,
  listened_at timestamp with time zone DEFAULT now(),
  progress integer DEFAULT 0,
  completed boolean DEFAULT false,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT history_pkey PRIMARY KEY (id),
  CONSTRAINT history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT history_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);
CREATE TABLE public.languages (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  code text NOT NULL UNIQUE,
  icon text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT languages_pkey PRIMARY KEY (id)
);
CREATE TABLE public.languages_translations (
  language_id uuid NOT NULL,
  target_language_id uuid NOT NULL,
  name text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT languages_translations_pkey PRIMARY KEY (target_language_id, language_id),
  CONSTRAINT languages_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id),
  CONSTRAINT languages_translations_target_language_id_fkey FOREIGN KEY (target_language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.location_translations (
  location_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  description text,
  address text,
  city text,
  country text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT location_translations_pkey PRIMARY KEY (language_id, location_id),
  CONSTRAINT location_translations_location_id_fkey FOREIGN KEY (location_id) REFERENCES public.locations(id),
  CONSTRAINT location_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.location_types (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  is_active boolean DEFAULT true,
  CONSTRAINT location_types_pkey PRIMARY KEY (id)
);
CREATE TABLE public.location_types_translations (
  location_type_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  updated_at timestamp with time zone DEFAULT now(),
  description text,
  CONSTRAINT location_types_translations_pkey PRIMARY KEY (language_id, location_type_id),
  CONSTRAINT location_types_translations_location_type_id_fkey FOREIGN KEY (location_type_id) REFERENCES public.location_types(id),
  CONSTRAINT location_types_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.locations (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  type_id uuid,
  radius integer DEFAULT 100,
  is_active boolean DEFAULT true,
  is_free boolean DEFAULT true,
  icon text,
  color text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT locations_pkey PRIMARY KEY (id),
  CONSTRAINT locations_type_id_fkey FOREIGN KEY (type_id) REFERENCES public.location_types(id)
);
CREATE TABLE public.route_points (
  route_id uuid NOT NULL,
  sequence_order integer NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  story_id uuid NOT NULL,
  CONSTRAINT route_points_pkey PRIMARY KEY (sequence_order, route_id, story_id),
  CONSTRAINT route_points_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.routes(id),
  CONSTRAINT route_points_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id)
);
CREATE TABLE public.routes (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  is_active boolean DEFAULT false,
  is_free boolean DEFAULT true,
  updated_at timestamp with time zone DEFAULT now(),
  image_url text,
  CONSTRAINT routes_pkey PRIMARY KEY (id)
);
CREATE TABLE public.routes_translations (
  route_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  description text,
  updated_at timestamp with time zone DEFAULT now(),
  content_url text,
  CONSTRAINT routes_translations_pkey PRIMARY KEY (route_id, language_id),
  CONSTRAINT routes_translations_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.routes(id),
  CONSTRAINT routes_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.spatial_ref_sys (
  srid integer NOT NULL CHECK (srid > 0 AND srid <= 998999),
  auth_name character varying,
  auth_srid integer,
  srtext character varying,
  proj4text character varying,
  CONSTRAINT spatial_ref_sys_pkey PRIMARY KEY (srid)
);
CREATE TABLE public.stories (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  latitude numeric,
  longitude numeric,
  radius integer DEFAULT 100,
  is_active boolean DEFAULT false,
  is_free boolean DEFAULT true,
  image_url text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT stories_pkey PRIMARY KEY (id)
);
CREATE TABLE public.story_categories (
  story_id uuid NOT NULL,
  category_id uuid NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT story_categories_pkey PRIMARY KEY (story_id, category_id),
  CONSTRAINT story_categories_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT story_categories_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
CREATE TABLE public.story_languages (
  story_id uuid NOT NULL,
  language_id uuid NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT story_languages_pkey PRIMARY KEY (language_id, story_id),
  CONSTRAINT story_languages_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT story_languages_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.story_locations (
  story_id uuid NOT NULL,
  location_id uuid NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT story_locations_pkey PRIMARY KEY (location_id, story_id),
  CONSTRAINT story_locations_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT story_locations_location_id_fkey FOREIGN KEY (location_id) REFERENCES public.locations(id)
);
CREATE TABLE public.story_tags (
  story_id uuid NOT NULL,
  tag_id uuid NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT story_tags_pkey PRIMARY KEY (story_id, tag_id),
  CONSTRAINT story_tags_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT story_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id)
);
CREATE TABLE public.story_translations (
  story_id uuid NOT NULL,
  language_id uuid NOT NULL,
  title text,
  description text,
  content text,
  audio_url text,
  duration integer,
  observation text,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT story_translations_pkey PRIMARY KEY (story_id, language_id),
  CONSTRAINT story_translations_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id),
  CONSTRAINT story_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.tags (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  is_active boolean DEFAULT true,
  CONSTRAINT tags_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tags_translations (
  tag_id uuid NOT NULL,
  language_id uuid NOT NULL,
  name text,
  updated_at timestamp with time zone DEFAULT now(),
  description text,
  CONSTRAINT tags_translations_pkey PRIMARY KEY (language_id, tag_id),
  CONSTRAINT tags_translations_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id),
  CONSTRAINT tags_translations_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id)
);
CREATE TABLE public.user_roles (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL UNIQUE,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_roles_pkey PRIMARY KEY (id)
);
CREATE TABLE public.users (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  email text NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  avatar_url text,
  role_id uuid,
  is_verified boolean DEFAULT false,
  updated_at timestamp with time zone DEFAULT now(),
  language_id uuid,
  categories_preferences text,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_language_id_fkey FOREIGN KEY (language_id) REFERENCES public.languages(id),
  CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.user_roles(id)
);