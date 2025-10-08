'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  BookOpen, 
  Tag, 
  MapPin, 
  Upload, 
  Users, 
  Settings, 
  X,
  HelpCircle,
  HeadphonesIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Route,
  Map,
  Menu
} from 'lucide-react'
import { useSidebar } from '@/contexts/SidebarContext'

const navigation = [
  { name: 'Painel de Controlo', href: '/dashboard', icon: LayoutDashboard, description: 'Visão geral e análises' },
  { name: 'Histórias', href: '/stories', icon: BookOpen, description: 'Gerir histórias históricas' },
  { name: 'Categorias', href: '/categories', icon: Tag, description: 'Organizar conteúdo' },
  { name: 'Localizações', href: '/locations', icon: MapPin, description: 'Pontos geográficos' },
  { name: 'Rotas', href: '/routes', icon: Route, description: 'Sequências de locais' },
  { name: 'Mapa', href: '/map', icon: Map, description: 'Visualizar mapa de Lisboa' },
  { name: 'Importar', href: '/import', icon: Upload, description: 'Ferramentas de importação' },
  { name: 'Backup', href: '/backup', icon: Download, description: 'Backup e exportação de dados' },
  { name: 'Utilizadores', href: '/users', icon: Users, description: 'Gestão de utilizadores' },
  { name: 'Dados de Referência', href: '/settings', icon: Settings, description: 'Dados de referência do sistema' },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()
  const { isCollapsed, toggleSidebar } = useSidebar()

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => {
            // Apenas fechar o sidebar móvel, não afetar o estado de colapso
            setSidebarOpen(false)
          }}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 bg-white shadow-2xl transform transition-all duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        ${isCollapsed ? 'w-20' : 'w-72'}
      `}>
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-20 items-center justify-between px-6 border-b border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">L</span>
              </div>
               {!isCollapsed && (
                 <div>
                   <h1 className="text-xl font-bold text-gray-900 leading-tight">História de Lisboa</h1>
                   <p className="text-xs text-gray-500 font-medium">Painel de Administração</p>
                 </div>
               )}
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={toggleSidebar}
                className="hidden lg:flex p-2 rounded-lg hover:bg-gray-100 transition-colors"
                title={isCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              >
                {isCollapsed ? <ChevronRight className="h-4 w-4 text-gray-600" /> : <ChevronLeft className="h-4 w-4 text-gray-600" />}
              </button>
              <button
                onClick={() => {
                  // Apenas fechar o sidebar móvel, não afetar o estado de colapso
                  setSidebarOpen(false)
                }}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2 px-4 py-6">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    group relative w-full px-4 py-3 rounded-xl transition-all duration-200
                    ${isActive 
                      ? 'bg-orange-50 text-orange-700 border border-orange-200 shadow-sm' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                    }
                  `}
                  onClick={() => {
                    // Apenas fechar o sidebar móvel, não afetar o estado de colapso
                    setSidebarOpen(false)
                  }}
                  title={isCollapsed ? item.name : undefined}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`
                      w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-200
                      ${isActive 
                        ? 'bg-orange-100 text-orange-600' 
                        : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200 group-hover:text-gray-700'
                      }
                    `}>
                      <item.icon className="h-5 w-5" />
                    </div>
                    {!isCollapsed && (
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold ${isActive ? 'text-orange-700' : 'text-gray-900'}`}>
                          {item.name}
                        </p>
                        <p className={`text-xs ${isActive ? 'text-orange-600' : 'text-gray-500'} truncate`}>
                          {item.description}
                        </p>
                      </div>
                    )}
                  </div>
                  {isActive && !isCollapsed && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-orange-500 rounded-full"></div>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Bottom Section */}
          <div className="border-t border-gray-100 p-4 space-y-3">
            {/* Help & Support */}
            <div className="flex items-center space-x-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" title={isCollapsed ? 'Help' : undefined}>
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <HelpCircle className="h-4 w-4 text-blue-600" />
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">Ajuda</p>
                  <p className="text-xs text-gray-500">Documentação e suporte</p>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" title={isCollapsed ? 'Contacto' : undefined}>
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <HeadphonesIcon className="h-4 w-4 text-green-600" />
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">Contacto</p>
                  <p className="text-xs text-gray-500">Entre em contacto</p>
                </div>
              )}
            </div>


          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header with Menu Button */}
        <div className="lg:hidden sticky top-0 z-30 flex items-center h-16 px-4 bg-white border-b border-gray-200 shadow-sm">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-6 w-6 text-gray-600" />
          </button>
          <div className="ml-3 flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow">
              <span className="text-white font-bold text-sm">L</span>
            </div>
            <span className="text-lg font-semibold text-gray-900">História de Lisboa</span>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  )
}
