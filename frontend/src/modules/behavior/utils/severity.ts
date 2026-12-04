// src/modules/behavior/utils/severity.ts
import { colors } from '@/theme/tokens'
import type { BehaviorStatus, DeviationSeverity, DeviationType } from '../types'

/**
 * Un « ton » = couleur de texte + couleur de fond, pris dans @/theme/tokens.
 *
 * Why: l'ancienne version renvoyait des chaines de classes Tailwind claires
 * (`bg-amber-50 text-amber-700 ring-amber-200`) alors que le shell est sombre
 * (`PrivateLayout` en #0B1220). On passe par les tokens pour etre coherent
 * avec le reste de l'app.
 */
export interface BadgeTone {
  fg: string
  bg: string
}

/** Gris neutre : les tokens n'exposent pas de `mutedBg`, on le derive ici. */
const MUTED_BG = 'rgba(139, 150, 171, 0.12)'

/**
 * Libelles des six types d'ecart.
 *
 * Les trois cles renommees par le refactor v2 du backend :
 *   AMOUNT_SPIKE -> AMOUNT_ANOMALY, VELOCITY_SPIKE -> FREQUENCY_ANOMALY,
 *   VOLUME_SPIKE -> BURST_ACTIVITY.
 *
 * BURST_ACTIVITY n'est plus « un volume mensuel eleve » mais « plusieurs
 * operations concentrees dans une fenetre de quelques minutes » : le libelle
 * change de sens autant que de nom.
 */
export const DEVIATION_TYPE_LABELS: Record<DeviationType, string> = {
  AMOUNT_ANOMALY: 'Montant inhabituel',
  NEW_COUNTRY: 'Nouveau pays',
  NEW_BENEFICIARY: 'Nouveau bénéficiaire',
  UNUSUAL_HOUR: 'Horaire inhabituel',
  FREQUENCY_ANOMALY: 'Accélération du rythme',
  BURST_ACTIVITY: 'Rafale d’opérations',
}

export const SEVERITY_LABELS: Record<DeviationSeverity, string> = {
  NONE: 'Aucune',
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
  CRITICAL: 'Critique',
}

export const SEVERITY_TONES: Record<DeviationSeverity, BadgeTone> = {
  NONE: { fg: colors.textMuted, bg: MUTED_BG },
  LOW: { fg: colors.success, bg: colors.successBg },
  MEDIUM: { fg: colors.warning, bg: colors.warningBg },
  HIGH: { fg: colors.orange, bg: colors.orangeBg },
  CRITICAL: { fg: colors.danger, bg: colors.dangerBg },
}

export const BEHAVIOR_STATUS_LABELS: Record<BehaviorStatus, string> = {
  INSUFFICIENT_DATA: 'Données insuffisantes',
  STABLE: 'Stable',
  CHANGING: 'En évolution',
  UNUSUAL: 'Inhabituel',
  HIGH_RISK: 'Risque élevé',
}

export const BEHAVIOR_STATUS_TONES: Record<BehaviorStatus, BadgeTone> = {
  INSUFFICIENT_DATA: { fg: colors.textMuted, bg: MUTED_BG },
  STABLE: { fg: colors.success, bg: colors.successBg },
  CHANGING: { fg: colors.warning, bg: colors.warningBg },
  UNUSUAL: { fg: colors.orange, bg: colors.orangeBg },
  HIGH_RISK: { fg: colors.danger, bg: colors.dangerBg },
}

/** Sert au tri « les cas urgents d'abord » de la liste des clients. */
export const BEHAVIOR_STATUS_RANK: Record<BehaviorStatus, number> = {
  INSUFFICIENT_DATA: 0,
  STABLE: 1,
  CHANGING: 2,
  UNUSUAL: 3,
  HIGH_RISK: 4,
}

/**
 * Accesseurs tolerants.
 *
 * Why: si le backend ajoute une 6e valeur a l'enum avant qu'on regenere les
 * types, `TONES[status]` vaut `undefined` et on injecte du vide (ou la chaine
 * "undefined") dans le style. C'est exactement le bug rencontre quand
 * HIGH_RISK manquait cote front. Un fallback explicite evite l'ecran casse.
 */
export function behaviorStatusTone(status: BehaviorStatus): BadgeTone {
  return BEHAVIOR_STATUS_TONES[status] ?? BEHAVIOR_STATUS_TONES.INSUFFICIENT_DATA
}

export function behaviorStatusLabel(status: BehaviorStatus): string {
  return BEHAVIOR_STATUS_LABELS[status] ?? String(status)
}

export function severityTone(severity: DeviationSeverity): BadgeTone {
  return SEVERITY_TONES[severity] ?? SEVERITY_TONES.NONE
}

export function severityLabel(severity: DeviationSeverity): string {
  return SEVERITY_LABELS[severity] ?? String(severity)
}

export function deviationTypeLabel(type: DeviationType): string {
  return DEVIATION_TYPE_LABELS[type] ?? String(type)
}