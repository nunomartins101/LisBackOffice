-- =====================================================
-- CONFIGURAÇÃO DE POLÍTICAS RLS PARA O BUCKET IMAGE
-- =====================================================
-- Execute este SQL no Supabase SQL Editor
-- =====================================================

-- 1. Verificar se o bucket existe
SELECT * FROM storage.buckets WHERE name = 'Image';

-- 2. Configurar o bucket como público (se ainda não estiver)
UPDATE storage.buckets 
SET public = true 
WHERE name = 'Image';

-- 3. Remover políticas antigas (se existirem)
DROP POLICY IF EXISTS "Image: Allow authenticated upload" ON storage.objects;
DROP POLICY IF EXISTS "Image: Allow public read" ON storage.objects;
DROP POLICY IF EXISTS "Image: Allow authenticated delete" ON storage.objects;
DROP POLICY IF EXISTS "Image: Allow authenticated update" ON storage.objects;

-- 4. Política para INSERT (Upload de ficheiros)
-- Permite que utilizadores autenticados façam upload de imagens para o bucket Image
CREATE POLICY "Image: Allow authenticated upload"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'Image'
);

-- 5. Política para SELECT (Leitura pública)
-- Permite acesso público de leitura às imagens
CREATE POLICY "Image: Allow public read"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'Image'
);

-- 6. Política para DELETE (Eliminar ficheiros)
-- Permite que utilizadores autenticados eliminem imagens
CREATE POLICY "Image: Allow authenticated delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'Image'
);

-- 7. Política para UPDATE (Atualizar ficheiros)
-- Permite que utilizadores autenticados atualizem imagens
CREATE POLICY "Image: Allow authenticated update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'Image'
)
WITH CHECK (
  bucket_id = 'Image'
);

-- 8. Verificar se as políticas foram criadas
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
  AND policyname LIKE '%Image%'
ORDER BY policyname;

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
WHERE name = 'Image';

-- Verificar imagens no bucket
SELECT 
  name,
  bucket_id,
  created_at,
  updated_at,
  metadata
FROM storage.objects
WHERE bucket_id = 'Image'
ORDER BY created_at DESC
LIMIT 20;

