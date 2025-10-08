# 🐳 Docker Setup - Backoffice

Este guia explica como executar a aplicação backoffice usando Docker Desktop.

## 📋 Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e a correr
- PowerShell (Windows)
- Chave de serviço do Supabase (SUPABASE_SERVICE_ROLE_KEY)

## 🚀 Início Rápido

### 1. Configurar Variáveis de Ambiente

```powershell
# Copia o ficheiro de exemplo
Copy-Item env.docker.example .env

# Edita o ficheiro .env com as tuas configurações
notepad .env
```

**IMPORTANTE**: Adiciona a tua `SUPABASE_SERVICE_ROLE_KEY` no ficheiro `.env`. Podes encontrá-la em:
- Supabase Dashboard → Project Settings → API → Project API keys → service_role secret

### 2. Executar a Aplicação

```powershell
# Executa em modo desenvolvimento (padrão)
.\docker-run.ps1

# Ou executa em modo produção
.\docker-run.ps1 -Mode prod

# Ou força rebuild da imagem
.\docker-run.ps1 -Build
```

### 3. Aceder à Aplicação

A aplicação estará disponível em: **http://localhost:3000**

## 📜 Scripts Disponíveis

### `docker-run.ps1`
Inicia a aplicação no Docker.

**Parâmetros:**
- `-Mode <dev|prod>`: Modo de execução (padrão: dev)
- `-Build`: Força rebuild da imagem Docker
- `-Help`: Mostra ajuda

**Exemplos:**
```powershell
.\docker-run.ps1                    # Modo desenvolvimento
.\docker-run.ps1 -Mode prod         # Modo produção
.\docker-run.ps1 -Build             # Força rebuild
```

### `docker-stop.ps1`
Para a aplicação e remove containers.

```powershell
.\docker-stop.ps1
```

### `docker-logs.ps1`
Visualiza logs da aplicação.

**Parâmetros:**
- `-Follow`: Segue logs em tempo real
- `-Lines <número>`: Número de linhas a mostrar (padrão: 100)

**Exemplos:**
```powershell
.\docker-logs.ps1                   # Últimas 100 linhas
.\docker-logs.ps1 -Follow           # Segue em tempo real
.\docker-logs.ps1 -Lines 50         # Últimas 50 linhas
```

## 🔧 Comandos Docker Manuais

Se preferires usar comandos Docker diretamente:

```powershell
# Construir e executar
docker-compose up --build

# Executar em background
docker-compose up -d

# Ver logs
docker-compose logs -f backoffice

# Parar
docker-compose down

# Parar e remover imagens
docker-compose down --rmi all
```

## 🏗️ Estrutura dos Ficheiros Docker

```
backoffice/
├── Dockerfile              # Configuração da imagem Docker
├── docker-compose.yml      # Orquestração dos serviços
├── .dockerignore           # Ficheiros a ignorar no build
├── env.docker.example      # Exemplo de variáveis de ambiente
├── docker-run.ps1          # Script para iniciar
├── docker-stop.ps1         # Script para parar
├── docker-logs.ps1         # Script para ver logs
└── DOCKER_README.md        # Este ficheiro
```

## 🐛 Resolução de Problemas

### Docker não está a correr
```powershell
# Verificar se Docker está a correr
docker info
```

### Erro de permissões
Executa o PowerShell como Administrador.

### Porta 3000 ocupada
```powershell
# Verificar que processo está a usar a porta 3000
netstat -ano | findstr :3000

# Ou altera a porta no docker-compose.yml
ports:
  - "3001:3000"  # Usa porta 3001 em vez de 3000
```

### Problemas com variáveis de ambiente
1. Verifica se o ficheiro `.env` existe
2. Confirma que `SUPABASE_SERVICE_ROLE_KEY` está definida
3. Reinicia os containers: `docker-compose restart`

### Limpar cache do Docker
```powershell
# Limpar tudo (cuidado - remove todas as imagens não utilizadas)
docker system prune -a

# Limpar apenas imagens da aplicação
docker-compose down --rmi all
```

## 🔒 Segurança

- Nunca commites o ficheiro `.env` com chaves reais
- Usa variáveis de ambiente para dados sensíveis
- Em produção, considera usar Docker Secrets

## 📈 Monitorização

### Ver recursos utilizados
```powershell
docker stats
```

### Ver processos em execução
```powershell
docker-compose ps
```

### Entrar no container para debug
```powershell
docker-compose exec backoffice sh
```

## 🚀 Deploy em Produção

Para deploy em produção:

1. Configura variáveis de ambiente de produção
2. Usa `docker-compose --profile production up -d`
3. Configura um reverse proxy (nginx incluído no docker-compose.yml)
4. Configura SSL/TLS
5. Configura backup da base de dados

## 📞 Suporte

Se encontrares problemas:

1. Verifica os logs: `.\docker-logs.ps1 -Follow`
2. Confirma que todas as variáveis de ambiente estão definidas
3. Verifica se o Docker Desktop está a correr
4. Tenta rebuild: `.\docker-run.ps1 -Build`

