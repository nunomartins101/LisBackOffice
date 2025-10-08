'use client'

import { useState } from 'react'
import { X, Check, Tag } from 'lucide-react'

interface IconPickerModalProps {
  isOpen: boolean
  onClose: () => void
  currentIcon: string
  onIconSelect: (icon: string) => void
  title?: string
}

// Organize icons by categories - focusing on emojis for now
const ICON_CATEGORIES = {
  'Histórico & Cultura': [
    '🏛️', '🎭', '🎨', '📚', '🏺', '⚔️', '👑', '🏰', '⛪', '🗿', '📜', '🖋️', '🖌️', '🎪', '🎬', '🎤', '🎧', '🎹', '🥁', '🎺', '🎷', '🎸', '🎻', '🎼', '🎵', '🎶', '📻', '📺', '📷', '🎞️'
  ],
  'Natureza & Clima': [
    '🌊', '🌅', '🌙', '⭐', '🔥', '💎', '🌹', '🍷', '🏖️', '🏔️', '🏕️', '🏜️', '🏝️', '🌋', '🗻', '🌌', '🌠', '🌈', '☀️', '🌙', '🌍', '🌎', '🌏', '🗺️', '🧭', '⛰️', '🌲', '🌳', '🌴', '🌸'
  ],
  'Transportes': [
    '🚢', '🚗', '✈️', '🚀', '🚂', '🚌', '🏍️', '🚲', '🚁', '🚤', '⛵', '🚢', '🚊', '🚇', '🚕', '🚑', '🚒', '🚓', '🚐', '🛴', '🛵', '🏎️', '🚙', '🚚', '🚛', '🚜', '🛩️', '🛫', '🛬', '🛸'
  ],
  'Comida & Bebida': [
    '🍷', '🍰', '🧁', '🍭', '🍬', '🍫', '🍩', '🍪', '🍯', '🍮', '🍕', '🍔', '🌭', '🥪', '🌮', '🌯', '🥙', '🥗', '🥘', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🍤', '🍙', '🍚', '🍘'
  ],
  'Desporto & Atividade': [
    '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️', '🎗️', '🎀', '🎁', '⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏉', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁', '🏹'
  ],
  'Objetos & Ferramentas': [
    '🎂', '🔧', '🔨', '⚒️', '🛠️', '⛏️', '🔩', '⚙️', '🪚', '🔫', '💣', '🧨', '🪓', '🔪', '🗡️', '⚔️', '🛡️', '🚬', '⚰️', '🪦', '⚱️', '🏺', '🔮', '📿', '🧿', '💈', '⚗️', '🔭', '🔬', '🕳️'
  ],
  'Comunicação': [
    '📞', '📱', '📲', '💻', '🖥️', '🖨️', '⌨️', '🖱️', '🖲️', '💽', '💾', '💿', '📀', '🧮', '🎥', '📹', '📷', '📸', '📼', '🔍', '🔎', '🕯️', '💡', '🔦', '🏮', '🪔', '📔', '📕', '📖', '📗'
  ],
  'Símbolos & Emoções': [
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐'
  ],
  'Diversos': [
    '🎭', '🖼️', '🎨', '🎬', '🎪', '🎡', '🎢', '🎠', '🪄', '🎯', '🎲', '🧩', '🀄', '🃏', '🎴', '🎮', '🕹️', '🎰', '🧸', '🪆', '🪅', '🪩', '🪬', '🧿', '🔮', '📿', '💎', '⚱️', '🏺', '🗿'
  ]
}

// Convert category names to display names
const CATEGORY_DISPLAY_NAMES = {
  'Histórico & Cultura': 'Histórico & Cultura',
  'Natureza & Clima': 'Natureza & Clima',
  'Transportes': 'Transportes',
  'Comida & Bebida': 'Comida & Bebida',
  'Desporto & Atividade': 'Desporto & Atividade',
  'Objetos & Ferramentas': 'Objetos & Ferramentas',
  'Comunicação': 'Comunicação',
  'Símbolos & Emoções': 'Símbolos & Emoções',
  'Diversos': 'Diversos'
}

export function IconPickerModal({ 
  isOpen, 
  onClose, 
  currentIcon, 
  onIconSelect, 
  title = 'Selecionar Ícone' 
}: IconPickerModalProps) {
  const [selectedIcon, setSelectedIcon] = useState(currentIcon)
  const [pasteText, setPasteText] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof ICON_CATEGORIES>('Histórico & Cultura')

  const handleConfirm = () => {
    onIconSelect(selectedIcon)
    onClose()
  }

  const handleClose = () => {
    setSelectedIcon(currentIcon)
    onClose()
  }

  const handleIconClick = (icon: string) => {
    setSelectedIcon(icon)
  }

  const handlePasteFromEmojipedia = async () => {
    if (pasteText.trim()) {
      // If there's text in the input, use it
      setSelectedIcon(pasteText.trim())
      setPasteText('')
    } else {
      // If input is empty, try to paste from clipboard
      try {
        const text = await navigator.clipboard.readText()
        if (text.trim()) {
          setPasteText(text.trim())
        }
      } catch (err) {
        console.error('Failed to read clipboard:', err)
      }
    }
  }

  const handlePasteKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handlePasteFromEmojipedia()
    }
  }

  // Get icons from selected category
  const getCategoryIcons = () => {
    return ICON_CATEGORIES[selectedCategory]
  }

  // Render icon component
  const renderIcon = (icon: string, size: number = 24) => {
    // All icons are emojis now
    return <span style={{ fontSize: `${size}px` }}>{icon}</span>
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
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col transform transition-all duration-200">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Tag className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {title}
                  </h3>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {/* Icon Preview */}
                <div className="flex items-center space-x-2">
                  <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-2xl border border-gray-200">
                    {renderIcon(selectedIcon, 24)}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">Ícone Selecionado</div>
                    <div className="text-xs text-gray-500">
                      {selectedIcon === currentIcon ? 'Ícone atual' : 'Novo ícone'}
                    </div>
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
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Paste from Emojipedia and Categories */}
            <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex flex-col space-y-4">
                {/* Paste from Emojipedia */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm font-semibold text-blue-900">Colar Emoji do Emojipedia</span>
                    <a 
                      href="https://emojipedia.org/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      (Abrir Emojipedia)
                    </a>
                  </div>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="Cole aqui o emoji copiado do Emojipedia..."
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      onKeyDown={handlePasteKeyDown}
                      className="flex-1 px-3 py-2 border border-blue-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handlePasteFromEmojipedia}
                      className={`px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                        pasteText.trim()
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-green-600 text-white hover:bg-green-700'
                      }`}
                    >
                      {pasteText.trim() ? 'Usar' : 'Paste'}
                    </button>
                  </div>
                </div>

                {/* Category Tabs */}
                <div className="flex flex-wrap gap-2">
                  {Object.keys(ICON_CATEGORIES).map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category as keyof typeof ICON_CATEGORIES)}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-200 ${
                        selectedCategory === category
                          ? 'bg-blue-100 text-blue-700 border border-blue-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                      }`}
                    >
                      {CATEGORY_DISPLAY_NAMES[category as keyof typeof CATEGORY_DISPLAY_NAMES]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Icons Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-3">
                {getCategoryIcons().map((icon, index) => (
                  <button
                    key={`${icon}-${index}`}
                    onClick={() => handleIconClick(icon)}
                    className={`w-12 h-12 rounded-lg border-2 transition-all duration-200 hover:scale-110 flex items-center justify-center ${
                      selectedIcon === icon
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                    title={icon}
                  >
                    {renderIcon(icon, 20)}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t border-gray-200 flex-shrink-0">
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
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200"
            >
              <Check className="h-4 w-4 mr-2" />
              Selecionar Ícone
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
