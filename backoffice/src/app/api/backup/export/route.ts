import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pgupjxuwxsqvlaleixrw.supabase.co'

interface BackupRequest {
  tables: string[]
  format: 'json' | 'csv'
}

export async function POST(request: NextRequest) {
  try {
    // Verificar se service role key está configurada
    const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!SUPABASE_SERVICE_KEY) {
      return NextResponse.json(
        { 
          error: 'Service role key não configurada. Use a API simples.',
          fallbackUrl: '/api/backup/export-simple'
        },
        { status: 503 }
      )
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    const { tables, format }: BackupRequest = await request.json()

    if (!tables || tables.length === 0) {
      return NextResponse.json(
        { error: 'Nenhuma tabela especificada' },
        { status: 400 }
      )
    }

    if (!['json', 'csv'].includes(format)) {
      return NextResponse.json(
        { error: 'Formato inválido. Use "json" ou "csv"' },
        { status: 400 }
      )
    }

    // Validar se as tabelas existem
    const validTables = [
      'users', 'locations', 'stories', 'routes',
      'user_roles', 'categories', 'tags', 'languages', 'location_types',
      'favorites', 'history', 'story_categories', 'story_locations', 
      'story_tags', 'story_languages', 'route_points',
      'location_types_translations', 'tags_translations', 'routes_translations',
      'languages_translations', 'categories_translations', 'location_translations',
      'story_translations'
    ]

    const invalidTables = tables.filter(table => !validTables.includes(table))
    if (invalidTables.length > 0) {
      return NextResponse.json(
        { error: `Tabelas inválidas: ${invalidTables.join(', ')}` },
        { status: 400 }
      )
    }

    // Exportar dados de cada tabela
    const backupData: Record<string, unknown[]> = {}
    const errors: string[] = []

    for (const tableName of tables) {
      try {
        console.log(`Exportando tabela: ${tableName}`)
        
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(10000) // Limite de segurança

        if (error) {
          console.error(`Erro na tabela ${tableName}:`, error)
          errors.push(`Erro na tabela ${tableName}: ${error.message}`)
          backupData[tableName] = []
          continue
        }

        backupData[tableName] = data || []
        console.log(`Tabela ${tableName}: ${data?.length || 0} registos exportados`)
      } catch (error) {
        console.error(`Erro ao acessar tabela ${tableName}:`, error)
        errors.push(`Erro ao acessar tabela ${tableName}: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
        backupData[tableName] = []
      }
    }

    if (errors.length > 0) {
      console.warn('Erros durante backup:', errors)
    }

    // Verificar se pelo menos uma tabela tem dados
    const hasData = Object.values(backupData).some(data => data.length > 0)
    if (!hasData && errors.length > 0) {
      return NextResponse.json(
        { error: `Nenhum dado encontrado. Erros: ${errors.join('; ')}` },
        { status: 400 }
      )
    }

    // Gerar arquivo baseado no formato
    let fileContent: string
    let mimeType: string
    let fileExtension: string

    if (format === 'json') {
      const backupMetadata = {
        success: true,
        exportDate: new Date().toISOString(),
        tables: tables,
        recordCounts: Object.entries(backupData).reduce((acc, [table, data]) => {
          acc[table] = data.length
          return acc
        }, {} as Record<string, number>),
        errors: errors,
        data: backupData
      }
      
      fileContent = JSON.stringify(backupMetadata, null, 2)
      mimeType = 'application/json'
      fileExtension = 'json'
    } else {
      // CSV - criar um arquivo com todas as tabelas
      const csvLines: string[] = []
      
      // Header com metadados
      csvLines.push('# Backup Export')
      csvLines.push(`# Data: ${new Date().toISOString()}`)
      csvLines.push(`# Tabelas: ${tables.join(', ')}`)
      csvLines.push('')
      
      for (const [tableName, data] of Object.entries(backupData)) {
        if (data.length === 0) continue
        
        csvLines.push(`# Tabela: ${tableName}`)
        csvLines.push(`# Registos: ${data.length}`)
        
        // Headers da tabela
        const firstRow = data[0] as Record<string, unknown>
        const headers = Object.keys(firstRow)
        csvLines.push(`table_name,${headers.join(',')}`)
        
        // Dados
        data.forEach(rowAny => {
          const row = rowAny as Record<string, unknown>
          const values = headers.map((header: string) => {
            const value = row[header]
            if (value === null || value === undefined) return ''
            if (typeof value === 'object') return JSON.stringify(value)
            return String(value).replace(/"/g, '""') // Escape quotes
          })
          csvLines.push(`${tableName},"${values.join('","')}"`)
        })
        
        csvLines.push('') // Linha em branco entre tabelas
      }
      
      fileContent = csvLines.join('\n')
      mimeType = 'text/csv'
      fileExtension = 'csv'
    }

    // Retornar arquivo para download
    return new NextResponse(fileContent, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename="backup-${new Date().toISOString().split('T')[0]}.${fileExtension}"`,
        'Cache-Control': 'no-cache'
      }
    })

  } catch (error) {
    console.error('Backup export error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro interno do servidor durante o backup' },
      { status: 500 }
    )
  }
}
