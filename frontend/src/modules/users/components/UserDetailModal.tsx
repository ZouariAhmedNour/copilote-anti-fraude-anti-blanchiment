/**
 * UserDetailModal — Modal displaying internal system user details.
 */
import { Button, UserStatusBadge } from '@/components/ui'
import { colors, radius, shadows, ROLE_LABELS, ROLE_COLORS, ROLE_BG } from '@/theme/tokens'
import type { UserResponseDto } from '../api/users.api'

interface UserDetailModalProps {
  user: UserResponseDto
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function UserDetailModal({
  user,
  onClose,
  onEdit,
  onDelete,
}: UserDetailModalProps) {
  const roleColor = ROLE_COLORS[user.role] ?? colors.textMuted
  const roleBg = ROLE_BG[user.role] ?? colors.bgOverlay
  const roleLabel = ROLE_LABELS[user.role] ?? user.role

  const infoFields = [
    { label: 'Adresse e-mail', value: user.email },
    { label: 'Numéro de téléphone', value: user.phone || '—' },
    { label: 'Statut du compte', value: <UserStatusBadge status={user.status} /> },
    { label: 'Rôle d’accès', value: <span style={{ background: roleBg, color: roleColor, padding: '2px 8px', borderRadius: radius.full, fontSize: 12, fontWeight: 600 }}>{roleLabel}</span> },
    { label: 'Créé le', value: formatDate(user.createdAt) },
    { label: 'Dernière connexion', value: formatDate(user.lastLogin) },
  ]

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: 'rgba(11,18,32,0.85)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: 540,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          maxHeight: '90vh',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
        >
          <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>
            Fiche Utilisateur
          </h2>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fermer"
            style={{ color: colors.textMuted, cursor: 'pointer', background: 'none', border: 'none' }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold flex-shrink-0"
              style={{ background: roleColor, color: colors.bgBase }}
            >
              {`${user.firstName[0] || ''}${user.lastName[0] || ''}`.toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg font-bold" style={{ color: colors.textPrimary }}>
                {user.firstName} {user.lastName}
              </h3>
              <p className="text-sm" style={{ color: colors.textMuted }}>{user.email}</p>
            </div>
          </div>

          {user.keycloakUserId && (
            <div
              className="p-3 rounded-lg flex items-center justify-between text-xs"
              style={{ background: colors.bgBase, border: `1px solid ${colors.borderSubtle}` }}
            >
              <span style={{ color: colors.textFaint }}>Keycloak UUID :</span>
              <span className="font-mono font-medium" style={{ color: colors.teal }}>
                {user.keycloakUserId}
              </span>
            </div>
          )}

          <div
            className="grid grid-cols-2 gap-3.5 p-4 rounded-xl"
            style={{ background: colors.bgBase, border: `1px solid ${colors.borderSubtle}` }}
          >
            {infoFields.map((field) => (
              <div key={field.label} className="flex flex-col gap-1">
                <span className="text-xs" style={{ color: colors.textFaint }}>
                  {field.label}
                </span>
                <div className="text-sm font-medium" style={{ color: colors.textPrimary }}>
                  {field.value}
                </div>
              </div>
            ))}
          </div>

          <div
            className="flex gap-2 justify-end pt-3"
            style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
          >
            <Button variant="secondary" onClick={onClose}>
              Fermer
            </Button>
            <Button variant="danger" onClick={onDelete}>
              Supprimer
            </Button>
            <Button variant="primary" onClick={onEdit}>
              Modifier
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
