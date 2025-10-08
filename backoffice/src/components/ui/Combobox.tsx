'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Search, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ComboboxOption {
  id: string
  name: string
}

interface ComboboxProps {
  options: ComboboxOption[]
  selectedOptions: ComboboxOption[]
  onSelectionChange: (options: ComboboxOption[]) => void
  placeholder?: string
  label?: string
  loading?: boolean
  searchQuery: string
  onSearchChange: (query: string) => void
  className?: string
  disabled?: boolean
  multiple?: boolean
  colorScheme?: 'green' | 'blue' | 'purple' | 'red' | 'yellow' | 'indigo'
}

export function Combobox({
  options,
  selectedOptions,
  onSelectionChange,
  placeholder = "Search...",
  label,
  loading = false,
  searchQuery,
  onSearchChange,
  className = "",
  disabled = false,
  multiple = true,
  colorScheme = 'blue'
}: ComboboxProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const anchorRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Portal dropdown component
  const PortalDropdown = ({ children }: { children: React.ReactNode }) => {
    const [rect, setRect] = useState<DOMRect | null>(null)
    
    useEffect(() => {
      const update = () => {
        if (anchorRef.current) setRect(anchorRef.current.getBoundingClientRect())
      }
      update()
      window.addEventListener('resize', update)
      window.addEventListener('scroll', update, { passive: true })
      return () => {
        window.removeEventListener('resize', update)
        window.removeEventListener('scroll', update)
      }
    }, [])

    if (!rect || !isOpen) return null
    
    return createPortal(
      <div 
        style={{ 
          position: 'fixed', 
          top: rect.bottom + 4, 
          left: rect.left, 
          width: rect.width, 
          zIndex: 10000 
        }}
      >
        {children}
      </div>,
      document.body
    )
  }

  const handleInputFocus = useCallback(() => {
    setIsOpen(true)
    setFocusedIndex(-1)
  }, [])

  const handleInputBlur = useCallback(() => {
    // Delay to allow click on options
    setTimeout(() => setIsOpen(false), 150)
  }, [])

  const handleToggleDropdown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsOpen(prev => !prev)
    if (!isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  const handleOptionSelect = useCallback((option: ComboboxOption) => {
    if (multiple) {
      const isSelected = selectedOptions.some(item => item.id === option.id)
      if (isSelected) {
        onSelectionChange(selectedOptions.filter(item => item.id !== option.id))
      } else {
        onSelectionChange([...selectedOptions, option])
      }
    } else {
      onSelectionChange([option])
      setIsOpen(false)
      inputRef.current?.blur()
    }
    onSearchChange('')
  }, [multiple, selectedOptions, onSelectionChange, onSearchChange])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isOpen) return

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setFocusedIndex(prev => 
          prev < options.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setFocusedIndex(prev => 
          prev > 0 ? prev - 1 : options.length - 1
        )
        break
      case 'Enter':
        e.preventDefault()
        if (focusedIndex >= 0 && focusedIndex < options.length) {
          handleOptionSelect(options[focusedIndex])
        }
        break
      case 'Escape':
        setIsOpen(false)
        inputRef.current?.blur()
        break
    }
  }, [isOpen, focusedIndex, options, handleOptionSelect])

  const handleRemoveOption = useCallback((optionId: string) => {
    onSelectionChange(selectedOptions.filter(item => item.id !== optionId))
  }, [selectedOptions, onSelectionChange])

  const filteredOptions = options.filter(option => 
    !selectedOptions.some(selected => selected.id === option.id)
  )

  // Color scheme classes
  const getColorClasses = (scheme: string) => {
    switch (scheme) {
      case 'green':
        return {
          tag: 'bg-green-100 text-green-800 border-green-200',
          removeButton: 'text-green-600 hover:text-green-800'
        }
      case 'blue':
        return {
          tag: 'bg-blue-100 text-blue-800 border-blue-200',
          removeButton: 'text-blue-600 hover:text-blue-800'
        }
      case 'purple':
        return {
          tag: 'bg-purple-100 text-purple-800 border-purple-200',
          removeButton: 'text-purple-600 hover:text-purple-800'
        }
      case 'red':
        return {
          tag: 'bg-red-100 text-red-800 border-red-200',
          removeButton: 'text-red-600 hover:text-red-800'
        }
      case 'yellow':
        return {
          tag: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          removeButton: 'text-yellow-600 hover:text-yellow-800'
        }
      case 'indigo':
        return {
          tag: 'bg-indigo-100 text-indigo-800 border-indigo-200',
          removeButton: 'text-indigo-600 hover:text-indigo-800'
        }
      default:
        return {
          tag: 'bg-blue-100 text-blue-800 border-blue-200',
          removeButton: 'text-blue-600 hover:text-blue-800'
        }
    }
  }

  const colorClasses = getColorClasses(colorScheme)

  return (
    <div className={cn("space-y-2", className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      
      <div ref={anchorRef} className="relative">
        {/* Input field */}
        <div className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-3 bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
          <Search className="h-4 w-4 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="flex-1 outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={handleToggleDropdown}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            tabIndex={-1}
          >
            <ChevronDown className={cn(
              "h-4 w-4 text-gray-400 transition-transform",
              isOpen && "rotate-180"
            )} />
          </button>
        </div>

        {/* Selected options */}
        {selectedOptions.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {selectedOptions.map((option) => (
              <span 
                key={option.id} 
                className={cn(
                  "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
                  colorClasses.tag
                )}
              >
                {option.name}
                <button
                  type="button"
                  onClick={() => handleRemoveOption(option.id)}
                  className={cn("ml-1", colorClasses.removeButton)}
                >
                  <XCircle className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Dropdown */}
        <PortalDropdown>
          <div className="bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
            {loading ? (
              <div className="px-3 py-2 text-sm text-gray-500">Searching...</div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">
                {searchQuery ? 'No results found' : 'No options available'}
              </div>
            ) : (
              filteredOptions.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  className={cn(
                    "w-full text-left px-3 py-2 text-sm hover:bg-gray-50 focus:bg-gray-50 focus:outline-none",
                    index === focusedIndex && "bg-gray-50"
                  )}
                  onClick={() => handleOptionSelect(option)}
                  onMouseEnter={() => setFocusedIndex(index)}
                >
                  {option.name}
                </button>
              ))
            )}
          </div>
        </PortalDropdown>
      </div>
    </div>
  )
}
