# 🐳 Docker Setup - Backoffice (DESENVOLVIMENTO)

Este guia explica como executar a aplicação backoffice usando Docker Desktop em **modo de desenvolvimento** com hot reload.

> ⚠️ **Nota**: Esta configuração é apenas para desenvolvimento. Para produção, usar outro método de deploy.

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
# Executa em modo desenvolvimento com hot reload
.\docker-run.ps1

# Força rebuild da imagem e executa
.\docker-run.ps1 -Build
```

### 3. Aceder à Aplicação

A aplicação estará disponível em: **http://localhost:3000**

✅ **Hot Reload Ativo**: Alterações nos ficheiros serão automaticamente refletidas no browser!

## 📜 Scripts Disponíveis

### `docker-run.ps1`
Inicia a aplicação no Docker em modo desenvolvimento.

**Parâmetros:**
- `-Build`: Força rebuild da imagem Docker
- `-Help`: Mostra ajuda

**Exemplos:**
```powershell
.\docker-run.ps1                    # Inicia em modo desenvolvimento
.\docker-run.ps1 -Build             # Força rebuild e inicia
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
├── Dockerfile.dev          # Configuração para desenvolvimento
├── Dockerfile              # Configuração para produção (não usado)
├── docker-compose.yml      # Configuração de serviços (desenvolvimento)
├── .dockerignore           # Ficheiros a ignorar no build
├── env.docker.example      # Exemplo de variáveis de ambiente
├── docker-run.ps1          # Script para iniciar
├── docker-stop.ps1         # Script para parar
├── docker-logs.ps1         # Script para ver logs
└── DOCKER_README.md        # Este ficheiro
```

## 🔥 Como Funciona o Hot Reload

O Docker está configurado para montar o diretório local dentro do container:
- Alterações em ficheiros `.tsx`, `.ts`, `.css` são detetadas automaticamente
- O Next.js recompila e atualiza o browser automaticamente
- `node_modules` e `.next` são volumes separados para performance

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

## 🚀 Para Produção

⚠️ **Esta configuração Docker NÃO é para produção!**

Para produção, considera:
- Vercel (recomendado para Next.js)
- Build standalone com `Dockerfile` de produção
- Outro serviço de hosting otimizado para Next.js

## 📞 Suporte

Se encontrares problemas:

1. Verifica os logs: `.\docker-logs.ps1 -Follow`
2. Confirma que todas as variáveis de ambiente estão definidas
3. Verifica se o Docker Desktop está a correr
4. Tenta rebuild: `.\docker-run.ps1 -Build`

