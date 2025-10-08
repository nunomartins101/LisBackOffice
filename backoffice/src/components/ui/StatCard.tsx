'use client'

import React from 'react'
import { TrendingUp } from 'lucide-react'

interface StatCardProps {
  title: string
  value: number
  icon: React.ComponentType<{ className?: string }>
  color: string
  subtitle?: string
  trend?: string
  trendValue?: string
  trendDirection?: 'up' | 'down'
}

export const StatCard = React.memo(({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  subtitle,
  trend,
  trendValue,
  trendDirection = 'up'
}: StatCardProps) => {
  const displayValue = typeof value === 'number' && !Number.isNaN(value) ? value : 0
  
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 text-xs font-medium ${
            trendDirection === 'up' ? 'text-green-600' : 'text-red-600'
          }`}>
            {trendDirection === 'up' ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingUp className="h-3 w-3 rotate-180" />
            )}
            <span>{trendValue || trend}</span>
          </div>
        )}
      </div>
      
      <div className="space-y-2">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-3xl font-bold text-gray-900">{displayValue.toLocaleString()}</p>
        {subtitle && (
          <p className="text-sm text-gray-500">{subtitle}</p>
        )}
      </div>
    </div>
  )
})

StatCard.displayName = 'StatCard'
