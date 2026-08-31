// src/modules/behavior/components/BehaviorClientsTable.tsx
import { useNavigate } from 'react-router-dom'
import { colors, radius } from '@/theme/tokens'
import type { BehaviorProfileEntry } from '../hooks/useBehaviorProfiles'
import type { BehaviorClientRef } from '../types'
import { formatInt, formatRelativeDays } from '../utils/format'
import BehaviorStatusBadge from './BehaviorStatusBadge'

interface Props {
  clients: BehaviorClientRef[]
  byClientId: Map<number, BehaviorProfileEntry>
  isLoading?: boolean
  /** Client dont le recalcul est en cours, pour n'animer QUE cette ligne. */
  rebuildingClientId?: number | null
  onRebuild: (clientId: number) => void
}

const COLUMNS = ['Client', 'Statut comportemental', 'Transactions', 'Score de risque', 'Profil', '']

function initials(client: BehaviorClientRef): string {
  return `${client.firstName?.[0] ?? ''}${client.lastName?.[0] ?? ''}`.toUpperCase() || '?'
}

function riskColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return colors.textMuted
  if (score <= 30) return colors.success
  if (score <= 60) return colors.warning
  if (score <= 80) return colors.orange
  return colors.danger
}

export default function BehaviorClientsTable({
  clients,
  byClientId,
  isLoading = false,
  rebuildingClientId = null,
  onRebuild,
}: Props) {
  const navigate = useNavigate()

  return (
    <div className="overflow-x-auto scroll-area">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr style={{ borderBottom: `1px solid ${colors.borderMedium}` }}>
            {COLUMNS.map((label, index) => (
              <th
                key={label || `col-${index}`}
                className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{ color: colors.textMuted }}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {clients.map((client) => {
            const entry = byClientId.get(client.id)
            const profile = entry?.profile ?? null
            const isRebuilding = rebuildingClientId === client.id

            return (
              <tr
                key={client.id}
                onClick={() => navigate(`/behavior/${client.id}`)}
                className="cursor-pointer transition-colors"
                style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = colors.bgOverlay
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex items-center justify-center w-9 h-9 text-xs font-semibold shrink-0"
                      style={{
                        background: colors.tealBg,
                        color: colors.teal,
                        borderRadius: radius.full,
                      }}
                    >
                      {initials(client)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium truncate" style={{ color: colors.textPrimary }}>
                        {client.firstName} {client.lastName}
                      </span>
                      <span className="block text-xs truncate" style={{ color: colors.textMuted }}>
                        {client.email ?? `Client #${client.id}`}
                      </span>
                    </span>
                  </div>
                </td>

                <td className="px-4 py-3">
                  {entry?.isLoading ? (
                    <span
                      className="inline-block w-28 h-5 animate-pulse"
                      style={{ background: colors.bgOverlay, borderRadius: radius.full }}
                    />
                  ) : profile ? (
                    <BehaviorStatusBadge status={profile.behaviorStatus} size="sm" />
                  ) : (
                    <span
                      className="inline-flex items-center px-2 py-0.5 text-[11px]"
                      style={{
                        border: `1px dashed ${colors.borderStrong}`,
                        color: colors.textFaint,
                        borderRadius: radius.full,
                      }}
                    >
                      Aucun profil
                    </span>
                  )}
                </td>

                <td className="px-4 py-3 tabular-nums" style={{ color: colors.textSecondary }}>
                  {profile ? formatInt(profile.transactionCount) : '—'}
                </td>

                <td className="px-4 py-3 tabular-nums font-medium" style={{ color: riskColor(client.riskScore) }}>
                  {client.riskScore ?? '—'}
                </td>

                <td className="px-4 py-3 text-xs" style={{ color: colors.textMuted }}>
                  {profile ? formatRelativeDays(profile.lastUpdated) : '—'}
                </td>

                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    // stopPropagation sinon le clic declenche AUSSI la navigation
                    // vers la fiche : on recalculerait puis on quitterait l'ecran.
                    onClick={(event) => {
                      event.stopPropagation()
                      onRebuild(client.id)
                    }}
                    disabled={isRebuilding}
                    className="px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-opacity disabled:opacity-50"
                    style={{
                      background: colors.bgOverlay,
                      color: colors.teal,
                      border: `1px solid ${colors.borderMedium}`,
                      borderRadius: radius.md,
                    }}
                  >
                    {isRebuilding ? 'Calcul…' : 'Recalculer'}
                  </button>
                </td>
              </tr>
            )
          })}

          {isLoading &&
            clients.length === 0 &&
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={`skeleton-${index}`} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                {COLUMNS.map((label, cell) => (
                  <td key={`${label}-${cell}`} className="px-4 py-4">
                    <span
                      className="block h-4 animate-pulse"
                      style={{ background: colors.bgOverlay, borderRadius: radius.sm }}
                    />
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}