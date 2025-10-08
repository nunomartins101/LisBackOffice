# Script PowerShell para ver logs da aplicacao backoffice no Docker

param(
    [switch]$Follow = $false,
    [int]$Lines = 100
)

Write-Host "Visualizando logs da aplicacao backoffice..." -ForegroundColor Yellow

if ($Follow) {
    Write-Host "Seguindo logs em tempo real (Ctrl+C para sair)..." -ForegroundColor Cyan
    docker-compose logs -f --tail=$Lines backoffice
} else {
    Write-Host "Ultimas $Lines linhas de logs:" -ForegroundColor Cyan
    docker-compose logs --tail=$Lines backoffice
}

Write-Host ""
Write-Host "Dica: Usa -Follow para seguir logs em tempo real" -ForegroundColor Yellow
Write-Host "   Exemplo: .\docker-logs.ps1 -Follow" -ForegroundColor Gray