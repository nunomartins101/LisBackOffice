# Implementação da Funcionalidade Transit do Valhalla

## Resumo
Implementação da funcionalidade de Transit (transporte público) do Valhalla no modal de rotas do backoffice.

## Data de Implementação
07 de Outubro de 2025

## Alterações Realizadas

### 1. Tipos Atualizados (`valhallaService.ts`)

#### Novos Tipos Adicionados:
- **`TransitOptions`**: Configurações de transporte público
  - `use_bus`: Preferência por autocarros (0.0-1.0)
  - `use_rail`: Preferência por metro/comboio (0.0-1.0)
  - `use_transfers`: Preferência por transbordos (0.0-1.0)
  - `filters`: Filtros para operadores, rotas e paragens

- **`PedestrianOptions`**: Configurações para segmentos a pé
  - `walking_speed`: Velocidade de caminhada (km/h)
  - `transit_start_end_max_distance`: Distância máxima para início/fim (metros)
  - `transit_transfer_max_distance`: Distância máxima para transbordos (metros)

- **`DateTimeRequest`**: Configuração de data/hora
  - `type`: 0 (agora), 1 (partir às), 2 (chegar às)
  - `value`: Data/hora no formato ISO 8601

#### Tipos Atualizados:
- **`ValhallaRouteRequest.costing`**: Adicionado `'multimodal'`
- **`ValhallaRouteRequest.costing_options`**: Agora suporta `transit` e `pedestrian`
- **`ValhallaRouteRequest.date_time`**: Tipagem específica com `DateTimeRequest`
- **`transit_info` em maneuvers**: Tipagem completa com informações de linhas, operadores e horários

### 2. Modal de Rotas (`RouteModal.tsx`)

#### Novos Estados:
```typescript
const [transitOptions, setTransitOptions] = useState({
  use_bus: 1.0,
  use_rail: 1.0,
  use_transfers: 1.0
})
const [departureDateTime, setDepartureDateTime] = useState<string>('')
const [dateTimeType, setDateTimeType] = useState<0 | 1 | 2>(1)
```

#### Interface de Utilizador Adicionada:
1. **Seletor de Tipo de Transporte**: Adicionada opção "🚇 Transporte Público"
2. **Painel de Configuração Transit** (visível apenas quando multimodal selecionado):
   - Seletor de data/hora (Agora/Partir às/Chegar às)
   - Input de data/hora
   - Sliders para preferências:
     - 🚌 Autocarros (0-100%)
     - 🚇 Metro/Comboio (0-100%)
     - 🔄 Transbordos (0-100%)

3. **Visualização de Informações Transit**:
   - Número de transbordos
   - Lista de linhas utilizadas com:
     - Ícone do tipo de transporte (🚊🚇🚆🚌⛴️)
     - Nome/número da linha
     - Destino (headsign)
     - Cor da linha (quando disponível)
     - Operador
     - Horários de partida/chegada

#### Lógica de Geração de Rota:
```typescript
if (selectedTransportType === 'multimodal') {
  routeRequest.costing_options = {
    transit: transitOptions,
    pedestrian: {
      walking_speed: 5.1,
      transit_start_end_max_distance: 2145,
      transit_transfer_max_distance: 800
    }
  }
  
  routeRequest.date_time = {
    type: dateTimeType,
    value: departureDateTime || new Date().toISOString()
  }
}
```

#### Extração de Informações Transit:
```typescript
// Extrai informações de transit_info dos maneuvers
response.trip.legs?.forEach((leg) => {
  leg.maneuvers?.forEach((maneuver) => {
    if (maneuver.transit_info && maneuver.transit_info.type === 'transit') {
      // Extrai e armazena informações da linha
    }
  })
})
```

## Funcionalidades

### 1. Configuração de Preferências
- **Autocarros**: Controla a preferência por rotas de autocarro
- **Metro/Comboio**: Controla a preferência por rotas de metro e comboio
- **Transbordos**: Controla a aceitação de transbordos na rota

### 2. Planeamento Temporal
- **Agora**: Calcula rota para o momento atual
- **Partir às**: Calcula rota para partir numa hora específica
- **Chegar às**: Calcula rota para chegar numa hora específica

### 3. Visualização de Resultados
- Informações de tempo e distância
- Lista de linhas de transporte a utilizar
- Número de transbordos necessários
- Horários de partida e chegada de cada linha
- Operadores de transporte
- Destinos das linhas

## Exemplo de Uso

### 1. Selecionar Tipo de Transporte
```
Tipo de Transporte: 🚇 Transporte Público
```

### 2. Configurar Preferências
```
Quando partir/chegar: Partir às
Data/Hora: 2025-10-07 08:00

Autocarros: 100%
Metro/Comboio: 100%
Transbordos: 80%
```

### 3. Gerar Rota
Clique em "Gerar Rota" e o sistema calculará a melhor rota de transporte público considerando:
- As preferências configuradas
- A data/hora especificada
- Os modos de transporte disponíveis

### 4. Ver Resultado
```
✓ Rota calculada (Transporte Público)
⏱️ 25m | 📏  5.2km

🚇 Linhas de Transporte (1 transbordo)
┌─────────────────────────────────────┐
│ 🚇 Linha Azul → Amadora Este        │
│ Operador: Metro de Lisboa           │
│ Partida: 08:05 • Chegada: 08:15     │
├─────────────────────────────────────┤
│ 🚌 750 → Campo Grande               │
│ Operador: Carris                    │
│ Partida: 08:20 • Chegada: 08:30     │
└─────────────────────────────────────┘
```

## Notas Técnicas

### Requisitos
- Servidor Valhalla configurado com dados de transit (GTFS)
- Dados GTFS atualizados para a região desejada
- Valhalla rodando na porta 8002 (ou configurada)

### Limitações
- Requer dados GTFS válidos e atualizados
- Horários dependem da data/hora especificada
- Cobertura limitada às áreas com dados de transporte público

### Compatibilidade
- Funciona em conjunto com as funcionalidades existentes (pedestrian, auto, bicycle)
- Mantém compatibilidade com rotas existentes
- Estados são resetados corretamente ao limpar ou fechar o modal

## Próximos Passos (Opcionais)

1. **Filtros Avançados**:
   - Filtrar por operadores específicos
   - Excluir/incluir rotas específicas
   - Filtrar por tipo de transporte

2. **Melhorias de UI**:
   - Visualização no mapa das linhas de transporte
   - Marcadores para estações/paragens
   - Linha temporal da viagem

3. **Funcionalidades Adicionais**:
   - Comparação de múltiplas rotas
   - Alertas de atrasos (se API disponível)
   - Favoritar preferências

## Referências
- Arquivo de exemplo: `backoffice/exemplo_integracao_transit.ts`
- Documentação Valhalla: https://valhalla.readthedocs.io/
- GTFS Specification: https://gtfs.org/

