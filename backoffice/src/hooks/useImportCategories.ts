import { useState } from 'react'
import * as XLSX from 'xlsx'
import { languagesApi, categoriesApi } from '@/lib/api'
import { toast } from 'sonner'

interface CategoryRow {
  icon: string
  color: string
  is_active: boolean
  name: string
  description?: string
  lang: string
}

interface ImportResult {
  success: number
  errors: number
  details: string[]
}

export function useImportCategories() {
  const [isImporting, setIsImporting] = useState(false)
  const [previewData, setPreviewData] = useState<CategoryRow[]>([])

  // Parse Excel file and show preview
  const parseExcelFile = async (file: File): Promise<CategoryRow[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const data = e.target?.result
          const workbook = XLSX.read(data, { type: 'binary' })
          const sheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[sheetName]
          
          // Convert to JSON with raw data
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: false }) as Record<string, unknown>[]
          
          console.log('📊 Raw Excel data:', jsonData)
          
          // Normalize column names and map to CategoryRow
          const validatedData = jsonData.map((rawRow) => {
            // Create normalized object
            const normalizedRow: Partial<CategoryRow> = {}
            
            // Map columns (case-insensitive and trimmed)
            Object.keys(rawRow).forEach(key => {
              const normalizedKey = key.toLowerCase().trim()
              const value = rawRow[key]
              
              if (normalizedKey === 'icon') normalizedRow.icon = String(value).trim()
              if (normalizedKey === 'color') normalizedRow.color = String(value).trim()
              if (normalizedKey === 'name') normalizedRow.name = String(value).trim()
              if (normalizedKey === 'description') normalizedRow.description = String(value).trim()
              if (normalizedKey === 'lang') normalizedRow.lang = String(value).trim()
              if (normalizedKey === 'is_active' || normalizedKey === 'active') {
                const strValue = String(value).toLowerCase().trim()
                normalizedRow.is_active = strValue === 'true' || strValue === '1' || strValue === 'yes' || strValue === 'sim'
              }
            })
            
            // Set defaults
            if (!normalizedRow.lang) normalizedRow.lang = 'pt'
            if (!normalizedRow.description) normalizedRow.description = ''
            if (normalizedRow.is_active === undefined) normalizedRow.is_active = true
            
            console.log('✅ Normalized row:', normalizedRow)
            
            return normalizedRow as CategoryRow
          })
          
          resolve(validatedData)
        } catch (error) {
          console.error('❌ Error parsing Excel:', error)
          reject(error)
        }
      }
      
      reader.onerror = () => reject(new Error('Erro ao ler ficheiro'))
      reader.readAsBinaryString(file)
    })
  }

  // Load preview from Excel
  const loadPreview = async (file: File) => {
    try {
      const data = await parseExcelFile(file)
      setPreviewData(data)
      toast.success(`${data.length} categorias carregadas para pré-visualização`)
      return data
    } catch (error) {
      console.error('Error loading preview:', error)
      toast.error('Erro ao carregar ficheiro Excel')
      throw error
    }
  }

  // Import categories to database
  const importCategories = async (rows: CategoryRow[]): Promise<ImportResult> => {
    setIsImporting(true)
    const result: ImportResult = {
      success: 0,
      errors: 0,
      details: []
    }

    try {
      // 1. Get language ID mapping via API
      const languagesResponse = await languagesApi.getAll({
        limit: 100,
        lang: 'pt'
      })
      
      const langMap = new Map(languagesResponse.data?.map(l => [l.code, l.id]) || [])

      // 2. Process each row
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        
        try {
          // Validate required fields
          if (!row.name || !row.icon || !row.color) {
            throw new Error(`Linha ${i + 1}: Campos obrigatórios em falta (name, icon, color)`)
          }

          // Validate color format
          if (!/^#[0-9A-F]{6}$/i.test(row.color)) {
            throw new Error(`Linha ${i + 1}: Cor inválida (use formato #RRGGBB)`)
          }

          // Verify language exists
          if (!langMap.has(row.lang)) {
            throw new Error(`Linha ${i + 1}: Idioma '${row.lang}' não encontrado`)
          }

          // Create category via API (handles both category and translation)
          await categoriesApi.create({
            icon: row.icon,
            color: row.color,
            is_active: row.is_active ?? true,
            name: row.name,
            description: row.description || '',
            lang: row.lang
          })

          result.success++
          result.details.push(`✓ Linha ${i + 1}: ${row.name}`)
        } catch (error) {
          result.errors++
          const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido'
          result.details.push(`✗ Linha ${i + 1}: ${errorMsg}`)
          console.error(`Error importing row ${i + 1}:`, error)
        }
      }

      // Show results
      if (result.success > 0) {
        toast.success(`${result.success} categoria(s) importada(s) com sucesso`)
      }
      if (result.errors > 0) {
        toast.error(`${result.errors} erro(s) durante a importação`)
      }

    } catch (error) {
      console.error('Error importing categories:', error)
      toast.error('Erro ao importar categorias')
      throw error
    } finally {
      setIsImporting(false)
    }

    return result
  }

  // Clear preview
  const clearPreview = () => {
    setPreviewData([])
  }

  return {
    isImporting,
    previewData,
    loadPreview,
    importCategories,
    clearPreview
  }
}

