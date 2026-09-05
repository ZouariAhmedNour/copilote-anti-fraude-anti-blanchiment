// src/modules/investigations/components/InvestigationBadges.tsx
import type { ReactNode } from 'react'
import { colors, radius } from '@/theme/tokens'
import type { AlertVerdict, InvestigationPriority, InvestigationStatus, RiskLevel } from '../types'
import {
  type BadgeTone,
  casePriorityLabel,
  casePriorityTone,
  caseStatusLabel,
  caseStatusShortLabel,
  caseStatusTone,
  riskLevelLabel,
  riskLevelTone,
  verdictLabel,
  verdictTone,
} from '../utils/investigationLabels'

/**
 * Pastille generique pilotee par un `BadgeTone`.
 *
 * Why ne pas utiliser `Badge` de `@/components/ui` : il n'accepte que sept
 * variantes fixes, alors que nos couleurs viennent des tons du module. On
 * reutilise la meme classe CSS `.badge` avec un style inline, exactement comme
 * `AlertBadge` et `TxBadge` le font deja dans le design system.
 */
export function ToneBadge({
  tone,
  children,
  dot = false,
  title,
}: {
  tone: BadgeTone
  children: ReactNode
  /** Petit point de couleur en tete, pour les statuts. */
  dot?: boolean
  title?: string
}) {
  return (
    <span className="badge whitespace-nowrap" style={{ background: tone.bg, color: tone.fg }} title={title}>
      {dot && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone.fg }} />}
      {children}
    </span>
  )
}

export function CaseStatusBadge({
  status,
  serverLabel,
  short = false,
}: {
  status: InvestigationStatus
  /** `statusLabel` du DTO, utilise seulement en secours (voir utils/investigationLabels). */
  serverLabel?: string | null
  short?: boolean
}) {
  const label = short ? caseStatusShortLabel(status, serverLabel) : caseStatusLabel(status, serverLabel)
  return (
    <ToneBadge tone={caseStatusTone(status)} dot title={caseStatusLabel(status, serverLabel)}>
      {label}
    </ToneBadge>
  )
}

export function CasePriorityBadge({
  priority,
  serverLabel,
}: {
  priority: InvestigationPriority
  serverLabel?: string | null
}) {
  return <ToneBadge tone={casePriorityTone(priority)}>{casePriorityLabel(priority, serverLabel)}</ToneBadge>
}

export function VerdictBadge({
  verdict,
  serverLabel,
}: {
  verdict: AlertVerdict
  serverLabel?: string | null
}) {
  return <ToneBadge tone={verdictTone(verdict)}>{verdictLabel(verdict, serverLabel)}</ToneBadge>
}

/**
 * Niveau de risque, avec le score entre parentheses quand il est connu.
 *
 * Le NIVEAU porte la couleur, jamais le score : les seuils vivent dans la table
 * configurable `risk_level_threshold` cote backend. Un front qui recolorierait a
 * partir de 30/60/80 en dur mentirait des que l'administrateur deplace un seuil.
 */
export function RiskLevelBadge({
  level,
  serverLabel,
  score,
}: {
  level: RiskLevel | null | undefined
  serverLabel?: string | null
  score?: number | null
}) {
  const label = riskLevelLabel(level, serverLabel)
  return (
    <ToneBadge tone={riskLevelTone(level)}>
      {score === null || score === undefined ? label : `${label} · ${score}`}
    </ToneBadge>
  )
}

/**
 * Petit marqueur pour les signaux booleens d'une alerte (nouveau beneficiaire,
 * nouveau pays). Contour en pointilles pour se distinguer des pastilles pleines,
 * qui portent, elles, un etat metier.
 */
export function FlagChip({ label, color = colors.warning }: { label: string; color?: string }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 text-[11px] whitespace-nowrap"
      style={{ border: `1px dashed ${color}`, color, borderRadius: radius.full }}
    >
      {label}
    </span>
  )
}

/** Etat vide explicite : « personne n'a pris ce dossier ». */
export function UnassignedChip() {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 text-[11px] whitespace-nowrap"
      style={{ border: `1px dashed ${colors.borderStrong}`, color: colors.textFaint, borderRadius: radius.full }}
    >
      Non assigné
    </span>
  )
}