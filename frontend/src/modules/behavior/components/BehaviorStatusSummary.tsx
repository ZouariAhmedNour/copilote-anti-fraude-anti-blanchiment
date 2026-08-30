// src/modules/behavior/components/BehaviorStatusSummary.tsx
import { StatCard } from '@/components/ui'
import { grid3 } from '@/styles/layouts'
import { colors } from '@/theme/tokens'
import type { BehaviorProfileEntry } from '../hooks/useBehaviorProfiles'
import type { BehaviorStatus } from '../types'
import { BEHAVIOR_STATUS_LABELS, BEHAVIOR_STATUS_TONES } from '../utils/severity'

/** Du plus urgent au moins urgent : l'analyste lit le coin haut-gauche d'abord. */
const ORDER: BehaviorStatus[] = [
  'HIGH_RISK',
  'UNUSUAL',
  'CHANGING',
  'STABLE',
  'INSUFFICIENT_DATA',
]

interface Props {
  entries: BehaviorProfileEntry[]
  isLoading?: boolean
}

/**
 * Compteurs par statut pour la PAGE COURANTE uniquement.
 *
 * Important : ce n'est pas un KPI global — on ne connait que les clients
 * affiches. Le sous-titre de la section le dit explicitement pour ne pas
 * laisser croire a un total portefeuille.
 *
 * A savoir : le backend expose maintenant `GET /v1/behavior/profiles/stats/status`,
 * qui renvoie les compteurs sur TOUT le parc. Brancher ce composant dessus
 * transformerait ces cartes en vrais KPI — c'est un choix d'affichage a faire,
 * pas une correction, donc laisse tel quel ici.
 */
export default function BehaviorStatusSummary({ entries, isLoading = false }: Props) {
  const counts = entries.reduce<Record<string, number>>((acc, entry) => {
    if (!entry.profile) return acc
    const status = entry.profile.behaviorStatus
    acc[status] = (acc[status] ?? 0) + 1
    return acc
  }, {})

  const missing = entries.filter((entry) => entry.isMissing).length

  return (
    <div className={grid3}>
      {ORDER.map((status) => (
        <StatCard
          key={status}
          label={BEHAVIOR_STATUS_LABELS[status]}
          value={counts[status] ?? 0}
          color={BEHAVIOR_STATUS_TONES[status].fg}
          loading={isLoading}
        />
      ))}
      <StatCard label="Sans profil" value={missing} color={colors.textMuted} loading={isLoading} />
    </div>
  )
}