import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '@/layout/components/Sidebar'
import Navbar from '@/layout/components/Navbar'

interface PrivateLayoutProps {
  children?: ReactNode
}

export default function PrivateLayout({ children }: PrivateLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-[#0B1220]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
      />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Navbar
          onMenuToggle={() => setSidebarOpen((v) => !v)}
          onCollapseToggle={() => setCollapsed((v) => !v)}
          collapsed={collapsed}
        />

        <main
          id="main-content"
          className="flex-1 overflow-y-auto"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#1E2D47 transparent' }}
        >
          {children || <Outlet />}
        </main>
      </div>
    </div>
  )
}
