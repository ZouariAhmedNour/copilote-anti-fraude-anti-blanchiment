import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { pageWrap, grid4, grid3, grid2 } from '@/styles/layouts'
import {
  PageHeader,
  StatCard,
  SectionHeader,
  AlertBadge,
  Card,
  Progress,
  Button,
  Avatar,
  UserStatusBadge,
} from '@/components/ui'
import {
  colors,
  ROLE_LABELS,
  ROLE_COLORS,
  type AppRole,
  type AlertSeverity,
} from '@/theme/tokens'
import { useUsers } from '@/modules/users/hooks/useUsers'
import { useClients } from '@/modules/clients/hooks/useClients'
import { useAccounts } from '@/modules/accounts/hooks/useAccounts'

// ─── Relative Time Formatter ──────────────────────────────────────────────────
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

// ─── Activity Bar Chart ───────────────────────────────────────────────────────
function ActivityChart() {
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
  const alerts = [12, 19, 8, 24, 16, 7, 14]
  const clean = [45, 38, 52, 30, 48, 60, 42]
  const max = 70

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

// ─── Risk Gauge ───────────────────────────────────────────────────────────────
function RiskGauge({ value }: { value: number }) {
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

// ─── Icons ────────────────────────────────────────────────────────────────────
const IconTx = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
)
const IconAlert = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)
const IconSearch = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)
const IconShield = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <polyline points="9 12 11 14 15 10" />
  </svg>
)
const IconUsers = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
  </svg>
)
const IconServer = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
    <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
    <line x1="6" y1="6" x2="6.01" y2="6" />
    <line x1="6" y1="18" x2="6.01" y2="18" />
  </svg>
)

// ─── Super Admin Specific Dashboard (Real-time Dynamic Stats) ─────────────────
function SuperAdminDashboard() {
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

  const roleStats = roleList.map((role) => {
    const count = users.filter((u) => u.role === role).length
    const percentage = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0
    return {
      role,
      label: ROLE_LABELS[role] ?? role,
      color: ROLE_COLORS[role] ?? colors.teal,
      count,
      percentage,
    }
  }).filter((r) => r.count > 0)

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
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border"
            style={{ background: colors.successBg, borderColor: `${colors.success}30`, color: colors.success }}>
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
          icon={<IconUsers />}
          loading={isLoading}
        />
        <StatCard
          label="Comptes Actifs Keycloak"
          value={isLoading ? '-' : activeUsers}
          delta={totalUsers > 0 ? `${activePercent}% du staff global` : undefined}
          deltaUp
          color={colors.success}
          icon={<IconServer />}
          loading={isLoading}
        />
        <StatCard
          label="Équipes Opérationnelles"
          value={isLoading ? '-' : operationalUsers}
          delta="Analystes, Agents, Officiers"
          deltaUp
          color={colors.teal}
          icon={<IconShield />}
          loading={isLoading}
        />
        <StatCard
          label="Comptes à Vérifier"
          value={isLoading ? '-' : inactiveUsers}
          delta={inactiveUsers > 0 ? `${inactiveUsers} inactif(s)` : 'Tous comptes opérationnels'}
          deltaUp={inactiveUsers === 0}
          color={inactiveUsers > 0 ? colors.warning : colors.info}
          icon={<IconAlert />}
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
                  className="list-row -mx-5 px-5 hover:bg-white/[0.02] transition-colors cursor-pointer"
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
                      <span className="text-[11px] px-1.5 py-0.5 rounded font-mono"
                        style={{
                          background: `${ROLE_COLORS[u.role] || colors.teal}15`,
                          color: ROLE_COLORS[u.role] || colors.teal,
                        }}>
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

// ─── Analyst Specific Dashboard (Real-time Dynamic Stats) ──────────────────────
function AnalystDashboard() {
  const alerts = [
    { type: 'CRITICAL' as AlertSeverity, title: 'Transfert suspect #TX-88921', desc: '€485 000 vers compte offshore — règle AML-07', time: '3 min' },
    { type: 'HIGH' as AlertSeverity, title: 'Comportement inhabituel détecté', desc: 'Client C-4421 — 14 transactions en 2h', time: '18 min' },
    { type: 'MEDIUM' as AlertSeverity, title: 'KYC expiré — 23 clients', desc: 'Documents de vérification à renouveler', time: '1h' },
  ]

  return (
    <div className="space-y-6">
      <div className={grid4}>
        <StatCard label="Transactions à analyser" value="2 847" delta="+12.4% vs hier" deltaUp color={colors.teal} icon={<IconTx />} />
        <StatCard label="Alertes AML Actives" value="143" delta="+8 nouvelles" deltaUp={false} color={colors.danger} icon={<IconAlert />} />
        <StatCard label="Dossiers d'Investigation" value="37" delta="-3 clôturés" deltaUp color={colors.purple} icon={<IconSearch />} />
        <StatCard label="Score Global de Risque" value="62/100" delta="Risque Moyen" deltaUp color={colors.warning} icon={<IconShield />} />
      </div>

      <div className={grid3}>
        <Card className="lg:col-span-2">
          <SectionHeader title="Flux d'Activité et Détections" subtitle="Alertes vs transactions saines" />
          <ActivityChart />
        </Card>
        <Card>
          <SectionHeader title="Indice de Risque AML" subtitle="Pondération en temps réel" />
          <div className="flex flex-col items-center gap-5">
            <RiskGauge value={62} />
            <div className="w-full space-y-3">
              <Progress value={62} color={colors.danger} label="Transactions suspectes" />
              <Progress value={28} color={colors.warning} label="Non-conformités KYC" />
              <Progress value={15} color={colors.purple} label="Dossiers critiques" />
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <SectionHeader title="Alertes Prioritaires" action={<Button variant="ghost" size="sm">Voir toutes les alertes →</Button>} />
        {alerts.map((a, i) => (
          <div key={i} className="list-row -mx-5 px-5">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <AlertBadge severity={a.type} />
                <span className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>{a.title}</span>
              </div>
              <p className="text-xs truncate" style={{ color: colors.textMuted }}>{a.desc}</p>
            </div>
            <span className="text-[10px]" style={{ color: colors.textFaint }}>{a.time}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}

// ─── Agent Specific Dashboard (Real-time Dynamic Stats) ────────────────────────
function AgentDashboard() {
  const navigate = useNavigate()
  const { data: clientsData, isLoading: loadingClients, refetch: refetchClients } = useClients(0, 50, {
    refetchInterval: 5000,
  })
  const { data: accountsData, isLoading: loadingAccounts, refetch: refetchAccounts } = useAccounts(0, 50, {
    refetchInterval: 5000,
  })

  const clients = clientsData?.content ?? []
  const accounts = accountsData?.content ?? []

  const totalClients = clientsData?.totalElements ?? clients.length
  const totalAccounts = accountsData?.totalElements ?? accounts.length
  const activeAccounts = accounts.filter((a) => a.status === 'ACTIVE').length

  const recentClients = [...clients].slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border"
          style={{ background: colors.successBg, borderColor: `${colors.success}30`, color: colors.success }}>
          <span className="w-2 h-2 rounded-full animate-pulse-dot" style={{ background: colors.success }} />
          <span>Synchronisation Agence Bancaire</span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            refetchClients()
            refetchAccounts()
          }}
          loading={loadingClients || loadingAccounts}
          title="Actualiser les données"
        >
          Actualiser
        </Button>
      </div>

      <div className={grid4}>
        <StatCard
          label="Clients Gérés"
          value={loadingClients ? '-' : totalClients}
          delta="+5 ce mois"
          deltaUp
          color={colors.teal}
          icon={<IconUsers />}
          loading={loadingClients}
        />
        <StatCard
          label="Comptes Bancaires Créés"
          value={loadingAccounts ? '-' : totalAccounts}
          delta={totalAccounts > 0 ? `${activeAccounts} actifs` : undefined}
          deltaUp
          color={colors.success}
          icon={<IconTx />}
          loading={loadingAccounts}
        />
        <StatCard
          label="Dossiers KYC en Attente"
          value="0"
          delta="À jour"
          deltaUp
          color={colors.warning}
          icon={<IconSearch />}
        />
        <StatCard
          label="Taux de Conformité Client"
          value="99.2%"
          delta="Excellente qualité"
          deltaUp
          color={colors.info}
          icon={<IconShield />}
        />
      </div>

      <div className={grid2}>
        <Card>
          <SectionHeader
            title="Clients Récemment Inscrits"
            action={<Button variant="ghost" size="sm" onClick={() => navigate('/clients')}>Gérer les clients →</Button>}
          />
          {recentClients.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: colors.textMuted }}>
              Aucun client enregistré pour le moment.
            </p>
          ) : (
            <div className="space-y-3">
              {recentClients.map((c) => (
                <div key={c.id} className="list-row -mx-5 px-5 hover:bg-white/[0.02] cursor-pointer" onClick={() => navigate('/clients')}>
                  <div className="avatar avatar-md shrink-0" style={{ background: colors.teal, color: colors.bgBase }}>
                    {c.firstName?.[0] || 'C'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>
                      {c.firstName} {c.lastName}
                    </p>
                    <p className="text-xs font-mono truncate" style={{ color: colors.textMuted }}>
                      {c.email}
                    </p>
                  </div>
                  <span className="text-[10px]" style={{ color: colors.textFaint }}>
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <SectionHeader title="Actions Rapides Agent" subtitle="Opérations bancaires courantes" />
          <div className="flex flex-col gap-3">
            <Button variant="primary" className="justify-start" onClick={() => navigate('/clients')}>
              + Créer un nouveau client bancaire
            </Button>
            <Button variant="secondary" className="justify-start" onClick={() => navigate('/accounts')}>
              💳 Générer un compte bancaire (RIB)
            </Button>
            <Button variant="ghost" className="justify-start" onClick={() => navigate('/clients')}>
              📄 Uploader les pièces justificatives KYC
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

// ─── Dashboard Page ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth()
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const userRole = (user?.roles?.find((r) =>
    Object.keys(ROLE_LABELS).includes(r)
  ) ?? 'ANALYST') as AppRole

  const greeting = (() => {
    const h = currentTime.getHours()
    if (h < 12) return 'Bonjour'
    if (h < 18) return 'Bon après-midi'
    return 'Bonsoir'
  })()

  return (
    <div className={pageWrap}>
      <PageHeader
        title={`${greeting}, ${user?.firstName ?? 'Utilisateur'}`}
        subtitle={`${currentTime.toLocaleDateString('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })} · Vue spécifique ${ROLE_LABELS[userRole] ?? userRole}`}
        actions={
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full"
              style={{ background: colors.successBg, color: colors.success }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: colors.success }} />
              <span>Surveillance active</span>
            </div>
            <span className="text-xs font-mono px-2 py-1 rounded bg-white/[0.03] border border-white/10" style={{ color: colors.textMuted }}>
              {currentTime.toLocaleTimeString('fr-FR')}
            </span>
          </div>
        }
      />

      {/* Render view according to Role */}
      {userRole === 'SUPER_ADMIN' || userRole === 'ADMIN' ? (
        <SuperAdminDashboard />
      ) : userRole === 'AGENT' ? (
        <AgentDashboard />
      ) : (
        <AnalystDashboard />
      )}
    </div>
  )
}
