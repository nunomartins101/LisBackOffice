# Importação de Localizações via Excel

## Visão Geral

Sistema de importação em lote de localizações através de ficheiros Excel (.xlsx). Permite carregar localizações com traduções numa única operação.

## Estrutura de Dados

### Tabelas Envolvidas

1. **`locations`** - Dados principais da localização
   - `id` (UUID, gerado automaticamente)
   - `latitude` (number)
   - `longitude` (number)
   - `radius` (number, metros)
   - `is_active` (boolean)
   - `is_free` (boolean)
   - `icon` (string, opcional)
   - `color` (hex: #RRGGBB, opcional)
   - `type_id` (FK → location_types.id, opcional)

2. **`location_translations`** - Traduções das localizações
   - `location_id` (FK → locations.id)
   - `language_id` (FK → languages.id)
   - `name` (string)
   - `description` (string, opcional)
   - `address` (string, opcional)
   - `city` (string, opcional)
   - `country` (string, opcional)

## Formato do Excel

### Colunas Obrigatórias

| Coluna | Tipo | Descrição | Exemplo |
|--------|------|-----------|---------|
| `latitude` | number | Latitude GPS (-90 a 90) | `38.7071` |
| `longitude` | number | Longitude GPS (-180 a 180) | `-9.1359` |
| `name` | string | Nome da localização | `Torre de Belém` |

### Colunas Opcionais

| Coluna | Tipo | Descrição | Exemplo | Padrão |
|--------|------|-----------|---------|---------|
| `radius` | number | Raio em metros (1-10000) | `100` | `100` |
| `type_name` | string | Nome do tipo de localização | `Monumento` | - |
| `description` | string | Descrição da localização | `Monumento histórico` | - |
| `address` | string | Endereço completo | `Av. Brasília` | - |
| `city` | string | Cidade | `Lisboa` | - |
| `country` | string | País | `Portugal` | - |
| `is_active` | boolean | Se a localização está ativa | `TRUE` | `TRUE` |
| `is_free` | boolean | Se o acesso é gratuito | `FALSE` | `FALSE` |
| `icon` | string | Nome do ícone (lucide-react) | `landmark` | - |
| `color` | string | Cor em hexadecimal | `#FF5733` | - |
| `lang` | string | Código do idioma | `pt` | `pt` |

### Exemplo de Excel

| latitude | longitude | name | radius | type_name | description | address | city | country | is_active | is_free | icon | color | lang |
|----------|-----------|------|--------|-----------|-------------|---------|------|---------|-----------|---------|------|-------|------|
| 38.6916 | -9.2158 | Torre de Belém | 150 | Monumento | Monumento histórico à beira do Tejo | Av. Brasília | Lisboa | Portugal | TRUE | FALSE | landmark | #FF5733 | pt |
| 38.7139 | -9.1394 | Castelo de São Jorge | 200 | Castelo | Castelo medieval no topo da colina | Rua de Santa Cruz do Castelo | Lisboa | Portugal | TRUE | FALSE | castle | #3498DB | pt |
| 38.7078 | -9.1365 | Praça do Comércio | | Praça | Principal praça de Lisboa | Praça do Comércio | Lisboa | Portugal | TRUE | TRUE | map-pin | #2ECC71 | pt |

**Nota:** Na 3ª linha, `radius` está vazio → sistema usará **100 metros** como padrão.

## Como Usar

### 1. Aceder à Página de Importação

Navegar para: **Importar** → **Tab "Localizações"**

### 2. Descarregar Template

1. Clicar no botão **"Template Excel"**
2. Abre-se ficheiro `template_localizacoes.xlsx` com exemplos
3. Editar/adicionar linhas conforme necessário

### 3. Carregar Ficheiro

**Opção A**: Arrastar ficheiro para a zona de upload

**Opção B**: Clicar na zona de upload e selecionar ficheiro

### 4. Pré-visualização

- Sistema mostra tabela com todas as localizações a importar
- Validações visuais (coordenadas, raio, estados)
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

✅ **Campos obrigatórios** - `name`, `latitude`, `longitude`

✅ **Latitude** - Deve estar entre -90 e 90

✅ **Longitude** - Deve estar entre -180 e 180

✅ **Radius** (se preenchido) - Deve estar entre 1 e 10000 metros

✅ **Formato de cor** (se preenchida) - Deve ser hexadecimal válido (#RRGGBB)

✅ **Tipo de localização** (se preenchido) - Deve existir na tabela `location_types`

✅ **Idioma** - Deve existir na tabela `languages`

✅ **Tipo de dados** - `is_active` e `is_free` convertidos para boolean

## Fluxo Técnico

```typescript
Para cada linha do Excel:
  1. Validar campos obrigatórios (name, latitude, longitude)
  2. Validar limites de coordenadas
  3. Validar raio (se preenchido)
  4. Validar formato de cor (se preenchida)
  5. Obter language_id através do código (pt, en)
  6. Obter type_id através do nome do tipo (se preenchido)
  7. Inserir em 'locations':
     - latitude, longitude, radius, is_active, is_free, icon, color, type_id
     - Retorna: location_id (UUID gerado)
  8. Inserir em 'location_translations':
     - location_id, language_id, name, description, address, city, country
  9. Registar resultado (sucesso/erro)
```

## Gestão de IDs

### Location ID
- ❌ **Não incluir** no Excel
- ✅ Gerado automaticamente pelo Supabase (UUID)
- ✅ Retornado após inserção e usado nas traduções

### Language ID
- ❌ **Não incluir** no Excel
- ✅ Usar código (`lang: 'pt'`)
- ✅ Sistema faz lookup automático na tabela `languages`

### Type ID
- ❌ **Não incluir** no Excel
- ✅ Usar nome do tipo (`type_name: 'Monumento'`)
- ✅ Sistema faz lookup automático na tabela `location_types`

## Valores Padrão

| Campo | Valor Padrão | Se não preenchido |
|-------|--------------|-------------------|
| `radius` | `100` | Usa 100 metros |
| `is_active` | `TRUE` | Localização ativa |
| `is_free` | `FALSE` | Acesso não gratuito |
| `lang` | `'pt'` | Português |
| `description` | `''` | String vazia |
| `address` | `''` | String vazia |
| `city` | `''` | String vazia |
| `country` | `''` | String vazia |

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| Latitude inválida | Fora do intervalo -90 a 90 | Verificar coordenadas GPS |
| Longitude inválida | Fora do intervalo -180 a 180 | Verificar coordenadas GPS |
| Raio inválido | Menor que 1 ou maior que 10000 | Usar valor entre 1 e 10000 metros |
| Cor inválida | Formato incorreto | Usar `#RRGGBB` (ex: `#FF5733`) |
| Tipo não encontrado | Nome não existe na BD | Verificar tabela `location_types` |
| Idioma não encontrado | Código não existe na BD | Verificar tabela `languages` |
| Campos em falta | Colunas obrigatórias vazias | Preencher `name`, `latitude`, `longitude` |

## Boas Práticas

1. **Começar pequeno** - Testar com 2-3 localizações primeiro
2. **Usar template** - Garantir estrutura correta
3. **Verificar preview** - Confirmar dados antes de importar
4. **Um idioma de cada vez** - Simplifica importação inicial
5. **Validar coordenadas** - Usar Google Maps ou similar para confirmar
6. **Raio adequado** - Considerar tamanho real do local (pequenos: 50m, grandes: 200m+)
7. **Criar tipos primeiro** - Assegurar que tipos de localização existem antes de importar

## Tipos de Localização

Antes de importar localizações com `type_name`, certifique-se que os tipos existem:

1. Ir para **Definições** → **Tipos de Localização**
2. Criar tipos necessários (ex: Monumento, Praça, Castelo, Museu, etc.)
3. Depois fazer importação de localizações

## Próximos Passos

Para adicionar múltiplos idiomas:
- Opção 1: Importar ficheiro separado para cada idioma
- Opção 2: Expandir Excel com colunas `name_pt`, `name_en`, etc.

## Ficheiros do Sistema

- **Hook**: `src/hooks/useImportLocations.ts`
- **Componente**: `src/components/import/ImportLocations.tsx`
- **Página**: `src/app/import/ImportContent.tsx`

## Exemplo Completo

Ficheiro Excel com 3 localizações em Lisboa:

```
latitude    longitude    radius  name                    type_name   description                             city      country    is_active  is_free  icon       color     lang
38.6916    -9.2158      150     Torre de Belém          Monumento   Monumento histórico à beira do Tejo     Lisboa    Portugal   TRUE       FALSE    landmark   #FF5733   pt
38.7139    -9.1394      200     Castelo de São Jorge    Castelo     Castelo medieval no topo da colina      Lisboa    Portugal   TRUE       FALSE    castle     #3498DB   pt
38.7078    -9.1365      50      Praça do Comércio       Praça       Principal praça de Lisboa               Lisboa    Portugal   TRUE       TRUE     map-pin    #2ECC71   pt
```

Resultado esperado: 3 localizações importadas com sucesso! ✅

