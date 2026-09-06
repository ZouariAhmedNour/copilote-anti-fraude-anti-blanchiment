/**
 * SuperAdminDashboard — Real-time IAM Monitoring, roles distribution, and activity stream.
 */
import { useNavigate } from 'react-router-dom'
import { Card, SectionHeader, StatCard, Button, Avatar, UserStatusBadge } from '@/components/ui'
import { grid4, grid3 } from '@/styles/layouts'
import { colors, ROLE_LABELS, ROLE_COLORS, type AppRole } from '@/theme/tokens'
import { useUsers } from '@/modules/users/hooks/useUsers'

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return 'Récemment'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return 'Récemment'
  const now = new Date()
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffSec < 45) return "À l'instant"
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `il y a ${diffMin} min`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `il y a ${diffHours} h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'hier'
  if (diffDays < 7) return `il y a ${diffDays} j`
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

export function SuperAdminDashboard() {
  const navigate = useNavigate()
  const { data: users = [], isLoading, isFetching, refetch, dataUpdatedAt } = useUsers({
    refetchInterval: 5000,
  })

  // Calculated Real-Time Metrics
  const totalUsers = users.length
  const activeUsers = users.filter((u) => u.status === 'ACTIVE').length
  const inactiveUsers = users.filter((u) => u.status !== 'ACTIVE').length
  const adminUsers = users.filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN').length
  const operationalUsers = users.filter((u) =>
    ['ANALYST', 'AGENT', 'SUPERVISOR', 'COMPLIANCE_OFFICER', 'AUDITOR'].includes(u.role)
  ).length
  const activePercent = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0

  // Real Roles Distribution Calculation
  const roleList: AppRole[] = [
    'SUPER_ADMIN',
    'ADMIN',
    'ANALYST',
    'AGENT',
    'COMPLIANCE_OFFICER',
    'SUPERVISOR',
    'AUDITOR',
  ]

  const roleStats = roleList
    .map((role) => {
      const count = users.filter((u) => u.role === role).length
      const percentage = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0
      return {
        role,
        label: ROLE_LABELS[role] ?? role,
        color: ROLE_COLORS[role] ?? colors.teal,
        count,
        percentage,
      }
    })
    .filter((r) => r.count > 0)

  // Real Recent Users / Activity Stream
  const recentUsers = [...users]
    .sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime()
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime()
      return timeB - timeA
    })
    .slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Real-time Header Controls */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border"
            style={{
              background: colors.successBg,
              borderColor: `${colors.success}30`,
              color: colors.success,
            }}
          >
            <span className="w-2 h-2 rounded-full animate-pulse-dot" style={{ background: colors.success }} />
            <span>Surveillance IAM en direct</span>
            {dataUpdatedAt && (
              <span className="text-[11px] opacity-75 font-mono">
                · {new Date(dataUpdatedAt).toLocaleTimeString('fr-FR')}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            loading={isFetching}
            title="Actualiser les métriques"
            leftIcon={
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            }
          >
            Actualiser
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/users')}
          >
            Gérer les utilisateurs →
          </Button>
        </div>
      </div>

      {/* Real-time Stat Cards */}
      <div className={grid4}>
        <StatCard
          label="Total Utilisateurs Staff"
          value={isLoading ? '-' : totalUsers}
          delta={totalUsers > 0 ? `${activeUsers} actifs sur ${totalUsers}` : undefined}
          deltaUp={activeUsers === totalUsers}
          color={colors.purple}
          loading={isLoading}
        />
        <StatCard
          label="Comptes Actifs Keycloak"
          value={isLoading ? '-' : activeUsers}
          delta={totalUsers > 0 ? `${activePercent}% du staff global` : undefined}
          deltaUp
          color={colors.success}
          loading={isLoading}
        />
        <StatCard
          label="Équipes Opérationnelles"
          value={isLoading ? '-' : operationalUsers}
          delta="Analystes, Agents, Officiers"
          deltaUp
          color={colors.teal}
          loading={isLoading}
        />
        <StatCard
          label="Comptes à Vérifier"
          value={isLoading ? '-' : inactiveUsers}
          delta={inactiveUsers > 0 ? `${inactiveUsers} inactif(s)` : 'Tous comptes opérationnels'}
          deltaUp={inactiveUsers === 0}
          color={inactiveUsers > 0 ? colors.warning : colors.info}
          loading={isLoading}
        />
      </div>

      {/* Live Activity & Distribution */}
      <div className={grid3}>
        {/* Real User Activity Stream */}
        <Card className="lg:col-span-2">
          <SectionHeader
            title="Derniers Utilisateurs et Activités Récentes"
            subtitle="Traçabilité en temps réel des comptes enregistrés dans le système"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/users')}>
                Voir tous ({totalUsers}) →
              </Button>
            }
          />
          {recentUsers.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: colors.textMuted }}>
              Aucun utilisateur trouvé.
            </p>
          ) : (
            <div className="space-y-2">
              {recentUsers.map((u) => (
                <div
                  key={u.id}
                  className="list-row -mx-5 px-5 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                  onClick={() => navigate('/users')}
                >
                  <Avatar name={`${u.firstName} ${u.lastName}`} size="md" color={ROLE_COLORS[u.role] || colors.teal} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>
                        {u.firstName} {u.lastName}
                      </p>
                      <UserStatusBadge status={u.status} />
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs font-mono truncate" style={{ color: colors.textMuted }}>
                        {u.email}
                      </p>
                      <span
                        className="text-[11px] px-1.5 py-0.5 rounded font-mono"
                        style={{
                          background: `${ROLE_COLORS[u.role] || colors.teal}15`,
                          color: ROLE_COLORS[u.role] || colors.teal,
                        }}
                      >
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px]" style={{ color: colors.textFaint }}>
                      {formatRelativeTime(u.updatedAt || u.createdAt)}
                    </span>
                    {u.createdBy && (
                      <p className="text-[10px]" style={{ color: colors.textMuted }}>
                        par {u.createdBy.split('@')[0]}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Real Distribution by Role */}
        <Card>
          <SectionHeader
            title="Répartition des Rôles"
            subtitle="Ventilation exacte des permissions"
          />
          <div className="space-y-4">
            {roleStats.length === 0 ? (
              <p className="text-xs" style={{ color: colors.textMuted }}>
                Aucune donnée de rôle disponible.
              </p>
            ) : (
              roleStats.map((r) => (
                <div key={r.role} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium" style={{ color: colors.textPrimary }}>
                      {r.label}
                    </span>
                    <span className="font-mono" style={{ color: r.color }}>
                      {r.count} ({r.percentage}%)
                    </span>
                  </div>
                  <div className="progress-track h-2">
                    <div
                      className="progress-fill h-full transition-all duration-500"
                      style={{ width: `${r.percentage}%`, background: r.color }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-4 border-t" style={{ borderColor: colors.borderSubtle }}>
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: colors.textMuted }}>Total des comptes Staff</span>
              <span className="font-bold" style={{ color: colors.textPrimary }}>
                {totalUsers}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs mt-1.5">
              <span style={{ color: colors.textMuted }}>Administrateurs IAM</span>
              <span className="font-bold font-mono" style={{ color: colors.purple }}>
                {adminUsers}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
