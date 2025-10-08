'use client'

import dynamic from 'next/dynamic'

// Dynamically import Supabase to avoid build issues
const AuthCallback = dynamic(() => import('@/app/auth/callback/AuthCallback'), { ssr: false })

export default function AuthCallbackPage() {
  return <AuthCallback />
}
