import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import NotificationPopover from './NotificationPopover'

interface NavbarProps {
  onMenuToggle: () => void
  onCollapseToggle: () => void
  collapsed: boolean
}

export default function Navbar({ onMenuToggle, onCollapseToggle, collapsed }: NavbarProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const initials =
    [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'U'

  return (
    <header
      id="main-navbar"
      className="sticky top-0 z-30 h-16 flex items-center gap-3 px-4 lg:px-5"
      style={{
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      {/* Mobile menu toggle */}
      <button
        id="mobile-menu-btn"
        onClick={onMenuToggle}
        className="lg:hidden btn-icon rounded-xl"
        aria-label="Ouvrir le menu"
        aria-controls="main-sidebar"
      >
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* Desktop collapse toggle */}
      <button
        id="collapse-sidebar-btn"
        onClick={onCollapseToggle}
        className="hidden lg:flex btn-icon rounded-xl"
        aria-label={collapsed ? 'Étendre la sidebar' : 'Réduire la sidebar'}
        title={collapsed ? 'Étendre' : 'Réduire'}
      >
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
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

      {/* Title */}
      <div className="flex-1">
        <div className="hidden sm:flex items-center gap-2">
          <span
            className="text-[11px] font-bold uppercase tracking-[0.14em]"
            style={{ color: 'var(--accent-teal)' }}
          >
            TrustGuard
          </span>
          <span
            className="text-[11px]"
            style={{ color: 'var(--border-medium)' }}
          >
            ·
          </span>
          <span
            className="text-[11px] font-medium tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Plateforme Antifraude & AML
          </span>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1.5">
        {/* Theme Toggle */}
        <button
          id="theme-toggle-btn"
          onClick={toggleTheme}
          className="btn-icon rounded-xl w-9 h-9 flex items-center justify-center transition-all duration-200"
          title={theme === 'light' ? 'Mode sombre' : 'Mode clair'}
          aria-label="Basculer le thème"
          style={{
            background: theme === 'dark' ? 'var(--accent-teal-bg)' : 'transparent',
            color: theme === 'dark' ? 'var(--accent-teal)' : 'var(--text-muted)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-elevated)'
            e.currentTarget.style.color = 'var(--text-primary)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = theme === 'dark' ? 'var(--accent-teal-bg)' : 'transparent'
            e.currentTarget.style.color = theme === 'dark' ? 'var(--accent-teal)' : 'var(--text-muted)'
          }}
        >
          {theme === 'light' ? (
            <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          ) : (
            <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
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
        <NotificationPopover />

        {/* User Avatar */}
        <div
          onClick={() => navigate('/settings')}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm cursor-pointer select-none transition-opacity duration-150 hover:opacity-85"
          style={{ background: 'var(--accent-teal)' }}
          title={`${user?.firstName ?? ''} ${user?.lastName ?? ''} · Ouvrir les paramètres`}
          aria-label="Profil utilisateur"
        >
          {initials}
        </div>
      </div>
    </header>
  )
}
