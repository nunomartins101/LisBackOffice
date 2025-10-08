# Script PowerShell para testar a conectividade com Valhalla
# Execute com: .\test-valhalla.ps1

Write-Host "🔍 Testando conectividade com Valhalla..." -ForegroundColor Cyan
Write-Host "URL: http://localhost:8002" -ForegroundColor Gray

try {
    # Test 1: Check if Valhalla is running
    Write-Host "`n1. Verificando se o serviço está rodando..." -ForegroundColor Yellow
    
    $statusResponse = Invoke-RestMethod -Uri "http://localhost:8002/status" -Method GET -TimeoutSec 10
    Write-Host "✅ Serviço Valhalla está rodando!" -ForegroundColor Green
    Write-Host "   Versão: $($statusResponse.version)" -ForegroundColor Gray
    
    # Test 2: Simple route calculation
    Write-Host "`n2. Testando cálculo de rota..." -ForegroundColor Yellow
    
    $routeRequest = @{
        locations = @(
            @{ lat = 38.7223; lon = -9.1393 }  # Lisboa - Praça do Comércio
            @{ lat = 38.7139; lon = -9.1314 }  # Lisboa - Castelo de São Jorge
        )
        costing = "pedestrian"
        directions_options = @{
            units = "kilometers"
            language = "pt-PT"
            format = "text"
        }
    } | ConvertTo-Json -Depth 10
    
    $routeResponse = Invoke-RestMethod -Uri "http://localhost:8002/route" -Method POST -Body $routeRequest -ContentType "application/json" -TimeoutSec 30
    
    if ($routeResponse.trip.status -eq 0) {
        Write-Host "✅ Rota calculada com sucesso!" -ForegroundColor Green
        Write-Host "   Distância: $([math]::Round($routeResponse.trip.summary.length, 2)) km" -ForegroundColor Gray
        Write-Host "   Tempo: $([math]::Round($routeResponse.trip.summary.time / 60)) minutos" -ForegroundColor Gray
        Write-Host "   Status: $($routeResponse.trip.status_message)" -ForegroundColor Gray
        
        if ($routeResponse.trip.legs -and $routeResponse.trip.legs[0].shape) {
            $shape = $routeResponse.trip.legs[0].shape
            Write-Host "   Shape encoded: $($shape.Substring(0, [Math]::Min(50, $shape.Length)))..." -ForegroundColor Gray
        }
    } else {
        Write-Host "❌ Erro no cálculo da rota: $($routeResponse.trip.status_message)" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "`n🎉 Todos os testes passaram! O serviço Valhalla está funcionando corretamente." -ForegroundColor Green
    Write-Host "`n💡 Agora pode usar a funcionalidade de geração de rotas no backoffice!" -ForegroundColor Cyan
    
} catch {
    Write-Host "`n❌ Erro no teste: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "`n💡 Verifique se:" -ForegroundColor Yellow
    Write-Host "   - O serviço Valhalla está rodando em http://localhost:8002" -ForegroundColor Gray
    Write-Host "   - A porta 8002 está acessível" -ForegroundColor Gray
    Write-Host "   - Não há firewall bloqueando a conexão" -ForegroundColor Gray
    Write-Host "   - O Docker container do Valhalla está ativo" -ForegroundColor Gray
    
    exit 1
}
