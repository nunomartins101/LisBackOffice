-- =====================================================
-- CONFIGURAÇÃO DE POLÍTICAS RLS PARA O BUCKET ROUTES
-- =====================================================
-- Execute este SQL no Supabase SQL Editor
-- =====================================================

-- 1. Verificar se o bucket existe
SELECT * FROM storage.buckets WHERE name = 'Routes';

-- 2. Remover políticas antigas (se existirem)
DROP POLICY IF EXISTS "Routes: Allow authenticated upload" ON storage.objects;
DROP POLICY IF EXISTS "Routes: Allow public read" ON storage.objects;
DROP POLICY IF EXISTS "Routes: Allow authenticated delete" ON storage.objects;
DROP POLICY IF EXISTS "Routes: Allow authenticated update" ON storage.objects;

-- 3. Política para INSERT (Upload de ficheiros)
-- Permite que utilizadores autenticados façam upload de ficheiros JSON para o bucket Routes
CREATE POLICY "Routes: Allow authenticated upload"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'Routes'
);

-- 4. Política para SELECT (Leitura pública)
-- Permite acesso público de leitura aos ficheiros JSON das rotas
CREATE POLICY "Routes: Allow public read"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'Routes'
);

-- 5. Política para DELETE (Eliminar ficheiros)
-- Permite que utilizadores autenticados eliminem ficheiros
CREATE POLICY "Routes: Allow authenticated delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'Routes'
);

-- 6. Política para UPDATE (Atualizar ficheiros)
-- Permite que utilizadores autenticados atualizem ficheiros
CREATE POLICY "Routes: Allow authenticated update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'Routes'
)
WITH CHECK (
  bucket_id = 'Routes'
);

-- 7. Verificar se as políticas foram criadas
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'objects' 
  AND policyname LIKE '%route%'
ORDER BY policyname;

-- 8. Configurar o bucket como público (se ainda não estiver)
UPDATE storage.buckets 
SET public = true 
WHERE name = 'Routes';

-- =====================================================
-- VERIFICAÇÃO FINAL
-- =====================================================
-- Verificar configuração do bucket
SELECT 
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets 
WHERE name = 'Routes';

