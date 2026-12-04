/**
 * UserTable — Pure presentational data table for internal users list.
 */
import { Button, Avatar, UserStatusBadge, EmptyState } from '@/components/ui'
import { colors, radius, ROLE_LABELS, ROLE_COLORS, ROLE_BG } from '@/theme/tokens'
import type { UserResponseDto } from '../api/users.api'

interface UserTableProps {
  users: UserResponseDto[]
  isLoading: boolean
  search: string
  selectedRole: string
  selectedStatus: string
  onSearchChange: (val: string) => void
  onRoleChange: (val: string) => void
  onStatusChange: (val: string) => void
  onViewDetail: (user: UserResponseDto) => void
  onEdit: (user: UserResponseDto) => void
  onDelete: (user: UserResponseDto) => void
  onToggleStatus: (user: UserResponseDto) => void
  onCreateClick: () => void
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function UserTable({
  users,
  isLoading,
  search,
  selectedRole,
  selectedStatus,
  onSearchChange,
  onRoleChange,
  onStatusChange,
  onViewDetail,
  onEdit,
  onDelete,
  onToggleStatus,
  onCreateClick,
}: UserTableProps) {
  return (
    <div
      style={{
        background: colors.bgElevated,
        border: `1px solid ${colors.borderSubtle}`,
        borderRadius: radius.xl,
        overflow: 'hidden',
      }}
    >
      {/* Filters Toolbar */}
      <div
        className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3"
        style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
      >
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-72">
            <input
              type="text"
              placeholder="Rechercher par nom, email..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                background: colors.bgBase,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: radius.md,
                color: colors.textPrimary,
                fontSize: 13,
                outline: 'none',
              }}
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2"
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke={colors.textMuted}
              strokeWidth={2}
            >
              <circle cx={11} cy={11} r={8} />
              <line x1={21} y1={21} x2={16.65} y2={16.65} />
            </svg>
          </div>

          {/* Role Filter */}
          <select
            value={selectedRole}
            onChange={(e) => onRoleChange(e.target.value)}
            style={{
              padding: '8px 12px',
              background: colors.bgBase,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: radius.md,
              color: colors.textPrimary,
              fontSize: 13,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">Tous les rôles</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="ADMIN">Administrateur</option>
            <option value="AGENT">Agent</option>
            <option value="COMPLIANCE_OFFICER">Responsable AML</option>
            <option value="SUPERVISOR">Superviseur</option>
            <option value="ANALYST">Analyste</option>
            <option value="AUDITOR">Auditeur</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            style={{
              padding: '8px 12px',
              background: colors.bgBase,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: radius.md,
              color: colors.textPrimary,
              fontSize: 13,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="INACTIVE">Inactif</option>
            <option value="SUSPENDED">Suspendu</option>
            <option value="PENDING">En attente</option>
          </select>
        </div>

        <Button variant="primary" size="sm" onClick={onCreateClick}>
          + Nouvel Utilisateur
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr
              style={{
                background: colors.bgBase,
                borderBottom: `1px solid ${colors.borderSubtle}`,
                color: colors.textMuted,
                fontSize: 12,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              <th className="py-3 px-4">Utilisateur</th>
              <th className="py-3 px-4">Rôle</th>
              <th className="py-3 px-4">Statut</th>
              <th className="py-3 px-4">Téléphone</th>
              <th className="py-3 px-4">Créé le</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: colors.borderSubtle }}>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center" style={{ color: colors.textMuted }}>
                  Chargement des utilisateurs...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12">
                  <EmptyState
                    title="Aucun utilisateur trouvé"
                    desc="Aucun utilisateur ne correspond à vos filtres de recherche."
                  />
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const roleColor = ROLE_COLORS[user.role] ?? colors.textMuted
                const roleBg = ROLE_BG[user.role] ?? colors.bgOverlay
                const roleLabel = ROLE_LABELS[user.role] ?? user.role

                return (
                  <tr
                    key={user.id}
                    style={{ transition: 'background-color 150ms' }}
                    className="hover:bg-[#162038]/50"
                  >
                    {/* User Identity */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={`${user.firstName} ${user.lastName}`}
                          size="md"
                          color={roleColor}
                        />
                        <div>
                          <p className="text-sm font-semibold" style={{ color: colors.textPrimary, margin: 0 }}>
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-xs" style={{ color: colors.textMuted, margin: 0 }}>
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-3 px-4">
                      <span
                        style={{
                          background: roleBg,
                          color: roleColor,
                          padding: '3px 8px',
                          borderRadius: radius.full,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {roleLabel}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <UserStatusBadge status={user.status} />
                    </td>

                    {/* Phone */}
                    <td className="py-3 px-4 text-sm" style={{ color: colors.textSecondary }}>
                      {user.phone || '—'}
                    </td>

                    {/* Created date */}
                    <td className="py-3 px-4 text-xs" style={{ color: colors.textMuted }}>
                      {formatDate(user.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewDetail(user)}
                        >
                          Fiche
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onEdit(user)}
                        >
                          Modifier
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onToggleStatus(user)}
                          title={user.status === 'ACTIVE' ? 'Désactiver' : 'Activer'}
                        >
                          {user.status === 'ACTIVE' ? 'Désactiver' : 'Activer'}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onDelete(user)}
                        >
                          Supprimer
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
