/**
 * UserStats — KPI statistics cards for user management.
 */
import { StatCard } from '@/components/ui'
import { grid4 } from '@/styles/layouts'
import { colors } from '@/theme/tokens'

interface UserStatsProps {
  totalUsers: number
  activeUsers: number
  adminUsers: number
  agentUsers: number
}

export function UserStats({
  totalUsers,
  activeUsers,
  adminUsers,
  agentUsers,
}: UserStatsProps) {
  return (
    <div className={grid4}>
      <StatCard
        label="Total Utilisateurs"
        value={totalUsers}
        color={colors.teal}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
          </svg>
        }
      />
      <StatCard
        label="Comptes Actifs"
        value={activeUsers}
        color={colors.success}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        }
      />
      <StatCard
        label="Administrateurs"
        value={adminUsers}
        color={colors.purple}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        }
      />
      <StatCard
        label="Agents / Analystes"
        value={agentUsers}
        color={colors.info}
        icon={
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" />
          </svg>
        }
      />
    </div>
  )
}
