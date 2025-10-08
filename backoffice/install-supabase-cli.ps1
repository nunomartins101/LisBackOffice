# Script para instalar Supabase CLI
# Execute com: .\install-supabase-cli.ps1

Write-Host "Instalando Supabase CLI..." -ForegroundColor Green

try {
    # Verificar se já está instalado
    $supabaseVersion = supabase --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Supabase CLI já está instalado: $supabaseVersion" -ForegroundColor Green
        exit 0
    }
} catch {
    # Continua para instalar
}

Write-Host "Instalando via npm..." -ForegroundColor Yellow

try {
    npm install -g supabase
    Write-Host "✅ Supabase CLI instalado com sucesso!" -ForegroundColor Green
    
    # Verificar instalação
    $version = supabase --version
    Write-Host "Versão instalada: $version" -ForegroundColor Cyan
    
    Write-Host "`nPara usar backup nativo:" -ForegroundColor Cyan
    Write-Host "1. Configure SUPABASE_SERVICE_ROLE_KEY no .env.local" -ForegroundColor Cyan
    Write-Host "2. Use a API /api/backup/export-native" -ForegroundColor Cyan
    Write-Host "3. Ou execute manualmente: supabase db dump --db-url [CONNECTION_STRING] -f backup.sql" -ForegroundColor Cyan
    
} catch {
    Write-Host "❌ Erro ao instalar Supabase CLI:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host "`nTente instalar manualmente:" -ForegroundColor Yellow
    Write-Host "npm install -g supabase" -ForegroundColor Yellow
    exit 1
}















