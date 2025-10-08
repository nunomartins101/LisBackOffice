'use client'

import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'

export default function ImportContent() {
  return (
    <AppLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Importar Dados</h1>
          <p className="text-gray-600">Importar histórias, categorias e localizações de ficheiros CSV/JSON</p>
        </div>
        
        <div className="bg-white shadow rounded-lg p-6">
          <p className="text-gray-500 text-center py-8">
            Funcionalidade de importação de dados em breve...
          </p>
        </div>
      </div>
    </AppLayoutWrapper>
  )
}
