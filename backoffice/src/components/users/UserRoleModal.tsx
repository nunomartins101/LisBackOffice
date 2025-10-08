'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { User } from '@/types'
import { usersApi } from '@/lib/api'
import { toast } from 'sonner'

interface UserRoleModalProps {
  user: User | null
  isOpen: boolean
  onClose: () => void
  onUserUpdated: () => void
}

export const UserRoleModal = React.memo(({ user, isOpen, onClose, onUserUpdated }: UserRoleModalProps) => {
  const [selectedRole, setSelectedRole] = useState<string>('')
  const [isVerified, setIsVerified] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState(false)

  // Set selected values when user changes
  useEffect(() => {
    if (user) {
      setSelectedRole(user.role)
      setIsVerified(user.is_verified)
    }
  }, [user])

  const handleUserUpdate = useCallback(async () => {
    if (!user || !selectedRole) return

    setIsLoading(true)
    try {
      await usersApi.updateRole(user.id, selectedRole as 'user' | 'moderator' | 'admin')
      toast.success(`Utilizador atualizado com sucesso`)
      onUserUpdated()
      onClose()
    } catch (error) {
      console.error('Error updating user:', error)
      toast.error('Falha ao atualizar utilizador')
    } finally {
      setIsLoading(false)
    }
  }, [user, selectedRole, onUserUpdated, onClose])

  const handleClose = useCallback(() => {
    if (!isLoading) {
      onClose()
    }
  }, [isLoading, onClose])

  const handleRoleChange = useCallback((newRole: string) => {
    setSelectedRole(newRole)
  }, [])

  const handleVerificationChange = useCallback((newStatus: string) => {
    setIsVerified(newStatus === 'verified')
  }, [])

  if (!user) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Utilizador</DialogTitle>
          <DialogDescription>
            Atualizar função e estado de verificação para o utilizador <strong>{user.email}</strong>
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="role" className="text-right">
              Função
            </label>
            <div className="col-span-3">
              <Select value={selectedRole} onValueChange={handleRoleChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar uma função" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Utilizador</SelectItem>
                  <SelectItem value="moderator">Moderador</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="status" className="text-right">
              Estado
            </label>
            <div className="col-span-3">
              <Select value={isVerified ? 'verified' : 'unverified'} onValueChange={handleVerificationChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="verified">Verificado</SelectItem>
                  <SelectItem value="unverified">Não Verificado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="text-sm text-gray-600">
            <p><strong>Utilizador:</strong> Acesso básico a histórias e localizações</p>
            <p><strong>Moderador:</strong> Pode gerir conteúdo e ver dados de utilizadores</p>
            <p><strong>Administrador:</strong> Acesso completo a todas as funcionalidades e gestão de utilizadores</p>
          </div>
        </div>
        
        <DialogFooter>
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button 
            type="button" 
            onClick={handleUserUpdate}
            disabled={isLoading || !selectedRole}
          >
            {isLoading ? 'A atualizar...' : 'Atualizar Utilizador'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
})

UserRoleModal.displayName = 'UserRoleModal'

