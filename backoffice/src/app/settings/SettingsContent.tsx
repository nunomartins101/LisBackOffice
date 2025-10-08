'use client'

import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { LanguageManager, LocationTypeManager, TagManager } from '@/components/settings'
import { Settings } from 'lucide-react'

export default function SettingsContent() {
  return (
    <AppLayoutWrapper>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Settings className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Dados de Referência</h1>
            <p className="text-gray-600">Gerencie os dados de referência do sistema</p>
          </div>
        </div>
        
        <div className="grid gap-6">
          {/* Languages Section */}
          <div className="bg-white shadow rounded-lg p-6">
            <LanguageManager />
          </div>

          {/* Location Types Section */}
          <div className="bg-white shadow rounded-lg p-6">
            <LocationTypeManager />
          </div>

          {/* Tags Section */}
          <div className="bg-white shadow rounded-lg p-6">
            <TagManager />
          </div>
        </div>
      </div>
    </AppLayoutWrapper>
  )
}
