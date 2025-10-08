import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

interface BackupRequest {
  format: 'sql' | 'json' | 'csv'
  includeSchema?: boolean
}

export async function POST(request: NextRequest) {
  try {
    const { format = 'sql', includeSchema = false }: BackupRequest = await request.json()

    // Verificar se service role key está configurada
    const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!SUPABASE_SERVICE_KEY) {
      return NextResponse.json(
        { 
          error: 'Service role key não configurada. Necessária para backup nativo.',
          fallbackUrl: '/api/backup/export-simple'
        },
        { status: 503 }
      )
    }

    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pgupjxuwxsqvlaleixrw.supabase.co'
    
    // Construir string de conexão
    const connectionString = `postgresql://postgres:${SUPABASE_SERVICE_KEY}@db.${SUPABASE_URL.split('//')[1]}:5432/postgres`
    
    // Gerar nome do arquivo
    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `backup-${timestamp}.sql`
    
    try {
      let command: string
      
      if (includeSchema) {
        // Exportar schema + dados
        command = `supabase db dump --db-url "${connectionString}" -f ${filename}`
      } else {
        // Exportar apenas dados
        command = `supabase db dump --db-url "${connectionString}" -f ${filename} --use-copy --data-only`
      }

      console.log('Executando comando Supabase CLI:', command)
      
      // Executar comando
      const { stdout, stderr } = await execAsync(command, {
        timeout: 300000, // 5 minutos timeout
        cwd: process.cwd()
      })

      if (stderr) {
        console.warn('Supabase CLI stderr:', stderr)
      }

      console.log('Supabase CLI stdout:', stdout)

      // Ler o arquivo gerado
      const fs = await import('fs/promises')
      let fileContent: string
      
      try {
        fileContent = await fs.readFile(filename, 'utf-8')
        
        // Remover arquivo temporário
        await fs.unlink(filename)
      } catch (fileError) {
        console.error('Erro ao ler arquivo de backup:', fileError)
        return NextResponse.json(
          { error: 'Erro ao ler arquivo de backup gerado' },
          { status: 500 }
        )
      }

      // Se for JSON ou CSV, converter
      if (format === 'json' || format === 'csv') {
        // Para SQL, retornar como texto
        // Em uma implementação mais avançada, poderia parsear o SQL e converter
        return NextResponse.json(
          { 
            error: 'Conversão para JSON/CSV não implementada para backup nativo. Use formato SQL.',
            suggestion: 'Use format: "sql" para backup nativo completo'
          },
          { status: 400 }
        )
      }

      // Retornar arquivo SQL
      return new NextResponse(fileContent, {
        status: 200,
        headers: {
          'Content-Type': 'application/sql',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-cache'
        }
      })

    } catch (execError: unknown) {
      console.error('Erro ao executar Supabase CLI:', execError)
      
      // Verificar se é erro de comando não encontrado
      if (execError instanceof Error && execError.message.includes('supabase') && execError.message.includes('not found')) {
        return NextResponse.json(
          { 
            error: 'Supabase CLI não instalado. Instale com: npm install -g supabase',
            fallbackUrl: '/api/backup/export-simple'
          },
          { status: 503 }
        )
      }
      
      return NextResponse.json(
        { 
          error: 'Erro ao executar backup nativo',
          details: execError instanceof Error ? execError.message : 'Unknown error',
          fallbackUrl: '/api/backup/export-simple'
        },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Backup native error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}



