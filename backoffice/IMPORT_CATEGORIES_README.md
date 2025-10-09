# Importação de Categorias via Excel

## Visão Geral

Sistema de importação em lote de categorias através de ficheiros Excel (.xlsx). Permite carregar categorias com traduções numa única operação.

## Estrutura de Dados

### Tabelas Envolvidas

1. **`categories`** - Dados principais da categoria
   - `id` (UUID, gerado automaticamente)
   - `icon` (string)
   - `color` (hex: #RRGGBB)
   - `is_active` (boolean)

2. **`categories_translations`** - Traduções das categorias
   - `category_id` (FK → categories.id)
   - `language_id` (FK → languages.id)
   - `name` (string)
   - `description` (string, opcional)

## Formato do Excel

### Colunas Obrigatórias

| Coluna | Tipo | Descrição | Exemplo |
|--------|------|-----------|---------|
| `icon` | string | Nome do ícone (lucide-react) | `building` |
| `color` | string | Cor em hexadecimal | `#FF5733` |
| `is_active` | boolean | Se a categoria está ativa | `TRUE` ou `FALSE` |
| `name` | string | Nome da categoria | `Histórico` |
| `lang` | string | Código do idioma | `pt` ou `en` |

### Colunas Opcionais

| Coluna | Tipo | Descrição | Exemplo |
|--------|------|-----------|---------|
| `description` | string | Descrição da categoria | `Locais históricos de Lisboa` |

### Exemplo de Excel

| icon | color | is_active | name | description | lang |
|------|-------|-----------|------|-------------|------|
| building | #FF5733 | TRUE | Histórico | Locais históricos de Lisboa | pt |
| palette | #3498DB | TRUE | Arte | Obras de arte e cultura | pt |
| music | #2ECC71 | FALSE | Música | Eventos musicais | pt |

## Como Usar

### 1. Aceder à Página de Importação

Navegar para: **Importar** → **Tab "Categorias"**

### 2. Descarregar Template

1. Clicar no botão **"Template Excel"**
2. Abre-se ficheiro `template_categorias.xlsx` com exemplos
3. Editar/adicionar linhas conforme necessário

### 3. Carregar Ficheiro

**Opção A**: Arrastar ficheiro para a zona de upload

**Opção B**: Clicar na zona de upload e selecionar ficheiro

### 4. Pré-visualização

- Sistema mostra tabela com todas as categorias a importar
- Validações visuais (cores, estados)
- Verificar dados antes de confirmar

### 5. Confirmar Importação

1. Clicar em **"Confirmar Importação"**
2. Sistema processa linha a linha
3. Mostra resultado com:
   - Número de sucessos
   - Número de erros
   - Detalhes de cada linha

## Validações

O sistema valida automaticamente:

✅ **Campos obrigatórios** - `name`, `icon`, `color`

✅ **Formato de cor** - Deve ser hexadecimal válido (#RRGGBB)

✅ **Idioma** - Deve existir na tabela `languages`

✅ **Tipo de dados** - `is_active` convertido para boolean

## Fluxo Técnico

```typescript
Para cada linha do Excel:
  1. Validar campos obrigatórios
  2. Validar formato de cor (#RRGGBB)
  3. Obter language_id através do código (pt, en)
  4. Inserir em 'categories':
     - icon, color, is_active
     - Retorna: category_id (UUID gerado)
  5. Inserir em 'categories_translations':
     - category_id, language_id, name, description
  6. Registar resultado (sucesso/erro)
```

## Gestão de IDs

### Category ID
- ❌ **Não incluir** no Excel
- ✅ Gerado automaticamente pelo Supabase (UUID)
- ✅ Retornado após inserção e usado nas traduções

### Language ID
- ❌ **Não incluir** no Excel
- ✅ Usar código (`lang: 'pt'`)
- ✅ Sistema faz lookup automático na tabela `languages`

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| Cor inválida | Formato incorreto | Usar `#RRGGBB` (ex: `#FF5733`) |
| Idioma não encontrado | Código não existe na BD | Verificar tabela `languages` |
| Campos em falta | Colunas obrigatórias vazias | Preencher `name`, `icon`, `color` |

## Boas Práticas

1. **Começar pequeno** - Testar com 2-3 categorias primeiro
2. **Usar template** - Garantir estrutura correta
3. **Verificar preview** - Confirmar dados antes de importar
4. **Um idioma de cada vez** - Simplifica importação inicial
5. **Backup** - Exportar categorias existentes antes de importar

## Próximos Passos

Para adicionar múltiplos idiomas:
- Opção 1: Importar ficheiro separado para cada idioma
- Opção 2: Expandir Excel com colunas `name_pt`, `name_en`, etc.

## Ficheiros do Sistema

- **Hook**: `src/hooks/useImportCategories.ts`
- **Componente**: `src/components/import/ImportCategories.tsx`
- **Página**: `src/app/import/ImportContent.tsx`

