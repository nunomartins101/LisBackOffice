import { NextRequest, NextResponse } from 'next/server'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pgupjxuwxsqvlaleixrw.supabase.co'
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBndXBqeHV3eHNxdmxhbGVpeHJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUwMTQ3NDYsImV4cCI6MjA3MDU5MDc0Nn0.x8DhMoa1H6xE5UU_ecm-RaU-rB-BaOBzRZxmqSEVJpM'

interface BackupRequest {
  tables: string[]
  format: 'json' | 'csv'
}

export async function POST(request: NextRequest) {
  try {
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

    // Usar as APIs existentes para obter dados
    const backupData: Record<string, unknown[]> = {}
    const errors: string[] = []

    for (const tableName of tables) {
      try {
        console.log(`Exportando tabela: ${tableName}`)
        
        // Usar as APIs existentes baseadas no nome da tabela
        let apiUrl = ''
        switch (tableName) {
          case 'languages':
            apiUrl = `${SUPABASE_URL}/functions/v1/languages?lang=pt&page=1&limit=10000`
            break
          case 'location_types':
            apiUrl = `${SUPABASE_URL}/functions/v1/location_types?lang=pt&page=1&limit=10000`
            break
          case 'tags':
            apiUrl = `${SUPABASE_URL}/functions/v1/tags?lang=pt&page=1&limit=10000`
            break
          case 'categories':
            apiUrl = `${SUPABASE_URL}/functions/v1/categories?lang=pt&page=1&limit=10000`
            break
          case 'locations':
            apiUrl = `${SUPABASE_URL}/functions/v1/locations?lang=pt&page=1&limit=10000`
            break
          case 'stories':
            apiUrl = `${SUPABASE_URL}/functions/v1/stories?lang=pt&page=1&limit=10000`
            break
          case 'users':
            apiUrl = `${SUPABASE_URL}/functions/v1/users?lang=pt&page=1&limit=10000`
            break
          default:
            errors.push(`Tabela ${tableName} não suportada via API existente`)
            backupData[tableName] = []
            continue
        }

        if (apiUrl) {
          const response = await fetch(apiUrl, {
            headers: {
              'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json'
            }
          })

          if (!response.ok) {
            errors.push(`Erro na tabela ${tableName}: ${response.status}`)
            backupData[tableName] = []
            continue
          }

          const data = await response.json()
          backupData[tableName] = data.data || data || []
          console.log(`Tabela ${tableName}: ${backupData[tableName].length} registos exportados`)
        }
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



