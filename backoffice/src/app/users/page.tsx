'use client'

import dynamic from 'next/dynamic'

const UsersContent = dynamic(() => import('@/app/users/UsersContent').then(mod => ({ default: mod.UsersContent })), { ssr: false })

export default function UsersPage() {
  return <UsersContent />
}
