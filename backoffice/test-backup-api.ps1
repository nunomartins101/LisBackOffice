# Script para testar a API de backup
# Execute com: .\test-backup-api.ps1

Write-Host "Testando APIs de backup..." -ForegroundColor Green

$body = @{
    tables = @("languages", "categories")
    format = "json"
} | ConvertTo-Json

# Testar API principal
Write-Host "`n1. Testando API principal (com service role key)..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/backup/export" -Method POST -Body $body -ContentType "application/json"
    Write-Host "✅ API principal funcionando!" -ForegroundColor Green
    Write-Host "Resposta: $($response | ConvertTo-Json -Depth 2)" -ForegroundColor Yellow
} catch {
    Write-Host "❌ API principal falhou:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Detalhes do erro: $responseBody" -ForegroundColor Red
    }
}

# Testar API simples
Write-Host "`n2. Testando API simples (usando APIs existentes)..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/backup/export-simple" -Method POST -Body $body -ContentType "application/json"
    Write-Host "✅ API simples funcionando!" -ForegroundColor Green
    Write-Host "Resposta: $($response | ConvertTo-Json -Depth 2)" -ForegroundColor Yellow
} catch {
    Write-Host "❌ API simples falhou:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Detalhes do erro: $responseBody" -ForegroundColor Red
    }
}

Write-Host "`nPara configurar a service role key:" -ForegroundColor Cyan
Write-Host "1. Execute: .\get-service-key.ps1" -ForegroundColor Cyan
Write-Host "2. Adicione SUPABASE_SERVICE_ROLE_KEY ao .env.local" -ForegroundColor Cyan
Write-Host "3. Reinicie o servidor: npm run dev" -ForegroundColor Cyan
