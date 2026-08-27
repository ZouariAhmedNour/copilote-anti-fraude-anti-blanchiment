import { useAuth } from '@/modules/auth/context/AuthContext'
import { pageWrap, grid4, grid3, grid2 } from '@/styles/layouts'
import {
  PageHeader,
  StatCard,
  LiveIndicator,
  SectionHeader,
  AlertBadge,
  Card,
  Progress,
  Button,
} from '@/components/ui'
import {
  colors,
  ROLE_LABELS,
  type AppRole,
  type AlertSeverity,
} from '@/theme/tokens'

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
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
  >
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
)
const IconAlert = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
  >
    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)
const IconSearch = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)
const IconShield = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <polyline points="9 12 11 14 15 10" />
  </svg>
)
const IconUsers = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
  >
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
  </svg>
)
const IconServer = () => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
  >
    <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
    <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
    <line x1="6" y1="6" x2="6.01" y2="6" />
    <line x1="6" y1="18" x2="6.01" y2="18" />
  </svg>
)

// ─── Super Admin Specific Dashboard ───────────────────────────────────────────
function SuperAdminDashboard() {
  const auditLogs = [
    { event: 'Utilisateur créé : sophie.lefebvre@trustguard.io', time: 'il y a 10 min', user: 'amine.kabbaj' },
    { event: 'Mise à jour des rôles Keycloak (Realm)', time: 'il y a 35 min', user: 'amine.kabbaj' },
    { event: 'Tentative de connexion échouée IP 192.168.1.45', time: 'il y a 1h', user: 'System' },
    { event: 'Règle de sécurité AML-09 mise à jour', time: 'il y a 2h', user: 'leila.naciri' },
  ]

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className={grid4}>
        <StatCard label="Total Utilisateurs Staff" value="24" delta="+2 ce mois" deltaUp color={colors.purple} icon={<IconUsers />} />
        <StatCard label="Sessions Keycloak Actives" value="18" delta="100% sécurisé" deltaUp color={colors.info} icon={<IconServer />} />
        <StatCard label="Intégrité Système" value="99.9%" delta="Disponibilité OK" deltaUp color={colors.success} icon={<IconShield />} />
        <StatCard label="Événements de Sécurité" value="0 Critiques" delta="Normal" deltaUp color={colors.teal} icon={<IconAlert />} />
      </div>

      {/* Admin Control Cards */}
      <div className={grid3}>
        <Card className="lg:col-span-2">
          <SectionHeader title="Derniers Logs d'Audit Système" subtitle="Traçabilité en temps réel des actions d'administration" />
          <div className="space-y-3">
            {auditLogs.map((log, i) => (
              <div key={i} className="list-row -mx-5 px-5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colors.purple }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>{log.event}</p>
                  <p className="text-xs" style={{ color: colors.textMuted }}>Par: {log.user}</p>
                </div>
                <span className="text-[10px]" style={{ color: colors.textFaint }}>{log.time}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Santé des Services" subtitle="Statut des composants de l'infrastructure" />
          <div className="space-y-4">
            <Progress value={100} color={colors.success} label="Base de données (PostgreSQL)" />
            <Progress value={100} color={colors.success} label="Identity Provider (Keycloak)" />
            <Progress value={95} color={colors.teal} label="API REST Spring Boot" />
            <Progress value={90} color={colors.info} label="Moteur d'analyse de fraude" />
          </div>
        </Card>
      </div>
    </div>
  )
}

// ─── Analyst Specific Dashboard ────────────────────────────────────────────────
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

// ─── Agent Specific Dashboard ──────────────────────────────────────────────────
function AgentDashboard() {
  const clients = [
    { name: 'Mohamed Alaoui', email: 'm.alaoui@gmail.com', status: 'Actif', time: 'Inscrit aujourd\'hui' },
    { name: 'Sara Benali', email: 'sara.benali@yahoo.fr', status: 'Actif', time: 'Inscrit hier' },
    { name: 'Youssef Kadiri', email: 'y.kadiri@company.com', status: 'Vérification', time: 'Il y a 2 jours' },
  ]

  return (
    <div className="space-y-6">
      <div className={grid4}>
        <StatCard label="Clients Gérés" value="154" delta="+5 ce mois" deltaUp color={colors.teal} icon={<IconUsers />} />
        <StatCard label="Comptes Bancaires Créés" value="210" delta="100% actifs" deltaUp color={colors.success} icon={<IconTx />} />
        <StatCard label="Dossiers KYC en Attente" value="8" delta="-2 traités" deltaUp color={colors.warning} icon={<IconSearch />} />
        <StatCard label="Taux de Conformité Client" value="98.5%" delta="Excellente qualité" deltaUp color={colors.info} icon={<IconShield />} />
      </div>

      <div className={grid2}>
        <Card>
          <SectionHeader title="Clients Récemment Inscrits" action={<Button variant="ghost" size="sm">Gérer les clients →</Button>} />
          <div className="space-y-3">
            {clients.map((c, i) => (
              <div key={i} className="list-row -mx-5 px-5">
                <div className="avatar avatar-md shrink-0" style={{ background: colors.teal, color: colors.bgBase }}>
                  {c.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>{c.name}</p>
                  <p className="text-xs font-mono" style={{ color: colors.textMuted }}>{c.email}</p>
                </div>
                <span className="text-[10px]" style={{ color: colors.textFaint }}>{c.time}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Actions Rapides Agent" subtitle="Opérations bancaires courantes" />
          <div className="flex flex-col gap-3">
            <Button variant="primary" className="justify-start">
              + Créer un nouveau client bancaire
            </Button>
            <Button variant="secondary" className="justify-start">
              💳 Générer un compte bancaire (RIB)
            </Button>
            <Button variant="ghost" className="justify-start">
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

  const userRole = (user?.roles?.find((r) =>
    Object.keys(ROLE_LABELS).includes(r)
  ) ?? 'ANALYST') as AppRole

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Bonjour'
    if (h < 18) return 'Bon après-midi'
    return 'Bonsoir'
  })()

  return (
    <div className={pageWrap}>
      <PageHeader
        title={`${greeting}, ${user?.firstName ?? 'Utilisateur'}`}
        subtitle={`${new Date().toLocaleDateString('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })} · Vue spécifique ${ROLE_LABELS[userRole] ?? userRole}`}
        actions={<LiveIndicator />}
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
