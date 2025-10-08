# Funcionalidade de Backup

Esta funcionalidade permite fazer backup e download dos dados das tabelas do projeto Supabase com **duas opções**:

## 🎯 **Tipos de Backup**

### 1. **Backup Simples** (Tabelas Selecionadas)
- ✅ **Funciona sem configuração adicional**
- ✅ **Usa edge functions existentes**
- ✅ **Suporta JSON, CSV, SQL**
- ❌ **Limitado às tabelas com APIs implementadas**

### 2. **Backup Nativo** (Todas as Tabelas)
- ✅ **Exporta TODAS as tabelas do banco**
- ✅ **Usa Supabase CLI nativo**
- ✅ **Backup completo e robusto**
- ⚠️ **Requer configuração adicional**

## Estrutura

### Páginas
- `/backup` - Interface principal para seleção e download de dados

### API Routes
- `/api/backup/export` - API principal (requer service role key)
- `/api/backup/export-simple` - API simples (edge functions existentes)
- `/api/backup/export-native` - API nativa (Supabase CLI)

### Edge Functions
- `supabase/functions/backup/index.ts` - Função serverless para processamento de backup

## Funcionalidades

### 1. Backup Simples
- **Tabelas Suportadas**: languages, categories, tags, location_types, locations, stories, users
- **Formatos**: JSON, CSV, SQL
- **Seleção**: Por categoria ou individual
- **Configuração**: Nenhuma necessária

### 2. Backup Nativo
- **Tabelas**: TODAS as tabelas do banco de dados
- **Formato**: SQL (nativo do PostgreSQL)
- **Seleção**: Automática (todas as tabelas)
- **Configuração**: Service role key + Supabase CLI

## Como Usar

### 1. Acesso à Página
1. Navegue para `/backup` no menu lateral
2. Selecione o formato desejado (JSON ou CSV)
3. Escolha as tabelas para backup

### 2. Seleção de Tabelas
- **Por Categoria**: Marque a categoria para selecionar todas as tabelas
- **Individual**: Marque tabelas específicas
- **Todas**: Use o botão "Selecionar Todas"

### 3. Download
1. Clique em "Fazer Backup"
2. O arquivo será baixado automaticamente
3. Nome do arquivo: `backup-YYYY-MM-DD.{json|csv}`

## Estrutura dos Dados

### Formato JSON
```json
{
  "success": true,
  "exportDate": "2024-01-15T10:30:00.000Z",
  "tables": ["users", "locations"],
  "recordCounts": {
    "users": 150,
    "locations": 75
  },
  "errors": [],
  "data": {
    "users": [...],
    "locations": [...]
  }
}
```

### Formato CSV
```csv
# Backup Export
# Data: 2024-01-15T10:30:00.000Z
# Tabelas: users, locations
# Total de registos: 225

# Tabela: users
# Registos: 150
table_name,id,email,username,...
users,uuid1,user1@example.com,user1,...
```

## Deploy da Edge Function

Para fazer deploy da edge function:

```powershell
# No diretório backoffice
.\deploy-backup-function.ps1
```

Ou manualmente:
```bash
npx supabase@latest functions deploy backup --project-ref pgupjxuwxsqvlaleixrw
```

## Segurança

- Validação de tabelas permitidas
- Limite de registos por tabela (50,000)
- Autenticação via Supabase
- Headers CORS configurados

## Limitações

- Máximo de 50,000 registos por tabela
- Timeout de 30 segundos para edge function
- Tamanho máximo de resposta: 50MB

## Troubleshooting

### Erro de Permissão
- Verifique se o usuário tem permissão para acessar as tabelas
- Confirme se a edge function está deployada

### Erro de Tabela Inválida
- Verifique se a tabela existe no esquema
- Confirme se o nome da tabela está correto

### Erro de Timeout
- Reduza o número de tabelas selecionadas
- Verifique se há muitos registos nas tabelas

## Desenvolvimento

### Adicionar Nova Tabela
1. Adicione o nome da tabela em `VALID_TABLES` na edge function
2. Adicione a tabela em `TABLES` no componente `BackupContent`
3. Teste a exportação

### Modificar Formato
1. Edite a lógica de formatação na edge function
2. Atualize o tipo de conteúdo retornado
3. Teste com diferentes formatos
