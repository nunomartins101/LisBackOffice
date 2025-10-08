# Script PowerShell para configuração inicial do Docker
# Executa este script na primeira vez para configurar tudo

Write-Host "Configuracao inicial do Docker para Backoffice" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Green
Write-Host ""

# Verificar se o Docker está instalado e a correr
Write-Host "Verificando Docker..." -ForegroundColor Yellow
try {
    docker --version | Out-Null
    docker info | Out-Null
    Write-Host "Docker esta instalado e a correr!" -ForegroundColor Green
} catch {
    Write-Host "Docker nao esta instalado ou nao esta a correr!" -ForegroundColor Red
    Write-Host "Por favor, instala o Docker Desktop e tenta novamente." -ForegroundColor Yellow
    Write-Host "Download: https://www.docker.com/products/docker-desktop/" -ForegroundColor Cyan
    exit 1
}

# Verificar se existe .env
Write-Host ""
Write-Host "Configurando variaveis de ambiente..." -ForegroundColor Yellow

if (-not (Test-Path ".env")) {
    if (Test-Path "env.docker.example") {
        Copy-Item "env.docker.example" ".env"
        Write-Host "Ficheiro .env criado a partir do exemplo!" -ForegroundColor Green
    } else {
        Write-Host "Ficheiro env.docker.example nao encontrado!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Ficheiro .env ja existe!" -ForegroundColor Blue
}

# Verificar se SUPABASE_SERVICE_ROLE_KEY está configurada
$envContent = Get-Content ".env" -Raw
if ($envContent -match "SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here") {
    Write-Host ""
    Write-Host "ATENCAO: Precisa de configurar a SUPABASE_SERVICE_ROLE_KEY!" -ForegroundColor Red
    Write-Host "1. Vai ao Supabase Dashboard" -ForegroundColor Yellow
    Write-Host "2. Project Settings -> API -> Project API keys" -ForegroundColor Yellow
    Write-Host "3. Copia a 'service_role secret'" -ForegroundColor Yellow
    Write-Host "4. Edita o ficheiro .env e substitui 'your_service_role_key_here'" -ForegroundColor Yellow
    Write-Host ""
    
    $editNow = Read-Host "Queres editar o ficheiro .env agora? (y/N)"
    if ($editNow -eq "y" -or $editNow -eq "Y") {
        notepad .env
        Write-Host "Ficheiro .env editado!" -ForegroundColor Green
    }
} else {
    Write-Host "SUPABASE_SERVICE_ROLE_KEY parece estar configurada!" -ForegroundColor Green
}

# Verificar se o package-lock.json está sincronizado
Write-Host ""
Write-Host "Verificando dependencias..." -ForegroundColor Yellow
if (Test-Path "package-lock.json") {
    Write-Host "package-lock.json encontrado!" -ForegroundColor Green
} else {
    Write-Host "package-lock.json nao encontrado. Executando npm install..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Erro ao instalar dependencias!" -ForegroundColor Red
        exit 1
    }
    Write-Host "Dependencias instaladas!" -ForegroundColor Green
}

# Mostrar próximos passos
Write-Host ""
Write-Host "Configuracao concluida!" -ForegroundColor Green
Write-Host "======================" -ForegroundColor Green
Write-Host ""
Write-Host "Proximos passos:" -ForegroundColor Yellow
Write-Host "1. Se ainda nao o fizeste, configura a SUPABASE_SERVICE_ROLE_KEY no .env" -ForegroundColor White
Write-Host "2. Executa: .\docker-run.ps1" -ForegroundColor Cyan
Write-Host "3. Acede a aplicacao em: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Comandos uteis:" -ForegroundColor Yellow
Write-Host "  .\docker-run.ps1 -Help     # Ver ajuda" -ForegroundColor Gray
Write-Host "  .\docker-stop.ps1          # Parar aplicacao" -ForegroundColor Gray
Write-Host "  .\docker-logs.ps1 -Follow  # Ver logs em tempo real" -ForegroundColor Gray
Write-Host ""
Write-Host "Documentacao completa: DOCKER_README.md" -ForegroundColor Blue