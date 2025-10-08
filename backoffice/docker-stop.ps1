# Script PowerShell para parar a aplicacao backoffice no Docker

Write-Host "Parando aplicacao backoffice..." -ForegroundColor Yellow

# Parar e remover containers
docker-compose down

if ($LASTEXITCODE -eq 0) {
    Write-Host "Aplicacao parada com sucesso!" -ForegroundColor Green
} else {
    Write-Host "Erro ao parar a aplicacao!" -ForegroundColor Red
    exit 1
}

# Opcao para remover tambem as imagens
$removeImages = Read-Host "Queres remover tambem as imagens Docker? (y/N)"
if ($removeImages -eq "y" -or $removeImages -eq "Y") {
    Write-Host "Removendo imagens Docker..." -ForegroundColor Yellow
    docker-compose down --rmi all
    Write-Host "Imagens removidas!" -ForegroundColor Green
}

Write-Host "Processo concluido!" -ForegroundColor Green