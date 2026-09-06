/**
 * TrustGuard Design Tokens
 * Single source of truth for the design system in TypeScript.
 * Import these in components instead of hardcoding values.
 */

// ─── Color Palette ──────────────────────────────────────────────────────────
export const colors = {
  // Backgrounds
  bgBase:     'var(--bg-base)',
  bgSurface:  'var(--bg-surface)',
  bgElevated: 'var(--bg-elevated)',
  bgOverlay:  'var(--bg-overlay)',

  // Borders
  borderSubtle: 'var(--border-subtle)',
  borderMedium: 'var(--border-medium)',
  borderStrong: 'var(--border-strong)',

  // Text
  textPrimary:   'var(--text-primary)',
  textSecondary: 'var(--text-secondary)',
  textMuted:     'var(--text-muted)',
  textFaint:     'var(--text-faint)',

  // Brand
  teal:        'var(--accent-teal)',
  accentTeal:  'var(--accent-teal)',
  tealDk:      'var(--accent-teal-dk)',
  tealBg:      'var(--accent-teal-bg)',

  // Semantic
  danger:  'var(--color-danger)',
  warning: 'var(--color-warning)',
  success: 'var(--color-success)',
  info:    'var(--color-info)',
  purple:  'var(--color-purple)',
  orange:  'var(--color-orange)',

  // Semantic backgrounds
  dangerBg:  'var(--danger-bg)',
  warningBg: 'var(--warning-bg)',
  successBg: 'var(--success-bg)',
  infoBg:    'var(--info-bg)',
  purpleBg:  'var(--purple-bg)',
  orangeBg:  'var(--orange-bg)',
} as const

// ─── Role Colors & Labels ────────────────────────────────────────────────────
export type AppRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'AGENT'
  | 'COMPLIANCE_OFFICER'
  | 'SUPERVISOR'
  | 'ANALYST'
  | 'AUDITOR'

export const ROLE_COLORS: Record<AppRole, string> = {
  SUPER_ADMIN:        colors.warning,
  ADMIN:              colors.purple,
  AGENT:              colors.success,
  COMPLIANCE_OFFICER: colors.info,
  SUPERVISOR:         colors.orange,
  ANALYST:            colors.teal,
  AUDITOR:            colors.textMuted,
}

export const ROLE_LABELS: Record<AppRole, string> = {
  SUPER_ADMIN:        'Super Admin',
  ADMIN:              'Administrateur',
  AGENT:              'Agent',
  COMPLIANCE_OFFICER: 'Responsable AML',
  SUPERVISOR:         'Superviseur',
  ANALYST:            'Analyste',
  AUDITOR:            'Auditeur',
}

export const ROLE_BG: Record<AppRole, string> = {
  SUPER_ADMIN:        colors.warningBg,
  ADMIN:              colors.purpleBg,
  AGENT:              colors.successBg,
  COMPLIANCE_OFFICER: colors.infoBg,
  SUPERVISOR:         colors.orangeBg,
  ANALYST:            colors.tealBg,
  AUDITOR:            'rgba(139, 150, 171, 0.10)',
}

// ─── Alert / Status ──────────────────────────────────────────────────────────
export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
export type TxStatus = 'FLAGGED' | 'CLEAN' | 'PENDING' | 'BLOCKED'
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'

export const ALERT_COLORS: Record<AlertSeverity, string> = {
  CRITICAL: colors.danger,
  HIGH:     colors.orange,
  MEDIUM:   colors.warning,
  LOW:      colors.success,
}

export const ALERT_BG: Record<AlertSeverity, string> = {
  CRITICAL: colors.dangerBg,
  HIGH:     colors.orangeBg,
  MEDIUM:   colors.warningBg,
  LOW:      colors.successBg,
}

export const TX_COLORS: Record<TxStatus, string> = {
  FLAGGED: colors.danger,
  CLEAN:   colors.success,
  PENDING: colors.warning,
  BLOCKED: colors.orange,
}

export const USER_STATUS_COLORS: Record<UserStatus, string> = {
  ACTIVE:    colors.success,
  INACTIVE:  colors.textMuted,
  SUSPENDED: colors.danger,
  PENDING:   colors.warning,
}

// ─── Spacing & Layout ────────────────────────────────────────────────────────
export const layout = {
  sidebarW:    240,
  sidebarWCol: 68,
  navbarH:     64,
  pageMaxW:    1400,
} as const

// ─── Border Radius ───────────────────────────────────────────────────────────
export const radius = {
  sm:   '6px',
  md:   '10px',
  lg:   '14px',
  xl:   '20px',
  full: '9999px',
} as const

// ─── Shadows ─────────────────────────────────────────────────────────────────
export const shadows = {
  card:       'var(--shadow-card)',
  modal:      'var(--shadow-modal)',
  glowTeal:   'var(--shadow-glow-teal)',
  glowDanger: '0 0 16px rgba(248, 113, 113, 0.2)',
} as const

// ─── Typography ──────────────────────────────────────────────────────────────
export const fonts = {
  sans: "'Inter', system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', 'Fira Code', monospace",
} as const

// ─── Gradients ───────────────────────────────────────────────────────────────
export const gradients = {
  brand:    'linear-gradient(135deg, var(--accent-teal), var(--accent-teal-dk))',
  surface:  'linear-gradient(180deg, var(--bg-surface), var(--bg-base))',
  danger:   'linear-gradient(135deg, #F87171, #EF4444)',
  success:  'linear-gradient(135deg, #34D399, #10B981)',
} as const

// ─── Z-Index ─────────────────────────────────────────────────────────────────
export const zIndex = {
  sidebar:  50,
  navbar:   30,
  overlay:  40,
  dropdown: 60,
  modal:    100,
  toast:    110,
} as const

// ─── Breakpoints ─────────────────────────────────────────────────────────────
export const breakpoints = {
  sm:  '640px',
  md:  '768px',
  lg:  '1024px',
  xl:  '1280px',
  '2xl': '1536px',
} as const

// ─── Transitions ─────────────────────────────────────────────────────────────
export const transitions = {
  fast: '120ms ease',
  base: '200ms ease',
  slow: '350ms cubic-bezier(0.4, 0, 0.2, 1)',
} as const
