# =====================================================
# Script para Diagnosticar e Corrigir Bucket de Imagens
# =====================================================

Write-Host "🔍 Diagnosticando Bucket de Imagens do Supabase..." -ForegroundColor Cyan
Write-Host ""

$PROJECT_REF = "pgupjxuwxsqvlaleixrw"

# Verificar se o Supabase CLI está instalado
Write-Host "📦 Verificando Supabase CLI..." -ForegroundColor Yellow
$supabaseCli = Get-Command "npx" -ErrorAction SilentlyContinue
if (-not $supabaseCli) {
    Write-Host "❌ NPX não encontrado. Instale Node.js primeiro." -ForegroundColor Red
    exit 1
}
Write-Host "✅ Supabase CLI disponível" -ForegroundColor Green
Write-Host ""

# Função para executar SQL via Supabase CLI
function Invoke-SupabaseSQL {
    param (
        [string]$Query
    )
    
    try {
        $result = $Query | npx supabase@latest db execute --project-ref $PROJECT_REF 2>&1
        return $result
    }
    catch {
        Write-Host "❌ Erro ao executar SQL: $_" -ForegroundColor Red
        return $null
    }
}

# 1. Verificar se o bucket existe
Write-Host "1️⃣ Verificando existência do bucket 'Image'..." -ForegroundColor Yellow
$checkBucketQuery = "SELECT id, name, public FROM storage.buckets WHERE name = 'Image';"
$bucketResult = Invoke-SupabaseSQL -Query $checkBucketQuery

if ($bucketResult -match "Image") {
    Write-Host "✅ Bucket 'Image' existe" -ForegroundColor Green
    
    if ($bucketResult -match "public.*t") {
        Write-Host "✅ Bucket está configurado como público" -ForegroundColor Green
    }
    else {
        Write-Host "⚠️  Bucket NÃO está público - será corrigido" -ForegroundColor Yellow
    }
}
else {
    Write-Host "❌ Bucket 'Image' não encontrado!" -ForegroundColor Red
    Write-Host "   Crie o bucket manualmente no Supabase Dashboard primeiro." -ForegroundColor Yellow
    exit 1
}
Write-Host ""

# 2. Verificar políticas RLS
Write-Host "2️⃣ Verificando políticas RLS do bucket..." -ForegroundColor Yellow
$checkPoliciesQuery = @"
SELECT policyname, cmd, roles 
FROM pg_policies 
WHERE tablename = 'objects' 
  AND policyname LIKE '%Image%'
ORDER BY policyname;
"@
$policiesResult = Invoke-SupabaseSQL -Query $checkPoliciesQuery

if ($policiesResult -match "Allow public read") {
    Write-Host "✅ Política de leitura pública existe" -ForegroundColor Green
}
else {
    Write-Host "⚠️  Política de leitura pública ausente - será criada" -ForegroundColor Yellow
}
Write-Host ""

# 3. Perguntar ao usuário se deseja aplicar as correções
Write-Host "🔧 Aplicar correções?" -ForegroundColor Cyan
Write-Host "   Isso irá:" -ForegroundColor Gray
Write-Host "   - Configurar o bucket como público" -ForegroundColor Gray
Write-Host "   - Criar/atualizar políticas RLS para leitura pública" -ForegroundColor Gray
Write-Host "   - Criar políticas para upload/delete/update autenticado" -ForegroundColor Gray
Write-Host ""
$apply = Read-Host "Aplicar correções? (S/N)"

if ($apply -eq "S" -or $apply -eq "s") {
    Write-Host ""
    Write-Host "🔧 Aplicando correções..." -ForegroundColor Cyan
    Write-Host ""
    
    # Executar o script SQL completo
    if (Test-Path "IMAGE_BUCKET_POLICIES.sql") {
        Write-Host "📄 Executando IMAGE_BUCKET_POLICIES.sql..." -ForegroundColor Yellow
        Get-Content "IMAGE_BUCKET_POLICIES.sql" | npx supabase@latest db execute --project-ref $PROJECT_REF
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Políticas aplicadas com sucesso!" -ForegroundColor Green
        }
        else {
            Write-Host "❌ Erro ao aplicar políticas. Verifique o log acima." -ForegroundColor Red
        }
    }
    else {
        Write-Host "❌ Arquivo IMAGE_BUCKET_POLICIES.sql não encontrado" -ForegroundColor Red
        Write-Host "   Execute este script a partir do diretório backoffice/" -ForegroundColor Yellow
    }
}
else {
    Write-Host "❌ Correções não aplicadas. Execute manualmente o arquivo IMAGE_BUCKET_POLICIES.sql" -ForegroundColor Yellow
}
Write-Host ""

# 4. Verificar registros com imagens quebradas
Write-Host "4️⃣ Procurando registros com referências a imagens..." -ForegroundColor Yellow
$checkBrokenImagesQuery = @"
SELECT 
    'category' as tipo, 
    id::text, 
    name as titulo, 
    image_url 
FROM categories 
WHERE image_url IS NOT NULL AND image_url != ''
UNION ALL
SELECT 
    'location' as tipo, 
    id::text, 
    name as titulo, 
    image_url 
FROM locations 
WHERE image_url IS NOT NULL AND image_url != ''
UNION ALL
SELECT 
    'story' as tipo, 
    id::text, 
    title as titulo, 
    image_url 
FROM stories 
WHERE image_url IS NOT NULL AND image_url != '';
"@

Write-Host "   Executando consulta..." -ForegroundColor Gray
$brokenImagesResult = Invoke-SupabaseSQL -Query $checkBrokenImagesQuery

if ($brokenImagesResult) {
    Write-Host "📋 Registros com imagens encontrados:" -ForegroundColor Cyan
    Write-Host $brokenImagesResult -ForegroundColor Gray
    Write-Host ""
    Write-Host "⚠️  Para verificar se essas imagens existem, acesse:" -ForegroundColor Yellow
    Write-Host "   https://supabase.com/dashboard/project/$PROJECT_REF/storage/buckets/Image" -ForegroundColor Gray
}
else {
    Write-Host "✅ Nenhum registro com imagem encontrado ou erro na consulta" -ForegroundColor Green
}
Write-Host ""

# 5. Instruções finais
Write-Host "✅ Diagnóstico concluído!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Próximos passos:" -ForegroundColor Cyan
Write-Host "   1. Verifique o bucket no dashboard do Supabase" -ForegroundColor Gray
Write-Host "   2. Se houver imagens quebradas, faça upload novamente ou limpe as referências" -ForegroundColor Gray
Write-Host "   3. Reinicie o servidor Next.js:" -ForegroundColor Gray
Write-Host "      • Pare o servidor (Ctrl+C)" -ForegroundColor Gray
Write-Host "      • Remove-Item -Recurse -Force .next" -ForegroundColor Gray
Write-Host "      • npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "📚 Documentação completa: IMAGE_ERROR_SOLUTION.md" -ForegroundColor Gray
Write-Host ""

