-- SQL para apagar todos os registos das tabelas relacionadas com stories
-- Ordem de eliminação: primeiro as tabelas dependentes, depois a tabela principal

-- 1. Apagar registos das tabelas de relacionamento (têm foreign keys para stories)
DELETE FROM public.story_categories;
DELETE FROM public.story_locations;
DELETE FROM public.story_tags;
DELETE FROM public.story_languages;

-- 2. Apagar registos das tabelas de traduções (têm foreign keys para stories)
DELETE FROM public.story_translations;

-- 3. Apagar registos da tabela principal stories
DELETE FROM public.stories;

-- Verificar se as tabelas estão vazias
SELECT 
    'stories' as tabela, COUNT(*) as registos FROM public.stories
UNION ALL
SELECT 
    'story_categories' as tabela, COUNT(*) as registos FROM public.story_categories
UNION ALL
SELECT 
    'story_locations' as tabela, COUNT(*) as registos FROM public.story_locations
UNION ALL
SELECT 
    'story_tags' as tabela, COUNT(*) as registos FROM public.story_tags
UNION ALL
SELECT 
    'story_languages' as tabela, COUNT(*) as registos FROM public.story_languages
UNION ALL
SELECT 
    'story_translations' as tabela, COUNT(*) as registos FROM public.story_translations;



