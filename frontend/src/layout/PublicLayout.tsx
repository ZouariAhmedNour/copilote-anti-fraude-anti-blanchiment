import { type ReactNode } from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function PublicLayout({ children }: { children?: ReactNode }) {
  const { isAuthenticated, isInitializing } = useAuth()

  if (isInitializing) {
    return null
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      {children || <Outlet />}
    </div>
  )
}
