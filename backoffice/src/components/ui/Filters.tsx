'use client'

import React, { useState, useMemo, useCallback } from 'react'
import { Filter, X, ChevronDown } from 'lucide-react'

interface FilterOption {
  value: string
  label: string
  count?: number
}

interface FilterGroup {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  options: FilterOption[]
  type: 'select' | 'multi-select' | 'date-range' | 'search'
  placeholder?: string
}

interface FiltersProps {
  filters: FilterGroup[]
  onFiltersChange: (filters: Record<string, unknown>) => void
  className?: string
}

// Icon wrapper component to handle the dynamic icon rendering
const IconWrapper = React.memo(({ icon: Icon, className }: { icon: React.ComponentType<{ className?: string }>; className: string }) => {
  return <Icon className={className} />
})

IconWrapper.displayName = 'IconWrapper'

export const Filters = React.memo(({ filters, onFiltersChange, className = '' }: FiltersProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [activeFilters, setActiveFilters] = useState<Record<string, unknown>>({})
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  // Memoize handlers to prevent unnecessary re-renders
  const toggleGroup = useCallback((groupId: string) => {
    setExpandedGroups(prev => {
      const newExpanded = new Set(prev)
      if (newExpanded.has(groupId)) {
        newExpanded.delete(groupId)
      } else {
        newExpanded.add(groupId)
      }
      return newExpanded
    })
  }, [])

  const handleFilterChange = useCallback((groupId: string, value: unknown) => {
    setActiveFilters(prev => {
      const newFilters = { ...prev }
      
      if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
        delete newFilters[groupId]
      } else {
        newFilters[groupId] = value
      }
      
      return newFilters
    })
    
    // Call parent callback with updated filters
    const updatedFilters = { ...activeFilters }
    if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
      delete updatedFilters[groupId]
    } else {
      updatedFilters[groupId] = value
    }
    onFiltersChange(updatedFilters)
  }, [activeFilters, onFiltersChange])

  const clearAllFilters = useCallback(() => {
    setActiveFilters({})
    onFiltersChange({})
  }, [onFiltersChange])

  // Memoize expensive calculations
  const activeFiltersCount = useMemo(() => Object.keys(activeFilters).length, [activeFilters])
  const hasActiveFilters = useMemo(() => activeFiltersCount > 0, [activeFiltersCount])

  // Memoize filter input rendering to prevent unnecessary re-renders
  const renderFilterInput = useCallback((filter: FilterGroup) => {
    const value = activeFilters[filter.id] || ''

    switch (filter.type) {
      case 'select':
        return (
          <select
            value={value as string}
            onChange={(e) => handleFilterChange(filter.id, e.target.value || null)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            <option value="">{filter.placeholder || 'Selecionar...'}</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} {option.count && `(${option.count})`}
              </option>
            ))}
          </select>
        )

      case 'multi-select':
        const selectedValues = Array.isArray(value) ? value : []
        return (
          <div className="space-y-2">
            {filter.options.map((option) => (
              <label key={option.value} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={selectedValues.includes(option.value)}
                  onChange={(e) => {
                    const newValues = e.target.checked
                      ? [...selectedValues, option.value]
                      : selectedValues.filter(v => v !== option.value)
                    handleFilterChange(filter.id, newValues)
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
        )

      case 'date-range':
        const dateValue = value as { start?: string; end?: string } || {}
        return (
          <div className="space-y-2">
            <input
              type="date"
              value={dateValue.start || ''}
              onChange={(e) => handleFilterChange(filter.id, { ...dateValue, start: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Data de início"
            />
            <input
              type="date"
              value={dateValue.end || ''}
              onChange={(e) => handleFilterChange(filter.id, { ...dateValue, end: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Data de fim"
            />
          </div>
        )

      case 'search':
        return (
          <input
            type="text"
            value={value as string}
            onChange={(e) => handleFilterChange(filter.id, e.target.value)}
            placeholder={filter.placeholder || 'Procurar...'}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          />
        )

      default:
        return null
    }
  }, [activeFilters, handleFilterChange])

  // Memoize filter groups to prevent unnecessary re-renders
  const filterGroups = useMemo(() => (
    <div className="space-y-4">
      {filters.map((filter) => (
        <div key={filter.id} className="bg-white rounded-lg border border-gray-200 p-4">
          <button
            onClick={() => toggleGroup(filter.id)}
            className="flex items-center justify-between w-full text-left"
          >
            <div className="flex items-center space-x-2">
              <IconWrapper icon={filter.icon} className="w-5 h-5 text-gray-500" />
              <span className="font-medium text-gray-900">{filter.label}</span>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-gray-500 transition-transform ${
                expandedGroups.has(filter.id) ? 'rotate-180' : ''
              }`}
            />
          </button>
          
          {expandedGroups.has(filter.id) && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              {renderFilterInput(filter)}
            </div>
          )}
        </div>
      ))}
    </div>
  ), [filters, expandedGroups, toggleGroup, renderFilterInput])

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <span className="font-medium text-gray-900">Filtros</span>
            {hasActiveFilters && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {activeFiltersCount}
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="flex items-center space-x-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="w-4 h-4" />
                <span>Limpar tudo</span>
              </button>
            )}
            
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              {isOpen ? 'Ocultar' : 'Mostrar'} filtros
            </button>
          </div>
        </div>
        
        {isOpen && filterGroups}
      </div>
    </div>
  )
})

Filters.displayName = 'Filters'
