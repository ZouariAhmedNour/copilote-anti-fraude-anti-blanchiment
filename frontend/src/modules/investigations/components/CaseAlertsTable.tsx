// src/modules/investigations/components/CaseAlertsTable.tsx
import { useNavigate } from 'react-router-dom'
import { colors, radius } from '@/theme/tokens'
import { formatDateTime, formatMoney } from '@/utils/format'
import { AlertVerdict, type CaseAlertResponseDto } from '../types'
import { FlagChip, RiskLevelBadge, VerdictBadge } from './InvestigationBadges'

interface Props {
  alerts: CaseAlertResponseDto[]
  /** false pour un AUDITOR : il consulte, il ne qualifie pas. */
  canWrite?: boolean
  /** Liaison dont le verdict est en cours d'envoi. */
  pendingLinkId?: number | null
  onQualify: (alert: CaseAlertResponseDto) => void
}

const COLUMNS = ['Transaction', 'Date', 'Montant', 'Bénéficiaire', 'Signaux', 'Risque', 'Verdict', '']

export default function CaseAlertsTable({
  alerts,
  canWrite = true,
  pendingLinkId = null,
  onQualify,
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
          {alerts.map((alert) => {
            const isPending = pendingLinkId === alert.id

            return (
              /*
                La ligne n'est PAS cliquable : contrairement a la file d'attente,
                une alerte n'a pas une destination unique mais deux actions
                concurrentes (analyser l'ecart, qualifier). Deux boutons
                explicites valent mieux qu'une navigation implicite doublee de
                `stopPropagation` partout.
              */
              <tr
                key={alert.id}
                className="transition-colors"
                style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = colors.bgOverlay
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <td className="px-4 py-3 align-top">
                  <span className="block font-mono text-xs" style={{ color: colors.textPrimary }}>
                    {alert.transactionReference ?? `TX #${alert.transactionId}`}
                  </span>
                  {/* `alertReason` est produit par le moteur de regles : c'est du
                      texte de confiance, deja lisible par un humain. */}
                  {alert.alertReason && (
                    <span
                      className="block text-[11px] mt-0.5 max-w-[320px]"
                      style={{ color: colors.textMuted }}
                    >
                      {alert.alertReason}
                    </span>
                  )}
                  {/* `alertId` reste null tant que le module alerte du collegue
                      n'existe pas : l'ancrage durable, c'est la transaction. */}
                  {alert.alertId !== null && (
                    <span className="block text-[11px] mt-0.5" style={{ color: colors.textFaint }}>
                      Alerte #{alert.alertId}
                    </span>
                  )}
                </td>

                <td
                  className="px-4 py-3 align-top text-xs whitespace-nowrap"
                  style={{ color: colors.textSecondary }}
                >
                  {formatDateTime(alert.transactionDate)}
                </td>

                <td
                  className="px-4 py-3 align-top tabular-nums whitespace-nowrap"
                  style={{ color: colors.textPrimary }}
                >
                  {formatMoney(alert.amount, alert.currency)}
                </td>

                <td className="px-4 py-3 align-top">
                  <span className="block truncate max-w-[220px]" style={{ color: colors.textPrimary }}>
                    {alert.beneficiaryName ?? (alert.beneficiaryId ? `Bénéficiaire #${alert.beneficiaryId}` : '—')}
                  </span>
                  {alert.beneficiaryCountry && (
                    <span className="block text-[11px]" style={{ color: colors.textMuted }}>
                      {alert.beneficiaryCountry}
                    </span>
                  )}
                  {/*
                    `motif` est saisi par le donneur d'ordre : c'est du texte
                    controle par l'attaquant. React l'echappe, donc rien a
                    craindre pour le DOM — mais c'est exactement le champ derriere
                    lequel se cache le risque d'injection de prompt. Il reste
                    lisible par l'analyste et exclu de ce qui part vers le LLM.
                  */}
                  {alert.motif && (
                    <span
                      className="block text-[11px] mt-0.5 italic truncate max-w-[220px]"
                      style={{ color: colors.textFaint }}
                      title={alert.motif}
                    >
                      motif : {alert.motif}
                    </span>
                  )}
                </td>

                <td className="px-4 py-3 align-top">
                  <span className="flex flex-wrap items-center gap-1.5">
                    {alert.newBeneficiary && <FlagChip label="Nouveau bénéficiaire" color={colors.orange} />}
                    {alert.newCountry && <FlagChip label="Nouveau pays" color={colors.warning} />}
                    {!alert.newBeneficiary && !alert.newCountry && (
                      <span className="text-xs" style={{ color: colors.textFaint }}>
                        —
                      </span>
                    )}
                  </span>
                </td>

                <td className="px-4 py-3 align-top">
                  <RiskLevelBadge
                    level={alert.riskLevel}
                    serverLabel={alert.riskLevelLabel}
                    score={alert.riskScore}
                  />
                </td>

                <td className="px-4 py-3 align-top">
                  <VerdictBadge verdict={alert.verdict} serverLabel={alert.verdictLabel} />
                  {alert.verdict !== AlertVerdict.PENDING && (
                    <span className="block text-[11px] mt-1" style={{ color: colors.textFaint }}>
                      {alert.verdictBy ?? 'inconnu'} · {formatDateTime(alert.verdictAt)}
                    </span>
                  )}
                  {alert.verdictNote && (
                    <span
                      className="block text-[11px] mt-0.5 max-w-[220px] truncate"
                      style={{ color: colors.textMuted }}
                      title={alert.verdictNote}
                    >
                      « {alert.verdictNote} »
                    </span>
                  )}
                </td>

                <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                  <span className="inline-flex items-center gap-2">
                    {/* Pont vers le module comportemental : l'ecran d'analyse
                        d'ecart existe deja et lit `?transactionId=`. */}
                    <button
                      type="button"
                      onClick={() => navigate(`/behavior/analysis?transactionId=${alert.transactionId}`)}
                      className="px-3 py-1.5 text-xs font-medium"
                      style={{
                        background: 'transparent',
                        color: colors.textSecondary,
                        border: `1px solid ${colors.borderMedium}`,
                        borderRadius: radius.md,
                      }}
                    >
                      Analyser
                    </button>

                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => onQualify(alert)}
                        disabled={isPending}
                        className="px-3 py-1.5 text-xs font-medium transition-opacity disabled:opacity-50"
                        style={{
                          background: colors.bgOverlay,
                          color: colors.teal,
                          border: `1px solid ${colors.borderMedium}`,
                          borderRadius: radius.md,
                        }}
                      >
                        {isPending
                          ? 'Envoi…'
                          : alert.verdict === AlertVerdict.PENDING
                            ? 'Qualifier'
                            : 'Modifier'}
                      </button>
                    )}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}