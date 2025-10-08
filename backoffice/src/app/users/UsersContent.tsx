'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper'
import { DataTable } from '@/components/ui/DataTable'
import { Filters } from '@/components/ui/Filters'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { UserRoleModal } from '@/components/users/UserRoleModal'
import { UserIcon, Shield, ShieldCheck, Users, UserCheck, UserX } from 'lucide-react'
import { User, UserStats } from '@/types'
import { usersApi } from '@/lib/api'
import { toast } from 'sonner'

export const UsersContent = React.memo(() => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<UserStats | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  })
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    is_verified: '',
    created_after: '',
    created_before: ''
  })
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false)

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true)
      const response = await usersApi.getAll({
        page: pagination.page,
        limit: pagination.limit,
        search: filters.search,
        role: filters.role,
        is_verified: filters.is_verified === 'true' ? true : filters.is_verified === 'false' ? false : undefined,
        created_after: filters.created_after,
        created_before: filters.created_before
      })
      
      // Ensure response.data is always an array
      const userData = Array.isArray(response.data) ? response.data : []
      setUsers(userData)
      setPagination(prev => ({
        ...prev,
        total: response.total || 0,
        totalPages: response.totalPages || 0
      }))
    } catch (error) {
      console.error('Error fetching users:', error)
      toast.error('Falha ao carregar utilizadores')
      setUsers([])
      setPagination(prev => ({
        ...prev,
        total: 0,
        totalPages: 0
      }))
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.limit, filters])

  // Fetch user statistics
  const fetchStats = useCallback(async () => {
    try {
      const userStats = await usersApi.getStats()
      setStats(userStats)
    } catch (error) {
      console.error('Error fetching user stats:', error)
      setStats(null)
    }
  }, [])

  // Load data on mount and when filters/pagination change
  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  // Handle filters change from Filters component
  const handleFiltersChange = useCallback((newFilters: Record<string, unknown>) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters
    }))
    setPagination(prev => ({ ...prev, page: 1 })) // Reset to first page when filters change
  }, [])

  // Handle page change
  const handlePageChange = useCallback((newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }))
  }, [])

  // Handle limit change
  const handleLimitChange = useCallback((newLimit: number) => {
    setPagination(prev => ({ ...prev, limit: newLimit, page: 1 }))
  }, [])

  // Handle role update
  const handleRoleUpdate = useCallback(async () => {
    await fetchUsers() // Refresh the list
    await fetchStats() // Refresh stats
  }, [fetchUsers, fetchStats])

  // Handle edit user
  const handleEditUser = useCallback((user: User) => {
    setSelectedUser(user)
    setIsRoleModalOpen(true)
  }, [])

  // Handle close modal
  const handleCloseModal = useCallback(() => {
    setIsRoleModalOpen(false)
    setSelectedUser(null)
  }, [])

  // Memoize expensive calculations
  const filterOptions = useMemo(() => [
    {
      id: 'search',
      label: 'Procurar',
      icon: UserIcon,
      type: 'search' as const,
      placeholder: 'Procurar por email ou nome de utilizador...',
      options: []
    },
    {
      id: 'role',
      label: 'Função',
      icon: Shield,
      type: 'select' as const,
      options: [
        { value: '', label: 'Todas as Funções' },
        { value: 'user', label: 'Utilizador' },
        { value: 'moderator', label: 'Moderador' },
        { value: 'admin', label: 'Administrador' }
      ]
    },
    {
      id: 'is_verified',
      label: 'Verificação',
      icon: ShieldCheck,
      type: 'select' as const,
      options: [
        { value: '', label: 'Todos' },
        { value: 'true', label: 'Verificado' },
        { value: 'false', label: 'Não Verificado' }
      ]
    }
  ], [])

  // Memoize table columns to prevent unnecessary re-renders
  const columns = useMemo(() => [
    {
      key: 'email',
      label: 'Email',
      render: (value: unknown) => (
        <span className="font-medium text-gray-900">{String(value)}</span>
      )
    },
    {
      key: 'username',
      label: 'Nome de Utilizador',
      render: (value: unknown) => (
        <span className="text-gray-900">{String(value) || 'N/A'}</span>
      )
    },
    {
      key: 'role',
      label: 'Função',
      render: (value: unknown) => {
        const roleColors = {
          admin: 'bg-red-100 text-red-800',
          moderator: 'bg-yellow-100 text-yellow-800',
          user: 'bg-blue-100 text-blue-800'
        }
        return (
          <Badge className={roleColors[String(value) as keyof typeof roleColors] || 'bg-gray-100 text-gray-800'}>
            {String(value)}
          </Badge>
        )
      }
    },
    {
      key: 'is_verified',
      label: 'Estado',
      render: (value: unknown) => {
        const isVerified = Boolean(value)
        return (
          <div className="flex items-center space-x-2">
            {isVerified ? (
              <UserCheck className="w-4 h-4 text-green-500" />
            ) : (
              <UserX className="w-4 h-4 text-red-500" />
            )}
            <span className={isVerified ? 'text-green-700' : 'text-red-700'}>
              {isVerified ? 'Verificado' : 'Não Verificado'}
            </span>
          </div>
        )
      }
    },
    {
      key: 'updated_at',
      label: 'Atualizado',
      render: (value: unknown) => (
        <span className="text-gray-500">
          {value ? new Date(String(value)).toLocaleDateString() : '—'}
        </span>
      )
    }
  ], [])

  // Memoize actions renderer to prevent unnecessary re-renders
  const renderActions = useCallback((item: { id: string }) => {
    const user = item as User
    return (
      <div className="flex items-center space-x-2">
        <Button
          onClick={() => handleEditUser(user)}
          variant="outline"
          size="sm"
          className="text-blue-600 hover:text-blue-700"
        >
          <Shield className="w-4 h-4 mr-1" />
          Alterar Função
        </Button>
      </div>
    )
  }, [handleEditUser])

  return (
    <AppLayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Gestão de Utilizadores</h1>
          <p className="text-gray-600">Gerir contas de utilizadores, funções e permissões</p>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg shadow border">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total de Utilizadores</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow border">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <UserCheck className="w-6 h-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Verificados</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.verified}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow border">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Shield className="w-6 h-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Administradores</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.roles.admin || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow border">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <ShieldCheck className="w-6 h-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Moderadores</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.roles.moderator || 0}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <Filters
          filters={filterOptions}
          onFiltersChange={handleFiltersChange}
        />

        {/* Users Table */}
        <div className="bg-white shadow rounded-lg">
          <DataTable
            data={users}
            columns={columns}
            loading={loading}
            total={pagination.total}
            page={pagination.page}
            limit={pagination.limit}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            actions={renderActions}
          />
        </div>

        {/* Role Update Modal */}
        <UserRoleModal
          user={selectedUser}
          isOpen={isRoleModalOpen}
          onClose={handleCloseModal}
          onUserUpdated={handleRoleUpdate}
        />
      </div>
    </AppLayoutWrapper>
  )
})

UsersContent.displayName = 'UsersContent'
