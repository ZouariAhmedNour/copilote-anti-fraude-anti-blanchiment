import { type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'

/**
 * PublicLayout — shell for unauthenticated pages (login, etc.)
 * Uses <Outlet /> for React Router v6 nested routes.
 */
export default function PublicLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0B1220]">
      {children || <Outlet />}
    </div>
  )
}
