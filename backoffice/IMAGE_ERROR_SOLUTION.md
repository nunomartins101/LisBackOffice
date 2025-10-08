# Solução para Erro 400 de Imagens do Supabase

## Problema Identificado

Erro ao carregar imagens do Supabase Storage:
```
⨯ upstream image response failed for https://pgupjxuwxsqvlaleixrw.supabase.co/storage/v1/object/public/Image/image_*.webp 400
[Error: "url" parameter is valid but upstream response is invalid] {
  statusCode: 400
}
```

## Causas Possíveis

1. **Imagem não existe no bucket**: O banco de dados tem uma referência a uma imagem que foi deletada ou nunca foi carregada
2. **Bucket não está público**: O bucket "Image" não está configurado como público
3. **Políticas RLS ausentes**: Faltam políticas de Row Level Security para permitir leitura pública

## Solução

### Passo 1: Configurar Políticas do Bucket

1. Abra o Supabase Dashboard
2. Vá para **SQL Editor**
3. Execute o arquivo `IMAGE_BUCKET_POLICIES.sql`

Ou execute manualmente via CLI:

```powershell
# Conectar ao projeto
npx supabase@latest link --project-ref pgupjxuwxsqvlaleixrw

# Executar o script SQL
Get-Content IMAGE_BUCKET_POLICIES.sql | npx supabase@latest db execute
```

### Passo 2: Verificar Bucket no Dashboard

1. Vá para **Storage** no Supabase Dashboard
2. Selecione o bucket **Image**
3. Em **Configuration**, verifique se:
   - `Public bucket` está **ATIVADO** (✓)
   - `File size limit` está configurado (sugestão: 20MB)
   - `Allowed MIME types` inclui: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml`

### Passo 3: Limpar Referências Quebradas

Para encontrar e limpar registros com imagens que não existem:

```sql
-- Verificar categorias com imagens que não existem
SELECT id, name, image_url 
FROM categories 
WHERE image_url IS NOT NULL 
  AND image_url != '';

-- Verificar locations com imagens que não existem
SELECT id, name, image_url 
FROM locations 
WHERE image_url IS NOT NULL 
  AND image_url != '';

-- Verificar stories com imagens que não existem
SELECT id, title, image_url 
FROM stories 
WHERE image_url IS NOT NULL 
  AND image_url != '';
```

Se encontrar registros com imagens quebradas, você pode:
- Opção 1: Fazer upload das imagens novamente
- Opção 2: Limpar as referências (definir como NULL)

```sql
-- Exemplo: Limpar imagem específica quebrada
UPDATE categories 
SET image_url = NULL 
WHERE image_url LIKE '%image_1757537688793_f7603rqy1v%';
```

### Passo 4: Reiniciar o Servidor Next.js

Após aplicar as correções:

```powershell
# Parar o servidor (Ctrl+C)
# Limpar o cache do Next.js
Remove-Item -Recurse -Force .next

# Reiniciar
npm run dev
```

## Prevenção

Para evitar este problema no futuro:

1. **Sempre verificar se a imagem existe** antes de fazer referência no banco de dados
2. **Não deletar imagens** diretamente do bucket sem remover as referências do banco
3. **Usar transações** ao deletar registros que contêm imagens
4. **Implementar garbage collection** para limpar imagens órfãs periodicamente

## Configuração Aplicada

### Next.js Config (`next.config.ts`)

- Configurado `remotePatterns` para permitir imagens do Supabase
- Mantido `unoptimized: false` para otimização de imagens
- Adicionado tratamento de erro adequado no componente `ImageWithErrorFallback`

### Bucket Policies (RLS)

```sql
-- Leitura pública (anônima)
CREATE POLICY "Image: Allow public read"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'Image');

-- Upload autenticado
CREATE POLICY "Image: Allow authenticated upload"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'Image');

-- Delete autenticado
CREATE POLICY "Image: Allow authenticated delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'Image');

-- Update autenticado
CREATE POLICY "Image: Allow authenticated update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'Image')
WITH CHECK (bucket_id = 'Image');
```

## Verificação

Para verificar se tudo está funcionando:

1. Acesse a aplicação
2. Tente criar uma nova categoria com imagem
3. Verifique se a imagem é exibida corretamente
4. Verifique os logs do servidor - não deve haver mais erros 400

## Referências

- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [Next.js Image Optimization](https://nextjs.org/docs/app/building-your-application/optimizing/images)
- [Row Level Security Policies](https://supabase.com/docs/guides/auth/row-level-security)

