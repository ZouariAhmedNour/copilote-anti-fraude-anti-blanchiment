import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getNavGroupsForRole } from '@/layout/navigation/sidebarConfig'
import { colors, ROLE_LABELS, ROLE_COLORS, type AppRole } from '@/theme/tokens'

interface SidebarProps {
  isOpen:   boolean
  onClose:  () => void
  collapsed: boolean
}

export default function Sidebar({ isOpen, onClose, collapsed }: SidebarProps) {
  const { user, logout } = useAuth()
  const location         = useLocation()
  const overlayRef       = useRef<HTMLDivElement>(null)

  const userRole = (user?.roles?.find((r) =>
    Object.keys(ROLE_LABELS).includes(r)
  ) ?? 'ANALYST') as AppRole

  const navGroups = getNavGroupsForRole(user?.roles ?? [])
  const roleColor = ROLE_COLORS[userRole] ?? colors.teal
  const roleLabel = ROLE_LABELS[userRole] ?? userRole
  const initials  = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'U'

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && isOpen) onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Prevent body scroll on mobile when open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-40 lg:hidden animate-fade-in"
          style={{ background: 'rgba(11,18,32,0.8)', backdropFilter: 'blur(4px)' }}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="main-sidebar"
        className={[
          'fixed top-0 left-0 h-full z-50 flex flex-col',
          'border-r',
          'transition-all duration-300 ease-in-out',
          // Desktop — always visible, collapsible width
          'lg:translate-x-0 lg:static lg:z-auto',
          collapsed ? 'lg:w-[68px]' : 'lg:w-[240px]',
          // Mobile — drawer
          isOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full w-[240px]',
        ].join(' ')}
        style={{
          background: colors.bgSurface,
          borderColor: colors.borderSubtle,
        }}
        aria-label="Navigation principale"
      >
        {/* ── Logo ── */}
        <div
          className="flex items-center h-16 px-4 shrink-0 border-b"
          style={{ borderColor: colors.borderSubtle }}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div
              className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm bg-gradient-brand"
              style={{ color: colors.bgBase, flexShrink: 0 }}
            >
              TG
            </div>
            <div
              className={[
                'flex flex-col leading-none overflow-hidden transition-all duration-300',
                collapsed ? 'lg:w-0 lg:opacity-0' : 'lg:w-auto lg:opacity-100',
              ].join(' ')}
            >
              <span className="font-semibold text-sm whitespace-nowrap" style={{ color: colors.textPrimary }}>
                TrustGuard
              </span>
              <span className="text-[10px] whitespace-nowrap font-mono" style={{ color: colors.teal }}>
                Anti-Fraude & AML
              </span>
            </div>
          </div>
        </div>

        {/* ── Nav Groups ── */}
        <nav className="flex-1 overflow-y-auto py-3 scroll-area">
          {navGroups.map((group) => (
            <div key={group.groupKey} className="mb-1">
              {/* Group label */}
              {!collapsed ? (
                <p
                  className="px-4 pb-1 pt-3 text-[10px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: colors.textFaint }}
                >
                  {group.groupLabel}
                </p>
              ) : (
                <div className="mx-3 my-2 h-px" style={{ background: colors.borderSubtle }} />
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
                      'relative flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm',
                      'transition-all duration-150 outline-none select-none',
                    ].join(' ')}
                    style={{
                      background: isActive ? colors.bgOverlay : 'transparent',
                      color: isActive ? colors.teal : colors.textMuted,
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = colors.bgElevated
                        e.currentTarget.style.color      = colors.textSecondary
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'transparent'
                        e.currentTarget.style.color      = colors.textMuted
                      }
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {/* Active bar */}
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full"
                        style={{ background: colors.teal }}
                      />
                    )}

                    <span className="shrink-0">{item.icon}</span>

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
                        className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider"
                        style={{ background: colors.tealBg, color: colors.teal }}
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

        {/* ── User Footer ── */}
        <div
          className="shrink-0 p-3 border-t"
          style={{ borderColor: colors.borderSubtle }}
        >
          <div className={['flex items-center gap-3', collapsed ? 'lg:justify-center' : ''].join(' ')}>
            {/* Avatar */}
            <div
              className="avatar avatar-md shrink-0"
              style={{ background: roleColor, color: colors.bgBase }}
            >
              {initials}
            </div>

            {/* Info */}
            <div
              className={[
                'flex-1 min-w-0 transition-all duration-300',
                collapsed ? 'lg:w-0 lg:opacity-0 lg:overflow-hidden' : 'lg:opacity-100',
              ].join(' ')}
            >
              <p className="text-xs font-medium truncate" style={{ color: colors.textPrimary }}>
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-[10px] truncate font-mono" style={{ color: roleColor }}>
                {roleLabel}
              </p>
            </div>

            {/* Logout */}
            {!collapsed && (
              <button
                onClick={logout}
                title="Se déconnecter"
                className="btn-icon shrink-0"
                style={{ color: colors.textFaint }}
                onMouseEnter={(e) => { e.currentTarget.style.color = colors.danger; e.currentTarget.style.background = colors.dangerBg }}
                onMouseLeave={(e) => { e.currentTarget.style.color = colors.textFaint; e.currentTarget.style.background = 'transparent' }}
                aria-label="Se déconnecter"
              >
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
