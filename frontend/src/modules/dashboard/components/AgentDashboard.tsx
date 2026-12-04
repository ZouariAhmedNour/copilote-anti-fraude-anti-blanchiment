/**
 * AgentDashboard — Specific dashboard for Bank Agents (client & account operations).
 */
import { useNavigate } from 'react-router-dom'
import { Card, SectionHeader, StatCard, Button } from '@/components/ui'
import { grid4, grid2 } from '@/styles/layouts'
import { colors } from '@/theme/tokens'
import { useClients } from '@/modules/clients/hooks/useClients'
import { useAccounts } from '@/modules/accounts/hooks/useAccounts'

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

export function AgentDashboard() {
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
      {/* Synchronization Header */}
      <div className="flex items-center justify-between pb-1">
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border"
          style={{ background: colors.successBg, borderColor: `${colors.success}30`, color: colors.success }}
        >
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

      {/* KPI Cards */}
      <div className={grid4}>
        <StatCard
          label="Clients Gérés"
          value={loadingClients ? '-' : totalClients}
          delta="+5 ce mois"
          deltaUp
          color={colors.teal}
          loading={loadingClients}
        />
        <StatCard
          label="Comptes Bancaires Créés"
          value={loadingAccounts ? '-' : totalAccounts}
          delta={totalAccounts > 0 ? `${activeAccounts} actifs` : undefined}
          deltaUp
          color={colors.success}
          loading={loadingAccounts}
        />
        <StatCard
          label="Dossiers KYC en Attente"
          value="0"
          delta="À jour"
          deltaUp
          color={colors.warning}
        />
        <StatCard
          label="Taux de Conformité Client"
          value="99.2%"
          delta="Excellente qualité"
          deltaUp
          color={colors.info}
        />
      </div>

      {/* Content Grid */}
      <div className={grid2}>
        <Card>
          <SectionHeader
            title="Clients Récemment Inscrits"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/clients')}>
                Gérer les clients →
              </Button>
            }
          />
          {recentClients.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: colors.textMuted }}>
              Aucun client enregistré pour le moment.
            </p>
          ) : (
            <div className="space-y-3">
              {recentClients.map((c) => (
                <div
                  key={c.id}
                  className="list-row -mx-5 px-5 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                  onClick={() => navigate('/clients')}
                >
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
