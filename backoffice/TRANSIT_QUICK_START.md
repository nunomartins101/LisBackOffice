# Guia Rápido - Transit no Modal de Rotas

## Como Usar a Funcionalidade de Transporte Público

### Passo 1: Abrir Modal de Rotas
1. Navegue até "Rotas" no menu lateral
2. Clique em "Nova Rota" ou edite uma rota existente

### Passo 2: Selecionar Pontos de Interesse
1. Clique nos pins azuis no mapa para adicionar histórias à rota
2. Adicione pelo menos 2 pontos para criar uma rota
3. Os pontos selecionados ficam verdes

### Passo 3: Configurar Transporte Público
1. Na secção "Geração de Rota", selecione:
   ```
   Tipo de Transporte: 🚇 Transporte Público
   ```

2. Aparecerá o painel "Opções de Transporte Público"

### Passo 4: Definir Data e Hora
Escolha quando quer viajar:
- **Agora**: Rota calculada para o momento atual
- **Partir às**: Define quando quer sair
- **Chegar às**: Define quando quer chegar

Exemplo:
```
Quando partir/chegar: Partir às
Data/Hora: 2025-10-07 09:00
```

### Passo 5: Ajustar Preferências
Use os sliders para definir suas preferências:

- **🚌 Autocarros** (0-100%)
  - 100% = Prefere autocarros
  - 0% = Evita autocarros
  - 50% = Sem preferência

- **🚇 Metro/Comboio** (0-100%)
  - 100% = Prefere metro/comboio
  - 0% = Evita metro/comboio
  - 50% = Sem preferência

- **🔄 Transbordos** (0-100%)
  - 100% = Aceita muitos transbordos (rota mais rápida)
  - 0% = Evita transbordos (rota mais direta)
  - 50% = Equilíbrio

### Passo 6: Gerar Rota
1. Clique em "Gerar Rota"
2. Aguarde o cálculo (alguns segundos)
3. A rota aparecerá no mapa em vermelho

### Passo 7: Ver Detalhes
Após a geração, verá:

```
✓ Rota calculada (Transporte Público)
⏱️ 25m | 📏 5.2km

🚇 Linhas de Transporte (1 transbordo)
┌─────────────────────────────────────────┐
│ 🚇 Linha Azul → Amadora Este            │
│ Operador: Metro de Lisboa               │
│ Partida: 09:05 • Chegada: 09:15         │
├─────────────────────────────────────────┤
│ 🚌 750 → Campo Grande                   │
│ Operador: Carris                        │
│ Partida: 09:20 • Chegada: 09:30         │
└─────────────────────────────────────────┘
```

### Passo 8: Guardar Rota
1. Preencha os campos obrigatórios:
   - Nome da rota
   - Imagem (opcional)
   - Estado (Ativo/Inativo)
   - Gratuito (Sim/Não)

2. Clique em "Criar Rota"
3. Os dados da rota (incluindo informações de transit) são guardados automaticamente

## Cenários de Uso

### Cenário 1: Rota Rápida com Metro
**Objetivo**: Chegar o mais rápido possível usando preferencialmente metro

**Configuração**:
```
Tipo: 🚇 Transporte Público
Quando: Agora
Autocarros: 30%
Metro/Comboio: 100%
Transbordos: 80%
```

**Resultado**: Rota prioritizando metro, aceitando transbordos para velocidade

### Cenário 2: Rota Sem Transbordos
**Objetivo**: Viagem confortável sem mudanças

**Configuração**:
```
Tipo: 🚇 Transporte Público
Quando: Partir às 14:00
Autocarros: 80%
Metro/Comboio: 80%
Transbordos: 10%
```

**Resultado**: Rota tentando evitar transbordos, mesmo que demore mais

### Cenário 3: Só Autocarros
**Objetivo**: Usar apenas autocarros

**Configuração**:
```
Tipo: 🚇 Transporte Público
Quando: Partir às 18:00
Autocarros: 100%
Metro/Comboio: 0%
Transbordos: 50%
```

**Resultado**: Rota usando apenas autocarros

### Cenário 4: Chegar a Tempo
**Objetivo**: Estar num local às 10:00

**Configuração**:
```
Tipo: 🚇 Transporte Público
Quando: Chegar às 10:00
Autocarros: 80%
Metro/Comboio: 80%
Transbordos: 80%
```

**Resultado**: Rota calculada para chegar exatamente às 10:00

## Ícones de Tipos de Transporte

| Ícone | Tipo | Descrição |
|-------|------|-----------|
| 🚇 | Metro | Metro/Metropolitano |
| 🚆 | Rail | Comboio/Trem |
| 🚌 | Bus | Autocarro/Ônibus |
| 🚊 | Tram | Elétrico/Bonde |
| ⛴️ | Ferry | Ferry/Barco |

## Dicas

### ✅ Boas Práticas
- Defina a data/hora para horários de pico para rotas mais realistas
- Use preferências equilibradas (50-80%) para melhores resultados
- Experimente diferentes configurações para comparar rotas
- Verifique os horários de partida/chegada para planear melhor

### ⚠️ Avisos
- Horários dependem dos dados GTFS disponíveis
- Rotas futuras podem não ter horários exatos
- Dados de transporte podem estar desatualizados
- Nem todas as regiões têm dados de transit

### 🔧 Resolução de Problemas

**Problema**: "Servidor Valhalla não está disponível"
- **Solução**: Certifique-se que o servidor Valhalla está a correr na porta 8002

**Problema**: Não aparecem linhas de transporte
- **Solução**: Os dados GTFS podem não estar carregados no Valhalla
- **Verificação**: Use rotas em áreas com cobertura conhecida (ex: Lisboa, Porto)

**Problema**: Horários estão errados
- **Solução**: Verifique se os dados GTFS estão atualizados
- **Alternativa**: Use "Agora" para horários em tempo real

**Problema**: Rota calculada é muito longa
- **Solução**: 
  - Aumente a preferência por transbordos
  - Aumente a preferência por metro/comboio
  - Verifique se os pontos estão em áreas servidas por transporte público

## Suporte

Para mais informações:
- Ver `TRANSIT_IMPLEMENTATION.md` para detalhes técnicos
- Ver `exemplo_integracao_transit.ts` para exemplos de código
- Consultar documentação do Valhalla: https://valhalla.readthedocs.io/

