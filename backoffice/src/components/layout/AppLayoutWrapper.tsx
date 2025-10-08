'use client'

import { SidebarProvider } from '@/contexts/SidebarContext'
import { AppLayout } from './AppLayout'

interface AppLayoutWrapperProps {
  children: React.ReactNode
}

export function AppLayoutWrapper({ children }: AppLayoutWrapperProps) {
  return (
    <SidebarProvider>
      <AppLayout>
        {children}
      </AppLayout>
    </SidebarProvider>
  )
}
