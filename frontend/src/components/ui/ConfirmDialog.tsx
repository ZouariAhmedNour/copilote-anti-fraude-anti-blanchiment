import { useEffect, type ReactNode } from 'react'
import { colors } from '@/theme/tokens'

export interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  message: ReactNode | string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'info' | 'success'
  loading?: boolean
  icon?: ReactNode
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmer',
  cancelText = 'Annuler',
  variant = 'danger',
  loading = false,
  icon,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, loading])

  if (!isOpen) return null

  const getVariantStyles = () => {
    switch (variant) {
      case 'warning':
        return {
          badgeBg: colors.warningBg,
          badgeColor: colors.warning,
          glow: 'rgba(245, 158, 11, 0.25)',
          btnClass: 'btn-warning',
          btnBg: colors.warning,
          btnColor: '#FFFFFF',
        }
      case 'info':
        return {
          badgeBg: colors.tealBg,
          badgeColor: colors.accentTeal,
          glow: 'rgba(0, 229, 255, 0.25)',
          btnClass: 'btn-primary',
          btnBg: colors.accentTeal,
          btnColor: '#FFFFFF',
        }
      case 'success':
        return {
          badgeBg: colors.successBg,
          badgeColor: colors.success,
          glow: 'rgba(16, 185, 129, 0.25)',
          btnClass: 'btn-success',
          btnBg: colors.success,
          btnColor: '#FFFFFF',
        }
      case 'danger':
      default:
        return {
          badgeBg: colors.dangerBg,
          badgeColor: colors.danger,
          glow: 'rgba(239, 68, 68, 0.25)',
          btnClass: 'btn-danger',
          btnBg: colors.danger,
          btnColor: '#FFFFFF',
        }
    }
  }

  const vStyles = getVariantStyles()

  const defaultIcons = {
    danger: (
      <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </svg>
    ),
    warning: (
      <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
    info: (
      <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
    success: (
      <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
  }

  const renderedIcon = icon || defaultIcons[variant]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose()
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border p-6 text-center shadow-2xl relative animate-modal-in"
        style={{
          background: colors.bgElevated,
          borderColor: colors.borderMedium,
          boxShadow: `0 20px 50px -10px ${vStyles.glow}, 0 0 0 1px ${colors.borderSubtle}`,
        }}
      >
        {/* Animated Icon Halo */}
        <div className="flex justify-center mb-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center transition-transform hover:scale-105"
            style={{
              background: vStyles.badgeBg,
              color: vStyles.badgeColor,
              boxShadow: `0 8px 24px ${vStyles.glow}`,
              border: `1px solid ${vStyles.badgeColor}30`,
            }}
          >
            {renderedIcon}
          </div>
        </div>

        {/* Title */}
        <h3
          className="text-lg font-bold tracking-tight mb-2"
          style={{ color: colors.textPrimary }}
        >
          {title}
        </h3>

        {/* Message */}
        <div
          className="text-xs sm:text-sm leading-relaxed mb-6 px-2"
          style={{ color: colors.textMuted }}
        >
          {message}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all duration-150 hover:bg-[var(--bg-overlay)] cursor-pointer disabled:opacity-50"
            style={{
              borderColor: colors.borderMedium,
              color: colors.textSecondary,
              background: colors.bgSurface,
            }}
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
            style={{
              background: vStyles.btnBg,
              color: vStyles.btnColor,
              boxShadow: `0 4px 14px ${vStyles.glow}`,
            }}
          >
            {loading && (
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            )}
            <span>{confirmText}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
