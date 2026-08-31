// src/modules/behavior/components/SeverityBadge.tsx
import { radius } from '@/theme/tokens'
import type { DeviationSeverity } from '../types'
import { severityLabel, severityTone } from '../utils/severity'

interface Props {
  severity: DeviationSeverity
  size?: 'sm' | 'md'
}

/**
 * Pastille de severite d'un ecart comportemental.
 * Affiche le libelle francais et non l'enum brute (« Élevée » et non « HIGH »).
 */
export default function SeverityBadge({ severity, size = 'md' }: Props) {
  const tone = severityTone(severity)

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide whitespace-nowrap ${
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
      style={{ background: tone.bg, color: tone.fg, borderRadius: radius.full }}
    >
      {severityLabel(severity)}
    </span>
  )
}