import { colors } from '@/theme/tokens'
import {
  AlertVerdict,
  InvestigationPriority,
  InvestigationStatus,
  RiskLevel,
} from '../types'

/**
 * Un « ton » = couleur de texte + couleur de fond, prises dans @/theme/tokens.
 *
 * Meme interface que `BadgeTone` du module behavior. Duplication de deux champs
 * assumee : partager le type imposerait a investigations de dependre de
 * behavior. Si un troisieme module en a besoin, le bon geste sera de deplacer
 * `BadgeTone` dans `@/theme/tokens`.
 */
export interface BadgeTone {
  fg: string
  bg: string
}

/** Gris neutre : les tokens n'exposent pas de `mutedBg`, on le derive ici. */
const MUTED_BG = 'rgba(139, 150, 171, 0.12)'

// ─── Statut du dossier ───────────────────────────────────────────────────────
/**
 * Les DTO portent deja `statusLabel`, mais en ASCII sans accents (« Escalade »,
 * « Cloture - suspicion confirmee »). On garde donc nos libelles accentues comme
 * source d'affichage ; le libelle serveur ne sert que de secours si le backend
 * introduit une valeur que le front ne connait pas encore.
 */
export const CASE_STATUS_LABELS: Record<InvestigationStatus, string> = {
  OPEN: 'Ouvert',
  IN_REVIEW: 'En cours d’analyse',
  ESCALATED: 'Escaladé',
  CLOSED_CONFIRMED: 'Clôturé — suspicion confirmée',
  CLOSED_DISMISSED: 'Clôturé — non fondé',
}

/** Version courte pour les cellules de tableau, ou la place manque. */
export const CASE_STATUS_SHORT_LABELS: Record<InvestigationStatus, string> = {
  OPEN: 'Ouvert',
  IN_REVIEW: 'En analyse',
  ESCALATED: 'Escaladé',
  CLOSED_CONFIRMED: 'Confirmé',
  CLOSED_DISMISSED: 'Non fondé',
}

export const CASE_STATUS_TONES: Record<InvestigationStatus, BadgeTone> = {
  OPEN: { fg: colors.info, bg: colors.infoBg },
  IN_REVIEW: { fg: colors.teal, bg: colors.tealBg },
  ESCALATED: { fg: colors.orange, bg: colors.orangeBg },
  // Une cloture « suspicion confirmee » est le pire resultat metier : rouge.
  CLOSED_CONFIRMED: { fg: colors.danger, bg: colors.dangerBg },
  // Une cloture « non fonde » est un dossier sain : vert, mais eteint.
  CLOSED_DISMISSED: { fg: colors.success, bg: colors.successBg },
}

// ─── Priorite ────────────────────────────────────────────────────────────────
export const CASE_PRIORITY_LABELS: Record<InvestigationPriority, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
  URGENT: 'Urgente',
}

export const CASE_PRIORITY_TONES: Record<InvestigationPriority, BadgeTone> = {
  LOW: { fg: colors.textMuted, bg: MUTED_BG },
  MEDIUM: { fg: colors.warning, bg: colors.warningBg },
  HIGH: { fg: colors.orange, bg: colors.orangeBg },
  URGENT: { fg: colors.danger, bg: colors.dangerBg },
}

/**
 * Rangs recopies de l'enum backend (`InvestigationPriority(label, rank)`).
 *
 * Why un rang explicite : trier sur la CHAINE donnerait l'ordre alphabetique
 * HIGH < LOW < MEDIUM < URGENT, qui enterre les dossiers HIGH sous les LOW.
 * C'est exactement le piege qui a fait corriger l'index SQL de la file
 * d'attente (`ORDER BY priority DESC` sur un VARCHAR). Meme piege, meme parade.
 */
export const CASE_PRIORITY_RANK: Record<InvestigationPriority, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4,
}

// ─── Verdict ─────────────────────────────────────────────────────────────────
export const VERDICT_LABELS: Record<AlertVerdict, string> = {
  PENDING: 'À qualifier',
  CONFIRMED_FRAUD: 'Fraude confirmée',
  FALSE_POSITIVE: 'Faux positif',
  INCONCLUSIVE: 'Non concluant',
}

export const VERDICT_TONES: Record<AlertVerdict, BadgeTone> = {
  PENDING: { fg: colors.textMuted, bg: MUTED_BG },
  CONFIRMED_FRAUD: { fg: colors.danger, bg: colors.dangerBg },
  FALSE_POSITIVE: { fg: colors.success, bg: colors.successBg },
  INCONCLUSIVE: { fg: colors.warning, bg: colors.warningBg },
}

// ─── Niveau de risque ────────────────────────────────────────────────────────
export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  NORMAL: 'Normal',
  MEDIUM: 'Moyen',
  HIGH: 'Élevé',
  CRITICAL: 'Critique',
}

export const RISK_LEVEL_TONES: Record<RiskLevel, BadgeTone> = {
  NORMAL: { fg: colors.success, bg: colors.successBg },
  MEDIUM: { fg: colors.warning, bg: colors.warningBg },
  HIGH: { fg: colors.orange, bg: colors.orangeBg },
  CRITICAL: { fg: colors.danger, bg: colors.dangerBg },
}

export const RISK_LEVEL_RANK: Record<RiskLevel, number> = {
  NORMAL: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
}

// ─── Accesseurs tolerants ────────────────────────────────────────────────────
/**
 * Why: si le backend ajoute une valeur d'enum avant qu'on mette le front a
 * jour, `TONES[valeur]` vaut `undefined` et on injecte du vide (ou la chaine
 * "undefined") dans un style. Un fallback explicite garde l'ecran lisible, avec
 * la valeur brute affichee — ce qui rend l'oubli visible sans casser l'ecran.
 */
export function caseStatusLabel(status: InvestigationStatus, serverLabel?: string | null): string {
  return CASE_STATUS_LABELS[status] ?? serverLabel ?? String(status)
}

export function caseStatusShortLabel(status: InvestigationStatus, serverLabel?: string | null): string {
  return CASE_STATUS_SHORT_LABELS[status] ?? serverLabel ?? String(status)
}

export function caseStatusTone(status: InvestigationStatus): BadgeTone {
  return CASE_STATUS_TONES[status] ?? { fg: colors.textMuted, bg: MUTED_BG }
}

export function casePriorityLabel(priority: InvestigationPriority, serverLabel?: string | null): string {
  return CASE_PRIORITY_LABELS[priority] ?? serverLabel ?? String(priority)
}

export function casePriorityTone(priority: InvestigationPriority): BadgeTone {
  return CASE_PRIORITY_TONES[priority] ?? { fg: colors.textMuted, bg: MUTED_BG }
}

export function casePriorityRank(priority: InvestigationPriority): number {
  return CASE_PRIORITY_RANK[priority] ?? 0
}

export function verdictLabel(verdict: AlertVerdict, serverLabel?: string | null): string {
  return VERDICT_LABELS[verdict] ?? serverLabel ?? String(verdict)
}

export function verdictTone(verdict: AlertVerdict): BadgeTone {
  return VERDICT_TONES[verdict] ?? { fg: colors.textMuted, bg: MUTED_BG }
}

export function riskLevelLabel(level: RiskLevel | null | undefined, serverLabel?: string | null): string {
  if (!level) return serverLabel ?? '—'
  return RISK_LEVEL_LABELS[level] ?? serverLabel ?? String(level)
}

export function riskLevelTone(level: RiskLevel | null | undefined): BadgeTone {
  if (!level) return { fg: colors.textMuted, bg: MUTED_BG }
  return RISK_LEVEL_TONES[level] ?? { fg: colors.textMuted, bg: MUTED_BG }
}

/**
 * Couleur d'un score de risque — DERIVEE DU NIVEAU, pas du score.
 *
 * Why: les seuils NORMAL/MEDIUM/HIGH/CRITICAL vivent dans la table
 * `risk_level_threshold` et sont modifiables en base. Coder « <=30 vert,
 * <=60 orange » dans le front (comme le fait encore BehaviorClientsTable)
 * afficherait du vert sur un score que le backend classe HIGH des que
 * quelqu'un ajuste un seuil. Comme les DTO livrent deja `maxRiskLevel`, on
 * colore d'apres l'enum et on assume le gris quand le niveau est absent.
 */
export function riskScoreColor(level: RiskLevel | null | undefined): string {
  return riskLevelTone(level).fg
}

/**
 * Statuts proposables depuis le statut courant : tous sauf lui-meme.
 *
 * On ne restreint pas plus, parce que le backend ne restreint pas plus : il
 * verifie seulement la resolution a la cloture et l'absence d'un autre dossier
 * vivant a la reouverture. Inventer un graphe de transitions cote front
 * creerait une regle qui n'existe nulle part ailleurs.
 */
export function nextStatusOptions(current: InvestigationStatus): InvestigationStatus[] {
  return Object.values(InvestigationStatus).filter((status) => status !== current)
}