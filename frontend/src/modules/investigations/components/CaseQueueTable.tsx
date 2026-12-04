// src/modules/investigations/components/CaseQueueTable.tsx
import { useNavigate } from 'react-router-dom'
import { colors, radius } from '@/theme/tokens'
import { formatElapsed, formatInt, formatMoney } from '@/utils/format'
import type { InvestigationCaseSummaryDto } from '../types'
import {
  CasePriorityBadge,
  CaseStatusBadge,
  RiskLevelBadge,
  UnassignedChip,
} from './InvestigationBadges'

interface Props {
  cases: InvestigationCaseSummaryDto[]
  isLoading?: boolean
  /** `preferred_username` de l'analyste connecte, pour marquer « moi ». */
  currentUsername?: string | null
  /** false pour un AUDITOR : lecture seule, pas de bouton « Prendre ». */
  canWrite?: boolean
  /** Dossier dont l'assignation est en cours, pour n'animer QUE cette ligne. */
  assigningCaseId?: number | null
  onAssign: (caseId: number) => void
}

const COLUMNS = [
  'Dossier',
  'Priorité',
  'Statut',
  'Alertes',
  'Montant cumulé',
  'Risque max',
  'Assigné à',
  'Dernière alerte',
  '',
]

export default function CaseQueueTable({
  cases,
  isLoading = false,
  currentUsername = null,
  canWrite = true,
  assigningCaseId = null,
  onAssign,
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
          {cases.map((kase) => {
            const isMine = Boolean(currentUsername) && kase.assignedTo === currentUsername
            const isAssigning = assigningCaseId === kase.id

            return (
              <tr
                key={kase.id}
                onClick={() => navigate(`/investigations/${kase.id}`)}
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
                  <span className="block font-medium font-mono text-xs" style={{ color: colors.teal }}>
                    {kase.reference}
                  </span>
                  {/*
                    Le titre est genere par le backend et deja pseudonymise
                    (« Client #4 - activite suspecte du ... »). On affiche
                    l'identifiant client a cote parce que c'est la seule cle dont
                    dispose l'analyste pour ouvrir la fiche : le dossier ne porte
                    volontairement aucun nom.
                  */}
                  <span className="block text-xs truncate max-w-[280px]" style={{ color: colors.textSecondary }}>
                    {kase.title ?? `Client #${kase.clientId}`}
                  </span>
                  <span className="block text-[11px]" style={{ color: colors.textFaint }}>
                    Client #{kase.clientId}
                  </span>
                </td>

                <td className="px-4 py-3">
                  <CasePriorityBadge priority={kase.priority} serverLabel={kase.priorityLabel} />
                </td>

                <td className="px-4 py-3">
                  <CaseStatusBadge status={kase.status} serverLabel={kase.statusLabel} short />
                </td>

                <td className="px-4 py-3 tabular-nums" style={{ color: colors.textSecondary }}>
                  {formatInt(kase.alertCount)}
                </td>

                {/*
                  Pas de devise dans `InvestigationCaseSummaryDto` : le total est
                  une somme brute qui peut melanger deux devises si le client a
                  des comptes en TND et en EUR. `formatMoney` retombe donc sur la
                  devise par defaut. La devise reelle apparait ligne par ligne
                  dans le tableau des alertes du dossier.
                */}
                <td className="px-4 py-3 tabular-nums whitespace-nowrap" style={{ color: colors.textSecondary }}>
                  {formatMoney(kase.totalAmount)}
                </td>

                <td className="px-4 py-3">
                  <RiskLevelBadge
                    level={kase.maxRiskLevel}
                    serverLabel={kase.maxRiskLevelLabel}
                    score={kase.maxRiskScore}
                  />
                </td>

                <td className="px-4 py-3 whitespace-nowrap">
                  {kase.assignedTo ? (
                    <span className="text-xs" style={{ color: isMine ? colors.teal : colors.textSecondary }}>
                      {kase.assignedTo}
                      {isMine && ' · moi'}
                    </span>
                  ) : (
                    <UnassignedChip />
                  )}
                </td>

                <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: colors.textMuted }}>
                  {formatElapsed(kase.lastAlertAt)}
                </td>

                <td className="px-4 py-3 text-right">
                  {/*
                    « Prendre » n'apparait que sur un dossier libre. Reassigner un
                    dossier deja pris est possible cote backend, mais depuis la
                    file d'attente ce serait un vol de dossier en un clic : cette
                    action reste dans l'ecran de detail, ou l'analyste voit qui
                    l'a pris.
                  */}
                  {canWrite && !kase.assignedTo && (
                    <button
                      type="button"
                      // stopPropagation sinon le clic declenche AUSSI la
                      // navigation vers le dossier : on assignerait puis on
                      // quitterait l'ecran avant de voir le resultat.
                      onClick={(event) => {
                        event.stopPropagation()
                        onAssign(kase.id)
                      }}
                      disabled={isAssigning}
                      className="px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-opacity disabled:opacity-50"
                      style={{
                        background: colors.bgOverlay,
                        color: colors.teal,
                        border: `1px solid ${colors.borderMedium}`,
                        borderRadius: radius.md,
                      }}
                    >
                      {isAssigning ? 'Attribution…' : 'Prendre'}
                    </button>
                  )}
                </td>
              </tr>
            )
          })}

          {isLoading &&
            cases.length === 0 &&
            Array.from({ length: 6 }).map((_, index) => (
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