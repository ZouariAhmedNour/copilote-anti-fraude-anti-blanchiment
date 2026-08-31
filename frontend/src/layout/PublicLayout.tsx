import { type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'

export default function PublicLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0B1220]">
      {children || <Outlet />}
    </div>
  )
}
