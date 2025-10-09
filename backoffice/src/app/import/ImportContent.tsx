'use client'

import { useState } from 'react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { ImportCategories } from '@/components/import/ImportCategories'
import { ImportLocations } from '@/components/import/ImportLocations'
import { Tag, BookOpen, MapPin, Route } from 'lucide-react'

type ImportTab = 'categories' | 'stories' | 'locations' | 'routes'

const tabs = [
  { id: 'categories' as ImportTab, name: 'Categorias', icon: Tag },
  { id: 'stories' as ImportTab, name: 'Histórias', icon: BookOpen },
  { id: 'locations' as ImportTab, name: 'Localizações', icon: MapPin },
  { id: 'routes' as ImportTab, name: 'Rotas', icon: Route }
]

export default function ImportContent() {
  const [activeTab, setActiveTab] = useState<ImportTab>('categories')

  return (
    <AppLayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Importar Dados</h1>
          <p className="text-gray-600">Importar dados em lote através de ficheiros Excel</p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    group inline-flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm
                    ${isActive
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-500'}`} />
                  {tab.name}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === 'categories' && <ImportCategories />}
          
          {activeTab === 'stories' && (
            <div className="bg-white shadow rounded-lg p-12 text-center">
              <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">Importação de histórias em breve...</p>
            </div>
          )}
          
          {activeTab === 'locations' && <ImportLocations />}
          
          {activeTab === 'routes' && (
            <div className="bg-white shadow rounded-lg p-12 text-center">
              <Route className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">Importação de rotas em breve...</p>
            </div>
          )}
        </div>
      </div>
    </AppLayoutWrapper>
  )
}
