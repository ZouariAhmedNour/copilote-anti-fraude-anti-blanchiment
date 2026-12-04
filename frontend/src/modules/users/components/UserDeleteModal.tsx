/**
 * UserDeleteModal — Confirmation modal for user deletion.
 */
import { Button } from '@/components/ui'
import { colors, radius, shadows } from '@/theme/tokens'
import type { UserResponseDto } from '../api/users.api'

interface UserDeleteModalProps {
  user: UserResponseDto | null
  loading: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function UserDeleteModal({
  user,
  loading,
  onCancel,
  onConfirm,
}: UserDeleteModalProps) {
  if (!user) return null

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: 'rgba(11,18,32,0.85)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: 460,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          padding: 24,
          gap: 16,
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>
            Supprimer l'utilisateur
          </h2>
          <button
            onClick={onCancel}
            className="btn-icon"
            aria-label="Fermer"
            style={{ color: colors.textMuted, cursor: 'pointer', background: 'none', border: 'none' }}
          >
            ✕
          </button>
        </div>

        <div
          className="flex items-center gap-3 p-3.5 rounded-xl"
          style={{ background: colors.dangerBg, border: `1px solid ${colors.danger}25` }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: colors.danger,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: 16,
              flexShrink: 0,
            }}
          >
            !
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: colors.danger, margin: 0 }}>
              Suppression de compte
            </p>
            <p className="text-xs" style={{ color: colors.textMuted, margin: '2px 0 0' }}>
              L'utilisateur n'aura plus accès à la plateforme et son compte Keycloak sera révoqué.
            </p>
          </div>
        </div>

        <p className="text-sm" style={{ color: colors.textSecondary, margin: 0, lineHeight: 1.5 }}>
          Confirmez-vous la suppression de{' '}
          <strong style={{ color: colors.textPrimary }}>
            {user.firstName} {user.lastName}
          </strong>{' '}
          ({user.email}) ?
        </p>

        <div className="flex gap-2 justify-end pt-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Annuler
          </Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>
            Supprimer l'utilisateur
          </Button>
        </div>
      </div>
    </div>
  )
}
