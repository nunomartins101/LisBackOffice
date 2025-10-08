import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface BackupRequest {
  tables: string[]
  format: 'json' | 'csv'
  includeMetadata?: boolean
}

const VALID_TABLES = [
  'users', 'locations', 'stories', 'routes',
  'user_roles', 'categories', 'tags', 'languages', 'location_types',
  'favorites', 'history', 'story_categories', 'story_locations', 
  'story_tags', 'story_languages', 'route_points',
  'location_types_translations', 'tags_translations', 'routes_translations',
  'languages_translations', 'categories_translations', 'location_translations',
  'story_translations'
]

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { tables, format = 'json', includeMetadata = true }: BackupRequest = await req.json()

    if (!tables || tables.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Nenhuma tabela especificada' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validar tabelas
    const invalidTables = tables.filter(table => !VALID_TABLES.includes(table))
    if (invalidTables.length > 0) {
      return new Response(
        JSON.stringify({ error: `Tabelas inválidas: ${invalidTables.join(', ')}` }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Exportar dados de cada tabela
    const backupData: Record<string, any[]> = {}
    const errors: string[] = []
    const recordCounts: Record<string, number> = {}

    for (const tableName of tables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(50000) // Limite maior para edge function

        if (error) {
          errors.push(`Erro na tabela ${tableName}: ${error.message}`)
          continue
        }

        backupData[tableName] = data || []
        recordCounts[tableName] = data?.length || 0
      } catch (error) {
        errors.push(`Erro ao acessar tabela ${tableName}: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
      }
    }

    // Gerar resposta baseada no formato
    if (format === 'json') {
      const response = {
        success: true,
        exportDate: new Date().toISOString(),
        tables: tables,
        recordCounts: recordCounts,
        errors: errors,
        data: backupData
      }

      return new Response(
        JSON.stringify(response, null, 2),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename="backup-${new Date().toISOString().split('T')[0]}.json"`
          }
        }
      )
    } else {
      // CSV format
      const csvLines: string[] = []
      
      if (includeMetadata) {
        csvLines.push('# Backup Export')
        csvLines.push(`# Data: ${new Date().toISOString()}`)
        csvLines.push(`# Tabelas: ${tables.join(', ')}`)
        csvLines.push(`# Total de registos: ${Object.values(recordCounts).reduce((a, b) => a + b, 0)}`)
        csvLines.push('')
      }
      
      for (const [tableName, data] of Object.entries(backupData)) {
        if (data.length === 0) continue
        
        if (includeMetadata) {
          csvLines.push(`# Tabela: ${tableName}`)
          csvLines.push(`# Registos: ${data.length}`)
        }
        
        // Headers da tabela
        const headers = Object.keys(data[0])
        csvLines.push(`table_name,${headers.join(',')}`)
        
        // Dados
        data.forEach(row => {
          const values = headers.map(header => {
            const value = row[header]
            if (value === null || value === undefined) return ''
            if (typeof value === 'object') return JSON.stringify(value)
            return String(value).replace(/"/g, '""') // Escape quotes
          })
          csvLines.push(`${tableName},"${values.join('","')}"`)
        })
        
        csvLines.push('') // Linha em branco entre tabelas
      }
      
      return new Response(
        csvLines.join('\n'),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="backup-${new Date().toISOString().split('T')[0]}.csv"`
          }
        }
      )
    }

  } catch (error) {
    console.error('Backup error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Erro interno do servidor durante o backup',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

