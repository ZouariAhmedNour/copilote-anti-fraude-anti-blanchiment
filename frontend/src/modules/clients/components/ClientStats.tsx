/**
 * ClientStats — Pure presentational component for Client KPI cards.
 */
import { StatCard } from '@/components/ui'
import { grid4 } from '@/styles/layouts'
import { colors } from '@/theme/tokens'

interface ClientStatsProps {
  totalClients: number
  activeClients: number
  pendingClients: number
  highRiskClients: number
}

export function ClientStats({
  totalClients,
  activeClients,
  pendingClients,
  highRiskClients,
}: ClientStatsProps) {
  return (
    <div className={grid4}>
      <StatCard
        label="Total Clients"
        value={totalClients}
        color={colors.teal}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
          </svg>
        }
      />
      <StatCard
        label="Clients Actifs"
        value={activeClients}
        color={colors.success}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        }
      />
      <StatCard
        label="En Attente"
        value={pendingClients}
        color={colors.warning}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
          </svg>
        }
      />
      <StatCard
        label="Risque Élevé"
        value={highRiskClients}
        color={colors.danger}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
            <line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        }
      />
    </div>
  )
}
