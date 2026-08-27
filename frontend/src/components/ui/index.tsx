/**
 * Shared UI components using the design system CSS classes.
 * All components are renderless/unstyled-free — they use .card, .btn-*, .badge-* etc.
 */
import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { colors, type AlertSeverity, ALERT_COLORS, ALERT_BG, type TxStatus, TX_COLORS, type UserStatus, USER_STATUS_COLORS } from '@/theme/tokens'

// ─── Card ────────────────────────────────────────────────────────────────────
interface CardProps {
  children: ReactNode
  className?: string
  glowColor?: string
  hover?: boolean
}
export function Card({ children, className = '', glowColor, hover = false }: CardProps) {
  return (
    <div
      className={`card animate-fade-in ${hover ? 'cursor-pointer' : ''} ${className}`}
      style={glowColor ? { boxShadow: `0 0 0 1px ${glowColor}15, 0 1px 3px rgba(0,0,0,0.4)` } : undefined}
    >
      {glowColor && (
        <div
          className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-[0.06] blur-3xl pointer-events-none"
          style={{ background: glowColor, transform: 'translate(40%,-40%)' }}
        />
      )}
      {children}
    </div>
  )
}

// ─── Button ──────────────────────────────────────────────────────────────────
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'icon'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}
export function Button({
  variant = 'secondary',
  size = 'md',
  loading,
  leftIcon,
  rightIcon,
  children,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const sizeClasses = {
    sm: 'text-xs px-2.5 py-1.5 gap-1.5',
    md: 'text-sm px-3.5 py-2 gap-2',
    lg: 'text-sm px-5 py-2.5 gap-2',
  }[size]

  return (
    <button
      className={`btn btn-${variant} ${sizeClasses} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin-slow" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
          <path d="M12 2a10 10 0 0110 10" />
        </svg>
      ) : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
}

// ─── Badge ───────────────────────────────────────────────────────────────────
type BadgeVariant = 'teal' | 'danger' | 'warning' | 'success' | 'info' | 'purple' | 'muted'
interface BadgeProps { variant?: BadgeVariant; children: ReactNode; className?: string }
export function Badge({ variant = 'muted', children, className = '' }: BadgeProps) {
  return <span className={`badge badge-${variant} ${className}`}>{children}</span>
}

// ─── Alert Severity Badge ─────────────────────────────────────────────────────
export function AlertBadge({ severity }: { severity: AlertSeverity }) {
  const c = ALERT_COLORS[severity]
  const bg = ALERT_BG[severity]
  return (
    <span
      className="badge"
      style={{ background: bg, color: c }}
    >
      {severity}
    </span>
  )
}

// ─── Transaction Status Badge ─────────────────────────────────────────────────
export function TxBadge({ status }: { status: TxStatus }) {
  const c = TX_COLORS[status]
  return (
    <span
      className="badge"
      style={{ background: `${c}18`, color: c }}
    >
      {status}
    </span>
  )
}

// ─── User Status Badge ────────────────────────────────────────────────────────
const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE:    'Actif',
  INACTIVE:  'Inactif',
  SUSPENDED: 'Suspendu',
  PENDING:   'En attente',
}
export function UserStatusBadge({ status }: { status: UserStatus }) {
  const c = USER_STATUS_COLORS[status]
  return (
    <span
      className="badge"
      style={{ background: `${c}18`, color: c }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />
      {USER_STATUS_LABELS[status]}
    </span>
  )
}

// ─── Avatar ──────────────────────────────────────────────────────────────────
interface AvatarProps {
  name?: string
  size?: 'sm' | 'md' | 'lg'
  color?: string
  className?: string
}
export function Avatar({ name = '', size = 'md', color = colors.teal, className = '' }: AvatarProps) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <div
      className={`avatar avatar-${size} ${className}`}
      style={{ background: color, color: colors.bgBase }}
    >
      {initials || 'U'}
    </div>
  )
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
interface ProgressProps {
  value: number       // 0-100
  color?: string
  label?: string
  showValue?: boolean
  className?: string
}
export function Progress({ value, color = colors.teal, label, showValue = true, className = '' }: ProgressProps) {
  return (
    <div className={`space-y-1 ${className}`}>
      {(label || showValue) && (
        <div className="flex justify-between text-xs">
          {label && <span style={{ color: colors.textMuted }}>{label}</span>}
          {showValue && <span style={{ color }} className="font-medium">{value}%</span>}
        </div>
      )}
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  )
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
interface SkeletonProps { width?: string; height?: string; className?: string; rounded?: boolean }
export function Skeleton({ width = '100%', height = '1rem', className = '', rounded = false }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius: rounded ? '9999px' : undefined }}
    />
  )
}

// ─── Divider ─────────────────────────────────────────────────────────────────
export function Divider({ className = '' }: { className?: string }) {
  return <div className={`divider ${className}`} />
}

// ─── Empty State ──────────────────────────────────────────────────────────────
interface EmptyStateProps {
  title: string
  desc?: string
  icon?: ReactNode
  action?: ReactNode
}
export function EmptyState({ title, desc, icon, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && (
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-1"
          style={{ background: colors.bgOverlay, color: colors.textMuted }}>
          {icon}
        </div>
      )}
      <p className="text-sm font-medium" style={{ color: colors.textSecondary }}>{title}</p>
      {desc && <p className="text-xs" style={{ color: colors.textMuted }}>{desc}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

// ─── Page Header ──────────────────────────────────────────────────────────────
interface PageHeaderProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  breadcrumb?: string[]
}
export function PageHeader({ title, subtitle, actions, breadcrumb }: PageHeaderProps) {
  return (
    <div className="page-header animate-fade-in">
      <div>
        {breadcrumb && (
          <p className="text-xs mb-1" style={{ color: colors.textFaint }}>
            {breadcrumb.join(' / ')}
          </p>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  )
}

// ─── Alert Banner ─────────────────────────────────────────────────────────────
interface AlertBannerProps {
  type: 'danger' | 'warning' | 'success' | 'info'
  title: string
  message?: string
  onClose?: () => void
}
export function AlertBanner({ type, title, message, onClose }: AlertBannerProps) {
  return (
    <div className={`alert-banner alert-banner-${type} animate-fade-in`} role="alert">
      <div className="flex-1">
        <p className="font-medium text-sm">{title}</p>
        {message && <p className="text-xs opacity-80 mt-0.5">{message}</p>}
      </div>
      {onClose && (
        <button onClick={onClose} className="btn-icon opacity-60 hover:opacity-100" aria-label="Fermer">
          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardCmpProps {
  label: string
  value: string | number
  delta?: string
  deltaUp?: boolean
  color?: string
  icon?: ReactNode
  loading?: boolean
}
export function StatCard({ label, value, delta, deltaUp, color = colors.teal, icon, loading }: StatCardCmpProps) {
  if (loading) {
    return (
      <div className="stat-card">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <Skeleton width="6rem" height="0.75rem" />
            <Skeleton width="5rem" height="1.5rem" />
          </div>
          <Skeleton width="2.5rem" height="2.5rem" />
        </div>
        <Skeleton width="8rem" height="0.75rem" />
      </div>
    )
  }

  return (
    <div className="stat-card" style={{ boxShadow: `0 0 0 1px ${color}12, 0 1px 3px rgba(0,0,0,0.4)` }}>
      {/* Glow blob */}
      <div
        className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-[0.05] blur-2xl pointer-events-none"
        style={{ background: color, transform: 'translate(30%,-30%)' }}
      />

      <div className="flex items-start justify-between relative">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: colors.textMuted }}>{label}</p>
          <p className="text-2xl font-bold" style={{ color: colors.textPrimary }}>{value}</p>
        </div>
        {icon && (
          <div className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{ background: `${color}18`, color }}>
            {icon}
          </div>
        )}
      </div>

      {delta !== undefined && (
        <p className={`text-xs font-medium flex items-center gap-1 relative ${deltaUp ? '' : ''}`}
          style={{ color: deltaUp ? colors.success : colors.danger }}>
          {deltaUp ? '↑' : '↓'} {delta}
        </p>
      )}
    </div>
  )
}

// ─── Live Indicator ────────────────────────────────────────────────────────────
export function LiveIndicator({ label = 'Surveillance active' }: { label?: string }) {
  return (
    <div className="hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full"
      style={{ background: colors.successBg, color: colors.success }}>
      <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: colors.success }} />
      {label}
    </div>
  )
}

// ─── Section Header ────────────────────────────────────────────────────────────
interface SectionHeaderProps { title: string; subtitle?: string; action?: ReactNode }
export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-4">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
