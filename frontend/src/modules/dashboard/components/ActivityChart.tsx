/**
 * ActivityChart — Activity & detection bar chart component.
 */
import { colors } from '@/theme/tokens'

interface ActivityChartProps {
  days?: string[]
  alerts?: number[]
  clean?: number[]
  max?: number
}

export function ActivityChart({
  days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
  alerts = [12, 19, 8, 24, 16, 7, 14],
  clean = [45, 38, 52, 30, 48, 60, 42],
  max = 70,
}: ActivityChartProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-2 h-28">
        {days.map((d, i) => (
          <div key={d} className="flex flex-col items-center gap-1 flex-1">
            <div
              className="w-full flex flex-col justify-end gap-0.5"
              style={{ height: 96 }}
            >
              <div
                className="w-full rounded-sm"
                style={{
                  height: `${(alerts[i] / max) * 96}px`,
                  background: colors.danger,
                  opacity: 0.8,
                }}
              />
              <div
                className="w-full rounded-sm"
                style={{
                  height: `${(clean[i] / max) * 96}px`,
                  background: colors.teal,
                  opacity: 0.3,
                }}
              />
            </div>
            <span className="text-[10px]" style={{ color: colors.textFaint }}>
              {d}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-4 text-xs">
        <span
          className="flex items-center gap-1.5"
          style={{ color: colors.textMuted }}
        >
          <span
            className="w-2.5 h-2.5 rounded-sm"
            style={{ background: colors.danger }}
          />{' '}
          Alertes
        </span>
        <span
          className="flex items-center gap-1.5"
          style={{ color: colors.textMuted }}
        >
          <span
            className="w-2.5 h-2.5 rounded-sm opacity-30"
            style={{ background: colors.teal }}
          />{' '}
          Transactions saines
        </span>
      </div>
    </div>
  )
}
