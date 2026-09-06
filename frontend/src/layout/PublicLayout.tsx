import { type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'

export default function PublicLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      {children || <Outlet />}
    </div>
  )
}
