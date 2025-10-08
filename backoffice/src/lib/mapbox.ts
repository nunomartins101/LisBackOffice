/**
 * Mapbox Configuration
 * Centralized configuration for Mapbox GL JS integration
 */

export const MAPBOX_CONFIG = {
  accessToken: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || '',
  style: process.env.NEXT_PUBLIC_MAPBOX_STYLE || 'mapbox://styles/mapbox/streets-v12',
  defaultCenter: [-9.1400, 38.7150] as [number, number], // Lisbon
  defaultZoom: 14,
  // Disable telemetry to avoid console errors
  collectResourceTiming: false,
} as const

/**
 * Get Mapbox access token
 * @returns Mapbox access token
 * @throws Error if access token is not configured
 */
export function getMapboxToken(): string {
  const token = MAPBOX_CONFIG.accessToken
  if (!token) {
    throw new Error(
      'Mapbox access token is not configured. Please set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN in your .env file.'
    )
  }
  return token
}

/**
 * Get Mapbox style URL
 * @returns Mapbox style URL
 */
export function getMapboxStyle(): string {
  return MAPBOX_CONFIG.style
}

