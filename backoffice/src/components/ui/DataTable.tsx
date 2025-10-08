'use client'

import React, { useState, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'

interface Column<T> {
  key: string
  label: string
  render?: (value: unknown, item: T) => React.ReactNode
  sortable?: boolean
  sortAccessor?: (item: T) => string | number | boolean | null | undefined
}

interface DataTableProps<T extends { id: string }> {
  data: T[]
  columns: Column<T>[]
  total: number
  page: number
  limit: number
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  loading?: boolean
  actions?: (item: T) => React.ReactNode
  title?: string
  description?: string
  searchPlaceholder?: string
  onSearch?: (query: string) => void
  onExport?: () => void
}

export const DataTable = React.memo(<T extends { id: string }>({
  data,
  columns,
  total,
  page,
  limit,
  onPageChange,
  onLimitChange,
  loading = false,
  actions,
  title,
  description,
  searchPlaceholder = "Procurar...",
  onSearch,
  onExport
}: DataTableProps<T>) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  // Ensure data is always an array
  const safeData = useMemo(() => Array.isArray(data) ? data : [], [data])

  // Apply client-side sorting when enabled
  const sortedData = useMemo(() => {
    if (!sortKey) return safeData
    const column = columns.find(c => c.key === sortKey)
    if (!column || !column.sortable) return safeData

    const valueOf = (item: T): string | number => {
      const raw = column.sortAccessor
        ? column.sortAccessor(item)
        : (item as unknown as Record<string, unknown>)[column.key]

      if (raw === null || raw === undefined) return ''
      if (typeof raw === 'number') return raw
      if (typeof raw === 'boolean') return raw ? 1 : 0
      return String(raw).toLowerCase()
    }

    const copy = [...safeData]
    copy.sort((a, b) => {
      const va = valueOf(a)
      const vb = valueOf(b)
      if (va < vb) return sortDir === 'asc' ? -1 : 1
      if (va > vb) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return copy
  }, [safeData, columns, sortKey, sortDir])

  // Memoize expensive calculations
  const totalPages = useMemo(() => Math.ceil(total / limit), [total, limit])
  const startItem = useMemo(() => (page - 1) * limit + 1, [page, limit])
  const endItem = useMemo(() => Math.min(page * limit, total), [page, limit, total])

  // Memoize handlers to prevent unnecessary re-renders

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault()
    onSearch?.(searchQuery)
  }, [searchQuery, onSearch])

  const handlePageChange = useCallback((newPage: number) => {
    onPageChange(newPage)
  }, [onPageChange])

  const handleLimitChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    onLimitChange(Number(e.target.value))
  }, [onLimitChange])

  // Memoize pagination buttons to prevent unnecessary re-renders
  const paginationButtons = useMemo(() => {
    const buttons = []
    const maxVisible = 5
    
    if (totalPages <= maxVisible) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        buttons.push(
          <button
            key={i}
            onClick={() => handlePageChange(i)}
            className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              page === i
                ? 'bg-blue-600 text-white'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
            }`}
          >
            {i}
          </button>
        )
      }
    } else {
      // Show smart pagination for large numbers
      const startPage = Math.max(1, page - 2)
      const endPage = Math.min(totalPages, startPage + maxVisible - 1)
      
      // Adjust start if we're near the end
      if (endPage - startPage < maxVisible - 1) {
        const adjustedStartPage = Math.max(1, endPage - maxVisible + 1)
        for (let i = adjustedStartPage; i <= endPage; i++) {
          buttons.push(
            <button
              key={i}
              onClick={() => handlePageChange(i)}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                page === i
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
              }`}
            >
              {i}
            </button>
          )
        }
      } else {
        for (let i = startPage; i <= endPage; i++) {
          buttons.push(
            <button
              key={i}
              onClick={() => handlePageChange(i)}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                page === i
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
              }`}
            >
              {i}
            </button>
          )
        }
      }
    }
    
    return buttons
  }, [totalPages, page, handlePageChange])

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="p-8">
          <div className="flex items-center justify-center">
            <div className="loading-spinner h-8 w-8"></div>
            <span className="ml-3 text-gray-600">A carregar dados...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      {(title || description || onSearch || onExport) && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                {title && <h3 className="text-lg font-semibold text-gray-900">{title}</h3>}
                {description && <p className="text-sm text-gray-600 mt-1">{description}</p>}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                {onSearch && (
                  <form onSubmit={handleSearch} className="flex">
                    <input
                      type="text"
                      placeholder={searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-l-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white rounded-r-lg text-sm hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      Procurar
                    </button>
                  </form>
                )}
                
                {onExport && (
                  <button
                    onClick={onExport}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Exportar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {safeData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {actions && <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>}
                  {columns.map((column) => (
                    <th key={column.key} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {column.sortable ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (sortKey === column.key) {
                              setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
                            } else {
                              setSortKey(column.key)
                              setSortDir('asc')
                            }
                          }}
                          className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900"
                        >
                          <span>{column.label}</span>
                          {sortKey !== column.key && <ArrowUpDown className="h-3.5 w-3.5" />}
                          {sortKey === column.key && (
                            sortDir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        column.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sortedData.map((item: T, index) => (
                  <tr key={item.id || index} className="hover:bg-gray-50 transition-colors duration-150 group">
                    {actions && (
                      <td className="px-6 py-4 whitespace-nowrap w-24">
                        <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {actions(item)}
                        </div>
                      </td>
                    )}
                    {columns.map((column) => (
                      <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {column.render ? (
                          column.render((item as Record<string, unknown>)[column.key], item)
                        ) : (
                          <span className="text-gray-900">
                            {String((item as Record<string, unknown>)[column.key] || '')}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center">
            <p className="text-gray-500">Nenhum dado disponível</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Mostrando {startItem} a {endItem} de {total} resultados
              </span>
              <select
                value={limit}
                onChange={handleLimitChange}
                className="border border-gray-300 rounded-lg px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span className="text-sm text-gray-500">por página</span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(1)}
                disabled={page === 1}
                className="p-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="p-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              
              <div className="flex items-center space-x-1">
                {paginationButtons}
              </div>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="p-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => handlePageChange(totalPages)}
                disabled={page === totalPages}
                className="p-2 border border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

DataTable.displayName = 'DataTable'
