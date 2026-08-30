// src/modules/behavior/components/ProfileStatsGrid.tsx
import { StatCard } from '@/components/ui'
import { grid4 } from '@/styles/layouts'
import { colors } from '@/theme/tokens'
import type { BehaviorProfileResponseDto } from '../types'
import { formatAmount, formatInt, formatNumber, formatShare } from '../utils/format'

interface Props {
  profile: BehaviorProfileResponseDto
}

/**
 * Seuils au-dela desquels une part horaire devient un signal a l'oeil nu.
 * Purement cosmetique : le scoring reel est fait par le backend (module risk).
 */
const NIGHT_ALERT = 0.3
const WEEKEND_ALERT = 0.4

export default function ProfileStatsGrid({ profile }: Props) {
  /**
   * Les parts sont nullables (profil sans baseline exploitable). On compare donc
   * une valeur retombee a 0 plutot que la valeur brute : `null >= 0.3` ne
   * compile pas, et `undefined >= 0.3` vaudrait false silencieusement.
   */
  const nightShare = profile.nightShare ?? 0
  const weekendShare = profile.weekendShare ?? 0

  const stats = [
    /**
     * DEUX COMPTEURS DIFFERENTS, ne pas les confondre :
     *   sampleSize       = les transactions de la BASELINE, celles qui servent
     *                      reellement de reference ;
     *   transactionCount = toute la fenetre, zone recente incluse.
     * C'est `sampleSize` qui decide si le profil est exploitable, on l'affiche
     * donc en premier.
     */
    { label: 'Baseline (référence)', value: formatInt(profile.sampleSize), color: colors.info },
    { label: 'Transactions (fenêtre)', value: formatInt(profile.transactionCount), color: colors.textSecondary },
    { label: 'Montant moyen', value: formatAmount(profile.averageAmount), color: colors.teal },
    { label: 'Montant médian', value: formatAmount(profile.medianAmount), color: colors.teal },
    { label: 'Montant maximum', value: formatAmount(profile.maxAmount), color: colors.orange },
    { label: 'Écart-type des montants', value: formatAmount(profile.standardDeviation), color: colors.purple },
    /**
     * MAD = ecart absolu median. C'est la dispersion sur laquelle le backend
     * fonde reellement la detection des montants anormaux : contrairement a
     * l'ecart-type, elle ne se laisse pas gonfler par les valeurs extremes
     * qu'on cherche justement a reperer.
     */
    { label: 'MAD (dispersion robuste)', value: formatAmount(profile.madAmount), color: colors.purple },
    { label: 'Volume total observé', value: formatAmount(profile.totalAmount), color: colors.teal },
    { label: 'Transactions / mois', value: formatNumber(profile.transactionCountMonth, 1), color: colors.info },
    { label: 'Bénéficiaires distincts', value: formatInt(profile.distinctBeneficiaryCount), color: colors.info },
    { label: 'Pays distincts', value: formatInt(profile.distinctCountryCount), color: colors.info },
    { label: 'Jours d’activité', value: formatInt(profile.observedDays), color: colors.info },
    {
      label: 'Part de nuit',
      value: formatShare(profile.nightShare, 1),
      color: nightShare >= NIGHT_ALERT ? colors.danger : colors.textSecondary,
    },
    {
      label: 'Part week-end',
      value: formatShare(profile.weekendShare, 1),
      color: weekendShare >= WEEKEND_ALERT ? colors.warning : colors.textSecondary,
    },
  ]

  return (
    <div className={grid4}>
      {stats.map((stat) => (
        <StatCard key={stat.label} label={stat.label} value={stat.value} color={stat.color} />
      ))}
    </div>
  )
}
