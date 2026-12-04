import { useState, useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getNavGroupsForRole } from '@/layout/navigation/sidebarConfig'
import { ROLE_LABELS, ROLE_COLORS, type AppRole } from '@/theme/tokens'
import { ConfirmDialog } from '@/components/ui'

interface SidebarProps {
  isOpen:   boolean
  onClose:  () => void
  collapsed: boolean
}

export default function Sidebar({ isOpen, onClose, collapsed }: SidebarProps) {
  const { user, logout } = useAuth()
  const location         = useLocation()
  const overlayRef       = useRef<HTMLDivElement>(null)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  const userRole = (user?.roles?.find((r) =>
    Object.keys(ROLE_LABELS).includes(r)
  ) ?? 'ANALYST') as AppRole

  const navGroups = getNavGroupsForRole(user?.roles ?? [])
  const roleColor = ROLE_COLORS[userRole]
  const roleLabel = ROLE_LABELS[userRole] ?? userRole
  const initials  = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'U'

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && isOpen) onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  return (
    <>
      {isOpen && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-40 lg:hidden animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="main-sidebar"
        className={[
          'fixed top-0 left-0 h-full z-50 flex flex-col',
          'transition-all duration-300 ease-in-out',
          'lg:translate-x-0 lg:static lg:z-auto',
          collapsed ? 'lg:w-[68px]' : 'lg:w-[240px]',
          isOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full w-[240px]',
        ].join(' ')}
        style={{
          background: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
        }}
        aria-label="Navigation principale"
      >
        {/* Logo */}
        <div
          className="flex items-center h-16 px-4 shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3 overflow-hidden w-full">
            <div
              className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm text-white"
              style={{ background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-teal-dk))' }}
            >
              TG
            </div>
            <div
              className={[
                'flex flex-col leading-tight overflow-hidden transition-all duration-300',
                collapsed ? 'lg:w-0 lg:opacity-0' : 'lg:w-auto lg:opacity-100',
              ].join(' ')}
            >
              <span
                className="font-bold text-sm whitespace-nowrap tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                TrustGuard
              </span>
              <span
                className="text-[9px] whitespace-nowrap font-semibold tracking-widest uppercase"
                style={{ color: 'var(--accent-teal)' }}
              >
                Anti-Fraude · AML
              </span>
            </div>
          </div>
        </div>

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto py-2 px-2">
          {navGroups.map((group) => (
            <div key={group.groupKey} className="mb-1">
              {!collapsed ? (
                <p
                  className="px-3 pb-1 pt-3 text-[9px] font-bold tracking-[0.16em] uppercase select-none"
                  style={{ color: 'var(--text-faint)' }}
                >
                  {group.groupLabel}
                </p>
              ) : (
                <div
                  className="mx-2 my-2 h-px"
                  style={{ background: 'var(--border-subtle)' }}
                />
              )}

              {group.items.map((item) => {
                const isActive = location.pathname === item.path
                return (
                  <NavLink
                    key={item.key}
                    to={item.path}
                    onClick={() => window.innerWidth < 1024 && onClose()}
                    title={collapsed ? item.label : undefined}
                    className={[
                      'relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm mb-0.5',
                      'transition-all duration-150 outline-none select-none group',
                    ].join(' ')}
                    style={{
                      background: isActive ? 'var(--accent-teal-bg)' : 'transparent',
                      color: isActive ? 'var(--accent-teal)' : 'var(--text-muted)',
                      fontWeight: isActive ? 600 : 400,
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'var(--bg-elevated)'
                        e.currentTarget.style.color      = 'var(--text-primary)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'transparent'
                        e.currentTarget.style.color      = 'var(--text-muted)'
                      }
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full"
                        style={{ background: 'var(--accent-teal)' }}
                      />
                    )}

                    <span className="shrink-0 w-4 h-4 flex items-center justify-center">
                      {item.icon}
                    </span>

                    <span
                      className={[
                        'flex-1 font-medium whitespace-nowrap overflow-hidden transition-all duration-300',
                        collapsed ? 'lg:w-0 lg:opacity-0 lg:overflow-hidden' : 'lg:opacity-100',
                      ].join(' ')}
                    >
                      {item.label}
                    </span>

                    {item.badge && !collapsed && (
                      <span
                        className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                        style={{
                          background: 'var(--accent-teal-bg)',
                          color: 'var(--accent-teal)',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        {/* User Footer */}
        <div
          className="shrink-0 p-3"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div className={['flex items-center gap-3', collapsed ? 'lg:justify-center' : ''].join(' ')}>
            <div
              className="avatar avatar-md shrink-0 text-white font-bold"
              style={{ background: roleColor }}
            >
              {initials}
            </div>

            <div
              className={[
                'flex-1 min-w-0 transition-all duration-300',
                collapsed ? 'lg:w-0 lg:opacity-0 lg:overflow-hidden' : 'lg:opacity-100',
              ].join(' ')}
            >
              <p
                className="text-xs font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {user?.firstName} {user?.lastName}
              </p>
              <p
                className="text-[10px] truncate font-mono font-medium"
                style={{ color: roleColor }}
              >
                {roleLabel}
              </p>
            </div>

            {!collapsed && (
              <button
                onClick={() => setShowLogoutConfirm(true)}
                title="Se déconnecter"
                className="btn-icon shrink-0 rounded-lg transition-all duration-150"
                style={{ color: 'var(--text-faint)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--color-danger)'
                  e.currentTarget.style.background = 'var(--danger-bg)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-faint)'
                  e.currentTarget.style.background = 'transparent'
                }}
                aria-label="Se déconnecter"
              >
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Confirmation Dialog for Logout */}
      <ConfirmDialog
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false)
          logout()
        }}
        title="Confirmer la déconnexion"
        message="Êtes-vous sûr de vouloir vous déconnecter de TrustGuard ? Votre session active sera fermée et vos identifiants seront demandés à la prochaine connexion."
        confirmText="Se déconnecter"
        cancelText="Rester connecté"
        variant="danger"
      />
    </>
  )
}
