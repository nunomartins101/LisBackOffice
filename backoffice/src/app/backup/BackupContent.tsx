'use client'

import { useState, useEffect } from 'react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Download, Database, FileText, Table, AlertCircle, CheckCircle } from 'lucide-react'

interface TableInfo {
  name: string
  category: 'core' | 'lookup' | 'translations' | 'relationships'
  description: string
  estimatedSize: string
}

const TABLES: TableInfo[] = [
  // Tabelas Core
  { name: 'users', category: 'core', description: 'Utilizadores do sistema', estimatedSize: '~1KB' },
  { name: 'locations', category: 'core', description: 'Localizações geográficas', estimatedSize: '~5KB' },
  { name: 'stories', category: 'core', description: 'Histórias e conteúdo', estimatedSize: '~10KB' },
  { name: 'routes', category: 'core', description: 'Rotas definidas', estimatedSize: '~2KB' },
  
  // Tabelas Lookup
  { name: 'user_roles', category: 'lookup', description: 'Roles de utilizadores', estimatedSize: '~0.5KB' },
  { name: 'categories', category: 'lookup', description: 'Categorias de conteúdo', estimatedSize: '~1KB' },
  { name: 'tags', category: 'lookup', description: 'Tags do sistema', estimatedSize: '~1KB' },
  { name: 'languages', category: 'lookup', description: 'Idiomas suportados', estimatedSize: '~0.5KB' },
  { name: 'location_types', category: 'lookup', description: 'Tipos de localização', estimatedSize: '~0.5KB' },
  
  // Tabelas de Relacionamento
  { name: 'favorites', category: 'relationships', description: 'Favoritos dos utilizadores', estimatedSize: '~2KB' },
  { name: 'history', category: 'relationships', description: 'Histórico de reprodução', estimatedSize: '~5KB' },
  { name: 'story_categories', category: 'relationships', description: 'Categorias das histórias', estimatedSize: '~2KB' },
  { name: 'story_locations', category: 'relationships', description: 'Localizações das histórias', estimatedSize: '~3KB' },
  { name: 'story_tags', category: 'relationships', description: 'Tags das histórias', estimatedSize: '~2KB' },
  { name: 'story_languages', category: 'relationships', description: 'Idiomas das histórias', estimatedSize: '~2KB' },
  { name: 'route_points', category: 'relationships', description: 'Pontos das rotas', estimatedSize: '~3KB' },
  
  // Tabelas de Traduções
  { name: 'location_types_translations', category: 'translations', description: 'Traduções dos tipos de localização', estimatedSize: '~2KB' },
  { name: 'tags_translations', category: 'translations', description: 'Traduções das tags', estimatedSize: '~3KB' },
  { name: 'routes_translations', category: 'translations', description: 'Traduções das rotas', estimatedSize: '~2KB' },
  { name: 'languages_translations', category: 'translations', description: 'Traduções dos idiomas', estimatedSize: '~1KB' },
  { name: 'categories_translations', category: 'translations', description: 'Traduções das categorias', estimatedSize: '~3KB' },
  { name: 'location_translations', category: 'translations', description: 'Traduções das localizações', estimatedSize: '~5KB' },
  { name: 'story_translations', category: 'translations', description: 'Traduções das histórias', estimatedSize: '~15KB' },
]

const CATEGORY_LABELS = {
  core: 'Tabelas Principais',
  lookup: 'Tabelas de Referência',
  relationships: 'Tabelas de Relacionamento',
  translations: 'Tabelas de Tradução'
}

const CATEGORY_COLORS = {
  core: 'bg-blue-100 text-blue-800',
  lookup: 'bg-green-100 text-green-800',
  relationships: 'bg-purple-100 text-purple-800',
  translations: 'bg-orange-100 text-orange-800'
}

export default function BackupContent() {
  const [selectedTables, setSelectedTables] = useState<string[]>([])
  const [format, setFormat] = useState<'json' | 'csv' | 'sql'>('json')
  const [backupType, setBackupType] = useState<'simple' | 'native'>('simple')
  const [isExporting, setIsExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState<'idle' | 'exporting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [nativeAvailable, setNativeAvailable] = useState<boolean | null>(null)

  // Verificar se backup nativo está disponível
  useEffect(() => {
    const checkNativeAvailability = async () => {
      try {
        const response = await fetch('/api/backup/export-native', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ format: 'sql', includeSchema: false })
        })
        
        // Se retornar 503, significa que não está configurado
        setNativeAvailable(response.status !== 503)
      } catch {
        setNativeAvailable(false)
      }
    }
    
    checkNativeAvailability()
  }, [])

  const handleTableToggle = (tableName: string) => {
    setSelectedTables(prev => 
      prev.includes(tableName) 
        ? prev.filter(t => t !== tableName)
        : [...prev, tableName]
    )
  }

  const handleSelectCategory = (category: string) => {
    const categoryTables = TABLES.filter(t => t.category === category).map(t => t.name)
    setSelectedTables(prev => {
      const hasAllCategoryTables = categoryTables.every(table => prev.includes(table))
      if (hasAllCategoryTables) {
        return prev.filter(table => !categoryTables.includes(table))
      } else {
        return [...new Set([...prev, ...categoryTables])]
      }
    })
  }

  const handleSelectAll = () => {
    setSelectedTables(prev => 
      prev.length === TABLES.length ? [] : TABLES.map(t => t.name)
    )
  }

  const handleExport = async () => {
    if (selectedTables.length === 0) {
      setErrorMessage('Selecione pelo menos uma tabela para exportar')
      return
    }

    setIsExporting(true)
    setExportStatus('exporting')
    setErrorMessage('')

    try {
      let response: Response
      
      if (backupType === 'native') {
        // Usar backup nativo (todas as tabelas)
        console.log('Usando backup nativo (todas as tabelas)...')
        response = await fetch('/api/backup/export-native', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            format: format === 'sql' ? 'sql' : 'sql', // Native só suporta SQL
            includeSchema: false
          })
        })
      } else {
        // Usar backup simples (tabelas selecionadas)
        // Tentar primeiro a API principal (com service role key)
        response = await fetch('/api/backup/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tables: selectedTables,
            format: format
          })
        })

        // Se falhar (503 = service unavailable), tentar a API simples
        if (!response.ok && response.status === 503) {
          console.log('API principal não disponível (service role key não configurada), usando API simples...')
          response = await fetch('/api/backup/export-simple', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              tables: selectedTables,
              format: format
            })
          })
        } else if (!response.ok) {
          // Se for outro erro, tentar API simples também
          console.log('API principal falhou, tentando API simples...')
          response = await fetch('/api/backup/export-simple', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              tables: selectedTables,
              format: format
            })
          })
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        
        // Se for erro de service role key não configurada, mostrar mensagem específica
        if (backupType === 'native' && errorData.error?.includes('Service role key não configurada')) {
          throw new Error('Backup nativo requer configuração: Service role key + Supabase CLI. Use "Tabelas Selecionadas" para backup imediato.')
        }
        
        throw new Error(errorData.error || `Erro HTTP: ${response.status}`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `backup-${new Date().toISOString().split('T')[0]}.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setExportStatus('success')
    } catch (error) {
      console.error('Export error:', error)
      setExportStatus('error')
      setErrorMessage(error instanceof Error ? error.message : 'Erro desconhecido')
    } finally {
      setIsExporting(false)
    }
  }

  const getCategoryTables = (category: string) => TABLES.filter(t => t.category === category)
  const isCategorySelected = (category: string) => {
    const categoryTables = getCategoryTables(category).map(t => t.name)
    return categoryTables.every(table => selectedTables.includes(table))
  }

  return (
    <AppLayoutWrapper>
      <div className="container mx-auto py-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Backup de Dados</h1>
            <p className="text-gray-600 mt-2">
              Faça backup e download dos dados das tabelas do projeto
            </p>
          </div>
          <div className="flex-shrink-0">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {exportStatus === 'exporting' && (
                  <div className="flex items-center gap-2 text-blue-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span className="text-sm">Exportando...</span>
                  </div>
                )}
                {exportStatus === 'success' && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm">Export concluído!</span>
                  </div>
                )}
                {exportStatus === 'error' && (
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm">Erro: {errorMessage}</span>
                  </div>
                )}
              </div>

        <Button
          onClick={handleExport}
          disabled={isExporting || (backupType === 'simple' && selectedTables.length === 0)}
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          {isExporting 
            ? 'Exportando...' 
            : backupType === 'native' 
              ? 'Fazer Backup Nativo' 
              : 'Fazer Backup'
          }
        </Button>
            </div>
          </div>
        </div>
        
        <div className="space-y-6">
      {/* Configurações de Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Configurações de Export
          </CardTitle>
          <CardDescription>
            Configure o formato e selecione as tabelas para backup
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium">Tipo de Backup:</label>
            <Select 
              value={backupType} 
              onValueChange={(value: string) => setBackupType((value as 'simple' | 'native'))}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="simple">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" />
                    Tabelas Selecionadas
                  </div>
                </SelectItem>
                <SelectItem 
                  value="native"
                >
                  <div className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Todas as Tabelas (Nativo)
                    {nativeAvailable === false && (
                      <span className="text-xs text-red-500 ml-1">(Não configurado)</span>
                    )}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-4">
            <label className="text-sm font-medium">Formato:</label>
            <Select 
              value={format} 
              onValueChange={(value: string) => setFormat((value as 'json' | 'csv' | 'sql'))}
            >
              <SelectTrigger className="w-32" disabled={backupType === 'native'}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="json">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    JSON
                  </div>
                </SelectItem>
                <SelectItem value="csv">
                  <div className="flex items-center gap-2">
                    <Table className="h-4 w-4" />
                    CSV
                  </div>
                </SelectItem>
                <SelectItem value="sql">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" />
                    SQL
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            {backupType === 'native' && (
              <span className="text-xs text-gray-500">Backup nativo só suporta SQL</span>
            )}
          </div>

          {backupType === 'simple' && (
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
              >
                {selectedTables.length === TABLES.length ? 'Desmarcar Todas' : 'Selecionar Todas'}
              </Button>
              <span className="text-sm text-gray-500">
                {selectedTables.length} de {TABLES.length} tabelas selecionadas
              </span>
            </div>
          )}
          
          {backupType === 'native' && (
            <div className={`p-3 rounded-lg ${
              nativeAvailable === false 
                ? 'bg-red-50 border border-red-200' 
                : 'bg-blue-50 border border-blue-200'
            }`}>
              {nativeAvailable === false ? (
                <div>
                  <p className="text-sm text-red-800 font-medium mb-2">
                    ⚠️ Backup Nativo não configurado
                  </p>
                  <p className="text-sm text-red-700 mb-2">
                    Para usar backup nativo, configure:
                  </p>
                  <ul className="text-sm text-red-700 list-disc list-inside space-y-1">
                    <li>Service role key no .env.local</li>
                    <li>Supabase CLI instalado</li>
                  </ul>
                  <p className="text-sm text-red-700 mt-2">
                    Execute: <code className="bg-red-100 px-1 rounded">.\install-supabase-cli.ps1</code>
                  </p>
                </div>
              ) : (
                <p className="text-sm text-blue-800">
                  <strong>Backup Nativo:</strong> Exporta todas as tabelas do banco de dados usando o Supabase CLI nativo.
                  Requer service role key configurada e Supabase CLI instalado.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Seleção por Categoria - só mostrar para backup simples */}
      {backupType === 'simple' && (
        <Card>
        <CardHeader>
          <CardTitle>Seleção por Categoria</CardTitle>
          <CardDescription>
            Selecione categorias inteiras de tabelas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
              <div key={category} className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id={category}
                    checked={isCategorySelected(category)}
                    onCheckedChange={() => handleSelectCategory(category)}
                  />
                  <label htmlFor={category} className="text-sm font-medium">
                    {label}
                  </label>
                </div>
                <div className="text-xs text-gray-500">
                  {getCategoryTables(category).length} tabelas
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      )}

      {/* Lista Detalhada de Tabelas - só mostrar para backup simples */}
      {backupType === 'simple' && (
        <Card>
        <CardHeader>
          <CardTitle>Seleção Detalhada de Tabelas</CardTitle>
          <CardDescription>
            Selecione tabelas específicas para incluir no backup
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
              <div key={category} className="space-y-2">
                <h4 className="font-medium text-sm text-gray-700">{label}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {getCategoryTables(category).map((table) => (
                    <div
                      key={table.name}
                      className="flex items-center space-x-2 p-2 rounded border hover:bg-gray-50"
                    >
                      <Checkbox
                        id={table.name}
                        checked={selectedTables.includes(table.name)}
                        onCheckedChange={() => handleTableToggle(table.name)}
                      />
                      <div className="flex-1 min-w-0">
                        <label htmlFor={table.name} className="text-sm font-medium cursor-pointer">
                          {table.name}
                        </label>
                        <div className="text-xs text-gray-500 truncate">
                          {table.description}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {table.estimatedSize}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${CATEGORY_COLORS[table.category]}`}
                          >
                            {category}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      )}
        </div>
      </div>
    </AppLayoutWrapper>
  )
}
