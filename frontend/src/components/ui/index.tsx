import type { ReactNode, ButtonHTMLAttributes } from 'react'
import {
  colors,
  type AlertSeverity,
  ALERT_COLORS,
  ALERT_BG,
  type TxStatus,
  TX_COLORS,
  type UserStatus,
  USER_STATUS_COLORS,
} from '@/theme/tokens'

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
      className={`card animate-fade-in relative overflow-hidden ${hover ? 'cursor-pointer' : ''} ${className}`}
      style={
        glowColor
          ? { boxShadow: `0 0 0 1px ${glowColor}20, var(--shadow-card)` }
          : undefined
      }
    >
      {glowColor && (
        <div
          className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-[0.05] blur-3xl pointer-events-none"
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
      className={`btn btn-${variant} ${sizeClasses} rounded-xl ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin-slow"
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
          <path d="M12 2a10 10 0 0110 10" />
        </svg>
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  )
}

// ─── Badge ───────────────────────────────────────────────────────────────────
type BadgeVariant = 'teal' | 'danger' | 'warning' | 'success' | 'info' | 'purple' | 'muted'
interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}
export function Badge({ variant = 'muted', children, className = '' }: BadgeProps) {
  return (
    <span className={`badge badge-${variant} ${className}`}>{children}</span>
  )
}

// ─── Alert Severity Badge ─────────────────────────────────────────────────────
const SEVERITY_LABELS: Record<AlertSeverity, string> = {
  CRITICAL: 'Critique',
  HIGH: 'Haute',
  MEDIUM: 'Moyenne',
  LOW: 'Faible',
}
export function AlertBadge({ severity }: { severity: AlertSeverity }) {
  const c  = ALERT_COLORS[severity]
  const bg = ALERT_BG[severity]
  return (
    <span
      className="badge"
      style={{ background: bg, color: c }}
    >
      {SEVERITY_LABELS[severity] ?? severity}
    </span>
  )
}

// ─── Transaction Status Badge ─────────────────────────────────────────────────
const TX_LABELS: Record<TxStatus, string> = {
  FLAGGED: 'Signalée',
  CLEAN:   'Propre',
  PENDING: 'En attente',
  BLOCKED: 'Bloquée',
}
export function TxBadge({ status }: { status: TxStatus }) {
  const c = TX_COLORS[status]
  return (
    <span
      className="badge"
      style={{ background: `${c}18`, color: c }}
    >
      {TX_LABELS[status] ?? status}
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
export function Avatar({
  name = '',
  size = 'md',
  color = colors.teal,
  className = '',
}: AvatarProps) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <div
      className={`avatar avatar-${size} ${className}`}
      style={{ background: color, color: '#FFFFFF' }}
    >
      {initials || 'U'}
    </div>
  )
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
interface ProgressProps {
  value: number
  color?: string
  label?: string
  showValue?: boolean
  className?: string
}
export function Progress({
  value,
  color = colors.teal,
  label,
  showValue = true,
  className = '',
}: ProgressProps) {
  return (
    <div className={`space-y-1 ${className}`}>
      {(label || showValue) && (
        <div className="flex justify-between text-xs">
          {label && (
            <span style={{ color: 'var(--text-muted)' }}>{label}</span>
          )}
          {showValue && (
            <span style={{ color }} className="font-medium">
              {value}%
            </span>
          )}
        </div>
      )}
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  )
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
interface SkeletonProps {
  width?: string
  height?: string
  className?: string
  rounded?: boolean
}
export function Skeleton({
  width = '100%',
  height = '1rem',
  className = '',
  rounded = false,
}: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md ${className}`}
      style={{
        width,
        height,
        background: 'var(--bg-elevated)',
        borderRadius: rounded ? '9999px' : undefined,
      }}
    />
  )
}

// ─── Divider ─────────────────────────────────────────────────────────────────
export function Divider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-px w-full ${className}`}
      style={{ background: 'var(--border-subtle)' }}
    />
  )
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
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-3">
      {icon && (
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
        >
          {icon}
        </div>
      )}
      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
        {title}
      </p>
      {desc && (
        <p className="text-xs max-w-sm" style={{ color: 'var(--text-muted)' }}>
          {desc}
        </p>
      )}
      {action && <div className="mt-1">{action}</div>}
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
          <p
            className="text-xs mb-1.5 flex items-center gap-1.5"
            style={{ color: 'var(--text-faint)' }}
          >
            {breadcrumb.map((crumb, i) => (
              <span key={crumb} className="flex items-center gap-1.5">
                {i > 0 && <span>/</span>}
                <span>{crumb}</span>
              </span>
            ))}
          </p>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex items-center gap-2 flex-wrap">{actions}</div>
      )}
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
const BANNER_COLORS = {
  danger:  { bg: 'var(--danger-bg)',  color: 'var(--color-danger)',  border: 'rgba(239,68,68,0.2)' },
  warning: { bg: 'var(--warning-bg)', color: 'var(--color-warning)', border: 'rgba(245,158,11,0.2)' },
  success: { bg: 'var(--success-bg)', color: 'var(--color-success)', border: 'rgba(16,185,129,0.2)' },
  info:    { bg: 'var(--info-bg)',    color: 'var(--color-info)',    border: 'rgba(59,130,246,0.2)' },
}
export function AlertBanner({ type, title, message, onClose }: AlertBannerProps) {
  const bc = BANNER_COLORS[type]
  return (
    <div
      className="flex items-start gap-3 px-4 py-3 rounded-xl border text-sm animate-fade-in"
      style={{ background: bc.bg, borderColor: bc.border, color: bc.color }}
      role="alert"
    >
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        {message && <p className="text-xs opacity-80 mt-0.5">{message}</p>}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="opacity-60 hover:opacity-100 transition-opacity p-0.5"
          aria-label="Fermer"
        >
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
export function StatCard({
  label,
  value,
  delta,
  deltaUp,
  color = colors.teal,
  icon,
  loading,
}: StatCardCmpProps) {
  if (loading) {
    return (
      <div className="stat-card">
        <div className="flex justify-between items-start">
          <div className="space-y-2.5">
            <Skeleton width="6rem" height="0.7rem" />
            <Skeleton width="5rem" height="1.75rem" />
          </div>
          <Skeleton width="2.5rem" height="2.5rem" rounded />
        </div>
        <Skeleton width="8rem" height="0.7rem" />
      </div>
    )
  }

  return (
    <div className="stat-card group">
      {/* Ambient glow */}
      <div
        className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.06] blur-2xl pointer-events-none transition-opacity duration-300 group-hover:opacity-[0.1]"
        style={{ background: color, transform: 'translate(30%,-30%)' }}
      />

      <div className="flex items-start justify-between relative">
        <div className="flex flex-col gap-0.5">
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.1em]"
            style={{ color: 'var(--text-muted)' }}
          >
            {label}
          </p>
          <p
            className="text-2xl font-black tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {value}
          </p>
        </div>
        {icon && (
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `${color}18`, color }}
          >
            {icon}
          </div>
        )}
      </div>

      {delta !== undefined && (
        <p
          className="text-xs font-medium flex items-center gap-1 relative"
          style={{ color: deltaUp ? 'var(--color-success)' : 'var(--color-danger)' }}
        >
          <span>{deltaUp ? '↑' : '↓'}</span>
          {delta}
        </p>
      )}
    </div>
  )
}

// ─── Live Indicator ────────────────────────────────────────────────────────────
export function LiveIndicator({ label = 'Surveillance active' }: { label?: string }) {
  return (
    <div
      className="hidden sm:flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium"
      style={{ background: 'var(--success-bg)', color: 'var(--color-success)' }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full animate-pulse-dot"
        style={{ background: 'var(--color-success)' }}
      />
      {label}
    </div>
  )
}

// ─── Section Header ────────────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
}
export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        <h2
          className="text-sm font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className="text-xs mt-0.5"
            style={{ color: 'var(--text-muted)' }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

// ─── Placeholder Page ─────────────────────────────────────────────────────────
interface PlaceholderPageProps {
  title: string
  description?: string
  icon?: ReactNode
}
export function PlaceholderPage({ title, description, icon }: PlaceholderPageProps) {
  return (
    <div className="page-wrapper">
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        {icon && (
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center"
            style={{ background: 'var(--accent-teal-bg)', color: 'var(--accent-teal)' }}
          >
            {icon}
          </div>
        )}
        <h1
          className="text-xl font-bold"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h1>
        {description && (
          <p
            className="text-sm text-center max-w-md"
            style={{ color: 'var(--text-muted)' }}
          >
            {description}
          </p>
        )}
      </div>
    </div>
  )
}

// ─── Confirm Dialog ──────────────────────────────────────────────────────────
export { ConfirmDialog } from './ConfirmDialog'
export type { ConfirmDialogProps } from './ConfirmDialog'
