'use client'

import React from 'react'
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts'

interface AltitudeChartProps {
  heightData: Array<[number, number | null]> // [distance, height] pairs from Valhalla
  className?: string
}

export function AltitudeChart({ heightData, className = '' }: AltitudeChartProps) {
  // Filter out null heights and convert to chart format
  const chartData = heightData
    .filter(([, height]) => height !== null && height !== undefined)
    .map(([distance, height]) => ({
      distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
      altitude: Math.round(height! * 10) / 10, // Round to 1 decimal place
    }))

  if (chartData.length === 0) {
    return (
      <div className={`flex items-center justify-center h-64 bg-gray-50 rounded-lg border border-gray-200 ${className}`}>
        <div className="text-center text-gray-500">
          <div className="text-sm">📊</div>
          <div className="text-sm mt-2">Dados de altitude não disponíveis</div>
        </div>
      </div>
    )
  }

  // Calculate some stats for the tooltip
  const minAltitude = Math.min(...chartData.map(d => d.altitude))
  const maxAltitude = Math.max(...chartData.map(d => d.altitude))
  const totalDistance = chartData[chartData.length - 1]?.distance || 0

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: { distance: number; altitude: number } }> }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900">
            Distância: {data.distance.toFixed(3)} km
          </p>
          <p className="text-sm text-blue-600">
            Altitude: {data.altitude.toFixed(1)} m
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-900 mb-1">
          📊 Perfil de Altitude
        </h4>
        <p className="text-xs text-gray-500">
          Altitude vs Distância • Min: {minAltitude.toFixed(1)}m • Max: {maxAltitude.toFixed(1)}m • Total: {totalDistance.toFixed(2)}km
        </p>
      </div>
      
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{
              top: 10,
              right: 10,
              left: 10,
              bottom: 10,
            }}
          >
            <defs>
              <linearGradient id="altitudeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="distance" 
              stroke="#6b7280"
              fontSize={11}
              tickFormatter={(value) => {
                // Mostrar mais precisão para distâncias pequenas
                if (value < 1) {
                  return `${(value * 1000).toFixed(0)}m`
                } else if (value < 10) {
                  return `${value.toFixed(2)}km`
                } else {
                  return `${value.toFixed(1)}km`
                }
              }}
            />
            <YAxis 
              stroke="#6b7280"
              fontSize={11}
              tickFormatter={(value) => `${value}m`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="altitude"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#altitudeGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#3b82f6' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
