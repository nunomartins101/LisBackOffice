# Lisbon History Backoffice - Style Guide

Este documento contém todas as definições de UI, cores, tamanhos e estilos utilizados na aplicação Lisbon History Backoffice. Pode ser usado por outras IAs para implementar o mesmo design system em outros projetos.

## 🎨 Sistema de Cores

### Cores Base (CSS Variables)
```css
:root {
  --background: 0 0% 100%
  --foreground: 222.2 84% 4.9%
  --card: 0 0% 100%
  --card-foreground: 222.2 84% 4.9%
  --popover: 0 0% 100%
  --popover-foreground: 222.2 84% 4.9%
  --primary: 221.2 83.2% 53.3%
  --primary-foreground: 210 40% 98%
  --secondary: 210 40% 96%
  --secondary-foreground: 222.2 84% 4.9%
  --muted: 210 40% 96%
  --muted-foreground: 215.4 16.3% 46.9%
  --accent: 210 40% 96%
  --accent-foreground: 222.2 84% 4.9%
  --destructive: 0 84.2% 60.2%
  --destructive-foreground: 210 40% 98%
  --border: 214.3 31.8% 91.4%
  --input: 214.3 31.8% 91.4%
  --ring: 221.2 83.2% 53.3%
  --radius: 0.5rem
}
```

### Cores de Gráficos
```css
--chart-1: 221.2 83.2% 53.3%
--chart-2: 215.4 16.3% 46.9%
--chart-3: 210 40% 96%
--chart-4: 222.2 84% 4.9%
--chart-5: 0 0% 100%
```

### Paleta de Cores Específicas
- **Laranja (Brand)**: `from-orange-500 to-orange-600`
- **Azul (Primary)**: `from-blue-600 to-blue-700`
- **Verde (Success)**: `from-green-600 to-green-700`
- **Vermelho (Danger)**: `from-red-600 to-red-700`
- **Cinza (Neutral)**: `from-gray-600 to-gray-700`

## 📏 Sistema de Espaçamento

### Espaçamentos Customizados
```typescript
spacing: {
  '18': '4.5rem',    // 72px
  '88': '22rem',     // 352px
  '128': '32rem',    // 512px
}
```

### Grid Columns Customizados
```typescript
gridTemplateColumns: {
  '13': 'repeat(13, minmax(0, 1fr))',
  '14': 'repeat(14, minmax(0, 1fr))',
  '15': 'repeat(15, minmax(0, 1fr))',
  '16': 'repeat(16, minmax(0, 1fr))',
}
```

### Max Width Customizado
```typescript
maxWidth: {
  '8xl': '88rem',    // 1408px
  '9xl': '96rem',    // 1536px
}
```

### Z-Index Customizado
```typescript
zIndex: {
  '60': '60',
  '70': '70',
  '80': '80',
  '90': '90',
  '100': '100',
}
```

## 🔘 Componentes de Botão

### Variantes de Botão
```typescript
const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
  }
)
```

### Classes de Botão Customizadas
```css
.btn-primary {
  @apply inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95;
}

.btn-secondary {
  @apply inline-flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95;
}

.btn-danger {
  @apply inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-red-700 hover:to-red-800 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95;
}

.btn-success {
  @apply inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-green-600 to-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-green-700 hover:to-green-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 transform hover:scale-105 active:scale-95;
}
```

## 🏷️ Componentes de Badge

### Variantes de Badge
```typescript
const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
      },
    },
  }
)
```

### Classes de Badge Customizadas
```css
.badge-success {
  @apply bg-green-100 text-green-800 border border-green-200;
}

.badge-warning {
  @apply bg-yellow-100 text-yellow-800 border border-yellow-200;
}

.badge-error {
  @apply bg-red-100 text-red-800 border border-red-200;
}

.badge-info {
  @apply bg-blue-100 text-blue-800 border border-blue-200;
}

.badge-neutral {
  @apply bg-gray-100 text-gray-800 border border-gray-200;
}
```

## 🎭 Componentes de Modal/Dialog

### Estrutura de Modal
```typescript
// Overlay
className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-200"

// Content
className="relative w-full max-w-lg transform overflow-hidden rounded-lg bg-white p-6 text-left align-middle shadow-xl transition-all"

// Header
className="flex flex-col space-y-1.5 text-center sm:text-left"

// Title
className="text-lg font-semibold leading-none tracking-tight"

// Description
className="text-sm text-muted-foreground"

// Footer
className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2"
```

## 📋 Componentes de Formulário

### Input Fields
```css
.form-input {
  @apply block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm;
}

.form-select {
  @apply block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm;
}

.form-textarea {
  @apply block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 px-4 py-3 text-sm resize-none;
}

.form-label {
  @apply block text-sm font-semibold text-gray-700 mb-3;
}
```

### Select Component
```typescript
// Trigger
className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"

// Content
className="absolute top-full z-50 mt-1 w-full rounded-md border bg-white shadow-lg"

// Item
className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
```

## 📊 Componentes de Tabela

### DataTable Styles
```css
.table-container {
  @apply bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden;
}

.table {
  @apply min-w-full divide-y divide-gray-200;
}

.table-header {
  @apply bg-gradient-to-r from-gray-50 to-gray-100;
}

.table-header-cell {
  @apply px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider;
}

.table-body {
  @apply bg-white divide-y divide-gray-100;
}

.table-row {
  @apply hover:bg-gray-50 transition-colors duration-150 group;
}

.table-cell {
  @apply px-6 py-4 whitespace-nowrap text-sm text-gray-900;
}
```

### Pagination Styles
```css
// Pagination Container
className="bg-white rounded-xl border border-gray-100 shadow-sm"

// Active Page Button
className="bg-blue-600 text-white"

// Inactive Page Button
className="text-gray-500 hover:bg-gray-100 hover:text-gray-700"

// Navigation Buttons
className="p-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
```

## 🎯 Componentes de Estatísticas

### StatCard Styles
```css
// Container
className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-all duration-300"

// Icon Container
className="w-12 h-12 rounded-xl flex items-center justify-center"

// Title
className="text-sm font-medium text-gray-600"

// Value
className="text-3xl font-bold text-gray-900"

// Subtitle
className="text-sm text-gray-500"

// Trend Indicator
className="flex items-center space-x-1 text-xs font-medium"
```

## 🔍 Componentes de Filtros

### Filters Styles
```css
// Container
className="bg-white rounded-2xl border border-gray-100 shadow-sm"

// Filter Group
className="bg-white rounded-lg border border-gray-200 p-4"

// Filter Input
className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"

// Active Filter Badge
className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
```

## 🏗️ Layout Components

### AppLayout Styles
```css
// Main Container
className="min-h-screen bg-gray-50 flex"

// Sidebar
className="fixed inset-y-0 left-0 z-50 bg-white shadow-2xl transform transition-all duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0"

// Sidebar Width
// Expanded: w-72 (288px)
// Collapsed: w-20 (80px)

// Logo Container
className="flex h-20 items-center justify-between px-6 border-b border-gray-100"

// Logo Icon
className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg"

// Navigation Item
className="group relative w-full px-4 py-3 rounded-xl transition-all duration-200"

// Active Navigation
className="bg-orange-50 text-orange-700 border border-orange-200 shadow-sm"

// Inactive Navigation
className="text-gray-700 hover:bg-gray-50 hover:text-gray-900"

// Main Content
className="flex-1 py-8 px-4 sm:px-6 lg:px-8 min-w-0"
```

## 🎨 Classes Utilitárias

### Gradientes
```css
.gradient-primary {
  @apply bg-gradient-to-r from-blue-600 to-blue-700;
}

.gradient-secondary {
  @apply bg-gradient-to-r from-gray-600 to-gray-700;
}

.gradient-success {
  @apply bg-gradient-to-r from-green-500 to-green-600;
}

.gradient-warning {
  @apply bg-gradient-to-r from-yellow-500 to-yellow-600;
}

.gradient-danger {
  @apply bg-gradient-to-r from-red-500 to-red-600;
}
```

### Text Gradients
```css
.text-gradient-blue {
  @apply bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent;
}

.text-gradient-purple {
  @apply bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent;
}

.text-gradient-green {
  @apply bg-gradient-to-r from-green-600 to-green-700 bg-clip-text text-transparent;
}
```

### Sombras Customizadas
```css
.shadow-soft {
  box-shadow: 0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04);
}

.shadow-medium {
  box-shadow: 0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.shadow-strong {
  box-shadow: 0 10px 40px -10px rgba(0, 0, 0, 0.15), 0 20px 25px -5px rgba(0, 0, 0, 0.1);
}

.shadow-modern {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

.shadow-modern-lg {
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
}
```

### Efeitos de Hover
```css
.hover-lift {
  @apply transition-all duration-300 hover:shadow-xl hover:-translate-y-1;
}

.hover-glow {
  @apply transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/25;
}

.hover-scale {
  @apply hover:scale-105 transition-transform duration-200;
}

.interactive {
  @apply cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95;
}
```

### Estados de Foco
```css
.focus-ring {
  @apply focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2;
}

.focus-ring-orange {
  @apply focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2;
}
```

### Transições
```css
.transition-smooth {
  @apply transition-all duration-300 ease-out;
}

.transition-bounce {
  @apply transition-all duration-300 ease-bounce;
}
```

## 📱 Responsividade

### Breakpoints
```css
// Tailwind Default Breakpoints
sm: '640px'
md: '768px'
lg: '1024px'
xl: '1280px'
2xl: '1536px'
```

### Texto Responsivo
```css
.text-responsive {
  @apply text-sm sm:text-base lg:text-lg;
}

.text-responsive-lg {
  @apply text-lg sm:text-xl lg:text-2xl;
}

.text-responsive-xl {
  @apply text-xl sm:text-2xl lg:text-3xl;
}
```

## 🎭 Animações

### Estados de Loading
```css
.loading-spinner {
  @apply animate-spin rounded-full border-2 border-gray-200 border-t-blue-600;
}

.skeleton {
  @apply animate-pulse bg-gray-200 rounded-xl;
}
```

### Animações de Entrada
```css
.fade-in {
  @apply opacity-0 animate-pulse duration-200;
}

.slide-in {
  @apply transform translate-y-4 opacity-0 transition-all duration-200;
}

.scale-in {
  @apply transform scale-95 opacity-0 transition-all duration-200;
}
```

## 🎨 Efeitos Visuais

### Glass Effect
```css
.glass {
  @apply bg-white/80 backdrop-blur-md border border-white/20;
}
```

### Scrollbar Customizada
```css
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background-color: #f8fafc;
}

::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 9999px;
}

::-webkit-scrollbar-thumb:hover {
  background-color: #94a3b8;
}
```

## 🔧 Configuração Tailwind

### Content Paths
```typescript
content: [
  "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
  "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
]
```

### Border Radius
```typescript
borderRadius: {
  lg: "var(--radius)",
  md: "calc(var(--radius) - 2px)",
  sm: "calc(var(--radius) - 4px)",
}
```

## 📋 Resumo das Classes Mais Utilizadas

### Layout
- `bg-white` - Fundo branco
- `rounded-2xl` - Bordas arredondadas grandes
- `border border-gray-100` - Borda sutil
- `shadow-sm` - Sombra pequena
- `p-6` - Padding padrão
- `space-y-6` - Espaçamento vertical entre elementos

### Cores de Texto
- `text-gray-900` - Texto principal
- `text-gray-700` - Texto secundário
- `text-gray-500` - Texto terciário
- `text-gray-600` - Texto médio
- `text-white` - Texto branco

### Estados Interativos
- `hover:bg-gray-50` - Hover sutil
- `hover:shadow-lg` - Hover com sombra
- `transition-all duration-200` - Transição suave
- `focus:ring-2 focus:ring-blue-500` - Anel de foco

### Espaçamento
- `px-4 py-3` - Padding horizontal e vertical
- `gap-4` - Espaçamento entre elementos flex
- `space-y-2` - Espaçamento vertical entre filhos
- `mb-4` - Margem inferior

Este documento fornece uma referência completa para implementar o mesmo sistema de design em outros projetos, mantendo a consistência visual e de experiência do usuário.
