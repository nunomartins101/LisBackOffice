import { useState } from 'react'
import * as XLSX from 'xlsx'
import { languagesApi, locationsApi, locationTypesApi } from '@/lib/api'
import { toast } from 'sonner'

interface LocationRow {
  latitude: number
  longitude: number
  radius?: number
  name: string
  type_name?: string
  description?: string
  address?: string
  city?: string
  country?: string
  is_active?: boolean
  is_free?: boolean
  icon?: string
  color?: string
  lang?: string
}

interface ImportResult {
  success: number
  errors: number
  details: string[]
}

export function useImportLocations() {
  const [isImporting, setIsImporting] = useState(false)
  const [previewData, setPreviewData] = useState<LocationRow[]>([])

  // Parse Excel file and show preview
  const parseExcelFile = async (file: File): Promise<LocationRow[]> => {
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
          
          // Normalize column names and map to LocationRow
          const validatedData = jsonData.map((rawRow) => {
            // Create normalized object
            const normalizedRow: Partial<LocationRow> = {}
            
            // Map columns (case-insensitive and trimmed)
            Object.keys(rawRow).forEach(key => {
              const normalizedKey = key.toLowerCase().trim()
              const value = rawRow[key]
              
              if (normalizedKey === 'latitude') {
                const num = parseFloat(String(value))
                if (!isNaN(num)) normalizedRow.latitude = num
              }
              if (normalizedKey === 'longitude') {
                const num = parseFloat(String(value))
                if (!isNaN(num)) normalizedRow.longitude = num
              }
              if (normalizedKey === 'radius') {
                const num = parseFloat(String(value))
                if (!isNaN(num)) normalizedRow.radius = num
              }
              if (normalizedKey === 'name') normalizedRow.name = String(value).trim()
              if (normalizedKey === 'type_name' || normalizedKey === 'type') {
                normalizedRow.type_name = String(value).trim()
              }
              if (normalizedKey === 'description') normalizedRow.description = String(value).trim()
              if (normalizedKey === 'address') normalizedRow.address = String(value).trim()
              if (normalizedKey === 'city') normalizedRow.city = String(value).trim()
              if (normalizedKey === 'country') normalizedRow.country = String(value).trim()
              if (normalizedKey === 'icon') normalizedRow.icon = String(value).trim()
              if (normalizedKey === 'color') normalizedRow.color = String(value).trim()
              if (normalizedKey === 'lang' || normalizedKey === 'language') {
                normalizedRow.lang = String(value).trim()
              }
              if (normalizedKey === 'is_active' || normalizedKey === 'active') {
                const strValue = String(value).toLowerCase().trim()
                normalizedRow.is_active = strValue === 'true' || strValue === '1' || strValue === 'yes' || strValue === 'sim'
              }
              if (normalizedKey === 'is_free' || normalizedKey === 'free') {
                const strValue = String(value).toLowerCase().trim()
                normalizedRow.is_free = strValue === 'true' || strValue === '1' || strValue === 'yes' || strValue === 'sim'
              }
            })
            
            // Set defaults
            if (!normalizedRow.lang) normalizedRow.lang = 'pt'
            if (!normalizedRow.radius) normalizedRow.radius = 100
            if (normalizedRow.is_active === undefined) normalizedRow.is_active = true
            if (normalizedRow.is_free === undefined) normalizedRow.is_free = false
            if (!normalizedRow.description) normalizedRow.description = ''
            if (!normalizedRow.address) normalizedRow.address = ''
            if (!normalizedRow.city) normalizedRow.city = ''
            if (!normalizedRow.country) normalizedRow.country = ''
            
            console.log('✅ Normalized row:', normalizedRow)
            
            return normalizedRow as LocationRow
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
      toast.success(`${data.length} localização(ões) carregada(s) para pré-visualização`)
      return data
    } catch (error) {
      console.error('Error loading preview:', error)
      toast.error('Erro ao carregar ficheiro Excel')
      throw error
    }
  }

  // Import locations to database
  const importLocations = async (rows: LocationRow[]): Promise<ImportResult> => {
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

      // 2. Get location types mapping via API
      const typesResponse = await locationTypesApi.getAll({
        limit: 100,
        lang: 'pt'
      })
      
      const typeMap = new Map(typesResponse.data?.map(t => [t.name, t.id]) || [])

      // 3. Process each row
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        
        try {
          // Validate required fields
          if (!row.name) {
            throw new Error(`Linha ${i + 1}: Campo 'name' é obrigatório`)
          }
          if (row.latitude === undefined || row.latitude === null) {
            throw new Error(`Linha ${i + 1}: Campo 'latitude' é obrigatório`)
          }
          if (row.longitude === undefined || row.longitude === null) {
            throw new Error(`Linha ${i + 1}: Campo 'longitude' é obrigatório`)
          }

          // Validate latitude
          if (row.latitude < -90 || row.latitude > 90) {
            throw new Error(`Linha ${i + 1}: Latitude deve estar entre -90 e 90`)
          }

          // Validate longitude
          if (row.longitude < -180 || row.longitude > 180) {
            throw new Error(`Linha ${i + 1}: Longitude deve estar entre -180 e 180`)
          }

          // Validate radius
          if (row.radius && (row.radius < 1 || row.radius > 10000)) {
            throw new Error(`Linha ${i + 1}: Raio deve estar entre 1 e 10000 metros`)
          }

          // Validate color format (if provided)
          if (row.color && !/^#[0-9A-F]{6}$/i.test(row.color)) {
            throw new Error(`Linha ${i + 1}: Cor inválida (use formato #RRGGBB)`)
          }

          // Verify language exists
          if (!langMap.has(row.lang || 'pt')) {
            throw new Error(`Linha ${i + 1}: Idioma '${row.lang}' não encontrado`)
          }

          // Get type_id if type_name is provided
          let type_id: string | null = null
          if (row.type_name) {
            if (!typeMap.has(row.type_name)) {
              throw new Error(`Linha ${i + 1}: Tipo '${row.type_name}' não encontrado`)
            }
            type_id = typeMap.get(row.type_name) || null
          }

          // Create location via API
          await locationsApi.create({
            latitude: row.latitude,
            longitude: row.longitude,
            radius: row.radius || 100,
            name: row.name,
            description: row.description || '',
            address: row.address || '',
            city: row.city || '',
            country: row.country || '',
            is_active: row.is_active ?? true,
            is_free: row.is_free ?? false,
            icon: row.icon,
            color: row.color,
            type_id: type_id,
            lang: row.lang || 'pt'
          })

          result.success++
          result.details.push(`✓ Linha ${i + 1}: ${row.name}`)
        } catch (error) {
          result.errors++
          const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido'
          result.details.push(`✗ ${errorMsg}`)
          console.error(`Error importing row ${i + 1}:`, error)
        }
      }

      // Show results
      if (result.success > 0) {
        toast.success(`${result.success} localização(ões) importada(s) com sucesso`)
      }
      if (result.errors > 0) {
        toast.error(`${result.errors} erro(s) durante a importação`)
      }

    } catch (error) {
      console.error('Error importing locations:', error)
      toast.error('Erro ao importar localizações')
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
    importLocations,
    clearPreview
  }
}

