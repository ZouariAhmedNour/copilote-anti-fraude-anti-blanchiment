import { useAuth } from '@/modules/auth/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { colors } from '@/theme/tokens'

interface NavbarProps {
  onMenuToggle: () => void
  onCollapseToggle: () => void
  collapsed: boolean
}

export default function Navbar({ onMenuToggle, onCollapseToggle, collapsed }: NavbarProps) {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const initials =
    [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'U'

  return (
    <header
      id="main-navbar"
      className="sticky top-0 z-30 h-16 flex items-center gap-4 px-4 lg:px-6 border-b transition-colors"
      style={{
        background: colors.bgSurface,
        borderColor: colors.borderSubtle,
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Mobile menu toggle */}
      <button
        id="mobile-menu-btn"
        onClick={onMenuToggle}
        className="lg:hidden btn-icon"
        aria-label="Ouvrir le menu"
        aria-controls="main-sidebar"
      >
        <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* Desktop collapse toggle */}
      <button
        id="collapse-sidebar-btn"
        onClick={onCollapseToggle}
        className="hidden lg:flex btn-icon"
        aria-label={collapsed ? 'Étendre la sidebar' : 'Réduire la sidebar'}
        title={collapsed ? 'Étendre' : 'Réduire'}
      >
        <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          {collapsed ? (
            <>
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="15" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </>
          ) : (
            <>
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="9" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </>
          )}
        </svg>
      </button>

      {/* Breadcrumb / Title space */}
      <div className="flex-1">
        <span className="text-xs font-semibold uppercase tracking-wider hidden sm:inline-block" style={{ color: colors.accentTeal }}>
          TrustGuard · Plateforme Administrative
        </span>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* Theme Toggle Button (Light/Dark mode) */}
        <button
          id="theme-toggle-btn"
          onClick={toggleTheme}
          className="btn-icon"
          title={theme === 'light' ? 'Passer en mode Sombre' : 'Passer en mode Clair (Bleu & Blanc)'}
          aria-label="Basculer le thème"
        >
          {theme === 'light' ? (
            // Moon icon to switch to dark mode
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          ) : (
            // Sun icon to switch to light mode
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          )}
        </button>

        {/* Notifications */}
        <button
          id="notifications-btn"
          className="relative btn-icon"
          aria-label="Notifications"
        >
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 01-3.46 0" />
          </svg>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: colors.danger }} />
        </button>

        {/* User Avatar */}
        <div
          className="avatar avatar-md cursor-pointer select-none"
          style={{ background: colors.accentTeal, color: '#FFFFFF' }}
          title={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
          aria-label="Profil utilisateur"
        >
          {initials}
        </div>
      </div>
    </header>
  )
}
