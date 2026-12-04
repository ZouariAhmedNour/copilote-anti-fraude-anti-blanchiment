/**
 * AnalystDashboard — Specific dashboard for Fraud & AML Compliance Analysts.
 */
import { Card, SectionHeader, StatCard, Button, AlertBadge, Progress } from '@/components/ui'
import { grid4, grid3 } from '@/styles/layouts'
import { colors, type AlertSeverity } from '@/theme/tokens'
import { ActivityChart } from './ActivityChart'
import { RiskGauge } from './RiskGauge'

export function AnalystDashboard() {
  const alerts = [
    { type: 'CRITICAL' as AlertSeverity, title: 'Transfert suspect #TX-88921', desc: '485 000 TND vers compte offshore — règle AML-07', time: '3 min' },
    { type: 'HIGH' as AlertSeverity, title: 'Comportement inhabituel détecté', desc: 'Client C-4421 — 14 transactions en 2h', time: '18 min' },
    { type: 'MEDIUM' as AlertSeverity, title: 'KYC expiré — 23 clients', desc: 'Documents de vérification à renouveler', time: '1h' },
  ]

  return (
    <div className="space-y-6">
      <div className={grid4}>
        <StatCard
          label="Transactions à analyser"
          value="2 847"
          delta="+12.4% vs hier"
          deltaUp
          color={colors.teal}
        />
        <StatCard
          label="Alertes AML Actives"
          value="143"
          delta="+8 nouvelles"
          deltaUp={false}
          color={colors.danger}
        />
        <StatCard
          label="Dossiers d'Investigation"
          value="37"
          delta="-3 clôturés"
          deltaUp
          color={colors.purple}
        />
        <StatCard
          label="Score Global de Risque"
          value="62/100"
          delta="Risque Moyen"
          deltaUp
          color={colors.warning}
        />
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
        <SectionHeader
          title="Alertes Prioritaires"
          action={<Button variant="ghost" size="sm">Voir toutes les alertes →</Button>}
        />
        {alerts.map((a, i) => (
          <div key={i} className="list-row -mx-5 px-5">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <AlertBadge severity={a.type} />
                <span className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>
                  {a.title}
                </span>
              </div>
              <p className="text-xs truncate" style={{ color: colors.textMuted }}>
                {a.desc}
              </p>
            </div>
            <span className="text-[10px]" style={{ color: colors.textFaint }}>
              {a.time}
            </span>
          </div>
        ))}
      </Card>
    </div>
  )
}
