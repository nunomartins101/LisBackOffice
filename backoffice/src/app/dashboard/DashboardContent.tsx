'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { StatCard } from '@/components/ui/StatCard'
import { Button } from '@/components/ui/button'
import { BookOpen, MapPin, Tag, Shield, Activity } from 'lucide-react'
import { dashboardApi } from '@/lib/api'
import dynamic from 'next/dynamic'
const StoryModal = dynamic(() => import('@/components/stories/StoryModal').then(m => m.StoryModal), { ssr: false })
import { LocationModal } from '@/components/locations/LocationModal'
import type { Story, Location } from '@/types'

interface DashboardStats {
  stories: {
    total: number;
    published: number;
    draft: number;
    archived: number;
  };
  categories: {
    total: number;
    active: number;
  };
  locations: {
    total: number;
    active: number;
  };
  users: {
    total: number;
    roles: Record<string, number>;
    verified: number;
    unverified: number;
  };
  recentActivity: Array<{
    id: string
    type: 'story' | 'category' | 'location'
    title: string
    action: string
    timestamp: string
  }>
}

export const DashboardContent = React.memo(() => {
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    stories: { total: 0, published: 0, draft: 0, archived: 0 },
    categories: { total: 0, active: 0 },
    locations: { total: 0, active: 0 },
    users: { total: 0, roles: {}, verified: 0, unverified: 0 },
    recentActivity: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Modal states
  const [storyModalOpen, setStoryModalOpen] = useState(false)
  const [locationModalOpen, setLocationModalOpen] = useState(false)
  const [editingStory, setEditingStory] = useState<Story | null>(null)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)

  // Memoize handlers to prevent unnecessary re-renders
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch dashboard statistics and recent activity
      const [statsData, recentActivity] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getRecentActivity(8)
      ])

      setStats({
        stories: statsData.stories,
        categories: statsData.categories,
        locations: statsData.locations,
        users: statsData.users,
        recentActivity
      })
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      setError('Falha ao carregar dados do painel. Tente novamente mais tarde.')
      
      // Fallback to empty data instead of crashing
      setStats({
        stories: { total: 0, published: 0, draft: 0, archived: 0 },
        categories: { total: 0, active: 0 },
        locations: { total: 0, active: 0 },
        users: { total: 0, roles: {}, verified: 0, unverified: 0 },
        recentActivity: []
      })
    } finally {
      setLoading(false)
    }
  }, [])



  const handleViewAll = useCallback((path: string) => {
    router.push(path)
  }, [router])

  const handleCreateStory = useCallback(() => {
    setEditingStory(null)
    setStoryModalOpen(true)
  }, [])

  const handleCreateLocation = useCallback(() => {
    setEditingLocation(null)
    setLocationModalOpen(true)
  }, [])

  // Handle story submission
  const handleStorySubmit = useCallback(async (): Promise<void> => {
    try {
      // For now, just close the modal
      // In a real implementation, you might want to create the story here
      setStoryModalOpen(false)
      setEditingStory(null)
      // Optionally refresh dashboard data
      await fetchDashboardData()
    } catch (error) {
      console.error('Error creating story:', error)
      throw error
    }
  }, [fetchDashboardData])

  // Handle location submission
  const handleLocationSubmit = useCallback(async (): Promise<void> => {
    try {
      // For now, just close the modal
      // In a real implementation, you might want to create the location here
      setLocationModalOpen(false)
      setEditingLocation(null)
      // Optionally refresh dashboard data
      await fetchDashboardData()
    } catch (error) {
      console.error('Error creating location:', error)
      throw error
    }
  }, [fetchDashboardData])

  // Handle modal close
  const handleStoryModalClose = useCallback(() => {
    setStoryModalOpen(false)
    setEditingStory(null)
  }, [])

  const handleLocationModalClose = useCallback(() => {
    setLocationModalOpen(false)
    setEditingLocation(null)
  }, [])

  // Memoize expensive calculations and derived data
  const publishedPercentage = useMemo(() => 
    stats.stories.total > 0 ? Math.round((stats.stories.published / stats.stories.total) * 100) : 0,
    [stats.stories.published, stats.stories.total]
  )

  const activePercentage = useMemo(() => 
    (stats.categories.total + stats.locations.total) > 0 
      ? Math.round(((stats.categories.active + stats.locations.active) / (stats.categories.total + stats.locations.total)) * 100)
      : 0,
    [stats.categories.total, stats.categories.active, stats.locations.total, stats.locations.active]
  )

  const verifiedPercentage = useMemo(() => 
    stats.users.total > 0 ? Math.round((stats.users.verified / stats.users.total) * 100) : 0,
    [stats.users.verified, stats.users.total]
  )

  // Memoize recent activity items to prevent unnecessary re-renders
  const recentActivityItems = useMemo(() => 
    stats.recentActivity.slice(0, 6).map((activity) => {
      const getIcon = () => {
        switch (activity.type) {
          case 'story':
            return <BookOpen className="w-4 h-4 text-blue-500" />
          case 'category':
            return <Tag className="w-4 h-4 text-green-500" />
          case 'location':
            return <MapPin className="w-4 h-4 text-purple-500" />
          default:
            return <Activity className="w-4 h-4 text-gray-500" />
        }
      }

      const getTimeAgo = (timestamp: string) => {
        const now = new Date()
        const activityTime = new Date(timestamp)
        const diffInMinutes = Math.floor((now.getTime() - activityTime.getTime()) / (1000 * 60))
        
        if (diffInMinutes < 1) return 'Agora mesmo'
        if (diffInMinutes < 60) return `há ${diffInMinutes}min`
        if (diffInMinutes < 1440) return `há ${Math.floor(diffInMinutes / 60)}h`
        return `há ${Math.floor(diffInMinutes / 1440)}d`
      }

      return (
        <div key={activity.id} className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
          <div className="flex-shrink-0">
            {getIcon()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {activity.title}
            </p>
            <p className="text-xs text-gray-500">
              {activity.action} • {getTimeAgo(activity.timestamp)}
            </p>
          </div>
        </div>
      )
    }), [stats.recentActivity]
  )

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  if (loading) {
    return (
      <AppLayoutWrapper>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Painel de Controlo</h1>
              <p className="text-gray-600">Bem-vindo ao painel de administração da História de Lisboa</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow border animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  if (error) {
    return (
      <AppLayoutWrapper>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Painel de Controlo</h1>
              <p className="text-gray-600">Bem-vindo ao painel de administração da História de Lisboa</p>
            </div>
          </div>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Erro ao carregar painel</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
                <button
                  onClick={fetchDashboardData}
                  className="mt-2 text-sm text-red-800 hover:text-red-900 underline"
                >
                  Tentar novamente
                </button>
              </div>
            </div>
          </div>
        </div>
      </AppLayoutWrapper>
    )
  }

  return (
    <AppLayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Welcome to your Lisbon History backoffice</p>
          </div>
        </div>
        
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Histórias Publicadas"
            value={stats.stories.published}
            icon={BookOpen}
            color="bg-gradient-to-br from-blue-500 to-blue-700"
            subtitle={`${stats.stories.draft} rascunho, ${stats.stories.archived} arquivadas`}
            trend={`${publishedPercentage}%`}
            trendValue="do total"
          />
          
          <StatCard
            title="Categorias Ativas"
            value={stats.categories.active}
            icon={Tag}
            color="bg-gradient-to-br from-green-500 to-green-700"
            subtitle={`${stats.categories.total} total`}
            trend={`${activePercentage}%`}
            trendValue="taxa ativa"
          />
          
          <StatCard
            title="Localizações Ativas"
            value={stats.locations.active}
            icon={MapPin}
            color="bg-gradient-to-br from-purple-500 to-purple-700"
            subtitle={`${stats.locations.total} total`}
            trend={`${activePercentage}%`}
            trendValue="taxa ativa"
          />
          
          <StatCard
            title="Utilizadores"
            value={stats.users.total}
            icon={Shield}
            color="bg-gradient-to-br from-orange-500 to-orange-700"
            subtitle={`${stats.users.verified} verificados`}
            trend={`${verifiedPercentage}%`}
            trendValue="verificados"
          />
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Atividade Recente</h3>
                <Button 
                  onClick={() => handleViewAll('/stories')} 
                  variant="ghost" 
                  size="sm"
                  className="text-blue-600 hover:text-blue-700"
                >
                  Ver tudo
                </Button>
              </div>
            </div>
            <div className="p-6">
              {recentActivityItems.length > 0 ? (
                <div className="space-y-2">
                  {recentActivityItems}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">Nenhuma atividade recente</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Ações Rápidas</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 gap-3">
                <button 
                  onClick={handleCreateStory} 
                  className="btn-primary justify-start"
                >
                  <BookOpen className="w-4 h-4 mr-2" />
                  + História
                </button>
                <button 
                  onClick={handleCreateLocation} 
                  className="btn-primary justify-start"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  + Localização
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modals */}
        <StoryModal
          isOpen={storyModalOpen}
          onClose={handleStoryModalClose}
          story={editingStory}
          onSubmit={handleStorySubmit}
        />

        <LocationModal
          isOpen={locationModalOpen}
          onClose={handleLocationModalClose}
          location={editingLocation}
          onSubmit={handleLocationSubmit}
        />
      </div>
    </AppLayoutWrapper>
  )
})

DashboardContent.displayName = 'DashboardContent'
