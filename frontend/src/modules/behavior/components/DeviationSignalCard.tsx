// src/modules/behavior/components/DeviationSignalCard.tsx
import { colors, radius } from '@/theme/tokens'
import type { BehaviorSignalDto } from '../types'
import { deviationTypeLabel, severityTone } from '../utils/severity'
import { formatNumber, formatRatio } from '../utils/format'
import SeverityBadge from './SeverityBadge'

interface Props {
  signal: BehaviorSignalDto
}

/**
 * Carte d'un ecart detecte sur une transaction.
 *
 * La bande de couleur a gauche reprend la severite : en balayant la liste on
 * repere les signaux critiques sans lire les libelles.
 */
export default function DeviationSignalCard({ signal }: Props) {
  const tone = severityTone(signal.severity)
  const hasValues = signal.observedValue !== null || signal.expectedValue !== null

  return (
    <div
      className="flex gap-3 p-4"
      style={{
        background: colors.bgElevated,
        border: `1px solid ${colors.borderSubtle}`,
        borderRadius: radius.lg,
      }}
    >
      <span className="w-1 shrink-0" style={{ background: tone.fg, borderRadius: radius.full }} />

      <div className="flex flex-col gap-2 min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
            {deviationTypeLabel(signal.type)}
          </span>
          <SeverityBadge severity={signal.severity} size="sm" />
        </div>

        <p className="text-sm leading-relaxed" style={{ color: colors.textSecondary }}>
          {signal.message}
        </p>

        {/* `evidence` porte le detail chiffre du calcul (mediane, MAD, seuil
            franchi…). En second plan : c'est la justification, pas le message. */}
        {signal.evidence && (
          <p className="text-xs leading-relaxed" style={{ color: colors.textMuted }}>
            {signal.evidence}
          </p>
        )}

        {hasValues && (
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs" style={{ color: colors.textMuted }}>
            <span>
              Observé :{' '}
              <span className="tabular-nums font-medium" style={{ color: colors.textPrimary }}>
                {formatNumber(signal.observedValue)}
              </span>
            </span>
            <span>
              Attendu :{' '}
              <span className="tabular-nums font-medium" style={{ color: colors.textPrimary }}>
                {formatNumber(signal.expectedValue)}
              </span>
            </span>
            {signal.deviationRatio !== null && (
              <span>
                Écart :{' '}
                <span className="tabular-nums font-medium" style={{ color: tone.fg }}>
                  {formatRatio(signal.deviationRatio)}
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}