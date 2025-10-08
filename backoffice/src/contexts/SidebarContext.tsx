'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

interface SidebarContextType {
  isCollapsed: boolean
  toggleSidebar: () => void
  collapseSidebar: () => void
  expandSidebar: () => void
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined)

export function SidebarProvider({ children }: { children: ReactNode }) {
  // Usar localStorage para persistir o estado da sidebar
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar-collapsed')
      return saved ? JSON.parse(saved) : false
    }
    return false
  })

  const toggleSidebar = () => {
    setIsCollapsed((prev: boolean) => {
      const newState = !prev
      if (typeof window !== 'undefined') {
        localStorage.setItem('sidebar-collapsed', JSON.stringify(newState))
      }
      return newState
    })
  }

  const collapseSidebar = () => {
    setIsCollapsed(true)
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebar-collapsed', 'true')
    }
  }

  const expandSidebar = () => {
    setIsCollapsed(false)
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebar-collapsed', 'false')
    }
  }

  return (
    <SidebarContext.Provider value={{
      isCollapsed,
      toggleSidebar,
      collapseSidebar,
      expandSidebar
    }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  const context = useContext(SidebarContext)
  if (context === undefined) {
    throw new Error('useSidebar must be used within a SidebarProvider')
  }
  return context
}
