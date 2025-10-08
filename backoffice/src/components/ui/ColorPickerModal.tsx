'use client'

import { useState, useEffect } from 'react'
import { X, Check, Palette } from 'lucide-react'
import { HexColorPicker, HexColorInput } from 'react-colorful'

interface ColorPickerModalProps {
  isOpen: boolean
  onClose: () => void
  currentColor: string
  onColorSelect: (color: string) => void
  title?: string
}


export function ColorPickerModal({ 
  isOpen, 
  onClose, 
  currentColor, 
  onColorSelect, 
  title = 'Selecionar Cor' 
}: ColorPickerModalProps) {
  const [selectedColor, setSelectedColor] = useState(currentColor)
  const [showHexInput, setShowHexInput] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setSelectedColor(currentColor)
    }
  }, [isOpen, currentColor])

  const handleConfirm = () => {
    onColorSelect(selectedColor)
    onClose()
  }

  const handleNoColor = () => {
    setSelectedColor('transparent')
  }

  const handleClose = () => {
    setSelectedColor(currentColor)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-200"
          onClick={handleClose}
        />
        
        {/* Modal */}
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-200">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                  <Palette className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {title}
                  </h3>
                  <p className="text-sm text-gray-500">
                    Escolha uma cor personalizada usando a roda de cores
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-5 space-y-6">
            {/* Color Picker */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-700">
                  Roda de Cores
                </label>
                <button
                  type="button"
                  onClick={() => setShowHexInput(!showHexInput)}
                  className="text-xs text-blue-600 hover:text-blue-700 underline"
                >
                  {showHexInput ? 'Esconder' : 'Mostrar'} código HEX
                </button>
              </div>
              
              {/* Color Wheel */}
              <div className="flex justify-center">
                <HexColorPicker 
                  color={selectedColor} 
                  onChange={setSelectedColor}
                  style={{ width: '200px', height: '200px' }}
                />
              </div>

              {/* Hex Input */}
              {showHexInput && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Código HEX
                  </label>
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-500 font-mono">#</span>
                    <HexColorInput 
                      color={selectedColor}
                      onChange={setSelectedColor}
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                      prefixed
                    />
                  </div>
                </div>
              )}
            </div>


            {/* No Color Option */}
            <div className="bg-gray-50 rounded-xl p-4">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Opções Especiais
              </label>
              <button
                type="button"
                onClick={handleNoColor}
                className="w-full flex items-center space-x-3 p-3 rounded-lg border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-100 transition-all duration-200"
              >
                <div className="w-8 h-8 rounded-lg border-2 border-gray-300 bg-white relative">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-4 h-4 bg-gray-300 rounded-full opacity-50"></div>
                  </div>
                </div>
                <div className="text-left">
                  <div className="font-medium text-gray-900">Sem Cor</div>
                  <div className="text-xs text-gray-500">Fundo transparente</div>
                </div>
              </button>
            </div>

            {/* Current Color Preview */}
            <div className="bg-gray-50 rounded-xl p-4">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Pré-visualização
              </label>
              <div className="flex items-center space-x-4">
                <div 
                  className="w-16 h-16 rounded-xl shadow-sm border-2 border-gray-200"
                  style={{ 
                    backgroundColor: selectedColor === 'transparent' ? 'transparent' : selectedColor,
                    backgroundImage: selectedColor === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)' : 'none',
                    backgroundSize: selectedColor === 'transparent' ? '8px 8px' : 'auto',
                    backgroundPosition: selectedColor === 'transparent' ? '0 0, 0 4px, 4px -4px, -4px 0px' : 'auto'
                  }}
                />
                <div>
                  <div className="font-semibold text-gray-900">Cor Selecionada</div>
                  <div className="text-sm text-gray-500 font-mono">
                    {selectedColor === 'transparent' ? 'TRANSPARENTE' : selectedColor.toUpperCase()}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {selectedColor === currentColor ? 'Cor atual' : 'Nova cor'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-purple-700 hover:to-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-all duration-200"
            >
              <Check className="h-4 w-4 mr-2" />
              Selecionar Cor
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
