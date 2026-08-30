// src/modules/behavior/components/BehaviorStatusBadge.tsx
import { radius } from '@/theme/tokens'
import type { BehaviorStatus } from '../types'
import { behaviorStatusLabel, behaviorStatusTone } from '../utils/severity'

interface Props {
  status: BehaviorStatus
  size?: 'sm' | 'md'
}

/**
 * Pastille de statut comportemental.
 * Les couleurs viennent de @/theme/tokens (palette sombre) et non de classes
 * Tailwind claires : ce badge s'affiche sur des surfaces `bgElevated`.
 */
export default function BehaviorStatusBadge({ status, size = 'md' }: Props) {
  const tone = behaviorStatusTone(status)

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
      style={{ background: tone.bg, color: tone.fg, borderRadius: radius.full }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone.fg }} />
      {behaviorStatusLabel(status)}
    </span>
  )
}