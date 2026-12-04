/**
 * ClientTable — Pure presentational data table for clients list with filters & pagination.
 */
import { Button, Avatar, EmptyState } from '@/components/ui'
import { colors, radius } from '@/theme/tokens'
import type { ClientResponseDto } from '../api/clients.api'

interface ClientTableProps {
  clients: ClientResponseDto[]
  isLoading: boolean
  search: string
  statusFilter: string
  page: number
  totalPages: number
  totalElements: number
  canManage?: boolean
  onSearchChange: (value: string) => void
  onStatusFilterChange: (value: string) => void
  onPageChange: (newPage: number) => void
  onViewDetail: (client: ClientResponseDto) => void
  onEdit: (client: ClientResponseDto) => void
  onDelete: (client: ClientResponseDto) => void
  onCreateClick?: () => void
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif',
  INACTIVE: 'Inactif',
  SUSPENDED: 'Suspendu',
  PENDING: 'En attente',
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: colors.success,
  INACTIVE: colors.textMuted,
  SUSPENDED: colors.danger,
  PENDING: colors.warning,
}

function RiskBadge({ score }: { score?: number }) {
  const s = score ?? 0
  let color: string = colors.success
  if (s >= 70) color = colors.danger
  else if (s >= 40) color = colors.warning

  return (
    <span
      style={{
        background: `${color}18`,
        color: color,
        padding: '2px 8px',
        borderRadius: radius.full,
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {s.toFixed(1)} / 100
    </span>
  )
}

export function ClientTable({
  clients,
  isLoading,
  search,
  statusFilter,
  page,
  totalPages,
  totalElements,
  canManage = true,
  onSearchChange,
  onStatusFilterChange,
  onPageChange,
  onViewDetail,
  onEdit,
  onDelete,
  onCreateClick,
}: ClientTableProps) {
  return (
    <div
      style={{
        background: colors.bgElevated,
        border: `1px solid ${colors.borderSubtle}`,
        borderRadius: radius.xl,
        overflow: 'hidden',
      }}
    >
      {/* Table Toolbar */}
      <div
        className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3"
        style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
      >
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-80">
            <input
              type="text"
              placeholder="Rechercher par nom..."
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

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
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
            <option value="PENDING">En attente</option>
            <option value="INACTIVE">Inactif</option>
            <option value="SUSPENDED">Suspendu</option>
          </select>
        </div>

        {canManage && onCreateClick && (
          <Button variant="primary" size="sm" onClick={onCreateClick}>
            + Nouveau Client
          </Button>
        )}
      </div>

      {/* Table Content */}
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
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Téléphone</th>
              <th className="py-3 px-4">N° CIN</th>
              <th className="py-3 px-4">Score Risque</th>
              <th className="py-3 px-4">Statut</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: colors.borderSubtle }}>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center" style={{ color: colors.textMuted }}>
                  Chargement des clients...
                </td>
              </tr>
            ) : clients.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12">
                  <EmptyState
                    title="Aucun client trouvé"
                    desc="Aucun dossier client ne correspond aux critères de recherche."
                  />
                </td>
              </tr>
            ) : (
              clients.map((client) => {
                const status = client.status ?? 'PENDING'
                const statusColor = STATUS_COLORS[status] ?? colors.textMuted

                return (
                  <tr
                    key={client.id}
                    style={{ transition: 'background-color 150ms' }}
                    className="hover:bg-[#162038]/50"
                  >
                    {/* Client Identity */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={`${client.firstName} ${client.lastName}`}
                          size="md"
                        />
                        <div>
                          <p className="text-sm font-semibold" style={{ color: colors.textPrimary, margin: 0 }}>
                            {client.firstName} {client.lastName}
                          </p>
                          <p className="text-xs" style={{ color: colors.textMuted, margin: 0 }}>
                            {client.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td className="py-3 px-4 text-sm" style={{ color: colors.textSecondary }}>
                      {client.phoneNumber || '—'}
                    </td>

                    {/* CIN */}
                    <td className="py-3 px-4 text-sm font-mono" style={{ color: colors.textSecondary }}>
                      {client.identityNumber || '—'}
                    </td>

                    {/* Risk Score */}
                    <td className="py-3 px-4">
                      <RiskBadge score={client.riskScore} />
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <span
                        style={{
                          background: `${statusColor}18`,
                          color: statusColor,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 8px',
                          borderRadius: radius.full,
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor }} />
                        {STATUS_LABELS[status] ?? status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewDetail(client)}
                        >
                          Fiche
                        </Button>
                        {canManage && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => onEdit(client)}
                            >
                              Modifier
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => onDelete(client)}
                            >
                              Supprimer
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div
          className="p-4 flex items-center justify-between"
          style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
        >
          <p className="text-xs" style={{ color: colors.textMuted, margin: 0 }}>
            Affichage de la page {page + 1} sur {totalPages} ({totalElements} clients au total)
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onPageChange(page - 1)}
              disabled={page === 0}
            >
              ← Précédent
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages - 1}
            >
              Suivant →
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
