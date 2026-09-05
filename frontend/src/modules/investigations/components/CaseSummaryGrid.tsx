// src/modules/investigations/components/CaseSummaryGrid.tsx
import { StatCard } from '@/components/ui'
import { colors } from '@/theme/tokens'
import { formatElapsed, formatInt, formatMoney, formatSpan } from '@/utils/format'
import { AlertVerdict, type InvestigationCaseResponseDto } from '../types'
import { riskLevelLabel, riskScoreColor, verdictLabel, verdictTone } from '../utils/investigationLabels'
import { ToneBadge } from './InvestigationBadges'

interface Props {
  kase: InvestigationCaseResponseDto
}

/** `@/styles/layouts` s'arrete a 4 colonnes ; on en veut 5 sans toucher au partage. */
const grid5 = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4'

export default function CaseSummaryGrid({ kase }: Props) {
  /**
   * `verdictCounts` est un GROUP BY : un verdict sans aucune alerte n'apparait
   * pas du tout dans le tableau. D'ou le `?? 0` plutot qu'un acces direct.
   */
  const pending = kase.verdictCounts.find((row) => row.verdict === AlertVerdict.PENDING)?.total ?? 0
  const qualified = Math.max(0, kase.alertCount - pending)

  return (
    <div className="flex flex-col gap-4">
      <div className={grid5}>
        <StatCard
          label="Alertes rattachées"
          value={formatInt(kase.alertCount)}
          color={colors.teal}
        />
        <StatCard
          label="À qualifier"
          value={formatInt(pending)}
          // Zero alerte en attente = le dossier est instruit : vert.
          color={pending === 0 ? colors.success : colors.warning}
        />
        {/* Pas de devise dans le DTO du dossier : somme brute, devise par defaut.
            Le detail par alerte, lui, porte sa vraie devise. */}
        <StatCard label="Montant cumulé" value={formatMoney(kase.totalAmount)} color={colors.info} />
        <StatCard
          label={`Risque max · ${riskLevelLabel(kase.maxRiskLevel, kase.maxRiskLevelLabel)}`}
          value={kase.maxRiskScore ?? '—'}
          // La couleur vient du NIVEAU, jamais du score : les seuils sont
          // configurables en base (`risk_level_threshold`).
          color={riskScoreColor(kase.maxRiskLevel)}
        />
        <StatCard
          label="Ouvert depuis"
          value={formatElapsed(kase.openedAt)}
          color={colors.purple}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
        <span style={{ color: colors.textMuted }}>
          Fenêtre d’activité :{' '}
          <span style={{ color: colors.textPrimary }}>
            {formatSpan(kase.firstAlertAt, kase.lastAlertAt)}
          </span>
        </span>

        <span style={{ color: colors.textMuted }}>
          Alertes qualifiées :{' '}
          <span style={{ color: colors.textPrimary }}>
            {formatInt(qualified)} / {formatInt(kase.alertCount)}
          </span>
        </span>

        {/* Repartition des verdicts telle que le backend la calcule. On ne la
            recalcule pas depuis `alerts` : les deux viendraient de la meme
            requete, mais c'est le compteur serveur qui fait foi. */}
        {kase.verdictCounts.length > 0 && (
          <span className="flex items-center gap-2 flex-wrap">
            {kase.verdictCounts.map((row) => (
              <ToneBadge key={row.verdict} tone={verdictTone(row.verdict)}>
                {verdictLabel(row.verdict, row.verdictLabel)} · {formatInt(row.total)}
              </ToneBadge>
            ))}
          </span>
        )}
      </div>
    </div>
  )
}