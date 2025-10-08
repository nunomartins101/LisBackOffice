# Script PowerShell para executar a aplicacao backoffice no Docker
# Executa com privilegios de administrador se necessario

param(
    [string]$Mode = "dev",
    [switch]$Build = $false,
    [switch]$Help = $false
)

if ($Help) {
    Write-Host "Uso: .\docker-run.ps1 [-Mode <dev|prod>] [-Build] [-Help]"
    Write-Host ""
    Write-Host "Parametros:"
    Write-Host "  -Mode    Modo de execucao: dev (desenvolvimento) ou prod (producao) [padrao: dev]"
    Write-Host "  -Build   Forca rebuild da imagem Docker"
    Write-Host "  -Help    Mostra esta ajuda"
    Write-Host ""
    Write-Host "Exemplos:"
    Write-Host "  .\docker-run.ps1                    # Executa em modo desenvolvimento"
    Write-Host "  .\docker-run.ps1 -Mode prod         # Executa em modo producao"
    Write-Host "  .\docker-run.ps1 -Build             # Forca rebuild e executa"
    exit 0
}

# Verificar se o Docker esta a correr
try {
    docker info | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Docker nao esta a correr"
    }
} catch {
    Write-Host "Erro: Docker nao esta a correr ou nao esta instalado." -ForegroundColor Red
    Write-Host "Por favor, inicia o Docker Desktop e tenta novamente." -ForegroundColor Yellow
    exit 1
}

# Verificar se existe o ficheiro .env
if (-not (Test-Path ".env")) {
    Write-Host "Ficheiro .env nao encontrado." -ForegroundColor Yellow
    Write-Host "Criando .env a partir do env.docker.example..." -ForegroundColor Yellow
    
    if (Test-Path "env.docker.example") {
        Copy-Item "env.docker.example" ".env"
        Write-Host "Ficheiro .env criado. Por favor, edita-o com as tuas configuracoes." -ForegroundColor Green
        Write-Host "IMPORTANTE: Adiciona a tua SUPABASE_SERVICE_ROLE_KEY no ficheiro .env" -ForegroundColor Red
        Read-Host "Pressiona Enter para continuar apos editares o .env"
    } else {
        Write-Host "Ficheiro env.docker.example nao encontrado!" -ForegroundColor Red
        exit 1
    }
}

Write-Host "Iniciando aplicacao backoffice no Docker..." -ForegroundColor Green

# Parar containers existentes
Write-Host "Parando containers existentes..." -ForegroundColor Yellow
docker-compose down

# Build se solicitado ou se a imagem nao existir
if ($Build -or -not (docker images -q backoffice-backoffice)) {
    Write-Host "Construindo imagem Docker..." -ForegroundColor Yellow
    docker-compose build --no-cache
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Erro ao construir a imagem Docker!" -ForegroundColor Red
        exit 1
    }
}

# Executar baseado no modo
if ($Mode -eq "prod") {
    Write-Host "Executando em modo producao..." -ForegroundColor Green
    docker-compose --profile production up -d
} else {
    Write-Host "Executando em modo desenvolvimento..." -ForegroundColor Green
    docker-compose up -d
}

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "Aplicacao iniciada com sucesso!" -ForegroundColor Green
    Write-Host "A aplicacao esta disponivel em: http://localhost:3000" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Comandos uteis:" -ForegroundColor Yellow
    Write-Host "  docker-compose logs -f backoffice    # Ver logs em tempo real"
    Write-Host "  docker-compose down                  # Parar a aplicacao"
    Write-Host "  docker-compose restart backoffice    # Reiniciar apenas a aplicacao"
    Write-Host ""
} else {
    Write-Host "Erro ao iniciar a aplicacao!" -ForegroundColor Red
    Write-Host "Verifica os logs com: docker-compose logs backoffice" -ForegroundColor Yellow
    exit 1
}