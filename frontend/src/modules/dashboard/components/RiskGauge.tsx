/**
 * RiskGauge — Circular SVG gauge displaying the AML Risk index.
 */
import { colors } from '@/theme/tokens'

interface RiskGaugeProps {
  value: number
}

export function RiskGauge({ value }: RiskGaugeProps) {
  const radius = 60
  const circumference = Math.PI * radius
  const offset = circumference - (value / 100) * circumference
  const color =
    value > 70
      ? colors.danger
      : value > 40
      ? colors.warning
      : colors.success

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-36 h-20 overflow-hidden">
        <svg
          width={144}
          height={80}
          viewBox="0 0 144 80"
          className="absolute inset-0"
        >
          <path
            d="M 12 72 A 60 60 0 0 1 132 72"
            fill="none"
            stroke={colors.bgOverlay}
            strokeWidth={10}
            strokeLinecap="round"
          />
          <path
            d="M 12 72 A 60 60 0 0 1 132 72"
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 1s ease, stroke 0.5s ease',
            }}
          />
        </svg>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <span className="text-2xl font-bold" style={{ color }}>
            {value}
          </span>
          <span className="text-[10px]" style={{ color: colors.textMuted }}>
            / 100
          </span>
        </div>
      </div>
      <p className="text-xs font-medium" style={{ color: colors.textMuted }}>
        Niveau de risque:{' '}
        <span style={{ color }}>
          {value > 70 ? 'ÉLEVÉ' : value > 40 ? 'MOYEN' : 'FAIBLE'}
        </span>
      </p>
    </div>
  )
}
